import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { imageGenTool } from "../src/builtin/image-gen.js";
import type { ToolContext } from "../src/registry.js";

const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

type Call = { prompt: string; size?: string; refImages?: string[]; provider?: string; aspectRatio?: string };

async function makeCtx(result: { mime?: string; route?: string } = {}): Promise<{
  toolCtx: ToolContext;
  calls: Call[];
  dir: string;
}> {
  const dir = await mkdtemp(join(tmpdir(), "penai-imggen-"));
  const calls: Call[] = [];
  const toolCtx: ToolContext = {
    ctx: { workspaceId: "ws", userId: "u", role: "ws_admin" },
    workspaceDataDir: dir,
    generateImage: async (req) => {
      calls.push({
        prompt: req.prompt,
        ...(req.size ? { size: req.size } : {}),
        ...(req.refImages ? { refImages: req.refImages } : {}),
        ...(req.provider ? { provider: req.provider } : {}),
        ...(req.aspectRatio ? { aspectRatio: req.aspectRatio } : {}),
      });
      return {
        data: PNG_1PX,
        mime: result.mime ?? "image/png",
        ...(result.route ? { route: result.route } : {}),
      };
    },
  };
  return { toolCtx, calls, dir };
}

describe("image_generation + refImages (ảnh người dùng gửi làm ảnh mẫu)", () => {
  it("đọc refImages trong workspace → truyền data URL xuống provider", async () => {
    const { toolCtx, calls, dir } = await makeCtx();
    await writeFile(join(dir, "anh-nhan-1.jpg"), PNG_1PX);
    await writeFile(join(dir, "anh-nhan-2.png"), PNG_1PX);

    const out = await imageGenTool.execute(
      {
        prompt: "ghép 2 chai thành ảnh quảng cáo",
        size: "1024x1024",
        filename: "quangcao.png",
        provider: "auto",
        refImages: ["anh-nhan-1.jpg", "anh-nhan-2.png"],
      },
      toolCtx,
    );
    expect(out).toContain("[[media:");
    expect(calls.length).toBe(1);
    expect(calls[0]!.refImages).toHaveLength(2);
    expect(calls[0]!.refImages![0]).toMatch(/^data:image\/jpeg;base64,/);
    expect(calls[0]!.refImages![1]).toMatch(/^data:image\/png;base64,/);
  });

  it("refImages thoát jail → từ chối", async () => {
    const { toolCtx } = await makeCtx();
    await expect(
      imageGenTool.execute(
        { prompt: "x", size: "1024x1024", filename: "x.png", provider: "auto", refImages: ["../../etc/passwd"] },
        toolCtx,
      ),
    ).rejects.toThrow(/ngoài|Không đọc được/);
  });
});
