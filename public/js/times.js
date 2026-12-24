// Prayer times and dates. Dates are 'YYYY-MM-DD' strings in the chosen city's own calendar day.
const custom = (f, i) => () => { const p = adhan.CalculationMethod.Other(); p.fajrAngle = f; p.ishaAngle = i; return p; };
const CM = adhan.CalculationMethod;
const METHODS = {
  mwl: ['Muslim World League', CM.MuslimWorldLeague], kar: ['Karachi (South Asia)', CM.Karachi], uaq: ['Umm al-Qura (Saudi Arabia)', CM.UmmAlQura],
  egy: ['Egypt', CM.Egyptian], isna: ['ISNA (North America)', CM.NorthAmerica], moon: ['Moonsighting Committee', CM.MoonsightingCommittee],
  dub: ['Dubai (Gulf)', CM.Dubai], kw: ['Kuwait', CM.Kuwait], qa: ['Qatar', CM.Qatar], tur: ['Turkey', CM.Turkey], sg: ['Singapore, Malaysia, Indonesia', CM.Singapore],
  mor: ['Morocco', custom(19, 17)], alg: ['Algeria', custom(18, 17)], tun: ['Tunisia', custom(18, 18)], jor: ['Jordan', custom(18, 18)], rus: ['Russia', custom(16, 15)],
  teh: ['Tehran (Shia)', CM.Tehran]
};
const COUNTRY_METHOD = {};
Object.entries({ kar: 'BD PK IN AF LK NP MM', uaq: 'SA YE', egy: 'EG SD LY', isna: 'US CA', moon: 'GB IE', dub: 'AE OM BH', kw: 'KW', qa: 'QA', tur: 'TR', sg: 'SG MY ID BN', mor: 'MA EH', alg: 'DZ', tun: 'TN', jor: 'JO PS', rus: 'RU', teh: 'IR' })
  .forEach(([m, cs]) => cs.split(' ').forEach(c => COUNTRY_METHOD[c] = m));
const HANAFI = 'BD PK IN AF LK NP MM UZ KZ KG TJ TM'.split(' ');
// Expected first day of Ramadan 1448. South Asia usually starts a day after the Gulf. The moon decides.
const LATER_START = 'BD PK IN LK NP MM'.split(' ');
// Bangladesh: small change so Dhaka matches the Islamic Foundation's published times for 1 Ramadan 2027 (5:18 and 5:52)
const COUNTRY_ADJ = { BD: [-1, 2] };
const DAYS = 30;

const addDays = (d, n) => new Date(Date.parse(d + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10);
const dayDiff = (a, b) => Math.round((Date.parse(b + 'T00:00Z') - Date.parse(a + 'T00:00Z')) / 864e5);
const fmtDate = (d, o) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(new Date(d + 'T00:00Z'));
const _f = {};
const cityDate = (ts, tz) => (_f[tz] ??= new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })).format(ts);

function rules(s) {
  const c = s.place.cc, adj = COUNTRY_ADJ[c] || [0, 0];
  return { method: s.method || COUNTRY_METHOD[c] || 'mwl', asr: s.asr || (HANAFI.includes(c) ? 'late' : 'std'), sAdj: s.sAdj ?? adj[0], iAdj: s.iAdj ?? adj[1] };
}
const isPolar = s => Math.abs(s.place.la) > 64;
const startDate = s => addDays(LATER_START.includes(s.place.cc) ? '2027-02-09' : '2027-02-08', s.shift);
const ramDay = (d, s) => { const n = dayDiff(startDate(s), d) + 1; return n >= 1 && n <= DAYS ? n : null; };

let _t = {}, _tk = '';
function times(d, s) {
  const r = rules(s), k = JSON.stringify([s.place, r, s.shift]);
  if (k !== _tk) { _t = {}; _tk = k; }
  if (_t[d]) return _t[d];
  const [y, m, dd] = d.split('-').map(Number), at = new adhan.Coordinates(s.place.la, s.place.lo), p = METHODS[r.method][1]();
  p.madhab = r.asr === 'late' ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi;
  p.highLatitudeRule = adhan.HighLatitudeRule.recommended(at);
  p.polarCircleResolution = adhan.PolarCircleResolution.AqrabBalad;
  if (r.method === 'uaq' && ramDay(d, s)) p.adjustments.isha = 30; // Isha is 2 hours after Maghrib in Ramadan
  let t = new adhan.PrayerTimes(at, new Date(y, m - 1, dd), p);
  // The library works in UTC days. Places far from UTC (Samoa, Tonga, Kiribati) can land on the day before or after.
  const off = dayDiff(cityDate(+t.dhuhr, s.place.tz), d);
  if (off) t = new adhan.PrayerTimes(at, new Date(y, m - 1, dd + off), p);
  const iftar = +t.maghrib + r.iAdj * 6e4;
  return _t[d] = { fajr: +t.fajr, sunrise: +t.sunrise, dhuhr: +t.dhuhr, asr: +t.asr, maghrib: iftar, isha: +t.isha, sahari: +t.fajr + r.sAdj * 6e4, iftar };
}
