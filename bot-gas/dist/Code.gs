// Bot Tử Vi — Google Apps Script. File tự sinh bởi bot-gas/build.js, đừng sửa tay.
// An sao: chuyển từ lasotuvi (MIT, (c) 2016 doanguyen). Âm lịch: Hồ Ngọc Đức.
// ===== assets/am-lich.js =====
/* Âm lịch Việt Nam — thuật toán Hồ Ngọc Đức (c) 2006, theo "Astronomical Algorithms" (Jean Meeus).
   Mặc định múi giờ UTC+7. Dùng cho trình duyệt và Node. */
(function (g) {
  'use strict';
  var PI = Math.PI;
  function INT(d) { return Math.floor(d); }

  function jdFromDate(dd, mm, yy) {
    var a = INT((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3;
    var jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
    if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
    return jd;
  }
  function jdToDate(jd) {
    var a, b, c;
    if (jd > 2299160) { a = jd + 32044; b = INT((4 * a + 3) / 146097); c = a - INT((b * 146097) / 4); }
    else { b = 0; c = jd + 32082; }
    var d = INT((4 * c + 3) / 1461), e = c - INT((1461 * d) / 4), m = INT((5 * e + 2) / 153);
    return [e - INT((153 * m + 2) / 5) + 1, m + 3 - 12 * INT(m / 10), b * 100 + d - 4800 + INT(m / 10)];
  }
  function newMoon(k) {
    var T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
    var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    var Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    var F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    var C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    var deltat = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return Jd1 + C1 - deltat;
  }
  function sunLongitude(jdn) {
    var T = (jdn - 2451545.0) / 36525, T2 = T * T, dr = PI / 180;
    var M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    var L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    var DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    var L = (L0 + DL) * dr;
    return L - PI * 2 * INT(L / (PI * 2));
  }
  function getSunLongitude(dayNumber, tz) { return INT(sunLongitude(dayNumber - 0.5 - tz / 24) / PI * 6); }
  function getNewMoonDay(k, tz) { return INT(newMoon(k) + 0.5 + tz / 24); }
  function getLunarMonth11(yy, tz) {
    var off = jdFromDate(31, 12, yy) - 2415021, k = INT(off / 29.530588853);
    var nm = getNewMoonDay(k, tz);
    if (getSunLongitude(nm, tz) >= 9) nm = getNewMoonDay(k - 1, tz);
    return nm;
  }
  function getLeapMonthOffset(a11, tz) {
    var k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5), last, i = 1;
    var arc = getSunLongitude(getNewMoonDay(k + i, tz), tz);
    do { last = arc; i++; arc = getSunLongitude(getNewMoonDay(k + i, tz), tz); } while (arc !== last && i < 14);
    return i - 1;
  }
  /* Dương → Âm: trả {d, m, y, leap} */
  function solar2lunar(dd, mm, yy, tz) {
    tz = tz == null ? 7 : tz;
    var dayNumber = jdFromDate(dd, mm, yy), k = INT((dayNumber - 2415021.076998695) / 29.530588853);
    var monthStart = getNewMoonDay(k + 1, tz);
    if (monthStart > dayNumber) monthStart = getNewMoonDay(k, tz);
    var a11 = getLunarMonth11(yy, tz), b11 = a11, lunarYear;
    if (a11 >= monthStart) { lunarYear = yy; a11 = getLunarMonth11(yy - 1, tz); }
    else { lunarYear = yy + 1; b11 = getLunarMonth11(yy + 1, tz); }
    var lunarDay = dayNumber - monthStart + 1, diff = INT((monthStart - a11) / 29), lunarLeap = 0, lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      var leapMonthDiff = getLeapMonthOffset(a11, tz);
      if (diff >= leapMonthDiff) { lunarMonth = diff + 10; if (diff === leapMonthDiff) lunarLeap = 1; }
    }
    if (lunarMonth > 12) lunarMonth -= 12;
    if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
    return { d: lunarDay, m: lunarMonth, y: lunarYear, leap: lunarLeap };
  }
  /* Âm → Dương: trả {d, m, y} hoặc null nếu tháng nhuận không tồn tại */
  function lunar2solar(lunarD, lunarM, lunarY, lunarLeap, tz) {
    tz = tz == null ? 7 : tz;
    var a11, b11;
    if (lunarM < 11) { a11 = getLunarMonth11(lunarY - 1, tz); b11 = getLunarMonth11(lunarY, tz); }
    else { a11 = getLunarMonth11(lunarY, tz); b11 = getLunarMonth11(lunarY + 1, tz); }
    var k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853), off = lunarM - 11;
    if (off < 0) off += 12;
    if (b11 - a11 > 365) {
      var leapOff = getLeapMonthOffset(a11, tz), leapM = leapOff - 2;
      if (leapM < 0) leapM += 12;
      if (lunarLeap && lunarM !== leapM) return null;
      if (lunarLeap || off >= leapOff) off += 1;
    } else if (lunarLeap) return null;
    var r = jdToDate(getNewMoonDay(k + off, tz) + lunarD - 1);
    return { d: r[0], m: r[1], y: r[2] };
  }
  /* Ngày đầu tháng âm (jd) và số ngày của tháng âm chứa ngày dương cho trước */
  function lunarMonthRange(dd, mm, yy, tz) {
    tz = tz == null ? 7 : tz;
    var dn = jdFromDate(dd, mm, yy), k = INT((dn - 2415021.076998695) / 29.530588853);
    var days = [k - 1, k, k + 1, k + 2, k + 3].map(function (i) { return getNewMoonDay(i, tz); });
    var s = null, e = null;
    days.forEach(function (x) { if (x <= dn && (s === null || x > s)) s = x; });
    days.forEach(function (x) { if (x > s && (e === null || x < e)) e = x; });
    return { startJd: s, endJd: e - 1 };
  }

  var api = { jdFromDate: jdFromDate, jdToDate: jdToDate, solar2lunar: solar2lunar, lunar2solar: lunar2solar, lunarMonthRange: lunarMonthRange };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.AmLich = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

// ===== assets/an-sao.js =====
/* An sao Tử Vi — chuyển từ mã nguồn mở lasotuvi (MIT, (c) 2016 doanguyen, github.com/doanguyen/lasotuvi),
   đúng bộ quy tắc mà repo mẫu tuvi-12-gio đã dùng. Tứ Hóa: cách B = lasotuvi; cách A = lasotuvi trừ năm Canh
   (Thái Âm Khoa, Thiên Đồng Kỵ) như repo mẫu. Không thêm quy tắc riêng. */
(function (g) {
  'use strict';
  var AL = (typeof module !== 'undefined' && module.exports) ? require('./am-lich.js') : g.AmLich;

  var CHI = ['', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  var CAN = ['', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  var CHI_AD = [0, 1, -1, 1, -1, 1, -1, 1, -1, 1, -1, 1, -1];
  var CAN_AD = [0, 1, -1, 1, -1, 1, -1, 1, -1, 1, -1];
  var CAN_LOCTON = [0, 3, 4, 6, 7, 6, 7, 9, 10, 12, 1];
  var CUNG = ['Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc', 'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ'];
  var GIO_RANGE = ['', '23:00–00:59', '01:00–02:59', '03:00–04:59', '05:00–06:59', '07:00–08:59', '09:00–10:59', '11:00–12:59', '13:00–14:59', '15:00–16:59', '17:00–18:59', '19:00–20:59', '21:00–22:59'];

  // id lasotuvi → [tên hiển thị như repo mẫu, nhóm]
  var SAO = {
    1: ['Tử Vi', 'main'], 2: ['Liêm Trinh', 'main'], 3: ['Thiên Đồng', 'main'], 4: ['Vũ Khúc', 'main'], 5: ['Thái Dương', 'main'], 6: ['Thiên Cơ', 'main'],
    7: ['Thiên Phủ', 'main'], 8: ['Thái Âm', 'main'], 9: ['Tham Lang', 'main'], 10: ['Cự Môn', 'main'], 11: ['Thiên Tướng', 'main'], 12: ['Thiên Lương', 'main'],
    13: ['Thất Sát', 'main'], 14: ['Phá Quân', 'main'],
    15: ['Thái Tuế', 'tue'], 16: ['Thiếu Dương', 'tue'], 17: ['Tang Môn', 'tue'], 18: ['Thiếu Âm', 'tue'], 19: ['Quan Phù (Tuế)', 'tue'], 20: ['Tử Phù', 'tue'],
    21: ['Tuế Phá', 'tue'], 22: ['Long Đức', 'tue'], 23: ['Bạch Hổ', 'tue'], 24: ['Phúc Đức', 'tue'], 25: ['Điếu Khách', 'tue'], 26: ['Trực Phù', 'tue'],
    27: ['Lộc Tồn', 'main_support'], 109: ['Bác Sĩ', 'loc'], 28: ['Lực Sĩ', 'loc'], 29: ['Thanh Long', 'loc'], 30: ['Tiểu Hao', 'loc'], 31: ['Tướng Quân', 'loc'],
    32: ['Tấu Thư', 'loc'], 33: ['Phi Liêm', 'loc'], 34: ['Hỷ Thần', 'loc'], 35: ['Bệnh Phù', 'loc'], 36: ['Đại Hao', 'loc'], 37: ['Phục Binh', 'loc'], 38: ['Quan Phủ', 'loc'],
    39: ['Tràng Sinh', 'trang'], 40: ['Mộc Dục', 'trang'], 41: ['Quan Đới', 'trang'], 42: ['Lâm Quan', 'trang'], 43: ['Đế Vượng', 'trang'], 44: ['Suy', 'trang'],
    45: ['Bệnh', 'trang'], 46: ['Tử', 'trang'], 47: ['Mộ', 'trang'], 48: ['Tuyệt', 'trang'], 49: ['Thai', 'trang'], 50: ['Dưỡng', 'trang'],
    51: ['Đà La', 'sat'], 52: ['Kình Dương', 'sat'], 53: ['Địa Không', 'sat'], 54: ['Địa Kiếp', 'sat'], 55: ['Linh Tinh', 'sat'], 56: ['Hỏa Tinh', 'sat'], 73: ['Thiên Hình', 'sat'],
    57: ['Văn Xương', 'cat'], 58: ['Văn Khúc', 'cat'], 59: ['Thiên Khôi', 'cat'], 60: ['Thiên Việt', 'cat'], 61: ['Tả Phù', 'cat'], 62: ['Hữu Bật', 'cat'],
    63: ['Long Trì', 'phu'], 64: ['Phượng Các', 'phu'], 65: ['Tam Thai', 'phu'], 66: ['Bát Tọa', 'phu'], 67: ['Ân Quang', 'phu'], 68: ['Thiên Quý', 'phu'],
    69: ['Thiên Khốc', 'phu'], 70: ['Thiên Hư', 'phu'], 71: ['Thiên Đức', 'phu'], 72: ['Nguyệt Đức', 'phu'], 74: ['Thiên Riêu', 'phu'], 75: ['Thiên Y', 'phu'],
    76: ['Quốc Ấn', 'phu'], 77: ['Đường Phù', 'phu'], 78: ['Đào Hoa', 'phu'], 79: ['Hồng Loan', 'phu'], 80: ['Thiên Hỷ', 'phu'], 81: ['Thiên Giải', 'phu'],
    82: ['Địa Giải', 'phu'], 83: ['Giải Thần', 'phu'], 84: ['Thai Phụ', 'phu'], 85: ['Phong Cáo', 'phu'], 86: ['Thiên Tài', 'phu'], 87: ['Thiên Thọ', 'phu'],
    88: ['Thiên Thương', 'phu'], 89: ['Thiên Sứ', 'phu'], 90: ['Thiên La', 'phu'], 91: ['Địa Võng', 'phu'], 96: ['Cô Thần', 'phu'], 97: ['Quả Tú', 'phu'],
    98: ['Thiên Mã', 'phu'], 99: ['Phá Toái', 'phu'], 100: ['Thiên Quan', 'phu'], 101: ['Thiên Phúc', 'phu'], 102: ['Lưu Hà', 'phu'], 103: ['Thiên Trù', 'phu'],
    104: ['Kiếp Sát', 'phu'], 105: ['Hoa Cái', 'phu'], 106: ['Văn Tinh', 'phu'], 107: ['Đẩu Quân', 'phu'], 108: ['Thiên Không', 'phu'],
    92: ['Hóa Khoa', 'hoa'], 93: ['Hóa Quyền', 'hoa'], 94: ['Hóa Lộc', 'hoa'], 95: ['Hóa Kỵ', 'hoa']
  };
  // Bảng đắc tính theo lasotuvi DiaBan.dacTinhSao (chỉ số 1..12 = Tý..Hợi); repo mẫu chỉ ghi độ sáng cho 13 chính tinh + 8 sao Kình, Đà, Không, Kiếp, Hỏa, Linh, Xương, Khúc
  var N = null;
  var DT = {
    1: [N, 'B', 'Đ', 'M', 'B', 'V', 'M', 'M', 'Đ', 'M', 'B', 'V', 'B'],
    2: [N, 'V', 'Đ', 'V', 'H', 'M', 'H', 'V', 'Đ', 'V', 'H', 'M', 'H'],
    3: [N, 'V', 'H', 'M', 'Đ', 'H', 'Đ', 'H', 'H', 'M', 'H', 'H', 'Đ'],
    4: [N, 'V', 'M', 'V', 'Đ', 'M', 'H', 'V', 'M', 'V', 'Đ', 'M', 'H'],
    5: [N, 'H', 'Đ', 'V', 'V', 'V', 'M', 'M', 'Đ', 'H', 'H', 'H', 'H'],
    6: [N, 'Đ', 'Đ', 'H', 'M', 'M', 'V', 'Đ', 'Đ', 'V', 'M', 'M', 'H'],
    8: [N, 'V', 'Đ', 'H', 'H', 'H', 'H', 'H', 'Đ', 'V', 'M', 'M', 'M'],
    9: [N, 'H', 'M', 'Đ', 'H', 'V', 'H', 'H', 'M', 'Đ', 'H', 'V', 'H'],
    10: [N, 'V', 'H', 'V', 'M', 'H', 'H', 'V', 'H', 'Đ', 'M', 'H', 'Đ'],
    11: [N, 'V', 'Đ', 'M', 'H', 'V', 'Đ', 'V', 'Đ', 'M', 'H', 'V', 'Đ'],
    12: [N, 'V', 'Đ', 'V', 'V', 'M', 'H', 'M', 'Đ', 'V', 'H', 'M', 'H'],
    13: [N, 'M', 'Đ', 'M', 'H', 'H', 'V', 'M', 'Đ', 'M', 'H', 'H', 'V'],
    14: [N, 'M', 'V', 'H', 'H', 'Đ', 'H', 'M', 'V', 'H', 'H', 'Đ', 'H'],
    51: [N, 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H'],
    52: [N, 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H'],
    55: [N, 'H', 'H', 'Đ', 'Đ', 'Đ', 'Đ', 'Đ', 'H', 'H', 'H', 'H', 'H'],
    56: [N, 'H', 'H', 'Đ', 'Đ', 'Đ', 'Đ', 'Đ', 'H', 'H', 'H', 'H', 'H'],
    57: [N, 'H', 'Đ', 'H', 'Đ', 'H', 'Đ', 'H', 'Đ', 'H', 'H', 'Đ', 'Đ'],
    58: [N, 'H', 'Đ', 'H', 'Đ', 'H', 'Đ', 'H', 'Đ', 'H', 'H', 'Đ', 'Đ'],
    53: [N, 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ'],
    54: [N, 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ']
  };
  // Nạp âm: [chi][can] → hành (K/M/T/H/O)
  var NAP_AM = [
    null,
    [0, 'K', 0, 'T', 0, 'H', 0, 'O', 0, 'M', 0], [0, 0, 'K', 0, 'T', 0, 'H', 0, 'O', 0, 'M'],
    [0, 'T', 0, 'H', 0, 'O', 0, 'M', 0, 'K', 0], [0, 0, 'T', 0, 'H', 0, 'O', 0, 'M', 0, 'K'],
    [0, 'H', 0, 'O', 0, 'M', 0, 'K', 0, 'T', 0], [0, 0, 'H', 0, 'O', 0, 'M', 0, 'K', 0, 'T'],
    [0, 'K', 0, 'T', 0, 'H', 0, 'O', 0, 'M', 0], [0, 0, 'K', 0, 'T', 0, 'H', 0, 'O', 0, 'M'],
    [0, 'T', 0, 'H', 0, 'O', 0, 'M', 0, 'K', 0], [0, 0, 'T', 0, 'H', 0, 'O', 0, 'M', 0, 'K'],
    [0, 'H', 0, 'O', 0, 'M', 0, 'K', 0, 'T', 0], [0, 0, 'H', 0, 'O', 0, 'M', 0, 'K', 0, 'T']
  ];
  var CUC = { K: [4, 'Kim tứ cục'], M: [3, 'Mộc tam cục'], T: [2, 'Thủy nhị cục'], H: [6, 'Hỏa lục cục'], O: [5, 'Thổ ngũ cục'] };


  // Ngũ hành của sao theo lasotuvi Sao.py (K Kim, M Mộc, T Thủy, H Hỏa, O Thổ)
  var NH_ID = {"1":"O","2":"H","3":"T","4":"K","5":"H","6":"M","7":"O","8":"T","9":"T","10":"T","11":"T","12":"M","13":"K","14":"T","15":"H","16":"H","17":"M","18":"T","19":"H","20":"K","21":"H","22":"T","23":"K","24":"O","25":"H","26":"K","27":"O","109":"T","28":"H","29":"T","30":"H","31":"M","32":"K","33":"H","34":"H","35":"O","36":"H","37":"H","38":"H","39":"T","40":"T","41":"K","42":"K","43":"K","44":"T","45":"H","46":"H","47":"O","48":"O","49":"O","50":"M","51":"K","52":"K","53":"H","54":"H","55":"H","56":"H","57":"K","58":"T","59":"H","60":"H","61":"O","62":"O","63":"T","64":"O","65":"M","66":"T","67":"M","68":"O","69":"T","70":"T","71":"H","72":"H","73":"H","74":"T","75":"T","76":"O","77":"M","78":"M","79":"T","80":"T","81":"H","82":"O","83":"M","84":"K","85":"O","86":"O","87":"O","88":"O","89":"T","90":"O","91":"O","92":"T","93":"T","94":"M","95":"T","96":"O","97":"O","98":"H","99":"H","100":"H","101":"H","102":"T","103":"O","104":"H","105":"K","106":"H","107":"H","108":"T"};
  // Loại sao theo lasotuvi Sao.py: < 10 sao tốt, >= 10 sao xấu
  var LOAI_ID = {"1":1,"2":1,"3":1,"4":1,"5":1,"6":1,"7":1,"8":1,"9":1,"10":1,"11":1,"12":1,"13":1,"14":1,"15":15,"16":5,"17":12,"18":5,"19":12,"20":12,"21":12,"22":5,"23":12,"24":5,"25":12,"26":16,"27":3,"109":5,"28":2,"29":5,"30":12,"31":4,"32":3,"33":2,"34":5,"35":12,"36":12,"37":13,"38":12,"39":5,"40":14,"41":4,"42":7,"43":5,"44":12,"45":12,"46":12,"47":2,"48":12,"49":14,"50":2,"51":11,"52":11,"53":11,"54":11,"55":11,"56":11,"57":6,"58":6,"59":6,"60":6,"61":2,"62":2,"63":3,"64":3,"65":7,"66":7,"67":3,"68":3,"69":12,"70":12,"71":5,"72":5,"73":15,"74":13,"75":5,"76":6,"77":4,"78":8,"79":8,"80":5,"81":5,"82":5,"83":5,"84":6,"85":4,"86":2,"87":5,"88":12,"89":12,"90":12,"91":12,"92":5,"93":4,"94":3,"95":13,"96":13,"97":13,"98":3,"99":12,"100":5,"101":5,"102":12,"103":5,"104":11,"105":14,"106":6,"107":5,"108":11};
  var SAO_XAU = {}; Object.keys(SAO).forEach(function (id) { SAO_XAU[SAO[id][0]] = LOAI_ID[id] >= 10; });
  var NGU_HANH_SAO = {}; Object.keys(SAO).forEach(function (id) { NGU_HANH_SAO[SAO[id][0]] = NH_ID[id]; });
  var HANH_CUNG = ['', 'Thủy', 'Thổ', 'Mộc', 'Mộc', 'Thổ', 'Hỏa', 'Hỏa', 'Thổ', 'Kim', 'Kim', 'Thổ', 'Thủy']; // lasotuvi DiaBan
  var HANH_TEN = { K: 'Kim', M: 'Mộc', T: 'Thủy', H: 'Hỏa', O: 'Thổ' }, HANH_ID = { K: 1, M: 2, T: 3, H: 4, O: 5 };
  // Bản mệnh nạp âm theo lasotuvi AmDuong.nguHanhNapAm (bảng banMenh)
  var BAN_MENH = { K1: 'Hải Trung Kim', T1: 'Giáng Hạ Thủy', H1: 'Tích Lịch Hỏa', O1: 'Bích Thượng Thổ', M1: 'Tang Đố Mộc', T2: 'Đại Khê Thủy', H2: 'Lư Trung Hỏa', O2: 'Thành Đầu Thổ', M2: 'Tòng Bá Mộc', K2: 'Kim Bạch Kim', H3: 'Phú Đăng Hỏa', O3: 'Sa Trung Thổ', M3: 'Đại Lâm Mộc', K3: 'Bạch Lạp Kim', T3: 'Trường Lưu Thủy', K4: 'Sa Trung Kim', T4: 'Thiên Hà Thủy', H4: 'Thiên Thượng Hỏa', O4: 'Lộ Bàng Thổ', M4: 'Dương Liễu Mộc', T5: 'Tuyền Trung Thủy', H5: 'Sơn Hạ Hỏa', O5: 'Đại Trạch Thổ', M5: 'Thạch Lựu Mộc', K5: 'Kiếm Phong Kim', H6: 'Sơn Đầu Hỏa', O6: 'Ốc Thượng Thổ', M6: 'Bình Địa Mộc', K6: 'Thoa Xuyến Kim', T6: 'Đại Hải Thủy' };
  var NAP_AM_FULL = [null,
    [0, 'K1', 0, 'T1', 0, 'H1', 0, 'O1', 0, 'M1', 0], [0, 0, 'K1', 0, 'T1', 0, 'H1', 0, 'O1', 0, 'M1'],
    [0, 'T2', 0, 'H2', 0, 'O2', 0, 'M2', 0, 'K2', 0], [0, 0, 'T2', 0, 'H2', 0, 'O2', 0, 'M2', 0, 'K2'],
    [0, 'H3', 0, 'O3', 0, 'M3', 0, 'K3', 0, 'T3', 0], [0, 0, 'H3', 0, 'O3', 0, 'M3', 0, 'K3', 0, 'T3'],
    [0, 'K4', 0, 'T4', 0, 'H4', 0, 'O4', 0, 'M4', 0], [0, 0, 'K4', 0, 'T4', 0, 'H4', 0, 'O4', 0, 'M4'],
    [0, 'T5', 0, 'H5', 0, 'O5', 0, 'M5', 0, 'K5', 0], [0, 0, 'T5', 0, 'H5', 0, 'O5', 0, 'M5', 0, 'K5'],
    [0, 'H6', 0, 'O6', 0, 'M6', 0, 'K6', 0, 'T6', 0], [0, 0, 'H6', 0, 'O6', 0, 'M6', 0, 'K6', 0, 'T6']];
  // Sinh khắc Mệnh–Cục theo lasotuvi AmDuong.sinhKhac (1 sinh, -1 khắc; theo chiều hành 1 → hành 2)
  var SINH = { '1-3': 1, '3-2': 1, '2-4': 1, '4-5': 1, '5-1': 1 }, KHAC = { '1-2': 1, '2-5': 1, '5-3': 1, '3-4': 1, '4-1': 1 };
  function sinhKhac(menh, cuc) {
    var a = HANH_ID[menh], b = HANH_ID[cuc], m = HANH_TEN[menh], c = HANH_TEN[cuc];
    if (a === b) return 'Mệnh ' + m + ' hòa Cục ' + c;
    if (SINH[a + '-' + b]) return 'Mệnh ' + m + ' sinh Cục ' + c;
    if (SINH[b + '-' + a]) return 'Cục ' + c + ' sinh Mệnh ' + m;
    if (KHAC[a + '-' + b]) return 'Mệnh ' + m + ' khắc Cục ' + c;
    return 'Cục ' + c + ' khắc Mệnh ' + m;
  }

  function dc(c) { var s = +c; for (var i = 1; i < arguments.length; i++) s += +arguments[i]; s = ((s % 12) + 12) % 12; return s === 0 ? 12 : s; }
  function kc(c1, c2, chieu) { return chieu === 1 ? (c1 - c2 + 12) % 12 : (c2 - c1 + 12) % 12; }

  function timCuc(cungMenh, canNam) {
    var canThangGieng = (canNam * 2 + 1) % 10;
    var canThangMenh = (((cungMenh - 3) % 12 + 12) % 12 + canThangGieng) % 10;
    if (canThangMenh === 0) canThangMenh = 10;
    return { hanh: NAP_AM[cungMenh][canThangMenh], canMenh: canThangMenh };
  }
  function timTuVi(cuc, ngay) {
    var cungDan = 3, c = cuc;
    while (c < ngay) { c += cuc; cungDan++; }
    var sl = c - ngay;
    if (sl % 2 === 1) sl = -sl;
    return dc(cungDan, sl);
  }
  function timTrangSinh(cuc) { return cuc === 6 ? 3 : cuc === 4 ? 6 : (cuc === 2 || cuc === 5) ? 9 : 12; }
  function timHoaLinh(chiNam, gio, gioiTinh, adNam) {
    var h, l;
    if ([3, 7, 11].indexOf(chiNam) >= 0) { h = 2; l = 4; }
    else if ([1, 5, 9].indexOf(chiNam) >= 0) { h = 3; l = 11; }
    else if ([6, 10, 2].indexOf(chiNam) >= 0) { h = 11; l = 4; }
    else { h = 10; l = 11; }
    if (gioiTinh * adNam === -1) return [dc(h + 1, -gio), dc(l - 1, gio)];
    return [dc(h - 1, gio), dc(l + 1, -gio)];
  }
  var KHOI = [0, 2, 1, 12, 10, 8, 1, 8, 7, 6, 4];
  var THIEN_QUAN = [0, 8, 5, 6, 3, 4, 10, 12, 10, 11, 7];
  var THIEN_PHUC = [0, 10, 9, 1, 12, 4, 3, 7, 6, 7, 6];
  var LUU_HA = [0, 10, 11, 8, 5, 6, 7, 9, 4, 12, 3];
  var THIEN_TRU = [0, 6, 7, 1, 6, 7, 9, 3, 7, 10, 11];
  function timCoThan(chi) { return [12, 1, 2].indexOf(chi) >= 0 ? 3 : [3, 4, 5].indexOf(chi) >= 0 ? 6 : [6, 7, 8].indexOf(chi) >= 0 ? 9 : 12; }
  function timThienMa(chi) { return [6, 3, 12, 9][chi % 4]; }
  function timPhaToai(chi) { return [6, 10, 2][chi % 3]; }
  function timTriet(can) { return [[0, 0], [9, 10], [7, 8], [5, 6], [3, 4], [1, 2]][((can - 1) % 5) + 1]; }
  // Tứ Hóa theo lasotuvi: [Lộc, Quyền, Khoa, Kỵ] = id sao
  var TU_HOA = [null, [2, 14, 4, 5], [6, 12, 1, 8], [3, 6, 57, 2], [8, 3, 6, 10], [9, 8, 62, 6], [4, 9, 12, 58], [5, 4, 3, 8], [10, 5, 58, 57], [12, 1, 7, 4], [14, 10, 8, 9]];
  var TU_HOA_A_CANH = [5, 4, 8, 3]; // repo mẫu cách A cho năm Canh

  function gioChi(h) { return Math.floor((h + 1) / 2) % 12 + 1; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* input: {d, m, y, am:bool, leap:bool, h, mi, nam:bool, tz}
     Giờ 23:00–23:59: an sao theo ngày hôm sau (như "Tý muộn" của repo mẫu). */
  function lapLaSo(inp) {
    var tz = inp.tz == null ? 7 : inp.tz, h = inp.h | 0, mi = inp.mi | 0, sol;
    if (inp.am) {
      sol = AL.lunar2solar(inp.d, inp.m, inp.y, inp.leap ? 1 : 0, tz);
      if (!sol) throw new Error('Tháng nhuận này không tồn tại trong năm âm lịch đã nhập.');
    } else sol = { d: inp.d, m: inp.m, y: inp.y };
    var jdSinh = AL.jdFromDate(sol.d, sol.m, sol.y);
    var chk = AL.jdToDate(jdSinh);
    if (chk[0] !== sol.d || chk[1] !== sol.m || chk[2] !== sol.y) throw new Error('Ngày sinh không hợp lệ.');
    var jdAn = h === 23 ? jdSinh + 1 : jdSinh;
    var s2 = AL.jdToDate(jdAn), lun = AL.solar2lunar(s2[0], s2[1], s2[2], tz);
    var nn = lun.d, tt = lun.m, nnnn = lun.y, gio = gioChi(h);
    var gioiTinh = inp.nam ? 1 : -1;
    var canNam = (nnnn + 6) % 10 + 1, chiNam = (nnnn + 8) % 12 + 1;

    var houses = {}; for (var i = 1; i <= 12; i++) houses[i] = { chi: CHI[i], id: i, palace: '', stars: [], is_than: false, tuan: false, triet: false, daivan: 0, groups: {}, main: [], hoa: [] };
    function put(pos) { for (var k = 1; k < arguments.length; k++) { var id = arguments[k], sd = SAO[id]; houses[pos].stars.push({ name: sd[0], type: sd[1], brightness: DT[id] ? DT[id][pos] : null, _id: id }); } }

    var cungThan = dc(3, tt - 1, gio - 1), cungMenh = dc(3, tt - 1, -gio + 1);
    for (i = 0; i < 12; i++) houses[dc(cungMenh, i)].palace = CUNG[i];
    houses[cungThan].is_than = true;
    var adNam = CAN_AD[canNam], adChiNam = CHI_AD[chiNam];
    var cucInfo = timCuc(cungMenh, canNam), cuc = CUC[cucInfo.hanh], cucSo = cuc[0];
    for (i = 1; i <= 12; i++) houses[i].daivan = cucSo + kc(i, cungMenh, gioiTinh * adChiNam) * 10;
    // tiểu hạn
    var khoiHan = dc(11, -3 * (chiNam - 1)), cungTy1 = dc(khoiHan, -gioiTinh * (chiNam - 1)), tieuHan = {};
    for (i = 1; i <= 12; i++) tieuHan[i] = CHI[kc(i, cungTy1, gioiTinh) + 1];

    var p = {};
    p[1] = timTuVi(cucSo, nn); put(p[1], 1);
    p[2] = dc(p[1], 4); put(p[2], 2);
    p[3] = dc(p[1], 7); put(p[3], 3);
    p[4] = dc(p[1], 8); put(p[4], 4);
    p[5] = dc(p[1], 9); put(p[5], 5);
    p[6] = dc(p[1], 11); put(p[6], 6);
    p[7] = dc(3, 3 - p[1]); put(p[7], 7);
    p[8] = dc(p[7], 1); put(p[8], 8);
    p[9] = dc(p[7], 2); put(p[9], 9);
    p[10] = dc(p[7], 3); put(p[10], 10);
    p[11] = dc(p[7], 4); put(p[11], 11);
    p[12] = dc(p[7], 5); put(p[12], 12);
    p[13] = dc(p[7], 6); put(p[13], 13);
    p[14] = dc(p[7], 10); put(p[14], 14);
    // Vòng Lộc Tồn
    var locTon = CAN_LOCTON[canNam], adNN = gioiTinh * adNam;
    put(locTon, 109, 27); // repo mẫu ghi Bác Sĩ trước Lộc Tồn
    var ringLoc = [28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38];
    ringLoc.forEach(function (id, k) { put(dc(locTon, (k + 1) * adNN), id); });
    // Vòng Thái Tuế
    put(chiNam, 15);
    put(dc(chiNam, 1), 16, 108); put(dc(chiNam, 2), 17); put(dc(chiNam, 3), 18); put(dc(chiNam, 4), 19);
    put(dc(chiNam, 5), 20, 72); put(dc(chiNam, 6), 21); put(dc(chiNam, 7), 22); put(dc(chiNam, 8), 23);
    put(dc(chiNam, 9), 24, 71); put(dc(chiNam, 10), 25); put(dc(chiNam, 11), 26);
    // Vòng Tràng Sinh
    var ts = timTrangSinh(cucSo);
    put(ts, 39);
    [40, 41, 42, 43, 44, 45, 46, 47, 48].forEach(function (id, k) { put(dc(ts, adNN * (k + 1)), id); });
    put(dc(ts, -adNN), 49); put(dc(ts, -2 * adNN), 50);
    // Sao đôi
    var daLa = dc(locTon, -1), kinh = dc(locTon, 1);
    put(daLa, 51); put(kinh, 52);
    var diaKiep = dc(11, gio); put(diaKiep, 54); put(dc(12, 12 - diaKiep), 53);
    var hl = timHoaLinh(chiNam, gio, gioiTinh, adNam); put(hl[0], 56); put(hl[1], 55);
    var longTri = dc(5, chiNam - 1); put(longTri, 63); put(dc(2, 2 - longTri), 64, 83);
    var taPhu = dc(5, tt - 1); put(taPhu, 61); put(dc(2, 2 - taPhu), 62);
    var vanKhuc = dc(5, gio - 1); put(vanKhuc, 58);
    var vanXuong = dc(2, 2 - vanKhuc); put(vanXuong, 57);
    var tamThai = dc(5, tt + nn - 2); put(tamThai, 65); put(dc(2, 2 - tamThai), 66);
    var anQuang = dc(vanXuong, nn - 2); put(anQuang, 67); put(dc(2, 2 - anQuang), 68);
    var khoi = KHOI[canNam]; put(khoi, 59); put(dc(5, 5 - khoi), 60);
    put(dc(7, chiNam - 1), 70); put(dc(7, -chiNam + 1), 69);
    put(dc(cungMenh, chiNam - 1), 86); put(dc(cungThan, chiNam - 1), 87);
    var hongLoan = dc(4, -chiNam + 1); put(hongLoan, 79); put(dc(hongLoan, 6), 80);
    put(THIEN_QUAN[canNam], 100); put(THIEN_PHUC[canNam], 101);
    var thienHinh = dc(10, tt - 1); put(thienHinh, 73); put(dc(thienHinh, 4), 74, 75);
    var coThan = timCoThan(chiNam); put(coThan, 96); put(dc(coThan, -4), 97);
    var vanTinh = dc(kinh, 2); put(vanTinh, 106);
    var duongPhu = dc(vanTinh, 2); put(duongPhu, 77); put(dc(duongPhu, 3), 76);
    put(dc(vanKhuc, 2), 84); put(dc(vanKhuc, -2), 85);
    put(dc(9, 2 * tt - 2), 81); put(dc(taPhu, 3), 82);
    put(5, 90); put(11, 91);
    put(dc(cungMenh, 5), 88); put(dc(cungMenh, 7), 89);
    var ma = timThienMa(chiNam); put(ma, 98); put(dc(ma, 2), 105);
    var kiepSat = dc(ma, 3); put(kiepSat, 104); put(dc(kiepSat, 4), 78);
    put(timPhaToai(chiNam), 99);
    put(dc(chiNam, -tt + gio), 107);
    // Tứ Hóa (cách A ghi vào bàn sao như repo mẫu)
    var posOf = { 1: p[1], 2: p[2], 3: p[3], 4: p[4], 5: p[5], 6: p[6], 7: p[7], 8: p[8], 9: p[9], 10: p[10], 12: p[12], 14: p[14], 57: vanXuong, 58: vanKhuc, 62: dc(2, 2 - taPhu) };
    var hoaB = TU_HOA[canNam], hoaA = canNam === 7 ? TU_HOA_A_CANH : hoaB;
    var HOA_ID = [94, 93, 92, 95], HOA_NAME = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'];
    var tuhua = {}, tuhuaB = {};
    hoaA.forEach(function (sid, k) { put(posOf[sid], HOA_ID[k]); tuhua[HOA_NAME[k]] = posOf[sid]; });
    hoaB.forEach(function (sid, k) { tuhuaB[HOA_NAME[k]] = posOf[sid]; });
    put(LUU_HA[canNam], 102); put(THIEN_TRU[canNam], 103);
    // Tuần, Triệt
    var ketTuan = dc(chiNam, 10 - canNam), tuan = [dc(ketTuan, 1), dc(ketTuan, 2)], triet = timTriet(canNam);
    tuan.forEach(function (c) { houses[c].tuan = true; }); triet.forEach(function (c) { houses[c].triet = true; });

    var out = {};
    for (i = 1; i <= 12; i++) {
      var hs = houses[i];
      hs.main = hs.stars.filter(function (s) { return s.type === 'main'; }).map(function (s) { return s.name; });
      hs.hoa = hs.stars.filter(function (s) { return s.type === 'hoa'; }).map(function (s) { return s.name; });
      hs.tieuhan = tieuHan[i];
      hs.stars.forEach(function (s) { delete s._id; });
      out[CHI[i]] = hs;
    }
    var gioLabel = h === 23 ? 'Tý muộn' : CHI[gio];
    // Thiên bàn (theo lasotuvi ThienBan/AmDuong; chi tháng = tháng âm + 2, tháng Giêng là Dần)
    var canThangGieng = (canNam * 2 + 1) % 10;
    for (i = 1; i <= 12; i++) { var cc = ((((i - 3) % 12) + 12) % 12 + canThangGieng) % 10; out[CHI[i]].can = CAN[cc === 0 ? 10 : cc]; out[CHI[i]].hanh = (i % 2 ? '+' : '-') + HANH_CUNG[i]; }
    var canThang = (nnnn * 12 + tt + 3) % 10 + 1, chiThang = dc(tt, 2);
    var canNgay = (jdAn + 9) % 10 + 1, chiNgay = (jdAn + 1) % 12 + 1;
    var canGio = ((jdAn - 1) * 2 % 10 + gio) % 10; if (canGio === 0) canGio = 10;
    var napAm = NAP_AM_FULL[chiNam][canNam], adTen = (adNam === 1 ? 'Dương' : 'Âm') + ' ' + (inp.nam ? 'Nam' : 'Nữ');
    var thuanLy = (cungMenh % 2 ? 1 : -1) === adNam ? 'Âm dương thuận lý' : 'Âm dương nghịch lý';
    var thienBan = {
      nam: CAN[canNam] + ' ' + CHI[chiNam], thang: CAN[canThang] + ' ' + CHI[chiThang], ngay: CAN[canNgay] + ' ' + CHI[chiNgay], gio: CAN[canGio] + ' ' + CHI[gio],
      am_duong: adTen, thuan_ly: thuanLy, ban_menh: BAN_MENH[napAm], sinh_khac: sinhKhac(napAm[0], cucInfo.hanh)
    };
    return {
      hour: gioLabel, hour_code: gio, range: h === 23 ? '23:00–23:59' : GIO_RANGE[gio],
      lunar: pad(nn) + '/' + pad(tt) + (lun.leap ? ' nhuận' : '') + '/' + nnnn + ' (' + CAN[canNam] + ' ' + CHI[chiNam] + ')',
      gender: inp.nam ? 'Nam' : 'Nữ', solar: pad(sol.d) + '/' + pad(sol.m) + '/' + sol.y + ' ' + pad(h) + ':' + pad(mi),
      menh: cungMenh, than: cungThan, than_palace: houses[cungThan].palace, cuc_no: cucSo, cuc_name: cuc[1], tuvan: p[1],
      can_menh: cucInfo.canMenh, birth_day: nn, tuan: tuan, triet: triet, tuhua: tuhua, tuhua_alternative: tuhuaB,
      can_nam: canNam, chi_nam: chiNam, lunar_month: tt, lunar_leap: lun.leap, lunar_year: nnnn, gio_chi: gio, thien_ban: thienBan, houses: out
    };
  }

  var api = { lapLaSo: lapLaSo, CHI: CHI, CAN: CAN, NGU_HANH_SAO: NGU_HANH_SAO, SAO_XAU: SAO_XAU, HANH_TEN: HANH_TEN, dc: dc, KHOI: KHOI, TU_HOA: TU_HOA, CAN_LOCTON: CAN_LOCTON, timThienMa: timThienMa, HANH_CUNG: HANH_CUNG,
    napAm: function (can, chi) { var c = NAP_AM_FULL[chi][can]; return c ? { code: c, ten: BAN_MENH[c], hanh: HANH_TEN[c[0]] } : null; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.AnSao = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

// ===== assets/sao-luu.js =====
/* Hạn và sao lưu theo ngày xem — dùng cho bản tin/bot.
   Áp lại đúng công thức an sao gốc (lasotuvi) với Can/Chi của năm xem:
   Lưu Thái Tuế, Lưu Tang Môn, Lưu Bạch Hổ (vòng Thái Tuế), Lưu Lộc Tồn, Lưu Kình Dương, Lưu Đà La,
   Lưu Thiên Mã, Lưu Thiên Khốc, Lưu Thiên Hư, Lưu Tứ Hóa (theo bảng Tứ Hóa cách A).
   Tiểu hạn theo lasotuvi. Nguyệt hạn theo Tử Vi Nghiệm Lý (Thiên Lương, tr.135): tháng Giêng luôn ở cung Dần,
   tháng k ở cung Dần + (k−1); can tháng đổi theo can năm (đã chốt với người dùng 18/12/2026, thay cách đếm từ cung tiểu hạn).
   Tháng nhuận: 15 ngày đầu tính như tháng trước (cùng số), từ ngày 16 tính như tháng sau (đã chốt với người dùng).
   Không tính lưu nhật (sách không bàn, chưa có nguồn). */
(function (g) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var AL = isNode ? require('./am-lich.js') : g.AmLich;
  var AS = isNode ? require('./an-sao.js') : g.AnSao;
  var dc = AS.dc, CHI = AS.CHI, CAN = AS.CAN;
  var HOA = ['Lộc', 'Quyền', 'Khoa', 'Kỵ'];
  var STAR_NAME = { 1: 'Tử Vi', 2: 'Liêm Trinh', 3: 'Thiên Đồng', 4: 'Vũ Khúc', 5: 'Thái Dương', 6: 'Thiên Cơ', 7: 'Thiên Phủ', 8: 'Thái Âm', 9: 'Tham Lang', 10: 'Cự Môn', 12: 'Thiên Lương', 14: 'Phá Quân', 57: 'Văn Xương', 58: 'Văn Khúc', 62: 'Hữu Bật' };

  function findStar(chart, name) {
    for (var c in chart.houses) if (chart.houses[c].stars.some(function (s) { return s.name === name; })) return chart.houses[c].id;
    return null;
  }

  /* Hạn cả năm âm lịch lunarYear: tuổi mụ, đại hạn, tiểu hạn, cung tháng Giêng, sao lưu năm.
     chart: kết quả AnSao.lapLaSo (đã có gio_chi, lunar_month, lunar_year). */
  function hanNam(chart, lunarYear) {
    var canX = (lunarYear + 6) % 10 + 1, chiX = (lunarYear + 8) % 12 + 1;
    var tuoi = lunarYear - chart.lunar_year + 1; // tuổi mụ
    var daiHan = null, tieuHan = null;
    Object.keys(chart.houses).forEach(function (k) {
      var h = chart.houses[k];
      if (tuoi >= h.daivan && tuoi < h.daivan + 10) daiHan = h.id;
      if (h.tieuhan === CHI[chiX]) tieuHan = h.id;
    });
    var thangGieng = 3; // cung Dần
    var locTon = AS.CAN_LOCTON[canX];
    var luu = [
      ['L.Thái Tuế', chiX, 'Thái Tuế'], ['L.Tang Môn', dc(chiX, 2), 'Tang Môn'], ['L.Bạch Hổ', dc(chiX, 8), 'Bạch Hổ'],
      ['L.Lộc Tồn', locTon, 'Lộc Tồn'], ['L.Kình Dương', dc(locTon, 1), 'Kình Dương'], ['L.Đà La', dc(locTon, -1), 'Đà La'],
      ['L.Thiên Mã', AS.timThienMa(chiX), 'Thiên Mã'], ['L.Thiên Khốc', dc(7, -chiX + 1), 'Thiên Khốc'], ['L.Thiên Hư', dc(7, chiX - 1), 'Thiên Hư']
    ];
    var hoa = canX === 7 ? [5, 4, 8, 3] : AS.TU_HOA[canX];
    hoa.forEach(function (sid, i) { var pos = findStar(chart, STAR_NAME[sid]); if (pos) luu.push(['L.Hóa ' + HOA[i] + ' (' + STAR_NAME[sid] + ')', pos, 'Hóa ' + HOA[i]]); });
    return {
      nam_xem: CAN[canX] + ' ' + CHI[chiX], can_x: canX, chi_x: chiX, tuoi_mu: tuoi, dai_han: daiHan, tieu_han: tieuHan, thang_gieng: thangGieng,
      sao_luu: luu.map(function (x) { return { name: x[0], pos: x[1], hanh: AS.NGU_HANH_SAO[x[2]] }; })
    };
  }

  /* Hạn tại một ngày dương d/m/y */
  function hanNgay(chart, d, m, y) {
    var l = AL.solar2lunar(d, m, y, 7), n = hanNam(chart, l.y);
    var thangHan = l.leap && l.d > 15 ? (l.m % 12) + 1 : l.m;
    var nguyetHan = dc(n.thang_gieng, thangHan - 1);
    var cung = function (id) { return id ? { id: id, chi: CHI[id], palace: chart.houses[CHI[id]].palace } : null; };
    return {
      ngay_duong: d + '/' + m + '/' + y,
      ngay_am: l.d + '/' + l.m + (l.leap ? ' nhuận' : '') + '/' + l.y,
      nam_xem: n.nam_xem, tuoi_mu: n.tuoi_mu, thang_han: thangHan, am: l,
      dai_han: cung(n.dai_han), tieu_han: cung(n.tieu_han), nguyet_han: cung(nguyetHan),
      sao_luu: n.sao_luu.map(function (x) { return { name: x.name, cung: cung(x.pos) }; })
    };
  }

  var api = { hanNgay: hanNgay, hanNam: hanNam };
  if (isNode) module.exports = api; else g.SaoLuu = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

// ===== assets/luan-giai.js =====
/* Ghép luận giải từ kho văn mẫu (data/luan-giai/van-mau.json) theo lá số.
   Không sinh câu mới: chỉ chọn các mục có điều kiện khớp với lá số rồi sắp xếp. */
(function (g) {
  'use strict';
  var THU_TU = ['Mệnh', 'Tài Bạch', 'Quan Lộc', 'Phu Thê', 'Phúc Đức', 'Thiên Di', 'Phụ Mẫu', 'Huynh Đệ', 'Tử Tức', 'Điền Trạch', 'Nô Bộc', 'Tật Ách'];
  var CHU_DE = ['Công việc và sự nghiệp', 'Tiền bạc và tài chính', 'Tình cảm và hôn nhân', 'Sức khỏe', 'Bản thân và gia đình', 'Quan hệ xã hội'];

  function cungCua(chart, palace) {
    for (var k in chart.houses) if (chart.houses[k].palace === palace) return chart.houses[k];
    return null;
  }
  /* Điều kiện: sao (tất cả phải có trong cung), cung (tên cung), chi (địa chi), do_sang (độ sáng của sao đầu tiên),
     vcd (cung vô chính diệu), gioi_tinh ('Nam'/'Nữ') */
  function khop(dk, h, chart) {
    var ten = h.stars.map(function (s) { return s.name; });
    if (dk.sao && dk.sao.some(function (s) { return ten.indexOf(s) < 0; })) return false;
    if (dk.chi && dk.chi.length && dk.chi.indexOf(h.chi) < 0) return false;
    if (dk.vcd === true && h.main.length) return false;
    if (dk.gioi_tinh && dk.gioi_tinh !== chart.gender) return false;
    if (dk.do_sang && dk.do_sang.length && dk.sao && dk.sao.length) {
      var s = h.stars.filter(function (x) { return x.name === dk.sao[0]; })[0];
      if (!s || dk.do_sang.indexOf(s.brightness) < 0) return false;
    }
    return true;
  }
  /* ---------- văn viết lại (đợt R): van_chung luôn hiện + nhanh (câu có điều kiện, chỉ hiện khi khớp lá số) ----------
     nhanh[i] = { gap:[sao], pham_vi:'dong_cung'|'tam_phuong'|'xung', toi_thieu:1, khong_gap:bool, mien:{nhánh ngoại lệ}, do_sang:[...], chi:[...], gioi_tinh, van }
     can:[...] can năm sinh, chi_nam:[...] chi năm sinh, vcd: cung không chính tinh, tuan_triet:['tuan'|'triet'] cung bị Tuần/Triệt,
     gap_them:[...] các sao bắt buộc cùng cung, gap_them_mot:[...] ít nhất 1 sao cùng cung, do_sang_sao: xét độ sáng của sao khác trong cung.
     pham_vi 'tam_hop' = chỉ 2 cung tam hợp. Chỗ thay: {xh}/{Xh} anh|chị theo giới tính, {sao} sao gặp được, {noi} nơi gặp, {cung} tên cung, {chi} địa chi cung, {can} can năm sinh */
  function nhaTheoId(chart, id) { for (var k in chart.houses) if (chart.houses[k].id === id) return chart.houses[k]; return null; }
  function vung(chart, h, pv) {
    var ids = pv === 'dong_cung' ? [h.id] : pv === 'xung' ? [((h.id + 5) % 12) + 1] : pv === 'tam_hop' ? [((h.id + 3) % 12) + 1, ((h.id + 7) % 12) + 1]
      : [h.id, ((h.id + 3) % 12) + 1, ((h.id + 7) % 12) + 1, ((h.id + 5) % 12) + 1];
    return ids.map(function (i) { return nhaTheoId(chart, i); }).filter(Boolean);
  }
  function noiChu(h, pv, tatCaTaiCung) {
    if (pv === 'dong_cung' || tatCaTaiCung) return 'ngay tại cung ' + h.palace;
    if (pv === 'xung') return 'ở cung xung chiếu';
    if (pv === 'tam_hop') return 'ở hai cung tam hợp';
    return 'trong tam phương cung ' + h.palace;
  }
  function noiDanhSach(a) { return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' và ' + a[a.length - 1]; }
  function thayChu(t, x) {
    return t.replace(/\{(xh|Xh|sao|noi|cung|chi|can)\}/g, function (_, k) { return x[k] != null ? x[k] : ''; });
  }
  function xetNhanh(n, h, chart, saoChinh) {
    if (n.mien && xetNhanh(n.mien, h, chart, saoChinh)) return null; // mien: điều kiện ngoại lệ, khớp thì bỏ câu
    if (n.gioi_tinh && n.gioi_tinh !== chart.gender) return null;
    if (n.chi && n.chi.length && n.chi.indexOf(h.chi) < 0) return null;
    if (n.can && n.can.length && n.can.indexOf(canNam(chart)) < 0) return null;
    if (n.chi_nam && n.chi_nam.length && n.chi_nam.indexOf(chart.thien_ban ? chart.thien_ban.nam.split(' ')[1] : '') < 0) return null;
    if (n.vcd != null && n.vcd !== !h.main.length) return null;
    var coTai = function (x) { return h.stars.some(function (y) { return y.name === x; }); };
    if (n.gap_them && !n.gap_them.every(coTai)) return null;
    if (n.gap_them_mot && !n.gap_them_mot.some(coTai)) return null;
    if (n.tuan_triet && !n.tuan_triet.some(function (k) { return k === 'tuan' ? h.tuan : h.triet; })) return null;
    if (n.do_sang && n.do_sang.length) {
      var tenSao = n.do_sang_sao || saoChinh, s = h.stars.filter(function (x) { return x.name === tenSao; })[0];
      if (!s || n.do_sang.indexOf(s.brightness) < 0) return null;
    }
    var gap = [], tai = true;
    if (n.gap && n.gap.length) {
      var pv = n.pham_vi || 'tam_phuong';
      vung(chart, h, pv).forEach(function (c) {
        c.stars.forEach(function (x) { if (n.gap.indexOf(x.name) >= 0 && gap.indexOf(x.name) < 0) { gap.push(x.name); if (c !== h) tai = false; } });
      });
      if (n.khong_gap) { if (gap.length) return null; }
      else if (gap.length < (n.toi_thieu || 1)) return null;
      gap.sort(function (a, b) { return n.gap.indexOf(a) - n.gap.indexOf(b); });
    }
    return { sao: noiDanhSach(gap), noi: noiChu(h, n.pham_vi || 'tam_phuong', tai) };
  }
  function canNam(chart) { return chart.thien_ban ? chart.thien_ban.nam.split(' ')[0] : ''; }
  function vanMoi(m, h, chart, ten) {
    var xh = chart.gender === 'Nữ' ? 'chị' : 'anh';
    var base = { xh: ten ? '\u0001' : xh, Xh: ten ? '\u0002' : xh.charAt(0).toUpperCase() + xh.slice(1), cung: h.palace, chi: h.chi, can: canNam(chart) };
    var out = m.van_chung ? [thayChu(m.van_chung, base)] : [];
    (m.nhanh || []).forEach(function (n) {
      var r = xetNhanh(n, h, chart, (m.dieu_kien.sao || [])[0]);
      if (r) out.push(thayChu(n.van, Object.assign({}, base, r)));
    });
    if (m.muon && out.length) out[0] = out[0].replace(/^Cung (\S+ \S+) có /, 'Cung $1 mượn sao cung đối diện: ');
    // viết hoa chữ đầu mỗi câu ghép (khi câu mở đầu bằng {noi})
    var s = out.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }).join(' ');
    if (ten) { // có tên: lần đầu gọi "chị Hạnh", các lần sau chỉ "chị"
      var lan = 0, Xh = xh.charAt(0).toUpperCase() + xh.slice(1);
      s = s.replace(/[\u0001\u0002]/g, function (c) { var hoa = c === '\u0002'; lan++; return (hoa ? Xh : xh) + (lan === 1 ? ' ' + ten : ''); });
    }
    return s;
  }

  /* Câu của 1 mục, tách theo đoạn (câu chung + từng nhánh), kèm loại: thuan | luu_y | trung | so (đã gắn sẵn trong kho).
     Xưng hô để dạng ký tự \u0001 (anh/chị) và \u0002 (Anh/Chị) — tongHop() thay bằng tên ở lần đầu. */
  function vanCau(m, h, chart) {
    var base = { xh: '\u0001', Xh: '\u0002', cung: h.palace, chi: h.chi, can: canNam(chart) }, out = [];
    if (m.van_chung) out.push({ t: thayChu(m.van_chung, base), loai: m.loai_chung || 'trung' });
    (m.nhanh || []).forEach(function (n) {
      var r = xetNhanh(n, h, chart, (m.dieu_kien.sao || [])[0]);
      if (r) out.push({ t: thayChu(n.van, Object.assign({}, base, r)), loai: n.loai || 'trung' });
    });
    if (m.muon && out.length) out[0].t = out[0].t.replace(/^Cung (\S+ \S+) có /, 'Cung $1 mượn sao cung đối diện: ');
    return out.map(function (o) { return { t: o.t.charAt(0).toUpperCase() + o.t.slice(1), loai: o.loai, muon: !!m.muon, cung: (m.dieu_kien.cung || [])[0] || '' }; });
  }

  /* ---------- Tổng hợp câu theo nhóm (thiết kế 22/12: R1 nhóm, R2 gộp, R3 số liệu, R4 câu cụt, R6 cung trống, R7 giọng văn) ---------- */
  var CUT = /^(Cung \S+(?: \S+)? (?:có|mượn sao cung đối diện:) [^,;.]+|Mệnh có [^,;.]+)\.?$/;
  var NOI = /^(Tuy nhiên|Tuy vậy|Ngoài ra|Thêm vào đó|Riêng ở đây),?\s*/;
  var GOP = /^(Trong tam phương cung \S+(?: \S+)?|Ở cung xung chiếu|Ở hai cung tam hợp|Ngay tại cung \S+(?: \S+)?|Cung đối diện) có (.+?),? nên (.+?)\.?$/;
  var NHAY = /(kết hôn|hôn nhân|vợ chồng|bạn đời|cha mẹ|khắc cha|khắc mẹ|con nuôi|con cái|hiếm|nghèo|giáng chức|tai họa|tai nạn|bệnh|sức khỏe|chia ly|phản bội|cô đơn|chết|yểu)/i;
  var MEM = /(^|[^\p{L}])(dễ|có thể|thường|hay|khoảng|nếu)([^\p{L}]|$)/u;
  var hoa = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
  var laHoa = function (c) { return c && c !== c.toLowerCase(); };
  var chuan = function (t) { return t.toLowerCase().replace(/[\u0001\u0002]/g, 'x').replace(/[.,;:()]/g, '').replace(/(^| )(được|rất)(?= )/g, ' ').replace(/\s+/g, ' ').trim(); };
  var bot = function (t) { return t.replace(/\.\s*$/, ''); };
  /* số liệu: "khoảng 3–4 con", "3 con gái, 2 con trai", "1 anh chị em", "chỉ còn 2 người" */
  function docSo(t) {
    var so = [], m, re = /(\d+)\s*(?:–\s*(\d+)\s*)?(con gái|con trai|con|anh chị em|người)/g, gt = 0, tg = 0, cuoi = -1;
    while ((m = re.exec(t))) {
      if (m[3] === 'con gái') gt = +m[1]; else if (m[3] === 'con trai') tg = +m[1];
      else { so.push(+m[1]); if (m[2]) so.push(+m[2]); }
      cuoi = m.index + m[0].length;
    }
    if (gt || tg) so.push(gt + tg);
    return { so: so, cuoi: cuoi, it: /(ít con|hiếm|chỉ có|chỉ còn|chỉ 1|ít anh chị em)/.test(t) };
  }
  function tongHop(muc, chart, ten) {
    var xh = chart.gender === 'Nữ' ? 'chị' : 'anh', nhom = { trung: [], thuan: [], luu_y: [] }, so = {}, cauSo = [];
    var segs = [];
    muc.forEach(function (m) { (m.cau || [{ t: m.van || m.van_mau || '', loai: 'trung', cung: '' }]).forEach(function (c) { segs.push(c); }); });
    segs = segs.filter(function (c) { return c.t && !(CUT.test(c.t.trim()) && !/ nên | là | đây /.test(c.t)); }); // R4: chỉ bỏ câu chỉ nêu tên sao
    var them = function (loai, t, muon) { t = hoa(bot(t.trim().replace(NOI, ''))); if (t) nhom[loai].push({ t: t, muon: muon }); };
    segs.forEach(function (c) {
      if (c.loai !== 'so') return them(c.loai, c.t, c.muon);
      var x = docSo(c.t), k = c.cung || '';
      so[k] = so[k] || { so: [], it: false };
      so[k].so = so[k].so.concat(x.so); so[k].it = so[k].it || x.it;
      // phần còn lại sau con số (vd ", con dễ nuôi", "nhưng dễ sớm có hình khắc với con") giữ thành câu riêng
      var duoi = x.cuoi >= 0 ? c.t.slice(x.cuoi) : (c.t.match(/hiếm muộn,?\s*(.*)$/) || [, ''])[1];
      duoi = (duoi || '').replace(/^[\s,;.]+/, '').replace(/^(nhưng|lại|và)\s+/, '').replace(/^gái trước trai sau/, 'Con gái trước, con trai sau');
      if (/^nếu /i.test(duoi)) duoi = '';
      duoi = duoi.replace(/^(lại\s+)?càng\s+/, '');
      if (duoi && !/^(con|anh chị em|vợ|người|\S+ \S+ (đi|ở))/i.test(duoi)) duoi = (k === 'Huynh Đệ' ? 'Anh chị em ' : 'Đường con cái ') + duoi; // điều kiện kèm con số (vd "nếu không có sát tinh") không đứng riêng được
      if (duoi.replace(/\.$/, '').trim().length > 3) them(/(khắc|khó|hiếm|không|chậm|muộn)/.test(duoi) ? 'luu_y' : 'thuan', duoi, c.muon);
    });
    Object.keys(so).forEach(function (k) { // R3: 1 dòng số liệu mỗi cung
      var s = so[k], dv = k === 'Huynh Đệ' ? 'anh chị em' : 'con', ten2 = k === 'Huynh Đệ' ? 'Về số anh chị em' : 'Về số con';
      var a = s.so.filter(function (n) { return n > 0; }), lo = a.length ? Math.min.apply(null, a) : 0, hi = a.length ? Math.max.apply(null, a) : 0;
      var c = a.length ? ten2 + ': sách nêu ' + (lo === hi ? 'khoảng ' + lo + ' ' + dv : 'từ ' + lo + ' đến ' + hi + ' ' + dv + ' tùy sao') + (s.it ? '; có sao xấu nên thiên về ít' : '')
        : ten2 + ': sách cho là ' + (dv === 'con' ? 'đường con cái hiếm muộn, ít con' : 'ít anh chị em');
      cauSo.push(c + '.');
    });
    var ra = {};
    ['trung', 'thuan', 'luu_y'].forEach(function (g) { // R2: bỏ trùng, gộp câu cùng "nơi có sao nên …"
      var thay = {}, gop = {}, list = [];
      nhom[g].forEach(function (o) {
        var t = o.t + (o.muon ? ' (mượn sao cung đối diện)' : '');
        var n = chuan(t), duoiDayLa = /đây là (.+)$/.exec(n);
        if (thay[n] || (duoiDayLa && thay['@' + duoiDayLa[1]])) return;
        thay[n] = 1; if (duoiDayLa) thay['@' + duoiDayLa[1]] = 1;
        var mg = GOP.exec(o.t);
        if (mg && !o.muon) {
          var key = mg[1] + '|' + mg[2];
          var moi = !gop[key];
          if (moi) { gop[key] = { noi: mg[1], sao: mg[2], y: [] }; list.push(gop[key]); }
          mg[3].split(/;\s*/).forEach(function (y) { if (y && gop[key].y.map(chuan).indexOf(chuan(y)) < 0) gop[key].y.push(y); });
          return;
        }
        list.push(t);
      });
      ra[g] = list.map(function (x) {
        var t = typeof x === 'string' ? x : x.noi + ' có ' + x.sao + ' nên' + (x.y.length > 1 ? ': ' + x.y.join('; ') : ' ' + x.y[0]);
        if (g === 'luu_y' && NHAY.test(t) && !MEM.test(t)) // R7: chủ đề nhạy cảm, câu quá chắc chắn → "Theo sách, …"
          t = 'Theo sách, ' + (/^(Cung|Trong|Ngay|Ở|Mệnh) /.test(t) || !laHoa((t.split(' ')[1] || '').charAt(0)) ? t.charAt(0).toLowerCase() + t.slice(1) : t).replace(/^\u0002/, '\u0001');
        return t + '.';
      });
    });
    // xưng hô: lần đầu trong cung gọi kèm tên ("chị Hạnh"), các lần sau "chị"
    var lan = 0, Xh = hoa(xh);
    var goi = function (t) { return t.replace(/[\u0001\u0002]/g, function (c) { lan++; return (c === '\u0002' ? Xh : xh) + (lan === 1 && ten ? ' ' + ten : ''); }); };
    var kq = { so: cauSo, dac_diem: ra.trung.map(goi), thuan: ra.thuan.map(goi), luu_y: ra.luu_y.map(goi) };
    kq.rong = !kq.so.length && !kq.dac_diem.length && !kq.thuan.length && !kq.luu_y.length;
    return kq;
  }

  /* kho: {muc:[...]}; nhap: true để hiện cả mục chưa duyệt */
  function ghep(chart, kho, nhap, opt) {
    var ten = opt && opt.ten ? String(opt.ten).trim().split(/\s+/).pop() : '';
    var muc = (kho && kho.muc || []).filter(function (m) { return m.duyet || nhap; });
    var phan1 = THU_TU.map(function (palace) {
      var h = cungCua(chart, palace), list = [];
      if (h) muc.forEach(function (m) {
        var cung = m.dieu_kien.cung || [];
        if (cung.length && cung.indexOf(palace) < 0) return;
        if (!cung.length && !(m.chu_de || []).length) return;
        if (cung.length && khop(m.dieu_kien, h, chart)) list.push(m);
      });
      // cung vô chính diệu có mục "mượn đối cung": xét thêm chính tinh ở cung đối diện (sách nêu ở mục Tử Tức)
      if (h && list.some(function (m) { return m.muon_doi_cung; })) {
        var doi = null, idDoi = ((h.id + 5) % 12) + 1;
        for (var k in chart.houses) if (chart.houses[k].id === idDoi) doi = chart.houses[k];
        if (doi && doi.main.length) muc.forEach(function (m) {
          var dk = m.dieu_kien;
          if ((dk.cung || []).indexOf(palace) < 0 || dk.vcd || (dk.chi && dk.chi.length) || !(dk.sao || []).length) return;
          if (dk.sao.every(function (s) { return doi.main.indexOf(s) >= 0; })) list.push(Object.assign({}, m, { muon: 'Mượn sao đối cung ' + doi.palace + ' (' + doi.chi + ')', uu_tien: (m.uu_tien || 0) - 1 }));
        });
      }
      list.sort(function (a, b) { return (b.uu_tien || 0) - (a.uu_tien || 0); });
      // câu theo can năm sinh: chỉ giữ câu ứng với can của lá số
      var can = chart.thien_ban ? chart.thien_ban.nam.split(' ')[0] : '';
      list = list.map(function (m) {
        if (!m.theo_can || !m.theo_can.length) return m;
        var hit = m.theo_can.filter(function (t) { return t.can.indexOf(can) >= 0; }).map(function (t) { return t.van; });
        return Object.assign({}, m, { van_can: hit.length ? hit.join(' ') : 'Sách không nêu riêng cho người sinh năm ' + can + ' ở vị trí này.' });
      });
      // văn viết lại: dùng khi đã duyệt (hoặc đang xem nháp); chưa có thì giữ văn cũ
      list = list.map(function (m) {
        if (m.van_chung == null || !(m.duyet_moi || nhap)) return m;
        var hh = h;
        if (m.muon) { var idDoi2 = ((h.id + 5) % 12) + 1; for (var k2 in chart.houses) if (chart.houses[k2].id === idDoi2) hh = chart.houses[k2]; }
        return Object.assign({}, m, { van: vanMoi(m, hh, chart, ten), cau: vanCau(m, hh, chart), van_nhap: !m.duyet_moi, van_can: null });
      }).filter(function (m) { return m.van !== ''; }); // văn mới rỗng (không câu nào khớp lá số) → không hiện
      return { cung: palace, chi: h ? h.chi : '', muc: list };
    });
    var daDung = {};
    phan1.forEach(function (p) { p.muc.forEach(function (m) { if (!daDung[m.id]) daDung[m.id] = m; }); });
    var phan2 = CHU_DE.map(function (cd) {
      return { chu_de: cd, muc: muc.filter(function (m) { return (m.chu_de || []).indexOf(cd) >= 0 && (!(m.dieu_kien.cung || []).length || daDung[m.id]); }).map(function (m) { return daDung[m.id] || m; }) };
    });
    return { phan1: phan1, phan2: phan2, so_muc: muc.length };
  }

  var api = { ghep: ghep, vanMoi: vanMoi, vanCau: vanCau, tongHop: tongHop, THU_TU: THU_TU, CHU_DE: CHU_DE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.LuanGiai = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

// ===== assets/van-han.js =====
/* Đánh giá vận hạn và cách cục theo Tử Vi Nghiệm Lý Toàn Thư (Thiên Lương).
   Chỉ dùng các quy tắc sách nêu rõ (số trang theo bản Tủ sách Helen, ghi trong kiem-chung-AI.xlsx):
   - Đại vận (tr.133–139): Thiên thời = hành tam hợp cung đại vận so với hành tam hợp tuổi;
     Nhân hòa = chính tinh cung hạn cùng nhóm với Mệnh, tránh lục sát (nhất là Không Kiếp); Địa lợi = hành cung so với bản mệnh.
   - Tiểu hạn (tr.134–135): so Can năm xem với Can tuổi; năm xung, năm phá; so nạp âm.
   - Nguyệt hạn (tr.135): tháng Giêng luôn ở cung Dần, can tháng đổi theo can năm; xét như tiểu hạn;
     thêm sát tinh ở cung tháng (cùng quy tắc tránh lục sát của đại vận, tr.133).
   - Tổng kết: đại vận quyết phần chính, năm tăng giảm phần nhỏ (tr.134) → câu mẫu theo cặp mức (đại vận, năm).
   - Cách cục: vị trí Mệnh/Thân trong vòng Thái Tuế (tr.114–117, 136–139), Thiên La Địa Võng (tr.34), Tam Hóa liên châu (tr.202).
   Kết quả chỉ chia 3 mức: 2 Thuận, 1 Bình, 0 Khó (không dùng tỷ lệ %). */
(function (g) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var AS = isNode ? require('./an-sao.js') : g.AnSao;
  var CHI = AS.CHI, CAN = AS.CAN, dc = AS.dc;
  var MUC = ['Khó', 'Bình', 'Thuận'];
  var HANH_CAN = [null, 'Mộc', 'Mộc', 'Hỏa', 'Hỏa', 'Thổ', 'Thổ', 'Kim', 'Kim', 'Thủy', 'Thủy'];
  var HANH_TAM_HOP = ['Mộc', 'Thủy', 'Kim', 'Hỏa']; // theo chi % 4: Hợi Mão Mùi, Thân Tý Thìn, Tỵ Dậu Sửu, Dần Ngọ Tuất
  var SINH = { 'Mộc': 'Hỏa', 'Hỏa': 'Thổ', 'Thổ': 'Kim', 'Kim': 'Thủy', 'Thủy': 'Mộc' };
  var KHAC = { 'Mộc': 'Thổ', 'Thổ': 'Thủy', 'Thủy': 'Hỏa', 'Hỏa': 'Kim', 'Kim': 'Mộc' };
  var PHA = { 1: 10, 10: 1, 2: 5, 5: 2, 3: 12, 12: 3, 4: 7, 7: 4, 6: 9, 9: 6, 8: 11, 11: 8 }; // Tý-Dậu, Sửu-Thìn, Dần-Hợi, Mão-Ngọ, Tỵ-Thân, Mùi-Tuất
  var NHOM_A = ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng', 'Liêm Trinh', 'Thất Sát', 'Phá Quân', 'Tham Lang'];
  var NHOM_B = ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương', 'Cự Môn', 'Thái Dương'];
  var SAT = ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp'];
  // vòng Thái Tuế: độ lệch (chi cung − chi tuổi) mod 4 → nhóm tam hợp
  var VONG = [
    { ma: 'thai_tue', ten: 'Thái Tuế – Quan Phù – Bạch Hổ' }, { ma: 'thien_khong', ten: 'Thiếu Dương (Thiên Không) – Tử Phù – Phúc Đức' },
    { ma: 'tue_pha', ten: 'Tang Môn – Tuế Phá – Điếu Khách' }, { ma: 'long_duc', ten: 'Thiếu Âm – Long Đức – Trực Phù' }];

  /* quan hệ của "hạn" đối với "mình": dong | sinh_nhap (hạn sinh mình) | sinh_xuat (mình sinh hạn) | khac_nhap | khac_xuat */
  function quanHe(han, minh) {
    if (han === minh) return 'dong';
    if (SINH[han] === minh) return 'sinh_nhap';
    if (SINH[minh] === han) return 'sinh_xuat';
    if (KHAC[han] === minh) return 'khac_nhap';
    return 'khac_xuat';
  }
  var hanhTamHop = function (chi) { return HANH_TAM_HOP[chi % 4]; };
  var nhomVong = function (chi, chiTuoi) { return VONG[(((chi - chiTuoi) % 4) + 4) % 4]; };
  function cungChi(chart, chi) { return chart.houses[CHI[chi]]; }
  var ten = function (s) { return s.name; };
  function nhomSao(h) {
    var m = h.main.length ? h.main : [];
    if (!m.length) return null;
    return NHOM_A.indexOf(m[0]) >= 0 ? 'A' : NHOM_B.indexOf(m[0]) >= 0 ? 'B' : null;
  }
  function chinhTinh(chart, h) { // cung vô chính diệu mượn chính tinh cung đối diện
    if (h.main.length) return { h: h, muon: false };
    return { h: cungChi(chart, dc(h.id, 6)), muon: true };
  }
  var clamp = function (x) { return Math.max(0, Math.min(2, x)); };
  /* nghĩa đời thường của 12 cung (giống web) */
  var NGHIA = { 'Mệnh': 'bản thân', 'Phụ Mẫu': 'cha mẹ', 'Phúc Đức': 'phúc phần', 'Điền Trạch': 'nhà cửa', 'Quan Lộc': 'công việc', 'Nô Bộc': 'bạn bè',
    'Thiên Di': 'ra ngoài', 'Tật Ách': 'sức khỏe', 'Tài Bạch': 'tiền bạc', 'Tử Tức': 'con cái', 'Phu Thê': 'vợ chồng', 'Huynh Đệ': 'anh em' };
  function nghiaCung(p) { return NGHIA[p] || ''; }
  /* sát tinh trong cung: { sao: [...], nang: có Không/Kiếp hoặc ≥2 sát } */
  function satTrong(h) {
    var sat = h.stars.map(ten).filter(function (s) { return SAT.indexOf(s) >= 0; });
    var kk = sat.some(function (s) { return s === 'Địa Không' || s === 'Địa Kiếp'; });
    return { sao: sat, nang: kk || sat.length >= 2 };
  }

  /* Đại vận chứa tuổi mụ `tuoi` (null nếu chưa vào đại vận đầu) */
  function cungDaiVan(chart, tuoi) {
    for (var k in chart.houses) { var h = chart.houses[k]; if (tuoi >= h.daivan && tuoi < h.daivan + 10) return h; }
    return null;
  }
  function daiVan(chart, h) {
    var chiTuoi = chart.chi_nam, ly = [];
    var qh = quanHe(hanhTamHop(h.id), hanhTamHop(chiTuoi)), vong = nhomVong(h.id, chiTuoi);
    var coMa = h.stars.some(function (s) { return s.name === 'Thiên Mã'; });
    var tt = { dong: 2, khac_xuat: coMa ? 2 : 1, sinh_xuat: 1, sinh_nhap: 0, khac_nhap: 0 }[qh];
    ly.push({ ma: 'thien_thoi_' + qh, vong: vong.ten });
    if (qh === 'khac_xuat' && coMa) ly.push({ ma: 'co_ma' });
    var muc = tt;
    // Nhân hòa
    var m = chinhTinh(chart, cungChi(chart, chart.menh)), d = chinhTinh(chart, h);
    var nm = nhomSao(m.h), nd = nhomSao(d.h);
    if (nm && nd && nm === nd) { muc += 1; ly.push({ ma: 'nhan_hoa', sao: d.h.main.slice(0, 2).join(', ') }); }
    else if (nm && nd) ly.push({ ma: 'khac_nhom', sao: d.h.main.slice(0, 2).join(', ') });
    var st = satTrong(h);
    if (st.nang) { muc -= 1; ly.push({ ma: 'sat', sao: st.sao.join(', ') }); }
    // Địa lợi (chỉ ghi chú)
    var hanhCung = AS.HANH_CUNG[h.id], hanhMenh = AS.napAm(chart.can_nam, chart.chi_nam).hanh, ql = quanHe(hanhCung, hanhMenh);
    if (ql === 'dong' || ql === 'sinh_nhap') ly.push({ ma: 'dia_loi', hanh: hanhCung, menh: hanhMenh });
    muc = clamp(muc);
    return { cung: h.palace, chi: h.chi, id: h.id, tu: h.daivan, den: h.daivan + 9, muc: muc, nhan: MUC[muc], quan_he: qh, vong: vong.ma, ly_do: ly };
  }
  /* Tất cả đại vận trong đời, theo thứ tự tuổi */
  function cacDaiVan(chart) {
    return Object.keys(chart.houses).map(function (k) { return chart.houses[k]; })
      .sort(function (a, b) { return a.daivan - b.daivan; }).map(function (h) { return daiVan(chart, h); });
  }

  /* So can + chi của một thời hạn (năm hoặc tháng) với tuổi */
  function soCan(canHan, chart) {
    var qh = quanHe(HANH_CAN[canHan], HANH_CAN[chart.can_nam]);
    return { qh: qh, muc: { sinh_nhap: 2, khac_xuat: 1, dong: 1, sinh_xuat: 0, khac_nhap: 0 }[qh] };
  }
  /* lý do so can, kèm tên can + hành để câu chữ ghi rõ (kh = 'năm' | 'tháng') */
  function lyCan(c, kh, canHan, chart) {
    return { ma: 'can_' + c.qh, kh: kh, can_han: CAN[canHan], hanh_han: HANH_CAN[canHan], can_tuoi: CAN[chart.can_nam], hanh_tuoi: HANH_CAN[chart.can_nam] };
  }
  function tieuHan(chart, lunarYear) {
    var canX = (lunarYear + 6) % 10 + 1, chiX = (lunarYear + 8) % 12 + 1, ly = [];
    var c = soCan(canX, chart);
    ly.push(lyCan(c, 'năm', canX, chart));
    var xung = dc(chiX, 6) === chart.chi_nam, pha = PHA[chiX] === chart.chi_nam;
    if (xung && c.qh === 'khac_nhap') ly.push({ ma: 'thien_khac_dia_xung' });
    else if (xung) ly.push({ ma: 'xung' });
    if (pha) ly.push({ ma: 'pha' });
    var na = AS.napAm(chart.can_nam, chart.chi_nam), nx = AS.napAm(canX, chiX), qn = quanHe(nx.hanh, na.hanh);
    if (qn === 'sinh_xuat' || qn === 'khac_nhap') ly.push({ ma: 'nap_am_xau', a: na.ten, b: nx.ten, qh: qn });
    else if (qn === 'sinh_nhap' || qn === 'dong') ly.push({ ma: 'nap_am_tot', a: na.ten, b: nx.ten, qh: qn });
    var tuoi = lunarYear - chart.lunar_year + 1, th = null;
    for (var k in chart.houses) if (chart.houses[k].tieuhan === CHI[chiX]) th = chart.houses[k];
    return { nam: CAN[canX] + ' ' + CHI[chiX], can: canX, chi: chiX, tuoi_mu: tuoi, muc: c.muc, nhan: MUC[c.muc], ly_do: ly,
      cung: th ? th.palace : '', cung_chi: th ? th.chi : '', dai_van: (function () { var h = cungDaiVan(chart, tuoi); return h ? daiVan(chart, h) : null; })() };
  }
  /* Tháng âm `thang` (1–12) của năm âm lunarYear: tháng Giêng luôn ở Dần (tr.135) */
  function thang(chart, lunarYear, t) {
    var canX = (lunarYear + 6) % 10 + 1, canGieng = (canX * 2 + 1) % 10 || 10;
    var can = ((canGieng + t - 2) % 10) + 1, chi = dc(3, t - 1), h = cungChi(chart, chi), c = soCan(can, chart);
    var ly = [lyCan(c, 'tháng', can, chart)], muc = c.muc, st = satTrong(h);
    if (st.nang) { muc -= 1; ly.push({ ma: 'sat_thang', sao: st.sao.join(', ') }); }
    else if (st.sao.length) ly.push({ ma: 'sat_thang_nhe', sao: st.sao.join(', ') });
    else ly.push({ ma: 'thang_khong_sat' });
    muc = clamp(muc);
    return { thang: t, can_chi: CAN[can] + ' ' + CHI[chi], chi: chi, cung: h.palace, muc: muc, nhan: MUC[muc], ly_do: ly,
      sao: h.main.slice(), sat: st.sao };
  }
  function cacThang(chart, lunarYear) { var a = []; for (var t = 1; t <= 12; t++) a.push(thang(chart, lunarYear, t)); return a; }

  /* Câu tổng kết theo cặp mức (đại vận, năm); chưa vào đại vận → xem năm là chính */
  function tongKet(dv, th) { return { ma: dv ? 'tong_' + dv.muc + '_' + th.muc : 'tong_chua_dv' }; }

  /* Cách cục */
  function cachCuc(chart) {
    var out = [], chiTuoi = chart.chi_nam;
    var hm = cungChi(chart, chart.menh), ht = cungChi(chart, chart.than);
    var vm = nhomVong(hm.id, chiTuoi), vt = nhomVong(ht.id, chiTuoi);
    out.push({ ma: 'vong_menh_' + vm.ma, nhom: vm.ten });
    if (ht.id !== hm.id && vt.ma !== vm.ma) out.push({ ma: 'vong_than_' + vt.ma, nhom: vt.ten });
    [hm, ht].forEach(function (h, i) {
      if (i === 1 && h.id === hm.id) return;
      if ((h.chi === 'Thìn' || h.chi === 'Tuất') && h.stars.some(function (s) { return s.name === 'Đà La'; }))
        out.push({ ma: 'la_vong', noi: i ? 'Thân' : 'Mệnh', chi: h.chi, nhom_a: nhomSao(h) === 'A' });
    });
    var HOA3 = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'];
    var hoaO = function (h) { return h.stars.map(ten).filter(function (s) { return HOA3.indexOf(s) >= 0; }); };
    var dem = function (list) { var s = {}; list.forEach(function (h) { hoaO(h).forEach(function (x) { s[x] = 1; }); }); return Object.keys(s).length === 3 && list.every(function (h) { return hoaO(h).length; }); };
    var phu = cungChi(chart, dc(hm.id, 1)), huynh = cungChi(chart, dc(hm.id, -1));
    if (dem([phu, hm, huynh])) out.push({ ma: 'lien_chau' });
    else if (dem([hm, cungChi(chart, dc(hm.id, 4)), cungChi(chart, dc(hm.id, 8))])) out.push({ ma: 'tam_hoa_menh' });
    return out;
  }

  /* Ghép lời từ kho (data/luan-giai/van-han.json) — xưng anh/chị theo lá số */
  function loi(kho, x, chart) {
    var t = (kho && kho.cau && kho.cau[x.ma]) || '';
    var xh = chart.gender === 'Nữ' ? 'chị' : 'anh';
    return t.replace(/\{(\w+)\}/g, function (_, k) {
      if (k === 'xh') return xh;
      if (k === 'Xh') return xh.charAt(0).toUpperCase() + xh.slice(1);
      return x[k] != null ? x[k] : '';
    });
  }

  var api = { quanHe: quanHe, daiVan: daiVan, cacDaiVan: cacDaiVan, cungDaiVan: cungDaiVan, tieuHan: tieuHan, thang: thang, cacThang: cacThang,
    cachCuc: cachCuc, loi: loi, tongKet: tongKet, nghiaCung: nghiaCung, satTrong: satTrong, MUC: MUC, HANH_CAN: HANH_CAN, nhomVong: nhomVong };
  if (isNode) module.exports = api; else g.VanHan = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

// ===== assets/ban-tin.js =====
/* Bản tin dễ hiểu (tháng / năm / tuần) — dùng chung cho bot Telegram và khối "Tóm tắt dễ hiểu" trên web.
   Câu ngắn, ít thuật ngữ (mẫu người dùng chốt 22/12/2026). Mức và lý do tính bằng assets/van-han.js (Tử Vi Nghiệm Lý);
   ở đây chỉ đổi mã lý do thành câu ngắn cố định, không có lời bình do máy tự viết khi chạy. */
(function (g) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var AL = isNode ? require('./am-lich.js') : g.AmLich;
  var AS = isNode ? require('./an-sao.js') : g.AnSao;
  var SL = isNode ? require('./sao-luu.js') : g.SaoLuu;
  var VH = isNode ? require('./van-han.js') : g.VanHan;
  var CHI = AS.CHI;
  var DAU = ['🔻', '▫️', '🔹'], MUC_HOA = ['KHÓ', 'BÌNH', 'THUẬN'];
  var CUOI = '🔮 Thầy Đạt đã xem (chi phí 500k)';
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var chiGio = function (h) { return CHI[Math.floor((h + 1) / 2) % 12 + 1]; };
  var hoa1 = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  function jd2(jd) { var a = AL.jdToDate(jd); return { d: a[0], m: a[1], y: a[2] }; }
  function fmtD(o) { return pad(o.d) + '/' + pad(o.m) + '/' + o.y; }
  function fmtAm(l) { return pad(l.d) + '/' + pad(l.m) + (l.leap ? ' nhuận' : ''); }
  var minMuc = function (a) { return Math.min.apply(null, a.map(function (t) { return t.muc; })); };

  /* mã lý do → [câu đầy đủ, cụm ngắn]; chữ "Năm" đổi thành "Tháng" cho lý do của tháng */
  var NGAN = {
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
  function ngan(x, laThang) {
    var k = x.ma === 'nap_am_xau' ? 'nap_am_xau_' + x.qh : x.ma, v = NGAN[k] || ['', ''];
    var doi = function (s) { return laThang ? s.replace(/^Năm /, 'Tháng ').replace(/^năm /, 'tháng ') : s; };
    return { du: doi(v[0]), ngan: doi(v[1]) };
  }
  var dau = function (x) { return DAU[x.muc]; };
  /* "👤 Hạnh · Nữ · 24/07/2001, 16h (giờ Thân)" — r: {ten, nam, d, m, y, h, mi, am, leap} */
  function nguoi(r) {
    return '👤 ' + r.ten + ' · ' + (r.nam ? 'Nam' : 'Nữ') + ' · ' + pad(r.d) + '/' + pad(r.m) + '/' + r.y + (r.am ? ' âm' + (r.leap ? ' nhuận' : '') : '') + ', ' +
      (r.mi == null ? r.h + 'h (giờ ' + chiGio(r.h) + ')' : pad(r.h) + ':' + pad(r.mi));
  }
  var thangCau = function (t) { return hoa1(t.ly_do.map(function (l) { return ngan(l, true).ngan; }).filter(Boolean).join(', ')) + '.'; };
  function tongThang(dv, th, mt) {
    var n = dv ? ['Nền 10 năm đang khó.', 'Nền 10 năm ở mức bình.', 'Nền 10 năm đang tốt.'][dv.muc] : 'Chưa vào đại vận đầu tiên.';
    if (mt === 0 && th.muc === 0) return n + ' Năm nay và tháng này đều khó: nên thận trọng, giữ tiền, tránh mạo hiểm.';
    if (mt === 2 && th.muc === 2) return n + ' Năm nay và tháng này đều thuận: nên tranh thủ làm việc quan trọng.';
    var y = th.muc === 2 ? (dv && dv.muc === 2 ? 'Năm nay cũng thuận, nên mạnh dạn làm việc lớn' : 'Năm nay thuận, nên tận dụng nhưng đừng quá sức')
      : th.muc === 1 ? 'Năm nay bình, cứ làm đều tay'
      : (dv && dv.muc === 2 ? 'Năm nay khó nên giữ gìn hơn' : 'Năm nay khó, nên thận trọng, tránh mạo hiểm');
    var m = mt == null ? '' : ', ' + ['tháng này nên thận trọng, giữ tiền', 'tháng này cứ giữ nhịp bình thường', 'tháng này thuận, nên tranh thủ'][mt];
    return n + ' ' + y + m + '.';
  }
  var TONG_NAM = {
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
  /* Các tháng âm mà khoảng ngày jdA..jdB đi qua; tháng nhuận: 15 ngày đầu như tháng trước, từ ngày 16 như tháng sau */
  function cacThangHan(chart, jdA, jdB) {
    var ds = [];
    for (var jd = jdA; jd <= jdB; jd++) {
      var o = jd2(jd), h = SL.hanNgay(chart, o.d, o.m, o.y), key = h.am.y + '|' + h.thang_han;
      if (!ds.length || ds[ds.length - 1].key !== key) ds.push({ key: key, from: o, nam: h.am.y, t: h.thang_han });
    }
    return ds.map(function (x) { var t = VH.thang(chart, x.nam, x.t); t.from = x.from; t.namAm = x.nam; return t; });
  }

  /* ---- các khối nội dung: trả mảng dòng (chưa có tiêu đề, người, dòng cuối) ---- */
  function thang(chart, jdA, jdB) {
    var ts = cacThangHan(chart, jdA, jdB), th = VH.tieuHan(chart, ts[0].namAm), dv = th.dai_van, L = [];
    if (dv) {
      L.push(dau(dv) + ' 10 năm này (' + dv.tu + '–' + dv.den + ' tuổi âm): ' + MUC_HOA[dv.muc]);
      dv.ly_do.forEach(function (x) { var c = ngan(x).du; if (c) L.push('• ' + c); });
    } else L.push('▫️ Chưa vào đại vận đầu tiên.');
    L.push('', dau(th) + ' Năm ' + th.nam + ' (' + th.tuoi_mu + ' tuổi âm): ' + MUC_HOA[th.muc]);
    th.ly_do.forEach(function (x) { var c = ngan(x).du; if (c) L.push('• ' + c); });
    ts.forEach(function (t, i) {
      if (t.namAm !== ts[0].namAm && ts[i - 1].namAm !== t.namAm) { var t2 = VH.tieuHan(chart, t.namAm); L.push('', dau(t2) + ' Năm ' + t2.nam + ': ' + MUC_HOA[t2.muc]); }
      L.push('', (ts.length > 1 ? 'Từ ' + pad(t.from.d) + '/' + pad(t.from.m) + ' – ' : '') + dau(t) + ' Tháng ' + t.thang + ': ' + MUC_HOA[t.muc], '• ' + thangCau(t));
    });
    L.push('', '👉 ' + tongThang(dv, th, minMuc(ts)));
    return L;
  }
  function nam(chart, namAm) {
    var th = VH.tieuHan(chart, namAm), dv = th.dai_van, L = [];
    if (dv) { var d0 = ngan(dv.ly_do[0]).ngan; L.push(dau(dv) + ' 10 năm này (' + dv.tu + '–' + dv.den + ' tuổi âm): ' + MUC_HOA[dv.muc] + (d0 ? ' – ' + d0 + '.' : '')); }
    else L.push('▫️ Chưa vào đại vận đầu tiên.');
    var ly = th.ly_do.map(function (x) { return ngan(x).ngan; }).filter(Boolean);
    L.push(dau(th) + ' Năm nay (' + th.tuoi_mu + ' tuổi âm): ' + MUC_HOA[th.muc] + (ly.length ? ' – ' + ly.join(', ') + '.' : ''), '');
    var ts = VH.cacThang(chart, namAm), so = function (a) { return a.map(function (t) { return t.thang; }).join(', '); };
    var thuan = ts.filter(function (t) { return t.muc === 2; }), kho = ts.filter(function (t) { return t.muc === 0; });
    if (thuan.length) L.push(DAU[2] + ' Tháng thuận: ' + so(thuan));
    if (kho.length) L.push(DAU[0] + ' Tháng khó: ' + so(kho));
    if (thuan.length + kho.length < 12) L.push(DAU[1] + ' ' + (thuan.length + kho.length ? 'Các tháng còn lại' : 'Cả 12 tháng') + ': bình');
    if (kho.length) { // lý do tháng khó, gom các tháng cùng lý do
      var nhom = [];
      kho.forEach(function (t) {
        var can = t.ly_do[0], canXau = can.ma === 'can_sinh_xuat' || can.ma === 'can_khac_nhap', sat = t.ly_do.some(function (l) { return l.ma === 'sat_thang'; });
        var lyDo = [canXau ? (can.ma === 'can_khac_nhap' ? 'tháng khắc tuổi' : 'dễ hao tiền') : '', sat ? 'có sao xấu' : ''].filter(Boolean).join(', ');
        var gr = nhom.filter(function (x) { return x.ly === lyDo; })[0];
        if (gr) gr.t.push(t.thang); else nhom.push({ ly: lyDo, t: [t.thang] });
      });
      L.push('', 'Lý do tháng khó:');
      nhom.forEach(function (gr) { L.push('• Tháng ' + gr.t.join(', ') + ': ' + gr.ly); });
    }
    var cuoi = [kho.length ? 'các tháng khó nên thận trọng, giữ tiền' : '', thuan.length ? 'tháng ' + so(thuan) + ' là lúc nên làm việc quan trọng' : ''].filter(Boolean);
    L.push('', '👉 ' + (dv ? TONG_NAM[dv.muc + '_' + th.muc] : 'Chưa vào đại vận đầu tiên nên xem năm là chính.') + (cuoi.length ? ' ' + hoa1(cuoi.join('; ')) + '.' : ''));
    return L;
  }
  function tuan(chart, jdA, jdB) {
    var ts = cacThangHan(chart, jdA, jdB), th = VH.tieuHan(chart, ts[0].namAm), dv = th.dai_van;
    var mt = ts.map(function (t) { return dau(t) + ' Tháng: ' + t.nhan; }).join(' → '), m = minMuc(ts);
    return [(dv ? dau(dv) + ' 10 năm: ' + dv.nhan + ' · ' : '') + dau(th) + ' Năm: ' + th.nhan + ' · ' + mt,
      '👉 ' + ['Tuần này nên thận trọng, giữ tiền.', 'Tuần này bình thường, giữ nhịp' + (th.muc === 0 ? ', tránh chi tiêu lớn' : '') + '.', 'Tuần này thuận, nên tranh thủ việc quan trọng.'][m]];
  }

  /* ---- khoảng ngày + tiêu đề ---- */
  function homNay(t) { // ngày giờ Việt Nam
    var v = new Date((t ? new Date(t) : new Date()).getTime() + 7 * 3600e3);
    return { d: v.getUTCDate(), m: v.getUTCMonth() + 1, y: v.getUTCFullYear(), wd: v.getUTCDay(), jd: AL.jdFromDate(v.getUTCDate(), v.getUTCMonth() + 1, v.getUTCFullYear()) };
  }
  function tuanNay(now) { var back = (now.wd + 6) % 7; return [now.jd - back, now.jd - back + 6]; }
  function tuanTiep(now) { var t = ((8 - now.wd) % 7) || 7; return [now.jd + t, now.jd + t + 6]; }
  function thangAmChua(jd) { var o = jd2(jd), r = AL.lunarMonthRange(o.d, o.m, o.y, 7); return [r.startJd, r.endJd]; }
  function namAm(now) { return AL.solar2lunar(now.d, now.m, now.y, 7).y; }
  function tieuDe(kieu, a, b) {
    if (kieu === 'nam') { // a = năm âm
      var s1 = AL.lunar2solar(1, 1, a, 0, 7), s2 = AL.lunar2solar(1, 1, a + 1, 0, 7), e = jd2(AL.jdFromDate(s2.d, s2.m, s2.y) - 1);
      return '🎆 NĂM ' + AS.CAN[(a + 6) % 10 + 1].toUpperCase() + ' ' + CHI[(a + 8) % 12 + 1].toUpperCase() + ' ' + a + '\n' + fmtD(s1) + ' – ' + fmtD(e);
    }
    var oa = jd2(a), ob = jd2(b);
    if (kieu === 'tuan') {
      var la = AL.solar2lunar(oa.d, oa.m, oa.y), lb = AL.solar2lunar(ob.d, ob.m, ob.y);
      return '📅 TUẦN ' + pad(oa.d) + '/' + pad(oa.m) + ' – ' + fmtD(ob) + ' (' + fmtAm(la) + ' – ' + fmtAm(lb) + ' âm)';
    }
    var l = AL.solar2lunar(oa.d, oa.m, oa.y), can = AS.CAN[(l.y + 6) % 10 + 1], chi = CHI[(l.y + 8) % 12 + 1];
    var s = '🌙 THÁNG ' + l.m + (l.leap ? ' NHUẬN' : '') + ' ÂM LỊCH · năm ' + can + ' ' + chi + '\n' + fmtD(oa) + ' – ' + fmtD(ob);
    if (l.leap) s += '\n(Tháng nhuận: 15 ngày đầu tính như tháng ' + l.m + ', từ ngày 16 như tháng ' + (l.m % 12 + 1) + ')';
    return s;
  }

  var api = { thang: thang, nam: nam, tuan: tuan, nguoi: nguoi, tieuDe: tieuDe, homNay: homNay, tuanNay: tuanNay, tuanTiep: tuanTiep,
    thangAmChua: thangAmChua, namAm: namAm, CUOI: CUOI, DAU: DAU, NGAN: NGAN };
  if (isNode) module.exports = api; else g.BanTin = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

// ===== data/luan-giai/van-han.json (kho câu vận hạn) =====
(typeof globalThis !== 'undefined' ? globalThis : this).KHO_VAN_HAN = {"phien_ban":"2026-12-22","nguon":"Theo Tử Vi Nghiệm Lý Toàn Thư (Thiên Lương). Chỉ là tham khảo, không phải dự báo chắc chắn.","muc":{"Thuận":"Thuận","Bình":"Bình","Khó":"Khó"},"cau":{"thien_thoi_dong":"Đại vận đi vào nhóm tam hợp của tuổi ({vong}), sách gọi là được thiên thời: đây là giai đoạn dễ thành công nhất.","thien_thoi_sinh_nhap":"Hành của đại vận sinh cho hành của tuổi (nhóm {vong}): thuận lợi đến dễ nhưng hay hụt hẫng, {xh} nên thận trọng, tránh mở rộng quá sức.","thien_thoi_sinh_xuat":"Hành của tuổi sinh cho hành của đại vận (nhóm {vong}): công sức {xh} bỏ ra người khác hưởng nhiều, bản thân được ít hơn.","thien_thoi_khac_xuat":"Hành của tuổi khắc hành của đại vận (nhóm {vong}): {xh} phải tự gắng sức mới được việc.","thien_thoi_khac_nhap":"Hành của đại vận khắc hành của tuổi (nhóm {vong}): thế yếu, khó tranh đua, {xh} nên giữ gìn hơn là mạo hiểm.","co_ma":"Cung đại vận có Thiên Mã nên sự gắng sức dễ có kết quả.","nhan_hoa":"Chính tinh cung đại vận ({sao}) cùng nhóm với chính tinh cung Mệnh, sách gọi là được nhân hòa: dễ được lòng người, có người giúp.","khac_nhom":"Chính tinh cung đại vận ({sao}) khác nhóm với cung Mệnh nên {xh} cần mềm mỏng trong quan hệ.","sat":"Cung đại vận có {sao} nên vất vả hơn, cần đề phòng hao tổn.","dia_loi":"Hành của cung ({hanh}) hợp với bản mệnh ({menh}) nên chỗ đứng của {xh} khá yên ổn.","can_sinh_nhap":"Can {kh} {can_han} ({hanh_han}) sinh cho can tuổi {can_tuoi} ({hanh_tuoi}): thuận, dễ được giúp.","can_khac_xuat":"Can tuổi {can_tuoi} ({hanh_tuoi}) khắc can {kh} {can_han} ({hanh_han}): {xh} phải chủ động, cố gắng thì được.","can_dong":"Can {kh} {can_han} cùng hành {hanh_han} với can tuổi {can_tuoi}: bình.","can_sinh_xuat":"Can tuổi {can_tuoi} ({hanh_tuoi}) sinh cho can {kh} {can_han} ({hanh_han}): dễ hao tiền, tốn sức, {xh} nên giữ gìn.","can_khac_nhap":"Can {kh} {can_han} ({hanh_han}) khắc can tuổi {can_tuoi} ({hanh_tuoi}): nhiều trở ngại, {xh} nên thận trọng.","xung":"Chi năm xung với chi tuổi: dễ có thay đổi, va chạm.","thien_khac_dia_xung":"Can năm khắc can tuổi lại xung chi tuổi (thiên khắc địa xung): năm cần đặc biệt thận trọng.","pha":"Chi năm phá chi tuổi: dễ hao hụt, việc dở dang.","nap_am_xau":"Nạp âm của năm ({b}) không lợi cho nạp âm tuổi ({a}).","nap_am_tot":"Nạp âm của năm ({b}) hỗ trợ nạp âm tuổi ({a}).","tieu_han_phu":"Tiểu hạn chỉ làm tăng giảm phần nhỏ; đại vận mới quyết phần chính.","vong_menh_thai_tue":"Mệnh nằm trong nhóm {nhom} của tuổi: sách xem đây là chỗ đứng vững nhất, người có trách nhiệm, có tư cách; sao tốt xấu chỉ là lớp áo ngoài.","vong_menh_thien_khong":"Mệnh nằm trong nhóm {nhom}: {xh} khôn ngoan, nhìn xa, biết lùi khi cần; thành công thường đến sau thất bại.","vong_menh_tue_pha":"Mệnh nằm trong nhóm {nhom}: {xh} dễ có tâm trạng bất mãn, khó toại ý; nên giữ chính đạo để cái tốt của sao được trọn.","vong_menh_long_duc":"Mệnh nằm trong nhóm {nhom}: thế dễ chịu thua thiệt, {xh} hợp lấy đức độ, nhẫn nhịn làm chỗ dựa.","vong_than_thai_tue":"Thân nằm trong nhóm {nhom}: về sau {xh} có chỗ đứng vững, giữ được lý tưởng của mình.","vong_than_thien_khong":"Thân nằm trong nhóm {nhom}: về sau {xh} khôn ngoan, biết tránh tranh giành để giữ mình.","vong_than_tue_pha":"Thân nằm trong nhóm {nhom}: về sau {xh} dễ thấy bị gò ép, không được thi thố như ý.","vong_than_long_duc":"Thân nằm trong nhóm {nhom}: về sau {xh} thiên về sống đạo đức, nhẫn nhịn.","la_vong":"{noi} ở {chi} có Đà La (Thiên La Địa Võng): dễ bị gò bó, khó vùng vẫy; nhóm sao Tử Phủ Sát Phá Tham ngại thế này hơn nhóm Cơ Nguyệt Đồng Lương.","lien_chau":"Hóa Khoa, Hóa Quyền, Hóa Lộc nằm liền ở Phụ Mẫu, Mệnh, Huynh Đệ (Tam Hóa liên châu): được nhờ nền nếp gia đình, rất đẹp.","tam_hoa_menh":"Hóa Khoa, Hóa Quyền, Hóa Lộc hội đủ ở Mệnh, Tài Bạch, Quan Lộc: {xh} tự tạo dựng được thành quả cho mình.","sat_thang":"Cung tháng có {sao} nên vất vả hơn, cần đề phòng hao tổn.","sat_thang_nhe":"Cung tháng có {sao}, {xh} nên cẩn thận hơn một chút.","thang_khong_sat":"Cung tháng không có sao xấu đáng ngại.","tong_2_2":"Tổng kết: đại vận thuận lại gặp năm thuận, là lúc {xh} nên mạnh dạn làm việc lớn.","tong_2_1":"Tổng kết: đại vận thuận là nền chính; năm bình nên {xh} cứ theo đà mà làm.","tong_2_0":"Tổng kết: đại vận thuận là nền chính; năm khó nên giữ gìn thêm, nhưng không đảo ngược xu hướng tốt.","tong_1_2":"Tổng kết: đại vận bình, năm thuận giúp mọi việc dễ hơn; {xh} nên tận dụng nhưng đừng quá sức.","tong_1_1":"Tổng kết: đại vận và năm đều bình, {xh} nên làm đều tay, giữ những gì đang có.","tong_1_0":"Tổng kết: đại vận bình, năm khó nên {xh} thận trọng, tránh mạo hiểm.","tong_0_2":"Tổng kết: đại vận khó là nền chính; năm thuận chỉ đỡ phần nhỏ, {xh} nên dùng lúc này để củng cố.","tong_0_1":"Tổng kết: đại vận khó là nền chính; {xh} nên giữ gìn, chờ thời.","tong_0_0":"Tổng kết: đại vận và năm đều khó, {xh} nên đặc biệt thận trọng, tránh mở rộng hay mạo hiểm.","tong_chua_dv":"Tổng kết: chưa vào đại vận đầu tiên nên xem năm là chính."}};
// ===== bot-gas/src/bot-src.js =====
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
const AL = GOC.AmLich, AS = GOC.AnSao, SL = GOC.SaoLuu, LG = GOC.LuanGiai, VH = GOC.VanHan, KVH = GOC.KHO_VAN_HAN, BT = GOC.BanTin;
const CHI = AS.CHI;
const WEB_MAC_DINH = 'https://nemonguyend.github.io/tu_vi/';
const pad = n => (n < 10 ? '0' : '') + n;
const CUOI = GOC.BanTin.CUOI;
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
const khoaTen = s => bo(s).replace(/\s+/g, ' ');
const cuaToi = (ds, chat, uid) => ds.filter(r => r.chat_id === chat && r.user_id === uid);
/* Nội dung bản tin (tháng / năm / tuần) do assets/ban-tin.js ghép — dùng chung với web */
function khoiNguoi(r, kieu, jdA, jdB) {
  const chart = AS.lapLaSo(inpOf(r));
  if (kieu === 'tuan') return [`👤 ${r.ten}`].concat(BT.tuan(chart, jdA, jdB)).join('\n');
  return [BT.nguoi(r), ''].concat(BT.thang(chart, jdA, jdB)).join('\n');
}
function khoiNam(r, namAm) { return [BT.nguoi(r), ''].concat(BT.nam(AS.lapLaSo(inpOf(r)), namAm)).join('\n'); }
const namAmHomNay = now => BT.namAm(now);
const tuanTiep = now => BT.tuanTiep(now);
const tuanNay = now => BT.tuanNay(now);
const thangAmChua = jd => BT.thangAmChua(jd);
const tieuDe = (kieu, a, b) => BT.tieuDe(kieu, a, b);
function banTinMot(r, kieu, a, b, chiTiet, coTieuDe) {
  let body;
  try { body = kieu === 'nam' ? khoiNam(r, a) : khoiNguoi(r, kieu, a, b); } catch (e) { body = `👤 ${moTa(r)}\nLỗi lập lá số: ${e.message}`; }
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
    try { sua(env, chat, mid, `👤 Đã chọn: ${r.ten}`); } catch (e) { } // bỏ nút chọn để không bấm lại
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
