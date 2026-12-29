/* Link có con thoi (kiểu dáng ở css/chung.css): con thoi chạy qua một lần khi link vừa vào màn hình. */
(function(){
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (!e.isIntersecting) return; io.unobserve(e.target); setTimeout(function(){ e.target.classList.add('chay'); }, 350); });
  }, {threshold: 1, rootMargin: '0px 0px -12% 0px'});
  document.querySelectorAll('.thoi').forEach(function(a){ io.observe(a); });
  document.addEventListener('animationend', function(e){ if (e.animationName === 'keo-chi') e.target.classList.remove('chay'); });
  window.lvThoi = function(a){ a.classList.remove('chay'); void a.offsetWidth; a.classList.add('chay'); };   // cửa sổ mẫu khăn gọi khi mở
})();
