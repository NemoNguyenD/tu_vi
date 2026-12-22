// Kiểm tra bot Apps Script với Telegram + Google Sheet + Cache giả (không gửi tin thật):
//   node bot-gas/build.js && node bot-gas/test/kiem-tra-gas.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const goc = path.join(__dirname, '..', '..');
let pass = 0, fail = 0; const t = (ok, msg) => { ok ? pass++ : (fail++, console.log('LỖI:', msg)); };

/* ---------- môi trường Apps Script giả ---------- */
const props = { TELEGRAM_BOT_TOKEN: 'TEST', WEBHOOK_KEY: 'bi_mat_12345', WEB_APP_URL: 'https://script.google.com/macros/s/ABC/exec' };
const cacheMap = new Map();
let calls = [], mid = 1000, triggers = [], sleepMs = 0, tooLong = 0, err429 = 0;
const kho = fs.readFileSync(path.join(goc, 'data/luan-giai/van-mau-bot.json'), 'utf8');
function SheetGia(name) { this.name = name; this.rows = []; }
SheetGia.prototype = {
  getLastRow() { return this.rows.length; },
  getRange(r, c, nr, nc) {
    const sh = this;
    if (typeof r === 'string') return { setNumberFormat() { return this; } };
    nr = nr || 1; nc = nc || 1;
    return {
      getValues() { const o = []; for (let i = 0; i < nr; i++) { const row = sh.rows[r - 1 + i] || []; o.push(Array.from({ length: nc }, (_, j) => row[c - 1 + j] == null ? '' : row[c - 1 + j])); } return o; },
      setValues(v) { v.forEach((row, i) => { sh.rows[r - 1 + i] = sh.rows[r - 1 + i] || []; row.forEach((x, j) => { sh.rows[r - 1 + i][c - 1 + j] = x; }); }); return this; },
      clearContent() { for (let i = 0; i < nr; i++) if (sh.rows[r - 1 + i]) for (let j = 0; j < nc; j++) sh.rows[r - 1 + i][c - 1 + j] = ''; return this; },
      setFontWeight() { return this; }
    };
  },
  setFrozenRows() { }, appendRow(v) { this.rows.push(v); }, deleteRows(a, n) { this.rows.splice(a - 1, n); }
};
const sheets = {};
const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = new SheetGia(n)) };
const UrlFetchApp = {
  fetch(url, opt) {
    url = String(url);
    if (url.includes('api.telegram.org')) {
      const method = url.split('/').pop(), body = typeof opt.payload === 'string' ? JSON.parse(opt.payload) : opt.payload; calls.push({ method, body });
      let res;
      if (method === 'sendMessage' && body.text.length > 4096) { tooLong++; res = { ok: false, description: 'too long' }; }
      else if (method === 'sendMessage' && err429 > 0) { err429--; res = { ok: false, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 2 } }; }
      else res = { ok: true, result: method === 'sendMessage' || method === 'sendPhoto' ? { message_id: ++mid } : method === 'getMe' ? { username: 'TuVi_test_bot' } : method === 'getWebhookInfo' ? { url: 'x', pending_update_count: 0 } : method === 'getUpdates' ? pending.splice(0) : true };
      return { getContentText: () => JSON.stringify(res), getResponseCode: () => 200 };
    }
    if (url.includes('googleusercontent.com')) { anh.push(url); return { getBlob: () => ({ ten: '', setName(n) { this.ten = n; return this; } }) }; }
    if (url.endsWith('van-mau-bot.json')) return { getContentText: () => kho, getResponseCode: () => 200 };
    throw new Error('fetch lạ ' + url);
  }
};
let pending = [], anh = [], driveFiles = {}, driveLuot = 0;
const DriveGia = { Files: {
  create: (meta, blob) => { const id = 'f' + (++driveLuot); driveFiles[id] = { meta, svg: blob.data, lan: 0 }; return { id }; },
  get: id => { const f = driveFiles[id]; f.lan++; return { thumbnailLink: f.lan >= 2 ? 'https://lh3.googleusercontent.com/abc=s220' : undefined }; },
  remove: id => { delete driveFiles[id]; } } };
