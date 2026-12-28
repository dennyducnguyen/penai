import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ZaloOaChannel,
  parseZaloOaCredentials,
  parseZaloOaEvent,
  serializeZaloOaCredentials,
  verifyZaloOaSignature,
  zaloOaPlanWarning,
  type ChannelMessageLog,
  type InboundMessage,
  type InboundResult,
} from "../src/index.js";

const APP = "360846524940903967", OA = "388613280878808645", USER = "246845883529197922", OA_SECRET = "oa-secret";
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40)]);
const event = (name: string, message: Record<string, unknown>, over: Record<string, unknown> = {}) => ({
  app_id: APP,
  sender: { id: USER },
  recipient: { id: OA },
  event_name: name,
  message: { msg_id: "m1", ...message },
  timestamp: "1543980770426",
  ...over,
});
const sign = (raw: string, ts = "1543980770426", secret = OA_SECRET) => createHash("sha256").update(APP + raw + ts + secret).digest("hex");

type Call = { url: string; headers: Record<string, string>; body: unknown };

describe("Zalo OA", () => {
  let calls: Call[], logs: ChannelMessageLog[], inbound: InboundMessage[], saved: string[], dir: string;
  let reply: InboundResult;
  let answer: (c: Call) => unknown;
  let ch: ZaloOaChannel | null;
  let sentN: number;

  function make(creds: Partial<ReturnType<typeof parseZaloOaCredentials>> = {}, extra: Record<string, unknown> = {}) {
    ch = new ZaloOaChannel({
      id: "c1",
      name: "OA thử",
      token: serializeZaloOaCredentials({ appId: APP, secretKey: "app-secret", oaSecretKey: OA_SECRET, accessToken: "at1", refreshToken: "rt1", expiresAt: Date.now() + 20 * 3600_000, ...creds }),
      config: { appId: APP, oaId: OA, oaName: "Shop OA" },
      requirePairing: false,
      onInbound: async (m) => { inbound.push(m); return reply; },
      onSecretChanged: async (s) => { saved.push(s); },
      onMessageLog: (e) => { logs.push(e); },
      saveInboxFile: async (_b, ext) => join(dir, `nhan.${ext}`),
      ...extra,
    });
    ch.echoGraceMs = 5;
    return ch;
  }
  const push = async (c: ZaloOaChannel, payload: unknown) => {
    const raw = JSON.stringify(payload);
    const ok = c.handleWebhook(raw, payload, sign(raw));
    await c.idle();
    return ok;
  };
  const sends = () => calls.filter((c) => c.url.endsWith("/message/cs")).map((c) => c.body as { recipient: unknown; message: Record<string, unknown> });

  beforeEach(async () => {
    calls = []; logs = []; inbound = []; saved = []; sentN = 0; ch = null;
    reply = { kind: "ignore" };
    answer = () => undefined;
    dir = await mkdtemp(join(tmpdir(), "penai-zalo-oa-"));
    vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      const body = typeof init?.body === "string" ? (init.body.startsWith("{") ? JSON.parse(init.body) : Object.fromEntries(new URLSearchParams(init.body))) : init?.body;
      const call: Call = { url, headers: (init?.headers ?? {}) as Record<string, string>, body };
      calls.push(call);
      const custom = answer(call);
      if (custom instanceof Response) return custom;
      if (custom) return Response.json(custom);
      if (url.includes("zdn.vn")) return new Response(new Uint8Array(url.includes("doc") ? Buffer.from("noi dung") : JPG), { headers: { "content-type": "application/octet-stream" } });
      if (url.includes("/oa/access_token")) return Response.json({ access_token: "at2", refresh_token: "rt2", expires_in: "90000" });
      if (url.includes("/user/detail")) return Response.json({ error: 0, data: { display_name: "Lan Anh", avatar: "https://s120-ava-talk.zadn.vn/a.jpg" } });
      if (url.includes("/getoa")) return Response.json({ error: 0, data: { oaid: OA, package_name: "Tăng trưởng" } });
      if (url.includes("/upload/image")) return Response.json({ error: 0, data: { attachment_id: "att1" } });
      if (url.includes("/upload/file")) return Response.json({ error: 0, data: { token: "ftok" } });
      return Response.json({ error: 0, data: { message_id: `out${++sentN}` } });
    });
  });
  afterEach(async () => {
    await ch?.stop();
    vi.unstubAllGlobals();
    await rm(dir, { recursive: true, force: true });
  });

  it("chữ ký: đúng thân gốc mới nhận, thiếu khóa thì luôn từ chối", async () => {
    const raw = JSON.stringify(event("user_send_text", { text: "chào" }));
    const base = { appId: APP, timestamp: "1543980770426", oaSecretKey: OA_SECRET };
    expect(verifyZaloOaSignature(raw, sign(raw), base)).toBe(true);
    expect(verifyZaloOaSignature(raw, `mac=${sign(raw)}`, base)).toBe(true);
    expect(verifyZaloOaSignature(raw + " ", sign(raw), base)).toBe(false);
    expect(verifyZaloOaSignature(raw, undefined, base)).toBe(false);
    expect(verifyZaloOaSignature(raw, sign(raw, "1543980770426", ""), { ...base, oaSecretKey: "" })).toBe(false);

    const c = make();
    await c.start();
    expect(c.handleWebhook(raw, JSON.parse(raw), sign(raw, "1543980770426", "sai"))).toBe(false);
    await c.idle();
    expect(inbound).toHaveLength(0);
    expect(c.status().webhookError).toContain("sai chữ ký");
  });

  it("chỉ nhận đúng ứng dụng + OA; bỏ qua sự kiện không phải tin nhắn", () => {
    const c = make();
    expect(c.matches({ appId: APP, ids: [OA, USER] })).toBe(true);
    expect(c.matches({ appId: "1", ids: [OA] })).toBe(false);
    expect(c.matches({ appId: APP, ids: ["999"] })).toBe(false);
    expect(parseZaloOaEvent(event("user_seen_message", {}))).toBeNull();
    expect(parseZaloOaEvent(event("anonymous_send_text", { text: "x" }, { sender: { id: "1ffedc46" } }))).toBeNull();
  });

  it("tin chữ: AI trả lời, ghi Inbox hai chiều, gửi lại cùng msg_id thì không xử lý lần hai", async () => {
    reply = { kind: "reply", text: "Dạ **còn** ạ" };
    const c = make();
    await c.start();
    await push(c, event("user_send_text", { text: "còn hàng không" }));
    await push(c, event("user_send_text", { text: "còn hàng không" }));
    expect(inbound).toHaveLength(1);
    expect(inbound[0]).toMatchObject({ chatKey: USER, senderName: "Lan Anh", text: "còn hàng không" });
    expect(sends()).toEqual([{ recipient: { user_id: USER }, message: { text: "Dạ còn ạ" } }]);
    expect(logs.map((l) => [l.direction, l.source, l.text])).toEqual([["in", "peer", "còn hàng không"], ["out", "agent", "Dạ còn ạ"]]);
  });

  it("câu dài hơn 2.000 ký tự được chia nhiều tin, không cắt mất", async () => {
    const c = make();
    await c.start();
    await c.sendManual({ threadId: USER, peerKind: "direct", text: "từ ".repeat(1500), source: "web" });
    const texts = sends().map((s) => String(s.message.text));
    expect(texts.length).toBe(3);
    expect(texts.every((t) => t.length <= 2000)).toBe(true);
    expect(texts.join(" ").split(/\s+/).length).toBe(1500);
  });

  it("nhận ảnh và tệp: AI có dữ liệu, Inbox có file", async () => {
    const c = make();
    await c.start();
    await push(c, event("user_send_image", { text: "mẫu này", attachments: [{ type: "image", payload: { url: "http://f6.photo.talk.zdn.vn/a" } }] }));
    await push(c, event("user_send_file", { msg_id: "m2", attachments: [{ type: "file", payload: { url: "https://f7.zdn.vn/doc", name: "bao-gia.docx", size: "8" } }] }));
    expect(inbound[0]!.text).toBe("mẫu này");
    expect(inbound[0]!.media![0]!.dataUrl).toMatch(/^data:image\/jpeg;base64,/);
    expect(inbound[1]!.media![0]).toMatchObject({ kind: "document", name: "bao-gia.docx", dataB64: Buffer.from("noi dung").toString("base64") });
    expect(logs.map((l) => [l.contentType, l.media?.localPath])).toEqual([["photo", join(dir, "nhan.jpg")], ["file", join(dir, "nhan.docx")]]);
  });

  it("không tải đính kèm ngoài Zalo, kể cả qua chuyển hướng", async () => {
    answer = (x) => (x.url.includes("chuyen.zdn.vn") ? new Response(null, { status: 302, headers: { location: "http://127.0.0.1/x" } }) : undefined);
    const c = make();
    await c.start();
    await push(c, event("user_send_image", { attachments: [{ type: "image", payload: { url: "http://169.254.169.254/x" } }] }));
    await push(c, event("user_send_image", { msg_id: "m2", attachments: [{ type: "image", payload: { url: "https://chuyen.zdn.vn/x" } }] }));
    expect(calls.some((x) => x.url.includes("169.254") || x.url.includes("127.0.0.1"))).toBe(false);
    expect(inbound.map((m) => m.media![0]!.note)).toEqual([expect.stringContaining("không được"), expect.stringContaining("không được")]);
  });

  it("gửi ảnh, tệp; ảnh quá 1 MB được nén; loại Zalo không nhận thì gửi link", async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(1_100_000)]);
    await writeFile(join(dir, "nho.png"), PNG);
    await writeFile(join(dir, "to.png"), big);
    await writeFile(join(dir, "hd.pdf"), "pdf");
    await writeFile(join(dir, "bang.xlsx"), "xlsx");
    const shrinkImage = vi.fn(async () => JPG);
    const c = make({}, { shrinkImage, publishFile: async (_p: string, n: string) => `https://penai.test/f/${n}` });
    await c.start();
    const ids = await c.sendManual({ threadId: USER, peerKind: "direct", filePaths: ["nho.png", "to.png", "hd.pdf", "bang.xlsx"].map((n) => join(dir, n)), source: "web", webUserId: "u1" });
    expect(ids).toEqual(["out1", "out2", "out3", "out4"]);
    expect(shrinkImage).toHaveBeenCalledTimes(1);
    const image = { attachment: { type: "template", payload: { template_type: "media", elements: [{ media_type: "image", attachment_id: "att1" }] } } };
    expect(sends().map((s) => s.message)).toEqual([image, image, { attachment: { type: "file", payload: { token: "ftok" } } }, { text: "📎 bang.xlsx: https://penai.test/f/bang.xlsx" }]);
    expect(logs.map((l) => l.contentType)).toEqual(["photo", "photo", "file", "file"]);
  });

  it("token sắp hết hạn: gia hạn, lưu cặp token mới, tin sau dùng token mới", async () => {
    const c = make({ expiresAt: Date.now() + 3600_000 });
    await c.start();
    await c.send({ chatKey: USER, text: "x" });
    const refresh = calls.filter((x) => x.url.includes("access_token"));
    expect(refresh).toHaveLength(1);
    expect(refresh[0]!.headers.secret_key).toBe("app-secret");
    expect(refresh[0]!.body).toEqual({ refresh_token: "rt1", app_id: APP, grant_type: "refresh_token" });
    expect(parseZaloOaCredentials(saved.at(-1)!)).toMatchObject({ accessToken: "at2", refreshToken: "rt2", oaSecretKey: OA_SECRET });
    expect(calls.at(-1)!.headers.access_token).toBe("at2");
  });

  it("Zalo báo token hết hiệu lực giữa chừng: nhiều tin cùng lúc chỉ gia hạn một lần rồi gửi lại", async () => {
    answer = (x) => (x.url.endsWith("/message/cs") && x.headers.access_token === "at1" ? { error: -216, message: "Access token is invalid" } : undefined);
    const c = make();
    await c.start();
    await Promise.all([c.send({ chatKey: USER, text: "a" }), c.send({ chatKey: USER, text: "b" })]);
    expect(calls.filter((x) => x.url.includes("access_token"))).toHaveLength(1);
    expect(logs).toHaveLength(2);
  });

  it("chưa lưu được token mới thì thử lại, không làm mất", async () => {
    let fail = 1;
    const c = make({ expiresAt: 1 }, { onSecretChanged: async (s: string) => { if (fail-- > 0) throw new Error("db"); saved.push(s); } });
    await c.start();
    await c.stop();
    expect(parseZaloOaCredentials(saved.at(-1)!).refreshToken).toBe("rt2");
  });

  it("refresh token bị từ chối: báo phải kết nối lại; lỗi mạng thì không", async () => {
    answer = (x) => (x.url.includes("access_token") ? { error: -14014, error_name: "Invalid refresh token" } : undefined);
    const c = make({ expiresAt: 1 });
    await c.start();
    await vi.waitFor(() => expect(c.status().authError).toContain("Refresh Token mới"));
    expect(c.isConnected()).toBe(false);
    await c.stop();

    answer = (x) => (x.url.includes("access_token") ? new Response("<html>", { status: 502 }) : undefined);
    const d = make();
    await d.start();
    (d as unknown as { creds: { expiresAt: number } }).creds.expiresAt = Date.now() + 1000;
    await d.tick();
    expect(d.status().refreshError).toContain("502");
    expect(d.isConnected()).toBe(true);
  });

  it("lỗi gửi (HTTP 200 kèm error) được ghi lại, không ghi Inbox là đã gửi", async () => {
    answer = (x) => (x.url.endsWith("/message/cs") ? { error: -230, message: "User has not interacted" } : undefined);
    const c = make();
    await c.start();
    await expect(c.sendManual({ threadId: USER, peerKind: "direct", text: "x", source: "web" })).rejects.toMatchObject({ platformRejected: true, message: expect.stringContaining("7 ngày") });
    expect(c.status().lastSendError).toContain("-230");
    expect(logs).toHaveLength(0);
  });

  it("gói không có OpenAPI: cảnh báo; nâng gói xong thì hết cảnh báo và tự đọc lại tên khách", async () => {
    let upgraded = false;
    answer = (x) => {
      if (x.url.includes("/getoa")) return { error: 0, data: { oaid: OA, package_name: upgraded ? "Tăng trưởng" : "Cơ bản" } };
      return upgraded || !x.url.includes("openapi.zalo.me") ? undefined : { error: -224, message: "upgrade" };
    };
    const onPeerProfile = vi.fn();
    reply = { kind: "reply", text: "Dạ có" };
    const c = make({}, { onPeerProfile, listUnnamedThreads: async () => [USER], onError: () => {} });
    await c.start();
    await c.recheck();
    expect(c.isConnected()).toBe(true);
    expect(c.warning()).toContain("(Cơ bản) không có OpenAPI");
    await push(c, event("user_send_text", { text: "có ai không" }));
    // Không biết tên thì không gửi mã số làm tên hội thoại (tránh đè tên đã có)
    expect(logs).toHaveLength(1);
    expect(logs[0]!.threadName).toBeUndefined();
    expect(onPeerProfile).not.toHaveBeenCalled();

    upgraded = true;
    await c.tick();
    await c.recheck();
    expect(c.warning()).toBeNull();
    expect(c.status().packageName).toBe("Tăng trưởng");
    expect(onPeerProfile).toHaveBeenCalledWith(expect.objectContaining({ threadId: USER, name: "Lan Anh" }));
  });

  it("đoán theo tên gói chỉ với gói chắc chắn không có OpenAPI", () => {
    for (const p of ["Cơ bản", "Tiêu chuẩn", "Gói OA Tiêu chuẩn"]) expect(zaloOaPlanWarning(p)).toBeTruthy();
    for (const p of ["Tăng trưởng", "Toàn diện", "Nâng cao", ""]) expect(zaloOaPlanWarning(p)).toBeNull();
  });

  it("tin OA gửi đi: của PenAI thì bỏ qua, người trực OA → app, lời chào tự động → api", async () => {
    const out = (id: string, sender: Record<string, unknown>) => event("oa_send_text", { msg_id: id, text: "hi" }, { sender: { id: OA, ...sender }, recipient: { id: USER } });
    const c = make();
    await c.start();
    await c.send({ chatKey: USER, text: "x" });
    logs = [];
    await push(c, out("out1", {}));
    await push(c, out("a1", { admin_id: "42" }));
    await push(c, out("a2", {}));
    expect(logs.map((l) => [l.msgId, l.threadId, l.source])).toEqual([["a1", USER, "app"], ["a2", USER, "api"]]);
    expect(inbound).toHaveLength(0);
  });

  it("kênh tạo từ bản cũ (chỉ có access token): báo kết nối lại, không nhận webhook", async () => {
    const c = new ZaloOaChannel({ id: "old", name: "cũ", token: "chuoi-token", config: {}, requirePairing: false, onInbound: async () => ({ kind: "ignore" }) });
    await c.start();
    expect(c.status().authError).toContain("Kết nối OA");
    expect(c.matches({ appId: APP, ids: [OA] })).toBe(false);
  });
});
