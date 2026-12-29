/* Cuộn mượt cho cả ba trang.
   Một nấc lăn chuột nhảy cả trăm pixel một lúc. Trang này có nhiều thứ ăn theo
   vị trí cuộn: nét vẽ của hành trình sợi, thẻ sản phẩm mờ dần và thu nhỏ. Nếu
   vị trí nhảy từng cụm thì những thứ đó cũng hiện ra từng cụm. Nội suy khoảng
   nhảy ấy thì mọi chuyển động theo cuộn đều chảy liền mạch.

   Chuột cảm ứng, bàn phím và chế độ giảm chuyển động giữ nguyên cuộn gốc.
   Mở sẵn window.lvScroll.to(y) cho các đoạn mã khác muốn cuộn theo cùng nhịp. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches || !window.matchMedia('(pointer: fine)').matches) return;

  var root = document.documentElement;
  var cssBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';        // scroll-behavior:smooth của CSS sẽ đánh nhau với vòng lặp dưới

  var target = window.scrollY, current = target, raf = null;
  var EASE = 0.14, LINE = 36;

  function limit() { return Math.max(0, root.scrollHeight - window.innerHeight); }
  function sync() { target = current = window.scrollY; }

  function step() {
    current += (target - current) * EASE;
    if (Math.abs(target - current) < 0.5) { current = target; raf = null; }
    else { raf = requestAnimationFrame(step); }
    window.scrollTo(0, current);
  }

  function go(y) {
    target = Math.min(limit(), Math.max(0, y));
    if (!raf) raf = requestAnimationFrame(step);
  }

  window.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.defaultPrevented) return;          // đang phóng to thì để yên
    var d = e.deltaY;
    if (e.deltaMode === 1) d *= LINE;                     // Firefox trả về số dòng
    else if (e.deltaMode === 2) d *= window.innerHeight;
    e.preventDefault();
    go(target + d);
  }, { passive: false });

  // kéo thanh cuộn, bàn phím, nhảy tới neo: ghi đè lại vị trí ảo
  window.addEventListener('scroll', function () { if (!raf) sync(); }, { passive: true });
  window.addEventListener('resize', sync);
  reduce.addEventListener('change', function (e) {
    if (e.matches) { root.style.scrollBehavior = cssBehavior; sync(); }
  });

  // link neo trong trang đi theo cùng chuyển động, trừ đi chiều cao thanh trên cùng
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;                       // trang Sản phẩm tự lo các link dòng khăn
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a || a.getAttribute('href') === '#') return;
    var el = document.getElementById(a.getAttribute('href').slice(1));
    if (!el) return;
    e.preventDefault();
    var hdr = document.querySelector('.dau-trang');
    sync();
    go(el.getBoundingClientRect().top + window.scrollY - (hdr ? hdr.offsetHeight : 0) - (el.hasAttribute('data-sat') ? 0 : 12));   // data-sat: phần có màu nền riêng, dừng sát dưới thanh
  });

  window.lvScroll = { to: go, sync: sync };
})();
