/**
 * Đọc lịch sử chat theo agent + khoảng thời gian (06/12/2026) — để rút đoạn chat,
 * lấy kiến thức cập nhật skill / prompt.
 *
 *   GET /v1/sessions?agent=&from=&to=&limit=&offset=   danh sách phiên + số tin (chia trang)
 *   GET /v1/sessions/export?agent=&from=&to=&limit=&offset=&format=json|md&tools=0|1
 *                                                      nội dung chat của nhiều phiên một lần
 *
 * Mọi tham số đều tùy chọn (bỏ trống = lấy hết). Ngày dạng YYYY-MM-DD hiểu theo múi giờ
 * doanh nghiệp (config.timezone); `to` là ngày CUỐI, tính trọn ngày đó. Cũng nhận mốc
 * ISO đầy đủ (2026-12-01T08:00:00+07:00). Quyền: như đọc một phiên — member chỉ thấy
 * phiên của chính mình và agent được gán.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { MessageContent, WorkspaceContext } from "@penai/shared";
import {
  getAgentById,
  getAgentByKey,
  listAgents,
  loadHistoryMessages,
  querySessionHistory,
  recordAudit,
  type Db,
  type HistoryMessage,
  type SessionHistoryRow,
} from "@penai/db";
import { formatInZone, startOfLocalDay } from "@penai/core";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Kết quả tool dài (trang web, file) cắt bớt — đủ để hiểu agent đã thấy gì. */
const TOOL_RESULT_MAX = 2000;

export const SESSION_LIST_LIMIT = { default: 50, max: 500 };
export const SESSION_EXPORT_LIMIT = { default: 20, max: 100 };

class BadRequest extends Error {}

/** Có tham số lọc nào không — không có thì GET /v1/sessions giữ hành vi cũ (trả hết, không đếm). */
export function hasHistoryQuery(q: Record<string, unknown>): boolean {
  return ["agent", "from", "to", "limit", "offset"].some((k) => q[k] !== undefined && q[k] !== "");
}

function nextDateKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return t.toISOString().slice(0, 10);
}

/** "2026-12-01" → 00:00 ngày đó (from) hoặc 00:00 ngày kế (to, tính trọn ngày); ISO → đúng mốc. */
export function parseBound(v: unknown, kind: "from" | "to", timezone: string): Date | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  const s = String(v).trim();
  if (DATE_RE.test(s)) {
    try {
      return startOfLocalDay(kind === "to" ? nextDateKey(s) : s, timezone);
    } catch {
      throw new BadRequest(`${kind} không hợp lệ: ${s}`);
    }
  }
  const t = new Date(s);
  if (Number.isNaN(t.getTime())) {
    throw new BadRequest(`${kind} không hợp lệ: "${s}" — dùng YYYY-MM-DD hoặc mốc ISO (2026-12-01T08:00:00+07:00)`);
  }
  return t;
}

function parseInt0(v: unknown, def: number, max: number, name: string): number {
  if (v === undefined || v === "") return def;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new BadRequest(`${name} phải là số nguyên ≥ 0`);
  return Math.min(n, max);
}

interface ParsedQuery {
  agentId?: string;
  from?: Date;
  to?: Date;
  limit: number;
  offset: number;
}

