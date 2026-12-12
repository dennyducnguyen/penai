import { describe, expect, it } from "vitest";
import type { ProviderChatMessage } from "@penai/providers";
import { compactToolResults, isContextTooLong, RepeatDetector, transcriptChars } from "../src/context-budget.js";

describe("context-budget", () => {
  it("thu gọn kết quả tool cũ, giữ nguyên các kết quả gần nhất", () => {
    const msgs: ProviderChatMessage[] = [{ role: "user", content: "x".repeat(50) }];
    for (let i = 0; i < 20; i++) msgs.push({ role: "tool", toolCallId: String(i), content: "y".repeat(10_000) });
    expect(compactToolResults(msgs, 1_000_000)).toBe(0);
    expect(compactToolResults(msgs, 100_000)).toBeGreaterThan(0);
    expect(transcriptChars(msgs)).toBeLessThanOrEqual(100_000);
    for (const m of msgs.slice(-6)) expect(m.content).toHaveLength(10_000);
  });
  it("nhắc khi gọi lặp y hệt 3 lần", () => {
    const r = new RepeatDetector();
    expect(r.note("a", { x: 1 }, "k")).toBeNull();
    expect(r.note("a", { x: 1 }, "k")).toBeNull();
    expect(r.note("a", { x: 1 }, "k")).toContain("3 lần");
    expect(r.note("a", { x: 2 }, "k")).toBeNull();
  });
  it("nhận diện lỗi ngữ cảnh quá dài", () => {
    expect(isContextTooLong("This model's maximum context length is 128000 tokens")).toBe(true);
    expect(isContextTooLong("rate limit")).toBe(false);
  });
});
