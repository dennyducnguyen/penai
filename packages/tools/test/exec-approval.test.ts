import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { WorkspaceContext } from "@penai/shared";
import { createDefaultToolRegistry } from "../src/index.js";

const ctx: WorkspaceContext = {
  workspaceId: "00000000-0000-0000-0000-000000000001",
  userId: "00000000-0000-0000-0000-000000000002",
  role: "operator",
};

let dir: string;
const reg = createDefaultToolRegistry();

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "penai-exec-"));
});

describe("exec tool (approval + deny)", () => {

  it("lệnh ngoài allowlist + không có approval callback → từ chối", async () => {
    const r = await reg.execute(
      "exec",
      { command: "binary_la_hoac --chay" },
      { ctx, workspaceDataDir: dir },
    );
    expect(r.isError).toBe(true);
    expect(r.result).toMatch(/chưa được phê duyệt/);
  });

  it("lệnh ngoài allowlist + approval từ chối → không chạy", async () => {
    const r = await reg.execute(
      "exec",
      { command: "binary_la_hoac --chay" },
      { ctx, workspaceDataDir: dir, requestApproval: async () => false },
    );
    expect(r.isError).toBe(true);
  });

  it("lệnh nguy hiểm bị chặn cứng dù có approval", async () => {
    const r = await reg.execute(
      "exec",
      { command: "rm -rf /" },
      { ctx, workspaceDataDir: dir, requestApproval: async () => true },
    );
    expect(r.isError).toBe(true);
    expect(r.result).toMatch(/nguy hiểm|chặn/);
  });
});
