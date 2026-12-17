// Kiểm tra toàn bộ: node tests/kiem-tra.js
const fs = require('fs'), path = require('path');
const AL = require('../assets/am-lich.js'), AS = require('../assets/an-sao.js'), SL = require('../assets/sao-luu.js');
let pass = 0, fail = 0; const log = (ok, msg) => { ok ? pass++ : (fail++, console.log('LỖI:', msg)); };

// 1. An sao khớp 13 lá số mẫu repo tuvi-12-gio
const mau = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/laso-19012001.json'), 'utf8'));
const HOURS = [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23];
mau.forEach((m, i) => {
  const r = AS.lapLaSo({ d: 19, m: 1, y: 2001, h: HOURS[i], mi: 30, nam: true });
  ['menh', 'than', 'than_palace', 'cuc_no', 'tuvan', 'can_menh', 'birth_day', 'tuan', 'triet', 'tuhua', 'tuhua_alternative'].forEach(k =>
    log(JSON.stringify(r[k]) === JSON.stringify(m[k]), `${m.hour} ${k}`));
  log(r.cuc_name.toLowerCase() === m.cuc_name.toLowerCase(), `${m.hour} cuc_name`);
  Object.keys(m.houses).forEach(chi => ['palace', 'daivan', 'is_than', 'tuan', 'triet', 'main', 'hoa', 'stars'].forEach(k =>
    log(JSON.stringify(r.houses[chi][k]) === JSON.stringify(m.houses[chi][k]), `${m.hour} ${chi} ${k}`)));
});
const p1 = pass; console.log(`1. Lá số mẫu: ${pass} mục khớp, ${fail} lệch`);

// 2. Âm lịch khớp tuvi.vn + đổi qua lại 1900–2100
const tv = JSON.parse(fs.readFileSync(path.join(__dirname, 'mau-tuvivn.json'), 'utf8'));
tv.du_lieu.forEach(x => { const l = AL.solar2lunar(...x.duong); log(l.d === x.am[0] && l.m === x.am[1] && l.y === x.am[2], `âm lịch ${x.duong.join('/')}`); });
for (let y = 1900; y <= 2100; y++) for (let m = 1; m <= 12; m++) for (const d of [1, 15, 28]) {
  const l = AL.solar2lunar(d, m, y), s = AL.lunar2solar(l.d, l.m, l.y, l.leap);
  log(s && s.d === d && s.m === m && s.y === y, `đổi qua lại ${d}/${m}/${y}`);
}
console.log(`2. Âm lịch: ${tv.du_lieu.length} ngày so tuvi.vn + 7236 ngày đổi qua lại; tổng khớp tới giờ ${pass}, lệch ${fail}`);

// 3. Nguyệt hạn khớp tuvi.vn
tv.nguyet_han_2026.du_lieu.forEach(x => {
  const c = AS.lapLaSo({ d: x.duong[0], m: x.duong[1], y: x.duong[2], h: x.gio, mi: 0, nam: x.nam });
  log(SL.hanNgay(c, 18, 2, 2026, x.gio).nguyet_han.chi === x.thang_gieng, `nguyệt hạn ${x.duong.join('/')}`);
});

// 4. Bất biến: 14 chính tinh, 109 sao, 1 Mệnh, 1 Thân trên nhiều lá số
for (let y = 1930; y <= 2040; y += 7) for (let m = 1; m <= 12; m++) for (const h of [0, 6, 13, 23]) for (const nam of [true, false]) {
  const r = AS.lapLaSo({ d: (y * m) % 28 + 1, m, y, h, mi: 0, nam }), H = Object.values(r.houses);
  log(H.reduce((a, x) => a + x.main.length, 0) === 14 && H.reduce((a, x) => a + x.stars.length, 0) === 109 &&
    H.filter(x => x.palace === 'Mệnh').length === 1 && H.filter(x => x.is_than).length === 1, `bất biến ${y}-${m} ${h}h`);
}

// 5. Thiên bàn + bàn đầy đủ: đối chiếu ảnh lá số tuvi.vn (nữ 24/07/2001 16:12, năm xem 2027) — các mục không phụ thuộc trường phái
{
  const c = AS.lapLaSo({ d: 24, m: 7, y: 2001, h: 16, mi: 12, nam: false }), tb = c.thien_ban;
  log(tb.nam === 'Tân Tỵ' && tb.thang === 'Ất Mùi' && tb.ngay === 'Mậu Tý' && tb.gio === 'Canh Thân', 'can chi năm/tháng/ngày/giờ');
  log(tb.am_duong === 'Âm Nữ' && tb.ban_menh === 'Bạch Lạp Kim' && c.cuc_name === 'Mộc tam cục' && tb.sinh_khac === 'Mệnh Kim khắc Cục Mộc', 'âm dương, bản mệnh, cục, sinh khắc');
  const canCung = { 'Tỵ': 'Quý -Hỏa', 'Ngọ': 'Giáp +Hỏa', 'Mùi': 'Ất -Thổ', 'Thân': 'Bính +Kim', 'Dậu': 'Đinh -Kim', 'Tuất': 'Mậu +Thổ', 'Hợi': 'Kỷ -Thủy', 'Tý': 'Canh +Thủy', 'Sửu': 'Tân -Thổ', 'Dần': 'Canh +Mộc', 'Mão': 'Tân -Mộc', 'Thìn': 'Nhâm +Thổ' };
  Object.keys(canCung).forEach(k => log(c.houses[k].can + ' ' + c.houses[k].hanh === canCung[k], 'can/hành cung ' + k));
  const n = SL.hanNam(c, 2027);
  log(n.nam_xem === 'Đinh Mùi' && n.tuoi_mu === 27 && AS.CHI[n.thang_gieng] === 'Thân', 'năm xem, tuổi, tháng Giêng tại Thân');
  const luu = { 'L.Thái Tuế': 'Mùi', 'L.Tang Môn': 'Dậu', 'L.Bạch Hổ': 'Mão', 'L.Lộc Tồn': 'Ngọ', 'L.Kình Dương': 'Mùi', 'L.Thiên Mã': 'Tỵ', 'L.Thiên Khốc': 'Hợi', 'L.Thiên Hư': 'Sửu' };
  n.sao_luu.forEach(x => { const k = x.name.replace(/ \(.*\)$/, ''); if (luu[k]) log(AS.CHI[x.pos] === luu[k], 'sao lưu ' + k); });
  const hoa = { 'L.Hóa Lộc': 'Tý', 'L.Hóa Quyền': 'Tý', 'L.Hóa Khoa': 'Thìn', 'L.Hóa Kỵ': 'Dần' };
  n.sao_luu.forEach(x => { const k = x.name.replace(/ \(.*\)$/, ''); if (hoa[k]) log(AS.CHI[x.pos] === hoa[k], 'lưu Tứ Hóa ' + k); });
  console.log('5. Thiên bàn/bàn đầy đủ so ảnh tuvi.vn: xong');
}
console.log(`KẾT QUẢ: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
