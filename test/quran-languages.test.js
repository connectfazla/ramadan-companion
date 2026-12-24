import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Complete QuranEnc API records, including the source's spacing. See docs/languages.md.
const data = name => readFileSync(new URL('../public/data/' + name + '.json', import.meta.url));
const lengths = JSON.parse(data('quran')).map(s => s.v.length);
for (const [lang, version, count, digest] of [
  ['ur', '1.1.3', 4813, '305b18be78a6ea68683bb68c4781c5145be021a407437e2ccfffce9e6d7ce8ea'],
  ['id', '1.0.1', 825, 'bad8bde5ed50b7fb189c32e8ad1b4aee1b7b5cec71aff8b5b8bb7d2af91d3148'],
  ['tr', '1.0.4', 29, '5ea5a90e1b20261313ce108855f1230801145b42c1920fa472c7e01d110ef0c7']
]) {
  test(`QuranEnc ${lang} ${version} has all 6236 verses, original notes and order`, () => {
    const bytes = data('quran-' + lang), book = JSON.parse(bytes);
    assert.equal(book.length, 114);
    assert.equal(book.flat().length, 6236);
    assert.deepEqual(book.map(s => s.length), lengths);
    let annotated = 0;
    for (const [s, surah] of book.entries()) for (const [i, text] of surah.entries()) {
      const key = (s + 1) + ':' + (i + 1);
      const [verse, ...rest] = text.split('\n\n');
      assert.ok(verse.trim(), key);
      if (!rest.length) continue;
      annotated++;
      const notes = rest.join('\n\n');
      if (lang === 'ur' && key === '2:285') assert.match(notes, /^- /);
      else if (lang === 'ur' && key === '5:8') assert.match(notes, /^\[1\] ، \[2\]/);
      else assert.deepEqual(notes.match(/^\[\d+\]/gm), verse.match(/\[\d+\]/g), key);
    }
    assert.equal(annotated, count);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
  });
}

// Al-Mukhtasar, the short tafsir under each verse. See docs/tafsir-source.md.
for (const lang of ['bn', 'ar', 'id', 'tr']) test(`Tafsir ${lang} has text for every one of the 6236 verses`, () => {
  const book = JSON.parse(data('tafsir-' + lang));
  assert.deepEqual(book.map(s => s.length), lengths);
  for (const [s, surah] of book.entries()) for (const [i, text] of surah.entries()) assert.ok(typeof text === 'string' && text.trim(), `${s + 1}:${i + 1}`);
});
