/* Dựng trang Sản phẩm từ danh sách khăn (cong-cu/san-pham.json).
   Dùng chung ở hai nơi:
   - cong-cu/dung.mjs chạy lúc Cloudflare dựng web (sh build.sh)
   - js/quan-tri.js chạy trong trình duyệt để xem thử bản nháp
   Không đụng tới tệp hay mạng, chỉ nhận dữ liệu và trả về chuỗi.

   Trong san-pham.json:
   dong[]         id, ten, mo (câu giới thiệu), rong (bề rộng ở đầu trang, bỏ trống thì tự tính), link [chữ, đường dẫn] nếu có
   dong[].khan[]  ma (đuôi đường dẫn #mau-...), ten, co [[rộng, dài, cân nặng, tên khăn nếu là bộ]], chat (thành phần),
                  mau [{ten, anh, nen}] (màu đầu là ảnh chính), goi (vài chữ gợi hình, hiện dưới tên),
                  loi (đoạn mô tả trong cửa sổ), link [chữ, đường dẫn], an (true: ẩn khỏi web),
                  vong (số màu đổi vòng khi rê chuột, bỏ trống thì đổi hết), ben (ảnh đủ các màu),
                  khac [[tên ảnh, tỉ lệ]] (các ảnh còn lại, tự chia hàng), them (ảnh hiện thêm ngoài lưới),
                  vai (dải vải đầu trang)
   alt            tên ảnh -> câu tả ảnh cho người dùng trình đọc màn hình
   anh            tên ảnh -> [rộng, cao, rộng bản -vua, rộng bản -nho, cạnh cắt hoặc "day", lề %]
   vai            tên dải vải -> rộng bản -hep
   Mỗi ảnh có ba tệp trong assets/san-pham/: ten.webp, ten-vua.webp, ten-nho.webp (dải vải: ten, ten-hep, ten-nho).
   Đổi ảnh thì đổi cả tên tệp, vì thư mục assets được trình duyệt nhớ cả năm. */

export const THU = '/assets/san-pham/', DAU = 'mau-';
const CO_O = '(max-width:760px) 46vw, (max-width:1080px) 25vw, 18vw', CO_LON = '(max-width:760px) 100vw, 35vw';
const CU = {'thu-cong': 'ki-lung', 'the-thao': 'khan-lau-dau'};   // đường dẫn cũ vẫn chạy
const e = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
// chỉ cho xuống dòng sau dấu gạch chéo, để "Khăn Tay" không bị tách đôi
const tenDong = t => t.split('/').map(p => t.includes('/') ? e(p).replace(/ /g, '&nbsp;') : e(p)).join('/<wbr>');

const so = v => String(v).replace('.', ',');   // 75.5 viết là 75,5

/* ---------- những gì được hiện ---------- */
export const daDu = k => !k.an && !!k.ten && !!k.vai && (k.mau || []).length > 0 && k.mau.every(m => m.anh);
// các dòng còn ít nhất một mẫu đang hiện; dòng trống hoặc ẩn hết thì không lên web
export const dongHien = D => D.dong.map(g => ({...g, khan: g.khan.filter(daDu)})).filter(g => g.khan.length);
// chia ảnh thành hàng: tới 3 ảnh thì một hàng, nhiều hơn thì mỗi hàng 2, hàng cuối 3 nếu lẻ
export function chiaHang(L){ if (L.length <= 3) return L.length ? [L] : []; const R = []; for (let i = 0; i < L.length;){ const n = L.length - i === 3 ? 3 : 2; R.push(L.slice(i, i + n)); i += n; } return R; }
// mẫu chưa có ảnh đủ màu thì ảnh khác đầu tiên đứng thay, không có nữa thì dùng ảnh chính
export function anhBen(k){ const khac = k.khac || []; if (k.ben) return {ben: k.ben, khac}; if (khac.length) return {ben: khac[0][0], khac: khac.slice(1)}; return {ben: k.mau[0].anh, khac}; }
export const vongMau = k => Math.min(k.vong ?? k.mau.length, k.mau.length);
// bề rộng của một dòng ở đầu trang: dòng có một hai mẫu giữ số riêng, nhiều mẫu thì rộng dần theo số mẫu
const rongDong = (g, n) => n <= 2 && g.rong ? g.rong : Math.round((3.4 + .6125 * n) * 10) / 10;
export function coChu(k){
  const c = k.co || [], m = k.mau.length + ' màu'; if (!c.length) return m;
  if (c[0].length > 3) return c.length + ' khăn trong hộp, ' + m;
  return c.map(([r, d]) => so(r) + ' × ' + so(d)).join(' và ') + ' cm, ' + m;
}

