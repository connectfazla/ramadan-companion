import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const script = name => readFileSync(new URL(`../public/js/${name}.js`, import.meta.url), 'utf8');
const { DUAS, ZIKR, BN_DUAS, BN_SURAHS, BN_ZIKR } = vm.runInNewContext(
  [script('duas'), script('tools'), script('bn-content'), '({ DUAS, ZIKR, BN_DUAS, BN_SURAHS, BN_ZIKR })'].join('\n;')
);

function checkBangla(entry, fields, label) {
  assert.deepEqual(Object.keys(entry).sort(), fields.split(' ').sort(), label);
  for (const [field, value] of Object.entries(entry)) {
    if (field === 'g' && value === '') continue;
    assert.match(value, /[অ-হ]/u, `${label}.${field} needs Bangla text`);
    assert.match(value, /^[\p{Script=Bengali}\p{Punctuation} ]+$/u, `${label}.${field} must use Bangla letters and digits`);
  }
}

test('all 14 dua IDs have Bangla content, the same citations and the reviewed grade labels', () => {
  assert.equal(Object.keys(BN_DUAS).length, 14);
  assert.deepEqual(Object.keys(BN_DUAS).sort(), Array.from(DUAS, d => d.id).sort());
  const grades = { Sound: 'সহিহ', Weak: 'দুর্বল', Quran: 'কুরআন', '': '' };
  for (const { id, s, g } of DUAS) {
    const entry = BN_DUAS[id];
    checkBangla(entry, 't w en tr s g', id);
    const numbers = s.match(/[0-9]+/g).map(n => n.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]));
    assert.deepEqual(entry.s.match(/[০-৯]+/g), numbers, id);
    assert.equal(entry.g, id === 'iftar' ? 'হাসান' : grades[g], id);
  }
  assert.equal(BN_DUAS.angry.s, 'মুসলিম ১১৫১ক');
  assert.match(BN_DUAS.angry.w, /২ বার/);
  assert.match(BN_DUAS.qadr.w, /১০ রাত/);
  for (const id of ['witr', 'salam']) assert.match(BN_DUAS[id].w, /৩ বার/);
});

test('114 distinct Bangla surah names and meanings follow Quran order', () => {
  assert.equal(BN_SURAHS.length, 114);
  assert.equal(new Set(BN_SURAHS.map(s => s.name)).size, 114);
  for (const [i, surah] of BN_SURAHS.entries()) checkBangla(surah, 'name en', i + 1);
  assert.equal(BN_SURAHS[0].en, 'সূচনা');
  for (const [n, name] of [[1, 'আল-ফাতিহা'], [2, 'আল-বাকারা'], [18, 'আল-কাহফ'], [36, 'ইয়াসীন'],
    [55, 'আর-রাহমান'], [67, 'আল-মুলক'], [97, 'আল-কদর'], [112, 'আল-ইখলাস'], [114, 'আন-নাস']]) {
    assert.equal(BN_SURAHS[n - 1].name, name);
  }
});

test('the three Bangla tasbih entries match the order in tools.js', () => {
  const names = { SubhanAllah: 'সুবহানাল্লাহ', Alhamdulillah: 'আলহামদুলিল্লাহ', 'Allahu Akbar': 'আল্লাহু আকবার' };
  assert.equal(BN_ZIKR.length, 3);
  assert.deepEqual(Array.from(BN_ZIKR, z => z.name), Array.from(ZIKR, z => names[z.name]));
  for (const z of BN_ZIKR) checkBangla(z, 'name en tr', z.name);
});
