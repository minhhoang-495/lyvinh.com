/* Biểu mẫu "Để lại lời nhắn" trên trang dat-hang.html.

   - Kiểm tra từng ô, báo lỗi ngay dưới ô đó.
   - Có access key Web3Forms (data-key trên thẻ form): gửi thẳng tới email xưởng,
     chỉ báo "đã gửi" khi máy chủ trả lời thành công.
   - Chưa có key: mở ứng dụng email của khách với nội dung đã điền sẵn,
     và nói rõ là khách cần bấm Gửi trong ứng dụng đó. */
(function(){
  var form = document.getElementById('contact-form');
  if (!form) return;
  var statusEl = document.getElementById('form-status');
  var btn = form.querySelector('.send');
  var MAIL = 'DMlyvinh@gmail.com';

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
    ['message', 'e-msg',     function(el){ return el.value.trim().length < 5; }],
    ['consent', 'e-consent', function(el){ return !el.checked; }]
  ];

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

  function say(text, kind){
    statusEl.textContent = text;
    statusEl.className = 'status' + (kind ? ' ' + kind : '');
  }

  function mailtoFallback(){
    var lines = [
      'Họ và tên: ' + field('name').value.trim(),
      'Điện thoại / Zalo: ' + field('phone').value.trim(),
      'Email: ' + (field('email').value.trim() || '(không có)'),
      'Cần: ' + field('topic').value,
      '',
      field('message').value.trim()
    ];
    var href = 'mailto:' + MAIL +
      '?subject=' + encodeURIComponent('Lời nhắn từ website - ' + field('name').value.trim()) +
      '&body=' + encodeURIComponent(lines.join('\n'));
    window.location.href = href;
    say('Ứng dụng email của bạn vừa mở với nội dung đã điền sẵn. Bạn bấm Gửi trong ứng dụng đó để hoàn tất, hoặc nhắn Zalo cho nhanh.', '');
  }

  form.addEventListener('submit', function(ev){
    ev.preventDefault();
    var bad = validate();
    if (bad){ bad.focus(); say('Còn ô chưa điền đúng, bạn xem dòng chữ đỏ bên dưới ô đó.', 'bad'); return; }
    if (field('botcheck') && field('botcheck').checked) return;

    var key = (form.getAttribute('data-key') || '').trim();
    if (!key){ mailtoFallback(); return; }

    var data = new FormData(form);
    data.append('access_key', key);
    btn.disabled = true; btn.textContent = 'Đang gửi...';
    say('', '');
    fetch('https://api.web3forms.com/submit', { method:'POST', body:data, headers:{ Accept:'application/json' } })
      .then(function(r){ return r.json().catch(function(){ return { success:false }; }); })
      .then(function(res){
        if (res && res.success){
          form.reset();
          say('Đã gửi lời nhắn. Xưởng sẽ liên hệ lại với bạn qua số điện thoại bạn để lại.', 'ok');
        } else {
          say('Chưa gửi được lời nhắn. Bạn thử lại sau ít phút, hoặc nhắn Zalo 0984 732 676.', 'bad');
        }
      })
      .catch(function(){
        say('Không kết nối được để gửi. Bạn kiểm tra mạng rồi thử lại, hoặc nhắn Zalo 0984 732 676.', 'bad');
      })
      .then(function(){ btn.disabled = false; btn.textContent = 'Gửi lời nhắn'; });
  });
})();
