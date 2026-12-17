// Kiểm tra bot với Telegram giả (không gửi tin thật): node tests/kiem-tra-bot.js
const fs = require('fs'), os = require('os'), path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tuvibot-'));
process.env.BOT_DATA_DIR = dir; process.env.TELEGRAM_BOT_TOKEN = 'TEST';
fs.writeFileSync(path.join(dir, 'dang-ky.json'), '[]'); fs.writeFileSync(path.join(dir, 'trang-thai.json'), '{}');

let sent = [], updates = [];
global.fetch = async (url, opt) => {
  const method = url.split('/').pop(), body = JSON.parse(opt.body);
  if (method === 'getUpdates') return { json: async () => ({ ok: true, result: updates.filter(u => u.update_id >= (body.offset || 0)) }) };
  if (method === 'sendMessage') { if (body.text.length > 4096) throw new Error('quá dài'); sent.push(body); return { json: async () => ({ ok: true, result: {} }) }; }
  throw new Error('method lạ ' + method);
};
const bot = require('../bot/bot.js');
let pass = 0, fail = 0; const t = (ok, msg) => { ok ? pass++ : (fail++, console.log('LỖI:', msg)); };
const G = -1001, msg = (id, uid, text) => ({ update_id: id, message: { message_id: id, chat: { id: G }, from: { id: uid, first_name: 'User' + uid }, text } });

