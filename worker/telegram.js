/* @namoz_vaqti kanalining ochiq veb-sahifasidan namoz vaqtlarini o'qiydi. */
const { PR, mins, addDays, CITIES } = require('../public/core.js');
const URL_ = 'https://t.me/s/namoz_vaqti';
const WORDS = {
  bomdod: /bomdod|бомдод|tong|тонг|saharlik|саҳарлик/i, quyosh: /quyosh|қуёш|куёш/i,
  peshin: /peshin|пешин/i, asr: /(^|[^a-zа-я])(asr|аср)/i, shom: /shom|шом|iftor|ифтор/i, xufton: /xufton|hufton|хуфтон/i
};
const MONTHS = ['yanvar|январ', 'fevral|феврал', 'mart|март', 'aprel|апрел', 'may|май', 'iyun|июн', 'iyul|июл', 'avgust|август', 'sentabr|sentyabr|сентябр', 'oktabr|oktyabr|октябр', 'noyabr|ноябр', 'dekabr|декабр'];
const CYR = { toshkent: 'тошкент', andijon: 'андижон', buxoro: 'бухоро', fargona: 'фарғона', guliston: 'гулистон', jizzax: 'жиззах', namangan: 'наманган', navoiy: 'навоий', nukus: 'нукус', qarshi: 'қарши', qoqon: 'қўқон', samarqand: 'самарқанд', termiz: 'термиз', urganch: 'урганч', xiva: 'хива' };
const norm = s => s.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'");

function text(html) {
  return html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
function posts(html) {
  return html.split('tgme_widget_message_wrap').slice(1).map(b => {
    const m = b.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/), d = b.match(/<time[^>]*datetime="([^"]+)"/);
    return m && d ? { text: text(m[1]), at: new Date(d[1]) } : null;
  }).filter(Boolean);
}
function dateOf(s, at) {
  const local = new Date(at.getTime() + 5 * 36e5), base = local.toISOString().slice(0, 10);
  let d, m, y;
  let r = s.match(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/);
  if (r) [, d, m, y] = r.map(Number);
  else {
    const i = MONTHS.findIndex(x => (r = s.match(new RegExp(`(\\d{1,2})\\s*[-–]?\\s*(?:${x})`, 'i'))));
    if (i < 0) return base;
    d = +r[1]; m = i + 1; y = local.getUTCFullYear();
    if (m === 1 && local.getUTCMonth() === 11) y++;
  }
  const out = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return out >= addDays(base, -1) && out <= addDays(base, 40) ? out : base;
}
/* Bitta matndan oltita vaqt. Tartib buzilgan yoki biri yetishmasa, null: xato vaqtdan ko'ra hisob yaxshi. */
function parseTimes(s) {
  const out = {}, lines = s.split('\n');
  for (const k of PR) {
    for (let i = 0; i < lines.length && !out[k]; i++) {
      const at = lines[i].search(WORDS[k]);
      if (at < 0) continue;
      // kanalda "06:22 BOMDOD"; "Bomdod 06:22" va vaqti keyingi qatorda bo'lgan ko'rinish ham o'qiladi
      const T = /(?<!\d)([01]?\d|2[0-3])\s*[:.]\s*([0-5]\d)(?!\d)/, r = lines[i].slice(at).match(T) || lines[i].slice(0, at).match(T) || (lines[i + 1] || '').match(T);
      if (r) out[k] = r[1].padStart(2, '0') + ':' + r[2];
    }
    if (!out[k]) return null;
  }
  for (let i = 1; i < PR.length; i++) if (mins(out[PR[i]]) <= mins(out[PR[i - 1]])) return null;
  return out;
}
function cityOf(s) {
  const n = norm(s);
  const hits = Object.keys(CITIES).filter(k => n.includes(norm(CITIES[k][0])) || n.includes(CYR[k]));
  return hits.length === 1 ? hits[0] : hits.length === 0 || hits.includes('toshkent') ? 'toshkent' : null;
}
function parsePage(html) {
  const out = {};
  for (const p of posts(html)) {
    const t = parseTimes(p.text), c = t && cityOf(p.text);
    if (c) (out[dateOf(p.text, p.at)] ||= {})[c] = t;
  }
  return out;
}
async function fetchTimes() {
  const r = await fetch(URL_, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; HidayahBot/1.0)' } });
  if (!r.ok) throw new Error('Telegram HTTP ' + r.status);
  return parsePage(await r.text());
}
module.exports = { parseTimes, parsePage, dateOf, fetchTimes };
