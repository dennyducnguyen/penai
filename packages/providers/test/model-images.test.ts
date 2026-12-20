import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CodexProvider, toModelImages } from "../src/index.js";

const pic = () => sharp({ create: { width: 40, height: 30, channels: 3, background: "#c80" } });
const dataUrl = (mime: string, b: Buffer) => `data:${mime};base64,${b.toString("base64")}`;

describe("ảnh gửi cho model", () => {
  it("AVIF đổi sang JPEG kể cả khi mime khai sai; JPEG và link giữ nguyên; ảnh hỏng bị bỏ ra", async () => {
    const avif = await pic().avif().toBuffer();
    const jpg = dataUrl("image/jpeg", await pic().jpeg().toBuffer());
    const { images, skipped } = await toModelImages([
      dataUrl("image/avif", avif),
      dataUrl("application/octet-stream", avif),
      jpg,
      "https://example.com/a.avif",
      dataUrl("image/heic", Buffer.from("khong phai anh that")),
    ]);
    expect(images.slice(0, 2).every((u) => u.startsWith("data:image/jpeg;base64,/9j/"))).toBe(true);
    expect(images.slice(2)).toEqual([jpg, "https://example.com/a.avif"]);
    expect(skipped).toEqual(["HEIC"]);
  });
});

describe("Codex: lỗi nằm trong stream", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("hiện đúng lỗi ChatGPT trả và không thử lại vô ích", async () => {
    const dir = await mkdtemp(join(tmpdir(), "penai-codex-err-"));
    await mkdir(join(dir, "accounts"));
    const auth = { accessToken: "at", refreshToken: "rt", idToken: "id", accountId: "a1", email: "a@x.com", expiresAt: Date.now() + 3600_000 };
    await writeFile(join(dir, "accounts", "a1.json"), JSON.stringify(auth));
    const event = { type: "error", error: { type: "invalid_request_error", code: null, message: "input_image image_url unsupported image format: image/avif" } };
    const fetchMock = vi.fn(async () => new Response(`data: ${JSON.stringify(event)}\n\n`, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const p = new CodexProvider("codex", { authFile: join(dir, "codex-auth.json"), accountsDir: join(dir, "accounts") });
    await expect(p.chat({ model: "gpt-6.2-sol", system: "", messages: [{ role: "user", content: "x" }] })).rejects.toThrow(
      "Codex báo lỗi: input_image image_url unsupported image format",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
