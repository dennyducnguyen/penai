/**
 * Vai trò Vận hành "Chỉ agent được chọn" (0041): chỉ thấy / sửa nội dung thuộc agent
 * được giao. Chạy trên PostgreSQL thật (CI).
 */
import { randomBytes } from "node:crypto";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { PenaiConfigSchema, hashPassword } from "@penai/shared";
import { createDb, type DbHandle } from "@penai/db";
import { adminQuery, createTestFixtures, setupTestDatabase, TEST_APP_URL, type TestFixtures } from "@penai/db/testing";
import { createProviderRegistry } from "@penai/providers";
import { createDefaultToolRegistry } from "@penai/tools";
import { buildApp } from "../src/app.js";
import { scopedOperatorAllowed } from "../src/web-auth.js";

let fx: TestFixtures;
let dbh: DbHandle;
let app: FastifyInstance;
let admin = "";
let op = "";
let opId = "";
let agent2 = "";

const PASS = "matkhau-thu-12345";

type Json = Record<string, any>;
async function call(cookie: string, method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, payload?: unknown): Promise<{ status: number; body: Json }> {
  const r = await app.inject({ method, url, headers: { cookie }, ...(payload !== undefined ? { payload: payload as Json } : {}) });
  let body: Json = {};
  try {
    body = r.json() as Json;
  } catch {
    // không phải JSON
  }
  return { status: r.statusCode, body };
}

async function login(email: string): Promise<string> {
  const r = await app.inject({ method: "POST", url: "/auth/login", payload: { email, password: PASS } });
  expect(r.statusCode).toBe(200);
  const sc = r.headers["set-cookie"];
  return String(Array.isArray(sc) ? sc[0] : sc).split(";")[0]!;
}

async function user(email: string, role: string, extra = ""): Promise<string> {
  const [u] = await adminQuery<{ id: string }>(`INSERT INTO users (email, name, company_role, password_hash) VALUES ($1, $1, 'member', $2) RETURNING id`, [email, hashPassword(PASS)]);
  await adminQuery(`INSERT INTO workspace_members (user_id, workspace_id, role) VALUES ($1, $2, $3)`, [u!.id, fx.wsA, role]);
  if (extra) await adminQuery(`UPDATE workspace_members SET ${extra} WHERE user_id = $1`, [u!.id]);
  return u!.id;
}

const def = (steps: unknown[], name = "Quy trình thử") => ({ name, triggers: [{ type: "manual" }], steps });

beforeAll(async () => {
  vi.stubEnv("PENAI_MASTER_KEY", randomBytes(32).toString("base64"));
  await setupTestDatabase();
  fx = await createTestFixtures();
  dbh = createDb(TEST_APP_URL);
  const config = PenaiConfigSchema.parse({ dataDir: await mkdtemp(join(tmpdir(), "penai-scope-")), providers: {} });
  app = buildApp({ db: dbh, providers: createProviderRegistry(config.providers), tools: createDefaultToolRegistry(), config });
  agent2 = (
    await adminQuery<{ id: string }>(
      `INSERT INTO agents (workspace_id, key, name, system_prompt, provider, model) VALUES ($1, 'agent-hai', 'Agent hai', 'x', 'default', 'm') RETURNING id`,
      [fx.wsA],
    )
  )[0]!.id;
  await user("qt@test.local", "ws_admin");
  opId = await user("vh@test.local", "operator", "agent_scope = 'selected', can_edit_agents = true");
  await adminQuery(`INSERT INTO agent_user_grants (workspace_id, agent_id, user_id) VALUES ($1, $2, $3)`, [fx.wsA, fx.agentA, opId]);
  admin = await login("qt@test.local");
  op = await login("vh@test.local");
});

afterAll(async () => {
  await app.close();
  await dbh.close();
  vi.unstubAllEnvs();
});