/* ---------- dựng ---------- */
/* mau: nội dung cong-cu/san-pham.mau.html. tep: {tên ảnh: {'': url, '-vua': url, '-nho': url}} cho ảnh nháp chưa lên web */
export function dung(D, mau, {tep = null} = {}){
  const A = D.anh, G = dongHien(D), T = (n, c) => (tep && tep[n] && tep[n][c]) || THU + n + c + '.webp';
  const lop = n => 'hinh' + (A[n][4] === 'day' ? ' day' : [...A[n][4]].map(c => ' ' + c).join(''));
  const anh = (n, co, alt = '', them = '', nho = false) => { const [w, h, v, s, , le] = A[n];
    return `<img class="${lop(n)}${them}" src="${T(n, '-nho')}" srcset="${T(n, '-nho')} ${s}w, ${T(n, '-vua')} ${v}w${nho ? '' : `, ${T(n, '')} ${w}w`}" sizes="${co}" width="${w}" height="${h}" alt="${e(alt)}" loading="lazy" decoding="async"${le != null ? ` style="--p:${le}%"` : ''}>`; };
  const dai = [], dong = [], loi = [], menu = [], cot = [], KH = {};
  G.forEach((g, i) => {
    const n = g.khan.length, rong = rongDong(g, n); cot.push(`minmax(86px,${rong}fr)`);
    dai.push(`<div class="dong" style="--n:${rong};--i:${i}">\n<div class="dais">` + g.khan.map(k => {
      // lát hẹp cắt sẵn cho dòng đông mẫu; mẫu đó chuyển sang dòng thưa thì lát không đủ rộng, dùng ảnh đủ
      const v = k.vai, r = D.vai[v], du = n <= 4 && r < 200;
      return `<a class="dai" href="#${DAU}${k.ma}" data-ma="${k.ma}" aria-label="${e(k.ten)}"><span class="mieng"><picture><source media="(max-width:760px)" srcset="${T(v, du ? '' : '-nho')}"><img class="hep" src="${T(v, du ? '' : '-hep')}" width="${du ? 576 : r}" height="864" alt=""></picture><i></i><span>${e(k.ten)}</span></span></a>`;
    }).join('') + `</div>\n<a class="nhan" href="#${g.id}"><b>${tenDong(g.ten)}</b></a>\n</div>`);
    const O = [];
    g.khan.forEach(k => {
      const m = k.mau[0], b = anhBen(k);
      O.push(`<a class="khan" href="#${DAU}${k.ma}" data-ma="${k.ma}"><span class="khung">${anh(m.anh, CO_O, k.ten + ', màu ' + m.ten.toLowerCase(), ' ro', true)}</span><span class="ten"><span class="gach">${e(k.ten)}</span></span>${k.goi ? `<span class="co">${e(k.goi)}</span>` : ''}<span class="co">${coChu(k)}</span></a>`);
      (k.them || []).forEach(t => O.push(`<a class="khan" href="#${DAU}${k.ma}" data-ma="${k.ma}" data-khoa="${t}" aria-label="${e(k.ten)}, xem ảnh khi mở ra"><span class="khung">${anh(t, CO_O, k.ten + ' khi mở ra', ' ro', true)}</span></a>`));
      KH[k.ma] = {ten: k.ten, co: k.co || [], chat: k.chat || '', mau: k.mau.map(m => [m.anh, m.ten, m.nen]), vong: vongMau(k), ben: b.ben, hang: chiaHang(b.khac), vai: k.vai, ...(k.goi && {goi: k.goi}), ...(k.loi && {loi: k.loi}), ...(k.link && {link: k.link})};
    });
    const k0 = g.khan[0], ben0 = anhBen(k0).ben;
    dong.push(`<section id="${g.id}" class="khoi" data-dau="${k0.ma}">${CU[g.id] ? `<span class="neo" id="${CU[g.id]}"></span>` : ''}\n<div class="dau"><h2>${tenDong(g.ten)}</h2><p>${e(g.mo)}</p>${g.link ? `<a class="link-arrow" href="${e(g.link[1])}">${e(g.link[0])}</a>` : ''}</div>\n`
      + `<a class="to-nho" href="#${DAU}${k0.ma}" data-ma="${k0.ma}" data-khoa="${ben0}" aria-label="Các màu của ${e(k0.ten)}">${anh(ben0, '100vw')}</a>\n<div class="bay">\n` + O.join('\n') + '\n</div>\n</section>');
    loi.push(`<a href="#${g.id}">${tenDong(g.ten)}</a>`);
    menu.push(t => `<li><a href="${t}#${g.id}"><span>${tenDong(g.ten)}</span></a></li>`);
  });
  const khoiMenu = (truoc, hienTai) => `<div class="co-td"><a href="san-pham.html"${hienTai ? ' class="current" aria-current="page"' : ''}>Sản phẩm</a><div class="thuc-don"><ul class="td-ds" aria-label="Các dòng khăn">${menu.map(m => m(truoc)).join('')}</ul></div></div>`;
  const k0 = G[0].khan[0], O = {MENU: khoiMenu('', true), COT: cot.join(' '), DAI: dai.join('\n'), DONG: dong.join('\n\n'), LOI: loi.join(''), NHAY: (G.find(g => g.id === 'khan-mat') || G[0]).id, TO_MA: DAU + k0.ma, TO_TEN: e(k0.ten), TO_KHOA: k0.ma, TO_ANH: anh(anhBen(k0).ben, CO_LON)};
  const trang = mau.replace(/\[\[([A-Z_]+)\]\]/g, (_, a) => { if (!(a in O)) throw new Error('Khung trang có ô lạ: ' + a); return O[a]; });
  // chỉ gửi cho trang những ảnh đang dùng
  const dungAnh = new Set(Object.values(KH).flatMap(k => [...k.mau.map(m => m[0]), k.ben, ...k.hang.flat().map(x => x[0])])), loc = o => Object.fromEntries(Object.entries(o).filter(([n]) => dungAnh.has(n)));
  return {trang, sp: {khan: KH, anh: loc(A), alt: loc(D.alt)}, menu: khoiMenu('san-pham.html', false)};
}
// menu các dòng khăn ở đầu các trang khác nằm giữa hai dấu <!-- menu --> ... <!-- /menu -->
export function thayMenu(s, menu){ const a = '<!-- menu -->', b = '<!-- /menu -->', i = s.indexOf(a), j = s.indexOf(b); if (i < 0 || j < i || s.indexOf(a, i + 1) > 0) throw new Error('Không thấy đúng một cặp dấu menu'); return s.slice(0, i + a.length) + menu + s.slice(j); }

