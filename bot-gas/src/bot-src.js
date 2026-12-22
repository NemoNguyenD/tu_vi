/* Bot Telegram Tử Vi — Google Apps Script + Google Sheet.
   File này được bot-gas/build.js ghép sau các file assets/*.js (AmLich, AnSao, SaoLuu, LuanGiai) thành bot-gas/dist/Code.gs.
   Cấu hình (Project Settings → Script Properties):
     TELEGRAM_BOT_TOKEN · WEBHOOK_KEY (chuỗi tự đặt, chỉ chữ/số/_-) · WEB_APP_URL (link /exec sau khi Deploy)
     WEB_URL (tuỳ chọn, mặc định https://nemonguyend.github.io/tu_vi/)
   Dữ liệu: tab DangKy (danh sách đăng ký, xem/sửa tay được), tab NhatKy (lỗi). Phiên đăng ký bằng nút: CacheService (1 giờ).
   Bản tin: vận hạn theo Tử Vi Nghiệm Lý (assets/van-han.js + data/luan-giai/van-han.json, nhúng sẵn khi build):
   đại vận, tiểu hạn năm, tháng âm (tháng Giêng luôn ở Dần). Câu chữ lấy từ kho câu mẫu cố định; không có lời bình do máy viết.
   Tự gửi (19h–20h): bản tin tháng (hôm trước mùng 1 âm), bản tin năm (tối giao thừa). /tuannay chỉ khi gõ.
   Mỗi người dùng đăng ký được tối đa 10 người / nhóm (phân biệt bằng tên). /laso gửi ảnh lá số gọn (Drive API) + link web. */
var GOC = (typeof globalThis !== 'undefined') ? globalThis : this;
const AL = GOC.AmLich, AS = GOC.AnSao, SL = GOC.SaoLuu, LG = GOC.LuanGiai, VH = GOC.VanHan, KVH = GOC.KHO_VAN_HAN;
const CHI = AS.CHI;
const WEB_MAC_DINH = 'https://nemonguyend.github.io/tu_vi/';
const pad = n => (n < 10 ? '0' : '') + n;
const CUOI = '🔮 Thầy Đạt đã xem (chi phí 500k)';
const TOI_DA = 10; // số người tối đa mỗi người dùng đăng ký trong 1 nhóm
const CAP_NHAT = ['message', 'callback_query'];

function getEnv() {
  const p = PropertiesService.getScriptProperties().getProperties();
  return { TELEGRAM_BOT_TOKEN: (p.TELEGRAM_BOT_TOKEN || '').trim(), WEBHOOK_KEY: (p.WEBHOOK_KEY || '').trim(),
    WEB_APP_URL: (p.WEB_APP_URL || '').trim(), WEB_URL: (p.WEB_URL || '').trim() || WEB_MAC_DINH };
}

/* ================= Telegram ================= */
function tg(env, method, body, lan) {
  const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/' + method, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body || {}), muteHttpExceptions: true
  });
  let j;
  try { j = JSON.parse(r.getContentText()); } catch (e) { throw new Error(method + ': HTTP ' + r.getResponseCode()); }
  // quá giới hạn gửi (429): chờ theo Telegram yêu cầu rồi thử lại 1 lần
  if (!j.ok && j.parameters && j.parameters.retry_after && !lan) { Utilities.sleep(Math.min(30, j.parameters.retry_after) * 1000 + 200); return tg(env, method, body, 1); }
  if (!j.ok) throw new Error(method + ': ' + (j.description || r.getResponseCode()));
  return j.result;
}
function send(env, chatId, text, opt) {
  // Telegram giới hạn 4096 ký tự/tin → tách theo dòng
  const parts = []; let cur = '';
  for (const line of text.split('\n')) { if ((cur + line).length > 3900) { parts.push(cur); cur = ''; } cur += line + '\n'; }
  if (cur.trim()) parts.push(cur);
  let last;
  for (let i = 0; i < parts.length; i++) {
    const b = { chat_id: chatId, text: parts[i], disable_web_page_preview: true };
    if (opt && opt.replyTo && i === 0) b.reply_parameters = { message_id: opt.replyTo, allow_sending_without_reply: true };
    if (opt && opt.markup && i === parts.length - 1) b.reply_markup = opt.markup;
    last = tg(env, 'sendMessage', b);
  }
  return last;
}
function sua(env, chatId, msgId, text, markup) {
  const b = { chat_id: chatId, message_id: msgId, text, disable_web_page_preview: true };
  if (markup) b.reply_markup = markup;
  try { return tg(env, 'editMessageText', b); }
  catch (e) { if (!/not modified/.test(e.message)) throw e; }
}

/* ================= Google Sheet: tab DangKy, NhatKy ================= */
const TAB_DK = 'DangKy', TAB_LOG = 'NhatKy';
const COT = ['chat_id', 'user_id', 'Tên', 'Giới tính', 'Ngày', 'Tháng', 'Năm', 'Giờ', 'Phút', 'Lịch (Dương/Âm)', 'Tháng nhuận (x)', 'Ngày đăng ký'];
// Script gắn với Google Sheet (Extensions → Apps Script) nên dùng luôn Sheet đang mở
function soTinh() { return SpreadsheetApp.getActiveSpreadsheet(); }
function bang(ten) {
  const ss = soTinh();
  let sh = ss.getSheetByName(ten);
  if (!sh) {
    sh = ss.insertSheet(ten);
    const cot = ten === TAB_DK ? COT : ['Thời gian', 'Ở đâu', 'Lỗi'];
    sh.getRange(1, 1, 1, cot.length).setValues([cot]).setFontWeight('bold');
    sh.setFrozenRows(1);
    if (ten === TAB_DK) sh.getRange('A:L').setNumberFormat('@'); // giữ nguyên dạng chữ (chat_id dài, ngày dd/mm/yyyy)
  }
  return sh;
}
const bo = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').trim().toLowerCase();
function tuDong(v) {
  const n = k => (v[k] === '' || v[k] == null ? null : Number(v[k]));
  let ngay = v[11];
  if (ngay instanceof Date) ngay = fmtD({ d: ngay.getDate(), m: ngay.getMonth() + 1, y: ngay.getFullYear() });
  return { chat_id: n(0), user_id: n(1), ten: String(v[2] || '').trim() || 'Bạn', nam: bo(v[3]) === 'nam',
    d: n(4), m: n(5), y: n(6), h: n(7), mi: n(8), am: /^am/.test(bo(v[9])), leap: /^am/.test(bo(v[9])) && bo(v[10]) !== '', ngay_dk: String(ngay || '') };
}
function thanhDong(r) {
  return [String(r.chat_id), String(r.user_id), r.ten, r.nam ? 'Nam' : 'Nữ', String(r.d), String(r.m), String(r.y), String(r.h),
    r.mi == null ? '' : String(r.mi), r.am ? 'Âm' : 'Dương', r.am && r.leap ? 'x' : '', r.ngay_dk || ''];
}
function docDS(env) {
  const sh = bang(TAB_DK), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, COT.length).getValues().filter(v => String(v[0]).trim() !== '' && String(v[1]).trim() !== '').map(tuDong);
}
function ghiDS(env, ds) {
  const sh = bang(TAB_DK), n = sh.getLastRow();
  if (n > 1) sh.getRange(2, 1, n - 1, COT.length).clearContent();
  if (ds.length) sh.getRange(2, 1, ds.length, COT.length).setValues(ds.map(thanhDong));
}
function ghiLoi(noi, e) {
  try {
    console.log(noi, e && (e.stack || e.message || e));
    const sh = bang(TAB_LOG);
    sh.appendRow([new Date(), noi, String(e && (e.message || e)).slice(0, 500)]);
    if (sh.getLastRow() > 600) sh.deleteRows(2, 100);
  } catch (x) { }
}

