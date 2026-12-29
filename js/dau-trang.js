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
})();
