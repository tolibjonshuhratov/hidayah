const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite'), webpush = require('web-push');
const Core = require('./public/core.js'), tg = require('./telegram.js');

const PORT = +process.env.PORT || 3000, DATA = process.env.DATA_DIR || path.join(__dirname, 'var'), PUB = path.join(__dirname, 'public');
fs.mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'hidayah.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, salt BLOB NOT NULL, hash BLOB NOT NULL, state TEXT NOT NULL DEFAULT '{}');
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS subs(endpoint TEXT PRIMARY KEY, sub TEXT NOT NULL, user INTEGER REFERENCES users(id) ON DELETE CASCADE, state TEXT NOT NULL DEFAULT '{}');
CREATE TABLE IF NOT EXISTS times(ymd TEXT, city TEXT, t TEXT NOT NULL, PRIMARY KEY(ymd, city));
CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL);`);
const q = s => db.prepare(s), getKV = k => q('SELECT v FROM kv WHERE k=?').get(k)?.v, setKV = (k, v) => q('INSERT OR REPLACE INTO kv VALUES(?,?)').run(k, v);

let vapid = getKV('vapid'); if (!vapid) setKV('vapid', vapid = JSON.stringify(webpush.generateVAPIDKeys())); vapid = JSON.parse(vapid);
webpush.setVapidDetails(process.env.SITE_URL || 'https://hidayah.example', vapid.publicKey, vapid.privateKey);

/* ---- fayllar: xotirada, siqilgan, versiyasi mazmunidan ---- */
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2' };
const files = new Map(), sum = { shell: crypto.createHash('sha256'), data: crypto.createHash('sha256') };
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
    const p = path.join(d, f.name); if (f.isDirectory()) { walk(p); continue; }
    const url = '/' + path.relative(PUB, p).split(path.sep).join('/'), body = fs.readFileSync(p);
    sum[/^\/(data|fonts)\//.test(url) ? 'data' : 'shell'].update(url).update(body);
    files.set(url, { body, type: TYPES[url.split('.').pop()] || 'application/octet-stream' });
  }
})(PUB);
const VERSION = sum.shell.digest('hex').slice(0, 10), DATAV = sum.data.digest('hex').slice(0, 10);
{ const sw = files.get('/sw.js'); sw.body = Buffer.from(sw.body.toString().replace('__VERSION__', VERSION).replace('__DATA__', DATAV)); }
for (const f of files.values()) { f.etag = '"' + crypto.createHash('sha1').update(f.body).digest('hex').slice(0, 16) + '"'; if (!/png|woff2/.test(f.type)) f.gz = zlib.gzipSync(f.body); }
const HEAD = {
  'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; media-src https://server8.mp3quran.net https://cdn.mp3quran.net; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
};

/* ---- hisoblar ---- */
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const scrypt = (p, s) => new Promise((ok, no) => crypto.scrypt(p, s, 32, (e, k) => e ? no(e) : ok(k)));
const hits = new Map(); setInterval(() => hits.clear(), 15 * 6e4).unref();
const limited = (k, n) => { const c = (hits.get(k) || 0) + 1; hits.set(k, c); return c > n; };
const err = (code, msg) => Object.assign(new Error(msg), { code });
function userOf(req) {
  const t = /(?:^|;\s*)sid=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
  return t ? q('SELECT u.id,u.name,u.state FROM sessions s JOIN users u ON u.id=s.user WHERE s.token=? AND s.at>?').get(sha(t), Date.now() - 365 * 864e5) : null;
}
const secure = req => req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
function login(req, res, id) {
  const t = crypto.randomBytes(32).toString('base64url');
  q('INSERT INTO sessions VALUES(?,?,?)').run(sha(t), id, Date.now());
  res.setHeader('set-cookie', `sid=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure(req)}`);
}
/* Mijozdan kelgan holat: faqat ma'lum kalitlar va kutilgan shakl. */
const KEY = /^(set|last|audio|tasbeh|like:[\d:]{1,8}|task:[\w-]{1,40}|done:[\w-]{1,40}:\d{4}-\d\d-\d\d)$/;
function clean(st) {
  const out = {}, max = Date.now() + 6e4;
  if (!st || typeof st !== 'object') return out;
  for (const k of Object.keys(st)) {
    const e = st[k]; if (!KEY.test(k) || !e || !Number.isFinite(e.t)) continue;
    const v = e.v ?? null;
    if (JSON.stringify(v).length > 3000) continue;
    if (k.startsWith('task:') && v && !(k === 'task:' + v.id && typeof v.title === 'string' && /^\d{4}-\d\d-\d\d$/.test(v.date) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) && Number.isInteger(v.dur) && Number.isInteger(v.remind))) continue;
    if (k === 'set' && v && v.city === 'gps') { try { Core.wall(new Date(), v.gps.tz); if (!Number.isFinite(v.gps.lat + v.gps.lon)) continue; } catch { continue; } }
    out[k] = { v, t: Math.min(e.t, max) };
  }
  return out;
}
const PUSH = /^https:\/\/([\w-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//;

const api = {
  'GET /api/boot': async (req) => { const u = userOf(req); return { user: u?.name || null, vapid: vapid.publicKey, version: VERSION, times: official(), timesAt: +getKV('timesAt') || 0 }; },
  'POST /api/signup': async (req, res, b) => {
    const name = String(b.name || '').trim().toLowerCase(), pass = String(b.pass || '');
    if (!/^[a-z0-9_.@-]{3,60}$/.test(name)) throw err(400, 'Login 3 tadan 60 tagacha lotin harfi yoki raqamdan iborat bo‘lsin.');
    if (pass.length < 8 || pass.length > 200) throw err(400, 'Parol kamida 8 ta belgi bo‘lsin.');
    if (limited('s' + ip(req), 10)) throw err(429, 'Urinishlar ko‘payib ketdi. 15 daqiqadan keyin qayta urining.');
    const salt = crypto.randomBytes(16), hash = await scrypt(pass, salt);
    let id; try { id = q('INSERT INTO users(name,salt,hash) VALUES(?,?,?)').run(name, salt, hash).lastInsertRowid; } catch { throw err(409, 'Bu login band. Boshqasini tanlang yoki kiring.'); }
    login(req, res, id); return { user: name };
  },
  'POST /api/login': async (req, res, b) => {
    const name = String(b.name || '').trim().toLowerCase();
    if (limited('l' + ip(req), 30) || limited('u' + name, 10)) throw err(429, 'Urinishlar ko‘payib ketdi. 15 daqiqadan keyin qayta urining.');
    const u = q('SELECT * FROM users WHERE name=?').get(name), h = await scrypt(String(b.pass || '').slice(0, 200), u ? u.salt : Buffer.alloc(16));
    if (!u || !crypto.timingSafeEqual(h, u.hash)) throw err(401, 'Login yoki parol noto‘g‘ri.');
    login(req, res, u.id); return { user: u.name };
  },
  'POST /api/logout': async (req, res) => {
    const t = /sid=([\w-]+)/.exec(req.headers.cookie || '')?.[1]; if (t) q('DELETE FROM sessions WHERE token=?').run(sha(t));
    res.setHeader('set-cookie', 'sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'); return {};
  },
  'POST /api/sync': async (req, res, b) => {
    const u = userOf(req); if (!u) throw err(401, 'Kirilmagan');
    const st = JSON.parse(u.state);
    if (Core.merge(st, clean(b.state))) {
      const s = JSON.stringify(st); if (s.length > 2e6) throw err(413, 'Saqlash joyi to‘ldi.');
      q('UPDATE users SET state=? WHERE id=?').run(s, u.id);
    }
    return { state: st };
  },
  'POST /api/push': async (req, res, b) => {
    const s = b.sub; if (!s || !PUSH.test(s.endpoint || '') || !s.keys?.p256dh || !s.keys?.auth) throw err(400, 'Obuna noto‘g‘ri');
    if (limited('p' + ip(req), 300)) throw err(429, 'Juda ko‘p so‘rov');
    q('INSERT OR REPLACE INTO subs VALUES(?,?,?,?)').run(s.endpoint, JSON.stringify({ endpoint: s.endpoint, keys: s.keys }), userOf(req)?.id ?? null, JSON.stringify(clean(b.state)));
    return {};
  },
  'POST /api/unpush': async (req, res, b) => { q('DELETE FROM subs WHERE endpoint=?').run(String(b.endpoint || '')); return {}; }
};
const ip = req => process.env.TRUST_PROXY ? String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() : req.socket.remoteAddress;
function readBody(req) {
  return new Promise((ok, no) => { let n = 0; const c = []; req.on('data', d => { if ((n += d.length) > 25e5) { no(err(413, 'Juda katta')); req.destroy(); } else c.push(d); }); req.on('end', () => { try { ok(JSON.parse(Buffer.concat(c).toString() || '{}')); } catch { no(err(400, 'JSON xato')); } }); req.on('error', no); });
}
const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  for (const k in HEAD) res.setHeader(k, HEAD[k]);
  if (url.startsWith('/api/')) {
    res.setHeader('content-type', TYPES.json); res.setHeader('cache-control', 'no-store');
    try {
      const h = api[req.method + ' ' + url]; if (!h) throw err(404, 'Topilmadi');
      if (req.method === 'POST' && !/^application\/json/.test(req.headers['content-type'] || '')) throw err(415, 'JSON kerak');
      const out = await h(req, res, req.method === 'POST' ? await readBody(req) : null);
      res.end(JSON.stringify(out));
    } catch (e) { if (!Number.isInteger(e.code)) console.error(e); res.statusCode = Number.isInteger(e.code) ? e.code : 500; res.end(JSON.stringify({ error: Number.isInteger(e.code) ? e.message : 'Serverda xato' })); }
    return;
  }
  const f = files.get(url === '/' ? '/index.html' : url);
  if (!f || !/^(GET|HEAD)$/.test(req.method)) { res.statusCode = 404; return res.end('Topilmadi'); }
  res.setHeader('content-type', f.type); res.setHeader('etag', f.etag); res.setHeader('cache-control', 'no-cache'); res.setHeader('vary', 'accept-encoding');
  if (req.headers['if-none-match'] === f.etag) { res.statusCode = 304; return res.end(); }
  const gz = f.gz && /gzip/.test(req.headers['accept-encoding'] || ''); if (gz) res.setHeader('content-encoding', 'gzip');
  res.end(req.method === 'HEAD' ? undefined : gz ? f.gz : f.body);
});

/* ---- kanal vaqtlari ---- */
function official() {
  const out = {}; for (const r of q('SELECT * FROM times WHERE ymd>=?').all(Core.addDays(Core.wall(new Date(), 'Asia/Tashkent').ymd, -2))) (out[r.ymd] ||= {})[r.city] = JSON.parse(r.t); return out;
}
async function pull() {
  try {
    const all = await tg.fetchTimes(); let n = 0;
    for (const d in all) for (const c in all[d]) { q('INSERT OR REPLACE INTO times VALUES(?,?,?)').run(d, c, JSON.stringify(all[d][c])); n++; }
    if (n) setKV('timesAt', String(Date.now()));
    console.log(`@namoz_vaqti: ${n} ta jadval o'qildi`);
  } catch (e) { console.error("@namoz_vaqti o'qilmadi:", e.message, e.cause?.code || ''); }
}

