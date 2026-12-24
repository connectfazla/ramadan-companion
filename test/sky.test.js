import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const { skyAt, skyArc, SKY_COLORS } = vm.runInNewContext(readFileSync(new URL('../public/js/sky.js', import.meta.url), 'utf8') + '\n;({ skyAt, skyArc, SKY_COLORS })');
const h = x => x * 36e5, day = o => ({ sahari: h(o + 5), sunrise: h(o + 6.5), dhuhr: h(o + 12), asr: h(o + 16), iftar: h(o + 18) });
const at = x => skyAt(h(x), day(0), day(-24), day(24));
const light = hex => [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);

test('the sun runs from sahari to iftar and the moon from iftar to the next sahari', () => {
  assert.deepEqual([at(5).day, at(5).f, at(11.5).f, at(17.999).f > .99], [true, 0, .5, true]);
  assert.deepEqual([at(18).day, at(18).f, at(23.5).f, at(-.5).f], [false, 0, .5, .5]);
  assert.equal(at(2).color, SKY_COLORS.night); assert.equal(at(18).color, SKY_COLORS.sunset);
});
test('white text stays readable at every minute, and odd days never break the drawing', () => {
  for (let m = 0; m < 1440; m++) { const s = at(m / 60); assert.match(s.color, /^#[0-9a-f]{6}$/); assert.ok(1.05 / (light(s.color) + .05) >= 5, `${m} ${s.color}`); }
  const flat = Object.fromEntries(Object.keys(day(0)).map(k => [k, h(1)]));
  assert.doesNotMatch(skyArc(skyAt(h(1), flat, flat, flat)) + skyArc(skyAt(NaN, flat, flat, flat)), /NaN|Infinity/);
});
