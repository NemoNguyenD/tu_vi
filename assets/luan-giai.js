/* Ghép luận giải từ kho văn mẫu (data/luan-giai/van-mau.json) theo lá số.
   Không sinh câu mới: chỉ chọn các mục có điều kiện khớp với lá số rồi sắp xếp. */
(function (g) {
  'use strict';
  var THU_TU = ['Mệnh', 'Tài Bạch', 'Quan Lộc', 'Phu Thê', 'Phúc Đức', 'Thiên Di', 'Phụ Mẫu', 'Huynh Đệ', 'Tử Tức', 'Điền Trạch', 'Nô Bộc', 'Tật Ách'];
  var CHU_DE = ['Công việc và sự nghiệp', 'Tiền bạc và tài chính', 'Tình cảm và hôn nhân', 'Sức khỏe', 'Bản thân và gia đình', 'Quan hệ xã hội'];

  function cungCua(chart, palace) {
    for (var k in chart.houses) if (chart.houses[k].palace === palace) return chart.houses[k];
    return null;
  }
  /* Điều kiện: sao (tất cả phải có trong cung), cung (tên cung), chi (địa chi), do_sang (độ sáng của sao đầu tiên),
     vcd (cung vô chính diệu), gioi_tinh ('Nam'/'Nữ') */
  function khop(dk, h, chart) {
    var ten = h.stars.map(function (s) { return s.name; });
    if (dk.sao && dk.sao.some(function (s) { return ten.indexOf(s) < 0; })) return false;
    if (dk.chi && dk.chi.length && dk.chi.indexOf(h.chi) < 0) return false;
    if (dk.vcd === true && h.main.length) return false;
    if (dk.gioi_tinh && dk.gioi_tinh !== chart.gender) return false;
    if (dk.do_sang && dk.do_sang.length && dk.sao && dk.sao.length) {
      var s = h.stars.filter(function (x) { return x.name === dk.sao[0]; })[0];
      if (!s || dk.do_sang.indexOf(s.brightness) < 0) return false;
    }
    return true;
  }
  /* kho: {muc:[...]}; nhap: true để hiện cả mục chưa duyệt */
  function ghep(chart, kho, nhap) {
    var muc = (kho && kho.muc || []).filter(function (m) { return m.duyet || nhap; });
    var phan1 = THU_TU.map(function (palace) {
      var h = cungCua(chart, palace), list = [];
      if (h) muc.forEach(function (m) {
        var cung = m.dieu_kien.cung || [];
        if (cung.length && cung.indexOf(palace) < 0) return;
        if (!cung.length && !(m.chu_de || []).length) return;
        if (cung.length && khop(m.dieu_kien, h, chart)) list.push(m);
      });
      // cung vô chính diệu có mục "mượn đối cung": xét thêm chính tinh ở cung đối diện (sách nêu ở mục Tử Tức)
      if (h && list.some(function (m) { return m.muon_doi_cung; })) {
        var doi = null, idDoi = ((h.id + 5) % 12) + 1;
        for (var k in chart.houses) if (chart.houses[k].id === idDoi) doi = chart.houses[k];
        if (doi && doi.main.length) muc.forEach(function (m) {
          var dk = m.dieu_kien;
          if ((dk.cung || []).indexOf(palace) < 0 || dk.vcd || (dk.chi && dk.chi.length) || !(dk.sao || []).length) return;
          if (dk.sao.every(function (s) { return doi.main.indexOf(s) >= 0; })) list.push(Object.assign({}, m, { muon: 'Mượn sao đối cung ' + doi.palace + ' (' + doi.chi + ')', uu_tien: (m.uu_tien || 0) - 1 }));
        });
      }
      list.sort(function (a, b) { return (b.uu_tien || 0) - (a.uu_tien || 0); });
      // câu theo can năm sinh: chỉ giữ câu ứng với can của lá số
      var can = chart.thien_ban ? chart.thien_ban.nam.split(' ')[0] : '';
      list = list.map(function (m) {
        if (!m.theo_can || !m.theo_can.length) return m;
        var hit = m.theo_can.filter(function (t) { return t.can.indexOf(can) >= 0; }).map(function (t) { return t.van; });
        return Object.assign({}, m, { van_can: hit.length ? hit.join(' ') : 'Sách không nêu riêng cho người sinh năm ' + can + ' ở vị trí này.' });
      });
      return { cung: palace, chi: h ? h.chi : '', muc: list };
    });
    var daDung = {};
    phan1.forEach(function (p) { p.muc.forEach(function (m) { daDung[m.id] = 1; }); });
    var phan2 = CHU_DE.map(function (cd) {
      return { chu_de: cd, muc: muc.filter(function (m) { return (m.chu_de || []).indexOf(cd) >= 0 && (!(m.dieu_kien.cung || []).length || daDung[m.id]); }) };
    });
    return { phan1: phan1, phan2: phan2, so_muc: muc.length };
  }

  var api = { ghep: ghep, THU_TU: THU_TU, CHU_DE: CHU_DE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.LuanGiai = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