/* ---- ogohlantirishlar ---- */
let last = Math.floor(Date.now() / 6e4);
async function tick(now = Math.floor(Date.now() / 6e4)) {
  const from = Math.max(last + 1, now - 5); last = now; if (from > now) return;
  const off = official();
  for (const r of q('SELECT s.endpoint,s.sub,s.state,u.state AS ustate FROM subs s LEFT JOIN users u ON u.id=s.user').all()) {
    try {
      const st = JSON.parse(r.ustate || r.state), set = Core.settings(st.set?.v), tz = Core.place(set).tz, tasks = Core.tasksOf(st), cache = {};
      for (let m = from; m <= now; m++) {
        const w = Core.wall(new Date(m * 6e4), tz), ev = cache[w.ymd] ||= Core.events(tasks, w.ymd, set, off, (id, d) => st[`done:${id}:${d}`]?.v);
        for (const e of ev) if (e.min === w.min) webpush.sendNotification(JSON.parse(r.sub), JSON.stringify(e), { TTL: 900, urgency: 'high' })
          .catch(x => { if (x.statusCode === 404 || x.statusCode === 410) q('DELETE FROM subs WHERE endpoint=?').run(r.endpoint); else console.error('push:', x.statusCode || x.message); });
      }
    } catch (e) { console.error('tick:', e.message); }
  }
}
if (require.main === module) {
  server.listen(PORT, () => console.log(`HIDAYAH ${VERSION}: http://localhost:${PORT}`));
  if (!process.env.NO_PULL) { pull(); setInterval(pull, 30 * 6e4); }
  setInterval(() => tick(), 10e3);
}
module.exports = { server, clean, db, tick };
