<?php
/* Nhận lời nhắn từ trang Liên hệ và yêu cầu báo giá từ trang Doanh nghiệp.
   Địa chỉ: https://api.lyvinh.vn/loi-nhan.php  (POST, JSON)
   Trả về JSON: {"ok":true} hoặc {"ok":false,"error":"...","fields":{...}} */
declare(strict_types=1);

// Đường dẫn tới thư mục lyvinh-app/ (đặt ngoài thư mục web). Sửa nếu hosting xếp khác.
const LV_APP = __DIR__ . '/../lyvinh-app';
require LV_APP . '/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function reply(int $code, array $data): void
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// --- CORS: chỉ trang web của Lý Vinh được gửi tới đây
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = in_array($origin, (array) cfg('allowed_origins'), true);
if ($allowed) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    if ($allowed) {
        header('Access-Control-Allow-Methods: POST');
        header('Access-Control-Allow-Headers: Content-Type');
        header('Access-Control-Max-Age: 86400');
    }
    http_response_code($allowed ? 204 : 403);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(405, ['ok' => false, 'error' => 'method']);
if (!$allowed) reply(403, ['ok' => false, 'error' => 'origin']);

// --- Đọc dữ liệu (giới hạn 16 KB)
$raw = file_get_contents('php://input', false, null, 0, 16384);
$in = json_decode((string) $raw, true);
if (!is_array($in)) reply(400, ['ok' => false, 'error' => 'format']);

// Bẫy máy gửi thư rác: ô ẩn người thật không thấy, hoặc điền xong nhanh bất thường.
// Giả vờ nhận để máy không thử cách khác, nhưng không lưu gì.
if (!empty($in['website']) || !empty($in['botcheck'])) reply(200, ['ok' => true]);
if ((int) ($in['elapsed_ms'] ?? 0) < (int) cfg('min_fill_ms')) reply(200, ['ok' => true]);

$name    = clean_text($in['name'] ?? '', 120);
$phone   = clean_text($in['phone'] ?? '', 40);
$email   = clean_text($in['email'] ?? '', 160);
$topic   = clean_text($in['topic'] ?? '', 80);
$message = clean_text($in['message'] ?? '', 3000, true);
$consent = ($in['consent'] ?? false) === true;
$version = clean_text($in['consent_version'] ?? '', 40);
$page    = clean_text($in['page'] ?? '', 200);

$errors = [];
if (mb_strlen($name) < 2) $errors['name'] = 'Thiếu họ tên';
if (preg_match_all('/\d/', $phone) < 9 || preg_match('/[^0-9 +().\-]/', $phone)) $errors['phone'] = 'Số điện thoại chưa đúng';
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Email chưa đúng';
if (!in_array($topic, (array) cfg('topics'), true)) $topic = 'Việc khác';
if (mb_strlen($message) < 5) $errors['message'] = 'Thiếu nội dung';
$versions = (array) cfg('consent_versions');
if (!$consent || !isset($versions[$version])) $errors['consent'] = 'Chưa có sự đồng ý';
if ($errors) reply(422, ['ok' => false, 'error' => 'invalid', 'fields' => $errors]);

try {
    $ipHash = ip_hash();

    // --- Chống gửi dồn dập
    $st = db()->prepare('SELECT COUNT(*) FROM loi_nhan WHERE ip_hash = ? AND created_at > ?');
    $st->execute([$ipHash, now_utc(-3600)]);
    if ((int) $st->fetchColumn() >= (int) cfg('max_per_ip_hour')) reply(429, ['ok' => false, 'error' => 'rate']);
    $st = db()->prepare('SELECT COUNT(*) FROM loi_nhan WHERE created_at > ?');
    $st->execute([now_utc(-86400)]);
    if ((int) $st->fetchColumn() >= (int) cfg('max_per_day')) reply(503, ['ok' => false, 'error' => 'busy']);

    purge_expired();

    // --- Lưu, kèm bằng chứng đồng ý: thời điểm (máy chủ) và câu chữ theo phiên bản (không lấy từ trình duyệt)
    $now = now_utc();
    db()->prepare(
        'INSERT INTO loi_nhan (created_at, name, phone, email, topic, message,
                               consent_version, consent_text, consent_at, source_page, ip_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([$now, $name, $phone, $email === '' ? null : $email, $topic, $message,
                $version, $versions[$version], $now, $page === '' ? null : $page, $ipHash]);
    $id = (int) db()->lastInsertId();
    audit('tao', $id);
} catch (Throwable $e) {
    error_log('lyvinh: ' . $e->getMessage());
    reply(500, ['ok' => false, 'error' => 'server']);
}

// --- Thư báo (lỗi gửi thư không làm hỏng việc lưu)
$subject = 'Lời nhắn mới #' . $id . ' từ website Khăn Bông Lý Vinh';
if (cfg('notify_details')) {
    $body = "Có lời nhắn mới trên website.\n\n"
          . "Họ tên: $name\nĐiện thoại / Zalo: $phone\nEmail: " . ($email ?: '(không có)') . "\n"
          . "Cần: $topic\nGửi lúc: " . vn_time($now) . "\n\n$message\n\n"
          . "Xem và quản lý: " . cfg('admin_url') . "\n";
} else {
    $body = "Có lời nhắn mới #$id trên website.\nXem tại: " . cfg('admin_url') . "\n";
}
send_mail((string) cfg('notify_to'), $subject, $body, cfg('notify_details') ? $email : null);

reply(200, ['ok' => true]);
