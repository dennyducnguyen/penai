import { createHash, randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PenaiConfigSchema, decryptSecret } from "@penai/shared";
import { createDb, getChannelById, listUnnamedInboxThreads, setInboxThreadName, type DbHandle } from "@penai/db";
import { createTestFixtures, setupTestDatabase, TEST_APP_URL, type TestFixtures } from "@penai/db/testing";
import { createProviderRegistry, type ChatResponse } from "@penai/providers";
import { createDefaultToolRegistry } from "@penai/tools";
import { parseZaloOaCredentials, type ChannelManager } from "@penai/channels";
import { buildApp } from "../src/app.js";
import { systemContext, type RuntimeDeps } from "../src/agent-runtime.js";
import { startChannels } from "../src/channels-runtime.js";
import { zaloVerifierCode } from "../src/zalo-oa-channels.js";

const APP = "360846524940903967", OA = "388613280878808645", USER = "246845883529197922";
let fx: TestFixtures, dbh: DbHandle, rt: RuntimeDeps, dir: string, manager: ChannelManager;
let app: ReturnType<typeof buildApp>;
const sends: Array<Record<string, unknown>> = [];
/** Refresh token còn dùng được — mỗi lần đổi là cái cũ mất hiệu lực, như Zalo thật */
let validRefresh = "rt-0";
let refreshes = 0;
const realFetch = globalThis.fetch;
const auth = () => ({ authorization: `Bearer ${fx.keys.aAdmin}` });

async function until<T>(fn: () => Promise<T | null | undefined | false>, ms = 10_000): Promise<T> {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error("hết thời gian chờ");
    await new Promise((r) => setTimeout(r, 100));
  }
}

beforeAll(async () => {
  await setupTestDatabase();
  fx = await createTestFixtures();
  dbh = createDb(TEST_APP_URL);
  dir = await mkdtemp(join(tmpdir(), "penai-zalo-oa-server-"));
  vi.stubEnv("PENAI_MASTER_KEY", randomBytes(32).toString("base64"));
  vi.stubEnv("PENAI_PUBLIC_URL", "https://penai.test");
  vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith("https://oauth.zaloapp.com/")) {
      const f = new URLSearchParams(String(init?.body));
      if (f.get("refresh_token") !== validRefresh) return Response.json({ error: -14014, error_name: "Invalid refresh token" });
      validRefresh = `rt-${++refreshes}`;
      return Response.json({ access_token: `at-${refreshes}`, refresh_token: validRefresh, expires_in: "90000" });
    }
    if (url.startsWith("https://openapi.zalo.me/")) {
      if (url.includes("/getoa")) return Response.json({ error: 0, data: { oaid: OA, name: "Shop OA", package_name: "Tăng trưởng" } });
      if (url.includes("/user/detail")) return Response.json({ error: 0, data: { display_name: "Khách Một" } });
      if (url.includes("/upload/file")) return Response.json({ error: 0, data: { token: "ftok" } });
      sends.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      return Response.json({ error: 0, data: { message_id: `z${sends.length}` } });
    }
    return realFetch(input, init);
  });
  const config = PenaiConfigSchema.parse({ dataDir: dir, providers: { default: { kind: "openai-compat", baseURL: "http://127.0.0.1:1" } } });
  const providers = createProviderRegistry({});
  const response: ChatResponse = { content: "Dạ **còn** size M ạ", toolCalls: [], stopReason: "end", usage: { inputTokens: 1, outputTokens: 1 } };
  providers.registerRuntime(fx.wsA, "default", {
    name: "default",
    async chat() { return response; },
    async *chatStream() { yield { type: "done", response }; },
  });
  rt = { db: dbh, config, providers, tools: createDefaultToolRegistry() };
  app = buildApp(rt);
  manager = await startChannels(rt);
});

afterAll(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await manager.stopAll();
  await app.close();
  await dbh.close();
  await rm(dir, { recursive: true, force: true });
});

