const test = require('node:test'), assert = require('node:assert'), os = require('node:os'), fs = require('node:fs'), path = require('node:path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'hid-'));
const webpush = require('web-push'), sent = []; webpush.sendNotification = async (s, b) => { sent.push(JSON.parse(b)); };
const C = require('../public/core.js'), { db, tick } = require('../server.js');
test('namoz va ish vaqtida push ketadi, takrorlanmaydi', async () => {
  const d = C.addDays(C.wall(new Date(), 'Asia/Tashkent').ymd, 1), t = C.times(C.settings({}), d).t, at = m => Math.floor((Date.parse(d + 'T00:00:00+05:00') / 6e4)) + m;
  const st = { 'task:a': { v: { id: 'a', title: 'Kitob', date: d, time: '09:00', dur: 30, repeat: 'none', remind: 10 }, t: 1 } };
  db.prepare('INSERT INTO subs VALUES(?,?,?,?)').run('e', '{}', null, JSON.stringify(st));
  for (const m of [t.bomdod - 10, t.bomdod, t.bomdod, 530, 531, t.shom]) await tick(at(m));
  assert.deepEqual(sent.map(x => x.title), ['Bomdodga 10 daqiqa qoldi', 'Bomdod vaqti kirdi', 'Kitob', 'Shom vaqti kirdi']);
});
