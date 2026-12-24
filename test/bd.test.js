// Compares every district with the official Islamic Foundation Bangladesh tables for Ramadan 1448 (corrected 17 December 2026).
// https://bayanno.com/posts/306683 links to all eight division files.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const { times, BD_DISTRICTS, districtOf } = vm.runInNewContext('var self = globalThis;\n' +
  ['adhan.umd.min', 'geo', 'bd', 'times'].map(f => read(`../public/js/${f}.js`)).join('\n;') + '\n;({ times, BD_DISTRICTS, districtOf })');
const official = JSON.parse(read('bd-official-2027.json'));
const cities = JSON.parse(read('../public/data/cities.json')).filter(r => r[1] === 'BD');
const minute = t => (t / 6e4 + 360) % 1440;

test('sahari and iftar match the official tables in all 64 districts, and never on the unsafe side', () => {
  assert.equal(Object.keys(official).length, 64);
  let total = 0, off = 0;
  for (const [n, rows] of Object.entries(official)) {
    const r = cities.find(c => c[0] === n), s = { place: { n, cc: 'BD', la: r[2], lo: r[3], tz: 'Asia/Dhaka', d: r[6] }, shift: 0 };
    assert.equal(r[6], n);
    for (const [day, sahari, iftar] of rows) {
      const d = day <= 20 ? `2027-02-${String(8 + day).padStart(2, '0')}` : `2027-03-${String(day - 20).padStart(2, '0')}`, t = times(d, s);
      const a = sahari - minute(t.sahari), b = minute(t.iftar) - iftar;
      assert.ok(a >= 0 && a <= 1 && b >= 0 && b <= 1, `${n} ${d} sahari ${a} iftar ${b}`);
      total += 2; off += a + b;
    }
  }
  assert.ok(off <= 16, `${off} of ${total} differ`);
});
test('every town has a real district, and a place without one gets the nearest', () => {
  for (const r of cities) assert.ok(Object.hasOwn(BD_DISTRICTS, r[6]), r[0]);
  assert.equal(districtOf({ la: 23.81, lo: 90.41 }), 'Dhaka');
  assert.equal(districtOf({ la: 22.81, lo: 89.56, d: '__proto__' }), 'Khulna');
});
