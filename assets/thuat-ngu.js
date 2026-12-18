/* Giải thích ngắn các thuật ngữ Tử Vi cho người mới (chạm vào chữ gạch chấm để xem).
   Nội dung là cách hiểu phổ thông, chỉ để tham khảo văn hóa. */
(function (g) {
  'use strict';
  var CUNG = {
    'Mệnh': 'bản thân, tính cách', 'Phụ Mẫu': 'cha mẹ', 'Phúc Đức': 'phúc phần, đời sống tinh thần', 'Điền Trạch': 'nhà cửa, đất đai',
    'Quan Lộc': 'công việc, sự nghiệp', 'Nô Bộc': 'bạn bè, đồng nghiệp, cấp dưới', 'Thiên Di': 'đi xa, ra ngoài xã hội', 'Tật Ách': 'sức khỏe',
    'Tài Bạch': 'tiền bạc', 'Tử Tức': 'con cái', 'Phu Thê': 'vợ chồng, hôn nhân', 'Huynh Đệ': 'anh chị em'
  };
  var TU = {
    // khái niệm
    'tam phương tứ chính': 'Cung đang xét, cung đối diện và 2 cung tam hợp. Sao ở 4 cung này đều ảnh hưởng tới cung đang xét.',
    'tam phương': 'Gồm cung đang xét, cung đối diện và 2 cung tam hợp; sao ở các cung này có ảnh hưởng trực tiếp.',
    'tam hợp': 'Hai cung cách cung đang xét 4 ô về mỗi phía; ba cung này hỗ trợ nhau.',
    'đồng cung': 'Hai sao cùng nằm trong một cung.',
    'xung chiếu': 'Sao ở cung đối diện chiếu sang.',
    'cung đối diện': 'Cung nằm đối xứng qua tâm lá số; cũng ảnh hưởng tới cung đang xét.',
    'mượn sao cung đối diện': 'Cung không có chính tinh thì lấy các sao ở cung đối diện để luận.',
    'vô chính diệu': 'Cung không có chính tinh (14 sao chính) nào.',
    'chính tinh': '14 sao chính quyết định tính chất của cung: Tử Vi, Thiên Cơ, Thái Dương, Vũ Khúc, Thiên Đồng, Liêm Trinh, Thiên Phủ, Thái Âm, Tham Lang, Cự Môn, Thiên Tướng, Thiên Lương, Thất Sát, Phá Quân.',
    'phụ tinh': 'Các sao phụ, làm tăng hoặc giảm cái tốt xấu của chính tinh.',
    'cát tinh': 'Sao tốt, giúp mọi việc thuận lợi hơn (như Tả Phù, Hữu Bật, Văn Xương, Văn Khúc, Thiên Khôi, Thiên Việt, Lộc Tồn).',
    'sát tinh': 'Sao xấu, gây trở ngại, hao tổn (như Kình Dương, Đà La, Hỏa Tinh, Linh Tinh, Địa Không, Địa Kiếp).',
    'thế sáng': 'Sao đứng ở vị trí hợp với nó (miếu, vượng, đắc) nên phát huy cái tốt.',
    'thế tối': 'Sao đứng ở vị trí không hợp (hãm địa) nên cái tốt giảm, cái xấu tăng.',
    'miếu': 'Vị trí sao mạnh nhất.', 'vượng': 'Vị trí sao mạnh.', 'đắc địa': 'Vị trí sao khá tốt.', 'bình hòa': 'Vị trí sao trung bình.', 'hãm địa': 'Vị trí sao yếu, dễ thành xấu.',
    'Tuần': 'Một vòng "chặn" đặt giữa 2 cung, làm giảm sức của sao trong 2 cung đó (cả tốt lẫn xấu).',
    'Triệt': 'Một vòng "cắt" đặt giữa 2 cung, làm sao trong 2 cung đó khó phát huy, mạnh hơn Tuần.',
    'cách tài quan': 'Thế lá số có cả tiền tài lẫn chức phận.',
    'quý cách': 'Thế lá số tốt, dễ được người trọng, có địa vị.',
    'đại hạn': 'Vận 10 năm; số ở góc ô là tuổi bắt đầu vận đó.',
    'tiểu hạn': 'Vận của từng năm.',
    'nguyệt hạn': 'Vận của từng tháng. Theo Tử Vi Nghiệm Lý, tháng Giêng luôn ở cung Dần.',
    'đại vận': 'Cũng gọi là đại hạn: vận 10 năm, quyết phần chính của tốt xấu trong giai đoạn đó.',
    'thiên thời': 'Thế của đại vận so với tuổi: vào nhóm tam hợp của tuổi (Thái Tuế) là được thời.',
    'nhân hòa': 'Chính tinh cung hạn cùng nhóm với chính tinh cung Mệnh (Tử Phủ Vũ Tướng Sát Phá Liêm Tham, hoặc Cơ Nguyệt Đồng Lương Cự Nhật) thì được lòng người.',
    'địa lợi': 'Hành của cung hạn hợp với bản mệnh thì chỗ đứng yên ổn; yếu tố nhẹ nhất.',
    'nạp âm': 'Hành riêng của từng năm can chi (ví dụ Giáp Tý là Hải Trung Kim).',
    'sinh nhập': 'Bên kia sinh cho mình (mình được nuôi).',
    'sinh xuất': 'Mình sinh cho bên kia (mình hao sức).',
    'khắc nhập': 'Bên kia khắc mình (mình bị chế).',
    'khắc xuất': 'Mình khắc bên kia (mình phải tranh đấu).',
    'Thiên La Địa Võng': 'Cung Thìn (Thiên La) và Tuất (Địa Võng) khi có Đà La: như lưới, dễ bị gò bó.',
    'Tam Hóa liên châu': 'Hóa Khoa, Quyền, Lộc nằm liền ở Phụ Mẫu, Mệnh, Huynh Đệ.',
    'Thái Tuế': 'Sao đứng ở cung mang tên năm sinh; nhóm tam hợp của nó là chỗ đứng chính của tuổi.',
    'Thân cư': 'Cung Thân nằm ở cung này: nửa sau cuộc đời chịu ảnh hưởng nhiều của cung đó.',
    'hình khắc': 'Dễ xung khắc, bất hòa, hoặc chia lìa.',
    'Cục': 'Ngũ hành của lá số (Thủy, Mộc, Kim, Thổ, Hỏa), dùng để tính đại hạn.',
    'Tứ Hóa': 'Bốn sao Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ theo năm sinh.',
    // chính tinh
    'Tử Vi': 'Sao vua: uy quyền, đứng đầu, được người nể.',
    'Thiên Cơ': 'Sao mưu trí: thông minh, khéo léo, hay thay đổi.',
    'Thái Dương': 'Mặt trời: rộng rãi, quang minh, chủ về danh tiếng, người cha, người chồng.',
    'Vũ Khúc': 'Sao tài: cứng rắn, quyết đoán, giỏi tiền bạc.',
    'Thiên Đồng': 'Sao phúc: hiền hòa, dễ chịu, thích hưởng thụ.',
    'Liêm Trinh': 'Sao tính cứng, nóng; mạnh về quyền hành, dễ thị phi.',
    'Thiên Phủ': 'Sao kho: ổn định, giữ của, ôn hòa.',
    'Thái Âm': 'Mặt trăng: dịu dàng, tinh tế, chủ về tiền bạc, nhà cửa, người mẹ, người vợ.',
    'Tham Lang': 'Sao ham muốn: nhiều tham vọng, giao thiệp rộng, ham vui.',
    'Cự Môn': 'Sao ăn nói: lý lẽ, tranh luận, dễ thị phi.',
    'Thiên Tướng': 'Sao giúp đỡ: chững chạc, phúc hậu, hay giúp người.',
    'Thiên Lương': 'Sao che chở: nhân hậu, có thọ, giải được tai ách.',
    'Thất Sát': 'Sao tướng: mạnh mẽ, quyết liệt, nóng vội.',
    'Phá Quân': 'Sao phá cũ lập mới: thích thay đổi, dám làm, khó ổn định.',
    // phụ tinh hay gặp
    'Tả Phù': 'Sao tốt: có người giúp đỡ, phò trợ.', 'Hữu Bật': 'Sao tốt: có người giúp đỡ, phò trợ.',
    'Văn Xương': 'Sao học hành, chữ nghĩa, thi cử.', 'Văn Khúc': 'Sao học hành, văn nghệ, ăn nói.',
    'Thiên Khôi': 'Sao quý nhân (cùng Thiên Việt): được người giúp, có địa vị.', 'Thiên Việt': 'Sao quý nhân (cùng Thiên Khôi): được người giúp, có địa vị.',
    'Lộc Tồn': 'Sao tiền của, giữ của.', 'Thiên Mã': 'Sao di chuyển, đi lại, thay đổi.',
    'Kình Dương': 'Sát tinh: nóng nảy, va chạm, dễ thương tích.', 'Đà La': 'Sát tinh: trì trệ, dây dưa, ngầm ngấm.',
    'Hỏa Tinh': 'Sát tinh: nóng vội, bột phát.', 'Linh Tinh': 'Sát tinh: bất ngờ, gan dạ, dễ gặp chuyện thình lình.',
    'Địa Không': 'Sát tinh: hư hao, mất mát, mọi việc dễ thành không.', 'Địa Kiếp': 'Sát tinh: hao tán, lận đận.',
    'Hóa Lộc': 'Tài lộc, may mắn về tiền.', 'Hóa Quyền': 'Quyền hành, uy thế.', 'Hóa Khoa': 'Danh tiếng, học vấn, thi cử.', 'Hóa Kỵ': 'Trở ngại, thị phi, điều không thuận.',
    'Đại Hao': 'Sao hao tốn tiền của.', 'Tiểu Hao': 'Sao hao tốn nhỏ.', 'Thiên Hình': 'Sao hình phạt, dao kéo, kỷ luật.',
    'Kiếp Sát': 'Sao tai nạn, mất mát bất ngờ.', 'Thiên Không': 'Sao hư không, mất mát.', 'Phục Binh': 'Sao bị ngầm hại, tiểu nhân.'
  };
  // tên cung: kèm nghĩa đời thường
  Object.keys(CUNG).forEach(function (k) { if (!TU['cung ' + k]) TU['cung ' + k] = 'Cung ' + k + ': nói về ' + CUNG[k] + '.'; });
  var keys = Object.keys(TU).sort(function (a, b) { return b.length - a.length; });
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var re = null;
  try { re = new RegExp('(^|[^\\p{L}])(' + keys.map(esc).join('|') + ')(?![\\p{L}])', 'gu'); } catch (e) { re = null; }
  /* Gắn thẻ thuật ngữ vào đoạn chữ đã escape HTML; mỗi thuật ngữ chỉ gắn lần đầu trong đoạn */
  function gan(html) {
    if (!re) return html;
    var da = {};
    return html.replace(re, function (all, truoc, tu) {
      if (da[tu]) return all;
      da[tu] = 1;
      return truoc + '<span class="gl" tabindex="0" role="button" data-gl="' + tu + '">' + tu + '</span>';
    });
  }
  g.ThuatNgu = { TU: TU, CUNG: CUNG, gan: gan, nghia: function (k) { return TU[k] || TU[k.toLowerCase()] || ''; } };
})(typeof globalThis !== 'undefined' ? globalThis : this);
