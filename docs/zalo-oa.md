# Kênh Zalo Official Account

Hướng dẫn cho người dùng: <https://help.penai.vn/zalo-oa/>. File này ghi cách hoạt động cho người sửa mã.

| Phần | File |
|---|---|
| Kênh: token, webhook, gửi / nhận | `packages/channels/src/zalo-oa.ts` |
| Route kết nối, trạng thái, `/webhooks/zalo` | `apps/server/src/zalo-oa-channels.ts` |
| Hộp thêm kênh, nút Kết nối OA | `apps/server/src/ui.ts` (`openZaloOa`, `zaloOaGuideHtml`) |

## Token

- Access Token sống 25 giờ, Refresh Token 3 tháng và **chỉ dùng một lần**: đổi xong là cái cũ mất hiệu lực.
- Khóa lưu mã hóa trong `channels.token_encrypted` dạng JSON (`ZaloOaCredentials`). Kênh bản cũ chỉ có chuỗi access token → báo phải kết nối lại.
- Kênh kiểm mỗi 10 phút, còn dưới 6 giờ thì gia hạn; Zalo trả `-216` / `-220` thì gia hạn rồi gửi lại một lần.
- Dừng kênh phải chờ lượt gia hạn ghi xong, và `applyChannelChange` đọc lại token từ database. Bỏ một trong hai là có lúc khởi động bằng Refresh Token đã dùng.
- Một OA + một ứng dụng chỉ nên có một kênh trên toàn bộ các bản PenAI: hai nơi cùng gia hạn sẽ làm mất token của nhau.

## Xác thực tên miền

Tệp `zalo_verifier….html` người quản trị tải lên nằm ở `<dataDir>/zalo-verify/<mã>.html`, phục vụ công khai ở gốc tên miền với CSP `sandbox`.

## Webhook

- Một địa chỉ chung, tìm kênh theo `app_id` + mã OA. `/webhooks/zalo/<mã kênh>` của bản cũ vẫn nhận.
- Chữ ký `X-ZEvent-Signature` = `sha256(app_id + body gốc + timestamp + OA Secret Key)`.
- Luôn trả HTTP 200 (Zalo tắt webhook nếu nhận mã khác). Tin sai chữ ký bị bỏ và hiện ở nút Kết nối OA.
- `oa_send_*` không do PenAI gửi: có `admin_id` = người trực trả lời (AI tạm im); không có = tin tự động (chỉ ghi Inbox).

## Giới hạn của Zalo

- OpenAPI chỉ có từ gói Tăng trưởng (lỗi `-224`). Gói thấp hơn vẫn nhận webhook, đọc được `getoa` (có tên gói) và gia hạn được token, nhưng không gửi tin và không đọc được tên khách → `planWarning`. Kênh kiểm lại mỗi 10 phút khi đang vướng, mở được thì đọc lại tên khách chưa có tên.
- Gửi trong 7 ngày kể từ tương tác cuối của khách.
- Chữ 2.000 ký tự mỗi tin; ảnh JPG/PNG 1 MB; tệp PDF/DOC/DOCX/CSV 5 MB. Ảnh, tệp gửi đi Zalo lưu tối đa 7 ngày.
- Chưa hỗ trợ: nhóm chat GMF, khách ẩn danh, tin giao dịch / ZBS.
