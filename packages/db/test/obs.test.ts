import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { WorkspaceContext } from "@penai/shared";
import {
  createDb,
  setUsageCap,
  isOverCap,
  createAgentWebhook,
  lookupAgentWebhook,
  consumeNonce,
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

beforeAll(async () => {
  await setupTestDatabase();
  fx = await createTestFixtures();
  dbh = createDb(TEST_APP_URL);
});
afterAll(async () => {
  await dbh.close();
});

describe("tracing + usage cap", () => {

  it("cap: dưới hạn mức → không vượt; hạ hạn mức → vượt", async () => {
    await setUsageCap(dbh.db, ctxA(), 1000);
    expect(await isOverCap(dbh.db, fx.wsA)).toBe(false);
    await setUsageCap(dbh.db, ctxA(), 100); // đã dùng 150 > 100
    expect(await isOverCap(dbh.db, fx.wsA)).toBe(true);
  });
});

describe("hooks + webhook nonce", () => {

  it("webhook lookup + nonce chống replay", async () => {
    const wh = await createAgentWebhook(dbh.db, ctxA(), fx.agentA, "v1.secret");
    const found = await lookupAgentWebhook(dbh.db, wh.id);
    expect(found!.agentId).toBe(fx.agentA);

    expect(await consumeNonce(dbh.db, ctxA(), wh.id, "nonce-1")).toBe(true);
    expect(await consumeNonce(dbh.db, ctxA(), wh.id, "nonce-1")).toBe(false); // replay
    expect(await consumeNonce(dbh.db, ctxA(), wh.id, "nonce-2")).toBe(true);
  });
});
