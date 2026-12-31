import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';

const file = path => new URL('../public/' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const hasContent = existsSync(file('js/bn-content.js'));
const languages = ['ur', 'ar', 'id', 'tr'];
const dictionaries = languages.map(lang => 'lang/' + lang);
const scripts = ['adhan.umd.min', 'geo', 'quran', 'duas', ...(hasContent ? ['bn-content'] : []), 'i18n', ...dictionaries, 'audio', 'guide-content', 'guide', 'quran-text', 'verses', 'legal', 'bd', 'times', 'tools', 'reminders', 'cards', 'native', 'account', 'howto'];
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
  for (const path of ['app.js', 'sw.js', 'js/i18n.js', 'js/audio.js', 'js/quran-text.js', 'js/legal.js', 'js/times.js', 'js/tools.js', 'js/reminders.js', 'js/guide.js', 'js/guide-content.js', ...dictionaries.map(name => 'js/' + name + '.js'), 'js/cards.js', 'js/native.js', 'js/howto.js']) {
    const source = read(path);
    for (const [, , key] of source.matchAll(/\bT\(\s*(['"])(.*?)\1\s*\)/g)) keys.add(key);
    for (const [, template] of source.matchAll(/\bT`([^`]*)`/g)) {
      let i = 0;
      // Expressions can contain a date formatting options object.
      const key = template.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, () => '{' + i++ + '}').replaceAll('\\n', '\n');
      keys.add(key);
    }
  }
  for (const path of ['privacy.html', 'terms.html', 'notices.html']) {
    for (const [, key] of read(path).matchAll(/ data-t>([^<]+)</g)) keys.add(key);
  }
  // The app also passes labels from data tables to T at render time.
  for (const key of run(`[
    ...GUIDE_QUESTIONS.flatMap(q => [q.question, q.answer]), ...Object.values(GUIDE_SOURCES).map(s => s[0]),
    ...PRAYERS.flatMap(p => p.slice(1)), ...Object.values(MARKS), ...Object.values(FAST),
    ...Object.values(METHODS).map(m => m[0]), ...DUAS.map(d => d.s),
    ...SURAHS.flatMap(s => [s.note, ...(!s.n ? [s.name, s.en] : [])]).filter(Boolean),
    ...Array.from({ length: 8 }, (_, i) => compassWord(i * 45)), ZIKR_NOTE, ZAKAT_NOTE, ...VERSES.map(x => x.theme), ...HOW_WORDS
  ]`)) keys.add(key);
  for (const [, label] of app.matchAll(/\['\w+', '([A-Z][^']*)'\]/g)) keys.add(label);
  for (const label of ['n/a', 'Saved', 'Short surahs', 'gold', 'silver', 'once', 'twice', 'three times', 'N', 'S', 'E', 'W']) keys.add(label);

  const placeholders = s => (s.match(/\{\d+\}/g) || []).sort();
  const missing = {}, inApp = read('app.js') + read('js/quran-text.js');
  const legal = new Set([...read('js/legal.js').matchAll(/^  "([^"]+)": /gm)].map(m => m[1]).filter(key => !['"', "'"].some(q => inApp.includes(q + key + q))));
  for (const lang of ['bn', ...languages]) {
    const strings = run(`language('${lang}').strings`);
    // The legal pages exist in English and Bangla only.
    const absent = [...keys].filter(key => (!Object.hasOwn(strings, key) || !strings[key].trim()) && (lang === 'bn' || !legal.has(key)));
    if (absent.length) missing[lang] = absent;
    for (const [key, value] of Object.entries(strings)) {
      assert.deepEqual(placeholders(value), placeholders(key), lang + ': ' + key);
      assert.ok(keys.has(key), lang + ' uncovered dictionary entry ' + key);
    }
  }
  assert.deepEqual(missing, {}, 'Missing keys per language: ' + JSON.stringify(missing));
});

test('Bangla copy uses Bengali digits and letters', () => {
  for (const [key, value] of Object.entries(BN)) {
    assert.doesNotMatch(value.replace(/<\/?b>|\{\d+\}/g, ''), /[\p{Script=Latin}0-9]/u, key);
  }
});

test('dates, 12/24-hour clocks, numbers, durations and reordered templates', () => {
  assert.equal(run('firstLanguage()'), 'bn');
  assert.equal(run("digits('0123456789')"), '০১২৩৪৫৬৭৮৯');
  assert.equal(run("asciiDigits('১২৩.৪৫')"), '123.45');
  assert.equal(run('left(134 * 60000)'), '২ ঘণ্টা ১৪ মিনিট');
  assert.equal(run("fmtDate('2027-02-09', { year: 'numeric' })"), '২০২৭');
  // Some iPhones write Bangla dates with 0-9 unless the locale names its digits.
  assert.equal(run("Object.values(LANGUAGES).every(l => !l.numerals || l.locale.includes('-u-nu-'))"), true);
  assert.equal(run("countryName('BD')"), 'বাংলাদেশ');
  assert.equal(run('T`${2} of ${14} pages`'), '১৪ পাতার মধ্যে ২ পাতা');
  assert.equal(run("formatClock(Date.parse('2027-02-08T23:18Z'), S)"), 'ভোর ৫:১৮');
  assert.equal(run("formatClock(Date.parse('2027-02-09T11:52Z'), S)"), 'সন্ধ্যা ৫:৫২');
  assert.equal(run("formatClock(Date.parse('2027-02-09T11:52Z'), {...S, h24: true})"), '১৭:৫২');
  assert.equal(run("formatClock(Date.parse('2027-02-09T11:52Z'), {...S, lang: 'en'})"), '5:52 pm');
  assert.equal(run("translate('en', ['Sehri ends at ', ''], '5:18 am')"), 'Sehri ends at 5:18 am');
});

test('all schedules fit push limits and calendar titles use the selected language', () => {
  for (const lang of ['en', 'bn', ...languages]) {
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
    assert.ok(calendar.includes('SUMMARY:' + run(`translate('${lang}', ['Iftar ', ''], formatClock(Date.parse('2027-02-09T11:52Z'), {...S, lang: '${lang}'}))`)));
    if (['ar', 'ur'].includes(lang)) for (const item of items) assert.doesNotMatch(item.title + item.body, /[a-z0-9]/i);
    if (['bn', 'en'].includes(lang)) assert.ok(calendar.includes(lang === 'bn' ? 'SUMMARY:ইফতার সন্ধ্যা ৫:৫২' : 'SUMMARY:Iftar 5:52 pm'));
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
  for (const lang of ['en', 'bn', ...languages]) {
    const result = restore(lang);
    assert.equal(result.lang, lang);
    assert.equal(result.place.n, 'Dhaka');
    assert.equal(result.stop.name, 'Al-Fatihah');
  }
  for (const lang of [null, 'bn-BD', 'fr', true, {}]) assert.throws(() => restore(lang), /Invalid backup/);
});

test('the worker translates the fixed server test alert and preserves scheduled messages', async () => {
  const listeners = {};
  let shown, lang;
  vm.runInNewContext(['i18n', ...dictionaries].map(name => read('js/' + name + '.js')).join('\n') + '\n' + read('sw.js'), {
    importScripts() {},
    caches: { match: async () => ({ text: async () => lang }) },
    self: { addEventListener: (type, cb) => listeners[type] = cb, registration: {
      showNotification: (title, { body }) => { shown = { title, body }; }
    } }
  });
  const push = message => listeners.push({ data: { json: () => message }, waitUntil: promise => promise });
  for (lang of ['bn', ...languages]) {
    await push({ tag: 'test', title: 'Reminders are working' });
    assert.equal(shown.title, run(`translate('${lang}', 'Reminders are working')`));
    assert.equal(shown.body, run(`translate('${lang}', 'You will hear from us before sehri and iftar.')`));
  }
  await push({ tag: 'iftar', title: 'It is iftar time', body: 'Test body' });
  assert.deepEqual(shown, { title: 'It is iftar time', body: 'Test body' });
});

test('phone preferences, English fallback, local dates and digit input', () => {
  const original = context.navigator.languages;
  try {
    for (const lang of languages) {
      context.navigator.languages = ['fr-FR', lang.toUpperCase() + '-XX', 'en'];
      assert.equal(run('firstLanguage()'), lang);
      assert.equal(run(`translate('${lang}', ['Unknown ', ' key'], 17)`), 'Unknown 17 key');
      const localized = run(`digits(123, '${lang}')`);
      assert.equal(run(`asciiDigits('${localized}')`), '123');
      const use = code => run(`(() => { const prev = S; S = {...S, lang: '${lang}'}; try { return ${code}; } finally { S = prev; } })()`);
      assert.equal(use("fmtDate('2027-02-09', {year:'numeric'})"), use('digits(2027)'));
      assert.equal(use("countryName('TR')"), new Intl.DisplayNames(lang, { type: 'region' }).of('TR'));
      assert.notEqual(use("cityName('Makkah (Mecca)', 'SA')"), 'Makkah (Mecca)');
      assert.equal(use('!!language().rtl'), ['ur', 'ar'].includes(lang));
      assert.match(use("formatClock(Date.parse('2027-02-09T11:52Z'), {...S,h24:true})"), new RegExp(use("digits('17')") + '[:.]' + use("digits('52')")));
    }
  } finally { context.navigator.languages = original; }
});

test('each new language has 114 surahs, 14 duas, 3 tasbih phrases and valid source numbers', () => {
  for (const lang of languages) {
    const { surahs, duas, zikr } = run(`language('${lang}')`);
    assert.equal(surahs.length, 114);
    assert.equal(new Set(surahs.map(s => s.name)).size, 114);
    assert.equal(Object.keys(duas).length, 14);
    for (const u of run('DUAS')) {
      const d = duas[u.id];
      assert.ok(d?.t && d.w && (lang === 'ar' ? !d.en : d.en), lang + ' ' + u.id);
      const ref = run(`asciiDigits(translate('${lang}', ${JSON.stringify(u.s)}))`);
      assert.deepEqual(ref.match(/\d+/g), u.s.match(/\d+/g));
    }
    assert.equal(zikr.length, 3);
    for (const e of [...surahs, ...zikr]) assert.ok(e.name.trim() && e.en.trim());
  }
});

test('only the selected Quran edition loads and a late response cannot replace it', async () => {
  const requests = [];
  const reader = vm.createContext({
    fetch(url) {
      const { promise, resolve } = Promise.withResolvers();
      requests.push({ url, resolve: text => resolve({ ok: true, json: () => Array.from({ length: 114 }, () => [text]) }) });
      return promise;
    }
  });
  const invoke = code => vm.runInContext(code, reader);
  invoke(['i18n', ...dictionaries].map(name => read('js/' + name + '.js')).join('\n'));
  invoke(`let S = { lang: 'ar' }; const esc = String, readSize = () => '';
    ${app.slice(app.indexOf('let QURAN ='), app.indexOf('async function loadQuran()'))}`);
  const select = lang => invoke(`S.lang = '${lang}'; loadMeanings()`);
  await select('ar');
  assert.equal(invoke("meaning(1, 0, ['', 'pronunciation', 'English'])"), '');
  await select('en');
  assert.equal(requests.length, 0);
  const ur = select('ur'), tr = select('tr'), again = select('tr');
  assert.deepEqual(requests.map(r => r.url), ['data/quran-ur.json', 'data/quran-tr.json']);
  requests[1].resolve('Türkçe');
  await Promise.all([tr, again]);
  requests[0].resolve('اردو');
  await ur;
  assert.equal(invoke('translatedVerses(1)[0]'), 'Türkçe');
  assert.match(invoke('meaningNotice(1)'), /turkish_rwwad.*1\.0\.4/);
  const id = select('id');
  assert.match(invoke('meaningNotice(1)'), /Terjemahan Indonesia/);
  assert.match(invoke("meaning(1, 0, ['', '', 'English'])"), /lang="en".*English/);
  requests[2].resolve('Indonesia');
  await id;
  assert.equal(invoke('translatedVerses(1)[0]'), 'Indonesia');
});

test('Indonesian and Turkish start on the 24-hour clock', () => {
  assert.deepEqual(Object.keys(run('LANGUAGES')).filter(l => run('LANGUAGES')[l].h24), ['id', 'tr']);
});
