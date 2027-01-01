/* Mã của trang san-pham.html. Danh sách khăn nằm trong js/san-pham-du-lieu.js (window.LV_SP).
   Gồm: dải vải đầu trang, ảnh đủ màu đứng yên giữa màn hình, đổi màu trong lưới,
   cửa sổ từng mẫu khăn và phần xem từng ảnh.
   Mỗi mẫu có đường dẫn riêng (san-pham.html#mau-khan-hoa); nút Quay lại của trình duyệt đóng cửa sổ. */
(function(){
const SP = window.LV_SP; if (!SP) return;
const KHAN = SP.khan, ANH = SP.anh, ALT = SP.alt || {}, THU = '/assets/san-pham/', DAU_HASH = '#mau-', TEN_TRANG = document.title;
const Q = (s, g = document) => g.querySelector(s), QA = (s, g = document) => [...g.querySelectorAll(s)];
const px = v => Math.round(v) + 'px', kep = (v, a, b) => Math.min(b, Math.max(a, v));
const im = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const hep = () => innerWidth <= 760;                      // bố cục điện thoại
const coChuot = matchMedia('(hover:hover)').matches;
const goc = Q('.goc'), quyen = Q('.quyen'), khoi = QA('.khoi'), to = Q('.to');
const man = Q('.man'), cua = Q('.cua'), bong = Q('.bong', cua), kho = Q('.kho-anh', cua), don = Q('.don'), bang = Q('.bang', don);
const nen = QA('.goc > *').filter(e => e !== man && e !== cua && e !== don);   // phần trang nằm dưới cửa sổ

/* ---------- ảnh ---------- */
// ANH[tên] = [rộng, cao, rộng bản vừa, rộng bản nhỏ, cạnh bị cắt hoặc "day" (ảnh gốc, phủ kín khung), lề %]
const lop = n => 'hinh' + (ANH[n][4] === 'day' ? ' day' : [...ANH[n][4]].map(c => ' ' + c).join(''));
// địa chỉ của một ảnh; lúc xem thử trong trang quản trị, ảnh chưa lên web nằm trong SP.tep
const tep = (n, c) => (SP.tep && SP.tep[n] && SP.tep[n][c]) || THU + n + c + '.webp';
const bo = n => tep(n, '-nho') + ' ' + ANH[n][3] + 'w, ' + tep(n, '-vua') + ' ' + ANH[n][2] + 'w, ' + tep(n, '') + ' ' + ANH[n][0] + 'w';
const tiLe = n => { const [w, h, , , c] = ANH[n]; if (c === 'day') return w / h; const m = q => c.includes(q) ? 0 : .01; return (w / (1 - m('l') - m('r'))) / (h / (1 - m('t') - m('b'))); };
function taoAnh(n, alt){ const i = new Image(); i.className = lop(n); i.alt = alt || ''; i.decoding = 'async'; i.width = ANH[n][0]; i.height = ANH[n][1]; if (ANH[n][5]) i.style.setProperty('--p', ANH[n][5] + '%'); return i; }
function tai(n, co){ const i = new Image(); i.sizes = co; i.srcset = bo(n); return i.decode ? i.decode().catch(() => {}) : new Promise(x => { i.onload = i.onerror = x; }); }
// hiện ngay bản nhỏ (đã có sẵn từ lưới), tải xong bản nét thì thay vào đúng chỗ
function netDan(i, n, co){ i.src = tep(n, '-nho'); tai(n, co).then(() => { i.sizes = co; i.srcset = bo(n); }); return i; }
// phần nhìn thấy của một ảnh đặt vừa khung
function hopAnh(e){
  const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (s.objectFit === 'cover' || !e.naturalWidth) return {x: r.left, y: r.top, w: r.width, h: r.height};
  const n = e.naturalWidth / e.naturalHeight; let w = r.width, h = w / n; if (h > r.height){ h = r.height; w = h * n; }
  const p = s.objectPosition.split(' ').map(parseFloat); return {x: r.left + (r.width - w) * p[0] / 100, y: r.top + (r.height - h) * p[1] / 100, w, h};
}

/* ---------- dải vải đầu trang ----------
   1. Ánh sáng: dải gần con trỏ sáng lên, các dải khác tối nhẹ. Lướt nhanh thì chỉ có ánh sáng chạy, vải đứng yên.
   2. Độ rộng: chỉ dải được dừng lại mới từ từ nở ra, mỗi dải có một lò xo riêng nên vị trí không bao giờ nhảy. */
const RONG = 420, NO = 210, MO = .46, TAM = 150;          // độ nở tối đa (px), độ mờ dải khác, tầm sáng quanh con trỏ (px)
let D = [], tongRong = 0, sangChung = 0, dangChay = false, chon = null, u = 0, toc = 0, xc = null, tc = 0;
const DAI = QA('.dai', quyen);
function xepDai(){
  quyen.classList.toggle('chay', !hep());
  const g = quyen.getBoundingClientRect().left, cu = D;
  D = DAI.map((e, i) => { const q = e.getBoundingClientRect(), m = Q('.mieng', e); return {e, m, t: Q('i', m), n: Q(':scope > span', m), s: q.left - g, r: q.width, no: 0, v: 0, l: 0, ...(cu[i] ? {no: cu[i].no, v: cu[i].v, l: cu[i].l} : {})}; });
  let c = 0; D.forEach((d, i) => { d.c = c; c += d.r; d.k = i ? D[i].s - (D[i - 1].s + D[i - 1].r) : 0; }); tongRong = c; veDai();
}
function veDai(){
  if (hep()){ D.forEach(d => [d.m, d.t, d.n].forEach(e => e.removeAttribute('style'))); return; }
  let W = 0; D.forEach(d => { W += d.r + d.no * NO; }); const f = tongRong / W; let x = D[0].s;
  D.forEach(d => { const w = (d.r + d.no * NO) * f, b = (RONG - w) / 2; x += d.k; d.x = x; d.w = w;
    d.m.style.transform = 'translate3d(' + (x - d.s - b).toFixed(2) + 'px,0,0)'; d.m.style.clipPath = 'inset(0 ' + b.toFixed(2) + 'px 0 ' + b.toFixed(2) + 'px)';
    d.t.style.opacity = (sangChung * MO * (1 - d.l)).toFixed(3); d.n.style.transform = 'translate3d(' + b.toFixed(1) + 'px,0,0)'; d.n.style.opacity = kep((d.no - .45) / .4, 0, 1).toFixed(3); x += w; });
}
function chayDai(){
  if (dangChay) return; dangChay = true; let cu = performance.now();
  requestAnimationFrame(function b(n){
    const q = Math.min(.064, Math.max(0, n - cu) / 1000); cu = n; const e = im(), k = chon, ex = a => e ? 1 : 1 - Math.exp(-q / a); let song = false;
    toc *= Math.exp(-q / .1); if (toc < 5) toc = 0; else song = k != null;             // con trỏ còn lướt nhanh thì chưa cho dải nào nở
    const cham = kep((800 - toc) / 550, 0, 1), m = k == null ? 0 : 1;
    sangChung += (m - sangChung) * ex(m ? .16 : .34); if (Math.abs(m - sangChung) > .003) song = true; else sangChung = m;
    D.forEach((d, i) => { const dt = i === k ? cham : 0;
      if (e){ d.no = dt; d.v = 0; } else { const o = 9.5, z = d.no - dt, y = (d.v + o * z) * q, g = Math.exp(-o * q); d.no = dt + (z + y) * g; d.v = (d.v - o * y) * g; }
      let L = 0; if (k != null){ const a = i === k ? 0 : Math.max(0, Math.max(d.c - u, u - d.c - d.r)), h = Math.max(0, 1 - a / TAM); L = i === k ? 1 : h * h * (3 - 2 * h) * .8; }
      d.l += (L - d.l) * ex(L > d.l ? .07 : .36);
      if (Math.abs(L - d.l) > .003 || Math.abs(dt - d.no) > .0008 || Math.abs(d.v) > .004) song = true; else { d.l = L; d.no = dt; d.v = 0; } });
    veDai(); if (song) requestAnimationFrame(b); else dangChay = false;
  });
}
function roi(){ chon = null; xc = null; chayDai(); }
quyen.addEventListener('mousemove', e => {
  if (hep()) return; if (e.target.closest('.nhan')){ roi(); return; }
  const x = e.clientX - quyen.getBoundingClientRect().left; let k = 0; D.forEach((d, i) => { if (x >= d.s) k = i; }); const d = D[k]; u = d.c + kep(x - d.s, 0, d.r); chon = k;
  const t = performance.now(); if (xc != null) toc = Math.max(toc, Math.min(3000, Math.abs(x - xc) / Math.max(4, t - tc) * 1000)); xc = x; tc = t; chayDai();
});
quyen.addEventListener('mouseleave', roi);
DAI.forEach((e, i) => { e.addEventListener('focus', () => { if (!e.matches(':focus-visible') || hep()) return; u = D[i].c + D[i].r / 2; chon = i; chayDai(); }); e.addEventListener('blur', roi); });
new ResizeObserver(() => { if (!dangChay && cua.hidden) xepDai(); }).observe(quyen);
xepDai();
// lúc đầu chỉ tải lát hẹp đang nhìn thấy; con trỏ vào phần đầu trang mới tải ảnh đủ, dải gần con trỏ trước
const vaiDu = new Set();
function taiVai(i){ const e = DAI[i]; vaiDu.add(i); const a = new Image(); a.alt = ''; a.src = tep(KHAN[e.dataset.ma].vai, ''); return a.decode().then(() => { Q('i', e).before(a); }, () => {}); }
function tiepVai(){ const c = chon == null ? 0 : chon; let g = -1; DAI.forEach((_, i) => { if (!vaiDu.has(i) && (g < 0 || Math.abs(i - c) < Math.abs(g - c))) g = i; }); if (g >= 0) taiVai(g).then(tiepVai); }
if (coChuot) Q('.mo-trang').addEventListener('mousemove', () => { if (!hep()) for (let i = 0; i < 4; i++) tiepVai(); }, {once: true});
DAI.forEach((e, i) => e.addEventListener('focus', () => { if (!hep() && !vaiDu.has(i)) taiVai(i); }));

/* ---------- ảnh đủ màu đứng yên giữa màn hình ---------- */
const CO_LON = '(max-width:760px) 100vw, 35vw', DAU = khoi.map(s => s.dataset.dau);
const tranh = {[Q('.tranh', to).dataset.ma]: Q('.tranh', to)};
let mauLon = Q('.tranh', to).dataset.ma, luotLon = 0, henLon = 0, trenO = false;
function gachTen(){ QA('.khan[data-ma]').forEach(a => { const g = a.closest('.khoi'); a.classList.toggle('dang', a.dataset.ma === mauLon && QA('.khan', g).length > 1); }); }
// tải xong mới đổi, và chờ một nhịp ngắn để lướt ngang lưới không làm ảnh nháy
function doiLon(ma, tre){
  clearTimeout(henLon); const v = ++luotLon;
  const lam = async () => {
    if (ma === mauLon || hep()) return; const n = KHAN[ma].ben;
    if (!tranh[ma]){ await tai(n, CO_LON); if (v !== luotLon) return; const s = document.createElement('span'), i = taoAnh(n); s.className = 'tranh'; i.sizes = CO_LON; i.srcset = bo(n); i.src = tep(n, '-vua'); s.append(i); to.append(s); tranh[ma] = s; if (i.decode) await i.decode().catch(() => {}); s.getBoundingClientRect(); }
    if (v !== luotLon) return;
    tranh[mauLon].classList.remove('mo'); tranh[ma].classList.add('mo'); mauLon = ma; to.dataset.ma = ma; to.setAttribute('href', DAU_HASH + ma); to.setAttribute('aria-label', 'Các màu của ' + KHAN[ma].ten); gachTen();
  };
  if (tre) henLon = setTimeout(lam, tre); else lam();
}
to.dataset.ma = mauLon; gachTen();

/* ---------- hàng tên các dòng khăn (dưới ảnh lớn; trên điện thoại là hàng trượt ngang dưới thanh đầu trang) ---------- */
const LOI = [QA('.loi a'), QA('.loi-dt a')], loiDt = Q('.loi-dt'); let dongNay = -1, choCuon = 0;
function cuon(){ if (choCuon) return; choCuon = requestAnimationFrame(() => { choCuon = 0; const H = innerHeight; let n = -1; khoi.forEach((s, i) => { if (s.getBoundingClientRect().top <= H * .45) n = i; });
  if (n === dongNay) return; dongNay = n; LOI.forEach(L => L.forEach((a, i) => { const d = i === Math.max(0, n); a.classList.toggle('day', d); if (d) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }));
  if (hep()){ const a = LOI[1][Math.max(0, n)]; loiDt.scrollTo({left: a.offsetLeft - (loiDt.clientWidth - a.offsetWidth) / 2, behavior: im() ? 'auto' : 'smooth'}); } if (!trenO) doiLon(DAU[Math.max(0, n)]); }); }
addEventListener('scroll', cuon, {passive: true}); addEventListener('resize', cuon); cuon();
function toiDong(id){
  const s = document.getElementById(id); if (!s) return; const y = Math.max(0, s.getBoundingClientRect().top + scrollY - (hep() ? parseFloat(getComputedStyle(s).scrollMarginTop) || 0 : 0));
  history.replaceState(history.state, '', '#' + id);
  if (window.lvScroll && !im()){ window.lvScroll.sync(); window.lvScroll.to(y); } else scrollTo({top: y, behavior: im() ? 'auto' : 'smooth'});
}
// điện thoại: chạm vào dải vải cũng tới dòng khăn đó, như chạm vào nhãn
QA('.dong', quyen).forEach(g => Q('.dais', g).addEventListener('click', () => { if (hep()) toiDong(Q('.nhan', g).hash.slice(1)); }));
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const a = e.target.closest('a[href^="#"]'); if (!a) return;
  if (a.classList.contains('ke')){ e.preventDefault(); sangMau(a.dataset.ma, a.classList.contains('truoc') ? -1 : 1); return; }
  if (a.dataset.ma){ e.preventDefault(); const ma = a.dataset.ma, t = a.classList.contains('to') ? KHAN[ma].ben : a.dataset.khoa || null; mo(ma, a, {cs: t ? 0 : mauO[ma] || 0, khoa: t}); return; }
  if (khoi.some(s => '#' + s.id === a.hash)){ e.preventDefault(); toiDong(a.hash.slice(1)); if (a.classList.contains('nhay')) Q(a.hash + ' .khan').focus({preventScroll: true}); }
}, true);

