/* Tử Vi viewer — lá số mẫu + lá số lập theo ngày giờ nhập. Luận giải chỉ lấy nguyên văn từ repo tuvi-12-gio. */
(function () {
  'use strict';
  var CHI = ['', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  var POS = { 6: [1, 1], 7: [1, 2], 8: [1, 3], 9: [1, 4], 5: [2, 1], 10: [2, 4], 4: [3, 1], 11: [3, 4], 3: [4, 1], 2: [4, 2], 1: [4, 3], 12: [4, 4] };
  var GROUPS = [
    ['Chính tinh', ['main', 'main_support']], ['Cát tinh', ['cat']], ['Sát tinh', ['sat']], ['Phụ tinh', ['phu']],
    ['Vòng Bác Sĩ', ['loc']], ['Vòng Thái Tuế', ['tue']], ['Vòng Tràng Sinh', ['trang']]
  ];
  var BR = { M: 'Miếu', V: 'Vượng', 'Đ': 'Đắc', B: 'Bình', H: 'Hãm' };
  var HOA_ORDER = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'];
  var MAU_HOURS = [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23];

  var charts = null, notes = null, custom = null, kho = null;
  var st = { mode: 'mau', gio: 1, hoa: 'A', cung: 0, inp: null, view: 'gon', nx: 0 };
  var engCache = { key: '', ch: null };
  var form = { lich: 'duong', gt: 'nam' };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mod12(n) { return ((n - 1) % 12 + 12) % 12 + 1; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- URL ---------- */
  function readHash() {
    var p = new URLSearchParams(location.hash.slice(1));
    st.hoa = p.get('hoa') === 'B' ? 'B' : 'A';
    st.view = p.get('xem') === 'day' ? 'day' : 'gon';
    st.nhap = p.get('nhap') === '1';
    var nx = parseInt(p.get('nx'), 10); st.nx = (nx >= 1900 && nx <= 2200) ? nx : 0;
    var c = parseInt(p.get('cung'), 10); st.cung = (c >= 1 && c <= 12) ? c : 0;
    var ns = p.get('ns'), m = ns && ns.match(/^(\d{4})-(\d{1,2})-(\d{1,2})T(\d{1,2}):(\d{1,2})$/);
    if (m) {
      st.mode = 'nhap';
      st.inp = { y: +m[1], m: +m[2], d: +m[3], h: +m[4], mi: +m[5], am: p.get('lich') === 'am', leap: p.get('nhuan') === '1', nam: p.get('gt') !== 'nu' };
    } else {
      st.mode = 'mau'; st.inp = null;
      var g = parseInt(p.get('gio'), 10); st.gio = (g >= 1 && g <= 13) ? g : 1;
    }
  }
  function writeHash() {
    var h;
    if (st.mode === 'nhap') {
      var i = st.inp;
      h = 'ns=' + i.y + '-' + pad(i.m) + '-' + pad(i.d) + 'T' + pad(i.h) + ':' + pad(i.mi) + '&lich=' + (i.am ? 'am' : 'duong') + (i.am && i.leap ? '&nhuan=1' : '') + '&gt=' + (i.nam ? 'nam' : 'nu');
    } else h = 'gio=' + st.gio;
    h += '&hoa=' + st.hoa + (st.cung ? '&cung=' + st.cung : '') + (st.view === 'day' ? '&xem=day' : '') + (st.nx ? '&nx=' + st.nx : '') + (st.nhap ? '&nhap=1' : '');
    if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h);
  }

  /* ---------- dữ liệu ---------- */
  function chart() { return st.mode === 'nhap' ? custom : charts[st.gio - 1]; }
  /* Lá số tính bằng bộ an sao (đủ thiên bàn, tiểu hạn); với lá số mẫu kết quả trùng 100% dữ liệu mẫu */
  function engChart() {
    if (st.mode === 'nhap') return custom;
    var key = 'mau' + st.gio;
    if (engCache.key !== key) engCache = { key: key, ch: window.AnSao.lapLaSo({ d: 19, m: 1, y: 2001, h: MAU_HOURS[st.gio - 1], mi: 30, nam: true }) };
    return engCache.ch;
  }
  function namXemHienTai() {
    var t = new Date(Date.now() + 7 * 3600e3);
    return window.AmLich.solar2lunar(t.getUTCDate(), t.getUTCMonth() + 1, t.getUTCFullYear(), 7).y;
  }
  function compute() {
    custom = null; $('ferr').textContent = '';
    try { custom = window.AnSao.lapLaSo(st.inp); }
    catch (e) { $('ferr').textContent = e.message; st.mode = 'mau'; st.inp = null; }
  }
  function notesKey(ch) {
    if (st.mode === 'mau') return ch.hour;
    var i = st.inp, s = ch.solar.slice(0, 10);
    return (s === '19/01/2001' && i.nam) ? ch.hour : null; // chỉ lá số 19/01/2001 nam mới có luận giải gốc
  }
  function houseById(ch, id) { return ch.houses[CHI[id]]; }
  function hoaMap(ch) { return st.hoa === 'B' ? ch.tuhua_alternative : ch.tuhua; }
  function hoaDiff(ch) { return JSON.stringify(ch.tuhua) !== JSON.stringify(ch.tuhua_alternative); }
  function hoaIn(ch, id) { var m = hoaMap(ch), out = []; HOA_ORDER.forEach(function (k) { if (m[k] === id) out.push(k); }); return out; }
  function starsOf(h, types) { return h.stars.filter(function (s) { return types.indexOf(s.type) >= 0; }); }
  function bTag(s) { return s.brightness ? '<span class="b ' + esc(s.brightness) + '" title="' + esc(BR[s.brightness] || s.brightness) + '">' + esc(s.brightness) + '</span>' : ''; }
  function hoaBadges(list) { return list.map(function (k) { var n = k.replace('Hóa ', ''); return '<span class="hoa ' + n + '">' + n + '</span>'; }).join(''); }

  /* ---------- hiển thị ---------- */
  function renderTop() {
    var ch = chart();
    $('subject').textContent = st.mode === 'nhap'
      ? ch.gender + ' · ' + ch.solar + ' dương lịch · ' + ch.lunar + ' âm lịch'
      : 'Nam · 19/01/2001 · Hà Nội — 13 phương án giờ sinh';
    $('hours').hidden = st.mode !== 'mau';
    if (st.mode === 'mau') {
      $('hours').innerHTML = charts.map(function (c, i) {
        return '<button type="button" class="chip" data-g="' + (i + 1) + '" aria-pressed="' + (st.gio === i + 1) + '">' + esc(c.hour) + '<small>' + esc(c.range) + '</small></button>';
      }).join('');
      var on = $('hours').querySelector('[aria-pressed=true]');
      if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
    $('hoaBox').hidden = !hoaDiff(ch);
    document.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.view === st.view)); });
    var ec = engChart(), y0 = ec.lunar_year, cur = st.nx || namXemHienTai();
    if (cur < y0) cur = y0;
    var opts = ''; for (var y = y0; y <= y0 + 100; y++) opts += '<option value="' + y + '"' + (y === cur ? ' selected' : '') + '>' + y + ' (' + window.AnSao.CAN[(y + 6) % 10 + 1] + ' ' + CHI[(y + 8) % 12 + 1] + ')</option>';
    $('namXem').innerHTML = opts;
    document.querySelector('main.layout').classList.toggle('full', st.view === 'day');
    $('board').classList.toggle('full', st.view === 'day');
    if (!hoaDiff(ch)) st.hoa = 'A';
    document.querySelectorAll('[data-hoa]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.hoa === st.hoa)); });
  }

  function renderBoard() {
    var ch = chart(), sel = st.cung, tp = {};
    if (sel) { tp[mod12(sel + 6)] = 1; tp[mod12(sel + 4)] = 1; tp[mod12(sel + 8)] = 1; }
    var html = '';
    for (var id = 1; id <= 12; id++) {
      var h = houseById(ch, id), p = POS[id];
      var mains = starsOf(h, ['main']), ls = starsOf(h, ['main_support']), hoa = hoaIn(ch, id);
      var cats = starsOf(h, ['cat']).map(function (s) { return s.name; }), sats = starsOf(h, ['sat']).map(function (s) { return s.name; });
      var cls = 'cell' + (sel === id ? ' sel' : '') + (tp[id] ? ' tp' : '');
      html += '<button type="button" class="' + cls + '" data-c="' + id + '" style="grid-row:' + p[0] + ';grid-column:' + p[1] + '" aria-label="Cung ' + esc(h.palace) + ' tại ' + CHI[id] + '">' +
        '<span class="hd"><span>' + CHI[id] + '</span><span>' + esc(h.daivan) + '</span></span>' +
        '<span class="pal' + (h.palace === 'Mệnh' ? ' menh' : '') + '">' + esc(h.palace) + (h.is_than ? ' <small>(Thân)</small>' : '') + '</span>' +
        (mains.length ? mains.map(function (s) { return '<span class="ms">' + esc(s.name) + bTag(s) + '</span>'; }).join('') : '<span class="vcd">VCD</span>') +
        (ls.length ? '<span class="ms" style="font-weight:600">' + esc(ls[0].name) + '</span>' : '') +
        (hoa.length ? '<span>' + hoaBadges(hoa) + '</span>' : '') +
        '<span class="ext">' + (cats.length ? '<span class="c">' + esc(cats.join(', ')) + '</span><br>' : '') + (sats.length ? '<span class="s">' + esc(sats.join(', ')) + '</span>' : '') + '</span>' +
        '<span class="tags">' + (h.tuan ? '<span class="tag tt">Tuần</span>' : '') + (h.triet ? '<span class="tag tt">Triệt</span>' : '') + (h.is_than ? '<span class="tag th">Thân</span>' : '') + '</span>' +
        '</button>';
    }
    var m = hoaMap(ch);
    html += '<div class="center">' +
      '<div class="big">Giờ ' + esc(ch.hour) + ' <small>(' + esc(ch.range) + ')</small></div>' +
      '<div>Dương lịch: <b>' + esc(ch.solar) + '</b></div>' +
      '<div>Âm lịch: <b>' + esc(ch.lunar) + '</b></div>' +
      '<div>' + esc(ch.gender) + ' · Mệnh tại <b>' + CHI[ch.menh] + '</b> · Thân cư <b>' + esc(ch.than_palace) + '</b></div>' +
      '<div>Cục: <b>' + esc(ch.cuc_name) + '</b></div>' +
      '<div>Tuần: ' + ch.tuan.map(function (i) { return CHI[i]; }).join('–') + ' · Triệt: ' + ch.triet.map(function (i) { return CHI[i]; }).join('–') + '</div>' +
      '<div>Tứ Hóa' + (hoaDiff(ch) ? ' (cách ' + st.hoa + ')' : '') + ': ' + HOA_ORDER.map(function (k) { return k.replace('Hóa ', '') + ' ' + CHI[m[k]]; }).join(' · ') + '</div>' +
      '</div>';
    $('board').innerHTML = html;
  }

  function renderDetail() {
    var ch = chart(), d = $('detail');
    if (!st.cung) { d.innerHTML = '<h2>Chọn một cung</h2><p class="empty">Chạm vào một ô trên lá số để xem đầy đủ sao và luận giải. Các ô tô nhạt là tam phương tứ chính.</p>'; return; }
    var id = st.cung, h = houseById(ch, id), hoa = hoaIn(ch, id), hl = hoaDiff(ch) ? ' (cách ' + st.hoa + ')' : '';
    var html = '<h2>' + esc(h.palace) + ' · ' + CHI[id] + '</h2>' +
      '<div class="meta">Giờ ' + esc(ch.hour) + ' · Đại hạn ' + esc(h.daivan) + (h.tieuhan ? ' · Tiểu hạn năm ' + esc(h.tieuhan) : '') + (h.is_than ? ' · Thân cư' : '') + (h.tuan ? ' · Tuần' : '') + (h.triet ? ' · Triệt' : '') +
      ' · Đối cung ' + esc(houseById(ch, mod12(id + 6)).palace) + ' (' + CHI[mod12(id + 6)] + ')</div>' +
      '<div class="nav2"><button type="button" data-step="-1">‹ Cung trước</button><button type="button" data-step="1">Cung sau ›</button></div>';
    var hoaShown = false;
    GROUPS.forEach(function (g) {
      var ss = starsOf(h, g[1]);
      if (g[0] === 'Chính tinh') {
        html += '<div class="grp"><h3>Chính tinh</h3>' + (ss.length ? '<div class="list">' + ss.map(function (s) {
          return '<span class="st main">' + esc(s.name) + (s.brightness ? ' <span class="b ' + esc(s.brightness) + '">' + esc(BR[s.brightness] || s.brightness) + '</span>' : '') + '</span>';
        }).join('') + '</div>' : '<span class="empty">Vô chính diệu (VCD)</span>') + '</div>';
        if (hoa.length) { html += '<div class="grp"><h3>Tứ Hóa' + hl + '</h3>' + hoaBadges(hoa) + '</div>'; hoaShown = true; }
        return;
      }
      if (!ss.length) return;
      html += '<div class="grp"><h3>' + g[0] + '</h3><div class="list">' + ss.map(function (s) {
        return '<span class="st ' + g[1][0] + '">' + esc(s.name) + (s.brightness ? ' <span class="b ' + esc(s.brightness) + '">' + esc(BR[s.brightness] || s.brightness) + '</span>' : '') + '</span>';
      }).join('') + '</div></div>';
    });
    // Sao thuận / sao bất lợi: phân loại theo bảng loại sao của lasotuvi (loại < 10 là sao tốt)
    var XAU = window.AnSao.SAO_XAU, thuan = [], batLoi = [];
    h.stars.forEach(function (s) { if (s.type === 'main' || s.type === 'hoa' || s.type === 'trang') return; (XAU[s.name] ? batLoi : thuan).push(s.name); });
    hoa.forEach(function (n) { (XAU[n] ? batLoi : thuan).push(n); });
    html += '<div class="grp tb"><p><b class="ok">Sao thuận:</b> ' + (thuan.length ? esc(thuan.join(', ')) : '—') + '</p>' +
      '<p><b class="ko">Sao bất lợi:</b> ' + (batLoi.length ? esc(batLoi.join(', ')) : '—') + '</p>' +
      '<p class="src">Phân loại theo bảng loại sao của lasotuvi.</p></div>';
    html += '<div class="lg"><h3>Luận giải</h3>';
    var key = notesKey(ch);
    if (key && !notes) html += '<p class="empty">Đang tải luận giải…</p>';
    else {
      var n = key && notes[key] && notes[key][h.palace];
      if (!n) html += '<p class="empty">Chưa có dữ liệu.</p>';
      else {
        html += '<p>' + esc(n.text) + '</p>' + (n.base ? '<p class="base">' + esc(n.base) + '</p>' : '') +
          '<p class="src">Nguồn: repo tuvi-12-gio · ' + esc(n.source) + ' · ' + esc(n.kind) + '</p>';
      }
    }
    d.innerHTML = html + '</div>';
  }


  /* ---------- bàn đầy đủ (xem và in) ---------- */
  var HC = { K: 'hk', M: 'hm', T: 'ht', H: 'hh', O: 'ho' };
  function hClass(name) { return HC[window.AnSao.NGU_HANH_SAO[name.replace(/^L\./, '').replace(/ \(.*\)$/, '')]] || ''; }
  function renderFull() {
    var ch = engChart(), AS = window.AnSao, sel = st.cung;
    var yx = +$('namXem').value, han = window.SaoLuu.hanNam(ch, yx), hm = hoaMap(ch);
    var thang = {}; for (var k = 1; k <= 12; k++) thang[mod12(han.thang_gieng + k - 1)] = k;
    var tp = {}; if (sel) { tp[mod12(sel + 6)] = 1; tp[mod12(sel + 4)] = 1; tp[mod12(sel + 8)] = 1; }
    var html = '';
    for (var id = 1; id <= 12; id++) {
      var h = ch.houses[CHI[id]], p = POS[id];
      var mains = h.stars.filter(function (s) { return s.type === 'main'; });
      var trang = h.stars.filter(function (s) { return s.type === 'trang'; })[0];
      var rest = h.stars.filter(function (s) { return s.type !== 'main' && s.type !== 'trang' && s.type !== 'hoa'; }).map(function (s) { return { name: s.name, b: s.brightness, xau: AS.SAO_XAU[s.name] }; });
      HOA_ORDER.forEach(function (n) { if (hm[n] === id) rest.push({ name: n, xau: AS.SAO_XAU[n] }); });
      han.sao_luu.forEach(function (l) { if (l.pos === id) rest.push({ name: l.name.replace(/ \(.*\)$/, ''), luu: true, xau: AS.SAO_XAU[l.name.replace(/^L\./, '').replace(/ \(.*\)$/, '')] }); });
      var col = function (xau) { return rest.filter(function (s) { return !!s.xau === xau; }).map(function (s) { return '<span class="' + hClass(s.name) + (s.luu ? ' luu' : '') + '">' + esc(s.name) + (s.b ? ' (' + esc(s.b) + ')' : '') + '</span>'; }).join(''); };
      var cls = 'fc' + (sel === id ? ' sel' : '') + (tp[id] ? ' tp' : '') + (id === han.tieu_han ? ' th' : '');
      html += '<button type="button" class="' + cls + '" data-c="' + id + '" style="grid-row:' + p[0] + ';grid-column:' + p[1] + '">' +
        '<span class="fh"><span class="fcc">' + esc(h.can) + ' ' + CHI[id] + '<br><i>' + esc(h.hanh) + '</i></span>' +
        '<span class="fp">' + esc(h.palace.toUpperCase()) + (h.is_than ? ' <small>&lt;THÂN&gt;</small>' : '') + '</span>' +
        '<span class="fd">' + h.daivan + '<br><i>Th.' + thang[id] + '</i></span></span>' +
        '<span class="fm">' + (mains.length ? mains.map(function (s) { return '<span class="' + hClass(s.name) + '">' + esc(s.name.toUpperCase()) + (s.brightness ? ' (' + esc(s.brightness) + ')' : '') + '</span>'; }).join('') : '<span class="vcd">Vô chính diệu</span>') + '</span>' +
        '<span class="fs"><span class="ft">' + col(false) + '</span><span class="fx">' + col(true) + '</span></span>' +
        '<span class="fb"><span>TH.' + esc(h.tieuhan) + '</span><b>' + (trang ? esc(trang.name) : '') + '</b><span></span></span>' +
        '</button>';
    }
    // Tuần, Triệt: nhãn trên đường ranh giữa 2 cung
    [['Tuần', ch.tuan], ['Triệt', ch.triet]].forEach(function (x) {
      var a = POS[x[1][0]], b = POS[x[1][1]], top, left;
      if (a[1] === b[1]) { top = Math.max(a[0], b[0]) - 1; left = a[1] - 0.5; }
      else { top = a[0] - 0.5; left = Math.max(a[1], b[1]) - 1; }
      html += '<span class="tt-bar" style="top:' + (top * 25) + '%;left:' + (left * 25) + '%">' + x[0] + '</span>';
    });
    // đường tam phương tứ chính từ cung Mệnh
    var pt = function (id) { var q = POS[id]; return [Math.min(Math.max(2, q[1] - 1), q[1]) * 25, Math.min(Math.max(2, q[0] - 1), q[0]) * 25]; };
    var m = ch.menh, A = pt(m), B = pt(mod12(m + 4)), C = pt(mod12(m + 8)), D = pt(mod12(m + 6));
    html += '<svg class="tpl" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="' + [A, B, C].map(function (x) { return x.join(','); }).join(' ') + '"/><line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + D[0] + '" y2="' + D[1] + '"/></svg>';
    var tb = ch.thien_ban, ten = $('ten').value.trim();
    var sol = ch.solar.split(' '), lun = ch.lunar.split(' (')[0].split('/');
    html += '<div class="center fcen">' +
      '<div class="ftitle">Lá Số Tử Vi</div>' +
      '<table>' + (ten ? '<tr><th>Họ tên</th><td colspan="2">' + esc(ten) + '</td></tr>' : '') +
      '<tr><th>Năm</th><td>' + sol[0].split('/')[2] + ' (' + lun[2] + ')</td><td>' + esc(tb.nam) + '</td></tr>' +
      '<tr><th>Tháng</th><td>' + (+sol[0].split('/')[1]) + ' (' + (+lun[1]) + (ch.lunar_leap ? ' nhuận' : '') + ')</td><td>' + esc(tb.thang) + '</td></tr>' +
      '<tr><th>Ngày</th><td>' + (+sol[0].split('/')[0]) + ' (' + (+lun[0]) + ')</td><td>' + esc(tb.ngay) + '</td></tr>' +
      '<tr><th>Giờ</th><td>' + esc(sol[1] || ch.range) + '</td><td>' + esc(tb.gio) + '</td></tr>' +
      '<tr><th>Năm xem</th><td>' + esc(han.nam_xem) + ' (' + yx + ')</td><td>' + han.tuoi_mu + ' tuổi</td></tr>' +
      '<tr><th>Âm dương</th><td colspan="2">' + esc(tb.am_duong) + ' · ' + esc(tb.thuan_ly) + '</td></tr>' +
      '<tr><th>Bản mệnh</th><td colspan="2">' + esc(tb.ban_menh) + ' – ' + esc(ch.cuc_name) + '<br><small>(' + esc(tb.sinh_khac) + ')</small></td></tr>' +
      '<tr><th>Thân cư</th><td colspan="2">' + esc(ch.than_palace) + '</td></tr>' +
      (hoaDiff(ch) ? '<tr><th>Tứ Hóa</th><td colspan="2">Cách ' + st.hoa + '</td></tr>' : '') +
      '</table></div>';
    $('board').innerHTML = html;
    $('legend').hidden = false;
    $('legend').innerHTML = '<span><b class="hh">M</b>: Miếu <b class="hh">V</b>: Vượng <b class="hh">Đ</b>: Đắc <b class="hh">B</b>: Bình <b class="hh">H</b>: Hãm</span>' +
      '<span><i class="sw k"></i>Kim <i class="sw m"></i>Mộc <i class="sw t"></i>Thủy <i class="sw h"></i>Hỏa <i class="sw o"></i>Thổ · TH: tiểu hạn · Th.: tháng hạn năm xem</span>';
  }


  /* ---------- luận giải chi tiết (kho văn mẫu) ---------- */
  function renderLuanGiai() {
    var box = $('lgBody');
    if (!kho) { box.innerHTML = '<p class="empty">Đang tải…</p>'; return; }
    var r = window.LuanGiai.ghep(engChart(), kho, st.nhap), html = '';
    if (st.nhap) html += '<p class="lg-draft">Đang xem cả bản nháp chưa duyệt.</p>';
    var doan = function (m) {
      var t = '<div class="lg-item' + (m.duyet ? '' : ' draft') + '"><p><span class="tag-vm">Văn mẫu</span> ' + (m.muon ? '<span class="tag-muon">' + esc(m.muon) + '</span> ' : '') + esc(m.van_mau) + (m.van_can ? ' ' + esc(m.van_can) : '') + (m.duyet ? '' : ' <span class="tag-draft">nháp</span>') + '</p>';
      (m.trich || []).filter(function (q) { return q.duyet !== false || st.nhap; }).forEach(function (q) {
        t += '<p class="lg-q' + (q.nhom === 'B' ? ' b' : '') + '"><span class="tag-tr">Trích</span> ' + esc(q.nguyen_van) + (q.duyet === false ? ' <span class="tag-draft">nháp</span>' : '') + (q.dich ? '<br><i>Dịch: ' + esc(q.dich) + '</i>' : '') +
          '<br><small>Nguồn: ' + (q.url ? '<a href="' + esc(q.url) + '" rel="noopener" target="_blank">' + esc(q.nguon) + '</a>' : esc(q.nguon)) + (q.nhom === 'A' && q.dich ? ' · bản dịch do AI thực hiện' : '') + '</small></p>';
      });
      return t + '</div>';
    };
    html += '<h3 class="lg-part">Phần 1 · Luận 12 cung</h3>';
    r.phan1.forEach(function (p, i) {
      html += '<details class="lg-cung"' + (i === 0 ? ' open' : '') + '><summary>' + (i + 1) + '. Cung ' + esc(p.cung) + ' <small>(' + esc(p.chi) + ')</small></summary>' +
        (p.muc.length ? p.muc.map(doan).join('') : '<p class="empty">Chưa có dữ liệu.</p>') + '</details>';
    });
    html += '<h3 class="lg-part">Phần 2 · Theo chủ đề</h3>';
    r.phan2.forEach(function (p, i) {
      html += '<details class="lg-cung"><summary>' + (i + 1) + '. ' + esc(p.chu_de) + '</summary>' +
        (p.muc.length ? p.muc.map(doan).join('') : '<p class="empty">Chưa có dữ liệu.</p>') + '</details>';
    });
    box.innerHTML = html;
  }

  function render() { if (!st.cung) st.cung = chart().menh; writeHash(); renderTop(); if (st.view === 'day') renderFull(); else { renderBoard(); $('legend').hidden = true; } renderDetail(); renderLuanGiai(); }

  /* ---------- form ---------- */
  function initForm() {
    var f = $('f');
    f.h.innerHTML = Array.from({ length: 24 }, function (_, i) { return '<option value="' + i + '">' + i + ' giờ (' + CHI[Math.floor((i + 1) / 2) % 12 + 1] + (i === 23 ? ' muộn' : '') + ')</option>'; }).join('');
    f.mi.innerHTML = Array.from({ length: 60 }, function (_, i) { return '<option value="' + i + '">' + pad(i) + '</option>'; }).join('');
    f.h.value = '12'; f.mi.value = '0';
    if (st.inp) {
      var i = st.inp; f.d.value = i.d; f.m.value = i.m; f.y.value = i.y; f.h.value = i.h; f.mi.value = i.mi; f.nhuan.checked = !!i.leap;
      form.lich = i.am ? 'am' : 'duong'; form.gt = i.nam ? 'nam' : 'nu';
    }
    syncSeg();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = +f.d.value, m = +f.m.value, y = +f.y.value;
      if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1900 && y <= 2100)) { $('ferr').textContent = 'Ngày, tháng hoặc năm chưa hợp lệ (năm 1900–2100).'; return; }
      st.inp = { d: d, m: m, y: y, h: +f.h.value, mi: +f.mi.value, am: form.lich === 'am', leap: form.lich === 'am' && f.nhuan.checked, nam: form.gt === 'nam' };
      st.mode = 'nhap'; compute();
      if (st.mode !== 'nhap') return;
      st.cung = custom.menh; st.hoa = 'A'; render();
      if (window.innerWidth < 1000) $('formBox').open = false;
      if (window.innerWidth < 1000) $('board').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  function syncSeg() {
    document.querySelectorAll('[data-lich]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.lich === form.lich)); });
    document.querySelectorAll('[data-gt]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.gt === form.gt)); });
    $('nhuanBox').hidden = form.lich !== 'am';
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-g],[data-hoa],[data-c],[data-step],[data-lich],[data-gt],[data-mau],[data-view]');
    if (!t) return;
    if (t.dataset.lich) { form.lich = t.dataset.lich; syncSeg(); return; }
    if (t.dataset.gt) { form.gt = t.dataset.gt; syncSeg(); return; }
    if (!charts) return;
    if (t.dataset.view) { st.view = t.dataset.view; }
    else if (t.dataset.mau) { st.mode = 'mau'; st.inp = null; st.gio = 1; st.cung = charts[0].menh; $('ferr').textContent = ''; }
    else if (t.dataset.g) st.gio = +t.dataset.g;
    else if (t.dataset.hoa) st.hoa = t.dataset.hoa;
    else if (t.dataset.c) {
      st.cung = +t.dataset.c; render();
      if (window.innerWidth < 1000) $('detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    } else if (t.dataset.step) st.cung = mod12(st.cung + +t.dataset.step);
    render();
  });
  $('namXem').addEventListener('change', function () { st.nx = +this.value; render(); });
  $('ten').addEventListener('input', function () { if (st.view === 'day') renderFull(); });
  var viewTruocIn = null;
  $('inLg').addEventListener('change', function () { document.body.classList.toggle('in-lg', this.checked); });
  function moLuanGiai() { if ($('inLg').checked) document.querySelectorAll('.lg-cung').forEach(function (d) { d.open = true; }); }
  window.addEventListener('beforeprint', moLuanGiai);
  function truocIn() { moLuanGiai(); if (st.view !== 'day' && charts) { viewTruocIn = st.view; st.view = 'day'; renderTop(); renderFull(); } }
  function sauIn() { if (viewTruocIn) { st.view = viewTruocIn; viewTruocIn = null; render(); } }
  window.addEventListener('beforeprint', truocIn);
  window.addEventListener('afterprint', sauIn);
  $('btnIn').addEventListener('click', function () { truocIn(); setTimeout(function () { window.print(); }, 50); });
  window.addEventListener('hashchange', function () { readHash(); if (st.mode === 'nhap') compute(); render(); });

  function load(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ': ' + r.status); return r.json(); }); }
  readHash(); initForm();
  if (st.mode === 'nhap') { $('formBox').open = true; compute(); }
  load('data/laso-19012001.json').then(function (d) {
    charts = d;
    if (!st.cung) st.cung = chart().menh;
    render();
    return load('data/luan-giai-19012001.json');
  }).then(function (n) { notes = n.notes; renderDetail(); return load('data/luan-giai/van-mau.json'); })
    .then(function (k) { kho = k; renderLuanGiai(); })
    .catch(function (err) { $('board').innerHTML = '<p class="err">Không tải được dữ liệu: ' + esc(err.message) + '</p>'; });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
