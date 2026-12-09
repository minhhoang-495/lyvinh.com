/* Nút "Đặt hàng" nổi trên điện thoại (dùng chung cho cả ba trang).
   Không hiện ở màn hình đầu, để người xem vào trang mà chưa bị mời mua ngay;
   hiện khi đã cuộn qua khoảng một màn hình rưỡi, và ẩn khi khối Đặt hàng hoặc
   chân trang đã ở trên màn hình (khỏi lặp một lời mời hai lần). */
(function(){
  var pill = document.getElementById('order-pill');
  if (!pill) return;
  var order = document.getElementById('dat-hang');
  var foot = document.getElementById('lien-he');
  var deep = false, near = false;
  function sync(){ pill.classList.toggle('show', deep && !near); }
  function onScroll(){
    var d = window.scrollY > window.innerHeight * 1.4;
    if (d !== deep){ deep = d; sync(); }
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();
  if ('IntersectionObserver' in window){
    var seen = new Map();
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ seen.set(e.target, e.isIntersecting); });
      near = Array.from(seen.values()).some(Boolean);
      sync();
    }, {threshold:0.05});
    if (order) io.observe(order);
    if (foot) io.observe(foot);
  }
})();
