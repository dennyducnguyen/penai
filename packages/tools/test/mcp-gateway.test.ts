import { describe, expect, it } from "vitest";
import { applyMcpGateway, ToolRegistry, type McpGatewayServer, type ToolContext } from "../src/index.js";

const ctx = {} as ToolContext;
function setup(perServer: number, pinned: string[] = []) {
  const reg = new ToolRegistry();
  const servers: McpGatewayServer[] = ["kiot", "lich"].map((name) => ({
    id: name,
    name,
    description: name === "kiot" ? "đơn hàng, tồn kho" : "lịch hẹn",
    pinned: name === "kiot" ? pinned : [],
    tools: Array.from({ length: perServer }, (_, i) => ({
      name: `mcp__${name}__${name === "kiot" ? "get_order" : "create_event"}_${i}`,
      toolName: `${name === "kiot" ? "get_order" : "create_event"}_${i}`,
      description: name === "kiot" ? "Tra đơn hàng" : "Tạo sự kiện",
      parameters: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    })),
  }));
  for (const s of servers) for (const t of s.tools) reg.registerRaw({ ...t, execute: async (a) => `${t.name}:${String(a["id"])}` });
  return { reg, servers };
}

describe("chọn MCP trước, tool sau", () => {
  it("ít tool: nạp thẳng như cũ", () => {
    const { reg, servers } = setup(3);
    expect(applyMcpGateway(reg, servers)).toBeNull();
    expect(reg.definitions()).toHaveLength(6);
  });

  it("nhiều tool: chỉ gửi 2 tool cố định + tool ghim, không mất tool nào", async () => {
    const { reg, servers } = setup(120, ["get_order_5"]);
    const prompt = applyMcpGateway(reg, servers);
    expect(prompt).toContain("kiot (120 tool): đơn hàng, tồn kho");
    expect(reg.definitions().map((d) => d.name).sort()).toEqual(["mcp__kiot__get_order_5", "mcp_call", "mcp_tools"]);
    const found = await reg.execute("mcp_tools", { query: "tra don hang" }, ctx);
    expect(found.result).toContain("120 tool khớp");
    const pages = await Promise.all([1, 2, 3].map((page) => reg.execute("mcp_tools", { server: "lich", page }, ctx)));
    for (let i = 0; i < 120; i++) expect(pages.some((p) => p.result.includes(`mcp__lich__create_event_${i}:`))).toBe(true);
  });

  it("mcp_call: gọi đúng tool, thiếu tham số thì trả cách dùng", async () => {
    const { reg, servers } = setup(60);
    applyMcpGateway(reg, servers);
    expect(await reg.execute("mcp_call", { tool: "mcp__kiot__get_order_7", args: { id: "A1" } }, ctx)).toEqual({
      result: "mcp__kiot__get_order_7:A1",
      isError: false,
    });
    const bad = await reg.execute("mcp_call", { tool: "mcp__kiot__get_order_7", args: {} }, ctx);
    expect(bad.isError).toBe(true);
    expect(bad.result).toContain("Thiếu tham số bắt buộc: id");
  });

  it("tool đã bị tắt cho agent thì không tìm thấy, không gọi được", async () => {
    const { reg, servers } = setup(60);
    reg.remove("mcp__kiot__get_order_7");
    applyMcpGateway(reg, servers);
    expect((await reg.execute("mcp_call", { tool: "mcp__kiot__get_order_7", args: { id: "1" } }, ctx)).isError).toBe(true);
  });
});
