// Ghép assets + src thành 1 file bot-gas/dist/Code.gs (dán thẳng vào Apps Script), và tạo kho luận giải gọn cho bot và cho web.
// Chạy lại mỗi khi sửa data/luan-giai/van-mau.json, data/luan-giai/van-han.json hoặc assets/*.js.
// Chạy: node bot-gas/build.js
const fs = require('fs'), path = require('path');
const goc = path.join(__dirname, '..');
const doc = f => fs.readFileSync(path.join(goc, f), 'utf8');
const parts = ['assets/am-lich.js', 'assets/an-sao.js', 'assets/sao-luu.js', 'assets/luan-giai.js', 'assets/van-han.js', 'assets/ban-tin.js'].map(f => `// ===== ${f} =====\n` + doc(f));
parts.push('// ===== data/luan-giai/van-han.json (kho câu vận hạn) =====\n(typeof globalThis !== \'undefined\' ? globalThis : this).KHO_VAN_HAN = ' + JSON.stringify(JSON.parse(doc('data/luan-giai/van-han.json'))) + ';');
const out = `// Bot Tử Vi — Google Apps Script. File tự sinh bởi bot-gas/build.js, đừng sửa tay.\n` +
  `// An sao: chuyển từ lasotuvi (MIT, (c) 2016 doanguyen). Âm lịch: Hồ Ngọc Đức.\n` + parts.join('\n') + '\n// ===== bot-gas/src/bot-src.js =====\n' + doc('bot-gas/src/bot-src.js');
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'Code.gs'), out);
fs.copyFileSync(path.join(__dirname, 'appsscript.json'), path.join(__dirname, 'dist', 'appsscript.json'));
// Kho gọn: chỉ mục đã duyệt, mỗi mục 1 câu trích (ưu tiên sách tiếng Việt nhóm B đã duyệt, không có thì bản dịch AI nhóm A)
const kho = JSON.parse(doc('data/luan-giai/van-mau.json'));
const gon = kho.muc.filter(m => m.duyet).map(m => {
  const o = { id: m.id, dieu_kien: m.dieu_kien, van_mau: m.van_mau, duyet: true };
  if (m.theo_can && m.theo_can.length) o.theo_can = m.theo_can;
  if (m.muon_doi_cung) o.muon_doi_cung = true;
  if (m.uu_tien) o.uu_tien = m.uu_tien;
  if (m.chu_de && m.chu_de.length) o.chu_de = m.chu_de;
  if (m.van_chung != null && m.duyet_moi) { o.van_chung = m.van_chung; o.nhanh = m.nhanh || []; o.duyet_moi = true; } // bot chỉ dùng văn mới đã duyệt
  const b = (m.trich || []).find(t => t.nhom === 'B' && t.duyet !== false), a = (m.trich || []).find(t => t.dich);
  if (o.van_chung != null) return o; // văn mới đã dễ hiểu: bỏ câu trích cho gọn (giống web)
  if (b) { const tr = (b.nguon.match(/tr\.\d+/) || [''])[0]; o.trich = { t: b.nguyen_van, n: b.nguon.split(',')[0] + (tr ? ', ' + tr : '') }; }
  else if (a) o.trich = { t: a.dich, n: a.nguon.split(',')[0] + ' (bản dịch AI)' };
  return o;
});
fs.writeFileSync(path.join(goc, 'data/luan-giai/van-mau-bot.json'), JSON.stringify({ phien_ban: kho.phien_ban, muc: gon }));
// Kho gọn cho web: chỉ phần web hiển thị (văn mới + điều kiện), bỏ câu trích và văn cũ để tải nhanh
const web = kho.muc.filter(m => m.duyet).map(m => {
  const o = { id: m.id, dieu_kien: m.dieu_kien, van_chung: m.van_chung, nhanh: m.nhanh || [], duyet: true, duyet_moi: !!m.duyet_moi };
  if (m.loai_chung) o.loai_chung = m.loai_chung; // loại câu (thuan/luu_y/trung/so) để web chia nhóm
  if (m.van_chung == null) { o.van_mau = m.van_mau; if (m.theo_can && m.theo_can.length) o.theo_can = m.theo_can; }
  if (m.muon_doi_cung) o.muon_doi_cung = true;
  if (m.uu_tien) o.uu_tien = m.uu_tien;
  if (m.chu_de && m.chu_de.length) o.chu_de = m.chu_de;
  return o;
});
fs.writeFileSync(path.join(goc, 'data/luan-giai/van-mau-web.json'), JSON.stringify({ phien_ban: kho.phien_ban, muc: web }));
console.log(`van-mau-web.json ${web.length} mục, ${(fs.statSync(path.join(goc, 'data/luan-giai/van-mau-web.json')).size / 1024).toFixed(0)} KB`);
console.log(`Code.gs ${(out.length / 1024).toFixed(0)} KB · van-mau-bot.json ${gon.length} mục, ${(fs.statSync(path.join(goc, 'data/luan-giai/van-mau-bot.json')).size / 1024).toFixed(0)} KB`);
