# Hướng dẫn triển khai bot Telegram Tử Vi trên Google Apps Script + Google Sheet

Bot chạy hoàn toàn trên tài khoản Google của bạn: **Apps Script** nhận tin từ Telegram và gửi bản tin, **Google Sheet** lưu danh sách đăng ký. Không cần máy chủ, không cần Cloudflare, không cài gì trên máy, tất cả làm trên trình duyệt.

- Web (GitHub Pages) **không lưu** dữ liệu người xem. Chỉ người **tự đăng ký qua bot** mới được lưu, và chỉ lưu trong Sheet riêng của bạn.
- Thời gian làm: khoảng 20–30 phút.

---

## 0. Chuẩn bị

| Cần có | Ghi chú |
|---|---|
| Tài khoản Google **cá nhân** (gmail.com) | Tài khoản công ty (Google Workspace) thường bị chặn tuỳ chọn "Anyone" ở bước 6 |
| Telegram trên điện thoại hoặc máy tính | Để tạo bot và thử |
| File `bot-gas/dist/Code.gs` và `bot-gas/dist/appsscript.json` trong repo này | Mở trên GitHub → bấm **Raw** → `Ctrl+A`, `Ctrl+C` để copy |

---

## 1. Tạo bot Telegram (lấy token)

> Nếu đã có bot cũ (ví dụ `@TuVi500k_bot`) thì dùng lại token của bot đó, bỏ qua bước 1.1–1.3.

1. Trong Telegram, tìm **@BotFather** (có dấu tích xanh) → **Start**.
2. Gõ `/newbot` → nhập tên hiển thị (vd `Tử Vi`) → nhập username, phải kết thúc bằng `bot` (vd `TuVi500k_bot`).
3. BotFather trả về **token** dạng `123456789:AAH...`. Copy và giữ bí mật, ai có token này đều điều khiển được bot.
4. (Tuỳ chọn) Thêm bot vào nhóm Telegram muốn dùng: vào nhóm → **Add members** → tìm username bot.

Quên token: gõ `/mybots` → chọn bot → **API Token**. Lộ token: **API Token → Revoke**, rồi cập nhật lại ở bước 5.

---

## 2. Tạo Google Sheet

1. Mở https://sheets.new (đăng nhập đúng tài khoản Google sẽ dùng).
2. Đặt tên file, ví dụ **Tu Vi Bot**.
3. Không cần tạo tab hay tiêu đề: bước 8 sẽ tự tạo tab `DangKy` và `NhatKy`.

> Không chia sẻ quyền **sửa** Sheet này cho người khác, vì trong đó có ngày giờ sinh của người đăng ký.

---

## 3. Dán code vào Apps Script

1. Trong Sheet vừa tạo: menu **Extensions (Tiện ích mở rộng) → Apps Script**. Một tab mới mở ra.
2. Bấm vào tên **Untitled project** ở góc trên → đổi thành `tuvi-bot` → **Rename**.
3. Trong file `Code.gs` đang mở: `Ctrl+A` → `Delete` để xoá đoạn `function myFunction()...` mặc định.
4. Dán toàn bộ nội dung `bot-gas/dist/Code.gs` (khoảng 90 KB, khoảng 1.260 dòng).
5. Bấm biểu tượng 💾 **Save** (hoặc `Ctrl+S`). Không có dòng báo đỏ là được.

---

## 4. Cài file cấu hình (múi giờ, quyền)

1. Menu trái, bấm ⚙️ **Project Settings (Cài đặt dự án)**.
2. Tích ô **Show "appsscript.json" manifest file in editor**.
3. Kiểm tra mục **Time zone**: chọn `(GMT+07:00) Ho Chi Minh` nếu chưa đúng.
4. Quay lại **< > Editor** → mở file `appsscript.json` vừa hiện ra → xoá hết → dán nội dung `bot-gas/dist/appsscript.json` → **Save**.
   - File này đã khai báo sẵn **Drive API** (mục `dependencies`) và quyền `drive.file` để bot vẽ ảnh lá số cho lệnh `/laso`. Sau khi Save, menu trái **Services (Dịch vụ)** sẽ hiện **Drive**. Nếu không thấy: bấm **+** cạnh Services → **Drive API**, phiên bản **v3** → **Add**.
   - Bot chỉ tạo file tạm (ảnh lá số) trong Drive của bạn và xoá ngay sau khi gửi.

