/**
 * Nhận lời nhắn từ trang Đặt hàng của website Khăn bông Lý Vinh.
 * Chạy trong tài khoản Google của chủ website: ghi vào Google Sheet trong Drive
 * và gửi email báo về Gmail. Không qua dịch vụ trung gian nào.
 *
 * CÀI ĐẶT (một lần):
 *  1. Vào script.google.com → Dự án mới, dán toàn bộ tệp này vào Code.gs, lưu.
 *  2. Chọn hàm caiDat ở thanh trên → Chạy → cấp quyền.
 *     Hàm này tạo Google Sheet "Lời nhắn website Lý Vinh", tạo mã bí mật,
 *     và đặt lịch tự xoá lời nhắn quá 12 tháng. Mã bí mật hiện trong Nhật ký thực thi.
 *  3. Triển khai → Triển khai mới → Loại: Ứng dụng web
 *       Thực thi với tư cách: Tôi
 *       Người có quyền truy cập: Bất kỳ ai
 *     → Triển khai, chép địa chỉ kết thúc bằng /exec.
 *  4. Dán địa chỉ /exec (GAS_URL) và mã bí mật (GAS_TOKEN) vào Secrets của Cloudflare.
 *
 * "Bất kỳ ai" chỉ có nghĩa là gọi được địa chỉ này; mọi yêu cầu không kèm đúng
 * mã bí mật đều bị từ chối, và chỉ máy chủ Cloudflare của website biết mã đó.
 */

var NGUOI_NHAN = 'hoangminh040905@gmail.com';
var TEN_BANG = 'Lời nhắn website Lý Vinh';
var GIU_LAI_NGAY = 365;
var TOI_DA_EMAIL_MOT_NGAY = 60;   // quá số này vẫn lưu vào Sheet, chỉ thôi gửi email
var LOI_DONG_Y = 'Tôi đồng ý để Công ty TNHH Dệt May Lý Vinh dùng họ tên, số điện thoại, email và nội dung trên để liên hệ lại và tư vấn cho tôi.';
var COT = ['Thời gian', 'Họ và tên', 'Điện thoại / Zalo', 'Email', 'Cần', 'Nội dung', 'Đồng ý', 'Phiên bản lời đồng ý', 'Đã liên hệ'];

function caiDat() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (!id) {
    var ss = SpreadsheetApp.create(TEN_BANG);
    var sh = ss.getSheets()[0];
    sh.setName('Lời nhắn');
    sh.appendRow(COT);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COT.length).setFontWeight('bold');
    props.setProperty('SHEET_ID', ss.getId());
    id = ss.getId();
  }
  var token = props.getProperty('TOKEN');
  if (!token) {
    token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    props.setProperty('TOKEN', token);
  }
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'xoaLoiNhanCu') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('xoaLoiNhanCu').timeBased().everyDays(1).atHour(3).create();
  // gửi thử một email để Google hỏi quyền gửi thư ngay lúc cài đặt
  MailApp.sendEmail(NGUOI_NHAN, 'Đã cài đặt nhận lời nhắn website Lý Vinh',
    'Bảng lưu lời nhắn: https://docs.google.com/spreadsheets/d/' + id + '\n\nMã bí mật (GAS_TOKEN) xem trong Nhật ký thực thi của Apps Script, không gửi qua email.');
  Logger.log('Bảng: https://docs.google.com/spreadsheets/d/' + id);
  Logger.log('GAS_TOKEN: ' + token);
}

function traLoi_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// chặn công thức độc hại khi mở bằng Sheets/Excel
function an_(v) {
  v = String(v || '');
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}

function doPost(e) {
  var props = PropertiesService.getScriptProperties();
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return traLoi_({ ok: false }); }
  if (!d || d.token !== props.getProperty('TOKEN')) return traLoi_({ ok: false });
  if (!d.consent) return traLoi_({ ok: false });

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = SpreadsheetApp.openById(props.getProperty('SHEET_ID')).getSheetByName('Lời nhắn');
    sh.appendRow([new Date(), an_(d.name), an_(d.phone), an_(d.email), an_(d.topic), an_(d.message),
                  LOI_DONG_Y, an_(d.consent_version), '']);
  } finally {
    lock.releaseLock();
  }

  if (MailApp.getRemainingDailyQuota() > 100 - TOI_DA_EMAIL_MOT_NGAY) {
    var noiDung = [
      'Họ và tên: ' + d.name,
      'Điện thoại / Zalo: ' + d.phone,
      'Email: ' + (d.email || '(không có)'),
      'Cần: ' + d.topic,
      '',
      d.message,
      '',
      '---',
      'Xem tất cả lời nhắn: https://docs.google.com/spreadsheets/d/' + props.getProperty('SHEET_ID')
    ].join('\n');
    var opt = { name: 'Website Khăn bông Lý Vinh' };
    if (d.email) opt.replyTo = d.email;
    MailApp.sendEmail(NGUOI_NHAN, 'Lời nhắn mới: ' + d.name + ' – ' + d.topic, noiDung, opt);
  }
  return traLoi_({ ok: true });
}

// chạy tự động mỗi ngày: xoá lời nhắn quá 12 tháng
function xoaLoiNhanCu() {
  var props = PropertiesService.getScriptProperties();
  var sh = SpreadsheetApp.openById(props.getProperty('SHEET_ID')).getSheetByName('Lời nhắn');
  var han = new Date(Date.now() - GIU_LAI_NGAY * 864e5);
  var vals = sh.getDataRange().getValues();
  for (var i = vals.length - 1; i >= 1; i--) {
    if (vals[i][0] instanceof Date && vals[i][0] < han) sh.deleteRow(i + 1);
  }
}