/* ================= phiên đăng ký bằng nút (CacheService, tự hết hạn 1 giờ) ================= */
const khoaWz = (chat, uid) => 'wz:' + chat + ':' + uid;
function docWz(env, chat, uid) { const v = CacheService.getScriptCache().get(khoaWz(chat, uid)); return v ? JSON.parse(v) : null; }
function ghiWz(env, chat, uid, st) { CacheService.getScriptCache().put(khoaWz(chat, uid), JSON.stringify(st), 3600); }
function xoaWz(env, chat, uid) { CacheService.getScriptCache().remove(khoaWz(chat, uid)); }

/* ================= ngày giờ, lá số, bản tin ================= */
function nowVN(t) {
  const v = new Date((t ? new Date(t) : new Date()).getTime() + 7 * 3600e3);
  return { d: v.getUTCDate(), m: v.getUTCMonth() + 1, y: v.getUTCFullYear(), wd: v.getUTCDay(), jd: AL.jdFromDate(v.getUTCDate(), v.getUTCMonth() + 1, v.getUTCFullYear()) };
}
function jd2(jd) { const [d, m, y] = AL.jdToDate(jd); return { d, m, y }; }
function fmtD(o) { return pad(o.d) + '/' + pad(o.m) + '/' + o.y; }
function fmtAm(l) { return pad(l.d) + '/' + pad(l.m) + (l.leap ? ' nhuận' : ''); }
const chiGio = h => CHI[Math.floor((h + 1) / 2) % 12 + 1];
function gioTxt(r) { return r.mi == null ? `${r.h}h – giờ ${chiGio(r.h)}` : `${pad(r.h)}:${pad(r.mi)}`; }
function inpOf(r) { return { d: r.d, m: r.m, y: r.y, h: r.h, mi: r.mi || 0, am: !!r.am, leap: !!r.leap, nam: !!r.nam }; }
function moTa(r) { return `${r.ten} (${r.nam ? 'Nam' : 'Nữ'}, ${pad(r.d)}/${pad(r.m)}/${r.y}${r.am ? ' âm' + (r.leap ? ' nhuận' : '') : ''} ${gioTxt(r)})`; }
function link(env, r) {
  return (env.WEB_URL || WEB_MAC_DINH) + '#ns=' + r.y + '-' + pad(r.m) + '-' + pad(r.d) + 'T' + pad(r.h) + ':' + pad(r.mi || 0) +
    '&lich=' + (r.am ? 'am' : 'duong') + (r.am && r.leap ? '&nhuan=1' : '') + '&gt=' + (r.nam ? 'nam' : 'nu');
}
function cungTxt(c) { return c ? `${c.palace} (${c.chi})` : '—'; }
/* tên cung kèm nghĩa đời thường: "Tật Ách (sức khỏe)" */
const cungN = p => { const n = VH.nghiaCung(p); return n ? `${p} (${n})` : p; };
/* kèm địa chi: "Phúc Đức (Sửu · phúc phần)" */
const cungC = (p, chi) => { const n = VH.nghiaCung(p); return `${p} (${chi}${n ? ' · ' + n : ''})`; };
const khoaTen = s => bo(s).replace(/\s+/g, ' ');
const cuaToi = (ds, chat, uid) => ds.filter(r => r.chat_id === chat && r.user_id === uid);

const DAU = ['🔻', '▫️', '🔹']; // Khó, Bình, Thuận (kèm chữ, không chỉ dựa vào ký hiệu)
const mucTxt = x => `${DAU[x.muc]} ${x.nhan}`;
const loiVH = (x, chart) => VH.loi(KVH, x, chart);
/* Các tháng âm (năm, tháng hạn) mà khoảng ngày jdA..jdB đi qua; tháng nhuận: 15 ngày đầu như tháng trước, từ ngày 16 như tháng sau */
function cacThangHan(chart, jdA, jdB) {
  const ds = [];
  for (let jd = jdA; jd <= jdB; jd++) {
    const o = jd2(jd), h = SL.hanNgay(chart, o.d, o.m, o.y), key = h.am.y + '|' + h.thang_han;
    if (!ds.length || ds[ds.length - 1].key !== key) ds.push({ key, from: o, nam: h.am.y, t: h.thang_han });
  }
  return ds;
}
/* ---------- câu chữ bản tin bot: ngắn, ít thuật ngữ (mẫu user chốt 22/12). Web vẫn dùng kho câu đầy đủ van-han.json ----------
   Mỗi mã lý do → [câu đầy đủ, cụm ngắn]. Chữ "Năm" được đổi thành "Tháng" cho lý do của tháng. */
