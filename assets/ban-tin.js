/* Bản tin dễ hiểu (tháng / năm / tuần) — dùng chung cho bot Telegram và khối "Tóm tắt dễ hiểu" trên web.
   Câu ngắn, ít thuật ngữ (mẫu người dùng chốt 22/12/2026). Mức và lý do tính bằng assets/van-han.js (Tử Vi Nghiệm Lý);
   ở đây chỉ đổi mã lý do thành câu ngắn cố định, không có lời bình do máy tự viết khi chạy. */
(function (g) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var AL = isNode ? require('./am-lich.js') : g.AmLich;
  var AS = isNode ? require('./an-sao.js') : g.AnSao;
  var SL = isNode ? require('./sao-luu.js') : g.SaoLuu;
  var VH = isNode ? require('./van-han.js') : g.VanHan;
  var CHI = AS.CHI;
  var DAU = ['🔻', '▫️', '🔹'], MUC_HOA = ['KHÓ', 'BÌNH', 'THUẬN'];
  var CUOI = '🔮 Thầy Đạt đã xem (chi phí 500k)';
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var chiGio = function (h) { return CHI[Math.floor((h + 1) / 2) % 12 + 1]; };
  var hoa1 = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  function jd2(jd) { var a = AL.jdToDate(jd); return { d: a[0], m: a[1], y: a[2] }; }
  function fmtD(o) { return pad(o.d) + '/' + pad(o.m) + '/' + o.y; }
  function fmtAm(l) { return pad(l.d) + '/' + pad(l.m) + (l.leap ? ' nhuận' : ''); }
  var minMuc = function (a) { return Math.min.apply(null, a.map(function (t) { return t.muc; })); };

  /* mã lý do → [câu đầy đủ, cụm ngắn]; chữ "Năm" đổi thành "Tháng" cho lý do của tháng */
  var NGAN = {
    thien_thoi_dong: ['Đại vận hợp với tuổi: giai đoạn dễ thành công nhất.', 'giai đoạn dễ thành công nhất'],
    thien_thoi_sinh_nhap: ['Thuận lợi đến dễ nhưng hay hụt hẫng, nên tránh mở rộng quá sức.', 'thuận lợi đến dễ nhưng hay hụt hẫng'],
    thien_thoi_sinh_xuat: ['Công sức bỏ ra, người khác hưởng nhiều hơn mình.', 'công sức bỏ ra, người khác hưởng nhiều'],
    thien_thoi_khac_xuat: ['Phải tự gắng sức mới được việc.', 'phải tự gắng sức mới được việc'],
    thien_thoi_khac_nhap: ['Thế yếu, khó tranh đua, nên giữ gìn hơn là mạo hiểm.', 'thế yếu, nên giữ gìn'],
    co_ma: ['Gắng sức dễ có kết quả.', 'gắng sức dễ có kết quả'],
    nhan_hoa: ['Dễ được lòng người, có người giúp.', 'có người giúp'],
    khac_nhom: ['Nên mềm mỏng trong quan hệ.', 'nên mềm mỏng trong quan hệ'],
    sat: ['Có sao xấu: vất vả hơn, đề phòng hao tổn.', 'có sao xấu'],
    dia_loi: ['Chỗ đứng khá yên ổn.', 'chỗ đứng yên ổn'],
    can_sinh_nhap: ['Năm nâng đỡ tuổi: dễ được giúp.', 'năm nâng đỡ tuổi'],
    can_khac_xuat: ['Phải chủ động, cố gắng thì được.', 'phải chủ động mới được'],
    can_dong: ['Năm bình ổn.', 'năm bình ổn'],
    can_sinh_xuat: ['Dễ hao tiền, tốn sức.', 'dễ hao tiền'],
    can_khac_nhap: ['Năm khắc tuổi: nhiều trở ngại.', 'năm khắc tuổi'],
    xung: ['Năm xung tuổi: dễ có thay đổi, va chạm.', 'năm xung tuổi'],
    thien_khac_dia_xung: ['Năm vừa khắc vừa xung tuổi: cần đặc biệt thận trọng.', 'năm khắc và xung tuổi'],
    pha: ['Dễ hao hụt, việc dở dang.', 'dễ hao hụt'],
    nap_am_xau_sinh_xuat: ['Dễ hao sức, hao tiền.', 'dễ hao sức, hao tiền'],
    nap_am_xau_khac_nhap: ['Dễ bị lấn át, khó tranh đua.', 'dễ bị lấn át'],
    nap_am_tot: ['Năm hỗ trợ tuổi.', 'năm hỗ trợ tuổi'],
    sat_thang: ['', 'có sao xấu, đề phòng hao tổn'],
    sat_thang_nhe: ['', 'có sao xấu nhẹ, cẩn thận hơn'],
    thang_khong_sat: ['', 'không có sao xấu đáng ngại']
  };
  function ngan(x, laThang) {
    var k = x.ma === 'nap_am_xau' ? 'nap_am_xau_' + x.qh : x.ma, v = NGAN[k] || ['', ''];
    var doi = function (s) { return laThang ? s.replace(/^Năm /, 'Tháng ').replace(/^năm /, 'tháng ') : s; };
    return { du: doi(v[0]), ngan: doi(v[1]) };
  }
  var dau = function (x) { return DAU[x.muc]; };
  /* "👤 Hạnh · Nữ · 24/07/2001, 16h (giờ Thân)" — r: {ten, nam, d, m, y, h, mi, am, leap} */
  function nguoi(r) {
    return '👤 ' + r.ten + ' · ' + (r.nam ? 'Nam' : 'Nữ') + ' · ' + pad(r.d) + '/' + pad(r.m) + '/' + r.y + (r.am ? ' âm' + (r.leap ? ' nhuận' : '') : '') + ', ' +
      (r.mi == null ? r.h + 'h (giờ ' + chiGio(r.h) + ')' : pad(r.h) + ':' + pad(r.mi));
  }
  var thangCau = function (t) { return hoa1(t.ly_do.map(function (l) { return ngan(l, true).ngan; }).filter(Boolean).join(', ')) + '.'; };
  function tongThang(dv, th, mt) {
    var n = dv ? ['Nền 10 năm đang khó.', 'Nền 10 năm ở mức bình.', 'Nền 10 năm đang tốt.'][dv.muc] : 'Chưa vào đại vận đầu tiên.';
    if (mt === 0 && th.muc === 0) return n + ' Năm nay và tháng này đều khó: nên thận trọng, giữ tiền, tránh mạo hiểm.';
    if (mt === 2 && th.muc === 2) return n + ' Năm nay và tháng này đều thuận: nên tranh thủ làm việc quan trọng.';
    var y = th.muc === 2 ? (dv && dv.muc === 2 ? 'Năm nay cũng thuận, nên mạnh dạn làm việc lớn' : 'Năm nay thuận, nên tận dụng nhưng đừng quá sức')
      : th.muc === 1 ? 'Năm nay bình, cứ làm đều tay'
      : (dv && dv.muc === 2 ? 'Năm nay khó nên giữ gìn hơn' : 'Năm nay khó, nên thận trọng, tránh mạo hiểm');
    var m = mt == null ? '' : ', ' + ['tháng này nên thận trọng, giữ tiền', 'tháng này cứ giữ nhịp bình thường', 'tháng này thuận, nên tranh thủ'][mt];
    return n + ' ' + y + m + '.';
  }
  var TONG_NAM = {
    '2_2': 'Nền 10 năm tốt, năm nay cũng thuận: nên mạnh dạn làm việc lớn.',
    '2_1': 'Nền 10 năm tốt, năm nay bình: cứ theo đà mà làm.',
    '2_0': 'Nền 10 năm vẫn tốt nên năm khó không đảo ngược được xu hướng.',
    '1_2': 'Nền 10 năm bình, năm nay thuận: nên tận dụng nhưng đừng quá sức.',
    '1_1': 'Nền 10 năm và năm nay đều bình: làm đều tay, giữ những gì đang có.',
    '1_0': 'Nền 10 năm bình, năm nay khó: nên thận trọng, tránh mạo hiểm.',
    '0_2': 'Nền 10 năm đang khó, năm thuận chỉ đỡ phần nhỏ: nên dùng năm này để củng cố.',
    '0_1': 'Nền 10 năm đang khó: nên giữ gìn, chờ thời.',
    '0_0': 'Nền 10 năm và năm nay đều khó: nên đặc biệt thận trọng, tránh mở rộng.'
  };
  /* Các tháng âm mà khoảng ngày jdA..jdB đi qua; tháng nhuận: 15 ngày đầu như tháng trước, từ ngày 16 như tháng sau */
  function cacThangHan(chart, jdA, jdB) {
    var ds = [];
    for (var jd = jdA; jd <= jdB; jd++) {
      var o = jd2(jd), h = SL.hanNgay(chart, o.d, o.m, o.y), key = h.am.y + '|' + h.thang_han;
      if (!ds.length || ds[ds.length - 1].key !== key) ds.push({ key: key, from: o, nam: h.am.y, t: h.thang_han });
    }
    return ds.map(function (x) { var t = VH.thang(chart, x.nam, x.t); t.from = x.from; t.namAm = x.nam; return t; });
  }

  /* ---- các khối nội dung: trả mảng dòng (chưa có tiêu đề, người, dòng cuối) ---- */
  function thang(chart, jdA, jdB) {
    var ts = cacThangHan(chart, jdA, jdB), th = VH.tieuHan(chart, ts[0].namAm), dv = th.dai_van, L = [];
    if (dv) {
      L.push(dau(dv) + ' 10 năm này (' + dv.tu + '–' + dv.den + ' tuổi âm): ' + MUC_HOA[dv.muc]);
      dv.ly_do.forEach(function (x) { var c = ngan(x).du; if (c) L.push('• ' + c); });
    } else L.push('▫️ Chưa vào đại vận đầu tiên.');
    L.push('', dau(th) + ' Năm ' + th.nam + ' (' + th.tuoi_mu + ' tuổi âm): ' + MUC_HOA[th.muc]);
    th.ly_do.forEach(function (x) { var c = ngan(x).du; if (c) L.push('• ' + c); });
    ts.forEach(function (t, i) {
      if (t.namAm !== ts[0].namAm && ts[i - 1].namAm !== t.namAm) { var t2 = VH.tieuHan(chart, t.namAm); L.push('', dau(t2) + ' Năm ' + t2.nam + ': ' + MUC_HOA[t2.muc]); }
      L.push('', (ts.length > 1 ? 'Từ ' + pad(t.from.d) + '/' + pad(t.from.m) + ' – ' : '') + dau(t) + ' Tháng ' + t.thang + ': ' + MUC_HOA[t.muc], '• ' + thangCau(t));
    });
    L.push('', '👉 ' + tongThang(dv, th, minMuc(ts)));
    return L;
  }
  function nam(chart, namAm) {
    var th = VH.tieuHan(chart, namAm), dv = th.dai_van, L = [];
    if (dv) { var d0 = ngan(dv.ly_do[0]).ngan; L.push(dau(dv) + ' 10 năm này (' + dv.tu + '–' + dv.den + ' tuổi âm): ' + MUC_HOA[dv.muc] + (d0 ? ' – ' + d0 + '.' : '')); }
    else L.push('▫️ Chưa vào đại vận đầu tiên.');
    var ly = th.ly_do.map(function (x) { return ngan(x).ngan; }).filter(Boolean);
    L.push(dau(th) + ' Năm nay (' + th.tuoi_mu + ' tuổi âm): ' + MUC_HOA[th.muc] + (ly.length ? ' – ' + ly.join(', ') + '.' : ''), '');
    var ts = VH.cacThang(chart, namAm), so = function (a) { return a.map(function (t) { return t.thang; }).join(', '); };
    var thuan = ts.filter(function (t) { return t.muc === 2; }), kho = ts.filter(function (t) { return t.muc === 0; });
    if (thuan.length) L.push(DAU[2] + ' Tháng thuận: ' + so(thuan));
    if (kho.length) L.push(DAU[0] + ' Tháng khó: ' + so(kho));
    if (thuan.length + kho.length < 12) L.push(DAU[1] + ' ' + (thuan.length + kho.length ? 'Các tháng còn lại' : 'Cả 12 tháng') + ': bình');
    if (kho.length) { // lý do tháng khó, gom các tháng cùng lý do
      var nhom = [];
      kho.forEach(function (t) {
        var can = t.ly_do[0], canXau = can.ma === 'can_sinh_xuat' || can.ma === 'can_khac_nhap', sat = t.ly_do.some(function (l) { return l.ma === 'sat_thang'; });
        var lyDo = [canXau ? (can.ma === 'can_khac_nhap' ? 'tháng khắc tuổi' : 'dễ hao tiền') : '', sat ? 'có sao xấu' : ''].filter(Boolean).join(', ');
        var gr = nhom.filter(function (x) { return x.ly === lyDo; })[0];
        if (gr) gr.t.push(t.thang); else nhom.push({ ly: lyDo, t: [t.thang] });
      });
      L.push('', 'Lý do tháng khó:');
      nhom.forEach(function (gr) { L.push('• Tháng ' + gr.t.join(', ') + ': ' + gr.ly); });
    }
    var cuoi = [kho.length ? 'các tháng khó nên thận trọng, giữ tiền' : '', thuan.length ? 'tháng ' + so(thuan) + ' là lúc nên làm việc quan trọng' : ''].filter(Boolean);
    L.push('', '👉 ' + (dv ? TONG_NAM[dv.muc + '_' + th.muc] : 'Chưa vào đại vận đầu tiên nên xem năm là chính.') + (cuoi.length ? ' ' + hoa1(cuoi.join('; ')) + '.' : ''));
    return L;
  }
  function tuan(chart, jdA, jdB) {
    var ts = cacThangHan(chart, jdA, jdB), th = VH.tieuHan(chart, ts[0].namAm), dv = th.dai_van;
    var mt = ts.map(function (t) { return dau(t) + ' Tháng: ' + t.nhan; }).join(' → '), m = minMuc(ts);
    return [(dv ? dau(dv) + ' 10 năm: ' + dv.nhan + ' · ' : '') + dau(th) + ' Năm: ' + th.nhan + ' · ' + mt,
      '👉 ' + ['Tuần này nên thận trọng, giữ tiền.', 'Tuần này bình thường, giữ nhịp' + (th.muc === 0 ? ', tránh chi tiêu lớn' : '') + '.', 'Tuần này thuận, nên tranh thủ việc quan trọng.'][m]];
  }

  /* ---- khoảng ngày + tiêu đề ---- */
  function homNay(t) { // ngày giờ Việt Nam
    var v = new Date((t ? new Date(t) : new Date()).getTime() + 7 * 3600e3);
    return { d: v.getUTCDate(), m: v.getUTCMonth() + 1, y: v.getUTCFullYear(), wd: v.getUTCDay(), jd: AL.jdFromDate(v.getUTCDate(), v.getUTCMonth() + 1, v.getUTCFullYear()) };
  }
  function tuanNay(now) { var back = (now.wd + 6) % 7; return [now.jd - back, now.jd - back + 6]; }
  function tuanTiep(now) { var t = ((8 - now.wd) % 7) || 7; return [now.jd + t, now.jd + t + 6]; }
  function thangAmChua(jd) { var o = jd2(jd), r = AL.lunarMonthRange(o.d, o.m, o.y, 7); return [r.startJd, r.endJd]; }
  function namAm(now) { return AL.solar2lunar(now.d, now.m, now.y, 7).y; }
  function tieuDe(kieu, a, b) {
    if (kieu === 'nam') { // a = năm âm
      var s1 = AL.lunar2solar(1, 1, a, 0, 7), s2 = AL.lunar2solar(1, 1, a + 1, 0, 7), e = jd2(AL.jdFromDate(s2.d, s2.m, s2.y) - 1);
      return '🎆 NĂM ' + AS.CAN[(a + 6) % 10 + 1].toUpperCase() + ' ' + CHI[(a + 8) % 12 + 1].toUpperCase() + ' ' + a + '\n' + fmtD(s1) + ' – ' + fmtD(e);
    }
    var oa = jd2(a), ob = jd2(b);
    if (kieu === 'tuan') {
      var la = AL.solar2lunar(oa.d, oa.m, oa.y), lb = AL.solar2lunar(ob.d, ob.m, ob.y);
      return '📅 TUẦN ' + pad(oa.d) + '/' + pad(oa.m) + ' – ' + fmtD(ob) + ' (' + fmtAm(la) + ' – ' + fmtAm(lb) + ' âm)';
    }
    var l = AL.solar2lunar(oa.d, oa.m, oa.y), can = AS.CAN[(l.y + 6) % 10 + 1], chi = CHI[(l.y + 8) % 12 + 1];
    var s = '🌙 THÁNG ' + l.m + (l.leap ? ' NHUẬN' : '') + ' ÂM LỊCH · năm ' + can + ' ' + chi + '\n' + fmtD(oa) + ' – ' + fmtD(ob);
    if (l.leap) s += '\n(Tháng nhuận: 15 ngày đầu tính như tháng ' + l.m + ', từ ngày 16 như tháng ' + (l.m % 12 + 1) + ')';
    return s;
  }

  var api = { thang: thang, nam: nam, tuan: tuan, nguoi: nguoi, tieuDe: tieuDe, homNay: homNay, tuanNay: tuanNay, tuanTiep: tuanTiep,
    thangAmChua: thangAmChua, namAm: namAm, CUOI: CUOI, DAU: DAU, NGAN: NGAN };
  if (isNode) module.exports = api; else g.BanTin = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
