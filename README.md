# Khăn Bông Lý Vinh — website

Trang giới thiệu thương hiệu Khăn Bông Lý Vinh, hộ kinh doanh dệt khăn thủ công
tại làng nghề Phùng Xá (Mỹ Đức, nay là xã Hồng Sơn, Hà Nội).

## Cấu trúc

```
index.html        Trang chủ
san-pham.html     Sản phẩm (không có trong repo, build.sh dựng ra từ danh sách khăn)
quan-tri.html     Trang quản trị sản phẩm, mở ở /quan-tri
cau-chuyen.html   Câu chuyện nghề dệt, có hiệu ứng vẽ tay theo cuộn chuột
assets/           Ảnh, video, và ba hình sketch dùng cho hiệu ứng
doanh-nghiep.html Dành cho doanh nghiệp: ba nhóm khách, biểu mẫu nhận báo giá
lien-he.html      Liên hệ: hai số Zalo, biểu mẫu lời nhắn, bản đồ (trước là dat-hang.html)
css/chung.css     Màu, cỡ tiêu đề, link, thanh đầu trang, chân trang: dùng chung cho mọi trang
cloudflare/       Tiêu đề bảo mật và chuyển hướng link cũ trên Cloudflare (build.sh chép vào dist/)
```

Trang web tĩnh. Muốn xem trên máy thì dựng thư mục `dist/` (cần Node 22 trở lên) rồi chạy một máy chủ tạm:

```bash
sh build.sh
python3 -m http.server 8000 -d dist
```

## Trang Sản phẩm

Thêm, sửa, sắp xếp mẫu khăn và ảnh: dùng trang quản trị `/quan-tri`, cách dùng ở `cong-cu/HUONG-DAN-QUAN-TRI.md`.

Trang quản trị ghi vào `cong-cu/san-pham.json` và `assets/san-pham/`. Lúc đăng web, `build.sh` gọi `cong-cu/dung.mjs`
để dựng `san-pham.html`, `js/san-pham-du-lieu.js` và menu các dòng khăn từ danh sách đó. Danh sách có lỗi hoặc thiếu ảnh
thì lệnh dừng lại, web giữ nguyên bản đang chạy. Ý nghĩa từng ô trong danh sách ghi ở đầu `js/dung-san-pham.mjs`.

Khung trang nằm ở `cong-cu/san-pham.mau.html`, kiểu dáng ở `css/san-pham.css`, phần chuyển động
ở `js/san-pham.js`. Mã dựng trang ở `js/dung-san-pham.mjs`, dùng chung cho lúc đăng web và lúc xem thử trong trang quản trị. Mỗi ảnh khăn có ba cỡ trong `assets/san-pham/` (`ten.webp`, `ten-vua.webp`,
`ten-nho.webp`); đổi ảnh thì đổi cả tên tệp vì trình duyệt nhớ ảnh cả năm.

Mỗi mẫu có đường dẫn riêng để gửi cho khách, ví dụ `san-pham.html#mau-khan-hoa`.

## Quy ước giao diện chung

Tất cả nằm trong `css/chung.css`, sửa một chỗ là mọi trang đổi theo.

- Nền be `#F1E8D6`, nâu `#3A2A20`, chân trang `#2A1D15`, đỏ gạch `#9C4038` (trên nền tối dùng `#EDAEA4`).
- Ba cỡ tiêu đề `--h1`, `--h2`, `--h3`, đều đậm 600. Riêng tên thương hiệu ở đầu trang chủ đậm 800.
- Thanh đầu trang, menu, tên dòng khăn, tên mẫu khăn: rê chuột thì chữ đỏ và gạch chân đỏ; mục đang xem thì chỉ gạch chân đỏ.
- Link nhỏ (`.link-arrow`): chữ đậm và một đoạn chỉ đỏ ngắn theo sau, không gạch chân; rê chuột thì con thoi (`assets/con-thoi-2.svg`) kéo chỉ dài ra.
- Link trong câu chữ (`.ln`): chữ đỏ đậm, rê chuột mới có gạch chân.
- Hai link lớn khép lại trang chủ và trang Sản phẩm (`.hai-loi`): hai tấm ảnh thật, mỗi tấm một câu.
- Điện thoại (từ 640px trở xuống): bốn mục nằm trong tấm menu mở bằng nút hai sợi chỉ, có luôn các dòng khăn.
- Hai biểu mẫu (`lien-he.html`, `doanh-nghiep.html`) dùng chung `css/bieu-mau.css` và `js/bieu-mau.js`. Ô có `data-dong="..."`
  tự thành một dòng trong nội dung gửi đi. Đổi mục trong ô chọn thì sửa cả `topics` ở `may-chu-vn/lyvinh-app/config.sample.php`.
- Nút sang mẫu trước, mẫu sau trong cửa sổ khăn (`.ke-mau`): ảnh khăn kèm mũi nhọn, không có chữ.
- Ảnh khăn đặt trong khung vuông, phẳng, không bo góc, không đổ bóng.
- Tên khăn viết hoa chữ thứ hai: Khăn Thể thao, Khăn Dí hoa, Khăn Sợi sồi Modal. Thương hiệu: Khăn Bông Lý Vinh.

Video đầu trang chủ có bốn bản: `hero-v3-av1.mp4` và `hero-v3.mp4` cho máy tính, `hero-v3-dt-av1.mp4` và
`hero-v3-dt.mp4` cho điện thoại. Có bản quay nét hơn thì xuất lại cả bốn với tên mới rồi đổi trong `index.html`.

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

Cloudflare tự lấy mã từ nhánh `main` của repo này, chạy `sh build.sh` rồi đăng thư mục `dist/`.
Mỗi lần đẩy commit mới, trang được dựng lại và lên sóng sau khoảng một phút.

## Ghi chú pháp lý

Trang hiện chỉ giới thiệu, không có chức năng đặt hàng trực tuyến, nên chưa
thuộc diện phải thông báo với cơ quan quản lý thương mại điện tử. Nếu sau này
thêm giỏ hàng hoặc nút đặt mua, phải làm thủ tục thông báo trước khi vận hành,
theo Luật Thương mại điện tử 2025 và Nghị định 248/2026/NĐ-CP. Nếu thêm biểu mẫu
thu thập thông tin khách hàng thì cần ghi rõ mục đích và có ô đồng ý, theo Luật
Bảo vệ dữ liệu cá nhân 2025.
