# Thay đổi qua các phiên bản

Định dạng: mỗi phiên bản một mục, mới nhất ở trên. Số phiên bản theo quy ước `LỚN.VỪA.NHỎ`
(tăng số LỚN khi có thay đổi phải làm thêm bước thủ công lúc nâng cấp; số VỪA khi thêm tính năng;
số NHỎ khi sửa lỗi).

## 1.33.2 — 2026-12-30

- **Tạo ảnh bằng Antigravity (Gemini) chạy lại.** Google đã gỡ dòng `gemini-3.7-flash`, nên trợ lý tạo ảnh qua Antigravity báo lỗi `invalid model selection`. Nay mặc định là `gemini-4-neon-low`; sau này model nền lại bị gỡ thì PenAI tự chọn model đang có trên tài khoản, kể cả khi file cấu hình còn ghi tên cũ.
- Bản cài mới: tên gọi tắt `penai-smart`, `penai-image` trỏ model Gemini đang còn dùng.

Trợ lý nào đang chọn model `gemini-3.x` của Antigravity để **chat** thì vào Agents → Cấu hình chọn model khác. Bản đã cài: nếu `api.models` hoặc `api.fallback` trong `/etc/penai/penai.config.json5` còn ghi `gemini-3.7-flash-…` cho chat thì đổi sang `gemini-4-neon-…` rồi `sudo penai restart`.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.33.1 — 2026-12-28

- **Zalo OA: cảnh báo khi gói OA không cho gửi tin.** Zalo chỉ mở OpenAPI từ gói **Tăng trưởng**; với gói Cơ bản hoặc Tiêu chuẩn, PenAI nhận được tin nhưng Zalo chặn trả lời. Nay hộp Thêm kênh nói rõ từ đầu, và Channels, Inbox, Kết nối OA hiện cảnh báo thay vì ghi "đã kết nối".
- **Tự đọc lại tên khách** đang hiện dãy số khi gói OA đã mở API, không cần chờ khách nhắn tiếp. PenAI tự kiểm mỗi 10 phút, hoặc bấm **Kết nối OA → Kiểm tra lại với Zalo**.
- Sửa lỗi tên khách Zalo OA có thể bị thay bằng dãy số khi Zalo tạm thời không cho đọc tên.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.33.0 — 2026-12-28

