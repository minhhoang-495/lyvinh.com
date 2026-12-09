<?php
/* Phần dùng chung cho loi-nhan.php và trang quản trị.
   Thư mục lyvinh-app/ đặt NGOÀI thư mục web công khai của hosting. */
declare(strict_types=1);

$LV_CFG = require __DIR__ . '/config.php';
date_default_timezone_set('Asia/Ho_Chi_Minh');

function cfg(string $key)
{
    global $LV_CFG;
    if (!array_key_exists($key, $LV_CFG)) {
        throw new RuntimeException('Thiếu cấu hình: ' . $key);
    }
    return $LV_CFG[$key];
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO(cfg('db_dsn'), cfg('db_user'), cfg('db_pass'), [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
    }
    return $pdo;
}

/** Giờ UTC dạng chuỗi, lưu thống nhất trong CSDL. */
function now_utc(int $offsetSeconds = 0): string
{
    return gmdate('Y-m-d H:i:s', time() + $offsetSeconds);
}

/** Đổi giờ UTC trong CSDL sang giờ Việt Nam để hiển thị. */
function vn_time(?string $utc): string
{
    if (!$utc) return '';
    $d = new DateTime($utc, new DateTimeZone('UTC'));
    $d->setTimezone(new DateTimeZone('Asia/Ho_Chi_Minh'));
    return $d->format('d/m/Y H:i');
}

function audit(string $action, ?int $refId = null, ?string $note = null): void
{
    db()->prepare('INSERT INTO nhat_ky (at, action, ref_id, note) VALUES (?, ?, ?, ?)')
        ->execute([now_utc(), $action, $refId, $note === null ? null : mb_substr($note, 0, 200)]);
}

/** Xoá lời nhắn quá hạn lưu trữ (chạy mỗi lần có lời nhắn mới hoặc mở trang quản trị). */
function purge_expired(): void
{
    $months = max(1, (int) cfg('retention_months'));
    $cutoff = gmdate('Y-m-d H:i:s', strtotime('-' . $months . ' months'));
    $st = db()->prepare('DELETE FROM loi_nhan WHERE created_at < ?');
    $st->execute([$cutoff]);
    if ($st->rowCount() > 0) {
        audit('xoa_het_han', null, $st->rowCount() . ' lời nhắn quá ' . $months . ' tháng');
    }
}

/** Mã băm của địa chỉ IP: đủ để chống gửi dồn dập, không lưu IP thật. */
function ip_hash(): string
{
    return hash_hmac('sha256', (string) ($_SERVER['REMOTE_ADDR'] ?? ''), (string) cfg('secret'));
}

/** Bỏ ký tự điều khiển, cắt độ dài. Giữ xuống dòng trong nội dung. */
function clean_text($value, int $max, bool $multiline = false): string
{
    if (!is_string($value)) return '';
    $value = $multiline
        ? preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $value)
        : preg_replace('/[\x00-\x1F\x7F]/u', ' ', $value);
    $value = trim((string) $value);
    return mb_substr($value, 0, $max);
}

function h(?string $s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Gửi thư qua máy chủ thư của chính hosting. Lỗi gửi thư không làm mất lời nhắn (đã lưu). */
function send_mail(string $to, string $subject, string $body, ?string $replyTo = null): bool
{
    $from = (string) cfg('mail_from');
    $headers = [
        'From: Website Khăn bông Lý Vinh <' . $from . '>',
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ];
    if ($replyTo && filter_var($replyTo, FILTER_VALIDATE_EMAIL) && !preg_match('/[\r\n]/', $replyTo)) {
        $headers[] = 'Reply-To: ' . $replyTo;
    }
    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $ok = @mail($to, $encodedSubject, $body, implode("\r\n", $headers), '-f' . $from);
    if (!$ok) error_log('lyvinh: gửi thư báo thất bại');
    return $ok;
}
