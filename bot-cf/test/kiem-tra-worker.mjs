// Kiểm tra worker với Telegram + KV giả (không gửi tin thật): node bot-cf/build.js && node bot-cf/test/kiem-tra-worker.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), goc = path.join(here, '..', '..');
const tmp = path.join(os.tmpdir(), 'tuvi-worker-' + process.pid + '.mjs');
fs.copyFileSync(path.join(here, '..', 'dist', 'worker.js'), tmp);
const W = await import(pathToFileURL(tmp).href), worker = W.default;

let pass = 0, fail = 0; const t = (ok, msg) => { ok ? pass++ : (fail++, console.log('LỖI:', msg)); };
// KV giả
const store = new Map(); let kvWrites = 0;
const DB = { async get(k, type) { const v = store.get(k); return v == null ? null : type === 'json' ? JSON.parse(v) : v; }, async put(k, v) { kvWrites++; store.set(k, v); }, async delete(k) { store.delete(k); } };
const env = { TELEGRAM_BOT_TOKEN: 'TEST', WEBHOOK_SECRET: 'bi_mat_123', DB, WEB_URL: 'https://nemonguyend.github.io/tu_vi/', BATCH: '3' };
// fetch giả
let calls = [], mid = 1000;
const kho = fs.readFileSync(path.join(goc, 'data/luan-giai/van-mau-bot.json'), 'utf8');
const cu = [{ chat_id: -5464429578, user_id: 1638519655, d: 24, m: 7, y: 2001, h: 16, mi: 12, nam: false, am: false, leap: false, ten: 'Hạnh', ngay_dk: '17/12/2026' }];
globalThis.fetch = async (url, opt) => {
  url = String(url);
  if (url.includes('api.telegram.org')) {
    const method = url.split('/').pop(), body = JSON.parse(opt.body); calls.push({ method, body });
    if (method === 'sendMessage' && body.text.length > 4096) return { json: async () => ({ ok: false, description: 'too long' }) };
    return { json: async () => ({ ok: true, result: method === 'sendMessage' ? { message_id: ++mid } : true }) };
  }
  if (url.endsWith('van-mau-bot.json')) return { ok: true, json: async () => JSON.parse(kho) };
  if (url.includes('raw.githubusercontent.com')) return { ok: true, json: async () => cu };
  throw new Error('fetch lạ ' + url);
};
const G = -1001;
let upId = 1;
const hook = (u, secret = 'bi_mat_123') => worker.fetch(new Request('https://tuvi.x.workers.dev/telegram', { method: 'POST', headers: { 'X-Telegram-Bot-Api-Secret-Token': secret, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ update_id: upId++ }, u)) }), env);
const msg = (uid, text, replyTo) => ({ message: { message_id: ++mid, chat: { id: G }, from: { id: uid, first_name: 'User' + uid }, text, reply_to_message: replyTo ? { message_id: replyTo } : undefined } });
const nut = (uid, data, msgId) => ({ callback_query: { id: 'cq' + upId, from: { id: uid, first_name: 'U' }, data, message: { message_id: msgId, chat: { id: G } } } });
const last = m => [...calls].reverse().find(c => !m || c.method === m);
const ds = () => JSON.parse(store.get('dk') || '[]');

// 1. bảo mật
let r = await hook(msg(1, '/help'), 'sai');
t(r.status === 403 && calls.length === 0, 'sai secret → 403, không xử lý');
r = await worker.fetch(new Request('https://tuvi.x.workers.dev/setup?key=sai'), env);
t((await r.text()).includes('đang chạy') && calls.length === 0, '/setup sai key không làm gì');

// 2. setup: webhook + chuyển đăng ký cũ
r = await worker.fetch(new Request('https://tuvi.x.workers.dev/setup?key=bi_mat_123'), env);
const txt = await r.text();
t(/webhook/.test(txt) && calls.find(c => c.method === 'setWebhook' && c.body.secret_token === 'bi_mat_123' && c.body.url === 'https://tuvi.x.workers.dev/telegram'), 'setup đặt webhook có secret');
t(ds().length === 1 && ds()[0].ten === 'Hạnh' && /Chuyển 1/.test(txt) && /398 mục/.test(txt), 'setup chuyển Hạnh từ GitHub + đọc kho');