---

## 5. Nhập khoá bí mật (Script Properties)

1. ⚙️ **Project Settings** → kéo xuống **Script Properties** → **Add script property** (thêm lần lượt):

| Property | Value |
|---|---|
| `TELEGRAM_BOT_TOKEN` | token lấy ở bước 1 |
| `WEBHOOK_KEY` | chuỗi bí mật tự đặt, **≥ 8 ký tự, chỉ chữ, số, `_`, `-`**, ví dụ `tuvi_7Kq2mX9pLs4` |
| `WEB_URL` | *(tuỳ chọn)* link web nếu khác `https://nemonguyend.github.io/tu_vi/` (nhớ có `/` ở cuối) |

2. Bấm **Save script properties**.
3. `WEB_APP_URL` sẽ thêm ở bước 7, sau khi có link.

> Không ghi token hay WEBHOOK_KEY vào repo GitHub hay gửi qua chat.

---

## 6. Deploy (triển khai) Web App

1. Góc phải trên: **Deploy (Triển khai) → New deployment (Tùy chọn triển khai mới)**.
2. Bấm ⚙️ cạnh **Select type** → chọn **Web app**.
3. Điền:
   - **Description**: `bot v1`
   - **Execute as**: **Me (email của bạn)**
   - **Who has access**: **Anyone** (Bất kỳ ai). Bắt buộc, vì Telegram không đăng nhập Google.
4. Bấm **Deploy**.
5. Lần đầu sẽ hỏi quyền: **Authorize access** → chọn tài khoản → màn hình *"Google hasn't verified this app"* → **Advanced** → **Go to tuvi-bot (unsafe)** → **Allow**.
   - Đây là script của chính bạn nên cảnh báo này là bình thường. Quyền xin gồm: sửa Sheet này, gọi Internet (Telegram, web), tạo lịch chạy (trigger).
6. Copy **Web app URL**, dạng `https://script.google.com/macros/s/AKfy.../exec` → **Done**.

---

## 7. Thêm WEB_APP_URL

⚙️ **Project Settings → Script Properties → Add script property**:

| Property | Value |
|---|---|
| `WEB_APP_URL` | link `.../exec` vừa copy |

→ **Save script properties**.

---

## 8. Chạy cài đặt 1 lần (`caiDat`)

1. Quay lại **< > Editor**, mở `Code.gs`.
2. Trên thanh công cụ, ô chọn hàm (cạnh nút **Debug**), chọn **`caiDat`** → bấm **▶ Run**.
   - Nếu hỏi quyền lần nữa thì làm giống bước 6.5.
3. Xem **Execution log** ở dưới. Đúng thì có các dòng:
   ```
   ✅ Sheet có tab DangKy và NhatKy
   ✅ Token đúng: bot @TuVi500k_bot
   ✅ Đã nối webhook (chế độ trả lời ngay)
   ✅ Đã đặt menu lệnh
   ✅ Đã hẹn bản tin: mỗi ngày trong khung 19h–20h (múi giờ Asia/Ho_Chi_Minh), gửi khi hôm sau là mùng 1 âm / Tết
   ✅ Drive API đã bật (gửi được ảnh lá số)
   ✅ Kho câu vận hạn: 45 câu (nhúng sẵn trong Code.gs)
   ```
4. Mở lại tab Google Sheet: đã có tab **DangKy** (có dòng tiêu đề) và **NhatKy**.

Nếu báo lỗi, xem mục **10. Sửa lỗi thường gặp**.

---

## 9. Thử thật

