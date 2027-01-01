/* Trang quản trị sản phẩm (/quan-tri).
   Bản nháp D sửa trên máy, tự lưu trong trình duyệt (IndexedDB). Bấm "Đăng lên web" thì ảnh mới và cong-cu/san-pham.json
   được ghi vào GitHub trong một lần, Cloudflare tự dựng lại web.
   js/dung-san-pham.mjs      dựng trang Sản phẩm (dùng chung với lúc Cloudflare dựng web), kiểm tra, ghi san-pham.json
   js/quan-tri-github.mjs    khóa, tải, đăng
   js/quan-tri-anh.mjs       đọc ảnh, chỉnh khung, nén
   js/quan-tri-giao-dien.mjs phần tử, hộp thoại, kéo thả */
import {dung, kiemTra, vietJson, doiKieuCu, dongHien, daDu, coChu, vongMau, THU} from './dung-san-pham.mjs';
import {KHO, TAO_KHOA, docKhoa, coKhoa, quenKhoa, nhanKhoa, taiDanhSach, cacBan, cacTepAnh, dang, choWeb} from './quan-tri-github.mjs';
import {nenDuoc, docAnh, giuGoc, khungPhu, chinhKhung, xuatAnh, xuatVai} from './quan-tri-anh.mjs';
import {h, hi, bao, moHop, khiXep, tay} from './quan-tri-giao-dien.mjs';

const Q = (s, g = document) => g.querySelector(s), khung = Q('#khung'), dau = Q('#dau');
let D = null, G = null;            // bản nháp đang sửa, bản đang có trên web
let maG = '', dauG = '';           // mã của san-pham.json và của bản GitHub mà bản nháp này bắt đầu từ đó
const MOI = new Map();             // ảnh vừa thêm: tên -> {vai, tep: {'': blob, ...}, url, goc: blob ảnh gốc, k: khung cắt}
let trangChu = new Set();          // các mẫu đang được giới thiệu ở trang chủ
let trangThai = '', lech = null;
const gio = d => { const t = new Date(d), h2 = v => String(v).padStart(2, '0'); return h2(t.getHours()) + ':' + h2(t.getMinutes()) + ' ngày ' + h2(t.getDate()) + '/' + h2(t.getMonth() + 1) + '/' + t.getFullYear(); };
const chep = x => JSON.parse(JSON.stringify(x));

/* ---------- nháp trong trình duyệt ---------- */
const db = new Promise(x => { try { const r = indexedDB.open('lv-quan-tri', 1); r.onupgradeneeded = () => { r.result.createObjectStore('nhap'); r.result.createObjectStore('anh'); }; r.onsuccess = () => x(r.result); r.onerror = () => x(null); } catch (_) { x(null); } });
async function cat(kho, f, ghi = true){ const d = await db; if (!d) return null; return new Promise(x => { try { const t = d.transaction(kho, ghi ? 'readwrite' : 'readonly'), r = f(t.objectStore(kho)); t.oncomplete = () => x(r && r.result); t.onerror = t.onabort = () => x(null); } catch (_) { x(null); } }); }
let henLuu = 0;
function luuNhap(){ clearTimeout(henLuu); henLuu = setTimeout(() => { const doi = khacNhau(); cat('nhap', s => doi ? s.put({van: JSON.stringify(D), goc: maG, luc: Date.now()}, 'D') : s.delete('D')); }, 250); }
const luuAnh = (n, a) => cat('anh', s => s.put({vai: a.vai, tep: a.tep, goc: a.goc, k: a.k}, n));
async function docNhap(){
  const d = await cat('nhap', s => s.get('D'), false); if (!d) { await cat('anh', s => s.clear()); return null; }
  const K = await cat('anh', s => s.getAllKeys(), false) || [], V = await cat('anh', s => s.getAll(), false) || []; K.forEach((n, i) => ganAnh(n, V[i])); return d;
}
function ganAnh(n, a){ a.url = Object.fromEntries(Object.entries(a.tep).map(([c, b]) => [c, URL.createObjectURL(b)])); MOI.set(n, a); }

/* ---------- sửa, hoàn tác ---------- */
const LUI = [], TOI = []; let gopCu = '';
const khacNhau = () => JSON.stringify(D) !== JSON.stringify(G);
// gop: các lần gõ liên tiếp trong cùng một ô tính là một bước hoàn tác. ve: false khi đang gõ, để không mất con trỏ
function sua(f, {gop = '', ve: v = true} = {}){
  const t = JSON.stringify(D); f(D); if (JSON.stringify(D) === t) return false; if (!gop || gop !== gopCu){ LUI.push(t); if (LUI.length > 100) LUI.shift(); } TOI.length = 0; gopCu = gop; luuNhap(); if (v) ve(); else { veDau(); veThieu(); } return true;
}
function nhay(A, B){ if (!A.length) return; B.push(JSON.stringify(D)); D = JSON.parse(A.pop()); gopCu = ''; luuNhap(); const m = maDangSua(); if (m && !tim(m)) location.hash = ''; ve(); }
const hoanTac = () => nhay(LUI, TOI), lamLai = () => nhay(TOI, LUI);
addEventListener('keydown', e => { if (!D || !(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('dialog[open]')) return; const p = e.key.toLowerCase(), o = e.target.closest && e.target.closest('input,textarea'); if (o && o.type !== 'checkbox') return; if (p === 'z' && !e.shiftKey){ e.preventDefault(); hoanTac(); } else if (p === 'y' || (p === 'z' && e.shiftKey)){ e.preventDefault(); lamLai(); } });
addEventListener('focusout', () => { gopCu = ''; });

/* ---------- tra cứu ---------- */
function tim(ma, X = D){ for (const g of X.dong){ const i = g.khan.findIndex(k => k.ma === ma); if (i >= 0) return {g, k: g.khan[i], i}; } return null; }
const timDong = id => D.dong.find(g => g.id === id);
const slug = s => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'khan';
const GIU = new Set(['ki-lung', 'khan-lau-dau', 'khan-soi-soi', 'lien-he', 'menu-chinh', 'order-pill', 'cua-ten']);   // tên đã dùng trong trang Sản phẩm
function maMoi(ten, co){ const s = slug(ten); let m = s, i = 2; while (co(m) || GIU.has(m)) m = s + '-' + i++; return m; }
let dem = 0; const tenAnh = ma => ma + '-' + Date.now().toString(36) + (dem++).toString(36);   // tên luôn mới, vì trình duyệt nhớ ảnh cũ cả năm
const anhCua = k => [...(k.mau || []).map(m => m.anh), k.ben, ...(k.khac || []).map(x => x[0])].filter(Boolean);

/* ---------- ảnh trên trang ---------- */
const KHO_ANH = new Map();   // giữ lại phần tử ảnh giữa hai lần vẽ, để ảnh không nháy
function the(cho, n, c = '-nho', lop = null){
  const key = cho + '|' + n + c; let i = KHO_ANH.get(key); if (i) return i;
  const m = MOI.get(n), s = D.anh[n]; i = h('img', {alt: '', draggable: false, lop: lop ?? ('hinh' + (!s || s[4] === 'day' ? ' day' : [...s[4]].map(x => ' ' + x).join(''))), kieu: s && s[5] != null ? '--p:' + s[5] + '%' : '', src: m ? m.url[c] : THU + n + c + '.webp'});
  // ảnh vừa đăng mà web chưa cập nhật xong: lấy thẳng từ GitHub
  i.addEventListener('error', () => { if (m || i.dataset.kho) return; i.dataset.kho = 1; i.src = 'https://raw.githubusercontent.com/' + KHO + '/' + dauG + THU + n + c + '.webp'; }); KHO_ANH.set(key, i); return i;
}

/* ---------- thanh đầu ---------- */
function veDau(){
  dau.hidden = !D; if (!D) return; const n = khacNhau() ? cacThayDoi().length || 1 : 0;
  const mo = Q('.them-viec>div', dau), dangMo = mo && !mo.hidden;
  const viec = (chu, lam, tat = false) => h('button', {type: 'button', lop: 'nut', disabled: tat, onclick: () => { dongMenu(); lam(); }}, chu);
  const menu = h('div', {hidden: !dangMo, id: 'menu-khac'}, viec('Các bản đã đăng', moBan), viec('Bỏ bản nháp', boNhap, !n), h('a', {lop: 'nut', href: '/san-pham', target: '_blank', rel: 'noopener'}, 'Mở trang Sản phẩm'), viec(coKhoa() ? 'Xóa khóa khỏi máy này' : 'Nhập khóa GitHub', () => { if (coKhoa()){ quenKhoa(); veDau(); bao('Đã xóa khóa khỏi máy này. Bản nháp vẫn còn.'); } else moKhoa(); }));
  const nutMenu = h('button', {type: 'button', lop: 'nut-o', title: 'Việc khác', 'aria-label': 'Việc khác', 'aria-expanded': String(!!dangMo), 'aria-controls': 'menu-khac', onclick: () => { menu.hidden = !menu.hidden; nutMenu.setAttribute('aria-expanded', String(!menu.hidden)); }}, hi('ba'));
  const tt = trangThai === 'cho' ? (n ? 'Web đang cập nhật. ' + n + ' thay đổi mới chưa đăng' : 'Đã đăng. Web đang cập nhật, thường mất khoảng một phút.') : trangThai === 'loi' ? 'Cloudflare báo lỗi khi dựng bản vừa đăng. Web vẫn chạy bản trước.' : trangThai === 'lau' ? 'Web cập nhật lâu hơn thường lệ. Mở lại trang này sau ít phút để kiểm tra.' : n ? n + ' thay đổi chưa đăng, đã tự lưu trên máy này' : trangThai === 'xong' ? 'Web đã cập nhật' : 'Chưa có thay đổi nào';
  dau.replaceChildren(...[h('img', {lop: 'logo', src: '/assets/logo-white.webp', alt: 'Lý Vinh', width: 280, height: 74}), h('span', {lop: 'ten-trang'}, 'Quản trị sản phẩm'), h('span', {lop: 'tt', role: 'status'}, tt),
    h('button', {type: 'button', lop: 'nut-o', title: 'Hoàn tác (Ctrl+Z)', 'aria-label': 'Hoàn tác', disabled: !LUI.length, onclick: hoanTac}, hi('hoan')), h('button', {type: 'button', lop: 'nut-o', title: 'Làm lại (Ctrl+Y)', 'aria-label': 'Làm lại', disabled: !TOI.length, onclick: lamLai}, hi('lai')),
    h('div', {lop: 'them-viec'}, nutMenu, menu), h('button', {type: 'button', lop: 'nut', onclick: () => xemThu()}, 'Xem thử'), h('button', {type: 'button', lop: 'nut chinh', disabled: !n, onclick: moDang}, 'Đăng lên web'), trangThai === 'cho' && h('i', {lop: 'chi'})].filter(Boolean));
}
function dongMenu(){ const m = Q('#menu-khac'); if (m && !m.hidden){ m.hidden = true; Q('[aria-controls=menu-khac]').setAttribute('aria-expanded', 'false'); } }
addEventListener('pointerdown', e => { if (!e.target.closest('.them-viec')) dongMenu(); }); addEventListener('keydown', e => { if (e.key === 'Escape') dongMenu(); });

/* ---------- điều hướng: danh sách và trang sửa từng mẫu ---------- */
const maDangSua = () => { const m = decodeURIComponent(location.hash.slice(1)); return m && D && tim(m) ? m : ''; };
let cuonDs = 0, manCu = null;
function ve(){
  if (!D) return; const m = maDangSua(), y = scrollY, f = document.activeElement, id = f && f.id; veDau(); khung.replaceChildren(m ? veMau(m) : veDanhSach());
  if (manCu !== m){ const tuMau = manCu; manCu = m; scrollTo(0, m ? 0 : cuonDs); if (!m && tuMau){ const a = Q('[data-xep="' + CSS.escape(tuMau) + '"]>a'); if (a) a.focus({preventScroll: true}); } else if (m) Q('h1', khung).focus({preventScroll: true}); } else { scrollTo(0, y); if (id && Q('#' + CSS.escape(id))) Q('#' + CSS.escape(id)).focus({preventScroll: true}); }
  for (const [k, i] of KHO_ANH) if (!i.isConnected) KHO_ANH.delete(k); document.title = (m ? tim(m).k.ten || 'Mẫu chưa đặt tên' : 'Quản trị sản phẩm') + ' — Khăn Bông Lý Vinh';
}
addEventListener('hashchange', () => { if (D) ve(); });
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && !manCu) cuonDs = scrollY; }, true);

