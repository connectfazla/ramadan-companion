import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const scripts = ['adhan.umd.min', 'geo', 'duas', 'bn-content', 'bn-places', 'i18n', 'bd', 'times', 'cards']
  .map(f => read('js/' + f + '.js')).join('\n;');
function setup(lang = 'en') {
  const S = { lang, shift: 0, days: 30, place: { n: 'Dhaka', cc: 'BD', tz: 'Asia/Dhaka', la: 23.81, lo: 90.41 } };
  const ctx = vm.createContext({ S, File, navigator: {} });
  vm.runInContext(scripts + '\n;globalThis.duas = DUAS; globalThis.bnDua = bnDua;', ctx);
  return ctx;
}

test('print and card share all columns and the local dates and times shown on Times', () => {
  const ctx = setup(), month = ctx.cardMonth('Dhaka');
  assert.equal(month.year, '2027');
  assert.deepEqual([...month.columns], ['Ramadan day', 'Weekday', 'Date', 'Sehri ends', 'Fajr', 'Dhuhr', 'Asr', 'Iftar', 'Isha']);
  assert.equal(month.rows.length, 30);
  assert.deepEqual([...month.rows[0]], ['1', 'Tue', '9 Feb', '5:18', '5:19', '12:14', '16:14', '17:52', '19:07']);
  assert.equal(month.rows[29][2], '10 Mar');
  assert.equal(ctx.printMonth(month, String).match(/scope="row"/g).length, 30);
  Object.assign(ctx.S, { shift: 1, days: 29, iAdj: 3 });
  const short = ctx.cardMonth('Dhaka');
  assert.equal(short.rows[0][2], '10 Feb');
  assert.equal(short.rows[0][7], '17:55');
  assert.equal(short.rows.length, 29);
  assert.equal(short.rows.at(-1)[2], '10 Mar');
});

test('Bangla timetable uses Bengali script, numbers and month names', () => {
  const ctx = setup('bn'), month = ctx.cardMonth('ঢাকা');
  assert.equal(month.year, '২০২৭');
  assert.equal(month.rows[0][3], '৫:১৮');
  assert.equal(month.rows[0][7], '১৭:৫২');
  assert.doesNotMatch(Object.values(month).join(" "), /[a-z0-9]/i);
});

test('wrapping keeps every word, mark and conjunct for every dua and meaning', () => {
  const ctx = setup(), measure = { measureText: s => ({ width: [...s].length }) };
  for (const { ar, en, id } of ctx.duas) {
    for (const text of [ar, en, ctx.bnDua(id).en]) {
      const lines = ctx.cardLines(measure, text, 28);
      assert.equal(lines.join(' '), text, id);
      assert.ok(lines.every(line => line && measure.measureText(line).width <= 28), id);
    }
  }
});

test('sharing prefers an active native bridge, then Web Share, then the original PNG', async () => {
  const ctx = setup('bn'), blob = new Blob(['image'], { type: 'image/png' }), saved = [], shared = [];
  const send = () => ctx.sendCard(blob, (...args) => saved.push(args));
  ctx.nativeShare = data => shared.push(data);
  ctx.navigator.share = data => shared.push(data);
  ctx.navigator.canShare = ({ files }) => files[0].type === 'image/png';
  await send();
  assert.equal(shared[0].blob, blob);
  assert.equal(shared[0].title, 'রমজান সঙ্গী');
  ctx.nativeShare.active = false;
  await send();
  assert.equal(shared[1].files[0].name, 'ramadan.png');
  assert.equal(await shared[1].files[0].text(), 'image');
  ctx.navigator.share = () => { throw new DOMException('Cancelled', 'AbortError'); };
  await send();
  assert.equal(saved.length, 0);
  ctx.navigator.canShare = () => false;
  await send();
  assert.deepEqual(saved[0], ['ramadan.png', blob, 'ছবি রাখা হয়েছে']);
  delete ctx.nativeShare;
  delete ctx.navigator.share;
  await send();
  assert.equal(saved.length, 2);
});
