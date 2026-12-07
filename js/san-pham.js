/* Mã của trang san-pham.html, tách khỏi HTML để chính sách bảo mật (CSP) không phải
   cho phép chạy script nội tuyến. */
  (function(){
    var svg = document.querySelector('.fringe');
    var ns = 'http://www.w3.org/2000/svg';
    var count = 56, w = 1080, h = 40;
    for (var i = 0; i < count; i++){
      var x = (i + 0.5) * (w / count);
      var isAccent = (i % 10 === 5);
      var sway = (i % 2 === 0) ? 2.2 : -2.2;
      var path = document.createElementNS(ns, 'path');
      var d = 'M ' + x + ' 0 C ' + (x - sway) + ' ' + (h*0.4) + ' ' + (x + sway) + ' ' + (h*0.65) + ' ' + (x - sway*1.3) + ' ' + (h - 3);
      path.setAttribute('d', d);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', isAccent ? 'var(--accent)' : 'var(--fg-muted)');
      path.setAttribute('stroke-width', isAccent ? '1.3' : '1');
      path.setAttribute('opacity', isAccent ? '.8' : '.35');
      svg.appendChild(path);
    }
  })();

  // briefly highlight the product linked to from the homepage
  (function(){
    if (!location.hash) return;
    var target = document.querySelector(location.hash);
    if (!target) return;
    target.classList.add('is-target');
    setTimeout(function(){ target.classList.remove('is-target'); }, 2200);
  })();
