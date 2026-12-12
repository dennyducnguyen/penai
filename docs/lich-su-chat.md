# Đọc và phân tích lịch sử chat

Dùng để lấy các đoạn chat ra ngoài cho AI phân tích: khách hay hỏi gì, nhu cầu, phàn nàn; agent trả lời
chỗ nào chưa tốt để sửa skill / system prompt. Đầy đủ từ bản **1.27.0**.

## Chọn API nào

| Cần gì | API |
|---|---|
| **Tin nhắn khách của một kênh** (Zalo cá nhân, WhatsApp, Facebook, Instagram) trong khoảng ngày — gồm cả tin nhân viên trả lời, bình luận bài viết | `GET /v1/inbox/export` |
| **Người dùng chat với agent** (mọi kênh, trang Chat, API) kèm công cụ agent đã gọi | `GET /v1/sessions/export` |
| **Chỗ agent trả lời chưa tốt** để cải thiện skill | `GET /v1/sessions/review` |
| Danh sách phiên, số tin (không lấy nội dung) | `GET /v1/sessions?…` |

Telegram, Zalo OA, Teams, Slack… không có Inbox: PenAI chỉ lưu các lượt agent xử lý → dùng `/v1/sessions/export?channel=telegram`.

## Khóa API

Dashboard → **Khóa API** → chọn **Chỉ đọc lịch sử chat**. Khóa này đọc được chat, danh sách kênh, agent và skill;
không gửi tin, không sửa gì, không xem phần khác. Bấm nút **Agent** để khóa chỉ thấy vài agent (cùng kênh gắn với chúng).

```
Authorization: Bearer psk_...
```

Nội dung trả về **nguyên vẹn, gồm cả tên và số điện thoại khách** — chỉ đưa khóa cho nơi tin cậy, thu hồi khi không dùng nữa.
Mỗi lần lấy được ghi vào nhật ký kiểm tra (audit log).

## Tham số chung (đều tùy chọn)

| Tham số | Ý nghĩa |
|---|---|
| `channel` | Tên kênh (`Zalo CSKH`), id, `loại:tên`, hoặc loại kênh (`facebook` = mọi Fanpage). Nhiều kênh cách nhau dấu phẩy. Bỏ trống = tất cả |
| `from` | Từ ngày `YYYY-MM-DD` (00:00 theo múi giờ doanh nghiệp — `timezone` trong cấu hình, mặc định giờ Việt Nam) hoặc mốc giờ ISO `2026-12-01T08:00:00+07:00` |
| `to` | Đến ngày `YYYY-MM-DD` — **tính trọn ngày đó**. Mốc ISO thì lấy tin **trước** mốc đó |
| `format` | `json` (mặc định) hoặc `md` (Markdown, hợp để đưa cho AI đọc) |
| `limit`, `offset` | Chia trang. Trang sau = `nextOffset` của trang trước (dạng `md`: header `x-penai-next-offset`); trống / `null` = hết |

Khoảng thời gian tính theo **giờ của từng tin nhắn**, không theo lúc bắt đầu hội thoại.

## 1. Tin nhắn khách theo kênh — `GET /v1/inbox/export`

Thêm: `kind` = `direct` (tin riêng) | `group` (nhóm + bình luận); `thread` = chỉ một hội thoại; `limit` = số hội thoại
(mặc định 50, tối đa 200); `perThread` = số tin mỗi hội thoại (mặc định 1.000, tối đa 5.000 — quá thì giữ tin mới nhất và báo `omitted`).

```bash
curl -s -H "Authorization: Bearer $KEY" \
  "https://ai.example.com/v1/inbox/export?channel=facebook&from=2026-12-01&to=2026-12-07&format=md"
```

```json
{
  "range": { "from": "2026-11-30T17:00:00.000Z", "to": "2026-12-07T17:00:00.000Z" },
  "total": 84, "totalMessages": 912, "nextOffset": 50,
  "threads": [
    {
      "channel": { "id": "…", "kind": "facebook", "name": "Fanpage", "platform": "Facebook" },
      "threadId": "…", "type": "direct", "name": "Lan", "phone": null,
      "messageCount": 6, "omitted": 0,
      "messages": [
        { "id": "120", "at": "2026-12-02T02:00:00.000Z", "from": "customer", "sender": "Lan", "type": "text", "text": "Shop ở đâu vậy?" },
        { "id": "121", "at": "…", "from": "ai", "sender": "", "type": "text", "text": "Dạ shop ở…" }
      ]
    }
  ]
}
```