const NGAN = {
  thien_thoi_dong: ['Đại vận hợp với tuổi: giai đoạn dễ thành công nhất.', 'giai đoạn dễ thành công nhất'],
  thien_thoi_sinh_nhap: ['Thuận lợi đến dễ nhưng hay hụt hẫng, nên tránh mở rộng quá sức.', 'thuận lợi đến dễ nhưng hay hụt hẫng'],
  thien_thoi_sinh_xuat: ['Công sức bỏ ra, người khác hưởng nhiều hơn mình.', 'công sức bỏ ra, người khác hưởng nhiều'],
  thien_thoi_khac_xuat: ['Phải tự gắng sức mới được việc.', 'phải tự gắng sức mới được việc'],
  thien_thoi_khac_nhap: ['Thế yếu, khó tranh đua, nên giữ gìn hơn là mạo hiểm.', 'thế yếu, nên giữ gìn'],
  co_ma: ['Gắng sức dễ có kết quả.', 'gắng sức dễ có kết quả'],
  nhan_hoa: ['Dễ được lòng người, có người giúp.', 'có người giúp'],
  khac_nhom: ['Nên mềm mỏng trong quan hệ.', 'nên mềm mỏng trong quan hệ'],
  sat: ['Có sao xấu: vất vả hơn, đề phòng hao tổn.', 'có sao xấu'],
  dia_loi: ['Chỗ đứng khá yên ổn.', 'chỗ đứng yên ổn'],
  can_sinh_nhap: ['Năm nâng đỡ tuổi: dễ được giúp.', 'năm nâng đỡ tuổi'],
  can_khac_xuat: ['Phải chủ động, cố gắng thì được.', 'phải chủ động mới được'],
  can_dong: ['Năm bình ổn.', 'năm bình ổn'],
  can_sinh_xuat: ['Dễ hao tiền, tốn sức.', 'dễ hao tiền'],
  can_khac_nhap: ['Năm khắc tuổi: nhiều trở ngại.', 'năm khắc tuổi'],
  xung: ['Năm xung tuổi: dễ có thay đổi, va chạm.', 'năm xung tuổi'],
  thien_khac_dia_xung: ['Năm vừa khắc vừa xung tuổi: cần đặc biệt thận trọng.', 'năm khắc và xung tuổi'],
  pha: ['Dễ hao hụt, việc dở dang.', 'dễ hao hụt'],
  nap_am_xau_sinh_xuat: ['Dễ hao sức, hao tiền.', 'dễ hao sức, hao tiền'],
  nap_am_xau_khac_nhap: ['Dễ bị lấn át, khó tranh đua.', 'dễ bị lấn át'],
  nap_am_tot: ['Năm hỗ trợ tuổi.', 'năm hỗ trợ tuổi'],
  sat_thang: ['', 'có sao xấu, đề phòng hao tổn'],
  sat_thang_nhe: ['', 'có sao xấu nhẹ, cẩn thận hơn'],
  thang_khong_sat: ['', 'không có sao xấu đáng ngại']
};
const hoa1 = s => s.charAt(0).toUpperCase() + s.slice(1);
function ngan(x, thang) {
  const k = x.ma === 'nap_am_xau' ? 'nap_am_xau_' + x.qh : x.ma, v = NGAN[k] || ['', ''];
  const doi = s => (thang ? s.replace(/^Năm /, 'Tháng ').replace(/^năm /, 'tháng ') : s);
  return { du: doi(v[0]), ngan: doi(v[1]) };
}
const MUC_HOA = ['KHÓ', 'BÌNH', 'THUẬN'];
const dauMuc = x => `${DAU[x.muc]}`;
function nguoiTxt(r) {
  return `👤 ${r.ten} · ${r.nam ? 'Nam' : 'Nữ'} · ${pad(r.d)}/${pad(r.m)}/${r.y}${r.am ? ' âm' + (r.leap ? ' nhuận' : '') : ''}, ` +
    (r.mi == null ? `${r.h}h (giờ ${chiGio(r.h)})` : `${pad(r.h)}:${pad(r.mi)}`);
}
/* tháng: "Tháng bình ổn, không có sao xấu đáng ngại." */
const thangCau = t => hoa1(t.ly_do.map(l => ngan(l, true).ngan).filter(Boolean).join(', ')) + '.';
/* tổng kết bản tin tháng: nền 10 năm + năm + tháng */
function tongThang(dv, th, mt) {
  const n = dv ? ['Nền 10 năm đang khó.', 'Nền 10 năm ở mức bình.', 'Nền 10 năm đang tốt.'][dv.muc] : 'Chưa vào đại vận đầu tiên.';
  const y = th.muc === 2 ? (dv && dv.muc === 2 ? 'Năm nay cũng thuận, nên mạnh dạn làm việc lớn' : 'Năm nay thuận, nên tận dụng nhưng đừng quá sức')
    : th.muc === 1 ? 'Năm nay bình, cứ làm đều tay'
    : (dv && dv.muc === 2 ? 'Năm nay khó nên giữ gìn hơn' : 'Năm nay khó, nên thận trọng, tránh mạo hiểm');
  if (mt === 0 && th.muc === 0) return `${n} Năm nay và tháng này đều khó: nên thận trọng, giữ tiền, tránh mạo hiểm.`;
  if (mt === 2 && th.muc === 2) return `${n} Năm nay và tháng này đều thuận: nên tranh thủ làm việc quan trọng.`;
  const m = mt == null ? '' : ', ' + ['tháng này nên thận trọng, giữ tiền', 'tháng này cứ giữ nhịp bình thường', 'tháng này thuận, nên tranh thủ'][mt];
  return `${n} ${y}${m}.`;
}
/* tổng kết bản tin năm theo cặp (10 năm, năm) */
const TONG_NAM = {
  '2_2': 'Nền 10 năm tốt, năm nay cũng thuận: nên mạnh dạn làm việc lớn.',
  '2_1': 'Nền 10 năm tốt, năm nay bình: cứ theo đà mà làm.',
  '2_0': 'Nền 10 năm vẫn tốt nên năm khó không đảo ngược được xu hướng.',
  '1_2': 'Nền 10 năm bình, năm nay thuận: nên tận dụng nhưng đừng quá sức.',
  '1_1': 'Nền 10 năm và năm nay đều bình: làm đều tay, giữ những gì đang có.',
  '1_0': 'Nền 10 năm bình, năm nay khó: nên thận trọng, tránh mạo hiểm.',
  '0_2': 'Nền 10 năm đang khó, năm thuận chỉ đỡ phần nhỏ: nên dùng năm này để củng cố.',
  '0_1': 'Nền 10 năm đang khó: nên giữ gìn, chờ thời.',
  '0_0': 'Nền 10 năm và năm nay đều khó: nên đặc biệt thận trọng, tránh mở rộng.'
};
function khoiNguoi(r, kieu, jdA, jdB, chiTiet) {
  const chart = AS.lapLaSo(inpOf(r));
  const ds = cacThangHan(chart, jdA, jdB), th = VH.tieuHan(chart, ds[0].nam), dv = th.dai_van;
  const thangs = ds.map(x => Object.assign(VH.thang(chart, x.nam, x.t), { from: x.from, namAm: x.nam }));
  if (kieu === 'tuan') { // 1 dòng mức + 1 dòng tổng kết
    const mt = thangs.map(t => `${dauMuc(t)} Tháng: ${t.nhan}`).join(' → ');
    const lines = [`👤 ${r.ten}`, `${dv ? `${dauMuc(dv)} 10 năm: ${dv.nhan} · ` : ''}${dauMuc(th)} Năm: ${th.nhan} · ${mt}`];
    const m = Math.min.apply(null, thangs.map(t => t.muc));
    lines.push('👉 ' + ['Tuần này nên thận trọng, giữ tiền.', `Tuần này bình thường, giữ nhịp${th.muc === 0 ? ', tránh chi tiêu lớn' : ''}.`, 'Tuần này thuận, nên tranh thủ việc quan trọng.'][m]);
    return lines.join('\n');
  }
  const L = [nguoiTxt(r), ''];
  if (dv) {
    L.push(`${dauMuc(dv)} 10 năm này (${dv.tu}–${dv.den} tuổi âm): ${MUC_HOA[dv.muc]}`);
    dv.ly_do.forEach(x => { const c = ngan(x).du; if (c) L.push('• ' + c); });
  } else L.push('▫️ Chưa vào đại vận đầu tiên.');
  L.push('', `${dauMuc(th)} Năm ${th.nam} (${th.tuoi_mu} tuổi âm): ${MUC_HOA[th.muc]}`);
  th.ly_do.forEach(x => { const c = ngan(x).du; if (c) L.push('• ' + c); });
  thangs.forEach((t, i) => {
    if (t.namAm !== thangs[0].namAm && (i === 0 || thangs[i - 1].namAm !== t.namAm)) { const t2 = VH.tieuHan(chart, t.namAm); L.push('', `${dauMuc(t2)} Năm ${t2.nam}: ${MUC_HOA[t2.muc]}`); }
    L.push('', `${thangs.length > 1 ? `Từ ${pad(t.from.d)}/${pad(t.from.m)} – ` : ''}${dauMuc(t)} Tháng ${t.thang}: ${MUC_HOA[t.muc]}`, '• ' + thangCau(t));
  });
  L.push('', '👉 ' + tongThang(dv, th, Math.min.apply(null, thangs.map(t => t.muc))));
  return L.join('\n');
}
/* Bản tin năm âm: 10 năm, năm, danh sách tháng thuận/khó, lý do tháng khó (gom nhóm), tổng kết */
function khoiNam(r, namAm) {
  const chart = AS.lapLaSo(inpOf(r)), th = VH.tieuHan(chart, namAm), dv = th.dai_van;
  const L = [nguoiTxt(r), ''];
  if (dv) { const d0 = ngan(dv.ly_do[0]).ngan; L.push(`${dauMuc(dv)} 10 năm này (${dv.tu}–${dv.den} tuổi âm): ${MUC_HOA[dv.muc]}${d0 ? ' – ' + d0 + '.' : ''}`); }
  else L.push('▫️ Chưa vào đại vận đầu tiên.');
  const ly = th.ly_do.map(x => ngan(x).ngan).filter(Boolean);
  L.push(`${dauMuc(th)} Năm nay (${th.tuoi_mu} tuổi âm): ${MUC_HOA[th.muc]}${ly.length ? ' – ' + ly.join(', ') + '.' : ''}`, '');
  const ts = VH.cacThang(chart, namAm), thuan = ts.filter(t => t.muc === 2), kho = ts.filter(t => t.muc === 0);
  if (thuan.length) L.push(`${DAU[2]} Tháng thuận: ${thuan.map(t => t.thang).join(', ')}`);
  if (kho.length) L.push(`${DAU[0]} Tháng khó: ${kho.map(t => t.thang).join(', ')}`);
  if (thuan.length + kho.length < 12) L.push(`${DAU[1]} ${thuan.length + kho.length ? 'Các tháng còn lại' : 'Cả 12 tháng'}: bình`);
  if (kho.length) { // lý do tháng khó, gom các tháng cùng lý do
    const nhom = [];
    kho.forEach(t => {
      const can = t.ly_do[0], canXau = can.ma === 'can_sinh_xuat' || can.ma === 'can_khac_nhap', sat = t.ly_do.some(l => l.ma === 'sat_thang');
      const lyDo = [canXau ? (can.ma === 'can_khac_nhap' ? 'tháng khắc tuổi' : 'dễ hao tiền') : '', sat ? 'có sao xấu' : ''].filter(Boolean).join(', ');
      const g = nhom.find(x => x.ly === lyDo); if (g) g.t.push(t.thang); else nhom.push({ ly: lyDo, t: [t.thang] });
    });
    L.push('', 'Lý do tháng khó:', ...nhom.map(g => `• Tháng ${g.t.join(', ')}: ${g.ly}`));
  }
  const cuoi = [kho.length ? 'các tháng khó nên thận trọng, giữ tiền' : '', thuan.length ? `tháng ${thuan.map(t => t.thang).join(', ')} là lúc nên làm việc quan trọng` : ''].filter(Boolean);
  L.push('', '👉 ' + (dv ? TONG_NAM[dv.muc + '_' + th.muc] : 'Chưa vào đại vận đầu tiên nên xem năm là chính.') + (cuoi.length ? ' ' + hoa1(cuoi.join('; ')) + '.' : ''));
  return L.join('\n');
}
function namAmHomNay(now) { return AL.solar2lunar(now.d, now.m, now.y, 7).y; }
function tuanTiep(now) { const t = ((8 - now.wd) % 7) || 7; return [now.jd + t, now.jd + t + 6]; }
function tuanNay(now) { const back = (now.wd + 6) % 7; return [now.jd - back, now.jd - back + 6]; }
function thangAmChua(jd) { const o = jd2(jd), r = AL.lunarMonthRange(o.d, o.m, o.y, 7); return [r.startJd, r.endJd]; }
function tieuDe(kieu, a, b) {
  if (kieu === 'nam') { // a = năm âm
    const s1 = AL.lunar2solar(1, 1, a, 0, 7), s2 = AL.lunar2solar(1, 1, a + 1, 0, 7), e = jd2(AL.jdFromDate(s2.d, s2.m, s2.y) - 1);
    return `🎆 NĂM ${AS.CAN[(a + 6) % 10 + 1].toUpperCase()} ${CHI[(a + 8) % 12 + 1].toUpperCase()} ${a}\n${fmtD(s1)} – ${fmtD(e)}`;
  }
  const oa = jd2(a), ob = jd2(b);
  if (kieu === 'tuan') {
    const la = AL.solar2lunar(oa.d, oa.m, oa.y), lb = AL.solar2lunar(ob.d, ob.m, ob.y);
    return `📅 TUẦN ${pad(oa.d)}/${pad(oa.m)} – ${fmtD(ob)} (${fmtAm(la)} – ${fmtAm(lb)} âm)`;
  }
  const l = AL.solar2lunar(oa.d, oa.m, oa.y);
  const can = AS.CAN[(l.y + 6) % 10 + 1], chi = CHI[(l.y + 8) % 12 + 1];
  let s = `🌙 THÁNG ${l.m}${l.leap ? ' NHUẬN' : ''} ÂM LỊCH · năm ${can} ${chi}\n${fmtD(oa)} – ${fmtD(ob)}`;
  if (l.leap) s += `\n(Tháng nhuận: 15 ngày đầu tính như tháng ${l.m}, từ ngày 16 như tháng ${l.m % 12 + 1})`;
  return s;
}
function banTinMot(r, kieu, a, b, chiTiet, coTieuDe) {
  let body;
  try { body = kieu === 'nam' ? khoiNam(r, a) : khoiNguoi(r, kieu, a, b, chiTiet); } catch (e) { body = `👤 ${moTa(r)}\nLỗi lập lá số: ${e.message}`; }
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
const nutSau = (env, r, i) => ({ inline_keyboard: [
  [{ text: '🌙 Tháng này', callback_data: `tb|thang|${i}` }, { text: '🎆 Năm nay', callback_data: `tb|nam|${i}` }, { text: '📅 Tuần này', callback_data: `tb|tuan|${i}` }],
  [{ text: '🖼 Ảnh lá số', callback_data: `tb|laso|${i}` }, { text: '🔗 Xem trên web', url: link(env, r) }]] });
/* chọn 1 người trong danh sách của mình (chỉ người gõ lệnh bấm được) */
function nutChon(uid, viec, mine) {
  const rows = []; let row = [];
  mine.forEach((r, i) => { row.push({ text: r.ten, callback_data: `p|${uid}|${viec}|${i}` }); if (row.length === 2) { rows.push(row); row = []; } });
  if (row.length) rows.push(row);
  if (viec === 'huy' && mine.length > 1) rows.push([{ text: '🗑 Xóa tất cả', callback_data: `p|${uid}|huy|all` }]);
  return { inline_keyboard: rows };
}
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
function hoiBuoc(env, chat, uid, st, replyTo, msgId) {
  const b = buocKe(st);
  st.buoc = b;
  const dau = `📝 Đăng ký lá số – ${st.ten}\n`;
  if (b === 'ngay') {
    const m = send(env, chat, dau + `Bước 1/4: trả lời tin này bằng NGÀY SINH (vd 24/07/2001).`, { replyTo, markup: hoiReply('dd/mm/yyyy') });
    st.msg = m.message_id;
  } else {
    const txt = b === 'gio' ? `Bước 2/4: chọn GIỜ SINH (giờ đồng hồ, không cần phút):`
      : b === 'lich' ? `Bước 3/4: ngày ${pad(st.d)}/${pad(st.m)}/${st.y} là:`
      : b === 'gt' ? `Bước 4/4: giới tính:`
      : `Kiểm tra lại:\n${tomTat(st)}`;
    const mk = b === 'gio' ? nutGio(uid) : b === 'lich' ? nutLich(uid) : b === 'gt' ? nutGT(uid) : nutXN(uid);
    if (msgId) { sua(env, chat, msgId, dau + txt, mk); st.msg = msgId; }
    else { const m = send(env, chat, dau + txt, { replyTo, markup: mk }); st.msg = m.message_id; }
  }
  ghiWz(env, chat, uid, st);
}
function luu(env, chat, uid, st) {
  const ds = docDS(env);
  const rec = { chat_id: chat, user_id: uid, d: st.d, m: st.m, y: st.y, h: st.h, mi: st.mi == null ? null : st.mi, nam: st.nam, am: !!st.am, leap: !!(st.am && st.leap), ten: st.ten, ngay_dk: fmtD(nowVN()) };
  if (!rec.am) { const [d2, m2] = AL.jdToDate(AL.jdFromDate(rec.d, rec.m, rec.y)); if (d2 !== rec.d || m2 !== rec.m) throw new Error(`Ngày dương ${pad(rec.d)}/${pad(rec.m)}/${rec.y} không có thật`); }
  else if (rec.d > 30) throw new Error('Ngày âm chỉ từ 1 đến 30');
  AS.lapLaSo(inpOf(rec)); // ném lỗi nếu ngày âm/tháng nhuận không có thật
  const i = ds.findIndex(r => r.chat_id === chat && r.user_id === uid && khoaTen(r.ten) === khoaTen(rec.ten));
  if (i < 0 && cuaToi(ds, chat, uid).length >= TOI_DA) throw new Error(`Bạn đã đăng ký đủ ${TOI_DA} người trong nhóm này. Dùng /huy <tên> để xóa bớt`);
  if (i >= 0) ds.splice(i, 1, rec); else ds.push(rec);
  ghiDS(env, ds);
  return { rec, moi: i < 0, idx: cuaToi(ds, chat, uid).indexOf(rec) };
}

/* ================= lệnh ================= */
const HELP = [
  'Lệnh:',
  '/dangky — đăng ký bằng nút bấm (hoặc gõ nhanh: /dangky 24/07/2001 16h12 nữ Hạnh)',
  `  Mỗi người đăng ký được tối đa ${TOI_DA} người (vd cả nhà), mỗi người 1 tên khác nhau; đăng ký lại cùng tên = cập nhật.`,
  '/thangnay [tên] — bản tin tháng âm này',
  '/namnay [tên] — bản tin năm âm này',
  '/tuannay [tên] — tóm tắt tuần này',
  '/laso [tên] — ảnh lá số + link xem trên web',
  '/ds — ai đã đăng ký trong nhóm',
  '/huy [tên] — xóa người đã đăng ký',
  'Đăng ký nhiều người: thêm tên sau lệnh (vd /thangnay Mẹ), hoặc bấm nút chọn người.',
  'Bản tin tự động (19h–20h): hôm trước mùng 1 âm (tháng) và tối giao thừa (năm).'
].join('\n');

function xuLyLenh(env, msg) {
  const text = (msg.text || '').trim();
  const m = text.match(/^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/);
  if (!m) return;
  const cmd = m[1].toLowerCase(), args = m[2], chat = msg.chat.id, uid = msg.from && msg.from.id;
  const rep = { replyTo: msg.message_id };
  if (cmd === 'dangky') {
    const st = docDangKy(args, msg.from);
    if (du(st)) {
      try { const { rec, moi, idx } = luu(env, chat, uid, st); xoaWz(env, chat, uid); return send(env, chat, `✅ Đã ${moi ? 'đăng ký' : 'cập nhật'}: ${moTa(rec)}`, Object.assign({ markup: nutSau(env, rec, idx) }, rep)); }
      catch (e) { return send(env, chat, `⚠️ ${e.message}. Thử lại bằng /dangky (không kèm gì) để chọn từng bước.`, rep); }
    }
    return hoiBuoc(env, chat, uid, st, msg.message_id);
  }
  const ds = docDS(env);
  if (cmd === 'ds') {
    const o = ds.filter(r => r.chat_id === chat);
    return send(env, chat, o.length ? `Đã đăng ký (${o.length}):\n` + o.map((r, i) => `${i + 1}. ${moTa(r)}`).join('\n') : 'Chưa ai đăng ký trong nhóm này. Gõ /dangky', rep);
  }
  const VIEC = { tuannay: 'tuan', thangnay: 'thang', namnay: 'nam', laso: 'laso', huy: 'huy' };
  if (VIEC[cmd]) {
    const viec = VIEC[cmd], mine = cuaToi(ds, chat, uid), ten = String(args || '').trim();
    if (!mine.length) return send(env, chat, viec === 'huy' ? 'Bạn chưa đăng ký trong nhóm này.' : 'Bạn chưa đăng ký. Gõ /dangky để đăng ký bằng nút bấm.', rep);
    if (ten) {
      const r = mine.find(x => khoaTen(x.ten) === khoaTen(ten));
      if (!r) return send(env, chat, `Không thấy "${ten}" trong danh sách của bạn: ${mine.map(x => x.ten).join(', ')}`, rep);
      return lamViec(env, chat, uid, viec, r, msg.message_id);
    }
    if (mine.length === 1) return lamViec(env, chat, uid, viec, mine[0], msg.message_id);
    return send(env, chat, viec === 'huy' ? 'Chọn người muốn xóa:' : 'Chọn người:', Object.assign({ markup: nutChon(uid, viec, mine) }, rep));
  }
  if (cmd === 'help' || cmd === 'start' || cmd === 'giup') return send(env, chat, HELP, rep);
}
function guiBanTinRieng(env, chat, r, kieu, replyTo) {
  const now = nowVN();
  if (kieu === 'nam') return send(env, chat, banTinMot(r, 'nam', namAmHomNay(now), null, true, true), { replyTo });
  const [a, b] = kieu === 'tuan' ? tuanNay(now) : thangAmChua(now.jd);
  return send(env, chat, banTinMot(r, kieu, a, b, true, true), { replyTo });
}
/* làm 1 việc cho 1 người đã chọn: bản tin tuần/tháng/năm, ảnh lá số, xóa */
function lamViec(env, chat, uid, viec, r, replyTo) {
  if (viec === 'laso') return guiLaSo(env, chat, r, replyTo);
  if (viec === 'huy') {
    const ds = docDS(env), i = ds.findIndex(x => x.chat_id === chat && x.user_id === uid && khoaTen(x.ten) === khoaTen(r.ten));
    if (i >= 0) { ds.splice(i, 1); ghiDS(env, ds); }
    return send(env, chat, `Đã hủy đăng ký và xóa thông tin của ${r.ten}.`, { replyTo });
  }
  return guiBanTinRieng(env, chat, r, viec, replyTo);
}

/* ================= ảnh lá số (bản gọn) ================= */
/* Vẽ SVG bàn 12 cung → Drive tạo ảnh PNG (thumbnail) → gửi ảnh. Cần Services → Drive API + scope drive.file.
   Lỗi bất kỳ (chưa bật Drive, Drive chưa kịp tạo ảnh…) → chỉ gửi 2 link xem trên web. */
const VI_TRI = { 6: [0, 0], 7: [1, 0], 8: [2, 0], 9: [3, 0], 5: [0, 1], 10: [3, 1], 4: [0, 2], 11: [3, 2], 3: [0, 3], 2: [1, 3], 1: [2, 3], 12: [3, 3] };
const xe = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function catDong(txt, max) { // ngắt dòng theo từ, tối đa `max` ký tự / dòng
  const out = []; let cur = '';
  String(txt).split(' ').forEach(w => { if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
  if (cur) out.push(cur);
  return out;
}
function svgLaSo(r) {
  const ch = AS.lapLaSo(inpOf(r)), W = 1200, c = W / 4, F = "Arial, 'Noto Sans', 'DejaVu Sans', sans-serif";
  const HOA = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'], MAU_SANG = { M: '#1a7a34', V: '#1a7a34', 'Đ': '#333', B: '#333', H: '#b3261e' };
  const T = (x, y, s, o) => `<text x="${x}" y="${y}" font-size="${o.fs || 20}"${o.mid ? ' text-anchor="middle"' : ''}${o.end ? ' text-anchor="end"' : ''}${o.b ? ' font-weight="bold"' : ''} fill="${o.mau || '#222'}">${xe(s)}</text>`;
  let g = '';
  for (const k in ch.houses) {
    const h = ch.houses[k], [cx, cy] = VI_TRI[h.id], x = cx * c, y = cy * c, mx = x + c / 2;
    const loai = t => h.stars.filter(s => s.type === t).map(s => s.name);
    g += `<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${h.palace === 'Mệnh' ? '#fff8e6' : '#fff'}" stroke="#555" stroke-width="2"/>`;
    g += T(x + 10, y + 28, h.chi, { fs: 20, mau: '#777' }) + T(x + c - 10, y + 28, h.daivan, { fs: 20, end: 1, mau: '#777' });
    g += T(mx, y + 58, h.palace + (h.is_than ? ' (Thân)' : ''), { fs: 25, mid: 1, b: 1, mau: '#9b2c1f' });
    g += T(mx, y + 84, VH.nghiaCung(h.palace), { fs: 17, mid: 1, mau: '#777' });
    let yy = y + 120;
    const mains = h.stars.filter(s => s.type === 'main');
    if (mains.length) mains.forEach(s => { g += T(mx, yy, s.name + (s.brightness ? ' (' + s.brightness + ')' : ''), { fs: 26, mid: 1, b: 1, mau: MAU_SANG[s.brightness] || '#111' }); yy += 32; });
    else { g += T(mx, yy, 'Vô chính diệu', { fs: 21, mid: 1, mau: '#777' }); yy += 30; }
    const hoa = HOA.filter(n => ch.tuhua[n] === h.id).map(n => n.replace('Hóa ', ''));
    const phu = loai('main_support').concat(hoa.length ? ['Hóa ' + hoa.join(', ')] : []);
    if (phu.length) { g += T(mx, yy, phu.join(' · '), { fs: 20, mid: 1, b: 1, mau: '#1f4f8a' }); yy += 27; }
    catDong(loai('cat').join(', '), 26).forEach(l => { if (yy < y + c - 12) { g += T(mx, yy, l, { fs: 18, mid: 1, mau: '#1a7a34' }); yy += 23; } });
    catDong(loai('sat').join(', '), 26).forEach(l => { if (yy < y + c - 12) { g += T(mx, yy, l, { fs: 18, mid: 1, mau: '#b3261e' }); yy += 23; } });
    const tag = [ch.tuan.indexOf(h.id) >= 0 ? 'Tuần' : '', ch.triet.indexOf(h.id) >= 0 ? 'Triệt' : ''].filter(Boolean).join(' · ');
    if (tag) g += T(x + c - 10, y + c - 10, tag, { fs: 17, end: 1, mau: '#87600a', b: 1 });
  }
  const na = AS.napAm(ch.can_nam, ch.chi_nam), cx = W / 2;
  g += `<rect x="${c}" y="${c}" width="${2 * c}" height="${2 * c}" fill="#fbf7ef" stroke="#555" stroke-width="2"/>`;
  const giua = [
    ['LÁ SỐ TỬ VI', 34, 1, '#9b2c1f'], [`${r.ten} · ${ch.gender}`, 32, 1, '#111'],
    [`Dương lịch: ${ch.solar}`, 23], [`Âm lịch: ${ch.lunar}`, 23], [`Giờ ${ch.hour} (${ch.range})`, 23],
    [`Mệnh: ${na.ten} · ${ch.cuc_name}`, 23], [`Mệnh tại ${CHI[ch.menh]} · Thân cư ${ch.than_palace}`, 23],
    ['Tứ Hóa: ' + HOA.map(n => n.replace('Hóa ', '') + ' ' + CHI[ch.tuhua[n]]).join(' · '), 21],
    [`Tuần: ${ch.tuan.map(i => CHI[i]).join('–')} · Triệt: ${ch.triet.map(i => CHI[i]).join('–')}`, 21],
    ['Bản gọn · xem đầy đủ: bấm nút dưới ảnh', 18, 0, '#777']];
  let gy = c + 70;
  giua.forEach(([s, fs, b, mau]) => { g += T(cx, gy, s, { fs, mid: 1, b, mau }); gy += fs + 22; });
  return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}" font-family="${F}"><rect width="100%" height="100%" fill="#fff"/>${g}</svg>`;
}
function anhLaSo(r) {
  if (typeof Drive === 'undefined') throw new Error('Chưa bật Drive API (Services → Drive API)');
  const f = Drive.Files.create({ name: 'tuvi-laso-tam.svg', mimeType: 'image/svg+xml' }, Utilities.newBlob(svgLaSo(r), 'image/svg+xml', 'laso.svg'));
  try {
    let link = null;
    for (let i = 0; i < 8 && !link; i++) { link = Drive.Files.get(f.id, { fields: 'thumbnailLink' }).thumbnailLink; if (!link) Utilities.sleep(1500); }
    if (!link) throw new Error('Drive chưa tạo được ảnh');
    return UrlFetchApp.fetch(link.replace(/=s\d+$/, '=s1600'), { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }).getBlob().setName('la-so.png');
  } finally { try { Drive.Files.remove(f.id); } catch (e) { } }
}
function guiAnh(env, chat, blob, caption, markup, replyTo) {
  const p = { chat_id: String(chat), caption, photo: blob, reply_markup: JSON.stringify(markup) };
  if (replyTo) p.reply_parameters = JSON.stringify({ message_id: replyTo, allow_sending_without_reply: true });
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendPhoto', { method: 'post', payload: p, muteHttpExceptions: true });
  const j = JSON.parse(res.getContentText());
  if (!j.ok) throw new Error('sendPhoto: ' + (j.description || res.getResponseCode()));
  return j.result;
}
function guiLaSo(env, chat, r, replyTo) {
  const markup = { inline_keyboard: [[{ text: '🔍 Mở bản gọn', url: link(env, r) }, { text: '📜 Mở bản đầy đủ', url: link(env, r) + '&xem=day' }]] };
  const cap = `🖼 Lá số ${moTa(r)}`;
  try { return guiAnh(env, chat, anhLaSo(r), cap, markup, replyTo); }
  catch (e) { ghiLoi('ảnh lá số', e); return send(env, chat, cap + '\nXem lá số bằng nút bên dưới.', { replyTo, markup }); }
}

/* Tin trả lời vào tin hỏi của bot (ngày sinh / tên) */
function xuLyTraLoi(env, msg) {
  const chat = msg.chat.id, uid = msg.from && msg.from.id;
  const st = docWz(env, chat, uid);
  if (!st || !(st.buoc === 'ngay' || st.buoc === 'ten')) return;
  const rep = { replyTo: msg.message_id };
  if (st.buoc === 'ngay') {
    const n = docNgay(msg.text || '');
    if (!n) { const m = send(env, chat, 'Ngày chưa đúng. Trả lời tin này bằng ngày sinh dạng 24/07/2001.', Object.assign({ markup: hoiReply('dd/mm/yyyy') }, rep)); st.msg = m.message_id; return ghiWz(env, chat, uid, st); }
    Object.assign(st, { d: n.d, m: n.m, y: n.y });
    return hoiBuoc(env, chat, uid, st, msg.message_id);
  }
  st.ten = String(msg.text || '').trim().slice(0, 40) || st.ten;
  st.buoc = 'xn';
  return hoiBuoc(env, chat, uid, st, msg.message_id);
}

function xuLyNut(env, cq) {
  const data = cq.data || '', chat = cq.message && cq.message.chat.id, uid = cq.from.id, mid = cq.message && cq.message.message_id;
  const tl = (text, alert) => { try { tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text, show_alert: !!alert }); } catch (e) { } };
  const p = data.split('|');
  if (p[0] === 'tb') { // nút dưới tin đăng ký: tb|viec|i (bản cũ không có i)
    const mine = cuaToi(docDS(env), chat, uid), viec = ['thang', 'nam', 'laso'].indexOf(p[1]) >= 0 ? p[1] : 'tuan';
    if (!mine.length) return tl('Bạn chưa đăng ký trong nhóm này. Gõ /dangky', true);
    const r = p[2] != null ? mine[+p[2]] : mine.length === 1 ? mine[0] : null;
    if (!r) { tl(''); return send(env, chat, 'Chọn người:', { replyTo: mid, markup: nutChon(uid, viec, mine) }); }
    tl(viec === 'laso' ? 'Đang vẽ lá số…' : 'Đang lập bản tin…');
    return lamViec(env, chat, uid, viec, r, mid);
  }
  if (p[0] === 'p') { // chọn người: p|uid|viec|i|all
    if (String(uid) !== p[1]) return tl('Nút này của người khác. Gõ lệnh để chọn người của bạn.', true);
    const mine = cuaToi(docDS(env), chat, uid), viec = p[2];
    if (viec === 'huy' && p[3] === 'all') {
      const ds = docDS(env).filter(x => !(x.chat_id === chat && x.user_id === uid)); ghiDS(env, ds);
      tl('Đã xóa'); return sua(env, chat, mid, `Đã xóa cả ${mine.length} người bạn đăng ký trong nhóm này.`);
    }
    const r = mine[+p[3]];
    if (!r) return tl('Danh sách đã thay đổi, gõ lại lệnh.', true);
    tl(viec === 'laso' ? 'Đang vẽ lá số…' : viec === 'huy' ? 'Đã xóa' : 'Đang lập bản tin…');
    return lamViec(env, chat, uid, viec, r, mid);
  }
  if (p[0] !== 'w') return tl('');
  if (String(uid) !== p[1]) return tl('Nút này của người khác. Gõ /dangky để đăng ký cho bạn.', true);
  const st = docWz(env, chat, uid);
  if (!st) { tl('Phiên đăng ký đã hết hạn, gõ lại /dangky', true); return sua(env, chat, mid, '⌛ Phiên đăng ký đã hết hạn. Gõ /dangky để làm lại.'); }
  const k = p[2], v = p[3];
  if (k === 'x') { xoaWz(env, chat, uid); tl('Đã hủy'); return sua(env, chat, mid, '❌ Đã hủy đăng ký.'); }
  if (k === 'h') st.h = +v, st.mi = null;
  else if (k === 'l') { st.am = v !== 'duong'; st.leap = v === 'nhuan'; }
  else if (k === 'g') st.nam = v === 'nam';
  else if (k === 'lai') { const ten = st.ten; sua(env, chat, mid, '↩️ Làm lại từ đầu…'); tl(''); return hoiBuoc(env, chat, uid, { ten }, mid); }
  else if (k === 'ten') {
    tl('');
    const m = send(env, chat, `✏️ Trả lời tin này bằng tên muốn hiển thị (hiện tại: ${st.ten}).`, { replyTo: mid, markup: hoiReply('Tên') });
    st.buoc = 'ten'; st.msg = m.message_id; return ghiWz(env, chat, uid, st);
  } else if (k === 'ok') {
    try {
      const { rec, moi, idx } = luu(env, chat, uid, st);
      xoaWz(env, chat, uid); tl('Đã lưu');
      return sua(env, chat, mid, `✅ Đã ${moi ? 'đăng ký' : 'cập nhật'}: ${moTa(rec)}\nBản tin tự động (19h–20h): hôm trước mùng 1 âm và tối giao thừa.`, nutSau(env, rec, idx));
    } catch (e) { tl(e.message, true); st.am = null; st.leap = false; return hoiBuoc(env, chat, uid, st, null, mid); }
  }
  tl('');
  return hoiBuoc(env, chat, uid, st, null, mid);
}