(async () => {
  process.env.BOT_NOW = '2026-12-17T03:00:00Z';
  // 1. cú pháp đăng ký
  const p = bot.parseDangKy('25/12/2000 0:30 nam am Minh Anh', {});
  t(p && p.am && p.d === 25 && p.ten === 'Minh Anh' && p.nam, 'parse âm lịch');
  t(bot.parseDangKy('19/01/2001 nam', {}) === null, 'parse thiếu giờ');
  // 2. poll: đăng ký, sai cú pháp, tuần này, tháng này, link, help, hủy
  updates = [msg(1, 11, '/dangky 19/01/2001 00:30 nam Minh'), msg(2, 22, '/dangky@tuvi_bot 05/06/1990 08:00 nu Lan'),
    msg(3, 33, '/dangky sai'), msg(4, 11, '/tuannay'), msg(5, 22, '/thangnay'), msg(6, 11, '/laso'), msg(7, 44, '/help'),
    msg(8, 55, '/tuannay'), msg(9, 66, 'xin chào'), msg(10, 66, '/dangky 01/03/2024 01:00 nam am nhuan')];
  await bot.poll();
  const ds = JSON.parse(fs.readFileSync(path.join(dir, 'dang-ky.json'))), tt = JSON.parse(fs.readFileSync(path.join(dir, 'trang-thai.json')));
  t(ds.length === 2 && ds[1].ten === 'Lan' && !ds[1].nam, 'lưu 2 đăng ký');
  t(tt.offset === 11, 'offset = 11');
  t(sent.length === 9, 'trả lời 9 lệnh (bỏ tin thường), thực tế ' + sent.length);
  t(/Đã đăng ký/.test(sent[0].text) && /công khai/.test(sent[0].text), 'xác nhận đăng ký + cảnh báo công khai');
  t(/Sai cú pháp/.test(sent[2].text), 'báo sai cú pháp');
  t(/BẢN TIN TUẦN 14\/12\/2026 – 20\/12\/2026/.test(sent[3].text), 'tuần này đúng thứ Hai–Chủ nhật');
  t(/📖 Nguyệt hạn/.test(sent[3].text) && !/Lưu nhật|lưu nhật/.test(sent[3].text), 'không có lưu nhật, có lời giải');
  t(/BẢN TIN THÁNG 11 ÂM LỊCH \(năm Bính Ngọ\)/.test(sent[4].text) && /dương lịch/.test(sent[4].text), 'tháng âm + khoảng dương lịch');
  t(sent[5].text.startsWith('https://nemonguyend.github.io/tu_vi/#ns=2001-01-19T00:30'), 'link lá số');
  t(/chưa đăng ký/.test(sent[7].text), 'người chưa đăng ký');
  t(/không tồn tại/.test(sent[8].text), 'tháng nhuận không tồn tại');
  // poll lần 2 không xử lý lại
  sent = []; await bot.poll(); t(sent.length === 0, 'không trả lời lại tin cũ');
  // 3. bản tin theo lịch: 20/12/2026 Chủ nhật 19h → tuần 21–27/12
  sent = []; process.env.BOT_NOW = '2026-12-20T12:00:00Z'; await bot.bantin();
  t(sent.length === 1 && /BẢN TIN TUẦN 21\/12\/2026 – 27\/12\/2026/.test(sent[0].text) && /Minh/.test(sent[0].text) && /Lan/.test(sent[0].text), 'bản tin tuần Chủ nhật, cả nhóm');
  // ngày thường không phải hôm trước mùng 1 → không gửi
  sent = []; process.env.BOT_NOW = '2026-12-16T12:00:00Z'; await bot.bantin(); t(sent.length === 0, 'ngày thường không gửi');
  // 4. hôm trước mùng 1 âm: tìm ngày trước Tết 2027 (mùng 1 tháng Giêng)
  const AL = require('../assets/am-lich.js'); const tet = AL.lunar2solar(1, 1, 2027, 0);
  const jd = AL.jdFromDate(tet.d, tet.m, tet.y) - 1, [d, m, y] = AL.jdToDate(jd);
  sent = []; process.env.BOT_NOW = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T12:00:00Z`; await bot.bantin();
  const thang = sent.find(s => /BẢN TIN THÁNG/.test(s.text));
  t(thang && /THÁNG 1 ÂM LỊCH \(năm Đinh Mùi\)/.test(thang.text) && new RegExp('Từ ' + String(tet.d).padStart(2, '0') + '/' + String(tet.m).padStart(2, '0') + '/' + tet.y).test(thang.text), 'bản tin tháng Giêng 2027 từ ngày Tết');
  // 5. tháng nhuận (6 nhuận 2025): tiêu đề + nguyệt hạn đổi ở ngày 16
  const a = AL.lunar2solar(1, 6, 2025, 1), b = AL.lunar2solar(29, 6, 2025, 1);
  const txt = bot.banTin(JSON.parse(fs.readFileSync(path.join(dir, 'dang-ky.json'))).slice(0, 1), 'thang', AL.jdFromDate(a.d, a.m, a.y), AL.jdFromDate(b.d, b.m, b.y));
  t(/THÁNG 6 NHUẬN/.test(txt) && /15 ngày đầu/.test(txt) && /Nguyệt hạn từ/.test(txt), 'tháng nhuận chia đôi');
  // 5b. lời giải trong chat
  t(/📖 Nguyệt hạn ở .* – luận lá số gốc:\n• /.test(txt) && !/Chưa có dữ liệu sách/.test(txt) && !/📖 Tiểu hạn/.test(txt) && !/“/.test(txt), 'bản tin group: lời giải cung nguyệt hạn, không trích sách');
  const ds1 = JSON.parse(fs.readFileSync(path.join(dir, 'dang-ky.json'))).slice(0, 1);
  const ct = bot.banTin(ds1, 'tuan', ...bot.tuanNay(bot.nowVN()), true);
  t(/📖 Nguyệt hạn/.test(ct) && /📖 Tiểu hạn/.test(ct) && /“.+” — .+tr\.\d+/.test(ct), '/tuannay: nguyệt hạn + tiểu hạn + câu trích');
  sent = []; updates.push(msg(20, 11, '/tuannay')); await bot.poll();
  t(sent.length >= 1 && sent.every(s => s.text.length <= 4096) && /📖 Tiểu hạn/.test(sent.map(s => s.text).join('')), 'lệnh /tuannay trả lời có lời giải, mỗi tin ≤4096');
  // nhiều người trong group: tách tin, không lỗi
  const nhieu = Array.from({ length: 12 }, (_, i) => Object.assign({}, ds1[0], { user_id: 100 + i, d: 1 + i * 2, m: 1 + i % 12, h: i * 2 }));
  const dai = bot.banTin(nhieu, 'thang', AL.jdFromDate(a.d, a.m, a.y), AL.jdFromDate(b.d, b.m, b.y));
  t((dai.match(/📖 Nguyệt hạn/g) || []).length >= 12, 'bản tin 12 người đủ lời giải');
  t(!/Sao lưu|L\.Thái Tuế/.test(txt + ct), 'không in sao lưu');
  // 6. hủy
  sent = []; process.env.BOT_NOW = '2026-12-17T03:00:00Z'; updates.push(msg(21, 11, '/huy')); await bot.poll();
  t(JSON.parse(fs.readFileSync(path.join(dir, 'dang-ky.json'))).length === 1 && /Đã hủy/.test(sent[0].text), 'hủy đăng ký');
  console.log(`KẾT QUẢ BOT: ${pass} đạt, ${fail} lỗi`);
  console.log('--- Mẫu bản tin tuần ---\n' + bot.banTin(JSON.parse(fs.readFileSync(path.join(dir, 'dang-ky.json'))), 'tuan', ...bot.tuanTiep(bot.nowVN())));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
