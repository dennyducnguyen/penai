import { createHmac } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MetaPageChannel,
  serializeMetaCredentials,
  verifyHubSignature,
  verifyMetaAppSignature,
  type ChannelMessageLog,
  type InboundMessage,
  type RunHooks,
} from "../src/index.js";

const SECRET = "psec_test";
const codePayload = {
  v: 1,
  platform: "facebook",
  page_id: "1065",
  page_name: "Thời Trang KOS",
  page_access_token: "EAA-old",
  penai_secret: SECRET,
  hoiai_url: "https://chat.hoiai.vn",
  register_webhook_endpoint: "https://chat.hoiai.vn/api/facebook/penai/register-webhook",
  refresh_token_endpoint: "https://chat.hoiai.vn/api/facebook/penai/token",
};
const sign = (body: string) => "sha256=" + createHmac("sha256", SECRET).update(body).digest("hex");

describe("chữ ký webhook", () => {
  const body = JSON.stringify({ object: "page", entry: [] });
  it("bản 1: HMAC trên body gốc", () => {
    expect(verifyHubSignature(body, { signature: sign(body) }, SECRET)).toBe(true);
    expect(verifyHubSignature(body + " ", { signature: sign(body) }, SECRET)).toBe(false);
    expect(verifyHubSignature(body, { signature: sign(body) }, "khac")).toBe(false);
    expect(verifyHubSignature(body, {}, SECRET)).toBe(false);
  });
  it("bản 2: kèm thời điểm, quá 5 phút thì từ chối", () => {
    const now = Date.UTC(2026, 10, 8, 10, 0, 0);
    const ts = String(Math.floor(now / 1000));
    const v2 = "sha256=" + createHmac("sha256", SECRET).update(`${ts}.${body}`).digest("hex");
    expect(verifyHubSignature(body, { signatureV2: v2, timestamp: ts }, SECRET, now)).toBe(true);
    expect(verifyHubSignature(body, { signatureV2: v2, timestamp: ts }, SECRET, now + 10 * 60_000)).toBe(false);
    // Có chữ ký bản 2 sai thì không lùi về bản 1
    expect(verifyHubSignature(body, { signatureV2: "sha256=00", timestamp: ts, signature: sign(body) }, SECRET, now)).toBe(false);
  });
});