async function parseQuery(
  db: Db,
  ctx: WorkspaceContext,
  q: Record<string, unknown>,
  timezone: string,
  limits: { default: number; max: number },
): Promise<ParsedQuery | { notFound: string }> {
  const from = parseBound(q.from, "from", timezone);
  const to = parseBound(q.to, "to", timezone);
  if (from && to && from >= to) throw new BadRequest("from phải trước to");
  let agentId: string | undefined;
  const agent = typeof q.agent === "string" ? q.agent.trim() : "";
  if (agent) {
    const row = UUID_RE.test(agent) ? await getAgentById(db, ctx, agent) : await getAgentByKey(db, ctx, agent);
    if (!row) return { notFound: `Agent "${agent}" không tồn tại` };
    agentId = row.id;
  }
  return {
    ...(agentId ? { agentId } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    limit: parseInt0(q.limit, limits.default, limits.max, "limit") || limits.default,
    offset: parseInt0(q.offset, 0, Number.MAX_SAFE_INTEGER, "offset"),
  };
}

function channelOf(s: SessionHistoryRow) {
  return s.channelKind ? { kind: s.channelKind, name: s.channelName, chatKey: s.chatKey } : null;
}

export interface ExportedMessage {
  seq: number;
  role: string;
  at: string;
  text: string | null;
  /** Tên tool agent gọi ở lượt này. */
  toolCalls?: string[];
  /** Chỉ có khi tools=1. */
  toolArgs?: Array<{ name: string; arguments: unknown }>;
  tool?: { name: string; isError: boolean };
}

/** Rút tin nhắn lưu trữ thành dạng dễ đọc. tools=false: bỏ kết quả tool và lượt chỉ gọi tool. */
export function toExportMessages(rows: HistoryMessage[], withTools: boolean): ExportedMessage[] {
  const out: ExportedMessage[] = [];
  for (const m of rows) {
    const c = m.content as MessageContent;
    const base = { seq: m.seq, role: m.role, at: m.createdAt.toISOString() };
    if (c.kind === "text") {
      out.push({ ...base, text: c.text });
    } else if (c.kind === "assistant") {
      const names = (c.toolCalls ?? []).map((t) => t.name);
      const text = c.text?.trim() ? c.text : null;
      if (!text && !withTools) continue;
      out.push({
        ...base,
        text,
        ...(names.length ? { toolCalls: names } : {}),
        ...(withTools && names.length
          ? { toolArgs: (c.toolCalls ?? []).map((t) => ({ name: t.name, arguments: t.args })) }
          : {}),
      });
    } else if (c.kind === "tool_result") {
      if (!withTools) continue;
      const r = String(c.result ?? "");
      out.push({
        ...base,
        text: r.length > TOOL_RESULT_MAX ? `${r.slice(0, TOOL_RESULT_MAX)}… [cắt bớt ${r.length - TOOL_RESULT_MAX} ký tự]` : r,
        tool: { name: c.name, isError: Boolean(c.isError) },
      });
    }
  }
  return out;
}

const ROLE_VI: Record<string, string> = {
  user: "Người dùng",
  assistant: "Agent",
  tool: "Tool",
  system: "Hệ thống",
};

export function renderMarkdown(
  sessions: Array<{
    id: string;
    title: string | null;
    agentKey: string | null;
    agentName: string | null;
    channel: { kind: string; name: string | null } | null;
    messages: ExportedMessage[];
  }>,
  timezone: string,
  header: string,
): string {
  const lines: string[] = [header, ""];
  for (const s of sessions) {
    lines.push(`## ${s.title?.trim() || "(không tiêu đề)"}`);
    const src = s.channel ? `${s.channel.kind}${s.channel.name ? ` — ${s.channel.name}` : ""}` : "Dashboard / API";
    lines.push(`- Phiên: \`${s.id}\` · Agent: ${s.agentName ?? "?"} (\`${s.agentKey ?? "?"}\`) · Nguồn: ${src}`);
    lines.push("");
    for (const m of s.messages) {
      const when = formatInZone(new Date(m.at), timezone);
      const who = m.tool ? `Tool ${m.tool.name}${m.tool.isError ? " (lỗi)" : ""}` : (ROLE_VI[m.role] ?? m.role);
      const calls = m.toolCalls?.length ? ` _(gọi tool: ${m.toolCalls.join(", ")})_` : "";
      lines.push(`**${who}** · ${when}${calls}`);
      if (m.text) lines.push("", m.text.trim());
      lines.push("");
    }
    lines.push("---", "");
  }
  return lines.join("\n");
}

function fail(reply: FastifyReply, err: unknown) {
  if (err instanceof BadRequest) return reply.code(400).send({ error: err.message });
  throw err;
}

/** GET /v1/sessions khi có tham số lọc. */
export async function handleSessionList(
  db: Db,
  timezone: string,
  req: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const q = await parseQuery(db, req.authCtx, req.query as Record<string, unknown>, timezone, SESSION_LIST_LIMIT);
    if ("notFound" in q) return reply.code(404).send({ error: q.notFound });
    const { total, sessions } = await querySessionHistory(db, req.authCtx, q);
    const next = q.offset + sessions.length;
    return {
      total,
      nextOffset: next < total ? next : null,
      sessions: sessions.map((s) => ({
        id: s.id,
        agentId: s.agentId,
        title: s.title,
        ownerUserId: s.ownerUserId,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        messageCount: s.messageCount,
        firstMessageAt: s.firstMessageAt,
        lastMessageAt: s.lastMessageAt,
        channel: channelOf(s),
      })),
    };
  } catch (err) {
    return fail(reply, err);
  }
}

