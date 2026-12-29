const SHELL = 'shell-__VERSION__', DATA = 'data-__DATA__';
const FILES = ['/', '/app.css', '/adhan.js', '/core.js', '/uz.js', '/app.js', '/manifest.webmanifest', '/icons/192.png', '/mark.svg'];
const PRE = ['/data/index.json', '/data/1.json', '/fonts/onest-latin-wght-normal.woff2', '/fonts/amiri-quran-arabic-400-normal.woff2'];
addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(SHELL)).addAll(FILES.map(u => new Request(u, { cache: 'reload' })));
  await (await caches.open(DATA)).addAll(PRE);
  await skipWaiting();
})()));
addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SHELL && k !== DATA) await caches.delete(k);
  await clients.claim();
})()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith((async () => {
    const key = e.request.mode === 'navigate' ? '/' : u.pathname, hit = await caches.match(key);
    if (hit) return hit;
    const r = await fetch(e.request);
    if (r.ok && /^\/(data|fonts)\//.test(u.pathname)) (await caches.open(DATA)).put(key, r.clone());
    return r;
  })());
});
addEventListener('push', e => {
  const d = e.data ? e.data.json() : { title: 'HIDAYAH' };
  e.waitUntil(registration.showNotification(d.title, { body: d.body, tag: d.tag, icon: '/icons/192.png', data: { url: d.url } }));
});
addEventListener('notificationclick', e => {
  e.notification.close(); const url = e.notification.data?.url || '/';
  e.waitUntil((async () => { const c = (await clients.matchAll({ type: 'window' }))[0]; if (c) { await c.focus(); c.postMessage({ go: url.split('#')[1] }); } else await clients.openWindow(url); })());
});
