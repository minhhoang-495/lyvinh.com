/* Mã của trang cau-chuyen.html, tách khỏi HTML để chính sách bảo mật (CSP) không phải
   cho phép chạy script nội tuyến. */
(function(){                       // đầu trang nằm trên ảnh: header trong suốt tới khi cuộn qua
  var h=document.querySelector('header'), band=document.querySelector('.hero-band');
  if(!h||!band) return;
  function set(){
    document.documentElement.style.setProperty('--hdr', h.offsetHeight+'px');
    h.classList.toggle('solid', (window.scrollY||document.documentElement.scrollTop) > 4);
    h.classList.toggle('on-dark', band.getBoundingClientRect().bottom > h.offsetHeight+1 || document.documentElement.dataset.khung === 'toi');
  }
  window.lvHeader = set;            // js/khung-cui.js gọi lại khi nền của đoạn khung cửi đổi sáng tối
  addEventListener('scroll', set, {passive:true}); addEventListener('resize', set);
  addEventListener('load', set); set();
})();
(function(){
  var META = {"bong": {"w": 1500, "h": 1129, "rel": 1.0, "exit": [0.5061720430107527, 0.9867139061116031], "exit_dir": [-0.6283090784492311, 0.7779638178850468]}, "coi": {"w": 1500, "h": 912, "rel": 1.0, "entry": [0.9506666666666667, 0.20833333333333334], "exit": [0.992, 0.9418859649122807], "tailattach": [0.4533333333333333, 0.7171052631578947], "entry_dir": [0.9443670728650712, -0.3288933439403377], "exit_dir": [0.969025973681563, 0.24695882719696177]}, "khan": {"w": 1800, "h": 1852, "rel": 1.0, "entry": [0.9784871616932685, 0.02327150084317032], "entry_dir": [0.6786630629630526, -0.7344497579614332], "exit": [0.185, 0.979], "exit_dir": [-0.55, 0.835]}};
  var track = document.getElementById('journey-track');
  var tcv = document.getElementById('thread-canvas'), ctx = tcv.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stages = [].slice.call(track.querySelectorAll('.stage canvas'));
  var keys = ['bong', 'coi', 'khan'];
  var W = 0, CH = 0, dpr = 1, vh = 0, ticking = false, viewTop = 0, viewBot = 0, inkRGB = [58, 42, 32];
  var T1 = null, T2 = null, intro = reduce ? 1 : 0, introStart = 0;

  function clamp(v, a, b){ return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); }
  function ease(u){ return u * u * (3 - 2 * u); }
  function mk(arr){ var y0 = 1e9, y1 = -1e9; for (var i = 1; i < arr.length; i += 2){ if (arr[i] < y0) y0 = arr[i]; if (arr[i] > y1) y1 = arr[i]; } arr.y0 = y0 - 4; arr.y1 = y1 + 4; return arr; }
  function bez(p0, p1, p2, p3, n){ var o = []; for (var i = 0; i <= n; i++){ var t = i / n, u = 1 - t; o.push(u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]); } return o; }

  // ---------- ink colour follows the theme (brown on cream, cream on dark) ----------
  function readInk(){
    try { var m = getComputedStyle(document.getElementById('hanh-trinh-soi')).color.match(/[\d.]+/g); if (m && m.length >= 3){ var l = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; inkRGB = l < 0.4 ? [58, 42, 32] : [+m[0], +m[1], +m[2]]; } } catch (e) {}
  }

  // ---------- one hand-drawn thread (two passes + gentle tremor, smoothed) ----------
  function sk(pts, r, lw, a, seed, toRed){
    if (r <= 0 || pts.length < 4) return;
    if (pts.y1 < viewTop || pts.y0 > viewBot) return;
    var n = pts.length / 2, m = clamp(r) * (n - 1), last = Math.floor(m), f = m - last;
    for (var pass = 0; pass < 2; pass++){
      var sd = seed + pass * 3.1, j = 1.1 * (pass ? 1.3 : 1), ox = pass ? 0.9 : 0, oy = pass ? 0.7 : 0, P = [];
      for (var i = 0; i <= last && i < n; i++){
        P.push(pts[2*i] + ox + j * (Math.sin(i * 0.19 + sd) * 0.65 + Math.sin(i * 0.071 + sd * 2.3) * 0.35),
               pts[2*i+1] + oy + j * (Math.cos(i * 0.17 + sd) * 0.65 + Math.cos(i * 0.083 + sd * 1.7) * 0.35));
      }
      if (f > 0 && last < n - 1){ var q = last + 1, px = P[P.length - 2], py = P[P.length - 1]; P.push(px + (pts[2*q] + ox - px) * f, py + (pts[2*q+1] + oy - py) * f); }
      var cnt = P.length / 2; if (cnt < 2) continue;
      ctx.beginPath(); ctx.moveTo(P[0], P[1]);
      for (var k = 1; k < cnt - 1; k++) ctx.quadraticCurveTo(P[2*k], P[2*k+1], (P[2*k] + P[2*k+2]) / 2, (P[2*k+1] + P[2*k+3]) / 2);
      ctx.lineTo(P[2*cnt-2], P[2*cnt-1]);
      ctx.strokeStyle = 'rgba(' + inkRGB.join(',') + ',' + (pass ? a * 0.45 : a) + ')';
      if (toRed && !pass){            // sợi chỉ cuối ngả dần sang đỏ để nối vào sợi chỉ của đoạn khung cửi
        var g = ctx.createLinearGradient(0, pts[1], 0, pts[2*n-1]);
        g.addColorStop(0, 'rgba(' + inkRGB.join(',') + ',' + a + ')'); g.addColorStop(.75, 'rgb(168,62,70)'); ctx.strokeStyle = g;
      }
      ctx.lineWidth = pass ? lw * 0.65 : lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    }
  }
  // ---------- WebGL reveal of a sketch: R = ink strength, G = the moment each pixel gets drawn ----------
  var VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*0.5+0.5;gl_Position=vec4(a,0.,1.);}';
  var FS = 'precision mediump float;varying vec2 v;uniform sampler2D tx;uniform float p;uniform vec3 col;void main(){vec4 s=texture2D(tx,vec2(v.x,1.-v.y));float vis=clamp((p*1.05-s.g)*28.,0.,1.);float al=s.r*vis;gl_FragColor=vec4(col*al,al);}';
  function initStage(cv, i){
    var st = {cv: cv, p: -1, ready: false, gl: null};
    var img = new Image();
    img.onload = function(){
      var gl = null; try { gl = cv.getContext('webgl', {premultipliedAlpha: true, alpha: true}); } catch (e) {}
      if (!gl){ st.fallback = img; st.ready = true; req(); return; }
      function sh(t, src){ var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }
      var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      st.gl = gl; st.uP = gl.getUniformLocation(pr, 'p'); st.uC = gl.getUniformLocation(pr, 'col'); st.ready = true; req();
    };
    st.load = function(){ if (!img.src) img.src = cv.getAttribute('data-src'); };
    return st;
  }
  var S = stages.map(initStage);
  // ba bản vẽ nặng ~1,5MB: không tranh băng thông với phần đầu trang.
  // Tải khi người xem cuộn gần tới Hành trình, hoặc ngay sau khi trang đã hiện xong, tùy cái nào đến trước.
  var loaded = false;
  function loadAll(){ if (loaded) return; loaded = true; S.forEach(function(st){ st.load(); }); }
  if ('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){ if (es.some(function(e){ return e.isIntersecting; })){ io.disconnect(); loadAll(); } }, {rootMargin: '0px 0px 300px 0px'});
    io.observe(track);
  }
  function afterLoad(){ setTimeout(loadAll, 800); }
  if (document.readyState === 'complete') afterLoad(); else window.addEventListener('load', afterLoad);
  function drawStage(st, p){
    if (!st.ready) return;
    p = clamp(p); var key = Math.round(p * 600) + ':' + inkRGB.join(',');
    if (st.key === key) return; st.key = key;
    if (st.gl){
      var gl = st.gl; gl.viewport(0, 0, st.cv.width, st.cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(st.uP, p); gl.uniform3f(st.uC, inkRGB[0] / 255, inkRGB[1] / 255, inkRGB[2] / 255); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (st.fallback){        // no WebGL: show the finished sketch
      var c2 = st.cv.getContext('2d'), w = st.cv.width, h = st.cv.height; c2.clearRect(0, 0, w, h); c2.drawImage(st.fallback, 0, 0);
      var d = c2.getImageData(0, 0, w, h), px = d.data;
      for (var i = 0; i < px.length; i += 4){ var a = px[i]; px[i] = inkRGB[0]; px[i+1] = inkRGB[1]; px[i+2] = inkRGB[2]; px[i+3] = a; }
      c2.putImageData(d, 0, 0);
    }
  }

  var scenes = [].slice.call(track.querySelectorAll('.scene'));
  var chapters = [].slice.call(track.querySelectorAll('.chapter'));

  // one round, smooth thread: it leaves A along A's own direction and arrives at B coming in against B's outward direction
  function thread(A, dA, B, dB){
    var dist = Math.hypot(B[0] - A[0], B[1] - A[1]), h1 = Math.min(0.5 * dist, 240), h2 = Math.min(0.42 * dist, 200);
    return mk(bez(A, [A[0] + dA[0] * h1, A[1] + dA[1] * h1], [B[0] + dB[0] * h2, B[1] + dB[1] * h2], B, 180));
  }
  function actual(i, name){   // where an anchor really is right now, in track coordinates
    var r = stages[i].getBoundingClientRect(), tr = track.getBoundingClientRect(), m = META[keys[i]][name];
    return [r.left - tr.left + m[0] * r.width, r.top - tr.top + m[1] * r.height];
  }

  // the thread canvas covers the whole track and scrolls with the page (no sticky canvas = no lag against the drawings);
  // its geometry is measured once per resize, only the amount drawn changes with scrolling
  var G = null, offX = 0;
  function measure(){
    var A = actual(0, 'exit'), B = actual(1, 'entry'), C = actual(1, 'exit'), D = actual(2, 'entry');
    G = {A: A, B: B, C: C, D: D,
         T1: thread(A, META.bong.exit_dir, B, META.coi.entry_dir),
         T2: thread(C, META.coi.exit_dir, D, META.khan.entry_dir)};
    // từ góc dưới chiếc khăn lượn ra mép trái màn hình, tới đáy của hành trình
    G.E = actual(2, 'exit'); G.F = [1.25 - offX, CH];
    G.T3 = thread(G.E, META.khan.exit_dir, G.F, [0, -1]);
  }
  function frame(){
    ticking = false;
    if (!G) return;
    var vtop = track.getBoundingClientRect().top;
    viewTop = -10; viewBot = CH + 10;
    var penVp = reduce ? 1e9 : vh * 0.8, pen0 = penVp - vtop;
    readInk();
    // every sketch draws itself as you scroll; the boll starts when it comes up the screen
    var pB = 1;
    if (!reduce){
      var rb = stages[0].getBoundingClientRect(), topAbs = rb.top + window.scrollY, start = Math.max(0, topAbs - vh * 0.75);
      pB = clamp((window.scrollY - start) / (rb.height * 0.95));
    }
    var rC = stages[1].getBoundingClientRect(), rK = stages[2].getBoundingClientRect();
    var pC = reduce ? 1 : clamp((penVp - rC.top) / (rC.height * 0.92)), pK = reduce ? 1 : clamp((penVp - rK.top) / (rK.height * 0.92));
    drawStage(S[0], pB); drawStage(S[1], pC); drawStage(S[2], pK);
    var pp = [pB, pC, pK];
    for (var ci = 0; ci < chapters.length; ci++){ if (reduce || pp[ci] > 0.12) chapters[ci].classList.add('in'); }

    ctx.setTransform(dpr, 0, 0, dpr, offX * dpr, 0); ctx.clearRect(-offX, 0, W, CH);
    var r1 = reduce ? 1 : clamp((pen0 - G.A[1]) / (G.B[1] - G.A[1]));
    if (!reduce) r1 = Math.min(r1, clamp((pB - 0.9) / 0.1));
    var r2 = reduce ? 1 : clamp((pen0 - rC.height * 0.14 - G.C[1]) / (G.D[1] - G.C[1]));
    sk(G.T1, r1, 1.7, 0.95, 5); sk(G.T2, r2, 1.7, 0.95, 17);
    var r3 = reduce ? 1 : Math.min(clamp((pen0 - G.E[1]) / (G.F[1] - G.E[1])), clamp((pK - 0.97) / 0.03));
    sk(G.T3, r3, 2, 0.95, 29, true);
  }
  function req(){ if (!ticking){ ticking = true; requestAnimationFrame(frame); } }
  function size(){
    var cw = tcv.parentNode.clientWidth;
    W = Math.round(cw); CH = Math.round(track.offsetHeight); vh = window.innerHeight;
    offX = track.getBoundingClientRect().left - tcv.parentNode.getBoundingClientRect().left;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    while (W * CH * dpr * dpr > 16e6 && dpr > 1) dpr -= 0.25;
    tcv.width = Math.round(W * dpr); tcv.height = Math.round(CH * dpr);
    measure();
  }
  window.addEventListener('scroll', req, {passive: true});
  window.addEventListener('resize', function(){ size(); req(); });
  window.addEventListener('load', function(){ size(); req(); });
  try { new MutationObserver(function(){ S.forEach(function(s){ s.key = null; }); req(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']}); } catch (e) {}
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(){ S.forEach(function(s){ s.key = null; }); req(); }); } catch (e) {}
  size(); frame();
})();
// nút xem lại: đưa người đọc về đầu hành trình rồi để nét vẽ chạy lại từ đầu
(function(){
  var btn = document.getElementById('replay'), sec = document.getElementById('hanh-trinh-soi');
  if (!btn || !sec) return;
  btn.addEventListener('click', function(){
    var hdr = document.querySelector('header');
    var y = Math.max(0, sec.getBoundingClientRect().top + window.scrollY - (hdr ? hdr.offsetHeight : 0) - 12);
    if (window.lvScroll){ window.lvScroll.sync(); window.lvScroll.to(y); }
    else window.scrollTo(0, y);
  });
})();
