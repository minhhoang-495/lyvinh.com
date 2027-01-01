/* Trang quản trị: nói chuyện với GitHub. Khóa của Minh chỉ nằm trong trình duyệt và chỉ gửi tới api.github.com. */
export const KHO = 'minhhoang-495/lyvinh.com', NHANH = 'main', TEP = 'cong-cu/san-pham.json', THU_ANH = 'assets/san-pham/';
const API = 'https://api.github.com/repos/' + KHO, CAT = 'lv-khoa';
export const TAO_KHOA = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({name: 'Quan tri Ly Vinh', description: 'Dang thay doi san pham tu trang quan tri', target_name: KHO.split('/')[0], expires_in: '366', contents: 'write'});
const ngu = ms => new Promise(x => setTimeout(x, ms));

export class Loi extends Error { constructor(chu, ma){ super(chu); this.ma = ma; } }

/* ---------- khóa ---------- */
let khoa = '';
const kho = (k, f) => { try { return f(window[k]); } catch (_) { return null; } };   // trình duyệt chặn lưu thì vẫn chạy, chỉ không nhớ
export const coKhoa = () => !!khoa;
export function docKhoa(){ khoa = kho('localStorage', s => s.getItem(CAT)) || kho('sessionStorage', s => s.getItem(CAT)) || ''; return !!khoa; }
export function quenKhoa(){ khoa = ''; kho('localStorage', s => s.removeItem(CAT)); kho('sessionStorage', s => s.removeItem(CAT)); }
// thử khóa bằng một mẩu dữ liệu không gắn vào đâu: cách duy nhất biết khóa có quyền ghi mà không đổi gì trên web
export async function nhanKhoa(k, nho){
  k = k.trim(); if (!/^(github_pat_|ghp_)\w+$/.test(k)) throw new Loi('Khóa GitHub bắt đầu bằng github_pat_. Kiểm tra xem đã chép đủ chưa.', 0);
  await goi('/git/blobs', {method: 'POST', body: {content: 'thu khoa', encoding: 'utf-8'}, k});
  quenKhoa(); khoa = k; kho(nho ? 'localStorage' : 'sessionStorage', s => s.setItem(CAT, k));
}

