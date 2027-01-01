/* Trang quản trị: đọc ảnh, chỉnh khung, nén thành các cỡ web đang dùng. Mọi việc làm ngay trong trình duyệt. */
import {h, hi} from './quan-tri-giao-dien.mjs';

const GOC_TOI_DA = 3200;                       // cạnh dài của ảnh gốc giữ lại trong nháp, đủ để cắt lại mà vẫn nét
const kep = (v, a, b) => Math.min(b, Math.max(a, v));
const vai = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const but = c => { const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return x; };
const nen = (c, kieu, q) => new Promise((x, l) => c.toBlob(b => b ? x(b) : l(new Error('Không nén được ảnh.')), kieu, q));

// Safari chưa nén được .webp: báo ngay, không để ảnh hỏng lên web
let duocNen = null;
export async function nenDuoc(){ if (duocNen == null) duocNen = (await nen(vai(2, 2), 'image/webp', .8).catch(() => ({}))).type === 'image/webp'; return duocNen; }

// đọc tệp thành canvas đã xoay đúng chiều máy ảnh ghi
export async function docAnh(tep){
  const u = URL.createObjectURL(tep), i = new Image(); i.src = u;
  try { await i.decode(); } catch (_) { throw new Error(/hei[cf]/i.test(tep.type + (tep.name || '')) ? 'Trình duyệt không mở được ảnh HEIC của iPhone. Xuất ảnh sang JPG rồi thêm lại.' : 'Không mở được ảnh "' + (tep.name || '') + '". Dùng ảnh JPG, PNG hoặc WebP.'); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
  const t = Math.min(1, GOC_TOI_DA / Math.max(i.naturalWidth, i.naturalHeight)), c = vai(i.naturalWidth * t, i.naturalHeight * t), x = but(c); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); return c;
}
export const giuGoc = c => nen(c, 'image/jpeg', .93);
function xoay(c, q){ q = ((q % 4) + 4) % 4; if (!q) return c; const r = vai(q % 2 ? c.height : c.width, q % 2 ? c.width : c.height), x = but(r); x.translate(r.width / 2, r.height / 2); x.rotate(q * Math.PI / 2); x.drawImage(c, -c.width / 2, -c.height / 2); return r; }

/* Khung cắt: {x, y} tâm khung và w bề rộng khung, tính trên ảnh đã xoay; ty tỉ lệ rộng trên cao; q số lần xoay phải.
   Khung to hơn ảnh thì phần dư là lề, tô theo màu mép ảnh nếu mép sáng, không thì trắng. */
