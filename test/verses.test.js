import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { build, target } from '../scripts/verses.mjs';

const source = readFileSync(target, 'utf8');
const { VERSES, verseOf } = vm.runInNewContext(source + ';({ VERSES, verseOf })');

test('the verse of the day file is an exact copy of the Quran data', () => assert.equal(source, build()));

test('40 different verses, each with a meaning in every language', () => {
  assert.equal(new Set(VERSES.map(x => x.n + ':' + x.v)).size, 40);
  for (const x of VERSES) for (const k of ['theme', 'name', 'ar', 'indo', 'en', 'bn', 'id', 'tr', 'ur']) assert.ok(x[k]?.trim(), `${x.n}:${x.v} ${k}`);
});

test('a new verse every day, no repeat in Ramadan, and dates before the start work too', () => {
  const day = i => new Date(Date.UTC(2027, 1, 9 + i)).toISOString().slice(0, 10);
  assert.equal(verseOf(day(0)), VERSES[0]);
  assert.equal(new Set(Array.from({ length: 30 }, (_, i) => verseOf(day(i)))).size, 30);
  for (let i = -60; i < 60; i++) { assert.ok(verseOf(day(i))); assert.notEqual(verseOf(day(i)).theme, verseOf(day(i + 1)).theme); }
});
