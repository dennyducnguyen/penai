import { describe, expect, it } from "vitest";
import { TeamsChannel, parseTeamsActivity, verifyTeamsJwt } from "../src/teams.js";
import type { ChannelDeps } from "../src/types.js";

const deps = (over: Partial<ChannelDeps> = {}): ChannelDeps => ({
  id: "ch-teams",
  name: "PenAI Teams",
  token: "secret",
  config: { appId: "11111111-2222-4333-8444-555555555555", tenantId: "35ee052b-x" },
  requirePairing: true,
  onInbound: async () => ({ kind: "ignore" as const }),
  ...over,
});

describe("parseTeamsActivity", () => {
  const base = {
    type: "message",
    serviceUrl: "https://smba.trafficmanager.net/apac/",
    from: { id: "29:user1", name: "Nguyễn Văn A" },
    recipient: { id: "28:11111111-2222-4333-8444-555555555555" },
  };

  it("channel/group: strip tag <at> và set mentioned theo entities", () => {
    const msg = parseTeamsActivity("ch-teams", {
      ...base,
      text: "<at>PenAI Teams</at> báo cáo doanh số",
      conversation: { id: "19:xyz@thread.tacv2;messageid=1", conversationType: "channel" },
      entities: [
        { type: "mention", mentioned: { id: "28:11111111-2222-4333-8444-555555555555", name: "PenAI Teams" } },
      ],
    });
    expect(msg!.text).toBe("báo cáo doanh số");
    expect(msg!.peerKind).toBe("group");
    expect(msg!.mentioned).toBe(true);
  });
});

describe("send theo senderId (tin chào mừng pairing)", () => {
  it("map senderId → conversation.id từ inbound; gửi tới đúng hội thoại", async () => {
    const ch = new TeamsChannel(deps());
    const posted: Array<{ chatKey: string }> = [];
    ch.postActivity = async (chatKey, _activity) => {
      posted.push({ chatKey });
      return "id-1";
    };
    ch.noteActivity({
      type: "message",
      serviceUrl: "https://smba.trafficmanager.net/apac/",
      from: { id: "29:user1" },
      conversation: { id: "a:1conv", conversationType: "personal" },
    });
    // approve pairing gửi theo external_user_id ("29:...") — phải resolve về "a:1conv"
    await ch.send({ chatKey: "29:user1", text: "Chào mừng!" });
    expect(posted[0]!.chatKey).toBe("a:1conv");
    // conversation id thật thì gửi thẳng
    await ch.send({ chatKey: "a:1conv", text: "tin thường" });
    expect(posted[1]!.chatKey).toBe("a:1conv");
  });
});

describe("verifyTeamsJwt — fail-closed", () => {
  const appId = "11111111-2222-4333-8444-555555555555";
  it("thiếu header / sai định dạng / JWT rác → false", async () => {
    expect(await verifyTeamsJwt(undefined, appId, "")).toBe(false);
    expect(await verifyTeamsJwt("Basic abc", appId, "")).toBe(false);
    expect(await verifyTeamsJwt("Bearer khong-phai-jwt", appId, "")).toBe(false);
    const fake = [
      Buffer.from(JSON.stringify({ alg: "none" })).toString("base64url"),
      Buffer.from(JSON.stringify({ aud: appId, iss: "https://api.botframework.com", exp: 9999999999 })).toString("base64url"),
      "sig",
    ].join(".");
    expect(await verifyTeamsJwt(`Bearer ${fake}`, appId, "")).toBe(false); // alg none bị chặn
  });
  it("aud/iss sai → false trước khi cần fetch key", async () => {
    const mk = (payload: Record<string, unknown>) =>
      "Bearer " +
      [
        Buffer.from(JSON.stringify({ alg: "RS256", kid: "k1" })).toString("base64url"),
        Buffer.from(JSON.stringify(payload)).toString("base64url"),
        "c2ln",
      ].join(".");
    expect(
      await verifyTeamsJwt(mk({ aud: "app-khac", iss: "https://api.botframework.com", exp: 9999999999 }), appId, ""),
    ).toBe(false);
    expect(
      await verifyTeamsJwt(mk({ aud: appId, iss: "https://ke-gian.example.com", exp: 9999999999 }), appId, ""),
    ).toBe(false);
    expect(
      await verifyTeamsJwt(mk({ aud: appId, iss: "https://api.botframework.com", exp: 1 }), appId, ""),
    ).toBe(false);
  });
});