// 3. đăng ký từng bước
calls = [];
await hook(msg(7, '/dangky'));
let s = last('sendMessage');
t(s.body.reply_markup.force_reply && /Bước 1\/4/.test(s.body.text), 'bước 1: hỏi ngày (force_reply)');
const hoiNgay = mid;
await hook(msg(7, '45/02/2001', hoiNgay));
await hook(msg(7, 'abc', hoiNgay));
s = last('sendMessage'); t(/Ngày chưa đúng/.test(s.body.text), 'ngày sai → hỏi lại');
await hook(msg(7, 'sinh ngày 5-3-1990 nhé', mid));
s = last('sendMessage'); const nutMsg = mid;
t(/Bước 2\/4/.test(s.body.text) && s.body.reply_markup.inline_keyboard.flat().length === 25, 'bước 2: 24 nút giờ + hủy');
calls = [];
await hook(nut(8, 'w|7|h|16', nutMsg));
t(last('answerCallbackQuery').body.show_alert && !last('editMessageText'), 'người khác bấm nút → cảnh báo, không đổi');
await hook(nut(7, 'w|7|h|16', nutMsg));
t(/Bước 3\/4/.test(last('editMessageText').body.text), 'chọn giờ → bước 3 (sửa tại chỗ)');
await hook(nut(7, 'w|7|l|am', nutMsg));
t(/Bước 4\/4/.test(last('editMessageText').body.text), 'chọn âm → bước 4');
await hook(nut(7, 'w|7|g|nam', nutMsg));
t(/Kiểm tra lại/.test(last('editMessageText').body.text) && /âm/.test(last('editMessageText').body.text), 'xác nhận');
await hook(nut(7, 'w|7|ten', nutMsg));
const hoiTen = mid;
await hook(msg(7, 'Minh Anh', hoiTen));
s = last('sendMessage'); t(/Minh Anh/.test(s.body.text) && /Kiểm tra lại/.test(s.body.text), 'đổi tên → xác nhận lại');
await hook(nut(7, 'w|7|ok', mid));
const rec = ds().find(x => x.user_id === 7);
t(rec && rec.d === 5 && rec.m === 3 && rec.y === 1990 && rec.h === 16 && rec.mi === null && rec.am === true && rec.nam === true && rec.ten === 'Minh Anh', 'lưu đúng');
t(/✅ Đã đăng ký/.test(last('editMessageText').body.text) && last('editMessageText').body.reply_markup.inline_keyboard[0][0].callback_data === 'tb|tuan', 'báo đã lưu + nút tuần/tháng');
t(!store.has('wz:' + G + ':7'), 'xóa phiên sau khi lưu');

// 4. gõ nhanh, dễ dãi
const cases = [
  ['/dangky 24/07/2001 16:12 nữ Hạnh', { d: 24, m: 7, y: 2001, h: 16, mi: 12, nam: false, am: false, ten: 'Hạnh' }],
  ['/dangky@TuVi500k_bot 24-7-2001 4h12 chiều NU Hạnh', { h: 16, mi: 12, nam: false }],
  ['/dangky 1.2.1995 7h nam âm lịch Tuấn Anh', { d: 1, m: 2, y: 1995, h: 7, mi: null, nam: true, am: true, ten: 'Tuấn Anh' }],
  ['/dangky Lan nữ 9/9/1999 21 giờ 05', { h: 21, mi: 5, nam: false, ten: 'Lan' }],
];
for (const [c, exp] of cases) {
  const o = W._test.docDangKy(c.replace(/^\/\S+\s*/, ''), { first_name: 'X' });
  t(Object.keys(exp).every(k => o[k] === exp[k]), 'đọc: ' + c + ' → ' + JSON.stringify(o));
}
calls = [];
await hook(msg(9, '/dangky@TuVi500k_bot 24/07/2001 16h12 nữ Hạnh'));
t(/✅ Đã đăng ký: Hạnh \(Nữ, 24\/07\/2001 16:12\)/.test(last('sendMessage').body.text), 'gõ nhanh đủ → lưu ngay');
calls = [];
await hook(msg(10, '/dangky 24/7/2001 nữ'));
t(/Bước 2\/4/.test(last('sendMessage').body.text), 'gõ thiếu giờ → hỏi tiếp từ bước giờ');
calls = [];
await hook(msg(13, '/dangky 31/02/2001 10h nam'));
t(/không có thật/.test(last('sendMessage').body.text) && !ds().find(x => x.user_id === 13), 'ngày dương không có thật → báo lỗi');
calls = [];
await hook(msg(11, '/dangky 01/03/2024 10h nam am nhuan'));
t(/⚠️/.test(last('sendMessage').body.text) && !ds().find(x => x.user_id === 11), 'tháng nhuận không có → báo lỗi, không lưu');

