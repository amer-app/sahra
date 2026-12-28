// Cloudflare Worker: بيستقبل «في رسالة لـ X» وبيبعت إشعار عبر Firebase Cloud Messaging.
// السر FIREBASE_SA (مفتاح الحساب الخدمي JSON) بيتحط كـ Secret بلوحة Cloudflare. ما بينكتب هون.
const PROJECT = 'sahra-push';
const API_KEY = 'AIzaSyCEkLGJFRCylm3NilGCGMVnUdSNxO7sbRo'; // مفتاح الويب العلني
const ORIGINS = ['https://amer-app.github.io'];

let tokCache = { t: '', exp: 0 };
const rl = new Map();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = (s) => b64u(new TextEncoder().encode(s));

async function accessToken(env) {
  if (tokCache.t && Date.now() < tokCache.exp) return tokCache.t;
  const sa = JSON.parse(env.FIREBASE_SA);
  const now = Math.floor(Date.now() / 1000);
  const head = enc(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = enc(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + claim));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=' + head + '.' + claim + '.' + b64u(sig),
  });
  const j = await r.json();
  tokCache = { t: j.access_token, exp: Date.now() + 3300e3 };
  return j.access_token;
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      Vary: 'Origin',
    };
    const out = (st, body) => new Response(body || null, { status: st, headers: cors });
    if (req.method === 'OPTIONS') return out(204);
    if (req.method !== 'POST') return out(200, 'ok');
    try {
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      if (!tok) return out(401, 'no token');
      const v = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + API_KEY, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: tok }),
      });
      if (!v.ok) return out(401, 'bad token');
      const uid = ((await v.json()).users || [{}])[0].localId;
      if (!uid) return out(401, 'bad user');
      const now = Date.now(), a = (rl.get(uid) || []).filter((t) => now - t < 60000);
      if (a.length >= 30) return out(429, 'slow down');
      a.push(now); rl.set(uid, a);

      const b = await req.json();
      const to = String(b.to || ''), from = String(b.from || ''), k = String(b.k || '');
      if (!/^[A-Z0-9]{6}$/.test(to) || !/^[A-Z0-9]{6}$/.test(from) || !['msg', 'inv', 'req'].includes(k)) return out(400, 'bad');

      const at = await accessToken(env);
      const doc = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${to}`;
      const d = await fetch(doc, { headers: { Authorization: 'Bearer ' + at } });
      if (!d.ok) return out(204);
      const f = (await d.json()).fields || {};
      const token = f.token && f.token.stringValue;
      if (!token) return out(204);

      const r = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { token, data: { k, from, n: String(b.n || '').slice(0, 14) }, webpush: { headers: { Urgency: 'high', TTL: '86400' } } } }),
      });
      if (r.status === 404 || r.status === 400) {
        // رمز منتهي: نمسحه حتى ما نعيد المحاولة
        await fetch(doc + '?updateMask.fieldPaths=token', { method: 'PATCH', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: {} }) });
      }
      return out(204);
    } catch (e) {
      return out(500, 'err');
    }
  },
};