/* ---------- kiểm tra trước khi lên web ---------- */
/* Trả về [{loi: true|false, ma, dong, chu}]. loi: phải sửa mới đăng được, không thì chỉ là lời nhắc. coTep(tên) cho biết ảnh có thật hay không. */
const MA = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export function kiemTra(D, coTep = null){
  const R = [], them = (loi, chu, x = {}) => R.push({loi, chu, ...x}), thay = new Set();
  if (!D || !Array.isArray(D.dong) || !D.anh || !D.vai || !D.alt) return [{loi: true, chu: 'Danh sách khăn không đúng cấu trúc.'}];
  const coAnh = (n, kho) => MA.test(n || '') && Array.isArray(D.anh[n]) === (kho === 'anh') && (kho === 'anh' || D.vai[n] > 0) && (!coTep || coTep(n, kho));
  D.dong.forEach(g => {
    const tenG = g.ten || 'Dòng chưa đặt tên';
    if (!MA.test(g.id || '') || thay.has('#' + g.id)) them(true, `${tenG}: mã của dòng khăn bị trùng hoặc không hợp lệ.`, {dong: g.id}); thay.add('#' + g.id);
    if (!g.ten) them(true, 'Có một dòng khăn chưa đặt tên.', {dong: g.id});
    if (!g.khan.length) them(false, `${tenG} chưa có mẫu khăn nào nên chưa hiện trên web.`, {dong: g.id});
    else if (!g.khan.some(k => !k.an)) them(false, `${tenG} đang ẩn hết các mẫu nên không hiện trên web.`, {dong: g.id});
    g.khan.forEach(k => {
      const t = k.ten || 'Mẫu chưa đặt tên', x = {ma: k.ma}, loi = !k.an;   // mẫu đang ẩn được phép còn thiếu
      if (!MA.test(k.ma || '') || thay.has(k.ma)) them(true, `${t}: mã của mẫu bị trùng hoặc không hợp lệ.`, x); thay.add(k.ma);
      if (!k.ten) them(loi, 'Có một mẫu khăn chưa đặt tên.', x);
      if (!(k.mau || []).length) them(loi, `${t} chưa có màu nào. Thêm ít nhất một ảnh.`, x);
      (k.mau || []).forEach((m, i) => {
        if (!m.ten) them(loi, `${t}: màu thứ ${i + 1} chưa có tên.`, x);
        if (!m.anh) them(loi, `${t}: màu ${m.ten || 'thứ ' + (i + 1)} chưa có ảnh.`, x); else if (!coAnh(m.anh, 'anh')) them(true, `${t}: không thấy ảnh của màu ${m.ten || 'thứ ' + (i + 1)}.`, x);
      });
      if (k.ben && !coAnh(k.ben, 'anh')) them(true, `${t}: không thấy ảnh đủ các màu.`, x);
      (k.khac || []).forEach(([n, a], i) => { if (!coAnh(n, 'anh') || !(a > 0)) them(true, `${t}: không thấy ảnh khác thứ ${i + 1}.`, x); });
      (k.them || []).forEach(n => { if (!(k.khac || []).some(y => y[0] === n)) them(true, `${t}: ảnh hiện thêm ngoài lưới không còn trong mẫu.`, x); });
      if ((k.mau || []).length && !k.vai) them(loi, `${t} chưa có dải vải đầu trang.`, x); else if (k.vai && !coAnh(k.vai, 'vai')) them(true, `${t}: không thấy ảnh dải vải đầu trang.`, x);
      (k.co || []).forEach((c, i) => { if (!(c[0] > 0 && c[1] > 0)) them(loi, `${t}: cỡ thứ ${i + 1} cần đủ chiều rộng và chiều dài.`, x); else if (c.length > 3 && !c[3]) them(loi, `${t}: khăn thứ ${i + 1} trong bộ chưa có tên.`, x); });
      if (!(k.co || []).length && !k.an) them(false, `${t} chưa ghi cỡ.`, x);
      if (!k.chat && !k.an) them(false, `${t} chưa ghi thành phần.`, x);
    });
  });
  if (!R.some(r => r.loi) && !dongHien(D).length) them(true, 'Phải có ít nhất một mẫu khăn đang hiện.');
  return R;
}