const ctx = {
  console: { log() { } },
  UrlFetchApp,
  PropertiesService: { getScriptProperties: () => ({ getProperties: () => Object.assign({}, props), getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; } }) },
  CacheService: { getScriptCache: () => ({ get: k => (cacheMap.has(k) ? cacheMap.get(k) : null), put: (k, v) => { if (String(v).length > 100 * 1024) throw new Error('cache > 100KB'); cacheMap.set(k, v); }, remove: k => cacheMap.delete(k) }) },
  SpreadsheetApp: { getActiveSpreadsheet: () => ss },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() { } }) },
  ScriptApp: {
    getProjectTriggers: () => triggers.slice(), getOAuthToken: () => 'tok',
    deleteTrigger: x => { triggers = triggers.filter(y => y !== x); },
    newTrigger(fn) {
      const tr = { fn, kieu: {}, getHandlerFunction: () => fn };
      const b = { timeBased: () => b, everyDays: n => (tr.kieu.days = n, b), atHour: h => (tr.kieu.hour = h, b), everyMinutes: n => (tr.kieu.min = n, b), after: ms => (tr.kieu.after = ms, b), create: () => (triggers.push(tr), tr) };
      return b;
    }
  },
  HtmlService: { createHtmlOutput: s => ({ html: s }) },
  ContentService: { createTextOutput: s => ({ text: s, setMimeType() { return this; } }), MimeType: { TEXT: 'text' } },
  Utilities: { sleep: ms => { sleepMs += ms; }, newBlob: (data, type, name) => ({ data, type, name }) },
  Drive: DriveGia,
  Session: { getScriptTimeZone: () => 'Asia/Ho_Chi_Minh' }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'dist', 'Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' });
const G = -1001;
let upId = 1;
const hook = (u, key = 'bi_mat_12345') => ctx.doPost({ parameter: { key }, postData: { contents: JSON.stringify(Object.assign({ update_id: upId++ }, u)) } });
const msg = (uid, text, replyTo) => ({ message: { message_id: ++mid, chat: { id: G }, from: { id: uid, first_name: 'User' + uid }, text, reply_to_message: replyTo ? { message_id: replyTo } : undefined } });
const nut = (uid, data, msgId) => ({ callback_query: { id: 'cq' + upId, from: { id: uid, first_name: 'U' }, data, message: { message_id: msgId, chat: { id: G } } } });
const last = m => [...calls].reverse().find(c => !m || c.method === m);
const ds = () => vm.runInContext('docDS(getEnv())', ctx);
const dkRows = () => sheets.DangKy.rows;

// 1. bảo mật + trả lời không chuyển hướng
let r = hook(msg(1, '/help'), 'sai');
t(r.html === 'forbidden' && calls.length === 0, 'sai key → không xử lý');
r = hook(msg(1, '/help'));
t(r.html === 'ok' && /\/dangky/.test(last('sendMessage').body.text), 'doPost trả lời bằng HtmlService (tránh 302) + /help');
t(ctx.doGet().html.includes('đang chạy'), 'doGet');

// 2. caiDat
delete props.WEB_APP_URL;
let loi = ''; try { ctx.caiDat(); } catch (e) { loi = e.message; }
t(/WEB_APP_URL/.test(loi), 'caiDat báo thiếu WEB_APP_URL');
props.WEB_APP_URL = 'https://script.google.com/macros/s/ABC/exec';
calls = [];
const txt = ctx.caiDat();
t(calls.find(c => c.method === 'setWebhook' && c.body.url === 'https://script.google.com/macros/s/ABC/exec?key=bi_mat_12345'), 'caiDat đặt webhook có key');
t(/@TuVi_test_bot/.test(txt) && /Kho câu vận hạn: \d+ câu/.test(txt) && sheets.DangKy && sheets.NhatKy && dkRows()[0][0] === 'chat_id', 'caiDat: token, kho, tạo 2 tab có tiêu đề');
t(triggers.filter(x => x.fn === 'banTinHangNgay' && x.kieu.hour === 19).length === 1, 'trigger bản tin 19h');
ctx.caiDat();
t(triggers.filter(x => x.fn === 'banTinHangNgay').length === 1, 'chạy caiDat lần 2 không nhân đôi trigger');

