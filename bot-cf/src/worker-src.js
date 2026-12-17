/* Bot Telegram Tử Vi — Cloudflare Worker (webhook: trả lời ngay; KV: danh sách đăng ký; Cron: bản tin).
   File này được build.js ghép sau các file assets/*.js (AmLich, AnSao, SaoLuu, LuanGiai) thành dist/worker.js.
   Biến môi trường:
     TELEGRAM_BOT_TOKEN (secret) · WEBHOOK_SECRET (secret, chuỗi tự đặt, chỉ chữ/số/_-)
     WEB_URL (mặc định https://nemonguyend.github.io/tu_vi/) · BATCH (số người/lượt bản tin, mặc định 3)
     KV binding: DB
   Lời giải: chỉ ghép văn mẫu + câu trích sách đã duyệt (data/luan-giai/van-mau-bot.json); không có lời bình do máy viết. */
const AL = globalThis.AmLich, AS = globalThis.AnSao, SL = globalThis.SaoLuu, LG = globalThis.LuanGiai;
const CHI = AS.CHI;
const WEB_MAC_DINH = 'https://nemonguyend.github.io/tu_vi/';
const NGUON_CU = 'https://raw.githubusercontent.com/NemoNguyenD/tu_vi/main/bot/dang-ky.json';
const pad = n => (n < 10 ? '0' : '') + n;
const CUOI = 'Lời giải là luận lá số gốc cho cung hạn đi qua (văn mẫu + sách), không phải lời đoán riêng cho tuần/tháng.';

/* ================= Telegram ================= */
async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const j = await r.json();
  if (!j.ok) throw new Error(`${method}: ${j.description || r.status}`);
  return j.result;
}
async function send(env, chatId, text, opt) {
  // Telegram giới hạn 4096 ký tự/tin → tách theo dòng
  const parts = []; let cur = '';
  for (const line of text.split('\n')) { if ((cur + line).length > 3900) { parts.push(cur); cur = ''; } cur += line + '\n'; }
  if (cur.trim()) parts.push(cur);
  let last;
  for (let i = 0; i < parts.length; i++) {
    const b = { chat_id: chatId, text: parts[i], disable_web_page_preview: true };
    if (opt && opt.replyTo && i === 0) b.reply_parameters = { message_id: opt.replyTo, allow_sending_without_reply: true };
    if (opt && opt.markup && i === parts.length - 1) b.reply_markup = opt.markup;
    last = await tg(env, 'sendMessage', b);
  }
  return last;
}
async function sua(env, chatId, msgId, text, markup) {
  const b = { chat_id: chatId, message_id: msgId, text, disable_web_page_preview: true };
  if (markup) b.reply_markup = markup;
  try { return await tg(env, 'editMessageText', b); }
  catch (e) { if (!/not modified/.test(e.message)) throw e; }
}

/* ================= KV ================= */
async function docDS(env) { return (await env.DB.get('dk', 'json')) || []; }
async function ghiDS(env, ds) { await env.DB.put('dk', JSON.stringify(ds)); }
const khoaWz = (chat, uid) => `wz:${chat}:${uid}`;
async function docWz(env, chat, uid) { return await env.DB.get(khoaWz(chat, uid), 'json'); }
async function ghiWz(env, chat, uid, st) { await env.DB.put(khoaWz(chat, uid), JSON.stringify(st), { expirationTtl: 3600 }); }
async function xoaWz(env, chat, uid) { await env.DB.delete(khoaWz(chat, uid)); }

/* Kho luận giải gọn: tải từ GitHub Pages, giữ trong bộ nhớ isolate 1 giờ */
let KHO = null, KHO_T = 0;
async function kho(env) {
  if (KHO && Date.now() - KHO_T < 3600e3) return KHO;
  try {
    const r = await fetch((env.WEB_URL || WEB_MAC_DINH) + 'data/luan-giai/van-mau-bot.json', { cf: { cacheTtl: 600, cacheEverything: true } });
    if (r.ok) { KHO = await r.json(); KHO_T = Date.now(); }
  } catch (e) { console.log('Không tải được kho luận giải', e.message); }
  return KHO || { muc: [] };
}

