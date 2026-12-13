import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { PenaiConfigSchema } from "@penai/shared";
import { createDb, createSession, mapChannelSession, type DbHandle } from "@penai/db";
import { adminQuery, createTestFixtures, setupTestDatabase, TEST_APP_URL, type TestFixtures } from "@penai/db/testing";
import { createProviderRegistry } from "@penai/providers";
import { createDefaultToolRegistry } from "@penai/tools";
import { buildApp } from "../src/app.js";

let fx: TestFixtures;
let dbh: DbHandle;
let app: FastifyInstance;
let zalo: string;
let face: string;
let oldSession: string;

const call = (method: "GET" | "POST", url: string, key: string, payload?: object) =>
  app.inject({ method, url, headers: { authorization: `Bearer ${key}` }, ...(payload ? { payload } : {}) });

async function channel(ws: string, agent: string, kind: string, name: string): Promise<string> {
  const r = await adminQuery<{ id: string }>(
    `INSERT INTO channels (workspace_id, agent_id, kind, name, config, enabled) VALUES ($1, $2, $3, $4, '{}', false) RETURNING id`,
    [ws, agent, kind, name],
  );
  return r[0]!.id;
}
const inbox = (ws: string, ch: string, thread: string, source: string, text: string, at: string) =>
  adminQuery(
    `INSERT INTO inbox_messages (workspace_id, channel_id, thread_id, direction, source, sender_name, text, sent_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [ws, ch, thread, source === "peer" ? "in" : "out", source, source === "peer" ? "Lan" : "", text, at],
  );
async function say(session: string, seq: number, role: string, content: object, at: string) {
  await adminQuery(
    `INSERT INTO messages (workspace_id, session_id, role, content, seq, created_at) VALUES ($1,$2,$3,$4,$5,$6)`,
    [fx.wsA, session, role, JSON.stringify(content), seq, at],
  );
}

beforeAll(async () => {
  await setupTestDatabase();
  fx = await createTestFixtures();
  dbh = createDb(TEST_APP_URL);
  const config = PenaiConfigSchema.parse({
    dataDir: await mkdtemp(join(tmpdir(), "penai-ch-")),
    timezone: "Asia/Ho_Chi_Minh",
    providers: { default: { kind: "openai-compat", baseURL: "http://127.0.0.1:9" } },
  });
  app = buildApp({ db: dbh, providers: createProviderRegistry(config.providers), tools: createDefaultToolRegistry(), config });

  zalo = await channel(fx.wsA, fx.agentA, "zalo_personal", "Zalo CSKH");
  face = await channel(fx.wsA, fx.agentA, "facebook", "Fanpage");
  const other = await channel(fx.wsB, fx.agentB, "zalo_personal", "Zalo B");
  // 30/11 18:00 UTC = 01/12 giờ Việt Nam
  await inbox(fx.wsA, zalo, "2001", "peer", "tin tháng 11", "2026-11-30T10:00:00Z");
  await inbox(fx.wsA, zalo, "2001", "peer", "bao nhiêu tiền?", "2026-11-30T18:00:00Z");
  await inbox(fx.wsA, zalo, "2001", "agent", "dạ 500k", "2026-11-30T18:00:10Z");
  await inbox(fx.wsA, zalo, "2001", "web", "để em kiểm tra lại giá giúp chị", "2026-11-30T18:05:00Z");
  await inbox(fx.wsA, face, "3001", "peer", "shop ở đâu", "2026-12-02T02:00:00Z");
  await inbox(fx.wsB, other, "9001", "peer", "bí mật B", "2026-12-02T02:00:00Z");

  // Phiên Zalo, sau đó khách gõ /new
  const ctx = { workspaceId: fx.wsA, userId: fx.wsA, role: "operator" as const };
  oldSession = (await createSession(dbh.db, ctx, { agentId: fx.agentA, title: "zalo_personal:Lan" })).id;
  await mapChannelSession(dbh.db, ctx, zalo, "direct:2001", oldSession);
  const t = (s: number) => `2026-11-30T18:00:${String(s).padStart(2, "0")}Z`;
  await say(oldSession, 1, "user", { kind: "text", text: "gói cơ bản giá bao nhiêu tiền một tháng" }, t(0));
  await say(oldSession, 2, "assistant", { kind: "assistant", text: "Dạ em chưa có thông tin giá.", toolCalls: [] }, t(5));
  await say(oldSession, 3, "user", { kind: "text", text: "giá gói cơ bản bao nhiêu tiền một tháng vậy" }, t(10));
  await say(oldSession, 4, "assistant", { kind: "assistant", text: "Dạ 500k.", toolCalls: [] }, t(15));
  const fresh = await createSession(dbh.db, ctx, { agentId: fx.agentA, title: "zalo_personal:Lan" });
  await mapChannelSession(dbh.db, ctx, zalo, "direct:2001", fresh.id);
  await createSession(dbh.db, ctx, { agentId: fx.agentA, title: "web" });
});

afterAll(async () => {
  await app.close();
  await dbh.close();
});

describe("GET /v1/inbox/export", () => {
  it("lấy cả kênh theo ngày giờ Việt Nam, ghi rõ ai nói; không lẫn kênh / workspace khác", async () => {
    const r = await call("GET", "/v1/inbox/export?channel=Zalo%20CSKH&from=2026-12-01&to=2026-12-01", fx.keys.aOperator);
    expect(r.statusCode, r.body).toBe(200);
    const j = r.json() as { total: number; totalMessages: number; threads: Array<{ threadId: string; messages: Array<{ from: string; text: string }> }> };
    expect([j.total, j.totalMessages]).toEqual([1, 3]);
    expect(j.threads[0]!.messages.map((m) => m.from)).toEqual(["customer", "ai", "staff"]);

    const all = await call("GET", "/v1/inbox/export?format=md&limit=1", fx.keys.aOperator);
    expect(all.headers["x-penai-total"]).toBe("2");
    expect(all.headers["x-penai-next-offset"]).toBe("1");
    expect(all.body).toContain("shop ở đâu");
    expect(all.body).not.toContain("bí mật B");
    expect((await call("GET", "/v1/inbox/export?channel=khong-co", fx.keys.aOperator)).statusCode).toBe(404);
    expect((await call("GET", "/v1/inbox/export", fx.keys.aViewer)).statusCode).toBe(403);
  });
});

describe("phiên agent theo kênh + xem lại", () => {
  it("khách gõ /new thì phiên cũ vẫn thuộc kênh", async () => {
    const j = (await call("GET", "/v1/sessions?channel=zalo_personal", fx.keys.aOperator)).json() as { total: number; sessions: Array<{ id: string; channel: { id: string } }> };
    expect(j.total).toBe(2);
    expect(j.sessions.find((s) => s.id === oldSession)?.channel.id).toBe(zalo);
  });

  it("tìm đúng chỗ cần xem lại, gồm 👎 và người trả lời thay", async () => {
    expect((await call("POST", `/v1/sessions/${oldSession}/feedback`, fx.keys.aOperator, { seq: 3, rating: "down" })).statusCode).toBe(404);
    expect((await call("POST", `/v1/sessions/${oldSession}/feedback`, fx.keys.aOperator, { seq: 2, rating: "down", note: "thiếu giá" })).statusCode).toBe(200);
    const r = await call("GET", "/v1/sessions/review?from=2026-12-01", fx.keys.aOperator);
    expect(r.statusCode, r.body).toBe(200);
    const j = r.json() as { sessions: Array<{ sessionId: string; findings: Array<{ signal: string }> }> };
    expect(j.sessions.map((s) => s.sessionId)).toEqual([oldSession]);
    expect(new Set(j.sessions[0]!.findings.map((f) => f.signal))).toEqual(new Set(["no_answer", "thumbs_down", "repeated_question", "human_takeover"]));
  });
});

describe("khóa API giới hạn phạm vi", () => {
  it("khóa chỉ đọc lịch sử: đọc được chat, không chat / sửa / xem phần khác", async () => {
    const key = ((await call("POST", "/v1/api-keys", fx.keys.aAdmin, { name: "phan-tich", scope: "history" })).json() as { apiKey: string }).apiKey;
    for (const url of ["/v1/inbox/export", "/v1/sessions/export", "/v1/sessions/review", "/v1/agents"]) expect((await call("GET", url, key)).statusCode, url).toBe(200);
    expect((await call("GET", "/v1/contacts", key)).statusCode).toBe(403);
    expect((await call("POST", "/v1/chat", key, {})).statusCode).toBe(403);
    expect((await call("POST", `/v1/sessions/${oldSession}/feedback`, key, { seq: 2, rating: "up" })).statusCode).toBe(403);
  });

  it("khóa giới hạn agent chỉ thấy kênh và phiên của agent đó", async () => {
    const a2 = (
      await adminQuery<{ id: string }>(
        `INSERT INTO agents (workspace_id, key, name, system_prompt, provider, model) VALUES ($1, 'khac', 'Khác', 'x', 'default', 'm') RETURNING id`,
        [fx.wsA],
      )
    )[0]!.id;
    expect((await call("POST", "/v1/api-keys", fx.keys.aAdmin, { name: "sai", agentIds: [fx.agentB] })).statusCode).toBe(400);
    const key = ((await call("POST", "/v1/api-keys", fx.keys.aAdmin, { name: "a2", scope: "history", agentIds: [a2] })).json() as { apiKey: string }).apiKey;
    expect((await call("GET", "/v1/inbox/export", key)).statusCode).toBe(403);
    expect((await call("GET", "/v1/sessions?limit=5", key)).json()).toMatchObject({ total: 0 });
  });
});
