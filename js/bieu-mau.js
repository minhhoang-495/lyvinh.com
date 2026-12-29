/* Biểu mẫu "Để lại lời nhắn" (lien-he.html) và "Nhận báo giá" (doanh-nghiep.html), cùng bản đồ bấm mới tải.

   Biểu mẫu:
   - Kiểm tra từng ô, báo lỗi ngay dưới ô đó.
   - Có data-endpoint: gửi thẳng tới máy chủ đặt tại Việt Nam (may-chu-vn/api/loi-nhan.php),
     không qua Cloudflare. Chỉ báo "đã gửi" khi máy chủ trả lời thành công.
   - data-endpoint còn trống (chưa có hosting): mở ứng dụng email của khách với nội dung
     điền sẵn, và nói rõ khách cần bấm Gửi trong ứng dụng đó.

   - Ô hay nhóm ô có data-dong (tên công ty, loại khăn, số lượng...) được ghép thành từng dòng
     ở đầu nội dung gửi đi, nên máy chủ không cần thêm cột nào.

   Bản đồ: chỉ nhúng Google Maps khi khách bấm "Hiện bản đồ", để không gửi
   thông tin trình duyệt của khách cho Google khi họ chưa muốn. */
(function(){
  var form = document.getElementById('contact-form');
  if (!form) return;
  var statusEl = document.getElementById('form-status');
  var btn = form.querySelector('.send');
  var MAIL = 'DMlyvinh@gmail.com';
  var ENDPOINT = (form.getAttribute('data-endpoint') || '').trim();
  var CONSENT_VERSION = form.getAttribute('data-consent-version') || '';

  // câu ghi chú dưới biểu mẫu nói đúng cách lời nhắn đang được gửi đi
  Array.prototype.forEach.call(form.querySelectorAll('.privacy [data-mode]'), function(el){
    el.hidden = el.getAttribute('data-mode') !== (ENDPOINT ? 'server' : 'mail');
  });

  function field(name){ return form.elements[name]; }
  function setErr(input, errId, bad){
    var e = document.getElementById(errId);
    if (e) e.hidden = !bad;
    if (bad) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return bad;
  }
  function digits(v){ return (v.match(/\d/g) || []).length; }

  var rules = [
    ['name',    'e-name',    function(el){ return el.value.trim().length < 2; }],
    ['phone',   'e-phone',   function(el){ return digits(el.value) < 9 || /[^0-9 +().-]/.test(el.value.trim()); }],
    ['email',   'e-email',   function(el){ var v = el.value.trim(); return v !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }],
    ['message', 'e-msg',     function(el){ return el.required && el.value.trim().length < 5; }],
    ['consent', 'e-consent', function(el){ return !el.checked; }]
  ];
  var TEN_NUT = btn.textContent, TIEU_DE = form.getAttribute('data-tieu-de') || 'Lời nhắn';

  // nội dung gửi đi: các dòng ghép từ ô có data-dong, rồi tới phần khách tự viết
  function noiDung(){
    var dong = [].map.call(form.querySelectorAll('[data-dong]'), function(el){
      var v = el.tagName === 'FIELDSET' ? [].map.call(el.querySelectorAll('input:checked'), function(i){ return i.value; }).join(', ') : el.value.trim();
      return el.getAttribute('data-dong') + ': ' + (v || '(chưa điền)');
    });
    return dong.concat(dong.length ? [''] : [], field('message').value.trim()).join('\n').trim();
  }

  function validate(){
    var first = null;
    rules.forEach(function(r){
      var el = field(r[0]);
      if (setErr(el, r[1], r[2](el)) && !first) first = el;
    });
    return first;
  }

  // gỡ lỗi của một ô ngay khi khách sửa lại cho đúng
  rules.forEach(function(r){
    var el = field(r[0]);
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function(){
      if (el.getAttribute('aria-invalid') === 'true') setErr(el, r[1], r[2](el));
    });
  });

  // tới từ link "Hỏi mua mẫu này" ở trang Sản phẩm: viết sẵn tên khăn và màu vào ô nội dung
  (function(){
    var q = new URLSearchParams(location.search), mau = (q.get('mau') || '').trim().slice(0, 60), sac = (q.get('mau-sac') || '').trim().slice(0, 30);
    var o = field('message');
    if (/^Bộ Quà tặng/.test(mau)) field('topic').selectedIndex = 1;   // hỏi bộ quà thì chọn sẵn mục quà tặng
    if (mau && !o.value) o.value = 'Tôi muốn hỏi mua ' + mau + (sac ? ', màu ' + sac : '') + '.';
  })();

  // trang Doanh nghiệp: bấm "Nhận báo giá" dưới một nhóm khách thì chọn sẵn nhóm đó và loại khăn hợp với nhóm
  [].forEach.call(document.querySelectorAll('a[data-nhom]'), function(a){
    a.addEventListener('click', function(){
      field('topic').value = a.getAttribute('data-nhom');
      var loai = a.getAttribute('data-loai').split('|');
      [].forEach.call(form.querySelectorAll('input[name=loai]'), function(i){ i.checked = loai.indexOf(i.value) > -1; });
    });
  });

  function say(text, kind){
    statusEl.textContent = text;
    statusEl.className = 'status' + (kind ? ' ' + kind : '');
  }

  var startedAt = Date.now();

  function mailtoHref(){
    var lines = [
      'Họ và tên: ' + field('name').value.trim(),
      'Điện thoại / Zalo: ' + field('phone').value.trim(),
      'Email: ' + (field('email').value.trim() || '(không có)'),
      'Cần: ' + field('topic').value,
      '',
      noiDung()
    ];
    return 'mailto:' + MAIL +
      '?subject=' + encodeURIComponent(TIEU_DE + ' từ website - ' + ((field('don-vi') && field('don-vi').value.trim()) || field('name').value.trim())) +
      '&body=' + encodeURIComponent(lines.join('\n'));
  }

  function failWithOptions(text){
    statusEl.className = 'status bad';
    statusEl.textContent = text + ' ';
    var a = document.createElement('a');
    a.className = 'ln'; a.href = mailtoHref(); a.textContent = 'Gửi bằng email thay thế';
    statusEl.appendChild(a);
  }

  form.addEventListener('submit', function(ev){
    ev.preventDefault();
    var bad = validate();
    if (bad){ bad.focus(); say('Còn ô chưa điền đúng, bạn xem dòng chữ đỏ bên dưới ô đó.', 'bad'); return; }
    if (field('botcheck') && field('botcheck').checked) return;

    if (!ENDPOINT){
      window.location.href = mailtoHref();
      say('Ứng dụng email của bạn vừa mở với nội dung đã điền sẵn. Bạn bấm Gửi trong ứng dụng đó để hoàn tất, hoặc nhắn Zalo 0984 732 676 cho nhanh.', '');
      return;
    }

    var payload = {
      name: field('name').value,
      phone: field('phone').value,
      email: field('email').value,
      topic: field('topic').value,
      message: noiDung(),
      consent: field('consent').checked,
      consent_version: CONSENT_VERSION,
      page: location.pathname,
      botcheck: field('botcheck') ? field('botcheck').checked : false,
      elapsed_ms: Date.now() - startedAt
    };
    btn.disabled = true; btn.textContent = 'Đang gửi...';
    say('', '');
    fetch(ENDPOINT, { method:'POST', mode:'cors', credentials:'omit', headers:{ 'Content-Type':'application/json', Accept:'application/json' }, body: JSON.stringify(payload) })
      .then(function(r){ return r.json().catch(function(){ return { ok:false }; }).then(function(j){ j.status = r.status; return j; }); })
      .then(function(res){
        if (res && res.ok){
          form.reset();
          startedAt = Date.now();
          say('Đã gửi. Xưởng sẽ liên hệ lại với bạn qua số điện thoại bạn để lại.', 'ok');
        } else if (res && res.status === 429){
          failWithOptions('Bạn vừa gửi nhiều lời nhắn liên tiếp, thử lại sau ít phút hoặc nhắn Zalo 0984 732 676.');
        } else {
          failWithOptions('Chưa gửi được. Bạn nhắn Zalo 0984 732 676, hoặc');
        }
      })
      .catch(function(){
        failWithOptions('Không kết nối được để gửi. Bạn kiểm tra mạng, nhắn Zalo 0984 732 676, hoặc');
      })
      .then(function(){ btn.disabled = false; btn.textContent = TEN_NUT; });
  });
})();

(function(){
  var btn = document.getElementById('map-load');
  if (!btn) return;
  btn.addEventListener('click', function(){
    var box = document.getElementById('map');
    var f = document.createElement('iframe');
    f.title = 'Bản đồ vị trí xưởng Khăn Bông Lý Vinh ở Phùng Xá';
    f.src = btn.getAttribute('data-src');
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.setAttribute('allowfullscreen', '');
    box.innerHTML = '';
    box.appendChild(f);
  });
})();
