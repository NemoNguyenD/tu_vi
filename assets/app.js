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

  var charts = null, notes = null, custom = null;
  var st = { mode: 'mau', gio: 1, hoa: 'A', cung: 0, inp: null };
  var form = { lich: 'duong', gt: 'nam' };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mod12(n) { return ((n - 1) % 12 + 12) % 12 + 1; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- URL ---------- */
  function readHash() {
    var p = new URLSearchParams(location.hash.slice(1));
    st.hoa = p.get('hoa') === 'B' ? 'B' : 'A';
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
    h += '&hoa=' + st.hoa + (st.cung ? '&cung=' + st.cung : '');
    if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h);
  }

  /* ---------- dữ liệu ---------- */
  function chart() { return st.mode === 'nhap' ? custom : charts[st.gio - 1]; }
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
    $('opts').hidden = !hoaDiff(ch);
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

  function render() { if (!st.cung) st.cung = chart().menh; writeHash(); renderTop(); renderBoard(); renderDetail(); }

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
    var t = e.target.closest('[data-g],[data-hoa],[data-c],[data-step],[data-lich],[data-gt],[data-mau]');
    if (!t) return;
    if (t.dataset.lich) { form.lich = t.dataset.lich; syncSeg(); return; }
    if (t.dataset.gt) { form.gt = t.dataset.gt; syncSeg(); return; }
    if (!charts) return;
    if (t.dataset.mau) { st.mode = 'mau'; st.inp = null; st.gio = 1; st.cung = charts[0].menh; $('ferr').textContent = ''; }
    else if (t.dataset.g) st.gio = +t.dataset.g;
    else if (t.dataset.hoa) st.hoa = t.dataset.hoa;
    else if (t.dataset.c) {
      st.cung = +t.dataset.c; render();
      if (window.innerWidth < 1000) $('detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    } else if (t.dataset.step) st.cung = mod12(st.cung + +t.dataset.step);
    render();
  });
  window.addEventListener('hashchange', function () { readHash(); if (st.mode === 'nhap') compute(); render(); });

  function load(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ': ' + r.status); return r.json(); }); }
  readHash(); initForm();
  if (st.mode === 'nhap') { $('formBox').open = true; compute(); }
  load('data/laso-19012001.json').then(function (d) {
    charts = d;
    if (!st.cung) st.cung = chart().menh;
    render();
    return load('data/luan-giai-19012001.json');
  }).then(function (n) { notes = n.notes; renderDetail(); })
    .catch(function (err) { $('board').innerHTML = '<p class="err">Không tải được dữ liệu: ' + esc(err.message) + '</p>'; });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