`from` của tin: `customer` (khách) · `ai` (agent PenAI) · `staff` (nhân viên, kể cả trả lời từ điện thoại / Meta Business Suite) ·
`ai_external` (AI ngoài gửi qua MCP) · `system`. `type` của hội thoại: `direct` · `group` · `comments` (bình luận bài viết).

## 2. Lượt chat với agent — `GET /v1/sessions/export`

Thêm: `agent` = key hoặc id; `tools=1` = kèm công cụ agent gọi và kết quả (cắt còn 2.000 ký tự); `limit` = số phiên (mặc định 20, tối đa 100).

```bash
curl -s -H "Authorization: Bearer $KEY" \
  "https://ai.example.com/v1/sessions/export?agent=tro-ly&channel=telegram&from=2026-12-01&format=md&tools=1" > chat.md
```

`GET /v1/sessions` nhận cùng bộ lọc (mặc định 50 phiên, tối đa 500); gọi **không** kèm tham số thì vẫn trả mọi phiên như các bản cũ.
Tài khoản thành viên (member) chỉ thấy phiên của chính mình.

## 3. Chỗ cần xem lại — `GET /v1/sessions/review`

Thêm: `agent`; `signals` = chỉ lấy vài dấu hiệu (cách nhau dấu phẩy); `limit` = số phiên có dấu hiệu (mặc định 50, tối đa 200).
Mỗi lần quét tối đa 500 phiên; còn `nextOffset` thì gọi tiếp.

| `signals` | Nghĩa |
|---|---|
| `thumbs_down` | Câu trả lời bị bấm 👎 ở trang Chat (kèm lý do nếu có) |
| `human_takeover` | Nhân viên phải trả lời thay trong hội thoại đó (kênh có Inbox) |
| `user_unhappy` | Người dùng nói sai rồi / chưa đúng / đòi gặp nhân viên |
| `repeated_question` | Hỏi lại câu gần giống trong cùng phiên |
| `no_answer` | Agent nói không có thông tin / không tìm thấy |
| `tool_error` | Công cụ báo lỗi |

Mỗi dấu hiệu kèm câu hỏi và câu trả lời ngay trước đó. Máy dò theo câu chữ nên có thể nhầm — đọc lại đoạn chat trước khi kết luận.

## Lấy hết mọi trang (bash + jq)

```bash
off=0
while [ -n "$off" ]; do
  r=$(curl -s -H "Authorization: Bearer $KEY" "https://ai.example.com/v1/inbox/export?channel=facebook&from=2026-12-01&offset=$off")
  echo "$r" | jq -c '.threads[]' >> chat.jsonl
  off=$(echo "$r" | jq -r '.nextOffset // empty')
done
```

## Dùng qua MCP (Claude, ChatGPT… hoặc agent của PenAI)

Ba công cụ: `chat_history_export`, `agent_sessions_export`, `agent_sessions_review` — hỏi thẳng kiểu
"tuần này khách Fanpage hỏi gì nhiều nhất?".

- **AI bên ngoài**: kết nối lại PenAI và tick quyền **Lịch sử chat với agent**. Đọc tin nhắn khách còn cần quản trị bật
  "cho ứng dụng AI đọc tin nhắn" ở Inbox → Cài đặt của từng kênh.
- **Agent của PenAI**: trang MCP → thêm **PenAI Kênh (nội bộ)**, tick `channels:messages` và `history:agents`, gán cho agent
  phân tích nội bộ. **Không gán cho agent đang trả lời khách** — agent đó sẽ đọc được chat của người khác. Nên để phạm vi
  "Chỉ agent được cấp".

## Báo cáo tự động hằng tuần

Quy trình → **Tạo từ mẫu** → **Phân tích chat hằng tuần**: 8h sáng thứ Hai đọc chat 7 ngày qua, agent tổng hợp câu hỏi hay gặp,
phàn nàn, chỗ trả lời chưa tốt, đề xuất sửa skill rồi gửi vào kênh bạn chọn. Cần MCP «PenAI Kênh» tên `penai-kenh` như trên;
sửa lại agent phân tích và nơi nhận trước khi bật.

## Từ phân tích tới sửa skill

1. Lấy `review` + `export` của agent trong khoảng thời gian cần xem.
2. Yêu cầu AI: "Nêu nguyên nhân từng chỗ chưa tốt; đề xuất sửa skill `<slug>` thành quy tắc chung, không chép tên, số điện thoại khách".
3. Đọc skill hiện tại `GET /v1/skills/:id`, duyệt đề xuất, sửa ở Dashboard → Skills hoặc `PATCH /v1/skills/:id` (cần khóa vai trò
   quản trị, có lịch sử phiên bản để khôi phục).