// 3. đăng ký từng bước
calls = [];
hook(msg(7, '/dangky'));
let s = last('sendMessage');
t(s.body.reply_markup.force_reply && /Bước 1\/4/.test(s.body.text), 'bước 1: hỏi ngày (force_reply)');
const hoiNgay = mid;
hook(msg(7, 'abc', hoiNgay));
t(/Ngày chưa đúng/.test(last('sendMessage').body.text), 'ngày sai → hỏi lại');
hook(msg(7, 'sinh ngày 5-3-1990 nhé', mid));
s = last('sendMessage'); const nutMsg = mid;
t(/Bước 2\/4/.test(s.body.text) && s.body.reply_markup.inline_keyboard.flat().length === 25, 'bước 2: 24 nút giờ + hủy');
calls = [];
hook(nut(8, 'w|7|h|16', nutMsg));
t(last('answerCallbackQuery').body.show_alert && !last('editMessageText'), 'người khác bấm nút → cảnh báo');
hook(nut(7, 'w|7|h|16', nutMsg));
t(/Bước 3\/4/.test(last('editMessageText').body.text), 'chọn giờ → bước 3');
hook(nut(7, 'w|7|l|am', nutMsg));
hook(nut(7, 'w|7|g|nam', nutMsg));
t(/Kiểm tra lại/.test(last('editMessageText').body.text), 'xác nhận');
hook(nut(7, 'w|7|ten', nutMsg));
hook(msg(7, 'Minh Anh', mid));
t(/Minh Anh/.test(last('sendMessage').body.text), 'đổi tên');
hook(nut(7, 'w|7|ok', mid));
let rec = ds().find(x => x.user_id === 7);
t(rec && rec.chat_id === G && rec.d === 5 && rec.m === 3 && rec.y === 1990 && rec.h === 16 && rec.mi === null && rec.am === true && rec.nam === true && rec.ten === 'Minh Anh', 'lưu đúng vào Sheet');
const row = dkRows().find(x => x[1] === '7');
t(row && row[0] === String(G) && row[3] === 'Nam' && row[9] === 'Âm' && row[10] === '' && row[8] === '', 'dòng Sheet dễ đọc: ' + JSON.stringify(row));
t(!cacheMap.has('wz:' + G + ':7'), 'xóa phiên sau khi lưu');

// 4. gõ nhanh
const cases = [
  ['/dangky 24/07/2001 16:12 nữ Hạnh', { d: 24, m: 7, y: 2001, h: 16, mi: 12, nam: false, am: false, ten: 'Hạnh' }],
  ['/dangky@TuVi500k_bot 24-7-2001 4h12 chiều NU Hạnh', { h: 16, mi: 12, nam: false }],
  ['/dangky 1.2.1995 7h nam âm lịch Tuấn Anh', { d: 1, m: 2, y: 1995, h: 7, mi: null, nam: true, am: true, ten: 'Tuấn Anh' }],
];
for (const [c, exp] of cases) {
  const o = ctx.docDangKy(c.replace(/^\/\S+\s*/, ''), { first_name: 'X' });
  t(Object.keys(exp).every(k => o[k] === exp[k]), 'đọc: ' + c);
}
calls = [];
hook(msg(9, '/dangky@TuVi500k_bot 24/07/2001 16h12 nữ Hạnh'));
t(/✅ Đã đăng ký: Hạnh \(Nữ, 24\/07\/2001 16:12\)/.test(last('sendMessage').body.text), 'gõ nhanh đủ → lưu ngay');
hook(msg(13, '/dangky 31/02/2001 10h nam'));
t(/không có thật/.test(last('sendMessage').body.text) && !ds().find(x => x.user_id === 13), 'ngày không có thật → báo lỗi');
hook(msg(11, '/dangky 01/03/2024 10h nam am nhuan'));
t(/⚠️/.test(last('sendMessage').body.text) && !ds().find(x => x.user_id === 11), 'tháng nhuận không có → không lưu');
hook(msg(9, '/dangky 24/07/2001 16h30 nữ hạnh'));
t(ds().filter(x => x.user_id === 9).length === 1 && ds().find(x => x.user_id === 9).mi === 30 && /cập nhật/.test(last('sendMessage').body.text), 'đăng ký lại cùng tên (không phân biệt hoa thường) → cập nhật, không nhân đôi');
t(last('sendMessage').body.reply_markup.inline_keyboard.flat().some(b => b.callback_data === 'tb|nam|0'), 'nút sau đăng ký có Năm nay + chỉ số người');

