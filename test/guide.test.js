import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const scripts = ['adhan.umd.min', 'geo', 'duas', 'bn-content', 'i18n', 'audio', 'bd', 'times', 'reminders', 'tools', 'guide-content', 'guide'];
const app = read('app.js');
const context = vm.createContext({ navigator: { userAgent: '' } });
const run = code => vm.runInContext(code, context);
run('var self=globalThis, top=self;\n' + scripts.map(name => read('js/' + name + '.js')).join('\n;'));
const { blank, readBackup, guideEid, guideNights, guidePlan, shawwalDates, fitraTotal, nextPrayerOf, addDays, startDate, times, questions, sources } = run(`
  let S = {lang:'en', mode:'real'};
  ${app.slice(app.indexOf('const PRAYERS'), app.indexOf('const PAGES'))}
  ${app.slice(app.indexOf('const blank ='), app.indexOf('S = blank();'))}
  ${app.slice(app.indexOf('const fill ='), app.indexOf('const load ='))}
  ${app.slice(app.indexOf('function readBackup'), app.indexOf('const currentCity'))}
  ({blank, readBackup, guideEid, guideNights, guidePlan, shawwalDates, fitraTotal, nextPrayerOf: (d, n, s) => nextPrayerOf(d, n, s, PRAYERS), addDays, startDate, times, questions: GUIDE_QUESTIONS, sources: GUIDE_SOURCES})
`);
const state = () => ({ ...blank(), place: { n: 'Dhaka', cc: 'BD', la: 23.81, lo: 90.41, tz: 'Asia/Dhaka' } });

test('after midnight in the far north, last night\'s Maghrib and Isha still come first', () => {
  const s = { ...state(), place: { n: 'Tromsø', cc: 'NO', la: 69.65, lo: 18.96, tz: 'Europe/Oslo' } };
  const late = times('2027-06-21', s), midnight = Date.parse('2027-06-22T00:01+02:00');
  assert.ok(late.maghrib > midnight, 'this day must have a Maghrib after midnight');
  assert.equal(nextPrayerOf('2027-06-22', midnight, s)[0], 'maghrib');
  assert.equal(nextPrayerOf('2027-06-22', late.maghrib + 6e4, s)[0], 'isha');
  assert.equal(nextPrayerOf('2027-02-10', times('2027-02-10', state()).dhuhr - 6e4, state())[0], 'dhuhr');
});

test('changing iftar by hand never puts Maghrib before sunset', () => {
  const sunset = times('2027-02-09', { ...state(), iAdj: 0 }).maghrib, early = times('2027-02-09', { ...state(), iAdj: -5 }), later = times('2027-02-09', { ...state(), iAdj: 3 });
  assert.equal(early.maghrib, sunset); assert.equal(early.iftar, sunset - 5 * 6e4); assert.equal(later.maghrib, sunset + 3 * 6e4);
});

test('night 21 runs from Maghrib on day 20 through midnight until Fajr, independent of the sehri cutoff', () => {
  const s = { ...state(), sAdj: -10 };
  const evening = '2027-02-28', morning = '2027-03-01';
  const sunset = times(evening, s).maghrib, dawn = times(morning, s).fajr;
  const active = t => guideNights(s, t).find(n => n.tonight)?.n;
  assert.equal(active(sunset - 1), undefined);
  assert.equal(active(sunset), 21);
  assert.equal(active(Date.parse('2027-03-01T01:00+06:00')), 21);
  assert.equal(active(dawn - 1), 21);
  assert.equal(active(dawn), undefined);
  assert.equal(active(times(morning, s).maghrib), 22);
  assert.equal(guideNights(s, sunset).length, 10);
  s.days = 29;
  s.shift = -1;
  const nights = guideNights(s, sunset);
  assert.equal(nights[0].date, '2027-02-27');
  assert.equal(nights.at(-1).n, 29);
  assert.equal(active(times(addDays(guideEid(s), -1), s).maghrib), undefined);
});

test('Shawwal excludes Eid and requires local confirmation for day 30', () => {
  for (const days of [29, 30]) {
    const s = { ...state(), days, shift: 1 }, eid = addDays(startDate(s), days);
    assert.equal(guideEid(s), eid);
    assert.equal(shawwalDates(s)[0], addDays(eid, 1));
    assert.equal(shawwalDates(s).at(-1), addDays(eid, 28));
    s.guide.real.extraDay = addDays(eid, 29);
    assert.equal(shawwalDates(s).at(-1), s.guide.real.extraDay);
    s.shift = 0;
    assert.equal(shawwalDates(s).length, 28);
  }
});