/* ================= ngày giờ, lá số, bản tin ================= */
function nowVN(t) {
  const v = new Date((t ? new Date(t) : new Date()).getTime() + 7 * 3600e3);
  return { d: v.getUTCDate(), m: v.getUTCMonth() + 1, y: v.getUTCFullYear(), wd: v.getUTCDay(), jd: AL.jdFromDate(v.getUTCDate(), v.getUTCMonth() + 1, v.getUTCFullYear()) };
}
function jd2(jd) { const [d, m, y] = AL.jdToDate(jd); return { d, m, y }; }
function fmtD(o) { return pad(o.d) + '/' + pad(o.m) + '/' + o.y; }
function fmtAm(l) { return pad(l.d) + '/' + pad(l.m) + (l.leap ? ' nhuận' : ''); }
const chiGio = h => CHI[Math.floor((h + 1) / 2) % 12 + 1];
function gioTxt(r) { return r.mi == null ? `${r.h}h (giờ ${chiGio(r.h)})` : `${pad(r.h)}:${pad(r.mi)}`; }
function inpOf(r) { return { d: r.d, m: r.m, y: r.y, h: r.h, mi: r.mi || 0, am: !!r.am, leap: !!r.leap, nam: !!r.nam }; }
function moTa(r) { return `${r.ten} (${r.nam ? 'Nam' : 'Nữ'}, ${pad(r.d)}/${pad(r.m)}/${r.y}${r.am ? ' âm' + (r.leap ? ' nhuận' : '') : ''} ${gioTxt(r)})`; }
function link(env, r) {
  return (env.WEB_URL || WEB_MAC_DINH) + '#ns=' + r.y + '-' + pad(r.m) + '-' + pad(r.d) + 'T' + pad(r.h) + ':' + pad(r.mi || 0) +
    '&lich=' + (r.am ? 'am' : 'duong') + (r.am && r.leap ? '&nhuan=1' : '') + '&gt=' + (r.nam ? 'nam' : 'nu');
}
function cungTxt(c) { return c ? `${c.palace} (${c.chi})` : '—'; }

