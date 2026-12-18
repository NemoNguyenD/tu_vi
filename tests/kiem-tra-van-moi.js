// Kiểm tra văn viết lại (van_chung + nhanh) trên nhiều lá số ngẫu nhiên: node tests/kiem-tra-van-moi.js
const AS = require('../assets/an-sao.js'), LG = require('../assets/luan-giai.js');
const kho = require('../data/luan-giai/van-mau.json');
let pass = 0, fail = 0; const t = (ok, msg) => { ok ? pass++ : (fail++, console.log('LỖI:', msg)); };
const moi = kho.muc.filter(m => m.van_chung != null);
const ALLOW = /\{(xh|Xh|sao|noi|cung|chi|can)\}/g;
const tatCaSao = new Set();
for (let y = 1950; y < 2010; y += 7) for (let h = 0; h < 24; h += 2) {
  const c = AS.lapLaSo({ d: 3 + (y % 25), m: 1 + (h % 12), y, h, mi: 0, nam: true });
  Object.values(c.houses).forEach(x => x.stars.forEach(s => tatCaSao.add(s.name)));
}
// 1. cấu trúc
moi.forEach(m => {
  const all = [m.van_chung].concat((m.nhanh || []).map(n => n.van));
  t(all.every(s => !/sách/i.test(s)), m.id + ': còn chữ "sách"');
  t(all.every(s => !s.replace(ALLOW, '').match(/[{}]/)), m.id + ': chỗ thay lạ');
  t(!/\{(sao|noi)\}/.test(m.van_chung), m.id + ': {sao}/{noi} chỉ dùng trong câu có điều kiện');
  (m.nhanh || []).forEach((n, i) => {
    t(!/\{sao\}/.test(n.van) || (n.gap && n.gap.length), m.id + ' nhánh ' + (i + 1) + ': có {sao} mà không có gap');
    (n.gap || []).forEach(s => t(tatCaSao.has(s), m.id + ': tên sao không có trên lá số: ' + s));
    t(!n.pham_vi || ['dong_cung', 'tam_phuong', 'xung', 'tam_hop'].includes(n.pham_vi), m.id + ': pham_vi sai');
  });
});
// 2. hiển thị trên lá số ngẫu nhiên: không sót chỗ thay, đúng anh/chị, mỗi nhánh hiện được ít nhất 1 lần
let seed = 11; const rnd = n => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) % n; };
const hien = {}; let lan = 0;
const khoa = v => v.split(/\{[^}]+\}/).reduce((a, b) => b.trim().length > a.length ? b.trim() : a, ''); // đoạn chữ cố định dài nhất của nhánh
for (let i = 0; i < 12000; i++) {
  const nam = rnd(2) === 0, c = AS.lapLaSo({ d: 1 + rnd(28), m: 1 + rnd(12), y: 1940 + rnd(80), h: rnd(24), mi: 0, nam });
  const r = LG.ghep(c, kho, true);
  r.phan1.forEach(p => p.muc.forEach(m => {
    if (m.van_chung == null) return;
    lan++;
    if (m.id === 'D3-022') { if (/không sợ/.test(m.van)) hien.mien = 1; t(!(/không sợ/.test(m.van) && /chia ly/.test(m.van)), 'D3-022: nhánh mien không loại câu xấu'); }
    if (/[{}]/.test(m.van)) t(false, m.id + ': sót chỗ thay: ' + m.van);
    const vx = m.van.replace(/anh chị em|anh em|chị em/g, '');
    if ((nam ? /(^|[^\p{L}])chị(?!\p{L})/u : /(^|[^\p{L}])anh(?!\p{L})/u).test(vx)) { t(false, m.id + ': sai xưng hô: ' + m.van); return; }
    (m.nhanh || []).forEach((n, j) => { const k = khoa(n.van); if (k.length > 5 && m.van.includes(k)) hien[m.id + '#' + j] = 1; });
  }));
}
t(lan > 100, 'có văn mới hiển thị (nhap=1): ' + lan);
t(hien.mien, 'nhánh có mien (D3-022) hiện được');
const khongHien = [];
moi.forEach(m => (m.nhanh || []).forEach((n, j) => { if (khoa(n.van).length > 5 && !hien[m.id + '#' + j]) khongHien.push(m.id + '#' + (j + 1)); }));
t(!khongHien.length, 'nhánh không bao giờ hiện: ' + khongHien.join(', '));
// 3. chưa duyệt thì chế độ thường vẫn dùng văn cũ
const c0 = AS.lapLaSo({ d: 21, m: 1, y: 1970, h: 16, mi: 0, nam: true });
const r0 = LG.ghep(c0, kho, false).phan1[0].muc.find(m => m.id === 'D1-001');
t(r0 && (r0.van ? !!r0.duyet_moi : true), 'chưa duyệt → web thường hiện văn cũ');
// 4. gọi tên: lần đầu "chị Hạnh", sau đó "chị"
const hanh = AS.lapLaSo({ d: 24, m: 7, y: 2001, h: 16, mi: 12, nam: false });
const rt = LG.ghep(hanh, kho, false, { ten: ' Nguyễn Hồng Hạnh ' }).phan1[0].muc[0].van;
t(/chị Hạnh/.test(rt) && (rt.match(/Hạnh/g) || []).length === 1 && !/[\u0001\u0002]/.test(rt), 'gọi tên 1 lần/đoạn: ' + rt.slice(0, 80));
t(!/Hạnh/.test(LG.ghep(hanh, kho, false).phan1[0].muc[0].van), 'không nhập tên thì không có tên');
// 5. thuật ngữ
const TN = require('../assets/thuat-ngu.js') || globalThis.ThuatNgu;
const TNg = globalThis.ThuatNgu;
const gx = TNg.gan('Tuy nhiên trong tam phương cung Mệnh có Linh Tinh và Linh Tinh');
t((gx.match(/data-gl="Linh Tinh"/g) || []).length === 1 && /data-gl="tam phương"/.test(gx) && /data-gl="cung Mệnh"/.test(gx), 'gắn thuật ngữ, mỗi từ 1 lần');
t(Object.keys(TNg.CUNG).length === 12 && Object.values(TNg.TU).every(v => v.length > 5), 'đủ 12 cung, giải thích không rỗng');
console.log(`KẾT QUẢ VĂN MỚI: ${pass} đạt, ${fail} lỗi (${moi.length} mục viết lại)`);
process.exit(fail ? 1 : 0);
