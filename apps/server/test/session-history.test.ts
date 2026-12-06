import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { PenaiConfigSchema } from "@penai/shared";
import { createDb, type DbHandle } from "@penai/db";
import {
  adminQuery,
  createTestFixtures,
  setupTestDatabase,
  TEST_APP_URL,
  type TestFixtures,
} from "@penai/db/testing";
import { createProviderRegistry } from "@penai/providers";
import { createDefaultToolRegistry } from "@penai/tools";
import { buildApp } from "../src/app.js";
import { parseBound, toExportMessages } from "../src/session-history.js";

let fx: TestFixtures;
let dbh: DbHandle;
let app: FastifyInstance;
let agent2: string;
const ids: Record<string, string> = {};

const auth = (key: string) => ({ authorization: `Bearer ${key}` });

/** Tạo phiên + tin nhắn với giờ cố định (bằng quyền admin, bỏ qua RLS). */
async function seedSession(
  name: string,
  ws: string,
  agentId: string,
  msgs: Array<{ role: string; content: unknown; at: string }>,
) {
  const s = await adminQuery<{ id: string }>(
    `INSERT INTO sessions (workspace_id, agent_id, title, updated_at) VALUES ($1, $2, $3, $4) RETURNING id`,
    [ws, agentId, name, msgs[msgs.length - 1]!.at],
  );
  const id = s[0]!.id;
  let seq = 1;
  for (const m of msgs) {
    await adminQuery(
      `INSERT INTO messages (workspace_id, session_id, role, content, seq, created_at) VALUES ($1, $2, $3, $4, $5, $6)`,
      [ws, id, m.role, JSON.stringify(m.content), seq++, m.at],
    );
  }
  ids[name] = id;
}

const user = (text: string, at: string) => ({ role: "user", content: { kind: "text", text }, at });
const bot = (text: string | null, at: string, toolCalls: unknown[] = []) => ({
  role: "assistant",
  content: { kind: "assistant", text, toolCalls },
  at,
});

beforeAll(async () => {
  await setupTestDatabase();
  fx = await createTestFixtures();
  dbh = createDb(TEST_APP_URL);
  const dataDir = await mkdtemp(join(tmpdir(), "penai-hist-"));
  const config = PenaiConfigSchema.parse({
    dataDir,
    timezone: "Asia/Ho_Chi_Minh",
    providers: { default: { kind: "openai-compat", baseURL: "http://127.0.0.1:9" } },
  });
  app = buildApp({
    db: dbh,
    providers: createProviderRegistry(config.providers),
    tools: createDefaultToolRegistry(),
    config,
  });

  agent2 = (
    await adminQuery<{ id: string }>(
      `INSERT INTO agents (workspace_id, key, name, system_prompt, provider, model)
       VALUES ($1, 'ban-hang', 'Bán hàng', 'x', 'default', 'mock-model') RETURNING id`,
      [fx.wsA],
    )
  )[0]!.id;

  // Giờ UTC; Việt Nam = UTC+7. 2026-11-30T18:00Z = 01:00 ngày 01/12 giờ VN.
  await seedSession("thang11", fx.wsA, fx.agentA, [
    user("hỏi tháng 11", "2026-11-20T03:00:00Z"),
    bot("đáp tháng 11", "2026-11-20T03:00:05Z"),
  ]);
  await seedSession("vat-thang", fx.wsA, fx.agentA, [
    user("tin cũ", "2026-11-29T03:00:00Z"),
    bot("đáp cũ", "2026-11-29T03:00:05Z"),
    user("tin đầu tháng 12", "2026-11-30T18:00:00Z"),
    bot(null, "2026-11-30T18:00:02Z", [{ id: "c1", name: "vault_search", args: { q: "giá" } }]),
    { role: "tool", content: { kind: "tool_result", toolCallId: "c1", name: "vault_search", result: "bảng giá…", isError: false }, at: "2026-11-30T18:00:03Z" },
    bot("đáp đầu tháng 12", "2026-11-30T18:00:05Z"),
  ]);
  await seedSession("ban-hang", fx.wsA, agent2, [
    user("báo giá", "2026-12-02T02:00:00Z"),
    bot("giá là…", "2026-12-02T02:00:05Z"),
  ]);
  await seedSession("ws-b", fx.wsB, fx.agentB, [user("bí mật B", "2026-12-02T02:00:00Z")]);
});

afterAll(async () => {
  await app.close();
  await dbh.close();
});