/* ---------- gọi ---------- */
async function goi(duong, {method = 'GET', body, k = khoa, cho = null} = {}, lan = 0){
  let r; const dau = {Accept: 'application/vnd.github+json'};   // chỉ dùng tiêu đề GitHub cho phép gọi từ trình duyệt
  if (k) dau.Authorization = 'Bearer ' + k;
  try { r = await fetch(API + duong, {method, cache: 'no-store', headers: dau, body: body && JSON.stringify(body)}); } catch (_) { throw new Loi('Không nối được tới GitHub. Kiểm tra mạng rồi thử lại. Bản nháp vẫn còn trên máy này.', 0); }
  if (r.ok) return r.json();
  const t = await r.json().catch(() => ({})), loi = t.message || '', nghi = +r.headers.get('retry-after');
  if (lan < 4 && (r.status === 429 || r.status === 403) && (nghi || /secondary rate/i.test(loi))){ const s = nghi || 30 * (lan + 1); if (cho) cho(s); await ngu(s * 1000); return goi(duong, {method, body, k, cho}, lan + 1); }
  if (lan < 2 && r.status >= 500){ await ngu(1500 * (lan + 1)); return goi(duong, {method, body, k, cho}, lan + 1); }
  if (r.status === 401) throw new Loi('GitHub không nhận khóa này. Khóa có thể đã hết hạn hoặc chép thiếu. Tạo khóa mới rồi dán lại.', 401);
  if (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0') throw new Loi('GitHub đang giới hạn số lần hỏi. Thử lại sau ít phút, hoặc nhập khóa để không bị giới hạn.', 403);
  if (r.status === 403) throw new Loi('Khóa này chưa có quyền ghi. Tạo lại khóa và để mục Contents là "Read and write".', 403);
  if (r.status === 404) throw new Loi(k ? 'Khóa này không mở được kho của web. Khi tạo khóa, chọn đúng kho ' + KHO + '.' : 'Không thấy dữ liệu của web trên GitHub.', 404);
  throw new Loi('GitHub trả lời lỗi ' + r.status + (loi ? ': ' + loi : '') + '.', r.status);
}
const giaiMa = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
const sang64 = b => new Promise((x, l) => { const f = new FileReader(); f.onload = () => x(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => l(new Loi('Không đọc được ảnh vừa thêm.', 0)); f.readAsDataURL(b); });

// {dau: mã bản mới nhất của kho, ma: mã của san-pham.json, D: danh sách khăn}
export async function taiDanhSach(ban = null){
  const dau = ban || (await goi('/git/ref/heads/' + NHANH)).object.sha, t = await goi('/contents/' + TEP + '?ref=' + dau); return {dau, ma: t.sha, D: JSON.parse(giaiMa(t.content))};
}
export async function cacBan(){
  return (await goi('/commits?sha=' + NHANH + '&path=' + encodeURIComponent(TEP) + '&per_page=30')).map(c => ({ma: c.sha, luc: new Date(c.commit.committer.date), chu: c.commit.message.split('\n')[0], ai: c.commit.author.name}));
}
// tên các tệp ảnh đang có trong kho
export async function cacTepAnh(){
  const c = await goi('/git/ref/heads/' + NHANH), t = await goi('/git/trees/' + c.object.sha + '?recursive=1'); return new Set(t.tree.filter(x => x.path.startsWith(THU_ANH)).map(x => x.path.slice(THU_ANH.length)));
}

/* ---------- đăng: mọi ảnh và danh sách nằm trong một lần ghi duy nhất, nên web không bao giờ nhận nửa chừng ---------- */
/* anh: [{ten: 'khan-hoa-x.webp', blob}], van: nội dung san-pham.json, goc: mã của bản đang sửa dở */
export async function dang({anh, van, goc, chu, tien}){
  const cho = s => tien(null, 'GitHub yêu cầu chờ ' + s + ' giây'), tong = anh.length + 2, cay = []; let xong = 0;
  // kiểm tra trước khi gửi ảnh, để khỏi chờ rồi mới biết bị lệch
  const xem = async () => { const t = await taiDanhSach(); if (t.ma !== goc) throw Object.assign(new Loi('Danh sách khăn trên web đã đổi sau khi bạn mở trang này.', 'lech'), {moi: t}); return t; };
  let t = await xem(); tien(0, 'Đang gửi');
  const gui = async a => { const r = await goi('/git/blobs', {method: 'POST', body: {content: await sang64(a.blob), encoding: 'base64'}, cho}); cay.push({path: THU_ANH + a.ten, mode: '100644', type: 'blob', sha: r.sha}); tien(++xong / tong, 'Đang gửi ảnh ' + xong + ' trên ' + anh.length); };
  // GitHub chỉ cho ghi khoảng 80 lần mỗi phút: nhiều ảnh thì gửi giãn ra
  const gian = anh.length > 60 ? 800 : 0, hang = [...anh];
  await Promise.all(Array.from({length: gian ? 1 : 3}, async () => { for (let a; (a = hang.shift());){ await gui(a); if (gian) await ngu(gian); } }));
  const ds = await goi('/git/blobs', {method: 'POST', body: {content: van, encoding: 'utf-8'}, cho}); cay.push({path: TEP, mode: '100644', type: 'blob', sha: ds.sha}); tien(++xong / tong, 'Đang ghi danh sách khăn');
  for (let lan = 0; ; lan++){
    const cu = await goi('/git/commits/' + t.dau), moi = await goi('/git/trees', {method: 'POST', body: {base_tree: cu.tree.sha, tree: cay}, cho}), c = await goi('/git/commits', {method: 'POST', body: {message: chu, tree: moi.sha, parents: [t.dau]}, cho});
    try { await goi('/git/refs/heads/' + NHANH, {method: 'PATCH', body: {sha: c.sha, force: false}, cho}); tien(1, 'Đã gửi'); return {dau: c.sha, ma: ds.sha}; }
    // có người vừa ghi vào kho đúng lúc này: nếu danh sách khăn không đổi thì ghi tiếp lên bản mới
    catch (e){ if (e.ma !== 422 || lan > 2) throw e; t = await xem(); }
  }
}

/* ---------- chờ web cập nhật ---------- */
// hỏi chính web xem đang chạy bản nào; lâu quá thì hỏi GitHub xem Cloudflare có báo lỗi không
export async function choWeb({dau, ma}, {han = 30 * 60e3, nhip = 7000} = {}){
  const t0 = Date.now(); let hoi = 0;
  while (Date.now() - t0 < han){
    try { const r = await fetch('/phien-ban.json?' + Date.now(), {cache: 'no-store'}); if (r.ok && (await r.json()).sanPham === ma) return 'xong'; } catch (_) {}
    if (Date.now() - t0 > 60e3 + hoi * 60e3){ hoi++; try { const c = (await goi('/commits/' + dau + '/check-runs', {k: ''})).check_runs || []; if (c.some(x => ['failure', 'cancelled', 'timed_out'].includes(x.conclusion))) return 'loi'; } catch (_) {} }
    await ngu(nhip);
  }
  return 'lau';
}