const vuaPhu = (c, ty) => Math.min(c.width, c.height * ty), vuaCa = (c, ty) => Math.max(c.width, c.height * ty);
export const khungPhu = (c, ty) => ({x: c.width / 2, y: c.height / 2, w: vuaPhu(c, ty), ty, q: 0});
const khungLe = (c, ty, le = 0) => ({x: c.width / 2, y: c.height / 2, w: vuaCa(c, ty) / (1 - 2 * le), ty, q: 0});
function giuTrong(c, k){ const cao = k.w / k.ty, g = (v, can, d) => can <= d ? kep(v, can / 2, d - can / 2) : kep(v, d - can / 2, can / 2); k.x = g(k.x, k.w, c.width); k.y = g(k.y, cao, c.height); return k; }
function mauMep(c){
  const n = 40, x = vai(n, n).getContext('2d', {willReadFrequently: true}), P = []; x.drawImage(c, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, o = (u, v) => P.push(d.slice((v * n + u) * 4, (v * n + u) * 4 + 3)); for (let i = 0; i < n; i++){ o(i, 0); o(i, n - 1); o(0, i); o(n - 1, i); }
  const g = [0, 1, 2].map(i => P.map(p => p[i]).sort((a, b) => a - b)[P.length >> 1]); return Math.min(...g) > 205 ? 'rgb(' + g + ')' : '#fff';
}
function ve(c, goc, k, le){
  const x = but(c), s = c.width / k.w; x.fillStyle = le; x.fillRect(0, 0, c.width, c.height);
  // thu nhỏ nhiều thì giảm dần từng nửa, không bị răng cưa ở sợi vải
  let g = goc, t = s; while (t < .5 && g.width > 64){ const m = vai(g.width / 2, g.height / 2); but(m).drawImage(g, 0, 0, m.width, m.height); g = m; t *= 2; }
  x.drawImage(g, c.width / 2 - k.x * s, c.height / 2 - k.y * s, goc.width * s, goc.height * s);
}

/* ---------- xuất ---------- */
const WEBP = (c, q) => nen(c, 'image/webp', q);
export async function xuatAnh(goc, k){
  const c0 = xoay(goc, k.q), le = mauMep(c0), dai = Math.max(k.w, k.w / k.ty), co = L => { const d = Math.max(Math.min(L, dai), Math.min(L, 600)); return k.ty >= 1 ? [d, d / k.ty] : [d * k.ty, d]; };
  const lam = async (L, q) => { const c = vai(...co(L)); ve(c, c0, k, le); return [c, await WEBP(c, q)]; };
  const [a, A] = await lam(1400, .84), [b, B] = await lam(900, .8), [d, C] = await lam(600, .78);
  return {tep: {'': A, '-vua': B, '-nho': C}, so: [a.width, a.height, b.width, d.width, 'day'], ty: Math.round(a.width / a.height * 1000) / 1000, nen: mauChu(c0, k)};
}
// dải vải đầu trang: bản đủ 576 × 864, lát giữa cho máy tính, bản thấp cho điện thoại
export async function xuatVai(goc, k){
  const c0 = xoay(goc, k.q), a = vai(576, 864); ve(a, c0, {...k, ty: 576 / 864}, mauMep(c0));
  const b = vai(400, 864); but(b).drawImage(a, 88, 0, 400, 864, 0, 0, 400, 864); const c = vai(448, 300); but(c).drawImage(a, 0, 239, 576, 386, 0, 0, 448, 300);
  return {tep: {'': await WEBP(a, .8), '-hep': await WEBP(b, .78), '-nho': await WEBP(c, .76)}, hep: 400};
}
// màu chiếm nhiều nhất ở giữa khung, bỏ qua nền trắng: gợi ý cho ô màu
function mauChu(c, k){
  const s = vai(48, 48), x = s.getContext('2d', {willReadFrequently: true}), w = Math.min(k.w, c.width) * .7, cao = Math.min(k.w / k.ty, c.height) * .7; x.drawImage(c, k.x - w / 2, k.y - cao / 2, w, cao, 0, 0, 48, 48);
  const d = x.getImageData(0, 0, 48, 48).data, O = new Map(); for (let i = 0; i < d.length; i += 4){ const [r, g, b] = [d[i], d[i + 1], d[i + 2]], n = Math.min(r, g, b); if (n > 225) continue; const o = [r >> 5, g >> 5, b >> 5].join(), t = O.get(o) || [0, 0, 0, 0]; t[0]++; t[1] += r; t[2] += g; t[3] += b; O.set(o, t); }
  const t = [...O.values()].sort((a, b) => b[0] - a[0])[0]; return t ? '#' + t.slice(1).map(v => Math.round(v / t[0]).toString(16).padStart(2, '0')).join('').toUpperCase() : '#EFECE6';
}

/* ---------- hộp chỉnh khung ---------- */
/* goc: canvas ảnh gốc. ty: tỉ lệ cố định, hoặc null thì cho chọn. khung: lần chỉnh trước. Trả về khung, hoặc null nếu bấm Hủy. */
export function chinhKhung({goc, ty = null, khung = null, le = null, tieu, loi}){
  return new Promise(tra => {
    const tuDo = ty == null, tyGoc = kep(goc.width / goc.height, .5, 2); let k = khung ? {...khung} : le != null ? khungLe(goc, ty, le) : khungPhu(goc, ty || tyGoc), c0 = xoay(goc, k.q), mep = mauMep(c0), xong = null;
    const c = h('canvas', {tabindex: 0, role: 'img', 'aria-label': 'Khung ảnh. Kéo để dời, lăn chuột hoặc dùng thanh trượt để phóng to. Phím mũi tên cũng dời được.'}), x = c.getContext('2d'), o = h('div', {lop: 'cat-o'}, c);
    const nho = () => vuaCa(c0, k.ty) * 1.5, lon = () => vuaPhu(c0, k.ty) / 5, sang = v => lon() * Math.pow(nho() / lon(), 1 - v), ve100 = () => 1 - Math.log(k.w / lon()) / Math.log(nho() / lon());
    const truot = h('input', {type: 'range', min: 0, max: 1000, step: 1, id: 'cat-phong', oninput: () => { k.w = sang(truot.value / 1000); hien(true); }}), chuY = h('p', {lop: 'giup chu-y', hidden: true}, 'Ảnh ở mức này hơi nhỏ, lên web có thể không nét. Thu nhỏ lại hoặc dùng ảnh gốc lớn hơn.');
    const TY = [['Dọc', .8], ['Vuông', 1], ['Ngang', 1.5], ['Như ảnh gốc', null]], nutTy = TY.map(([t, v]) => h('button', {type: 'button', lop: 'nut', onclick: () => { const m = v ?? kep(c0.width / c0.height, .5, 2); k = {...k, ty: m, w: vuaPhu(c0, m), x: c0.width / 2, y: c0.height / 2}; hien(); }}, t));
    const keTy = () => nutTy.forEach((b, i) => b.setAttribute('aria-pressed', Math.abs(k.ty - (TY[i][1] ?? -9)) < .004 || (TY[i][1] == null && !TY.some(t => t[1] && Math.abs(t[1] - k.ty) < .004))));
    let cho = 0;
    function hien(giuTruot){
      giuTrong(c0, k); if (!giuTruot) truot.value = Math.round(ve100() * 1000); if (tuDo) keTy(); chuY.hidden = Math.max(k.w, k.w / k.ty) >= 820; c.style.setProperty('--a', k.ty); o.style.setProperty('--a', k.ty);
      if (cho) return; cho = requestAnimationFrame(() => { cho = 0; const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * d)); if (c.width !== w || c.height !== Math.round(w / k.ty)){ c.width = w; c.height = Math.round(w / k.ty); } const s = c.width / k.w; x.imageSmoothingQuality = 'high'; x.fillStyle = mep; x.fillRect(0, 0, c.width, c.height); x.drawImage(c0, c.width / 2 - k.x * s, c.height / 2 - k.y * s, c0.width * s, c0.height * s); });
    }
    // phóng quanh đúng chỗ con trỏ
    function phong(t, px, py){ const r = c.getBoundingClientRect(), u = (px - r.left) / r.width - .5, v = (py - r.top) / r.height - .5, m = kep(k.w * t, lon(), nho()); k.x += u * (k.w - m); k.y += v * (k.w - m) / k.ty; k.w = m; hien(); }
    const tro = new Map(); let chum = 0;
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); tro.set(e.pointerId, [e.clientX, e.clientY]); chum = 0; });
    c.addEventListener('pointermove', e => {
      const p = tro.get(e.pointerId); if (!p) return; const s = k.w / c.getBoundingClientRect().width;
      if (tro.size === 1){ k.x -= (e.clientX - p[0]) * s; k.y -= (e.clientY - p[1]) * s; hien(); tro.set(e.pointerId, [e.clientX, e.clientY]); return; }
      tro.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...tro.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (chum) phong(chum / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); chum = d;
    });
    ['pointerup', 'pointercancel'].forEach(t => c.addEventListener(t, e => { tro.delete(e.pointerId); chum = 0; }));
    c.addEventListener('wheel', e => { e.preventDefault(); phong(Math.exp(kep(e.deltaY, -120, 120) * .0016), e.clientX, e.clientY); }, {passive: false});
    c.addEventListener('keydown', e => { const b = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key]; if (!b) return; e.preventDefault(); k.x -= b[0] * k.w * .02; k.y -= b[1] * k.w * .02; hien(); });
    const nut = (chu, f) => h('button', {type: 'button', lop: 'nut', onclick: f}, chu);
    const hop = h('dialog', {lop: 'cat', 'aria-labelledby': 'cat-tieu'},
      h('div', {lop: 'hop-dau'}, h('h2', {id: 'cat-tieu'}, tieu || 'Chỉnh khung ảnh'), h('button', {type: 'button', lop: 'nut-o', 'aria-label': 'Hủy', onclick: () => hop.close()}, hi('dong'))),
      h('div', {lop: 'cat-than'}, o, h('div', {lop: 'cat-ben'},
        h('p', {lop: 'giup'}, loi || 'Kéo ảnh để dời. Phần nằm trong khung là phần khách sẽ thấy.'),
        h('div', {lop: 'o'}, h('label', {for: 'cat-phong'}, 'Phóng to'), truot),
        h('div', {lop: 'nhom'}, nut('Phủ kín khung', () => { k.w = vuaPhu(c0, k.ty); k.x = c0.width / 2; k.y = c0.height / 2; hien(); }), nut('Thấy cả ảnh', () => { k = {...khungLe(c0, k.ty, .03), q: k.q}; hien(); }), h('button', {type: 'button', lop: 'nut', onclick: () => { const q = (k.q + 1) % 4; c0 = xoay(goc, q); mep = mauMep(c0); k = {...khungPhu(c0, tuDo ? 1 / k.ty : k.ty), q}; hien(); }}, hi('xoay'), 'Xoay')),
        tuDo ? h('div', {lop: 'o'}, h('span', {lop: 'nhan'}, 'Hình khung'), h('div', {lop: 'nhom'}, nutTy)) : null, chuY)),
      h('div', {lop: 'hop-chan'}, h('button', {type: 'button', lop: 'nut', onclick: () => hop.close()}, 'Hủy'), h('button', {type: 'button', lop: 'nut chinh', onclick: () => { xong = k; hop.close(); }}, 'Dùng ảnh này')));
    const ro = new ResizeObserver(() => hien()); hop.addEventListener('close', () => { ro.disconnect(); hop.remove(); tra(xong); }, {once: true});
    document.body.append(hop); hop.showModal(); ro.observe(o); hien(); c.focus({preventScroll: true});
  });
}