- **Kênh Zalo OA dùng được lâu dài.** PenAI tự gia hạn token (trước đây khoảng 25 giờ là bot ngừng trả lời) và báo rõ khi Zalo từ chối gửi tin thay vì im lặng.
- **Hộp Thêm kênh → Zalo OA có sẵn các bước tóm tắt, địa chỉ webhook của chính bản PenAI để sao chép, và link tới [bài hướng dẫn](https://help.penai.vn/zalo-oa/).** Mọi OA dùng chung một địa chỉ `/webhooks/zalo`, không phải tìm mã kênh. Nút **Kết nối OA** xem trạng thái token, tin gần nhất, lỗi gửi và đổi khóa.
- **Xác thực domain với Zalo ngay trong hộp Zalo OA**: tải tệp HTML của Zalo lên PenAI bằng một nút, không phải trỏ DNS hay vào máy chủ.
- **Zalo OA có trong Inbox**: xem hội thoại, trả lời tay, phân công nhân viên, tắt AI theo từng khách. Người trả lời ở trang Chat của Zalo OA cũng hiện trong Inbox và AI tự tạm im.
- **Nhận và gửi ảnh, tệp qua Zalo OA.** Trợ lý xem được ảnh và đọc được tệp khách gửi. Ảnh gửi đi tự nén về dưới 1 MB; loại tệp Zalo không nhận (Excel, tệp trên 5 MB…) gửi bằng link tải có hạn 7 ngày. Câu trả lời dài được chia thành nhiều tin, không còn bị cắt.
- **Inbox gửi được tệp** (không chỉ ảnh) cho Zalo OA, Fanpage và Instagram.
- Kiểm tra chữ ký webhook của Zalo: tin giả mạo bị bỏ.

**Cần làm nếu đã có kênh Zalo OA từ bản cũ:** vào Channels → **Kết nối OA** nhập App ID, khóa bí mật, OA Secret Key, Refresh Token. Kênh ngừng nhận tin cho tới khi nhập đủ. Địa chỉ webhook cũ vẫn dùng được.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.32.0 — 2026-12-24

- **Gửi tin qua API gắn thẻ được thành viên nhóm Zalo.** `POST /v1/inbox/:channelId/threads/:threadId/send` nhận thêm `mentions`, ví dụ `{ "text": "@Lan Anh 17h xe tới nhé", "mentions": ["Lan Anh"] }`. Người được gắn thẻ nhận thông báo như khi gõ @ trên điện thoại. Tên không có trong nhóm hoặc trùng nhiều người thì PenAI báo lại và chưa gửi tin. Chỉ dùng cho nhóm của kênh Zalo cá nhân.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.31.7 — 2026-12-21

- **Bản cài mới: trợ lý đầu tiên không còn đặt sẵn model.** Trước đây luôn là `gpt-5.5`, model ChatGPT đã gỡ, nên câu chat đầu tiên báo lỗi. Nay để trống: kết nối AI ở **Providers**, vào **Agents → Cấu hình** chọn model rồi chat. Chưa chọn thì trang Chat và Agents nhắc rõ phải làm gì.
- **Tạo ảnh bằng ChatGPT chạy lại** cho trợ lý dùng Claude / HoiAI và cho API `penai-image-codex`: PenAI tự chọn model nền đang có trên tài khoản thay vì cố định `gpt-5.5`.
- Model bị ChatGPT gỡ hoặc gói không có: báo bằng tiếng Việt và chỉ chỗ đổi, thay cho JSON tiếng Anh.
- Tên gọi tắt cho API (`penai-fast`, `penai-smart`) ở bản cài mới trỏ model đang còn dùng. Bản đã cài giữ cấu hình cũ: nếu API báo model không dùng được thì sửa `gpt-5.5` / `gpt-5.4` trong mục `api.models` của file cấu hình (`/etc/penai/penai.config.json5`) rồi `sudo penai restart`.

Trợ lý đang chạy không bị đổi gì. Trợ lý nào còn để `gpt-5.5` thì vào Agents → Cấu hình chọn model khác.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.31.6 — 2026-12-20

- **Landing page nhúng được video YouTube, Vimeo, TikTok, Facebook và Google Maps, phát ngay trên trang.** Trước đây khung video luôn đen vì lớp cách ly bảo vệ Dashboard chặn luôn trình phát. Nay trang có nhúng và không dùng JavaScript / form thì phát được; trang đã xuất bản từ trước cũng tự có hiệu lực, không cần lưu lại. Trang vừa nhúng vừa có JavaScript vẫn bị cách ly như cũ (khung đen): trợ lý được nhắc ngay khi lưu để viết lại bằng CSS.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.31.5 — 2026-12-20

- **Chat: đính kèm Excel, Word, PowerPoint dưới 200 KB không còn lỗi.** PenAI nhận nhầm các file này là file chữ (loại file của chúng có chữ "xml"), đưa cả dữ liệu nhị phân vào tin nhắn nên lưu hỏng và hiện *"Failed query: insert into messages…"*. Nay file được lưu vào thư mục của người dùng và trợ lý đọc bằng công cụ đọc tài liệu, như file lớn và như các kênh khác.
- File CSV / TXT lưu từ Excel kiểu "Unicode" (UTF-16) đọc đúng chữ.
- Kết quả công cụ lẫn ký tự nhị phân không còn làm hỏng lượt chat. Lỗi cơ sở dữ liệu ghi vào nhật ký máy chủ, không đổ nguyên câu lệnh ra khung chat.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.31.4 — 2026-12-20

- **Gửi được ảnh AVIF, BMP, TIFF, SVG cho trợ lý.** ChatGPT và các nhà cung cấp AI khác chỉ nhận JPG / PNG / WebP / GIF, nên chỉ cần kèm một ảnh `.avif` (hay gặp khi lưu ảnh từ web) là cả lượt chat hỏng, kể cả những câu hỏi sau đó trong cùng cuộc chat. Nay PenAI tự đổi ảnh trước khi gửi, cả khi chat, qua kênh, qua API và khi dùng làm ảnh tham chiếu; file gốc giữ nguyên. Ảnh không đổi được (vd HEIC của iPhone) thì bỏ riêng ảnh đó và báo cho trợ lý, lượt chat vẫn chạy. Ảnh `.avif` cũng hiện hình thu nhỏ trong Chat.
- **Codex: hiện đúng lỗi ChatGPT trả về.** Lỗi gửi bên trong luồng trả lời trước đây bị bỏ qua và báo nhầm thành *"stream kết thúc bất thường (mất kết nối giữa chừng)"*, kèm vài lần thử lại vô ích.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.31.3 — 2026-12-19

- **WhatsApp: liên kết bằng số điện thoại (mã 8 ký tự) đủ thời gian để nhập.** Trước đây mã dùng chung phiên với mã QR đang hiện trên màn hình, mà phiên đó chỉ sống khoảng 160 giây: lấy mã muộn thì có khi chỉ còn vài giây, rồi kênh báo nhầm *"WhatsApp đã hủy liên kết thiết bị này"* dù chưa liên kết lần nào. Nay mỗi lần lấy mã là một phiên mới dùng được vài phút; hết hạn thì báo đúng là mã hết hạn và cần tạo mã mới.
- Bấm **Tạo mã QR** lần nữa luôn ra mã mới (trước trả lại mã cũ sắp hết hạn). Nhật ký máy chủ có thêm các dòng `whatsapp.login_start`, `whatsapp.pairing_code`, `whatsapp.login_expired` để tìm lỗi liên kết.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.31.2 — 2026-12-19

- **Cài nhiều bản PenAI trên một máy không còn trùng cổng.** Trình cài trước đây chỉ tránh cổng đang có chương trình nghe, nên nếu một bản PenAI đang tắt thì bản cài sau lấy đúng cổng của nó; khi cả hai cùng bật, một bản không khởi động được và tên miền của nó mở ra bản kia. Nay trình cài đọc cổng đã khai của mọi bản trên máy; `--port` trùng thì báo rõ và dừng.

Máy chỉ có một bản PenAI: không ảnh hưởng. Máy nhiều bản: kiểm bằng `grep -H ^PORT= /etc/*/penai-install.conf`, không được có hai dòng cùng cổng.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.31.1 — 2026-12-19

- **ChatGPT hết hạn mức: báo lỗi dễ hiểu.** Trước đây người dùng thấy nguyên JSON tiếng Anh (`usage_limit_reached`…) và tưởng PenAI hỏng. Nay: *"Codex API lỗi 429: tài khoản ChatGPT đã đạt giới hạn sử dụng (giới hạn theo phiên 5 giờ, gói plus). ChatGPT mở lại lúc 11:36 19/12 (khoảng 4 giờ 13 phút nữa). Bạn cần đợi tới lúc ChatGPT mở lại, hoặc thêm tài khoản ChatGPT khác ở Providers…"* kèm link [hướng dẫn](https://help.penai.vn/provider/#het-han-muc-chatgpt). Áp dụng cho chat, tạo ảnh và tìm web; giờ theo múi giờ cấu hình của PenAI.
- **Nhiều tài khoản ChatGPT xoay vòng đúng hơn khi hết hạn mức.** Tài khoản hết hạn mức nay **nghỉ tới đúng giờ ChatGPT mở lại** (trước chỉ nghỉ 1–30 phút rồi bị thử lại liên tục, mỗi lượt chat tốn thêm một lần gọi hỏng). Lượt chat chuyển ngay sang tài khoản còn hạn mức; các tài khoản còn hạn mức được chia đều lượt (ít việc nhất trước, hòa thì lần lượt). Mọi tài khoản đều hết thì báo một câu gộp kèm giờ tài khoản sớm nhất mở lại. Chỉ có một tài khoản thì báo ngay, không thử lại 3 lần.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.31.0 — 2026-12-19

- **Tạo ảnh dựa trên ảnh đính kèm qua ChatGPT (Codex) giữ đúng người / sản phẩm.** Trước đây yêu cầu gửi ChatGPT luôn ở chế độ "vẽ mới", nên model chỉ nhìn ảnh tham chiếu rồi vẽ lại từ đầu: ra người khác (giống kiểu tóc, kính nhưng không phải người trong ảnh). Nay có ảnh tham chiếu thì dùng chế độ "sửa trên ảnh gốc". Thử thật: cùng một chân dung, cách cũ ra người khác, cách mới giữ đúng khuôn mặt.
- **Chat: cột lịch sử dễ tìm lại hơn.** Bỏ tên agent ở mỗi dòng (đã có ở ô chọn trợ lý; rê chuột vào dòng vẫn thấy), tiêu đề hiện tối đa 2 dòng. **Kéo đường giữa cột lịch sử và khung chat** để mở rộng / thu hẹp (200–640 px, khung chat luôn còn ≥ 380 px); nhớ độ rộng theo trình duyệt, nhấp đúp vào đường kéo để về mặc định. Điện thoại không đổi (cột vẫn là ngăn kéo).

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.30.0 — 2026-12-18

**Agent tìm được trên web thật**

- Công cụ `web_search` trước đây chỉ gọi DuckDuckGo Instant Answer — chỉ có tóm tắt kiểu Wikipedia, tìm công ty / sản phẩm / tin tức thường ra rỗng. Nay agent tìm bằng **chính tài khoản đã đăng nhập ở Providers**: ChatGPT (công cụ tìm web của OpenAI — kết quả tốt, kèm URL nguồn) trước, Claude (WebSearch của Claude Code) dự phòng. Không cần khóa API riêng. Chưa đăng nhập tài khoản nào thì vẫn dùng DuckDuckGo như cũ.

**Khác**

- Tạo / cấu hình agent và model dự phòng: ô chọn provider **chỉ hiện provider đã kết nối** — ChatGPT, Claude, Antigravity đã đăng nhập (Claude/Antigravity đã cài CLI) và provider API key đã thêm. Chưa kết nối gì thì hiện lời nhắc vào Providers. Agent cũ đang dùng provider chưa kết nối vẫn giữ lựa chọn đó (ghi "chưa kích hoạt").

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Không có migration.

## 1.29.0 — 2026-12-18

**Claude (gói Pro/Max) và Antigravity chạy được trên VPS có CPU đời cũ**

- Nhiều VPS giá rẻ dùng kiểu CPU ảo hóa cũ (không có tập lệnh AVX2, có máy thiếu cả SSE4.2, PCLMUL) — Claude Code bản mới và Antigravity CLI không chạy ("Illegal instruction", "missing SSE4.2", "compiled with pclmul"). Nay PenAI tự chạy **bản mới nhất qua bộ giả lập CPU** (qemu-user, tự cài). Cái giá (đo trên VPS 6 nhân kvm64): mỗi lần gọi Claude **~13 giây mới ra chữ đầu** (chạy thẳng chỉ vài giây), ~15 giây CPU và ~600–700 MB RAM — hợp dùng vừa phải; lớp đông người dùng Claude cùng lúc nên thuê VPS có AVX2 (`grep -c avx2 /proc/cpuinfo` > 0). Trần RAM (`--memory-max`) nên ≥ 1400 MB khi Claude chạy qua giả lập. Claude không chạy được qua giả lập thì dùng bản cũ 2.1.112 như trước.
- Máy chạy nhiều bản PenAI: số CLI chạy qua giả lập cùng lúc trên **cả máy** giới hạn bằng số nhân CPU (đổi: biến `PENAI_CLI_EMU_SLOTS`), lượt tới sau chờ.
- Dashboard → Providers: nút **⚙️ Cài** (máy chưa có CLI) và Chi tiết → **⬆️ Cập nhật** cho Claude và Antigravity — máy chủ tự chọn cách chạy hợp với CPU, không cần SSH. Dòng provider ghi rõ "chạy qua giả lập CPU" / "bản cũ" khi có.
- `sudo penai doctor` báo Claude / Antigravity đang chạy cách nào và kiểm Antigravity chạy được thật (trước chỉ kiểm có file).

**Chat với agent dùng Claude**

- Sửa lỗi Chat treo ở "Đang trả lời…" (tải lại trang mới thấy câu trả lời) khi agent có tool dùng Claude hoặc Antigravity — câu trả lời tới nguyên khối nhưng giao diện không vẽ ra.
- Agent có tool dùng Claude: chữ trả lời **hiện dần** như các provider khác, không phải chờ Claude viết xong cả câu.

**Cài nhiều bản theo subdomain**

- `install.sh --tls-cert-dir <thư mục>`: dùng chứng chỉ có sẵn (vd wildcard `*.congty.vn`) thay vì xin chứng chỉ cho từng bản. Hướng dẫn xin chứng chỉ wildcard qua Cloudflare: [docs/cai-dat.md](docs/cai-dat.md) mục 4.
- `install.sh --pg-shared-buffers 32MB`: bộ nhớ đệm nhỏ cho cụm PostgreSQL riêng khi máy chạy nhiều bản.

Cập nhật: `sudo penai update` hoặc Dashboard → Nâng cấp. Máy CPU đời cũ đang dùng Claude 2.1.112 hoặc Antigravity không chạy: sau khi cập nhật, vào Providers → Chi tiết → **Cập nhật** (hoặc `sudo penai install-cli claude`, `sudo penai install-cli agy --force`). Không có migration.

## 1.28.0 — 2026-12-17

**Nâng cấp ngay trong Dashboard, không cần SSH**

- Menu mới **Vận hành → Nâng cấp** (chỉ tài khoản Quản trị): xem phiên bản đang chạy; mở trang là tự kiểm tra GitHub xem có bản mới không — kể cả khi đã cách nhiều phiên bản — kèm nội dung thay đổi của từng bản.
- Nút **Cập nhật lên vX.Y.Z**: máy chủ làm đúng như `sudo penai update` — tự sao lưu dữ liệu, cài bản mới, nâng cấp database, khởi động lại; bản mới lỗi thì tự quay về bản đang dùng. Trang hiện tiến độ, báo khi xong và nhắc tải lại trang.
- Người quản lý máy chủ không muốn cho bấm (vd máy cài cho khách): `sudo penai dashboard-update off` — trang vẫn hiện phiên bản và bản mới, chỉ ẩn nút.
- Máy cài nhiều bản PenAI: các bản **cập nhật lần lượt**, không còn cùng lúc cài thư viện và khởi động lại làm máy quá tải.

Cập nhật: `sudo penai update` (lần này vẫn chạy lệnh; từ bản sau bấm ở Dashboard được). Dịch vụ khởi động bằng bản mới tự dựng phần nhận yêu cầu cập nhật — không phải làm gì thêm. Không có migration.

## 1.27.1 — 2026-12-13

- Sửa lỗi kết nối ngẫu nhiên tới Telegram và các dịch vụ ở xa: bot khởi động mất vài phút, gửi tin có lúc lỗi. Nguyên nhân là thời gian chờ nối mặc định của Node.js quá ngắn (0,25 giây).

Cập nhật: `sudo penai update`. Không có migration.

## 1.27.0 — 2026-12-13

**Lấy lịch sử chat để AI phân tích**

- **API mới `GET /v1/inbox/export`**: lấy tin nhắn của một hay nhiều kênh (Zalo cá nhân, WhatsApp, Facebook, Instagram) trong khoảng ngày, gom theo hội thoại, ghi rõ tin của khách, AI hay nhân viên. JSON hoặc Markdown.
- **API mới `GET /v1/sessions/review`**: tìm chỗ agent có thể trả lời chưa tốt — bị 👎, nhân viên phải trả lời thay, người dùng chê hoặc hỏi lại, agent nói không biết, công cụ lỗi — để cải thiện skill.
- `GET /v1/sessions` và `/v1/sessions/export` lọc thêm theo kênh (`channel`).
- **Khóa API «Chỉ đọc lịch sử chat»** cho phần mềm / AI phân tích, và chọn được khóa dùng cho agent nào.
- **Công cụ MCP** `chat_history_export`, `agent_sessions_export`, `agent_sessions_review`: hỏi thẳng Claude, ChatGPT hoặc agent PenAI "tuần này khách hỏi gì nhiều nhất". Quyền đọc lịch sử chat với agent phải tick riêng.
- **Mẫu quy trình "Phân tích chat hằng tuần"**: tự tổng hợp câu hỏi hay gặp và đề xuất sửa skill, gửi báo cáo vào kênh bạn chọn.
- Trang Chat có nút **👍 / 👎** dưới mỗi câu trả lời.
- Sửa lỗi: khách gõ `/new` hoặc `/reset` thì phiên cũ mất thông tin kênh, bị ghi là "Dashboard / API".

Hướng dẫn: [docs/lich-su-chat.md](docs/lich-su-chat.md). Cập nhật: `sudo penai update`. Có migration 0042 (chỉ thêm cột, bảng và chỉ mục). Khóa API đang dùng giữ nguyên quyền.

## 1.26.0 — 2026-12-13

**Vận hành theo agent được chọn**

- Người dùng → Vai trò **Vận hành** có thêm **Phạm vi agent**: *Tất cả agent* (như trước nay) hoặc *Chỉ agent được chọn* — tick agent nào thì chỉ thấy và quản lý agent đó. Thêm ô **Được sửa cấu hình agent** (prompt, model, skill, lịch hẹn).
- Trong phạm vi được giao, người Vận hành quản lý: cấu hình agent, skill, lịch hẹn, trí nhớ, thư viện file (thêm, sửa, xóa), quy trình, bảng dữ liệu, khóa bí mật, contact và Inbox của kênh gắn agent đó. Thứ dùng chung với agent khác chỉ xem. Giới hạn áp dụng cả khi họ chat với agent, khi quy trình của họ chạy và khi nối AI bên ngoài qua MCP.
- **Skill — Tạo bản riêng**: chép một skill dùng chung thành bản riêng cho một agent để sửa mà không ảnh hưởng agent khác.
- **Quy trình, bảng dữ liệu, khóa bí mật có mục "Thuộc agent"**. Trang Quy trình có nút **Gắn agent theo gợi ý** để Quản trị gắn một lượt cho quy trình cũ.
- Khóa, gỡ hoặc đổi quyền một người đang sở hữu quy trình: Dashboard liệt kê các quy trình đó và cho chuyển người sở hữu ngay.

**Agent làm được việc dài hơn, dùng nhiều MCP hơn**

- **Số vòng lặp tối đa nâng lên 100**; agent mới mặc định 50. Agent đang có giữ nguyên số đã đặt.
- **Không giới hạn số tool MCP**: khi agent được cấp nhiều MCP / nhiều tool, agent xem danh sách MCP trước, chọn MCP phù hợp rồi mới mở danh sách tool của MCP đó để gọi — bớt tốn token và chọn đúng tool hơn. Trang MCP có thêm **Mô tả** (MCP dùng để làm gì) và **tool ghim** (luôn nạp sẵn). Ít tool thì vẫn nạp thẳng như cũ.
- Lượt chạy dài tự thu gọn kết quả tool cũ để không vượt giới hạn ngữ cảnh của mô hình; agent lặp lại y hệt một lệnh nhiều lần được nhắc đổi cách làm.

Hướng dẫn: [docs/dang-nhap-nguoi-dung.md](docs/dang-nhap-nguoi-dung.md). Cập nhật: `sudo penai update`. Có migration 0041 (chỉ thêm cột và bảng). Tài khoản Vận hành đang có giữ phạm vi "Tất cả agent"; muốn họ tạo/sửa lịch hẹn, skill, cấu hình agent thì Quản trị bật ô "Được sửa cấu hình agent".

## 1.25.0 — 2026-12-06

- **Đọc lịch sử chat qua API, lọc theo agent và khoảng thời gian**: `GET /v1/sessions` nhận thêm `agent` (key hoặc id), `from`, `to` (ngày `YYYY-MM-DD` theo múi giờ doanh nghiệp, `to` tính trọn ngày; hoặc mốc giờ ISO), `limit`, `offset` — trả về tổng số phiên, trang kế, số tin nhắn, giờ tin đầu/cuối và kênh chat của từng phiên. Không kèm tham số thì vẫn trả như cũ.
- **API mới `GET /v1/sessions/export`**: lấy nội dung chat của nhiều phiên một lần (JSON, hoặc Markdown với `format=md`) — dùng để rút đoạn chat cho AI tổng hợp kiến thức, cập nhật skill / prompt. Mặc định chỉ lấy lời người dùng và câu trả lời của agent; `tools=1` kèm cả lượt gọi tool. Mỗi lần xuất được ghi vào nhật ký kiểm tra. Hướng dẫn: [docs/lich-su-chat.md](docs/lich-su-chat.md).

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.24.0 — 2026-12-05

- **Cron & lịch hẹn — sửa lịch ngay trên Dashboard**: mỗi lịch có nút **Sửa** mở hộp sửa tên, agent chạy, lịch và **nội dung việc agent làm (prompt)** trong ô soạn lớn — kể cả lịch do agent tự tạo khi chat. Trước đây chỉ tạm dừng hoặc xóa được.
- **Nút ▶ Chạy ngay** cho lịch lặp: chạy thử một lần trong vòng ~20 giây (kết quả ở nút **Lịch sử**, và gửi về cuộc trò chuyện nếu lịch do agent tạo), sau đó vẫn chạy theo lịch cũ.
- Bảng lịch hiện dòng tóm tắt prompt dưới tên lịch (rê chuột xem đủ); ô tạo lịch có danh sách **mẫu lịch có sẵn** (8:00 hằng ngày, thứ Hai–thứ Sáu, mỗi 2 giờ, thử sau 2 phút…) để không phải nhớ cú pháp cron.
- **MCP — nút Sửa**: đổi tên, URL (dán URL có token mới), lệnh, header/biến môi trường, transport rồi tự kết nối lại — không phải xóa tạo lại MCP khi token hết hạn.
- **MCP — báo lỗi dễ hiểu**: thay thông báo tiếng Anh kèm cả trang HTML (vd `HTTP 404: Invalid OAuth error response…`) bằng câu tiếng Việt nói rõ nguyên nhân và việc cần làm: token sai/hết hạn (401), không đủ quyền (403), sai địa chỉ (404), không tìm thấy tên miền, máy chủ không phản hồi.
- **MCP — tự nhận server SSE**: địa chỉ kết thúc bằng `/sse` mà chọn transport `http` vẫn kết nối được (tự dùng kiểu SSE); server chỉ hỗ trợ SSE trả 404/405 cũng tự thử lại bằng SSE.
- **MCP — cột Phạm vi / Người dùng có chữ dễ hiểu**: "Mọi agent / Chỉ agent được cấp" và "Mọi người / Chỉ người được cấp" thay cho `workspace` / `granted` / `all` (rê chuột để xem giải thích).
- **Skill — nạp ZIP chắc hơn**: nhận `SKILL.md` viết thường (`skill.md`), nằm trong thư mục lồng nhiều cấp (vd `skills/ten-skill/SKILL.md`); bỏ qua rác của macOS (`__MACOSX`, `._*`, `.DS_Store`) trước khi đếm giới hạn 60 file.
- **Skill — mô tả nhiều dòng**: frontmatter `description: >` / `|` (kiểu YAML hay gặp trong skill mẫu trên mạng) nay đọc đúng nội dung thay vì lưu thành ký tự `>`. Skill nạp trước đây bị lỗi này: nạp lại ZIP hoặc bấm Sửa để cập nhật mô tả.
- **Skill — slug luôn chuẩn hóa** (bỏ dấu, khoảng trắng) kể cả khi gõ tay hoặc ghi trong frontmatter, tránh tên thư mục lạ.
- **Agent tự tạo skill dễ hơn**: mô tả tool `publish_skill` hướng dẫn rõ cách tạo thư mục skill kèm file tham chiếu (`references/…`, `scripts/…`); agent chưa có skill nào cũng được nhắc cách tạo khi người dùng nhờ "lưu thành skill".

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.23.0 — 2026-11-16

- **Sandbox cho lệnh agent chạy — kiểm khi cập nhật, cài bổ sung bằng một lệnh**: sandbox (vùng cách ly bằng bubblewrap) giữ cho lệnh agent chạy chỉ thấy thư mục làm việc của nó, không đọc được bí mật của PenAI hay file khác trên máy chủ. Nay `sudo penai update` kiểm lại sau mỗi lần cập nhật và nhắc nếu máy chưa có; lệnh mới **`sudo penai install-sandbox`** cài gói còn thiếu, cấp quyền cần thiết và bật sandbox. Cài mới: phần kết quả cuối có dòng **Sandbox** báo rõ đã có hay chưa.
- **Không có sandbox thì agent vẫn chạy được**: bản cài mới đặt `PENAI_EXEC_SANDBOX=auto` (có sandbox thì dùng, không có thì vẫn chạy lệnh, không cách ly). Bản cài cũ giữ nguyên thiết lập đang có. Muốn bắt buộc cách ly: đặt `required` trong `penai.env`. Hướng dẫn: [docs/cai-dat.md](docs/cai-dat.md).

- **Chat không còn "treo" khi agent dùng hết số bước**: trước đây agent dùng hết "Số vòng lặp tối đa" mà mô hình trả về rỗng thì trang Chat không hiện gì, cũng không báo lỗi. Nay agent được nhắc tổng kết việc đã làm ở lần trả lời cuối; nếu mô hình vẫn không trả lời thì người dùng nhận được thông báo rõ: đã hết số bước, nhắn "tiếp tục" để làm tiếp hoặc tăng "Số vòng lặp tối đa" của agent.
- **Sửa lỗi `400 … The content field is a required field`** (gặp với HoiAI và các provider kiểm tra chặt): cuộc trò chuyện từng có một lượt trả lời rỗng thì các lượt sau bị provider từ chối. Nay PenAI không lưu lượt trả lời rỗng nữa, và các cuộc trò chuyện cũ đã dính lỗi tự chạy lại bình thường (không phải xóa hội thoại).
- **Lỗi gọi mô hình có trong nhật ký**: `sudo penai logs` nay ghi lại khi provider báo lỗi hoặc mô hình trả lời rỗng (kèm provider, model, mã phiên) — trước đây chỉ xem được trong Traces.
- **Agent gõ `python` chạy được**: máy chủ Ubuntu/Debian chỉ có `python3` nên lệnh `python …` của agent báo "not found" và tốn một bước. Nay vùng chạy lệnh của agent có sẵn `python` trỏ về `python3`.

Cập nhật: `sudo penai update`. Không có migration. Lệnh `penai` trên máy chủ được thay ở cuối lần cập nhật này, nên sau khi cập nhật hãy chạy `sudo penai doctor` một lần: mục sandbox không đạt thì chạy `sudo penai install-sandbox`.

## 1.22.1 — 2026-11-15

- **Providers — sửa nút "Đăng nhập lại" của từng tài khoản ChatGPT**: trong Providers → dòng `codex` → **Chi tiết**, tài khoản ở trạng thái "cần đăng nhập lại" bấm **Đăng nhập lại** trước đây không có gì xảy ra. Nay nút mở link đăng nhập và ô dán link như khi thêm tài khoản; đăng nhập xong tài khoản được cập nhật tại chỗ.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.22.0 — 2026-11-15

- **Inbox — phân công hội thoại cho từng nhân viên** (Zalo cá nhân, WhatsApp cá nhân, Fanpage, Instagram). Người dùng → Sửa nhân viên → cạnh mỗi kênh chọn **Tất cả hội thoại** (mặc định, như trước nay) hoặc **Chỉ hội thoại được giao**. Nhân viên ở chế độ sau chỉ thấy, tìm, đọc và trả lời được khách / nhóm chat được giao cho mình. Quản trị và Vận hành vẫn thấy tất cả. Doanh nghiệp không cần phân quyền thì không phải làm gì.
- **Giao hội thoại**: trong Inbox, nút **👥 Phân công** ở từng hội thoại, hoặc nút **👥 Phân công** trên thanh công cụ để tick nhiều hội thoại rồi giao một lượt. Một hội thoại giao được cho nhiều người. Ô lọc có thêm **Chưa phân công**; tên người phụ trách hiện trong danh sách.
- **Chia tự động khách mới (xoay vòng)**: Inbox → ⚙️ Cài đặt → **Tự chia khách mới cho nhân viên** — **mặc định TẮT** (giao tay). Bật thì khách nhắn riêng mà chưa ai phụ trách được chia lần lượt cho các nhân viên ở chế độ "Chỉ hội thoại được giao" của kênh. Nhóm chat và bình luận bài viết vẫn giao tay.
- Nhân viên ở chế độ "Chỉ hội thoại được giao" không dùng kênh đó qua MCP (Claude/ChatGPT kết nối ngoài), không nhắn tin mới cho người chưa được giao, không tra số điện thoại.
- **Chặt hơn về file**: Thành viên chỉ tải được file / ảnh gắn với tin nhắn của kênh mình trực.
- **Sửa lỗi**: gán kênh Fanpage / Instagram cho Thành viên ở trang Người dùng trước đây không được lưu — nay đã lưu.

Hướng dẫn: [docs/inbox-phan-cong.md](docs/inbox-phan-cong.md). Cập nhật: `sudo penai update`. Có migration nhỏ (thêm một cột và một bảng), không phải làm gì thêm.
## 1.21.1 — 2026-11-15

- **Đăng nhập Google Antigravity — sửa lỗi "Invalid code verifier"**: trước đây link đăng nhập chỉ sống 60 giây; đăng nhập Google lâu hơn (chọn tài khoản, xác minh 2 bước) là phiên chết, bấm Đăng nhập lại rồi dán mã lấy từ tab Google cũ thì bị từ chối. Nay link dùng được **5 phút**, trang Providers **đếm ngược** thời gian còn lại, hết hạn hoặc dán mã hỏng thì có ngay nút **Lấy link mới** (không phải tải lại trang) và báo lỗi bằng lời dễ hiểu. Dán nguyên link có `?code=…` cũng được.
- **Antigravity chưa đăng nhập không còn làm máy chậm**: trước đây trang Providers cứ 3 giây lại chạy một tiến trình kiểm tra (~200 MB mỗi cái); nay chỉ kiểm tra lại mỗi phút và không chạy trùng.
- **Zalo / WhatsApp cá nhân — duyệt một lần là AI trả lời**: bấm **Chỉ định demo** cho người/nhóm ở *Danh sách chờ duyệt* là xong. Trước đây kênh bật "Yêu cầu pairing" còn bắt duyệt thêm mã pairing lần hai khi người đó nhắn tiếp.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.21.0 — 2026-11-09

- **Provider HoiAI (chat.hoiai.vn)**: Providers → **＋ Kết nối HoiAI** → mở trang kích hoạt, đăng nhập (hoặc đăng ký) HoiAI, bấm Đồng ý — PenAI tự nhận khóa và tạo provider `hoiai`, không cần tự tạo API key, không cần tên miền/HTTPS. Vẫn dán được khóa `hk_live_…` nếu đã có. Một tài khoản dùng cho chat (chữ, ảnh, tin nhắn thoại), embedding (Kho tri thức — tự đặt 768 chiều cho khớp kho) và tạo ảnh. Hàng `hoiai` có nút **Tài khoản** (credit còn lại, link nạp), **Đăng nhập lại**, **Ngắt kết nối** (thu hồi khóa phía HoiAI).
- **Agent nghe được tin nhắn thoại** từ Telegram, Zalo cá nhân, WhatsApp cá nhân khi model của agent nhận âm thanh (vd model `flash` của HoiAI). Model không nghe được thì vẫn như trước: AI đề nghị người dùng nhắn chữ.
- **Tạo ảnh qua HoiAI**: agent chạy trên HoiAI tạo ảnh bằng chính khóa đó; workspace có HoiAI thì HoiAI là nguồn tạo ảnh dự phòng.

Cập nhật: `sudo penai update`. Có migration nhỏ (thêm loại provider `hoiai`), không phải làm gì thêm.

## 1.20.7 — 2026-11-08

- **Fanpage / Instagram — sửa lỗi khách nhận "Xin lỗi, hệ thống đang bận" dù AI đã trả lời xong**: khi mạng tới Meta chập chờn lúc gửi, PenAI tự thử lại (2 lần); nếu vẫn không gửi được thì ghi log rõ nguyên nhân, không thay câu trả lời bằng lời xin lỗi. Lời xin lỗi chỉ gửi khi AI thật sự lỗi.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.20.6 — 2026-11-08

- **Fanpage / Instagram qua hub**: khi kết nối (hoặc bấm Đăng ký lại), PenAI tự đăng ký Trang gửi sự kiện cho app của hub — trước đây nếu hub quên bước này thì Meta không gửi tin nào, AI không trả lời.
- Hộp **Kết nối Trang** hiện trạng thái phía hub: Trang đang bật hay **tắt trên hub** (hub không chuyển tin), hub có đang gửi tin về đúng địa chỉ của kênh không, lỗi đăng ký Trang (nếu có).

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.20.5 — 2026-11-08

- **Mọi popup của Dashboard có nút × ở góc phải trên** để đóng nhanh (giống nút Hủy / Đóng của popup đó; phím Esc vẫn dùng được). Popup bắt buộc đổi mật khẩu lần đầu không có nút ×.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.20.4 — 2026-11-08

- **Fanpage / Instagram — tên khách trong Inbox**: app Facebook mới (chưa có tính năng đọc hồ sơ khách của Meta) giờ vẫn lấy được tên khách qua hội thoại của Trang, thay vì hiện mã số.
- Kiểm tra token lúc khởi động dùng quyền nhắn tin (hết cảnh báo thiếu quyền `pages_read_engagement` với app chỉ Messenger).
- Meta gửi tin cho Trang chưa có kênh trong PenAI → log ghi rõ "chưa có kênh — tin bị bỏ qua" để dễ tìm lỗi.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.20.3 — 2026-11-08

- **Thêm kênh Fanpage / Instagram bằng app riêng ngay trong ＋ Thêm kênh**: chọn loại Facebook Fanpage (hoặc Instagram) → **Kết nối qua: App Facebook riêng** → chọn app, chọn Trang (tên kênh tự điền) → chọn agent → Tạo kênh. Kênh hiện trong Danh sách kênh như mọi kênh khác. Vẫn chọn được **Hub HoiAI** như trước.
- Hộp **Chọn Trang** sau khi đăng nhập Facebook ghi rõ bước cuối (bấm ＋ Kênh Facebook); tạo xong thì đóng và làm mới Danh sách kênh.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.20.2 — 2026-11-08

- **App Facebook riêng — chọn quyền trước khi đăng nhập**: bấm Đăng nhập Facebook hiện hộp chọn tính năng, **mặc định chỉ Messenger** (nhắn tin, Inbox). Tick thêm Bình luận / Đăng bài / Số liệu / Instagram thì mới xin thêm quyền tương ứng. Hết lỗi "Invalid Scopes" khi app chưa thêm đủ quyền; app chỉ Messenger cũng dễ được Meta duyệt hơn. Trang chỉ đăng ký nhận bình luận (`feed`) khi đã được cấp quyền đọc bài.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.20.1 — 2026-11-08

- Trang Channels: mục **Meta Apps** (app Facebook riêng) nằm ngay dưới Danh sách kênh, dễ thấy khi thêm Fanpage / Instagram.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.20.0 — 2026-11-08

- **App Facebook riêng** — nối Fanpage / Instagram bằng app của chính bạn, không qua hub: Channels → **Meta Apps** → ＋ Thêm app (App ID, App Secret) → dán các địa chỉ PenAI đưa vào app trên developers.facebook.com → **Đăng nhập Facebook** → **Chọn Trang** → mỗi Trang một kênh, agent riêng. Chế độ phát triển dùng được ngay với Trang bạn quản trị. Nhắn tin, Inbox, nhận ra người trả lời trên Meta Business Suite chạy như kênh qua hub.
- **Bình luận Fanpage / Instagram**: mỗi bài viết thành một hội thoại trong Inbox; **AI trả lời công khai dưới bình luận** và **nhắn riêng** cho người bình luận (bật/tắt từng kiểu ở Inbox → ⚙️ Cài đặt); nhân viên bấm ↩ Trả lời / ✉ Nhắn riêng ngay trong Inbox; bình luận Trang viết trên Meta Business Suite cũng hiện và làm AI tạm im.
- **MCP "PenAI Kênh"** — một bộ công cụ cho mọi kênh (Zalo, WhatsApp, Facebook, Instagram…): đọc hội thoại, gửi tin, **đăng bài** (ảnh, video, hẹn giờ), trả lời / ẩn bình luận, nhắn riêng, xem số liệu Trang.
  - Agent của PenAI dùng qua kết nối mới **PenAI Kênh (nội bộ)** ở trang MCP (chạy trong PenAI, không cần đăng nhập; chọn quyền + giới hạn kênh).
  - Claude / ChatGPT dùng qua địa chỉ MCP như trước với các quyền mới `channels:*`, `pages:*` (kết nối cũ cần kết nối lại để được cấp).
- Hướng dẫn: [docs/facebook-instagram.md](docs/facebook-instagram.md) mục 7–9.

Cập nhật: `sudo penai update`. Có migration (0038: bảng `meta_apps`, cho phép kiểu MCP `internal` — chỉ thêm), không phải làm gì thêm.

## 1.19.1 — 2026-11-08

- **Sửa lỗi**: người lạ nhắn lần đầu (Fanpage, Zalo cá nhân…) đôi khi làm log báo lỗi ghi Contacts ("duplicate key") vì Inbox và bộ xử lý tin cùng tạo liên hệ một lúc — nay tự thử lại.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.19.0 — 2026-11-08

- **Facebook Fanpage + Instagram** — kênh mới, nối qua hub **chat.hoiai.vn** nên **không cần tự tạo Meta App**:
  - Tạo tài khoản chat.hoiai.vn → mục Facebook → kết nối Trang. Trong PenAI: Channels → ＋ Thêm kênh → **Facebook Fanpage** / **Instagram** → chọn agent → **🔗 Kết nối nhanh với HoiAI** (cửa sổ hub → chọn Trang → Cấp quyền) hoặc dán mã `hfb_…` / `hig_…`.
  - **Mỗi Trang một kênh, gắn agent riêng** (Fanpage và Instagram của nó là hai kênh). Pairing mặc định tắt.
  - Agent trả lời chữ, xem ảnh khách gửi (mặc định trả lời luôn khi khách chỉ gửi ảnh), đọc file; gửi ảnh/video/file; khách thấy "Đã xem" + "Đang soạn…". Token Trang hết hạn thì tự xin token mới từ hub.
  - **📥 Inbox** có thêm Fanpage/Instagram: tên + ảnh đại diện khách, trả lời tay, tắt AI theo khách.
  - **Biết người trả lời ở nơi khác**: tin trả lời từ Meta Business Suite, ứng dụng Trang hay ứng dụng chat khác hiện trong Inbox (ghi rõ nguồn) và **AI tự tạm im** trong hội thoại đó như khi nhân viên trả lời từ PenAI.
  - Quy tắc 24 giờ của Meta được báo rõ; nhân viên trả lời quá 24 giờ thì PenAI thử thẻ HUMAN_AGENT.
  - Hướng dẫn: [docs/facebook-instagram.md](docs/facebook-instagram.md). Bản fork dùng hub riêng: biến `PENAI_META_HUB_URL` trong `penai.env`.
- **Inbox** đổi tên từ "Inbox Zalo" — dùng chung cho Zalo cá nhân, WhatsApp cá nhân, Facebook, Instagram.
- **Sửa lỗi**: kênh Zalo cá nhân bị sửa/khởi động lại đúng lúc đang khôi phục phiên có thể còn chạy ngầm (vẫn nhận tin, tự thả cảm xúc theo cấu hình cũ).

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.18.0 — 2026-11-08

- **Bản fork nội bộ dễ cập nhật**: thêm *điểm gắn mở rộng*. Công ty cần tính năng riêng đặt gói mở rộng ở `apps/server/src/extensions/` (route API, tool cho agent, trang Dashboard qua `window.PenaiUI.addPage`, việc chạy nền) và migration số `9001_…` — không sửa file lõi, nên gộp bản mới của PenAI gần như không xung đột. Hướng dẫn: [docs/mo-rong.md](docs/mo-rong.md).
- **Cài / cập nhật từ repo riêng tư**: `install.sh --repo-key <khóa>`, `penai set-repo <url> --key <khóa SSH chỉ đọc> --tags '<mẫu tag>'` (vd tag `v1.18.0-congty.1`).

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.17.0 — 2026-11-08

Giao diện dùng tốt trên điện thoại, Chat làm lại theo kiểu ChatGPT/Claude:

- **💬 Chat**: cột **cuộc trò chuyện** bên trái — nút **＋ Cuộc trò chuyện mới**, ô tìm, nhóm theo Hôm nay / Hôm qua / 7 ngày qua…, **⋯ Đổi tên / Xóa**. Cuộc trò chuyện **tự đặt tên theo câu hỏi đầu tiên**. Khung chat ở giữa màn hình, ô nhập tự giãn, nút **■ Dừng** khi AI đang trả lời, **⧉ Sao chép** câu trả lời, gợi ý câu hỏi khi bắt đầu. Đường dẫn `#/chat/<mã>` mở lại đúng cuộc trò chuyện. Cuộc mới chỉ được tạo khi gửi tin đầu (không còn phiên trống).
- **Cuộn mượt, không giật**: chỉ vùng tin nhắn cuộn (cả trang đứng yên), tự bám tin mới nhất chỉ khi bạn đang ở cuối (đang đọc tin cũ thì không bị kéo xuống, có nút ↓), câu trả lời vẽ lại theo khung hình. **Tự focus ô nhập** khi mở Chat / cuộc trò chuyện / hội thoại Inbox.
- **Điện thoại**: menu trái thành ngăn kéo (nút ☰), Đổi mật khẩu / Đăng xuất nằm cuối menu; Chat có ngăn kéo danh sách cuộc trò chuyện; **Inbox một màn hình** — chạm hội thoại để mở, nút ‹ hoặc nút Back của điện thoại để quay lại danh sách; chạm vào tin của khách để thả cảm xúc; chiều cao tự khớp khi bàn phím bật; chữ trong ô nhập 16px (iPhone không tự phóng to); trên điện thoại Enter là xuống dòng, gửi bằng nút ➤.
- **Tổng quan**: lối tắt tới Chat, Inbox, Quy trình, Dữ liệu…; bấm vào ô số liệu để mở mục tương ứng. Thông báo nổi ở cuối màn hình.
- **Sửa lỗi**: trang Chat bị **treo** khi câu trả lời có danh sách đánh số (1. 2. 3.); phần xem trước system prompt ở trang Agents thay nhầm chữ "s" bằng dấu cách.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.16.0 — 2026-11-08

- **🗃️ CSDL riêng của mỗi workspace** — bảng PostgreSQL thật ngay trong PenAI, không cần Supabase hay Google Sheets. Quy trình, agent, API và AI bên ngoài (MCP) dùng chung:
  - Dashboard → **🗃️ Dữ liệu**: tạo bảng như Excel (kiểu cột dễ hiểu, khóa, mặc định), xem/lọc/sắp xếp, bấm đúp sửa ô, thêm/xóa dòng, nhập/xuất CSV, ô chạy SQL, **lịch sử thay đổi** (ai, từ đâu, câu lệnh), **sao lưu tự động mỗi ngày** + khôi phục từng bảng, "Dùng bởi" (quy trình nào đọc/ghi bảng nào).
  - Bước mới **🗃️ Cơ sở dữ liệu** trong quy trình: chọn thao tác (tìm, đếm, tính tổng, thêm, thêm-hoặc-cập-nhật, sửa, xóa) không cần biết SQL, hoặc viết SQL với tham số `$1, $2`. **＋ Tạo bảng mới** lấy sẵn cột từ kết quả chạy thử của bước trước. Chạy thử = chạy thật rồi hoàn tác.
  - Agent khi chat trên trang Chat có tool `db_schema`, `db_query` (viewer chỉ đọc, operator ghi + tạo bảng). Khách qua Zalo/Telegram không truy cập trực tiếp.
  - API `/v1/db/*` (khóa `psk_`) và quyền MCP mới `db:read`, `db:write`.
  - An toàn: mỗi workspace một schema + role riêng, không đọc được bảng của PenAI hay workspace khác; câu lệnh qua bộ phân tích cú pháp thật của PostgreSQL (chặn đổi quyền, hàm hệ thống…); lệnh xóa nhiều dữ liệu cần xác nhận; hạn mức 500 MB, 15 giây, 1000 dòng mỗi lệnh (đổi ở khóa `workspaceDb`).
- **🔐 Quy trình tự lưu token**: bước mới **Khóa bí mật** — lưu token / refresh token (mã hóa, tự che `***` trong nhật ký kể cả bước vừa nhận token), xem hạn dùng, **khóa chờ lượt** để hai lần chạy không cùng làm mới token. 🔑 Khóa bí mật hiện hạn dùng, nguồn cập nhật và tick **Quy trình được ghi**. Mẫu mới: **Làm mới token OAuth**, **Đồng bộ đơn hàng vào CSDL**.

Cập nhật: `sudo penai update`. Có migration (0037, chỉ thêm bảng/cột), không phải làm gì thêm. Hướng dẫn: [docs/co-so-du-lieu.md](docs/co-so-du-lieu.md).

## 1.15.1 — 2026-11-08

- **Sửa lỗi "📋 Từ mẫu" của trang Quy trình không tạo được quy trình** (báo kênh "telegram:Bot" không tồn tại). Mẫu và quy trình nhập JSON được tạo ở trạng thái tắt: tên kênh, agent, tool, MCP chưa đúng chỉ hiện cảnh báo để bạn sửa. Khi bấm **Bật** mới kiểm chặt — còn sai thì không bật và chỉ rõ chỗ cần sửa.

Cập nhật: `sudo penai update`. Không phải làm gì thêm.

## 1.15.0 — 2026-11-08

Thư viện file (Dashboard → 📁 Thư viện file) dùng thoải mái hơn (đem từ bản Helix về bản chính thức):

- **Xem và sửa file Markdown ngay trên web** bằng trình soạn tách đôi: bên trái là mã (số dòng, gập mục, tìm kiếm, Ctrl+S), bên phải là bản xem đã dàn trang (bảng, danh sách việc, liên kết), cuộn song song. File văn bản khác (txt, csv, json, yaml…) sửa bằng ô chữ. Nút **＋ File Markdown** để tạo file mới.
- **Không ghi đè nhau**: hai người (hoặc người và agent) cùng sửa một file → khi lưu hiện hai bản cạnh nhau để chọn.
- **🕘 Lịch sử** từng file: bản trước khi sửa / bị ghi đè nằm trong thùng rác 30 ngày, xem lại và dùng lại được.
- **Tải cả thư mục** (gồm thư mục con) thành `.zip`; **tải lên cả thư mục** (nút hoặc kéo-thả thư mục) giữ nguyên cấu trúc; **🗜 Giải nén** file `.zip` ngay trong thư viện.
- **Xem trước Word, Excel, PowerPoint** (phần chữ — đúng phần agent đọc được), PDF mở trong trình duyệt.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm. Trình soạn đóng gói sẵn, không cần mạng ngoài.

## 1.14.0 — 2026-11-08

Trình duyệt của agent thao tác tốt hơn (đem từ bản cài legal.penai.vn về bản chính thức):

- **Tải file bằng trình duyệt**: agent bấm nút tải (kể cả trang tạo file bằng JavaScript/blob), file được lưu vào thư mục làm việc hoặc thư viện của agent (nếu agent được ghi), tên chuẩn hóa không dấu, giữ đuôi gốc, trùng tên thì tự thêm `-1`, `-2`. Tối đa 100 MB mỗi file. Sau đó agent đọc được bằng `read_document` hoặc gửi cho người dùng.
- **Chờ trang SPA tải xong** (khung xương, biểu tượng đang tải, `aria-busy`, chữ "Đang tải...") trước khi đọc trang — bớt cảnh agent thấy trang trống.
- **Bấm chắc hơn**: cuộn phần tử ra giữa màn hình; bị thanh dính đầu trang hay banner che thì gọi thẳng nút bấm.
- **Tự đóng hộp hỏi cookie** che trang (vd vbpl.vn) bằng nút "Từ chối" / "Chỉ cookie cần thiết" — không bao giờ tự bấm "Đồng ý"; lớp phủ trong suốt còn sót lại thì ẩn đi.
- **Nhận ra nhiều phần tử bấm được hơn** (thẻ `div` có kiểu con trỏ bấm), nút chỉ có biểu tượng được đặt tên theo dòng chứa nó, nút lặp lại trên từng thẻ ("Tải về", "Xem", "Chi tiết"…) kèm tiêu đề thẻ; link dài hiện đủ hơn.
- **Báo tiến độ**: mỗi bước dùng trình duyệt, agent có thể gửi một câu báo đang làm tới đâu; trang Chat hiện thành từng tin riêng giữa các bước.

Cập nhật: `sudo penai update`. Không có migration, không phải làm gì thêm.

## 1.13.0 — 2026-11-08

- **⚙️ Quy trình tự động (Workflow)** — mục mới trên Dashboard để tự động hóa việc **không cần AI** (hoặc AI chỉ là một bước):
  - **Kích hoạt** theo lịch (cron), bằng link webhook gọi từ hệ thống khác (truyền tham số, trả kết quả về, tùy chọn ký HMAC), hoặc bấm tay.
  - **19 loại bước**: gọi API, chạy mã JavaScript (máy ảo cách ly), nếu/thì, chọn theo giá trị, lặp, lặp khi còn đúng, chạy song song, chờ, đặt biến, dừng, gửi tin vào Zalo/Telegram/…, gọi tool hoặc custom tool, gọi MCP trực tiếp (không qua AI), **nhờ agent làm việc** (có thể gửi câu trả lời thẳng vào một cuộc trò chuyện), trả kết quả webhook, gọi quy trình khác, đọc/ghi file, lệnh shell (mặc định tắt).
  - **Trang dựng xếp dọc** có kéo thả, form theo loại bước (tự sinh ô nhập theo tham số của tool/MCP), nút chèn biến, **chạy thử** bản đang sửa (mặc định không gửi thật) với kết quả từng bước, lịch sử chạy, **phiên bản + hoàn về**, nhập/xuất JSON, 5 mẫu có sẵn.
  - **Khóa bí mật** (API key của hệ thống ngoài) mã hóa, dùng bằng `{{ secrets.TEN }}`, tự che trong nhật ký.
- **Agent tạo quy trình khi chat**: bộ tool `workflow_*` (tạo, sửa, chạy thử, chạy, xem lịch sử). Quản lý chỉ dành cho operator trở lên chat trên trang Chat; người dùng kênh chỉ được nhờ chạy các quy trình được đánh dấu cho phép.
- **Tạo từ xa**: API `/v1/workflows` bằng khóa `psk_` (hợp với Claude Code), và PenAI MCP server có thêm bộ công cụ quy trình (quyền `workflow:read`, `workflow:run`, `workflow:manage` — kết nối lại ứng dụng AI và tick quyền mới để dùng).
- Hướng dẫn: [docs/quy-trinh.md](docs/quy-trinh.md).

Cập nhật: `sudo penai update`. Database tự thêm bảng mới; không phải làm gì thêm. Cấu hình `workflows` trong `penai.config.json5` có mặc định (không cần sửa).

## 1.12.0 — 2026-10-09

- **Gửi bộ ảnh Zalo qua MCP**: công cụ gửi theo UID và số điện thoại nhận thêm `image_urls` (1–20 ảnh theo thứ tự). Ứng dụng AI gửi cả bộ trong một lần gọi; JPG/PNG/WEBP được gom thành bộ, GIF gửi riêng. Cách gửi một ảnh bằng `image_url` vẫn dùng được.
- Kiểm tra đủ ảnh trước khi gửi; một ảnh lỗi thì không gửi bộ, báo vị trí ảnh lỗi. Lượt gửi bị gián đoạn trả các ID đã xác nhận, giữ kết quả với `request_id` để không gửi trùng khi gọi lại.

Cập nhật: `sudo penai update`. Không cần nâng cấp database hoặc quét lại QR. Ứng dụng AI cần tải lại danh sách công cụ MCP hoặc kết nối lại để thấy tham số `image_urls`. Ưu tiên URL công khai cho bộ ảnh lớn.

## 1.11.0 — 2026-10-09

- **Tên danh bạ ở danh sách chờ duyệt Zalo**: ưu tiên tên bạn lưu, sau đó tên đã đồng bộ và tên người gửi. Đổi hoặc xóa tên rồi đồng bộ sẽ cập nhật cả Inbox và danh sách chờ duyệt; dữ liệu tách riêng theo kênh và workspace.
- **Khách chỉ gửi ảnh**: mặc định xác nhận “Đã nhận hình ạ.” ở ảnh đầu; các ảnh cùng người gửi trong cùng hội thoại cách nhau dưới 30 giây được lưu mà không nhắn lặp. Có yêu cầu kèm ảnh thì AI xử lý bình thường. Inbox → Cài đặt → Khi khách chỉ gửi ảnh cho phép chọn xác nhận ngắn hoặc im lặng.
- **Kết thúc cuộc gọi Zalo**: bỏ qua tín hiệu hệ thống `chat.recommended` / `sendBubbleMessage`, không chạy AI, không coi là file và không tự thả cảm xúc.
- **Gửi bộ ảnh**: các ảnh JPG/PNG/WebP liền nhau trong một lượt gửi được gom thành bộ, tối đa 20 ảnh mỗi bộ và không vượt giới hạn tài khoản. GIF/video/tài liệu gửi riêng. Yêu cầu gửi được điều tiết theo tài khoản, cách nhau ít nhất 0,5 giây; bộ lỗi giữa chừng không tự gửi lại, từng ảnh đã xác nhận được ghi riêng vào Inbox.

Cập nhật: `sudo penai update`. Không cần nâng cấp database hoặc quét lại QR. Bộ ảnh vẫn gồm nhiều yêu cầu gửi bên dưới; điều tiết tốc độ không bảo đảm tài khoản sẽ không bị Zalo giới hạn. Ảnh đã nhận được lưu trên đĩa; AI tự đọc lại tối đa 5 ảnh gần đây trong phiên đang chạy.

## 1.10.0 — 2026-10-09

- **Tên danh bạ Zalo trong Inbox**: ưu tiên tên bạn tự lưu, hiện thêm tên Zalo gốc bên dưới khi khác nhau; tìm kiếm theo cả hai tên.
- Tên danh bạ được lưu riêng, không bị tin nhắn mới ghi đè. Đồng bộ lại để nhận tên mới hoặc xóa tên đã bỏ trên Zalo; lỗi tải danh bạ vẫn giữ tên cũ.

Cập nhật bằng lệnh penai update. Database tự thêm một cột; không cần quét QR lại. Inbox → Đồng bộ danh bạ để tải lại tên nếu cần.

## 1.9.1 — 2026-10-08

Sửa lỗi của kênh WhatsApp cá nhân vừa ra ở 1.9.0. Ai đã tạo kênh WhatsApp nên cập nhật ngay.

- **Bảo mật — khóa mã hóa của WhatsApp không còn bị ghi vào nhật ký máy chủ.** Ở 1.9.0, mỗi lần mở hoặc đóng phiên mã hóa với một người, thư viện WhatsApp in cả khóa của phiên đó vào nhật ký dịch vụ (`journalctl`, chỉ tài khoản root trên máy chủ đọc được). Bản này chặn hẳn các dòng đó. Nếu máy chủ có người khác vào được bằng quyền root hoặc bạn từng gửi nhật ký cho ai, hãy ngắt kết nối WhatsApp (Channels → Kết nối QR → Ngắt kết nối) rồi quét lại để tạo phiên mới.
- **Đặt "số phút AI tạm im" về 0 có hiệu lực ngay.** Trước đây hội thoại vừa có người trả lời tay vẫn im tới hết giờ tạm dừng cũ dù đã đặt về 0 (áp dụng cho cả Zalo cá nhân).
- **Tin cũ của WhatsApp hiện đủ hơn**: tin mẫu của tài khoản doanh nghiệp (mã xác thực, thông báo đơn hàng) và lời mời vào nhóm hiện đúng nội dung thay vì "[Nội dung chưa hỗ trợ hiển thị]"; hội thoại nhập từ tin cũ được điền tên người sau khi WhatsApp gửi danh bạ về.

Cập nhật: `sudo penai update` (không có migration, không phải làm gì thêm).

## 1.9.0 — 2026-10-08

Bản này thêm kênh **WhatsApp cá nhân** và gộp Inbox thành một nơi dùng chung cho Zalo cá nhân và WhatsApp cá nhân.

- **Kênh WhatsApp cá nhân** (`whatsapp_personal`): nối tài khoản WhatsApp đang dùng trên điện thoại vào PenAI bằng cách quét mã QR (hoặc nhập mã 8 ký tự nếu không quét được) — giống WhatsApp Web, điện thoại vẫn dùng bình thường. Có tin riêng và nhóm, gửi/nhận chữ, ảnh, file, thả cảm xúc. Chế độ an toàn như Zalo cá nhân: mặc định chỉ lưu tin, agent chỉ tự trả lời ở hội thoại bạn chỉ định. Tạo ở Channels → ＋ Thêm kênh → `whatsapp_personal` → Kết nối QR. Đây là kết nối không chính thức: nên dùng số dành riêng và đừng gửi hàng loạt, WhatsApp có thể khóa số. Hướng dẫn: [docs/whatsapp-personal.md](docs/whatsapp-personal.md).
- **Inbox dùng chung**: menu "Inbox Zalo" đổi thành **Inbox**, chọn kênh (Zalo hoặc WhatsApp) ở ô đầu trang. Mọi thứ của Inbox Zalo giữ nguyên. Với WhatsApp, ngay sau khi liên kết PenAI nhập luôn phần tin cũ mà WhatsApp gửi về.
- **MCP cho WhatsApp**: Claude, ChatGPT… hoặc agent của PenAI gửi tin WhatsApp bằng bộ công cụ `whatsapp_…` (cùng cách dùng với `zalo_…`). Kết nối MCP đã tạo từ trước cần **kết nối lại** để được cấp quyền WhatsApp; phần Zalo không bị ảnh hưởng.
- **Phân quyền theo kênh** cho thành viên (Người dùng → Sửa → "Kênh được trực") áp dụng cho cả kênh WhatsApp, cả trong Inbox lẫn qua MCP.
- Loại kênh `zalo` hiển thị là **Zalo OA** cho khỏi nhầm với Zalo cá nhân. Loại `whatsapp` (WhatsApp Cloud API) tạm ẩn khỏi ô Thêm kênh vì chưa hoàn thiện; kênh đã tạo vẫn chạy.
- Địa chỉ API mới `/v1/inbox/…` dùng cho cả hai nền tảng. Địa chỉ `/v1/zalo-inbox/…` và các công cụ MCP `zalo_…` **giữ nguyên**, tích hợp đang chạy không phải sửa gì.

Cập nhật: `sudo penai update`. Có một bước nâng cấp database tự chạy: các bảng Inbox đổi tên từ `zalo_…` sang `inbox_…` (không sao chép, không xóa dữ liệu). Tên cũ vẫn dùng được nên `sudo penai rollback` về bản trước vẫn chạy bình thường. Không phải làm gì thêm; kênh Zalo đang kết nối không cần quét lại.

## 1.8.0 — 2026-10-06

Bản này dành cho ai dùng provider **Claude** (gói Pro/Max qua Claude Code CLI): chạy nhanh hơn, tốn hạn mức ít hơn, và không còn im lặng khi Claude bận hoặc hết hạn mức.

- **Claude tốn hạn mức ít hơn nhiều ở việc nhiều bước** (báo cáo, tra cứu nhiều lần gọi công cụ). Trước đây mỗi bước agent gọi công cụ, PenAI gửi lại toàn bộ cuộc trò chuyện cho Claude như một yêu cầu mới, nên Claude phải đọc lại từ đầu và tính đủ tiền từng lần. Nay các bước sau **nối tiếp phiên của bước trước** và chỉ gửi phần mới. Đo thật với ngữ cảnh khoảng 31 nghìn token: bước sau đọc lại 30,8 nghìn token từ bộ nhớ đệm (tính bằng khoảng 1/10) và chỉ xử lý mới khoảng 500 token, thay vì xử lý mới cả 31 nghìn. Không phải cấu hình gì; lỗi ở phiên cũ thì tự quay về cách gọi cũ.
- **Model dự phòng chạy đúng lúc cần nhất.** Trước đây khi Claude đang bận và yêu cầu phải chờ quá lâu, agent báo lỗi luôn dù đã khai model dự phòng; và khi đã chuyển sang model dự phòng thì lượt đó vẫn chiếm chỗ của Claude. Nay Claude bận quá hạn chờ, lỗi, hay hết hạn mức đều chuyển sang model dự phòng, và lượt chạy ở model dự phòng không còn chiếm chỗ của Claude.
- **Chọn model dự phòng bằng danh sách**: Dashboard → Agents → Cấu hình → mục "Model dự phòng" → ＋ Thêm model dự phòng, chọn provider và model như ô Model chính (trước đây phải gõ JSON). Nên đặt ít nhất một model dự phòng khác provider, ví dụ agent chạy Claude thì dự phòng bằng ChatGPT (codex).
- **Claude chạy 2 yêu cầu cùng lúc**: bản cài mới trên máy từ 4 GB RAM mặc định cho 2 tiến trình Claude song song. Bản đã cài giữ nguyên cấu hình cũ (1). Muốn nâng: `sudo penai cli-concurrency 2`, không cần khởi động lại. Xem số hiện tại và RAM trống: `sudo penai cli-concurrency`. Mỗi tiến trình Claude cần khoảng 220 MB RAM; lệnh sẽ cảnh báo nếu máy không đủ.
- **Máy chủ có CPU kiểu cũ (không có AVX2)**: Claude Code từ sau bản 2.1.112 không chạy được trên các máy này (lỗi "Illegal instruction"), thường gặp ở VPS giá rẻ. Nay `sudo penai install-cli claude` tự nhận ra và cài bản 2.1.112 chạy được; `sudo penai doctor` kiểm tra Claude CLI có thực sự khởi động được không và báo rõ nguyên nhân. Muốn dùng bản Claude Code mới: nhờ nhà cung cấp VPS đổi kiểu CPU của máy ảo sang "host", rồi chạy lại `sudo penai install-cli claude`.

Cập nhật: `sudo penai update` (không có migration, không phải làm gì thêm). Sau khi cập nhật nên vào Agents → Cấu hình để thêm model dự phòng cho các agent đang chạy Claude.

## 1.7.2 — 2026-10-01

- Sửa lỗi **đăng nhập ChatGPT báo "Link callback thuộc phiên đăng nhập khác (state không khớp)"** khi nhiều người cùng bấm Providers → Đăng nhập (vd cả lớp dùng chung một tài khoản quản trị). Trước đây máy chủ chỉ giữ một phiên đăng nhập, người bấm sau làm hỏng phiên người trước. Nay giữ được nhiều phiên cùng lúc (tối đa 20, mỗi phiên 10 phút), mỗi người dán đúng link của mình là xong.

Cập nhật: `sudo penai update` (không có migration, không phải làm gì thêm).

## 1.7.1 — 2026-10-01

- Sửa `sudo penai doctor` / `sudo penai install-browser` báo sai "Chromium không khởi động được" trên Ubuntu khi chạy lệnh từ thư mục `/root` (lỗi của bước kiểm tra, trình duyệt của agent vẫn chạy bình thường).

Cập nhật: `sudo penai update` (không có migration, không phải làm gì thêm).

## 1.7.0 — 2026-10-01

- **Agent dùng trình duyệt thật**: tool `browser` nâng cấp từ "chỉ đọc chữ một trang" thành trình duyệt **giữ trang mở suốt cuộc trò chuyện**. Agent mở trang, đọc danh sách nút/ô nhập/link (mỗi phần tử một mã như `e12`), rồi **bấm, gõ, chọn, cuộn, quay lại, nhấn phím**, và **chụp màn hình để tự xem** (mô hình đọc được ảnh như ChatGPT/codex). Ảnh chụp cũng lưu vào thư mục làm việc để gửi cho người dùng. Chạy được trang cần JavaScript (Tiki, Lazada, trang quản trị…). Agent được dặn hỏi lại trước khi bấm nút có hậu quả thật (đặt hàng, thanh toán, gửi, xóa) và dừng lại khi gặp CAPTCHA.
- **Dashboard → 🌐 Trình duyệt** (quản trị viên): trạng thái Chromium, các phiên đang mở, và **hồ sơ trình duyệt** là bộ cookie đăng nhập sẵn để agent vào trang không cần đăng nhập. Nhập cookie bằng cách dán JSON từ tiện ích Chrome Cookie-Editor, file cookies.txt, hoặc chuỗi `ten=gia-tri`. Xem cookie theo tên miền và hạn, xóa từng cookie / theo tên miền / xóa hết, **Thử truy cập** (mở trang bằng hồ sơ, xem ảnh chụp). Gán hồ sơ ở Agents → Cấu hình → Hồ sơ trình duyệt.
- Cookie **mã hóa** bằng `PENAI_MASTER_KEY`; Dashboard và agent không bao giờ thấy giá trị cookie; mọi lần sửa ghi Audit log. Đóng phiên thì tự lưu lại cookie mới của các tên miền trong hồ sơ, giúp lượt đăng nhập kéo dài hơn.
- An toàn: trình duyệt **chặn mọi truy cập vào mạng nội bộ** (localhost, IP riêng, metadata đám mây), không tải file, không phát video. RAM được giữ trong tầm: tối đa 2 phiên cùng lúc, phiên rảnh 10 phút tự đóng, không còn phiên thì Chromium tắt hẳn (chỉnh bằng `PENAI_BROWSER_MAX_SESSIONS`, `PENAI_BROWSER_IDLE_MIN`).
- Lệnh mới `sudo penai install-browser`; `sudo penai doctor` kiểm tra thêm Chromium.
- Giới hạn đã biết: **Shopee** chặn trình duyệt tự động bằng trang xác minh (CAPTCHA), kể cả khi có cookie. PenAI không vượt CAPTCHA. Dữ liệu shop của bạn nên lấy qua API chính thức.

Chi tiết: `docs/trinh-duyet.md`. Cập nhật: `sudo penai update`. Migration `0033` thêm 1 bảng + 1 cột, tự chạy. **Chromium (~170 MB) tự cài chạy nền trong vài phút** ngay sau khi cập nhật, không phải làm gì thêm. Muốn cài ngay hoặc xem lỗi: `sudo penai install-browser`.

## 1.6.0 — 2026-09-30

- **Contacts ghi đủ người nhắn Zalo cá nhân**: mỗi khi có người nhắn tới (tin riêng, người gửi trong nhóm) và **cả nhóm Zalo**, hệ thống ghi ngay vào Contacts — không còn phụ thuộc việc chỉ định thread demo hay bật agent. Trước đây Contacts trống với Zalo cá nhân vì chỉ ghi người được agent xử lý.
- Trang Contacts: cột **Loại** (👤 Cá nhân / 👥 Nhóm), cột **UID / ID** có nút 📋 sao chép (lấy uid để gửi tin lại), hiện SĐT Zalo nếu có, lọc theo **từng kênh** (thay vì theo loại kênh), tìm được theo SĐT.
- **⬇ Xuất Excel** (Vận hành trở lên): chọn kênh rồi tải file .xlsx đầy đủ — tên, loại, UID, kênh, hồ sơ (xưng hô, SĐT, email, vai trò, nhãn, trường tùy chỉnh, chỉ dẫn AI), trạng thái duyệt, thời gian nhắn. Kênh Zalo cá nhân kèm sheet "Danh bạ Zalo" gồm toàn bộ bạn bè + nhóm đã đồng bộ. UID dài và SĐT có số 0 đầu được giữ nguyên dạng chữ.

Cập nhật: `sudo penai update` (không có migration, không phải làm gì thêm). Người/nhóm đã nhắn trước bản này sẽ tự vào Contacts ở lần nhắn kế tiếp.

## 1.5.1 — 2026-09-30

- Trang **Channels**: mục "Danh sách kênh" chuyển lên đầu trang (ngay dưới nút ＋ Thêm kênh), các mục chờ duyệt xếp phía dưới.

Cập nhật: `sudo penai update` (không có migration, không phải làm gì thêm).

## 1.5.0 — 2026-09-30

- **Tắt agent mà vẫn giữ kênh**: Channels → Sửa kênh có ô mới **"Agent tự trả lời"** (trên cùng, mặc định có tick). Bỏ tick → AI không trả lời trên kênh đó nhưng kênh vẫn kết nối, Inbox Zalo vẫn lưu/hiện tin, nhân viên vẫn chat tay, MCP vẫn chạy; lịch hẹn agent đã đặt vẫn gửi. Dùng được cho mọi loại kênh.
- **Thả cảm xúc (reaction) Zalo cá nhân**:
  - Trong Inbox: rê chuột vào tin khách → ❤️ 👍 😆 😮 😢 😡 (bấm lại để gỡ); cảm xúc của khách và của mình hiện dưới tin, cập nhật tức thì.
  - Tự thả khi khách nhắn (cả tin riêng và nhóm): Inbox → ⚙️ Cài đặt, **mặc định tắt**, chọn ❤️ hoặc 👍. Thả vào tin cuối mỗi đợt nhắn, có giãn cách để tránh bị Zalo coi là spam.
  - MCP: `zalo_react_latest` (thả vào tin mới nhất của khách trong 1 hội thoại — vd "tìm nhóm X và thả tim tin mới nhất") và `zalo_react_message` (thả vào 1 tin cụ thể). `zalo_get_messages` trả thêm cảm xúc trên từng tin.
- Lưu ý: chỉ thả được vào tin lưu từ bản này trở đi.

Chi tiết: `docs/zalo-inbox-mcp.md`. Cập nhật: `sudo penai update` (migration `0032` thêm 1 bảng, tự chạy — không phải làm gì thêm).

## 1.4.0 — 2026-09-30

- **Ứng dụng AI bên ngoài (Claude, ChatGPT…) đọc được hội thoại Zalo cá nhân qua MCP** — để tra thông tin, làm báo cáo và trả lời vào đúng hội thoại (cá nhân hoặc nhóm). 3 công cụ mới: `zalo_list_conversations` (danh sách hội thoại + tin cuối + số chưa đọc), `zalo_get_messages` (toàn bộ lịch sử tin nhắn của một hội thoại, lấy theo từng đợt tới hết), `zalo_search_messages` (tìm từ khóa trong tin nhắn). Trả lời: `zalo_send_message` với `to` = `thread_id`.
- **Mặc định TẮT**, quản trị bật riêng từng kênh: Inbox Zalo → ⚙️ Cài đặt → "Cho ứng dụng AI bên ngoài (MCP) đọc hội thoại và nội dung tin nhắn". Kết nối cần thêm quyền mới `zalo:messages` trên trang cấp quyền — kết nối tạo từ bản 1.3.0 phải kết nối lại để dùng.
- Trang Kết nối AI bên ngoài hiện kênh nào đang cho AI ngoài đọc tin.

Chi tiết: `docs/zalo-inbox-mcp.md`. Cập nhật: `sudo penai update` (không có migration mới; không phải làm gì thêm).

## 1.3.0 — 2026-09-30

- **Inbox Zalo cá nhân** (Dashboard → 📥 Inbox Zalo): nhiều người dùng PenAI cùng xem và trả lời khách trên kênh Zalo cá nhân, tin mới hiện ngay không cần tải lại trang. Gửi chữ, **gửi ảnh** (chọn file hoặc dán ảnh), nhắn tin mới theo **số điện thoại** / uid / ID nhóm, tìm theo tên – uid – SĐT, lọc cá nhân/nhóm/chưa đọc. Danh bạ bạn bè + nhóm tự kéo về mỗi lần kết nối (nút Đồng bộ danh bạ).
- **AI và nhân viên cùng trực**: nhân viên trả lời (từ Inbox hoặc từ điện thoại) → AI tự im 30 phút trong hội thoại đó (đổi được, 0 = không tạm dừng); nút "Cho AI trả lời lại"; tắt AI riêng cho từng người/nhóm.
- **Phân quyền Inbox**: Quản trị + Vận hành trực mọi kênh Zalo; Thành viên chỉ trực kênh được gán (Người dùng → Sửa → "Kênh Zalo được trực").
- **Kết nối AI bên ngoài (MCP)** — Dashboard → 🔗 Kết nối AI bên ngoài: địa chỉ `https://<tên-miền>/mcp` cho **Claude, ChatGPT**, Cursor… hoặc chính PenAI (trang MCP) kết nối bằng đăng nhập tài khoản Dashboard. Công cụ: xem danh sách người liên hệ/nhóm, tìm người theo SĐT, **gửi tin + ảnh theo uid hoặc số điện thoại**. Ứng dụng AI không đọc được nội dung tin nhắn. Chống gửi trùng khi ứng dụng thử lại, gửi tuần tự 1 tin/2 giây. Xem/thu hồi kết nối và lượt gửi gần đây ngay trên trang này.
- Lưu ý riêng tư: từ bản này kênh Zalo cá nhân **mặc định lưu nội dung mọi tin nhắn** (kể cả tin riêng) để hiện trong Inbox. Không muốn: Inbox Zalo → ⚙️ Cài đặt → bỏ tick "Lưu nội dung tin nhắn". Zalo không cho lấy lịch sử cũ — Inbox có tin từ lúc cập nhật trở đi.

Chi tiết: `docs/zalo-inbox-mcp.md`. Cập nhật: `sudo penai update` (migration `0031` thêm bảng mới, tự chạy — không phải làm gì thêm; địa chỉ MCP dùng `PENAI_PUBLIC_URL` đã có sẵn trong `penai.env`).

## 1.2.0 — 2026-09-27

- **Agent tự đặt lịch ngay trong lúc chat**: người dùng nhắn *"nhắc tôi 8h sáng mai gọi anh Nam"*, *"30 phút nữa báo tôi…"*, *"sáng thứ Hai hằng tuần gửi tôi tóm tắt tin AI"* là agent tự tạo lịch (4 tool mới: `cron_create`, `cron_list`, `cron_update`, `cron_delete`). Tới giờ, agent chạy lại và **gửi kết quả về đúng cuộc trò chuyện** đó — Telegram, Zalo, Discord… (chat riêng hoặc nhóm) hoặc trang Chat trên web. Người dùng cũng hỏi được "tôi đang có lịch nào", nhờ đổi giờ, tạm dừng, hủy. Chi tiết: `docs/lich-hen.md`.
- An toàn: lịch chạy bằng đúng thư mục và quyền của người nhờ đặt lịch; lịch lặp tối thiểu 5 phút, mỗi người tối đa 20 lịch đang bật; người bị gỡ duyệt/gỡ khỏi workspace → lịch tự tắt. Không muốn agent nào tự đặt lịch: Agents → Sửa → bỏ tick `cron_create`.
- **Múi giờ**: khóa cấu hình mới `timezone` (mặc định `Asia/Ho_Chi_Minh`). Giờ trong lịch và ngày "hôm nay" của agent theo múi giờ này thay vì giờ của VPS (VPS để UTC từng lệch 7 tiếng). Lịch tạo trước bản này vẫn chạy như cũ.
- Trang **Cron & lịch hẹn** (trước là "Cron & Heartbeat"): thấy lịch nào do agent tạo, ai nhờ, gửi về đâu, múi giờ; nút Tạm dừng/Bật và Lịch sử chạy. Bật lại lịch không còn chạy bù ngay lượt đã lỡ.
- Sửa lỗi: lượt chạy theo lịch dài hơn 20 giây có thể bị chạy lặp (nhắc hai lần).
- Lịch nhận thêm cách viết `in 30m` (sau 30 phút), `at 28/09/2026 8h30`, `every 2 giờ`.

Cập nhật: `sudo penai update` (có migration `0030` thêm 4 cột vào bảng `cron_jobs`, tự chạy — không phải làm gì thêm; file cấu hình cũ không có `timezone` vẫn dùng giờ Việt Nam). Nếu sau này cần `penai rollback` về 1.1.x: xóa trước các lịch do agent tạo (cột "Tạo bởi" có 🤖) — bản cũ không biết gửi kết quả và chạy chúng như lịch của quản trị viên.

## 1.1.0 — 2026-09-26

- **Hồ sơ contact và chỉ dẫn cho AI theo từng người** (Dashboard → Contacts): mỗi người nhắn tới bot có hồ sơ riêng — tên, cách xưng hô, vai trò, ngôn ngữ, trường tùy chỉnh, nhãn (VIP, Đại lý…) và **chỉ dẫn riêng cho AI**. AI biết đang nói chuyện với ai ngay từ tin nhắn đầu tiên. Nhãn có chỉ dẫn chung cho cả nhóm người. Trong nhóm chat mặc định chỉ dùng tên và cách xưng hô. Trang hồ sơ còn cho xem/sửa file `USER.md` AI ghi về người đó, các ghi nhớ, hội thoại, file, quyền, và **xem trước ngữ cảnh** AI sẽ nhận. Chi tiết: `docs/ho-so-contact.md`.
- Danh sách Contacts có ô tìm kiếm, lọc theo kênh/nhãn và cột trạng thái duyệt.
- Sửa lỗi: agent dùng model ChatGPT họ gpt-6 với Thinking = `minimal` bị lỗi ở mọi tin nhắn — nay tự dùng mức gần nhất model nhận (`low`).
- Lượt chat bị lỗi được ghi vào **Traces** (trước đây chỉ có trong nhật ký máy chủ).
- **Audit log** ghi thêm khi sửa agent (trường nào, provider/model/Thinking mới) và khi sửa hồ sơ, nhãn, `USER.md`.
- Thứ tự lời dặn hệ thống gửi AI: prompt của agent đứng đầu, phần theo người và câu hỏi ở cuối — nhà cung cấp dùng lại được bộ nhớ đệm, chỉ dẫn riêng được ưu tiên.

Cập nhật: `sudo penai update` (có migration `0029` thêm 3 bảng, tự chạy — không phải làm gì thêm).

## 1.0.1 — 2026-09-26

- Trang **Người dùng**: ô mật khẩu khi tạo người dùng và khi đặt lại mật khẩu nay được che ký tự (có nút 👁 để xem khi cần); trình duyệt không còn tự điền mật khẩu của người đang đăng nhập vào các ô này.
- Ẩn mục **Teams** khỏi menu và trang Tổng quan (tính năng vẫn giữ ở phía máy chủ).
- Thêm `scripts/mock-dashboard.ts` để xem thử giao diện Dashboard trên máy mà không cần PostgreSQL.

Cập nhật: `sudo penai update`.

## 1.0.0 — 2026-09-26

Bản phát hành công khai đầu tiên.

- Agent đa vai trò: prompt, model, tool, skill, thư viện file, trí nhớ theo người dùng và theo workspace.
- Provider: ChatGPT (codex), Claude Code, Google Antigravity qua gói thuê bao; OpenAI, Gemini, Qwen, Anthropic và dịch vụ tương thích OpenAI qua API key. Trang Providers luôn hiện đủ ba provider thuê bao, báo rõ "chưa cài CLI / chưa đăng nhập / sẵn sàng".
- Kênh chat: Telegram, Zalo OA, Zalo cá nhân (chế độ an toàn), Microsoft Teams, Discord, Slack, WhatsApp, Feishu, trang Chat trên web.
- Kho tri thức (Vault) có tìm kiếm ngữ nghĩa, bộ sưu tập phân quyền; Knowledge Graph; skill nhiều file có phiên bản; MCP có phân quyền theo agent và người dùng; cron; landing page; thẻ duyệt; API tương thích OpenAI.
- Đăng nhập email + mật khẩu, 4 vai trò, audit log, theo dõi token.
- Thương hiệu cấu hình được (tên, khẩu hiệu, 3 bộ màu, màu riêng, logo riêng) — không cần sửa mã.
- Cài đặt một lệnh (`deploy/install.sh`) và lệnh quản trị `penai`: cập nhật có sao lưu + tự quay lại khi lỗi, rollback, backup/restore, doctor, reset-password, install-cli, auto-update.