/* ---------- đổi màu trong lưới: chuột vào thì đổi lần lượt, chuột ra thì về màu đầu ---------- */
const mauO = {}; let vong = null, henVong = 0;
function hienMau(o, j){ QA('.hinh', o).forEach((i, k) => i.classList.toggle('ro', k === j)); mauO[o.dataset.ma] = j; }
function raO(){ trenO = false; clearTimeout(henVong); if (vong){ hienMau(vong, 0); vong = null; } }
QA('.khan').forEach(o => {
  const ma = o.dataset.ma, k = KHAN[ma], chinh = !o.dataset.khoa;
  o.addEventListener('focus', () => { if (o.matches(':focus-visible')) doiLon(ma); });
  if (!coChuot) return;
  o.addEventListener('mouseenter', () => { raO(); trenO = true; doiLon(ma, 90); if (!chinh || k.vong < 2 || im()) return; vong = o; const khung = Q('.khung', o);
    if (!o.dataset.du){ o.dataset.du = 1; k.mau.slice(1, k.vong).forEach(m => { const i = taoAnh(m[0]); i.sizes = Q('.hinh', khung).sizes; i.srcset = Q('.hinh', khung).srcset ? bo(m[0]).split(', ').slice(0, 2).join(', ') : ''; i.src = tep(m[0], '-nho'); khung.append(i); }); }
    const buoc = () => { if (vong !== o) return; const c = ((mauO[ma] || 0) + 1) % k.vong, i = QA('.hinh', o)[c]; if (!i.complete || !i.naturalWidth){ henVong = setTimeout(buoc, 120); return; } hienMau(o, c); henVong = setTimeout(buoc, 1050); };
    clearTimeout(henVong); henVong = setTimeout(buoc, 320); });
  o.addEventListener('mouseleave', raO);
});

