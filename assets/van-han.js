/* Đánh giá vận hạn và cách cục theo Tử Vi Nghiệm Lý Toàn Thư (Thiên Lương).
   Chỉ dùng các quy tắc sách nêu rõ (số trang theo bản Tủ sách Helen, ghi trong kiem-chung-AI.xlsx):
   - Đại vận (tr.133–139): Thiên thời = hành tam hợp cung đại vận so với hành tam hợp tuổi;
     Nhân hòa = chính tinh cung hạn cùng nhóm với Mệnh, tránh lục sát (nhất là Không Kiếp); Địa lợi = hành cung so với bản mệnh.
   - Tiểu hạn (tr.134–135): so Can năm xem với Can tuổi; năm xung, năm phá; so nạp âm.
   - Nguyệt hạn (tr.135): tháng Giêng luôn ở cung Dần, can tháng đổi theo can năm; xét như tiểu hạn;
     thêm sát tinh ở cung tháng (cùng quy tắc tránh lục sát của đại vận, tr.133).
   - Tổng kết: đại vận quyết phần chính, năm tăng giảm phần nhỏ (tr.134) → câu mẫu theo cặp mức (đại vận, năm).
   - Cách cục: vị trí Mệnh/Thân trong vòng Thái Tuế (tr.114–117, 136–139), Thiên La Địa Võng (tr.34), Tam Hóa liên châu (tr.202).
   Kết quả chỉ chia 3 mức: 2 Thuận, 1 Bình, 0 Khó (không dùng tỷ lệ %). */
