/**
 * Lịch sử chat cho việc phân tích (1.27.0), dùng chung cho API và công cụ MCP:
 *
 *   GET /v1/inbox/export      tin nhắn khách theo KÊNH + khoảng thời gian (khách, AI, nhân viên)
 *   GET /v1/sessions/review   phiên agent CẦN XEM LẠI (👎, khách chê, hỏi lại, tool lỗi, người phải trả lời thay…)
 *   POST /v1/sessions/:id/feedback   👍 / 👎 một câu trả lời
 */
import type { FastifyInstance } from "fastify";
import {
  canAccessAgent,
  getSession,
  listAgents,
  listChannels,
  listHumanReplies,
  listMessageFeedback,
  loadHistoryMessages,
  loadInboxHistoryMessages,
  queryInboxHistory,
  querySessionHistory,
  recordAudit,
  setMessageFeedback,
  type Db,
  type HistoryMessage,
  type SessionHistoryRow,
} from "@penai/db";
import { inboxPlatformLabel, isInboxChannelKind } from "@penai/channels";
import { formatInZone } from "@penai/core";
import type { MessageContent, WorkspaceContext } from "@penai/shared";
import { fullInboxChannelIds } from "./inbox.js";
import { BadRequest, failHistory, parseInt0, parseQuery, parseRange, resolveChannels } from "./session-history.js";

export const INBOX_EXPORT_LIMIT = { default: 50, max: 200 };
/** Số tin tối đa mỗi hội thoại trong một lần lấy (giữ tin mới nhất). */
const PER_THREAD = { default: 1000, max: 5000 };
/** Tổng số tin tối đa một lần gọi — đủ thì dừng ở hội thoại đó, phần còn lại ở trang sau. */
const PAGE_MESSAGES = 20_000;

export const INBOX_WHO: Record<string, string> = {
  zalo: "customer",
  peer: "customer",
  app: "staff",
  web: "staff",
  agent: "ai",
  mcp: "ai_external",
  api: "system",
};
const WHO_VI: Record<string, string> = {
  customer: "Khách",
  staff: "Nhân viên",
  ai: "AI",
  ai_external: "AI bên ngoài",
  system: "Hệ thống",
};

export interface InboxExportInput {
  channelIds: string[];
  from?: Date | undefined;
  to?: Date | undefined;
  kind?: "direct" | "group" | undefined;
  threadId?: string | undefined;
  limit: number;
  offset: number;
  perThread?: number | undefined;
  /** Dừng khi bản Markdown dài quá mức này (cho AI đọc, tránh tràn ngữ cảnh). */
  maxChars?: number | undefined;
}

interface ExportThread {
  channel: { id: string; kind: string; name: string; platform: string };
  threadId: string;
  type: "direct" | "group" | "comments";
  name: string;
  phone: string | null;
  messageCount: number;
  /** Số tin cũ hơn chưa trả về (hội thoại quá dài) — thu hẹp from/to để lấy. */
  omitted: number;
  firstMessageAt: string;
  lastMessageAt: string;
  messages: Array<{ id: string; at: string; from: string; sender: string; type: string; text: string; mediaUrl?: string; fileName?: string; commentId?: string }>;
}