function loiGiaiCung(lg, nhan, c, chiTiet) {
  const p = lg.phan1.find(x => x.cung === c.palace);
  const out = [`📖 ${nhan} ở ${cungTxt(c)} – luận lá số gốc:`];
  if (!p || !p.muc.length) { out.push('• Sách chưa có mục cho cung này.'); return out; }
  p.muc.forEach(m => {
    out.push('• ' + (m.muon ? '[' + m.muon + '] ' : '') + m.van_mau + (m.van_can ? ' ' + m.van_can : ''));
    if (!chiTiet || !m.trich) return;
    const q = m.trich;
    out.push(`  “${q.t}” — ${q.n}`);
  });
  return out;
}
function khoiNguoi(r, jdA, jdB, chiTiet, kh) {
  const chart = AS.lapLaSo(inpOf(r));
  const o0 = jd2(jdA), first = SL.hanNgay(chart, o0.d, o0.m, o0.y, r.h);
  const lines = [`👤 ${moTa(r)}`, `Đại hạn: ${cungTxt(first.dai_han)} · Tiểu hạn: ${cungTxt(first.tieu_han)}`];
  let last = null; const nh = [];
  for (let jd = jdA; jd <= jdB; jd++) {
    const o = jd2(jd), h = SL.hanNgay(chart, o.d, o.m, o.y, r.h);
    const key = h.nguyet_han.id + '|' + h.nam_xem;
    if (key !== last) { nh.push({ from: o, h }); last = key; }
  }
  if (nh.length === 1) lines.push(`Nguyệt hạn: ${cungTxt(nh[0].h.nguyet_han)}`);
  else nh.forEach(x => lines.push(`Nguyệt hạn từ ${pad(x.from.d)}/${pad(x.from.m)}: ${cungTxt(x.h.nguyet_han)}${x.h.nam_xem !== first.nam_xem ? ' (năm ' + x.h.nam_xem + ')' : ''}`));
  const years = [];
  nh.forEach(x => { if (!years.find(y => y.nam === x.h.nam_xem)) years.push({ nam: x.h.nam_xem, h: x.h }); });
  const lg = LG.ghep(chart, kh, false), daIn = {};
  nh.forEach(x => { const c = x.h.nguyet_han; if (daIn[c.palace]) return; daIn[c.palace] = 1; lines.push(...loiGiaiCung(lg, 'Nguyệt hạn', c, chiTiet)); });
  if (chiTiet) years.forEach(y => {
    const c = y.h.tieu_han; if (daIn['t' + c.palace]) return; daIn['t' + c.palace] = 1;
    lines.push(...loiGiaiCung(lg, 'Tiểu hạn' + (years.length > 1 ? ' năm ' + y.nam : ''), c, chiTiet));
  });
  return lines.join('\n');
}
function tuanTiep(now) { const t = ((8 - now.wd) % 7) || 7; return [now.jd + t, now.jd + t + 6]; }
function tuanNay(now) { const back = (now.wd + 6) % 7; return [now.jd - back, now.jd - back + 6]; }
function thangAmChua(jd) { const o = jd2(jd), r = AL.lunarMonthRange(o.d, o.m, o.y, 7); return [r.startJd, r.endJd]; }
function tieuDe(kieu, a, b) {
  const oa = jd2(a), ob = jd2(b);
  if (kieu === 'tuan') {
    const la = AL.solar2lunar(oa.d, oa.m, oa.y), lb = AL.solar2lunar(ob.d, ob.m, ob.y);
    return `📅 BẢN TIN TUẦN ${fmtD(oa)} – ${fmtD(ob)}\n(âm lịch ${fmtAm(la)} – ${fmtAm(lb)})`;
  }
  const l = AL.solar2lunar(oa.d, oa.m, oa.y);
  const can = AS.CAN[(l.y + 6) % 10 + 1], chi = CHI[(l.y + 8) % 12 + 1];
  let s = `🌙 BẢN TIN THÁNG ${l.m}${l.leap ? ' NHUẬN' : ''} ÂM LỊCH (năm ${can} ${chi})\nTừ ${fmtD(oa)} đến ${fmtD(ob)} dương lịch`;
  if (l.leap) s += `\n(Tháng nhuận: 15 ngày đầu tính hạn như tháng ${l.m}, từ ngày 16 như tháng ${l.m % 12 + 1})`;
  return s;
}
function banTinMot(r, kieu, a, b, chiTiet, kh, coTieuDe) {
  let body;
  try { body = khoiNguoi(r, a, b, chiTiet, kh); } catch (e) { body = `👤 ${moTa(r)}\nLỗi lập lá số: ${e.message}`; }
  return (coTieuDe ? tieuDe(kieu, a, b) + '\n\n' : '') + body + '\n\n' + CUOI;
}

