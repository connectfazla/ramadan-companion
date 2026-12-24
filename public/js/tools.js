// Sums behind the Qibla and zakat. No page code here.
const KAABA = [21.4225, 39.8262];
// Direction to the Kaaba along the shortest path, in degrees from true north
function qibla(la, lo) {
  const r = Math.PI / 180, d = (KAABA[1] - lo) * r;
  return (Math.atan2(Math.sin(d), Math.cos(la * r) * Math.tan(KAABA[0] * r) - Math.sin(la * r) * Math.cos(d)) / r + 360) % 360;
}
function qiblaKm(la, lo) {
  const r = Math.PI / 180, h = Math.sin((KAABA[0] - la) * r / 2) ** 2 + Math.cos(la * r) * Math.cos(KAABA[0] * r) * Math.sin((KAABA[1] - lo) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const compassWord = (b, T = x => x) => T(['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(b / 45) % 8]);

// Reads an amount the way people write it: 20.000.000 and 50,50 in Indonesia or Turkey, 1,00,000.50 elsewhere.
// Returns a plain number string like '50.50', or null when it is not an amount.
function plainAmount(text, comma) { // comma: this language writes decimals with a comma
  let s = asciiDigits(String(text)).trim().replace(/٫/g, '.').replace(/٬/g, ',').replace(/[\s\u00a0\u202f'’]/g, '');
  if (/[٫٬]/.test(text)) comma = false;
  if (!/^[\d.,]*\d[.,]?$/.test(s)) return null;
  s = s.replace(/[.,]$/, '');
  const dots = s.split('.').length - 1, commas = s.split(',').length - 1;
  let decimal = '';
  if (dots && commas) decimal = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',';
  else if (dots + commas === 1) {
    const sep = dots ? '.' : ',', [whole, part] = s.split(sep), local = comma ? ',' : '.';
    if (sep === local || part.length !== 3 || !+whole) decimal = sep;
  }
  if (decimal && s.split(decimal).length > 2) return null;
  const [whole, part] = decimal ? s.split(decimal) : [s];
  const groups = whole.split(/[.,]/);
  if (groups.length > 1 && (!groups[0] || groups[0].length > 3 || groups.at(-1).length !== 3 || groups.slice(1, -1).some(g => g.length < 2 || g.length > 3))) return null;
  return (groups.join('') || '0') + (part ? '.' + part : '');
}

const NISAB = { silver: 612.36, gold: 87.48 }; // grams
// z: cash, goods, owed, debts in money; gold and silver in grams; goldPrice and silverPrice per gram; by: 'silver' or 'gold'
function zakat(z) {
  const v = k => Math.max(0, Number(z[k]) || 0), price = v(z.by + 'Price');
  const missing = !price || (v('gold') && !v('goldPrice')) || (v('silver') && !v('silverPrice'));
  const cents = x => Math.round(x * 100) / 100;
  const total = cents(Math.max(0, v('cash') + v('goods') + v('owed') + v('gold') * v('goldPrice') + v('silver') * v('silverPrice') - v('debts'))), limit = cents(price * NISAB[z.by]);
  return { missing, total, limit, due: !missing && total >= limit ? total * .025 : 0 };
}


// Tasbih after salat. Sources and open questions: docs/tools-review.md
const ZIKR = [
  { name: 'SubhanAllah', ar: 'سُبْحَانَ اللَّهِ', en: 'Glory be to Allah', goal: 33 },
  { name: 'Alhamdulillah', ar: 'الْحَمْدُ لِلَّهِ', en: 'All praise is for Allah', goal: 33 },
  { name: 'Allahu Akbar', ar: 'اللَّهُ أَكْبَرُ', en: 'Allah is the greatest', goal: 34 }
];
const ZIKR_NOTE = 'Said after each prayer: 33, 33 and 34 times (Sahih Muslim 596).';
const ZAKAT_NOTE = 'Scholars differ on jewellery, debts, and whether to compare with gold or silver. Ask a scholar you trust before you pay.';
