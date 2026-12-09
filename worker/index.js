/* Nhận lời nhắn từ biểu mẫu trang Đặt hàng và chuyển tới Google Apps Script
   chạy trong tài khoản Google của chủ website. Apps Script ghi vào Google Sheet
   và gửi email báo về Gmail. Không có dịch vụ trung gian nào khác.

   Trình duyệt chỉ gọi /api/loi-nhan trên chính trang web; địa chỉ Apps Script
   và mã bí mật nằm trong phần Secrets của Cloudflare, không lộ ra ngoài. */

const TOPICS = [
  'Mua khăn dùng trong nhà',
  'Combo quà tặng 20/10, 20/11',
  'Đặt số lượng cho cửa hàng, đại lý',
  'Việc khác'
];
const CONSENT_VERSION = '2026-12-09';
const MIN_FILL_MS = 3000;          // điền form nhanh hơn 3 giây: gần như chắc là máy
const LIMIT_PER_HOUR = 5;          // mỗi máy tối đa 5 lời nhắn một giờ (giới hạn mềm)

const hits = new Map();            // bộ đếm tạm trong bộ nhớ, đủ chặn gửi dồn dập

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin'
    }
  });
}

function clean(v, max) {
  if (typeof v !== 'string') return '';
  // bỏ ký tự điều khiển, giữ xuống dòng
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

async function ipKey(request) {
  const ip = request.headers.get('cf-connecting-ip') || '';
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('lyvinh:' + ip));
  return [...new Uint8Array(d)].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
}

function tooMany(key) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter(t => now - t < 3600e3);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > LIMIT_PER_HOUR;
}

async function handleMessage(request, env) {
  // chỉ nhận từ chính trang web
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return json(403, { ok: false, error: 'origin' });
  if (!(request.headers.get('content-type') || '').includes('application/json')) return json(415, { ok: false, error: 'type' });

  let body;
  try {
    const raw = await request.text();
    if (raw.length > 20000) return json(413, { ok: false, error: 'size' });
    body = JSON.parse(raw);
  } catch { return json(400, { ok: false, error: 'json' }); }

  // bẫy máy: ô ẩn bị điền, hoặc gửi quá nhanh -> trả "thành công" giả, không xử lý
  const elapsed = Number(body.elapsed_ms) || 0;
  if (body.botcheck || elapsed < MIN_FILL_MS) return json(200, { ok: true });

  const data = {
    name: clean(body.name, 100),
    phone: clean(body.phone, 30),
    email: clean(body.email, 120),
    topic: TOPICS.includes(body.topic) ? body.topic : 'Việc khác',
    message: clean(body.message, 3000),
    consent: body.consent === true
  };

  const errors = [];
  if (data.name.length < 2) errors.push('name');
  if ((data.phone.match(/\d/g) || []).length < 9 || /[^0-9 +().-]/.test(data.phone)) errors.push('phone');
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.push('email');
  if (data.message.length < 5) errors.push('message');
  if (!data.consent) errors.push('consent');
  if (errors.length) return json(422, { ok: false, error: 'invalid', fields: errors });

  if (tooMany(await ipKey(request))) return json(429, { ok: false, error: 'rate' });

  if (!env.GAS_URL || !env.GAS_TOKEN) return json(503, { ok: false, error: 'not-configured' });

  try {
    const r = await fetch(env.GAS_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: env.GAS_TOKEN, consent_version: CONSENT_VERSION, ...data }),
      redirect: 'follow'
    });
    const res = await r.json().catch(() => null);
    if (res && res.ok) return json(200, { ok: true });
    return json(502, { ok: false, error: 'upstream' });
  } catch {
    return json(502, { ok: false, error: 'upstream' });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/loi-nhan') {
      if (request.method !== 'POST') return json(405, { ok: false, error: 'method' });
      return handleMessage(request, env);
    }
    if (url.pathname.startsWith('/api/')) return json(404, { ok: false, error: 'not-found' });
    return env.ASSETS.fetch(request);
  }
};