describe("parseBound", () => {
  it("ngày YYYY-MM-DD theo múi giờ; to tính trọn ngày", () => {
    expect(parseBound("2026-12-01", "from", "Asia/Ho_Chi_Minh")!.toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(parseBound("2026-12-01", "to", "Asia/Ho_Chi_Minh")!.toISOString()).toBe("2026-12-01T17:00:00.000Z");
    expect(parseBound("2026-12-01T08:00:00+07:00", "from", "UTC")!.toISOString()).toBe("2026-12-01T01:00:00.000Z");
    expect(parseBound("", "from", "UTC")).toBeUndefined();
    expect(() => parseBound("hôm qua", "from", "UTC")).toThrow();
  });
});

describe("toExportMessages", () => {
  it("mặc định bỏ kết quả tool và lượt chỉ gọi tool", () => {
    const at = new Date();
    const rows = [
      { sessionId: "s", seq: 1, role: "user" as const, content: { kind: "text" as const, text: "a" }, createdAt: at },
      { sessionId: "s", seq: 2, role: "assistant" as const, content: { kind: "assistant" as const, text: null, toolCalls: [{ id: "1", name: "t", args: {} }] }, createdAt: at },
      { sessionId: "s", seq: 3, role: "tool" as const, content: { kind: "tool_result" as const, toolCallId: "1", name: "t", result: "x".repeat(3000), isError: false }, createdAt: at },
    ];
    expect(toExportMessages(rows, false).map((m) => m.seq)).toEqual([1]);
    const full = toExportMessages(rows, true);
    expect(full.map((m) => m.seq)).toEqual([1, 2, 3]);
    expect(full[1]!.toolArgs).toEqual([{ name: "t", arguments: {} }]);
    expect(full[2]!.text!.length).toBeLessThan(2100);
  });
});

describe("GET /v1/sessions có lọc", () => {
  it("không tham số → hành vi cũ (mảng sessions, không total)", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/sessions", headers: auth(fx.keys.aViewer) });
    expect(res.statusCode).toBe(200);
    const j = res.json() as { sessions: unknown[]; total?: number };
    expect(j.total).toBeUndefined();
    expect(j.sessions.length).toBe(3);
  });

  it("lọc theo agent (key) + đếm tin + chia trang", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/v1/sessions?agent=tro-ly&limit=1",
      headers: auth(fx.keys.aViewer),
    });
    expect(res.statusCode).toBe(200);
    const j = res.json() as { total: number; nextOffset: number | null; sessions: Array<{ id: string; messageCount: number }> };
    expect(j.total).toBe(2);
    expect(j.nextOffset).toBe(1);
    expect(j.sessions[0]!.id).toBe(ids["vat-thang"]);
    expect(j.sessions[0]!.messageCount).toBe(6);
  });

  it("lọc theo khoảng ngày (giờ VN): chỉ phiên có tin trong khoảng, đếm tin trong khoảng", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/v1/sessions?from=2026-12-01&to=2026-12-01",
      headers: auth(fx.keys.aViewer),
    });
    const j = res.json() as { total: number; sessions: Array<{ id: string; messageCount: number }> };
    expect(j.total).toBe(1);
    expect(j.sessions[0]!.id).toBe(ids["vat-thang"]);
    expect(j.sessions[0]!.messageCount).toBe(4);
  });

  it("agent không tồn tại → 404; ngày sai → 400", async () => {
    const a = await app.inject({ method: "GET", url: "/v1/sessions?agent=khong-co", headers: auth(fx.keys.aViewer) });
    expect(a.statusCode).toBe(404);
    const b = await app.inject({ method: "GET", url: "/v1/sessions?from=abc", headers: auth(fx.keys.aViewer) });
    expect(b.statusCode).toBe(400);
  });
});

describe("GET /v1/sessions/export", () => {
  it("JSON: tin trong khoảng, mặc định bỏ tool", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/v1/sessions/export?agent=tro-ly&from=2026-12-01",
      headers: auth(fx.keys.aOperator),
    });
    expect(res.statusCode).toBe(200);
    const j = res.json() as {
      total: number;
      sessions: Array<{ agentKey: string; messages: Array<{ text: string | null; role: string }> }>;
    };
    expect(j.total).toBe(1);
    expect(j.sessions[0]!.agentKey).toBe("tro-ly");
    expect(j.sessions[0]!.messages.map((m) => m.text)).toEqual(["tin đầu tháng 12", "đáp đầu tháng 12"]);
  });

  it("tools=1 có lượt gọi tool + kết quả", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/v1/sessions/export?agent=${fx.agentA}&from=2026-12-01&tools=1`,
      headers: auth(fx.keys.aOperator),
    });
    const j = res.json() as { sessions: Array<{ messages: Array<{ role: string }> }> };
    expect(j.sessions[0]!.messages.map((m) => m.role)).toEqual(["user", "assistant", "tool", "assistant"]);
  });

  it("Markdown + không lộ workspace khác + ghi audit", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/v1/sessions/export?format=md",
      headers: auth(fx.keys.aAdmin),
    });
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toContain("text/markdown");
    expect(res.headers["x-penai-total"]).toBe("3");
    expect(res.body).toContain("## thang11");
    expect(res.body).toContain("**Người dùng**");
    expect(res.body).not.toContain("bí mật B");
    const audit = await adminQuery(`SELECT 1 FROM audit_log WHERE action = 'sessions.export'`);
    expect(audit.length).toBeGreaterThan(0);
  });
});