/* ================= đọc ngày giờ dễ dãi ================= */
const boDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
function docNgay(s) {
  const m = String(s).match(/(\d{1,2})\s*[\/\-. ]\s*(\d{1,2})\s*[\/\-. ]\s*(\d{4})/);
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3];
  if (d < 1 || d > 31 || mo < 1 || mo > 12 || y < 1900 || y > 2100) return null;
  return { d, m: mo, y, raw: m[0] };
}
/* "/dangky 24/7/2001 16h12 nữ Hạnh", "24-07-2001 4h chiều nu âm", thứ tự tuỳ ý */
function docDangKy(args, from) {
  let s = ' ' + String(args || '').trim() + ' ';
  const out = {};
  const n = docNgay(s);
  if (n) { out.d = n.d; out.m = n.m; out.y = n.y; s = s.replace(n.raw, ' '); }
  const g = s.match(/(?:^|\s)(\d{1,2})\s*(?::|h|g|giờ|gio)\s*(\d{1,2})?(?:\s*(?:p|phút|phut))?(?=\s|$)/i);
  if (g) {
    let h = +g[1]; const mi = g[2] != null ? +g[2] : null;
    const sau = boDau(s.slice(s.indexOf(g[0]) + g[0].length, s.indexOf(g[0]) + g[0].length + 8)).toLowerCase();
    if (/^\s*(chieu|toi)/.test(sau) && h < 12) h += 12;
    if (h < 24 && (mi == null || mi < 60)) { out.h = h; out.mi = mi; }
    s = s.replace(g[0], ' ').replace(/(?:^|\s)(sáng|sang|chiều|chieu|tối|toi|trưa|trua)(?=\s|$)/i, ' ');
  }
  const t = s.split(/\s+/).filter(Boolean), ten = [];
  for (const w of t) {
    const k = boDau(w).toLowerCase();
    if (k === 'nu' || k === 'nugioi' || k === 'gioi') { if (k !== 'gioi') out.nam = false; continue; }
    if (k === 'nam') { out.nam = true; continue; }
    if (k === 'am' || k === 'amlich') { out.am = true; continue; }
    if (k === 'lich') continue;
    if (k === 'duong' || k === 'duonglich') { out.am = false; continue; }
    if (k === 'nhuan') { out.leap = true; continue; }
    ten.push(w);
  }
  if (ten.length) out.ten = ten.join(' ').slice(0, 40);
  out.ten = out.ten || tenTG(from);
  if (out.am == null && out.d != null && out.h != null && out.nam != null) out.am = false;
  if (!out.am) out.leap = false;
  return out;
}
const tenTG = f => ([f && f.first_name, f && f.last_name].filter(Boolean).join(' ') || 'Bạn').slice(0, 40);
const du = r => r.d != null && r.h != null && r.nam != null && r.am != null;

/* ================= đăng ký từng bước (nút bấm) ================= */
const BUOC = { ngay: 1, gio: 2, lich: 3, gt: 4, xn: 5 };
function nutGio(uid) {
  const rows = [];
  for (let r = 0; r < 6; r++) {
    const row = [];
    for (let c = 0; c < 4; c++) { const h = r * 4 + c; row.push({ text: `${h}h ${chiGio(h)}`, callback_data: `w|${uid}|h|${h}` }); }
    rows.push(row);
  }
  rows.push([{ text: '❌ Hủy', callback_data: `w|${uid}|x` }]);
  return { inline_keyboard: rows };
}
const nutLich = uid => ({ inline_keyboard: [[{ text: '☀️ Dương lịch', callback_data: `w|${uid}|l|duong` }, { text: '🌙 Âm lịch', callback_data: `w|${uid}|l|am` }], [{ text: '🌙 Âm lịch – tháng nhuận', callback_data: `w|${uid}|l|nhuan` }], [{ text: '❌ Hủy', callback_data: `w|${uid}|x` }]] });
const nutGT = uid => ({ inline_keyboard: [[{ text: '👨 Nam', callback_data: `w|${uid}|g|nam` }, { text: '👩 Nữ', callback_data: `w|${uid}|g|nu` }], [{ text: '❌ Hủy', callback_data: `w|${uid}|x` }]] });
const nutXN = uid => ({ inline_keyboard: [[{ text: '✅ Lưu', callback_data: `w|${uid}|ok` }, { text: '✏️ Đổi tên', callback_data: `w|${uid}|ten` }], [{ text: '↩️ Làm lại', callback_data: `w|${uid}|lai` }, { text: '❌ Hủy', callback_data: `w|${uid}|x` }]] });
const nutSau = (env, r) => ({ inline_keyboard: [[{ text: '📅 Tuần này', callback_data: 'tb|tuan' }, { text: '🌙 Tháng này', callback_data: 'tb|thang' }], [{ text: '🔗 Xem lá số trên web', url: link(env, r) }]] });
const hoiReply = ph => ({ force_reply: true, selective: true, input_field_placeholder: ph });

