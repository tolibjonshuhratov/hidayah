const test = require('node:test'), A = require('node:assert'), L = require('../public/listen.js'), C = require('../public/core.js');
const sura = (n, f = 1) => require(`../public/data/${n}.json`).a.map((x, i) => [i + 1, x]).slice(f - 1);
const run = (t, ...h) => { for (const x of h) t.add(x); return t.words.map(w => w.s).join(''); };
test('to‘g‘ri tilovat yashil', () => {
  A.equal(run(new L.Track(sura(112), 112), 'أعوذ بالله من الشيطان الرجيم بسم الله الرحمن الرحيم', 'قل هو الله أحد الله الصمد', 'لم يلد ولم يولد ولم يكن له كفوا أحد'), '1'.repeat(15));
  A.equal(run(new L.Track(sura(1), 1), 'أعوذ بالله من الشيطان الرجيم', 'بسم الله الرحمن الرحيم الحمد لله رب العالمين', 'الرحمن الرحيم مالك يوم الدين').slice(0, 13), '1'.repeat(13));
  A.equal(run(new L.Track(sura(2), 2), 'بسم الله الرحمن الرحيم ألف لام ميم', 'ذلك الكتاب لا ريب فيه هدى للمتقين').slice(0, 8), '1'.repeat(8));
});
test('xato va tashlab ketilgan so‘z qizil', () => {
  A.equal(run(new L.Track(sura(112), 112), 'قل هو الله أحد الله الكريم لم يلد ولم يولد')[5], '2');
  A.match(run(new L.Track(sura(112), 112), 'قل هو الله أحد', 'لم يلد ولم يولد ولم يكن له كفوا أحد'), /^1111221+$/);
});
test('begona gap belgini surmaydi', () => { const t = new L.Track(sura(36), 36); A.equal(t.add('اشتركوا في القناة'), false); A.equal(t.add('هذا كلام عادي عن الطقس اليوم'), false); A.equal(t.p, 0); });
test('ikkinchi tinglash yolg‘on qizilni oladi', () => {
  const t = new L.Track(sura(93), 93); t.step('بسم الله الرحمن الرحيم والضحى والليل إذا سجى'); A.ok(t.step('ما ودعك ربك وما غفر وللآخرة خير').again);
  t.second('والضحى والليل إذا سجى ما ودعك ربك وما قلى وللآخرة خير'); A.ok(t.words.slice(0, t.p).every(w => w.s === 1));
});
test('Ramazon 1448 va eslatmalar', () => {
  A.deepEqual(C.ramazon('2026-12-29'), { start: '2027-02-08', len: 29, n: 0, y: 1448 }); A.equal(C.roza('2027-02-08'), 1); A.equal(C.roza('2027-02-08', 1), 0);
  const e = C.events([], '2027-02-10', C.settings({ azan: { asr: true } })); A.ok(e.some(x => x.tag.endsWith('sahar'))); A.ok(e.some(x => x.title === 'Iftor vaqti kirdi')); A.deepEqual(e.filter(x => x.azan).map(x => x.azan), ['asr']);
  A.ok(!C.events([], '2027-02-10', C.settings({ roza: false })).some(x => /ahar|Iftor/.test(x.title)));
});
test('oyat vaqtlari va duolar bazasi butun', () => {
  const v = require('../public/data/vaqt.json'), z = require('../public/data/zikr.json'); A.equal(v.length, 114);
  v.forEach((t, i) => { A.equal(t.length, sura(i + 1).length + 1); t.forEach((x, j) => A.ok(!j || x >= t[j - 1])); }); for (const k in z) for (const x of z[k].i) A.ok(x.n && (x.q || x.a && x.m)); A.equal(require('../public/data/ismlar.json').length, 99);
});
