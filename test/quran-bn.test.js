import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Rowwad Translation Center, QuranEnc.com v1.1.4. See docs/bn-quran-source.md.
const data = file => JSON.parse(readFileSync(new URL('../public/data/' + file, import.meta.url)));
const quran = data('quran.json');
const bn = data('quran-bn.json');

test('Bangla matches all 114 surahs and 6,236 verses and keeps the footnotes', () => {
  assert.ok(Array.isArray(bn));
  assert.equal(bn.length, 114);
  assert.equal(bn.flat().length, 6236);
  assert.deepEqual(bn.map(s => s.length), quran.map(s => s.v.length));
  let annotated = 0;
  for (const [s, surah] of bn.entries()) {
    assert.equal(quran[s].n, s + 1);
    assert.ok(Array.isArray(surah));
    for (const [i, text] of surah.entries()) {
      const key = (s + 1) + ':' + (i + 1);
      assert.equal(typeof text, 'string', key);
      assert.doesNotMatch(text, /[<>0-9]/u, key);
      const [verse, notes = ''] = text.split('\n\n');
      assert.match(verse, /[অ-হ]/u, key);
      assert.deepEqual(verse.match(/\[[০-৯]+\]/gu) || [], notes.match(/^\[[০-৯]+\]/gmu) || [], key);
      if (notes) annotated++;
    }
  }
  assert.equal(annotated, 1219);
});

test('Bangla preserves QuranEnc v1.1.4 wording, markers, notes and order', () => {
  const digest = createHash('sha256').update(JSON.stringify(bn)).digest('hex');
  assert.equal(digest, '36efc533fefa89a7248f4bbb9ca9afbbd6f56dba21cb7d07465ae7c5f67f2ff6');
});
