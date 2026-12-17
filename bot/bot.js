#!/usr/bin/env node
/* Bot Telegram Tử Vi — chạy bằng GitHub Actions, không cần máy chủ, không thư viện ngoài (Node 18+).
   node bot/bot.js poll     : đọc tin mới (getUpdates), trả lời lệnh, cập nhật đăng ký
   node bot/bot.js bantin   : gửi bản tin tuần (Chủ nhật) / tháng (hôm trước mùng 1 âm) vào group
   node bot/bot.js bantin tuan|thang : gửi ngay (để thử)
   Biến môi trường: TELEGRAM_BOT_TOKEN (bắt buộc), WEB_URL, BOT_DATA_DIR, BOT_NOW (ISO, để test).
   Lời giải: chỉ ghép văn mẫu + câu trích sách đã duyệt (data/luan-giai/van-mau.json) của cung hạn đi qua; không có lời bình do máy viết. */
'use strict';
const fs = require('fs'), path = require('path');
const AL = require('../assets/am-lich.js'), AS = require('../assets/an-sao.js'), SL = require('../assets/sao-luu.js'), LG = require('../assets/luan-giai.js');
const KHO = readJsonSafe(path.join(__dirname, '..', 'data', 'luan-giai', 'van-mau.json'));
function readJsonSafe(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return { muc: [] }; } }

const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const WEB_URL = process.env.WEB_URL || 'https://nemonguyend.github.io/tu_vi/';
const DATA_DIR = process.env.BOT_DATA_DIR || __dirname;
const F_DK = path.join(DATA_DIR, 'dang-ky.json'), F_TT = path.join(DATA_DIR, 'trang-thai.json');
const CHI = AS.CHI;
const pad = n => (n < 10 ? '0' : '') + n;