/* ---------- cửa sổ của từng mẫu khăn ---------- */
const CO_CHINH = '(max-width:760px) 100vw, 31vw', CO_HANG = '(max-width:760px) 60vw, 34vw';
const THU_TU = Object.keys(KHAN);
let dangMo = null, cs = 0, nguon = null, khoaNguon = null, dangDong = false, henDong = 0, danhSach = [], muonDong = false;
// chỗ xuất phát của cửa sổ: đúng khung ảnh khăn hoặc đúng dải vải vừa bấm
function cho(ma, mau){
  const n = nguon, W = innerWidth, H = innerHeight, kh = n.matches('.to,.to-nho') ? n : Q('.khung', n); let r; bong.textContent = '';
  if (kh){ r = kh.getBoundingClientRect(); const t = khoaNguon || KHAN[ma].mau[mau][0], i = taoAnh(t), s = Q('.tranh.mo .hinh', kh) || Q('.hinh.ro', kh) || Q('.hinh', kh); i.src = s && s.currentSrc && s.currentSrc.includes('/' + t) ? s.currentSrc : tep(t, '-nho'); bong.append(i); }
  else { const d = D[DAI.indexOf(n)], g = quyen.getBoundingClientRect(), q = n.getBoundingClientRect(), a = !hep(), x = a ? g.left + d.x : q.left, w = a ? d.w : q.width; r = {left: x, right: x + w, top: q.top, bottom: q.bottom, width: w, height: q.height};
    const i = new Image(); i.alt = ''; i.className = 'vaidai'; i.src = tep(KHAN[ma].vai, ''); i.style.left = px(-(RONG - w) / 2); bong.append(i); }
  const p = v => Math.max(0, v).toFixed(1) + 'px', c = cua.style; c.setProperty('--tren', p(r.top)); c.setProperty('--phai', p(W - r.right)); c.setProperty('--duoi', p(H - r.bottom)); c.setProperty('--trai', p(r.left));
  Object.assign(bong.style, {left: r.left.toFixed(1) + 'px', top: r.top.toFixed(1) + 'px', width: r.width.toFixed(1) + 'px', height: r.height.toFixed(1) + 'px'});
}
function nutAnh(n, j, a, them){ const b = document.createElement('button'); b.type = 'button'; b.className = 'anh' + them; b.style.setProperty('--a', a); b.setAttribute('aria-label', 'Xem riêng ảnh: ' + (ALT[n] || KHAN[dangMo].ten + (n === KHAN[dangMo].ben ? ', đủ ' + KHAN[dangMo].mau.length + ' màu' : ''))); b.addEventListener('click', () => moDon(b.classList.contains('chinh') ? cs : j)); return b; }
function chonMau(j){
  cs = j; const k = KHAN[dangMo], c = Q('.chinh', kho); Q('.ten-mau', cua).textContent = k.mau[j][1];
  QA('.o', cua).forEach((o, i) => { o.classList.toggle('chon', i === j); o.setAttribute('aria-pressed', i === j); });
  let i = Q('[data-j="' + j + '"]', c); if (!i){ i = netDan(taoAnh(k.mau[j][0], k.ten + ', màu ' + k.mau[j][1].toLowerCase()), k.mau[j][0], CO_CHINH); i.dataset.j = j; c.append(i); i.getBoundingClientRect(); }
  QA('.hinh', c).forEach(e => e.classList.toggle('ro', e === i)); c.setAttribute('aria-label', 'Xem riêng ' + k.ten + ', màu ' + k.mau[j][1].toLowerCase());
  QA('.hoi', cua).forEach(a => { a.href = 'lien-he.html?mau=' + encodeURIComponent(k.ten) + '&mau-sac=' + encodeURIComponent(k.mau[j][1].toLowerCase()) + '#loi-nhan'; });
}
const doSo = v => String(v).replace('.', ',');
const coBen = k => !k.mau.some(m => m[0] === k.ben);   // mẫu mới có thể chưa có ảnh đủ các màu
function dien(ma, j){
  const k = KHAN[ma]; dangMo = ma; danhSach = k.mau.map(m => m[0]).concat(coBen(k) ? k.ben : [], k.hang.flat().map(i => i[0]));
  Q('#cua-ten').textContent = k.ten; Q('.ten-chat', cua).textContent = k.chat; Q('.chat', cua).hidden = !k.chat;
  const loi = Q('.mo-ta', cua), chuyen = Q('.chuyen', cua); loi.textContent = k.loi || (k.goi ? k.goi + '.' : ''); loi.hidden = !loi.textContent;
  chuyen.hidden = !k.link; if (k.link){ chuyen.textContent = k.link[0]; chuyen.href = k.link[1]; }
  Q('.cac-co', cua).replaceChildren(...k.co.map(([r, d, g, ten]) => { const o = document.createElement('div'), h = document.createElement('i'), t = document.createElement('b'); const z = ten ? .92 : 1.9; h.style.cssText = '--w:' + d * z + ';--h:' + r * z; t.textContent = ten || doSo(r) + ' × ' + doSo(d) + ' cm'; o.append(h, t); if (ten){ const c = document.createElement('em'); c.textContent = doSo(r) + ' × ' + doSo(d) + ' cm'; o.append(c); } if (g){ const n = document.createElement('em'); n.textContent = 'Nặng ' + g; o.append(n); } return o; }));
  Q('.bang-mau', cua).replaceChildren(...k.mau.map((m, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'o'; b.title = m[1]; b.setAttribute('aria-label', m[1]); b.style.background = m[2]; b.addEventListener('click', () => chonMau(i)); return b; }));
  const nc = k.mau.length, hang = (L, tong) => { const h = document.createElement('div'); h.className = 'hang'; h.style.cssText = '--tong:' + tong.toFixed(2) + ';--so:' + L.length; h.append(...L); return h; };
  const chinh = nutAnh('', 0, .8, ' chinh'), ben = nutAnh(k.ben, nc, .86, ' phu'), ib = taoAnh(k.ben, ALT[k.ben] || k.ten + ', đủ ' + nc + ' màu'); ib.sizes = CO_HANG; ib.srcset = bo(k.ben); ib.src = tep(k.ben, '-nho'); ben.append(ib);
  const B = coBen(k); let j0 = B ? nc : nc - 1; const R = k.hang.map(L => hang(L.map(([n, a]) => { const b = nutAnh(n, ++j0, a, ' phu'), i = taoAnh(n, ALT[n]); i.loading = 'lazy'; i.sizes = CO_HANG; i.srcset = bo(n); i.src = tep(n, '-nho'); b.append(i); return b; }), L.reduce((v, i) => v + i[1], 0)));
  // mẫu đứng trước và mẫu đứng sau: ảnh thật của khăn kèm mũi nhọn chỉ hướng, tới cuối danh sách thì vòng lại
  const N = THU_TU.length, vt = THU_TU.indexOf(ma);
  [['.truoc', THU_TU[(vt + N - 1) % N], 'Mẫu trước: '], ['.sau', THU_TU[(vt + 1) % N], 'Mẫu sau: ']].forEach(([c, m, chu]) => { const a = Q('.ke' + c, cua), n = KHAN[m].mau[0][0], i = taoAnh(n); i.src = tep(n, '-nho'); a.dataset.ma = m; a.setAttribute('href', DAU_HASH + m); a.setAttribute('aria-label', chu + KHAN[m].ten); a.title = KHAN[m].ten; Q('.o-ke', a).replaceChildren(i); });
  // trên điện thoại, link hỏi mua và hai nút này nhắc lại sau ảnh cuối
  const cuoi = document.createElement('div'); cuoi.className = 'cuoi-dt'; cuoi.append(Q('.hoi', cua).cloneNode(true), Q('.ke-mau', cua).cloneNode(true));
  kho.replaceChildren(B ? hang([chinh, ben], 1.66) : hang([chinh], .8), ...R, cuoi); chonMau(j);
  // ảnh nào tải chậm thì hiện dần lên, không bật ra đột ngột
  QA('.phu .hinh', kho).forEach(i => { if (i.complete && i.naturalWidth) return; i.style.opacity = 0; const h = () => { i.style.opacity = ''; }; i.addEventListener('load', h, {once: true}); i.addEventListener('error', h, {once: true}); });
}
function mo(ma, el, {cs: j = 0, khoa = null, lichSu = true} = {}){
  if (dangMo && !dangDong) return; clearTimeout(henDong); if (dangDong) xongDong();
  raO(); const ngay = !el; nguon = el || Q('#' + CSS.escape(khoiCua(ma)) + ' .khan[data-ma="' + ma + '"]'); khoaNguon = khoa; dien(ma, j); cho(ma, j);
  // khoá cuộn nhưng giữ nguyên chỗ của thanh cuộn, để trang phía sau không xê dịch
  const g = document.documentElement, s = innerWidth - g.clientWidth; g.style.overflow = 'hidden'; if (s > 0) goc.style.paddingRight = s + 'px';
  [man, cua].forEach(e => { e.classList.remove('dong-lai'); e.classList.toggle('ngay', ngay); e.hidden = false; }); cua.scrollTop = 0; nen.forEach(e => { e.inert = true; });
  if (lichSu) history.pushState({lv: 'mau', ma}, '', DAU_HASH + ma); document.title = KHAN[ma].ten + ' — Khăn Bông Lý Vinh';
  setTimeout(() => { if (dangMo === ma && don.hidden) (ngay ? cua : Q('.thoat', cua)).focus({preventScroll: true}); }, 60);
}
// sang thẳng mẫu trước hoặc mẫu sau: khăn cũ trôi đi, khăn mới trôi vào từ phía vừa bấm; nút Quay lại vẫn đóng cửa sổ như cũ
let dangSang = false;
function sangMau(ma, huong){
  if (!dangMo || dangDong || dangSang || !KHAN[ma]) return; dangSang = true;
  const P = [...QA('.cua-chu > :not(.hieu):not(.ke-mau)', cua), kho], x = 36 * huong, nut = document.activeElement && document.activeElement.classList.contains('ke');
  const thay = () => { dien(ma, 0); cua.scrollTop = 0; khoaNguon = null; nguon = Q('.khan[data-ma="' + ma + '"]', document.getElementById(khoiCua(ma))); history.replaceState(history.state && history.state.lv ? {...history.state, ma} : null, '', DAU_HASH + ma); document.title = KHAN[ma].ten + ' — Khăn Bông Lý Vinh';
    (nut && !hep() ? Q('.cua-chu .ke' + (huong < 0 ? '.truoc' : '.sau'), cua) : cua).focus({preventScroll: true}); dangSang = false; };
  if (im() || !cua.animate){ thay(); return; }
  Promise.all(P.map(e => e.animate([{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'translateX(' + -x + 'px)'}], {duration: 170, easing: 'ease-in', fill: 'forwards'}).finished)).then(A => {
    thay(); A.forEach(a => a.cancel()); P.forEach(e => e.animate([{opacity: 0, transform: 'translateX(' + x + 'px)'}, {opacity: 1, transform: 'none'}], {duration: 460, easing: 'cubic-bezier(.16,1,.3,1)'})); });
}
const khoiCua = ma => khoi.find(s => Q('.khan[data-ma="' + ma + '"]', s)).id;
function xongDong(){ dangDong = false; [man, cua].forEach(e => { e.hidden = true; e.classList.remove('dong-lai'); }); kho.replaceChildren(); document.documentElement.style.overflow = ''; goc.style.paddingRight = ''; nen.forEach(e => { e.inert = false; }); dangMo = null; if (nguon) nguon.focus({preventScroll: true}); }
function dong(){
  if (!dangMo || dangDong) return; dangDong = true; document.title = TEN_TRANG; [man, cua].forEach(e => e.classList.remove('ngay'));
  if (nguon.classList.contains('dai')){ chon = null; sangChung = 0; D.forEach(d => { d.no = d.v = d.l = 0; }); veDai(); }
  // chỗ bấm lúc mở đã trôi khỏi màn hình (mở bằng đường dẫn): cuộn tới đó trước
  const q = nguon.getBoundingClientRect(); if (q.bottom < 40 || q.top > innerHeight - 40) nguon.scrollIntoView({block: 'center', behavior: 'instant'});
  cho(dangMo, 0); [man, cua].forEach(e => e.classList.add('dong-lai')); henDong = setTimeout(xongDong, im() ? 0 : 620);
}
function yeuCauDong(){ if (!dangMo || dangDong) return; const s = history.state; if (s && s.lv && !s.goc){ muonDong = true; history.back(); } else { history.replaceState(null, '', location.pathname + location.search); dong(); } }
Q('.thoat', cua).addEventListener('click', yeuCauDong);
[cua, don, man].forEach(e => e.addEventListener('wheel', v => v.stopPropagation(), {passive: true}));   // js/smooth-scroll.js không giành nấc lăn chuột trong cửa sổ

