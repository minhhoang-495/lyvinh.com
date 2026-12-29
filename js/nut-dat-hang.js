/* Nút "Đặt hàng" nổi trên điện thoại (dùng chung cho cả ba trang).
   - Màn hình đầu: không hiện, để người xem vào trang mà chưa bị mời mua ngay.
   - Đang cuộn xuống đọc: ẩn đi để không che chữ. Cuộn ngược lên: hiện.
   - Chân trang đã có đủ cách liên hệ nên cũng ẩn. */
(function(){
  var pill = document.getElementById('order-pill');
  if (!pill) return;
  var foot = document.getElementById('lien-he');
  var near = false, len = false, cu = window.scrollY, goc = cu, huong = 0;
  function sync(){ pill.classList.toggle('show', len && !near && window.scrollY > window.innerHeight * 1.4); }
  function onScroll(){
    var y = window.scrollY, h = y > cu ? 1 : y < cu ? -1 : huong;
    if (h !== huong){ huong = h; goc = cu; }          // vừa đổi hướng: đo lại từ đây
    if (h < 0 && goc - y > 24) len = true;
    if (h > 0 && y - goc > 8) len = false;
    cu = y; sync();
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  sync();
  if (foot && 'IntersectionObserver' in window){
    new IntersectionObserver(function(es){ near = es[es.length - 1].isIntersecting; sync(); }, {threshold:0.05}).observe(foot);
  }
})();