function buocKe(st) {
  if (st.d == null) return 'ngay';
  if (st.h == null) return 'gio';
  if (st.am == null) return 'lich';
  if (st.nam == null) return 'gt';
  return 'xn';
}
function tomTat(st) {
  return `${st.ten} · ${st.nam == null ? '?' : st.nam ? 'Nam' : 'Nữ'} · ${st.d != null ? pad(st.d) + '/' + pad(st.m) + '/' + st.y : '?'}` +
    `${st.am ? ' âm' + (st.leap ? ' nhuận' : '') : st.am === false ? ' dương' : ''} · ${st.h != null ? gioTxt(st) : '?'}`;
}
/* Gửi/sửa tin cho bước tiếp theo. msgId: tin nút bấm đang dùng (sửa tại chỗ) */
async function hoiBuoc(env, chat, uid, st, replyTo, msgId) {
  const b = buocKe(st);
  st.buoc = b;
  const dau = `📝 Đăng ký lá số – ${st.ten}\n`;
  if (b === 'ngay') {
    const m = await send(env, chat, dau + `Bước 1/4: trả lời tin này bằng NGÀY SINH (vd 24/07/2001).`, { replyTo, markup: hoiReply('dd/mm/yyyy') });
    st.msg = m.message_id;
  } else {
    const txt = b === 'gio' ? `Bước 2/4: chọn GIỜ SINH (giờ đồng hồ, không cần phút):`
      : b === 'lich' ? `Bước 3/4: ngày ${pad(st.d)}/${pad(st.m)}/${st.y} là:`
      : b === 'gt' ? `Bước 4/4: giới tính:`
      : `Kiểm tra lại:\n${tomTat(st)}`;
    const mk = b === 'gio' ? nutGio(uid) : b === 'lich' ? nutLich(uid) : b === 'gt' ? nutGT(uid) : nutXN(uid);
    if (msgId) { await sua(env, chat, msgId, dau + txt, mk); st.msg = msgId; }
    else { const m = await send(env, chat, dau + txt, { replyTo, markup: mk }); st.msg = m.message_id; }
  }
  await ghiWz(env, chat, uid, st);
}
async function luu(env, chat, uid, st) {
  const ds = await docDS(env);
  const rec = { chat_id: chat, user_id: uid, d: st.d, m: st.m, y: st.y, h: st.h, mi: st.mi == null ? null : st.mi, nam: st.nam, am: !!st.am, leap: !!(st.am && st.leap), ten: st.ten, ngay_dk: fmtD(nowVN()) };
  if (!rec.am) { const [d2, m2] = AL.jdToDate(AL.jdFromDate(rec.d, rec.m, rec.y)); if (d2 !== rec.d || m2 !== rec.m) throw new Error(`Ngày dương ${pad(rec.d)}/${pad(rec.m)}/${rec.y} không có thật`); }
  else if (rec.d > 30) throw new Error('Ngày âm chỉ từ 1 đến 30');
  AS.lapLaSo(inpOf(rec)); // ném lỗi nếu ngày âm/tháng nhuận không có thật
  const i = ds.findIndex(r => r.chat_id === chat && r.user_id === uid);
  if (i >= 0) ds.splice(i, 1, rec); else ds.push(rec);
  await ghiDS(env, ds);
  return { rec, moi: i < 0 };
}

/* ================= lệnh ================= */
const HELP = [
  'Lệnh:',
  '/dangky — đăng ký bằng nút bấm (hoặc gõ nhanh: /dangky 24/07/2001 16h12 nữ Hạnh)',
  '/tuannay — bản tin tuần này của bạn',
  '/thangnay — bản tin tháng âm này của bạn',
  '/laso — link lá số trên web',
  '/ds — ai đã đăng ký trong nhóm',
  '/huy — hủy đăng ký của bạn',
  'Bản tin tự động: 19h Chủ nhật (tuần tới) và 19h hôm trước mùng 1 âm (tháng âm).'
].join('\n');

