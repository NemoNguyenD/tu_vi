# Tử Vi · Lá số

Web lập lá số Tử Vi theo ngày giờ sinh và đọc luận giải bằng lời dễ hiểu; ưu tiên điện thoại, mở nhanh, không lưu dữ liệu người xem. Nút **Chia sẻ lá số** gửi link (link chứa ngày giờ sinh, không chứa họ tên).

**Xem online:** https://nemonguyend.github.io/tu_vi/

## Nội dung hiện có

- **Lập lá số cho ngày giờ sinh bất kỳ** (dương hoặc âm lịch, có tháng nhuận), năm 1900–2100, tính ngay trên máy, không lưu dữ liệu nhập.

- 13 phương án giờ sinh cho **nam, 19/01/2001, Hà Nội**: 12 giờ địa chi + giờ **Tý muộn** (23:00–23:59, an theo ngày 26/12 âm lịch).
- Lá số 12 cung: chính tinh (kèm độ sáng), Lộc Tồn, cát tinh, sát tinh, phụ tinh, vòng Bác Sĩ, Thái Tuế, Tràng Sinh, Tuần/Triệt, đại hạn, cung Thân.
- Chuyển **hai hệ Tứ Hóa năm Canh**:
  - Cách A: Thái Dương Lộc, Vũ Khúc Quyền, Thái Âm Khoa, Thiên Đồng Kỵ.
  - Cách B: Thái Dương Lộc, Vũ Khúc Quyền, Thiên Đồng Khoa, Thái Âm Kỵ.
- Luận giải 156 mục (13 giờ × 12 cung) — chỉ có cho lá số nam 19/01/2001; ngày khác ghi "Chưa có dữ liệu".

## Cách dùng

- **Bàn đầy đủ**: bấm "Bàn đầy đủ" để xem toàn bộ sao (màu theo ngũ hành), can chi từng cung, tháng hạn theo năm xem, sao lưu năm; trên điện thoại cuộn ngang/phóng to.
- **In / Lưu PDF**: lá số 1 trang A4 dọc, kèm luận giải nếu đang hiện; ô Họ tên chỉ dùng để in, không lưu.

1. Mở **Lập lá số theo ngày giờ sinh**, nhập ngày, giờ, giới tính rồi bấm **Lập lá số**; hoặc **Xem 13 lá số mẫu** và chọn giờ sinh ở thanh giờ.
2. Chạm vào một cung để xem đầy đủ sao và luận giải; các ô tô nhạt là tam phương tứ chính.
3. Nút **Cung trước / Cung sau** để chuyển nhanh giữa các cung.
4. Đường link tự ghi giờ, cung và cách Tứ Hóa đang xem — gửi link là người nhận mở đúng lá số đó.
5. Trên điện thoại có thể chọn **Thêm vào màn hình chính** để mở như ứng dụng, dùng được cả khi không có mạng.

## Giao diện sáng/tối

- Nút **Tự động / Sáng / Tối** ở đầu trang. Tự động theo cài đặt của máy; lựa chọn được nhớ trong trình duyệt (localStorage), không gửi đi đâu. Bản in luôn nền sáng.

## Vận hạn (theo Tử Vi Nghiệm Lý – Thiên Lương)

- **Các đại vận trong đời**: dải các đoạn 10 năm, mỗi đoạn ghi tuổi, cung và mức Thuận / Bình / Khó (màu chỉ hỗ trợ, luôn có chữ); bấm một đoạn để xem lý do. Có "Xem dạng bảng".
- **Đại vận**: thiên thời (hành tam hợp cung hạn so với tam hợp tuổi), nhân hòa (chính tinh cùng nhóm với Mệnh; gặp Không Kiếp hoặc từ 2 sát tinh thì hạ bậc), địa lợi (chỉ ghi chú).
- **Năm xem (tiểu hạn)**: so can năm với can tuổi; cảnh báo năm xung, năm phá, thiên khắc địa xung; so nạp âm. Đại vận quyết phần chính.
- **12 tháng**: tháng Giêng luôn ở cung Dần, can tháng theo can năm; mức so can tháng với can tuổi.
- **Cách cục** (đầu phần luận giải): Mệnh/Thân trong vòng Thái Tuế, Thiên La Địa Võng (Thìn/Tuất có Đà La), Tam Hóa liên châu.
- Không hiện tỷ lệ %. Không luận theo ngày.

## Luận giải chi tiết

- Ghép tự động từ kho `data/luan-giai/van-mau.json` (web tải bản gọn `van-mau-web.json`, sinh bằng `node bot-gas/build.js` sau mỗi lần sửa kho): lời thường, xưng anh/chị theo giới tính trên lá số; mỗi mục gồm câu chung và các câu có điều kiện (gặp sao, độ sáng, vị trí, can/chi năm sinh) — chỉ hiện câu đúng với lá số đang xem. Kiểm tra: `node tests/kiem-tra-van-moi.js`.
- Đã đối chiếu với Tử Vi Đẩu Số Toàn Thư (Vũ Tài Lục) và sửa các câu lệch ý (12/2026). Câu có điều kiện có thể kèm `mien` (ngoại lệ: khớp thì không hiện câu).
- Hiện sẵn toàn bộ 12 cung và 6 chủ đề, cuối mục ghi sách tham khảo.
- Nút **Ẩn luận giải / Hiện luận giải**: đang hiện thì bản in có kèm luận giải, đang ẩn thì không in.
- Chỉ mục đã duyệt mới hiện; thêm `&nhap=1` vào link để xem cả bản nháp.

