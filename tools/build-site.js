/* public -> dist: yangilanish o'zi kelishi uchun sw.js ga fayllar mazmunidan versiya yoziladi. */
const fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto');
const root = path.join(__dirname, '..'), out = path.join(root, 'dist'), h = { shell: createHash('sha256'), data: createHash('sha256') };
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(root, 'public'), out, { recursive: true });
for (const f of fs.readdirSync(out, { recursive: true }).map(String).sort()) {
  const p = path.join(out, f); if (fs.statSync(p).isFile()) h[/^(data|fonts|names|azan)/.test(f) ? 'data' : 'shell'].update(f).update(fs.readFileSync(p));
}
const v = h.shell.digest('hex').slice(0, 10), d = h.data.digest('hex').slice(0, 10), sw = path.join(out, 'sw.js');
fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace('__VERSION__', v).replace('__DATA__', d));
fs.writeFileSync(path.join(out, '_headers'), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: same-origin
  X-Frame-Options: DENY
  Cache-Control: no-cache
  Content-Security-Policy: default-src 'self'; media-src 'self' https://server8.mp3quran.net https://cdn.mp3quran.net; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'
`);
console.log('dist tayyor', v, d);
