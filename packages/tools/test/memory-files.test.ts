import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { WorkspaceContext } from "@penai/shared";
import {
  writeFileTool,
  deleteFileTool,
  moveFileTool,
  ensureWorkDirs,
  type ToolContext,
} from "../src/index.js";

const ctx: WorkspaceContext = {
  workspaceId: "00000000-0000-0000-0000-000000000001",
  userId: "tester",
  role: "ws_admin",
};

let toolCtx: ToolContext;
let saved: Array<{ path: string; content: string }> = [];
let deleted: string[] = [];

beforeAll(async () => {
  const root = await mkdtemp(join(tmpdir(), "penai-mem-"));
  const shared = resolve(root, "shared");
  const work = resolve(root, "users", "telegram-111");
  await ensureWorkDirs(work, shared);
  toolCtx = {
    ctx,
    workspaceDataDir: root,
    workDir: work,
    sharedDir: shared,
    memory: {
      add: async () => {},
      search: async () => "",
      saveDoc: async (path, content) => {
        saved.push({ path, content });
      },
      deleteDoc: async (path) => {
        deleted.push(path);
      },
    },
  };
});

beforeEach(() => {
  saved = [];
  deleted = [];
});

describe("fs-tools tự index file ghi nhớ", () => {
  it("write_file vào memory/ → saveDoc được gọi với nội dung đầy đủ", async () => {
    const out = await writeFileTool.execute(
      { path: "memory/2026-08-05.md", content: "# Ghi chu\nKhach A muon website", append: false },
      toolCtx,
    );
    expect(saved).toHaveLength(1);
    expect(saved[0]!.path).toBe("memory/2026-08-05.md");
    expect(saved[0]!.content).toContain("Khach A muon website");
    expect(out).toContain("bộ nhớ dài hạn");
  });

  it("delete_file file ghi nhớ → deleteDoc; move_file → delete cũ + save mới", async () => {
    await writeFileTool.execute(
      { path: "memory/tam.md", content: "tam thoi", append: false },
      toolCtx,
    );
    await deleteFileTool.execute({ path: "memory/tam.md", recursive: false }, toolCtx);
    expect(deleted).toContain("memory/tam.md");

    saved = [];
    deleted = [];
    await writeFileTool.execute(
      { path: "memory/cu.md", content: "noi dung giu lai", append: false },
      toolCtx,
    );
    await moveFileTool.execute({ from: "memory/cu.md", to: "memory/moi.md" }, toolCtx);
    expect(deleted).toContain("memory/cu.md");
    expect(saved.some((s) => s.path === "memory/moi.md" && s.content === "noi dung giu lai")).toBe(
      true,
    );
  });
});
