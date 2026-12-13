import { sql, type SQL } from "drizzle-orm";
import type { WorkspaceContext } from "@penai/shared";
import type { Db } from "./client.js";
import { withWorkspace } from "./context.js";

/** Lịch sử tin nhắn Inbox của cả kênh theo khoảng thời gian + đánh giá câu trả lời (0042). */

type Raw = Record<string, unknown>;
const isoOf = (v: unknown): string => (v instanceof Date ? v : new Date(String(v))).toISOString();
const uuids = (ids: string[]): SQL => sql.join(ids.map((id) => sql`${id}::uuid`), sql`, `);
const texts = (ids: string[]): SQL => sql.join(ids.map((id) => sql`${id}`), sql`, `);

function between(col: SQL, f: { from?: Date | undefined; to?: Date | undefined }): SQL {
  const parts: SQL[] = [];
  if (f.from) parts.push(sql`${col} >= ${f.from.toISOString()}::timestamptz`);
  if (f.to) parts.push(sql`${col} < ${f.to.toISOString()}::timestamptz`);
  return parts.length ? sql.join(parts, sql` AND `) : sql`TRUE`;
}

export interface InboxHistoryFilter {
  channelIds: string[];
  from?: Date | undefined;
  to?: Date | undefined;
  kind?: "direct" | "group" | undefined;
  threadId?: string | undefined;
  limit: number;
  offset: number;
}

export interface InboxHistoryThread {
  channelId: string;
  threadId: string;
  kind: "direct" | "group";
  name: string;
  phone: string;
  messageCount: number;
  firstMessageAt: string;
  lastMessageAt: string;
}

/** Hội thoại có tin trong khoảng, mới nhất trước, kèm tổng số hội thoại và tổng số tin. */
export async function queryInboxHistory(
  db: Db,
  ctx: WorkspaceContext,
  f: InboxHistoryFilter,
): Promise<{ total: number; totalMessages: number; threads: InboxHistoryThread[] }> {
  if (!f.channelIds.length) return { total: 0, totalMessages: 0, threads: [] };
  const conds: SQL[] = [sql`m.channel_id IN (${uuids(f.channelIds)})`, between(sql`m.sent_at`, f)];
  if (f.threadId) conds.push(sql`m.thread_id = ${f.threadId}`);
  if (f.kind) conds.push(sql`COALESCE(t.kind, 'direct') = ${f.kind}`);
  const grouped = sql`
    SELECT m.channel_id, m.thread_id, max(t.kind) AS kind, max(t.phone) AS phone,
           max(COALESCE(NULLIF(t.contact_alias, ''), t.name)) AS name,
           count(*)::int AS n, min(m.sent_at) AS first_at, max(m.sent_at) AS last_at
    FROM inbox_messages m
    LEFT JOIN inbox_threads t ON t.channel_id = m.channel_id AND t.thread_id = m.thread_id
    WHERE ${sql.join(conds, sql` AND `)}
    GROUP BY m.channel_id, m.thread_id`;
  return withWorkspace(db, ctx, async (tx) => {
    const cnt = (await tx.execute(sql`SELECT count(*)::int AS threads, COALESCE(sum(g.n), 0)::int AS msgs FROM (${grouped}) g`)).rows[0] as Raw;
    const rows = await tx.execute(
      sql`SELECT * FROM (${grouped}) g ORDER BY g.last_at DESC, g.channel_id, g.thread_id LIMIT ${f.limit} OFFSET ${f.offset}`,
    );
    return {
      total: Number(cnt.threads),
      totalMessages: Number(cnt.msgs),
      threads: (rows.rows as Raw[]).map((r) => ({
        channelId: String(r.channel_id),
        threadId: String(r.thread_id),
        kind: r.kind === "group" ? ("group" as const) : ("direct" as const),
        name: String(r.name ?? ""),
        phone: String(r.phone ?? ""),
        messageCount: Number(r.n),
        firstMessageAt: isoOf(r.first_at),
        lastMessageAt: isoOf(r.last_at),
      })),
    };
  });
}

export interface InboxHistoryMessage {
  id: string;
  direction: "in" | "out";
  source: string;
  senderId: string;
  senderName: string;
  webUserName: string | null;
  contentType: string;
  text: string;
  media: Record<string, unknown> | null;
  meta: Record<string, unknown> | null;
  sentAt: string;
}

