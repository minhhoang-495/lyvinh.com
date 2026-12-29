#!/usr/bin/env python3
"""Dựng trang Sản phẩm từ danh sách khăn.

  python3 cong-cu/tao-san-pham.py

Đọc  cong-cu/san-pham.json      danh sách dòng khăn, mẫu, màu, cỡ, ảnh
     cong-cu/san-pham.mau.html  khung trang
Viết san-pham.html, js/san-pham-du-lieu.js, menu dòng khăn ở mọi trang và hàng nhãn cuối trang chủ

Trong san-pham.json:
  dong[]         id, ten, mo (câu giới thiệu), rong (bề rộng ở đầu trang), link [chữ, đường dẫn] nếu có
  dong[].khan[]  ma (đuôi đường dẫn #mau-...), ten, co [[rộng, dài, trọng lượng, tên khăn nếu là bộ]], chat, mau [{ten, anh, nen}],
                 goi (vài chữ gợi hình, hiện dưới tên), loi (đoạn mô tả trong cửa sổ), link [chữ, đường dẫn],
                 vong (số màu đổi vòng trong lưới), ben (ảnh đủ màu), hang (các ảnh còn lại, theo hàng), vai (dải vải đầu trang)
  alt            tên ảnh -> câu tả ảnh cho người dùng trình đọc màn hình
  anh            tên ảnh -> [rộng, cao, rộng bản -vua, rộng bản -nho, cạnh cắt hoặc "day", lề %]
Mỗi ảnh có ba tệp trong assets/san-pham/: ten.webp, ten-vua.webp, ten-nho.webp. Đổi ảnh thì đổi cả tên tệp,
vì thư mục assets được trình duyệt nhớ cả năm.
"""
import json, os
from html import escape as e
GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
doc = lambda p: open(os.path.join(GOC, p), encoding='utf-8').read()
D = json.loads(doc('cong-cu/san-pham.json')); A = D['anh']; THU = '/assets/san-pham/'
MAU = 'mau-'  # đường dẫn mở thẳng một mẫu: san-pham.html#mau-khan-hoa

# chỉ cho xuống dòng sau dấu gạch chéo, để "Khăn tay" không bị tách đôi
def ten_dong(t):
    return '/<wbr>'.join(e(p).replace(' ', '&nbsp;') if '/' in t else e(p) for p in t.split('/'))
def lop(n):
    c = A[n][4]; return 'hinh' + (' day' if c == 'day' else ''.join(' ' + x for x in c))
def le(n):
    return f' style="--p:{A[n][5]}%"' if len(A[n]) > 5 else ''
def anh(n, co, alt='', them='', nho=False):
    w, h, v, s = A[n][:4]
    ss = f'{THU}{n}-nho.webp {s}w, {THU}{n}-vua.webp {v}w' + ('' if nho else f', {THU}{n}.webp {w}w')
    return f'<img class="{lop(n)}{them}" src="{THU}{n}-nho.webp" srcset="{ss}" sizes="{co}" width="{w}" height="{h}" alt="{e(alt)}" loading="lazy" decoding="async"{le(n)}>'
def co_chu(k):
    if len(k['co'][0]) > 3: return f'{len(k["co"])} khăn trong hộp, {len(k["mau"])} màu'
    return ' và '.join(f'{r} × {d}' for r, d, _ in k['co']) + f' cm, {len(k["mau"])} màu'

CU = {'thu-cong': 'ki-lung', 'the-thao': 'khan-lau-dau'}  # đường dẫn cũ vẫn chạy
KET = '\n<p class="ket">Ưng mẫu nào, bạn nhắn cho chúng tôi ở trang <a class="ln" href="dat-hang.html">Đặt hàng</a>. Còn muốn biết khăn được dệt ra sao thì ghé <a class="ln" href="cau-chuyen.html">Câu chuyện</a>.</p>'
CO_O = '(max-width:760px) 46vw, (max-width:1080px) 25vw, 18vw'
CO_LON = '(max-width:760px) 100vw, 35vw'
dai = []; dong = []; loi = []; menu = []; n = 0
for i, g in enumerate(D['dong']):
    L = []
    for k in g['khan']:
        v, r = k['vai'], D['vai'][k['vai']]
        L.append(f'<a class="dai" href="#{MAU}{k["ma"]}" data-ma="{k["ma"]}" aria-label="{e(k["ten"])}"><span class="mieng"><picture><source media="(max-width:760px)" srcset="{THU}{v}-nho.webp"><img class="hep" src="{THU}{v}-hep.webp" width="{r}" height="864" alt=""></picture><i></i><span>{e(k["ten"])}</span></span></a>')
    dai.append(f'<div class="dong" style="--n:{g["rong"]};--i:{i}">\n<div class="dais">' + ''.join(L) + f'</div>\n<a class="nhan" href="#{g["id"]}"><b>{ten_dong(g["ten"])}</b></a>\n</div>')
    O = []
    for k in g['khan']:
        m = k['mau'][0]; goi = f'<span class="co">{e(k["goi"])}</span>' if k.get('goi') else ''
        O.append(f'<a class="khan" href="#{MAU}{k["ma"]}" data-ma="{k["ma"]}"><span class="khung">{anh(m["anh"], CO_O, k["ten"] + ", màu " + m["ten"].lower(), " ro", True)}</span><span class="ten"><span class="gach">{e(k["ten"])}</span></span>{goi}<span class="co">{co_chu(k)}</span></a>')
        for t in k.get('them', []):
            O.append(f'<a class="khan" href="#{MAU}{k["ma"]}" data-ma="{k["ma"]}" data-khoa="{t}" aria-label="{e(k["ten"])}, xem ảnh khi mở ra"><span class="khung">{anh(t, CO_O, k["ten"] + " khi mở ra", " ro", True)}</span></a>')
    k0 = g['khan'][0]
    neo = f'<span class="neo" id="{CU[g["id"]]}"></span>' if g['id'] in CU else ''
    link = f'<a class="link-arrow thoi" href="{g["link"][1]}"><span>{e(g["link"][0])}</span><i aria-hidden="true"></i></a>' if g.get('link') else ''
    ket = KET if g is D['dong'][-1] else ''
    dong.append(f'<section id="{g["id"]}" class="khoi" data-dau="{k0["ma"]}">{neo}\n<div class="dau"><h2>{ten_dong(g["ten"])}</h2><p>{e(g["mo"])}</p>{link}</div>\n'
        f'<a class="to-nho" href="#{MAU}{k0["ma"]}" data-ma="{k0["ma"]}" data-khoa="{k0["ben"]}" aria-label="Các màu của {e(k0["ten"])}">{anh(k0["ben"], "100vw")}</a>\n<div class="bay">\n' + '\n'.join(O) + f'\n</div>{ket}\n</section>')
    loi.append(f'<a href="#{g["id"]}">{ten_dong(g["ten"])}</a>')
    menu.append(f'<li><a href="{{}}#{g["id"]}"><span>{ten_dong(g["ten"])}</span></a></li>')

