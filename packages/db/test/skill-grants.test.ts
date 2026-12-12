import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { WorkspaceContext } from "@penai/shared";
import {
  createDb,
  createSkill,
  setSkillVisibility,
  grantSkillToAgent,
  revokeSkillFromAgent,
  listSkillsForAgent,
  searchSkillsForAgent,
  agentCanUseSkill,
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

describe("skill grants per-agent", () => {
  let grantedSkillId = "";

  it("visibility=granted: chỉ agent được grant mới thấy", async () => {
    const s = await createSkill(dbh.db, ctxA(), {
      slug: "ky-nang-rieng",
      name: "Kỹ năng riêng",
      description: "Kỹ năng bảo mật chỉ cấp riêng",
      content: "Nội dung riêng",
    });
    grantedSkillId = s.id;
    await setSkillVisibility(dbh.db, ctxA(), s.id, "granted");

    // chưa grant → không thấy
    let visible = await listSkillsForAgent(dbh.db, ctxA(), fx.agentA);
    expect(visible.map((x) => x.slug)).not.toContain("ky-nang-rieng");
    expect(await agentCanUseSkill(dbh.db, ctxA(), fx.agentA, "ky-nang-rieng")).toBe(false);

    // grant → thấy
    await grantSkillToAgent(dbh.db, ctxA(), s.id, fx.agentA);
    visible = await listSkillsForAgent(dbh.db, ctxA(), fx.agentA);
    expect(visible.map((x) => x.slug)).toContain("ky-nang-rieng");
    expect(await agentCanUseSkill(dbh.db, ctxA(), fx.agentA, "ky-nang-rieng")).toBe(true);

    // search theo phạm vi agent
    const found = await searchSkillsForAgent(dbh.db, ctxA(), fx.agentA, "bảo mật", 5);
    expect(found.map((x) => x.slug)).toContain("ky-nang-rieng");

    // revoke → mất
    await revokeSkillFromAgent(dbh.db, ctxA(), s.id, fx.agentA);
    expect(await agentCanUseSkill(dbh.db, ctxA(), fx.agentA, "ky-nang-rieng")).toBe(false);
  });

  it("cách ly workspace: agent B không thấy skill workspace A", async () => {
    const visible = await listSkillsForAgent(dbh.db, ctxB(), fx.agentB);
    expect(visible.length).toBe(0);
  });
});
