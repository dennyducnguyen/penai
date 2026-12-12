/**
 * Đọc lịch sử chat theo agent + khoảng thời gian (06/12/2026) — để rút đoạn chat,
 * lấy kiến thức cập nhật skill / prompt.
 *
 *   GET /v1/sessions?agent=&channel=&from=&to=&limit=&offset=   danh sách phiên + số tin (chia trang)
 *   GET /v1/sessions/export?agent=&channel=&from=&to=&limit=&offset=&format=json|md&tools=0|1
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
  listChannels,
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

export class BadRequest extends Error {}

/** Có tham số lọc nào không — không có thì GET /v1/sessions giữ hành vi cũ (trả hết, không đếm). */
export function hasHistoryQuery(q: Record<string, unknown>): boolean {
  return ["agent", "channel", "from", "to", "limit", "offset"].some((k) => q[k] !== undefined && q[k] !== "");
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

export function parseInt0(v: unknown, def: number, max: number, name: string): number {
  if (v === undefined || v === "") return def;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new BadRequest(`${name} phải là số nguyên ≥ 0`);
  return Math.min(n, max);
}

interface ParsedQuery {
  agentId?: string;
  channelIds?: string[];
  from?: Date;
  to?: Date;
  limit: number;
  offset: number;
}

/** from / to trong query; from phải trước to. */
export function parseRange(q: Record<string, unknown>, timezone: string): { from?: Date; to?: Date } {
  const from = parseBound(q.from, "from", timezone);
  const to = parseBound(q.to, "to", timezone);
  if (from && to && from >= to) throw new BadRequest("from phải trước to");
  return { ...(from ? { from } : {}), ...(to ? { to } : {}) };
}

/**
 * `channel`: id, tên kênh, "loại:tên" hoặc loại kênh (vd facebook = mọi Fanpage); nhiều giá trị cách nhau
 * dấu phẩy. Trống → null (không lọc). Chỉ thấy kênh trong phạm vi agent của người gọi.
 */
export async function resolveChannels(
  db: Db,
  ctx: WorkspaceContext,
  v: unknown,
): Promise<{ ids: string[] } | { notFound: string } | null> {
  const raw = Array.isArray(v) ? v.join(",") : String(v ?? "");
  const all = raw.trim() ? await listChannels(db, ctx) : [];
  const match = (name: string) => {
    const k = name.trim().toLowerCase();
    const exact = all.filter((c) => c.id === k || c.name.toLowerCase() === k || `${c.kind}:${c.name}`.toLowerCase() === k);
    return exact.length ? exact : all.filter((c) => c.kind === k);
  };
  if (!raw.trim()) return null;
  const whole = match(raw); // tên kênh có thể chứa dấu phẩy
  if (whole.length) return { ids: whole.map((c) => c.id) };
  const ids = new Set<string>();
  for (const part of raw.split(",").filter((x) => x.trim())) {
    const hit = match(part);
    if (!hit.length) {
      return { notFound: `Kênh "${part.trim()}" không có. Kênh đang có: ${all.map((c) => `${c.kind}:${c.name}`).join(", ") || "(trống)"}` };
    }
    for (const c of hit) ids.add(c.id);
  }
  return { ids: [...ids] };
}

export async function parseQuery(
  db: Db,
  ctx: WorkspaceContext,
  q: Record<string, unknown>,
  timezone: string,
  limits: { default: number; max: number },
): Promise<ParsedQuery | { notFound: string }> {
  const range = parseRange(q, timezone);
  const channels = await resolveChannels(db, ctx, q.channel);
  if (channels && "notFound" in channels) return channels;
  let agentId: string | undefined;
  const agent = typeof q.agent === "string" ? q.agent.trim() : "";
  if (agent) {
    const row = UUID_RE.test(agent) ? await getAgentById(db, ctx, agent) : await getAgentByKey(db, ctx, agent);
    if (!row) return { notFound: `Agent "${agent}" không tồn tại` };
    agentId = row.id;
  }
  return {
    ...(agentId ? { agentId } : {}),
    ...(channels ? { channelIds: channels.ids } : {}),
    ...range,
    limit: parseInt0(q.limit, limits.default, limits.max, "limit") || limits.default,
    offset: parseInt0(q.offset, 0, Number.MAX_SAFE_INTEGER, "offset"),
  };
}

function channelOf(s: SessionHistoryRow) {
  return s.channelKind ? { id: s.channelId, kind: s.channelKind, name: s.channelName, chatKey: s.chatKey } : null;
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

export function failHistory(reply: FastifyReply, err: unknown) {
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
    return failHistory(reply, err);
  }
}

/** Nội dung nhiều phiên một lần. `maxChars`: dừng khi bản Markdown dài quá mức (cho AI đọc). */
export async function exportSessions(
  db: Db,
  ctx: WorkspaceContext,
  timezone: string,
  q: ParsedQuery,
  withTools: boolean,
  maxChars?: number,
) {
  const { total, sessions } = await querySessionHistory(db, ctx, q);
  const msgs = await loadHistoryMessages(db, ctx, sessions.map((s) => s.id), q);
  const bySession = new Map<string, HistoryMessage[]>();
  for (const m of msgs) {
    const arr = bySession.get(m.sessionId) ?? [];
    arr.push(m);
    bySession.set(m.sessionId, arr);
  }
  const agents = new Map((await listAgents(db, ctx)).map((a) => [a.id, a]));
  let items = sessions.map((s) => ({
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
  if (maxChars) {
    let chars = 0;
    let n = 0;
    for (const it of items) {
      chars += renderMarkdown([it], timezone, "").length;
      if (n && chars > maxChars) break;
      n += 1;
    }
    items = items.slice(0, n);
  }
  const next = q.offset + items.length;
  const nextOffset = items.length && next < total ? next : null;
  const markdown = () => {
    const range =
      q.from || q.to
        ? `${q.from ? formatInZone(q.from, timezone) : "đầu"} → ${q.to ? formatInZone(q.to, timezone) : "nay"}`
        : "toàn bộ";
    const header =
      `# Lịch sử chat — ${range}\n\n` +
      `Phiên ${items.length ? q.offset + 1 : 0}–${next} / ${total}` +
      (nextOffset !== null ? ` · trang sau: offset=${nextOffset}` : "");
    const text = renderMarkdown(items, timezone, header);
    return maxChars && text.length > maxChars * 1.2 ? `${text.slice(0, maxChars)}\n… [phiên dài, đã cắt — thu hẹp from/to để đọc tiếp]` : text;
  };
  return { total, items, nextOffset, markdown };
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

      const { total, items, nextOffset, markdown } = await exportSessions(db, req.authCtx, timezone, q, withTools);

      // Nội dung chat có thể chứa thông tin khách — ghi lại ai xuất, lọc gì.
      await recordAudit(db, req.authCtx, "sessions.export", {
        agentId: q.agentId ?? null,
        channelIds: q.channelIds ?? null,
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
      return reply
        .type("text/markdown; charset=utf-8")
        .header("x-penai-total", String(total))
        .header("x-penai-next-offset", nextOffset === null ? "" : String(nextOffset))
        .send(markdown());
    } catch (err) {
      return failHistory(reply, err);
    }
  });
}