test('suggestions are future Mondays and Thursdays, skipping every possible Eid and Tashriq day', () => {
  for (const days of [29, 30]) for (const shift of [-2, -1, 0, 1, 2]) {
    const s = { ...state(), days, shift }, eid = guideEid(s);
    const skip = new Set([eid]);
    for (const a of [29, 30]) for (const b of [29, 30]) for (const n of [10, 11, 12, 13])
      skip.add(addDays(eid, a + b + n - 1));
    assert.equal(guidePlan(s, eid, 0).length, 0);
    assert.equal(guidePlan(s, eid, 2).length, 2);
    for (const offset of [-5, 51, 59, 62, 66, 68, 72, 310, 320]) {
      const d = addDays(eid, offset), plan = guidePlan(s, d, 20);
      if (offset < 300) assert.equal(plan.length, 6);
      for (const date of plan) {
        assert.ok(date > d && date > eid && date < addDays(eid, 319));
        assert.ok(!skip.has(date));
        assert.ok([1, 4].includes(new Date(date).getUTCDay()));
      }
    }
  }
});

test('fitra accepts local digits, multiplies exact fractions and rejects invalid amounts', () => {
  assert.equal(fitraTotal('৩', '১০.২৫'), '30.75');
  assert.equal(fitraTotal('3', '0.100'), '0.300');
  assert.equal(fitraTotal(' 4 ', '12'), '48');
  assert.equal(fitraTotal('4', '45.000,00', true), '180000.00'); assert.equal(fitraTotal('4', '250,50', true), '1002.00');
  for (const n of ['0', '1.5', '-2', '']) assert.equal(fitraTotal(n, '3'), null);
  for (const a of ['0', '-1', '', '1e2', '2.2.2', 'Infinity']) assert.equal(fitraTotal('2', a), null);
});

test('old backups get empty logs, preview stays separate, invalid guide records are rejected', () => {
  const s = state(), restore = obj => readBackup(JSON.stringify(obj));
  delete s.guide;
  const b = restore(s);
  b.guide.real.nights['2027-02-28'] = 15;
  b.guide.real.shawwal.push('2027-03-14');
  const copy = restore(b);
  assert.equal(copy.guide.real.nights['2027-02-28'], 15);
  assert.equal(copy.guide.preview.shawwal.length, 0);
  assert.equal(Object.keys(copy.guide.preview.nights).length, 0);
  for (const bad of [{ nights: { '2027-02-30': 1 } }, { nights: { '2027-02-28': 16 } },
    { nights: [] }, { shawwal: ['2027-03-14', '2027-03-14'] }, { shawwal: ['bad'] },
    { shawwal: Array.from({ length: 7 }, (_, i) => addDays('2027-03-14', i)) }, { extraDay: true }])
    assert.throws(() => restore({ ...b, guide: { ...b.guide, real: { ...b.guide.real, ...bad } } }), /Invalid backup/);
});

test('each question has offline copy and named sources, with medical advice for health questions', () => {
  assert.equal(questions.length, 21);
  for (const { question, answer, refs, health } of questions) {
    assert.ok(question && answer && refs.length);
    if (health) assert.ok(refs.includes('nhs'));
    for (const id of refs) {
      const [name, url] = sources[id];
      assert.ok(name && url.startsWith('https://'));
    }
  }
  for (const name of ['guide', 'guide-content']) {
    assert.ok(read('index.html').includes('js/' + name + '.js'));
    assert.ok(read('sw.js').includes('js/' + name + '.js'));
  }
});

test('Today promotes the right topic and shows tomorrow’s Fajr after Isha', () => {
  context.sample = { ...state(), lang: 'en' };
  const guide = run(`(() => {
    S = sample;
    let at;
    const today = () => cityDate(at, S.place.tz);
    const g = makeGuide({ now: () => at, today, clock: t => formatClock(t, S), count: () => 2,
      sheet: { addEventListener() {} }, ic: () => '', PRAYERS });
    return {
      row(t, k) { at = t; return g.row({d: today(), k}); },
      hero(t) { at = t; return g.nextPrayer(today()); }
    };
  })()`);
  const s = context.sample;
  const sunset = times(addDays(startDate(s), 19), s).maghrib;
  assert.doesNotMatch(guide.row(sunset - 1), /Last ten nights/);
  assert.match(guide.row(sunset), /Last ten nights/);
  assert.match(guide.row(times(addDays(startDate(s), 27), s).fajr), /Eid prayer/);
  const after = times(addDays(guideEid(s), 3), s);
  assert.match(guide.row(after.fajr, 'end'), /Shawwal fasts: 0 of 6<br>Fasts to make up: 2/);
  assert.equal(guide.hero(after.fajr)[1], 'Dhuhr');
  assert.equal(guide.hero(after.isha)[1], 'Fajr');
  assert.match(guide.hero(after.isha)[2], /Tomorrow/);
  s.lang = 'bn';
  assert.doesNotMatch(guide.hero(after.isha).join(' '), /[a-z0-9]/i);
});

test('review includes every question, both answers and the source URLs', () => {
  const doc = readFileSync(new URL('../docs/guide-review.md', import.meta.url), 'utf8');
  const bn = run('BN');
  for (const { question, answer, refs } of questions) {
    for (const phrase of [question, answer, bn[question], bn[answer]]) assert.ok(doc.includes(phrase), question);
    for (const id of refs) assert.ok(doc.includes(new URL(sources[id][1]).href), id);
  }
});
