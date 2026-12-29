let S;
{
const $ = (q, r = document) => r.querySelector(q);
const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'ramadan.v1';
const PRAYERS = [['fajr', 'Fajr', 'Dawn prayer'], ['dhuhr', 'Dhuhr', 'Midday prayer'], ['asr', 'Asr', 'Afternoon prayer'], ['maghrib', 'Maghrib', 'Sunset prayer'], ['isha', 'Isha', 'Night prayer'], ['tar', 'Taraweeh', 'Ramadan night prayer, after Isha']];
const MARKS = { ontime: 'On time', group: 'In a group (jamaat)', late: 'Late', missed: 'Missed' };
const FAST = { yes: 'Fasted', no: 'Missed', ex: 'Excused' };
const PAGES = 604;
const ICON = {
  today: `<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>`, times: `<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>`, track: `<path d="M4 12.5 9 18 20 6"/>`, quran: `<path d="M12 7c-2-2-5-2-8-2v13c3 0 6 0 8 2 2-2 5-2 8-2V5c-3 0-6 0-8 2zM12 7v13"/>`, duas: `<path d="M11 20H8l-4-5V7a1.500 1.500 0 0 1 3 0v4l4 3zM13 20h3l4-5V7a1.500 1.500 0 0 0-3 0v4l-4 3z"/>`,
  qibla: '<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500 13.500 13.500 8.500 15.500 10.500 10.500z"/>', beads: '<circle cx="12" cy="5" r="2"/><circle cx="18" cy="8.500" r="2"/><circle cx="18" cy="15.500" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="6" cy="15.500" r="2"/><circle cx="6" cy="8.500" r="2"/>', zakat: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.700 3 3 7 3s7-1.300 7-3V7M5 12v5c0 1.700 3 3 7 3s7-1.300 7-3v-5"/>', share: `<path d="M12 15V4M8 7.500 12 3.500l4 4M6 11H5v9h14v-9h-1"/>`, mark: `<path d="M7 4h10v16l-5-4-5 4z"/>`,
  gear: '<circle cx="12" cy="12" r="3"/><path d="M10.1 5.1 10.4 2.5h3.2l.3 2.6 1.6.7 2-1.6 2.3 2.3-1.6 2 .7 1.6 2.6.3v3.2l-2.6.3-.7 1.6 1.6 2-2.3 2.3-2-1.6-1.6.7-.3 2.6h-3.2l-.3-2.6-1.6-.7-2 1.6-2.3-2.3 1.6-2-.7-1.6-2.6-.3v-3.2l2.6-.3.7-1.6-1.6-2 2.3-2.3 2 1.6z"/>', bell: `<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>`, pin: `<path d="M12 21s7-6.5 7-11.5A7 7 0 0 0 5 9.500C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>`, check: `<path d="M5 12.500 10 17.500 19 7"/>`, cross: `<path d="M7 7l10 10M17 7 7 17"/>`, dash: `<path d="M7 12h10"/>`, star: `<path d="m12 4 2.500 5.200 5.500.8-4 4 1 5.700-5-2.800-5 2.800 1-5.700-4-4 5.500-.8z"/>`, down: `<path d="m7 10 5 5 5-5"/>`
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

// ---------- Saved data (stays on this device unless the person signs in) ----------
const blank = () => ({ lang: firstLanguage(), place: null, ok: false, method: null, asr: null, shift: 0, sAdj: null, iAdj: null, h24: !!LANGUAGES[firstLanguage()].h24, theme: 'dark', mode: inFrame ? 'preview' : 'real', slot: 'day', goal: 1, guide: blankGuide(), fav: [], size: 34, script: 'madinah', reciter: 'minshawi', mean: true, stop: null, verse: null, days: 30, beads: { k: 0, n: 0 }, remind: { ...REMIND_DEFAULT }, log: { preview: null, real: {} }, made: { preview: 0, real: 0 }, seen: false });
S = blank();
const fill = o => { const b = blank(); for (const k in b) if (o[k] == null) o[k] = b[k]; return o; };
const load = () => { try { S = fill({ ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }); } catch {} if (!validLanguage(S.lang)) S.lang = firstLanguage(); S.size = +S.size || 34; };
load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); Account.soon(); return true; } catch { if (!inFrame) toast(T('Your phone’s storage is full, so this was not saved.')); return false; } };
const deviceTZ = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const ALIAS = { 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Rangoon': 'Asia/Yangon', 'Europe/Kiev': 'Europe/Kyiv' };
const tzName = z => ALIAS[z] || z;
const toPlace = (r, tz) => ({ n: r[0], cc: r[1], la: r[2], lo: r[3], tz, ...(r[6] && { d: r[6] }) });
const guessPlace = () => { const z = tzName(deviceTZ()), hit = TZ_CITY[z] ? z : Object.keys(TZ_CITY).find(k => tzName(k) === z); return hit ? toPlace(TZ_CITY[hit], hit) : { n: 'Makkah (Mecca)', cc: 'SA', la: 21.427, lo: 39.826, tz: 'Asia/Riyadh' }; };
S.place ??= guessPlace();
function readBackup(text) {
  const b = JSON.parse(text), p = b.place;
  const record = x => x && typeof x === 'object' && !Array.isArray(x);
  const integer = (x, max) => Number.isInteger(x) && Math.abs(x) <= max;
  const validLog = log => record(log) && Object.entries(log).every(([d, e]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(d) && record(e) && (e.f == null || Object.hasOwn(FAST, e.f)) &&
    (e.q == null || Number.isSafeInteger(e.q) && e.q >= 0) &&
    (e.p == null || record(e.p) && Object.values(e.p).every(v => Object.hasOwn(MARKS, v))));
  if ((Object.hasOwn(b, 'lang') && !validLanguage(b.lang)) || !p || typeof p.n !== 'string' || typeof p.cc !== 'string' || !Object.hasOwn(COUNTRIES, p.cc) || typeof p.tz !== 'string' ||
      !Number.isFinite(p.la) || Math.abs(p.la) > 90 || !Number.isFinite(p.lo) || Math.abs(p.lo) > 180 ||
      Object.hasOwn(b, 'guide') && !validGuide(b.guide) ||
      !validLog(b.log?.real) || b.log.preview != null && !validLog(b.log.preview) ||
      !Array.isArray(b.fav) || !b.fav.every(id => typeof id === 'string') || !integer(b.shift, 2) || ![1, 2, 3].includes(b.goal) ||
      typeof b.h24 !== 'boolean' || typeof b.ok !== 'boolean' || ![null, 'std', 'late'].includes(b.asr) ||
      !integer(b.size, 58) || b.size < 26 || b.method != null && !Object.hasOwn(METHODS, b.method) ||
      [b.sAdj, b.iAdj].some(x => x != null && !integer(x, 30)) ||
      !['real', 'preview'].every(k => Number.isSafeInteger(b.made?.[k]) && b.made[k] >= 0) ||
      !['now', 'sahari', 'day', 'iftar', 'night'].includes(b.slot) ||
      b.theme != null && !['dark', 'light'].includes(b.theme) ||
      Object.hasOwn(b, 'reciter') && !Object.keys(RECITERS).includes(b.reciter) ||
      b.seen != null && typeof b.seen !== 'boolean' ||
      b.days != null && ![29, 30].includes(b.days) ||
      b.script != null && !['madinah', 'indopak'].includes(b.script) || b.mean != null && typeof b.mean !== 'boolean' ||
      b.stop != null && !(integer(b.stop.n, 114) && b.stop.n > 0 && integer(b.stop.v, 286) && b.stop.v > 0 && typeof b.stop.name === 'string') ||
      b.beads != null && !(integer(b.beads.k, 2) && b.beads.k >= 0 && integer(b.beads.n, 1e6) && b.beads.n >= 0) ||
      !Object.entries(REMIND_DEFAULT).every(([k, v]) => typeof v === 'boolean' ? typeof b.remind?.[k] === 'boolean' : integer(b.remind?.[k], 90) && b.remind[k] > 0)) throw Error('Invalid backup');
  new Intl.DateTimeFormat('en', { timeZone: p.tz });
  return fill({ ...blank(), ...b, lang: b.lang ?? S.lang, mode: S.mode });
}
const currentCity = () => cityName(S.place.n, S.place.cc);
const commaDecimals = () => (1.5).toLocaleString(language().locale, { numberingSystem: 'latn' }).includes(',');
const showAmount = x => { const places = String(x).split('.')[1]?.length || 0; return (+x).toLocaleString(language().locale, { minimumFractionDigits: places, maximumFractionDigits: Math.max(2, places) }); };
const placeName = () => `${currentCity()}, ${countryName(S.place.cc)}`;
const isBn = () => S.lang === 'bn';
const surahInfo = s => !s.n ? { name: T(s.name), en: T(s.en) } : (isBn() ? bnSurah(s.n) : language().surahs?.[s.n - 1]) || s;
const duaInfo = u => u && { ...u, ...localDua(u.id) };
const zikrInfo = k => (isBn() && typeof BN_ZIKR !== 'undefined' ? BN_ZIKR[k] : language().zikr?.[k]) || ZIKR[k];
const sentenceEnd = () => isBn() ? '।' : S.lang === 'ur' ? '۔' : '.';
const bookmark = () => T`${esc(surahInfo(S.stop).name)}, verse ${S.stop.v}`;
const languageButton = (label = language().name) => `<button class="lang" data-act="lang" data-key="lang" aria-haspopup="dialog" aria-label="${T('Language')} · ${language().name}">${label}</button>`;
const languageSheet = () => head(T('Language')) + Object.entries(LANGUAGES).map(([code, l]) =>
  `<button class="link" data-act="choose" data-v="${code}" aria-pressed="${code === S.lang}"><span lang="${code}" dir="${l.rtl ? 'rtl' : 'ltr'}">${l.name}</span>${code === S.lang ? ic('check') : ''}</button>`).join('');

// ---------- Clock ----------
const V = { seg: 'fast', day: null, open: null, q: '', cc: null, qq: '', dq: '' }; // what is open on screen
let anchor = Date.now(), base = anchor;
const previewDay = () => addDays(startDate(S), 4);
function setClock() {
  anchor = Date.now();
  if (S.mode === 'real') { base = anchor; return; }
  const d = previewDay(), t = times(d, S);
  base = { now: anchor + dayDiff(cityDate(anchor, S.place.tz), d) * 864e5, sahari: t.sahari - 35 * 6e4, day: t.iftar - 134 * 6e4, iftar: t.iftar + 6e4, night: t.isha + 80 * 6e4 }[S.slot];
}
const now = () => base + (Date.now() - anchor);
const clock = ts => formatClock(ts, S);
const today = () => cityDate(now(), S.place.tz);

// ---------- Tracker log ----------
function sampleLog() {
  const s = startDate(S), P = 'ontime', G = 'group', o = {};
  [[P, G, P, G, G, G], [G, P, 'late', P, P, P], [P, P, P, 'missed', P, ''], [G, G, P, G, P, G]].forEach((p, i) => o[addDays(s, i)] = { f: ['yes', 'yes', 'ex', 'yes'][i], q: [20, 22, 12, 20][i], p: Object.fromEntries(PRAYERS.map((x, j) => [x[0], p[j]]).filter(x => x[1])) });
  o[addDays(s, 4)] = { p: { fajr: G, dhuhr: P }, q: 10 };
  return o;
}
const L = () => S.mode === 'preview' ? (S.log.preview ??= sampleLog()) : S.log.real;
const entry = d => L()[d] || {};
const edit = (d, fn) => { const e = L()[d] ??= {}; e.p ??= {}; fn(e); save(); draw(); };
const count = (fn) => Object.entries(L()).filter(([d, e]) => ramDay(d, S) && fn(e)).length;

// ---------- Where are we in the day ----------
function phase() {
  const n = now(), d = today(), r = ramDay(d, S), t = times(d, S), nx = addDays(d, 1);
  if (r) {
    if (n < t.sahari) return { k: 'sahari', d, r, a: times(addDays(d, -1), S).iftar, b: t.sahari };
    if (n < t.iftar) return { k: 'fast', d, r, a: t.sahari, b: t.iftar };
    if (n < t.iftar + 20 * 6e4) return { k: 'iftar', d, r, a: t.sahari, b: t.iftar };
    if (ramDay(nx, S)) return { k: 'night', d, r, a: t.iftar, b: times(nx, S).sahari };
    return { k: 'end', d };
  }
  if (ramDay(nx, S) === 1 && n > t.iftar) return { k: 'night', d, a: t.iftar, b: times(nx, S).sahari };
  return { k: d < startDate(S) ? 'pre' : 'end', d };
}
// ---------- Pieces ----------
const SKYLINE = '<svg class="sky" viewBox="0 0 390 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 90V70h40V52h8V34l4-8 4 8v18h8v18h60c0-24 22-32 32-46 10 14 32 22 32 46h26c0-14 10-18 16-28 6 10 16 14 16 28h30V52h8V34l4-8 4 8v18h8v18h90v20z"/></svg>';
// One small sky for each prayer: back, far hills, near hills, sun height
const SKY = { fajr: ['#5f8fa8', '#a9c9b0', '#2f6b57', 40], dhuhr: ['#f0c24b', '#f6dd8c', '#5b9a4d', 24], asr: ['#e0a05a', '#f3d3a0', '#4c8f8f', 30], maghrib: ['#c9542b', '#f0a34e', '#6b2f22', 42], isha: ['#12305f', '#2c5a94', '#0b1d3c', 24] };
const ARCH = 'M0 96V32C0 14 16 8 30 0c14 8 30 14 30 32v64z';
const arch = k => { const [a, b, c, y] = SKY[k]; return `<svg class="arch" viewBox="0 0 60 96" aria-hidden="true"><path fill="${a}" d="${ARCH}"/><circle cx="30" cy="${y}" r="8" fill="#fff4cf"/>${k === 'isha' ? `<circle cx="34" cy="21" r="7" fill="${a}"/>` : ''}<path fill="${b}" opacity=".75" d="M0 56l18-14 16 12 14-9 12 9v42H0z"/><path fill="${c}" d="M0 66l22-10 20 11 18-7v36H0z"/></svg>`; };
const pageHead = (t, sub = '') => `<div class="phead"><h1 class="page">${t}</h1>${sub && `<p>${sub}</p>`}</div>`;
function heroText(p) {
  const s = startDate(S), long = d => fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' });
  if (p.k === 'pre') { const n = dayDiff(p.d, s); return [T('Ramadan starts in'), n === 1 ? T`${n} day` : T`${n} days`, T`Expected on ${long(s)}. The moon sighting decides the final date.`]; }
  if (p.k === 'end') return guide.nextPrayer(p.d);
  if (p.k === 'iftar') return [T('It is iftar time'), T('Break your fast'), T`Iftar began at ${clock(p.b)}`];
  if (p.k === 'fast') return [T('Time left until iftar'), left(p.b - now()), T`Break your fast at ${clock(p.b)}`];
  return [T('Time left to eat and drink'), left(p.b - now()), T`Sehri ends at ${clock(p.b)}`];
}
const skyNow = p => skyAt(now(), times(p.d, S), times(addDays(p.d, -1), S), times(addDays(p.d, 1), S));
function hero(p) {
  const [a, b, c] = heroText(p), t = times(p.d, S), nx = p.k === 'night' ? times(addDays(p.d, 1), S) : t;
  const ends = p.b || p.k === 'pre' ? `<dl class="ends"><div><dt>${p.k === 'night' ? T('Next sehri ends') : T('Sehri ends')}</dt><dd>${clock(nx.sahari)}</dd></div><div><dt>${p.k === 'night' ? T('Today’s iftar') : T('Iftar')}</dt><dd>${clock(t.iftar)}</dd></div></dl>` : '';
  const btn = p.k === 'iftar' ? `<button class="pill" data-act="dua" data-v="iftar">${T('Read the iftar dua')}</button>` : p.k === 'pre' ? `<button class="pill" data-act="mode" data-v="preview">${T('See what a Ramadan day looks like')}</button>` : '';
  return `<section class="hero" data-k="${p.k}"><p class="date">${p.r ? T`${p.r} Ramadan, ` : ''}${fmtDate(p.d, { weekday: 'long', day: 'numeric', month: 'long' })}</p>${skyArc(p.k === 'iftar' ? { day: true, f: 1 } : skyNow(p))}<h1><span id="h-a">${a}</span><strong id="h-b">${b}</strong></h1><p class="${p.b ? 'vh' : 'sub'}" id="h-c">${c}</p>${btn}${SKYLINE}${ends}</section>`;
}
function prayerList(d) {
  const t = times(d, S), n = now(), e = entry(d).p || {}, isToday = d === today(), at = k => t[k] || t.isha;
  const next = isToday && nextPrayerOf(d, n, S, PRAYERS);
  const tick = (k, name) => { const m = e[k], can = at(k) <= n; return `<button class="tick ${m || ''}" data-act="tick" data-d="${d}" data-v="${k}" data-key="t${d}${k}" ${can ? '' : 'aria-disabled="true"'} aria-label="${m ? T`${T(name)}: ${T(MARKS[m])}. Change` : can ? T`${T(name)}: mark as prayed` : T`${T(name)}: not started yet`}">${m ? ic(m === 'missed' ? 'cross' : 'check') : ''}</button>`; };
  const open = PRAYERS.find(([k]) => V.open === d + k), tar = PRAYERS[5];
  const question = open && T`How did you pray ${T(open[1])}?`;
  return `${next ? `<p class="next-in">${T`${T(next[1])} in ${left(next[2] - n)}`}</p>` : ''}<ul class="arches">${PRAYERS.slice(0, 5).map(([k, name]) => `<li class="${k === next?.[0] ? 'next' : ''}">${arch(k)}<b>${T(name)}</b><time>${clock(at(k))}</time>${tick(k, name)}</li>`).join('')}</ul>
    ${ramDay(addDays(d, 1), S) ? `<div class="row">${tick('tar', tar[1])}<div class="what"><b>${T(tar[1])}</b><small>${T(e.tar ? MARKS[e.tar] : tar[2])}</small></div></div>` : ''}
    ${open ? `<div class="chips" role="group" aria-label="${question}"><b>${question}</b>${Object.entries(MARKS).map(([v, l]) => `<button data-act="mark" data-d="${d}" data-p="${open[0]}" data-v="${v}" data-key="m${open[0]}${v}" aria-pressed="${e[open[0]] === v}">${T(l)}</button>`).join('')}<button data-act="mark" data-d="${d}" data-p="${open[0]}" data-v="" data-key="m${open[0]}x">${T('Clear')}</button></div>` : ''}`;
}
const full = p => { const e = entry(p.d), done = PRAYERS.slice(0, 5).every(([k]) => e.p?.[k] && e.p[k] !== 'missed'); return done && (!p.r || e.f === 'yes' || e.f === 'ex'); };
function fastAsk(d, title) {
  const f = entry(d).f;
  return `<div class="ask"><h2>${title}</h2><div class="three" role="group">${Object.entries(FAST).map(([v, l]) => `<button data-act="fast" data-d="${d}" data-v="${v}" data-key="f${d}${v}" aria-pressed="${f === v}" class="${v}">${ic({ yes: 'check', no: 'cross', ex: 'dash' }[v])}${T(l)}</button>`).join('')}</div><p class="note">${T('Excused means illness, travel, a period or another valid reason.')}</p></div>`;
}
const quranTotal = () => Object.entries(L()).reduce((n, [d, e]) => n + (ramDay(d, S) ? e.q || 0 : 0), 0);
function quranPlan() {
  const d = today(), day = Math.min(daysOf(S), Math.max(1, dayDiff(startDate(S), d) + 1)), done = quranTotal(), t = entry(d).q || 0, all = PAGES * S.goal;
  return { d, done, t, all, target: Math.max(0, Math.ceil((all - (done - t)) / (daysOf(S) - day + 1))) };
}
const bold = text => `<b>${esc(text)}</b>`;
function quranBox(full) {
  const q = quranPlan(); if (!ramDay(q.d, S)) q.target = 0;
  const pct = q.target ? Math.min(100, q.t / q.target * 100) : 100;
  return `<div class="quran"><h2>${T('Quran reading today')}</h2><p class="big">${q.target ? T`${bold(digits(q.t))} of ${q.target} pages` : T`${bold(digits(q.t))} pages`}</p>${q.target ? `<div class="steps" role="img" aria-label="${T`${Math.round(pct)} percent of today’s pages`}"><i style="width:${pct}%"></i></div>` : ''}
   <div class="step"><button data-act="q" data-v="-1" data-key="q-1">${T('Take 1 off')}</button><button data-act="q" data-v="1" data-key="q1">${T('Add 1 page')}</button><button data-act="q" data-v="5" data-key="q5">${T('Add 5')}</button></div>
   ${full ? '' : S.stop ? `<button class="solid wide" data-act="resume" data-key="go">${T`Continue ${esc(surahInfo(S.stop).name)}, verse ${S.stop.v}`}</button>` : `<a class="solid wide btn" href="#quran">${T('Read the Quran')}</a>`}
   ${full ? `<p class="big total">${T`${bold(digits(q.done))} of ${q.all} pages this Ramadan`}</p><div class="bar"><i style="width:${Math.min(100, q.done / q.all * 100)}%"></i></div><p>${T`That is about juz ${Math.min(30 * S.goal, Math.floor(q.done / (PAGES / 30)) + 1)}. If you miss a day, the daily number changes so you can still finish.`}</p><label for="goal">${T('I want to finish the Quran')}</label><select id="goal" data-set="goal">${[1, 2, 3].map(n => `<option value="${n}" ${S.goal === n ? 'selected' : ''}>${T(['once', 'twice', 'three times'][n - 1])}</option>`).join('')}</select>` : ''}</div>`;
}

// One short verse a day. It pulses when the app opens, then rests, and stays still once read.
function verseButton(p) {
  const x = verseOf(today()), seen = S.verse === today();
  if (!seen) V.pulse ||= Date.now();
  const rest = seen || p.k === 'iftar'; // at iftar the dua comes first
  return `<button class="ayah ${seen ? 'seen' : ''} ${rest ? '' : 'pulse'}" ${rest ? '' : `style="--ago:${V.pulse - Date.now()}ms"`} data-act="ayah" data-key="ayah"><i>${ic(seen ? 'check' : 'quran')}</i><span><b>${T('Verse of the day')}</b><small>${T(x.theme)}</small></span>${ic('down')}</button>`;
}
function ayahSheet() {
  const x = verseOf(V.ayah), indo = S.script === 'indopak' && INDO, text = S.lang === 'ar' ? '' : x[S.lang];
  return head(T('Verse of the day')) + `<div class="verse daily"><p class="theme">${T(x.theme)}</p><p class="ar ${indo ? 'indo' : ''}" lang="ar" dir="rtl" style="font-size:${S.size / 16}rem">${indo ? keepEnd(x.indo) : esc(x.ar)}</p>${text ? `<p class="said" style="${readSize()}">${esc(text)}</p>` : ''}<p class="from">${verseName(x)}</p></div>
   <button class="solid wide" data-act="card" data-v="verse">${ic('share')}${T('Share this verse')}</button><button class="wide" data-act="verse" data-v="${x.n}:${x.v}">${ic('quran')}${T('Read it in the surah')}</button>
   ${language().edition ? editionNote() : ''}<p class="note">${quranCredit()}</p>`;
}
const verseName = x => `${esc(surahInfo(x).name)} ${digits(x.n)}:${digits(x.v)}`;
// Translations are shared whole or not at all, so one with footnotes stays off the picture.
function verseCard() {
  const x = verseOf(V.ayah || today()), text = S.lang === 'ar' ? '' : x[S.lang], whole = text && !/\[/.test(text), by = S.lang === 'en' ? 'Pickthall' : `QuranEnc.com ${language().edition?.[2]}`;
  return { t: T('Verse of the day'), ar: x.ar, en: whole ? text : '', source: `${surahInfo(x).name} ${digits(x.n)}:${digits(x.v)}${whole ? ' · ' + by : ''}` };
}

const polarNote = () => isPolar(S) ? `<p class="polar"><b>${T('Your city is very far north or south.')}</b> ${T('Day and night are unusual there, so these times are estimates. Please follow your local mosque.')}</p>` : '';

// ---------- Screens ----------
const VIEWS = {
  today() {
    const p = phase(), tz = deviceTZ(), date = new Date(), away = tzName(S.place.tz) !== tzName(tz) && date.toLocaleString('en', { timeZone: S.place.tz }) !== date.toLocaleString('en', { timeZone: tz });
    const before = k => S.remind[k] ? T`${S.remind[k + 'Min']} min before` : T('off');
    const loc = !S.ok ? `<div class="tell"><p><b>${T`Is ${esc(placeName())} right?`}</b> ${T('All times and alarms depend on it.')}</p><div><button class="solid" data-act="okplace">${T('Yes')}</button><button data-act="place">${T('Change city')}</button></div></div>`
      : away ? `<div class="tell"><p><b>${T('Your phone is in another time zone.')}</b> ${T`These times are for ${esc(placeName())}.`}</p><div><button data-act="place">${T('Change city')}</button></div></div>` : '';
    return hero(p) + `<div class="wrap">${loc}${verseButton(p)}<div class="two"><section class="card"><h2>${T('Today’s prayers')}</h2>${polarNote()}${prayerList(p.d)}${full(p) ? `<p class="good">${ic('check')}${T('Today is complete. May Allah accept it.')}</p>` : ''}<p class="note">${T('Tap the circle after you pray. Times are calculated, so please check them with your local mosque.')}</p></section>
      <div class="side"><div class="quick">${[['qibla', 'Qibla'], ['beads', 'Tasbih'], ['zakat', 'Zakat'], ['share', 'Share']].map(([k, l]) => `<button data-act="${k}" data-key="quick-${k}"><span>${ic(k)}</span>${T(l)}</button>`).join('')}</div>${guide.row(p)}${p.r ? fastAsk(p.d, T('Are you fasting today?')) : ''}${p.k === 'end' ? '' : `${quranBox()}<button class="link" data-act="remind">${ic('bell')}<span><b>${Push.state() === 'on' ? T('Reminders are on') : T('Set sehri and iftar alarms')}</b><small>${T`Sehri ${before('sahari')}, iftar ${before('iftar')}`}</small></span></button>`}</div></div></div>`;
  },
  times() {
    const s = startDate(S), td = today(), max = 16 * 36e5;
    return pageHead(T('Ramadan timetable'), T`For ${bold(placeName())}. Tap a day to see all prayer times.`) + `<div class="wrap"><div class="acts"><button class="solid" data-act="remind">${ic('bell')}${T('Set alarms')}</button><button data-act="place">${T('Change city')}</button></div>
     ${cardActions()}
     ${polarNote()}<div class="month card"><div class="mh"><span>${T('Day')}</span><span>${T('Sehri ends')}</span><span></span><span>${T('Iftar')}</span></div>${Array.from({ length: daysOf(S) }, (_, i) => {
      const d = addDays(s, i), t = times(d, S), len = t.iftar - t.sahari;
      return `<details class="${d === td ? 'now' : ''}" ${d === td ? 'id="now"' : ''}><summary data-key="day${i}"><span class="dn"><b>${digits(i + 1)}</b><small>${fmtDate(d, { weekday: 'short' })}<br>${fmtDate(d, { day: 'numeric', month: 'short' })}</small></span><time><span class="vh">${T('Sehri ends')}</span> ${clock(t.sahari)}</time><span class="len"><i style="width:${len / max * 100}%"></i><small>${left(len, true)}</small></span><time><span class="vh">${T('Iftar')}</span> ${clock(t.iftar)}</time></summary><dl>${PRAYERS.slice(0, 5).map(([k, n]) => `<div><dt>${T(n)}</dt><dd>${clock(t[k])}</dd></div>`).join('')}</dl></details>`;
    }).join('')}</div><p class="note">${T`Day 30 happens only if the new moon is not seen the evening before.`} ${rules(S).official ? T`Sehri and iftar follow the Islamic Foundation Bangladesh timetable for ${esc(cityName(districtOf(S.place), 'BD'))} district.` : T`Times are calculated with the ${esc(methodName(rules(S).method))} method. Your mosque may differ by a few minutes.`}</p></div>`;
  },
  track() {
    const seg = [['fast', 'Fasting'], ['salat', 'Salat'], ['quran', 'Quran']], s = startDate(S), td = today(), n = Math.min(daysOf(S), dayDiff(s, td) + 1);
    let body = '';
    if (V.seg === 'fast') {
      const c = k => count(e => e.f === k), owe = Math.max(0, c('no') + c('ex') - S.made[S.mode]), sel = V.day && ramDay(V.day, S) ? V.day : ramDay(td, S) ? td : s;
      body = `<div class="two"><section class="card over"><p>${T('Days fasted')}</p><strong class="huge">${digits(c('yes'))}</strong><p class="note">${T`${c('ex')} excused, ${c('no')} missed`}</p>
       <div class="moon">${Array.from({ length: daysOf(S) }, (_, i) => { const d = addDays(s, i), f = entry(d).f; return `<button class="dot ${f || ''} ${d === td ? 'today' : ''}" data-act="day" data-v="${d}" data-key="d${d}" aria-pressed="${d === sel}" ${d > td ? 'aria-disabled="true" tabindex="-1"' : ''} aria-label="${f ? T`Day ${i + 1}, ${T(FAST[f])}` : T`Day ${i + 1}`}"><small>${digits(i + 1)}</small>${f ? ic({ yes: 'check', no: 'cross', ex: 'dash' }[f]) : ''}</button>`; }).join('')}</div></section>
       <div class="side">${sel <= td ? fastAsk(sel, T`Day ${ramDay(sel, S)}, ${fmtDate(sel, { weekday: 'long', day: 'numeric', month: 'long' })}`) : `<div class="ask"><h2>${T('Ramadan has not started')}</h2><p>${T('You can mark your fasts here from day 1.')}</p></div>`}
       <div class="ask"><h2>${T`Fasts to make up: ${owe}`}</h2><p>${T('Missed and excused days are added here.')}</p><div class="step"><button data-act="made" data-v="1" data-key="made1" ${owe ? '' : 'disabled'}>${T('I made one up')}</button>${S.made[S.mode] ? `<button data-act="made" data-v="-1" data-key="made-1">${T('Undo')}</button>` : ''}</div><p class="note">${T('Some people give fidya instead of making up a fast. Ask a scholar you trust.')}</p></div></div></div>`;
    } else if (V.seg === 'salat') {
      const first = n >= 1 ? s : addDays(td, -6), len = Math.max(1, dayDiff(first, td) + 1), sel = V.day && V.day <= td && V.day >= first ? V.day : td;
      const c = (...k) => Object.entries(L()).reduce((a, [d, e]) => a + (d >= first && d <= td ? Object.values(e.p || {}).filter(v => k.includes(v)).length : 0), 0);
      const five = d => PRAYERS.slice(0, 5).filter(p => (entry(d).p || {})[p[0]] && entry(d).p[p[0]] !== 'missed').length;
      body = `<div class="strip" id="strip">${Array.from({ length: len }, (_, i) => { const d = addDays(first, i); return `<button data-act="day" data-v="${d}" data-key="s${d}" aria-pressed="${d === sel}"><small>${fmtDate(d, { weekday: 'short' })}</small><b>${digits(ramDay(d, S) || fmtDate(d, { day: 'numeric' }))}</b><small>${T`${five(d)} of 5`}</small></button>`; }).join('')}</div>
       <div class="stats"><div><b>${digits(c('ontime', 'group'))}</b>${T('On time')}</div><div><b>${digits(c('late'))}</b>${T('Late')}</div><div><b>${digits(c('missed'))}</b>${T('Missed')}</div></div><p class="note since">${T`Counted from ${fmtDate(first, { day: 'numeric', month: 'long' })} until today.`}</p>
       <section class="card narrow"><h2>${sel === td ? T('Today') : fmtDate(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>${prayerList(sel)}<p class="note">${T('Tap a circle to mark a prayer. Then choose how you prayed, or that you missed it.')}</p></section>`;
    } else body = `<section class="narrow">${quranBox(true)}</section>`;
    return pageHead(T('My Ramadan')) + `<div class="wrap"><div class="seg" role="group" aria-label="${T('Tracker')}">${seg.map(([k, l]) => `<button data-act="seg" data-v="${k}" data-key="g${k}" aria-pressed="${V.seg === k}">${T(l)}</button>`).join('')}</div>${body}<p class="note">${T('What you mark stays on this phone, unless you sign in or share a backup.')}</p></div>`;
  },
  quran() {
    return pageHead(T('Quran'), S.stop ? '' : T('All 114 surahs with their meanings.')) + `<div class="wrap">${S.stop ? `<button class="link go" data-act="resume" data-key="resume">${ic('mark')}<span><b>${T('Continue reading')}</b><small>${bookmark()}</small></span></button>` : ''}
     <label for="qfind">${T('Find a surah')}</label><input id="qfind" type="search" autocomplete="off" placeholder="${T('Name or number, like Yasin or 36')}" value="${esc(V.qq)}"><div class="surahs card" id="qlist">${surahList()}</div>
     <p class="note">${quranCredit()}</p></div>`;
  },
  duas() {
    return pageHead(T('Duas and surahs'), T('Large Arabic text with vowel marks and meanings.')) + `<div class="wrap">
      <label for="dfind">${T('Find a dua')}</label><input id="dfind" type="search" autocomplete="off" placeholder="${T('Search duas and short surahs')}" value="${esc(V.dq)}">
      <p class="note">${T('No scholar has checked these duas and meanings yet. Each one shows its source, so you can ask someone you trust.')}</p><div id="dlist">${duaList()}</div></div>`;
  }
};
function duaList() {
  const groups = [['Iftar', 'Iftar'], ['Food', 'Eating'], ['Fasting', 'While fasting'], ['Night', 'Night prayer and Laylat al-Qadr'], ['Salat', 'After salat'], ['Quran', 'Duas from the Quran']];
  const query = plain(V.dq);
  const duas = DUAS.filter(u => !query || [u.t, u.w, u.tr, u.en, u.s, u.c, u.ar, T(u.s), ...Object.values(localDua(u.id) || {}), ...Object.values(bnDua(u.id) || {})].some(v => plain(v).includes(query))).map(duaInfo);
  const short = SURAHS.filter(s => matchesSurah(s, query)).map(s => ({ ...s, ...surahInfo(s) }));
  const item = x => `<button class="link" data-act="dua" data-v="${x.id}" data-key="u${x.id}"><span><b>${esc(x.t || x.name)}</b><small>${esc(x.w || x.en)}</small></span>${S.fav.includes(x.id) ? ic('star') : ''}</button>`;
  const group = (name, list, render = item) => list.length ? `<h2>${T(name)}</h2><div class="cards">${list.map(render).join('')}</div>` : '';
  return group('Saved', [...duas, ...short].filter(x => S.fav.includes(x.id))) +
    groups.map(([c, l]) => group(l, duas.filter(x => x.c === c))).join('') +
    group('Short surahs', short, x => x.n ? `<button class="link" data-act="surah" data-v="${x.n}" data-key="u${x.id}"><span><b>${esc(x.name)}</b><small>${T`${esc(x.en)}, ${x.v.length} verses`}</small></span></button>` : item(x)) ||
    `<p>${T('No matching duas or surahs.')}</p>`;
}

// ---------- Pop-up sheets ----------
const sheet = $('#sheet');
const recitation = createRecitation(sheet, { ic, ICON, esc, save });
let sheetDraw = null, openerKey;
sheet.addEventListener('close', () => {
  if (V.setup && S.ok && Push.installEvent) setTimeout(askInstall, 1200); // set-up is done, so offer the Home Screen
  V.setup = 0;
  if (!sheet.open && history.state?.sheet) history.back(); // closed with the button, so drop the step made for Back
  if (!sheet.open && openerKey && (document.activeElement === document.body || sheet.contains(document.activeElement))) $(openerKey)?.focus({ preventScroll: true });
});
const openSheet = (fn, reading) => { recitation.open(reading); sheetDraw = fn; verseNow = null; drawSheet(); if (!sheet.open) { sheet.showModal(); if (!inFrame) history.pushState({ sheet: 1 }, ''); } sheet.scrollTop = 0; };
const drawSheet = () => {
  const el = document.activeElement, key = el.dataset.key;
  const selector = key ? `[data-key="${CSS.escape(key)}"]` : el.id ? '#' + CSS.escape(el.id) : `[data-act="${el.dataset.act}"]`;
  const y = sheet.scrollTop, place = verseNow; sheet.innerHTML = sheetDraw();
  recitation.draw();
  if (sheet.open) { ($(selector, sheet) || $('.sh button', sheet)).focus({ preventScroll: true }); sheet.scrollTop = y; keepVerse(place); }
};
// Turning the phone or changing the text size moves every line. Remember the verse at the top and go back to it.
let verseNow = null;
const verseTop = () => sheet.getBoundingClientRect().top + ($('.sh', sheet)?.offsetHeight || 0);
const keepVerse = p => {
  const el = p && document.getElementById(p.id); if (!el || !sheet.contains(el)) return;
  const r = el.getBoundingClientRect(); sheet.scrollTop += r.top + r.height * p.part - verseTop(); verseNow = p;
};
sheet.addEventListener('scroll', () => {
  const top = verseTop(), el = document.elementFromPoint(innerWidth / 2, top + 12)?.closest('.verse[id]'), r = el?.getBoundingClientRect();
  if (r || sheet.scrollTop < 40) verseNow = r ? { id: el.id, part: (top - r.top) / r.height } : null;
}, { passive: true });
addEventListener('resize', () => { const p = verseNow; if (sheet.open && p) requestAnimationFrame(() => keepVerse(p)); });
const head = t => `<div class="sh"><h2 id="sheet-title">${t}</h2><button data-act="close" aria-label="${T('Close')}">${ic('cross')}</button></div>`;
const readSize = () => `font-size:${(1.0625 * Math.max(1, S.size / 34)).toFixed(3)}rem`; // sound and meaning grow with the Arabic

function duaSheet(id) {
  const q = SURAHS.find(x => x.id === id), original = DUAS.find(x => x.id === id), bis = q && madinahOpening(q);
  const tools = `<div class="tools"><button data-act="size" data-v="-4" data-key="z-" aria-label="${T('Smaller text')}">${T('A−')}</button><button data-act="size" data-v="4" data-key="z+" aria-label="${T('Larger text')}">${T('A+')}</button><button data-act="fav" data-v="${id}" data-key="fav" aria-pressed="${S.fav.includes(id)}">${ic('star')}${S.fav.includes(id) ? T('Saved') : T('Save')}</button><button data-act="copy" data-v="${id}">${T('Copy')}</button></div>`;
  const ar = t => `<p class="ar" lang="ar" dir="rtl" style="font-size:${S.size / 16}rem">${t}</p>`;
  if (q) {
    const info = surahInfo(q);
    return head(esc(info.name)) + `<p>${esc(info.en)}${q.note ? sentenceEnd() + ' ' + T(q.note) : ''}</p>${tools}${meaningNotice(q.n || 2)}${bis ? ar(esc(bis)) : ''}
      ${q.v.map((v, i) => `<div class="verse">${ar(esc(i ? v[0] : v[0].slice(bis.length)) + (q.v.length > 1 ? ` <span class="num">${verseNumber(i + 1)}</span>` : ''))}${meaning(q.n || 2, q.n ? i : 254, v)}</div>`).join('')}
      <p class="note">${quranCredit()}</p>`;
  }
  const u = duaInfo(original), grade = localDua(id)?.g;
  const labels = { Sound: T('Graded sound.'), Weak: T('Graded weak.'), Quran: T('From the Quran.') };
  const status = grade && original.g !== 'Quran' ? grade + sentenceEnd() : labels[original.g] || T('Grade not checked yet.');
  return head(esc(u.t)) + `<p>${esc(u.w)}</p>${tools}${ar(u.ar)}${u.tr ? `<h3>${T('How to say it')}</h3><p class="tr" dir="auto" style="${readSize()}">${esc(u.tr)}</p>` : ''}${u.en ? `<h3>${T('What it means')}</h3><p style="${readSize()}">${esc(u.en)}</p>` : ''}<h3>${T('Where it comes from')}</h3><p>${esc(T(u.s))}${sentenceEnd()} ${status}</p>
    ${cardButton(id)}`;
}
async function openDua(id) {
  if (SURAHS.some(q => q.id === id)) await loadMeanings();
  openSheet(() => duaSheet(id), duaReading(id));
}

// ---------- Quran ----------
// Each row holds Tanzil Arabic, the quran-json guide and Pickthall. See docs/quran-text-source.md.
// Keep the opening in the stored verse. Only split it when drawing the Madinah text.
let QURAN = null, INDO = null, meanings = null, loadingMeanings;
const loadJson = async u => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); };
async function loadMeanings() {
  const lang = S.lang;
  if (!language().edition || meanings?.lang === lang) return;
  if (loadingMeanings?.lang === lang) return loadingMeanings.promise;
  const promise = loadJson(`data/quran-${lang}.json`).then(data => {
    if (S.lang === lang && Array.isArray(data) && data.length === 114 && data.every(verses =>
      Array.isArray(verses) && verses.length && verses.every(t => typeof t === 'string' && t.trim()))) meanings = { lang, data };
  }).catch(() => {}).finally(() => { if (loadingMeanings?.lang === lang) loadingMeanings = null; });
  loadingMeanings = { lang, promise };
  return promise;
}
const verseNumber = n => isBn() ? digits(n) : n.toLocaleString('ar-EG');
function translatedVerses(n) {
  const verses = meanings?.lang === S.lang ? meanings.data[n - 1] : null;
  if (QURAN && verses?.length !== QURAN[n - 1].v.length) return null;
  if (n === 2 && !verses?.[254]) return null; // Ayat al-Kursi also opens without the full reader.
  return verses;
}
function meaningNotice(n) {
  if (S.lang === 'ar') return '';
  if (!language().edition) return `<p class="note">${T('The pronunciation guide is computer generated. It may contain mistakes.')}</p>`;
  if (!translatedVerses(n)) return `<p class="polar">${T('Translation unavailable. Showing English instead.')}</p>`;
  return editionNote();
}
function editionNote() {
  const [id, author, version] = language().edition;
  const publisher = `<a href="https://quranenc.com/${S.lang}/browse/${id}">${T('QuranEnc.com')}</a>`;
  return `<p class="note">${T`Translation by ${author} · Published by Encyclopedia of the Noble Quran (${publisher}) · Version ${version}`}</p>`;
}
function meaning(n, i, [, tr, en]) {
  if (S.lang === 'ar') return '';
  if (S.lang === 'en') return `<p class="tr" style="${readSize()}">${esc(tr)}</p><p style="${readSize()}">${esc(en)}</p>`;
  const text = translatedVerses(n)?.[i];
  return text ? `<p style="${readSize()}">${esc(text)}</p>` : `<p lang="en" dir="ltr" style="${readSize()}">${esc(en)}</p>`;
}
async function loadQuran() {
  if (!QURAN) QURAN = await loadJson('data/quran.json');
  if (S.script === 'indopak' && !INDO) try { INDO = await loadJson('data/quran-indopak.json'); } catch { toast(T('IndoPak style needs internet the first time. Showing Madinah style.')); }
}
const noQuran = () => toast(T('The Quran did not load. Check your internet and try again.'));
// Search accepts both common spellings, e.g. ইয়াসীন and ইয়াসিন.
const plain = x => asciiDigits(norm(x)).replace(/ী/g, 'ি').replace(/ূ/g, 'ু').replace(/[\u064b-\u065f\u0670]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9\u0600-\u06ff\u0980-\u09ff]/g, '');
function matchesSurah(s, q) {
  const bn = bnSurah(s.n), local = surahInfo(s);
  return !q || String(s.n) === q || [s.name, s.en, local.name, local.en, bn?.name, bn?.en, ...(s.n === 36 ? ['یاسین', 'یٰسین', 'ياسين'] : []), ...(!s.n ? [BN[s.name], BN[s.en]] : [])].some(v => v && (plain(v).includes(q) || surahSpelling(plain(v)).includes(surahSpelling(q))));
}
function surahList() {
  if (!QURAN) return `<p>${T('Loading…')}</p>`;
  const q = plain(V.qq);
  return QURAN.filter(s => !V.qq.trim() || q && matchesSurah(s, q)).map(s => {
    const info = surahInfo(s);
    return `<button class="link" data-act="surah" data-v="${s.n}" data-key="s-${s.n}"><b class="no">${digits(s.n)}</b><span><b>${esc(info.name)}</b><small>${T`${esc(info.en)}, ${s.v.length} verses`}</small></span></button>`;
  }).join('') || `<p>${T('No surah found. Try its number, from 1 to 114.')}</p>`;
}
function quranSheet(n) {
  const s = QURAN[n - 1], indo = S.script === 'indopak' && INDO, ar = (t, no) => `<p class="ar ${indo ? 'indo' : ''}" lang="ar" dir="rtl" style="font-size:${S.size / 16}rem">${t}${no && !indo ? ` <span class="num">${verseNumber(no)}</span>` : ''}</p>`;
  const info = surahInfo(s), bis = madinahOpening(s);
  return head(esc(info.name)) + `<p>${T`${esc(info.en)}. Surah ${n}, ${s.v.length} verses.`}</p>${S.mean ? meaningNotice(n) : ''}
   <div class="tools"><button data-act="size" data-v="-4" data-key="z-" aria-label="${T('Smaller text')}">${T('A−')}</button><button data-act="size" data-v="4" data-key="z+" aria-label="${T('Larger text')}">${T('A+')}</button>${S.lang === 'ar' ? '' : `<button data-act="mean" data-key="mean" aria-pressed="${S.mean}">${T('Meaning')}</button>`}<label class="vh" for="script">${T('Arabic style')}</label><select id="script" data-key="script" data-set="script"><option value="madinah" ${indo ? '' : 'selected'}>${T('Madinah style')}</option><option value="indopak" ${indo ? 'selected' : ''}>${T('IndoPak style')}</option></select></div>${language().tafsir ? `<p class="note">${T('Tap a verse to read its tafsir.')}</p>` : ''}
   ${indo && n === 1 ? `<p class="note">${T('IndoPak prints number this surah differently: Bismillah has no number, and the last verse is split in two. The buttons use the Madinah numbers.')}</p>` : ''}${indo && n !== 1 && n !== 9 ? ar(BISMILLAH_INDO()) : bis ? ar(esc(bis)) : ''}
   ${s.v.map((verse, i) => { const on = S.stop?.n === n && S.stop.v === i + 1; return `<div class="verse" id="v${i + 1}" ${language().tafsir ? `data-act="tafsir" data-v="${n}:${i + 1}"` : ''}>${ar(indo ? keepEnd(INDO[n - 1][i]) : esc(i ? verse[0] : verse[0].slice(bis.length)), i + 1)}${S.mean ? meaning(n, i, verse) : ''}<button class="stop" data-act="stop" data-n="${n}" data-v="${i + 1}" data-key="stop${i + 1}" aria-pressed="${on}">${ic('mark')}${on ? T('I stopped here') : T`Stop at ${i + 1}`}</button>${language().tafsir ? `<button class="stop" data-act="tafsir" data-v="${n}:${i + 1}" data-key="taf${i + 1}" aria-expanded="${V.taf?.key === `${n}:${i + 1}`}">${ic('quran')}${T('Tafsir')}</button>` : ''}</div>${tafsirBox(n, i + 1)}`; }).join('')}
   ${n < 114 ? `<button class="solid wide" data-act="surah" data-v="${n + 1}">${T`Next: ${esc(surahInfo(QURAN[n]).name)}`}</button>` : ''}`;
}
const keepEnd = t => esc(t).replace(/(\S+ \u06dd\S*)$/, '<span class="nw">$1</span>'); // the verse mark stays beside the last word
const BISMILLAH_INDO = () => esc(INDO[0][0]).replace(/[\s\u00a0]*[\u06dd\u0660-\u0669\u06f0-\u06f9]+[^]*$/, '');
async function openSurah(n, v) {
  try { await Promise.all([loadQuran(), loadMeanings()]); } catch { return noQuran(); }
  V.taf = null;
  openSheet(() => quranSheet(n), { n, start: v });
  if (v > 1) requestAnimationFrame(() => requestAnimationFrame(() => { const el = $('#v' + v, sheet); $('.stop', el)?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'start' }); }));
}

