import { describe, expect, it } from "vitest";
import type { Message } from "zca-js";
import {
  loadZaloContactAliases,
  shouldHandleZaloGroup,
  trustedZaloMediaUrl,
  ZaloPersonalChannel,
} from "../src/zalo-personal.js";

describe("Zalo contact aliases", () => {

  it("rejects partial results rather than clearing aliases from unread pages", async () => {
    await expect(loadZaloContactAliases({ getAliasList: async (_count, page) => {
      if (page === 2) throw new Error("Zalo unavailable");
      return { updateTime: "0", items: Array.from({ length: 100 }, (_, i) => ({ userId: String(i), alias: "Saved" })) };
    } })).rejects.toThrow("Zalo unavailable");
  });
});

function groupData(patch: Record<string, unknown> = {}): Message["data"] {
  return {
    actionId: "1",
    msgId: "m1",
    cliMsgId: "c1",
    msgType: "webchat",
    uidFrom: "user-1",
    idTo: "group-1",
    dName: "Người dùng",
    ts: "1",
    status: 1,
    content: "xin chào",
    notify: "",
    ttl: 0,
    userId: "user-1",
    uin: "",
    topOut: "",
    topOutTimeOut: "",
    topOutImprTimeOut: "",
    propertyExt: undefined,
    paramsExt: { countUnread: 0, containType: 0, platformType: 0 },
    cmd: 0,
    st: 0,
    at: 0,
    realMsgId: "m1",
    quote: undefined,
    ...patch,
  } as Message["data"];
}

describe("Zalo Personal credentials", () => {

  it("dừng kênh lúc đang khôi phục phiên → không gắn listener (không để bản chạy ngầm)", async () => {
    const channel = new ZaloPersonalChannel({
      id: "zp-stop",
      name: "Zalo test",
      token: JSON.stringify({ imei: "imei", userAgent: "ua", cookie: [] }),
      config: { auto_reaction: "heart" },
      requirePairing: false,
      onInbound: async () => ({ kind: "ignore" }),
    });
    let releaseLogin!: () => void;
    const loginGate = new Promise<void>((resolve) => (releaseLogin = resolve));
    let listenerStarted = false;
    const api = {
      custom: () => {},
      fetchAccountInfo: async () => ({ profile: { userId: "1", displayName: "Bot" } }),
      listener: { on: () => {}, start: () => (listenerStarted = true), stop: () => {} },
    };
    (channel as unknown as { newZalo: () => unknown }).newZalo = () => ({
      login: async () => (await loginGate, api),
    });
    const starting = channel.start();
    await channel.stop();
    releaseLogin();
    await starting;
    expect(listenerStarted).toBe(false);
    expect(channel.status()).toMatchObject({ running: false, connected: false });
  });
});

describe("Zalo Personal group gating", () => {
  it("bỏ tin group thường khi bắt buộc mention", () => {
    expect(shouldHandleZaloGroup(groupData(), "bot-1", true)).toBe(false);
  });

  it("nhận @mention đích danh, không coi @all là mention bot", () => {
    expect(
      shouldHandleZaloGroup(
        groupData({ mentions: [{ uid: "bot-1", pos: 0, len: 4, type: 0 }] }),
        "bot-1",
        true,
      ),
    ).toBe(true);
    expect(
      shouldHandleZaloGroup(
        groupData({ mentions: [{ uid: "-1", pos: 0, len: 4, type: 1 }] }),
        "bot-1",
        true,
      ),
    ).toBe(false);
  });
});

describe("Zalo Personal safe mode", () => {
  const makeChannel = (config: Record<string, unknown> = {}) =>
    new ZaloPersonalChannel({
      id: "zp-safe",
      name: "Zalo safe",
      token: "{}",
      config,
      requirePairing: false,
      onInbound: async () => ({ kind: "ignore" }),
    });

  it("mặc định không có thread demo — status báo safe mode, danh sách trống", () => {
    const channel = makeChannel();
    expect(channel.status()).toMatchObject({
      safeMode: true,
      demoThreads: [],
      observedCount: 0,
    });
    expect(channel.listObserved()).toEqual([]);
  });

  it("chặn test message ngoài thread demo, cho thread được chỉ định", async () => {
    const channel = makeChannel({ demo_threads: ["group:g-demo"] });
    await expect(
      channel.sendTestMessage("g-khac", "group", "xin chào"),
    ).rejects.toThrow(/Chế độ an toàn Zalo/);
    // Thread demo hợp lệ: vượt qua gate an toàn, chỉ dừng ở bước chưa đăng nhập
    await expect(
      channel.sendTestMessage("g-demo", "group", "xin chào"),
    ).rejects.toThrow(/chưa đăng nhập/);
  });

  it("send() kiểm tra allowlist trước cả trạng thái đăng nhập (fail-closed)", async () => {
    const channel = makeChannel({ demo_threads: ["group:g-demo"] });
    await expect(
      channel.send({ chatKey: "group:g-khac", text: "hi" }),
    ).rejects.toThrow(/Chế độ an toàn Zalo/);
    await expect(
      channel.send({ chatKey: "group:g-demo", text: "hi" }),
    ).rejects.toThrow(/chưa đăng nhập/);
  });

  it("tắt yêu cầu pairing → DM mở (openDirect), nhóm ngoài demo vẫn chặn", async () => {
    const channel = makeChannel(); // requirePairing: false
    expect(channel.status().openDirect).toBe(true);
    // DM người lạ: vượt gate an toàn, chỉ dừng ở bước chưa đăng nhập
    await expect(
      channel.send({ chatKey: "direct:nguoi-la", text: "hi" }),
    ).rejects.toThrow(/chưa đăng nhập/);
    // Nhóm lạ: vẫn fail-closed — không mở nhóm tự do
    await expect(
      channel.send({ chatKey: "group:nhom-la", text: "hi" }),
    ).rejects.toThrow(/Chế độ an toàn Zalo/);
  });

  it("bật yêu cầu pairing → DM ngoài demo vẫn bị chặn fail-closed", async () => {
    const channel = new ZaloPersonalChannel({
      id: "zp-pair",
      name: "Zalo pairing",
      token: "{}",
      config: {},
      requirePairing: true,
      onInbound: async () => ({ kind: "ignore" }),
    });
    expect(channel.status().openDirect).toBe(false);
    await expect(
      channel.send({ chatKey: "direct:nguoi-la", text: "hi" }),
    ).rejects.toThrow(/Chế độ an toàn Zalo/);
  });
});

describe("Zalo Personal inbound media", () => {
  it("tin cậy CDN file/ảnh chat (*.zdn.vn) và avatar (*.zadn.vn), chỉ https", () => {
    expect(trustedZaloMediaUrl("https://f18-zpg.zdn.vn/123/bao-cao.xlsx?x=1")?.hostname).toBe(
      "f18-zpg.zdn.vn",
    );
    expect(trustedZaloMediaUrl("https://f47-photo.talk.zdn.vn/a.jpg")).not.toBeNull();
    expect(trustedZaloMediaUrl("https://s120-ava-talk.zadn.vn/a.jpg")).not.toBeNull();
    expect(trustedZaloMediaUrl("http://f18-zpg.zdn.vn/a.xlsx")).toBeNull();
    expect(trustedZaloMediaUrl("https://evil.example.com/zdn.vn/a.xlsx")).toBeNull();
    expect(trustedZaloMediaUrl("https://zdn.vn.evil.com/a.xlsx")).toBeNull();
    expect(trustedZaloMediaUrl("not a url")).toBeNull();
  });
});