async function xuLyLenh(env, msg) {
  const text = (msg.text || '').trim();
  const m = text.match(/^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/);
  if (!m) return;
  const cmd = m[1].toLowerCase(), args = m[2], chat = msg.chat.id, uid = msg.from && msg.from.id;
  const rep = { replyTo: msg.message_id };
  if (cmd === 'dangky') {
    const st = docDangKy(args, msg.from);
    if (du(st)) {
      try { const { rec, moi } = await luu(env, chat, uid, st); await xoaWz(env, chat, uid); return send(env, chat, `✅ Đã ${moi ? 'đăng ký' : 'cập nhật'}: ${moTa(rec)}`, Object.assign({ markup: nutSau(env, rec) }, rep)); }
      catch (e) { return send(env, chat, `⚠️ ${e.message}. Thử lại bằng /dangky (không kèm gì) để chọn từng bước.`, rep); }
    }
    return hoiBuoc(env, chat, uid, st, msg.message_id);
  }
  const ds = await docDS(env), mine = ds.find(r => r.chat_id === chat && r.user_id === uid);
  if (cmd === 'huy') {
    if (!mine) return send(env, chat, 'Bạn chưa đăng ký trong nhóm này.', rep);
    ds.splice(ds.indexOf(mine), 1); await ghiDS(env, ds);
    return send(env, chat, 'Đã hủy đăng ký và xóa thông tin của bạn.', rep);
  }
  if (cmd === 'ds') {
    const o = ds.filter(r => r.chat_id === chat);
    return send(env, chat, o.length ? `Đã đăng ký (${o.length}):\n` + o.map((r, i) => `${i + 1}. ${moTa(r)}`).join('\n') : 'Chưa ai đăng ký trong nhóm này. Gõ /dangky', rep);
  }
  if (cmd === 'tuannay' || cmd === 'thangnay' || cmd === 'laso') {
    if (!mine) return send(env, chat, 'Bạn chưa đăng ký. Gõ /dangky để đăng ký bằng nút bấm.', rep);
    if (cmd === 'laso') return send(env, chat, link(env, mine), rep);
    return guiBanTinRieng(env, chat, mine, cmd === 'tuannay' ? 'tuan' : 'thang', msg.message_id);
  }
  if (cmd === 'help' || cmd === 'start' || cmd === 'giup') return send(env, chat, HELP, rep);
}
async function guiBanTinRieng(env, chat, r, kieu, replyTo) {
  const now = nowVN(), [a, b] = kieu === 'tuan' ? tuanNay(now) : thangAmChua(now.jd);
  return send(env, chat, banTinMot(r, kieu, a, b, true, await kho(env), true), { replyTo });
}

/* Tin trả lời vào tin hỏi của bot (ngày sinh / tên) */
async function xuLyTraLoi(env, msg) {
  const chat = msg.chat.id, uid = msg.from && msg.from.id;
  const st = await docWz(env, chat, uid);
  if (!st || !(st.buoc === 'ngay' || st.buoc === 'ten')) return;
  const rep = { replyTo: msg.message_id };
  if (st.buoc === 'ngay') {
    const n = docNgay(msg.text || '');
    if (!n) { const m = await send(env, chat, 'Ngày chưa đúng. Trả lời tin này bằng ngày sinh dạng 24/07/2001.', Object.assign({ markup: hoiReply('dd/mm/yyyy') }, rep)); st.msg = m.message_id; return ghiWz(env, chat, uid, st); }
    Object.assign(st, { d: n.d, m: n.m, y: n.y });
    return hoiBuoc(env, chat, uid, st, msg.message_id);
  }
  st.ten = String(msg.text || '').trim().slice(0, 40) || st.ten;
  st.buoc = 'xn';
  return hoiBuoc(env, chat, uid, st, msg.message_id);
}