### 9.1 Chat riêng với bot
1. Mở bot trong Telegram → **Start** (hoặc gõ `/help`). Bot trả lời danh sách lệnh **ngay lập tức**.
2. Gõ `/dangky` → làm theo các bước: trả lời tin bằng ngày sinh, bấm giờ, âm/dương, giới tính → **✅ Lưu**.
   - Hoặc gõ nhanh 1 dòng: `/dangky 24/07/2001 16h12 nữ Hạnh`
3. Mở Google Sheet → tab **DangKy** có thêm 1 dòng.
4. Gõ `/thangnay`, `/namnay`, `/tuannay`, `/ds`. Kiểm tra từng lệnh đều có trả lời; cuối bản tin có dòng `🔮 Thầy Đạt đã xem (chi phí 500k)`.
5. Gõ `/laso`: bot gửi **ảnh lá số (bản gọn)** hiện ngay trong chat, kèm 2 nút **Mở bản gọn** / **Mở bản đầy đủ** (mở web). Nếu chỉ có 2 nút mà không có ảnh: xem mục 10.
6. Đăng ký thêm người khác (vd `/dangky 02/02/1960 6h nam Bố`): gõ `/thangnay` → bot hiện nút chọn người; hoặc gõ `/thangnay Bố`.
7. Gõ `/huy Bố` (xoá 1 người) hoặc `/huy` (nhiều người → nút chọn, có **Xóa tất cả**). Đăng ký lại nếu muốn nhận bản tin.

### 9.2 Trong nhóm
1. Thêm bot vào nhóm (bước 1.4) → trong nhóm gõ `/dangky`.
2. Các nút bấm chỉ người gõ lệnh mới bấm được. Người khác bấm sẽ bị báo.

### 9.3 Thử bản tin tự động
- Trong Editor chọn hàm **`thuBanTinThang`** (hoặc `thuBanTinNam`, `thuBanTinTuan`) → **Run**.
- ⚠️ Hàm này gửi bản tin **cho mọi người đã đăng ký** trong mọi nhóm. Nên thử khi chỉ có bạn đăng ký.

### 9.4 Kiểm tra tình trạng bất kỳ lúc nào
- Chọn hàm **`kiemTra`** → **Run** → log cho biết: cấu hình đủ chưa, số người đăng ký, webhook có lỗi không, đang có trigger nào.

---

## 10. Sửa lỗi thường gặp

| Hiện tượng | Nguyên nhân / cách xử lý |
|---|---|
| `caiDat` báo **Thiếu Script Properties** | Thêm đủ 3 property ở bước 5 và 7; tên viết đúng chữ hoa |
| `caiDat` báo **WEB_APP_URL phải là link…/exec** | Copy nhầm link (link `/dev` hoặc link trình soạn). Lấy lại ở **Deploy → Manage deployments** |
| `caiDat` báo **getMe: Unauthorized** | Token sai hoặc đã bị Revoke. Lấy lại ở BotFather, sửa `TELEGRAM_BOT_TOKEN` |
| Bot không trả lời | Chạy `kiemTra`. Nếu có **lỗi gần nhất** kiểu `Wrong response from the webhook: 302…` hoặc `401/403` → làm lại bước 6 (Who has access = **Anyone**), sau đó chạy `caiDat`. Vẫn lỗi → chạy hàm **`cheDoHoiTin`** (xem dưới) |
| Bot trả lời **2 lần** cùng 1 tin | Bot đã chống trùng theo mã tin. Nếu vẫn bị, chạy **`cheDoHoiTin`** |
| Bot báo **⚠️ Có lỗi, thử lại sau ít phút** | Xem tab **NhatKy** trong Sheet, hoặc menu trái **Executions** trong Apps Script để biết lỗi |
| Không nhận bản tin tự động | Menu trái ⏰ **Triggers**: phải có `banTinHangNgay` (Day timer, 7pm–8pm). Không có → chạy lại `caiDat`. Bản tin tháng chỉ gửi **tối hôm trước mùng 1 âm**; bản tin năm chỉ gửi **tối giao thừa** (bản tin tuần không còn tự gửi, gõ `/tuannay` khi cần) |
| `/laso` chỉ gửi 2 nút, không có ảnh | Chạy `caiDat` xem dòng Drive API. Chưa bật → làm lại bước 4 (Services → Drive API v3), chạy `caiDat` để cho phép quyền Drive. Đã bật mà vẫn không có ảnh → xem tab **NhatKy** (dòng "ảnh lá số") |
| Bản tin đến lúc 19h37 chứ không đúng 19h00 | Bình thường: Google chạy trigger vào một lúc bất kỳ trong khung 19h–20h |

