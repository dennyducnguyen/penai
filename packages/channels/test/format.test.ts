import { describe, it, expect } from "vitest";
import {
  markdownToTelegramHtml,
  chunkHtml,
} from "../src/format.js";

describe("markdownToTelegramHtml", () => {

  it("escape HTML trong text và code", () => {
    const html = markdownToTelegramHtml("a < b\n```\nif (a<b) {}\n```");
    expect(html).toContain("a &lt; b");
    expect(html).toContain("<pre><code>if (a&lt;b) {}</code></pre>");
  });

  it("bảng markdown thành <pre> căn cột", () => {
    const html = markdownToTelegramHtml("| A | B |\n|---|---|\n| 1 | 2 |");
    expect(html).toMatch(/<pre>A +B\n1 +2<\/pre>/);
  });
});

describe("chunkHtml", () => {

  it("pre quá dài được cắt và đóng/mở thẻ", () => {
    const pre = "<pre><code>" + "y".repeat(9000) + "</code></pre>";
    const chunks = chunkHtml(pre, 4096);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) {
      expect(c.startsWith("<pre><code>")).toBe(true);
      expect(c.endsWith("</code></pre>")).toBe(true);
      expect(c.length).toBeLessThanOrEqual(4096);
    }
  });
});
