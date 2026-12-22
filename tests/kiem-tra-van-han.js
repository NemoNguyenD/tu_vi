// Kiểm tra vận hạn và cách cục theo Tử Vi Nghiệm Lý: node tests/kiem-tra-van-han.js
const AS = require('../assets/an-sao.js'), VH = require('../assets/van-han.js'), SL = require('../assets/sao-luu.js');
const kho = require('../data/luan-giai/van-han.json');
let pass = 0, fail = 0; const t = (ok, msg) => { ok ? pass++ : (fail++, console.log('LỖI:', msg)); };

// 1. Bảng sinh khắc (hạn đối với mình)
t(VH.quanHe('Kim', 'Thủy') === 'sinh_nhap', 'Kim sinh Thủy = sinh nhập');
t(VH.quanHe('Mộc', 'Thủy') === 'sinh_xuat', 'Thủy sinh Mộc = sinh xuất');
t(VH.quanHe('Thổ', 'Thủy') === 'khac_nhap', 'Thổ khắc Thủy = khắc nhập');
t(VH.quanHe('Hỏa', 'Thủy') === 'khac_xuat', 'Thủy khắc Hỏa = khắc xuất');
t(VH.quanHe('Hỏa', 'Hỏa') === 'dong', 'đồng hành');

// 2. Can tháng Giêng theo ví dụ sách (tr.135): Đinh Tỵ → Nhâm Dần, Mậu Ngọ → Giáp Dần, Kỷ Mùi → Bính Dần
const c0 = AS.lapLaSo({ d: 21, m: 1, y: 1970, h: 16, mi: 0, nam: true });
[[1977, 'Nhâm Dần'], [1978, 'Giáp Dần'], [1979, 'Bính Dần']].forEach(([y, cc]) => t(VH.thang(c0, y, 1).can_chi === cc, 'can tháng Giêng năm ' + y));
t(VH.thang(c0, 1977, 12).can_chi === 'Quý Sửu', 'tháng Chạp Đinh Tỵ = Quý Sửu');
t(VH.cacThang(c0, 2026).every((x, i) => x.chi === AS.dc(3, i)), 'tháng k ở cung Dần + k − 1');

// 3. Ví dụ sách tr.135: tuổi Nhâm Tý gặp năm Mậu Ngọ: can khắc nhập + xung (thiên khắc địa xung), nạp âm Mộc sinh Hỏa → Khó
const nhamTy = AS.lapLaSo({ d: 15, m: 6, y: 1972, h: 8, mi: 0, nam: true });
t(nhamTy.thien_ban.nam === 'Nhâm Tý', 'lá số tuổi Nhâm Tý');
const th = VH.tieuHan(nhamTy, 2038);
t(th.nam === 'Mậu Ngọ' && th.nhan === 'Khó', 'Nhâm Tý gặp Mậu Ngọ = Khó');
t(th.ly_do.some(x => x.ma === 'thien_khac_dia_xung') && th.ly_do.some(x => x.ma === 'nap_am_xau'), 'thiên khắc địa xung + nạp âm xấu');

// 4. Ví dụ sách tr.138–139: tuổi Ất Sửu, 30/10 âm, giờ Mão, Mệnh Liêm Trinh ở Thân, Thân ở Dần
const atSuu = AS.lapLaSo({ am: true, d: 30, m: 10, y: 1925, h: 6, mi: 0, nam: true });
const M = atSuu.houses[AS.CHI[atSuu.menh]];
t(atSuu.thien_ban.nam === 'Ất Sửu' && M.chi === 'Thân' && M.main.includes('Liêm Trinh') && AS.CHI[atSuu.than] === 'Dần', 'lá số Ất Sửu khớp mô tả sách');
const dv = VH.cacDaiVan(atSuu), theoTuoi = tu => dv.find(d => d.tu === tu);
t(theoTuoi(22).vong === 'thien_khong', '22 tuổi gặp Thiên Không');
t(theoTuoi(32).vong === 'thai_tue' && theoTuoi(32).nhan === 'Thuận', '32 tuổi vào tam hợp Thái Tuế, Thuận');
t(theoTuoi(42).quan_he === 'sinh_xuat' && theoTuoi(42).ly_do.some(x => x.ma === 'nhan_hoa'), '42 tuổi sinh xuất nhưng được nhân hòa');
t(theoTuoi(52).chi === 'Mão' && theoTuoi(52).quan_he === 'khac_xuat', '52 tuổi Cự Cơ ở Mão, khắc xuất');
const cc = VH.cachCuc(atSuu).map(x => x.ma);
t(cc.includes('vong_menh_long_duc') && cc.includes('vong_than_thien_khong'), 'Mệnh chỗ Long Đức, Thân thế Thiên Không');