/* ================= bản tin tự động ================= */
function viecHomNay(now, ep) {
  const jobs = [];
  if (ep === 'tuan') jobs.push(['tuan', ...tuanTiep(now)]); // bản tin tuần không còn tự gửi (chỉ hàm thử)
  const mai = jd2(now.jd + 1), lm = AL.solar2lunar(mai.d, mai.m, mai.y, 7);
  if (ep === 'nam' || (!ep && lm.d === 1 && lm.m === 1 && !lm.leap)) jobs.push(['nam', ep === 'nam' ? namAmHomNay(now) : lm.y, null]); // tối giao thừa
  if (ep === 'thang' || (!ep && lm.d === 1)) jobs.push(['thang', ...thangAmChua(now.jd + 1)]);
  return jobs;
}
/* Gửi bản tin. Telegram cho phép khoảng 20 tin/phút vào 1 nhóm → nghỉ ~3 giây giữa 2 tin cùng nhóm.
   Một lần chạy Apps Script tối đa 6 phút: gần hết giờ thì lưu phần còn lại và hẹn chạy tiếp sau 1 phút. */
const NGHI_MS = 3100, GIOI_HAN_MS = 4.5 * 60e3;
function chayBanTin(env, t, ep, opt) {
  opt = opt || {};
  const props = PropertiesService.getScriptProperties(), cache = CacheService.getScriptCache();
  const batDau = Date.now(), now = nowVN(t), hom = fmtD(now) + (ep ? ':' + ep : '');
  let hd = null;
  const luuHd = cache.get('bantin_q');
  if (luuHd) hd = JSON.parse(luuHd);
  if (!hd || hd.ngay !== hom) {
    if (!ep && props.getProperty('bantin_xong') === hom) return 0; // hôm nay đã gửi xong
    const ds = docDS(env), q = [];
    for (const [kieu, a, b] of viecHomNay(now, ep)) {
      const chats = [...new Set(ds.map(r => r.chat_id))];
      for (const c of chats) { q.push({ tieu_de: 1, kieu, a, b, chat: c }); ds.filter(r => r.chat_id === c).forEach(r => q.push({ kieu, a, b, chat: c, user: r.user_id, ten: khoaTen(r.ten) })); }
    }
    hd = { ngay: hom, q };
  }
  const ds = hd.q.length ? docDS(env) : [], nghi = opt.nghi == null ? NGHI_MS : opt.nghi;
  let truoc = null;
  while (hd.q.length) {
    if (Date.now() - batDau > (opt.gioiHan || GIOI_HAN_MS)) break;
    const it = hd.q.shift();
    try {
      if (truoc === it.chat && nghi) Utilities.sleep(nghi);
      if (it.tieu_de) send(env, it.chat, tieuDe(it.kieu, it.a, it.b));
      else {
        const r = ds.find(x => x.chat_id === it.chat && x.user_id === it.user && (it.ten == null || khoaTen(x.ten) === it.ten));
        if (r) send(env, it.chat, banTinMot(r, it.kieu, it.a, it.b, false, false));
      }
      truoc = it.chat;
    } catch (e) { ghiLoi('gửi bản tin ' + it.chat, e); }
  }
  xoaTrigger('tiepBanTin');
  if (hd.q.length) {
    cache.put('bantin_q', JSON.stringify(hd), 6 * 3600);
    ScriptApp.newTrigger('tiepBanTin').timeBased().after(60e3).create();
  } else {
    cache.remove('bantin_q');
    if (!ep) props.setProperty('bantin_xong', hom);
  }
  return hd.q.length;
}

