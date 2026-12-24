import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp, checkSubscription, checkItems } from '../server/index.js';

const ctx = vm.createContext({ console, navigator: { userAgent: '', maxTouchPoints: 0 }, matchMedia: () => ({ matches: false }), Intl, Date });
vm.runInContext('var self=globalThis, top=globalThis;' + ['adhan.umd.min', 'geo', 'quran', 'duas', 'bd', 'times', 'reminders'].map(f => readFileSync(new URL(`../public/js/${f}.js`, import.meta.url), 'utf8')).join('\n;') + '\n;globalThis.X={times,startDate,ramDay,rules,buildReminders,buildCalendar,DUAS,SURAHS,TZ_CITY,COUNTRIES,DAILY_DUAS,addDays}', ctx);
const X = ctx.X;
const state = (n, cc, la, lo, tz, o = {}) => ({ place: { n, cc, la, lo, tz }, shift: 0, method: null, asr: null, sAdj: null, iAdj: null, remind: {}, ...o });
const dhaka = state('Dhaka', 'BD', 23.8103, 90.4125, 'Asia/Dhaka'), makkah = state('Makkah', 'SA', 21.4225, 39.8262, 'Asia/Riyadh');
const hm = (ts, timeZone) => new Date(ts).toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' });

test('Dhaka matches the Islamic Foundation times for 1 Ramadan', () => {
  assert.equal(X.startDate(dhaka), '2027-02-09'); const t = X.times('2027-02-09', dhaka);
  assert.equal(hm(t.sahari, 'Asia/Dhaka'), '05:18'); assert.equal(hm(t.iftar, 'Asia/Dhaka'), '17:52');
});
test('Makkah: Isha is two hours after Maghrib in Ramadan only', () => {
  const t = X.times('2027-02-08', makkah); assert.equal(hm(t.iftar, 'Asia/Riyadh'), '18:15'); assert.equal(hm(t.isha, 'Asia/Riyadh'), '20:15'); assert.equal(hm(X.times('2027-03-15', makkah).isha - 0, 'Asia/Riyadh') < '20:15', true);
});
test('every time zone city gives a full month of sensible times', () => {
  let bad = [];
  for (const [tz, [n, cc, la, lo]] of Object.entries(X.TZ_CITY)) { const s = state(n, cc, la, lo, tz); if (Math.abs(la) > 64) continue; for (const i of [0, 14, 29]) { const d = X.addDays(X.startDate(s), i), t = X.times(d, s), h = (t.iftar - t.sahari) / 36e5; if (!(h > 5 && h < 19) || !(t.fajr < t.dhuhr && t.dhuhr < t.asr && t.asr < t.iftar && t.iftar < t.isha) || new Date(t.dhuhr).toLocaleDateString('en-CA', { timeZone: tz }) !== d) bad.push([n, d, h.toFixed(1)].join(' ')); } }
  assert.deepEqual(bad, []);
});
test('iftar alarm is exactly 5 minutes before iftar, in every city', () => {
  for (const s of [dhaka, makkah, state('New York', 'US', 40.71, -74, 'America/New_York')]) {
    const r = X.buildReminders(s, t => hm(t, s.place.tz), 0), t = X.times(X.startDate(s), s);
    assert.ok(r.some(x => x.at === t.iftar - 5 * 6e4 && x.title === 'Iftar in 5 minutes')); assert.ok(r.some(x => x.at === t.sahari - 45 * 6e4 && x.tag === 'sahari')); assert.equal(r.filter(x => x.title === 'Iftar in 5 minutes').length, 30);
    assert.ok(checkItems(JSON.parse(JSON.stringify(r)).map(x => x))); assert.ok(!JSON.stringify(r).includes(s.place.n), 'the city must not be sent');
  }
  const all = X.buildReminders({ ...dhaka, remind: { prayers: true } }, String, 0); assert.ok(all.length <= 600);
});
test('sahari never runs past Fajr, 29 days stops day 30, and impossible polar days make no alarms', () => {
  const t = X.times('2027-02-09', { ...dhaka, sAdj: 5 }); assert.ok(t.sahari <= t.fajr); assert.equal(hm(t.sahari, 'Asia/Dhaka'), '05:23');
  const short = { ...dhaka, days: 29 }; assert.equal(X.buildCalendar(short, String).match(/BEGIN:VEVENT/g).length, 58); assert.equal(X.ramDay('2027-03-10', short), null);
  const far = state('Longyearbyen', 'SJ', 78.22, 15.64, 'Arctic/Longyearbyen'), first = X.times(X.startDate(far), far); if (first.asr >= first.iftar) assert.ok(X.buildReminders(far, String, 0).every(r => r.at > first.iftar + 36e5));
});
test('calendar file has 60 events with alarms', () => { const c = X.buildCalendar(dhaka, t => hm(t, 'Asia/Dhaka')); assert.equal(c.match(/BEGIN:VEVENT/g).length, 60); assert.equal(c.match(/TRIGGER:-PT5M/g).length, 30); assert.ok(c.includes('DTSTART:20270209T1152')); });
test('all Arabic has vowel marks, and daily duas exist', () => {
  const marks = s => (s.match(/[\u064B-\u0652\u0670]/g) || []).length, letters = s => (s.match(/[\u0621-\u064A\u0671]/g) || []).length;
  for (const d of X.DUAS) assert.ok(marks(d.ar) / letters(d.ar) > .6, d.id + ' ' + marks(d.ar) / letters(d.ar)); for (const q of X.SURAHS) for (const v of q.v) assert.ok(marks(v[0]) / letters(v[0]) > .5, q.name);
  for (const id of X.DAILY_DUAS) assert.ok(X.DUAS.some(d => d.id === id));
});
test('server: stores, sends once, drops late ones, refuses bad addresses', async t => {
  const sent = [], app = createApp({ dir: mkdtempSync(join(tmpdir(), 'ram-')), send: async (s, m) => { if (s.endpoint.endsWith('gone')) throw Object.assign(new Error(), { statusCode: 410 }); sent.push(JSON.parse(m)); } });
  await new Promise(r => app.server.listen(0, r)); t.after(() => app.server.close());
  const u = `http://localhost:${app.server.address().port}/`, post = (p, b) => fetch(u + 'api/' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.status);
  const sub = e => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/' + e, keys: { p256dh: Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 1)]).toString('base64url'), auth: Buffer.alloc(16, 1).toString('base64url') } }), n = Date.now(), item = (at, title) => ({ at, title, body: 'b', hash: 'today', tag: 'iftar' });
  assert.equal(await post('subscribe', { subscription: sub('a'), items: [item(n + 1e5, 'one'), item(n + 9e6, 'later')] }), 204); assert.equal(await post('subscribe', { subscription: sub('gone'), items: [item(n + 1e5, 'x')] }), 204);
  assert.equal(await app.tick(n + 1e5), 2); assert.deepEqual(sent.map(x => x.title), ['one']); assert.equal(await app.tick(n + 1e5), 0); assert.equal(app.db.prepare('SELECT count(*) c FROM subs').get().c, 1);
  assert.equal(await app.tick(n + 9e6 + 11 * 6e4), 0);
  assert.equal(await post('test', { endpoint: sub('a').endpoint }), 204); assert.equal(await post('test', { endpoint: sub('a').endpoint }), 429);
  for (const e of ['http://fcm.googleapis.com/x', 'https://localhost/x', 'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x', 'https://fcm.googleapis.com:8443/x']) assert.equal(checkSubscription({ endpoint: e, keys: { p256dh: Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 1)]).toString('base64url'), auth: Buffer.alloc(16, 1).toString('base64url') } }), false, e);
  assert.equal(await post('subscribe', { subscription: sub('a'), items: 'no' }), 400); assert.notEqual((await fetch(u + '..%2fpackage.json')).status, 200); assert.notEqual((await fetch(u + '..%2f..%2f..%2f..%2fetc%2fpasswd')).status, 200); assert.equal((await fetch(u + 'index.html')).status, 200); assert.equal(await post('constructor', {}), 404);
});
