import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { WorkspaceContext } from "@penai/shared";
import { buildCustomTool, ToolRegistry } from "../src/index.js";

const ctx: WorkspaceContext = {
  workspaceId: "00000000-0000-0000-0000-000000000001",
  userId: "00000000-0000-0000-0000-000000000002",
  role: "operator",
};
let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "penai-custom-"));
});

describe("custom tool (shell template)", () => {

  it("requiresApproval=true, không duyệt → lỗi", async () => {
    const reg = new ToolRegistry().registerRaw(
      buildCustomTool({
        name: "danger",
        description: "x",
        commandTemplate: "echo hi",
        paramsSchema: {},
        requiresApproval: true,
      }),
    );
    const r = await reg.execute("danger", {}, { ctx, workspaceDataDir: dir });
    expect(r.isError).toBe(true);
    expect(r.result).toMatch(/phê duyệt/);
  });

  it("chống shell injection (escape tham số)", async () => {
    const reg = new ToolRegistry().registerRaw(
      buildCustomTool({
        name: "echo2",
        description: "x",
        commandTemplate: "echo {{val}}",
        paramsSchema: { type: "object", properties: { val: { type: "string" } } },
        requiresApproval: false,
      }),
    );
    // Giá trị chứa ; rm -rf phải được escape thành literal, không thực thi
    const r = await reg.execute(
      "echo2",
      { val: "hello; echo INJECTED" },
      { ctx, workspaceDataDir: dir },
    );
    expect(r.isError).toBe(false);
    expect(r.result).toContain("hello; echo INJECTED");
    expect(r.result).not.toMatch(/^INJECTED$/m);
  });
});
