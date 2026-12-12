import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import type { WorkspaceContext } from "@penai/shared";
import {
  createDb,
  upsertMcpUserGrant,
  revokeMcpUserGrant,
  listMcpUserGrants,
  listMcpUserAccess,
  getPublishedFileByHash,
  listPublishedFiles,
  revokePublishedFile,
  type DbHandle,
} from "../src/index.js";
import {
  createTestFixtures,
  setupTestDatabase,
  TEST_APP_URL,
  type TestFixtures,
} from "../src/testing.js";

let fx: TestFixtures;
let dbh: DbHandle;
const ctxA = (): WorkspaceContext => ({ workspaceId: fx.wsA, userId: fx.userId, role: "ws_admin" });
const ctxB = (): WorkspaceContext => ({ workspaceId: fx.wsB, userId: fx.userId, role: "ws_admin" });

beforeAll(async () => {
  await setupTestDatabase();
  fx = await createTestFixtures();
  dbh = createDb(TEST_APP_URL);
});
afterAll(async () => {
  await dbh.close();
});

describe("MCP phân quyền theo người dùng cuối (0021)", () => {
  let serverId = "";
  const userKey = "telegram-111222";

  it("upsert grant kèm tool_allow/tool_deny; upsert lại thì cập nhật", async () => {
    await upsertMcpUserGrant(dbh.db, ctxA(), serverId, userKey, {
      toolAllow: ["generate-design"],
      toolDeny: ["delete-design"],
    });
    let rows = await listMcpUserAccess(dbh.db, ctxA(), userKey);
    let r = rows.find((x) => x.serverId === serverId)!;
    expect(r.hasGrant).toBe(true);
    expect(r.grantEnabled).toBe(true);
    expect(r.toolAllow).toEqual(["generate-design"]);
    expect(r.toolDeny).toEqual(["delete-design"]);

    // upsert lại: đổi enabled=false (veto) + allow rỗng
    await upsertMcpUserGrant(dbh.db, ctxA(), serverId, userKey, { enabled: false });
    rows = await listMcpUserAccess(dbh.db, ctxA(), userKey);
    r = rows.find((x) => x.serverId === serverId)!;
    expect(r.grantEnabled).toBe(false);
    expect(r.toolAllow).toEqual([]);
  });

  it("revoke xóa grant; workspace khác không thấy gì", async () => {
    expect(await revokeMcpUserGrant(dbh.db, ctxA(), serverId, userKey)).toBe(true);
    expect(await listMcpUserGrants(dbh.db, ctxA(), serverId)).toHaveLength(0);
    expect(await listMcpUserAccess(dbh.db, ctxB(), userKey)).toHaveLength(0);
  });
});

describe("Published files (0020 — link công khai cho file)", () => {
  const token = "token-test-abcdefghijklmnop";
  const hash = createHash("sha256").update(token).digest("hex");

  it("thu hồi → revoked=true (route sẽ trả 404)", async () => {
    const rows = await listPublishedFiles(dbh.db, ctxA());
    expect(rows).toHaveLength(1);
    expect(await revokePublishedFile(dbh.db, ctxA(), rows[0]!.id)).toBe(true);
    const row = await getPublishedFileByHash(dbh.db, hash);
    expect(row!.revoked).toBe(true);
  });
});