// ---------- Tafsir ----------
// Al-Mukhtasar is a file in the app, so it works offline. Ahsanul Bayan (Bangla) is only shown live:
// Quran Foundation's terms do not allow a copy in this repository or in the app. See docs/tafsir-source.md.
let TAFSIR = null;
async function loadTafsir() {
  const lang = S.lang;
  if (TAFSIR?.lang !== lang) { const data = await loadJson(`data/tafsir-${lang}.json`); TAFSIR = { lang, data }; }
}
async function loadAhsan(key) {
  const r = await fetch('https://api.quran.com/api/v4/tafsirs/165/by_ayah/' + key, { signal: AbortSignal.timeout(15000), cache: 'no-store' });
  if (!r.ok) throw Error('Ahsanul Bayan ' + r.status);
  const { body } = new DOMParser().parseFromString((await r.json()).tafsir.text, 'text/html'); // read as plain text, never as page code
  const parts = [...body.childNodes].map(x => x.textContent.trim()).filter(Boolean);
  if (!parts.length) throw Error('Ahsanul Bayan is empty');
  return parts;
}
function tafsirBox(n, i) {
  const open = V.taf; if (open?.key !== `${n}:${i}` || !language().tafsir) return '';
  const [id, title, version] = language().tafsir, raw = TAFSIR?.lang === S.lang && TAFSIR.data[n - 1]?.[i - 1], text = raw && S.lang === 'bn' ? repairBangla(raw) : raw, size = `style="${readSize()}"`;
  const publisher = `<a href="https://quranenc.com/${S.lang}/browse/${id}/${n}#${i}">${T('QuranEnc.com')}</a>`;
  const more = S.lang !== 'bn' ? '' : Array.isArray(open.more) ? `<h3>${AHSAN.title}</h3>${open.more.map(p => `<p ${size}>${esc(p)}</p>`).join('')}${open.more.length < 2 ? `<p class="note">${AHSAN.none}</p>` : ''}<p class="note">${AHSAN.credit} <a href="https://quran.com/bn/${n}:${i}/tafsirs/bn-tafsir-ahsanul-bayaan">Quran.com</a></p>`
    : `${open.more === 'fail' ? `<p class="polar" role="status">${AHSAN.fail}</p>` : ''}<button data-act="ahsan" data-key="ahsan" ${open.more === 'wait' ? 'aria-disabled="true"' : ''}>${open.more === 'wait' ? T('Loading…') : AHSAN.open}</button>`;
  return `<div class="taf" id="taf" role="region" aria-label="${T`Tafsir of verse ${i}`}">${text ? `<p ${size}>${esc(text)}</p><p class="note">${T`${title} · Published by Encyclopedia of the Noble Quran (${publisher}) · Version ${version}`}${text !== raw ? ' ' + AHSAN.repaired : ''}</p>${more}`
    : `<p role="status">${open.fail ? T('The tafsir did not load. Check your internet and try again.') : T('Loading…')}</p>`}</div>`;
}