/** Tin nhắn của một hoặc nhiều kênh trong khoảng thời gian, gom theo hội thoại. */
export async function exportInbox(db: Db, ctx: WorkspaceContext, timezone: string, f: InboxExportInput) {
  const channels = new Map((await listChannels(db, ctx)).map((c) => [c.id, c]));
  const { total, totalMessages, threads } = await queryInboxHistory(db, ctx, f);
  const out: ExportThread[] = [];
  const md: string[] = [];
  let count = 0;
  let chars = 0;
  for (const t of threads) {
    const rows = await loadInboxHistoryMessages(db, ctx, t.channelId, t.threadId, { ...f, max: f.perThread ?? PER_THREAD.default });
    const ch = channels.get(t.channelId);
    const item: ExportThread = {
      channel: { id: t.channelId, kind: ch?.kind ?? "", name: ch?.name ?? "", platform: inboxPlatformLabel(ch?.kind ?? "") },
      threadId: t.threadId,
      type: t.threadId.startsWith("post:") ? "comments" : t.kind,
      name: t.name,
      phone: t.phone || null,
      messageCount: t.messageCount,
      omitted: Math.max(0, t.messageCount - rows.length),
      firstMessageAt: t.firstMessageAt,
      lastMessageAt: t.lastMessageAt,
      messages: rows.map((m) => {
        const url = typeof m.media?.url === "string" && /^https?:/.test(m.media.url) ? m.media.url : null;
        const file = typeof m.media?.name === "string" ? m.media.name : null;
        return {
          id: m.id,
          at: m.sentAt,
          from: INBOX_WHO[m.source] ?? (m.direction === "in" ? "customer" : "system"),
          sender: m.direction === "in" ? m.senderName || m.senderId : (m.webUserName ?? ""),
          type: m.contentType,
          text: m.text,
          ...(url ? { mediaUrl: url } : {}),
          ...(file ? { fileName: file } : {}),
          ...(typeof m.meta?.commentId === "string" ? { commentId: m.meta.commentId } : {}),
        };
      }),
    };
    let text = renderThread(item, timezone);
    if (f.maxChars && chars + text.length > f.maxChars) {
      if (out.length) break;
      text = `${text.slice(0, f.maxChars)}\n… [hội thoại dài, đã cắt — thu hẹp from/to để đọc tiếp]\n`;
    }
    out.push(item);
    md.push(text);
    chars += text.length;
    count += rows.length;
    if (count >= PAGE_MESSAGES) break;
  }
  const next = f.offset + out.length;
  const nextOffset = out.length && next < total ? next : null;
  const range = rangeLabel(f.from, f.to, timezone);
  const header =
    `# Tin nhắn khách — ${range}\n\nKênh: ${f.channelIds.map((id) => channels.get(id)?.name ?? id).join(", ") || "(không có)"}\n` +
    `Hội thoại ${out.length ? f.offset + 1 : 0}–${next} / ${total} · cả khoảng có ${totalMessages} tin` +
    (nextOffset !== null ? ` · trang sau: offset=${nextOffset}` : "") +
    "\n\n";
  return { total, totalMessages, nextOffset, threads: out, markdown: header + md.join("\n") };
}

function renderThread(t: ExportThread, timezone: string): string {
  const type = t.type === "comments" ? "bình luận bài viết" : t.type === "group" ? "nhóm" : "tin riêng";
  const lines = [
    `## ${t.name || t.threadId}`,
    `- ${t.channel.platform} — ${t.channel.name} · ${type} · mã \`${t.threadId}\`${t.phone ? ` · SĐT ${t.phone}` : ""} · ${t.messageCount} tin`,
  ];
  if (t.omitted) lines.push(`- Còn ${t.omitted} tin cũ hơn chưa hiện`);
  lines.push("");
  for (const m of t.messages) {
    const who = `${WHO_VI[m.from] ?? m.from}${m.sender ? ` (${m.sender})` : ""}`;
    const body = [m.type !== "text" ? `[${m.type}${m.fileName ? `: ${m.fileName}` : ""}]` : "", m.text].filter(Boolean).join(" ");
    lines.push(`- ${formatInZone(new Date(m.at), timezone)} **${who}**: ${body.replace(/\s*\n\s*/g, " / ")}`);
  }
  lines.push("");
  return lines.join("\n");
}

export function rangeLabel(from: Date | undefined, to: Date | undefined, timezone: string): string {
  if (!from && !to) return "toàn bộ";
  return `${from ? formatInZone(from, timezone) : "đầu"} → ${to ? formatInZone(to, timezone) : "nay"}`;
}

// ===== Phiên cần xem lại =====

