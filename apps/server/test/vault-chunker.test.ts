import { describe, expect, it } from "vitest";
import { chunkVaultMarkdown } from "../src/vault-chunker.js";
import { mergeVaultRrf } from "../src/vault-runtime.js";
import type { VaultCandidate } from "@penai/db";

describe("Vault chunker", () => {

  it("KHÔNG mất nội dung với đoạn văn dài hơn chunk (bug cũ rơi ~12%)", () => {
    // Một đoạn duy nhất 3000 từ đánh số — bản chunker cũ cắt đuôi phần overlap
    // và làm biến mất hàng trăm từ. Mọi từ phải xuất hiện trong ít nhất 1 chunk.
    const words = Array.from({ length: 3000 }, (_, i) => `tok${String(i).padStart(4, "0")}`);
    const chunks = chunkVaultMarkdown(words.join(" "), 200, 40);
    const joined = chunks.map((c) => c.content).join(" ");
    const missing = words.filter((w) => !joined.includes(w));
    expect(missing).toEqual([]);
  });

  it("KHÔNG mất nội dung với nhiều đoạn có câu dài lẫn ngắn", () => {
    const markers: string[] = [];
    const paragraphs: string[] = [];
    for (let p = 0; p < 12; p++) {
      const marker = `dinhdanh${p}x`;
      markers.push(marker);
      paragraphs.push(
        p % 3 === 0
          ? `Câu rất dài không có dấu chấm ${"nội dung lặp ".repeat(120)} ${marker} kết thúc đoạn.`
          : `Đoạn ngắn ${p} có ${marker}. Thêm một câu nữa cho đủ ý.`,
      );
    }
    const chunks = chunkVaultMarkdown(paragraphs.join("\n\n"), 150, 30);
    const joined = chunks.map((c) => c.content).join(" ");
    for (const marker of markers) expect(joined).toContain(marker);
  });
});

const candidate = (id: string, over: Partial<VaultCandidate> = {}): VaultCandidate => ({
  chunkId: id,
  documentId: `doc-${id}`,
  collectionId: "collection",
  collectionName: "Kho test",
  collectionPriority: 0,
  retrievalMode: "auto",
  slug: `slug-${id}`,
  title: `Tài liệu ${id}`,
  ordinal: 0,
  headingPath: "",
  content: `Nội dung ${id}`,
  tokenCount: 10,
  score: 1,
  ...over,
});

describe("Vault hybrid RRF", () => {
  it("đẩy chunk có ở cả keyword và vector lên đầu", () => {
    const rows = mergeVaultRrf([candidate("a"), candidate("b")], [candidate("b"), candidate("c")]);
    expect(rows[0]!.chunkId).toBe("b");
    expect(rows[0]!.sources).toEqual(["lexical", "vector"]);
    expect(rows).toHaveLength(3);
  });
});
