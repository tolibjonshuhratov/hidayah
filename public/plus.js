/* Ramazon, azon, 99 ism, duolar va tilovat tekshirgich. app.js shu yerdagi bo'limlarni qo'shib oladi. */
function Plus(h) {
  const { C, $, esc, ic, uz, get, put, S, setS, api, data, now, human, toast, chime, render, go, audio, main } = h, idx = i => h.IDX()[i - 1]?.[0] || '';
  const V = {}, A = {}, day0 = d => C.parse(d)[2] + '-' + h.MON[C.parse(d)[1] - 1];

  /* ---- qisqa ovozlar: ism yoki bitta-ikkita oyat ---- */
  const voice = new Audio(); let vEnd = 0, vDone = null, vBtn = null;
  const mark = b => { if (vBtn) { vBtn.classList.remove('on'); vBtn.innerHTML = ic('play', 1); } vBtn = b; if (b) { b.classList.add('on'); b.innerHTML = ic('pause'); } };
  function quiet() { voice.pause(); vDone = null; mark(null); }
  function say(src, b, from = 0, to = 0, done) {
    if (!audio.paused) audio.pause(); quiet(); mark(b); vEnd = to; vDone = done || null;
    if (voice.src !== new URL(src, location).href) voice.src = src; const seek = () => { voice.currentTime = from; };
    voice.readyState ? seek() : voice.addEventListener('loadedmetadata', seek, { once: true });
    voice.play().catch(e => { if (e.name === 'AbortError') return; quiet(); toast('Audio ochilmadi', 'Internetni tekshiring.'); });
  }
  const fin = () => { const f = vDone; quiet(); f?.(); };
  voice.ontimeupdate = () => { if (vEnd && voice.currentTime >= vEnd && !voice.paused) fin(); }; voice.onended = fin;
  async function ayahs(s, a, z, b, done) { try { const v = (await data('vaqt'))[s - 1]; say(h.mp3(s), b, v[a - 1] / 10, v[z] / 10, done); } catch { toast('Audio ochilmadi', 'Internetni tekshiring.'); } }
  A.say = b => { if (b === vBtn) return quiet(); const [s, a, z] = b.dataset.q.split(':').map(Number); ayahs(s, a, z, b); };

  /* ---- 99 ism ---- */
  let hide = false, chain = false;
  const known = () => Array.from({ length: 99 }, (_, i) => i + 1).filter(i => get('ism:' + i)).length;
  V.ismlar = async () => {
    const L = await data('ismlar');
    return `<div class="wrap"><a href="#zikr" class="back">Zikr va duo</a><h1>Allohning 99 ismi</h1><p class="dim" style="margin:8px 0 18px"><span id="know">${known()}</span> tasini yodladingiz. Ismni bosing, talaffuzini eshitasiz.</p><div class="row" style="margin-bottom:10px"><button class="pri" data-a="chain" aria-pressed="${chain}">${chain ? 'To‘xtatish' : 'Ketma-ket tinglash'}</button><button data-a="hide" aria-pressed="${hide}">Ma’nosini yashirish</button></div>
    <div class="names ${hide ? 'hid' : ''}">${L.map(([a, n, m], i) => `<div class="name" id="i${i + 1}"><button class="ic" data-a="ism" data-i="${i + 1}" aria-label="${n}, eshitish">${ic('play', 1)}</button><div class="grow"><b>${i + 1}. ${n}</b><small>${m}</small></div><span class="ar" lang="ar">${a}</span><input type="checkbox" data-a="know" data-i="${i + 1}" ${get('ism:' + (i + 1)) ? 'checked' : ''} aria-label="${n}, yodladim"></div>`).join('')}</div>
    <p class="dim" style="padding:18px 0">Ro‘yxat Termiziy rivoyatidagi mashhur tartibda. Ma’nolari qisqa berilgan. Ovoz kompyuterda yaratilgan, qori ovozi emas: aniq talaffuzni ustozdan o‘rganing.</p></div>`;
  };
  function ism(i) { const r = $('#i' + i); if (!r) { chain = false; return; } document.querySelector('.name.on')?.classList.remove('on'); r.classList.add('on'); if (chain) h.reveal(r); say(`/names/${i}.mp3`, r.querySelector('button'), 0, 0, () => { if (chain && i < 99) setTimeout(() => chain && ism(i + 1), 900); else { chain = false; r.classList.remove('on'); if (h.view() === 'ismlar') render(true); } }); }
  A.ism = b => { if (b === vBtn) { chain = false; return quiet(); } ism(+b.dataset.i); }; A.hide = () => { hide = !hide; render(true); };
  A.chain = () => { chain = !chain; if (chain) ism(1); else quiet(); const b = $('[data-a=chain]'); b.setAttribute('aria-pressed', chain); b.textContent = chain ? 'To‘xtatish' : 'Ketma-ket tinglash'; };
  A.know = b => { put('ism:' + b.dataset.i, b.checked || null); $('#know').textContent = known(); };

  /* ---- duolar ---- */
  const cnt = () => { const d = now().ymd, c = h.load('sanoq', {}); return c.d === d ? c : { d }; };
  async function item(x, k, i) {
    if (x.h) return `<article class="dua"><b>${esc(uz(x.n))}</b><details><summary>Arabchasi</summary><div class="ar" lang="ar">${esc(x.a)}</div></details><p>${esc(uz(x.m))}</p><small>${esc(uz(x.s))}. Darajasi: ${esc(uz(x.g))}. <a href="https://hadeethenc.com/uz/browse/hadith/${x.h}" target="_blank" rel="noopener">hadeethenc.com</a></small></article>`;
    let a = x.a, m = x.m, src = x.s ? `<small>${esc(x.s)}</small>` : '', au = '';
    if (x.q) { const [s, p, z] = x.q, d = await data(s), t = d[S().trans === 'x' ? 'x' : 'm']; a = d.a.slice(p - 1, z).join(' ۝ '); m = uz(t.slice(p - 1, z).join(' ')); src = `<small><a href="#sura-${s}-${p}">${idx(s)}, ${p === z ? p : p + '-' + z}-oyat</a></small>`; au = `<button class="ic" data-a="say" data-q="${s}:${p}:${z}" aria-label="Alafasy o‘qishida eshitish">${ic('play', 1)}</button>`; }
    const n = cnt()[k + i] || 0, c = x.c || 1;
    return `<article class="dua ${n >= c ? 'full' : ''}"><div class="row sp"><b class="grow">${esc(x.n)}</b>${au}${k === 'quron' || k === 'kalima' ? '' : `<button class="cnt" data-a="cnt" data-k="${k + i}" data-c="${c}" aria-label="O‘qidim, ${c} marta">${n} / ${c}</button>`}</div><div class="ar" lang="ar">${a}</div>${x.o ? `<p><b>O‘qilishi:</b> ${esc(x.o)}</p>` : ''}<p>${esc(m)}</p>${src}</article>`;
  }
  const items = async (L, k) => (await Promise.all(L.map((x, i) => item(x, k, i)))).join('');
  V.duo = async () => {
    const Z = await data('zikr'), k = Z[h.arg()] ? h.arg() : 'tong', z = Z[k];
    return `<div class="wrap"><a href="#zikr" class="back">Zikr va duo</a><h1>${z.n}</h1><p class="dim" style="margin:8px 0 6px">${z.s}</p>${await items(z.i, k)}<p class="dim" style="padding:18px 0">${k === 'quron' ? 'Oyatlar va tarjimalar Qur’on bo‘limidagidek.' : 'Hadislar va ularning o‘zbekcha tarjimasi: hadeethenc.com. Qolgan duolarning arabcha matni «Hisnul muslim» kitobidan, o‘zbekcha ma’nosi ilova uchun qisqa yozilgan.'}</p></div>`;
  };
  A.cnt = b => { const c = cnt(), k = b.dataset.k, m = +b.dataset.c; c[k] = (c[k] || 0) >= m ? 0 : (c[k] || 0) + 1; h.keep('sanoq', c); b.textContent = `${c[k]} / ${m}`; b.closest('.dua').classList.toggle('full', c[k] >= m); navigator.vibrate?.(c[k] >= m ? [40, 30, 40] : 10); };
  h.tiles = async () => { const Z = await data('zikr'); return `<div class="tiles"><a href="#ismlar"><b>99 ism</b><small>${known()} tasi yodlangan</small></a>${['tong', 'kech', 'namoz', 'uyqu', 'kun', 'qiyin', 'quron', 'kalima', 'hadis', 'ramazon'].map(k => `<a href="#duo-${k}"><b>${Z[k].n}</b><small>${Z[k].i.length} ta</small></a>`).join('')}</div>`; };

  /* ---- Ramazon ---- */
  function rz() {
    const o = S(), n = now(), r = C.ramazon(n.ymd, o.shift), t = C.times(o, n.ymd, h.boot().times).t, sec = (d, m) => d * 86400 + (m - n.min) * 60 - n.sec;
    if (!r.n) { const f = C.times(o, r.start, h.boot().times).t.bomdod, d = Math.round((Date.UTC(...C.parse(r.start).map((x, i) => i === 1 ? x - 1 : x)) - Date.UTC(...C.parse(n.ymd).map((x, i) => i === 1 ? x - 1 : x))) / 864e5); return { r, d, k: 'Birinchi saharlikkacha', left: sec(d, f), at: f }; }
    if (n.min < t.bomdod) return { r, k: 'Saharlik tugashigacha', left: sec(0, t.bomdod), at: t.bomdod };
    if (n.min < t.shom) return { r, k: 'Iftorgacha', left: sec(0, t.shom), at: t.shom };
    const d = C.addDays(n.ymd, 1), f = C.times(o, d, h.boot().times).t[r.n === r.len ? 'shom' : 'bomdod']; return r.n === r.len ? { r, k: 'Ramazon yakunlandi', left: 0, at: t.shom } : { r, k: 'Saharlik tugashigacha', left: sec(1, f), at: f };
  }
  const long = x => x.d > 1 ? `${x.d} kun` : h.left(x.left);
  V.ramazon = async () => {
    const o = S(), x = rz(), { r } = x, n = now(), D = Array.from({ length: r.len }, (_, i) => C.addDays(r.start, i)), dn = D.filter(d => get('roza:' + d)).length, Z = await data('zikr');
    return `<section class="hero"><svg class="big" aria-hidden="true"><use href="#mark"/></svg><div class="top"><div><b>Ramazon ${r.y}</b><br><small>${day0(r.start)} dan ${day0(D.at(-1))} gacha</small></div><div style="text-align:right"><b>${C.place(o).name}</b><br><small>${r.n ? r.n + '-kun' : 'hali boshlanmagan'}</small></div></div><div><p>${x.k}</p><div class="count" id="rc">${long(x)}</div><p>Soat ${C.hm(x.at)}</p></div></section>
    <div class="wrap"><div class="cols"><section><div class="row sp"><h2>Taqvim</h2><span class="dim">${dn} / ${r.len} kun tutildi</span></div><div class="rz"><div class="rh"><span>Kun</span><span>Saharlik</span><span>Iftor</span><span>Tutdim</span></div>${D.map((d, i) => { const t = C.times(o, d, h.boot().times).t; return `<label class="${d === n.ymd ? 'now' : ''}"><span><b>${i + 1}</b> <small>${day0(d)}, ${h.WS[C.weekday(d)]}</small></span><time>${C.hm(t.bomdod)}</time><time>${C.hm(t.shom)}</time><input type="checkbox" data-a="roza" data-d="${d}" ${get('roza:' + d) ? 'checked' : ''} ${d > n.ymd ? 'disabled' : ''} aria-label="${i + 1}-kun ro‘zasini tutdim"></label>`; }).join('')}</div></section>
    <section><h2 style="margin-bottom:8px">Eslatma</h2><label class="set">Saharlik va iftorni eslatish<input type="checkbox" data-a="rozaOn" ${o.roza ? 'checked' : ''}></label><div class="set"><span>Saharlikdan oldin</span><select id="sahar" aria-label="Saharlik eslatmasi">${h.opts({ 20: '20 daqiqa', 30: '30 daqiqa', 45: '45 daqiqa', 60: '1 soat', 90: '1,5 soat' }, o.sahar)}</select></div><div class="set"><span>Ramazon boshlanishi<br><small>Rasmiy e’lon hisobdan farq qilsa, to‘g‘rilang</small></span><select id="shift" aria-label="Ramazon boshlanishi">${h.opts({ '-1': '1 kun oldin', 0: 'Hisob bo‘yicha', 1: '1 kun keyin' }, o.shift)}</select></div><p class="dim" style="padding:14px 0;border-top:1px solid var(--line)">Sana Ummul-Quro hijriy taqvimi bo‘yicha. Vaqtlar namoz vaqtlaridan: saharlik bomdodda tugaydi, iftor shomda.</p><h2 style="margin-top:14px">Duolar</h2>${await items(Z.ramazon.i, 'ramazon')}</section></div></div>`;
  };
  A.roza = b => { put('roza:' + b.dataset.d, b.checked || null); render(true); }; A.rozaOn = b => setS({ roza: b.checked });

  /* ---- azon ---- */
  const az = new Audio(); let azWas = false;
  const box = document.createElement('div'); box.id = 'azan'; box.hidden = true; box.setAttribute('role', 'alertdialog'); document.body.append(box);
  function stopAzan() { az.pause(); az.currentTime = 0; box.hidden = true; if (azWas) { azWas = false; h.resume(); } }
  async function azan(k, test) {
    const o = S(); quiet(); stopRec(); azWas = !audio.paused; audio.pause(); az.src = `/azan/${o.ovoz === 2 ? 2 : 1}.mp3`; az.volume = Math.min(1, Math.max(.05, o.baland));
    const t = C.times(o, now().ymd, h.boot().times).t[k]; box.innerHTML = `<svg class="big" aria-hidden="true"><use href="#mark"/></svg><p>${test ? 'Sinov' : 'Namoz vaqti kirdi'}</p><div class="count">${C.NAMES[k]}</div><p>${C.hm(t)}, ${C.place(o).name}</p><button data-a="azanOff">Azonni to‘xtatish</button>`; box.hidden = false; box.querySelector('button').focus();
    try { await az.play(); } catch { chime(); toast('Azon ovozi to‘xtatildi', 'Brauzer ovozni bloklagan. Sahifaga bir marta bosing.', ['Eshitish', () => az.play().catch(() => {})], true); }
  }
  az.onended = stopAzan; A.azanOff = stopAzan; A.azanTry = () => azan('peshin', true);
  A.azan = b => { setS({ azan: { ...S().azan, [b.dataset.k]: b.checked } }); if (b.checked) { fetch(`/azan/${S().ovoz === 2 ? 2 : 1}.mp3`).catch(() => {}); if (window.Notification?.permission !== 'granted') toast('Bildirishnomani ham yoqing', 'Shunda ilova yopiq bo‘lsa ham eslatma keladi.', ['Yoqish', h.askPush]); } };

  /* ---- tilovatni tekshirish ---- */
  let T = null, tk = '', rec = null, veil = false;
  const cls = ['', 'ok', 'bad'];
  V.tekshir = async () => {
    const [s0, a0] = h.arg().split('-').map(Number), s = h.IDX()[s0 - 1] ? s0 : 1, d = await data(s), a = Math.min(Math.max(1, a0 || 1), d.a.length), k = s + '-' + a;
    if (tk !== k) { stopRec(); T = new Listen.Track(d.a.map((x, i) => [i + 1, x]).slice(a - 1), s); tk = k; }
    let html = '', cur = 0; T.words.forEach((w, i) => { if (w.a !== cur) { html += `${cur ? `<i>${cur}</i></p>` : ''}<p>`; cur = w.a; } html += `<span id="w${i}" data-a="jump" data-i="${i}" class="${cls[w.s]}${i === T.p ? ' cur' : ''}">${w.t}</span> `; }); html += `<i>${cur}</i></p>`;
    return `<div class="wrap"><a href="#sura-${s}" class="back">${idx(s)} surasi</a><h1>Tilovatni tekshirish</h1><p class="dim" style="margin:8px 0 16px;max-width:64ch">Boshlashni bosing va ovoz chiqarib o‘qing. To‘g‘ri so‘z yashil, xato yoki tashlab ketilgan so‘z qizil bo‘ladi. Belgi ovozingizdan bir necha soniya keyin yuradi.</p>
    <div class="row" style="margin-bottom:14px"><select id="ts" aria-label="Sura" style="width:auto">${h.IDX().map((x, i) => `<option value="${i + 1}" ${i + 1 === s ? 'selected' : ''}>${i + 1}. ${x[0]}</option>`).join('')}</select><select id="ta" aria-label="Qaysi oyatdan" style="width:auto">${d.a.map((_, i) => `<option value="${i + 1}" ${i + 1 === a ? 'selected' : ''}>${i + 1}-oyatdan</option>`).join('')}</select><button data-a="veil" aria-pressed="${veil}">Yoddan (matn yashirin)</button></div>
    ${h.user() ? '' : '<div class="note" style="margin-bottom:14px"><span class="grow">Tekshirgich uchun hisobingizga kiring. Bu bepul.</span><button class="pri" data-go="sozlama">Kirish</button></div>'}
    <div class="rec ${veil ? 'veil' : ''}" lang="ar" dir="rtl" style="--as:${S().size}px">${html}</div><p class="dim" style="padding:20px 0">So‘zni bossangiz, o‘sha joydan davom etadi. Tekshirgich so‘zlarni tekshiradi: harakat, mad va tajvid xatolarini ushlay olmaydi, ba’zan o‘zi ham adashadi. Ovozingiz matnga aylantirish uchun Cloudflare xizmatiga yuboriladi, HIDAYAH uni saqlamaydi. Kuniga 30 daqiqagacha bepul.</p></div>
    <div class="mic"><button class="pri" id="mb" data-a="rec">${rec ? 'Tugatish' : 'Boshlash'}</button><div class="grow"><b id="ms">${rec ? 'Eshityapman' : 'Tayyor'}</b><div class="lv"><i id="ml"></i></div></div><span class="num" id="mp"></span></div>`;
  };
  const say2 = t => { const e = $('#ms'); if (e) e.textContent = t; };
  function paint(doubt) {
    if (h.view() !== 'tekshir') return;
    T.words.forEach((w, i) => { const c = (doubt?.includes(i) || T.hold?.includes(i) && rec ? 'q' : cls[w.s]) + (i === T.p ? ' cur' : ''), e = $('#w' + i); if (e && e.className !== c) e.className = c; });
    const st = T.stat(), e = $('#w' + Math.min(T.p, T.words.length - 1)); $('#mp').textContent = st.ok + st.bad ? st.pct + '%' : ''; if (rec && e) h.reveal(e.closest('p').offsetHeight > innerHeight * .5 ? e : e.closest('p'));
  }
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const cat = (...a) => { const o = new Float32Array(a.reduce((n, x) => n + x.length, 0) + 4000); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
  const hear = async x => (await api('POST', '/api/listen', { audio: b64(Listen.wav(x)) })).text;
  async function work(r) {
    if (r.busy) return; r.busy = true;
    try {
      while (r.q.length) {
        let x = r.q.shift(); while (r.q.length && x.length + r.q[0].length < 16000 * 14) x = cat(x, r.q.shift());
        const t = T, a = t.step(await hear(cat(x))); if (t !== T) return; paint(t.doubt); say2(a.ok ? 'Eshityapman' : 'Tushunmadim, qayta tinglayapman');
        if (a.again && r.prev && r.prev.length + x.length < 16000 * 28) { const ok = t.second(await hear(cat(r.prev, x))); if (t !== T) return; if (!ok && !a.ok) say2('Joyini topolmadim. So‘zni bosib davom eting'); } else t.doubt = [];
        r.prev = x; paint(); if (t.done) { finish(r); return; }
      }
      if (r.end) finish(r);
    } catch (e) { stopRec(); say2('To‘xtadi'); toast(e.status === 401 ? 'Hisobingizga kiring' : 'Tekshirgich to‘xtadi', e.status ? e.message : 'Internetni tekshiring.', e.status === 401 ? ['Kirish', () => go('sozlama')] : null, true); }
    finally { r.busy = false; }
  }
  function off(r) { r.media?.getTracks().forEach(t => t.stop()); r.ctx?.close().catch(() => {}); r.lock?.release?.().catch(() => {}); if ($('#mb')) $('#mb').textContent = 'Boshlash'; if ($('#ml')) $('#ml').style.width = 0; }
  function stopRec() { if (!rec) return; const r = rec; rec = null; r.q.length = 0; off(r); }
  function finish(r) {
    if (rec === r) { rec = null; off(r); } T.hold = null; paint(); const st = T.stat(), bad = T.words.map((w, i) => [w, i]).filter(([w]) => w.s === 2), s = tk.split('-')[0]; say2(T.done ? 'Sura tugadi' : 'To‘xtadi');
    if (!(st.ok + st.bad) || h.view() !== 'tekshir') return; const by = {}; for (const [w] of bad) (by[w.a] ||= []).push(w.t);
    h.sheet(`<div class="stack"><h2>${bad.length ? 'Natija' : 'Barakalloh, xato topilmadi'}</h2><div class="count" style="font-size:64px;font-weight:700">${st.pct}%</div><p>${st.ok} ta so‘z to‘g‘ri${bad.length ? `, ${st.bad} ta so‘zga e’tibor bering` : ''}.</p>${Object.entries(by).slice(0, 30).map(([a, w]) => `<div class="item"><button class="ic" data-a="say" data-q="${s}:${a}:${a}" aria-label="${a}-oyatni Alafasydan eshitish">${ic('play', 1)}</button><div class="grow"><b class="ar bad2" lang="ar" dir="rtl">${w.join(' ، ')}</b><small>${a}-oyat</small></div></div>`).join('')}<div><button class="pri" data-a="close">Yopish</button></div></div>`);
  }
  A.rec = async () => {
    if (rec) { const r = rec; if (r.end) return; r.end = true; r.cut?.flush(); r.media?.getTracks().forEach(t => t.stop()); $('#mb').textContent = 'Boshlash'; if (r.q.length || r.busy) { say2('Oxirgi so‘zlarni tekshiryapman'); work(r); } else finish(r); return; }
    if (!h.user()) return toast('Hisobingizga kiring', 'Tekshirgich kirgan foydalanuvchilar uchun bepul.', ['Kirish', () => go('sozlama')]);
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) return toast('Mikrofon yo‘q', 'Bu brauzer ovoz yozishni qo‘llamaydi.');
    quiet(); audio.pause(); if (T.done) { T.jump(0); T.pre = 0; paint(); } const r = rec = { q: [], prev: null }; $('#mb').textContent = 'Tugatish'; say2('Mikrofon yoqilyapti');
    try {
      const m = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); if (rec !== r) return m.getTracks().forEach(t => t.stop()); r.media = m;
      r.ctx = new AudioContext(); await r.ctx.audioWorklet.addModule('/rec.js'); await r.ctx.resume(); const n = new AudioWorkletNode(r.ctx, 'rec', { numberOfOutputs: 1 }); r.ctx.createMediaStreamSource(m).connect(n); n.connect(r.ctx.destination);
      r.cut = new Listen.Cutter(x => { r.q.push(x); work(r); }); n.port.onmessage = e => { if (rec !== r || r.end) return; r.cut.feed(e.data); const l = $('#ml'); if (l) l.style.width = Math.min(100, r.cut.level * 700) + '%'; };
      navigator.wakeLock?.request('screen').then(l => { r.lock = l; }).catch(() => {}); say2('Eshityapman, o‘qing');
    } catch (e) { if (rec === r) { rec = null; off(r); } say2('Tayyor'); toast('Mikrofon ochilmadi', e.name === 'NotAllowedError' ? 'Sozlamalardan HIDAYAH uchun mikrofonga ruxsat bering.' : 'Mikrofon ulanganini tekshiring.'); }
  };
  A.jump = b => { const r = rec; if (r) { r.q.length = 0; r.prev = null; } T.jump(+b.dataset.i); paint(); }; A.veil = () => { veil = !veil; $('.rec').classList.toggle('veil', veil); $('[data-a=veil]').setAttribute('aria-pressed', veil); };
  document.addEventListener('change', e => { const t = e.target; if (t.id === 'ts') go('tekshir-' + t.value); if (t.id === 'ta') go(`tekshir-${$('#ts').value}-${t.value}`); if (t.id === 'sahar' || t.id === 'shift') { setS({ [t.id]: +t.value }); render(true); } if (t.id === 'ovoz') { setS({ ovoz: +t.value }); fetch(`/azan/${t.value}.mp3`).catch(() => {}); } if (t.id === 'baland') { setS({ baland: t.value / 100 }); az.volume = Math.max(.05, t.value / 100); } });

  return { V, A, azan, quiet, busy: () => !!rec || !voice.paused, leave(v) { if (v !== 'tekshir') { stopRec(); } if (v !== 'ismlar') chain = false; quiet(); }, tick() { const c = $('#rc'); if (c) { const x = rz(); c.textContent = long(x); } }, rz };
}