describe("MetaPageChannel", () => {
  type Call = { url: string; method: string; body: unknown };
  let calls: Call[];
  let logs: ChannelMessageLog[];
  let inbound: InboundMessage[];
  let reply: (m: InboundMessage, h?: RunHooks) => Promise<{ kind: "reply"; text: string; media?: string[] } | { kind: "ignore" }>;
  let secretSaved: string[];
  let graphFail: ((c: Call) => Response | null) | null;
  let midN: number;
  let dir: string;

  function make(kind: "facebook" | "instagram" = "facebook") {
    const ch = new MetaPageChannel(kind, {
      id: "ch1",
      name: "KOS",
      token: serializeMetaCredentials({ pageAccessToken: "EAA-old", penaiSecret: SECRET }),
      config: { pageId: "1065", pageName: "Thời Trang KOS", igAccountId: "1784", igUsername: "kos", refreshEndpoint: codePayload.refresh_token_endpoint },
      requirePairing: false,
      onInbound: async (m, h) => {
        inbound.push(m);
        return reply(m, h);
      },
      onMessageLog: (e) => logs.push(e),
      onSecretChanged: async (s) => void secretSaved.push(s),
      publishFile: async (_p, name) => `https://penai.test/f/${name}`,
    });
    ch.echoGraceMs = 30;
    return ch;
  }

  beforeEach(async () => {
    calls = [];
    logs = [];
    inbound = [];
    secretSaved = [];
    graphFail = null;
    midN = 0;
    reply = async () => ({ kind: "reply", text: "**Dạ** shop chào bạn" });
    dir = await mkdtemp(join(tmpdir(), "penai-meta-"));
    vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      let body: unknown = init?.body;
      if (typeof body === "string") body = JSON.parse(body);
      const call = { url, method, body };
      calls.push(call);
      if (url.startsWith("https://chat.hoiai.vn/api/facebook/penai/token")) {
        return new Response(JSON.stringify({ success: true, data: { page_access_token: "EAA-new" } }), { status: 200 });
      }
      if (url.includes("scontent.xx.fbcdn.net")) {
        return new Response(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]), { status: 200, headers: { "content-type": "image/jpeg" } });
      }
      const failed = graphFail?.(call);
      if (failed) return failed;
      if (url.includes("/messages") && method === "POST") {
        const b = body as { sender_action?: string } | FormData;
        if (b && !(b instanceof FormData) && b.sender_action) return new Response(JSON.stringify({ recipient_id: "u1" }), { status: 200 });
        return new Response(JSON.stringify({ recipient_id: "u1", message_id: `mid.out${++midN}` }), { status: 200 });
      }
      if (/\/u1\?/.test(url)) return new Response(JSON.stringify({ name: "Nguyễn Văn A", profile_pic: "https://scontent.xx.fbcdn.net/p.jpg" }), { status: 200 });
      return new Response(JSON.stringify({ id: "1065", name: "Thời Trang KOS" }), { status: 200 });
    });
  });
  afterEach(async () => {
    vi.unstubAllGlobals();
    await rm(dir, { recursive: true, force: true });
  });

  const hook = (ch: MetaPageChannel, payload: unknown) => {
    const raw = JSON.stringify(payload);
    return ch.handleWebhook(raw, { signature: sign(raw) });
  };
  const msg = (text: string, mid = "m1") => ({ object: "page", entry: [{ id: "1065", messaging: [{ sender: { id: "u1" }, recipient: { id: "1065" }, timestamp: 1000, message: { mid, text } }] }] });
  const sentMessages = () => calls.filter((c) => c.url.includes("/1065/messages") && !(c.body as { sender_action?: string })?.sender_action);

  it("từ chối chữ ký sai / kênh tắt", async () => {
    const ch = make();
    const raw = JSON.stringify(msg("hi"));
    expect(ch.handleWebhook(raw, { signature: sign(raw) }).status).toBe(503);
    await ch.start();
    expect(ch.handleWebhook(raw, { signature: "sha256=abc" }).status).toBe(401);
    expect(ch.handleWebhook(raw, { signature: sign(raw) }).status).toBe(200);
    await ch.idle();
  });

  it("nhận tin → ghi Inbox, AI trả lời chữ trơn, ghi tin AI; gửi trùng mid không xử lý lại", async () => {
    const ch = make();
    await ch.start();
    hook(ch, msg("Áo còn size M không?"));
    hook(ch, msg("Áo còn size M không?"));
    await ch.idle();
    expect(inbound).toHaveLength(1);
    expect(inbound[0]).toMatchObject({ chatKey: "u1", senderName: "Nguyễn Văn A", text: "Áo còn size M không?", peerKind: "direct" });
    const sent = sentMessages();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.body).toMatchObject({ recipient: { id: "u1" }, messaging_type: "RESPONSE", message: { text: "Dạ shop chào bạn" } });
    expect(sent[0]!.url).toContain("access_token=EAA-old");
    expect(logs.map((l) => [l.direction, l.source, l.msgId])).toEqual([["in", "peer", "m1"], ["out", "agent", "mid.out1"]]);
  });

  it("AI tạm im (runtime trả ignore) → không gửi gì, không 'đã xem'", async () => {
    reply = async () => ({ kind: "ignore" });
    const ch = make();
    await ch.start();
    hook(ch, msg("hi"));
    await ch.idle();
    expect(calls.filter((c) => c.url.includes("/messages"))).toHaveLength(0);
    expect(logs).toHaveLength(1);
  });

  it("tin dội lại của chính PenAI bỏ qua; người trả lời trên Meta Business Suite → ghi 'app' kèm nguồn", async () => {
    const ch = make();
    await ch.start();
    hook(ch, msg("hi"));
    await ch.idle();
    const echo = (mid: string, appId?: number) => ({ object: "page", entry: [{ id: "1065", messaging: [{ sender: { id: "1065" }, recipient: { id: "u1" }, timestamp: 2000, message: { mid, text: "Nhân viên trả lời", is_echo: true, ...(appId ? { app_id: appId } : {}) } }] }] });
    hook(ch, echo("mid.out1", 123));
    hook(ch, echo("mid.human", 263902037430900));
    hook(ch, echo("mid.human", 263902037430900));
    await ch.idle();
    const human = logs.filter((l) => l.source === "app");
    expect(human).toHaveLength(1);
    expect(human[0]).toMatchObject({ direction: "out", threadId: "u1", msgId: "mid.human", text: "Nhân viên trả lời", meta: { via: "Meta Business Suite / hộp thư Trang" } });
    expect(inbound).toHaveLength(1);
  });

  it("token hết hạn (190) → xin token mới từ hub, lưu lại, gửi lại", async () => {
    let first = true;
    graphFail = (c) => {
      if (c.url.includes("/messages") && c.url.includes("EAA-old") && first) {
        first = false;
        return new Response(JSON.stringify({ error: { message: "Session has expired", code: 190 } }), { status: 400 });
      }
      return null;
    };
    const ch = make();
    await ch.start();
    const ids = await ch.sendManual({ threadId: "u1", peerKind: "direct", text: "Chào", source: "web", webUserId: "w1" });
    expect(ids).toEqual(["mid.out1"]);
    expect(JSON.parse(secretSaved[0]!)).toEqual({ pageAccessToken: "EAA-new", penaiSecret: SECRET });
    expect(calls.at(-1)!.url).toContain("access_token=EAA-new");
    expect(logs.at(-1)).toMatchObject({ source: "web", webUserId: "w1", text: "Chào" });
  });

  it("nhân viên trả lời khi quá 24 giờ → thử lại bằng HUMAN_AGENT; vẫn lỗi thì báo rõ", async () => {
    graphFail = (c) => {
      const b = c.body as { messaging_type?: string };
      if (c.url.includes("/messages") && b?.messaging_type === "RESPONSE") {
        return new Response(JSON.stringify({ error: { message: "(#10) This message is sent outside of allowed window.", code: 10, error_subcode: 2018278 } }), { status: 400 });
      }
      return null;
    };
    const ch = make();
    await ch.start();
    await ch.sendManual({ threadId: "u1", peerKind: "direct", text: "Chào lại", source: "web" });
    expect(calls.at(-1)!.body).toMatchObject({ messaging_type: "MESSAGE_TAG", tag: "HUMAN_AGENT" });
    graphFail = (c) => (c.url.includes("/messages") ? new Response(JSON.stringify({ error: { message: "outside of allowed window", code: 10 } }), { status: 400 }) : null);
    await expect(ch.sendManual({ threadId: "u1", peerKind: "direct", text: "x", source: "web" })).rejects.toThrow(/24 giờ/);
    await expect(ch.sendManual({ threadId: "u1", peerKind: "direct", text: "x", source: "agent" })).rejects.toThrow(/24 giờ/);
  });
});