### Chế độ dự phòng: hỏi tin mỗi phút
Dùng khi webhook lỗi mãi. Bot tự hỏi Telegram mỗi phút nên trả lời **chậm tối đa ~1 phút**, nhưng chắc chạy.
- Bật: chạy hàm **`cheDoHoiTin`**. Hàm này xoá webhook và tạo trigger `hoiTinMoiPhut` chạy mỗi phút.
- Quay lại trả lời ngay: chạy hàm **`cheDoWebhook`** (hoặc `caiDat`).

---

## 11. Quản lý danh sách đăng ký trong Sheet

Tab **DangKy**, mỗi dòng là 1 người trong 1 nhóm/chat:

| Cột | Ý nghĩa | Giá trị hợp lệ |
|---|---|---|
| chat_id | Mã nhóm/chat Telegram | Không sửa |
| user_id | Mã người dùng Telegram | Không sửa |
| Tên | Tên hiển thị trong bản tin | Tuỳ ý |
| Giới tính | | `Nam` / `Nữ` |
| Ngày, Tháng, Năm | Ngày sinh | số |
| Giờ, Phút | Giờ sinh | Giờ 0–23; Phút để trống nếu không biết phút |
| Lịch | Ngày sinh theo lịch nào | `Dương` / `Âm` |
| Tháng nhuận | Chỉ khi lịch Âm và sinh tháng nhuận | `x` hoặc để trống |
| Ngày đăng ký | Tự ghi | |

- Được sửa tay (vd sửa tên, sửa giờ) hoặc xoá cả dòng để xoá người đó.
- **Không** đổi dòng tiêu đề, không đổi thứ tự cột, không đổi tên tab `DangKy`.
- Sửa tay xong là có hiệu lực ngay, không cần chạy lại gì.

---

## 12. Cập nhật code về sau

Khi repo có `bot-gas/dist/Code.gs` mới:
1. Apps Script → `Code.gs` → `Ctrl+A` → dán bản mới → **Save**.
2. **Deploy → Manage deployments** → chọn deployment đang dùng → ✏️ (Edit) → **Version: New version** → **Deploy**.
   - Làm đúng cách này thì **link `/exec` giữ nguyên**, không phải làm lại gì thêm.
   - Nếu lỡ bấm **New deployment** thì link mới sẽ khác: sửa `WEB_APP_URL` rồi chạy lại `caiDat`.
3. Bản cập nhật 22/12 (bản tin năm, nhiều người, ảnh lá số) thêm quyền Drive: dán **cả `appsscript.json` mới**, rồi chạy `caiDat` 1 lần và bấm **Cho phép** khi Google hỏi quyền Drive.
4. Câu chữ vận hạn được **nhúng sẵn trong `Code.gs`**: mỗi khi web đổi `data/luan-giai/van-han.json` hoặc `assets/van-han.js`, phải dán lại `Code.gs` mới (bước 1–2).

Dành cho người sửa code: sửa `bot-gas/src/bot-src.js` (hoặc `assets/*.js`), rồi chạy `node bot-gas/build.js` để sinh lại `dist/Code.gs` (kèm kho câu vận hạn), và chạy `node bot-gas/test/kiem-tra-gas.js` để kiểm tra (giả lập, không gửi tin thật).

---

## 13. Dọn bot cũ (chỉ làm nếu trước đây đã từng bật)

