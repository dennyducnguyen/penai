import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

type Update = { qr?: string; connection?: string; lastDisconnect?: { error: unknown } };
interface FakeSock { opts: { qrTimeout?: number; auth: { creds: { me?: unknown; account?: unknown } } }; emit(u: Update): void; ended: boolean }
const socks: FakeSock[] = [];

vi.mock("baileys", async (original) => ({
  ...(await original<typeof import("baileys")>()),
  fetchLatestWaWebVersion: async () => ({ version: [2, 3000, 1] }),
  default: (opts: FakeSock["opts"]) => {
    const handlers: ((u: Update) => void)[] = [];
    const sock = {
      opts,
      ended: false,
      emit: (u: Update) => handlers.forEach((h) => h(u)),
      ev: { on: (name: string, h: (u: Update) => void) => void (name === "connection.update" && handlers.push(h)) },
      end: async () => void (sock.ended = true),
      // Như thư viện thật: điền sẵn `me` dù chưa ai nhập mã
      requestPairingCode: async () => ((opts.auth.creds.me = { id: "84901234567" }), "ABCD1234"),
    };
    socks.push(sock);
    setTimeout(() => sock.emit({ qr: "qr-1" }), 5);
    return sock;
  },
}));

const { WhatsappPersonalChannel } = await import("../src/whatsapp-personal.js");

let dir = "";
afterEach(() => rm(dir, { recursive: true, force: true }));

describe("WhatsApp: mã liên kết 8 ký tự", () => {
  it("cấp mã trên phiên mới đủ hạn; hết hạn mà chưa ai nhập thì báo tạo mã mới, không báo kênh bị hủy liên kết", async () => {
    dir = await mkdtemp(join(tmpdir(), "penai-wa-"));
    const errors: string[] = [];
    const ch = new WhatsappPersonalChannel({
      id: "c1", name: "WA", config: {}, stateDir: dir, requirePairing: false, onError: (e: Error) => errors.push(e.message),
    } as unknown as ConstructorParameters<typeof WhatsappPersonalChannel>[0]);
    await ch.start();

    const { id } = await ch.startQrLogin();
    await vi.waitFor(() => expect(ch.qrStatus(id)?.qrDataUrl).toBeTruthy());
    expect(await ch.requestPairingCode(id, "0901234567")).toBe("ABCD1234");
    expect(socks).toHaveLength(2);
    expect(socks[0]!.ended).toBe(true);
    expect(socks[1]!.opts.qrTimeout).toBeGreaterThanOrEqual(60_000);
    expect(ch.qrStatus(id)).toMatchObject({ status: "waiting", pairingCode: "ABCD1234", qrDataUrl: null });

    socks[1]!.emit({ connection: "close", lastDisconnect: { error: { output: { statusCode: 408 } } } });
    expect(ch.qrStatus(id)).toMatchObject({ status: "failed", pairingCode: null });
    expect(ch.qrStatus(id)?.error).toContain("tạo mã mới");
    expect(errors).toEqual([]);
    await ch.stop();
  });
});