async function xuLyNut(env, cq) {
  const data = cq.data || '', chat = cq.message && cq.message.chat.id, uid = cq.from.id, mid = cq.message && cq.message.message_id;
  const tl = (text, alert) => tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text, show_alert: !!alert }).catch(() => {});
  const p = data.split('|');
  if (p[0] === 'tb') {
    const mine = (await docDS(env)).find(r => r.chat_id === chat && r.user_id === uid);
    if (!mine) return tl('Bạn chưa đăng ký trong nhóm này. Gõ /dangky', true);
    await tl('Đang lập bản tin…');
    return guiBanTinRieng(env, chat, mine, p[1] === 'thang' ? 'thang' : 'tuan', mid);
  }
  if (p[0] !== 'w') return tl('');
  if (String(uid) !== p[1]) return tl('Nút này của người khác. Gõ /dangky để đăng ký cho bạn.', true);
  const st = await docWz(env, chat, uid);
  if (!st) { await tl('Phiên đăng ký đã hết hạn, gõ lại /dangky', true); return sua(env, chat, mid, '⌛ Phiên đăng ký đã hết hạn. Gõ /dangky để làm lại.'); }
  const k = p[2], v = p[3];
  if (k === 'x') { await xoaWz(env, chat, uid); await tl('Đã hủy'); return sua(env, chat, mid, '❌ Đã hủy đăng ký.'); }
  if (k === 'h') st.h = +v, st.mi = null;
  else if (k === 'l') { st.am = v !== 'duong'; st.leap = v === 'nhuan'; }
  else if (k === 'g') st.nam = v === 'nam';
  else if (k === 'lai') { const ten = st.ten; await sua(env, chat, mid, '↩️ Làm lại từ đầu…'); await tl(''); return hoiBuoc(env, chat, uid, { ten }, mid); }
  else if (k === 'ten') {
    await tl('');
    const m = await send(env, chat, `✏️ Trả lời tin này bằng tên muốn hiển thị (hiện tại: ${st.ten}).`, { replyTo: mid, markup: hoiReply('Tên') });
    st.buoc = 'ten'; st.msg = m.message_id; return ghiWz(env, chat, uid, st);
  } else if (k === 'ok') {
    try {
      const { rec, moi } = await luu(env, chat, uid, st);
      await xoaWz(env, chat, uid); await tl('Đã lưu');
      return sua(env, chat, mid, `✅ Đã ${moi ? 'đăng ký' : 'cập nhật'}: ${moTa(rec)}\nBản tin tự động: 19h Chủ nhật và 19h hôm trước mùng 1 âm.`, nutSau(env, rec));
    } catch (e) { await tl(e.message, true); st.am = null; st.leap = false; return hoiBuoc(env, chat, uid, st, null, mid); }
  }
  await tl('');
  return hoiBuoc(env, chat, uid, st, null, mid);
}

/* ================= bản tin tự động (Cron, theo lượt để vừa giới hạn CPU gói miễn phí) ================= */
function viecHomNay(now, ep) {
  const jobs = [];
  if (ep === 'tuan' || (!ep && now.wd === 0)) jobs.push(['tuan', ...tuanTiep(now)]);
  const mai = jd2(now.jd + 1), lm = AL.solar2lunar(mai.d, mai.m, mai.y, 7);
  if (ep === 'thang' || (!ep && lm.d === 1)) jobs.push(['thang', ...thangAmChua(now.jd + 1)]);
  return jobs;
}
async function chayBanTin(env, t, ep) {
  const now = nowVN(t), hom = fmtD(now) + (ep ? ':' + ep : '');
  let st = await env.DB.get('bantin', 'json');
  if (!st || st.ngay !== hom) {
    const ds = await docDS(env), q = [];
    for (const [kieu, a, b] of viecHomNay(now, ep)) {
      const chats = [...new Set(ds.map(r => r.chat_id))];
      for (const c of chats) { q.push({ tieu_de: 1, kieu, a, b, chat: c }); ds.filter(r => r.chat_id === c).forEach(r => q.push({ kieu, a, b, chat: c, user: r.user_id })); }
    }
    st = { ngay: hom, q, moi: 1 };
  }
  if (!st.q.length) { if (st.moi) { delete st.moi; await env.DB.put('bantin', JSON.stringify(st), { expirationTtl: 3 * 86400 }); } return 0; }
  delete st.moi;
  const n = Math.max(1, +(env.BATCH || 3)), kh = await kho(env), ds = await docDS(env);
  let lam = 0;
  while (st.q.length && lam < n) {
    const it = st.q.shift();
    try {
      if (it.tieu_de) { await send(env, it.chat, tieuDe(it.kieu, it.a, it.b)); continue; }
      const r = ds.find(x => x.chat_id === it.chat && x.user_id === it.user);
      if (r) { await send(env, it.chat, banTinMot(r, it.kieu, it.a, it.b, false, kh, false)); lam++; }
    } catch (e) { console.log('Gửi bản tin lỗi', it.chat, e.message); }
  }
  await env.DB.put('bantin', JSON.stringify(st), { expirationTtl: 3 * 86400 });
  return st.q.length;
}

