import { sql, type SQL } from "drizzle-orm";
import type { MessageContent, MessageRole, WorkspaceContext } from "@penai/shared";
import type { Db } from "./client.js";
import { agentScopeSql } from "./agent-scope.js";
import { withWorkspace } from "./context.js";

/**
 * Lịch sử chat cho việc đọc lại / rút kiến thức (06/12/2026):
 * lọc phiên theo agent + khoảng thời gian, đọc tin nhắn của nhiều phiên một lần.
 *
 * Khoảng thời gian tính theo GIỜ TIN NHẮN (messages.created_at), không theo giờ tạo
 * phiên: phiên mở từ tháng trước nhưng hôm nay còn chat vẫn được lấy, và chỉ lấy
 * các tin nằm trong khoảng. Member chỉ thấy phiên của chính mình (như listSessions).
 */

export interface SessionHistoryFilter {
  agentId?: string;
  /** Chỉ phiên của các kênh này. */
  channelIds?: string[];
  /** Tin nhắn từ thời điểm này (bao gồm). */
  from?: Date;
  /** Tin nhắn trước thời điểm này (không bao gồm). */
  to?: Date;
  limit: number;
  offset: number;
}

export interface SessionHistoryRow {
  id: string;
  agentId: string;
  title: string | null;
  ownerUserId: string | null;
  createdAt: Date;
  updatedAt: Date;
  /** Số tin nhắn (trong khoảng thời gian nếu có lọc). */
  messageCount: number;
  firstMessageAt: Date | null;
  lastMessageAt: Date | null;
  /** Kênh chat của phiên (telegram, zalo…) — null = Dashboard / API / cron. */
  channelId: string | null;
  channelKind: string | null;
  channelName: string | null;
  chatKey: string | null;
}

export interface HistoryMessage {
  sessionId: string;
  seq: number;
  role: MessageRole;
  content: MessageContent;
  createdAt: Date;
}

function rangeOn(col: SQL, f: { from?: Date; to?: Date }): SQL {
  const parts: SQL[] = [];
  if (f.from) parts.push(sql`${col} >= ${f.from.toISOString()}::timestamptz`);
  if (f.to) parts.push(sql`${col} < ${f.to.toISOString()}::timestamptz`);
  return parts.length ? sql.join(parts, sql` AND `) : sql`TRUE`;
}

const asDate = (v: unknown): Date | null => (v == null ? null : v instanceof Date ? v : new Date(String(v)));

/**
 * Danh sách phiên theo bộ lọc + số tin, kèm tổng số phiên khớp (để chia trang).
 * Có lọc thời gian → chỉ phiên có ít nhất 1 tin trong khoảng.
 */
export async function querySessionHistory(
  db: Db,
  ctx: WorkspaceContext,
  f: SessionHistoryFilter,
): Promise<{ total: number; sessions: SessionHistoryRow[] }> {
  const timed = Boolean(f.from || f.to);
  const conds: SQL[] = [];
  if (f.agentId) conds.push(sql`s.agent_id = ${f.agentId}::uuid`);
  if (f.channelIds) {
    conds.push(
      f.channelIds.length
        ? sql`s.channel_id IN (${sql.join(f.channelIds.map((id) => sql`${id}::uuid`), sql`, `)})`
        : sql`FALSE`,
    );
  }
  if (ctx.role === "member") conds.push(sql`s.owner_user_id = ${ctx.userId}::uuid`);
  if (ctx.agentIds !== undefined) conds.push(agentScopeSql(ctx, sql`s.agent_id`));
  if (timed) {
    conds.push(
      sql`EXISTS (SELECT 1 FROM messages m0 WHERE m0.session_id = s.id AND ${rangeOn(sql`m0.created_at`, f)})`,
    );
  }
  const where = conds.length ? sql.join(conds, sql` AND `) : sql`TRUE`;

  return withWorkspace(db, ctx, async (tx) => {
    const totalRes = await tx.execute(sql`SELECT count(*)::int AS n FROM sessions s WHERE ${where}`);
    const total = Number((totalRes.rows[0] as { n: number } | undefined)?.n ?? 0);
    const res = await tx.execute(sql`
      SELECT s.id, s.agent_id, s.title, s.owner_user_id, s.created_at, s.updated_at,
             st.message_count, st.first_at, st.last_at,
             ch.kind AS channel_kind, ch.name AS channel_name, s.channel_id, s.chat_key
      FROM sessions s
      JOIN LATERAL (
        SELECT count(*)::int AS message_count, min(m.created_at) AS first_at, max(m.created_at) AS last_at
        FROM messages m
        WHERE m.session_id = s.id AND ${rangeOn(sql`m.created_at`, f)}
      ) st ON TRUE
      LEFT JOIN channels ch ON ch.id = s.channel_id
      WHERE ${where}
      ORDER BY coalesce(st.last_at, s.updated_at) DESC, s.id
      LIMIT ${f.limit} OFFSET ${f.offset}
    `);
    const sessions = (res.rows as Array<Record<string, unknown>>).map((r) => ({
      id: r.id as string,
      agentId: r.agent_id as string,
      title: (r.title as string | null) ?? null,
      ownerUserId: (r.owner_user_id as string | null) ?? null,
      createdAt: asDate(r.created_at)!,
      updatedAt: asDate(r.updated_at)!,
      messageCount: Number(r.message_count ?? 0),
      firstMessageAt: asDate(r.first_at),
      lastMessageAt: asDate(r.last_at),
      channelId: (r.channel_id as string | null) ?? null,
      channelKind: (r.channel_kind as string | null) ?? null,
      channelName: (r.channel_name as string | null) ?? null,
      chatKey: (r.chat_key as string | null) ?? null,
    }));
    return { total, sessions };
  });
}

/** Tin nhắn của nhiều phiên (đã lọc quyền ở querySessionHistory), trong khoảng thời gian nếu có. */
export async function loadHistoryMessages(
  db: Db,
  ctx: WorkspaceContext,
  sessionIds: string[],
  f: { from?: Date; to?: Date },
): Promise<HistoryMessage[]> {
  if (sessionIds.length === 0) return [];
  const ids = sql.join(
    sessionIds.map((id) => sql`${id}::uuid`),
    sql`, `,
  );
  return withWorkspace(db, ctx, async (tx) => {
    const res = await tx.execute(sql`
      SELECT session_id, seq, role, content, created_at
      FROM messages m
      WHERE m.session_id IN (${ids}) AND ${rangeOn(sql`m.created_at`, f)}
      ORDER BY m.session_id, m.seq
    `);
    return (res.rows as Array<Record<string, unknown>>).map((r) => ({
      sessionId: r.session_id as string,
      seq: Number(r.seq),
      role: r.role as MessageRole,
      content: r.content as MessageContent,
      createdAt: asDate(r.created_at)!,
    }));
  });
}
