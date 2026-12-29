#!/bin/sh
# Bước dựng cho Cloudflare Pages: chỉ chép những tệp dành cho khách vào dist/.
# Tệp nội bộ (.claude, .impeccable, PRODUCT.md, README.md, netlify.toml...)
# không bao giờ được tải lên, nên không cần luật chặn riêng.
# Cài đặt trên Cloudflare: Build command = sh build.sh, Output directory = dist
set -e
rm -rf dist
mkdir -p dist
cp index.html san-pham.html cau-chuyen.html doanh-nghiep.html lien-he.html chinh-sach-bao-mat.html 404.html dist/
cp -R assets css js icons dist/
cp cloudflare/_headers cloudflare/_redirects dist/
find dist -name '.DS_Store' -delete
echo "Đã dựng dist/:"; du -sh dist
