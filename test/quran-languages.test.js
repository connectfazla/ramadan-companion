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

test('the Bangla tafsir shows no broken letters, and good verses stay as published', () => {
  const code = readFileSync(new URL('../public/js/bn-content.js', import.meta.url), 'utf8');
  const repair = new Function(code.slice(code.indexOf('const BIJOY')) + '; return repairBangla;')();
  const verses = JSON.parse(data('tafsir-bn')).flat(), shown = verses.map(repair);
  assert.equal(shown.filter((t, i) => t !== verses[i]).length, 1165);
  for (const t of shown) {
    assert.doesNotMatch(t, /[\u0080-\u009f\u00a1-\u024f\u201a\u2039\u203a]/, t);
    assert.doesNotMatch(t, /(?<![\u0995-\u09b9\u09bc\u09ce\u09dc-\u09df])\u09cd/, t); // a joiner needs a letter before it
    assert.doesNotMatch(t, /(?<![\u0995-\u09b9\u09bc-\u09cc\u09ce\u09d7\u09dc-\u09df\u0981])[\u09be-\u09cc]/, t); // so does a vowel sign
  }
  for (const [from, to] of [['¯্রষ্টা', 'স্রষ্টা'], ['¯্রােত', 'স্রোত'], ['সত্তে¡ও', 'সত্ত্বেও'], ['¯িœগ্ধ', 'স্নিগ্ধ'], ['¯েœহমায়া', 'স্নেহমায়া'], ['নি¤েœাক্ত', 'নিম্নোক্ত'], ['কর্মকাÐই', 'কর্মকাণ্ডই'], ['ত্রæটি', 'ত্রুটি'], ['ন¤্রতা', 'নম্রতা'], ['আবিভর্‚ত', 'আবির্ভূত'], ['সূ²', 'সূক্ষ্ম']])
    assert.equal(repair(from), to);
});

