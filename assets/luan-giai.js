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

  /* Câu của 1 mục, tách theo đoạn (câu chung + từng nhánh), kèm loại: thuan | luu_y | trung | so (đã gắn sẵn trong kho).
     Xưng hô để dạng ký tự \u0001 (anh/chị) và \u0002 (Anh/Chị) — tongHop() thay bằng tên ở lần đầu. */
  function vanCau(m, h, chart) {
    var base = { xh: '\u0001', Xh: '\u0002', cung: h.palace, chi: h.chi, can: canNam(chart) }, out = [];
    if (m.van_chung) out.push({ t: thayChu(m.van_chung, base), loai: m.loai_chung || 'trung' });
    (m.nhanh || []).forEach(function (n) {
      var r = xetNhanh(n, h, chart, (m.dieu_kien.sao || [])[0]);
      if (r) out.push({ t: thayChu(n.van, Object.assign({}, base, r)), loai: n.loai || 'trung' });
    });
    if (m.muon && out.length) out[0].t = out[0].t.replace(/^Cung (\S+ \S+) có /, 'Cung $1 mượn sao cung đối diện: ');
    return out.map(function (o) { return { t: o.t.charAt(0).toUpperCase() + o.t.slice(1), loai: o.loai, muon: !!m.muon, cung: (m.dieu_kien.cung || [])[0] || '' }; });
  }

  /* ---------- Tổng hợp câu theo nhóm (thiết kế 22/12: R1 nhóm, R2 gộp, R3 số liệu, R4 câu cụt, R6 cung trống, R7 giọng văn) ---------- */
  var CUT = /^(Cung \S+(?: \S+)? (?:có|mượn sao cung đối diện:) [^,;.]+|Mệnh có [^,;.]+)\.?$/;
  var NOI = /^(Tuy nhiên|Tuy vậy|Ngoài ra|Thêm vào đó|Riêng ở đây),?\s*/;
  var GOP = /^(Trong tam phương cung \S+(?: \S+)?|Ở cung xung chiếu|Ở hai cung tam hợp|Ngay tại cung \S+(?: \S+)?|Cung đối diện) có (.+?),? nên (.+?)\.?$/;
  var NHAY = /(kết hôn|hôn nhân|vợ chồng|bạn đời|cha mẹ|khắc cha|khắc mẹ|con nuôi|con cái|hiếm|nghèo|giáng chức|tai họa|tai nạn|bệnh|sức khỏe|chia ly|phản bội|cô đơn|chết|yểu)/i;
  var MEM = /(^|[^\p{L}])(dễ|có thể|thường|hay|khoảng|nếu)([^\p{L}]|$)/u;
  var hoa = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
  var laHoa = function (c) { return c && c !== c.toLowerCase(); };
  var chuan = function (t) { return t.toLowerCase().replace(/[\u0001\u0002]/g, 'x').replace(/[.,;:()]/g, '').replace(/(^| )(được|rất)(?= )/g, ' ').replace(/\s+/g, ' ').trim(); };
  var bot = function (t) { return t.replace(/\.\s*$/, ''); };
  /* số liệu: "khoảng 3–4 con", "3 con gái, 2 con trai", "1 anh chị em", "chỉ còn 2 người" */
  function docSo(t) {
    var so = [], m, re = /(\d+)\s*(?:–\s*(\d+)\s*)?(con gái|con trai|con|anh chị em|người)/g, gt = 0, tg = 0, cuoi = -1;
    while ((m = re.exec(t))) {
      if (m[3] === 'con gái') gt = +m[1]; else if (m[3] === 'con trai') tg = +m[1];
      else { so.push(+m[1]); if (m[2]) so.push(+m[2]); }
      cuoi = m.index + m[0].length;
    }
    if (gt || tg) so.push(gt + tg);
    return { so: so, cuoi: cuoi, it: /(ít con|hiếm|chỉ có|chỉ còn|chỉ 1|ít anh chị em)/.test(t) };
  }
  function tongHop(muc, chart, ten) {
    var xh = chart.gender === 'Nữ' ? 'chị' : 'anh', nhom = { trung: [], thuan: [], luu_y: [] }, so = {}, cauSo = [];
    var segs = [];
    muc.forEach(function (m) { (m.cau || [{ t: m.van || m.van_mau || '', loai: 'trung', cung: '' }]).forEach(function (c) { segs.push(c); }); });
    segs = segs.filter(function (c) { return c.t && !(CUT.test(c.t.trim()) && !/ nên | là | đây /.test(c.t)); }); // R4: chỉ bỏ câu chỉ nêu tên sao
    var them = function (loai, t, muon) { t = hoa(bot(t.trim().replace(NOI, ''))); if (t) nhom[loai].push({ t: t, muon: muon }); };
    segs.forEach(function (c) {
      if (c.loai !== 'so') return them(c.loai, c.t, c.muon);
      var x = docSo(c.t), k = c.cung || '';
      so[k] = so[k] || { so: [], it: false };
      so[k].so = so[k].so.concat(x.so); so[k].it = so[k].it || x.it;
      // phần còn lại sau con số (vd ", con dễ nuôi", "nhưng dễ sớm có hình khắc với con") giữ thành câu riêng
      var duoi = x.cuoi >= 0 ? c.t.slice(x.cuoi) : (c.t.match(/hiếm muộn,?\s*(.*)$/) || [, ''])[1];
      duoi = (duoi || '').replace(/^[\s,;.]+/, '').replace(/^(nhưng|lại|và)\s+/, '').replace(/^gái trước trai sau/, 'Con gái trước, con trai sau');
      if (/^nếu /i.test(duoi)) duoi = '';
      duoi = duoi.replace(/^(lại\s+)?càng\s+/, '');
      if (duoi && !/^(con|anh chị em|vợ|người|\S+ \S+ (đi|ở))/i.test(duoi)) duoi = (k === 'Huynh Đệ' ? 'Anh chị em ' : 'Đường con cái ') + duoi; // điều kiện kèm con số (vd "nếu không có sát tinh") không đứng riêng được
      if (duoi.replace(/\.$/, '').trim().length > 3) them(/(khắc|khó|hiếm|không|chậm|muộn)/.test(duoi) ? 'luu_y' : 'thuan', duoi, c.muon);
    });
    Object.keys(so).forEach(function (k) { // R3: 1 dòng số liệu mỗi cung
      var s = so[k], dv = k === 'Huynh Đệ' ? 'anh chị em' : 'con', ten2 = k === 'Huynh Đệ' ? 'Về số anh chị em' : 'Về số con';
      var a = s.so.filter(function (n) { return n > 0; }), lo = a.length ? Math.min.apply(null, a) : 0, hi = a.length ? Math.max.apply(null, a) : 0;
      var c = a.length ? ten2 + ': sách nêu ' + (lo === hi ? 'khoảng ' + lo + ' ' + dv : 'từ ' + lo + ' đến ' + hi + ' ' + dv + ' tùy sao') + (s.it ? '; có sao xấu nên thiên về ít' : '')
        : ten2 + ': sách cho là ' + (dv === 'con' ? 'đường con cái hiếm muộn, ít con' : 'ít anh chị em');
      cauSo.push(c + '.');
    });
    var ra = {}, thay = {}; // thay: câu đã hiện (dùng chung cho mọi nhóm → không lặp giữa các nhóm)
    ['luu_y', 'thuan', 'trung'].forEach(function (g) { // R2: bỏ trùng, gộp câu cùng "nơi có sao nên …"
      var gop = {}, list = [];
      nhom[g].forEach(function (o) {
        var t = o.t + (o.muon ? ' (mượn sao cung đối diện)' : '');
        var n = chuan(t), duoiDayLa = /đây là (.+)$/.exec(n);
        if (thay[n] || (duoiDayLa && thay['@' + duoiDayLa[1]])) return;
        thay[n] = 1; if (duoiDayLa) thay['@' + duoiDayLa[1]] = 1;
        var mg = GOP.exec(o.t);
        if (mg && !o.muon) {
          var key = mg[1] + '|' + mg[2];
          var moi = !gop[key];
          if (moi) { gop[key] = { noi: mg[1], sao: mg[2], y: [] }; list.push(gop[key]); }
          mg[3].split(/;\s*/).forEach(function (y) { if (y && gop[key].y.map(chuan).indexOf(chuan(y)) < 0) gop[key].y.push(y); });
          return;
        }
        list.push(t);
      });
      ra[g] = list.map(function (x) {
        var t = typeof x === 'string' ? x : x.noi + ' có ' + x.sao + ' nên' + (x.y.length > 1 ? ': ' + x.y.join('; ') : ' ' + x.y[0]);
        if (g === 'luu_y' && NHAY.test(t) && !MEM.test(t)) // R7: chủ đề nhạy cảm, câu quá chắc chắn → "Theo sách, …"
          t = 'Theo sách, ' + (/^(Cung|Trong|Ngay|Ở|Mệnh) /.test(t) || !laHoa((t.split(' ')[1] || '').charAt(0)) ? t.charAt(0).toLowerCase() + t.slice(1) : t).replace(/^\u0002/, '\u0001');
        return t + '.';
      });
    });
    // xưng hô: lần đầu trong cung gọi kèm tên ("chị Hạnh"), các lần sau "chị"
    var lan = 0, Xh = hoa(xh);
    var goi = function (t) { return t.replace(/[\u0001\u0002]/g, function (c) { lan++; return (c === '\u0002' ? Xh : xh) + (lan === 1 && ten ? ' ' + ten : ''); }); };
    var kq = { so: cauSo, dac_diem: ra.trung.map(goi), thuan: ra.thuan.map(goi), luu_y: ra.luu_y.map(goi) };
    kq.rong = !kq.so.length && !kq.dac_diem.length && !kq.thuan.length && !kq.luu_y.length;
    return kq;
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
        return Object.assign({}, m, { van: vanMoi(m, hh, chart, ten), cau: vanCau(m, hh, chart), van_nhap: !m.duyet_moi, van_can: null });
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

  var api = { ghep: ghep, vanMoi: vanMoi, vanCau: vanCau, tongHop: tongHop, THU_TU: THU_TU, CHU_DE: CHU_DE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.LuanGiai = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