export const REVIEW_SIGNALS = ["thumbs_down", "human_takeover", "user_unhappy", "repeated_question", "no_answer", "tool_error"] as const;
export type ReviewSignal = (typeof REVIEW_SIGNALS)[number];
export const SIGNAL_LABEL: Record<ReviewSignal, string> = {
  thumbs_down: "Bị đánh giá 👎",
  human_takeover: "Nhân viên phải trả lời thay",
  user_unhappy: "Người dùng nói sai / chưa đúng / đòi gặp người",
  repeated_question: "Hỏi lại câu gần giống",
  no_answer: "Agent nói không biết / không tìm thấy",
  tool_error: "Công cụ báo lỗi",
};
const WEIGHT: Record<ReviewSignal, number> = {
  thumbs_down: 5,
  human_takeover: 4,
  user_unhappy: 3,
  repeated_question: 2,
  no_answer: 2,
  tool_error: 1,
};

const UNHAPPY_RE =
  /(sai rồi|sai r(?=\s|$)|trả lời sai|không đúng|chưa đúng|ko đúng|không phải vậy|không phải ý|nhầm rồi|không hiểu ý|vẫn chưa được|vẫn không được|gặp nhân viên|gặp người thật|nói chuyện với người)/i;
const NO_ANSWER_RE =
  /(chưa có thông tin|không có thông tin|không tìm thấy|chưa tìm thấy|không thể trả lời|không thể cung cấp|chưa hỗ trợ|không hỗ trợ|chưa được cập nhật|không rõ|chưa rõ|liên hệ (trực tiếp )?(nhân viên|hotline|bộ phận))/i;

const tokensOf = (s: string) => new Set(s.toLowerCase().normalize("NFC").match(/[\p{L}\p{N}]+/gu) ?? []);

/** Hai câu hỏi gần giống nhau: từ 4 từ trở lên, trùng ≥ 60% số từ. */
export function similarQuestion(a: string, b: string): boolean {
  const x = tokensOf(a);
  const y = tokensOf(b);
  if (x.size < 4 || y.size < 4) return false;
  let same = 0;
  for (const t of x) if (y.has(t)) same += 1;
  return same / (x.size + y.size - same) >= 0.6;
}

const clip = (s: string, n = 800) => (s.length > n ? `${s.slice(0, n)}…` : s);

export interface ReviewFinding {
  signal: ReviewSignal;
  seq: number | null;
  at: string;
  question: string;
  answer: string;
  detail: string;
}

/** Dò dấu hiệu trong tin nhắn của một phiên (không gồm 👎 và người trả lời thay). */
export function detectSignals(msgs: HistoryMessage[]): ReviewFinding[] {
  const out: ReviewFinding[] = [];
  const asked: string[] = [];
  let question = "";
  let answer = "";
  for (const m of msgs) {
    const c = m.content as MessageContent;
    const base = { seq: m.seq, at: m.createdAt.toISOString() };
    if (c.kind === "text" && m.role === "user") {
      const text = c.text.trim();
      if (text.length <= 400 && UNHAPPY_RE.test(text)) {
        out.push({ ...base, signal: "user_unhappy", question: clip(question), answer: clip(answer), detail: clip(text) });
      } else {
        const prev = asked.slice(-6).find((q) => similarQuestion(q, text));
        if (prev) out.push({ ...base, signal: "repeated_question", question: clip(prev), answer: clip(answer), detail: clip(text) });
      }
      asked.push(text);
      question = text;
    } else if (c.kind === "assistant" && c.text?.trim()) {
      answer = c.text.trim();
      const hit = !(c.toolCalls ?? []).length && NO_ANSWER_RE.exec(answer);
      if (hit) out.push({ ...base, signal: "no_answer", question: clip(question), answer: clip(answer), detail: hit[0] });
    } else if (c.kind === "tool_result" && c.isError) {
      out.push({ ...base, signal: "tool_error", question: clip(question), answer: "", detail: clip(`${c.name}: ${String(c.result ?? "")}`, 400) });
    }
  }
  return out;
}

/** Mã hội thoại Inbox ứng với chat_key của phiên. */
export function inboxThreadOf(chatKey: string): string {
  if (chatKey.startsWith("cmt:")) return `post:${chatKey.slice(4, chatKey.lastIndexOf(":"))}`;
  return chatKey.replace(/^(direct|group):/, "");
}

