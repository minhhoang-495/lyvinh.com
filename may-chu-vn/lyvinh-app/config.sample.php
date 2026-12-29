<?php
/* Cấu hình máy chủ nhận lời nhắn. Chép tệp này thành config.php (cùng thư mục),
   điền giá trị thật. config.php KHÔNG được đưa lên GitHub (repo đang công khai). */
return [
    // Cơ sở dữ liệu MySQL tạo trong trang quản lý hosting
    'db_dsn'  => 'mysql:host=localhost;dbname=TEN_CSDL;charset=utf8mb4',
    'db_user' => 'TEN_NGUOI_DUNG',
    'db_pass' => 'MAT_KHAU_CSDL',

    // Chuỗi ngẫu nhiên dài (≥ 32 ký tự) dùng để băm địa chỉ IP. Tạo một lần, đừng đổi.
    'secret' => 'THAY_BANG_CHUOI_NGAU_NHIEN',

    // Trang web nào được gửi lời nhắn tới đây
    'allowed_origins' => ['https://lyvinh.vn', 'https://www.lyvinh.vn'],

    // Thư báo khi có lời nhắn mới: nên là hộp thư của chính hosting Việt Nam
    'notify_to'   => 'lienhe@lyvinh.vn',
    'mail_from'   => 'website@lyvinh.vn',
    // true: thư báo chứa tên, số điện thoại, nội dung. false: chỉ báo "có lời nhắn mới".
    // Để false nếu hộp thư nhận chuyển tiếp ra dịch vụ nước ngoài (ví dụ Gmail).
    'notify_details' => true,
    'admin_url'   => 'https://api.lyvinh.vn/quan-tri/',

    // Mật khẩu trang quản trị, lưu dạng băm. Tạo bằng lệnh:
    //   php -r "echo password_hash('mat-khau-cua-ban', PASSWORD_DEFAULT), PHP_EOL;"
    'admin_hash' => '',

    // Lời nhắn tự xoá sau số tháng này (khớp với Chính sách bảo mật)
    'retention_months' => 12,

    // Chống thư rác
    'max_per_ip_hour' => 5,
    'max_per_day'     => 200,
    'min_fill_ms'     => 3000,   // điền xong nhanh hơn 3 giây: gần như chắc là máy

    // Các phiên bản câu đồng ý. Khi sửa câu chữ trên trang, THÊM phiên bản mới, không sửa cái cũ.
    'consent_versions' => [
        // phải TRÙNG từng chữ với câu cạnh ô đồng ý trên lien-he.html và doanh-nghiep.html (data-consent-version)
        '2026-12-09' => 'Tôi đồng ý để Công ty TNHH Dệt May Lý Vinh dùng họ tên, số điện thoại, email và nội dung trên để liên hệ lại và tư vấn cho tôi.',
    ],

    // phải trùng từng chữ với các mục trong ô "Bạn cần" (lien-he.html) và "Bạn là" (doanh-nghiep.html)
    'topics' => [
        'Mua khăn dùng trong nhà',
        'Mua Bộ Quà tặng',
        'Ghé thăm xưởng',
        'Việc khác',
        'Khách sạn, homestay, spa',
        'Cửa hàng, đại lý',
        'Quà tặng công ty',
        'Đơn vị khác',
    ],
];
