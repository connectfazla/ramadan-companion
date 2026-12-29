// Writes public/js/verses.js: the verse of the day in every language, small enough to always be offline.
// The words are copied from public/data without any change. Run: node scripts/verses.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const LIST = {
  Mercy: ['39:53', '15:49', '4:110', '85:14', '42:25', '42:19', '33:43', '11:90'],
  Hope: ['94:6', '93:3', '93:5', '2:186', '42:28', '99:7', '26:80', '13:28'],
  Patience: ['2:153', '2:45', '11:115', '39:10', '16:96', '2:155', '70:5', '29:69'],
  Gratitude: ['2:152', '16:18', '93:11', '31:12', '2:172', '16:78', '55:13', '16:53'],
  Trust: ['65:3', '64:11', '9:51', '20:46', '64:13', '26:62', '33:3', '10:62']
};
const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));

export const target = new URL('../public/js/verses.js', import.meta.url);
export function build() {
  const quran = read('quran'), other = { indo: read('quran-indopak') };
  for (const lang of ['bn', 'id', 'tr', 'ur']) other[lang] = read('quran-' + lang);
  // One theme after another, so two days in a row never share one.
  const verses = LIST.Mercy.flatMap((_, i) => Object.entries(LIST).map(([theme, keys]) => {
    const [n, v] = keys[i].split(':').map(Number), s = quran[n - 1], [ar, , en] = s.v[v - 1];
    return { n, v, theme, name: s.name, ar, en, ...Object.fromEntries(Object.entries(other).map(([k, d]) => [k, d[n - 1][v - 1]])) };
  }));
  return `// Made by scripts/verses.mjs from public/data. Do not edit by hand.
// Arabic: Tanzil Project, tanzil.net. English: Pickthall. Other meanings: QuranEnc.com, unchanged.
const VERSES = [
${verses.map(x => '  ' + JSON.stringify(x)).join(',\n')}
];
// Everyone gets the same verse on the same date. The list starts on the first day of Ramadan 2027.
const verseOf = d => VERSES[(Math.round(Date.parse(d + 'T00:00Z') / 864e5 - 20858) % VERSES.length + VERSES.length) % VERSES.length];
`;
}
if (process.argv[1] === new URL(import.meta.url).pathname) writeFileSync(target, build());
