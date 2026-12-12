-- 0042: Lịch sử chat theo kênh + đánh giá câu trả lời + khóa API giới hạn phạm vi.
--
-- Chỉ THÊM (cột cho phép NULL / có mặc định, một bảng mới, chỉ mục).

-- Phiên thuộc kênh nào. Trước đây chỉ channel_sessions biết, mà bảng đó chỉ giữ phiên MỚI NHẤT
-- của mỗi hội thoại: khách gõ /new là phiên cũ mất thông tin kênh.
ALTER TABLE sessions
  ADD COLUMN channel_id uuid REFERENCES channels(id) ON DELETE SET NULL,
  ADD COLUMN chat_key text;
CREATE INDEX sessions_channel_idx ON sessions(channel_id) WHERE channel_id IS NOT NULL;

UPDATE sessions s SET channel_id = cs.channel_id, chat_key = cs.chat_key
FROM channel_sessions cs WHERE cs.session_id = s.id;

-- Phiên cũ đã bị /new thay: tiêu đề tự đặt dạng "<loại kênh>:<tên người>". Chỉ gán khi agent đó
-- có đúng MỘT kênh loại này (nhiều kênh thì không đoán).
UPDATE sessions s SET channel_id = c.id
FROM channels c
WHERE s.channel_id IS NULL AND c.workspace_id = s.workspace_id AND c.agent_id = s.agent_id
  AND s.title LIKE c.kind || ':%'
  AND (SELECT count(*) FROM channels c2
       WHERE c2.workspace_id = c.workspace_id AND c2.agent_id = c.agent_id AND c2.kind = c.kind) = 1;

-- Lấy tin cả kênh theo khoảng thời gian
CREATE INDEX inbox_messages_time_idx ON inbox_messages(channel_id, sent_at);

-- 👍 / 👎 cho câu trả lời của agent
CREATE TABLE message_feedback (
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  seq bigint NOT NULL,
  user_id uuid NOT NULL,
  rating text NOT NULL CHECK (rating IN ('up', 'down')),
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, seq, user_id)
);
ALTER TABLE message_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_feedback FORCE ROW LEVEL SECURITY;
CREATE POLICY ws_isolation ON message_feedback
  USING (workspace_id = NULLIF(current_setting('app.workspace_id', true), '')::uuid)
  WITH CHECK (workspace_id = NULLIF(current_setting('app.workspace_id', true), '')::uuid);
GRANT SELECT, INSERT, UPDATE, DELETE ON message_feedback TO penai_app;

-- Khóa API: full = theo vai trò như trước nay; history = chỉ đọc lịch sử chat, agent và skill.
-- agent_ids: NULL = mọi agent; có giá trị = chỉ các agent này (và kênh gắn với chúng).
ALTER TABLE api_keys
  ADD COLUMN scope text NOT NULL DEFAULT 'full' CHECK (scope IN ('full', 'history')),
  ADD COLUMN agent_ids uuid[];

CREATE OR REPLACE FUNCTION auth_lookup_api_key_v3(p_hash text)
RETURNS TABLE (
  id uuid, user_id uuid, workspace_id uuid, role text,
  expires_at timestamptz, revoked_at timestamptz, scope text, agent_ids uuid[]
)
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
  SELECT k.id, k.user_id, k.workspace_id, k.role, k.expires_at, k.revoked_at, k.scope, k.agent_ids
  FROM api_keys k
  WHERE k.key_hash = p_hash
$$;
REVOKE ALL ON FUNCTION auth_lookup_api_key_v3(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth_lookup_api_key_v3(text) TO penai_app;
