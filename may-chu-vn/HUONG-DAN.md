# Máy chủ nhận lời nhắn đặt tại Việt Nam

Các trang web vẫn chạy trên Cloudflare (không chứa dữ liệu cá nhân nào). Riêng biểu mẫu
"Để lại lời nhắn" ở trang Liên hệ và "Nhận báo giá" ở trang Doanh nghiệp gửi **thẳng** từ trình duyệt của khách tới một hosting
đặt tại Việt Nam, không đi qua Cloudflare hay dịch vụ trung gian nào.

```
Khách ── trang web (Cloudflare, chỉ có chữ và ảnh)
  └── bấm Gửi ──> https://api.<tên-miền>/loi-nhan.php   (hosting tại Việt Nam)
                      ├─ lưu vào MySQL (kèm bằng chứng đồng ý)
                      └─ gửi thư báo tới lienhe@<tên-miền> (hộp thư cùng hosting)
Chủ xưởng ── https://api.<tên-miền>/quan-tri/  (xem, đánh dấu đã liên hệ, xoá, tải CSV)
```

Khi chưa cài xong, nút Gửi mở ứng dụng email của khách với nội dung điền sẵn.

## Trong thư mục này

| Tệp | Đặt ở đâu trên hosting | Việc |
|---|---|---|
| `api/loi-nhan.php` | thư mục web của tên miền phụ `api` | nhận lời nhắn |
| `api/quan-tri/index.php` | như trên, thư mục con `quan-tri` | trang quản lý lời nhắn |
| `api/.htaccess`, `api/index.html` | như trên | buộc HTTPS, chặn tệp ẩn |
| `lyvinh-app/` | **ngoài** thư mục web, cạnh thư mục `api` | mã dùng chung và cấu hình |
| `schema.sql` | chạy một lần trong phpMyAdmin | tạo bảng |

`lyvinh-app/config.php` chứa mật khẩu cơ sở dữ liệu nên **không bao giờ đưa lên GitHub**
(đã có trong `.gitignore`).

## Bước 1. Mua tên miền và hosting (cùng một nhà cung cấp tại Việt Nam)

Ví dụ: PA Việt Nam, Mắt Bão, Nhân Hòa, Tenten, iNET, AZDIGI. Gói hosting cần có:

- PHP 8.1 trở lên và MySQL hoặc MariaDB
- hộp thư theo tên miền (ví dụ `lienhe@lyvinh.vn`)
- chứng chỉ SSL miễn phí (Let's Encrypt)
- tạo được tên miền phụ (subdomain)
- máy chủ đặt tại Việt Nam (hỏi nhà cung cấp để chắc chắn)

Gói hosting rẻ nhất có đủ các mục trên là đủ dùng. Sau khi mua: bật xác thực hai lớp cho
tài khoản nhà cung cấp và bật **khoá chuyển tên miền** (domain lock).

## Bước 2. Trỏ tên miền

Trang web chạy trên Cloudflare nên tên miền cần dùng máy chủ tên (nameserver) của Cloudflare:

1. Cloudflare → **Add a domain** → nhập tên miền → gói **Free**. Cloudflare cho hai nameserver.
2. Ở trang quản lý tên miền của nhà cung cấp Việt Nam, đổi nameserver sang hai địa chỉ đó.
3. Trong Cloudflare → DNS, thêm các bản ghi nhà cung cấp hosting đưa cho bạn:
   - `api` kiểu **A** → địa chỉ IP của hosting, **tắt đám mây cam (DNS only)**.
     Bước này quan trọng: lời nhắn không đi qua Cloudflare.
   - các bản ghi email: **MX**, **SPF** (TXT), **DKIM** (TXT), đều để **DNS only**.
   - thêm **DMARC**: tên `_dmarc`, kiểu TXT, giá trị `v=DMARC1; p=quarantine; rua=mailto:lienhe@<tên-miền>`
4. Workers & Pages → `lyvinh` → Settings → **Domains & Routes** → Add → Custom domain →
   nhập tên miền chính, rồi thêm `www.<tên-miền>`.

## Bước 3. Cài trên hosting

1. Trong trang quản lý hosting (cPanel hoặc DirectAdmin), tạo tên miền phụ `api.<tên-miền>`
   và bật SSL cho nó.
2. Tải lên bằng trình quản lý tệp:
   - nội dung thư mục `api/` vào thư mục gốc của `api.<tên-miền>`
   - thư mục `lyvinh-app/` vào chỗ **cạnh** thư mục đó (không nằm trong thư mục web công khai)

   Nếu hosting xếp thư mục khác, sửa dòng `const LV_APP = ...` ở đầu `loi-nhan.php`
   và `quan-tri/index.php` cho đúng đường dẫn tới `lyvinh-app`.
3. Tạo một cơ sở dữ liệu MySQL và một người dùng có quyền trên nó. Mở phpMyAdmin,
   chọn cơ sở dữ liệu đó → Import → chọn `schema.sql`.
4. Tạo hai hộp thư: `lienhe@<tên-miền>` (nhận thư báo) và `website@<tên-miền>` (địa chỉ gửi).
5. Trong `lyvinh-app/`, chép `config.sample.php` thành `config.php` rồi điền:
   - `db_dsn`, `db_user`, `db_pass` từ bước 3
   - `secret`: một chuỗi ngẫu nhiên dài, gõ bừa ít nhất 40 ký tự, không cần nhớ
   - `allowed_origins`: `https://<tên-miền>` và `https://www.<tên-miền>`
   - `notify_to`, `mail_from`, `admin_url` theo tên miền
   - để `admin_hash` trống
6. Mở `https://api.<tên-miền>/quan-tri/`. Trang sẽ hỏi một mật khẩu (ít nhất 12 ký tự) và
   in ra một dòng `'admin_hash' => '...'`. Dán dòng đó vào `config.php`, tải lại trang và đăng nhập.
7. Nên bật thêm "Bảo vệ thư mục bằng mật khẩu" (Directory Privacy) cho thư mục `quan-tri`
   trong trang quản lý hosting, để có hai lớp khoá.

## Bước 4. Báo Claude để nối trang web

Gửi tên miền và địa chỉ `https://api.<tên-miền>/loi-nhan.php`. Phía trang web cần sửa:

- `lien-he.html` và `doanh-nghiep.html`: điền `data-endpoint` trên thẻ `<form id="contact-form">`
- `cloudflare/_headers`: thêm `https://api.<tên-miền>` vào `connect-src`
- `chinh-sach-bao-mat.html`: bỏ đoạn "Trong thời gian máy chủ tại Việt Nam chưa hoạt động..."
- thẻ chia sẻ (og:image, canonical) dùng địa chỉ đầy đủ theo tên miền

## Việc thường ngày

- Thư báo về `lienhe@...` khi có lời nhắn mới. Nếu cho hộp thư này **chuyển tiếp sang Gmail**,
  đặt `notify_details` = `false` trong `config.php`, để thư chỉ báo "có lời nhắn mới" và dữ liệu
  khách không ra máy chủ nước ngoài.
- Khi khách xin xoá thông tin: vào trang quản trị, tìm theo số điện thoại, bấm
  "Xoá theo yêu cầu của khách" và ghi lý do. Hệ thống ghi lại việc xoá (không ghi dữ liệu khách)
  để chứng minh khi cần.
- Lời nhắn quá 12 tháng tự xoá. Muốn đổi thời hạn, sửa `retention_months` **và** câu tương ứng
  trong Chính sách bảo mật.
- Khi sửa câu cạnh ô đồng ý trên hai trang có biểu mẫu: thêm một phiên bản mới vào `consent_versions`
  trong `config.php` (không sửa phiên bản cũ) và đổi `data-consent-version` trên form cho khớp.
- Nếu nghi bị lộ dữ liệu: đổi mật khẩu hosting và trang quản trị ngay, rồi báo cơ quan chuyên
  trách bảo vệ dữ liệu cá nhân (A05, Bộ Công an) trong 72 giờ.