describe("Bình luận, app riêng, thao tác Trang", () => {
  type Call = { url: string; method: string; body: unknown };
  let calls: Call[];
  let logs: ChannelMessageLog[];
  let inbound: InboundMessage[];
  let reply: (m: InboundMessage) => Promise<{ kind: "reply"; text: string } | { kind: "ignore" }>;
  let n: number;
  let dir: string;
  const APP_SECRET = "abcdef0123456789abcdef0123456789";

  function make(kind: "facebook" | "instagram" = "facebook", config: Record<string, unknown> = {}) {
    const ch = new MetaPageChannel(kind, {
      id: "chA",
      name: "KOS",
      token: serializeMetaCredentials({ pageAccessToken: "EAA-app", penaiSecret: "", appSecret: APP_SECRET }),
      config: { mode: "app", metaAppId: "app-row", pageId: "1065", pageName: "Thời Trang KOS", igAccountId: "1784", igUsername: "kos", ...config },
      requirePairing: false,
      onInbound: async (m) => {
        inbound.push(m);
        return reply(m);
      },
      onMessageLog: (e) => logs.push(e),
      publishFile: async (_p, name) => `https://penai.test/f/${name}`,
    });
    ch.echoGraceMs = 20;
    return ch;
  }
  const feed = (value: Record<string, unknown>) => ({
    object: "page",
    entry: [{ id: "1065", time: 1700000000, changes: [{ field: "feed", value: { item: "comment", verb: "add", post_id: "1065_99", created_time: 1700000000, ...value } }] }],
  });

  beforeEach(async () => {
    calls = [];
    logs = [];
    inbound = [];
    n = 0;
    reply = async () => ({ kind: "reply", text: "Dạ áo còn size M ạ" });
    dir = await mkdtemp(join(tmpdir(), "penai-meta2-"));
    vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      let body: unknown = init?.body;
      if (typeof body === "string") body = JSON.parse(body);
      calls.push({ url, method, body });
      const path = new URL(url).pathname.replace("/v22.0", "");
      const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200 });
      if (method === "GET" && path === "/1065_99") return json({ message: "Áo thun trắng giảm 20% cuối tuần", permalink_url: "https://facebook.com/p/99" });
      if (method === "POST" && /\/comments$|\/replies$/.test(path)) return json({ id: `c.ai${++n}` });
      if (method === "POST" && path === "/1065/messages") return json({ recipient_id: "psid-77", message_id: `mid.p${++n}` });
      if (method === "POST" && path === "/1065/feed") return json({ id: "1065_500" });
      if (method === "POST" && path === "/1065/photos") return json({ id: `ph${++n}`, post_id: "1065_501" });
      if (method === "POST" && path === "/1784/media") return json({ id: `cont${++n}` });
      if (method === "POST" && path === "/1784/media_publish") return json({ id: "ig-post-1" });
      if (method === "GET" && path === "/1065/posts")
        return json({ data: [{ id: "1065_99", message: "Áo", created_time: "2026-11-08T00:00:00+0000", permalink_url: "https://fb/p", comments: { summary: { total_count: 3 } }, reactions: { summary: { total_count: 9 } } }] });
      if (method === "GET" && path === "/1065/insights") return json({ data: [{ name: "page_impressions_unique", title: "Reach", values: [{ value: 12, end_time: "2026-11-07T08:00:00+0000" }] }] });
      return json({ id: "x", permalink_url: "https://fb/x" });
    });
  });
  afterEach(async () => {
    vi.unstubAllGlobals();
    await rm(dir, { recursive: true, force: true });
  });

  it("khách bình luận → Inbox (hội thoại bài viết), AI trả lời công khai + nhắn riêng, ghi đúng nguồn", async () => {
    const ch = make();
    await ch.start();
    ch.ingest(feed({ comment_id: "99_1", message: "Còn size M không shop?", from: { id: "u9", name: "Lan" } }));
    await ch.idle();
    expect(inbound[0]).toMatchObject({ chatKey: "cmt:1065_99:u9", inboxThreadId: "post:1065_99", senderName: "Lan" });
    expect(inbound[0]!.text).toContain("Áo thun trắng giảm 20%");
    expect(logs[0]).toMatchObject({
      threadId: "post:1065_99",
      peerKind: "group",
      direction: "in",
      text: "Còn size M không shop?",
      meta: { commentId: "99_1" },
      threadName: "📝 Áo thun trắng giảm 20% cuối tuần",
    });
    const pub = calls.find((c) => c.method === "POST" && c.url.includes("/99_1/comments"))!;
    expect(pub.body).toEqual({ message: "Dạ áo còn size M ạ" });
    expect(pub.url).toContain("appsecret_proof=" + createHmac("sha256", APP_SECRET).update("EAA-app").digest("hex"));
    const priv = calls.find((c) => c.method === "POST" && c.url.includes("/1065/messages"))!;
    expect(priv.body).toEqual({ recipient: { comment_id: "99_1" }, message: { text: "Dạ áo còn size M ạ" } });
    expect(logs.filter((l) => l.direction === "out").map((l) => [l.threadId, l.source])).toEqual([
      ["post:1065_99", "agent"],
      ["psid-77", "agent"],
    ]);
    // Meta báo lại bình luận của chính Trang (do AI vừa đăng) → không ghi trùng
    ch.ingest(feed({ comment_id: "c.ai1", message: "Dạ áo còn size M ạ", from: { id: "1065", name: "Thời Trang KOS" } }));
    await ch.idle();
    expect(logs.filter((l) => l.direction === "out")).toHaveLength(2);
  });

  it("rớt mạng khi gửi câu trả lời → tự thử lại; hỏng hẳn thì KHÔNG thay bằng lời xin lỗi", async () => {
    const base = globalThis.fetch;
    let fails = 1;
    vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
      const u = new URL(String(input));
      const body = typeof init?.body === "string" ? init.body : "";
      if (u.pathname.endsWith("/1065/messages") && body.includes('"text"') && fails > 0) {
        fails--;
        throw new TypeError("fetch failed");
      }
      return base(input, init);
    });
    const ch = make();
    await ch.start();
    ch.ingest({ object: "page", entry: [{ id: "1065", messaging: [{ sender: { id: "u5" }, recipient: { id: "1065" }, timestamp: 1, message: { mid: "m.r1", text: "Còn hàng?" } }] }] });
    await ch.idle();
    const texts = calls.filter((c) => c.method === "POST" && (c.body as { message?: { text?: string } })?.message?.text).map((c) => (c.body as { message: { text: string } }).message.text);
    expect(texts).toEqual(["Dạ áo còn size M ạ"]);

    calls = [];
    fails = 99;
    const errors: string[] = [];
    const ch2 = new MetaPageChannel("facebook", {
      id: "chR", name: "KOS", token: serializeMetaCredentials({ pageAccessToken: "t", penaiSecret: "", appSecret: APP_SECRET }),
      config: { mode: "app", pageId: "1065" }, requirePairing: false,
      onInbound: async () => ({ kind: "reply", text: "Câu trả lời" }),
      onError: (e) => errors.push(e.message),
    });
    await ch2.start();
    ch2.ingest({ object: "page", entry: [{ id: "1065", messaging: [{ sender: { id: "u6" }, recipient: { id: "1065" }, timestamp: 1, message: { mid: "m.r2", text: "hi" } }] }] });
    await ch2.idle();
    expect(errors.some((m) => m.includes("Gửi trả lời") && m.includes("fetch failed"))).toBe(true);
    expect(calls.some((c) => JSON.stringify(c.body ?? "").includes("hệ thống đang bận"))).toBe(false);
  }, 20_000);

  it("chữ ký webhook gửi thẳng từ Meta (X-Hub-Signature-256)", () => {
    const body = JSON.stringify({ object: "page", entry: [] });
    const sig = "sha256=" + createHmac("sha256", APP_SECRET).update(body).digest("hex");
    expect(verifyMetaAppSignature(body, sig, APP_SECRET)).toBe(true);
    expect(verifyMetaAppSignature(body + " ", sig, APP_SECRET)).toBe(false);
    expect(verifyMetaAppSignature(body, undefined, APP_SECRET)).toBe(false);
  });
});
