/**
 * Phạm vi agent của người dùng (0041). `ctx.agentIds` có mặt = người này chỉ được
 * đụng tới các agent đó (vai trò Vận hành, "Chỉ agent được chọn"); không có = không
 * giới hạn theo agent. Quyền luôn đọc mới từ workspace_members, không lưu ở phiên.
 */
import { and, eq, sql, type SQL } from "drizzle-orm";
import { hasRole, type WorkspaceContext, type WorkspaceRole } from "@penai/shared";
import type { Db } from "./client.js";
import { withWorkspace } from "./context.js";
import { agentUserGrants, users, workspaceMembers } from "./schema.js";

/** Người này có bị giới hạn theo agent không. */
export function isAgentScoped(ctx: WorkspaceContext): boolean {
  return ctx.agentIds !== undefined;
}

/** Agent nằm trong phạm vi (không giới hạn → luôn đúng). */
export function agentInScope(ctx: WorkspaceContext, agentId: string | null | undefined): boolean {
  if (ctx.agentIds === undefined) return true;
  return Boolean(agentId) && ctx.agentIds.includes(agentId as string);
}

/** Có ít nhất một agent trong phạm vi (thấy được). */
export function anyAgentInScope(ctx: WorkspaceContext, ids: readonly string[]): boolean {
  return ctx.agentIds === undefined || ids.some((id) => ctx.agentIds!.includes(id));
}

/** Thuộc trọn phạm vi và có ít nhất một agent (sửa được — không đụng agent người khác). */
export function ownsAllAgents(ctx: WorkspaceContext, ids: readonly string[]): boolean {
  if (ctx.agentIds === undefined) return true;
  return ids.length > 0 && ids.every((id) => ctx.agentIds!.includes(id));
}

/** Điều kiện SQL "cột là agent trong phạm vi". */
export function agentScopeSql(ctx: WorkspaceContext, col: SQL): SQL {
  if (ctx.agentIds === undefined) return sql`TRUE`;
  if (!ctx.agentIds.length) return sql`FALSE`;
  return sql`${col} IN (${sql.join(ctx.agentIds.map((id) => sql`${id}::uuid`), sql`, `)})`;
}

/** Điều kiện SQL "mảng agent có ít nhất một agent trong phạm vi". */
export function agentOverlapSql(ctx: WorkspaceContext, col: SQL): SQL {
  if (ctx.agentIds === undefined) return sql`TRUE`;
  if (!ctx.agentIds.length) return sql`FALSE`;
  return sql`${col} && ARRAY[${sql.join(ctx.agentIds.map((id) => sql`${id}::uuid`), sql`, `)}]::uuid[]`;
}

/** Được sửa cấu hình / skill / lịch hẹn / trí nhớ của agent này. */
export function canEditAgent(ctx: WorkspaceContext, agentId: string | null | undefined): boolean {
  if (hasRole(ctx.role, "ws_admin")) return true;
  return ctx.role === "operator" && ctx.canEditAgents === true && agentInScope(ctx, agentId);
}

/** Được sửa ít nhất là agent trong phạm vi của mình (chưa xét agent nào). */
export function canEditSomeAgents(ctx: WorkspaceContext): boolean {
  return hasRole(ctx.role, "ws_admin") || (ctx.role === "operator" && ctx.canEditAgents === true);
}

/** Lời từ chối thống nhất. */
export const AGENT_SCOPE_DENIED = "Nội dung này ngoài các agent bạn được giao — hãy nhờ quản trị viên";

/**
 * Ngữ cảnh của một người theo quyền HIỆN TẠI: vai trò + phạm vi agent. null nếu đã
 * bị gỡ khỏi workspace hoặc bị khóa. Dùng cho phiên web, kết nối MCP, lịch hẹn và
 * quy trình chạy thay mặt người đó.
 */
export async function loadMemberContext(db: Db, workspaceId: string, userId: string): Promise<WorkspaceContext | null> {
  const base: WorkspaceContext = { workspaceId, userId, role: "member" };
  return withWorkspace(db, base, async (tx) => {
    const rows = await tx
      .select({
        role: workspaceMembers.role,
        agentScope: workspaceMembers.agentScope,
        canEditAgents: workspaceMembers.canEditAgents,
        isActive: users.isActive,
      })
      .from(workspaceMembers)
      .innerJoin(users, eq(users.id, workspaceMembers.userId))
      .where(and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.workspaceId, workspaceId)))
      .limit(1);
    const row = rows[0];
    if (!row || row.isActive === false) return null;
    const role = row.role as WorkspaceRole;
    const ctx: WorkspaceContext = { workspaceId, userId, role };
    if (role !== "operator") return ctx;
    if (row.canEditAgents) ctx.canEditAgents = true;
    if (row.agentScope === "selected") {
      const grants = await tx
        .select({ agentId: agentUserGrants.agentId })
        .from(agentUserGrants)
        .where(eq(agentUserGrants.userId, userId));
      ctx.agentIds = grants.map((g) => g.agentId);
    }
    return ctx;
  });
}
