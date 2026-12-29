/* Brauzer ham, server ham ishlatadigan umumiy hisob-kitoblar. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('adhan'));
  else root.Core = make(root.adhan);
})(typeof self !== 'undefined' ? self : this, function (adhan) {
  const PR = ['bomdod', 'quyosh', 'peshin', 'asr', 'shom', 'xufton'];
  const NAMES = { bomdod: 'Bomdod', quyosh: 'Quyosh', peshin: 'Peshin', asr: 'Asr', shom: 'Shom', xufton: 'Xufton' };
  const FARZ = PR.filter(p => p !== 'quyosh');
  const T = 'Asia/Tashkent';
  const CITIES = {
    toshkent: ['Toshkent', 41.2995, 69.2401, T], andijon: ['Andijon', 40.7821, 72.3442, T],
    buxoro: ['Buxoro', 39.7747, 64.4286, T], fargona: ['Farg‘ona', 40.3864, 71.7864, T],
    guliston: ['Guliston', 40.4897, 68.7842, T], jizzax: ['Jizzax', 40.1158, 67.8422, T],
    namangan: ['Namangan', 40.9983, 71.6726, T], navoiy: ['Navoiy', 40.0844, 65.3792, T],
    nukus: ['Nukus', 42.4531, 59.6103, T], qarshi: ['Qarshi', 38.8606, 65.7891, T],
    qoqon: ['Qo‘qon', 40.5286, 70.9425, T], samarqand: ['Samarqand', 39.6542, 66.9597, T],
    termiz: ['Termiz', 37.2242, 67.2783, T], urganch: ['Urganch', 41.5500, 60.6333, T],
    xiva: ['Xiva', 41.3783, 60.3639, T]
  };
  const pad = n => String(n).padStart(2, '0');
  const hm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const mins = s => { const [h, m] = s.split(':'); return +h * 60 + +m; };
  const parse = ymd => ymd.split('-').map(Number);
  const utc = ymd => { const [y, m, d] = parse(ymd); return Date.UTC(y, m - 1, d); };
  const iso = ms => new Date(ms).toISOString().slice(0, 10);
  const addDays = (ymd, n) => iso(utc(ymd) + n * 864e5);
  const weekday = ymd => (new Date(utc(ymd)).getUTCDay() + 6) % 7; // 0 = dushanba
  const fmts = {};
  function wall(date, tz) {
    const f = fmts[tz] ||= new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const p = {}; for (const x of f.formatToParts(date)) p[x.type] = x.value;
    return { ymd: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute, sec: +p.second };
  }
  function place(set) {
    if (set.city === 'gps' && set.gps) return { name: 'Joylashuvim', lat: set.gps.lat, lon: set.gps.lon, tz: set.gps.tz };
    const c = CITIES[set.city] || CITIES.toshkent;
    return { name: c[0], lat: c[1], lon: c[2], tz: c[3] };
  }
  /* Kanal arxividagi 147 kun bilan solishtirib topilgan farq (daqiqa): mart-avgust va qolgan oylar. */
  const ADJ = [{ bomdod: -4, peshin: 5, shom: 5, xufton: 1 }, { bomdod: -2, peshin: 5, shom: 2, xufton: -1 }];
  /* Bomdod va xufton 15°, asr hanafiy. Kanaldan kelgan vaqt bo'lsa, o'sha ustun. */
  function calc(pl, ymd) {
    const [y, m, d] = parse(ymd), p = new adhan.CalculationParameters('Other', 15, 15);
    p.madhab = adhan.Madhab.Hanafi;
    const t = new adhan.PrayerTimes(new adhan.Coordinates(pl.lat, pl.lon), new Date(y, m - 1, d), p);
    const src = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha], out = {};
    PR.forEach((k, i) => { if (!isNaN(src[i])) out[k] = wall(src[i], pl.tz).min + (ADJ[m >= 3 && m <= 8 ? 0 : 1][k] || 0); });
    return out;
  }
  function times(set, ymd, official) {
    const o = official && official[ymd] && official[ymd][set.city || 'toshkent'];
    if (o) return { t: Object.fromEntries(PR.map(k => [k, mins(o[k])])), src: 'kanal' };
    return { t: calc(place(set), ymd), src: 'hisob' };
  }
  function occurs(task, ymd) {
    if (ymd < task.date) return false;
    if (ymd === task.date) return true;
    const [, m, d] = parse(ymd), [, m0, d0] = parse(task.date), w = weekday(ymd);
    switch (task.repeat) {
      case 'daily': return true;
      case 'workdays': return w < 5;
      case 'weekly': return w === weekday(task.date);
      case 'monthly': return d === d0;
      case 'yearly': return m === m0 && d === d0;
    }
    return false;
  }
  /* Namoz oralig'iga tushgan ishni namozdan keyinga suradi. */
  function slot(start, dur, t, gap) {
    let s = start, hit = null;
    for (const k of FARZ) if (t[k] !== undefined && s < t[k] + gap && s + dur > t[k]) { hit ||= k; s = t[k] + gap; }
    return { start: s, hit };
  }
  function day(tasks, ymd, set, official) {
    const { t } = times(set, ymd, official);
    return tasks.filter(x => occurs(x, ymd)).map(x => {
      const r = slot(mins(x.time), x.dur, t, set.gap);
      return { ...x, start: r.start, moved: r.hit };
    }).sort((a, b) => a.start - b.start);
  }
  /* Hijriy sana (Ummul-Quro). Rasmiy e'lon bir kunga farq qilishi mumkin, shuning uchun shift bor. */
  let hf;
  function hijri(ymd) {
    hf ||= new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
    const p = {}; for (const x of hf.formatToParts(new Date(utc(ymd)))) p[x.type] = parseInt(x.value); return { y: p.year, m: p.month, d: p.day };
  }
  const roza = (ymd, shift = 0) => { const h = hijri(addDays(ymd, -shift)); return h.m === 9 ? h.d : 0; };
  /* Hozirgi yoki kelasi Ramazon: birinchi kuni, uzunligi, bugun nechanchi kuni (0 = hali emas). */
  function ramazon(ymd, shift = 0) {
    const n = roza(ymd, shift); let a = n ? addDays(ymd, 1 - n) : ymd; if (!n) while (!roza(a, shift)) a = addDays(a, 1);
    return { start: a, len: roza(addDays(a, 29), shift) === 30 ? 30 : 29, n, y: hijri(addDays(a, -shift)).y };
  }
  function events(tasks, ymd, set, official, done) {
    const { t } = times(set, ymd, official), out = [];
    const rz = set.roza ? roza(ymd, set.shift) : 0;
    if (rz && t.bomdod !== undefined) out.push({ min: Math.max(0, t.bomdod - set.sahar), tag: `${ymd}-sahar`, title: `Saharlikka ${set.sahar} daqiqa qoldi`, body: `Og‘iz yopish vaqti ${hm(t.bomdod)}`, url: '/#ramazon' });
    for (const k of FARZ) if (t[k] !== undefined && (set.notify[k] || set.azan[k] || rz && k === 'shom')) {
      if (set.before && set.notify[k]) out.push({ min: t[k] - set.before, tag: `${ymd}-${k}-b`, title: `${NAMES[k]}ga ${set.before} daqiqa qoldi`, body: `Namoz vaqti ${hm(t[k])}`, url: '/#bugun' });
      out.push({ min: t[k], tag: `${ymd}-${k}`, ...(set.azan[k] && { azan: k }), title: rz && k === 'shom' ? 'Iftor vaqti kirdi' : `${NAMES[k]} vaqti kirdi`, body: `${place(set).name}, ${hm(t[k])}`, url: '/#bugun' });
    }
    for (const x of day(tasks, ymd, set, official)) if (x.remind >= 0 && !(done && done(x.id, ymd)))
      out.push({ min: Math.max(0, x.start - x.remind), tag: `${ymd}-${x.id}`, title: x.title, body: x.remind ? `${hm(x.start)} da boshlanadi` : 'Vaqti bo‘ldi', url: '/#jadval' });
    return out;
  }
  const DEFAULTS = { city: 'toshkent', gps: null, notify: { bomdod: true, peshin: true, asr: true, shom: true, xufton: true }, before: 10, gap: 20, theme: 'auto', script: 'lotin', trans: 'm', ar: true, izoh: false, size: 30, azan: {}, ovoz: 1, baland: .8, roza: true, sahar: 45, shift: 0, follow: true };
  const settings = s => ({ ...DEFAULTS, ...s, notify: { ...DEFAULTS.notify, ...(s && s.notify) }, azan: { ...(s && s.azan) } });
  /* Har bir kalit bo'yicha oxirgi yozuv ustun: {kalit:{v,t}} */
  function merge(a, b) { let ch = false; for (const k in b) if (!a[k] || b[k].t > a[k].t) { a[k] = b[k]; ch = true; } return ch; }
  const tasksOf = st => Object.keys(st).filter(k => k.startsWith('task:') && st[k].v).map(k => st[k].v);
  function qibla(lat, lon) {
    const r = Math.PI / 180, la = lat * r, lk = 21.4225 * r, dl = (39.8262 - lon) * r;
    return (Math.atan2(Math.sin(dl), Math.cos(la) * Math.tan(lk) - Math.sin(la) * Math.cos(dl)) / r + 360) % 360;
  }
  return { PR, NAMES, FARZ, CITIES, pad, hm, mins, parse, addDays, weekday, wall, place, calc, times, occurs, slot, day, hijri, roza, ramazon, events, settings, merge, tasksOf, qibla };
});
