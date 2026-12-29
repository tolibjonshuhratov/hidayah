const test = require('node:test'), assert = require('node:assert'), crypto_ = require('node:crypto'), ece = require('http_ece'), { DatabaseSync } = require('node:sqlite');
const C = require('../public/core.js');
/* Bazaning kichik o'rinbosari, node:sqlite ustida */
function d1() {
  const db = new DatabaseSync(':memory:'), mk = (s, a = []) => ({ bind: (...b) => mk(s, b), async first(c) { const r = db.prepare(s).get(...a); return r ? c ? r[c] : r : null; }, async all() { return { results: db.prepare(s).all(...a) }; }, async run() { db.prepare(s).run(...a); } });
  return { prepare: s => mk(s), async batch(l) { for (const x of l) await x.run(); } };
}
test('push: shifr ochiladi, imzo to‘g‘ri, vaqtida va bir marta ketadi, o‘lik obuna o‘chadi', async () => {
  const W = await import('../worker/index.js'), db = d1(), sent = []; let status = 201;
  const ua = crypto_.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto_.randomBytes(16);
  const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: ua.getPublicKey('base64url'), auth: auth.toString('base64url') } };
  globalThis.fetch = async (u, o) => {
    const txt = ece.decrypt(Buffer.from(o.body), { version: 'aes128gcm', privateKey: ua, authSecret: auth.toString('base64url') }).toString(), [, t, k] = o.headers.authorization.match(/^vapid t=(\S+), k=(\S+)$/), [h, p, s] = t.split('.'), raw = Buffer.from(k, 'base64url');
    const key = crypto_.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') } });
    assert(crypto_.verify('sha256', Buffer.from(h + '.' + p), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'))); assert.equal(JSON.parse(Buffer.from(p, 'base64url')).aud, 'https://fcm.googleapis.com');
    sent.push(JSON.parse(txt)); return new Response(null, { status });
  };
  const d = C.addDays(C.wall(new Date(), 'Asia/Tashkent').ymd, 1), t = C.times(C.settings({}), d).t, at = m => Date.parse(d + 'T00:00:00+05:00') + m * 6e4;
  const st = { 'task:a': { v: { id: 'a', title: 'Kitob', date: d, time: '09:00', dur: 30, repeat: 'none', remind: 10 }, t: 1 } };
  const r = await W.handle(new Request('https://x.dev/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sub, state: st }) }), db); assert.equal(r.status, 200);
  for (const m of [t.bomdod - 10, t.bomdod, t.bomdod + 1, 530, 531, t.shom]) await W.tick(db, at(m));
  assert.deepEqual(sent.map(x => x.title), ['Bomdodga 10 daqiqa qoldi', 'Bomdod vaqti kirdi', 'Kitob', 'Shom vaqti kirdi']);
  status = 410; await W.tick(db, at(t.xufton)); await new Promise(r => setTimeout(r, 20)); assert.equal((await db.prepare('SELECT * FROM subs').all()).results.length, 0);
  assert(!W.PUSH.test('https://evil.com/?fcm.googleapis.com/')); assert(!W.PUSH.test('https://evilfcm.googleapis.com.x.com/'));
});
