{
const C = Core, $ = (s, r = document) => r.querySelector(s), main = $('#main'), dlg = $('#dlg'), audio = $('#audio');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const IC = { play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M8 5v14M16 5v14"/>', prev: '<path d="M19 5L9 12l10 7zM5 5v14"/>', next: '<path d="M5 5l10 7-10 7zM19 5v14"/>', heart: '<path d="M12 20S3 14.500 3 8.500A4.700 4.700 0 0 1 12 6.500a4.700 4.700 0 0 1 9 2C21 14.500 12 20 12 20z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', home: '<path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"/>', cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', book: '<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14"/>', bead: '<circle cx="12" cy="12" r="8" stroke-dasharray="1 4.030" stroke-width="4"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', copy: '<path d="M9 9h11v11H9zM5 15H4V4h11v1"/>' };
const ic = (n, f) => `<svg class="i ${f ? 'f' : ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'], WD = ['dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba'], WS = ['Du', 'Se', 'Cho', 'Pay', 'Ju', 'Sha', 'Ya'];
const HIJ = ['Muharram', 'Safar', 'Rabiul avval', 'Rabius soniy', 'Jumodul avval', 'Jumodus soniy', 'Rajab', 'Sha’bon', 'Ramazon', 'Shavvol', 'Zulqa’da', 'Zulhijja'];
const REP = { none: 'Bir marta', daily: 'Har kuni', workdays: 'Ish kunlari', weekly: 'Har hafta', monthly: 'Har oy', yearly: 'Har yili' };
const REM = { '-1': 'Eslatma yo‘q', 0: 'Vaqtida', 5: '5 daqiqa oldin', 10: '10 daqiqa oldin', 30: '30 daqiqa oldin', 60: '1 soat oldin' };
const opts = (o, v) => Object.entries(o).sort((a, b) => a[0] - b[0] || 0).map(([k, t]) => `<option value="${k}" ${k == v ? 'selected' : ''}>${t}</option>`).join('');

/* ---- holat: shu qurilmada, kirilgan bo'lsa serverda ham ---- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let st = load('hidayah', {}), boot = load('boot', { times: {} }), user = load('user', null);
const get = (k, d) => st[k]?.v ?? d, S = () => C.settings(get('set', {}));
function put(k, v) { st[k] = { v, t: Math.max(Date.now(), (st[k]?.t || 0) + 1) }; keep('hidayah', st); later(); }
const setS = p => { put('set', { ...get('set', {}), ...p }); theme(); };
const tasks = () => C.tasksOf(st), done = (id, d) => !!get(`done:${id}:${d}`);
const now = () => C.wall(new Date(), C.place(S()).tz);
async function api(m, u, b) {
  const r = await fetch(u, { method: m, headers: b ? { 'content-type': 'application/json' } : {}, body: b && JSON.stringify(b) }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Server javob bermadi.'), { status: r.status }); return j;
}
let tm, syncing = false;
const later = () => { clearTimeout(tm); tm = setTimeout(sync, 800); };
async function sync() {
  if (syncing) return later(); syncing = true;
  try {
    if (user) {
      const r = await api('POST', '/api/sync', { state: st }), ch = C.merge(st, r.state);
      if (ch) { keep('hidayah', st); theme(); if (!dlg.open && !main.contains(document.activeElement)) render(true); }
    }
    await pushState();
  } catch (e) { if (e.status === 401) { user = null; keep('user', null); } } finally { syncing = false; }
}
async function refresh() {
  try { boot = await api('GET', '/api/boot'); keep('boot', boot); if (boot.user !== user) { user = boot.user; keep('user', user); } } catch {}
}
const APPV = /hidayah[\w-]*\/(\d+)\.(\d+)\.(\d+)/i.exec(navigator.userAgent), SHELL = 102;
/* Dastur qobig'i eskirgan bo'lsa (ichidagi sahifa doim o'zi yangilanadi). */
const oldShell = () => APPV && +APPV[1] * 100 + +APPV[2] < SHELL;
const theme = () => { const t = S().theme; t === 'auto' ? document.documentElement.removeAttribute('data-theme') : document.documentElement.dataset.theme = t; };

/* Parol qurilmadan chiqmaydi: undan hosil qilingan kalit yuboriladi. */
async function passKey(name, pass) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pass), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: e.encode('hidayah:' + name.trim().toLowerCase()) }, k, 256);
  return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/* ---- ogohlantirish ---- */
let reg = null, sub = null;
async function pushState() { if (sub) await api('POST', '/api/push', { sub: sub.toJSON(), state: Object.fromEntries(Object.entries(st).filter(([k]) => /^(set|task:|done:)/.test(k))) }); }
async function askPush() {
  if (!('Notification' in window)) return toast('Bildirishnoma', device() === 'ios' ? 'iPhone’da avval ilovani bosh ekranga qo‘shing, keyin shu tugmani ilova ichida bosing.' : 'Bu brauzer bildirishnomani qo‘llamaydi.');
  if (await Notification.requestPermission() !== 'granted') return toast('Ruxsat berilmadi', 'Brauzer sozlamalaridan bildirishnomaga ruxsat bering.');
  await subscribe(); render(true); toast('Bildirishnoma yoqildi', sub ? 'HIDAYAH yopiq bo‘lsa ham eslatadi.' : 'HIDAYAH ochiq turganda eslatadi.');
}
async function subscribe() {
  if (!reg?.pushManager || !boot.vapid || Notification.permission !== 'granted') return;
  try {
    const key = Uint8Array.from(atob(boot.vapid.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await pushState();
  } catch (e) { console.warn('push', e); }
}
let ctx; addEventListener('pointerdown', () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); }, { once: true });
function chime() { if (ctx) [0, .35].forEach((d, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d; o.frequency.value = i ? 660 : 528; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.2); }); }
function toast(t, b, act, long) {
  const e = document.createElement('div'); e.className = 'toast'; e.innerHTML = `<div><b>${esc(t)}</b><br>${esc(b || '')}</div>`;
  const x = document.createElement('button'); x.textContent = act ? act[0] : 'Yopish'; x.onclick = () => { e.remove(); act?.[1](); }; e.append(x); $('#toasts').append(e); setTimeout(() => e.remove(), long ? 60e3 : 7e3);
}
let lastMin = -1;
function minute() {
  const n = now(), abs = Math.floor(Date.now() / 6e4); if (abs === lastMin) return; const first = lastMin < 0, gap = Math.min(5, abs - lastMin); lastMin = abs; if (first) return;
  for (const e of C.events(tasks(), n.ymd, S(), boot.times, done)) if (e.min <= n.min && e.min > n.min - gap) {
    if (e.azan) plus.azan(e.azan); else { toast(e.title, e.body, null, true); chime(); }
    if (!sub && reg && 'Notification' in window && Notification.permission === 'granted') {
      const o = { body: e.body, tag: e.tag, icon: '/icons/192.png', data: { url: e.url } };
      if (DESK) new Notification(e.title, o).onclick = () => { window.focus(); go(e.url.split('#')[1]); }; else reg.showNotification(e.title, o);
    }
  }
  if (view === 'bugun') render(true);
}

/* ---- yordamchi ---- */
const human = (d, y) => { const [Y, m, k] = C.parse(d); return `${k}-${MON[m - 1]}${y ? ' ' + Y : ''}, ${WD[C.weekday(d)]}`; };
function hijri(d) { const p = C.hijri(C.addDays(d, -S().shift)); return `${p.d} ${HIJ[p.m - 1]} ${p.y}`; }
const durT = m => m < 60 ? m + ' daq' : Math.floor(m / 60) + ' soat' + (m % 60 ? ` ${m % 60} daq` : '');
const uz = t => S().script === 'lotin' ? lotin(t) : t;
const cache = {}, data = n => cache[n] ||= fetch(`/data/${n}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { delete cache[n]; throw e; });
let IDX = [], view = '', arg = '', pick = null, cur = null;

function nextP() {
  const n = now(), { t } = C.times(S(), n.ymd, boot.times), k = C.FARZ.find(k => t[k] > n.min);
  if (k) return { k, left: t[k] * 60 - n.min * 60 - n.sec, at: t[k] };
  const b = C.times(S(), C.addDays(n.ymd, 1), boot.times).t.bomdod; return { k: 'bomdod', left: (1440 + b) * 60 - n.min * 60 - n.sec, at: b, tom: true };
}
const left = s => `${Math.floor(s / 3600)}:${C.pad(Math.floor(s / 60) % 60)}:${C.pad(s % 60)}`;
function list(d, prayers) {
  const n = now(), { t } = C.times(S(), d, boot.times);
  const rows = C.day(tasks(), d, S(), boot.times).map(x => ({ at: x.start, h: `<div class="item ${done(x.id, d) ? 'done' : ''}"><time>${x.start > 1439 ? '—' : C.hm(x.start)}</time><div class="grow"><b>${esc(x.title)}</b><small>${durT(x.dur)}${x.repeat !== 'none' ? ', ' + REP[x.repeat].toLowerCase() : ''}${x.moved ? `, ${C.NAMES[x.moved].toLowerCase()}dan keyinga surildi` : ''}</small></div><button class="txt" data-a="edit" data-id="${esc(x.id)}">O‘zgartirish</button><input type="checkbox" data-a="done" data-id="${esc(x.id)}" data-d="${d}" ${done(x.id, d) ? 'checked' : ''} aria-label="${esc(x.title)} bajarildi"></div>` }));
  if (prayers) for (const k of C.FARZ) if (t[k] !== undefined) rows.push({ at: t[k] - .5, h: `<div class="item pray"><time>${C.hm(t[k])}</time><b>${C.NAMES[k]}</b></div>` });
  return rows.sort((a, b) => a.at - b.at).map(r => r.h).join('');
}

/* ---- sahifalar ---- */
const V = {
  bugun() {
    const n = now(), { t, src } = C.times(S(), n.ymd, boot.times), p = nextP(), last = get('last'), au = get('audio'), pc = m => (m / 14.4).toFixed(2) + '%', L = list(n.ymd), rq = plus.rz();
    const perm = 'Notification' in window ? Notification.permission : 'no';
    return `<section class="hero"><svg class="big" aria-hidden="true"><use href="#mark"/></svg>
    <div class="top"><div><b>${human(n.ymd)}</b><br><small>${hijri(n.ymd)}</small></div><div style="text-align:right"><b>${C.place(S()).name}</b><br><small>${src === 'kanal' ? '@namoz_vaqti' : 'hisoblangan vaqt'}</small></div></div>
    <div><p>${C.NAMES[p.k]}gacha</p><div class="count" id="count">${left(p.left)}</div><p>${p.tom ? 'Ertaga' : 'Bugun'} soat ${C.hm(p.at)}</p></div>
    <div class="line" aria-hidden="true"><u></u><b style="width:${pc(n.min)}"></b>${C.PR.map(k => `<i style="left:${pc(t[k])}"></i>`).join('')}<em style="left:${pc(n.min)}"></em><span style="left:0">00:00</span><span style="right:0">24:00</span></div></section>
    <section class="pr" aria-label="Bugungi namoz vaqtlari">${C.PR.map(k => `<div class="${!p.tom && k === p.k ? 'next' : t[k] <= n.min ? 'past' : ''}">${C.NAMES[k]}<time>${t[k] === undefined ? '—' : C.hm(t[k])}</time></div>`).join('')}</section>
    <div class="wrap stack">${oldShell() ? '<div class="note"><span class="grow"><b>Dasturning yangi versiyasi chiqdi.</b> Mikrofon va azon to‘liq ishlashi uchun yangilang.</span><button class="pri" data-a="getapp">Yangilash</button></div>' : ''}
    <div class="tiles quick"><a href="#ramazon"><b>Ramazon</b><small>${rq.r.n ? rq.k.toLowerCase() === 'iftorgacha' ? 'Iftor ' + C.hm(rq.at) : 'Saharlik ' + C.hm(rq.at) : rq.d + ' kun qoldi'}</small></a><a href="#tekshir-${last?.s || 1}"><b>Tilovatni tekshirish</b><small>O‘qing, ilova eshitadi</small></a><a href="#duo-${n.min < t.peshin ? 'tong' : 'kech'}"><b>${n.min < t.peshin ? 'Tonggi' : 'Kechki'} zikrlar</b><small>Duo va oyatlar</small></a><a href="#ismlar"><b>99 ism</b><small>Yodlash uchun</small></a></div>${perm !== 'granted' ? '<div class="note"><span class="grow">Namoz va ishlaringiz vaqtida eslatishim uchun bildirishnomani yoqing.</span><button class="pri" data-a="push">Yoqish</button></div>' : ''}${!installed() ? `<div class="note"><span class="grow">${desk() ? `HIDAYAH’ning ${DEVN[device()]} dasturi bor. U yopiq oynada ham eslatadi.` : `HIDAYAH ${DEV[device()]} ilova bo‘lib o‘rnatiladi.`}</span><button data-a="install">${desk() ? 'Yuklab olish' : 'O‘rnatish'}</button></div>` : ''}
    <div class="cols"><section><div class="row sp" style="margin-bottom:12px"><h2>Bugungi ishlar</h2><button data-a="add" data-d="${n.ymd}">Ish qo‘shish</button></div>${L || '<div class="empty">Bugunga ish yozilmagan. Birinchisini qo‘shing, vaqti kelganda eslataman.</div>'}</section>
    <section><h2 style="margin-bottom:12px">Qur’on</h2><div class="item"><div class="grow"><b>${last ? `${IDX[last.s - 1]?.[0] || ''}, ${last.a}-oyat` : 'Fotiha surasi'}</b><small>${last ? 'O‘qishda to‘xtagan joyingiz' : 'Boshidan boshlang'}</small></div><button data-go="sura-${last ? last.s + '-' + last.a : 1}">O‘qish</button></div><div class="item"><div class="grow"><b>${IDX[(au?.s || 36) - 1]?.[0] || ''} surasi</b><small>Mishary Alafasy${au ? ', ' + clock(au.t) + ' dan' : ''}</small></div><button data-a="play" data-s="${au?.s || 36}">Eshitish</button></div></section></div></div>`;
  },
  jadval() {
    pick ||= now().ymd; const [Y, M] = C.parse(cur ||= pick.slice(0, 7) + '-01'), first = `${Y}-${C.pad(M)}-01`, off = C.weekday(first), len = new Date(Date.UTC(Y, M, 0)).getUTCDate(), T = tasks(), td = now().ymd;
    let g = WS.map(w => `<small>${w}</small>`).join('') + '<span></span>'.repeat(off);
    for (let i = 1; i <= len; i++) { const d = `${Y}-${C.pad(M)}-${C.pad(i)}`; g += `<button data-a="pick" data-d="${d}" aria-pressed="${d === pick}" class="${d === td ? 'now' : ''} ${T.some(x => C.occurs(x, d)) ? 'has' : ''}" aria-label="${human(d)}">${i}</button>`; }
    return `<div class="wrap"><div class="row sp" style="margin-bottom:24px"><h1>Jadval</h1><button class="pri" data-a="add" data-d="${pick}">Ish qo‘shish</button></div><div class="cols"><section class="stack"><div class="row" style="flex-wrap:nowrap"><button class="ic" data-a="mon" data-n="-1" aria-label="Oldingi oy">${ic('left')}</button><select id="cm" aria-label="Oy">${MON.map((m, i) => `<option value="${i + 1}" ${i + 1 === M ? 'selected' : ''}>${m}</option>`).join('')}</select><input id="cy" type="number" min="1900" max="2999" value="${Y}" aria-label="Yil"><button class="ic" data-a="mon" data-n="1" aria-label="Keyingi oy">${ic('right')}</button></div><div class="cal">${g}</div><div><button data-a="pick" data-d="${td}">Bugunga qaytish</button></div></section>
    <section><h2>${human(pick, true)}</h2><p class="dim" style="margin:4px 0 14px">${hijri(pick)}</p>${list(pick, true)}</section></div></div>`;
  },
  quron() {
    const likes = Object.keys(st).filter(k => /^like:\d+$/.test(k) && st[k].v).map(k => +k.slice(5)), al = Object.keys(st).filter(k => /^like:\d+:\d+$/.test(k) && st[k].v).map(k => k.split(':').slice(1).map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return `<div class="wrap"><h1>Qur’on</h1><div class="row sp" style="margin:8px 0 18px"><p class="dim">114 sura. Tilovat: Mishary Rashid Alafasy.</p><button data-go="tekshir-${get('last')?.s || 1}">Tilovatni tekshirish</button></div><form id="qs" class="row" style="flex-wrap:nowrap"><input id="q" type="search" placeholder="Sura nomi, 2:255 yoki tarjimadan so‘z" aria-label="Qidirish"><button class="pri">Qidirish</button></form><div id="res"></div>
    ${al.length ? `<h2 style="margin:26px 0 10px">Saqlangan oyatlar</h2><div class="row">${al.map(([s, a]) => `<button data-go="sura-${s}-${a}">${IDX[s - 1][0]} ${a}</button>`).join('')}</div>` : ''}<div class="suras" id="suras">${rowsS([...IDX.keys()].sort((a, b) => likes.includes(b + 1) - likes.includes(a + 1) || a - b), likes)}</div></div>`;
  },
  async sura() {
    const [s, a] = arg.split('-').map(Number), i = IDX[s - 1]; if (!i) return V.quron();
    const d = await data(s), o = S(); if (s < 114) data(s + 1).catch(() => {}); const key = o.trans === 'x' ? 'x' : 'm', lk = !!get('like:' + s);
    const bas = s !== 1 && s !== 9 && o.ar ? `<p class="basm" lang="ar">${(await data(1)).a[0]}</p>` : '';
    return `<header class="sura"><div><a href="#quron">Suralar</a><h1 style="margin:8px 0 4px">${s}. ${i[0]}</h1><small>${i[2]} oyat, ${i[3] ? 'Makkada' : 'Madinada'} nozil bo‘lgan. <a href="https://islom.uz/quran/mano?sura=${s}" target="_blank" rel="noopener">To‘liq tafsir islom.uz’da</a></small></div><div class="ar" lang="ar" dir="rtl">${i[1]}</div><div class="row"><button class="pri" data-a="play" data-s="${s}">Eshitish</button><button data-go="tekshir-${s}">Tekshirish</button><button class="ic" data-a="like" data-k="like:${s}" aria-pressed="${lk}" aria-label="Surani yoqtirish">${ic('heart', lk)}</button></div></header>
    <div class="tools"><button data-t="follow" aria-pressed="${o.follow}">Kuzatish</button><button data-t="ar" aria-pressed="${o.ar}">Arabcha</button><select id="trans" aria-label="Tarjima">${[['m', 'Muhammad Sodiq'], ['x', 'Alouddin Mansur'], ['', 'Tarjimasiz']].map(([v, t]) => `<option value="${v}" ${v === o.trans ? 'selected' : ''}>${t}</option>`).join('')}</select><button data-t="izoh" aria-pressed="${o.izoh}">Tafsir</button><button data-a="script">${o.script === 'lotin' ? 'Кирилл' : 'Lotin'}</button><button data-a="size" data-n="-3" aria-label="Arabchani kichraytirish">A−</button><button data-a="size" data-n="3" aria-label="Arabchani kattalashtirish">A+</button></div>
    <div class="wrap ays" style="--as:${o.size}px;padding-top:0">${bas}${d.a.map((x, j) => { const k = `like:${s}:${j + 1}`, l = !!get(k); return `<article class="ay" id="a${j + 1}" data-n="${j + 1}"><div class="row"><b class="num">${s}:${j + 1}</b><button class="ic" data-a="from" data-s="${s}" data-n="${j + 1}" aria-label="Shu oyatdan eshitish">${ic('play', 1)}</button><button class="ic" data-a="copy" data-n="${j}" aria-label="Nusxa olish">${ic('copy')}</button><button class="ic" data-a="like" data-k="${k}" aria-pressed="false" aria-label="Oyatni saqlash">${ic('heart', l)}</button></div>${o.ar ? `<div class="ar" lang="ar">${x}</div>` : ''}${o.trans ? `<p>${esc(uz(d[key][j]))}</p>` : ''}${o.trans === 'x' && d.k[j] ? `<p class="fn">${esc(uz(d.k[j]))}</p>` : ''}<details ${o.izoh ? 'open' : ''}><summary>Tafsir (Al-Muxtasar)</summary><p>${esc(uz(d.f[j]))}</p></details>${d.n[j] ? `<details ${o.izoh ? 'open' : ''}><summary>Izoh (Muhammad Sodiq Muhammad Yusuf)</summary><p>${esc(uz(d.n[j]))}</p></details>` : ''}</article>`; }).join('')}
    <div class="row sp" style="padding:24px 0">${s > 1 ? `<button data-go="sura-${s - 1}">${IDX[s - 2][0]}</button>` : '<span></span>'}${s < 114 ? `<button data-go="sura-${s + 1}">${IDX[s][0]}</button>` : ''}</div></div>`;
  },
  async zikr() {
    const t = get('tasbeh', { n: 0, i: 0 }), Z = ZIKR[t.i], p = C.place(S()), q = C.qibla(p.lat, p.lon), tl = await H.tiles();
    return `<div class="wrap"><h1>Zikr va duo</h1><div class="cols" style="margin-top:22px"><section style="text-align:center"><div class="row" style="justify-content:center">${ZIKR.map((z, i) => `<button data-a="z" data-n="${i}" aria-pressed="${i === t.i}">${z[0]}</button>`).join('')}</div><button class="beads" data-a="bead" aria-label="Sanash">${t.n}</button><p>${Z[0]}: ${t.n % Z[1] || (t.n ? Z[1] : 0)} / ${Z[1]}</p><button class="txt" data-a="z0">Noldan boshlash</button></section>
    <section><h2 style="margin-bottom:14px">Duo va zikrlar</h2>${tl}</section></div>
    <section style="text-align:center;margin-top:40px"><h2>Qibla</h2><p class="dim">${p.name}dan shimolga nisbatan ${Math.round(q)}°</p><svg class="qib" viewBox="0 0 300 300" role="img" aria-label="Qibla ${Math.round(q)} daraja"><g id="dial"><circle cx="150" cy="150" r="128" fill="none" stroke="var(--line)" stroke-width="2"/>${[...Array(36).keys()].map(i => `<path d="M150 22v${i % 9 ? 8 : 18}" stroke="var(--ink)" stroke-width="2" transform="rotate(${i * 10} 150 150)"/>`).join('')}<g fill="var(--ink)" font-size="15" text-anchor="middle"><text x="150" y="60">Shimol</text><text x="150" y="252">Janub</text></g><g transform="rotate(${q} 150 150)"><path d="M150 34l22 50h-14v66h-16V84h-14z" fill="var(--ink)"/></g></g></svg><button data-a="compass">Kompasni yoqish</button></section></div>`;
  },
  sozlama() {
    const o = S(), P = 'Notification' in window ? Notification.permission : 'no';
    return `<div class="wrap"><h1 style="margin-bottom:22px">Sozlama</h1><div class="cols"><section class="stack"><h2>Hisob</h2>${user ? `<div class="note"><span class="grow"><b>${esc(user)}</b><br><small>Belgilaganlaringiz barcha qurilmalaringizda bir xil</small></span><button data-a="logout">Chiqish</button></div><div class="set"><span>Parolni tiklash kodi<br><small>Parolni unutsangiz, shu kod bilan qaytarasiz</small></span><button data-a="recov">Kod olish</button></div>` : `<p>Hisob oching: jadval, yoqtirgan suralar va sozlamalar sayt, telefon va kompyuterda bir xil bo‘ladi.</p><form id="auth" class="stack"><label><span>Login</span><input id="aname" name="name" autocomplete="username" autocapitalize="none" required minlength="3"></label><label><span>Parol (kamida 8 belgi)</span><input id="apass" name="pass" type="password" autocomplete="current-password" required minlength="8"></label><p class="bad" id="aerr" role="alert" hidden></p><div class="row"><button class="pri" value="login">Kirish</button><button value="signup">Hisob ochish</button><button type="button" class="txt" data-a="forgot">Parolni unutdim</button></div></form>`}
    <h2 style="margin-top:14px">Ilova</h2><div class="set"><span>${desk() ? `${DEVN[device()]} uchun dastur` : installed() ? `O‘rnatilgan${APPV ? `, qobiq ${APPV[0].split('/')[1]}` : ''}. Yangilanishlar o‘zi keladi.` : `Qurilmangiz: ${DEVN[device()]}`}</span>${desk() || !installed() ? `<button class="pri" data-a="install">${desk() ? 'Yuklab olish' : 'O‘rnatish'}</button>` : ''}</div><div class="set"><span>Ko‘rinish</span><div class="seg">${[['auto', 'Avto'], ['light', 'Oq'], ['dark', 'Qora']].map(([v, t]) => `<button data-a="theme" data-v="${v}" aria-pressed="${o.theme === v}">${t}</button>`).join('')}</div></div></section>
    <section><h2 style="margin-bottom:14px">Namoz va ogohlantirish</h2><div class="set"><span>Shahar</span><select id="city" aria-label="Shahar">${Object.entries(C.CITIES).map(([k, c]) => `<option value="${k}" ${k === o.city ? 'selected' : ''}>${c[0]}</option>`).join('')}<option value="gps" ${o.city === 'gps' ? 'selected' : ''}>Joylashuvim</option></select></div>
    <div class="set"><span>Bildirishnoma</span>${P === 'granted' ? '<b>Yoqilgan</b>' : '<button class="pri" data-a="push">Yoqish</button>'}</div><div class="al"><span></span><small>Eslatma</small><small>Azon</small>${C.FARZ.map(k => `<b>${C.NAMES[k]}</b><input type="checkbox" id="n-${k}" data-nk="${k}" ${o.notify[k] ? 'checked' : ''} aria-label="${C.NAMES[k]} eslatmasi"><input type="checkbox" data-a="azan" data-k="${k}" ${o.azan[k] ? 'checked' : ''} aria-label="${C.NAMES[k]} azoni">`).join('')}</div>
    <div class="set"><span>Azon ovozi</span><select id="ovoz" aria-label="Azon ovozi">${opts({ 1: 'Aaqib Azeez', 2: 'Adam-synagda' }, o.ovoz)}</select></div><div class="set"><span>Balandligi</span><input id="baland" type="range" min="10" max="100" value="${Math.round(o.baland * 100)}" aria-label="Azon balandligi" style="max-width:180px"></div><div class="set"><small>${DESK ? 'Dastur fonda tursa ham azon chalinadi.' : device() === 'ios' || device() === 'android' ? 'Telefonda azon HIDAYAH ochiq turganda to‘liq chalinadi. Yopiq bo‘lsa, bildirishnoma keladi.' : 'Azon HIDAYAH ochiq turganda chalinadi. Doim chalinishi uchun kompyuter dasturini o‘rnating.'}</small><button data-a="azanTry">Eshitib ko‘rish</button></div>
    <div class="set"><span>Namozdan oldin ogohlantirish</span><select id="before" aria-label="Oldindan">${opts({ 0: 'Yo‘q', 5: '5 daqiqa', 10: '10 daqiqa', 15: '15 daqiqa', 30: '30 daqiqa' }, o.before)}</select></div><div class="set"><span>Namozga ajratiladigan vaqt</span><select id="gap" aria-label="Namoz davomiyligi">${opts({ 10: '10 daqiqa', 15: '15 daqiqa', 20: '20 daqiqa', 30: '30 daqiqa', 45: '45 daqiqa' }, o.gap)}</select></div>
    <p class="dim" style="padding-top:14px;border-top:1px solid var(--line)">Vaqtlar @namoz_vaqti kanalidan olinadi${boot.timesAt ? ` (oxirgi: ${new Date(boot.timesAt).toLocaleString('ru-RU')})` : ''}. Kanalda yo‘q kun va shaharlar uchun astronomik hisob ishlatiladi (asr hanafiy), u kanal vaqtlariga moslangan.</p><p class="dim">Tafsir: «Al-Muxtasar», quranenc.com, v1.0.0. Matn o‘zgartirilmagan, lotincha ko‘rinishi avtomatik. Tarjima va izohlar: Shayx Muhammad Sodiq Muhammad Yusuf (tanzil.net), Alouddin Mansur (quranenc.com, v1.0.1). To‘liq tafsir: islom.uz. Tilovat va oyat vaqtlari: mp3quran.net. Hadislar: hadeethenc.com. Duolar: «Hisnul muslim». Azon: Aaqib Azeez va Adam-synagda (Wikimedia Commons, CC0). 99 ism ovozi: islamic-audio-library (CC0).</p></section></div></div>`;
  }
};
const ZIKR = [['Subhanalloh', 33], ['Alhamdulillah', 33], ['Allohu akbar', 34], ['Astag‘firulloh', 100], ['La ilaha illalloh', 100]];
const rowsS = (ix, likes) => ix.map(i => `<a href="#sura-${i + 1}"><span class="n num">${i + 1}</span><span class="grow"><b>${IDX[i][0]}</b><br><small>${IDX[i][2]} oyat${likes?.includes(i + 1) ? ', yoqtirgan' : ''}</small></span><span class="ar" lang="ar">${IDX[i][1]}</span></a>`).join('');
const fold = s => lotin(s).toLowerCase().replace(/[‘’ʻʼ'`]/g, '');
async function search(q) {
  const r = $('#res'), m = q.match(/^(\d{1,3})(?:[:\s]+(\d{1,3}))?$/), f = fold(q.trim()); $('#suras').hidden = !!f; if (!f) return r.innerHTML = '';
  if (m && IDX[m[1] - 1]) return go(`sura-${m[1]}${m[2] ? '-' + m[2] : ''}`);
  const nm = [...IDX.keys()].filter(i => fold(IDX[i][0]).includes(f)); let h = nm.length ? `<div class="suras">${rowsS(nm)}</div>` : ''; r.innerHTML = h + '<p class="dim" style="padding:16px 0">Tarjimalardan qidirilyapti…</p>';
  try {
    const k = S().trans === 'x' ? 'x' : 'm', hit = []; for (let s = 1; s <= 114; s += 12) for (const [j, d] of (await Promise.all([...Array(12).keys()].filter(j => s + j <= 114).map(j => data(s + j)))).entries()) d[k].forEach((t, a) => { if (fold(t).includes(f)) hit.push([s + j, a + 1, t]); });
    if (!r.isConnected) return; r.innerHTML = h + `<p class="dim" style="padding:16px 0">${hit.length ? `${hit.length} ta oyat topildi${hit.length > 100 ? ', birinchi 100 tasi' : ''}` : 'Tarjimalarda topilmadi.'}</p>` + hit.slice(0, 100).map(([s, a, t]) => `<div class="dua"><a href="#sura-${s}-${a}"><b>${IDX[s - 1][0]}, ${a}-oyat</b></a><p>${esc(uz(t))}</p></div>`).join('');
  } catch { r.innerHTML = h + '<p>Qidirish uchun internet kerak.</p>'; }
}

/* ---- chizish ---- */
let io, turn = 0, fwd = true, curHash = '', touched = 0; const posOf = {}; history.scrollRestoration = 'manual';
/* Faqat o'zgargan joyni yangilaydi: sahifa miltillamaydi, ochilgan narsalar yopilmaydi. */
function morph(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes];
  for (let i = 0; i < Math.max(A.length, B.length); i++) {
    const x = A[i], y = B[i]; if (!x) { a.append(y); continue; } if (!y) { x.remove(); continue; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || x.id !== y.id) { x.replaceWith(y); continue; }
    if (x.nodeType !== 1) { if (x.data !== y.data) x.data = y.data; continue; }
    if (x.isEqualNode(y) && !/INPUT|SELECT/.test(x.nodeName) && !x.querySelector('input,select')) continue;
    for (const { name } of [...x.attributes]) if (!y.hasAttribute(name)) x.removeAttribute(name); for (const { name, value } of y.attributes) if (x.getAttribute(name) !== value) x.setAttribute(name, value);
    morph(x, y); if (x !== document.activeElement || x.type === 'checkbox') { if (x.nodeName === 'INPUT') { x.checked = y.checked; if (x.value !== y.value) x.value = y.value; } else if (x.nodeName === 'SELECT') x.value = y.value; }
  }
}
const calm = matchMedia('(prefers-reduced-motion:reduce)');
/* Uzoqqa sakrash: yo'ldagi oyatlar chizilgani sari joyi siljiydi, shuning uchun aniq to'xtaguncha to'g'rilanadi. */
function jump(e) { const t0 = touched, m = e && (parseFloat(getComputedStyle(e).scrollMarginTop) || 0); let n = 0, ok = 0; (function f() { if (!e?.isConnected || touched !== t0) return; if (Math.abs(e.getBoundingClientRect().top - m) > 3) { ok = 0; e.scrollIntoView(); } else ok++; if (++n < 60 && ok < 8) requestAnimationFrame(f); })(); }
/* Elementni ekranga silliq olib keladi, lekin odam o'zi varaqlayotgan bo'lsa xalaqit bermaydi. */
function reveal(e) { if (Date.now() - touched < 6000 || document.hidden) return; const b = e.getBoundingClientRect(), top = innerWidth >= 960 ? 140 : 76, bot = innerHeight - (innerWidth >= 960 ? 130 : 190); if (b.top >= top && b.bottom <= bot) return; if (Math.abs(b.top) > innerHeight * 2) return jump(e); scrollTo({ top: scrollY + b.top - top - Math.max(0, (bot - top - b.height) / 3), behavior: calm.matches ? 'auto' : 'smooth' }); }
for (const k of ['wheel', 'touchmove']) addEventListener(k, () => { touched = Date.now(); }, { passive: true }); addEventListener('scroll', () => { if (location.hash === curHash) posOf[curHash] = scrollY; }, { passive: true });
const TAB = { sura: 'quron', tekshir: 'quron', duo: 'zikr', ismlar: 'zikr', ramazon: 'bugun' };
async function render(same) {
  const [v, ...r] = (location.hash.slice(1) || 'bugun').split('-'), nv = V[v] ? v : 'bugun', H0 = location.hash; if (same && nv === 'tekshir' && view === nv) return;
  if (!same) plus.leave(nv); view = nv; arg = r.join('-'); const my = ++turn, y = scrollY, back = !same && !fwd; fwd = false;
  let h; try { h = await V[view](); } catch (e) { console.error(e); h = '<div class="wrap"><div class="empty">Bu bo‘lim ochilmadi. Internetni tekshiring. <button data-a="retry">Qayta urinish</button></div></div>'; }
  if (my !== turn) return; io?.disconnect(); const t = document.createElement('template'); t.innerHTML = h;
  if (same && main.dataset.v === view) morph(main, t.content); else main.replaceChildren(t.content); main.dataset.v = view; curHash = H0;
  document.querySelectorAll('#nav a').forEach(a => a.hash === '#' + (TAB[view] || view) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (same) scrollTo(0, y); else {
    scrollTo(0, back ? posOf[H0] || 0 : 0); if (!back && view === 'sura' && arg.includes('-')) jump($('#a' + +arg.split('-')[1]));
    if (!calm.matches) main.animate([{ opacity: 0, transform: `translateY(${back ? 0 : 10}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  if (view === 'sura') { const s = +arg.split('-')[0]; let q; io = new IntersectionObserver(es => { const e = es.find(e => e.isIntersecting); if (e) { clearTimeout(q); q = setTimeout(() => { if (view === 'sura') put('last', { s, a: +e.target.dataset.n }); }, 1500); } }, { rootMargin: '-20% 0px -70%' }); document.querySelectorAll('.ay').forEach(e => io.observe(e)); lit(); }
}
const go = h => { fwd = true; location.hash === '#' + h ? render() : location.hash = h; };
addEventListener('hashchange', () => render());

/* ---- ish oynasi ---- */
function editor(id, d) {
  const x = id ? get('task:' + id) : { title: '', date: d, time: C.hm(Math.min(1380, Math.ceil((now().min + 1) / 30) * 30)), dur: 30, repeat: 'none', remind: 10 };
  dlg.innerHTML = `<form id="tf" class="stack"><h2>${id ? 'Ishni o‘zgartirish' : 'Yangi ish'}</h2><label><span>Nima qilasiz?</span><input id="tt" required maxlength="120" value="${esc(x.title)}"></label><div class="two"><label><span>Kun</span><input id="td" type="date" required min="1900-01-01" max="2999-12-31" value="${x.date}"></label><label><span>Soat</span><input id="th" type="time" required value="${x.time}"></label><label><span>Davomiyligi (daqiqa)</span><input id="tu" type="number" required min="5" max="1440" value="${x.dur}"></label><label><span>Takrorlash</span><select id="tr">${opts(REP, x.repeat)}</select></label></div><label><span>Ogohlantirish</span><select id="tm">${opts(REM, x.remind)}</select></label><div id="terr" role="alert"></div><div class="row"><button class="pri">Saqlash</button><button type="button" data-a="close">Bekor qilish</button>${id ? '<button type="button" class="txt" data-a="del">O‘chirish</button>' : ''}</div></form>`;
  dlg.dataset.id = id || ''; dlg.showModal(); if (!id) $('#tt').focus();
}
dlg.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id === 'rf') return (async () => {
    const er = $('#rerr'), n = $('#rn').value.trim().toLowerCase(); er.hidden = true;
    try { const r = await api('POST', '/api/reset', { name: n, code: await codeKey(n, $('#rk').value), key: await passKey(n, $('#rp').value) }); user = r.user; keep('user', user); dlg.close(); await sync(); render(); toast('Parol yangilandi', 'Boshqa qurilmalarda yangi parol bilan qayta kiring.'); } catch (x) { er.textContent = x.status ? x.message : 'Serverga ulanib bo‘lmadi. Internetni tekshiring.'; er.hidden = false; }
  })();
  if (e.target.id !== 'tf') return;
  const id = dlg.dataset.id || crypto.randomUUID(), x = { id, title: $('#tt').value.trim(), date: $('#td').value, time: $('#th').value.slice(0, 5), dur: +$('#tu').value, repeat: $('#tr').value, remind: +$('#tm').value };
  if (!x.title) return $('#tt').focus();
  const { t } = C.times(S(), x.date, boot.times), m = C.mins(x.time), r = C.slot(m, x.dur, t, S().gap);
  if (m + x.dur > 1440) return $('#terr').innerHTML = '<p class="bad">Ish shu kun ichida tugashi kerak. Vaqtini yoki davomiyligini kamaytiring.</p>';
  if (r.hit) { const ok = r.start + x.dur <= 1440; $('#terr').innerHTML = `<div class="bad">Bu vaqt ${C.NAMES[r.hit].toLowerCase()} namoziga to‘g‘ri keladi (${C.hm(t[r.hit])}). ${ok ? `<button type="button" data-a="use" data-v="${C.hm(r.start)}">${C.hm(r.start)} ga qo‘yish</button>` : 'Boshqa vaqt tanlang.'}</div>`; return; }
  put('task:' + id, x); pick = x.date; cur = null; dlg.close(); render(true); toast('Saqlandi', `${human(x.date)}, ${x.time}`);
});

/* ---- tilovat ---- */
const clock = s => isFinite(s) ? `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${C.pad(Math.floor(s / 60) % 60)}:${C.pad(Math.floor(s % 60))}` : '--:--';
let ps = 0, rate = 1, rep = false, saved = 0;
const MS = navigator.mediaSession, step = n => play((ps + n + 113) % 114 + 1);
/* Pleyerni tayyorlaydi, lekin chalmaydi: to'xtatilgan tilovat ham ekranda, Mac tepasida va blok ekranda qoladi. */
const mp3 = s => `https://server8.mp3quran.net/afs/${String(s).padStart(3, '0')}.mp3`;
/* Oyatni belgilash: har oyatning boshlanish vaqti mp3quran.net'dan (0,1 soniyada). */
let vt = null, ayat = 0;
const loadVt = s => data('vaqt').then(v => { if (ps === s) vt = v[s - 1]; }).catch(() => {});
function lit(move) {
  const e = view === 'sura' && ps && +arg.split('-')[0] === ps && ayat ? $('#a' + ayat) : null; for (const x of main.querySelectorAll('.ay.on')) if (x !== e) x.classList.remove('on');
  if (e) { e.classList.add('on'); if (move && S().follow && !audio.paused) reveal(e); }
}
function where() { if (!vt) return; const t = audio.currentTime * 10 + 1; let n = 0; while (n < vt.length - 1 && vt[n] <= t) n++; if (n !== ayat) { ayat = n; lit(true); } }
async function playFrom(s, a) {
  plus.quiet(); let v; try { v = (await data('vaqt'))[s - 1]; } catch { return play(s); } const t = v[a - 1] / 10; touched = 0;
  if (ps === s && audio.readyState) { audio.currentTime = t; return resume(); } if (ps && !audio.paused) audio.pause(); prep(s, t); return resume();
}
function prep(s, at) {
  const a = get('audio'), from = at ?? (a?.s === s && a.t > 5 ? a.t : 0); ps = s; vt = null; ayat = 0; loadVt(s);
  audio.src = mp3(s); audio.defaultPlaybackRate = audio.playbackRate = rate;
  audio.onloadedmetadata = () => { audio.onloadedmetadata = null; if (from && from < audio.duration - 5) audio.currentTime = from; pos(); };
  $('#player').hidden = false; document.body.classList.add('play');
  $('#player').innerHTML = `<div class="row"><button class="ic" data-a="pp" aria-label="Oldingi sura">${ic('prev', 1)}</button><button class="ic pri" data-a="toggle" id="pb" aria-label="Ijro yoki pauza">${ic('play', 1)}</button><button class="ic" data-a="pn" aria-label="Keyingi sura">${ic('next', 1)}</button><div class="grow" data-a="open"><b>${IDX[s - 1][0]}</b><br><small id="pt">${from ? clock(from) + ' da to‘xtagan' : 'Mishary Alafasy'}</small></div><button data-a="rate" aria-label="Tezlik" style="padding:8px">${rate}×</button><button data-a="rep" aria-pressed="${rep}" style="padding:8px">Takror</button><button class="ic" data-a="stop" aria-label="Yopish">${ic('x')}</button></div><input id="seek" type="range" min="0" max="1000" value="0" aria-label="Tilovat joyi">`;
  if (!MS) return;
  MS.metadata = new MediaMetadata({ title: IDX[s - 1][0] + ' surasi', artist: 'Mishary Rashid Alafasy', album: 'HIDAYAH', artwork: [192, 512].map(n => ({ src: `/icons/${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) });
  for (const [k, f] of Object.entries({ play: resume, pause: () => audio.pause(), stop: () => audio.pause(), nexttrack: () => step(1), previoustrack: () => step(-1), seekto: e => { audio.currentTime = e.seekTime; pos(); } })) try { MS.setActionHandler(k, f); } catch {}
}
function pos() { if (MS?.setPositionState && isFinite(audio.duration) && audio.duration > 0) try { MS.setPositionState({ duration: audio.duration, playbackRate: audio.playbackRate, position: Math.min(audio.currentTime, audio.duration) }); } catch {} }
/* Uzoq to'xtab turgandan keyin ulanish uzilgan bo'lsa, o'sha joydan qayta yuklaydi. */
function resume() {
  if (!ps) return; plus.quiet(); if (audio.error) prep(ps);
  return audio.play().catch(e => { if (e.name === 'NotAllowedError' || e.name === 'AbortError') return pbtn(); prep(ps); return audio.play().catch(() => pbtn()); });
}
function play(s) { if (ps === s) return audio.paused ? resume() : audio.pause(); if (ps && !audio.paused) audio.pause(); prep(s); return resume(); }
/* Kompyuter dasturidagi tepa belgi menyusi shu orqali boshqaradi. */
window.hidayahMedia = c => c === 'toggle' ? play(ps || get('audio')?.s || 36) : ps ? step(c === 'next' ? 1 : -1) : play(get('audio')?.s || 36);
const pbtn = () => { if ($('#pb')) $('#pb').innerHTML = ic(audio.paused ? 'play' : 'pause', audio.paused); };
audio.onplay = () => { pbtn(); if (MS) MS.playbackState = 'playing'; }; audio.onplaying = audio.onseeked = audio.onratechange = pos;
audio.onpause = () => { pbtn(); if (MS) MS.playbackState = ps ? 'paused' : 'none'; pos(); if (ps && !audio.ended && audio.currentTime > 0) put('audio', { s: ps, t: Math.floor(audio.currentTime) }); };
audio.ontimeupdate = () => { if (!ps) return; where(); $('#pt').textContent = `${ayat ? ayat + '-oyat, ' : ''}${clock(audio.currentTime)} / ${clock(audio.duration)}`; if (audio.duration && document.activeElement !== $('#seek')) $('#seek').value = audio.currentTime / audio.duration * 1000; if (Date.now() - saved > 15e3 && audio.currentTime > 1) { saved = Date.now(); put('audio', { s: ps, t: Math.floor(audio.currentTime) }); } };
audio.onended = () => { if (rep) { audio.currentTime = 0; audio.play(); } else { const on = view === 'sura' && +arg.split('-')[0] === ps && S().follow; step(1); if (on) { fwd = true; touched = 0; location.replace('#sura-' + ps); } } };
audio.onerror = () => { if (ps) $('#pt').textContent = 'Audio yuklanmadi. Internetni tekshiring.'; };

/* ---- o'rnatish ---- */
const device = () => { const u = navigator.userAgent; return /iphone|ipad|ipod/i.test(u) || (/mac/i.test(u) && navigator.maxTouchPoints > 1) ? 'ios' : /android/i.test(u) ? 'android' : /mac/i.test(u) ? 'mac' : /win/i.test(u) ? 'win' : 'linux'; };
const DEV = { ios: 'iPhone yoki iPad’ingizga', android: 'Android telefoningizga', mac: 'Mac’ingizga', win: 'Windows kompyuteringizga', linux: 'kompyuteringizga' }, DEVN = { ios: 'iPhone yoki iPad', android: 'Android', mac: 'Mac', win: 'Windows', linux: 'Linux' };
const HOW = { ios: 'Safari’da pastdagi Ulashish tugmasini bosing, keyin «Bosh ekranga qo‘shish»ni tanlang.', android: 'Chrome menyusini (uch nuqta) oching va «Ilovani o‘rnatish»ni bosing.', mac: 'Safari’da Fayl menyusidan «Dock’ka qo‘shish»ni, Chrome’da manzil qatoridagi o‘rnatish belgisini bosing.', win: 'Chrome yoki Edge’da manzil qatorining o‘ng tomonidagi o‘rnatish belgisini bosing.', linux: 'Chrome’da manzil qatorining o‘ng tomonidagi o‘rnatish belgisini bosing.' };
const DESK = /Electron\//.test(navigator.userAgent);
const installed = () => DESK || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let prompt_; addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt_ = e; }); addEventListener('appinstalled', () => { prompt_ = null; toast('O‘rnatildi', 'HIDAYAH endi ilovalaringiz orasida.'); });
/* Mac va Windows'da haqiqiy dastur, telefonda bosh ekranga o'rnatish. */
const FILE = { mac: 'HIDAYAH-Mac.dmg', win: 'HIDAYAH-Windows.exe' }, OPEN = { mac: ['Yuklangan HIDAYAH-Mac.dmg faylini oching.', 'HIDAYAH belgisini Applications papkasiga suring.', 'Applications ichidan HIDAYAH’ni oching. Mac to‘xtatsa, oynani yoping.', 'System Settings, Privacy & Security’ga kiring, pastda Open Anyway’ni bosing. Bu faqat bir marta kerak.'], win: ['Yuklangan HIDAYAH-Windows.exe faylini oching.', 'Ko‘k oyna chiqsa, More info, keyin Run anyway’ni bosing.', 'Dastur o‘zi o‘rnatiladi va ochiladi.'] };
const desk = () => !DESK && FILE[device()];
function getApp() { const d = device(); dlg.innerHTML = `<div class="stack"><h2>${DEVN[d]} dasturi</h2><a class="dl" href="https://github.com/tolibjonshuhratov/hidayah/releases/latest/download/${FILE[d]}"${DESK ? ' target="_blank" rel="noopener"' : ''}>Yuklab olish (${d === 'mac' ? '214' : '115'} MB)</a><ol>${OPEN[d].map(x => `<li>${x}</li>`).join('')}</ol><p class="dim">Keyin dasturda hisobingizga kiring, jadval va suralaringiz chiqadi.</p><div><button data-a="close">Yopish</button></div></div>`; dlg.showModal(); }
const sheet = h => { dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); };
async function install() { if (desk()) return getApp(); if (prompt_) { prompt_.prompt(); await prompt_.userChoice; prompt_ = null; return; } dlg.innerHTML = `<div class="stack"><h2>${DEVN[device()]} uchun o‘rnatish</h2><p>${HOW[device()]}</p><div><button class="pri" data-a="close">Tushunarli</button></div></div>`; dlg.showModal(); }

/* ---- parolni tiklash ---- */
const newCode = () => { const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', o = []; while (o.length < 20) for (const x of crypto.getRandomValues(new Uint8Array(40))) if (x < 248 && o.length < 20) o.push(L[x % 31]); return o.join('').match(/.{5}/g).join('-'); };
const codeKey = (n, c) => passKey('tiklash:' + n, c.toUpperCase().replace(/[^A-Z0-9]/g, ''));
async function recov() {
  const c = newCode(); try { await api('POST', '/api/recovery', { code: await codeKey(user, c) }); } catch { return toast('Kod yaratilmadi', 'Internetni tekshirib, Sozlamadan qayta oling.'); }
  sheet(`<div class="stack"><h2>Tiklash kodingiz</h2><p>Parolni unutsangiz, hisobingiz shu kod bilan qaytadi. Rasmga oling yoki yozib qo‘ying: kod qayta ko‘rsatilmaydi, eskisi esa endi ishlamaydi.</p><p class="code" id="rcode">${c}</p><div class="row"><button class="pri" data-a="codeCopy">Nusxa olish</button><button data-a="close">Saqladim</button></div></div>`);
}
const forgot = () => sheet(`<form id="rf" class="stack"><h2>Parolni tiklash</h2><label><span>Login</span><input id="rn" required minlength="3" autocapitalize="none" autocomplete="username" value="${esc($('#aname')?.value || '')}"></label><label><span>Tiklash kodi</span><input id="rk" required placeholder="XXXXX-XXXXX-XXXXX-XXXXX" autocomplete="off" autocapitalize="characters"></label><label><span>Yangi parol (kamida 8 belgi)</span><input id="rp" type="password" required minlength="8" autocomplete="new-password"></label><p class="bad" id="rerr" role="alert" hidden></p><div class="row"><button class="pri">Tiklash</button><button type="button" data-a="close">Bekor qilish</button></div></form>`);
/* Ramazon, azon, ismlar, duolar, tekshirgich: plus.js */
const H = { C, $, esc, ic, uz, get, put, S, setS, api, data, now, human, toast, chime, render, go, audio, main, MON, WS, load, keep, opts, left, mp3, sheet, reveal, resume, askPush, IDX: () => IDX, view: () => view, arg: () => arg, user: () => user, boot: () => boot };
const plus = Plus(H); Object.assign(V, plus.V);

/* ---- tugmalar ---- */
const A = {
  ...plus.A, recov, forgot, getapp: getApp, from: b => ps === +b.dataset.s && ayat === +b.dataset.n && !audio.paused ? audio.pause() : playFrom(+b.dataset.s, +b.dataset.n), open: () => { if (ps) go(`sura-${ps}${ayat ? '-' + ayat : ''}`); },
  async codeCopy() { try { await navigator.clipboard.writeText($('#rcode').textContent); toast('Nusxa olindi', ''); } catch {} }, push: askPush, install, retry: () => render(), add: b => editor(null, b.dataset.d), edit: b => editor(b.dataset.id), close: () => dlg.close(),
  del() { const k = 'task:' + dlg.dataset.id, old = get(k); put(k, null); dlg.close(); render(true); toast('O‘chirildi', old.title, ['Qaytarish', () => { put(k, old); render(true); }]); },
  use(b) { $('#th').value = b.dataset.v; $('#tf').requestSubmit(); }, done: b => { put(`done:${b.dataset.id}:${b.dataset.d}`, b.checked || null); b.closest('.item').classList.toggle('done', b.checked); },
  pick: b => { pick = b.dataset.d; cur = null; render(true); }, mon: b => { const [y, m] = C.parse(cur), n = y * 12 + m - 1 + +b.dataset.n; cur = `${Math.floor(n / 12)}-${C.pad(n % 12 + 1)}-01`; render(true); },
  play: b => play(+b.dataset.s), toggle: () => play(ps), pn: () => step(1), pp: () => step(-1), stop() { put('audio', { s: ps, t: Math.floor(audio.currentTime) || get('audio')?.t || 0, off: true }); audio.pause(); ps = 0; if (MS) { MS.playbackState = 'none'; MS.metadata = null; } audio.removeAttribute('src'); $('#player').hidden = true; document.body.classList.remove('play'); },
  rate(b) { const r = [1, 1.25, 1.5, .75]; rate = r[(r.indexOf(rate) + 1) % 4]; audio.playbackRate = rate; b.textContent = rate + '×'; }, rep(b) { rep = !rep; b.setAttribute('aria-pressed', rep); },
  like(b) { const k = b.dataset.k, v = !get(k); put(k, v || null); b.innerHTML = ic('heart', v); if (b.closest('.sura')) b.setAttribute('aria-pressed', v); },
  async copy(b) { const s = +arg.split('-')[0], d = await data(s), n = +b.dataset.n; try { await navigator.clipboard.writeText(`${d.a[n]}\n\n${uz(d[S().trans === 'x' ? 'x' : 'm'][n])}\n(${IDX[s - 1][0]}, ${n + 1}-oyat)`); toast('Nusxa olindi', ''); } catch { toast('Nusxa olinmadi', ''); } },
  script() { setS({ script: S().script === 'lotin' ? 'kirill' : 'lotin' }); render(true); }, size(b) { setS({ size: Math.min(54, Math.max(21, S().size + +b.dataset.n)) }); render(true); }, theme(b) { setS({ theme: b.dataset.v }); render(true); },
  bead() { const t = get('tasbeh', { n: 0, i: 0 }); t.n++; put('tasbeh', { ...t }); navigator.vibrate?.(t.n % ZIKR[t.i][1] ? 12 : [60, 40, 60]); const b = $('.beads'); b.textContent = t.n; b.nextElementSibling.textContent = `${ZIKR[t.i][0]}: ${t.n % ZIKR[t.i][1] || ZIKR[t.i][1]} / ${ZIKR[t.i][1]}`; }, z(b) { put('tasbeh', { n: 0, i: +b.dataset.n }); render(true); }, z0() { put('tasbeh', { n: 0, i: get('tasbeh', { i: 0 }).i }); render(true); },
  async compass() { try { if (window.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0; let got = false; const f = e => { const h = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null); if (h !== null) { got = true; $('#dial')?.setAttribute('transform', `rotate(${-h} 150 150)`); } }; addEventListener('deviceorientationabsolute', f); addEventListener('deviceorientation', f); setTimeout(() => { if (!got) toast('Kompas topilmadi', 'Bu qurilmada kompas yo‘q. Darajadan foydalaning.'); }, 2000); } catch { toast('Kompasga ruxsat berilmadi', ''); } },
  async logout() { await sync(); try { await api('POST', '/api/logout', {}); } catch { return toast('Chiqib bo‘lmadi', 'Internetni tekshiring.'); } user = null; keep('user', null); st = {}; keep('hidayah', st); theme(); pushState().catch(() => {}); render(); }
};
document.addEventListener('click', e => {
  const l = e.target.closest('a[href^="#"]'); if (l) { fwd = true; if (l.getAttribute('aria-current')) { if (l.hash === (location.hash || '#bugun')) { e.preventDefault(); scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); } } return; }
  if (e.target === dlg) { const b = dlg.getBoundingClientRect(); if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right) dlg.close(); return; }
  const b = e.target.closest('[data-a],[data-go],[data-t]'); if (!b) return;
  if (b.dataset.go) return go(b.dataset.go); if (b.dataset.t) { setS({ [b.dataset.t]: !S()[b.dataset.t] }); return render(true); } A[b.dataset.a]?.(b);
});
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.nk) return setS({ notify: { ...S().notify, [t.dataset.nk]: t.checked } });
  if (t.id === 'before' || t.id === 'gap') return setS({ [t.id]: +t.value }); if (t.id === 'trans') { setS({ trans: t.value }); return render(true); }
  if (t.id === 'cm' || t.id === 'cy') { const y = Math.min(2999, Math.max(1900, +$('#cy').value || 2026)); cur = `${y}-${C.pad(+$('#cm').value)}-01`; return render(true); }
  if (t.id === 'seek') { if (audio.duration) audio.currentTime = t.value / 1000 * audio.duration; t.blur(); }
  if (t.id === 'city') { if (t.value !== 'gps') return setS({ city: t.value }); navigator.geolocation?.getCurrentPosition(p => { setS({ city: 'gps', gps: { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), tz: Intl.DateTimeFormat().resolvedOptions().timeZone } }); toast('Joylashuv olindi', ''); }, () => { toast('Joylashuv olinmadi', 'Ro‘yxatdan shahar tanlang.'); render(true); }); }
});
document.addEventListener('submit', async e => {
  if (e.target.id === 'qs') { e.preventDefault(); return search($('#q').value); } if (e.target.id !== 'auth') return; e.preventDefault(); const er = $('#aerr'); er.hidden = true;
  try { const r = await api('POST', '/api/' + (e.submitter?.value || 'login'), { name: $('#aname').value, key: await passKey($('#aname').value, $('#apass').value) }); user = r.user; keep('user', user); document.activeElement?.blur(); await sync(); render(); toast('Xush kelibsiz', user); if (e.submitter?.value === 'signup') recov(); } catch (x) { er.textContent = x.status ? x.message : 'Serverga ulanib bo‘lmadi. Internetni tekshiring.'; er.hidden = false; }
});

/* ---- boshlash ---- */
document.querySelectorAll('#nav a:not(.logo)').forEach((x, i) => x.insertAdjacentHTML('afterbegin', ic(['home', 'cal', 'book', 'bead', 'gear'][i])));
(async () => {
  theme(); try { IDX = await data('index'); } catch {} await render(); { const a = get('audio'); if (a && !a.off && IDX.length) prep(a.s); }
  setInterval(() => { minute(); const c = $('#count'); if (c) c.textContent = left(nextP().left); plus.tick(); }, 1000);
  await refresh(); if (view === 'bugun' || view === 'sozlama') { if (!main.contains(document.activeElement)) render(true); } sync();
  setInterval(() => { if (!document.hidden) sync(); }, 60e3); setInterval(refresh, 15 * 6e4);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { refresh().then(() => { if (view === 'bugun') render(true); }); sync(); reg?.update().catch(() => {}); } });
  if ('serviceWorker' in navigator) {
    let had = !!navigator.serviceWorker.controller; let fresh = false; const swap = () => { if (fresh && !document.hidden && audio.paused && !dlg.open && $('#azan').hidden && !plus.busy() && !/INPUT|SELECT/.test(document.activeElement?.tagName)) location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { fresh = true; swap(); setInterval(swap, 5000); } had = true; }); navigator.serviceWorker.addEventListener('message', e => e.data.go && go(e.data.go));
    try { await navigator.serviceWorker.register('/sw.js'); reg = await navigator.serviceWorker.ready; setInterval(() => reg.update().catch(() => {}), 30 * 6e4); if ('Notification' in window) await subscribe(); } catch (e) { console.warn('sw', e); }
  }
})();
}
