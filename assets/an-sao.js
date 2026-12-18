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