// ---------- Qibla, tasbih, zakat ----------
let compassOff = null, heading = null;
function qiblaSheet() {
  const b = qibla(S.place.la, S.place.lo), turn = heading == null ? 0 : -heading;
  return head(T('Qibla')) + `<p id="q-say" class="q-say" role="status">${qiblaSay(b)}</p>
   <svg class="dial" viewBox="0 0 200 200" role="img" aria-label="${T`Qibla is ${Math.round(b)} degrees from north`}"><path class="top" d="M100 2l7 11H93z"/><g id="dial" style="transform:rotate(${turn}deg)"><circle cx="100" cy="104" r="84"/>${[['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(([l, a]) => `<text x="100" y="52" transform="rotate(${a} 100 104)">${T(l)}</text>`).join('')}<g transform="rotate(${b} 100 104)"><path class="hand" d="M100 60l10 44H90z"/><path class="kaaba" d="M90 12h20v20H90z"/><path class="band" d="M90 17h20v3.500H90z"/></g><circle class="hub" cx="100" cy="104" r="5"/></g></svg>
   ${compassOff ? '' : `<button class="solid wide" data-act="compass" data-key="compass">${ic('qibla')}${T('Use my phone’s compass')}</button>`}
   <p class="note">${T`From ${esc(placeName())}, about ${Math.round(qiblaKm(S.place.la, S.place.lo)).toLocaleString(language().locale)} km from the Kaaba. Hold your phone flat and away from metal. If you can, compare with a mosque nearby.`}</p>`;
}
function qiblaSay(b) {
  if (heading == null) return T`Face ${bold(digits(Math.round(b)) + '°')} from north, towards the ${bold(compassWord(b, T))}.`;
  const d = ((b - heading + 540) % 360) - 180;
  return Math.abs(d) < 5 ? `<b>${T('You are facing the Qibla.')}</b>` : T`Turn ${bold(digits(Math.abs(Math.round(d))) + '°')} to your ${bold(d > 0 ? T('right') : T('left'))}.`;
}
async function startCompass() {
  const D = window.DeviceOrientationEvent;
  try { if (D?.requestPermission && await D.requestPermission() !== 'granted') return toast(T('Compass was not allowed.')); } catch { return toast(T('Compass is not available here.')); }
  if (!sheet.open || sheetDraw !== qiblaSheet) return;
  const type = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  const on = e => {
    const h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha + (screen.orientation?.angle || 0) : null);
    if (h == null || !sheet.open || sheetDraw !== qiblaSheet) return;
    heading = (h + 360) % 360; const dial = $('#dial'), b = qibla(S.place.la, S.place.lo), say = qiblaSay(b);
    dial.style.transform = `rotate(${-heading}deg)`; if ($('#q-say').innerHTML !== say) $('#q-say').innerHTML = say;
  };
  addEventListener(type, on); compassOff = () => { removeEventListener(type, on); compassOff = heading = null; };
  setTimeout(() => { if (heading == null && compassOff) { compassOff(); if (sheet.open && sheetDraw === qiblaSheet) { drawSheet(); toast(T('No compass found on this device. Use the direction shown.')); } } }, 2500);
  drawSheet();
}
sheet.addEventListener('close', () => compassOff?.());

