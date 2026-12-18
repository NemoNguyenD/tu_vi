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
  /* ---------- văn viết lại (đợt R): van_chung luôn hiện + nhanh (câu có điều kiện, chỉ hiện khi khớp lá số) ----------
     nhanh[i] = { gap:[sao], pham_vi:'dong_cung'|'tam_phuong'|'xung', toi_thieu:1, khong_gap:bool, mien:{nhánh ngoại lệ}, do_sang:[...], chi:[...], gioi_tinh, van }
     can:[...] can năm sinh, chi_nam:[...] chi năm sinh, vcd: cung không chính tinh, tuan_triet:['tuan'|'triet'] cung bị Tuần/Triệt,
     gap_them:[...] các sao bắt buộc cùng cung, gap_them_mot:[...] ít nhất 1 sao cùng cung, do_sang_sao: xét độ sáng của sao khác trong cung.
     pham_vi 'tam_hop' = chỉ 2 cung tam hợp. Chỗ thay: {xh}/{Xh} anh|chị theo giới tính, {sao} sao gặp được, {noi} nơi gặp, {cung} tên cung, {chi} địa chi cung, {can} can năm sinh */
  function nhaTheoId(chart, id) { for (var k in chart.houses) if (chart.houses[k].id === id) return chart.houses[k]; return null; }
  function vung(chart, h, pv) {
    var ids = pv === 'dong_cung' ? [h.id] : pv === 'xung' ? [((h.id + 5) % 12) + 1] : pv === 'tam_hop' ? [((h.id + 3) % 12) + 1, ((h.id + 7) % 12) + 1]
      : [h.id, ((h.id + 3) % 12) + 1, ((h.id + 7) % 12) + 1, ((h.id + 5) % 12) + 1];
    return ids.map(function (i) { return nhaTheoId(chart, i); }).filter(Boolean);
  }
  function noiChu(h, pv, tatCaTaiCung) {
    if (pv === 'dong_cung' || tatCaTaiCung) return 'ngay tại cung ' + h.palace;
    if (pv === 'xung') return 'ở cung xung chiếu';
    if (pv === 'tam_hop') return 'ở hai cung tam hợp';
    return 'trong tam phương cung ' + h.palace;
  }
  function noiDanhSach(a) { return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' và ' + a[a.length - 1]; }
  function thayChu(t, x) {
    return t.replace(/\{(xh|Xh|sao|noi|cung|chi|can)\}/g, function (_, k) { return x[k] != null ? x[k] : ''; });
  }
  function xetNhanh(n, h, chart, saoChinh) {
    if (n.mien && xetNhanh(n.mien, h, chart, saoChinh)) return null; // mien: điều kiện ngoại lệ, khớp thì bỏ câu
    if (n.gioi_tinh && n.gioi_tinh !== chart.gender) return null;
    if (n.chi && n.chi.length && n.chi.indexOf(h.chi) < 0) return null;
    if (n.can && n.can.length && n.can.indexOf(canNam(chart)) < 0) return null;
    if (n.chi_nam && n.chi_nam.length && n.chi_nam.indexOf(chart.thien_ban ? chart.thien_ban.nam.split(' ')[1] : '') < 0) return null;
    if (n.vcd != null && n.vcd !== !h.main.length) return null;
    var coTai = function (x) { return h.stars.some(function (y) { return y.name === x; }); };
    if (n.gap_them && !n.gap_them.every(coTai)) return null;
    if (n.gap_them_mot && !n.gap_them_mot.some(coTai)) return null;
    if (n.tuan_triet && !n.tuan_triet.some(function (k) { return k === 'tuan' ? h.tuan : h.triet; })) return null;
    if (n.do_sang && n.do_sang.length) {
      var tenSao = n.do_sang_sao || saoChinh, s = h.stars.filter(function (x) { return x.name === tenSao; })[0];
      if (!s || n.do_sang.indexOf(s.brightness) < 0) return null;
    }
    var gap = [], tai = true;
    if (n.gap && n.gap.length) {
      var pv = n.pham_vi || 'tam_phuong';
      vung(chart, h, pv).forEach(function (c) {
        c.stars.forEach(function (x) { if (n.gap.indexOf(x.name) >= 0 && gap.indexOf(x.name) < 0) { gap.push(x.name); if (c !== h) tai = false; } });
      });
      if (n.khong_gap) { if (gap.length) return null; }
      else if (gap.length < (n.toi_thieu || 1)) return null;
      gap.sort(function (a, b) { return n.gap.indexOf(a) - n.gap.indexOf(b); });
    }
    return { sao: noiDanhSach(gap), noi: noiChu(h, n.pham_vi || 'tam_phuong', tai) };
  }
  function canNam(chart) { return chart.thien_ban ? chart.thien_ban.nam.split(' ')[0] : ''; }
  function vanMoi(m, h, chart, ten) {
    var xh = chart.gender === 'Nữ' ? 'chị' : 'anh';
    var base = { xh: ten ? '\u0001' : xh, Xh: ten ? '\u0002' : xh.charAt(0).toUpperCase() + xh.slice(1), cung: h.palace, chi: h.chi, can: canNam(chart) };
    var out = m.van_chung ? [thayChu(m.van_chung, base)] : [];
    (m.nhanh || []).forEach(function (n) {
      var r = xetNhanh(n, h, chart, (m.dieu_kien.sao || [])[0]);
      if (r) out.push(thayChu(n.van, Object.assign({}, base, r)));
    });
    if (m.muon && out.length) out[0] = out[0].replace(/^Cung (\S+ \S+) có /, 'Cung $1 mượn sao cung đối diện: ');
    // viết hoa chữ đầu mỗi câu ghép (khi câu mở đầu bằng {noi})
    var s = out.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }).join(' ');
    if (ten) { // có tên: lần đầu gọi "chị Hạnh", các lần sau chỉ "chị"
      var lan = 0, Xh = xh.charAt(0).toUpperCase() + xh.slice(1);
      s = s.replace(/[\u0001\u0002]/g, function (c) { var hoa = c === '\u0002'; lan++; return (hoa ? Xh : xh) + (lan === 1 ? ' ' + ten : ''); });
    }
    return s;
  }

  /* kho: {muc:[...]}; nhap: true để hiện cả mục chưa duyệt */
  function ghep(chart, kho, nhap, opt) {
    var ten = opt && opt.ten ? String(opt.ten).trim().split(/\s+/).pop() : '';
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
      // văn viết lại: dùng khi đã duyệt (hoặc đang xem nháp); chưa có thì giữ văn cũ
      list = list.map(function (m) {
        if (m.van_chung == null || !(m.duyet_moi || nhap)) return m;
        var hh = h;
        if (m.muon) { var idDoi2 = ((h.id + 5) % 12) + 1; for (var k2 in chart.houses) if (chart.houses[k2].id === idDoi2) hh = chart.houses[k2]; }
        return Object.assign({}, m, { van: vanMoi(m, hh, chart, ten), van_nhap: !m.duyet_moi, van_can: null });
      }).filter(function (m) { return m.van !== ''; }); // văn mới rỗng (không câu nào khớp lá số) → không hiện
      return { cung: palace, chi: h ? h.chi : '', muc: list };
    });
    var daDung = {};
    phan1.forEach(function (p) { p.muc.forEach(function (m) { if (!daDung[m.id]) daDung[m.id] = m; }); });
    var phan2 = CHU_DE.map(function (cd) {
      return { chu_de: cd, muc: muc.filter(function (m) { return (m.chu_de || []).indexOf(cd) >= 0 && (!(m.dieu_kien.cung || []).length || daDung[m.id]); }).map(function (m) { return daDung[m.id] || m; }) };
    });
    return { phan1: phan1, phan2: phan2, so_muc: muc.length };
  }

  var api = { ghep: ghep, vanMoi: vanMoi, THU_TU: THU_TU, CHU_DE: CHU_DE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.LuanGiai = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