describe("Vận hành chỉ agent được chọn", () => {
  it("chỉ thấy và sửa được agent đã giao; không tạo / xóa agent", async () => {
    const list = await call(op, "GET", "/v1/agents");
    expect(list.body.agents.map((a: Json) => a.id)).toEqual([fx.agentA]);
    expect((await call(op, "PATCH", `/v1/agents/${fx.agentA}`, { name: "Tên mới" })).status).toBe(200);
    expect((await call(op, "PATCH", `/v1/agents/${agent2}`, { name: "Tên mới" })).status).toBeGreaterThanOrEqual(403);
    expect((await call(op, "DELETE", `/v1/agents/${fx.agentA}`)).status).toBe(403);
    expect((await call(op, "GET", "/v1/users")).status).toBe(403);
    expect((await call(op, "GET", "/v1/vault/documents")).status).toBe(403);
  });

  it("bảng dữ liệu: thấy bảng của agent mình, SQL bị kiểm từng bảng, bảng mới tự gắn agent", async () => {
    for (const sql of ["CREATE TABLE rieng_hai (id int primary key, x text)", "CREATE TABLE cua_mot (id int primary key, x text)", "CREATE TABLE chung_hai_ben (id int primary key)"]) {
      expect((await call(admin, "POST", "/v1/db/query", { sql })).status).toBe(200);
    }
    expect((await call(admin, "PUT", "/v1/db/tables/rieng_hai/agents", { agentIds: [agent2] })).status).toBe(200);
    expect((await call(admin, "PUT", "/v1/db/tables/cua_mot/agents", { agentIds: [fx.agentA] })).status).toBe(200);
    expect((await call(admin, "PUT", "/v1/db/tables/chung_hai_ben/agents", { agentIds: [fx.agentA, agent2] })).status).toBe(200);

    const s = await call(op, "GET", "/v1/db/schema");
    expect(s.body.tables.map((t: Json) => [t.name, t.canWrite])).toEqual([["chung_hai_ben", false], ["cua_mot", true]]);

    const q = (sql: string, confirm = true) => call(op, "POST", "/v1/db/query", { sql, confirm }).then((r) => r.status);
    expect(await q("INSERT INTO cua_mot VALUES (1, 'a')")).toBe(200);
    expect(await q("SELECT * FROM cua_mot")).toBe(200);
    expect(await q("SELECT * FROM chung_hai_ben")).toBe(200);
    expect(await q("INSERT INTO chung_hai_ben VALUES (1)")).toBe(403);
    for (const sql of [
      "SELECT * FROM rieng_hai",
      "SELECT * FROM cua_mot WHERE id IN (SELECT id FROM rieng_hai)",
      "WITH a AS (SELECT * FROM rieng_hai), rieng_hai AS (SELECT 1) SELECT * FROM a",
      "EXPLAIN ANALYZE DELETE FROM rieng_hai",
      "CREATE VIEW lay AS SELECT * FROM rieng_hai",
      "CREATE TABLE lay AS TABLE rieng_hai",
      "ALTER TABLE cua_mot ADD FOREIGN KEY (id) REFERENCES rieng_hai(id)",
      "DROP TABLE cua_mot CASCADE",
      "DROP INDEX rieng_hai_pkey",
      "SELECT * FROM information_schema.tables",
    ]) {
      expect(await q(sql), sql).toBe(403);
    }
    expect((await call(op, "POST", "/v1/db/tables/chung_hai_ben/import", { csv: "id\n5" })).status).toBe(403);
    expect((await call(op, "PUT", "/v1/db/tables/cua_mot/agents", { agentIds: [] })).status).toBe(403);

    expect(await q("CREATE TABLE moi_tao (id int)")).toBe(200);
    expect(await q("ALTER TABLE moi_tao RENAME TO doi_ten")).toBe(200);
    const all = await call(admin, "GET", "/v1/db/schema");
    expect(all.body.tables.find((t: Json) => t.name === "doi_ten").agentIds).toEqual([fx.agentA]);
    expect(await q("DROP TABLE doi_ten")).toBe(200);
    expect((await adminQuery("SELECT 1 FROM wsdb_table_agents WHERE table_name IN ('moi_tao', 'doi_ten')")).length).toBe(0);
  });

  it("khóa bí mật: chỉ thấy khóa của agent mình, không đè khóa của người khác", async () => {
    expect((await call(admin, "POST", "/v1/secrets", { name: "KHOA_CHUNG", value: "bi-mat-1" })).status).toBe(200);
    expect((await call(admin, "POST", "/v1/secrets", { name: "KHOA_MOT", value: "bi-mat-2", agentIds: [fx.agentA] })).status).toBe(200);
    expect((await call(op, "GET", "/v1/secrets")).body.secrets.map((s: Json) => s.name)).toEqual(["KHOA_MOT"]);
    expect((await call(op, "POST", "/v1/secrets", { name: "KHOA_CHUNG", value: "de" })).status).toBe(409);
    expect((await call(op, "DELETE", "/v1/secrets/KHOA_CHUNG")).status).toBe(403);
    const mine = await call(op, "POST", "/v1/secrets", { name: "KHOA_TOI", value: "x1234" });
    expect(mine.body.secret.agentIds).toEqual([fx.agentA]);
  });

  it("quy trình: chỉ thấy quy trình của agent mình; sửa xong thành người đứng tên; lúc chạy không ra ngoài phạm vi", async () => {
    const mk = (d: unknown, agentIds: string[]) => call(admin, "POST", "/v1/workflows", { definition: d, agentIds }).then((r) => r.body.workflow.id as string);
    const other = await mk(def([{ id: "a", type: "set", vars: { x: 1 } }], "Của agent hai"), [agent2]);
    const mine = await mk(def([{ id: "doc", type: "db", sql: "SELECT * FROM rieng_hai" }], "Của agent một"), [fx.agentA]);
    const shared = await mk(def([{ id: "a", type: "set", vars: { x: 1 } }], "Dùng chung"), [fx.agentA, agent2]);

    const list = await call(op, "GET", "/v1/workflows");
    expect(list.body.workflows.map((w: Json) => [w.id, w.canManage]).sort()).toEqual([[mine, true], [shared, false]].sort());
    expect((await call(op, "GET", `/v1/workflows/${other}`)).status).toBe(404);
    expect((await call(op, "POST", `/v1/workflows/${shared}/run`, {})).status).toBe(403);
    expect((await call(op, "DELETE", `/v1/workflows/${shared}`)).status).toBe(403);

    // Quản trị viên đứng tên: chạy được; người bị giới hạn lưu SQL ngoài phạm vi: bị chặn
    const bad = await call(op, "PUT", `/v1/workflows/${mine}`, { definition: def([{ id: "doc", type: "db", sql: "SELECT id FROM rieng_hai" }]) });
    expect(bad.status).toBe(400);
    const draft = await call(op, "POST", `/v1/workflows/${mine}/test`, { definition: def([{ id: "doc", type: "db", sql: "SELECT * FROM {{ 'rieng_hai' }}" }]) });
    expect(draft.body.run?.status ?? "failed").toBe("failed");

    const ok = await call(op, "PUT", `/v1/workflows/${mine}`, { definition: def([{ id: "doc", type: "db", sql: "SELECT * FROM cua_mot" }]) });
    expect(ok.status).toBe(200);
    expect(ok.body.workflow.ownerUserId).toBe(opId);
    const run = await call(op, "POST", `/v1/workflows/${mine}/run`, { wait: true });
    expect(run.body.run.status).toBe("success");

    expect((await call(op, "POST", "/v1/workflows", { definition: def([{ id: "ai", type: "agent", agent: "agent-hai", message: "hi" }]) })).status).toBe(400);
    expect((await call(op, "POST", "/v1/workflows", { definition: def([{ id: "a", type: "set", vars: { x: 1 } }]), agentIds: [agent2] })).status).toBe(403);
    const created = await call(op, "POST", "/v1/workflows", { definition: def([{ id: "a", type: "set", vars: { x: 1 } }], "Tôi tạo") });
    expect(created.body.workflow.agentIds).toEqual([fx.agentA]);
  });

  it("xóa agent thì gỡ khỏi nội dung đang gắn", async () => {
    expect((await call(admin, "DELETE", `/v1/agents/${agent2}`)).status).toBeLessThan(300);
    const left = await adminQuery("SELECT 1 FROM workflows WHERE $1 = ANY(agent_ids) UNION ALL SELECT 1 FROM wsdb_table_agents WHERE $1 = ANY(agent_ids)", [agent2]);
    expect(left.length).toBe(0);
  });
});

describe("danh sách đường API được phép", () => {
  it("chưa khai báo thì chặn", () => {
    expect(scopedOperatorAllowed("GET", "/v1/agents")).toBe(true);
    expect(scopedOperatorAllowed("POST", "/v1/agents")).toBe(false);
    for (const p of ["/v1/users", "/v1/api-keys", "/v1/channels", "/v1/providers", "/v1/tinh-nang-moi"]) expect(scopedOperatorAllowed("POST", p)).toBe(false);
    expect(scopedOperatorAllowed("GET", "/v1/db/audit")).toBe(false);
    expect(scopedOperatorAllowed("GET", "/v1/workflows-owners")).toBe(false);
  });
});