export interface ReviewInput {
  agentId?: string | undefined;
  channelIds?: string[] | undefined;
  from?: Date | undefined;
  to?: Date | undefined;
  signals?: ReviewSignal[] | undefined;
  limit: number;
  offset: number;
  maxChars?: number | undefined;
}

const SCAN_BATCH = 50;
/** Một lần gọi quét tối đa số phiên này; chưa hết thì gọi tiếp bằng nextOffset. */
const SCAN_MAX = 500;

/** Quét các phiên trong khoảng, trả phiên có dấu hiệu cần xem lại (nặng nhất trước trong trang). */
export async function reviewSessions(db: Db, ctx: WorkspaceContext, timezone: string, f: ReviewInput) {
  const want = new Set<ReviewSignal>(f.signals?.length ? f.signals : REVIEW_SIGNALS);
  const agents = new Map((await listAgents(db, ctx)).map((a) => [a.id, a]));
  const found: Array<ReturnType<typeof item>> = [];
  const item = (s: SessionHistoryRow, findings: ReviewFinding[]) => ({
    sessionId: s.id,
    title: s.title,
    agentKey: agents.get(s.agentId)?.key ?? null,
    agentName: agents.get(s.agentId)?.name ?? null,
    channel: s.channelKind ? { id: s.channelId, kind: s.channelKind, name: s.channelName, chatKey: s.chatKey } : null,
    messageCount: s.messageCount,
    lastMessageAt: s.lastMessageAt,
    score: findings.reduce((n, x) => n + WEIGHT[x.signal], 0),
    findings,
  });
  let total = 0;
  let pos = f.offset;
  let chars = 0;
  scan: while (pos - f.offset < SCAN_MAX) {
    const page = await querySessionHistory(db, ctx, {
      ...(f.agentId ? { agentId: f.agentId } : {}),
      ...(f.channelIds ? { channelIds: f.channelIds } : {}),
      ...(f.from ? { from: f.from } : {}),
      ...(f.to ? { to: f.to } : {}),
      limit: SCAN_BATCH,
      offset: pos,
    });
    total = page.total;
    if (!page.sessions.length) break;
    const ids = page.sessions.map((s) => s.id);
    const range = { ...(f.from ? { from: f.from } : {}), ...(f.to ? { to: f.to } : {}) };
    const inboxed = page.sessions.filter((s) => s.channelId && s.chatKey && isInboxChannelKind(s.channelKind ?? ""));
    const [msgs, feedback, human] = await Promise.all([
      loadHistoryMessages(db, ctx, ids, range),
      want.has("thumbs_down") ? listMessageFeedback(db, ctx, ids) : [],
      want.has("human_takeover")
        ? listHumanReplies(
            db,
            ctx,
            [...new Set(inboxed.map((s) => s.channelId!))],
            [...new Set(inboxed.map((s) => inboxThreadOf(s.chatKey!)))],
            range,
          )
        : [],
    ]);
    for (const s of page.sessions) {
      const mine = msgs.filter((m) => m.sessionId === s.id);
      const list = detectSignals(mine);
      const before = (at: number) => {
        let q = "";
        let a = "";
        for (const m of mine) {
          if (m.createdAt.getTime() > at) break;
          const c = m.content as MessageContent;
          if (c.kind === "text" && m.role === "user") q = c.text;
          else if (c.kind === "assistant" && c.text?.trim()) a = c.text;
        }
        return { question: clip(q.trim()), answer: clip(a.trim()) };
      };
      for (const fb of feedback) {
        if (fb.sessionId !== s.id || fb.rating !== "down") continue;
        const m = mine.find((x) => x.seq === fb.seq);
        if (m) list.push({ signal: "thumbs_down", seq: fb.seq, at: m.createdAt.toISOString(), ...before(m.createdAt.getTime()), detail: fb.note });
      }
      if (s.channelId && s.chatKey && s.firstMessageAt && s.lastMessageAt) {
        const thread = inboxThreadOf(s.chatKey);
        const start = s.firstMessageAt.getTime();
        const end = s.lastMessageAt.getTime() + 24 * 3600_000;
        for (const h of human.filter((x) => x.channelId === s.channelId && x.threadId === thread).slice(0, 200)) {
          const at = new Date(h.sentAt).getTime();
          if (at >= start && at <= end) list.push({ signal: "human_takeover", seq: null, at: h.sentAt, ...before(at), detail: clip(h.text) });
        }
      }
      const kept = list.filter((x) => want.has(x.signal)).sort((a, b) => a.at.localeCompare(b.at)).slice(0, 30);
      if (kept.length) {
        const it = item(s, kept);
        const size = renderReviewItem(it, timezone).length;
        if (f.maxChars && found.length && chars + size > f.maxChars) break scan;
        found.push(it);
        chars += size;
      }
      pos += 1;
      if (found.length >= f.limit) break scan;
    }
  }
  const nextOffset = pos < total ? pos : null;
  const summary = Object.fromEntries(REVIEW_SIGNALS.map((k) => [k, found.filter((x) => x.findings.some((y) => y.signal === k)).length]));
  found.sort((a, b) => b.score - a.score);
  const markdown =
    `# Đoạn chat cần xem lại — ${rangeLabel(f.from, f.to, timezone)}\n\n` +
    `Đã quét ${pos - f.offset} / ${total} phiên, ${found.length} phiên có dấu hiệu` +
    (nextOffset !== null ? ` · quét tiếp: offset=${nextOffset}` : "") +
    "\n\nDấu hiệu do máy dò theo câu chữ, có thể nhầm — đọc lại đoạn chat trước khi kết luận.\n\n" +
    found.map((x) => renderReviewItem(x, timezone)).join("\n");
  return { total, scanned: pos - f.offset, nextOffset, summary, sessions: found, markdown };
}

