import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';

const file = path => new URL('../public/' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const hasContent = existsSync(file('js/bn-content.js'));
const scripts = ['adhan.umd.min', 'geo', 'quran', 'duas', ...(hasContent ? ['bn-content'] : []), 'i18n', 'audio', 'guide-content', 'guide', 'bd', 'times', 'tools', 'reminders'];
const app = read('app.js');
const context = vm.createContext({ navigator: { userAgent: '', languages: ['en', 'bn-BD'] } });
const run = code => vm.runInContext(code, context);
run('var self = globalThis, top = self;\n' + scripts.map(name => read(`js/${name}.js`)).join('\n;'));
run(`let S = { lang: 'bn', place: { cc: 'BD', tz: 'Asia/Dhaka', la: 23.8103, lo: 90.4125 }, shift: 0,
  remind: { prayers: true, sahariMin: 90, iftarMin: 15 } };`);
run(app.slice(app.indexOf('const PRAYERS'), app.indexOf('const PAGES')));
const BN = run('BN');

test('every UI and reminder key is translated and placeholders are preserved', () => {
  const keys = new Set();
  for (const path of ['app.js', 'sw.js', 'js/i18n.js', 'js/audio.js', 'js/times.js', 'js/tools.js', 'js/reminders.js', 'js/guide.js', 'js/guide-content.js']) {
    const source = read(path);
    for (const [, , key] of source.matchAll(/\bT\(\s*(['"])(.*?)\1\s*\)/g)) keys.add(key);
    for (const [, template] of source.matchAll(/\bT`([^`]*)`/g)) {
      let i = 0;
      // Expressions can contain a date formatting options object.
      const key = template.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, () => '{' + i++ + '}').replaceAll('\\n', '\n');
      keys.add(key);
    }
  }
  // The app also passes labels from data tables to T at render time.
  for (const key of run(`[
    ...GUIDE_QUESTIONS.flatMap(q => [q.question, q.answer]), ...Object.values(GUIDE_SOURCES).map(s => s[0]),
    ...PRAYERS.flatMap(p => p.slice(1)), ...Object.values(MARKS), ...Object.values(FAST),
    ...Object.values(METHODS).map(m => m[0]), ...DUAS.map(d => d.s),
    ...SURAHS.flatMap(s => [s.note, ...(!s.n ? [s.name, s.en] : [])]).filter(Boolean),
    ...Array.from({ length: 8 }, (_, i) => compassWord(i * 45)), ZIKR_NOTE, ZAKAT_NOTE
  ]`)) keys.add(key);
  for (const [, label] of app.matchAll(/\['\w+', '([A-Z][^']*)'\]/g)) keys.add(label);
  for (const label of ['n/a', 'Saved', 'Short surahs', 'gold', 'silver', 'once', 'twice', 'three times', 'N', 'S', 'E', 'W']) keys.add(label);

  for (const key of keys) assert.ok(Object.hasOwn(BN, key) && BN[key].trim(), 'Missing translation for ' + key);
  const placeholders = s => (s.match(/\{\d+\}/g) || []).sort();
  for (const [key, value] of Object.entries(BN)) {
    assert.deepEqual(placeholders(value), placeholders(key), key);
    assert.ok(keys.has(key), 'Uncovered dictionary entry ' + key);
  }
});

test('Bangla copy has Bengali digits and only the switch to English uses Latin letters', () => {
  for (const [key, value] of Object.entries(BN)) {
    if (key === 'বাংলা') assert.equal(value, 'English');
    else assert.doesNotMatch(value.replace(/<\/?b>|\{\d+\}/g, ''), /[\p{Script=Latin}0-9]/u, key);
  }
});

test('dates, 12/24-hour clocks, numbers, durations and reordered templates', () => {
  assert.equal(run('firstLanguage()'), 'bn');
  assert.equal(run("digits('0123456789')"), '০১২৩৪৫৬৭৮৯');
  assert.equal(run("asciiDigits('১২৩.৪৫')"), '123.45');
  assert.equal(run('left(134 * 60000)'), '২ ঘণ্টা ১৪ মিনিট');
  assert.equal(run("fmtDate('2027-02-09', { year: 'numeric' })"), '২০২৭');
  assert.equal(run("countryName('BD')"), 'বাংলাদেশ');
  assert.equal(run('T`${2} of ${14} pages`'), '১৪ পাতার মধ্যে ২ পাতা');
  assert.equal(run("formatClock(Date.parse('2027-02-08T23:18Z'), S)"), 'ভোর ৫:১৮');
  assert.equal(run("formatClock(Date.parse('2027-02-09T11:52Z'), S)"), 'সন্ধ্যা ৫:৫২');
  assert.equal(run("formatClock(Date.parse('2027-02-09T11:52Z'), {...S, h24: true})"), '১৭:৫২');
  assert.equal(run("formatClock(Date.parse('2027-02-09T11:52Z'), {...S, lang: 'en'})"), '5:52 pm');
  assert.equal(run("translate('en', ['Sahari ends at ', ''], '5:18 am')"), 'Sahari ends at 5:18 am');
});

test('both schedules fit push limits and calendar titles use the selected language', () => {
  for (const lang of ['en', 'bn']) {
    const [items, calendar] = run(`(() => {
      const s = { ...S, lang: '${lang}' }, clock = ts => formatClock(ts, s);
      return [buildReminders(s, clock, 0), buildCalendar(s, clock)];
    })()`);
    assert.equal(items.length, 280);
    for (const { title, body } of items) {
      assert.ok(title.length > 0 && title.length <= 80, title);
      assert.ok(body.length > 0 && body.length <= 200, body);
      if (lang === 'bn') assert.doesNotMatch(title + body, /[a-z0-9]/i);
    }
    assert.ok(calendar.includes(lang === 'bn' ? 'SUMMARY:ইফতার সন্ধ্যা ৫:৫২' : 'SUMMARY:Iftar 5:52 pm'));
    assert.ok(calendar.includes('DTSTART:20270209T115200Z'));
  }
});

test('legacy backups keep the chosen language and newer backups validate it', () => {
  const { blank, readBackup } = run(`(() => {
    const inFrame = false;
    ${app.slice(app.indexOf('const blank ='), app.indexOf('S = blank();'))}
    ${app.slice(app.indexOf('const fill ='), app.indexOf('const load ='))}
    ${app.slice(app.indexOf('function readBackup'), app.indexOf('const currentCity'))}
    return { blank, readBackup };
  })()`);
  const data = { ...blank(), place: { ...run('S.place'), n: 'Dhaka' }, stop: { n: 1, v: 1, name: 'Al-Fatihah' } };
  assert.equal(readBackup(JSON.stringify({ ...data, reciter: 'alafasy' })).reciter, 'alafasy');
  for (const reciter of [null, '__proto__', ['minshawi'], 'unknown']) assert.throws(() => readBackup(JSON.stringify({ ...data, reciter })), /Invalid backup/);
  delete data.reciter;
  assert.equal(readBackup(JSON.stringify(data)).reciter, 'minshawi');
  assert.equal(data.theme, 'dark');
  assert.equal(readBackup(JSON.stringify({ ...data, theme: 'light' })).theme, 'light');
  assert.throws(() => readBackup(JSON.stringify({ ...data, theme: 'auto' })), /Invalid backup/);
  delete data.theme;
  delete data.lang;
  const restore = lang => readBackup(JSON.stringify({ ...data, lang }));
  assert.equal(restore().lang, 'bn');
  for (const lang of ['en', 'bn']) {
    const result = restore(lang);
    assert.equal(result.lang, lang);
    assert.equal(result.place.n, 'Dhaka');
    assert.equal(result.stop.name, 'Al-Fatihah');
  }
  for (const lang of [null, 'bn-BD', 'fr', true, {}]) assert.throws(() => restore(lang), /Invalid backup/);
});

test('the worker translates the fixed server test alert and preserves scheduled messages', async () => {
  const listeners = {};
  let shown;
  vm.runInNewContext(read('js/i18n.js') + '\n' + read('sw.js'), {
    importScripts() {},
    caches: { match: async () => ({ text: async () => 'bn' }) },
    self: { addEventListener: (type, cb) => listeners[type] = cb, registration: {
      showNotification: (title, { body }) => { shown = { title, body }; }
    } }
  });
  const push = message => listeners.push({ data: { json: () => message }, waitUntil: promise => promise });
  await push({ tag: 'test', title: 'Reminders are working' });
  assert.equal(shown.title, BN['Reminders are working']);
  assert.equal(shown.body, BN['You will hear from us before sahari and iftar.']);
  await push({ tag: 'iftar', title: 'It is iftar time', body: 'Test body' });
  assert.deepEqual(shown, { title: 'It is iftar time', body: 'Test body' });
});
