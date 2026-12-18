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

// 3. Nguyệt hạn theo Tử Vi Nghiệm Lý (tr.135): tháng Giêng luôn ở Dần, tháng k ở Dần + k − 1 (bỏ cách đếm theo tuvi.vn từ 18/12/2026)
tv.nguyet_han_2026.du_lieu.forEach(x => {
  const c = AS.lapLaSo({ d: x.duong[0], m: x.duong[1], y: x.duong[2], h: x.gio, mi: 0, nam: x.nam });
  log(SL.hanNgay(c, 18, 2, 2026, x.gio).nguyet_han.chi === 'Dần', `nguyệt hạn tháng Giêng tại Dần ${x.duong.join('/')}`);
  log(SL.hanNgay(c, 18, 6, 2026, x.gio).nguyet_han.chi === 'Ngọ', `nguyệt hạn tháng 5 âm tại Ngọ ${x.duong.join('/')}`);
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
  log(n.nam_xem === 'Đinh Mùi' && n.tuoi_mu === 27 && AS.CHI[n.thang_gieng] === 'Dần', 'năm xem, tuổi, tháng Giêng tại Dần');
  const luu = { 'L.Thái Tuế': 'Mùi', 'L.Tang Môn': 'Dậu', 'L.Bạch Hổ': 'Mão', 'L.Lộc Tồn': 'Ngọ', 'L.Kình Dương': 'Mùi', 'L.Thiên Mã': 'Tỵ', 'L.Thiên Khốc': 'Hợi', 'L.Thiên Hư': 'Sửu' };
  n.sao_luu.forEach(x => { const k = x.name.replace(/ \(.*\)$/, ''); if (luu[k]) log(AS.CHI[x.pos] === luu[k], 'sao lưu ' + k); });
  const hoa = { 'L.Hóa Lộc': 'Tý', 'L.Hóa Quyền': 'Tý', 'L.Hóa Khoa': 'Thìn', 'L.Hóa Kỵ': 'Dần' };
  n.sao_luu.forEach(x => { const k = x.name.replace(/ \(.*\)$/, ''); if (hoa[k]) log(AS.CHI[x.pos] === hoa[k], 'lưu Tứ Hóa ' + k); });
  console.log('5. Thiên bàn/bàn đầy đủ so ảnh tuvi.vn: xong');
}

// 6. Ghép luận giải từ kho văn mẫu
{
  const LG = require('../assets/luan-giai.js');
  const kho = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/luan-giai/van-mau.json'), 'utf8'));
  // kho gọn cho bot Apps Script phải cùng phiên bản (chạy node bot-gas/build.js sau khi đổi van-mau.json)
  const khoBot = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/luan-giai/van-mau-bot.json'), 'utf8'));
  log(khoBot.phien_ban === kho.phien_ban && khoBot.muc.length === kho.muc.filter(m => m.duyet).length, 'van-mau-bot.json khớp van-mau.json (chạy node bot-gas/build.js)');
  log(kho.muc.every(m => m.id && m.van_mau && m.dieu_kien && Array.isArray(m.trich)), 'kho văn mẫu đúng cấu trúc');
  const khoWeb = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/luan-giai/van-mau-web.json'), 'utf8'));
  log(khoWeb.phien_ban === kho.phien_ban && khoWeb.muc.length === kho.muc.filter(m => m.duyet).length && JSON.stringify(LG.ghep(AS.lapLaSo({ d: 24, m: 7, y: 2001, h: 16, mi: 12, nam: false }), khoWeb, false).phan1.map(p => p.muc.map(m => m.van))) === JSON.stringify(LG.ghep(AS.lapLaSo({ d: 24, m: 7, y: 2001, h: 16, mi: 12, nam: false }), kho, false).phan1.map(p => p.muc.map(m => m.van))), 'van-mau-web.json (bản gọn cho web) cho kết quả giống bản đầy đủ (chạy node bot-gas/build.js)');
  const hanh = AS.lapLaSo({ d: 24, m: 7, y: 2001, h: 16, mi: 12, nam: false });
  const r1 = LG.ghep(hanh, kho, true), r0 = LG.ghep(hanh, kho, false);
  log(r1.phan1[0].cung === 'Mệnh' && r1.phan1[0].muc.filter(m => m.id.startsWith('D1')).map(m => m.dieu_kien.sao[0]).join() === 'Thiên Phủ', 'Mệnh Thiên Phủ ghép đúng mục');
  log(r0.phan1.every(p => kho.muc.filter(m => m.duyet).length || p.muc.length === 0), 'bản chính ẩn mục chưa duyệt');
  const ty = AS.lapLaSo({ d: 19, m: 1, y: 2001, h: 0, mi: 30, nam: true });
  log(LG.ghep(ty, kho, true).phan1[0].muc.filter(m => m.id.startsWith('D1')).map(m => m.dieu_kien.sao[0]).sort().join() === 'Phá Quân,Tử Vi', 'Mệnh Tử Vi + Phá Quân: 2 mục');
  log(LG.ghep(ty, kho, true).phan1.length === 12 && LG.ghep(ty, kho, true).phan2.length === 6, 'đủ 12 cung + 6 chủ đề');
  // đợt 2: theo vị trí + can năm sinh
  const m2 = LG.ghep(ty, kho, true).phan1[0].muc.filter(m => m.id.startsWith('D2'));
  log(m2.length === 1 && m2.every(m => m.dieu_kien.chi.includes('Sửu')), 'Mệnh tại Sửu: chỉ hiện mục có câu khớp tuổi (Tử Vi)');
  log(/sinh năm Canh/.test(m2.find(m => m.dieu_kien.sao[0] === 'Tử Vi').van) && !m2.some(m => m.dieu_kien.sao[0] === 'Phá Quân'), 'chọn đúng câu theo can Canh, ẩn mục không có câu cho tuổi Canh');
  const h2 = LG.ghep(hanh, kho, true).phan1[0].muc.find(m => m.id.startsWith('D2'));
  log(h2 && h2.dieu_kien.chi.includes('Hợi') && /sinh năm Tân/.test(h2.van), 'Thiên Phủ tại Hợi, tuổi Tân');
  log(kho.muc.filter(m => m.id.startsWith('D2')).length === 97, 'đủ 97 mục đợt 2');
  // đợt 3: 11 cung còn lại + phần 2 theo chủ đề
  log(kho.muc.filter(m => m.id.startsWith('D3')).length === 149, 'đủ 149 mục đợt 3');
  const r3 = LG.ghep(hanh, kho, true);
  const pt = r3.phan1.find(p => p.cung === 'Phu Thê');
  log(pt.muc.some(m => m.id.startsWith('D3') && m.dieu_kien.sao[0] === 'Phá Quân') && pt.muc.some(m => m.dieu_kien.sao[0] === 'Liêm Trinh'), 'Phu Thê (Dậu: Phá Quân + Liêm Trinh) ghép đủ 2 sao');
  log(r3.phan2.find(p => p.chu_de === 'Tình cảm và hôn nhân').muc.length === pt.muc.filter(m => (m.chu_de || []).length).length, 'phần 2 lấy lại đúng các mục phần 1');
  log(r3.phan1.find(p => p.cung === 'Tài Bạch').muc.every(m => !/^D[123]/.test(m.id)), 'Tài Bạch vô chính diệu: không có mục chính tinh');
  // đợt 4: phụ tinh Mệnh + vô chính diệu
  log(kho.muc.filter(m => m.id.startsWith('D4')).length === 34, 'đủ 34 mục đợt 4');
  // đợt 5: phụ tinh 11 cung
  log(kho.muc.filter(m => m.id.startsWith('D5')).length === 104, 'đủ 104 mục đợt 5');
  // đợt 6: trích nhóm B
  const qb = kho.muc.flatMap(m => (m.trich || []).filter(q => q.nhom === 'B'));
  log(qb.filter(q => /Đại Toàn/.test(q.nguon)).length === 275, 'đợt 6: 275 câu Tử Vi Đại Toàn');
  log(qb.filter(q => /Vũ Tài Lục/.test(q.nguon)).length === 178, 'đợt 7: 178 câu Vũ Tài Lục');
  log(qb.filter(q => /Thực Hành/.test(q.nguon)).length === 89, 'đợt 8: 89 câu Tử Vi Thực Hành');
  log(qb.every(q => q.nguyen_van.split(' ').length <= 46 && /tr\.\d+/.test(q.nguon)), 'trích nhóm B ngắn, có số trang');
  const pm = LG.ghep(hanh, kho, true).phan1.find(p => p.cung === 'Phu Thê').muc.map(m => m.dieu_kien.sao[0]);
  const pmStars = Object.values(hanh.houses).find(x => x.palace === 'Phu Thê').stars.map(s => s.name);
  log(pm.filter(s => ['Tả Phù', 'Hữu Bật', 'Lộc Tồn', 'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt'].includes(s)).every(s => pmStars.includes(s)), 'phụ tinh Phu Thê chỉ hiện khi có sao');
  const mH = LG.ghep(hanh, kho, true).phan1[0].muc.map(m => m.dieu_kien.sao.join('+'));
  log(mH.includes('Thiên Mã'), 'Mệnh Hạnh có mục Thiên Mã');
  // tìm 1 lá số có Tử Tức vô chính diệu để thử mượn đối cung
  let ok = false;
  for (let d = 1; d <= 28 && !ok; d++) {
    const c = AS.lapLaSo({ d, m: 3, y: 1990, h: 10, mi: 0, nam: true }), tt = Object.values(c.houses).find(x => x.palace === 'Tử Tức');
    if (tt.main.length) continue;
    const doi = Object.values(c.houses).find(x => x.id === ((tt.id + 5) % 12) + 1);
    if (!doi.main.length) continue;
    const p = LG.ghep(c, kho, true).phan1.find(x => x.cung === 'Tử Tức');
    ok = p.muc.some(m => m.muc || m.muon) && p.muc.filter(m => m.muon).every(m => doi.main.includes(m.dieu_kien.sao[0]));
  }
  log(ok, 'Tử Tức vô chính diệu mượn sao đối cung');
}
console.log(`KẾT QUẢ: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
