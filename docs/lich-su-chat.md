# Đọc lịch sử chat qua API (lọc theo agent, khoảng thời gian)

Dùng để rút các đoạn chat ra ngoài — đọc lại, cho AI tổng hợp kiến thức, tìm câu hỏi hay gặp
hoặc chỗ agent trả lời chưa tốt, rồi cập nhật skill / system prompt. Có từ bản **1.25.0**.

Gọi bằng khóa API (Dashboard → API keys) hoặc phiên đăng nhập Dashboard:

```
Authorization: Bearer psk_...
```

## Hai API

| API | Dùng khi |
|---|---|
| `GET /v1/sessions?…` | Xem danh sách phiên chat khớp bộ lọc, mỗi phiên có số tin nhắn, giờ tin đầu / cuối, kênh (Telegram, Zalo…) |
| `GET /v1/sessions/export?…` | Lấy **nội dung** chat của nhiều phiên một lần — JSON cho máy đọc hoặc Markdown cho người / AI đọc |

### Tham số (tất cả đều tùy chọn — bỏ trống là lấy hết)

| Tham số | Ý nghĩa |
|---|---|
| `agent` | Key của agent (vd `tro-ly`) hoặc id. Bỏ trống = mọi agent |
| `from` | Từ ngày `YYYY-MM-DD` (00:00 theo múi giờ doanh nghiệp — `timezone` trong cấu hình, mặc định giờ Việt Nam) hoặc mốc giờ ISO `2026-12-01T08:00:00+07:00` |
| `to` | Đến ngày `YYYY-MM-DD` — **tính trọn ngày đó**. Mốc ISO thì lấy tin **trước** mốc đó |
| `limit` | Số phiên mỗi trang. Danh sách: mặc định 50, tối đa 500. Export: mặc định 20, tối đa 100 |
| `offset` | Bỏ qua bao nhiêu phiên (trang sau = giá trị `nextOffset` của trang trước) |
| `format` | Chỉ cho export: `json` (mặc định) hoặc `md` |
| `tools` | Chỉ cho export: `1` để kèm các lượt agent gọi tool (tên, tham số) và kết quả tool (cắt còn 2.000 ký tự). Mặc định chỉ lấy lời người dùng và câu trả lời của agent |

Khoảng thời gian tính theo **giờ của từng tin nhắn**: phiên mở từ tháng trước nhưng hôm nay còn
chat vẫn được lấy, và chỉ những tin nằm trong khoảng mới có trong kết quả.

`GET /v1/sessions` **không** kèm tham số nào thì giữ nguyên cách trả lời cũ (mọi phiên, không chia trang)
— Dashboard và các script cũ không bị ảnh hưởng.

Quyền: giống như mở một phiên chat — tài khoản thành viên (member) chỉ thấy phiên của chính mình.
Mỗi lần export được ghi vào nhật ký kiểm tra (audit log, hành động `sessions.export`) vì nội dung chat
có thể chứa thông tin của khách.

## Ví dụ

Danh sách phiên của agent `tro-ly` trong tháng 11:

```bash
curl -s -H "Authorization: Bearer $KEY" \
  "https://ai.example.com/v1/sessions?agent=tro-ly&from=2026-11-01&to=2026-11-30"
```

```json
{
  "total": 37,
  "nextOffset": null,
  "sessions": [
    {
      "id": "b744b67d-…",
      "agentId": "672e974c-…",
      "title": "Hỏi giá thiết kế web",
      "messageCount": 12,
      "firstMessageAt": "2026-11-28T02:10:00.000Z",
      "lastMessageAt": "2026-11-28T02:25:41.000Z",
      "channel": { "kind": "zalo_personal", "name": "Zalo CSKH", "chatKey": "…" }
    }
  ]
}
```

Nội dung chat dạng Markdown, từng trang 20 phiên, lưu ra file:

```bash
curl -s -H "Authorization: Bearer $KEY" \
  "https://ai.example.com/v1/sessions/export?agent=tro-ly&from=2026-11-01&format=md" > chat-thang-11.md
```

Header `x-penai-total` và `x-penai-next-offset` cho biết tổng số phiên và offset trang kế (trống = hết).

Dạng JSON:

```json
{
  "total": 37,
  "nextOffset": 20,
  "range": { "from": "2026-10-31T17:00:00.000Z", "to": null },
  "sessions": [
    {
      "id": "…", "title": "…", "agentKey": "tro-ly", "agentName": "Trợ lý",
      "channel": null,
      "messages": [
        { "seq": 1, "role": "user", "at": "2026-11-28T02:10:00.000Z", "text": "Bên em làm web bao nhiêu tiền?" },
        { "seq": 4, "role": "assistant", "at": "…", "text": "Dạ gói cơ bản…", "toolCalls": ["vault_search"] }
      ]
    }
  ]
}
```

Lấy hết mọi trang (bash + jq):

```bash
off=0
while [ -n "$off" ]; do
  r=$(curl -s -H "Authorization: Bearer $KEY" "https://ai.example.com/v1/sessions/export?agent=tro-ly&offset=$off")
  echo "$r" | jq -c '.sessions[]' >> chat.jsonl
  off=$(echo "$r" | jq -r '.nextOffset // empty')
done
```

## Rút kiến thức để cập nhật skill

1. Export Markdown theo agent + khoảng thời gian.
2. Đưa file cho một AI (hoặc agent PenAI có quyền đọc file) với yêu cầu kiểu: "Liệt kê câu hỏi khách
   hay hỏi, chỗ agent trả lời sai / thiếu / khách phải hỏi lại, thông tin agent còn thiếu; đề xuất sửa
   skill `<slug>` thành quy tắc chung, không chép tên, số điện thoại của khách".
3. Đọc skill hiện tại `GET /v1/skills/:id`, duyệt đề xuất, ghi bằng `PATCH /v1/skills/:id` (có lịch sử
   phiên bản — sửa hỏng thì khôi phục ở Dashboard → Skills → Lịch sử).
