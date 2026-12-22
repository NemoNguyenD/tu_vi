// Kiểm tra bản tin dễ hiểu dùng chung web + bot (assets/ban-tin.js): node tests/kiem-tra-ban-tin.js
const fs = require('fs'), path = require('path');
const AS = require('../assets/an-sao.js'), BT = require('../assets/ban-tin.js');
const goc = path.join(__dirname, '..');
let pass = 0, fail = 0; const t = (ok, msg) => { ok ? pass++ : (fail++, console.log('LỖI:', msg)); };
const xau = /undefined|NaN|\{|• \.|• $|: \.|– \./m;
for (let i = 0; i < 400; i++) {
  const r = { ten: 'T' + i, nam: i % 2 === 0, d: 1 + (i * 7) % 28, m: 1 + (i * 5) % 12, y: 1930 + (i * 11) % 96, h: (i * 5) % 24, mi: i % 3 ? null : 15, am: i % 6 === 0, leap: false };
  const c = AS.lapLaSo({ d: r.d, m: r.m, y: r.y, h: r.h, mi: r.mi || 0, am: r.am, leap: false, nam: r.nam });
  const now = BT.homNay(Date.UTC(2026 + (i % 4), i % 12, 1 + (i % 27), 5)), m = BT.thangAmChua(now.jd), w = BT.tuanNay(now);
  const all = [BT.nguoi(r)].concat(BT.thang(c, m[0], m[1]), BT.nam(c, BT.namAm(now) + (i % 3)), BT.tuan(c, w[0], w[1])).join('\n');
  t(!xau.test(all), 'sót chữ: ' + all.slice(0, 400));
  const n = BT.nam(c, BT.namAm(now));
  t(n.some(l => /^👉 /.test(l)) && n.filter(l => /^(🔹|▫️|🔻) (Tháng thuận|Tháng khó|Các tháng còn lại|Cả 12 tháng)/.test(l)).length >= 1, 'bản tin năm có danh sách tháng + tổng kết');
  const th = BT.thang(c, m[0], m[1]);
  t(/^(🔹|▫️|🔻) (10 năm này|Chưa vào)/.test(th[0]) && /^👉 /.test(th[th.length - 1]) && !th.join('\n').match(/cung |Hóa |Kình|Đà La/), 'bản tin tháng: thứ tự + không thuật ngữ');
}
t(BT.CUOI === '🔮 Thầy Đạt đã xem (chi phí 500k)', 'dòng cuối');
t(/🎆 NĂM ĐINH MÙI 2027\n06\/02\/2027 – 25\/01\/2028/.test(BT.tieuDe('nam', 2027)), 'tiêu đề năm');
// web + bot cùng dùng file này
const html = fs.readFileSync(path.join(goc, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(goc, 'sw.js'), 'utf8'), app = fs.readFileSync(path.join(goc, 'assets/app.js'), 'utf8');
t(/<script src="assets\/ban-tin.js" defer><\/script>[\s\S]*<script src="assets\/app.js"/.test(html) && /id="tomTat"/.test(html), 'web nạp ban-tin.js trước app.js + có khối tóm tắt');
t(/main class="layout">[\s\S]*id="boardWrap"[\s\S]*id="tomTat"[\s\S]*id="detail"/.test(html), 'khối tóm tắt ngay dưới bàn lá số');
t(sw.includes("'assets/ban-tin.js'"), 'sw cache ban-tin.js');
t(/yx === namNay/.test(app), 'web ẩn tháng/tuần khi khác năm hiện tại');
const gs = path.join(goc, 'bot-gas/dist/Code.gs');
t(fs.existsSync(gs) && fs.readFileSync(gs, 'utf8').includes('// ===== assets/ban-tin.js ====='), 'Code.gs có ban-tin.js (chạy node bot-gas/build.js)');
console.log(`KẾT QUẢ BẢN TIN: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
