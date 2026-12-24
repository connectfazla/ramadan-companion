import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const q = JSON.parse(read('data/quran.json'));
const sha = text => createHash('sha256').update(text).digest('hex');
const { SURAHS, madinahOpening } = vm.runInNewContext(
  'const BN = {};\n' + read('js/quran.js') + '\n' + read('js/quran-text.js') + '\n({ SURAHS, madinahOpening })'
);

// See docs/quran-text-source.md for the source URLs and exact editions.
test('all 114 chapters match Tanzil metadata and have complete verse triples', () => {
  assert.deepEqual(q.map(s => s.v.length), [
    7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,
    34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,
    12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,
    11,8,3,9,5,4,7,3,6,3,5,4,5,6
  ]);
  assert.equal(q.flatMap(s => s.v).length, 6236);
  for (const [i, s] of q.entries()) {
    assert.equal(s.n, i + 1);
    assert.ok(s.v.every(v => v.length === 3 && v.every(t => typeof t === 'string' && t.trim())), s.name);
  }
  assert.equal(sha(JSON.stringify(q.map(({ n, name, en, p }) => [n, name, en, p]))),
    '38b4cd683c01e23b3744ba09d84d81359d3bbe45a486a0830b1245f4c843a9d2');
});

test('numbered rows reconstruct the exact Tanzil Uthmani download including its notice and marks', () => {
  const rows = q.flatMap(s => s.v.map(([ar], i) => [s.n, i + 1, ar].join('|'))).join('\n');
  assert.equal(sha(rows + '\n\n\n' + q[0].copyright), '7f30c647331a61100ebf24a80507dc0fcdd9f2df97f1312b5b2dfcb982a7f326');
  assert.ok(read('js/quran.js').includes(q[0].copyright.replace(/ +$/gm, '')));
  assert.doesNotMatch(rows, /[\u25cc\ufffd]/u);
  const count = code => rows.split(String.fromCodePoint(code)).length - 1;
  assert.equal(count(0x06e9), 15); // sajdah
  assert.equal(count(0x06de), 199); // rub
  assert.deepEqual(Array.from({ length: 7 }, (_, i) => count(0x06d6 + i)), [1682, 603, 22, 68, 1972, 12, 7]);
  for (const code of [0x06e3, 0x06e8, 0x06ea, 0x06eb, 0x06ec]) assert.equal(count(code), 1);
});

test('the guide reconstructs the publisher file and Pickthall keeps the reviewed verse order', () => {
  const guide = q.map(({ n, v }) => ({ id: n, verses: v.map((row, i) => ({ id: i + 1, transliteration: row[1] })) }));
  assert.equal(sha(JSON.stringify(guide) + '\n'), 'aaf3b88d3ca542a7ced6e31db395aafc267c6d8b3b02ef56814326a4a7baa3c8');
  assert.equal(sha(JSON.stringify(q.map(s => s.v.map(row => row[2])))),
    'f6532970ebb55139fbcb6abc92667087979c831a8e759218f8dcf850acc90a0a');
});

test('112 unnumbered openings split without changing any mark or duplicating the opening', () => {
  const first = q[0].v[0][0] + ' ';
  assert.equal(q.filter(madinahOpening).length, 112);
  for (const s of q) {
    const opening = madinahOpening(s);
    if (s.n === 1 || s.n === 9) { assert.equal(opening, ''); continue; }
    assert.equal(opening === first, ![95, 97].includes(s.n));
    const rest = s.v[0][0].slice(opening.length);
    assert.equal(opening + rest, s.v[0][0]);
    assert.ok(rest && !rest.startsWith(first));
  }
});

test('all short readings use exactly the same three columns and openings as the full reader', () => {
  for (const s of SURAHS) {
    const full = s.n ? q[s.n - 1] : { v: [q[1].v[254]] };
    assert.equal(JSON.stringify(s.v), JSON.stringify(full.v), s.id);
    assert.equal(madinahOpening(s), madinahOpening(full));
  }
});

test('the public terms and localised documents are available offline', () => {
  for (const file of ['terms.html', 'privacy.html', 'notices.html', 'js/legal.js', 'js/quran-text.js']) {
    assert.ok(read('sw.js').includes("'" + file + "'"), file);
    assert.ok(read(file));
  }
  assert.match(read('app.js'), /href="privacy.html"[^\n]+href="terms.html"/);
});