const beadsSheet = () => {
  const { k, n } = S.beads, z = ZIKR[k], done = n >= z.goal;
  return head(T('Tasbih')) + `<div class="seg words" role="group" aria-label="${T('Words')}">${ZIKR.map((x, i) => `<button data-act="zikr" data-v="${i}" data-key="zk${i}" aria-pressed="${i === k}">${zikrInfo(i).name}</button>`).join('')}</div>
   <p class="ar mid" lang="ar" dir="rtl" style="font-size:${S.size / 16}rem">${z.ar}</p><p class="mid">${zikrInfo(k).en}</p>
   <button class="bead" data-act="bead" data-key="bead" aria-label="${T`Count. ${n} of ${z.goal}`}"><b>${digits(n)}</b><small>${done ? T('Done') : T`of ${z.goal}`}</small></button>
   <div class="step mid"><button data-act="zikr" data-v="${k}" data-key="zero">${T('Start again')}</button>${done && k < 2 ? `<button class="solid" data-act="zikr" data-v="${k + 1}" data-key="nextz">${T`Next: ${zikrInfo(k + 1).name}`}</button>` : ''}</div>
   <p class="note">${T(ZIKR_NOTE)}</p>`;
};
const zakatSheet = () => {
  const f = (k, l, h) => `<label for="z-${k}">${l}</label><input id="z-${k}" data-z="${k}" type="text" inputmode="decimal" autocomplete="off" maxlength="24" placeholder="${digits(0)}" value="${esc(V.z[k] || '')}">${h ? `<small>${h}</small>` : ''}`;
  return head(T('Zakat')) + `<p>${T('Add what you have kept for one lunar year. Use the same currency everywhere.')}</p>
   ${f('cash', T('Cash and savings'))}${f('gold', T('Gold, in grams'))}${f('goldPrice', T('Price of 1 gram of gold today'))}${f('silver', T('Silver, in grams'))}${f('silverPrice', T('Price of 1 gram of silver today'))}${f('goods', T('Things you sell in a business'), T('What they are worth today'))}${f('owed', T('Money others will pay back to you'))}${f('debts', T('Debts you must pay now'), T('This is taken away from the total'))}
   <label for="z-by">${T('Compare with')}</label><select id="z-by" data-z="by"><option value="silver" ${V.z.by === 'silver' ? 'selected' : ''}>${T('Silver, 612.36 g')}</option><option value="gold" ${V.z.by === 'gold' ? 'selected' : ''}>${T('Gold, 87.48 g')}</option></select>
   <div class="ask zout" id="zout" role="status">${zakatSay()}</div><p class="note">${T(ZAKAT_NOTE)} ${T('These numbers are not saved.')}</p>
   <button class="link" data-act="guide" data-v="fitra"><span><b>${T('Fitra')}</b><small>${T('Who gives fitra?')}</small></span>${ic('mark')}</button>`;
};
function zakatSay() {
  const m = x => x.toLocaleString(language().locale, { maximumFractionDigits: 2 }), v = {};
  for (const k in V.z) {
    v[k] = k === 'by' || !V.z[k] ? V.z[k] : plainAmount(V.z[k], commaDecimals());
    if (v[k] === null) return `<p>${T`${bold(V.z[k])} is not an amount we can read. Write it like ${m(1234567.5)}.`}</p>`;
  }
  const z = zakat(v);
  if (z.missing) return `<p>${T`Add the price of 1 gram of ${T(v.gold > 0 && !(v.goldPrice > 0) ? 'gold' : v.silver > 0 && !(v.silverPrice > 0) ? 'silver' : V.z.by)} to see your zakat.`}</p>`;
  return z.due ? `<p>${T('Your zakat is about')}</p><p class="big"><b>${m(z.due)}</b></p><p>${T`This is 2.5% of ${m(z.total)}.`}</p>` : `<p><b>${T('No zakat is due on this amount.')}</b></p><p>${T`You have ${m(z.total)}. Zakat starts at ${m(z.limit)}.`}</p>`;
}