function renderReviewItem(
  s: { sessionId: string; title: string | null; agentKey: string | null; channel: { kind: string; name: string | null } | null; findings: ReviewFinding[] },
  timezone: string,
): string {
  const one = (t: string) => t.replace(/\s*\n\s*/g, " / ");
  const lines = [
    `## ${s.title?.trim() || "(không tiêu đề)"}`,
    `- Phiên \`${s.sessionId}\` · agent \`${s.agentKey ?? "?"}\` · ${s.channel ? `${s.channel.kind} — ${s.channel.name ?? ""}` : "Dashboard / API"}`,
    "",
  ];
  for (const x of s.findings) {
    lines.push(`- **${SIGNAL_LABEL[x.signal]}** · ${formatInZone(new Date(x.at), timezone)}${x.detail ? `: ${one(x.detail)}` : ""}`);
    if (x.question) lines.push(`  - Hỏi: ${one(x.question)}`);
    if (x.answer) lines.push(`  - Agent: ${one(x.answer)}`);
  }
  lines.push("");
  return lines.join("\n");
}

// ===== Routes =====

export function registerChatHistoryRoutes(app: FastifyInstance, deps: { db: Db; timezone: string }) {
  const { db, timezone } = deps;

  const formatOf = (v: unknown): "json" | "md" => {
    const f = String(v ?? "json").toLowerCase();
    if (f === "json") return "json";
    if (f === "md" || f === "markdown") return "md";
    throw new BadRequest("format phải là json | md");
  };

  app.get("/v1/inbox/export", async (req, reply) => {
    try {
      const q = req.query as Record<string, unknown>;
      const format = formatOf(q.format);
      const allowed = await fullInboxChannelIds(db, req.authCtx);
      if (!allowed.length) return reply.code(403).send({ error: "Bạn không có kênh nào được xem toàn bộ hội thoại" });
      const picked = await resolveChannels(db, req.authCtx, q.channel);
      if (picked && "notFound" in picked) return reply.code(404).send({ error: picked.notFound });
      const channelIds = picked ? picked.ids.filter((id) => allowed.includes(id)) : allowed;
      if (!channelIds.length) {
        throw new BadRequest("Kênh này không có Inbox (Telegram, Zalo OA, Teams…) — dùng /v1/sessions/export?channel=… để lấy các lượt chat với agent");
      }
      const kind = q.kind === undefined || q.kind === "" ? undefined : String(q.kind);
      if (kind && kind !== "direct" && kind !== "group") throw new BadRequest("kind phải là direct | group");
      const range = parseRange(q, timezone);
      const res = await exportInbox(db, req.authCtx, timezone, {
        channelIds,
        ...range,
        ...(kind ? { kind: kind as "direct" | "group" } : {}),
        ...(typeof q.thread === "string" && q.thread ? { threadId: q.thread.slice(0, 100) } : {}),
        limit: parseInt0(q.limit, INBOX_EXPORT_LIMIT.default, INBOX_EXPORT_LIMIT.max, "limit") || INBOX_EXPORT_LIMIT.default,
        offset: parseInt0(q.offset, 0, Number.MAX_SAFE_INTEGER, "offset"),
        perThread: parseInt0(q.perThread, PER_THREAD.default, PER_THREAD.max, "perThread") || PER_THREAD.default,
      });
      await recordAudit(db, req.authCtx, "inbox.export", {
        channelIds,
        from: range.from?.toISOString() ?? null,
        to: range.to?.toISOString() ?? null,
        offset: parseInt0(q.offset, 0, Number.MAX_SAFE_INTEGER, "offset"),
        threads: res.threads.length,
        format,
      });
      const { markdown, ...json } = res;
      if (format === "json") return { range: { from: range.from ?? null, to: range.to ?? null }, ...json };
      return reply
        .type("text/markdown; charset=utf-8")
        .header("x-penai-total", String(res.total))
        .header("x-penai-next-offset", res.nextOffset === null ? "" : String(res.nextOffset))
        .send(markdown);
    } catch (err) {
      return failHistory(reply, err);
    }
  });

  app.get("/v1/sessions/review", async (req, reply) => {
    try {
      const raw = req.query as Record<string, unknown>;
      const format = formatOf(raw.format);
      const q = await parseQuery(db, req.authCtx, raw, timezone, { default: 50, max: 200 });
      if ("notFound" in q) return reply.code(404).send({ error: q.notFound });
      const res = await reviewSessions(db, req.authCtx, timezone, { ...q, signals: parseSignals(raw.signals) });
      await recordAudit(db, req.authCtx, "sessions.review", { scanned: res.scanned, sessions: res.sessions.length, format });
      const { markdown, ...json } = res;
      if (format === "json") return json;
      return reply
        .type("text/markdown; charset=utf-8")
        .header("x-penai-total", String(res.total))
        .header("x-penai-next-offset", res.nextOffset === null ? "" : String(res.nextOffset))
        .send(markdown);
    } catch (err) {
      return failHistory(reply, err);
    }
  });

  app.post("/v1/sessions/:id/feedback", async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = (req.body ?? {}) as { seq?: unknown; rating?: unknown; note?: unknown };
    const session = await getSession(db, req.authCtx, id);
    if (!session || !(await canAccessAgent(db, req.authCtx, session.agentId))) {
      return reply.code(404).send({ error: "Session không tồn tại" });
    }
    const seq = Number(b.seq);
    if (!Number.isInteger(seq) || seq < 1) return reply.code(400).send({ error: "Thiếu seq của câu trả lời" });
    const rating = b.rating === null || b.rating === "" ? null : b.rating;
    if (rating !== null && rating !== "up" && rating !== "down") return reply.code(400).send({ error: "rating phải là up | down | null" });
    const ok = await setMessageFeedback(db, req.authCtx, id, seq, rating, typeof b.note === "string" ? b.note.trim().slice(0, 1000) : "");
    if (!ok) return reply.code(404).send({ error: "Không có câu trả lời nào ở seq này" });
    return { ok: true };
  });
}

export function parseSignals(v: unknown): ReviewSignal[] {
  const list = String(v ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const bad = list.find((x) => !(REVIEW_SIGNALS as readonly string[]).includes(x));
  if (bad) throw new BadRequest(`signals không hợp lệ: ${bad}. Dùng: ${REVIEW_SIGNALS.join(", ")}`);
  return list as ReviewSignal[];
}
