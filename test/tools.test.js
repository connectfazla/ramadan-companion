import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const X = vm.runInNewContext(readFileSync(new URL('../public/js/tools.js', import.meta.url), 'utf8') + ';({ qibla, qiblaKm, compassWord, zakat, adsOn, AD })');

test('qibla points the right way', () => {
  for (const [la, lo, want] of [[23.8103, 90.4125, 278], [51.5074, -0.1278, 119], [40.7128, -74.006, 58], [-6.2088, 106.8456, 295], [-33.8688, 151.2093, 277]]) assert.ok(Math.abs(X.qibla(la, lo) - want) < 1, `${la},${lo}: ${X.qibla(la, lo)}`);
  assert.ok(Math.abs(X.qiblaKm(51.5074, -0.1278) - 4794) < 30); assert.equal(X.compassWord(359), 'north'); assert.equal(X.compassWord(278), 'west');
});
test('zakat: 2.5% at or above nisab, nothing below, and never a guess without a price', () => {
  assert.equal(X.zakat({ by: 'silver', silverPrice: 1, cash: 1000 }).due, 25);
  assert.equal(X.zakat({ by: 'silver', silverPrice: 1, cash: 612 }).due, 0);
  assert.equal(X.zakat({ by: 'silver', silverPrice: 1, cash: 1000, debts: 500 }).due, 0);
  assert.equal(X.zakat({ by: 'gold', goldPrice: 100, gold: 100 }).due, 250);
  assert.equal(X.zakat({ by: 'silver', cash: 1000 }).missing, true); assert.equal(X.zakat({ by: 'silver', silverPrice: 1, cash: 9999, gold: 5 }).missing, true);
});
test('ads stay off on the web and until both ids are real', () => {
  assert.equal(X.adsOn(true), false); X.AD.client = 'ca-pub-1234567890123456'; X.AD.slot = '1234567890'; assert.equal(X.adsOn(true), true); assert.equal(X.adsOn(false), false);
});
test('the full Quran is complete', () => {
  const q = JSON.parse(readFileSync(new URL('../public/data/quran.json', import.meta.url), 'utf8')), marks = s => (s.match(/[\u064B-\u0653\u0670]/g) || []).length;
  assert.equal(q.length, 114); assert.equal(q.reduce((n, s) => n + s.v.length, 0), 6236);
  assert.equal(q[1].v.length, 286); for (const s of q) { assert.ok(s.v.every(v => v.length === 3 && v[0] && v[2]), s.name); const t = s.v.map(v => v[0]).join(''); assert.ok(marks(t) / t.length > .25, s.name); }
});
test('zakat is due at exactly the gold limit', () => assert.equal(X.zakat({ by: 'gold', goldPrice: 80, cash: 6998.4 }).due, 174.96));
