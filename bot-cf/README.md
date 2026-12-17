# Bot Telegram Tử Vi trên Cloudflare Worker – hướng dẫn triển khai

Bot trả lời ngay (dưới 1 giây), đăng ký bằng nút bấm, chi phí 0 đồng (gói Workers Free).
Danh sách đăng ký lưu trong Cloudflare KV (không còn công khai trên GitHub).
Web vẫn chạy trên GitHub Pages như cũ.

Thời gian làm: khoảng 15 phút. Cần: tài khoản Cloudflare (đã có từ web bánh), token bot `@TuVi500k_bot`.

Làm được trên **bất kỳ máy nào chỉ cần trình duyệt**: code lấy thẳng từ GitHub, không cần file trên máy.

## 0. Kiểm tra repo đã có đủ file
- Mở `https://nemonguyend.github.io/tu_vi/data/luan-giai/van-mau-bot.json` → thấy trang toàn chữ là được (bot đọc lời giải từ file này).
- Mở `https://github.com/NemoNguyenD/tu_vi/blob/main/bot-cf/dist/worker.js` → thấy code là được.

## 1. Tạo Worker
1. Vào **dash.cloudflare.com** → **Workers & Pages** → **Create** → **Create Worker** (mẫu Hello World).
2. Tên: `tuvi-bot` → **Deploy**.
3. Bấm **Edit code** → xóa hết code mẫu.
   Mở tab mới: `https://raw.githubusercontent.com/NemoNguyenD/tu_vi/main/bot-cf/dist/worker.js` → Ctrl+A, Ctrl+C → quay lại dán vào khung code → **Deploy**.
   (Hoặc trên trang GitHub của file `worker.js`, bấm nút **Copy raw file** ⧉.)
4. Ghi lại địa chỉ Worker, dạng `https://tuvi-bot.<tên-tài-khoản>.workers.dev` (tài khoản hiện tại: `https://tuvi-bot.ngdatcv.workers.dev`).

✅ Mở địa chỉ đó thấy **"Thiếu cấu hình…"** là đúng (chưa làm bước 2–3). Thấy "Hello World!" = chưa dán code. Trang không mở được = tên miền mới, chờ 2–5 phút.

⚠️ Dashboard báo *"Failed to find Worker"*: chỉ là link cũ, bấm link **tuvi-bot** ngay bên dưới để vào đúng trang.

## 2. Tạo kho lưu đăng ký (KV)
1. Menu trái **Storage & Databases → KV** (hoặc **Workers KV**) → **Create** → tên `tuvi-dang-ky` → Add.
2. Quay lại Worker `tuvi-bot` → **Settings → Bindings → Add → KV namespace**:
   - Variable name: `DB` (đúng chữ hoa)
   - KV namespace: `tuvi-dang-ky` → **Deploy/Save**.

## 3. Nhập token và mã bí mật
Worker `tuvi-bot` → **Settings → Variables and Secrets → Add**:

| Type | Name | Value |
|---|---|---|
| Secret | `TELEGRAM_BOT_TOKEN` | token của @TuVi500k_bot (lấy ở @BotFather) |
| Secret | `WEBHOOK_SECRET` | tự đặt 1 chuỗi dài, chỉ chữ/số/`_`/`-`, ví dụ `tuvi_2026_x8k3p9` |

Bấm **Deploy/Save**. Không gửi 2 giá trị này vào chat. Ghi `WEBHOOK_SECRET` ra chỗ riêng (dùng ở bước 5).

✅ Mở lại địa chỉ Worker thấy **"Bot Tử Vi đang chạy."** là đúng.

## 4. Hẹn giờ bản tin
Worker `tuvi-bot` → **Settings → Trigger Events (Triggers) → Add → Cron Triggers** → nhập:
```
*/2 12 * * *
```
(= mỗi 2 phút trong khung 19:00–19:59 giờ VN; mỗi lượt gửi 3 người để vừa giới hạn gói miễn phí.) → Add.

## 5. Nối Telegram với Worker
Mở trình duyệt, vào (thay 2 chỗ):
```
https://tuvi-bot.<tên-tài-khoản>.workers.dev/setup?key=<WEBHOOK_SECRET>
```
Kết quả đúng:
```
✅ Đã nối webhook: https://tuvi-bot....workers.dev/telegram
✅ Đã đặt menu lệnh
✅ Chuyển 1 đăng ký từ bản GitHub cũ
✅ Đọc được kho luận giải: 398 mục
```
- Báo `Thiếu cấu hình` → xem lại bước 2 (tên `DB`) và bước 3.
- Báo `Chưa đọc được kho luận giải` → làm lại bước 0.

## 6. Tắt bot cũ trên GitHub (bắt buộc)
Repo `tu_vi` → tab **Actions** → chọn **Bot Telegram - trả lời lệnh** → nút **⋯** góc phải → **Disable workflow**.
Làm tương tự với **Bot Telegram - bản tin**.
(Nếu không tắt: workflow cũ báo lỗi mỗi 5 phút và bản tin bị gửi 2 lần.)

## 7. Thử trong group
| Thử | Kết quả đúng |
|---|---|
| `/dangky` | Bot hỏi ngày sinh ngay → trả lời tin đó `24/07/2001` → bấm giờ → Dương/Âm → Nam/Nữ → ✅ Lưu |
| `/dangky 24/07/2001 16h12 nữ Hạnh` | Lưu ngay (gõ nhanh, viết `16:12`, `4h12 chiều`, `nu`, `âm`… đều được) |
| Nút **📅 Tuần này / 🌙 Tháng này** | Bản tin riêng có lời giải |
| `/ds` | Danh sách người đã đăng ký trong nhóm |
| Thử bản tin nhóm | Mở `https://tuvi-bot....workers.dev/thu-ban-tin?key=<WEBHOOK_SECRET>&kieu=tuan` (mỗi lần mở gửi 3 người; mở lại để gửi tiếp) |

## Lệnh
`/dangky` · `/tuannay` · `/thangnay` · `/laso` · `/ds` · `/huy` · `/help`

## Khi có dữ liệu luận giải mới
Chỉ cần upload lại `data/luan-giai/van-mau.json` và `data/luan-giai/van-mau-bot.json` lên repo; bot tự đọc bản mới trong vòng 1 giờ. Không cần dán lại code Worker.
Chỉ khi sửa code bot mới phải dán lại `bot-cf/dist/worker.js` (bước 1.3).

## Cho người phát triển
- Sửa code ở `bot-cf/src/worker-src.js`, rồi `node bot-cf/build.js` → sinh `dist/worker.js` + `data/luan-giai/van-mau-bot.json`.
- Kiểm thử: `node bot-cf/test/kiem-tra-worker.mjs` (Telegram + KV giả, không gửi tin thật).

## Xem log / lỗi
Worker `tuvi-bot` → **Logs** (Real-time logs) → gõ lệnh trong group để xem.
Kiểm tra webhook: mở `https://api.telegram.org/bot<TOKEN>/getWebhookInfo` — `last_error_message` trống là ổn.

## Giới hạn gói miễn phí (đủ cho nhóm nhỏ)
- 100.000 lượt/ngày, 10 ms CPU/lượt (mỗi bản tin 1 người ≈ 1–5 ms).
- KV: 1.000 lần ghi/ngày (mỗi lần đăng ký ≈ 5 lần ghi).
- Bản tin nhóm: tối đa ~90 người/ngày gửi (30 lượt × 3 người).