/** Tin của một hội thoại trong khoảng, cũ → mới. Quá `max` thì giữ các tin MỚI nhất. */
export async function loadInboxHistoryMessages(
  db: Db,
  ctx: WorkspaceContext,
  channelId: string,
  threadId: string,
  f: { from?: Date | undefined; to?: Date | undefined; max: number },
): Promise<InboxHistoryMessage[]> {
  const res = await withWorkspace(db, ctx, (tx) =>
    tx.execute(sql`
      SELECT m.*, u.name AS web_user_name FROM inbox_messages m
      LEFT JOIN users u ON u.id = m.web_user_id
      WHERE m.channel_id = ${channelId}::uuid AND m.thread_id = ${threadId} AND ${between(sql`m.sent_at`, f)}
      ORDER BY m.sent_at DESC, m.id DESC LIMIT ${f.max}`),
  );
  return (res.rows as Raw[])
    .map((r) => ({
      id: String(r.id),
      direction: r.direction === "out" ? ("out" as const) : ("in" as const),
      source: String(r.source ?? ""),
      senderId: String(r.sender_id ?? ""),
      senderName: String(r.sender_name ?? ""),
      webUserName: (r.web_user_name as string | null) ?? null,
      contentType: String(r.content_type ?? "text"),
      text: String(r.text ?? ""),
      media: (r.media as Record<string, unknown> | null) ?? null,
      meta: (r.meta as Record<string, unknown> | null) ?? null,
      sentAt: isoOf(r.sent_at),
    }))
    .reverse();
}

/** Tin do NGƯỜI trả lời (Inbox PenAI, điện thoại, Meta Business Suite) trong các hội thoại này. */
export async function listHumanReplies(
  db: Db,
  ctx: WorkspaceContext,
  channelIds: string[],
  threadIds: string[],
  f: { from?: Date | undefined; to?: Date | undefined },
): Promise<Array<{ channelId: string; threadId: string; text: string; sentAt: string }>> {
  if (!channelIds.length || !threadIds.length) return [];
  const res = await withWorkspace(db, ctx, (tx) =>
    tx.execute(sql`
      SELECT channel_id, thread_id, text, sent_at FROM inbox_messages m
      WHERE m.channel_id IN (${uuids(channelIds)}) AND m.thread_id IN (${texts(threadIds)})
        AND m.direction = 'out' AND m.source IN ('web', 'app') AND ${between(sql`m.sent_at`, f)}
      ORDER BY m.sent_at LIMIT 5000`),
  );
  return (res.rows as Raw[]).map((r) => ({
    channelId: String(r.channel_id),
    threadId: String(r.thread_id),
    text: String(r.text ?? ""),
    sentAt: isoOf(r.sent_at),
  }));
}

// ===== 👍 / 👎 =====

export interface MessageFeedbackRow {
  sessionId: string;
  seq: number;
  userId: string;
  rating: "up" | "down";
  note: string;
}

/** Ghi / đổi / bỏ (rating = null) đánh giá của một người. false = không có câu trả lời nào ở seq đó. */
export async function setMessageFeedback(
  db: Db,
  ctx: WorkspaceContext,
  sessionId: string,
  seq: number,
  rating: "up" | "down" | null,
  note = "",
): Promise<boolean> {
  return withWorkspace(db, ctx, async (tx) => {
    if (!rating) {
      await tx.execute(sql`DELETE FROM message_feedback WHERE session_id = ${sessionId}::uuid AND seq = ${seq} AND user_id = ${ctx.userId}::uuid`);
      return true;
    }
    const res = await tx.execute(sql`
      INSERT INTO message_feedback (workspace_id, session_id, seq, user_id, rating, note)
      SELECT m.workspace_id, m.session_id, m.seq, ${ctx.userId}::uuid, ${rating}, ${note}
      FROM messages m WHERE m.session_id = ${sessionId}::uuid AND m.seq = ${seq} AND m.role = 'assistant'
      ON CONFLICT (session_id, seq, user_id) DO UPDATE SET rating = EXCLUDED.rating, note = EXCLUDED.note, created_at = now()
      RETURNING seq`);
    return res.rows.length > 0;
  });
}

export async function listMessageFeedback(
  db: Db,
  ctx: WorkspaceContext,
  sessionIds: string[],
  opts: { mine?: boolean } = {},
): Promise<MessageFeedbackRow[]> {
  if (!sessionIds.length) return [];
  const res = await withWorkspace(db, ctx, (tx) =>
    tx.execute(sql`
      SELECT session_id, seq, user_id, rating, note FROM message_feedback
      WHERE session_id IN (${uuids(sessionIds)}) ${opts.mine ? sql`AND user_id = ${ctx.userId}::uuid` : sql``}
      ORDER BY created_at`),
  );
  return (res.rows as Raw[]).map((r) => ({
    sessionId: String(r.session_id),
    seq: Number(r.seq),
    userId: String(r.user_id),
    rating: r.rating === "down" ? ("down" as const) : ("up" as const),
    note: String(r.note ?? ""),
  }));
}
