/* Mã của trang index.html, tách khỏi HTML để chính sách bảo mật (CSP) không phải
   cho phép chạy script nội tuyến. */
  // header background on scroll
  (function(){
    var header = document.getElementById('site-header');
    function onScroll(){
      var scrolled = window.scrollY > 40;
      header.classList.toggle('scrolled', scrolled);
      document.body.classList.toggle('scrolled', scrolled);
    }
    window.addEventListener('scroll', onScroll, {passive:true});
    onScroll();
  })();

  // ---- Showcase: edit this list to add/replace pieces. Leave an image as
  // "" to show the "ảnh sắp cập nhật" placeholder. ----
  var SHOWCASE = [
    {
      id:'ki-lung', tag:'Mới',
      cap:'Khăn kì lưng, 4 phiên bản màu',
      name:'Khăn Kì Lưng',
      desc:'Dệt từ sợi OE 100% cotton, giữ độ nhám bền lâu, không cần hồ vải.',
      img1:'assets/kiluung-1.webp', alt1:'Khăn kì lưng Lý Vinh đóng gói, hai màu xanh và đỏ',
      img2:'assets/hero.webp', alt2:'Bốn chiếc khăn kì lưng xếp hình ngôi sao',
      href:'san-pham.html#ki-lung'
    },
    {
      id:'khan-tam', tag:'',
      cap:'Khăn tắm, 70 × 140 cm',
      name:'Khăn Tắm',
      desc:'Kích thước đầy đủ cho sử dụng hằng ngày tại nhà.',
      img1:'', alt1:'', img2:'', alt2:'',
      href:'san-pham.html#khan-tam'
    },
    {
      id:'combo', tag:'Quà tặng',
      cap:'Combo gồm khăn mặt, khăn lau đầu và khăn tắm',
      name:'Combo Quà Tặng',
      desc:'Trọn bộ chăm sóc, đóng hộp sẵn, hợp làm quà 20/10 và 20/11.',
      img1:'', alt1:'', img2:'', alt2:'',
      href:'san-pham.html#combo'
    },
    {
      id:'khan-soi-soi', tag:'',
      cap:'Khăn sợi sồi, chất liệu Modal và Cotton',
      name:'Khăn Sợi Sồi',
      desc:'Dệt từ sợi Modal và Cotton cao cấp, mềm mại và thấm hút vượt trội.',
      img1:'', alt1:'', img2:'', alt2:'',
      href:'san-pham.html#khan-soi-soi'
    }
  ];

  (function(){
    var list = document.getElementById('showcase-list');
    var emptyIcon = '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="7" y="9" width="34" height="30" rx="2" stroke="currentColor" stroke-width="1.3"/><path d="M7 31l10-9 8 7 6-5 10 9" stroke="currentColor" stroke-width="1.3"/></svg>';
    function shot(src, alt){
      if (src) return '<div class="shot"><img src="' + src + '" alt="' + alt + '" loading="lazy"></div>';
      return '<div class="shot is-empty">' + emptyIcon + '<span>Ảnh sắp cập nhật</span></div>';
    }
    function pieceHTML(p, i, isLast){
      return '<article class="piece' + (i % 2 ? ' flip' : '') + (isLast ? ' last' : '') + '" id="' + p.id + '">' +
        '<div class="piece-cap">' + p.cap + '</div>' +
        '<div class="piece-main">' + shot(p.img1, p.alt1) + '</div>' +
        '<div class="piece-side">' + shot(p.img2, p.alt2) + '</div>' +
        '<div class="piece-text">' +
          (p.tag ? '<span class="piece-tag">' + p.tag + '</span>' : '') +
          '<h3>' + p.name + '</h3><p>' + p.desc + '</p>' +
          '<a class="link-arrow" href="' + p.href + '">Xem chi tiết</a>' +
        '</div></article>';
    }
    var last = SHOWCASE.length - 1;
    document.getElementById('list-spacer').insertAdjacentHTML('beforebegin',
      SHOWCASE.slice(0, last).map(function(p, i){ return pieceHTML(p, i, false); }).join(''));
    list.insertAdjacentHTML('afterend', '<div class="last-wrap">' + pieceHTML(SHOWCASE[last], last, true) + '<div class="hold"></div></div>');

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
      var hd = document.querySelector('header');
      var hh = hd && hd.classList.contains('scrolled') ? Math.floor(hd.getBoundingClientRect().height) : 0;
      if (hh) section.style.setProperty('--stick', 'calc(' + hh + 'px + env(safe-area-inset-top,0px))');
      stick = parseFloat(getComputedStyle(pin).top) || 0;
    }
    var fitted = false;
    function update(){
      ticking = false;
      if (!fitted && document.querySelector('header').classList.contains('scrolled')){ fitted = true; measure(); }
      var range = full - compact;
      var d = Math.min(range, Math.max(0, stick - sentinel.getBoundingClientRect().top));
      var c = range ? d / range : 0;
      head.style.setProperty('--c', c.toFixed(3));
      head.classList.toggle('compact', c > 0.85);
    }
    function req(){ if (!ticking){ ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', req, {passive:true});
    window.addEventListener('resize', function(){ measure(); req(); });
    measure(); update();
  })();

  // soft "cloth" hover: the photo drifts toward the pointer like fabric being
  // touched, with a spring-like ease, a diffuse shadow and a moving satin sheen.
  (function(){
    var list = document.getElementById('san-pham');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    var items = new Map(), running = false;
    var KEYS = ['tx','ty','rot','skx','sky','sc','h','fx','sx','sy','gx','gy'];
    var UNIT = {tx:'px',ty:'px',rot:'deg',skx:'deg',sky:'deg',sc:'',h:'',fx:'px',sx:'px',sy:'px',gx:'%',gy:'%'};
    function shotOf(e){ return e.target.closest ? e.target.closest('.shot') : null; }
    function state(el){
      var st = items.get(el);
      if (!st){
        st = {cur:{tx:0,ty:0,rot:0,skx:0,sky:0,sc:1,h:0,fx:0,sx:0,sy:12,gx:50,gy:50},
              tgt:{tx:0,ty:0,rot:0,skx:0,sky:0,sc:1,h:0,fx:0,sx:0,sy:12,gx:50,gy:50}};
        items.set(el, st);
      }
      return st;
    }
    function loop(){
      var busy = false;
      items.forEach(function(st, el){
        var settled = true;
        KEYS.forEach(function(k){
          var d = st.tgt[k] - st.cur[k];
          if (Math.abs(d) > 0.004) settled = false;
          st.cur[k] += d * 0.085;           // low factor = slow, soft follow
          el.style.setProperty('--' + k, st.cur[k].toFixed(3) + UNIT[k]);
        });
        if (settled && st.tgt.h === 0){
          KEYS.forEach(function(k){ el.style.removeProperty('--' + k); });
          el.classList.remove('is-hover');
          items.delete(el);
        } else busy = true;
      });
      if (busy) requestAnimationFrame(loop); else running = false;
    }
    function kick(){ if (!running){ running = true; requestAnimationFrame(loop); } }
    list.addEventListener('pointermove', function(e){
      if (e.pointerType === 'touch') return;
      var el = shotOf(e); if (!el) return;
      // thẻ đang bị phủ tối thì không nhận hover nữa: bóng đổ và quầng sáng
      // cũng ăn theo --h, để nguyên sẽ thành nhấp nháy dưới lớp phủ
      var pc = el.closest('.piece');
      if (pc && parseFloat(getComputedStyle(pc).getPropertyValue('--p')) > 0.02) return;
      var r = el.getBoundingClientRect();
      var x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      var y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      var nx = (x - .5) * 2, ny = (y - .5) * 2;
      var st = state(el);
      el.classList.add('is-hover');
      var t = st.tgt;
      t.tx = nx * 8;  t.ty = ny * 6 - 5;
      t.rot = nx * 1.3;
      t.skx = ny * 1.1; t.sky = -nx * 0.9;
      t.sc = 1.035; t.h = 1;
      t.gx = x * 100; t.gy = y * 100;
      t.fx = nx * 46;
      t.sx = -nx * 20; t.sy = 20 - ny * 10;
      kick();
    });
    list.addEventListener('pointerout', function(e){
      var el = shotOf(e); if (!el) return;
      if (e.relatedTarget && el.contains(e.relatedTarget)) return;
      var st = items.get(el); if (!st) return;
      var t = st.tgt;
      t.tx = 0; t.ty = 0; t.rot = 0; t.skx = 0; t.sky = 0; t.sc = 1; t.h = 0; t.fx = 0; t.sx = 0; t.sy = 12;
      kick();
    });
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
    var text = 'Có những giá trị không chỉ đo bằng thời gian, bởi chúng được dệt nên từ cả ký ức, sự tâm huyết và tình yêu dành cho quê hương!';
    quoteEl.innerHTML = text.split(' ').map(function(w){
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

  // Thanh liên hệ trên điện thoại: hiện khi phần hero đã cuộn qua, ẩn khi
  // khách đã nhìn thấy khối Liên hệ ở chân trang (khỏi lặp hai lần một màn).
  (function(){
    var bar = document.getElementById('actionbar');
    var hero = document.getElementById('hero');
    var foot = document.getElementById('lien-he');
    if (!bar || !hero || !foot || !('IntersectionObserver' in window)) { if (bar) bar.classList.add('show'); return; }
    var heroOn = true, footOn = false;
    function sync(){ bar.classList.toggle('show', !heroOn && !footOn); }
    new IntersectionObserver(function(e){ heroOn = e[0].isIntersecting; sync(); }, {rootMargin:'0px 0px -40% 0px'}).observe(hero);
    new IntersectionObserver(function(e){ footOn = e[0].isIntersecting; sync(); }, {threshold:0.15}).observe(foot);
  })();

  // Video hero: một số trình duyệt điện thoại (iPhone ở chế độ Nguồn điện thấp,
  // trình duyệt trong Facebook/Zalo, tiết kiệm dữ liệu) chặn tự phát. Thử phát
  // lại khi trang hiện ra và ở lần chạm/cuộn đầu tiên, để mọi máy đều thấy video.
  (function(){
    var v = document.querySelector('.hero video');
    if (!v) return;
    v.muted = true; v.setAttribute('muted', '');
    function kick(){ if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function(){}); } }
    kick();
    v.addEventListener('loadeddata', kick, {once:true});
    ['touchstart','pointerdown','scroll','keydown'].forEach(function(t){
      window.addEventListener(t, kick, {once:true, passive:true});
    });
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) kick(); });
  })();