function readJson(f, def) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return def; } }
function writeJson(f, v) { fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n'); }

/* ---------- Telegram ---------- */
async function tg(method, body) {
  if (!TOKEN) throw new Error('Thiếu TELEGRAM_BOT_TOKEN');
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const j = await r.json();
  if (!j.ok) throw new Error(`${method}: ${j.description || r.status}`);
  return j.result;
}
async function send(chatId, text, replyTo) {
  // Telegram giới hạn 4096 ký tự/tin
  const parts = []; let cur = '';
  for (const line of text.split('\n')) { if ((cur + line).length > 3900) { parts.push(cur); cur = ''; } cur += line + '\n'; }
  if (cur.trim()) parts.push(cur);
  for (let i = 0; i < parts.length; i++) {
    const b = { chat_id: chatId, text: parts[i], disable_web_page_preview: true };
    if (replyTo && i === 0) b.reply_parameters = { message_id: replyTo, allow_sending_without_reply: true };
    await tg('sendMessage', b);
  }
}

/* ---------- ngày giờ Việt Nam ---------- */
function nowVN() {
  const t = process.env.BOT_NOW ? new Date(process.env.BOT_NOW) : new Date();
  const v = new Date(t.getTime() + 7 * 3600e3);
  return { d: v.getUTCDate(), m: v.getUTCMonth() + 1, y: v.getUTCFullYear(), wd: v.getUTCDay(), jd: AL.jdFromDate(v.getUTCDate(), v.getUTCMonth() + 1, v.getUTCFullYear()) };
}
function jd2(jd) { const [d, m, y] = AL.jdToDate(jd); return { d, m, y }; }
function fmtD(o) { return pad(o.d) + '/' + pad(o.m) + '/' + o.y; }
function fmtAm(l) { return pad(l.d) + '/' + pad(l.m) + (l.leap ? ' nhuận' : ''); }

/* ---------- lá số ---------- */
function inpOf(r) { return { d: r.d, m: r.m, y: r.y, h: r.h, mi: r.mi, am: !!r.am, leap: !!r.leap, nam: !!r.nam }; }
function moTa(r) { return `${r.ten} (${r.nam ? 'Nam' : 'Nữ'}, ${pad(r.d)}/${pad(r.m)}/${r.y}${r.am ? ' âm' + (r.leap ? ' nhuận' : '') : ''} ${pad(r.h)}:${pad(r.mi)})`; }
function link(r) {
  return WEB_URL + '#ns=' + r.y + '-' + pad(r.m) + '-' + pad(r.d) + 'T' + pad(r.h) + ':' + pad(r.mi) +
    '&lich=' + (r.am ? 'am' : 'duong') + (r.am && r.leap ? '&nhuan=1' : '') + '&gt=' + (r.nam ? 'nam' : 'nu');
}
function cungTxt(c) { return c ? `${c.palace} (${c.chi})` : '—'; }

/* Khối nội dung cho 1 người trong khoảng [jdA, jdB] */
/* Luận giải lá số gốc của 1 cung (mục đã duyệt); chiTiet = kèm 1 câu trích sách tiếng Việt mỗi mục */
function loiGiaiCung(lg, nhan, c, chiTiet) {
  const p = lg.phan1.find(x => x.cung === c.palace);
  const out = [`📖 ${nhan} ở ${cungTxt(c)} – luận lá số gốc:`];
  if (!p || !p.muc.length) { out.push('• Sách chưa có mục cho cung này.'); return out; }
  p.muc.forEach(m => {
    out.push('• ' + (m.muon ? '[' + m.muon + '] ' : '') + m.van_mau + (m.van_can ? ' ' + m.van_can : ''));
    if (!chiTiet) return;
    const q = (m.trich || []).find(t => t.nhom === 'B' && t.duyet !== false) || (m.trich || []).find(t => t.dich);
    if (!q) return;
    const tr = (q.nguon.match(/tr\.\d+/) || [''])[0];
    out.push(`  “${q.nhom === 'B' ? q.nguyen_van : q.dich}” — ${q.nguon.split(',')[0]}${tr ? ', ' + tr : ''}${q.nhom === 'B' ? '' : ' (bản dịch AI)'}`);
  });
  return out;
}

function khoiNguoi(r, jdA, jdB, chiTiet) {
  const chart = AS.lapLaSo(inpOf(r));
  const first = SL.hanNgay(chart, ...Object.values(jd2(jdA)).slice(0, 3), r.h);
  const lines = [`👤 ${moTa(r)}`];
  lines.push(`Đại hạn: ${cungTxt(first.dai_han)} · Tiểu hạn: ${cungTxt(first.tieu_han)}`);
  // nguyệt hạn: liệt kê khi đổi trong khoảng
  let last = null;
  const nh = [];
  for (let jd = jdA; jd <= jdB; jd++) {
    const o = jd2(jd), h = SL.hanNgay(chart, o.d, o.m, o.y, r.h);
    const key = h.nguyet_han.id + '|' + h.nam_xem;
    if (key !== last) { nh.push({ from: o, h }); last = key; }
  }
  if (nh.length === 1) lines.push(`Nguyệt hạn: ${cungTxt(nh[0].h.nguyet_han)}`);
  else nh.forEach(x => lines.push(`Nguyệt hạn từ ${pad(x.from.d)}/${pad(x.from.m)}: ${cungTxt(x.h.nguyet_han)}${x.h.nam_xem !== first.nam_xem ? ' (năm ' + x.h.nam_xem + ')' : ''}`));
  // năm xem (đổi khi qua Tết) — dùng cho tiểu hạn; không in sao lưu (người dùng chọn bỏ)
  const years = [];
  nh.forEach(x => { if (!years.find(y => y.nam === x.h.nam_xem)) years.push({ nam: x.h.nam_xem, h: x.h }); });
  const lg = LG.ghep(chart, KHO, false), daIn = {};
  nh.forEach(x => {
    const c = x.h.nguyet_han; if (daIn[c.palace]) return; daIn[c.palace] = 1;
    lines.push(...loiGiaiCung(lg, 'Nguyệt hạn', c, chiTiet));
  });
  if (chiTiet) years.forEach(y => {
    const c = y.h.tieu_han; if (daIn['t' + c.palace]) return; daIn['t' + c.palace] = 1;
    lines.push(...loiGiaiCung(lg, 'Tiểu hạn' + (years.length > 1 ? ' năm ' + y.nam : ''), c, chiTiet));
  });
  return lines.join('\n');
}

function tuanTiep(now) { // Thứ Hai → Chủ nhật của tuần kế tiếp (gửi tối Chủ nhật)
  const daysToMon = ((8 - now.wd) % 7) || 7;
  return [now.jd + daysToMon, now.jd + daysToMon + 6];
}
function tuanNay(now) { const back = (now.wd + 6) % 7; return [now.jd - back, now.jd - back + 6]; }
function thangAmChua(jd) { // khoảng ngày dương của tháng âm chứa ngày jd
  const o = jd2(jd), r = AL.lunarMonthRange(o.d, o.m, o.y, 7);
  return [r.startJd, r.endJd];
}

function tieuDeTuan(a, b) {
  const la = AL.solar2lunar(...Object.values(jd2(a)).slice(0, 3)), lb = AL.solar2lunar(...Object.values(jd2(b)).slice(0, 3));
  return `📅 BẢN TIN TUẦN ${fmtD(jd2(a))} – ${fmtD(jd2(b))}\n(âm lịch ${fmtAm(la)} – ${fmtAm(lb)})`;
}
function tieuDeThang(a, b) {
  const l = AL.solar2lunar(...Object.values(jd2(a)).slice(0, 3));
  const can = AS.CAN[(l.y + 6) % 10 + 1], chi = CHI[(l.y + 8) % 12 + 1];
  let s = `🌙 BẢN TIN THÁNG ${l.m}${l.leap ? ' NHUẬN' : ''} ÂM LỊCH (năm ${can} ${chi})\nTừ ${fmtD(jd2(a))} đến ${fmtD(jd2(b))} dương lịch`;
  if (l.leap) s += `\n(Tháng nhuận: 15 ngày đầu tính hạn như tháng ${l.m}, từ ngày 16 như tháng ${l.m % 12 + 1})`;
  return s;
}
function banTin(ds, kieu, a, b, chiTiet) {
  const head = kieu === 'tuan' ? tieuDeTuan(a, b) : tieuDeThang(a, b);
  const body = ds.map(r => { try { return khoiNguoi(r, a, b, chiTiet); } catch (e) { return `👤 ${moTa(r)}\nLỗi lập lá số: ${e.message}`; } });
  return [head, ...body].join('\n\n') + '\n\nLời giải là luận lá số gốc cho cung hạn đi qua (văn mẫu + sách), không phải lời đoán riêng cho tuần/tháng.';
}

/* ---------- lệnh ---------- */
const HELP = [
  'Lệnh:',
  '/dangky 19/01/2001 00:30 nam [am] [nhuan] [tên] — đăng ký (ngày dương; thêm "am" nếu là ngày âm)',
  '/huy — hủy đăng ký trong nhóm này',
  '/tuannay — bản tin tuần này của bạn',
  '/thangnay — bản tin tháng âm này của bạn',
  '/laso — link lá số trên web',
  'Bot trả lời chậm 5–15 phút. Bản tin tuần: 19h Chủ nhật; bản tin tháng: 19h hôm trước mùng 1 âm.'
].join('\n');

function parseDangKy(args, from) {
  const t = args.trim().split(/\s+/).filter(Boolean);
  const dm = (t[0] || '').match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  const hm = (t[1] || '').match(/^(\d{1,2})[:hH.](\d{1,2})$/);
  const gt = (t[2] || '').toLowerCase();
  if (!dm || !hm || !['nam', 'nu', 'nữ'].includes(gt)) return null;
  let i = 3, am = false, leap = false;
  if (/^(am|âm)$/i.test(t[i] || '')) { am = true; i++; }
  if (/^(nhuan|nhuận)$/i.test(t[i] || '')) { leap = true; i++; }
  const ten = t.slice(i).join(' ').slice(0, 40) || [from.first_name, from.last_name].filter(Boolean).join(' ') || 'Bạn';
  return { d: +dm[1], m: +dm[2], y: +dm[3], h: +hm[1], mi: +hm[2], nam: gt === 'nam', am, leap: am && leap, ten };
}

async function handle(msg, ds) {
  const text = (msg.text || '').trim();
  const m = text.match(/^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/);
  if (!m) return false;
  const cmd = m[1].toLowerCase(), args = m[2], chat = msg.chat.id, uid = msg.from && msg.from.id;
  const mine = ds.find(r => r.chat_id === chat && r.user_id === uid);
  let changed = false, reply;
  const now = nowVN();
  if (cmd === 'dangky') {
    const r = parseDangKy(args, msg.from || {});
    if (!r) reply = 'Sai cú pháp. Ví dụ: /dangky 19/01/2001 00:30 nam Minh\n(ngày âm: /dangky 25/12/2000 00:30 nam am)';
    else if (!(r.h < 24 && r.mi < 60 && r.y >= 1900 && r.y <= 2100)) reply = 'Giờ phút hoặc năm chưa hợp lệ (năm 1900–2100).';
    else {
      try { AS.lapLaSo(inpOf(r)); } catch (e) { reply = e.message; }
      if (!reply) {
        const rec = Object.assign({ chat_id: chat, user_id: uid }, r, { ngay_dk: fmtD(now) });
        if (mine) ds.splice(ds.indexOf(mine), 1, rec); else ds.push(rec);
        changed = true;
        reply = `Đã ${mine ? 'cập nhật' : 'đăng ký'}: ${moTa(rec)}\nLưu ý: thông tin này lưu công khai trong repo GitHub của bot. Hủy bằng /huy.\nLá số: ${link(rec)}`;
      }
    }
  } else if (cmd === 'huy') {
    if (mine) { ds.splice(ds.indexOf(mine), 1); changed = true; reply = 'Đã hủy đăng ký và xóa thông tin của bạn khỏi danh sách.'; }
    else reply = 'Bạn chưa đăng ký trong nhóm này.';
  } else if (cmd === 'tuannay' || cmd === 'thangnay' || cmd === 'laso') {
    if (!mine) reply = 'Bạn chưa đăng ký. Dùng: /dangky 19/01/2001 00:30 nam';
    else if (cmd === 'laso') reply = link(mine);
    else if (cmd === 'tuannay') { const [a, b] = tuanNay(now); reply = banTin([mine], 'tuan', a, b, true); }
    else { const [a, b] = thangAmChua(now.jd); reply = banTin([mine], 'thang', a, b, true); }
  } else if (cmd === 'help' || cmd === 'start') reply = HELP;
  else return false;
  await send(chat, reply, msg.message_id);
  return changed;
}

async function poll() {
  const ds = readJson(F_DK, []), tt = readJson(F_TT, {});
  const ups = await tg('getUpdates', { offset: tt.offset || 0, timeout: 0, allowed_updates: ['message'] });
  let changed = false;
  for (const u of ups) {
    tt.offset = u.update_id + 1;
    try { if (u.message && await handle(u.message, ds)) changed = true; }
    catch (e) { console.error('Lỗi xử lý tin', u.update_id, e.message); }
  }
  if (ups.length) writeJson(F_TT, tt);
  if (changed) writeJson(F_DK, ds);
  console.log(`poll: ${ups.length} tin, đăng ký thay đổi: ${changed}`);
}

async function bantin(force) {
  const ds = readJson(F_DK, []), tt = readJson(F_TT, {}), now = nowVN();
  const jobs = [];
  if (force === 'tuan' || (!force && now.wd === 0)) jobs.push(['tuan', ...tuanTiep(now)]);
  const mai = jd2(now.jd + 1), lMai = AL.solar2lunar(mai.d, mai.m, mai.y, 7);
  if (force === 'thang' || (!force && lMai.d === 1)) jobs.push(['thang', ...thangAmChua(now.jd + 1)]);
  const groups = {};
  ds.forEach(r => (groups[r.chat_id] = groups[r.chat_id] || []).push(r));
  for (const [kieu, a, b] of jobs) for (const chat of Object.keys(groups)) {
    try { await send(+chat, banTin(groups[chat], kieu, a, b)); } catch (e) { console.error('Gửi lỗi', chat, e.message); }
  }
  tt.lan_chay_ban_tin = fmtD(now); // giữ repo có hoạt động để GitHub không tắt lịch chạy
  writeJson(F_TT, tt);
  console.log(`bantin: ${jobs.map(j => j[0]).join(',') || 'không có'} cho ${Object.keys(groups).length} nhóm`);
}

if (require.main === module) {
  const [mode, arg] = process.argv.slice(2);
  (mode === 'poll' ? poll() : mode === 'bantin' ? bantin(arg) : Promise.reject(new Error('Dùng: node bot/bot.js poll|bantin [tuan|thang]')))
    .catch(e => { console.error(e.message); process.exit(1); });
}
module.exports = { parseDangKy, banTin, handle, poll, bantin, tuanTiep, tuanNay, thangAmChua, nowVN };
