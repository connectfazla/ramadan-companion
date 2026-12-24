import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const context = vm.createContext({ navigator: { userAgent: '' }, atob });
const scripts = ['adhan.umd.min', 'geo', 'duas', 'bd', 'times', 'reminders'].map(name =>
  readFileSync(new URL(`../public/js/${name}.js`, import.meta.url), 'utf8'));
const { buildCalendar, buildReminders, Push, daysOf } = vm.runInContext(
  'var self=globalThis, top=globalThis;\n' + scripts.join('\n;') + '\n;({ buildCalendar, buildReminders, Push, daysOf })', context), DAYS = daysOf({});
const city = { place: { cc: 'BD', la: 23.81, lo: 90.41, tz: 'Asia/Dhaka' }, shift: 0 };

test('calendar keeps both daily events and respects all three alarm switches', () => {
  const alarms = remind => buildCalendar({ ...city, remind }, String).split('\r\n');
  const off = { sahari: false, iftar: false, iftarNow: false };
  const silent = alarms(off);
  assert.equal(silent.filter(l => l === 'BEGIN:VEVENT').length, 2 * DAYS);
  assert.ok(!silent.includes('BEGIN:VALARM'));
  for (const [settings, trigger] of [
    [{ sahari: true, sahariMin: 90 }, '-PT90M'],
    [{ iftar: true, iftarMin: 10 }, '-PT10M'],
    [{ iftarNow: true }, 'PT0M']
  ]) {
    const lines = alarms({ ...off, ...settings });
    assert.equal(lines.filter(l => l === 'BEGIN:VALARM').length, DAYS);
    assert.equal(lines.filter(l => l === 'TRIGGER:' + trigger).length, DAYS);
  }
  assert.equal(alarms({}).filter(l => l === 'BEGIN:VALARM').length, 3 * DAYS);
});

test('last ten nights stop before the final day ends and elapsed reminders are excluded', () => {
  const items = buildReminders(city, String, 0);
  const nights = items.filter(i => i.tag === 'night');
  assert.equal(nights.length, 10);
  assert.ok(nights.at(-1).at < items.filter(i => i.tag === 'iftar').at(-1).at);
  assert.ok(buildReminders(city, String, nights[0].at).every(i => i.at > nights[0].at));
});

test('failed schedule upload does not leave notifications marked as on', async () => {
  let removed = false;
  const sub = { toJSON: () => ({}), async unsubscribe() { removed = true; } };
  context.Notification = { permission: 'granted', requestPermission: async () => 'granted' };
  context.navigator.serviceWorker = { ready: Promise.resolve({ pushManager: { subscribe: async () => sub } }) };
  context.fetch = async () => ({ ok: false, status: 503 });
  Push.key = 'AA';
  await assert.rejects(Push.on([]), /503/);
  assert.ok(removed);
  assert.equal(Push.state(), 'ready');
});