/* ================= xử lý 1 cập nhật từ Telegram (dùng chung cho webhook và hỏi tin) ================= */
function xuLyUpdate(env, u) {
  if (!u || u.update_id == null) return;
  const cache = CacheService.getScriptCache(), k = 'u:' + u.update_id;
  if (cache.get(k)) return; // Telegram gửi lại cùng tin → bỏ qua
  cache.put(k, '1', 6 * 3600);
  try {
    if (u.callback_query) xuLyNut(env, u.callback_query);
    else if (u.message && /^\//.test(u.message.text || '')) xuLyLenh(env, u.message);
    else if (u.message && u.message.reply_to_message && u.message.text) xuLyTraLoi(env, u.message);
  } catch (e) {
    ghiLoi('xử lý tin', e);
    const chat = (u.message && u.message.chat.id) || (u.callback_query && u.callback_query.message && u.callback_query.message.chat.id);
    if (chat) { try { send(env, chat, '⚠️ Có lỗi, thử lại sau ít phút.'); } catch (x) { } }
  }
}
function khoa(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return;
  try { return fn(); } finally { lock.releaseLock(); }
}
// Trả lời bằng HtmlService: ContentService làm Web App chuyển hướng 302, Telegram coi là lỗi và gửi lại tin
const traText = s => HtmlService.createHtmlOutput(s);

/* ================= điểm vào (Web App) ================= */
function doPost(e) {
  const env = getEnv();
  if (!env.TELEGRAM_BOT_TOKEN || !env.WEBHOOK_KEY) return traText('Thiếu cấu hình');
  if (!e || !e.parameter || e.parameter.key !== env.WEBHOOK_KEY) return traText('forbidden');
  let u;
  try { u = JSON.parse(e.postData.contents); } catch (x) { return traText('ok'); }
  khoa(() => xuLyUpdate(env, u));
  return traText('ok');
}
function doGet() { return traText('Bot Tử Vi đang chạy.'); }

/* ================= các hàm chạy tay trong trình soạn Apps Script (chọn tên hàm → Run) ================= */
function xoaTrigger(ten) { ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === ten) ScriptApp.deleteTrigger(t); }); }
function kiemCauHinh(env) {
  const thieu = ['TELEGRAM_BOT_TOKEN', 'WEBHOOK_KEY', 'WEB_APP_URL'].filter(k => !env[k]);
  if (thieu.length) throw new Error('Thiếu Script Properties: ' + thieu.join(', '));
  if (!/^[A-Za-z0-9_-]{8,}$/.test(env.WEBHOOK_KEY)) throw new Error('WEBHOOK_KEY phải ≥ 8 ký tự, chỉ chữ/số/_-');
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(env.WEB_APP_URL)) throw new Error('WEB_APP_URL phải là link Web App dạng https://script.google.com/macros/s/…/exec');
}
function datWebhook(env) {
  tg(env, 'setWebhook', { url: env.WEB_APP_URL + '?key=' + env.WEBHOOK_KEY, allowed_updates: CAP_NHAT, drop_pending_updates: false });
}
/* 1 lần sau khi Deploy: tạo tab, nối webhook, đặt menu lệnh, hẹn bản tin 19h hằng ngày */
function caiDat() {
  const env = getEnv(), out = [];
  kiemCauHinh(env);
  bang(TAB_DK); bang(TAB_LOG); out.push('✅ Sheet có tab ' + TAB_DK + ' và ' + TAB_LOG);
  const me = tg(env, 'getMe', {}); out.push('✅ Token đúng: bot @' + me.username);
  xoaTrigger('hoiTinMoiPhut');
  datWebhook(env); out.push('✅ Đã nối webhook (chế độ trả lời ngay)');
  tg(env, 'setMyCommands', { commands: [
    { command: 'dangky', description: 'Đăng ký lá số (nút bấm)' }, { command: 'tuannay', description: 'Bản tin tuần này' },
    { command: 'thangnay', description: 'Bản tin tháng âm này' }, { command: 'namnay', description: 'Bản tin năm âm này' }, { command: 'laso', description: 'Ảnh lá số + link' },
    { command: 'ds', description: 'Ai đã đăng ký' }, { command: 'huy', description: 'Hủy đăng ký' }, { command: 'help', description: 'Hướng dẫn' }] });
  out.push('✅ Đã đặt menu lệnh');
  xoaTrigger('banTinHangNgay');
  ScriptApp.newTrigger('banTinHangNgay').timeBased().everyDays(1).atHour(19).create();
  out.push('✅ Đã hẹn bản tin: mỗi ngày trong khung 19h–20h (múi giờ ' + Session.getScriptTimeZone() + '), gửi khi hôm sau là mùng 1 âm / Tết');
  out.push(typeof Drive !== 'undefined' ? '✅ Drive API đã bật (gửi được ảnh lá số)' : '⚠️ Chưa bật Drive API: /laso chỉ gửi link (Services → Drive API)');
  out.push(KVH && KVH.cau ? '✅ Kho câu vận hạn: ' + Object.keys(KVH.cau).length + ' câu (nhúng sẵn trong Code.gs)' : '⚠️ Thiếu kho câu vận hạn: chạy lại node bot-gas/build.js rồi dán Code.gs mới');
  const s = out.join('\n'); console.log(s); return s;
}
/* Dự phòng: nếu webhook báo lỗi/gửi trùng nhiều → bot tự hỏi tin mới mỗi phút (trả lời chậm tối đa ~1 phút) */
function cheDoHoiTin() {
  const env = getEnv(); kiemCauHinh(env);
  tg(env, 'deleteWebhook', { drop_pending_updates: false });
  xoaTrigger('hoiTinMoiPhut');
  ScriptApp.newTrigger('hoiTinMoiPhut').timeBased().everyMinutes(1).create();
  console.log('✅ Đã chuyển sang chế độ hỏi tin mỗi phút'); return 'ok';
}
function cheDoWebhook() {
  const env = getEnv(); kiemCauHinh(env);
  xoaTrigger('hoiTinMoiPhut'); datWebhook(env);
  console.log('✅ Đã chuyển về chế độ webhook (trả lời ngay)'); return 'ok';
}
function hoiTinMoiPhut() {
  const env = getEnv();
  khoa(() => {
    const props = PropertiesService.getScriptProperties();
    let off = Number(props.getProperty('offset') || 0);
    const ds = tg(env, 'getUpdates', { offset: off, timeout: 0, allowed_updates: CAP_NHAT });
    ds.forEach(u => { xuLyUpdate(env, u); off = u.update_id + 1; props.setProperty('offset', String(off)); });
  });
}
function banTinHangNgay() { khoa(() => chayBanTin(getEnv(), Date.now())); }
function tiepBanTin() { khoa(() => chayBanTin(getEnv(), Date.now())); }
/* Thử gửi ngay bản tin tuần/tháng cho MỌI người đã đăng ký (dùng để test) */
function thuBanTinTuan() { const c = chayBanTin(getEnv(), Date.now(), 'tuan'); console.log('Đã gửi. Còn ' + c + ' tin sẽ gửi tiếp sau 1 phút.'); }
function thuBanTinThang() { const c = chayBanTin(getEnv(), Date.now(), 'thang'); console.log('Đã gửi. Còn ' + c + ' tin sẽ gửi tiếp sau 1 phút.'); }
function thuBanTinNam() { const c = chayBanTin(getEnv(), Date.now(), 'nam'); console.log('Đã gửi. Còn ' + c + ' tin sẽ gửi tiếp sau 1 phút.'); }
/* Xem nhanh tình trạng: cấu hình, số đăng ký, webhook, trigger */
function kiemTra() {
  const env = getEnv(), out = [];
  ['TELEGRAM_BOT_TOKEN', 'WEBHOOK_KEY', 'WEB_APP_URL'].forEach(k => out.push((env[k] ? '✅ ' : '❌ thiếu ') + k));
  out.push('Đăng ký trong Sheet: ' + docDS(env).length);
  try {
    const w = tg(env, 'getWebhookInfo', {});
    out.push('Webhook: ' + (w.url ? 'đang nối' : 'không nối (chế độ hỏi tin)') + ' · tin chờ: ' + w.pending_update_count + (w.last_error_message ? ' · lỗi gần nhất: ' + w.last_error_message : ''));
  } catch (e) { out.push('❌ Telegram: ' + e.message); }
  out.push('Trigger: ' + (ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction()).join(', ') || '(chưa có)'));
  const s = out.join('\n'); console.log(s); return s;
}
