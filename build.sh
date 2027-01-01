#!/bin/sh
# Bước dựng cho Cloudflare Pages: chỉ chép những tệp dành cho khách vào dist/.
# Tệp nội bộ (.claude, .impeccable, PRODUCT.md, README.md, netlify.toml...)
# không bao giờ được tải lên, nên không cần luật chặn riêng.
# Trang Sản phẩm và menu dòng khăn được dựng từ cong-cu/san-pham.json bằng cong-cu/dung.mjs (cần Node).
# Cài đặt trên Cloudflare: Build command = sh build.sh, Output directory = dist
set -e
rm -rf dist
mkdir -p dist
cp index.html cau-chuyen.html doanh-nghiep.html lien-he.html chinh-sach-bao-mat.html 404.html quan-tri.html quan-tri-xem-thu.html dist/
cp -R assets css js icons dist/
cp cloudflare/_headers cloudflare/_redirects dist/
find dist -name '.DS_Store' -delete
node cong-cu/dung.mjs
echo "Đã dựng dist/:"; du -sh dist