describe("Kênh Zalo OA", () => {
  let id = "";
  const keys = { appId: APP, secretKey: "app-secret", oaSecretKey: "oa-secret", agentKey: "tro-ly" };
  const connect = (payload: Record<string, unknown>) => app.inject({ method: "POST", url: "/v1/channels/zalo-oa/connect", headers: auth(), payload });
  const stored = async () => parseZaloOaCredentials(decryptSecret((await getChannelById(dbh.db, systemContext(fx.wsA), id))!.tokenEncrypted!));
  const post = (payload: Record<string, unknown>, secret = "oa-secret") => {
    const raw = JSON.stringify(payload);
    const mac = createHash("sha256").update(APP + raw + String(payload["timestamp"]) + secret).digest("hex");
    return app.inject({ method: "POST", url: "/webhooks/zalo", headers: { "content-type": "application/json", "x-zevent-signature": mac }, payload: raw });
  };
  const ev = (msgId: string, text: string) => ({ app_id: APP, event_name: "user_send_text", sender: { id: USER }, recipient: { id: OA }, message: { msg_id: msgId, text }, timestamp: String(Date.now()) });
  const messages = async () =>
    (await app.inject({ method: "GET", url: `/v1/inbox/${id}/threads/${USER}/messages?limit=50`, headers: auth() })).json() as { thread: { name: string } | null; messages: Array<{ direction: string; source: string; text: string; contentType: string }> };

  it("có link webhook của chính máy chủ và link hướng dẫn trước khi tạo kênh", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/channels/zalo-oa/info", headers: auth() });
    expect(res.json()).toEqual({ webhookUrl: "https://penai.test/webhooks/zalo", guideUrl: "https://help.penai.vn/zalo-oa/" });
    expect((await app.inject({ method: "GET", url: "/webhooks/zalo" })).statusCode).toBe(200);
    // Khai webhook trước khi có kênh: vẫn 200 để Zalo không tắt webhook
    expect((await post(ev("m0", "x"))).json()).toEqual({ ok: true, accepted: 0 });
  });

  it("tải tệp xác thực tên miền lên → mở được công khai, bị cách ly; tệp khác bị từ chối", async () => {
    const html = '<html><head><meta property="zalo-platform-site-verification" content="PEQp9g7M12f7nwWDXj" /></head></html>';
    const up = (payload: Record<string, unknown>, headers = auth()) => app.inject({ method: "POST", url: "/v1/channels/zalo-oa/verify-domain", headers, payload });
    const res = await up({ fileName: "zalo_verifierPEQp9g7M12f7nwWDXj (1).html", content: html });
    expect(res.json()).toEqual({ path: "/zalo_verifierPEQp9g7M12f7nwWDXj.html", url: "https://penai.test/zalo_verifierPEQp9g7M12f7nwWDXj.html" });
    const got = await app.inject({ method: "GET", url: "/zalo_verifierPEQp9g7M12f7nwWDXj.html" });
    expect([got.statusCode, got.body]).toEqual([200, html]);
    expect(got.headers["content-security-policy"]).toContain("sandbox");
    expect((await app.inject({ method: "GET", url: "/zalo_verifierkhongcotepnay.html" })).statusCode).toBe(404);
    expect((await app.inject({ method: "GET", url: "/zalo_verifier..%2F..%2Fpenai.env" })).statusCode).toBe(404);
    expect((await up({ fileName: "index.html", content: "<script>1</script>" })).statusCode).toBe(400);
    expect((await app.inject({ method: "POST", url: "/v1/channels/zalo-oa/verify-domain", payload: { fileName: "a.html", content: html } })).statusCode).toBe(401);
    expect(zaloVerifierCode("PEQp9g7M12f7nwWDXj.html", "PEQp9g7M12f7nwWDXj")).toBe("PEQp9g7M12f7nwWDXj");
    expect(zaloVerifierCode("../../x.html", "")).toBeNull();
  });

  it("thiếu khóa / agent sai → báo lỗi, chưa tiêu mất Refresh Token", async () => {
    expect((await connect({ appId: APP, agentKey: "tro-ly" })).json().error).toContain("Refresh Token");
    expect((await connect({ ...keys, agentKey: "khong-co", refreshToken: "rt-0" })).statusCode).toBe(404);
    expect(refreshes).toBe(0);
    expect((await connect({ ...keys, refreshToken: "sai" })).statusCode).toBe(400);
    expect((await app.inject({ method: "POST", url: "/v1/channels", headers: auth(), payload: { kind: "zalo", name: "x", agentKey: "tro-ly", token: "t" } })).statusCode).toBe(400);
  });

  it("kết nối → tạo kênh có trong Inbox, không lộ khóa; kết nối lần nữa cùng OA thì cập nhật kênh cũ", async () => {
    const res = await connect({ ...keys, refreshToken: "rt-0" });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ created: true, channel: { kind: "zalo", name: "Shop OA" }, oa: { id: OA, packageName: "Tăng trưởng" } });
    id = res.json().channel.id;
    expect(await stored()).toMatchObject({ accessToken: "at-1", refreshToken: "rt-1", oaSecretKey: "oa-secret" });
    const list = (await app.inject({ method: "GET", url: "/v1/channels", headers: auth() })).body;
    for (const secret of ["app-secret", "oa-secret", "rt-1", "at-1"]) expect(list).not.toContain(secret);
    const ibx = (await app.inject({ method: "GET", url: "/v1/inbox/channels", headers: auth() })).json().channels.find((c: { id: string }) => c.id === id);
    expect(ibx).toMatchObject({ platform: "Zalo OA", connected: true, photoAck: "ai", capabilities: { files: true, groups: false } });

    const again = await connect({ ...keys, refreshToken: "rt-1" });
    expect(again.statusCode).toBe(200);
    expect(again.json()).toMatchObject({ created: false, channel: { id } });
  });

  it("tin sai chữ ký bị bỏ (vẫn 200) và hiện lỗi; tin đúng → Inbox + AI trả lời", async () => {
    const bad = await post(ev("m1", "giả"), "sai");
    expect([bad.statusCode, bad.json().accepted]).toEqual([200, 0]);
    const st = (await app.inject({ method: "GET", url: `/v1/channels/${id}/zalo-oa`, headers: auth() })).json();
    expect(st.status.webhookError).toContain("sai chữ ký");
    expect((await post(ev("m2", "còn hàng không"))).json().accepted).toBe(1);
    const got = await until(async () => {
      const m = await messages();
      return m.messages.some((x) => x.source === "agent") ? m : null;
    });
    expect(got.messages.map((x) => [x.direction, x.source])).toEqual([["in", "peer"], ["out", "agent"]]);
    expect(sends.at(-1)).toMatchObject({ recipient: { user_id: USER }, message: { text: "Dạ còn size M ạ" } });
  });

  it("khách đang hiện mã số → bấm kiểm tra thì đọc lại tên", async () => {
    const ctx = systemContext(fx.wsA);
    await setInboxThreadName(dbh.db, ctx, id, USER, USER);
    expect(await listUnnamedInboxThreads(dbh.db, ctx, id)).toEqual([USER]);
    const res = await app.inject({ method: "POST", url: `/v1/channels/${id}/zalo-oa/check`, headers: auth(), payload: {} });
    expect(res.json()).toMatchObject({ oa: { packageName: "Tăng trưởng" }, status: { planWarning: null } });
    expect(await until(async () => (await messages()).thread?.name === "Khách Một")).toBe(true);
  });

  it("nhân viên gửi tệp từ Inbox", async () => {
    const file = { name: "Báo giá.pdf", data: `data:application/pdf;base64,${Buffer.from("pdf").toString("base64")}` };
    const res = await app.inject({ method: "POST", url: `/v1/inbox/${id}/threads/${USER}/send`, headers: auth(), payload: { file } });
    expect(res.statusCode).toBe(200);
    expect(sends.at(-1)).toMatchObject({ message: { attachment: { type: "file", payload: { token: "ftok" } } } });
    expect(await until(async () => (await messages()).messages.find((x) => x.contentType === "file"))).toMatchObject({ direction: "out", source: "web" });
  });

  it("sửa khóa chữ ký giữ nguyên token; tạm dừng rồi bật lại vẫn dùng token mới nhất", async () => {
    const before = await stored();
    expect((await connect({ channelId: id, oaSecretKey: "oa-moi" })).statusCode).toBe(200);
    expect(await stored()).toEqual({ ...before, oaSecretKey: "oa-moi" });
    for (const enabled of [false, true]) await app.inject({ method: "PATCH", url: `/v1/channels/${id}`, headers: auth(), payload: { enabled } });
    expect((await post(ev("m3", "alo"), "oa-moi")).json().accepted).toBe(1);
    expect((await stored()).refreshToken).toBe(before.refreshToken);
  });
});