/* ---------- xem từng ảnh ---------- */
let d = -1, tatDon = false, phong = false, tl = 2.6, tam = {x: 0, y: 0}, keo = null, henDon = 0, nguonDon = null;
const anhGoc = j => { const n = KHAN[dangMo].mau.length; return j < n ? Q('.chinh .ro', kho) : Q('.hinh', QA('.phu', kho)[j - n]); };
const oDon = () => Q('.o-don', bang.children[d]);
const oLat = j => 'translate3d(' + (-100 * j) + '%, 0px, 0px)';
function napLat(j){ const l = bang.children[j]; if (!l || Q('.o-don', l)) return; const n = danhSach[j], o = document.createElement('div'), m = KHAN[dangMo].mau, i = taoAnh(n, ALT[n] || KHAN[dangMo].ten + (j < m.length ? ', màu ' + m[j][1].toLowerCase() : n === KHAN[dangMo].ben ? ', đủ ' + m.length + ' màu' : '')); i.draggable = false; o.className = 'o-don'; o.style.setProperty('--a', tiLe(n).toFixed(3)); i.style.removeProperty('--p');
  const s = anhGoc(j); i.src = j === d && s && s.currentSrc ? s.currentSrc : tep(n, '-vua'); const t = new Image(); t.src = tep(n, ''); if (t.decode) t.decode().then(() => { i.src = t.src; }, () => {}); o.append(i); Q('.o-lat', l).append(o); }
