// Ghép assets + src thành 1 file dist/worker.js (dán thẳng vào Cloudflare), và tạo kho luận giải gọn cho bot.
// Chạy: node bot-cf/build.js
const fs = require('fs'), path = require('path');
const goc = path.join(__dirname, '..');
const doc = f => fs.readFileSync(path.join(goc, f), 'utf8');
const parts = ['assets/am-lich.js', 'assets/an-sao.js', 'assets/sao-luu.js', 'assets/luan-giai.js'].map(f => `// ===== ${f} =====\n` + doc(f));
const out = `// Bot Tử Vi — Cloudflare Worker. File tự sinh bởi bot-cf/build.js, đừng sửa tay.\n` +
  `// An sao: chuyển từ lasotuvi (MIT, (c) 2016 doanguyen). Âm lịch: Hồ Ngọc Đức.\n` + parts.join('\n') + '\n// ===== bot-cf/src/worker-src.js =====\n' + doc('bot-cf/src/worker-src.js');
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'worker.js'), out);
// Kho gọn: chỉ mục đã duyệt, mỗi mục 1 câu trích (ưu tiên sách tiếng Việt nhóm B đã duyệt, không có thì bản dịch AI nhóm A)
const kho = JSON.parse(doc('data/luan-giai/van-mau.json'));
const gon = kho.muc.filter(m => m.duyet).map(m => {
  const o = { id: m.id, dieu_kien: m.dieu_kien, van_mau: m.van_mau, duyet: true };
  if (m.theo_can && m.theo_can.length) o.theo_can = m.theo_can;
  if (m.muon_doi_cung) o.muon_doi_cung = true;
  if (m.uu_tien) o.uu_tien = m.uu_tien;
  if (m.chu_de && m.chu_de.length) o.chu_de = m.chu_de;
  const b = (m.trich || []).find(t => t.nhom === 'B' && t.duyet !== false), a = (m.trich || []).find(t => t.dich);
  if (b) { const tr = (b.nguon.match(/tr\.\d+/) || [''])[0]; o.trich = { t: b.nguyen_van, n: b.nguon.split(',')[0] + (tr ? ', ' + tr : '') }; }
  else if (a) o.trich = { t: a.dich, n: a.nguon.split(',')[0] + ' (bản dịch AI)' };
  return o;
});
fs.writeFileSync(path.join(goc, 'data/luan-giai/van-mau-bot.json'), JSON.stringify({ phien_ban: kho.phien_ban, muc: gon }));
console.log(`worker.js ${(out.length / 1024).toFixed(0)} KB · van-mau-bot.json ${gon.length} mục, ${(fs.statSync(path.join(goc, 'data/luan-giai/van-mau-bot.json')).size / 1024).toFixed(0)} KB`);
