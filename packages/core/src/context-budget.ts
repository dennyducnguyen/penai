/**
 * Giữ ngữ cảnh của một lượt chạy dài (tới 100 vòng) trong giới hạn: thu gọn kết quả
 * tool cũ, giữ nguyên các kết quả gần nhất. Chỉ đổi bản gửi mô hình — lịch sử trong
 * database vẫn đủ.
 */
import type { ProviderChatMessage } from "@penai/providers";

/** ~100–120 nghìn token với tiếng Việt / JSON — vừa với các mô hình phổ biến. */
export const CONTEXT_SOFT_CHARS = 300_000;
/** Thu gọn xuống mức này để không phải làm lại ở mọi vòng (giữ prompt cache). */
const CONTEXT_TARGET_RATIO = 0.6;
const KEEP_RECENT_TOOL_RESULTS = 6;
const SHORT_HEAD = 600;

const sizeOf = (m: ProviderChatMessage): number =>
  (m.content?.length ?? 0) + (m.role === "assistant" && m.toolCalls ? JSON.stringify(m.toolCalls).length : 0);

export function transcriptChars(messages: ProviderChatMessage[]): number {
  let n = 0;
  for (const m of messages) n += sizeOf(m);
  return n;
}

/**
 * Vượt `limit` → thu gọn kết quả tool từ cũ tới mới (tại chỗ) cho tới khi còn ~60%.
 * Trả số kết quả đã thu gọn.
 */
export function compactToolResults(
  messages: ProviderChatMessage[],
  limit = CONTEXT_SOFT_CHARS,
  keepRecent = KEEP_RECENT_TOOL_RESULTS,
): number {
  let total = transcriptChars(messages);
  if (total <= limit) return 0;
  const target = limit * CONTEXT_TARGET_RATIO;
  const idx = messages.flatMap((m, i) => (m.role === "tool" ? [i] : []));
  let count = 0;
  for (const i of idx.slice(0, Math.max(0, idx.length - keepRecent))) {
    if (total <= target) break;
    const m = messages[i]!;
    if (m.role !== "tool" || m.content.length <= SHORT_HEAD * 2) continue;
    const short =
      m.content.slice(0, SHORT_HEAD) +
      `\n… [Đã thu gọn ${m.content.length - SHORT_HEAD} ký tự kết quả cũ để tiết kiệm ngữ cảnh — cần lại thì gọi lại tool]`;
    total -= m.content.length - short.length;
    messages[i] = { ...m, content: short };
    count += 1;
  }
  return count;
}

/** Lỗi nhà cung cấp báo ngữ cảnh quá dài. */
export function isContextTooLong(message: string): boolean {
  return /context[ _-]?(length|window)|too long|maximum context|token limit|prompt is too large|input.{0,20}exceed/i.test(message);
}

/** Phát hiện agent gọi lặp y hệt mà kết quả không đổi. */
export class RepeatDetector {
  private last = "";
  private count = 0;
  constructor(private readonly threshold = 3) {}
  /** Trả câu nhắc khi đã lặp đủ ngưỡng, ngược lại null. */
  note(name: string, args: unknown, result: string): string | null {
    const sig = `${name}\u0000${JSON.stringify(args)}\u0000${result}`;
    this.count = sig === this.last ? this.count + 1 : 1;
    this.last = sig;
    return this.count >= this.threshold
      ? `\n\n[Hệ thống] Bạn đã gọi y hệt tool này ${this.count} lần liên tiếp và kết quả không đổi. ` +
          "Đừng gọi lại như cũ: đổi tham số, đổi cách làm, hoặc báo người dùng phần đang vướng."
      : null;
  }
}
