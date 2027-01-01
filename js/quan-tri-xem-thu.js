/* Khung xem thử của trang quản trị: dựng đúng trang Sản phẩm với bản nháp đang sửa.
   Tệp này chạy hai lần: lần đầu viết cả trang Sản phẩm vào khung, lần sau (đứng chỗ js/san-pham-du-lieu.js
   của trang đó) đưa danh sách khăn nháp cho js/san-pham.js. */
(function(){
let P = null; try { P = parent !== window && parent.LV_XEM_THU; } catch (_) {}
if (!P) return;
// chờ tải xong mới viết đè: viết lúc đang đọc trang thì trình duyệt chèn thêm vào chứ không thay
if (!P.daViet){ P.daViet = true; addEventListener('load', () => { document.open(); document.write(P.trang); document.close(); }); return; }
window.LV_SP = P.sp;
// khung này chỉ có trang Sản phẩm: link sang trang khác thì báo cho trang quản trị, không mở
document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || a.getAttribute('href').startsWith('#')) return; e.preventDefault(); e.stopImmediatePropagation(); P.linkNgoai(a.textContent.trim() || a.getAttribute('aria-label') || ''); }, true);
})();
