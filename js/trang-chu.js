/* Mã của trang index.html, tách khỏi HTML để chính sách bảo mật (CSP) không phải
   cho phép chạy script nội tuyến. */
  (function(){
    // as the next card slides over, the one beneath dims and recedes slightly
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var wide = window.matchMedia('(min-width: 821px)');
    if (reduce) return;
    var pieces = Array.prototype.slice.call(document.querySelectorAll('#san-pham .piece'));
    var ticking = false;
    function update(){
      ticking = false;
      pieces.forEach(function(el, i){
        var nxt = pieces[i + 1], p = 0;
        if (wide.matches && nxt){
          var stick = parseFloat(getComputedStyle(el).top) || 0;
          var r = nxt.getBoundingClientRect();
          p = Math.min(1, Math.max(0, 1 - (r.top - stick) / el.offsetHeight));
        }
        el.style.setProperty('--p', p.toFixed(3));
        el.classList.toggle('covered', p > 0.005);
      });
    }
    function req(){ if (!ticking){ ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', req, {passive:true});
    window.addEventListener('resize', req);
    update();
  })();

  // pinned cluster: once it is stuck, only its visible part shrinks (by exactly
  // the distance scrolled). Its outer box never changes, so nothing reflows.
  (function(){
    var pin = document.getElementById('head-pin');
    var head = document.getElementById('head');
    var sentinel = document.getElementById('head-sentinel');
    var section = document.getElementById('san-pham');
    var full = 0, compact = 0, stick = 0, ticking = false;
    function measure(){
      var cs = getComputedStyle(section);
      full = parseFloat(cs.getPropertyValue('--hf')) || 0;
      compact = parseFloat(cs.getPropertyValue('--hc')) || 0;
      stick = parseFloat(getComputedStyle(pin).top) || 0;
    }
    function update(){
      ticking = false;
      var range = full - compact;
      var d = Math.min(range, Math.max(0, stick - sentinel.getBoundingClientRect().top));
      var c = range ? d / range : 0;
      head.style.setProperty('--c', c.toFixed(3));
      head.classList.toggle('compact', c > 0.86);
    }
    function req(){ if (!ticking){ ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', req, {passive:true});
    window.addEventListener('resize', function(){ measure(); req(); });
    measure(); update();
  })();

  // fringe divider — evenly spaced threads, matches packaging motif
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

  // quote: each word lights up as the section scrolls into view
  (function(){
    var quoteEl = document.getElementById('quote-text');
    quoteEl.innerHTML = quoteEl.textContent.trim().split(/\s+/).map(function(w){
      return '<span class="word">' + w + '</span>';
    }).join(' ');
    var words = quoteEl.querySelectorAll('.word');
    var section = document.getElementById('quote');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ticking = false;
    function update(){
      ticking = false;
      var vh = window.innerHeight, r = section.getBoundingClientRect();
      var start = vh * 0.62, end = vh * 0.2;
      var p = reduce ? 1 : Math.min(1, Math.max(0, (start - r.top) / (start - end)));
      var n = words.length, lit = p * n;
      for (var i = 0; i < n; i++) words[i].classList.toggle('lit', i < lit - 0.001 || p >= 0.999);
      section.classList.toggle('done', p >= 0.999);
    }
    function req(){ if (!ticking){ ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', req, {passive:true});
    window.addEventListener('resize', req);
    update();
  })();

  // generic reveal-on-scroll
  (function(){
    var els = document.querySelectorAll('.reveal');
    var obs = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if (entry.isIntersecting){
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, {threshold:0.2});
    els.forEach(function(el){ obs.observe(el); });
  })();

  // Video khung cửi. Máy đặt chế độ giảm chuyển động thì chỉ thấy ảnh tĩnh. Các máy khác: một số trình duyệt
  // điện thoại (iPhone ở chế độ Nguồn điện thấp, trình duyệt trong Facebook/Zalo) chặn tự phát, nên thử lại
  // khi trang hiện ra và ở lần chạm/cuộn đầu tiên. Cuộn qua rồi thì dừng để đỡ tốn pin.
  (function(){
    var v = document.querySelector('.hero video');
    if (!v) return;
    var it = window.matchMedia('(prefers-reduced-motion: reduce)'), thay = true;
    v.muted = true; v.setAttribute('muted', '');
    function kick(){
      if (it.matches){ v.removeAttribute('autoplay'); v.pause(); v.poster = v.getAttribute('data-tinh'); if (v.currentTime) v.load(); return; }
      if (thay && !document.hidden && v.paused){ var p = v.play(); if (p && p.catch) p.catch(function(){}); }
    }
    kick();
    v.addEventListener('loadeddata', kick, {once:true});
    ['touchstart','pointerdown','scroll','keydown'].forEach(function(t){ window.addEventListener(t, kick, {once:true, passive:true}); });
    document.addEventListener('visibilitychange', kick);
    it.addEventListener('change', kick);
    if ('IntersectionObserver' in window) new IntersectionObserver(function(es){
      thay = es[es.length - 1].isIntersecting; if (thay) kick(); else v.pause();
    }).observe(v);
  })();

  // Bộ quà tặng: rê chuột vào ảnh thì lần lượt hiện các màu, rời ra thì về màu đầu (như lưới ở trang Sản phẩm)
  (function(){
    var o = document.getElementById('qua-anh');
    if (!o || !window.matchMedia('(hover: hover)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var MAU = ['cam-dao', 'xanh-la', 'xanh-da-troi'], nap = false, hen = 0;
    function hien(k){ Array.prototype.forEach.call(o.children, function(i, n){ i.classList.toggle('ro', n === k); }); }
    o.addEventListener('mouseenter', function(){
      if (!nap){ nap = true; MAU.forEach(function(m){ var i = new Image(); i.alt = ''; i.decoding = 'async'; i.src = 'assets/trang-chu/bo-qua-tang-01-' + m + '.webp'; o.appendChild(i); }); }
      var k = 0;
      (function buoc(){ hen = setTimeout(function(){ var n = (k + 1) % o.children.length, i = o.children[n]; if (i.complete && i.naturalWidth){ k = n; hien(k); } buoc(); }, k ? 1050 : 420); })();
    });
    o.addEventListener('mouseleave', function(){ clearTimeout(hen); hien(0); });
  })();
