import Core from '../public/core.js';
import tg from './telegram.js';
import { newKeys, send, b64, unb64 } from './push.js';

const T = 'Asia/Tashkent', YEAR = 365 * 864e5;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, state TEXT NOT NULL DEFAULT '{}')`,
  `CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user INTEGER NOT NULL, at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS subs(endpoint TEXT PRIMARY KEY, sub TEXT NOT NULL, user INTEGER, state TEXT NOT NULL DEFAULT '{}')`,
  `CREATE TABLE IF NOT EXISTS times(ymd TEXT, city TEXT, t TEXT NOT NULL, PRIMARY KEY(ymd, city))`,
  `CREATE TABLE IF NOT EXISTS hits(k TEXT PRIMARY KEY, n INTEGER NOT NULL, at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS recov(user INTEGER PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL)`
];
let ready;
const init = db => ready ||= (async () => {
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  const get = () => db.prepare(`SELECT v FROM kv WHERE k='vapid'`).first('v');
  let v = await get();
  if (!v) { await db.prepare(`INSERT OR IGNORE INTO kv VALUES('vapid',?)`).bind(JSON.stringify(await newKeys())).run(); v = await get(); }
  return JSON.parse(v);
})().catch(e => { ready = null; throw e; });
const setKV = (db, k, v) => db.prepare('INSERT INTO kv VALUES(?1,?2) ON CONFLICT(k) DO UPDATE SET v=?2 WHERE v<>?2').bind(k, v).run();

const err = (status, msg) => Object.assign(new Error(msg), { status });
const sha = async t => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const rnd = n => b64(crypto.getRandomValues(new Uint8Array(n)));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length); return !d; };
const sid = req => /(?:^|;\s*)sid=([\w-]+)/.exec(req.headers.get('cookie') || '')?.[1];
async function limit(db, k, max) {
  const now = Date.now(), r = await db.prepare(`INSERT INTO hits VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN at<?3 THEN 1 ELSE n+1 END, at=CASE WHEN at<?3 THEN ?2 ELSE at END RETURNING n`).bind(k, now, now - 9e5).first('n');
  if (r > max) throw err(429, 'Urinishlar ko‘payib ketdi. 15 daqiqadan keyin qayta urining.');
}
async function userOf(req, db) {
  const t = sid(req); return t ? db.prepare('SELECT u.id,u.name,u.state FROM sessions s JOIN users u ON u.id=s.user WHERE s.token=? AND s.at>?').bind(await sha(t), Date.now() - YEAR).first() : null;
}
async function login(db, id, name) {
  const t = rnd(32); await db.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(await sha(t), id, Date.now()).run();
  return { body: { user: name }, cookie: `sid=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000` };
}
/* Parol brauzerda PBKDF2 bilan kalitga aylantiriladi, serverga faqat o'sha 256 bitli kalit keladi. */
function creds(b) {
  const name = String(b.name || '').trim().toLowerCase(), key = String(b.key || '');
  if (!/^[a-z0-9_.@-]{3,60}$/.test(name)) throw err(400, 'Login 3 tadan 60 tagacha lotin harfi yoki raqamdan iborat bo‘lsin.');
  if (!/^[\w-]{43}$/.test(key)) throw err(400, 'So‘rov noto‘g‘ri');
  return { name, key };
}
const KEY = /^(set|last|audio|tasbeh|like:[\d:]{1,8}|ism:\d{1,2}|roza:\d{4}-\d\d-\d\d|task:[\w-]{1,40}|done:[\w-]{1,40}:\d{4}-\d\d-\d\d)$/;
export function clean(st) {
  const out = {}, max = Date.now() + 6e4;
  if (!st || typeof st !== 'object') return out;
  for (const k of Object.keys(st)) {
    const e = st[k]; if (!KEY.test(k) || !e || !Number.isFinite(e.t)) continue;
    const v = e.v ?? null; if (JSON.stringify(v).length > 3000) continue;
    if (k.startsWith('task:') && v && !(k === 'task:' + v.id && typeof v.title === 'string' && /^\d{4}-\d\d-\d\d$/.test(v.date) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) && Number.isInteger(v.dur) && Number.isInteger(v.remind))) continue;
    if (k === 'set' && v && v.city === 'gps') { try { Core.wall(new Date(), v.gps.tz); if (!Number.isFinite(v.gps.lat + v.gps.lon)) continue; } catch { continue; } }
    out[k] = { v, t: Math.min(e.t, max) };
  }
  return out;
}
export const PUSH = /^https:\/\/([\w-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//;
async function official(db) {
  const out = {}, r = await db.prepare('SELECT * FROM times WHERE ymd>=?').bind(Core.addDays(Core.wall(new Date(), T).ymd, -2)).all();
  for (const x of r.results) (out[x.ymd] ||= {})[x.city] = JSON.parse(x.t); return out;
}
const API = {
  'GET /api/boot': async (req, db, _, vapid) => {
    const [u, times, at] = await Promise.all([userOf(req, db), official(db), db.prepare(`SELECT v FROM kv WHERE k='timesAt'`).first('v')]);
    const o = new URL(req.url).origin; if (o.startsWith('https:')) await setKV(db, 'site', o);
    return { body: { user: u?.name || null, vapid: vapid.pub, times, timesAt: +at || 0 } };
  },
  'POST /api/signup': async (req, db, b, _, ip) => {
    const { name, key } = creds(b); await limit(db, 's' + ip, 10);
    const salt = rnd(16), r = await db.prepare('INSERT OR IGNORE INTO users(name,salt,hash) VALUES(?,?,?) RETURNING id').bind(name, salt, await sha(salt + key)).first('id');
    if (!r) throw err(409, 'Bu login band. Boshqasini tanlang yoki kiring.');
    return login(db, r, name);
  },
  'POST /api/login': async (req, db, b, _, ip) => {
    const { name, key } = creds(b); await limit(db, 'l' + ip, 30); await limit(db, 'u' + name, 10);
    const u = await db.prepare('SELECT id,salt,hash FROM users WHERE name=?').bind(name).first();
    if (!u || !same(await sha(u.salt + key), u.hash)) throw err(401, 'Login yoki parol noto‘g‘ri.');
    return login(db, u.id, name);
  },
  'POST /api/logout': async (req, db) => { const t = sid(req); if (t) await db.prepare('DELETE FROM sessions WHERE token=?').bind(await sha(t)).run(); return { body: {}, cookie: 'sid=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' }; },
  'POST /api/sync': async (req, db, b) => {
    const u = await userOf(req, db); if (!u) throw err(401, 'Kirilmagan');
    const st = JSON.parse(u.state);
    if (Core.merge(st, clean(b.state))) {
      const s = JSON.stringify(st); if (s.length > 9e5) throw err(413, 'Saqlash joyi to‘ldi.');
      await db.prepare('UPDATE users SET state=? WHERE id=?').bind(s, u.id).run();
    }
    return { body: { state: st } };
  },
  /* Tiklash kodi: faqat kirgan odam yangilaydi. Serverda kodning o'zi emas, undan olingan kalitning xeshi turadi. */
  'POST /api/recovery': async (req, db, b) => {
    const u = await userOf(req, db); if (!u) throw err(401, 'Kirilmagan');
    if (!/^[\w-]{43}$/.test(String(b.code))) throw err(400, 'So‘rov noto‘g‘ri');
    const salt = rnd(16); await db.prepare('INSERT INTO recov VALUES(?1,?2,?3) ON CONFLICT(user) DO UPDATE SET salt=?2,hash=?3').bind(u.id, salt, await sha(salt + b.code)).run(); return { body: {} };
  },
  'POST /api/reset': async (req, db, b, _, ip) => {
    const { name, key } = creds(b), code = String(b.code || ''); await limit(db, 'l' + ip, 30); await limit(db, 'r' + name, 10);
    const u = await db.prepare('SELECT u.id,r.salt,r.hash FROM users u JOIN recov r ON r.user=u.id WHERE u.name=?').bind(name).first();
    if (!u || !same(await sha(u.salt + code), u.hash)) throw err(401, 'Login yoki tiklash kodi noto‘g‘ri.');
    const salt = rnd(16); await db.batch([db.prepare('UPDATE users SET salt=?,hash=? WHERE id=?').bind(salt, await sha(salt + key), u.id), db.prepare('DELETE FROM sessions WHERE user=?').bind(u.id)]);
    return login(db, u.id, name);
  },
  /* Tilovat tekshirgich uchun kunlik bepul chegara (soniyada): bir kishiga 30 daqiqa, hammaga 180 daqiqa. */
  'POST /api/quota': async (req, db, b) => {
    const u = await userOf(req, db); if (!u) throw err(401, 'Tekshirgich uchun hisobingizga kiring.');
    const s = Math.min(60, Math.max(1, +b.sec || 60)), d = new Date().toISOString().slice(0, 10), use = k => db.prepare('INSERT INTO hits VALUES(?1,?2,?3) ON CONFLICT(k) DO UPDATE SET n=n+?2 RETURNING n').bind(`d${d}:${k}`, s, Date.now()).first('n');
    if (await use('u' + u.id) > 1800) throw err(429, 'Bugungi 30 daqiqalik chegara tugadi. Ertaga davom eting.');
    if (await use('*') > 10800) throw err(429, 'Bugungi umumiy bepul chegara tugadi. Ertaga davom eting.');
    return { body: {} };
  },
  'POST /api/push': async (req, db, b) => {
    const s = b.sub; if (!s || !PUSH.test(s.endpoint || '') || s.endpoint.length > 1000) throw err(400, 'Obuna noto‘g‘ri');
    try { if (unb64(s.keys.p256dh).length !== 65 || unb64(s.keys.auth).length !== 16) throw 0; } catch { throw err(400, 'Obuna noto‘g‘ri'); }
    const u = await userOf(req, db);
    await db.prepare(`INSERT INTO subs VALUES(?1,?2,?3,?4) ON CONFLICT(endpoint) DO UPDATE SET sub=?2,user=?3,state=?4 WHERE sub<>?2 OR user IS NOT ?3 OR state<>?4`)
      .bind(s.endpoint, JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }), u?.id ?? null, u ? '{}' : JSON.stringify(clean(b.state))).run();
    return { body: {} };
  }
};
const reply = (body, status = 200, cookie) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...(cookie && { 'set-cookie': cookie }) } });

export async function pull(db) {
  const all = await tg.fetchTimes(), rows = [];
  for (const d in all) for (const c in all[d]) rows.push(db.prepare('INSERT INTO times VALUES(?1,?2,?3) ON CONFLICT(ymd,city) DO UPDATE SET t=?3 WHERE t<>?3').bind(d, c, JSON.stringify(all[d][c])));
  if (rows.length) { await db.batch(rows); await setKV(db, 'timesAt', String(Date.now())); }
  console.log(`@namoz_vaqti: ${rows.length} ta jadval`);
}
export async function tick(db, ms) {
  const vapid = await init(db), [off, site, r] = await Promise.all([official(db), db.prepare(`SELECT v FROM kv WHERE k='site'`).first('v'), db.prepare('SELECT s.endpoint,s.sub,s.state,u.state AS ustate FROM subs s LEFT JOIN users u ON u.id=s.user').all()]);
  const jobs = [];
  for (const x of r.results) try {
    const st = JSON.parse(x.ustate || x.state), set = Core.settings(st.set?.v), w = Core.wall(new Date(ms), Core.place(set).tz);
    for (const e of Core.events(Core.tasksOf(st), w.ymd, set, off, (id, d) => st[`done:${id}:${d}`]?.v)) if (e.min === w.min)
      jobs.push(send(JSON.parse(x.sub), e, vapid, site || 'https://github.com').then(s => { if (s === 404 || s === 410) return db.prepare('DELETE FROM subs WHERE endpoint=?').bind(x.endpoint).run(); if (s >= 400) console.error('push', s); }).catch(e => console.error('push', e.message)));
  } catch (e) { console.error('tick', e.message); }
  await Promise.all(jobs);
}
export async function handle(req, db) {
  const url = new URL(req.url), h = API[req.method + ' ' + url.pathname], ip = req.headers.get('cf-connecting-ip') || '-';
  try {
    if (!h) throw err(404, 'Topilmadi');
    let b = null;
    if (req.method === 'POST') {
      if (!/^application\/json/.test(req.headers.get('content-type') || '')) throw err(415, 'JSON kerak');
      const t = await req.text(); if (t.length > 2e6) throw err(413, 'Juda katta');
      try { b = JSON.parse(t); } catch {} if (!b || typeof b !== 'object') throw err(400, 'JSON xato');
    }
    const vapid = await init(db), r = await h(req, db, b, vapid, ip);
    return reply(r.body, 200, r.cookie);
  } catch (e) { if (!e.status) console.error(e.stack); return reply({ error: e.status ? e.message : 'Serverda xato' }, e.status || 500); }
}
export async function minute(db, ms) {
  await init(db); const m = Math.floor(ms / 6e4), jobs = [tick(db, ms)];
  if (m % 30 === 0 || !await db.prepare(`SELECT v FROM kv WHERE k='timesAt'`).first('v')) jobs.push(pull(db).catch(e => console.error('@namoz_vaqti:', e.message)));
  if (m % 1440 === 0) jobs.push(db.batch([db.prepare('DELETE FROM hits WHERE at<?').bind(Date.now() - 9e5), db.prepare('DELETE FROM sessions WHERE at<?').bind(Date.now() - YEAR)]));
  await Promise.all(jobs);
}
/* Sayt bazasi: bitta Durable Object ichidagi SQLite. Alohida baza ochish shart emas. */
const wrap = sql => { const mk = (s, a = []) => ({ bind: (...b) => mk(s, b), async first(c) { const r = sql.exec(s, ...a).toArray()[0]; return r ? c ? r[c] : r : null; }, async all() { return { results: sql.exec(s, ...a).toArray() }; }, async run() { sql.exec(s, ...a).toArray(); } }); return { prepare: s => mk(s), async batch(l) { for (const x of l) await x.run(); } }; };
export class Store {
  constructor(ctx) { this.db = wrap(ctx.storage.sql); }
  fetch(req) { const u = new URL(req.url); return u.pathname === '/tick' ? minute(this.db, +u.searchParams.get('t')).then(() => new Response('ok')) : handle(req, this.db); }
}
const store = env => env.STORE.get(env.STORE.idFromName('asosiy'));
/* Ovoz bazaga ham, faylga ham yozilmaydi: matnga aylantirilib, matni qaytariladi. */
async function listen(req, env) {
  if (req.method !== 'POST' || !/^application\/json/.test(req.headers.get('content-type') || '')) return reply({ error: 'So‘rov noto‘g‘ri' }, 400);
  const t = await req.text(); if (t.length > 2e6) return reply({ error: 'Juda katta' }, 413);
  let audio; try { ({ audio } = JSON.parse(t)); } catch {} if (typeof audio !== 'string' || !/^UklGR/.test(audio)) return reply({ error: 'So‘rov noto‘g‘ri' }, 400);
  const q = await store(env).fetch(new Request(new URL('/api/quota', req.url), { method: 'POST', headers: { cookie: req.headers.get('cookie') || '', 'content-type': 'application/json' }, body: JSON.stringify({ sec: Math.ceil(audio.length * .75 / 32000) }) }));
  if (!q.ok) return q;
  try { return reply({ text: (await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio, language: 'ar', task: 'transcribe' })).text || '' }); }
  catch (e) { console.error('ovoz', e.message); return reply({ error: 'Ovozni tanish xizmati hozir javob bermadi.' }, 503); }
}
export default {
  fetch: (req, env) => new URL(req.url).pathname === '/api/listen' ? listen(req, env) : new URL(req.url).pathname.startsWith('/api/') ? store(env).fetch(req) : env.ASSETS.fetch(req),
  scheduled: (ev, env) => store(env).fetch('https://ichki/tick?t=' + ev.scheduledTime)
};
