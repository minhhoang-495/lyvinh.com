/* Dựng phần sinh ra từ danh sách khăn vào dist/. build.sh gọi tệp này sau khi chép các tệp tĩnh.

     node cong-cu/dung.mjs

   Đọc  cong-cu/san-pham.json, cong-cu/san-pham.mau.html
   Viết dist/san-pham.html, dist/js/san-pham-du-lieu.js, menu dòng khăn ở đầu mọi trang trong dist/,
        dist/phien-ban.json (trang quản trị hỏi tệp này để biết bản mới đã lên web chưa)
   Danh sách có lỗi hoặc thiếu ảnh thì dừng với mã 1: Cloudflare không đăng, web giữ nguyên bản đang chạy. */
import {readFileSync, writeFileSync, existsSync, readdirSync, copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dung, kiemTra, thayMenu} from '../js/dung-san-pham.mjs';

const GOC = new URL('..', import.meta.url), D_ = new URL('dist/', GOC), doc = p => readFileSync(new URL(p, GOC), 'utf8');
const tho = doc('cong-cu/san-pham.json'), D = JSON.parse(tho), anh = new URL('dist/assets/san-pham/', GOC);
const coTep = (n, kho) => (kho === 'vai' ? ['', '-hep', '-nho'] : ['', '-vua', '-nho']).every(c => existsSync(new URL(n + c + '.webp', anh)));
const L = kiemTra(D, coTep); L.forEach(x => console.log((x.loi ? 'LỖI   ' : 'Nhắc  ') + x.chu));
if (L.some(x => x.loi)){ console.error('Dừng lại: web giữ nguyên bản đang chạy.'); process.exit(1); }

const {trang, sp, menu} = dung(D, doc('cong-cu/san-pham.mau.html'));
writeFileSync(new URL('san-pham.html', D_), trang);
writeFileSync(new URL('js/san-pham-du-lieu.js', D_), '/* Do cong-cu/dung.mjs viết ra từ cong-cu/san-pham.json. */\nwindow.LV_SP=' + JSON.stringify(sp).replace(/</g, '\\u003c') + ';\n');
readdirSync(D_).filter(f => f.endsWith('.html')).forEach(f => { const u = new URL(f, D_), s = readFileSync(u, 'utf8'); if (s.includes('<!-- menu -->')) writeFileSync(u, thayMenu(s, menu)); });
copyFileSync(new URL('cong-cu/san-pham.mau.html', GOC), new URL('js/san-pham.mau.txt', D_));   // trang quản trị dùng để xem thử
// cùng cách tính mã với Git, nên trùng với mã GitHub trả về lúc đăng
const b = Buffer.from(tho); writeFileSync(new URL('phien-ban.json', D_), JSON.stringify({sanPham: createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex')}) + '\n');
console.log('Đã dựng san-pham.html: ' + Math.round(trang.length / 1024) + ' KB, ' + Object.keys(sp.khan).length + ' mẫu khăn');