let CITIES = null;
const norm = x => x.normalize('NFD').replace(/[\u0300-\u036f‘’']/g, '').toLowerCase().replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/ı/g, 'i');
async function loadCities() {
  if (CITIES) return;
  try {
    const rows = await loadJson('data/cities.json'), duplicates = {};
    // Use supplied Bangla aliases when the dictionary predates a renamed city.
    for (const [name, cc, , , , aliases] of rows) {
      if (cc !== 'BD' || !aliases || bnCity(name, cc)) continue;
      const words = aliases.match(/[\u0980-\u09ff]+/gu);
      if (words) cityAliases[name + '|' + cc] = name.includes(' ') ? words.join(' ') : words[0];
    }
    for (const r of rows) {
      const [name, cc, , , , aliases] = r, key = name + '|' + cc;
      // Keep the district on towns that share the same name.
      if (cc === 'BD' && cityAliases[key] && name.includes(', ')) {
        const district = name.split(', ')[1];
        cityAliases[key] = cityAliases[key].split(', ')[0] + ', ' + (bnCity(district, cc) || district);
      }
      r.k = ' ' + norm([name, aliases, bnCity(name, cc), ...Object.values(LANGUAGES).map(l => l.cities?.[key])].filter(Boolean).join(' '));
      (duplicates[key] ??= []).push(r);
    }
    for (const list of Object.values(duplicates)) if (list.length > 1) for (const r of list) r.zone = TZ[r[4]];
    CITIES = rows;
  } catch { CITIES = []; }
  if (sheet.open && sheetDraw === placeSheet) fillPlaces();
}
const placeSheet = () => head(T('Where are you?')) + `<p>${T('Sehri and iftar are different in every city, so pick the closest one.')}</p>${inFrame ? '' : `<button class="solid wide" data-act="gps">${ic('pin')}${T('Use my location')}</button>`}<label for="find">${T('Search for a city or country')}</label><input id="find" type="search" autocomplete="off" placeholder="${T('For example Dhaka, London, Turkey')}" value="${esc(V.q)}"><div id="found"></div>`;
function zoneLabel(zone) {
  if (S.lang === 'en') return zone.split('/').pop().replace(/_/g, ' ');
  return new Intl.DateTimeFormat(language().locale, { timeZone: zone, timeZoneName: 'long' }).formatToParts().find(p => p.type === 'timeZoneName').value;
}
function fillPlaces() {
  const box = $('#found'); if (!box) return;
  if (!CITIES) { box.innerHTML = `<p>${T('Loading cities…')}</p>`; return; }
  const q = norm(V.q.trim()), city = r => `<button class="link" data-act="city" data-v="${CITIES.indexOf(r)}"><span><b>${esc(cityName(r[0], r[1]))}</b><small>${r.zone ? T`${esc(countryName(r[1]))}, ${esc(zoneLabel(r.zone))} time` : esc(countryName(r[1]))}</small></span></button>`, land = ([c]) => `<button class="link" data-act="land" data-v="${c}"><span><b>${esc(countryName(c))}</b><small>${T('See cities')}</small></span></button>`;
  let h;
  if (V.cc) {
    const matches = CITIES.filter(r => r[1] === V.cc && (!q || r.k.includes(q)));
    h = `<div class="crumb"><b>${T`Cities in ${esc(countryName(V.cc))}`}</b><button data-act="land" data-v="">${T('All countries')}</button></div>
      ${matches.slice(0, 200).map(city).join('') || `<p>${T('No city found. Try a bigger city nearby.')}</p>`}
      ${matches.length > 200 ? `<p class="note">${T('Search above to see more cities.')}</p>` : ''}`;
  } else if (q) {
    const countries = Object.entries(COUNTRIES).filter(([cc, name]) => norm(name).startsWith(q) || norm(countryName(cc)).startsWith(q) || norm(bnCountries[cc] || '').startsWith(q)).slice(0, 4);
    const starts = [], contains = [];
    for (const r of CITIES) {
      if (r.k.includes(' ' + q)) starts.push(r);
      else if (r.k.includes(q)) contains.push(r);
      if (starts.length >= 30) break;
    }
    h = countries.map(land).join('') + [...starts, ...contains].slice(0, 30).map(city).join('') || `<p>${T('Nothing found. Check the spelling, or try a bigger city nearby.')}</p>`;
  }
  else h = `<h3>${T('Countries')}</h3>${Object.entries(COUNTRIES).map(land).join('')}`;
  box.innerHTML = h;
}
async function setPlace(p) { S.place = p; S.ok = true; S.method = S.asr = S.sAdj = S.iAdj = null; save(); setClock(); const first = V.setup; if (first) ACT.setup(2); else sheet.close(); draw(); if (!first) toast(T`Times are now for ${currentCity()}`); await resync(); }

// ---------- First open: language, city, alarms ----------
const setupSheet = () => {
  const n = V.setup - 1, t = times(ramDay(today(), S) ? today() : startDate(S), S), on = Push.state() === 'on';
  const tog = (k, l, s) => `<label class="tog"><span><b>${l}</b><small>${s}</small></span><input type="checkbox" role="switch" data-key="r-${k}" data-rem="${k}" ${S.remind[k] ? 'checked' : ''}></label>`;
  const body = [
    () => `<p>${T('You can change this later in Settings.')}</p><div class="pickone">${Object.entries(LANGUAGES).map(([v, l]) => `<button data-act="setlang" data-v="${v}" data-key="sl-${v}" lang="${v}" dir="${l.rtl ? 'rtl' : 'ltr'}" aria-pressed="${S.lang === v}">${l.name}${S.lang === v ? ic('check') : ''}</button>`).join('')}</div><button class="solid wide" data-act="setup" data-v="1" data-key="next">${T('Continue')}</button>`,
    () => `<p>${T('Sehri and iftar are different in every city, so pick the closest one.')}</p><div class="card found"><small>${T('Your city')}</small><b>${esc(placeName())}</b><small>${timesFor()}</small><dl><div><dt>${T('Sehri ends')}</dt><dd>${clock(t.sahari)}</dd></div><div><dt>${T('Iftar')}</dt><dd>${clock(t.iftar)}</dd></div></dl></div><button class="solid wide" data-act="okplace" data-key="next">${T('Yes, this is my city')}</button><button class="wide" data-act="place" data-key="other">${ic('pin')}${T('Choose another city')}</button>`,
    () => `<p>${T('A sound and a message on this phone, at your city’s own time.')}</p>${tog('sahari', T('Sehri alarm'), T`${S.remind.sahariMin} minutes before`)}${tog('iftar', T('Iftar alarm'), T`${S.remind.iftarMin} minutes before`)}${on ? `<p class="good">${ic('check')}${T('Notifications are on for this phone.')}</p><button class="solid wide" data-act="close" data-key="next">${T('Start')}</button>` : `<button class="solid wide" data-act="${Push.state() === 'ready' ? 'push-on' : 'remind'}" data-key="next">${ic('bell')}${Push.state() === 'ready' ? T('Turn on alarms') : T('Set alarms')}</button><button class="wide" data-act="close" data-key="later">${T('Not now')}</button>`}`
  ][n]();
  return `<div class="setup"><div class="steps" role="img" aria-label="${T`Step ${n + 1} of 3`}">${[0, 1, 2].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>${head([T('Choose your language'), T('Is this your city?'), T('Never miss sehri or iftar')][n])}${body}</div>`;
};

// Phones can keep the website as an app. Android has a real install button. An iPhone has none, so show where to tap.
const inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|; wv\)/.test(navigator.userAgent), onAndroid = /Android/.test(navigator.userAgent);
const canInstall = () => (isIOS || onAndroid) && !inFrame && !Push.bindAndroid && !isInstalled();
const asked = v => { try { return v ? localStorage.setItem('ramadan.install', v) : localStorage.getItem('ramadan.install'); } catch { return v; } };
function installSheet() {
  const how = l => `<ol class="how">${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
  const body = inApp ? how([T('Tap <b>•••</b> or <b>⋮</b> at the top and choose to open this page in your browser.'), T('There, tap <b>Add to Home Screen</b> again.')])
    : isIOS ? how([ic('share') + T('Tap <b>Share</b>. If you do not see it, tap <b>•••</b> first.'), T('Choose <b>Add to Home Screen</b>, then <b>Add</b>.'), T('Open <b>Ramadan</b> from your Home Screen.')]) + `<p class="note">${T('The Home Screen app keeps its own records, so add it before you mark your fasts.')}</p>`
    : Push.installEvent ? `<button class="solid wide" data-act="install" data-key="next">${T('Add to Home Screen')}</button>` : how([T('Tap <b>⋮</b> at the top of your browser.'), T('Choose <b>Add to Home Screen</b> or <b>Install app</b>.')]);
  return `<div class="setup keep">${head(T('Add to Home Screen'))}<div class="city"><img src="icons/icon-192.png" width="56" height="56" alt=""><span><b>${T('Ramadan companion')}</b><small>${T('It opens like an app and works without internet.')}</small></span></div>${body}
   ${onAndroid ? `<h3>${T('Get alarms on this phone')}</h3><p>${T('The Android app has its own alarms. They work without internet.')}</p><p><a class="btn ${Push.installEvent ? '' : 'solid'} wide" href="https://github.com/connectfazla/ramadan-companion/releases/latest/download/ramadan-companion.apk">${T('Get the Android app')}</a></p>` : ''}<button class="wide" data-act="later" data-key="later">${T('Not now')}</button></div>`;
}
const showInstall = () => { openSheet(installSheet); const h = $('#sheet-title', sheet); h.tabIndex = -1; h.focus({ preventScroll: true }); };
// Ask once. An iPhone is asked before set-up, because its Home Screen app starts with empty records.
const askInstall = () => { if (!canInstall() || asked() || sheet.open || S.mode !== 'real') return false; asked('1'); showInstall(); return true; };

const timesFor = () => { const d = ramDay(cityDate(Date.now(), S.place.tz), S) ? cityDate(Date.now(), S.place.tz) : startDate(S); return `${T`${ramDay(d, S)} Ramadan, `}${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}`; };
const dl = { save: null };
function remindSheet() {
  const r = S.remind, t = times(ramDay(cityDate(Date.now(), S.place.tz), S) ? cityDate(Date.now(), S.place.tz) : startDate(S), S), st = Push.state();
  const tog = (k, l, s) => `<label class="tog"><span><b>${l}</b><small>${s}</small></span><input type="checkbox" role="switch" id="r-${k}" data-key="r-${k}" data-rem="${k}" ${r[k] ? 'checked' : ''}></label>`;
  const pick = (k, opts, l) => `<label class="pick" for="r-${k}">${l}<select id="r-${k}" data-key="r-${k}" data-rem="${k}">${opts.map(o => `<option value="${o}" ${r[k] === o ? 'selected' : ''}>${T`${o} minutes before`}</option>`).join('')}</select></label>`;
  const steps = l => `<ol class="how">${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
  const act = Push.controls?.() ?? {
    preview: `<h3>${T('Turn on')}</h3><p>${T('Notifications start working when this app is on its own web address. This preview link cannot send them.')}</p>`,
    'install-ios': `<h3>${T('First, add the app to your Home Screen')}</h3>${steps([T('Tap the <b>Share</b> button in Safari.'), T('Choose <b>Add to Home Screen</b>, then <b>Add</b>.'), T('Open <b>Ramadan</b> from your Home Screen and come back here.')])}<p class="note">${T('iPhone allows notifications only from the Home Screen app.')}</p>`,
    none: /Android/.test(navigator.userAgent) ? `<h3>${T('Get alarms on this phone')}</h3><p>${T('The Android app has its own alarms. They work without internet.')}</p><p><a class="btn solid wide" href="https://github.com/connectfazla/ramadan-companion/releases/latest/download/ramadan-companion.apk">${T('Get the Android app')}</a></p>`
      : `<h3>${T('Turn on')}</h3><p>${T('This browser cannot get notifications right now. Use the calendar alarms below, or open the app in Chrome or Safari.')}</p>`,
    blocked: `<h3>${T('Notifications are blocked')}</h3><p>${T('Open your phone settings, find this app or your browser, and allow notifications. Then come back here.')}</p>`,
    ready: `${Push.installEvent ? `<button class="wide" data-act="install">${T('Add to Home Screen')}</button>` : ''}<button class="solid wide" data-act="push-on">${ic('bell')}${T('Turn on notifications')}</button><p class="note">${T('To send them, our server keeps your reminder times and your browser’s push address. It never gets your city or your trackers. You can turn this off at any time.')}</p>`,
    on: `${pending() ? `<p class="polar"><b>${T('Your alarms are not updated yet.')}</b> ${T('Open the app with internet to finish.')}</p>` : ''}<p class="good">${ic('check')}${T('Notifications are on for this phone.')}</p><div class="step"><button data-act="push-test">${T('Send a test now')}</button><button data-act="push-off">${T('Turn off')}</button></div>`
  }[st];
  const early = !Push.controls && st !== 'on'; // on the website, say first what is still needed
  return head(T('Alarms and reminders')) + `<div class="city">${ic('pin')}<span><b>${esc(placeName())}</b><small>${timesFor()}</small><small>${T`Sehri ends ${clock(t.sahari)}, iftar ${clock(t.iftar)}`}</small></span><button data-act="place">${T('Change')}</button></div>${early ? act : ''}
   ${tog('sahari', T('Sehri alarm'), T('Wakes you up to eat'))}${r.sahari ? pick('sahariMin', [90, 60, 45, 30, 15], T('Sehri alarm time')) : ''}${tog('iftar', T('Iftar alarm'), T('A warning before it is time'))}${r.iftar ? pick('iftarMin', [15, 10, 5], T('Iftar alarm time')) : ''}
   ${tog('iftarNow', T('At iftar time'), T('With the dua to read'))}${tog('dua', T('Gentle dua reminders'), T('One a day, plus the last ten nights'))}${tog('prayers', T('Prayer times'), T('When each of the five prayers starts'))}
   ${early ? '' : act}${dl.save ? `<h3>${T('Alarms that work without internet')}</h3><p>${T('Save sehri and iftar times with your selected alarms to your phone’s calendar. If you change city, do this again.')}</p><button class="wide" data-act="ics">${T('Save calendar alarms')}</button>` : ''}<p class="note">${T('Alerts use your phone’s normal notification sound and stay quiet in silent mode. For sehri, also set your clock alarm until you trust these.')}</p>`;
}

const GOOGLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.560 12.250c0-.780-.070-1.530-.200-2.250H12v4.260h5.920a5.060 5.060 0 0 1-2.200 3.320v2.770h3.570c2.080-1.920 3.280-4.740 3.280-8.100z"/><path fill="#34A853" d="M12 23c2.970 0 5.460-.980 7.280-2.660l-3.570-2.770c-.980.660-2.230 1.060-3.710 1.060-2.860 0-5.290-1.930-6.160-4.530H2.180v2.840A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.840 14.090a6.600 6.600 0 0 1 0-4.180V7.070H2.180a11 11 0 0 0 0 9.860z"/><path fill="#EA4335" d="M12 5.380c1.620 0 3.060.560 4.210 1.640l3.150-3.150A11 11 0 0 0 2.180 7.070l3.660 2.840C6.710 7.310 9.140 5.380 12 5.380z"/></svg>';
// Optional account. The button appears only while Google sign-in is switched on in Supabase.
function accountBox() {
  const a = Account.get(), who = `<bdi>${esc(a?.email || '')}</bdi>`, google = `<button class="wide google" data-act="signin" data-key="signin">${GOOGLE}${T('Continue with Google')}</button>`;
  const ask = (text, act, label) => `<div class="polar"><p>${text}</p><div class="step"><button class="solid" data-act="${act}" data-v="yes" data-key="${act}-yes" ${V.busy ? 'disabled' : ''}>${label}</button><button data-act="${act}" data-v="no">${T('Not now')}</button></div></div>`;
  if (!a) return V.google ? `<p>${T('Keep your records if you lose or change your phone. An account is optional.')}</p>${google}<p class="note">${T('If you sign in, you agree that we store your name, email address and records in your account. Prayer and fasting records can show your beliefs. Your city and settings stay on this phone.')} <a href="privacy.html#account">${T('Privacy')}</a></p>` : '';
  return `<div class="city">${ic(a.refresh && !Account.dirty() ? 'check' : 'dash')}<span><b>${T`Signed in as ${who}`}</b><small role="status">${!a.refresh ? T('Please sign in again to keep saving to your account.') : Account.dirty() ? T('Some changes are not in your account yet. We will save them when you are online.') : T('Everything is saved to your account.')}</small></span></div>${a.refresh ? '' : google}
   ${V.ask === 'signout' ? ask(T('Your records will leave this phone and stay in your account. Sign out?'), 'signout', T('Sign out')) : V.ask === 'unaccount' ? ask(T('This deletes your account and the copy of your records on our server. It cannot be undone. The records on this phone stay.'), 'unaccount', T('Delete account'))
    : a.refresh ? `<div class="step"><button data-act="signout" data-key="signout">${T('Sign out')}</button><button data-act="unaccount" data-key="unaccount">${T('Delete account')}</button></div>` : ''}`;
}
function setSheet() {
  const usual = rules({ ...S, sAdj: null, iAdj: null }), r = rules(S), step = (k, v, l, h) => `<div class="num-row"><span><b>${l}</b><small>${h}</small></span><div><button data-act="adj" data-p="${k}" data-v="-1" data-key="${k}-" aria-label="${T`${l}: less`}">−</button><output>${v}</output><button data-act="adj" data-p="${k}" data-v="1" data-key="${k}+" aria-label="${T`${l}: more`}">+</button></div></div>`, min = v => (v > 0 ? '+' : '') + T`${v} min`;
  return head(T('Settings')) + `<div class="num-row"><b>${T('Language')}</b>${languageButton()}</div><div class="city">${ic('pin')}<span><b>${esc(placeName())}</b><small>${T('Your city')}</small></span><button data-act="place">${T('Change')}</button></div>
   ${step('shift', fmtDate(startDate(S), { day: 'numeric', month: 'short' }), T('First day of Ramadan'), T('Change this if your country announces another day'))}
   <label for="days">${T('Length of Ramadan')}</label><select id="days" data-set="days"><option value="30" ${S.days === 30 ? 'selected' : ''}>${T('30 days')}</option><option value="29" ${S.days === 29 ? 'selected' : ''}>${T('29 days')}</option></select><p class="note">${T('Choose 29 if the Eid moon is seen after day 29. Alarms for day 30 then stop.')}</p>
   ${step('sAdj', min(r.sAdj), T('Sehri time'), T('Match your mosque if it is earlier or later'))}${step('iAdj', min(r.iAdj), T('Iftar time'), T('Match your mosque if it is earlier or later'))}${r.sAdj > usual.sAdj ? `<p class="polar">${T('Sehri now ends later than calculated. Keep this only if your mosque’s timetable shows it.')}</p>` : ''}${r.iAdj < usual.iAdj ? `<p class="polar">${T('Iftar now comes earlier than calculated. Keep this only if your mosque’s timetable shows it.')}</p>` : ''}
   <label for="asr">${T('Asr time')}</label><select id="asr" data-set="asr"><option value="std" ${r.asr === 'std' ? 'selected' : ''}>${T('Standard (Shafi, Maliki, Hanbali)')}</option><option value="late" ${r.asr === 'late' ? 'selected' : ''}>${T('Later (Hanafi)')}</option></select>
   <label for="method">${T('How times are calculated')}</label><select id="method" data-set="method">${Object.keys(METHODS).map(k => `<option value="${k}" ${r.method === k ? 'selected' : ''}>${esc(methodName(k))}</option>`).join('')}</select><p class="note">${T('We picked the usual one for your country. Change it only if your mosque uses another.')}</p>
   <div class="pick" role="group" aria-label="${T('Look')}"><b>${T('Look')}</b><div class="seg">${[['dark', 'Dark'], ['light', 'Light']].map(([v, l]) => `<button data-act="theme" data-v="${v}" data-key="look-${v}" aria-pressed="${S.theme === v}">${T(l)}</button>`).join('')}</div></div>
   <label class="tog"><span><b>${T('24-hour clock')}</b><small>${T('Show 17:50 instead of 5:50 pm')}</small></span><input type="checkbox" role="switch" id="h24" data-set="h24" ${S.h24 ? 'checked' : ''}></label>
   <h3>${T('Your data')}</h3><div class="account">${accountBox()}</div><p>${Account.get() ? '' : T('Your trackers are saved only on this device.')} ${T('A backup file holds your trackers and your city with its rough location. Keep it private.')}</p>${V.restored ? `<div class="polar"><p>${T('This backup replaces everything now in the app.')}</p><div class="step"><button class="solid" data-act="replace" data-key="replace">${T('Replace')}</button><button data-act="replace" data-v="no">${T('Not now')}</button></div></div>` : ''}<div class="step">${dl.save ? `<button data-act="backup">${T('Save a backup')}</button>` : ''}<button data-act="restore">${T('Open a backup')}</button><button data-act="wipe">${V.wipe ? T('Tap again to delete all') : T('Delete everything')}</button></div>${V.wipe && Account.get() ? `<p class="polar">${T('This clears this phone and signs you out. The copy in your account stays. To delete that too, delete your account first.')}</p>` : ''}<input type="file" id="file" accept=".json" hidden>
   ${canInstall() ? `<button class="wide" data-act="install">${T('Add to Home Screen')}</button>` : ''}${adSettings()}
   <h3>${T('About')}</h3><p>${T('Free and open source. No account needed.')} ${window.nativeAd?.on ? T('There are no ads unless you choose to watch one.') : T('No ads.')} ${T('City data from GeoNames.')}</p><p class="about"><a href="privacy.html">${T('Privacy')}</a> <a href="terms.html">${T('Terms of use')}</a> <a href="notices.html">${T('Credits')}</a> <a href="https://github.com/connectfazla/ramadan-companion">${T('Source code')}</a></p>`;
}

// ---------- Draw ----------
const TABS = [['today', 'Today'], ['times', 'Times'], ['track', 'Tracker'], ['quran', 'Quran'], ['duas', 'Duas']];
const tab = () => { const h = location.hash.slice(1); return Object.hasOwn(VIEWS, h) ? h : 'today'; };
function draw() {
  if (typeof look === 'function') look(S.theme);
  else document.documentElement.dataset.theme = S.theme;
  document.documentElement.dir = language().rtl ? 'rtl' : 'ltr';
  if (document.documentElement.lang !== S.lang) {
    if ($('#toast').matches(':popover-open')) { clearTimeout(tt); $('#toast').hidePopover(); }
    document.documentElement.lang = S.lang;
    document.title = T('Ramadan 2027: Sehri and Iftar Time, Quran, Duas');
    $('meta[name=apple-mobile-web-app-title]').content = T('Ramadan');
    $('#tabs').setAttribute('aria-label', T('Main'));
    $('#skip').textContent = T('Go to the menu');
    if (!inFrame) navigator.serviceWorker?.controller?.postMessage({ lang: S.lang });
  }
  const root = document.documentElement, sky = tab() === 'today' && skyNow(phase()).color;
  if (sky) root.style.setProperty('--sky', sky); else root.style.removeProperty('--sky');
  const active = document.activeElement, k = active.dataset.key, href = active.getAttribute('href'), t = tab(), sx = $('#strip')?.scrollLeft, y = $('#main').dataset.v === t ? scrollY : null;
  const openDays = t === 'times' ? [...document.querySelectorAll('.month details')].map(el => el.open) : [];
  $('#top').innerHTML = `<div class="bar-top"><button class="where" data-act="place" data-key="place" aria-label="${T`City: ${esc(placeName())}. Change`}">${ic('pin')}<span>${esc(currentCity())}</span>${ic('down')}</button>${languageButton(T('Language'))}<button class="round" data-act="remind" data-key="bell" aria-label="${T('Alarms and reminders')}">${ic('bell')}</button><button class="round" data-act="settings" data-key="gear" aria-label="${T('Settings')}">${ic('gear')}</button></div>
   ${S.mode === 'preview' ? `<div class="demo"><span tabindex="-1">${T('Preview with sample entries')}</span><label class="vh" for="slot">${T('Time of day')}</label><select id="slot" data-set="slot">${[['sahari', 'Before sehri'], ['day', 'While fasting'], ['iftar', 'At iftar'], ['night', 'At night'], ['now', 'My time now']].map(([v, l]) => `<option value="${v}" ${S.slot === v ? 'selected' : ''}>${T(l)}</option>`).join('')}</select><button data-act="mode" data-v="real">${T('Exit')}</button></div>` : ''}`;
  $('#main').innerHTML = VIEWS[t]();
  $('#main').dataset.v = t;
  if (t === 'quran' && !QURAN) loadQuran().then(() => { if ($('#qlist')) $('#qlist').innerHTML = surahList(); }, () => { if ($('#qlist')) $('#qlist').innerHTML = `<p>${T('The Quran did not load. Check your internet, then open this tab again.')}</p>`; });
  $('#tabs').innerHTML = TABS.map(([v, l]) => `<a href="#${v}" ${v === t ? 'aria-current="page"' : ''}>${ic(v)}<span>${T(l)}</span></a>`).join('');
  if (openDays.length) document.querySelectorAll('.month details').forEach((el, i) => el.open = openDays[i]);
  if (!sheet.open) {
    const target = k ? $(`[data-key="${CSS.escape(k)}"]`) : active.id ? document.getElementById(active.id) : href ? $(`#tabs a[href="${CSS.escape(href)}"]`) : null;
    target?.focus({ preventScroll: true });
  }
  if (y !== null && scrollY !== y) scrollTo(0, y); // Safari goes to the top when the page is redrawn
  const st = $('#strip'); if (st) st.scrollLeft = sx ?? (language().rtl ? -1e5 : 1e5);
  if (isBn() && S.place.cc === 'BD' && !bnCity(S.place.n, 'BD') && !CITIES) loadCities().then(draw);
  lastKey = tickKey();
}
let lastKey = '';
// Bring On time, In jamaat, Late and Missed into view, clear of the bottom bar
const showMarks = (box = '#main .chips') => $(box)?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
const tickKey = () => {
  if (tab() === 'today') { const p = phase(); return p.k + p.d + Math.floor(now() / 6e4); }
  return tab() === 'track' && V.seg === 'salat' ? Math.floor(now() / 6e4) : today();
};
setInterval(() => {
  if (sheet.open) return guide.updateTonight();
  if (tab() === 'duas' || tab() === 'quran') return;
  if (tickKey() !== lastKey) {
    const fasting = $('.hero')?.dataset.k === 'fast'; draw();
    if (fasting && $('.hero')?.dataset.k === 'iftar') { navigator.vibrate?.([120, 80, 120]); openDua('iftar'); }
    return;
  }
  if (tab() !== 'today') return;
  const p = phase();
  if (p.b && p.b - now() < 6e4 && $('#h-b')) $('#h-b').textContent = heroText(p)[1];
}, 1000);
let tt; const toast = m => { const e = $('#toast'); if (e.matches(':popover-open')) e.hidePopover(); e.textContent = m; e.showPopover(); clearTimeout(tt); tt = setTimeout(() => e.hidePopover(), 3500); };
// Not confirmed by the server yet? Remember that, say so, and try again when the internet is back.
const pending = v => { try { if (v === undefined) return !!localStorage['ramadan.sync']; if (v) localStorage['ramadan.sync'] = 1; else delete localStorage['ramadan.sync']; } catch {} };
let rs; const resync = quiet => { if (Push.bindAndroid) return Push.sync(); if (Push.sub) pending(true); return new Promise(ok => { clearTimeout(rs); rs = setTimeout(async () => {
  if (Push.sub) try { await Push.sync(buildReminders(S, clock, Date.now() - 6e5)); pending(false); } catch { if (!quiet) toast(T('Your alarms are not updated yet. We will try again when you are online.')); }
  if (sheet.open && sheetDraw === remindSheet) drawSheet(); ok();
}, 600); }); };
const reconnect = async () => { try { await Push.connect(); await Push.forget(); } catch {} if (Push.sub && pending()) await resync(true); else if (sheet.open && sheetDraw === remindSheet) drawSheet(); };
addEventListener('online', () => { reconnect(); syncAccount(); });
// Another tab saved something: use the newest copy, so neither tab overwrites the other
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; load(); S.place ??= guessPlace(); setClock(); draw(); if (sheet.open && sheetDraw !== placeSheet && sheetDraw !== zakatSheet) drawSheet(); });
const saveFile = async (filename, data, done) => { try { await dl.save({ filename, data }); toast(done); } catch (e) { if (e?.code !== 'declined') toast(T('Your phone could not save the file.')); } };