// 5. Nguyệt hạn trong sao-luu khớp van-han
t(SL.hanNgay(c0, 18, 2, 2026).nguyet_han.chi === 'Dần', 'nguyệt hạn tháng Giêng 2026 ở Dần');

// 6. Ngẫu nhiên: mọi mã lý do đều có câu, không sót chỗ thay, xưng hô đúng; cách cục hiện được
let seed = 7; const rnd = n => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) % n; };
const thay = {};
for (let i = 0; i < 3000; i++) {
  const nam = rnd(2) === 0, c = AS.lapLaSo({ d: 1 + rnd(28), m: 1 + rnd(12), y: 1930 + rnd(90), h: rnd(24), mi: 0, nam });
  const ds = VH.cacDaiVan(c);
  t(ds.length === 12 && ds.every(d => [0, 1, 2].includes(d.muc)), 'đủ 12 đại vận, mức hợp lệ');
  const y = c.lunar_year + 10 + rnd(70), th2 = VH.tieuHan(c, y);
  const all = ds.flatMap(d => d.ly_do).concat(th2.ly_do, VH.cacThang(c, y).flatMap(x => x.ly_do), VH.cachCuc(c), [VH.tongKet(th2.dai_van, th2), VH.tongKet(null, th2)]);
  // M1: câu so can ghi rõ tên can + hành; M4: mỗi tháng có đúng 1 dòng về sát tinh
  const cn = th2.ly_do[0];
  t(/^can_/.test(cn.ma) && /can năm \S+/i.test(VH.loi(kho, cn, c)) && VH.loi(kho, cn, c).includes(cn.can_han) && VH.loi(kho, cn, c).includes(cn.can_tuoi), 'câu can ghi rõ tên can: ' + VH.loi(kho, cn, c));
  VH.cacThang(c, y).forEach(x => t(x.ly_do.filter(l => /^(sat_thang|sat_thang_nhe|thang_khong_sat)$/.test(l.ma)).length === 1 && x.ly_do[0].kh === 'tháng', 'tháng ' + x.thang + ' có 1 dòng sát tinh'));
  all.forEach(x => {
    thay[x.ma] = 1;
    const s = VH.loi(kho, x, c);
    if (!s) t(false, 'thiếu câu cho mã ' + x.ma);
    else if (/[{}]/.test(s)) t(false, 'sót chỗ thay: ' + s);
    else if ((nam ? /(^|[^\p{L}])chị(?!\p{L})/u : /(^|[^\p{L}])anh(?!\p{L})/u).test(s)) t(false, 'sai xưng hô: ' + s);
    else pass++;
  });
}
['la_vong', 'lien_chau', 'tam_hoa_menh', 'thien_khac_dia_xung', 'pha', 'co_ma', 'sat', 'dia_loi'].forEach(m => t(thay[m], 'mã ' + m + ' xuất hiện trên lá số ngẫu nhiên'));
Object.keys(kho.cau).filter(k => k !== 'tieu_han_phu').forEach(k => t(thay[k], 'câu ' + k + ' có lúc được dùng'));
console.log(`KẾT QUẢ VẬN HẠN: ${pass} đạt, ${fail} lỗi`);
process.exitCode = fail ? 1 : 0;
