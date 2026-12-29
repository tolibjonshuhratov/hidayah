/* Tilovat tekshirgich: ovozni jimlikda bo'laklaydi (Cutter) va tanilgan matnni mushaf so'zlariga moslaydi (Track). */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Listen = make(); })(typeof self !== 'undefined' ? self : this, function () {
  const RATE = 16000, MAP = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', '\u0670': 'ا', 'ی': 'ي', 'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه', 'ک': 'ك' };
  const norm = s => [...String(s)].map(c => MAP[c] || c).filter(c => c >= 'ا' && c <= 'ي').join('').replace(/ا+/g, 'ا');
  /* Mushaf imlosi bilan oddiy imlo faqat shu harflarda farq qiladi, shuning uchun ular yengil hisoblanadi. */
  const w = c => 'اويهت'.includes(c) ? c === 'ا' ? .2 : .5 : 1;
  const sub = (a, b) => a === b ? 0 : 'هت'.includes(a) && 'هت'.includes(b) || 'اوي'.includes(a) && 'اوي'.includes(b) ? .3 : Math.max(w(a), w(b));
  const PRE = 'اعوذ بالله من الشيطان الرجيم بسم الله الرحمن الرحيم'.split(' ').map(norm);
  /* Model jimlikda ba'zan video yozuvlaridagi shu gaplarni to'qiydi. */
  const JUNK = /اشترك|للقناة|القناة|ترجمة نانسي|نانسي قنقر|شكرا (لكم|على)|ورحمة الله وبركاته/;
  const LIMIT = .3, BACK = 45;

  class Track {
    /* ayahs: [[raqam, matn], ...]; words: {t, a, s} s: 0 kutilmoqda, 1 to'g'ri, 2 xato */
    constructor(ayahs, sura) {
      this.words = []; this.ch = []; this.p = 0; this.pre = 0; this.sura = sura;
      for (const [a, t] of ayahs) for (const x of t.split(/\s+/)) {
        const n = norm(x), i = this.words.length; if (!n) continue;
        this.words.push({ t: x, a, s: 0, at: this.ch.length, n, free: a <= 2 && /ۤ/.test(x) && n.length <= 5 && !/[\u064B-\u0652\u06E1]/.test(x) });
        for (const c of n) this.ch.push([c, i]);
      }
    }
    jump(i) { this.p = i; this.pre = PRE.length; this.part = this.last = this.hold = null; for (let k = i; k < this.words.length; k++) this.words[k].s = 0; }
    strip(ws) {
      while (ws.length && this.pre < PRE.length) {
        const h = ws[0], k = h === PRE[0] ? 0 : h === PRE[5] && this.sura !== 1 ? 5 : h === PRE[this.pre] && this.pre && !(this.sura === 1 && this.pre >= 5) ? this.pre : -1;
        if (k < 0) break; ws.shift(); this.pre = k + 1;
      }
      return ws;
    }
    /* Tanilgan bo'lakni qo'shadi. true: joyi topildi. */
    add(text) {
      if (JUNK.test(text) && String(text).split(/\s+/).length < 6) return false;
      let ws = String(text).split(/\s+/).map(norm).filter(Boolean); if (this.p === 0) { ws = this.strip(ws); if (!ws.length) return true; }
      const H = ws.join(''), W = this.words; if (!H || this.p >= W.length) return false;
      const at = W[this.p].at, lo = Math.max(0, at - BACK), hi = Math.min(this.ch.length, at + Math.ceil(H.length * 1.4) + 110), m = H.length, n = hi - lo, N = n + 1;
      const D = new Float32Array((m + 1) * N), B = new Uint8Array((m + 1) * N), free = j => { const d = lo + j - at; return d > 0 ? -Math.min(d * .22, 14) : d * .1; };
      let best = 0, bi = 0, bj = 0;
      for (let j = 0; j <= n; j++) D[j] = free(j);
      for (let i = 1; i <= m; i++) {
        D[i * N] = free(0);
        for (let j = 1; j <= n; j++) {
          const c = this.ch[lo + j - 1][0], h = H[i - 1], k = i * N + j, s = sub(h, c); let v = free(j), b = 0, x;
          if ((x = D[k - N - 1] + (s ? s < .5 ? .6 : -1.2 * s : 1.6)) > v) { v = x; b = 1; }
          if ((x = D[k - N] - w(h)) > v) { v = x; b = 2; }
          if ((x = D[k - 1] - w(c)) > v) { v = x; b = 3; }
          D[k] = v; B[k] = b; if (v > best) { best = v; bi = i; bj = j; }
        }
      }
      if (best < Math.max(2.5, m * .6)) return false;
      const err = new Map(), hit = new Map(), end = this.ch[lo + bj - 1][1], bump = (M, k, v) => M.set(k, (M.get(k) || 0) + v); let i = bi, j = bj;
      while (i > 0 && j >= 0 && B[i * N + j]) {
        const b = B[i * N + j], q = this.ch[lo + Math.max(j, 1) - 1][1];
        if (b === 1) { const s = sub(H[i - 1], this.ch[lo + j - 1][0]); if (s) bump(err, q, s); if (s < .5) bump(hit, lo + j - 1, 1); i--; j--; }
        else if (b === 2) { bump(err, q, w(H[i - 1])); i--; } else { bump(err, q, w(this.ch[lo + j - 1][0])); j--; }
      }
      const start = this.ch[lo + j][1], sAt = lo + j; if (start > this.p + 2 && best < 9) return false;
      const old = this.part, cut = lo + bj < W[end].at + W[end].n.length || (bi < m && end === start);
      for (let q = Math.max(this.p, Math.min(start, end)); q <= end; q++) {
        const x = W[q]; let e = err.get(q) || 0;
        if (q === start && sAt > x.at) { let miss = 0; for (let c = x.at; c < sAt; c++) if (!(old && old.has(c))) miss += w(this.ch[c][0]); e += miss; }
        if (q === end) { const to = x.at + x.n.length; let miss = 0; for (let c = lo + bj; c < to; c++) miss += w(this.ch[c][0]); if (miss && bi >= m - 1 && miss / x.n.length > LIMIT) { this.skip(start); this.p = q; this.part = hit; return true; } e += miss; }
        x.e = e / x.n.length; if (x.s !== 2) x.s = x.free || x.e <= LIMIT ? 1 : 2;
      }
      this.skip(start); if (end + 1 > this.p) this.p = end + 1; this.part = cut ? hit : null; return true;
    }
    snap() { return { p: this.p, pre: this.pre, part: this.part, s: this.words.map(x => x.s) }; }
    load(o) { this.p = o.p; this.pre = o.pre; this.part = o.part; this.words.forEach((x, i) => { x.s = o.s[i]; }); }
    /* Bitta bo'lak. Natija: shubhali so'zlar bo'lsa yoki joyi topilmasa again=true, ya'ni oldingi bo'lak bilan birga qayta tinglash kerak. */
    step(text) {
      this.back = this.last || this.snap(); this.last = this.snap(); const was = this.last.s, ok = this.add(text);
  this.doubt = this.words.map((x, i) => x.s === 2 && (was[i] !== 2 || this.hold?.includes(i)) ? i : -1).filter(i => i >= 0); this.hold = null; return { ok, again: !ok || this.doubt.length > 0 };
    }
    /* Ikkinchi tinglash: so'z ikki martadan birida to'g'ri eshitilgan bo'lsa, to'g'ri hisoblanadi. */
    second(text) {
      const now = this.snap(); this.load(this.back); const ok = this.add(text), two = this.snap(); this.load(now);
      if (ok) { for (const i of this.doubt) if (two.s[i] === 1) this.words[i].s = 1; if (two.p > now.p) { for (let i = now.p; i < two.p; i++) this.words[i].s = two.s[i]; this.p = two.p; this.part = two.part; } }
      /* Bo'lak chetidagi so'z chala eshitilgan bo'lishi mumkin: keyingi bo'lak bilan yana bir tekshiriladi. */
      this.hold = this.doubt.filter(i => this.words[i].s === 2 && i >= this.p - 2); this.doubt = []; return ok;
    }
    skip(to) { for (let q = this.p; q < to; q++) if (!this.words[q].s) this.words[q].s = this.words[q].free ? 1 : 2; }
    get done() { return this.p >= this.words.length; }
    stat() { const g = this.words.filter(x => x.s === 1).length, r = this.words.filter(x => x.s === 2).length; return { ok: g, bad: r, pct: g + r ? Math.round(g / (g + r) * 100) : 0 }; }
  }

  /* 16 kHz ovozni gapdagi tabiiy jimlikda kesadi. */
  class Cutter {
    constructor(send) { this.send = send; this.buf = []; this.lv = []; this.rest = []; this.floor = .004; this.level = 0; }
    feed(x) {
      this.rest.push(...x); const F = 480;
      while (this.rest.length >= F) {
        const f = this.rest.splice(0, F); let e = 0; for (const v of f) e += v * v; e = Math.sqrt(e / F); this.level = e;
        this.floor = e < this.floor ? this.floor * .9 + e * .1 : Math.min(.03, this.floor * 1.0015 + 1e-6);
        const on = e > Math.max(.006, this.floor * 2.6); if (!this.buf.length && !on) { this.head = f; continue; }
        if (!this.buf.length && this.head) { this.buf.push(this.head); this.lv.push(0); }
        this.buf.push(f); this.lv.push(on ? e : 0); const n = this.buf.length; let q = 0; while (q < n && !this.lv[n - 1 - q]) q++;
        if (q >= 9 && n >= 85 || q >= 30) this.cut(n); else if (n >= 300) { let b = n - 1; for (let i = n - 80; i < n; i++) if (this.lv[i] < this.lv[b]) b = i; this.cut(b); }
      }
    }
    cut(n) { const s = this.buf.splice(0, n), v = this.lv.splice(0, n).filter(Boolean).length; if (v < 10) return; const o = new Float32Array(s.length * 480); s.forEach((f, i) => o.set(f, i * 480)); this.send(o); }
    flush() { if (this.buf.length) this.cut(this.buf.length); }
  }
  function wav(x) {
    const d = new DataView(new ArrayBuffer(44 + x.length * 2)), s = (o, t) => { for (let i = 0; i < 4; i++) d.setUint8(o + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVE'); s(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, RATE, true); d.setUint32(28, RATE * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, x.length * 2, true);
    x.forEach((v, i) => d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true)); return new Uint8Array(d.buffer);
  }
  return { norm, Track, Cutter, wav, RATE };
});