- **GitHub Actions** (bản bot đầu tiên): trên GitHub repo `tu_vi` → tab **Actions** → tắt (*Disable workflow*) `bot-ban-tin` và `bot-tra-loi`, rồi xoá 2 file `.github/workflows/bot-ban-tin.yml`, `.github/workflows/bot-tra-loi.yml` nếu có.
- **Cloudflare Worker**: nếu đã tạo Worker `tuvi-bot` thì vào Cloudflare → Workers → xoá Worker và KV `tuvi-dang-ky`.
- Một bot Telegram chỉ nối được **một** webhook. Chạy `caiDat` ở bước 8 là bot đã chuyển hẳn sang Apps Script.

---

## 14. Giới hạn miễn phí (tài khoản Google cá nhân)

| Hạn mức | Mức dùng của bot |
|---|---|
| Gọi Internet (UrlFetch): 20.000 lần/ngày | Mỗi tin trả lời khoảng 1–3 lần |
| Tổng thời gian chạy trigger: 90 phút/ngày | Bản tin khoảng 3 giây/người; chế độ hỏi tin dùng khoảng 1–2 giây/phút |
| Một lần chạy tối đa 6 phút | Nhóm đông: bot tự chia lượt, gửi tiếp sau 1 phút |
| Telegram: khoảng 20 tin/phút vào 1 nhóm | Bot tự nghỉ ~3 giây giữa 2 tin cùng nhóm |

---

## Lệnh của bot

Mỗi người dùng Telegram đăng ký được **tối đa 10 người** trong 1 nhóm (vd cả nhà), phân biệt bằng **tên**; đăng ký lại cùng tên = cập nhật. Khi có nhiều người, thêm tên sau lệnh (vd `/thangnay Mẹ`) hoặc bấm nút chọn người (chỉ người gõ lệnh bấm được).

| Lệnh | Tác dụng |
|---|---|
| `/dangky` | Đăng ký bằng nút bấm; hoặc gõ nhanh `/dangky 24/07/2001 16h12 nữ Hạnh` (thêm `âm`, `nhuận` nếu là âm lịch) |
| `/thangnay [tên]` | Bản tin tháng âm này |
| `/namnay [tên]` | Bản tin năm âm này |
| `/tuannay [tên]` | Tóm tắt tuần này (không tự gửi) |
| `/laso [tên]` | Ảnh lá số bản gọn + 2 nút mở web (bản gọn / bản đầy đủ) |
| `/ds` | Ai đã đăng ký trong nhóm |
| `/huy [tên]` | Xoá 1 người (hoặc chọn bằng nút, có **Xóa tất cả**) |
| `/help` | Hướng dẫn |

Bản tin tự động (khung 19h–20h giờ Việt Nam): **tối hôm trước mùng 1 âm** (bản tin tháng) và **tối giao thừa** (bản tin năm, cùng tối với bản tin tháng Giêng).

Nội dung bản tin (viết ngắn, ít thuật ngữ; bản chi tiết có cung, sao, can chi xem trên web), mỗi mục có mức 🔹 THUẬN / ▫️ BÌNH / 🔻 KHÓ:
- **Bản tin tháng**: 10 năm này (đại vận, tuổi âm) → năm → tháng, mỗi phần vài dòng lý do ngắn → 👉 tổng kết (nền 10 năm + năm + tháng).
- **Bản tin năm**: mức 10 năm và năm (1 dòng mỗi phần), danh sách **tháng thuận / tháng khó** (số tháng), lý do tháng khó gom nhóm, 👉 tổng kết + gợi ý tháng nên làm việc quan trọng.
- **Tóm tắt tuần** (`/tuannay`): 1 dòng mức (10 năm · năm · tháng) + 👉 1 câu.
- Tháng Giêng luôn ở cung Dần; tháng nhuận: 15 ngày đầu tính như tháng trước, từ ngày 16 như tháng sau.
- Dòng cuối mọi bản tin: `🔮 Thầy Đạt đã xem (chi phí 500k)`.
