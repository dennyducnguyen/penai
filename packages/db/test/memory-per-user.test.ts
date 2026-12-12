import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { WorkspaceContext } from "@penai/shared";
import {
  createDb,
  addMemory,
  getL0Memories,
  searchMemories,
  listMemories,
  updateMemory,
  pruneMemories,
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

const U1 = "telegram-111";
const U2 = "telegram-222";

beforeAll(async () => {
  await setupTestDatabase();
  fx = await createTestFixtures();
  dbh = createDb(TEST_APP_URL);
});
afterAll(async () => {
  await dbh.close();
});

describe("memory theo từng người dùng", () => {
  it("người dùng không thấy ghi nhớ của người khác, nhưng thấy ghi nhớ chung", async () => {
    await addMemory(dbh.db, ctxA(), {
      agentId: fx.agentA,
      tier: "semantic",
      content: "Nguoi dung 1 ten la An, thich ca phe",
      importance: 0.9,
      userKey: U1,
    });
    await addMemory(dbh.db, ctxA(), {
      agentId: fx.agentA,
      tier: "semantic",
      content: "Nguoi dung 2 ten la Binh, thich tra sua",
      importance: 0.9,
      userKey: U2,
    });
    await addMemory(dbh.db, ctxA(), {
      agentId: fx.agentA,
      tier: "semantic",
      content: "Cong ty lam viec tu 8h den 17h",
      importance: 0.9, // ghi nhớ CHUNG (không có userKey)
    });

    const l0u1 = await getL0Memories(dbh.db, ctxA(), fx.agentA, 10, 0.7, U1);
    const texts1 = l0u1.map((m) => m.content);
    expect(texts1.some((t) => t.includes("An"))).toBe(true);
    expect(texts1.some((t) => t.includes("Binh"))).toBe(false); // KHÔNG thấy người kia
    expect(texts1.some((t) => t.includes("Cong ty"))).toBe(true); // thấy ghi nhớ chung

    const l0u2 = await getL0Memories(dbh.db, ctxA(), fx.agentA, 10, 0.7, U2);
    expect(l0u2.map((m) => m.content).some((t) => t.includes("An"))).toBe(false);

    // tìm kiếm cũng bị giới hạn phạm vi
    const found = await searchMemories(dbh.db, ctxA(), fx.agentA, "ten la", 10, U1);
    expect(found.some((m) => m.content.includes("Binh"))).toBe(false);
  });

  it("prune xóa episodic ít quan trọng, giữ ghi nhớ đã ghim", async () => {
    const old = await addMemory(dbh.db, ctxA(), {
      agentId: fx.agentA,
      tier: "episodic",
      content: "ghi nho episodic rat cu",
      importance: 0.3,
    });
    const pinned = await addMemory(dbh.db, ctxA(), {
      agentId: fx.agentA,
      tier: "episodic",
      content: "episodic cu nhung da ghim",
      importance: 0.3,
    });
    await updateMemory(dbh.db, ctxA(), pinned!.id, { pinned: true });
    // olderThanDays = 0 → mọi bản ghi tạo trước thời điểm chạy đều đủ điều kiện
    const removed = await pruneMemories(dbh.db, ctxA(), {
      agentId: fx.agentA,
      olderThanDays: 0,
    });
    expect(removed).toBeGreaterThanOrEqual(1);
    const rest = await listMemories(dbh.db, ctxA(), fx.agentA, 200);
    expect(rest.some((r) => r.id === pinned!.id)).toBe(true); // ghim → giữ lại
    expect(rest.some((r) => r.id === old!.id)).toBe(false);
    // semantic quan trọng không bị đụng tới
    expect(rest.some((r) => r.content.includes("Cong ty"))).toBe(true);
  });
});