// 5. lệnh
calls = [];
await hook(msg(7, '/tuannay'));
s = last('sendMessage').body.text;
t(/BẢN TIN TUẦN/.test(s) && /📖 Nguyệt hạn/.test(s) && /📖 Tiểu hạn/.test(s) && /“.+” — /.test(s) && !/Sao lưu/.test(s), '/tuannay: hạn + lời giải + trích');
calls = [];
await hook(nut(7, 'tb|thang', 5));
t(/BẢN TIN THÁNG/.test(last('sendMessage').body.text), 'nút Tháng này');
await hook(nut(12, 'tb|thang', 5));
t(/chưa đăng ký/.test(last('answerCallbackQuery').body.text), 'nút tháng của người chưa đăng ký');
await hook(msg(7, '/ds'));
t(/Đã đăng ký \(\d\)/.test(last('sendMessage').body.text) && /Minh Anh/.test(last('sendMessage').body.text), '/ds');
await hook(msg(7, '/laso'));
t(/#ns=1990-03-05T16:00&lich=am&gt=nam/.test(last('sendMessage').body.text), '/laso');
await hook(msg(9, '/huy'));
t(!ds().find(x => x.user_id === 9 && x.chat_id === G), '/huy');
calls = []; await hook(msg(7, 'chào cả nhà'));
t(calls.length === 0, 'tin thường không trả lời');

// 6. bản tin cron theo lượt
const nhom = Array.from({ length: 7 }, (_, i) => ({ chat_id: -2002, user_id: 500 + i, d: 1 + i * 3, m: 1 + i, y: 1980 + i * 5, h: i * 3, mi: 0, nam: i % 2 === 0, am: false, leap: false, ten: 'N' + i }));
store.set('dk', JSON.stringify(ds().concat(nhom)));
calls = []; store.delete('bantin');
const CN = Date.UTC(2026, 11, 20, 12, 0); // Chủ nhật 20/12/2026 19h VN
const runs = [];
for (let i = 0; i < 6; i++) { const before = calls.length; await worker.scheduled({ scheduledTime: CN + i * 120e3 }, env, { waitUntil: p => p }); await new Promise(r => setTimeout(r, 5)); runs.push(calls.slice(before).filter(c => /👤/.test(c.body.text || '')).length); }
const guiNhom = calls.filter(c => c.body.chat_id === -2002);
t(guiNhom.length === 8 && /BẢN TIN TUẦN 21\/12\/2026/.test(guiNhom[0].body.text), 'bản tin tuần: 1 tiêu đề + 7 người cho nhóm 7 người');
t(guiNhom.slice(1).every(c => /📖 Nguyệt hạn/.test(c.body.text) && !/📖 Tiểu hạn/.test(c.body.text)), 'bản tin group: chỉ cung nguyệt hạn');
t(runs.every(n => n <= 3) && runs.filter(n => n > 0).length >= 3, 'mỗi lượt ≤3 người (+ tiêu đề): ' + runs.join(','));
const w0 = kvWrites; await worker.scheduled({ scheduledTime: CN + 20 * 60e3 }, env, { waitUntil: p => p }); await new Promise(r => setTimeout(r, 5));
t(kvWrites === w0, 'hết hàng đợi → không ghi KV thêm');
calls = []; store.delete('bantin');
await worker.scheduled({ scheduledTime: Date.UTC(2026, 11, 21, 12, 0) }, env, { waitUntil: p => p }); await new Promise(r => setTimeout(r, 5));
t(calls.length === 0, 'thứ Hai không phải hôm trước mùng 1 → không gửi');
// hôm trước mùng 1 âm tháng Chạp: 07/01/2027 (mùng 1 = 08/01/2027)
calls = []; store.delete('bantin');
for (let i = 0; i < 6; i++) { await worker.scheduled({ scheduledTime: Date.UTC(2027, 0, 7, 12, 0) + i * 120e3 }, env, { waitUntil: p => p }); await new Promise(r => setTimeout(r, 5)); }
t(calls.some(c => /BẢN TIN THÁNG 12 ÂM LỊCH/.test(c.body.text || '') && /08\/01\/2027/.test(c.body.text)), 'bản tin tháng gửi hôm trước mùng 1');
// thử bản tin qua link
calls = []; store.delete('bantin');
r = await worker.fetch(new Request('https://tuvi.x.workers.dev/thu-ban-tin?key=bi_mat_123&kieu=tuan'), env);
t(/Còn \d+ mục/.test(await r.text()) && calls.length > 0, 'link thử bản tin');

// 7. thời gian xử lý (ước lượng CPU, node ≈ V8 của Workers)
const tm = []; for (let i = 0; i < 15; i++) { const a = performance.now(); W._test.banTinMot(nhom[i % 7], 'thang', ...W._test.thangAmChua(W._test.nowVN().jd), true, JSON.parse(kho), true); tm.push(performance.now() - a); }
tm.sort((a, b) => a - b);
t(tm[7] < 5, 'bản tin 1 người (trung vị) < 5ms: ' + tm[7].toFixed(2));
console.log(`KẾT QUẢ WORKER: ${pass} đạt, ${fail} lỗi`);
fs.unlinkSync(tmp);
process.exit(fail ? 1 : 0);