// ---------- Account ----------
const accountStatus = () => { if (sheet.open && sheetDraw === setSheet) drawSheet(); };
Account.bind({ save, status: accountStatus, draw: () => { setClock(); draw(); accountStatus(); }, load: () => { load(); S.place ??= guessPlace(); try { return !!localStorage.getItem(KEY); } catch { return false; } } });
const askGoogle = () => { if (!inFrame && !V.google) Account.available().then(on => { V.google = on; if (on) accountStatus(); }); };
const syncAccount = () => Account.sync().catch(() => {}).then(accountStatus);
async function arrive(url) {
  try { if (!await Account.finish(url)) return; } catch { return toast(T('Sign-in did not work. Try again.')); }
  await syncAccount();
  toast(Account.dirty() ? T('Some changes are not in your account yet. We will save them when you are online.') : T('Everything is saved to your account.'));
}
async function leaveAccount(name, answer, work, done) {
  if (!answer) { V.ask = name; drawSheet(); return $(`[data-key=${name}-yes]`, sheet).focus(); }
  if (answer === 'yes') {
    V.busy = true; drawSheet();
    try { await work(); toast(done); } catch { toast(T('That did not work. Connect to the internet and try again.')); }
    V.busy = false;
  }
  V.ask = null; accountStatus(); askGoogle();
}

