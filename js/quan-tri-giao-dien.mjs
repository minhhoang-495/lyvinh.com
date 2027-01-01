/* Trang quản trị: các mảnh giao diện dùng chung. Tạo phần tử, hình nhỏ, tin nhắn ở góc, hộp thoại, kéo thả. */

// h('div', {lop: 'x', onclick: f}, con, [con]) -> phần tử. Chữ luôn được chèn dạng chữ, không bao giờ thành mã
const THUOC_TINH = new Set(['value', 'checked', 'disabled', 'hidden', 'selected', 'draggable', 'multiple']);
export function h(the, tt, ...con){
  const e = document.createElement(the);
  for (const [k, v] of Object.entries(tt || {})){
    if (v == null) continue; if (k === 'lop') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'kieu') e.style.cssText = v; else if (THUOC_TINH.has(k)) e[k] = v; else if (v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...con.flat(9).filter(x => x != null && x !== false)); return e;
}
const HINH = {
  keo: '<circle cx="7" cy="5" r="1.6"/><circle cx="13" cy="5" r="1.6"/><circle cx="7" cy="10" r="1.6"/><circle cx="13" cy="10" r="1.6"/><circle cx="7" cy="15" r="1.6"/><circle cx="13" cy="15" r="1.6"/>',
  them: '<path d="M10 4v12M4 10h12"/>', dong: '<path d="M5 5l10 10M15 5 5 15"/>', lui: '<path d="M12 4.5 6.5 10l5.5 5.5"/>',
  cat: '<path d="M6 2.5V14h11.5M2.5 6H14v11.5"/>', xoa: '<path d="M4 6h12M8 6V4h4v2M5.5 6l.7 10h7.6l.7-10"/>',
  hoan: '<path d="M4 8.5h8a4 4 0 0 1 0 8H8M7 5.5l-3 3 3 3"/>', lai: '<path d="M16 8.5H8a4 4 0 0 0 0 8h4M13 5.5l3 3-3 3"/>',
  xoay: '<path d="M15.5 6.5A6.5 6.5 0 1 0 16.5 11M16 2.8v4h-4"/>', anh: '<path d="M3 4.5h14v11H3zM3 13l4-4 3.5 3.5L13 10l4 3.5"/>', ba: '<path d="M4.5 10h.01M10 10h.01M15.5 10h.01" stroke-width="2.8"/>'
};
export function hi(t){ const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('class', 'hi'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = HINH[t]; return s; }

/* ---------- tin nhắn ở góc ---------- */
let henBao = 0;
export function bao(chu, {nut = null, lam = null, lau = 6000} = {}){
  const o = document.getElementById('bao'); clearTimeout(henBao); const d = h('div', null, h('span', null, chu), nut && h('button', {type: 'button', lop: 'nut', onclick: () => { o.replaceChildren(); lam(); }}, nut));
  // hộp thoại đang mở che mọi thứ bên dưới: đưa tin nhắn vào trong hộp
  ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(o); o.replaceChildren(d); henBao = setTimeout(() => o.replaceChildren(), lau);
}

/* ---------- hộp thoại ---------- */
// than(hop) trả về các phần tử; chan là hàng nút dưới cùng
export function moHop({tieu, than, chan = null, lop = '', khiDong = null}){
  const id = 'hop-' + Math.random().toString(36).slice(2), hop = h('dialog', {lop, 'aria-labelledby': id}, h('div', {lop: 'hop-dau'}, h('h2', {id}, tieu), h('button', {type: 'button', lop: 'nut-o', 'aria-label': 'Đóng', onclick: () => hop.close()}, hi('dong'))), h('div', {lop: 'hop-than'}), h('div', {lop: 'hop-chan', hidden: !chan}));
  hop.dat = (t, c) => { hop.querySelector('.hop-than').replaceChildren(...[t].flat(9).filter(Boolean)); const d = hop.querySelector('.hop-chan'), C = [c].flat(9).filter(Boolean); d.hidden = !C.length; d.replaceChildren(...C); };
  hop.addEventListener('close', () => { const b = document.getElementById('bao'); if (hop.contains(b)) document.body.append(b); hop.remove(); if (khiDong) khiDong(); }, {once: true}); document.body.append(hop); hop.dat(than, chan); hop.showModal(); return hop;
}

/* ---------- kéo thả ---------- */
/* Mỗi danh sách là một phần tử có data-nhom="tên nhóm"; mỗi món có data-xep="mã" và một nút .tay.
   Chuột kéo được từ bất kỳ chỗ nào trên món, ngón tay kéo bằng nút .tay (để vẫn cuộn trang được).
   Phím: chọn nút .tay rồi bấm mũi tên. Xong thì gọi KHI[nhóm](mã, danh sách đích, vị trí mới). */
const KHI = {}; export const khiXep = (nhom, f) => { KHI[nhom] = f; };
const it = () => matchMedia('(prefers-reduced-motion:reduce)').matches, mon = o => [...o.children].filter(x => x.dataset.xep);
function truotCho(ds, lam){ const A = it() ? [] : ds.flatMap(o => [...o.children]).map(e => [e, e.getBoundingClientRect()]); lam(); A.forEach(([e, a]) => { const b = e.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top; if ((x || y) && e.animate) e.animate([{transform: `translate(${x}px,${y}px)`}, {transform: 'none'}], {duration: 200, easing: 'cubic-bezier(.16,1,.3,1)'}); }); }
let K = null;
addEventListener('pointerdown', e => {
  if (e.button || K) return; const m = e.target.closest('[data-xep]'); if (!m) return; const tay = e.target.closest('.tay');
  if (!tay && (e.pointerType !== 'mouse' || e.target.closest('input,select,textarea,.khong-keo'))) return; K = {m, x: e.clientX, y: e.clientY, id: e.pointerId, tay};
});
function batDau(){
  const r = K.m.getBoundingClientRect(), b = K.m.cloneNode(true); K.dx = K.x - r.left; K.dy = K.y - r.top; b.className += ' bong-keo'; b.removeAttribute('data-xep'); b.inert = true; Object.assign(b.style, {width: r.width + 'px', height: r.height + 'px', left: r.left + 'px', top: r.top + 'px'});
  K.b = b; K.nhom = K.m.parentNode.dataset.nhom; K.ds = [...document.querySelectorAll('[data-nhom="' + K.nhom + '"]')]; K.cu = [K.m.parentNode, K.m.nextSibling]; K.m.classList.add('cho-trong'); document.documentElement.classList.add('dang-keo'); document.body.append(b); cuonMep();
}
function datCho(){
  const d = K.ds.find(o => { const r = o.getBoundingClientRect(); return K.px >= r.left - 20 && K.px <= r.right + 20 && K.py >= r.top - 24 && K.py <= r.bottom + 24; }); if (!d) return;
  const M = mon(d).filter(x => x !== K.m), doc = d.dataset.doc != null; let truoc = null;
  // món đầu tiên đứng sau con trỏ, tính theo từng hàng
  for (const x of M){ const r = x.getBoundingClientRect(); if (doc ? K.py < r.top + r.height / 2 : K.py < r.top || (K.py <= r.bottom + 12 && K.px < r.left + r.width / 2)){ truoc = x; break; } }
  if (!truoc) truoc = M.length ? M[M.length - 1].nextElementSibling : d.firstElementChild; if (truoc === K.m) truoc = K.m.nextElementSibling;
  if (K.m.parentNode === d && K.m.nextElementSibling === truoc) return; truotCho(K.m.parentNode === d ? [d] : [K.m.parentNode, d], () => d.insertBefore(K.m, truoc));
}
function cuonMep(){ if (!K || !K.b) return; const t = 90, v = K.py < t + 40 ? (K.py - t - 40) / 9 : K.py > innerHeight - t ? (K.py - innerHeight + t) / 9 : 0; if (v){ scrollBy(0, v); datCho(); } requestAnimationFrame(cuonMep); }
addEventListener('pointermove', e => {
  if (!K || e.pointerId !== K.id) return; K.px = e.clientX; K.py = e.clientY; if (!K.b){ if (Math.hypot(K.px - K.x, K.py - K.y) < 6) return; getSelection().removeAllRanges(); batDau(); }
  e.preventDefault(); K.b.style.transform = `translate(${K.px - K.x}px,${K.py - K.y}px)`; datCho();
}, {passive: false});
function thoi(luu){
  const k = K; K = null; if (!k || !k.b) return; k.b.remove(); k.m.classList.remove('cho-trong'); document.documentElement.classList.remove('dang-keo');
  const chan = e => { e.preventDefault(); e.stopPropagation(); }; addEventListener('click', chan, true); setTimeout(() => removeEventListener('click', chan, true), 60);   // thả tay không tính là bấm vào mẫu
  if (!luu){ k.cu[0].insertBefore(k.m, k.cu[1]); return; } KHI[k.nhom](k.m.dataset.xep, k.m.parentNode, mon(k.m.parentNode).indexOf(k.m));
}
addEventListener('pointerup', e => { if (K && e.pointerId === K.id) thoi(true); }); addEventListener('pointercancel', e => { if (K && e.pointerId === K.id) thoi(false); });
addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('[data-xep]')) e.preventDefault(); });
addEventListener('keydown', e => {
  if (K && K.b && e.key === 'Escape'){ e.preventDefault(); thoi(false); return; } const t = e.target.closest && e.target.closest('.tay'), b = {ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1}[e.key]; if (!t || !b) return; e.preventDefault();
  const m = t.closest('[data-xep]'), o = m.parentNode, M = mon(o), i = M.indexOf(m) + b; if (i < 0 || i >= M.length) return; const nhom = o.dataset.nhom, ma = m.dataset.xep; KHI[nhom](ma, o, i);
  const n = document.querySelector(`[data-nhom="${nhom}"] [data-xep="${CSS.escape(ma)}"] .tay`); if (n) n.focus(); document.getElementById('doc-vi-tri').textContent = 'Vị trí ' + (i + 1) + ' trên ' + M.length;
});
export const tay = ten => h('button', {type: 'button', lop: 'tay', title: 'Kéo để đổi chỗ', 'aria-label': 'Đổi chỗ ' + ten + '. Kéo, hoặc bấm phím mũi tên'}, hi('keo'));
document.body.append(h('p', {id: 'doc-vi-tri', lop: 'an-chu', 'aria-live': 'polite'}));
