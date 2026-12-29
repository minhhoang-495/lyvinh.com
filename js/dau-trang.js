/* Thanh đầu trang của mọi trang (kiểu dáng ở css/chung.css).
   Phần mở đầu có nền tối mang thuộc tính data-toi. Còn nằm trên phần đó thì thanh có chữ kem (on-dark),
   qua khỏi thì về nền be. Đoạn khung cửi ở trang Câu chuyện cũng gọi lại hàm này khi nền đổi sáng tối. */
(function(){
  var h = document.querySelector('.dau-trang'), root = document.documentElement;
  if (!h) return;
  var toi = document.querySelector('[data-toi]');
  function set(){
    h.classList.toggle('solid', window.scrollY > 4);
    h.classList.toggle('on-dark', !!toi && toi.getBoundingClientRect().bottom > h.offsetHeight + 1 || root.dataset.khung === 'toi');
  }
  window.lvHeader = set;
  addEventListener('scroll', set, {passive: true});
  addEventListener('resize', set);
  addEventListener('load', set);
  set();

  // Điện thoại: nút hai sợi chỉ mở tấm menu phủ dưới thanh. Bấm một mục, bấm lại nút hoặc phím Esc thì đóng.
  var nut = h.querySelector('.nut-menu'), menu = document.getElementById('menu-chinh'), hep = window.matchMedia('(max-width: 640px)');
  if (!nut || !menu) return;
  function doi(mo){
    if (mo === h.classList.contains('mo')) return;
    h.classList.toggle('mo', mo);
    nut.setAttribute('aria-expanded', mo); nut.setAttribute('aria-label', mo ? 'Đóng menu' : 'Menu');
    [].forEach.call(document.querySelectorAll('main, footer, .order-pill'), function(e){ e.inert = mo; });
  }
  nut.addEventListener('click', function(){ doi(!h.classList.contains('mo')); });
  menu.addEventListener('click', function(e){ if (e.target.closest('a')) doi(false); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && h.classList.contains('mo')){ doi(false); nut.focus(); } });
  hep.addEventListener('change', function(){ doi(false); });
  window.addEventListener('pageshow', function(){ doi(false); });
})();