def khoi_menu(truoc, hien_tai=False):
    return ('<div class="co-td"><a href="san-pham.html"' + (' class="current" aria-current="page"' if hien_tai else '') + '>Sản phẩm</a>'
        '<div class="thuc-don"><ul class="td-ds" aria-label="Các dòng khăn">' + ''.join(m.format(truoc) for m in menu) + '</ul></div></div>')

k0 = D['dong'][0]['khan'][0]
T = doc('cong-cu/san-pham.mau.html')
for a, b in {'MENU': khoi_menu('', True), 'COT': ' '.join(f'minmax(86px,{g["rong"]}fr)' for g in D['dong']), 'DAI': '\n'.join(dai), 'DONG': '\n\n'.join(dong), 'LOI': ''.join(loi),
             'TO_MA': MAU + k0['ma'], 'TO_TEN': e(k0['ten']), 'TO_KHOA': k0['ma'], 'TO_ANH': anh(k0['ben'], CO_LON)}.items():
    assert '[[' + a + ']]' in T, a
    T = T.replace('[[' + a + ']]', b)
assert '[[' not in T
open(os.path.join(GOC, 'san-pham.html'), 'w', encoding='utf-8').write(T)

# dữ liệu cho cửa sổ từng mẫu
KH = {}
for g in D['dong']:
    for k in g['khan']:
        KH[k['ma']] = dict(ten=k['ten'], co=k['co'], chat=k['chat'], mau=[[m['anh'], m['ten'], m['nen']] for m in k['mau']], vong=k['vong'], ben=k['ben'], hang=k['hang'], vai=k['vai'], **{x: k[x] for x in ('goi', 'loi', 'link') if k.get(x)})
js = json.dumps(dict(khan=KH, anh=A, alt=D['alt']), ensure_ascii=False, separators=(',', ':'))
open(os.path.join(GOC, 'js/san-pham-du-lieu.js'), 'w', encoding='utf-8').write('/* Do cong-cu/tao-san-pham.py viết ra từ cong-cu/san-pham.json, đừng sửa tay. */\nwindow.LV_SP=' + js + ';\n')

# menu các dòng khăn ở đầu các trang khác, nằm giữa hai dấu <!-- menu --> ... <!-- /menu -->
for f in ('index.html', 'cau-chuyen.html', 'dat-hang.html', 'chinh-sach-bao-mat.html'):
    s = doc(f); a, b = '<!-- menu -->', '<!-- /menu -->'
    assert s.count(a) == s.count(b) == 1, f
    i, j = s.index(a) + len(a), s.index(b)
    s = s[:i] + khoi_menu('san-pham.html') + s[j:]
    if f == 'index.html':  # hàng nhãn các dòng khăn ở cuối trang chủ
        a, b = '<!-- dong -->', '<!-- /dong -->'; i, j = s.index(a) + len(a), s.index(b)
        s = s[:i] + '<div class="nhan-dong">' + ''.join(f'<a class="nhan" style="--i:{n}" href="san-pham.html#{g["id"]}"><b>{ten_dong(g["ten"])}</b></a>' for n, g in enumerate(D['dong'])) + '</div>' + s[j:]
    open(os.path.join(GOC, f), 'w', encoding='utf-8').write(s)
print('Đã dựng san-pham.html:', len(T) // 1024, 'KB,', len(KH), 'mẫu khăn; dữ liệu', len(js) // 1024, 'KB')