(function (g) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var AS = isNode ? require('./an-sao.js') : g.AnSao;
  var CHI = AS.CHI, CAN = AS.CAN, dc = AS.dc;
  var MUC = ['Khó', 'Bình', 'Thuận'];
  var HANH_CAN = [null, 'Mộc', 'Mộc', 'Hỏa', 'Hỏa', 'Thổ', 'Thổ', 'Kim', 'Kim', 'Thủy', 'Thủy'];
  var HANH_TAM_HOP = ['Mộc', 'Thủy', 'Kim', 'Hỏa']; // theo chi % 4: Hợi Mão Mùi, Thân Tý Thìn, Tỵ Dậu Sửu, Dần Ngọ Tuất
  var SINH = { 'Mộc': 'Hỏa', 'Hỏa': 'Thổ', 'Thổ': 'Kim', 'Kim': 'Thủy', 'Thủy': 'Mộc' };
  var KHAC = { 'Mộc': 'Thổ', 'Thổ': 'Thủy', 'Thủy': 'Hỏa', 'Hỏa': 'Kim', 'Kim': 'Mộc' };
  var PHA = { 1: 10, 10: 1, 2: 5, 5: 2, 3: 12, 12: 3, 4: 7, 7: 4, 6: 9, 9: 6, 8: 11, 11: 8 }; // Tý-Dậu, Sửu-Thìn, Dần-Hợi, Mão-Ngọ, Tỵ-Thân, Mùi-Tuất
  var NHOM_A = ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng', 'Liêm Trinh', 'Thất Sát', 'Phá Quân', 'Tham Lang'];
  var NHOM_B = ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương', 'Cự Môn', 'Thái Dương'];
  var SAT = ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp'];
  // vòng Thái Tuế: độ lệch (chi cung − chi tuổi) mod 4 → nhóm tam hợp
  var VONG = [
    { ma: 'thai_tue', ten: 'Thái Tuế – Quan Phù – Bạch Hổ' }, { ma: 'thien_khong', ten: 'Thiếu Dương (Thiên Không) – Tử Phù – Phúc Đức' },
    { ma: 'tue_pha', ten: 'Tang Môn – Tuế Phá – Điếu Khách' }, { ma: 'long_duc', ten: 'Thiếu Âm – Long Đức – Trực Phù' }];

  /* quan hệ của "hạn" đối với "mình": dong | sinh_nhap (hạn sinh mình) | sinh_xuat (mình sinh hạn) | khac_nhap | khac_xuat */
  function quanHe(han, minh) {
    if (han === minh) return 'dong';
    if (SINH[han] === minh) return 'sinh_nhap';
    if (SINH[minh] === han) return 'sinh_xuat';
    if (KHAC[han] === minh) return 'khac_nhap';
    return 'khac_xuat';
  }
  var hanhTamHop = function (chi) { return HANH_TAM_HOP[chi % 4]; };
  var nhomVong = function (chi, chiTuoi) { return VONG[(((chi - chiTuoi) % 4) + 4) % 4]; };
  function cungChi(chart, chi) { return chart.houses[CHI[chi]]; }
  var ten = function (s) { return s.name; };
  function nhomSao(h) {
    var m = h.main.length ? h.main : [];
    if (!m.length) return null;
    return NHOM_A.indexOf(m[0]) >= 0 ? 'A' : NHOM_B.indexOf(m[0]) >= 0 ? 'B' : null;
  }
  function chinhTinh(chart, h) { // cung vô chính diệu mượn chính tinh cung đối diện
    if (h.main.length) return { h: h, muon: false };
    return { h: cungChi(chart, dc(h.id, 6)), muon: true };
  }
  var clamp = function (x) { return Math.max(0, Math.min(2, x)); };
  /* nghĩa đời thường của 12 cung (giống web) */
  var NGHIA = { 'Mệnh': 'bản thân', 'Phụ Mẫu': 'cha mẹ', 'Phúc Đức': 'phúc phần', 'Điền Trạch': 'nhà cửa', 'Quan Lộc': 'công việc', 'Nô Bộc': 'bạn bè',
    'Thiên Di': 'ra ngoài', 'Tật Ách': 'sức khỏe', 'Tài Bạch': 'tiền bạc', 'Tử Tức': 'con cái', 'Phu Thê': 'vợ chồng', 'Huynh Đệ': 'anh em' };
  function nghiaCung(p) { return NGHIA[p] || ''; }
  /* sát tinh trong cung: { sao: [...], nang: có Không/Kiếp hoặc ≥2 sát } */
  function satTrong(h) {
    var sat = h.stars.map(ten).filter(function (s) { return SAT.indexOf(s) >= 0; });
    var kk = sat.some(function (s) { return s === 'Địa Không' || s === 'Địa Kiếp'; });
    return { sao: sat, nang: kk || sat.length >= 2 };
  }

  /* Đại vận chứa tuổi mụ `tuoi` (null nếu chưa vào đại vận đầu) */
  function cungDaiVan(chart, tuoi) {
    for (var k in chart.houses) { var h = chart.houses[k]; if (tuoi >= h.daivan && tuoi < h.daivan + 10) return h; }
    return null;
  }
  function daiVan(chart, h) {
    var chiTuoi = chart.chi_nam, ly = [];
    var qh = quanHe(hanhTamHop(h.id), hanhTamHop(chiTuoi)), vong = nhomVong(h.id, chiTuoi);
    var coMa = h.stars.some(function (s) { return s.name === 'Thiên Mã'; });
    var tt = { dong: 2, khac_xuat: coMa ? 2 : 1, sinh_xuat: 1, sinh_nhap: 0, khac_nhap: 0 }[qh];
    ly.push({ ma: 'thien_thoi_' + qh, vong: vong.ten });
    if (qh === 'khac_xuat' && coMa) ly.push({ ma: 'co_ma' });
    var muc = tt;
    // Nhân hòa
    var m = chinhTinh(chart, cungChi(chart, chart.menh)), d = chinhTinh(chart, h);
    var nm = nhomSao(m.h), nd = nhomSao(d.h);
    if (nm && nd && nm === nd) { muc += 1; ly.push({ ma: 'nhan_hoa', sao: d.h.main.slice(0, 2).join(', ') }); }
    else if (nm && nd) ly.push({ ma: 'khac_nhom', sao: d.h.main.slice(0, 2).join(', ') });
    var st = satTrong(h);
    if (st.nang) { muc -= 1; ly.push({ ma: 'sat', sao: st.sao.join(', ') }); }
    // Địa lợi (chỉ ghi chú)
    var hanhCung = AS.HANH_CUNG[h.id], hanhMenh = AS.napAm(chart.can_nam, chart.chi_nam).hanh, ql = quanHe(hanhCung, hanhMenh);
    if (ql === 'dong' || ql === 'sinh_nhap') ly.push({ ma: 'dia_loi', hanh: hanhCung, menh: hanhMenh });
    muc = clamp(muc);
    return { cung: h.palace, chi: h.chi, id: h.id, tu: h.daivan, den: h.daivan + 9, muc: muc, nhan: MUC[muc], quan_he: qh, vong: vong.ma, ly_do: ly };
  }
  /* Tất cả đại vận trong đời, theo thứ tự tuổi */
  function cacDaiVan(chart) {
    return Object.keys(chart.houses).map(function (k) { return chart.houses[k]; })
      .sort(function (a, b) { return a.daivan - b.daivan; }).map(function (h) { return daiVan(chart, h); });
  }

  /* So can + chi của một thời hạn (năm hoặc tháng) với tuổi */
  function soCan(canHan, chart) {
    var qh = quanHe(HANH_CAN[canHan], HANH_CAN[chart.can_nam]);
    return { qh: qh, muc: { sinh_nhap: 2, khac_xuat: 1, dong: 1, sinh_xuat: 0, khac_nhap: 0 }[qh] };
  }
  /* lý do so can, kèm tên can + hành để câu chữ ghi rõ (kh = 'năm' | 'tháng') */
  function lyCan(c, kh, canHan, chart) {
    return { ma: 'can_' + c.qh, kh: kh, can_han: CAN[canHan], hanh_han: HANH_CAN[canHan], can_tuoi: CAN[chart.can_nam], hanh_tuoi: HANH_CAN[chart.can_nam] };
  }
  function tieuHan(chart, lunarYear) {
    var canX = (lunarYear + 6) % 10 + 1, chiX = (lunarYear + 8) % 12 + 1, ly = [];
    var c = soCan(canX, chart);
    ly.push(lyCan(c, 'năm', canX, chart));
    var xung = dc(chiX, 6) === chart.chi_nam, pha = PHA[chiX] === chart.chi_nam;
    if (xung && c.qh === 'khac_nhap') ly.push({ ma: 'thien_khac_dia_xung' });
    else if (xung) ly.push({ ma: 'xung' });
    if (pha) ly.push({ ma: 'pha' });
    var na = AS.napAm(chart.can_nam, chart.chi_nam), nx = AS.napAm(canX, chiX), qn = quanHe(nx.hanh, na.hanh);
    if (qn === 'sinh_xuat' || qn === 'khac_nhap') ly.push({ ma: 'nap_am_xau', a: na.ten, b: nx.ten, qh: qn });
    else if (qn === 'sinh_nhap' || qn === 'dong') ly.push({ ma: 'nap_am_tot', a: na.ten, b: nx.ten, qh: qn });
    var tuoi = lunarYear - chart.lunar_year + 1, th = null;
    for (var k in chart.houses) if (chart.houses[k].tieuhan === CHI[chiX]) th = chart.houses[k];
    return { nam: CAN[canX] + ' ' + CHI[chiX], can: canX, chi: chiX, tuoi_mu: tuoi, muc: c.muc, nhan: MUC[c.muc], ly_do: ly,
      cung: th ? th.palace : '', cung_chi: th ? th.chi : '', dai_van: (function () { var h = cungDaiVan(chart, tuoi); return h ? daiVan(chart, h) : null; })() };
  }
  /* Tháng âm `thang` (1–12) của năm âm lunarYear: tháng Giêng luôn ở Dần (tr.135) */
  function thang(chart, lunarYear, t) {
    var canX = (lunarYear + 6) % 10 + 1, canGieng = (canX * 2 + 1) % 10 || 10;
    var can = ((canGieng + t - 2) % 10) + 1, chi = dc(3, t - 1), h = cungChi(chart, chi), c = soCan(can, chart);
    var ly = [lyCan(c, 'tháng', can, chart)], muc = c.muc, st = satTrong(h);
    if (st.nang) { muc -= 1; ly.push({ ma: 'sat_thang', sao: st.sao.join(', ') }); }
    else if (st.sao.length) ly.push({ ma: 'sat_thang_nhe', sao: st.sao.join(', ') });
    else ly.push({ ma: 'thang_khong_sat' });
    muc = clamp(muc);
    return { thang: t, can_chi: CAN[can] + ' ' + CHI[chi], chi: chi, cung: h.palace, muc: muc, nhan: MUC[muc], ly_do: ly,
      sao: h.main.slice(), sat: st.sao };
  }
  function cacThang(chart, lunarYear) { var a = []; for (var t = 1; t <= 12; t++) a.push(thang(chart, lunarYear, t)); return a; }

  /* Câu tổng kết theo cặp mức (đại vận, năm); chưa vào đại vận → xem năm là chính */
  function tongKet(dv, th) { return { ma: dv ? 'tong_' + dv.muc + '_' + th.muc : 'tong_chua_dv' }; }

  /* Cách cục */
  function cachCuc(chart) {
    var out = [], chiTuoi = chart.chi_nam;
    var hm = cungChi(chart, chart.menh), ht = cungChi(chart, chart.than);
    var vm = nhomVong(hm.id, chiTuoi), vt = nhomVong(ht.id, chiTuoi);
    out.push({ ma: 'vong_menh_' + vm.ma, nhom: vm.ten });
    if (ht.id !== hm.id && vt.ma !== vm.ma) out.push({ ma: 'vong_than_' + vt.ma, nhom: vt.ten });
    [hm, ht].forEach(function (h, i) {
      if (i === 1 && h.id === hm.id) return;
      if ((h.chi === 'Thìn' || h.chi === 'Tuất') && h.stars.some(function (s) { return s.name === 'Đà La'; }))
        out.push({ ma: 'la_vong', noi: i ? 'Thân' : 'Mệnh', chi: h.chi, nhom_a: nhomSao(h) === 'A' });
    });
    var HOA3 = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'];
    var hoaO = function (h) { return h.stars.map(ten).filter(function (s) { return HOA3.indexOf(s) >= 0; }); };
    var dem = function (list) { var s = {}; list.forEach(function (h) { hoaO(h).forEach(function (x) { s[x] = 1; }); }); return Object.keys(s).length === 3 && list.every(function (h) { return hoaO(h).length; }); };
    var phu = cungChi(chart, dc(hm.id, 1)), huynh = cungChi(chart, dc(hm.id, -1));
    if (dem([phu, hm, huynh])) out.push({ ma: 'lien_chau' });
    else if (dem([hm, cungChi(chart, dc(hm.id, 4)), cungChi(chart, dc(hm.id, 8))])) out.push({ ma: 'tam_hoa_menh' });
    return out;
  }

  /* Ghép lời từ kho (data/luan-giai/van-han.json) — xưng anh/chị theo lá số */
  function loi(kho, x, chart) {
    var t = (kho && kho.cau && kho.cau[x.ma]) || '';
    var xh = chart.gender === 'Nữ' ? 'chị' : 'anh';
    return t.replace(/\{(\w+)\}/g, function (_, k) {
      if (k === 'xh') return xh;
      if (k === 'Xh') return xh.charAt(0).toUpperCase() + xh.slice(1);
      return x[k] != null ? x[k] : '';
    });
  }

  var api = { quanHe: quanHe, daiVan: daiVan, cacDaiVan: cacDaiVan, cungDaiVan: cungDaiVan, tieuHan: tieuHan, thang: thang, cacThang: cacThang,
    cachCuc: cachCuc, loi: loi, tongKet: tongKet, nghiaCung: nghiaCung, satTrong: satTrong, MUC: MUC, HANH_CAN: HANH_CAN, nhomVong: nhomVong };
  if (isNode) module.exports = api; else g.VanHan = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
