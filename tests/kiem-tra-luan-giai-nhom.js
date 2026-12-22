// Kiểm tra luận giải chia nhóm (thiết kế 22/12: R1 nhóm, R2 gộp, R3 số liệu, R4 câu cụt, R6 cung trống, R7 giọng văn)
//   node bot-gas/build.js && node tests/kiem-tra-luan-giai-nhom.js
const fs = require('fs'), path = require('path');
const AS = require('../assets/an-sao.js'), LG = require('../assets/luan-giai.js');
const kho = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/luan-giai/van-mau-web.json'), 'utf8'));
let pass = 0, fail = 0; const t = (ok, msg) => { ok ? pass++ : (fail++, console.log('LỖI:', msg)); };
const LOAI = ['thuan', 'luu_y', 'trung', 'so'];
kho.muc.forEach(m => {
  if (m.van_chung) t(LOAI.includes(m.loai_chung), 'thiếu loại câu chung ' + m.id);
  (m.nhanh || []).forEach((n, i) => t(LOAI.includes(n.loai), 'thiếu loại nhánh ' + m.id + '#' + (i + 1)));
});
const chuan = s => s.toLowerCase().replace(/[.,;:()]/g, '').replace(/\s+/g, ' ').trim();
let rong = 0, soDong = 0, mem = 0;
for (let i = 0; i < 300; i++) {
  const inp = { d: 1 + (i * 7) % 28, m: 1 + (i * 5) % 12, y: 1940 + (i * 13) % 80, h: (i * 3) % 24, mi: 0, am: false, leap: false, nam: i % 2 === 0 };
  const c = AS.lapLaSo(inp), r = LG.ghep(c, kho, false, { ten: 'Lan' });
  r.phan1.concat(r.phan2).forEach(p => {
    const k = LG.tongHop(p.muc, c, 'Lan'), tat = k.so.concat(k.dac_diem, k.thuan, k.luu_y), noi = (p.cung || p.chu_de);
    if (k.rong) { rong++; t(!p.muc.length || p.muc.every(m => (m.cau || []).every(x => /^(Cung \S+(?: \S+)? (?:có|mượn sao cung đối diện:) [^,;.]+|Mệnh có [^,;.]+)\.?$/.test(x.t.trim()))), 'rỗng nhưng có câu: ' + noi); }
    const ns = tat.map(chuan);
    t(new Set(ns).size === ns.length, 'câu trùng trong ' + noi + ': ' + tat.join(' | '));
    t(!tat.some(x => /^(Cung \S+(?: \S+)? có [^,;.]+|Mệnh có [^,;.]+)\.$/.test(x) && !/ nên | là | đây /.test(x)), 'còn câu cụt: ' + noi);
    t(!tat.some(x => /[{}\u0001\u0002]|undefined|NaN|\.\.$/.test(x)), 'sót chữ: ' + tat.join(' | '));
    if (p.cung) { t(k.so.length <= 1, 'quá 1 dòng số liệu: ' + noi); soDong += k.so.length; }
    t(!k.thuan.concat(k.dac_diem).some(x => /^(Tuy nhiên|Tuy vậy)/.test(x)), 'câu "Tuy nhiên" ngoài nhóm lưu ý');
    mem += k.luu_y.filter(x => /^Theo sách, /.test(x)).length;
    t(!k.luu_y.some(x => /^Theo sách, [A-ZĐ]\S* [a-zđ]/.test(x) && !/^Theo sách, (Thiên|Thái|Tử|Vũ|Liêm|Tham|Cự|Phá|Thất)/.test(x)), 'viết hoa sai sau "Theo sách,"');
    const goi = tat.join(' ').match(/(anh|chị) Lan/g) || [];
    t(goi.length <= 1, 'gọi tên quá 1 lần trong ' + noi);
  });
}
t(rong > 0 && soDong > 0 && mem > 0, `phủ đủ trường hợp: cung trống ${rong}, dòng số liệu ${soDong}, "Theo sách" ${mem}`);
console.log(`KẾT QUẢ LUẬN GIẢI NHÓM: ${pass} đạt, ${fail} lỗi (trống ${rong}, số liệu ${soDong}, "Theo sách" ${mem})`);
process.exit(fail ? 1 : 0);