export function registerSessionHistoryRoutes(app: FastifyInstance, deps: { db: Db; timezone: string }) {
  const { db, timezone } = deps;

  app.get("/v1/sessions/export", async (req, reply) => {
    try {
      const raw = req.query as Record<string, unknown>;
      const q = await parseQuery(db, req.authCtx, raw, timezone, SESSION_EXPORT_LIMIT);
      if ("notFound" in q) return reply.code(404).send({ error: q.notFound });
      const format = String(raw.format ?? "json").toLowerCase();
      if (format !== "json" && format !== "md" && format !== "markdown") {
        throw new BadRequest("format phải là json | md");
      }
      const withTools = raw.tools === "1" || raw.tools === "true";

      const { total, sessions } = await querySessionHistory(db, req.authCtx, q);
      const msgs = await loadHistoryMessages(
        db,
        req.authCtx,
        sessions.map((s) => s.id),
        q,
      );
      const bySession = new Map<string, HistoryMessage[]>();
      for (const m of msgs) {
        const arr = bySession.get(m.sessionId) ?? [];
        arr.push(m);
        bySession.set(m.sessionId, arr);
      }
      const agents = new Map((await listAgents(db, req.authCtx)).map((a) => [a.id, a]));
      const items = sessions.map((s) => ({
        id: s.id,
        title: s.title,
        agentId: s.agentId,
        agentKey: agents.get(s.agentId)?.key ?? null,
        agentName: agents.get(s.agentId)?.name ?? null,
        channel: channelOf(s),
        createdAt: s.createdAt,
        firstMessageAt: s.firstMessageAt,
        lastMessageAt: s.lastMessageAt,
        messages: toExportMessages(bySession.get(s.id) ?? [], withTools),
      }));
      const next = q.offset + sessions.length;
      const nextOffset = next < total ? next : null;

      // Nội dung chat có thể chứa thông tin khách — ghi lại ai xuất, lọc gì.
      await recordAudit(db, req.authCtx, "sessions.export", {
        agentId: q.agentId ?? null,
        from: q.from?.toISOString() ?? null,
        to: q.to?.toISOString() ?? null,
        offset: q.offset,
        sessions: items.length,
        format,
      });

      if (format === "json") {
        return {
          total,
          nextOffset,
          range: { from: q.from ?? null, to: q.to ?? null },
          sessions: items,
        };
      }
      const range =
        q.from || q.to
          ? `${q.from ? formatInZone(q.from, timezone) : "đầu"} → ${q.to ? formatInZone(q.to, timezone) : "nay"}`
          : "toàn bộ";
      const header =
        `# Lịch sử chat — ${range}\n\n` +
        `Phiên ${q.offset + 1}–${q.offset + items.length} / ${total}` +
        (nextOffset !== null ? ` · trang sau: offset=${nextOffset}` : "");
      return reply
        .type("text/markdown; charset=utf-8")
        .header("x-penai-total", String(total))
        .header("x-penai-next-offset", nextOffset === null ? "" : String(nextOffset))
        .send(renderMarkdown(items, timezone, header));
    } catch (err) {
      return fail(reply, err);
    }
  });
}
