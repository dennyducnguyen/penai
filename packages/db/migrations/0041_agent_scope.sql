-- 0041: Vai trò Vận hành theo agent được chọn + MCP nhiều tool + agent mới mặc định 50 vòng.
--
-- Chỉ THÊM (cột có mặc định, một bảng mới). Tài khoản và dữ liệu cũ giữ nguyên quyền như trước.

-- Phạm vi agent của người vai trò operator:
--   all      = mọi agent (như trước nay)
--   selected = chỉ agent có dòng trong agent_user_grants
-- can_edit_agents = được sửa cấu hình agent, skill, lịch hẹn của agent trong phạm vi.
ALTER TABLE workspace_members
  ADD COLUMN agent_scope text NOT NULL DEFAULT 'all' CHECK (agent_scope IN ('all', 'selected')),
  ADD COLUMN can_edit_agents boolean NOT NULL DEFAULT false;

-- Quy trình / khóa bí mật thuộc agent nào (rỗng = chung của workspace, người bị giới hạn không thấy).
ALTER TABLE workflows ADD COLUMN agent_ids uuid[] NOT NULL DEFAULT '{}';
ALTER TABLE workspace_secrets ADD COLUMN agent_ids uuid[] NOT NULL DEFAULT '{}';

-- Bảng dữ liệu (CSDL của workspace) thuộc agent nào. Không có dòng = chung của workspace.
CREATE TABLE wsdb_table_agents (
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  table_name text NOT NULL,
  agent_ids uuid[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, table_name)
);
ALTER TABLE wsdb_table_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE wsdb_table_agents FORCE ROW LEVEL SECURITY;
CREATE POLICY ws_isolation ON wsdb_table_agents
  USING (workspace_id = NULLIF(current_setting('app.workspace_id', true), '')::uuid)
  WITH CHECK (workspace_id = NULLIF(current_setting('app.workspace_id', true), '')::uuid);
GRANT SELECT, INSERT, UPDATE, DELETE ON wsdb_table_agents TO penai_app;

-- MCP: mô tả "dùng để làm gì" (agent đọc để chọn đúng MCP) + tool ghim luôn nạp sẵn.
ALTER TABLE mcp_servers
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN pinned_tools jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Agent mới mặc định 50 vòng (agent đang có giữ nguyên số đã đặt).
ALTER TABLE agents ALTER COLUMN max_iterations SET DEFAULT 50;