/* ---------- danh sách ---------- */
let suaDong = '';
function veDanhSach(){
  const ben = h('aside', {lop: 'ben'}, h('h2', null, 'Dòng khăn'), h('p', {lop: 'giup'}, 'Kéo để đổi thứ tự trên web.'),
    h('ul', {'data-nhom': 'dong', 'data-doc': ''}, D.dong.map(g => h('li', {'data-xep': g.id}, tay(g.ten), h('a', {href: '#', onclick: e => { e.preventDefault(); const s = Q('#dong-' + g.id); s.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start'}); }}, g.ten || 'Chưa đặt tên', h('span', null, String(g.khan.length)))))),
    h('button', {type: 'button', lop: 'nut chu', onclick: themDong}, hi('them'), 'Thêm dòng khăn'));
  return h('div', {lop: 'ds'}, ben, h('div', {lop: 'giua'}, h('h1', {lop: 'an-chu', tabindex: -1}, 'Các mẫu khăn'), veLech(), D.dong.map(veDong)));
}
function veLech(){
  if (!lech) return null;
  return h('div', {lop: 'ghi'}, h('p', null, 'Danh sách khăn trên web đã đổi sau khi bạn bắt đầu bản nháp này. Giữ bản nháp thì lần đăng tới sẽ thay thế những thay đổi đó.'),
    h('div', null, h('button', {type: 'button', lop: 'nut', onclick: () => { const t = lech; lech = null; nhanBan(t); D = chep(G); LUI.length = TOI.length = 0; luuNhap(); ve(); bao('Đã lấy lại bản trên web.'); }}, 'Dùng bản trên web'), h('button', {type: 'button', lop: 'nut', onclick: () => { const t = lech; lech = null; nhanBan(t); luuNhap(); ve(); }}, 'Giữ bản nháp')));
}
function veDong(g){
  const dangSua = suaDong === g.id, id = 'd-' + g.id;
  return h('section', {lop: 'dong-khan', id: 'dong-' + g.id}, h('div', {lop: 'dk-dau'}, h('div', null, h('h2', null, g.ten || 'Dòng chưa đặt tên'), g.mo && h('p', null, g.mo)), !dangSua && h('button', {type: 'button', lop: 'nut chu', onclick: () => { suaDong = g.id; ve(); Q('#' + id + '-ten').focus(); }}, 'Sửa tên và lời giới thiệu')),
    dangSua && h('div', {lop: 'dk-sua'}, oNhap({id: id + '-ten', nhan: 'Tên dòng khăn', gia: g.ten, doi: v => { timDong(g.id).ten = v; }, bat: true}), oNhap({id: id + '-mo', nhan: 'Lời giới thiệu', giup: 'Một câu, hiện dưới tên dòng khăn trên trang Sản phẩm.', gia: g.mo, dai: true, doi: v => { timDong(g.id).mo = v; }}),
      h('div', {lop: 'hang-nut'}, h('button', {type: 'button', lop: 'nut', onclick: () => { suaDong = ''; ve(); }}, 'Xong'), h('button', {type: 'button', lop: 'nut chu do', disabled: g.khan.length > 0, title: g.khan.length ? 'Chuyển hoặc xóa hết mẫu khăn trong dòng này trước' : null, onclick: () => { suaDong = ''; sua(X => { X.dong = X.dong.filter(x => x.id !== g.id); }); bao('Đã xóa dòng ' + (g.ten || 'chưa đặt tên') + '.', {nut: 'Hoàn tác', lam: hoanTac}); }}, 'Xóa dòng khăn này'))),
    h('ul', {lop: 'luoi', 'data-nhom': 'mau', 'data-dong': g.id}, g.khan.map(veThe), h('li', null, h('button', {type: 'button', lop: 'trong', onclick: () => themMau(g.id)}, hi('them'), 'Thêm mẫu khăn'))));
}
function veThe(k){
  const cu = tim(k.ma, G), dau = k.an ? 'Đang ẩn' : !cu ? 'Mới, chưa đăng' : JSON.stringify(cu.k) !== JSON.stringify(k) ? 'Đã sửa, chưa đăng' : '', a0 = k.mau[0] && k.mau[0].anh;
  return h('li', {lop: 'the' + (k.an ? ' an-di' : ''), 'data-xep': k.ma}, h('a', {href: '#' + k.ma, draggable: false}, h('span', {lop: 'khung-anh'}, a0 && the('ds', a0)), h('b', null, k.ten || 'Chưa đặt tên'), h('small', null, k.mau.length ? coChu(k) : 'Chưa có ảnh'), dau && h('small', {lop: 'dau-hieu'}, dau)), tay(k.ten || 'mẫu chưa đặt tên'));
}
khiXep('dong', (id, o, i) => sua(X => { const t = X.dong.findIndex(g => g.id === id), [g] = X.dong.splice(t, 1); X.dong.splice(i, 0, g); }));
const chuyen = (X, ma, id, i) => { const t = tim(ma, X); t.g.khan.splice(t.i, 1); X.dong.find(g => g.id === id).khan.splice(i, 0, t.k); };
khiXep('mau', (ma, o, i) => { if (!sua(X => chuyen(X, ma, o.dataset.dong, i))) ve(); });

function hoiTen({tieu, nhan, goiY, nut, xong}){
  const o = h('input', {type: 'text', id: 'hoi-ten', maxlength: 60, autocomplete: 'off', placeholder: goiY}), gui = e => { e.preventDefault(); const v = o.value.trim(); if (!v){ o.setAttribute('aria-invalid', 'true'); o.focus(); return; } hop.close(); xong(v); };
  const f = h('form', {id: 'hoi', onsubmit: gui}, h('div', {lop: 'o'}, h('label', {for: 'hoi-ten'}, nhan), o)), hop = moHop({tieu, than: f, chan: [h('button', {type: 'button', lop: 'nut', onclick: () => hop.close()}, 'Hủy'), h('button', {type: 'submit', form: 'hoi', lop: 'nut chinh'}, nut)]}); o.focus();
}
function themDong(){ hoiTen({tieu: 'Thêm dòng khăn', nhan: 'Tên dòng khăn', goiY: 'Ví dụ: Khăn Choàng', nut: 'Thêm dòng khăn', xong: ten => { const id = maMoi(ten, m => D.dong.some(g => g.id === m)); suaDong = id; sua(X => { X.dong.push({id, ten, mo: '', khan: []}); }); Q('#dong-' + id).scrollIntoView({block: 'start'}); Q('#d-' + id + '-mo').focus({preventScroll: true}); }}); }
function themMau(id){ hoiTen({tieu: 'Thêm mẫu khăn', nhan: 'Tên mẫu khăn', goiY: 'Ví dụ: Khăn Hoa sen', nut: 'Thêm mẫu khăn', xong: ten => { const ma = maMoi(ten, m => !!tim(m) || !!tim(m, G)); cuonDs = scrollY; sua(X => { X.dong.find(g => g.id === id).khan.push({ma, ten, co: [], chat: '', mau: [], khac: []}); }, {ve: false}); location.hash = ma; }}); }

/* ---------- ô nhập ---------- */
// doi(giá trị): ghi vào bản nháp ngay khi gõ; bat: bắt buộc
function oNhap({id, nhan, giup = null, gia, doi, dai = false, bat = false, goiY = null, ds = null, sauDoi = null, kieu = 'text', max = null}){
  const o = h(dai ? 'textarea' : 'input', {id, type: dai ? null : 'text', value: gia ?? '', placeholder: goiY, list: ds, maxlength: max, inputmode: kieu === 'so' ? 'decimal' : null, autocomplete: 'off', rows: dai ? 3 : null, 'aria-describedby': giup ? id + '-g' : null, 'aria-invalid': bat && !gia ? 'true' : null,
    oninput: () => { const v = o.value.replace(/\s+/g, ' ').trimStart(); if (bat) o.toggleAttribute('aria-invalid', false), v.trim() || o.setAttribute('aria-invalid', 'true'); sua(() => doi(v.trimEnd()), {gop: id, ve: false}); if (sauDoi) sauDoi(v.trimEnd()); }});
  return h('div', {lop: 'o'}, h('label', {for: id}, nhan), o, giup && h('span', {lop: 'giup', id: id + '-g'}, giup));
}
const congTac = (id, chu, giup, bat, doi, tat = false) => h('label', {lop: 'cong-tac', for: id}, h('input', {type: 'checkbox', role: 'switch', id, checked: bat, disabled: tat, onchange: e => doi(e.target.checked)}), h('span', null, h('b', null, chu), giup && h('span', {lop: 'giup'}, giup)));

/* ---------- sửa một mẫu ---------- */
const loiCua = ma => kiemTra(D).filter(r => r.ma === ma);
function veThieu(){ const o = Q('#thieu'); if (!o) return; const m = maDangSua(), L = m ? loiCua(m).filter(r => r.loi) : []; o.hidden = !L.length; o.replaceChildren(h('h3', null, 'Còn thiếu để đăng'), h('ul', null, L.map(r => h('li', null, r.chu)))); }
function veMau(ma){
  const {g, k, i} = tim(ma), K = f => X => f(tim(ma, X).k, X), d = (f, o) => sua(K(f), o), mot = () => tim(ma).k;
  const ten = h('h1', {tabindex: -1}, k.ten || 'Mẫu chưa đặt tên'), thieu = h('div', {lop: 'thieu', id: 'thieu', hidden: true}), L = loiCua(ma).filter(r => r.loi); if (L.length){ thieu.hidden = false; thieu.append(h('h3', null, 'Còn thiếu để đăng'), h('ul', null, L.map(r => h('li', null, r.chu)))); }

  /* các màu */
  const oMau = (m, j) => h('li', {lop: 'o-anh', 'data-xep': String(j)}, oThaAnh({cho: 'mau', n: m.anh, chu: 'Chọn ảnh', nhan: 'Đổi ảnh màu ' + (m.ten || j + 1), nhanTep: f => datMau(ma, j, f[0]), them: j === 0 && h('span', {lop: 'thu-tu'}, 'Ảnh chính')}),
    h('div', {lop: 'viec'}, nutDoi(f => datMau(ma, j, f[0])), nutCat(() => catLai(m.anh, .8, 'Chỉnh khung ảnh màu ' + (m.ten || j + 1), (kk, n) => { kk.mau[j].anh = n; }, ma)), nutXoa('Xóa màu ' + (m.ten || j + 1), () => { d(kk => { kk.mau.splice(j, 1); }); bao('Đã xóa màu ' + (m.ten || '') + '.', {nut: 'Hoàn tác', lam: hoanTac}); }), tay('màu ' + (m.ten || j + 1))),
    h('div', {lop: 'o-mau khong-keo'}, h('button', {type: 'button', lop: 'nen', kieu: 'background:' + m.nen, title: 'Đổi màu của ô chọn màu', 'aria-label': 'Đổi màu của ô chọn màu ' + (m.ten || j + 1), onclick: () => chonNen(ma, j)}), h('input', {type: 'text', id: 'mau-' + j, value: m.ten, placeholder: 'Tên màu', 'aria-label': 'Tên màu thứ ' + (j + 1), maxlength: 30, autocomplete: 'off', 'aria-invalid': m.ten ? null : 'true', oninput: e => { const v = e.target.value.trim(); v ? e.target.removeAttribute('aria-invalid') : e.target.setAttribute('aria-invalid', 'true'); d(kk => { kk.mau[j].ten = v; }, {gop: 'mau' + j, ve: false}); }})));
  const mau = h('section', {lop: 'phan'}, h('h2', null, 'Các màu'), h('p', {lop: 'giup'}, 'Mỗi màu một ảnh, khung dọc 4:5. Màu đứng đầu là ảnh khách thấy trên lưới, kéo để đổi. Ô vuông nhỏ là ô chọn màu trong cửa sổ khăn.'),
    h('ul', {lop: 'o-luoi', 'data-nhom': 'mausac'}, k.mau.map(oMau), h('li', null, oTrong('Thêm màu', f => themMauSac(ma, f), true))),
    k.mau.length > 1 && h('div', {kieu: 'margin-top:20px'}, congTac('vong', 'Lần lượt hiện các màu khi rê chuột', 'Ảnh trên lưới tự đổi màu lúc khách rê chuột vào.', vongMau(k) > 1, v => d(kk => { if (v) delete kk.vong; else kk.vong = 1; }))));
  khiXep('mausac', (t, o, j) => { if (!d(kk => { const [m] = kk.mau.splice(+t, 1); kk.mau.splice(j, 0, m); })) ve(); });

  /* ảnh đủ các màu */
  const ben = h('section', {lop: 'phan'}, h('h2', null, 'Ảnh đủ các màu'), h('p', {lop: 'giup'}, 'Hiện to ở giữa trang Sản phẩm và cạnh ảnh chính trong cửa sổ khăn. Chưa có thì web dùng ảnh khác đầu tiên, hoặc ảnh chính.'),
    h('div', {lop: 'mot-anh'}, h('div', {kieu: 'width:220px'}, k.ben ? h('div', {lop: 'o-anh'}, oThaAnh({cho: 'ben', n: k.ben, ty: .86, nhan: 'Đổi ảnh đủ các màu', nhanTep: f => datBen(ma, f[0])}), h('div', {lop: 'viec'}, nutDoi(f => datBen(ma, f[0])), nutCat(() => catLai(k.ben, .86, 'Chỉnh khung ảnh đủ các màu', (kk, n) => { kk.ben = n; }, ma)), nutXoa('Bỏ ảnh đủ các màu', () => { d(kk => { delete kk.ben; }); bao('Đã bỏ ảnh đủ các màu.', {nut: 'Hoàn tác', lam: hoanTac}); }))) : h('div', {kieu: 'aspect-ratio:.86;display:grid'}, oTrong('Thêm ảnh đủ các màu', f => datBen(ma, f[0]))))));

  /* ảnh khác */
  const oKhac = ([n, a], j) => h('li', {lop: 'o-anh', 'data-xep': n, kieu: '--a:' + a}, oThaAnh({cho: 'khac', n, ty: a, nhan: 'Đổi ảnh thứ ' + (j + 1), nhanTep: f => datKhac(ma, j, f[0])}),
    h('div', {lop: 'viec'}, nutDoi(f => datKhac(ma, j, f[0])), nutCat(() => catLai(n, null, 'Chỉnh khung ảnh', (kk, m, X, ty) => doiKhac(kk, X, j, m, ty), ma)), nutXoa('Xóa ảnh thứ ' + (j + 1), () => { d(kk => { kk.khac.splice(j, 1); if (kk.them){ kk.them = kk.them.filter(x => x !== n); if (!kk.them.length) delete kk.them; } }); bao('Đã xóa ảnh.', {nut: 'Hoàn tác', lam: hoanTac}); }), tay('ảnh thứ ' + (j + 1))),
    h('div', {lop: 'khong-keo'}, h('textarea', {lop: 'ta', rows: 2, id: 'ta-' + n, value: D.alt[n] || '', placeholder: 'Tả ảnh, ví dụ: Khăn gấp gọn cạnh giỏ tre', 'aria-label': 'Tả ảnh thứ ' + (j + 1), maxlength: 140, autocomplete: 'off', oninput: e => sua(X => { const v = e.target.value.replace(/\s+/g, ' ').trim(); if (v) X.alt[n] = v; else delete X.alt[n]; }, {gop: 'ta' + n, ve: false})}),
      h('div', {kieu: 'margin-top:10px'}, congTac('them-' + n, 'Hiện thêm ngoài lưới', null, (k.them || []).includes(n), v => d(kk => { kk.them = (kk.them || []).filter(x => x !== n); if (v) kk.them.push(n); if (!kk.them.length) delete kk.them; })))));
  const khac = h('section', {lop: 'phan'}, h('h2', null, 'Ảnh khác'), h('p', {lop: 'giup'}, 'Cận cảnh, lúc gấp, lúc dùng. Hiện bên dưới trong cửa sổ khăn, theo đúng thứ tự này. Lời tả giúp người khiếm thị và Google hiểu ảnh, khách không nhìn thấy.'),
    h('ul', {lop: 'o-luoi khac', 'data-nhom': 'khac'}, (k.khac || []).map(oKhac), h('li', {kieu: '--a:.8'}, oTrong('Thêm ảnh', f => themKhac(ma, f), true))));
  khiXep('khac', (n, o, j) => { if (!d(kk => { const t = kk.khac.findIndex(x => x[0] === n), [x] = kk.khac.splice(t, 1); kk.khac.splice(j, 0, x); })) ve(); });

  /* dải vải */
  const dai = h('section', {lop: 'phan'}, h('h2', null, 'Dải vải đầu trang'), h('p', {lop: 'giup'}, 'Dải hẹp trên nền nâu ở đầu trang Sản phẩm. Phóng to để trong khung chỉ thấy mặt vải.'),
    h('div', {lop: 'mot-anh'}, h('div', {kieu: 'width:120px'}, k.vai ? h('span', {lop: 'khung-anh', kieu: 'aspect-ratio:2/3'}, the('vai', k.vai, '', 'hinh day')) : h('span', {lop: 'khung-anh', kieu: 'aspect-ratio:2/3'})),
      h('div', null, h('p', {lop: 'nhan'}, 'Cắt từ ảnh của mẫu này'), anhCua(k).length ? h('div', {lop: 'lay-tu'}, [...new Set(anhCua(k))].slice(0, 14).map((n, j) => h('button', {type: 'button', 'aria-label': 'Cắt dải vải từ ảnh thứ ' + (j + 1), onclick: () => datVai(ma, null, n)}, the('lay', n)))) : h('p', {lop: 'giup'}, 'Thêm ảnh màu trước, dải vải sẽ tự cắt từ đó.'),
        h('div', {lop: 'viec', kieu: 'margin-top:6px'}, nutDoi(f => datVai(ma, f[0]), 'Dùng ảnh khác')))));

  /* cột chữ */
  const chat = [...new Set(D.dong.flatMap(x => x.khan.map(y => y.chat)).filter(Boolean))], bo = (k.co[0] || []).length > 3;
  const oCo = (c, j) => h('div', {lop: 'co-hang' + (bo ? ' bo' : '')}, bo && h('div', {lop: 'o ten-bo'}, h('label', {for: 'co-t' + j}, 'Khăn trong bộ'), h('input', {type: 'text', id: 'co-t' + j, value: c[3] || '', placeholder: 'Ví dụ: Khăn Mặt', autocomplete: 'off', oninput: e => d(kk => { kk.co[j][3] = e.target.value.trim(); }, {gop: 'cot' + j, ve: false})})),
    oSo('co-r' + j, 'Rộng (cm)', c[0], v => d(kk => { kk.co[j][0] = v; }, {gop: 'cor' + j, ve: false})), h('i', null, '×'), oSo('co-d' + j, 'Dài (cm)', c[1], v => d(kk => { kk.co[j][1] = v; }, {gop: 'cod' + j, ve: false})), oSo('co-g' + j, 'Nặng (g)', String(c[2] || '').replace(/\s*g$/, ''), v => d(kk => { kk.co[j][2] = v ? String(v).replace('.', ',') + ' g' : ''; }, {gop: 'cog' + j, ve: false})),
    h('button', {type: 'button', lop: 'nut-o xoa', title: 'Xóa cỡ này', 'aria-label': 'Xóa cỡ thứ ' + (j + 1), onclick: () => d(kk => { kk.co.splice(j, 1); })}, hi('xoa')));
  const cot = h('div', {lop: 'cot'},
    h('section', {lop: 'phan cot'}, oNhap({id: 'ten', nhan: 'Tên mẫu', gia: k.ten, bat: true, max: 60, doi: v => { mot().ten = v; }, sauDoi: v => { ten.textContent = v || 'Mẫu chưa đặt tên'; }}),
      oNhap({id: 'goi', nhan: 'Vài chữ dưới tên', giup: 'Không bắt buộc. Hiện trên lưới, ví dụ: Viền dệt ô trám.', gia: k.goi, max: 60, doi: v => { const kk = mot(); if (v) kk.goi = v; else delete kk.goi; }}),
      oNhap({id: 'loi', nhan: 'Mô tả', giup: 'Một, hai câu trong cửa sổ khăn. Bỏ trống thì hiện vài chữ ở ô trên.', gia: k.loi, dai: true, max: 400, doi: v => { const kk = mot(); if (v) kk.loi = v; else delete kk.loi; }}),
      oNhap({id: 'chat', nhan: 'Thành phần', gia: k.chat, ds: 'ds-chat', max: 160, doi: v => { mot().chat = v; }}), h('datalist', {id: 'ds-chat'}, chat.map(c => h('option', {value: c})))),
    h('section', {lop: 'phan'}, h('h2', null, 'Cỡ và cân nặng'), k.co.map(oCo), h('button', {type: 'button', lop: 'nut chu them', onclick: () => { d(kk => { kk.co.push(bo ? ['', '', '', ''] : ['', '', '']); }); const o = Q('#co-' + (bo ? 't' : 'r') + (mot().co.length - 1)); if (o) o.focus(); }}, hi('them'), bo ? 'Thêm khăn trong bộ' : 'Thêm cỡ'),
      k.co.length > 0 && h('div', {kieu: 'margin-top:12px'}, congTac('bo', 'Đây là bộ nhiều khăn', 'Mỗi cỡ là một chiếc khăn có tên riêng trong hộp.', bo, v => d(kk => { kk.co = kk.co.map(c => v ? [c[0], c[1], c[2] || '', c[3] || ''] : c.slice(0, 3)); })))),
    h('section', {lop: 'phan cot'}, h('h2', null, 'Chỗ trên web'),
      h('div', {lop: 'hai'}, h('div', {lop: 'o'}, h('label', {for: 'o-dong'}, 'Dòng khăn'), h('select', {id: 'o-dong', onchange: e => sua(X => chuyen(X, ma, e.target.value, X.dong.find(x => x.id === e.target.value).khan.length))}, D.dong.map(x => h('option', {value: x.id, selected: x.id === g.id}, x.ten || 'Chưa đặt tên')))),
        h('div', {lop: 'o'}, h('label', {for: 'o-vi'}, 'Đứng thứ'), h('select', {id: 'o-vi', onchange: e => sua(X => chuyen(X, ma, g.id, +e.target.value))}, g.khan.map((_, j) => h('option', {value: j, selected: j === i}, String(j + 1)))))),
      congTac('hien', 'Hiện trên web', k.an ? 'Đang ẩn: khách không thấy mẫu này.' : null, !k.an, v => d(kk => { if (v) delete kk.an; else kk.an = true; })),
      trangChu.has(ma) && h('p', {lop: 'giup'}, 'Mẫu này đang được giới thiệu ở trang chủ. Ẩn hoặc xóa thì link ở trang chủ chỉ mở tới đầu trang Sản phẩm.'),
      h('button', {type: 'button', lop: 'nut do', kieu: 'justify-self:start', onclick: () => { const t = k.ten || 'mẫu chưa đặt tên'; sua(X => { const y = tim(ma, X); y.g.khan.splice(y.i, 1); }, {ve: false}); location.hash = ''; bao('Đã xóa ' + t + ' khỏi bản nháp.', {nut: 'Hoàn tác', lam: hoanTac, lau: 9000}); }}, hi('xoa'), 'Xóa mẫu này')));

  return h('div', {lop: 'sua'}, h('a', {lop: 'nut chu lui-ve', href: '#'}, hi('lui'), 'Tất cả mẫu khăn'), h('div', {lop: 'sua-dau'}, ten, h('div', null, h('button', {type: 'button', lop: 'nut', onclick: () => xemThu(ma)}, 'Xem thử mẫu này'))), thieu, h('div', {lop: 'sua-luoi'}, h('div', null, mau, h('div', {lop: 'phan doi-phan'}, ben, dai), khac), cot));
}
function oSo(id, nhan, gia, doi){
  const o = h('input', {type: 'text', inputmode: 'decimal', id, value: gia === '' || gia == null ? '' : String(gia).replace('.', ','), autocomplete: 'off', maxlength: 7, oninput: () => { const s = o.value.trim().replace(',', '.'), v = s === '' ? '' : /^\d+(\.\d+)?$/.test(s) ? +s : null; o.toggleAttribute('aria-invalid', false); if (v === null) o.setAttribute('aria-invalid', 'true'); else doi(v); }});
  return h('div', {lop: 'o'}, h('label', {for: id}, nhan), o);
}

/* ---------- chọn tệp và thả tệp ---------- */
const LOAI = 'image/jpeg,image/png,image/webp,image/avif';
function chonTep(f, nhieu = false){ const i = h('input', {type: 'file', accept: LOAI, multiple: nhieu, onchange: () => { if (i.files.length) f([...i.files]); }}); i.click(); }
function nhanTha(o, f){ let n = 0; o.addEventListener('dragenter', e => { if (![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); n++; o.classList.add('tha'); }); o.addEventListener('dragleave', () => { if (--n <= 0){ n = 0; o.classList.remove('tha'); } }); o.addEventListener('dragover', e => e.preventDefault()); o.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); n = 0; o.classList.remove('tha'); const F = [...e.dataTransfer.files].filter(x => x.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|hei[cf])$/i.test(x.name)); if (F.length) f(F); else bao('Chỉ nhận tệp ảnh JPG, PNG hoặc WebP.'); }); return o; }
['dragover', 'drop'].forEach(t => addEventListener(t, e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); }));   // thả trượt ra ngoài thì không rời trang
const oTrong = (chu, f, nhieu = false) => nhanTha(h('button', {type: 'button', lop: 'trong', onclick: () => chonTep(f, nhieu)}, hi('them'), chu, h('span', {lop: 'nho'}, nhieu ? 'Bấm hoặc thả ảnh vào đây, chọn nhiều ảnh được' : 'Bấm hoặc thả ảnh vào đây')), f);
const oThaAnh = ({cho, n, ty = .8, nhan, nhanTep, them = null}) => nhanTha(h('button', {type: 'button', lop: 'khung-anh', kieu: 'aspect-ratio:' + ty, 'aria-label': nhan, title: 'Bấm hoặc thả ảnh mới vào để thay', onclick: () => chonTep(nhanTep)}, the(cho, n), them), nhanTep);
const nutDoi = (f, chu = 'Đổi ảnh') => h('button', {type: 'button', lop: 'nut chu', onclick: () => chonTep(f)}, chu);
const nutCat = f => h('button', {type: 'button', lop: 'nut-o', title: 'Chỉnh khung', 'aria-label': 'Chỉnh khung', onclick: f}, hi('cat'));
const nutXoa = (ten, f) => h('button', {type: 'button', lop: 'nut-o xoa', title: 'Xóa', 'aria-label': ten, onclick: f}, hi('xoa'));

/* ---------- thêm và đổi ảnh ---------- */
async function thu(f){ try { if (!await nenDuoc()) throw new Error('Trình duyệt này chưa nén được ảnh cho web. Mở trang quản trị bằng Chrome hoặc Edge để thêm ảnh, các phần khác vẫn sửa được ở đây.'); return await f(); } catch (e) { console.error(e); bao(e.message || 'Không thêm được ảnh.', {lau: 10000}); return null; } }
// cắt một ảnh theo khung, nén, cất vào nháp. Trả về {n: tên ảnh, a: kết quả}
async function taoAnh(ma, goc, k, la = 'anh'){
  const a = la === 'vai' ? await xuatVai(goc, k) : await xuatAnh(goc, k), n = (la === 'vai' ? 'vai-' : '') + tenAnh(ma), m = {vai: la === 'vai', tep: a.tep, goc: await giuGoc(goc), k}; ganAnh(n, m); luuAnh(n, m); return {n, a};
}
const ghiAnh = (X, {n, a}) => { X.anh[n] = a.so; };
async function motAnh(ma, tep, ty, tieu){ const goc = await docAnh(tep), k = await chinhKhung({goc, ty, tieu}); return k && await taoAnh(ma, goc, k); }
// mẫu chưa có dải vải thì tự cắt từ giữa ảnh màu đầu tiên
async function tuVai(ma){ const t = tim(ma); if (!t || t.k.vai || !t.k.mau[0]) return null; const goc = await docGoc(t.k.mau[0].anh), k = khungPhu(goc.c, 2 / 3); if (goc.k){ k.x = goc.k.x; k.y = goc.k.y; k.q = goc.k.q; } k.w = (goc.k ? goc.k.w : k.w) * .42; return taoAnh(ma, goc.c, k, 'vai'); }
// sửa xong hết rồi mới ghi vào nháp, nên một lần thêm ảnh là một bước hoàn tác
async function ghi(ma, f){ sua(X => { const t = tim(ma, X); if (t) f(t.k, X); }, {ve: false}); const v = await tuVai(ma); if (v){ const t = tim(ma); D.vai[v.n] = v.a.hep; t.k.vai = v.n; luuNhap(); } ve(); }
// ảnh gốc của một ảnh: còn trong nháp thì dùng bản gốc và khung đã chỉnh, không thì lấy bản lớn trên web
async function docGoc(n){ const m = MOI.get(n); if (m) return {c: await docAnh(m.goc), k: m.k}; let r = await fetch(THU + n + '.webp').catch(() => null); if (!r || !r.ok || !(r.headers.get('content-type') || '').startsWith('image/')) throw new Error('Chưa lấy được ảnh này từ web. Chờ web cập nhật xong rồi thử lại.'); return {c: await docAnh(await r.blob()), k: null}; }

const themMauSac = (ma, F) => thu(async () => {
  const R = []; if (F.length === 1){ const r = await motAnh(ma, F[0], .8, 'Ảnh của màu mới'); if (!r) return; R.push(r); } else { bao('Đang xử lý ' + F.length + ' ảnh', {lau: 60000}); for (const f of F){ const goc = await docAnh(f); R.push(await taoAnh(ma, goc, khungPhu(goc, .8))); } }
  const j = tim(ma).k.mau.length; await ghi(ma, (k, X) => R.forEach(r => { ghiAnh(X, r); k.mau.push({ten: '', anh: r.n, nen: r.a.nen}); })); if (F.length > 1) bao('Đã thêm ' + F.length + ' màu. Đặt tên cho từng màu, ảnh nào lệch thì bấm Chỉnh khung.'); const o = Q('#mau-' + j); if (o) o.focus();
});
const datMau = (ma, j, f) => thu(async () => { const r = await motAnh(ma, f, .8, 'Đổi ảnh'); if (r) await ghi(ma, (k, X) => { ghiAnh(X, r); k.mau[j].anh = r.n; }); });
const datBen = (ma, f) => thu(async () => { const r = await motAnh(ma, f, .86, 'Ảnh đủ các màu'); if (r) await ghi(ma, (k, X) => { ghiAnh(X, r); k.ben = r.n; }); });
const themKhac = (ma, F) => thu(async () => {
  const R = []; if (F.length === 1){ const r = await motAnh(ma, F[0], null, 'Thêm ảnh'); if (!r) return; R.push(r); } else { bao('Đang xử lý ' + F.length + ' ảnh', {lau: 60000}); for (const f of F){ const goc = await docAnh(f); R.push(await taoAnh(ma, goc, khungPhu(goc, Math.min(1.6, Math.max(.7, goc.width / goc.height))))); } }
  await ghi(ma, (k, X) => { k.khac = k.khac || []; R.forEach(r => { ghiAnh(X, r); k.khac.push([r.n, r.a.ty]); }); }); if (F.length > 1) bao('Đã thêm ' + F.length + ' ảnh.'); const o = Q('#ta-' + R[0].n); if (o) o.focus();
});
function doiKhac(k, X, j, n, ty){ const cu = k.khac[j][0]; k.khac[j] = [n, ty]; if (X.alt[cu]) X.alt[n] = X.alt[cu]; if (k.them) k.them = k.them.map(x => x === cu ? n : x); }
const datKhac = (ma, j, f) => thu(async () => { const r = await motAnh(ma, f, null, 'Đổi ảnh'); if (r) await ghi(ma, (k, X) => { ghiAnh(X, r); doiKhac(k, X, j, r.n, r.a.ty); }); });
const catLai = (n, ty, tieu, gan, ma) => thu(async () => { const g = await docGoc(n), s = D.anh[n], day = s[4] === 'day'; const k = await chinhKhung({goc: g.c, ty, khung: g.k, le: !g.k && !day && ty ? (s[5] ?? 5) / 100 : null, tieu}); if (!k) return; const r = await taoAnh(ma, g.c, k); await ghi(ma, (kk, X) => { ghiAnh(X, r); gan(kk, r.n, X, r.a.ty); }); });
const datVai = (ma, f, n) => thu(async () => { const g = f ? {c: await docAnh(f), k: null} : await docGoc(n), k0 = khungPhu(g.c, 2 / 3); if (!f) k0.w *= .5; const k = await chinhKhung({goc: g.c, ty: 2 / 3, khung: k0, tieu: 'Dải vải đầu trang', loi: 'Phóng to tới khi trong khung chỉ còn mặt vải. Trên web dải này hẹp hơn khung, phần giữa luôn hiện.'}); if (!k) return; const r = await taoAnh(ma, g.c, k, 'vai'); await ghi(ma, (kk, X) => { X.vai[r.n] = r.a.hep; kk.vai = r.n; }); });

/* ---------- ô chọn màu ---------- */
function chonNen(ma, j){
  const m = tim(ma).k.mau[j], H = (m.nen.match(/#[0-9a-f]{6}/gi) || ['#CFC7B8']), nhieu = H.length > 2; let hai = H.length === 2, a = H[0], b = H[1] || '#FFFFFF', giu = nhieu;
  const thuO = h('div', {lop: 'mau-thu'}), c1 = h('input', {type: 'color', value: a, 'aria-label': 'Màu thứ nhất', oninput: e => { a = e.target.value.toUpperCase(); giu = false; hien(); }}), c2 = h('input', {type: 'color', value: b, 'aria-label': 'Màu thứ hai', oninput: e => { b = e.target.value.toUpperCase(); giu = false; hien(); }});
  const gia = () => giu ? m.nen : hai ? `linear-gradient(90deg,${a} 50%,${b} 50%)` : a, n1 = h('button', {type: 'button', lop: 'nut', onclick: () => { hai = false; giu = false; hien(); }}, 'Một màu'), n2 = h('button', {type: 'button', lop: 'nut', onclick: () => { hai = true; giu = false; hien(); }}, 'Hai màu');
  const hien = () => { thuO.style.background = gia(); n1.setAttribute('aria-pressed', String(!giu && !hai)); n2.setAttribute('aria-pressed', String(!giu && hai)); c2.hidden = !hai; };
  const hop = moHop({tieu: 'Ô chọn màu ' + (m.ten || ''), than: [thuO, nhieu && h('p', {lop: 'giup'}, 'Ô này đang có nhiều sọc màu. Chọn một hoặc hai màu thì các sọc cũ sẽ mất.'), h('div', {lop: 'nhom'}, n1, n2), h('div', {lop: 'hai-o'}, c1, c2)], chan: [h('button', {type: 'button', lop: 'nut', onclick: () => hop.close()}, 'Hủy'), h('button', {type: 'button', lop: 'nut chinh', onclick: () => { const v = gia(); hop.close(); sua(X => { tim(ma, X).k.mau[j].nen = v; }); }}, 'Dùng màu này')]}); hien();
}

/* ---------- xem thử ---------- */
let mauTrang = null;
async function xemThu(ma = ''){
  if (!dongHien(D).length){ bao('Chưa có mẫu khăn nào đủ ảnh để xem thử.'); return; } if (ma && !daDu(tim(ma).k)){ bao(tim(ma).k.an ? 'Mẫu này đang ẩn nên không có trong bản xem thử.' : 'Mẫu này cần tên và ít nhất một ảnh màu để xem thử.'); return; }
  try { mauTrang = mauTrang || await fetch('/js/san-pham.mau.txt', {cache: 'no-store'}).then(r => { if (!r.ok) throw 0; return r.text(); }); } catch (_) { bao('Chưa tải được khung trang. Kiểm tra mạng rồi thử lại.'); return; }
  const tep = Object.fromEntries([...MOI].map(([n, m]) => [n, m.url])), {trang, sp} = dung(D, mauTrang, {tep});
  window.LV_XEM_THU = {trang: trang.replace('/js/san-pham-du-lieu.js', '/js/quan-tri-xem-thu.js'), sp: {...chep(sp), tep}, linkNgoai: chu => bao('Bản xem thử chỉ có trang Sản phẩm' + (chu ? ', link "' + chu + '" không mở ở đây.' : '.'))};
  const f = h('iframe', {title: 'Xem thử trang Sản phẩm', src: '/quan-tri-xem-thu' + (ma ? '#mau-' + ma : '')}), o = h('div', {lop: 'xem-khung'}, f), chon = dt => { o.classList.toggle('dt', dt); b1.setAttribute('aria-pressed', String(!dt)); b2.setAttribute('aria-pressed', String(dt)); };
  const b1 = h('button', {type: 'button', lop: 'nut', onclick: () => chon(false)}, 'Máy tính'), b2 = h('button', {type: 'button', lop: 'nut', onclick: () => chon(true)}, 'Điện thoại'), hop = h('dialog', {lop: 'xem', 'aria-label': 'Xem thử bản nháp'}, h('div', {lop: 'xem-dau'}, h('p', null, 'Xem thử bản nháp, khách chưa thấy'), innerWidth > 700 && [b1, b2], h('button', {type: 'button', lop: 'nut', onclick: () => hop.close()}, 'Đóng')), o);
  hop.addEventListener('close', () => { const b = Q('#bao'); if (hop.contains(b)) document.body.append(b); hop.remove(); }); document.body.append(hop); hop.showModal(); chon(false);
}

/* ---------- so bản nháp với bản trên web ---------- */
function cacThayDoi(){
  const R = [], J = JSON.stringify, ten = k => k.ten || 'mẫu chưa đặt tên', maG_ = new Set(G.dong.flatMap(g => g.khan.map(k => k.ma)));
  D.dong.forEach(g => { const c = G.dong.find(x => x.id === g.id); if (!c) R.push('Thêm dòng ' + (g.ten || 'chưa đặt tên')); else { if (c.ten !== g.ten) R.push('Đổi tên dòng ' + c.ten + ' thành ' + (g.ten || 'chưa đặt tên')); if (c.mo !== g.mo) R.push('Sửa lời giới thiệu dòng ' + (g.ten || c.ten)); } });
  G.dong.forEach(g => { if (!D.dong.some(x => x.id === g.id)) R.push('Xóa dòng ' + g.ten); });
  const chung = D.dong.filter(g => G.dong.some(x => x.id === g.id)).map(g => g.id); if (J(chung) !== J(G.dong.filter(g => D.dong.some(x => x.id === g.id)).map(g => g.id))) R.push('Đổi thứ tự các dòng khăn');
  D.dong.forEach(g => g.khan.forEach(k => {
    const c = tim(k.ma, G); if (!c){ R.push('Thêm ' + ten(k) + (k.an ? ' (đang ẩn)' : '')); return; } const o = c.k, L = [], tapAnh = x => J([x.mau.map(m => m.anh), x.ben, x.khac, x.them, x.vai]);
    if (c.g.id !== g.id) R.push('Chuyển ' + ten(k) + ' sang dòng ' + g.ten); if (!!o.an !== !!k.an) R.push((k.an ? 'Ẩn ' : 'Hiện lại ') + ten(k));
    if (o.ten !== k.ten) L.push('tên'); if (J(o.co) !== J(k.co)) L.push('cỡ'); if (o.chat !== k.chat) L.push('thành phần'); if (o.goi !== k.goi || o.loi !== k.loi || J(o.link) !== J(k.link)) L.push('mô tả'); if (J(o.mau.map(m => [m.ten, m.nen])) !== J(k.mau.map(m => [m.ten, m.nen])) || o.vong !== k.vong) L.push('màu'); if (tapAnh(o) !== tapAnh(k)) L.push('ảnh'); if (anhCua(k).some(n => (G.alt[n] || '') !== (D.alt[n] || '') && anhCua(o).includes(n))) L.push('lời tả ảnh'); if (L.length) R.push('Sửa ' + ten(k) + ': ' + L.join(', '));
  }));
  G.dong.forEach(g => g.khan.forEach(k => { if (!tim(k.ma)) R.push('Xóa ' + ten(k)); }));
  D.dong.forEach(g => { const c = G.dong.find(x => x.id === g.id); if (!c) return; const a = g.khan.map(k => k.ma).filter(m => c.khan.some(k => k.ma === m)), b = c.khan.map(k => k.ma).filter(m => g.khan.some(k => k.ma === m)); if (J(a) !== J(b)) R.push('Đổi thứ tự trong dòng ' + g.ten); });
  return R;
}
// bỏ thông tin của ảnh không còn dùng (tệp ảnh vẫn nằm trong kho, để bản cũ dùng lại được)
function donDep(X){ X = chep(X); const A = new Set(X.dong.flatMap(g => g.khan.flatMap(anhCua))), V = new Set(X.dong.flatMap(g => g.khan.map(k => k.vai))), loc = (o, s) => Object.fromEntries(Object.entries(o).filter(([n]) => s.has(n))); X.anh = loc(X.anh, A); X.alt = loc(X.alt, A); X.vai = loc(X.vai, V); return X; }

/* ---------- đăng ---------- */
const nutDong = (chu = 'Đóng') => h('button', {type: 'button', lop: 'nut', onclick: e => e.target.closest('dialog').close()}, chu);
function moDang(){
  const T = cacThayDoi(), L = kiemTra(D), loi = L.filter(r => r.loi), nhac = L.filter(r => !r.loi); trangChu.forEach(m => { const t = tim(m), c = tim(m, G); if ((!t || t.k.an) && c && !c.k.an) nhac.push({chu: c.k.ten + ' đang được giới thiệu ở trang chủ. Link ở đó sẽ chỉ mở tới đầu trang Sản phẩm.'}); });
  const dong = r => h('li', null, r.ma || r.dong ? h('a', {href: '#' + (r.ma || ''), onclick: () => { hop.close(); if (r.dong) setTimeout(() => { const s = Q('#dong-' + r.dong); if (s) s.scrollIntoView({block: 'start'}); }, 60); }}, r.chu) : r.chu);
  const than = [loi.length > 0 && h('div', null, h('h3', {lop: 'chu-y'}, 'Cần sửa trước khi đăng'), h('ul', {lop: 'ke'}, loi.map(dong))), h('div', null, h('h3', null, 'Thay đổi lần này'), h('ul', {lop: 'ke'}, T.length ? T.map(t => h('li', null, t)) : h('li', null, 'Dọn lại danh sách'))), nhac.length > 0 && h('div', null, h('h3', null, 'Lưu ý'), h('ul', {lop: 'ke'}, nhac.map(dong))), !coKhoa() && h('p', null, 'Để đăng, bạn cần nhập khóa GitHub. Bản nháp vẫn giữ nguyên trong lúc đó.')];
  const nut = coKhoa() ? h('button', {type: 'button', lop: 'nut chinh', disabled: loi.length > 0, onclick: () => guiLen(hop, T)}, 'Đăng lên web') : h('button', {type: 'button', lop: 'nut chinh', onclick: () => { hop.close(); moKhoa(moDang); }}, 'Nhập khóa');
  const hop = moHop({tieu: 'Đăng lên web', than, chan: [nutDong('Để sau'), nut]});
}
let dangGui = false;
async function guiLen(hop, T){
  if (dangGui) return; dangGui = true; const X = donDep(D), van = vietJson(X), dungAnh = new Set([...Object.keys(X.anh), ...Object.keys(X.vai)]), anh = [...MOI].filter(([n, m]) => dungAnh.has(n) && !m.daDang).flatMap(([n, m]) => Object.entries(m.tep).map(([c, blob]) => ({ten: n + c + '.webp', blob})));
  const thanh = h('i'), chu = h('p', {role: 'status'}, 'Đang kiểm tra'), chan = e => e.preventDefault(), giu = e => e.preventDefault(); hop.dat([h('div', {lop: 'tien'}, thanh), chu, h('p', {lop: 'giup'}, 'Đừng đóng trang này cho tới khi gửi xong.')], null); hop.addEventListener('cancel', chan); addEventListener('beforeunload', giu); Q('.hop-dau .nut-o', hop).hidden = true;
  const xong = () => { dangGui = false; hop.removeEventListener('cancel', chan); removeEventListener('beforeunload', giu); Q('.hop-dau .nut-o', hop).hidden = false; };
  try {
    const dong1 = T.length === 1 ? T[0] : T.length ? T.length + ' thay đổi sản phẩm' : 'Dọn lại danh sách khăn', r = await dang({anh, van, goc: maG, chu: 'Quản trị: ' + dong1 + (T.length > 1 ? '\n\n' + T.map(t => '- ' + t).join('\n') : ''), tien: (t, c) => { if (t != null) thanh.style.setProperty('--t', t); chu.textContent = c; }});
    maG = r.ma; dauG = r.dau; G = chep(X); D = chep(X); MOI.forEach((m, n) => { if (dungAnh.has(n)) m.daDang = true; }); LUI.length = TOI.length = 0; await cat('nhap', s => s.delete('D')); await cat('anh', s => s.clear()); xong(); ve();
    hop.dat([h('p', null, 'Đã gửi xong. Web thường cập nhật sau khoảng một phút, thanh đầu trang sẽ báo khi xong.'), h('p', {lop: 'giup'}, 'Bạn có thể sửa tiếp hoặc đóng trang này.')], nutDong()); theoDoi(r);
  } catch (e) {
    console.error(e); xong(); if (e.ma === 'lech'){ lech = {...e.moi}; hop.close(); if (maDangSua()) location.hash = ''; else ve(); scrollTo(0, 0); bao('Chưa đăng: danh sách trên web vừa đổi. Chọn cách xử lý ở đầu trang.', {lau: 9000}); return; }
    hop.dat([h('p', {lop: 'chu-y'}, e.message || 'Chưa đăng được.'), h('p', null, 'Web chưa thay đổi gì, bản nháp vẫn còn.')], [nutDong(), e.ma === 401 || e.ma === 403 || e.ma === 404 ? h('button', {type: 'button', lop: 'nut chinh', onclick: () => { hop.close(); moKhoa(moDang); }}, 'Nhập khóa khác') : h('button', {type: 'button', lop: 'nut chinh', onclick: () => guiLen(hop, T)}, 'Thử lại')]);
  }
}
let luot = 0;
async function theoDoi(r){ const l = ++luot; trangThai = 'cho'; veDau(); const k = await choWeb(r); if (l !== luot) return; trangThai = k; veDau(); if (k === 'xong') bao('Web đã cập nhật.', {nut: 'Mở trang Sản phẩm', lam: () => open('/san-pham', '_blank', 'noopener'), lau: 12000}); }

/* ---------- các bản đã đăng ---------- */
async function moBan(){
  const hop = moHop({tieu: 'Các bản đã đăng', than: h('p', {lop: 'mo'}, 'Đang tải')});
  try {
    const B = await cacBan(); if (!hop.isConnected) return;
    hop.dat([h('p', {lop: 'giup'}, 'Dùng lại một bản thì bản đó vào bản nháp để bạn xem thử. Web chỉ đổi khi bạn bấm Đăng lên web.'), h('ol', {lop: 'bcs'}, B.map((b, i) => h('li', null, h('div', null, h('b', null, b.chu.replace(/^Quản trị: /, '')), h('span', null, gio(b.luc))), i ? h('button', {type: 'button', lop: 'nut', onclick: e => dungBan(b, hop, e.currentTarget, gio(b.luc))}, 'Dùng lại') : h('span', null, 'Đang dùng'))))], null);
  } catch (e) { if (hop.isConnected) hop.dat(h('p', {lop: 'chu-y'}, e.message), nutDong()); }
}
async function dungBan(b, hop, nut, luc){
  nut.disabled = true; nut.textContent = 'Đang lấy';
  try {
    const [t, co] = await Promise.all([taiDanhSach(b.ma), cacTepAnh()]), X = doiKieuCu(t.D), thieu = kiemTra(X, (n, kho) => (kho === 'vai' ? ['', '-hep', '-nho'] : ['', '-vua', '-nho']).every(c => co.has(n + c + '.webp'))).filter(r => r.loi);
    if (thieu.length) throw new Error('Bản này dùng ảnh không còn trong kho nên không lấy lại được: ' + thieu[0].chu); hop.close(); if (maDangSua()) location.hash = ''; sua(Y => { Object.keys(Y).forEach(k => delete Y[k]); Object.assign(Y, X); }); bao('Đã đưa bản ' + luc + ' vào bản nháp.', {nut: 'Hoàn tác', lam: hoanTac, lau: 10000});
  } catch (e) { bao(e.message, {lau: 10000}); nut.disabled = false; nut.textContent = 'Dùng lại'; }
}
function boNhap(){ const cu = JSON.stringify(D); LUI.push(cu); TOI.length = 0; D = chep(G); luuNhap(); if (maDangSua() === '' && location.hash.length > 1) location.hash = ''; ve(); bao('Đã lấy lại bản trên web.', {nut: 'Hoàn tác', lam: hoanTac, lau: 9000}); }

/* ---------- khóa ---------- */
function bieuMauKhoa(xong, phu = null){
  const o = h('input', {type: 'password', id: 'khoa', autocomplete: 'current-password', spellcheck: 'false', placeholder: 'github_pat_'}), nho = h('input', {type: 'checkbox', role: 'switch', id: 'nho', checked: true}), tra = h('p', {lop: 'tra-loi chu-y', role: 'alert', hidden: true}), nut = h('button', {type: 'submit', lop: 'nut chinh'}, 'Dùng khóa này');
  return h('form', {onsubmit: async e => { e.preventDefault(); tra.hidden = true; nut.disabled = true; nut.textContent = 'Đang kiểm tra'; try { await nhanKhoa(o.value, nho.checked); xong(); } catch (x) { tra.textContent = x.message; tra.hidden = false; o.focus(); } nut.disabled = false; nut.textContent = 'Dùng khóa này'; }},
    h('input', {type: 'text', name: 'username', value: 'Quản trị Lý Vinh', autocomplete: 'username', hidden: true}), h('div', {lop: 'o'}, h('label', {for: 'khoa'}, 'Khóa GitHub'), o), tra, h('label', {lop: 'cong-tac', for: 'nho'}, nho, h('span', null, h('b', null, 'Nhớ khóa trên máy này'), h('span', {lop: 'giup'}, 'Tắt đi nếu đang dùng máy của người khác.'))), h('div', {lop: 'hang-nut'}, nut, phu));
}
const cachTao = () => h('section', {lop: 'cach'}, h('h2', null, 'Chưa có khóa?'), h('p', {lop: 'giup', kieu: 'margin-top:4px'}, 'Tạo một lần, dùng được một năm.'), h('ol', null,
  h('li', null, h('span', null, 'Mở ', h('a', {href: TAO_KHOA, target: '_blank', rel: 'noopener'}, 'trang tạo khóa của GitHub'), ' và đăng nhập. Tên, thời hạn và quyền đã điền sẵn.')), h('li', null, h('span', null, 'Ở "Repository access", chọn "Only select repositories", rồi chọn ' + KHO.split('/')[1] + '.')), h('li', null, h('span', null, 'Ở "Permissions", kiểm tra dòng Contents đang là "Read and write".')), h('li', null, h('span', null, 'Bấm "Generate token", chép khóa vừa hiện rồi dán vào ô ở trên.'))),
  h('p', {lop: 'giup'}, 'Ai có khóa này đều sửa được web. Khóa chỉ nằm trong trình duyệt của bạn và chỉ gửi tới GitHub, đừng gửi cho ai, kể cả trong chat.'));
function moKhoa(xong = null){ const hop = moHop({tieu: 'Nhập khóa GitHub', than: [h('div', {lop: 'vao', kieu: 'padding:0;max-width:none'}, bieuMauKhoa(() => { hop.close(); veDau(); bao('Đã nhận khóa.'); if (xong) xong(); }), cachTao())]}); Q('#khoa', hop).focus(); }
function manVao(){
  khung.replaceChildren(h('div', {lop: 'vao'}, h('img', {lop: 'logo', src: '/assets/logo-black.webp', alt: 'Khăn Bông Lý Vinh', width: 280, height: 74}), h('h1', null, 'Quản trị sản phẩm'), h('p', null, 'Thêm mẫu khăn, đổi ảnh và sắp xếp trang Sản phẩm.'),
    bieuMauKhoa(mo, h('button', {type: 'button', lop: 'nut chu', onclick: mo}, 'Dùng thử khi chưa có khóa')), cachTao()));
}

/* ---------- mở trang ---------- */
function nhanBan(t){ G = doiKieuCu(t.D); maG = t.ma; dauG = t.dau; }
async function mo(){
  khung.replaceChildren(h('p', {lop: 'dang-tai'}, 'Đang tải danh sách khăn'));
  try { const [t, nhap] = await Promise.all([taiDanhSach(), docNhap()]); nhanBan(t); D = nhap ? JSON.parse(nhap.van) : chep(G); if (nhap && nhap.goc !== t.ma){ lech = {...t, D: chep(G)}; maG = nhap.goc; }
    fetch('/').then(r => r.text()).then(s => { trangChu = new Set([...s.matchAll(/san-pham\.html#mau-([a-z0-9-]+)/g)].map(m => m[1])); if (maDangSua()) ve(); }).catch(() => {});
    // vừa đăng rồi mở lại trang: web có thể còn đang cập nhật
    fetch('/phien-ban.json?' + Date.now(), {cache: 'no-store'}).then(r => r.json()).then(p => { if (p.sanPham !== t.ma) theoDoi(t); }).catch(() => {});
    ve(); if (nhap && !lech) bao('Đang mở tiếp bản nháp lưu lúc ' + gio(nhap.luc) + '.');
  } catch (e) { console.error(e); khung.replaceChildren(h('div', {lop: 'vao'}, h('h1', null, 'Chưa mở được danh sách khăn'), h('p', null, e.message), h('div', {lop: 'hang-nut', kieu: 'margin-top:24px'}, h('button', {type: 'button', lop: 'nut chinh', onclick: mo}, 'Thử lại'), h('button', {type: 'button', lop: 'nut', onclick: manVao}, 'Nhập khóa khác')))); }
}
if (docKhoa()) mo(); else manVao();
