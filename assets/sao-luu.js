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
  function gioChi(h) { return Math.floor((h + 1) / 2) % 12 + 1; }

  /* chart: kết quả AnSao.lapLaSo; d,m,y: ngày dương cần xem; namSinhAm: năm âm của lá số; gioSinh: giờ (0-23) */
  function hanNgay(chart, d, m, y, gioSinh) {
    var l = AL.solar2lunar(d, m, y, 7);
    var canX = (l.y + 6) % 10 + 1, chiX = (l.y + 8) % 12 + 1;
    var namSinhAm = +chart.lunar.match(/\/(\d{4}) \(/)[1];
    var tuoi = l.y - namSinhAm + 1; // tuổi mụ
    var daiHan = null, tieuHan = null;
    Object.keys(chart.houses).forEach(function (k) {
      var h = chart.houses[k];
      if (tuoi >= h.daivan && tuoi < h.daivan + 10) daiHan = h.id;
      if (h.tieuhan === CHI[chiX]) tieuHan = h.id;
    });
    var thangGieng = dc(tieuHan, -(chart.lunar_month - 1), gioChi(gioSinh) - 1);
    var thangHan = l.leap && l.d > 15 ? (l.m % 12) + 1 : l.m;
    var nguyetHan = dc(thangGieng, thangHan - 1), luuNhat = dc(nguyetHan, l.d - 1);
    var locTon = AS.CAN_LOCTON[canX];
    var luu = [
      ['L.Thái Tuế', chiX], ['L.Tang Môn', dc(chiX, 2)], ['L.Bạch Hổ', dc(chiX, 8)],
      ['L.Lộc Tồn', locTon], ['L.Kình Dương', dc(locTon, 1)], ['L.Đà La', dc(locTon, -1)],
      ['L.Thiên Mã', AS.timThienMa(chiX)], ['L.Thiên Khốc', dc(7, -chiX + 1)], ['L.Thiên Hư', dc(7, chiX - 1)]
    ];
    var hoa = canX === 7 ? [5, 4, 8, 3] : AS.TU_HOA[canX];
    hoa.forEach(function (sid, i) { var pos = findStar(chart, STAR_NAME[sid]); if (pos) luu.push(['L.Hóa ' + HOA[i] + ' (' + STAR_NAME[sid] + ')', pos]); });
    var cung = function (id) { return id ? { id: id, chi: CHI[id], palace: chart.houses[CHI[id]].palace } : null; };
    return {
      ngay_duong: d + '/' + m + '/' + y,
      ngay_am: l.d + '/' + l.m + (l.leap ? ' nhuận' : '') + '/' + l.y,
      nam_xem: CAN[canX] + ' ' + CHI[chiX], tuoi_mu: tuoi, thang_han: thangHan, am: l,
      dai_han: cung(daiHan), tieu_han: cung(tieuHan), nguyet_han: cung(nguyetHan), luu_nhat: cung(luuNhat),
      sao_luu: luu.map(function (x) { return { name: x[0], cung: cung(x[1]) }; })
    };
  }

  var api = { hanNgay: hanNgay };
  if (isNode) module.exports = api; else g.SaoLuu = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