// ---------- Taps ----------
const ACT = {
  theme: v => { S.theme = v; save(); draw(); drawSheet(); },
  lang: () => { V.fromSettings = sheet.open; openSheet(languageSheet); },
  choose: v => {
    if (!validLanguage(v)) return;
    S.lang = v; S.h24 ||= !!LANGUAGES[v].h24; V.qq = V.dq = '';
    save(); draw(); resync();
    if (V.fromSettings) { openSheet(setSheet); $('.lang', sheet).focus(); }
    else sheet.close();
  },
  close: () => sheet.close(),
  audio: recitation.act,
  place: () => { V.q = ''; V.cc = null; openSheet(placeSheet); fillPlaces(); loadCities(); },
  okplace: () => { S.ok = true; save(); draw(); if (V.setup) ACT.setup(2); },
  setup: v => { V.setup = +v + 1; openSheet(setupSheet); $('[data-key=next]', sheet).focus({ preventScroll: true }); },
  setlang: v => { S.lang = v; S.h24 = !!LANGUAGES[v].h24; save(); draw(); drawSheet(); },
  land: v => { V.cc = v || null; V.q = ''; $('#find').value = ''; fillPlaces(); $('#find').focus(); sheet.scrollTop = 0; },
  city: v => { const r = CITIES[v]; setPlace(toPlace(r, TZ[r[4]])); },
  gps: (_, button) => { const current = () => sheet.open && button.isConnected; const geo = window.nativeLocation || navigator.geolocation; if (!geo) return toast(T('Location is not available. Search for your city instead.')); toast(T('Finding your city…')); geo.getCurrentPosition(async ({ coords: c }) => { await loadCities(); if (!current()) return; if (!CITIES.length) return toast(T('City list did not load. Try again.')); let b, bd = 1e9; const k = Math.cos(c.latitude * Math.PI / 180); for (const r of CITIES) { const x = r[2] - c.latitude, y = ((r[3] - c.longitude + 540) % 360 - 180) * k, q = x * x + y * y; if (q < bd) { bd = q; b = r; } } setPlace({ n: b[0], cc: b[1], la: +c.latitude.toFixed(2), lo: +c.longitude.toFixed(2), tz: TZ[b[4]], ...(b[6] && { d: b[6] }) }); }, () => current() && toast(T('Could not get your location. Search for your city instead.')), { timeout: 15000, maximumAge: 6e5 }); },
  remind: () => { V.setup = 0; openSheet(remindSheet); }, settings: () => { V.wipe = 0; V.restored = V.ask = null; openSheet(setSheet); askGoogle(); }, dua: openDua,
  mode: v => { S.mode = v; V.day = V.open = null; save(); setClock(); draw(); scrollTo(0, 0); (v === 'preview' ? $('.demo span') : $('#main')).focus({ preventScroll: true }); },
  tabs: () => $('#tabs a').focus(),
  seg: v => { V.seg = v; V.day = V.open = null; draw(); },
  day: v => { if (v > today()) return toast(T('That day has not come yet.')); V.day = v; V.open = null; draw(); if (V.seg === 'fast') showMarks('#main .side .ask'); },
  tick: (v, b) => { ACT.tickOne(v, b); showMarks(); },
  tickOne: (v, b) => { const d = b.dataset.d, m = entry(d).p?.[v]; if (b.getAttribute('aria-disabled')) return toast(T`This prayer starts at ${clock(times(d, S)[v] || times(d, S).isha)}.`); if (m) { V.open = V.open === d + v ? null : d + v; draw(); } else { V.open = d + v; navigator.vibrate?.(12); edit(d, e => e.p[v] = 'ontime'); } },
  mark: (v, b) => { V.open = null; edit(b.dataset.d, e => { if (v) e.p[b.dataset.p] = v; else delete e.p[b.dataset.p]; }); $(`[data-key="t${b.dataset.d}${b.dataset.p}"]`)?.focus(); },
  fast: (v, b) => { const again = V.tapped?.k === b.dataset.key && Date.now() - V.tapped.at < 700; V.tapped = { k: b.dataset.key, at: Date.now() }; if (!again) edit(b.dataset.d, e => { if (e.f === v) delete e.f; else e.f = v; }); }, // a quick double tap counts once
  q: v => edit(today(), e => e.q = Math.max(0, (e.q || 0) + +v)),
  made: v => { S.made[S.mode] = Math.max(0, S.made[S.mode] + +v); save(); draw(); },
  size: v => { S.size = Math.min(58, Math.max(26, S.size + +v)); save(); drawSheet(); },
  fav: v => { S.fav = S.fav.includes(v) ? S.fav.filter(x => x !== v) : [...S.fav, v]; save(); drawSheet(); draw(); },
  copy: v => { const u = duaInfo(DUAS.find(x => x.id === v)), q = SURAHS.find(x => x.id === v); navigator.clipboard.writeText(u ? [u.ar, u.tr, u.en, T(u.s)].filter(Boolean).join('\n\n') : [...q.v.map(x => x[0]), '', T('Tanzil Project') + ' https://tanzil.net/'].join('\n')).then(() => toast(T('Copied')), () => toast(T('Your phone did not allow copying.'))); },
  ayah: () => { V.ayah = S.verse = today(); save(); openSheet(ayahSheet, (({ n, v }) => ({ n, only: v }))(verseOf(V.ayah))); draw(); },
  verse: v => openSurah(...v.split(':').map(Number)),
  surah: v => openSurah(+v), resume: () => openSurah(S.stop.n, S.stop.v),
  tafsir: async (key, b) => {
    if (b.matches('.verse')) { if (String(getSelection())) return; b = $('button[data-act=tafsir]', b); b.focus({ preventScroll: true }); } // selecting text is not a tap
    if (V.taf?.key === key) { V.taf = null; return drawSheet(); }
    const open = V.taf = { key }, show = () => { if (sheet.open && V.taf === open) drawSheet(); }; show();
    try { await loadTafsir(); } catch { open.fail = true; }
    show();
    const box = V.taf === open && $('#taf', sheet); if (box && box.getBoundingClientRect().top > innerHeight * .6) box.previousElementSibling.scrollIntoView({ block: 'start' });
  },
  ahsan: async () => {
    const open = V.taf; if (!open || open.more === 'wait') return;
    const show = () => { if (sheet.open && V.taf === open) drawSheet(); };
    open.more = 'wait'; show();
    try { open.more = await loadAhsan(open.key); } catch { open.more = 'fail'; }
    show();
  },
  mean: () => { S.mean = !S.mean; save(); drawSheet(); },
  stop: (v, b) => { const n = +b.dataset.n; S.stop = S.stop?.n === n && S.stop.v === +v ? null : { n, v: +v, name: QURAN[n - 1].name }; save(); drawSheet(); draw(); toast(S.stop ? T('Saved. You can continue from here.') : T('Bookmark removed')); },
  qibla: () => openSheet(qiblaSheet), compass: startCompass, beads: () => openSheet(beadsSheet), zakat: () => { V.z ??= { by: 'silver' }; openSheet(zakatSheet); },
  zikr: v => { S.beads = { k: +v, n: 0 }; save(); drawSheet(); },
  bead: () => { const b = S.beads, z = ZIKR[b.k]; if (b.n >= z.goal) return toast(b.k < 2 ? T('This one is done. Go to the next.') : T('All done. May Allah accept it.')); b.n++; save(); navigator.vibrate?.(b.n === z.goal ? [80, 60, 80] : 15); if (b.n === z.goal) return drawSheet(); const el = $('.bead'); $('b', el).textContent = digits(b.n); el.setAttribute('aria-label', T`Count. ${b.n} of ${z.goal}`); },
  shareText: async () => { const d = ramDay(today(), S) ? today() : startDate(S), t = times(d, S), text = T`Ramadan times for ${currentCity()}, ${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}\nSahari ends: ${clock(t.sahari)}\nIftar: ${clock(t.iftar)}`; try { if (window.nativeShare) await window.nativeShare({ text }); else if (navigator.share) await navigator.share({ text, ...(inFrame ? {} : { url: location.origin + location.pathname }) }); else { await navigator.clipboard.writeText(text); toast(T('Times copied. Paste them in a message.')); } } catch (e) { if (e.name !== 'AbortError') toast(T('Your phone did not allow sharing.')); } },
  adj: (v, b) => { const k = b.dataset.p, r = rules(S), lim = k === 'shift' ? 2 : 30; S[k] = Math.min(lim, Math.max(-lim, (k === 'shift' ? S.shift : r[k]) + +v)); save(); setClock(); draw(); drawSheet(); resync(); },
  install: async () => { const e = Push.installEvent; if (!e) return showInstall(); Push.installEvent = null; await e.prompt(); const { outcome } = await e.userChoice; if (sheetDraw === installSheet && outcome === 'accepted') ACT.later(); else if (sheet.open) drawSheet(); },
  later: () => { if (!S.ok && !S.seen) { S.seen = true; save(); ACT.setup(0); } else sheet.close(); },
  'push-on': async () => { if (!S.ok) { toast(T('First check that your city is right.')); return ACT.place(); } try { toast(await Push.on(buildReminders(S, clock)) ? T('Reminders are on') : T('Notifications were not allowed.')); } catch (e) { console.error(e); toast(T('Could not turn on notifications. Try again.')); } drawSheet(); draw(); },
  'push-test': async () => { try { await Push.test(); toast(T('Sent. It should arrive in a few seconds.')); } catch { toast(T('The test did not go through. Try again.')); } },
  'push-off': async () => { await Push.off(); drawSheet(); draw(); toast(T('Reminders are off')); },
  ics: () => saveFile('ramadan-alarms.ics', buildCalendar(S, clock), T('Open the file to add the alarms to your calendar.')),
  backup: () => saveFile('ramadan-backup.json', JSON.stringify(S, null, 1), T('Backup saved')),
  restore: () => $('#file').click(),
  replace: v => {
    const previous = S, restored = V.restored; V.restored = null;
    if (v) return drawSheet();
    S = restored; setClock(); draw(); if (!save()) { S = previous; setClock(); draw(); return; }
    sheet.close(); toast(T('Backup opened')); resync();
  },
  signin: () => Account.start().catch(() => toast(T('Sign-in did not work. Try again.'))),
  signout: v => leaveAccount('signout', v, () => Account.signOut(), T('You are signed out')),
  unaccount: v => leaveAccount('unaccount', v, () => Account.remove(), T('Your account was deleted')),
  wipe: () => { if (!V.wipe) { V.wipe = 1; return drawSheet(); } V.wipe = 0; Account.leave(); V.z = undefined; V.q = V.qq = V.dq = ''; Push.off(); pending(false); S = { ...blank(), lang: S.lang, place: guessPlace(), mode: S.mode, log: { preview: {}, real: {} } }; save(); setClock(); sheet.close(); draw(); toast(T('Everything was deleted, and reminders are off')); }
};
const guide = makeGuide({ $, esc, ic, head, openSheet, drawSheet, sheet, ACT, save, draw, now, today, clock, count, plain, duaInfo, PRAYERS, commaDecimals, showAmount });
Object.assign(ACT, guide.actions);
const { cardActions, cardButton, adSettings } = installCards({ ACT, $, sheet, head, openSheet, esc, ic, toast, saveFile, save, today, clock, currentCity, duaInfo, verseCard, SKYLINE, ARCH, SKY });
document.addEventListener('click', e => {
  if (e.target === sheet) {
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close();
    return;
  }
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (!sheet.open && ['lang', 'place', 'remind', 'settings', 'install', 'dua', 'ayah', 'surah', 'resume', 'qibla', 'beads', 'zakat', 'guide', 'share', 'card', 'printMonth'].includes(b.dataset.act)) openerKey = b.dataset.key ? `[data-key="${CSS.escape(b.dataset.key)}"]` : `[data-act="${b.dataset.act}"]`;
  ACT[b.dataset.act](b.dataset.v, b);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'find') { V.q = el.value; fillPlaces(); }
  else if (el.id === 'qfind') { V.qq = el.value; $('#qlist').innerHTML = surahList(); }
  else if (el.id === 'dfind') { V.dq = el.value; $('#dlist').innerHTML = duaList(); }
  else if (el.dataset.z) {
    if (language().numerals && el.tagName === 'INPUT') {
      const pos = el.selectionStart;
      el.value = digits(asciiDigits(el.value));
      el.setSelectionRange(pos, pos);
    }
    V.z[el.dataset.z] = el.value.trim();
    $('#zout').innerHTML = zakatSay();
  }
});
document.addEventListener('change', async e => {
  const el = e.target, k = el.dataset.set, r = el.dataset.rem;
  if (r) { S.remind[r] = el.type === 'checkbox' ? el.checked : +el.value; save(); drawSheet(); draw(); resync(); }
  else if (k === 'script') { S.script = el.value; save(); await loadQuran().catch(noQuran); if (S.script === 'indopak' && !INDO) { S.script = 'madinah'; save(); } if (sheet.open) drawSheet(); }
  else if (k) { S[k] = k === 'h24' ? el.checked : k === 'goal' || k === 'days' ? +el.value : el.value; save(); setClock(); draw(); if (sheet.open) drawSheet(); if (k !== 'goal' && k !== 'slot') resync(); }
  else if (el.id === 'file' && el.files[0]) {
    try {
      const restored = readBackup(await el.files[0].text());
      if (!sheet.open || !el.isConnected) return;
      V.restored = restored; drawSheet(); $('[data-key=replace]', sheet).focus();
    } catch { el.value = ''; toast(T('That file is not a Ramadan companion backup.')); }
  }
});
function go(event) { const h = location.hash.slice(1); if (h.startsWith('dua-') && [...DUAS, ...SURAHS].some(x => x.id === h.slice(4))) { history.replaceState(null, '', '#duas'); V.open = null; draw(); ACT.dua(h.slice(4)); } else { if (sheet.open) sheet.close(); V.open = null; draw(); if (event) $('#main').focus({ preventScroll: true }); scrollTo(0, 0); } }
// Pages fade into each other where the browser can do it
const route = event => { if (event && document.startViewTransition && !document.hidden && !matchMedia('(prefers-reduced-motion:reduce)').matches) document.startViewTransition(() => go(event)).ready.catch(() => {}); else go(event); };
if (history.state?.sheet) history.replaceState(null, '');
addEventListener('popstate', () => { if (sheet.open && !history.state?.sheet) sheet.close(); }); // Back closes the panel first
addEventListener('hashchange', route);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); Push.installEvent = e; if (sheet.open) { if ([remindSheet, installSheet].includes(sheetDraw)) drawSheet(); } else if (S.ok) askInstall(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (!sheet.open) { V.pulse = 0; load(); S.place ??= guessPlace(); setClock(); draw(); } reconnect(); syncAccount(); });

