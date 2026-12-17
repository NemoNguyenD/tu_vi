/* Hạn và sao lưu theo ngày xem — dùng cho bản tin/bot.
   Áp lại đúng công thức an sao gốc (lasotuvi) với Can/Chi của năm xem:
   Lưu Thái Tuế, Lưu Tang Môn, Lưu Bạch Hổ (vòng Thái Tuế), Lưu Lộc Tồn, Lưu Kình Dương, Lưu Đà La,
   Lưu Thiên Mã, Lưu Thiên Khốc, Lưu Thiên Hư, Lưu Tứ Hóa (theo bảng Tứ Hóa cách A).
   Tiểu hạn theo lasotuvi. Nguyệt hạn: từ cung tiểu hạn năm xem đếm nghịch đến tháng sinh, rồi đếm thuận
   đến giờ sinh được tháng Giêng; đếm thuận theo tháng âm (khớp tuvi.vn 4/4 lá số, tracuutuvi 1/1);
   tháng nhuận: 15 ngày đầu tính như tháng trước (cùng số), từ ngày 16 tính như tháng sau (đã chốt với người dùng).
   Lưu nhật: từ cung nguyệt hạn là mùng 1, đếm thuận đến ngày âm. (Quy ước, chưa có nguồn đối chiếu.) */
(function (g) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var AL = isNode ? require('./am-lich.js') : g.AmLich;
  var AS = isNode ? require('./an-sao.js') : g.AnSao;
  var dc = AS.dc, CHI = AS.CHI, CAN = AS.CAN;
  var HOA = ['Lộc', 'Quyền', 'Khoa', 'Kỵ'];
  var STAR_NAME = { 1: 'Tử Vi', 2: 'Liêm Trinh', 3: 'Thiên Đồng', 4: 'Vũ Khúc', 5: 'Thái Dương', 6: 'Thiên Cơ', 7: 'Thiên Phủ', 8: 'Thái Âm', 9: 'Tham Lang', 10: 'Cự Môn', 12: 'Thiên Lương', 14: 'Phá Quân', 57: 'Văn Xương', 58: 'Văn Khúc', 62: 'Hữu Bật' };

  function findStar(chart, name) {
    for (var c in chart.houses) if (chart.houses[c].stars.some(function (s) { return s.name === name; })) return chart.houses[c].id;
    return null;
  }

  /* Hạn cả năm âm lịch lunarYear: tuổi mụ, đại hạn, tiểu hạn, cung tháng Giêng, sao lưu năm.
     chart: kết quả AnSao.lapLaSo (đã có gio_chi, lunar_month, lunar_year). */
  function hanNam(chart, lunarYear) {
    var canX = (lunarYear + 6) % 10 + 1, chiX = (lunarYear + 8) % 12 + 1;
    var tuoi = lunarYear - chart.lunar_year + 1; // tuổi mụ
    var daiHan = null, tieuHan = null;
    Object.keys(chart.houses).forEach(function (k) {
      var h = chart.houses[k];
      if (tuoi >= h.daivan && tuoi < h.daivan + 10) daiHan = h.id;
      if (h.tieuhan === CHI[chiX]) tieuHan = h.id;
    });
    var thangGieng = dc(tieuHan, -(chart.lunar_month - 1), chart.gio_chi - 1);
    var locTon = AS.CAN_LOCTON[canX];
    var luu = [
      ['L.Thái Tuế', chiX, 'Thái Tuế'], ['L.Tang Môn', dc(chiX, 2), 'Tang Môn'], ['L.Bạch Hổ', dc(chiX, 8), 'Bạch Hổ'],
      ['L.Lộc Tồn', locTon, 'Lộc Tồn'], ['L.Kình Dương', dc(locTon, 1), 'Kình Dương'], ['L.Đà La', dc(locTon, -1), 'Đà La'],
      ['L.Thiên Mã', AS.timThienMa(chiX), 'Thiên Mã'], ['L.Thiên Khốc', dc(7, -chiX + 1), 'Thiên Khốc'], ['L.Thiên Hư', dc(7, chiX - 1), 'Thiên Hư']
    ];
    var hoa = canX === 7 ? [5, 4, 8, 3] : AS.TU_HOA[canX];
    hoa.forEach(function (sid, i) { var pos = findStar(chart, STAR_NAME[sid]); if (pos) luu.push(['L.Hóa ' + HOA[i] + ' (' + STAR_NAME[sid] + ')', pos, 'Hóa ' + HOA[i]]); });
    return {
      nam_xem: CAN[canX] + ' ' + CHI[chiX], can_x: canX, chi_x: chiX, tuoi_mu: tuoi, dai_han: daiHan, tieu_han: tieuHan, thang_gieng: thangGieng,
      sao_luu: luu.map(function (x) { return { name: x[0], pos: x[1], hanh: AS.NGU_HANH_SAO[x[2]] }; })
    };
  }

  /* Hạn tại một ngày dương d/m/y */
  function hanNgay(chart, d, m, y) {
    var l = AL.solar2lunar(d, m, y, 7), n = hanNam(chart, l.y);
    var thangHan = l.leap && l.d > 15 ? (l.m % 12) + 1 : l.m;
    var nguyetHan = dc(n.thang_gieng, thangHan - 1), luuNhat = dc(nguyetHan, l.d - 1);
    var cung = function (id) { return id ? { id: id, chi: CHI[id], palace: chart.houses[CHI[id]].palace } : null; };
    return {
      ngay_duong: d + '/' + m + '/' + y,
      ngay_am: l.d + '/' + l.m + (l.leap ? ' nhuận' : '') + '/' + l.y,
      nam_xem: n.nam_xem, tuoi_mu: n.tuoi_mu, thang_han: thangHan, am: l,
      dai_han: cung(n.dai_han), tieu_han: cung(n.tieu_han), nguyet_han: cung(nguyetHan), luu_nhat: cung(luuNhat),
      sao_luu: n.sao_luu.map(function (x) { return { name: x.name, cung: cung(x.pos) }; })
    };
  }

  var api = { hanNgay: hanNgay, hanNam: hanNam };
  if (isNode) module.exports = api; else g.SaoLuu = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
