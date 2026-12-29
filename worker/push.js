/* Web Push: RFC 8291 (shifrlash) va RFC 8292 (VAPID), faqat WebCrypto bilan. */
const enc = new TextEncoder(), S = crypto.subtle, EC = { name: 'ECDH', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', namedCurve: 'P-256' };
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await S.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));

export async function newKeys() {
  const k = await S.generateKey(SIG, true, ['sign', 'verify']);
  return { pub: b64(await S.exportKey('raw', k.publicKey)), jwk: await S.exportKey('jwk', k.privateKey) };
}
export async function encrypt(keys, text) {
  const ua = unb64(keys.p256dh), k = await S.generateKey(EC, true, ['deriveBits']), as = new Uint8Array(await S.exportKey('raw', k.publicKey));
  const shared = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', ua, EC, false, []) }, k.privateKey, 256));
  const ikm = await hkdf(unb64(keys.auth), shared, cat(enc.encode('WebPush: info\0'), ua, as), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await S.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const body = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv: await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12) }, key, cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), as, body);
}
export async function vapidAuth(vapid, endpoint, site) {
  const j = o => b64(enc.encode(JSON.stringify(o))), head = j({ typ: 'JWT', alg: 'ES256' }) + '.' + j({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: site });
  const sig = await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, await S.importKey('jwk', vapid.jwk, SIG, false, ['sign']), enc.encode(head));
  return `vapid t=${head}.${b64(sig)}, k=${vapid.pub}`;
}
export async function send(sub, data, vapid, site) {
  const r = await fetch(sub.endpoint, { method: 'POST', body: await encrypt(sub.keys, JSON.stringify(data)), headers: { authorization: await vapidAuth(vapid, sub.endpoint, site), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '900', urgency: 'high' } });
  await r.body?.cancel(); return r.status;
}