## Ký hiệu

- **M / V / Đ / B / H**: Miếu / Vượng / Đắc / Bình / Hãm.
- **VCD**: vô chính diệu — cung không có chính tinh.
- Số góc phải mỗi ô: tuổi bắt đầu đại hạn.
- Nhãn **Lộc / Quyền / Khoa / Kỵ**: Tứ Hóa theo cách đang chọn.

## Nguồn dữ liệu

- Quy tắc an sao: chuyển từ mã nguồn mở [lasotuvi](https://github.com/doanguyen/lasotuvi) (MIT, xem `LICENSE-lasotuvi.txt`) — đúng bộ quy tắc repo mẫu đã dùng; khớp 100% 13 lá số mẫu.
- Âm lịch Việt Nam: thuật toán Hồ Ngọc Đức (UTC+7); đã đối chiếu 40 ngày với tuvi.vn.
- Lá số mẫu và luận giải lấy nguyên văn từ repo [ngngoc5201-boop/tuvi-12-gio](https://github.com/ngngoc5201-boop/tuvi-12-gio) (phiên bản 2026-11-09); không thêm suy diễn.
- Sách tham khảo được repo gốc ghi nhận: *Tử Vi Đại Toàn* (beta, các mục cung vị); *Tử Vi đẩu số toàn thư* (Vũ Tài Lục dịch, bình chú); *Tử Vi Thực Hành*.

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Trang chính |
| `assets/app.js`, `assets/app.css` | Xử lý hiển thị và giao diện |
| `assets/am-lich.js` | Đổi dương ↔ âm lịch |
| `assets/an-sao.js` | An sao lá số |
| `assets/thuat-ngu.js` | Giải thích thuật ngữ cho người mới (chạm chữ gạch chấm) và nghĩa đời thường của 12 cung |
| `assets/sao-luu.js` | Hạn và sao lưu theo ngày xem (web + bot); nguyệt hạn: tháng Giêng ở Dần |
| `assets/van-han.js` | Đánh giá đại vận, tiểu hạn, 12 tháng, cách cục theo Tử Vi Nghiệm Lý (web + bot); câu chữ ở `data/luan-giai/van-han.json`; test: `node tests/kiem-tra-van-han.js` |
| `bot-gas/` | Bot Telegram trên Google Apps Script + Google Sheet |
| `tests/kiem-tra.js` | Kiểm tra tự động: `node tests/kiem-tra.js` |
| `data/laso-19012001.json` | Dữ liệu 13 lá số |
| `data/luan-giai-19012001.json` | 156 luận giải |
| `sw.js`, `manifest.webmanifest` | Chạy offline, cài lên màn hình chính |

## Cập nhật nội dung

- Sửa luận giải: chỉnh trường `text` trong `data/luan-giai-19012001.json`.
- Sau khi đổi bất kỳ file nào, tăng `VERSION` trong `sw.js` (ví dụ `tuvi-v1` → `tuvi-v2`) để máy người xem tải bản mới.

## Bot Telegram

- Chạy trên **Google Apps Script**, danh sách đăng ký lưu trong **Google Sheet** riêng của chủ bot (web không lưu gì của người xem).
- Hướng dẫn triển khai từng bước: [`bot-gas/HUONG-DAN-TRIEN-KHAI.md`](bot-gas/HUONG-DAN-TRIEN-KHAI.md).
- Code dán vào Apps Script: `bot-gas/dist/Code.gs` + `bot-gas/dist/appsscript.json` (tự sinh: `node bot-gas/build.js`). Test giả lập: `node bot-gas/test/kiem-tra-gas.js`.
- Bản tin bot dùng phần vận hạn (`assets/van-han.js` + `data/luan-giai/van-han.json`, nhúng sẵn vào Code.gs khi build): bản tin tháng (đại vận → năm → tháng → tổng kết), bản tin năm (tháng Thuận/Khó), tóm tắt tuần. Đổi 2 file này thì build lại và dán Code.gs mới.
- `data/luan-giai/van-mau-bot.json` vẫn được sinh nhưng bot hiện không dùng.
- Lệnh: `/dangky`, `/thangnay`, `/namnay`, `/tuannay`, `/laso` (ảnh lá số gọn qua Drive API + link web), `/ds`, `/huy`, `/help`; mỗi người dùng đăng ký tối đa 10 người/nhóm (theo tên).
- Tự gửi: bản tin tháng tối hôm trước mùng 1 âm, bản tin năm tối giao thừa (trigger hằng ngày, khung 19h–20h). Bản tin tuần không còn tự gửi.
- Web: nút In hỏi chọn bản gọn (1 trang: lá số) hoặc bản đầy đủ (lá số + vận hạn + luận giải).
- Web: khối **Tóm tắt dễ hiểu** ngay dưới bàn lá số (năm theo ô Năm xem; tháng này + tuần này khi xem năm hiện tại), câu chữ dùng chung với bot qua `assets/ban-tin.js`. Test: `node tests/kiem-tra-ban-tin.js`.

## Đang phát triển

- Khung dữ liệu trích nguyên văn từ sách để bổ sung luận giải.

## Giới hạn

Nội dung chỉ phục vụ nghiên cứu Tử Vi truyền thống. Không dùng để xác minh giờ sinh thật hay dự báo chắc chắn sự kiện tương lai. Cách an sao và độ sáng có thể khác nhau giữa các trường phái.
