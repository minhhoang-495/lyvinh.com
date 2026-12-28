# Khăn bông Lý Vinh — website

Trang giới thiệu thương hiệu Khăn bông Lý Vinh, hộ kinh doanh dệt khăn thủ công
tại làng nghề Phùng Xá (Mỹ Đức, nay là xã Hồng Sơn, Hà Nội).

## Cấu trúc

```
index.html        Trang chủ
san-pham.html     Sản phẩm
cau-chuyen.html   Câu chuyện nghề dệt, có hiệu ứng vẽ tay theo cuộn chuột
assets/           Ảnh, video, và ba hình sketch dùng cho hiệu ứng
netlify.toml      Cấu hình đăng trang trên Netlify
```

Trang web tĩnh thuần, không cần build, không cần máy chủ. Mở thẳng `index.html`
bằng trình duyệt là xem được, hoặc chạy một máy chủ tạm:

```bash
python3 -m http.server 8000
```

## Trang Sản phẩm

`san-pham.html`, `js/san-pham-du-lieu.js` và menu 5 dòng khăn ở đầu các trang được viết ra từ
danh sách trong `cong-cu/san-pham.json`. Muốn thêm hoặc sửa mẫu khăn: sửa tệp đó rồi chạy

```bash
python3 cong-cu/tao-san-pham.py
```

Khung trang nằm ở `cong-cu/san-pham.mau.html`, kiểu dáng ở `css/san-pham.css`, phần chuyển động
ở `js/san-pham.js`. Mỗi ảnh khăn có ba cỡ trong `assets/san-pham/` (`ten.webp`, `ten-vua.webp`,
`ten-nho.webp`); đổi ảnh thì đổi cả tên tệp vì trình duyệt nhớ ảnh cả năm.

Mỗi mẫu có đường dẫn riêng để gửi cho khách, ví dụ `san-pham.html#mau-khan-hoa`.

## Về ba hình sketch

`assets/sk-bong.webp`, `sk-coi.webp`, `sk-khan.webp` không phải ảnh thường.
Mỗi tệp là một bản đồ hai lớp ghi trong kênh màu:

- **Kênh đỏ** là độ đậm của mực tại điểm đó.
- **Kênh lục** là thời điểm nét đó được vẽ ra, từ 0 đến 1.

Trình duyệt dựng hình bằng WebGL, mỗi khung hình chỉ hiện những điểm có thời
điểm nhỏ hơn tiến độ cuộn chuột. Nhờ vậy nét hiện ra đúng theo thứ tự người thợ
vẽ: nét viền trước, nét gạch sau, quét dần từ chỗ sợi chỉ chạm vào. Máy không hỗ
trợ WebGL thì tự rơi về bản vẽ tĩnh trên canvas 2D.

Muốn thay hình thì phải tạo lại cả hai kênh, không thể chỉ đổi file ảnh.

## Đăng trang

Netlify tự lấy mã từ nhánh `main` của repo này. Mỗi lần đẩy commit mới là trang
được dựng lại và lên sóng sau khoảng một phút.

## Ghi chú pháp lý

Trang hiện chỉ giới thiệu, không có chức năng đặt hàng trực tuyến, nên chưa
thuộc diện phải thông báo với cơ quan quản lý thương mại điện tử. Nếu sau này
thêm giỏ hàng hoặc nút đặt mua, phải làm thủ tục thông báo trước khi vận hành,
theo Luật Thương mại điện tử 2025 và Nghị định 248/2026/NĐ-CP. Nếu thêm biểu mẫu
thu thập thông tin khách hàng thì cần ghi rõ mục đích và có ô đồng ý, theo Luật
Bảo vệ dữ liệu cá nhân 2025.