function capNhat(){ Q('.dem span', don).textContent = (d + 1) + ' / ' + danhSach.length; Q('.lui', don).disabled = d <= 0; Q('.toi', don).disabled = d >= danhSach.length - 1; [d, d - 1, d + 1].forEach(napLat); }
function moDon(j){
  clearTimeout(henDon); d = j; tatDon = false; const n = nguonDon = anhGoc(j), r = hopAnh(n);
  bang.replaceChildren(...danhSach.map(() => { const l = document.createElement('div'); l.className = 'lat'; l.innerHTML = '<div class="o-lat"></div>'; return l; })); bang.style.transition = 'none'; bang.style.transform = oLat(j); don.classList.remove('tat', 'phong'); don.hidden = false; cua.inert = true; capNhat(); bang.getBoundingClientRect(); bang.style.transition = '';
  history.pushState({lv: 'anh', ma: dangMo}, '', location.hash);
  const bay = (l = 0) => { const m = oDon(), a = m && Q('img', m); if (!a || !a.complete || !a.naturalWidth){ if (l < 40 && d === j) requestAnimationFrame(() => bay(l + 1)); return; }
    Q('.thoat', don).focus({preventScroll: true}); if (im() || !m.animate) return; const q = hopAnh(a), k = m.getBoundingClientRect(), s = Math.max(r.w / q.w, r.h / q.h), X = k.left + k.width / 2, Y = k.top + k.height / 2; n.style.visibility = 'hidden';
    m.animate([{transform: 'translate(' + (r.x + r.w / 2 - X - (q.x + q.w / 2 - X) * s) + 'px,' + (r.y + r.h / 2 - Y - (q.y + q.h / 2 - Y) * s) + 'px) scale(' + s + ')'}, {transform: 'none'}], {duration: 560, easing: 'cubic-bezier(.22,1,.36,1)'}).onfinish = () => { n.style.visibility = ''; }; };
  requestAnimationFrame(() => bay());
}
function dongDon(){
  if (d < 0 || tatDon) return; tatDon = true; const m = oDon(), n = anhGoc(d); m.style.transform = ''; phong = false; don.classList.remove('phong'); don.classList.add('tat'); cua.inert = false; n.scrollIntoView({block: 'nearest', behavior: 'instant'});
  const xong = () => { n.style.visibility = ''; don.hidden = true; don.classList.remove('tat'); bang.replaceChildren(); d = -1; tatDon = false; if (!cua.hidden) n.closest('button').focus({preventScroll: true}); }; if (im() || !m.animate){ xong(); return; }
  m.style.transition = 'none'; const q = hopAnh(Q('img', m)), k = m.getBoundingClientRect(), r = hopAnh(n), s = Math.max(r.w / q.w, r.h / q.h), X = k.left + k.width / 2, Y = k.top + k.height / 2; n.style.visibility = 'hidden';
  m.animate([{transform: 'none'}, {transform: 'translate(' + (r.x + r.w / 2 - X - (q.x + q.w / 2 - X) * s) + 'px,' + (r.y + r.h / 2 - Y - (q.y + q.h / 2 - Y) * s) + 'px) scale(' + s + ')'}], {duration: 460, easing: 'cubic-bezier(.5,0,.15,1)', fill: 'forwards'}); henDon = setTimeout(xong, 450);
}
const yeuCauDongDon = () => { if (d >= 0 && !tatDon) history.back(); };
function sang(b){ const j = kep(d + b, 0, danhSach.length - 1); if (tatDon) return; thuNho(); bang.style.transition = ''; bang.style.transform = oLat(j); if (j !== d){ d = j; if (j < KHAN[dangMo].mau.length) chonMau(j); capNhat(); } }
function neo(x, y){ const m = oDon(); if (!m) return; const q = m.parentNode.getBoundingClientRect(); m.style.transform = 'translate(' + ((q.left + q.width / 2 - x) * (tl - 1)).toFixed(1) + 'px,' + ((q.top + q.height / 2 - y) * (tl - 1)).toFixed(1) + 'px) scale(' + tl + ')'; }
function phongTo(x, y){ phong = true; don.classList.add('phong'); Q('.dem em', don).textContent = ''; tam = {x, y}; neo(x, y); }
function thuNho(){ const m = oDon(); if (m) m.style.transform = ''; phong = false; don.classList.remove('phong'); }
don.addEventListener('pointerdown', e => { if (e.target.closest('button') || tatDon) return; keo = {x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, dy: 0, i: !!e.target.closest('.o-don'), g: phong ? {...tam} : null}; try { don.setPointerCapture(e.pointerId); } catch (_) {} });
don.addEventListener('pointermove', e => {
  if (phong){ if (e.pointerType === 'mouse' && !keo){ tam = {x: e.clientX, y: e.clientY}; neo(tam.x, tam.y); } else if (keo && keo.g){ keo.dx = e.clientX - keo.x; keo.dy = e.clientY - keo.y; tam = {x: kep(keo.g.x - keo.dx / (tl - 1), 0, innerWidth), y: kep(keo.g.y - keo.dy / (tl - 1), 0, innerHeight)}; neo(tam.x, tam.y); } return; }
  if (!keo) return; keo.dx = e.clientX - keo.x; keo.dy = e.clientY - keo.y; if (Math.abs(keo.dx) < 6) return; const n = danhSach.length, ri = (d === 0 && keo.dx > 0) || (d === n - 1 && keo.dx < 0) ? .3 : 1; bang.style.transition = 'none'; bang.style.transform = 'translate3d(calc(' + (-100 * d) + '% + ' + (keo.dx * ri).toFixed(1) + 'px), 0px, 0px)';
});
function thaKeo(e){
  const k = keo; keo = null; if (!k || tatDon) return;
  if (Math.abs(k.dx) < 6 && Math.abs(k.dy) < 6){ if (e.type === 'pointercancel') return; if (phong) thuNho(); else { const r = oDon() && oDon().getBoundingClientRect(); if (k.i && r && k.x >= r.left && k.x <= r.right && k.y >= r.top && k.y <= r.bottom) phongTo(k.x, k.y); else yeuCauDongDon(); } return; }
  if (phong) return; const v = k.dx / Math.max(1, performance.now() - k.t); sang(Math.abs(k.dx) > innerWidth * .16 || Math.abs(v) > .45 ? (k.dx < 0 ? 1 : -1) : 0);
}
don.addEventListener('pointerup', thaKeo); don.addEventListener('pointercancel', thaKeo);
Q('.lui', don).addEventListener('click', () => sang(-1)); Q('.toi', don).addEventListener('click', () => sang(1)); Q('.thoat', don).addEventListener('click', yeuCauDongDon);
addEventListener('keydown', e => { if (d >= 0){ if (e.key === 'ArrowRight') sang(1); else if (e.key === 'ArrowLeft') sang(-1); else if (e.key === 'Escape'){ if (phong) thuNho(); else yeuCauDongDon(); } } else if (e.key === 'Escape') yeuCauDong(); else if (dangMo && !dangDong && !e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')){ const t = e.key === 'ArrowLeft', a = Q('.cua-chu .ke' + (t ? '.truoc' : '.sau'), cua); sangMau(a.dataset.ma, t ? -1 : 1); } });

/* ---------- đường dẫn và nút Quay lại ---------- */
addEventListener('popstate', () => {
  const s = history.state || {}; if (d >= 0 && s.lv !== 'anh') dongDon();
  if (muonDong && s.lv){ history.back(); return; } muonDong = false;
  if (dangMo && !s.lv) dong(); else if (!dangMo && s.lv && KHAN[s.ma]) mo(s.ma, null, {lichSu: false});
});
addEventListener('hashchange', tuDuongDan);
function tuDuongDan(){
  let h = location.hash; if (h === '#khan-soi-soi') h = DAU_HASH + 'khan-soi-soi-modal';                    // đường dẫn cũ từ trang chủ
  const ma = h.startsWith(DAU_HASH) ? h.slice(DAU_HASH.length) : ''; if (!KHAN[ma] || dangMo) return;
  // mở bằng đường dẫn: ghi lại để đóng ảnh phóng to thì vẫn còn cửa sổ khăn, và đóng cửa sổ thì không rời trang
  const s = history.state; if (s && s.lv === 'anh') history.replaceState({lv: 'mau', ma}, '', h); else if (!s || !s.lv) history.replaceState({lv: 'mau', ma, goc: true}, '', h);
  const o = Q('.khan[data-ma="' + ma + '"]'); o.scrollIntoView({block: 'center', behavior: 'instant'}); if (window.lvScroll) window.lvScroll.sync(); mo(ma, null, {lichSu: false});
}
tuDuongDan();
})();