/* ================= cài đặt: đặt webhook + chuyển danh sách cũ ================= */
async function caiDat(env, url) {
  const out = [];
  const hook = new URL('/telegram', url).toString();
  await tg(env, 'setWebhook', { url: hook, secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: false });
  out.push('✅ Đã nối webhook: ' + hook);
  await tg(env, 'setMyCommands', { commands: [
    { command: 'dangky', description: 'Đăng ký lá số (nút bấm)' }, { command: 'tuannay', description: 'Bản tin tuần này' },
    { command: 'thangnay', description: 'Bản tin tháng âm này' }, { command: 'laso', description: 'Link lá số' },
    { command: 'ds', description: 'Ai đã đăng ký' }, { command: 'huy', description: 'Hủy đăng ký' }, { command: 'help', description: 'Hướng dẫn' }] });
  out.push('✅ Đã đặt menu lệnh');
  const ds = await docDS(env);
  if (!ds.length) {
    try {
      const r = await fetch(NGUON_CU);
      const cu = r.ok ? await r.json() : [];
      if (Array.isArray(cu) && cu.length) { await ghiDS(env, cu); out.push(`✅ Chuyển ${cu.length} đăng ký từ bản GitHub cũ`); }
      else out.push('ℹ️ Không có đăng ký cũ để chuyển');
    } catch (e) { out.push('⚠️ Không đọc được đăng ký cũ: ' + e.message); }
  } else out.push(`ℹ️ KV đang có ${ds.length} đăng ký (không chuyển lại)`);
  const kh = await kho(env);
  out.push(kh.muc.length ? `✅ Đọc được kho luận giải: ${kh.muc.length} mục` : '⚠️ Chưa đọc được kho luận giải (kiểm tra WEB_URL, file data/luan-giai/van-mau-bot.json)');
  return out.join('\n');
}

/* ================= điểm vào ================= */
const traText = (s, code) => new Response(s, { status: code || 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!env.TELEGRAM_BOT_TOKEN || !env.WEBHOOK_SECRET || !env.DB) return traText('Thiếu cấu hình: TELEGRAM_BOT_TOKEN, WEBHOOK_SECRET hoặc KV binding DB', 500);
    if (req.method === 'POST' && url.pathname === '/telegram') {
      if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return traText('forbidden', 403);
      let u;
      try { u = await req.json(); } catch (e) { return traText('ok'); }
      try {
        if (u.callback_query) await xuLyNut(env, u.callback_query);
        else if (u.message && /^\//.test(u.message.text || '')) await xuLyLenh(env, u.message);
        else if (u.message && u.message.reply_to_message && u.message.text) await xuLyTraLoi(env, u.message);
      } catch (e) {
        console.log('Lỗi xử lý', e.stack || e.message);
        const chat = (u.message && u.message.chat.id) || (u.callback_query && u.callback_query.message && u.callback_query.message.chat.id);
        if (chat) await send(env, chat, '⚠️ Có lỗi, thử lại sau ít phút.').catch(() => {});
      }
      return traText('ok'); // luôn 200 để Telegram không gửi lại
    }
    if (url.searchParams.get('key') !== env.WEBHOOK_SECRET) return traText('Bot Tử Vi đang chạy.');
    if (url.pathname === '/setup') {
      try { return traText(await caiDat(env, req.url)); } catch (e) { return traText('Lỗi: ' + e.message, 500); }
    }
    if (url.pathname === '/thu-ban-tin') {
      const k = url.searchParams.get('kieu') === 'thang' ? 'thang' : 'tuan';
      const con = await chayBanTin(env, Date.now(), k);
      return traText(`Đã gửi 1 lượt bản tin ${k}. Còn ${con} mục — mở lại link này để gửi tiếp.`);
    }
    return traText('Không có trang này', 404);
  },
  async scheduled(ev, env, ctx) {
    ctx.waitUntil(chayBanTin(env, ev.scheduledTime));
  }
};
export const _test = { docDangKy, docNgay, banTinMot, tuanNay, thangAmChua, nowVN, chayBanTin, viecHomNay };