// 5. sửa tay trong Sheet (chữ thường, không dấu, ô trống) vẫn đọc được
dkRows().push(['-1001', '21', 'Sửa Tay', 'nu', '9', '9', '1999', '21', '5', 'am', 'X', '']);
rec = ds().find(x => x.user_id === 21);
t(rec && rec.nam === false && rec.am === true && rec.leap === true && rec.mi === 5, 'đọc dòng sửa tay');
dkRows().push(['', '', '', '', '', '', '', '', '', '', '', '']);
t(ds().length === 3, 'bỏ qua dòng trống: ' + ds().length);

// 6. lệnh
calls = [];
hook(msg(7, '/tuannay'));
s = last('sendMessage').body.text;
t(/^📅 TUẦN \d\d\/\d\d – \d\d\/\d\d\/\d{4} \(/.test(s) && /10 năm: (Thuận|Bình|Khó) · \S+ Năm: (Thuận|Bình|Khó) · \S+ Tháng: /.test(s) && /👉 Tuần này/.test(s) && !/\{/.test(s), '/tuannay: mức 10 năm, năm, tháng + tổng kết');
t(s.split('\n').filter(l => l.startsWith('👤')).length === 1 && s.split('👤')[1].split('\n\n')[0].trim().split('\n').length <= 3, '/tuannay ngắn (≤3 dòng/người + chú thích)');
hook(nut(7, 'tb|thang', 5));
s = last('sendMessage').body.text;
t(/^🌙 THÁNG \d+ ÂM LỊCH · năm \S+ \S+/.test(s) && /Năm \S+ \S+ \(\d+ tuổi âm\): (THUẬN|BÌNH|KHÓ)/.test(s) && !/Chính tinh|cung /.test(s) && /^• /m.test(s) && !/\{/.test(s), 'nút Tháng này: 10 năm, năm, tháng + lý do ngắn, không thuật ngữ cung');
t(/👉 (Nền 10 năm|Chưa vào)/.test(s) && s.trim().endsWith('🔮 Thầy Đạt đã xem (chi phí 500k)') && !/Tử Vi Nghiệm Lý/.test(s), 'tổng kết + dòng cuối mới, không ghi tên sách');
t(s.indexOf('10 năm này') < s.indexOf(' Năm ') && s.indexOf(' Năm ') < s.indexOf(' Tháng ') && s.indexOf(' Tháng ') < s.indexOf('👉'), 'thứ tự 10 năm → năm → tháng → tổng kết');
t(/(có sao xấu|không có sao xấu đáng ngại)/.test(s) && /👉 Nền 10 năm|👉 Chưa vào đại vận/.test(s), 'tháng có dòng sao xấu + tổng kết 3 phần');
hook(nut(12, 'tb|thang', 5));
t(/chưa đăng ký/.test(last('answerCallbackQuery').body.text), 'nút của người chưa đăng ký');
hook(msg(7, '/ds'));
t(/Đã đăng ký \(3\)/.test(last('sendMessage').body.text), '/ds');
calls = []; anh = [];
hook(msg(7, '/laso'));
let ph = last('sendPhoto');
t(ph && /Lá số Minh Anh/.test(ph.body.caption) && /#ns=1990-03-05T16:00&lich=am&gt=nam"/.test(ph.body.reply_markup) && /&xem=day/.test(ph.body.reply_markup), '/laso gửi ảnh + 2 link gọn/đầy đủ');
t(anh.length === 1 && /=s1600$/.test(anh[0]) && Object.keys(driveFiles).length === 0, 'ảnh lấy cỡ 1600, xóa file tạm trên Drive');
const svg = vm.runInContext('svgLaSo(docDS(getEnv()).find(x => x.user_id === 7))', ctx);
t((svg.match(/<rect /g) || []).length === 14 && /Minh Anh/.test(svg) && /Phúc Đức/.test(svg) && /sức khỏe/.test(svg) && !/undefined|NaN/.test(svg), 'SVG bàn 12 cung + ô giữa');
const dr = ctx.Drive; ctx.Drive = undefined; vm.runInContext('Drive = undefined', ctx); calls = [];
hook(msg(7, '/laso'));
t(!last('sendPhoto') && /Xem lá số bằng nút/.test(last('sendMessage').body.text) && last('sendMessage').body.reply_markup.inline_keyboard[0].length === 2, 'chưa bật Drive → gửi 2 link');
vm.runInContext('Drive = ' + 'DRIVE_TAM', Object.assign(ctx, { DRIVE_TAM: dr }));
hook(msg(9, '/huy'));
t(!ds().find(x => x.user_id === 9), '/huy xóa khỏi Sheet');
calls = []; hook(msg(7, 'chào cả nhà'));
t(calls.length === 0, 'tin thường không trả lời');

// 6b. một người đăng ký nhiều người (tối đa 10)
const G2 = -3003, m2 = (uid, text) => ({ message: { message_id: ++mid, chat: { id: G2 }, from: { id: uid, first_name: 'Ba' }, text } });
hook(m2(30, '/dangky 02/02/1960 6h nam Bố')); hook(m2(30, '/dangky 03/03/1962 8h nữ Mẹ'));
const cua30 = () => ds().filter(x => x.chat_id === G2 && x.user_id === 30);
t(cua30().length === 2, '1 người đăng ký 2 người khác tên');
calls = []; hook(m2(30, '/thangnay'));
let kb = last('sendMessage').body.reply_markup;
t(/Chọn người/.test(last('sendMessage').body.text) && kb.inline_keyboard.flat().map(b => b.text).join(',') === 'Bố,Mẹ', 'nhiều người → nút chọn người');
hook(m2(30, '/thangnay mẹ'));
t(/👤 Mẹ · Nữ/.test(last('sendMessage').body.text), '/thangnay <tên> → đúng người');
hook(m2(30, '/namnay Bố'));
s = last('sendMessage').body.text;
t(/^🎆 NĂM \S+ \S+ \d{4}/.test(s) && /👤 Bố/.test(s) && /👉 /.test(s) && /🔮 Thầy Đạt/.test(s), '/namnay <tên>');
calls = []; hook({ callback_query: { id: 'x1', from: { id: 31 }, data: 'p|30|thang|1', message: { message_id: 5, chat: { id: G2 } } } });
t(last('answerCallbackQuery').body.show_alert && !last('sendMessage'), 'người khác bấm nút chọn → cảnh báo');
hook({ callback_query: { id: 'x2', from: { id: 30 }, data: 'p|30|thang|1', message: { message_id: 5, chat: { id: G2 } } } });
t(/👤 Mẹ/.test(last('sendMessage').body.text), 'bấm chọn Mẹ → bản tin của Mẹ');
t(/Đã chọn: Mẹ/.test(last('editMessageText').body.text) && !last('editMessageText').body.reply_markup, 'sau khi chọn: tin "Chọn người" đổi thành tên, bỏ nút');
hook(m2(30, '/thangnay Ông'));
t(/Không thấy "Ông"/.test(last('sendMessage').body.text), 'tên không có → báo danh sách');
for (let i = 0; i < 8; i++) hook(m2(30, `/dangky 01/01/${1970 + i} 1h nam Con${i}`));
t(cua30().length === 10, 'đăng ký đủ 10 người');
hook(m2(30, '/dangky 01/01/1999 1h nam Thừa'));
t(cua30().length === 10 && /đủ 10 người/.test(last('sendMessage').body.text), 'người thứ 11 → báo đủ, không lưu');
hook(m2(30, '/dangky 01/01/1999 1h nam Bố'));
t(cua30().length === 10 && /cập nhật/.test(last('sendMessage').body.text), 'đủ 10 vẫn cập nhật được người đã có');
hook(m2(30, '/huy Con0'));
t(cua30().length === 9 && !cua30().some(x => x.ten === 'Con0'), '/huy <tên> xóa 1 người');
calls = []; hook(m2(30, '/huy'));
kb = last('sendMessage').body.reply_markup;
t(kb.inline_keyboard.flat().some(b => b.callback_data === 'p|30|huy|all'), '/huy nhiều người → có nút Xóa tất cả');
hook({ callback_query: { id: 'x3', from: { id: 30 }, data: 'p|30|huy|all', message: { message_id: 6, chat: { id: G2 } } } });
t(cua30().length === 0, 'Xóa tất cả');

// 6c. câu chữ bản tin ngắn: 300 lá số ngẫu nhiên × tháng/năm/tuần không sót chữ, không câu rỗng
{
  let loiCau = 0, mau = '';
  for (let i = 0; i < 300; i++) {
    const r = { ten: 'T' + i, nam: i % 2 === 0, d: 1 + (i * 7) % 28, m: 1 + (i * 5) % 12, y: 1940 + (i * 13) % 85, h: (i * 3) % 24, mi: null, am: i % 5 === 0, leap: false };
    const y0 = 2026 + (i % 3), jd = vm.runInContext(`nowVN(Date.UTC(${y0}, ${i % 12}, 15, 5)).jd`, ctx);
    ctx.__r = r;
    const txt = vm.runInContext(`(function(){ var a = thangAmChua(${jd}), w = [${jd}, ${jd + 6}]; return [banTinMot(__r,'thang',a[0],a[1],true,true), banTinMot(__r,'nam',${y0},null,true,true), banTinMot(__r,'tuan',w[0],w[1],true,true)].join('\\n'); })()`, ctx);
    if (/undefined|NaN|\{|• \.|• $|Lỗi lập lá số|: \.|– \./m.test(txt)) { loiCau++; mau = mau || txt; }
  }
  t(loiCau === 0, 'câu bản tin ngắn đủ chữ (300 lá số): ' + loiCau + ' lỗi\n' + mau.slice(0, 600));
}

// 7. chống trùng (Telegram gửi lại cùng update_id)
calls = [];
const u = { update_id: 99999, message: { message_id: 1, chat: { id: G }, from: { id: 7 }, text: '/ds' } };
ctx.doPost({ parameter: { key: 'bi_mat_12345' }, postData: { contents: JSON.stringify(u) } });
ctx.doPost({ parameter: { key: 'bi_mat_12345' }, postData: { contents: JSON.stringify(u) } });
t(calls.filter(c => c.method === 'sendMessage').length === 1, 'cùng update_id chỉ xử lý 1 lần');

// 8. lỗi → ghi tab NhatKy + báo người dùng
const goc429 = UrlFetchApp.fetch; let lan = 0;
UrlFetchApp.fetch = (url, opt) => { if (String(url).includes('sendMessage') && lan++ === 0) throw new Error('mạng lỗi'); return goc429(url, opt); };
calls = []; hook(msg(7, '/ds'));
UrlFetchApp.fetch = goc429;
t(sheets.NhatKy.rows.some(r => /mạng lỗi/.test(r[2])) && /Có lỗi/.test(last('sendMessage').body.text), 'lỗi ghi NhatKy + báo lỗi');
err429 = 1; sleepMs = 0; calls = []; hook(msg(7, '/ds'));
t(sleepMs >= 2000 && calls.filter(c => c.method === 'sendMessage').length === 2 && /Đã đăng ký/.test(last('sendMessage').body.text), '429 → chờ rồi gửi lại');

// 9. bản tin tự động
const nhom = Array.from({ length: 7 }, (_, i) => ['-2002', String(500 + i), 'N' + i, i % 2 ? 'Nữ' : 'Nam', String(1 + i * 3), String(1 + i), String(1980 + i * 5), String(i * 3), '0', 'Dương', '', '']);
dkRows().push(...nhom);
const CN = Date.UTC(2026, 11, 20, 12, 0); // Chủ nhật 20/12/2026 19h VN
calls = [];
vm.runInContext(`chayBanTin(getEnv(), ${CN})`, ctx);
t(!calls.some(c => /📅 TUẦN/.test(c.body.text || '')), 'Chủ nhật: không còn tự gửi bản tin tuần');
calls = []; sleepMs = 0;
let con = vm.runInContext(`chayBanTin(getEnv(), ${CN}, 'tuan')`, ctx);
const guiNhom = calls.filter(c => c.body.chat_id === -2002);
t(con === 0 && guiNhom.length === 8 && /📅 TUẦN 21\/12 – 27\/12\/2026/.test(guiNhom[0].body.text), 'bản tin tuần: 1 tiêu đề + 7 người');
t(guiNhom.slice(1).every(c => /Năm: /.test(c.body.text) && !/^• /m.test(c.body.text)), 'bản tin tuần nhóm: nhắc ngắn, không có lý do chi tiết');
t(calls.some(c => c.body.chat_id === G && /📅 TUẦN/.test(c.body.text)), 'nhóm khác cũng nhận');
t(sleepMs >= 3000 * 7, 'nghỉ ~3s giữa các tin cùng nhóm: ' + sleepMs);
calls = [];
vm.runInContext(`chayBanTin(getEnv(), ${CN + 600e3})`, ctx);
t(calls.length === 0, 'chạy lại cùng ngày → không gửi');
calls = [];
vm.runInContext(`chayBanTin(getEnv(), ${Date.UTC(2026, 11, 21, 12, 0)})`, ctx);
t(calls.length === 0, 'thứ Hai thường → không gửi');
calls = [];
vm.runInContext(`chayBanTin(getEnv(), ${Date.UTC(2027, 0, 7, 12, 0)})`, ctx);
t(calls.some(c => /🌙 THÁNG 12 ÂM LỊCH/.test(c.body.text || '') && /08\/01\/2027/.test(c.body.text)), 'bản tin tháng gửi hôm trước mùng 1');
// hết giờ → lưu hàng đợi, hẹn chạy tiếp
delete props.bantin_xong; calls = []; triggers = triggers.filter(x => x.fn !== 'tiepBanTin');
const t0 = Date.UTC(2027, 1, 5, 12, 0); // tối giao thừa Đinh Mùi (Tết 06/02/2027)
con = vm.runInContext(`chayBanTin(getEnv(), ${t0}, null, { gioiHan: -1 })`, ctx);
t(con > 0 && cacheMap.has('bantin_q') && triggers.some(x => x.fn === 'tiepBanTin' && x.kieu.after === 60e3), 'hết giờ → lưu phần còn lại + hẹn tiếp sau 1 phút');
con = vm.runInContext(`chayBanTin(getEnv(), ${t0 + 60e3})`, ctx);
t(con === 0 && !cacheMap.has('bantin_q') && !triggers.some(x => x.fn === 'tiepBanTin') && calls.filter(c => /👤/.test(c.body.text || '')).length === 2 * ds().length, 'chạy tiếp gửi hết (năm + tháng cho mỗi người), xóa hẹn');
t(calls.some(c => /🎆 NĂM ĐINH MÙI 2027/.test(c.body.text || '') && /06\/02\/2027 – 25\/01\/2028/.test(c.body.text)) && calls.some(c => /🌙 THÁNG 1 ÂM LỊCH/.test(c.body.text || '')), 'tối giao thừa: bản tin năm + bản tin tháng Giêng');
const namTin = calls.find(c => /👤/.test(c.body.text || '') && /(Tháng thuận|Tháng khó|Cả 12 tháng)/.test(c.body.text));
t(namTin && /👉 /.test(namTin.body.text) && /Năm nay \(\d+ tuổi âm\)/.test(namTin.body.text) && !/cung /.test(namTin.body.text), 'bản tin năm: danh sách tháng thuận/khó + tổng kết, không thuật ngữ cung');
t(!namTin.body.text.includes('Tháng khó') || /Lý do tháng khó:\n• Tháng [\d, ]+: /.test(namTin.body.text), 'bản tin năm: lý do tháng khó gom nhóm');
calls = [];
ctx.thuBanTinThang();
t(calls.some(c => /🌙 THÁNG/.test(c.body.text || '')), 'hàm thử bản tin tháng');

// 10. chế độ hỏi tin mỗi phút (dự phòng)
calls = [];
ctx.cheDoHoiTin();
t(calls.some(c => c.method === 'deleteWebhook') && triggers.some(x => x.fn === 'hoiTinMoiPhut' && x.kieu.min === 1), 'chuyển sang hỏi tin');
pending = [Object.assign({ update_id: 5000 }, msg(7, '/ds')), Object.assign({ update_id: 5001 }, msg(7, '/laso'))];
calls = []; ctx.hoiTinMoiPhut();
t(calls.filter(c => c.method === 'sendMessage' || c.method === 'sendPhoto').length === 2 && props.offset === '5002', 'hỏi tin xử lý 2 tin + lưu offset');
t(calls.find(c => c.method === 'getUpdates').body.offset === 0, 'lần đầu offset 0');
calls = []; ctx.cheDoWebhook();
t(calls.some(c => c.method === 'setWebhook') && !triggers.some(x => x.fn === 'hoiTinMoiPhut'), 'về chế độ webhook');
t(/Đăng ký trong Sheet: \d+/.test(ctx.kiemTra()), 'kiemTra');
t(tooLong === 0, 'không tin nào quá 4096 ký tự');

console.log(`KẾT QUẢ BOT APPS SCRIPT: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