/* ---------- ghi san-pham.json ---------- */
// mỗi màu, mỗi ảnh một dòng, để xem lại lịch sử trên GitHub thấy ngay chỗ nào đổi
export function vietJson(D){
  const J = JSON.stringify, khoi = (o, t) => { const K = Object.entries(o); return K.length ? '{\n' + K.map(([k, v]) => t + ' ' + J(k) + ': ' + J(v)).join(',\n') + '\n' + t + '}' : '{}'; };
  const khan = k => '   {\n' + Object.entries(k).map(([a, v]) => '    ' + J(a) + ': ' + (a === 'mau' || a === 'khac' ? (v.length ? '[\n' + v.map(x => '     ' + J(x)).join(',\n') + '\n    ]' : '[]') : J(v))).join(',\n') + '\n   }';
  const dong = g => '  {\n' + Object.entries(g).map(([a, v]) => '   ' + J(a) + ': ' + (a === 'khan' ? (v.length ? '[\n' + v.map(khan).join(',\n') + '\n   ]' : '[]') : J(v))).join(',\n') + '\n  }';
  return '{\n "dong": [\n' + D.dong.map(dong).join(',\n') + '\n ],\n "anh": ' + khoi(D.anh, ' ') + ',\n "vai": ' + khoi(D.vai, ' ') + ',\n "alt": ' + khoi(D.alt, ' ') + '\n}\n';
}
// bản cũ ghi ảnh khác theo hàng (hang) và số màu đổi vòng cho mọi mẫu: đưa về cách ghi hiện nay
export function doiKieuCu(D){
  D.dong.forEach(g => { if (g.id === 'khan-mat' && g.rong === 13.2) delete g.rong;
    g.khan = g.khan.map(k => { const o = {}; Object.entries(k).forEach(([a, v]) => { if (a === 'hang') o.khac = v.flat(); else if (a !== 'vong' || v < k.mau.length) o[a] = v; }); if (!o.khac) o.khac = []; return o; }); });
  return D;
}