Push.bindAndroid?.({ ACT, sheet, clock, toast, arrive, refresh() { draw(); if (sheet.open && sheetDraw === remindSheet) drawSheet(); } });
setClock(); route();
if (/[#&](id_token|error)=/.test(location.hash)) { const url = location.href; history.replaceState(null, '', location.pathname); route(); arrive(url); }
else if (!inFrame) syncAccount();
if (/[?&]install\b/.test(location.search)) { history.replaceState(null, '', location.pathname + location.hash); if (canInstall() && !sheet.open) { asked('1'); showInstall(); } }
else if (isIOS || inApp) askInstall();
if (!S.ok && !S.seen && !inFrame && S.mode === 'real' && !sheet.open) { S.seen = true; save(); ACT.setup(0); }
// Count visits on our own website only, never in the Android app. The address is always the plain home page:
// the real one can hold a sign-in token, and shows which part of the app is open.
if (location.hostname === 'app.getramadan.info' && !inFrame) {
  window.va = (...args) => (window.vaq ||= []).push(args);
  window.va('beforeSend', event => ({ ...event, url: location.origin + '/' }));
  const counter = document.createElement('script');
  counter.src = '/_vercel/insights/script.js';
  document.head.append(counter);
  // Google Tag Manager runs Google Analytics: no ad features, always the plain address, and no cookies in Europe, the UK or Switzerland, where they need consent.
  window.dataLayer = [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  const noAds = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  gtag('consent', 'default', { ...noAds, analytics_storage: 'denied', region: 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH'.split(' ') });
  gtag('consent', 'default', { ...noAds, analytics_storage: 'granted' });
  window.dataLayer.push({ page_address: location.origin + '/' }); // both lines are needed: Google ignores the tag's own address setting
  gtag('set', { page_location: location.origin + '/' });
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const google = document.createElement('script');
  google.async = true;
  google.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-WWHVMH8Q';
  document.head.append(google);
  // PostHog: one page view, no cookies, and every address of ours cut back to the home page.
  const hog = document.createElement('script');
  hog.async = true;
  hog.src = 'https://us-assets.i.posthog.com/static/array.js';
  hog.onload = () => window.posthog.init('phc_xzCjRBzqc3rs4XWYerUe2AYQhxRAg6DmuivJMjo9Z7rm', { api_host: 'https://us.i.posthog.com', cookieless_mode: 'always', autocapture: false, capture_pageleave: false, capture_performance: false, disable_session_recording: true, disable_surveys: true, advanced_disable_flags: true, before_send: event => {
    if (event?.event !== '$pageview') return null;
    for (const [key, value] of Object.entries(event.properties)) if (typeof value === 'string' && value.startsWith(location.origin)) event.properties[key] = location.origin + '/';
    return event;
  } });
  document.head.append(hog);
}
Push.init().then(() => {
  if (!inFrame && !Push.bindAndroid) navigator.serviceWorker?.ready.then(reg => reg.active?.postMessage({ lang: S.lang }));
  if (Push.sub && !Push.bindAndroid) resync();
  // Fetch the chosen script and translation now, so the Quran opens offline later
  if (!inFrame && !navigator.connection?.saveData) setTimeout(() => loadQuran().then(loadMeanings).catch(() => {}), 4000);
  draw();
  if (sheet.open && sheetDraw === remindSheet) drawSheet();
});
if (inFrame) { if (window.claude?.use) window.claude.use('downloads').then(d => { if (d) dl.save = x => d.save(x); if (sheet.open && sheetDraw !== placeSheet) drawSheet(); }); }
else if (window.nativeSave) dl.save = ({ filename, data }) => window.nativeSave(filename, data, filename.endsWith('.ics') ? 'text/calendar' : 'application/json');
else dl.save = async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: filename.endsWith('.ics') ? 'text/calendar' : 'application/json' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); };
}
