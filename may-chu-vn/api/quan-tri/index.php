<?php
/* Trang quản trị lời nhắn: https://api.lyvinh.vn/quan-tri/
   Xem lời nhắn, đánh dấu đã liên hệ, xoá khi khách yêu cầu, tải về CSV.
   Đăng nhập bằng mật khẩu (băm trong config.php). Nên bật thêm "bảo vệ thư mục"
   bằng mật khẩu trong trang quản lý hosting cho lớp khoá thứ hai. */
declare(strict_types=1);

const LV_APP = __DIR__ . '/../../lyvinh-app';
require LV_APP . '/bootstrap.php';

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex, nofollow');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");

$secure = (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off');
session_name('lvqt');
session_set_cookie_params(['lifetime' => 0, 'path' => '/quan-tri/', 'secure' => $secure, 'httponly' => true, 'samesite' => 'Strict']);
session_start();
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
$csrf = $_SESSION['csrf'];

function check_csrf(): void
{
    if (!hash_equals($_SESSION['csrf'] ?? '', (string) ($_POST['csrf'] ?? ''))) {
        http_response_code(400);
        exit('Phiên làm việc hết hạn, tải lại trang.');
    }
}

$msg = '';
$action = $_POST['action'] ?? '';

// --- Đăng nhập / đăng xuất
if ($action === 'login') {
    check_csrf();
    $hash = (string) cfg('admin_hash');
    if ($hash !== '' && password_verify((string) ($_POST['password'] ?? ''), $hash)) {
        session_regenerate_id(true);
        $_SESSION['ok'] = true;
        $_SESSION['csrf'] = $csrf = bin2hex(random_bytes(32));
    } else {
        sleep(2); // làm chậm việc đoán mật khẩu
        $msg = 'Mật khẩu chưa đúng.';
    }
}
if ($action === 'logout') {
    check_csrf();
    $_SESSION = [];
    session_destroy();
    header('Location: ./');
    exit;
}

// Lần đầu cài đặt: chưa có admin_hash thì trang chỉ giúp tạo chuỗi băm để dán vào config.php.
// Trang không lưu gì; chuỗi băm không dùng được nếu không ai sửa được config.php.
$setupHash = '';
if ((string) cfg('admin_hash') === '' && $action === 'make_hash') {
    check_csrf();
    $pw = (string) ($_POST['new_password'] ?? '');
    if (mb_strlen($pw) >= 12) {
        $setupHash = password_hash($pw, PASSWORD_DEFAULT);
    } else {
        $msg = 'Mật khẩu cần ít nhất 12 ký tự.';
    }
}

$authed = !empty($_SESSION['ok']);

// --- Thao tác khi đã đăng nhập
if ($authed && in_array($action, ['contacted', 'delete', 'export'], true)) {
    check_csrf();
    $id = (int) ($_POST['id'] ?? 0);
    if ($action === 'contacted' && $id > 0) {
        db()->prepare("UPDATE loi_nhan SET status = 'da_lien_he', contacted_at = ? WHERE id = ?")->execute([now_utc(), $id]);
        audit('da_lien_he', $id);
        $msg = 'Đã đánh dấu lời nhắn #' . $id . ' là đã liên hệ.';
    }
    if ($action === 'delete' && $id > 0) {
        db()->prepare('DELETE FROM loi_nhan WHERE id = ?')->execute([$id]);
        audit('xoa_theo_yeu_cau', $id, clean_text($_POST['reason'] ?? '', 200));
        $msg = 'Đã xoá hẳn lời nhắn #' . $id . '.';
    }
    if ($action === 'export') {
        audit('xuat_csv');
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="loi-nhan-' . date('Y-m-d') . '.csv"');
        $out = fopen('php://output', 'w');
        fwrite($out, "\xEF\xBB\xBF"); // để Excel đọc đúng tiếng Việt
        fputcsv($out, ['Mã', 'Gửi lúc', 'Họ tên', 'Điện thoại', 'Email', 'Cần', 'Nội dung', 'Trạng thái', 'Đồng ý lúc', 'Phiên bản đồng ý', 'Câu đồng ý']);
        // ô bắt đầu bằng = + - @ bị Excel hiểu là công thức: thêm dấu ' phía trước để vô hiệu
        $safe = function ($v) { $v = (string) $v; return preg_match('/^[=+\-@\t\r]/', $v) ? "'" . $v : $v; };
        foreach (db()->query('SELECT * FROM loi_nhan ORDER BY id DESC') as $r) {
            fputcsv($out, array_map($safe, [$r['id'], vn_time($r['created_at']), $r['name'], $r['phone'], $r['email'], $r['topic'],
                           $r['message'], $r['status'] === 'da_lien_he' ? 'Đã liên hệ' : 'Mới',
                           vn_time($r['consent_at']), $r['consent_version'], $r['consent_text']]));
        }
        exit;
    }
}

$rows = [];
$q = clean_text($_GET['q'] ?? '', 60);
if ($authed) {
    purge_expired();
    if ($q !== '') {
        $st = db()->prepare('SELECT * FROM loi_nhan WHERE phone LIKE ? OR name LIKE ? OR email LIKE ? ORDER BY id DESC LIMIT 200');
        $like = '%' . $q . '%';
        $st->execute([$like, $like, $like]);
    } else {
        $st = db()->query('SELECT * FROM loi_nhan ORDER BY id DESC LIMIT 200');
    }
    $rows = $st->fetchAll();
}
?><!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Lời nhắn — Khăn bông Lý Vinh</title>
<style>
  :root{--bg:#FAF6EC;--card:#F1E8D6;--fg:#232220;--muted:#716A5C;--accent:#A83E46;--line:rgba(35,34,32,.15);--brown:#3A2A20;}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;}
  .wrap{max-width:1040px;margin:0 auto;padding:28px max(16px,env(safe-area-inset-left,0px)) 64px;}
  h1{font-family:Georgia,serif;font-weight:600;font-size:28px;margin:0 0 4px}
  .muted{color:var(--muted)} .note{background:var(--card);padding:10px 14px;border-radius:3px;margin:16px 0}
  .bar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:20px 0}
  input[type=text],input[type=password],input[type=search]{font:inherit;padding:10px 12px;border:1px solid var(--line);border-radius:3px;background:#fff;min-height:44px}
  button{font:inherit;min-height:44px;padding:0 16px;border-radius:3px;border:1px solid var(--brown);background:var(--brown);color:#F3EEE2;cursor:pointer}
  button.ghost{background:transparent;color:var(--fg);border-color:var(--line)}
  button.danger{background:transparent;color:var(--accent);border-color:var(--accent)}
  .item{background:#fff;border:1px solid var(--line);border-radius:3px;padding:16px 18px;margin-bottom:12px}
  .item.done{opacity:.72}
  .head{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .tag{font-size:12px;padding:2px 8px;border-radius:99px;background:var(--card)}
  .tag.new{background:var(--accent);color:#fff}
  .msg{white-space:pre-wrap;margin:10px 0;padding:10px 12px;background:var(--bg);border-radius:3px}
  .meta{font-size:13px}
  .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
  details summary{cursor:pointer;color:var(--accent);min-height:44px;display:flex;align-items:center}
</style>
</head>
<body><div class="wrap">
<?php if (!$authed && (string) cfg('admin_hash') === ''): ?>
  <h1>Cài mật khẩu trang quản trị</h1>
  <p class="muted">Chọn một mật khẩu dài (ít nhất 12 ký tự). Trang sẽ tạo một chuỗi mã hoá; bạn dán chuỗi đó vào dòng <code>'admin_hash'</code> trong tệp config.php trên hosting. Trang không lưu mật khẩu của bạn.</p>
  <?php if ($msg): ?><p class="note"><?= h($msg) ?></p><?php endif; ?>
  <?php if ($setupHash): ?>
    <p class="note">Dán nguyên dòng này vào config.php, rồi tải lại trang để đăng nhập:<br><code style="word-break:break-all">'admin_hash' => '<?= h($setupHash) ?>',</code></p>
  <?php else: ?>
    <form method="post" class="bar">
      <input type="hidden" name="csrf" value="<?= h($csrf) ?>">
      <input type="hidden" name="action" value="make_hash">
      <label for="npw" class="muted">Mật khẩu mới</label>
      <input id="npw" type="password" name="new_password" autocomplete="new-password" minlength="12" required>
      <button type="submit">Tạo chuỗi mã hoá</button>
    </form>
  <?php endif; ?>
<?php elseif (!$authed): ?>
  <h1>Lời nhắn từ website</h1>
  <p class="muted">Trang dành cho Khăn bông Lý Vinh.</p>
  <?php if ($msg): ?><p class="note"><?= h($msg) ?></p><?php endif; ?>
  <form method="post" class="bar">
    <input type="hidden" name="csrf" value="<?= h($csrf) ?>">
    <input type="hidden" name="action" value="login">
    <label for="pw" class="muted">Mật khẩu</label>
    <input id="pw" type="password" name="password" autocomplete="current-password" required>
    <button type="submit">Đăng nhập</button>
  </form>
<?php else: ?>
  <div class="head">
    <div>
      <h1>Lời nhắn từ website</h1>
      <p class="muted">Lời nhắn tự xoá sau <?= (int) cfg('retention_months') ?> tháng. Giờ hiển thị theo giờ Việt Nam.</p>
    </div>
    <form method="post"><input type="hidden" name="csrf" value="<?= h($csrf) ?>"><button class="ghost" name="action" value="logout">Đăng xuất</button></form>
  </div>
  <?php if ($msg): ?><p class="note"><?= h($msg) ?></p><?php endif; ?>

  <div class="bar">
    <form method="get" class="bar" style="margin:0">
      <input type="search" name="q" value="<?= h($q) ?>" placeholder="Tìm theo số điện thoại, tên, email">
      <button class="ghost" type="submit">Tìm</button>
    </form>
    <form method="post" style="margin:0"><input type="hidden" name="csrf" value="<?= h($csrf) ?>"><button class="ghost" name="action" value="export">Tải về CSV</button></form>
  </div>

  <?php if (!$rows): ?><p class="muted">Chưa có lời nhắn nào<?= $q !== '' ? ' khớp với "' . h($q) . '"' : '' ?>.</p><?php endif; ?>

  <?php foreach ($rows as $r): $done = $r['status'] === 'da_lien_he'; ?>
    <article class="item<?= $done ? ' done' : '' ?>">
      <div class="head">
        <strong>#<?= (int) $r['id'] ?> · <?= h($r['name']) ?> · <?= h($r['phone']) ?><?= $r['email'] ? ' · ' . h($r['email']) : '' ?></strong>
        <span class="tag<?= $done ? '' : ' new' ?>"><?= $done ? 'Đã liên hệ ' . h(vn_time($r['contacted_at'])) : 'Mới' ?></span>
      </div>
      <div class="meta muted"><?= h(vn_time($r['created_at'])) ?> · <?= h($r['topic']) ?></div>
      <div class="msg"><?= h($r['message']) ?></div>
      <div class="meta muted">Đồng ý lúc <?= h(vn_time($r['consent_at'])) ?> (bản <?= h($r['consent_version']) ?>): “<?= h($r['consent_text']) ?>”</div>
      <div class="acts">
        <?php if (!$done): ?>
          <form method="post"><input type="hidden" name="csrf" value="<?= h($csrf) ?>"><input type="hidden" name="id" value="<?= (int) $r['id'] ?>"><button name="action" value="contacted">Đánh dấu đã liên hệ</button></form>
        <?php endif; ?>
        <details>
          <summary>Xoá theo yêu cầu của khách</summary>
          <form method="post" class="bar" style="margin:8px 0 0">
            <input type="hidden" name="csrf" value="<?= h($csrf) ?>"><input type="hidden" name="id" value="<?= (int) $r['id'] ?>">
            <input type="text" name="reason" placeholder="Lý do, ví dụ: khách gọi yêu cầu xoá ngày ..." maxlength="200">
            <button class="danger" name="action" value="delete">Xoá hẳn lời nhắn #<?= (int) $r['id'] ?></button>
          </form>
        </details>
      </div>
    </article>
  <?php endforeach; ?>
<?php endif; ?>
</div></body></html>
