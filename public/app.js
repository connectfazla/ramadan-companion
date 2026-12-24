{
const $ = (q, r = document) => r.querySelector(q);
const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'ramadan.v1';
const PRAYERS = [['fajr', 'Fajr', 'Dawn prayer'], ['dhuhr', 'Dhuhr', 'Midday prayer'], ['asr', 'Asr', 'Afternoon prayer'], ['maghrib', 'Maghrib', 'Sunset prayer'], ['isha', 'Isha', 'Night prayer'], ['tar', 'Taraweeh', 'Ramadan night prayer, after Isha']];
const MARKS = { ontime: 'On time', group: 'In a group (jamaat)', late: 'Late', missed: 'Missed' };
const FAST = { yes: ['Fasted', 'I fasted'], no: ['Missed', 'I missed it'], ex: ['Excused', 'Excused: ill, travelling, period or other reason'] };
const PAGES = 604;
const ICON = {
  today: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', times: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', track: '<path d="M4 12.5 9 18 20 6"/>', quran: '<path d="M12 7c-2-2-5-2-8-2v13c3 0 6 0 8 2 2-2 5-2 8-2V5c-3 0-6 0-8 2zM12 7v13"/>', duas: '<path d="M11 20H8l-4-5V7a1.500 1.500 0 0 1 3 0v4l4 3zM13 20h3l4-5V7a1.500 1.500 0 0 0-3 0v4l-4 3z"/>',
  qibla: '<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500 13.500 13.500 8.500 15.500 10.500 10.500z"/>', beads: '<circle cx="12" cy="5" r="2"/><circle cx="18" cy="8.500" r="2"/><circle cx="18" cy="15.500" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="6" cy="15.500" r="2"/><circle cx="6" cy="8.500" r="2"/>', zakat: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.700 3 3 7 3s7-1.300 7-3V7M5 12v5c0 1.700 3 3 7 3s7-1.300 7-3v-5"/>', share: '<path d="M12 15V4M8 7.500 12 3.500l4 4M6 11H5v9h14v-9h-1"/>', mark: '<path d="M7 4h10v16l-5-4-5 4z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>', bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>', pin: '<path d="M12 21s7-6.5 7-11.5A7 7 0 0 0 5 9.500C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>', check: '<path d="M5 12.500 10 17.500 19 7"/>', cross: '<path d="M7 7l10 10M17 7 7 17"/>', dash: '<path d="M7 12h10"/>', star: '<path d="m12 4 2.500 5.200 5.500.8-4 4 1 5.700-5-2.800-5 2.800 1-5.700-4-4 5.500-.8z"/>', down: '<path d="m7 10 5 5 5-5"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

// ---------- Saved data (stays on this device) ----------
const blank = () => ({ place: null, ok: false, method: null, asr: null, shift: 0, sAdj: null, iAdj: null, h24: false, mode: inFrame ? 'preview' : 'real', slot: 'day', goal: 1, fav: [], size: 34, script: 'madinah', mean: true, stop: null, days: 30, beads: { k: 0, n: 0 }, remind: { ...REMIND_DEFAULT }, log: { preview: null, real: {} }, made: { preview: 0, real: 0 } });
let S = blank();
const fill = o => { const b = blank(); for (const k in b) if (o[k] == null) o[k] = b[k]; return o; };
const load = () => { try { S = fill({ ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }); } catch {} S.size = +S.size || 34; };
load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { if (!inFrame) toast('Your phone’s storage is full, so this was not saved.'); return false; } };
const deviceTZ = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const ALIAS = { 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Rangoon': 'Asia/Yangon', 'Europe/Kiev': 'Europe/Kyiv' };
const tzName = z => ALIAS[z] || z;
const toPlace = (r, tz) => ({ n: r[0], cc: r[1], la: r[2], lo: r[3], tz });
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
  if (!p || typeof p.n !== 'string' || typeof p.cc !== 'string' || !Object.hasOwn(COUNTRIES, p.cc) || typeof p.tz !== 'string' ||
      !Number.isFinite(p.la) || Math.abs(p.la) > 90 || !Number.isFinite(p.lo) || Math.abs(p.lo) > 180 ||
      !validLog(b.log?.real) || b.log.preview != null && !validLog(b.log.preview) ||
      !Array.isArray(b.fav) || !b.fav.every(id => typeof id === 'string') || !integer(b.shift, 2) || ![1, 2, 3].includes(b.goal) ||
      typeof b.h24 !== 'boolean' || typeof b.ok !== 'boolean' || ![null, 'std', 'late'].includes(b.asr) ||
      !integer(b.size, 58) || b.size < 26 || b.method != null && !Object.hasOwn(METHODS, b.method) ||
      [b.sAdj, b.iAdj].some(x => x != null && !integer(x, 30)) ||
      !['real', 'preview'].every(k => Number.isSafeInteger(b.made?.[k]) && b.made[k] >= 0) ||
      !['now', 'sahari', 'day', 'iftar', 'night'].includes(b.slot) ||
      b.days != null && ![29, 30].includes(b.days) ||
      b.script != null && !['madinah', 'indopak'].includes(b.script) || b.mean != null && typeof b.mean !== 'boolean' ||
      b.stop != null && !(integer(b.stop.n, 114) && b.stop.n > 0 && integer(b.stop.v, 286) && b.stop.v > 0 && typeof b.stop.name === 'string') ||
      b.beads != null && !(integer(b.beads.k, 2) && b.beads.k >= 0 && integer(b.beads.n, 1e6) && b.beads.n >= 0) ||
      !Object.entries(REMIND_DEFAULT).every(([k, v]) => typeof v === 'boolean' ? typeof b.remind?.[k] === 'boolean' : integer(b.remind?.[k], 90) && b.remind[k] > 0)) throw Error('Invalid backup');
  new Intl.DateTimeFormat('en', { timeZone: p.tz });
  return fill({ ...blank(), ...b, mode: S.mode });
}
const placeName = () => `${S.place.n}, ${COUNTRIES[S.place.cc] || S.place.cc}`;

// ---------- Clock ----------
const V = { seg: 'fast', day: null, open: null, q: '', cc: null, qq: '' }; // what is open on screen
let anchor = Date.now(), base = anchor;
const previewDay = () => addDays(startDate(S), 4);
function setClock() {
  anchor = Date.now();
  if (S.mode === 'real') { base = anchor; return; }
  const d = previewDay(), t = times(d, S);
  base = { now: anchor + dayDiff(cityDate(anchor, S.place.tz), d) * 864e5, sahari: t.sahari - 35 * 6e4, day: t.iftar - 134 * 6e4, iftar: t.iftar + 6e4, night: t.isha + 80 * 6e4 }[S.slot];
}
const now = () => base + (Date.now() - anchor);
const clockFmt = {};
const clock = ts => { if (!Number.isFinite(ts)) return 'n/a'; const k = S.place.tz + S.h24; return (clockFmt[k] ??= new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: !S.h24, timeZone: S.place.tz })).format(ts).replace(/^0:/, '12:'); };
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
const left = ms => { const m = Math.max(0, Math.ceil(ms / 6e4)); return ms < 6e4 ? `${Math.max(0, Math.ceil(ms / 1e3))} sec` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };

// ---------- Pieces ----------
function picture(p) {
  const f = p.b ? Math.min(1, Math.max(0, (now() - p.a) / (p.b - p.a))) : .5, sun = p.k === 'fast' || p.k === 'iftar' || p.k === 'pre' || p.k === 'end';
  const at = u => [30 + 340 * u, 172 - 150 * Math.sin(Math.PI * (.06 + .88 * u))], [x, y] = at(f);
  const path = n => Array.from({ length: 41 }, (_, i) => at(i / 40 * n)).map((q, i) => (i ? 'L' : 'M') + q.map(v => v.toFixed(1)).join(' ')).join('');
  const dome = (cx, w, y0, h) => `M${cx - w} ${y0}c${-w * .25} ${-h * .55} ${w * .55} ${-h * .7} ${w} ${-h}c${w * .45} ${h * .3} ${w * 1.25} ${h * .45} ${w} ${h}z`;
  const min = x => `<path d="M${x - 4} 215V128h8v87zM${x - 6} 128h12v-5h-12zM${x - 3} 123v-12h6v12z"/><path d="${dome(x, 4, 111, 11)}"/><path d="M${x - .6} 101h1.200v-7h-1.200z"/>`;
  return `<svg class="pic" viewBox="0 0 400 215" aria-hidden="true">
   ${sun ? '' : [[62, 40], [112, 22], [150, 66], [236, 30], [290, 58], [342, 26], [366, 84], [24, 88]].map(s => `<circle cx="${s[0]}" cy="${s[1]}" r="1.300" class="stars"/>`).join('')}
   <g class="far"><path d="M0 215v-28h26v-9h20v9h22v-15h14v15h30v28zM400 215v-32h-24v-8h-18v8h-20v-13h-16v13h-34v32z"/><path d="${dome(75, 9, 172, 14)}"/><path d="${dome(330, 10, 170, 15)}"/></g>
   ${p.b ? `<path class="arc" d="${path(1)}"/><path class="arc done" d="${path(f)}"/>` : ''}
   <g class="near">${min(124)}${min(276)}<path d="M140 215v-38h120v38z"/><path d="M168 177v-9h64v9z"/><path d="${dome(200, 30, 168, 44)}"/><path d="${dome(153, 11, 177, 16)}"/><path d="${dome(247, 11, 177, 16)}"/><path d="M199.300 125h1.400v-10h-1.400z"/><path d="M203 108a5 5 0 1 0 1 8 6 6 0 0 1-1-8z"/></g>
   <path class="door" d="M191 215v-17q0-8 9-13 9 5 9 13v17zM152 205v-10q0-4 5-7 5 3 5 7v10zM238 205v-10q0-4 5-7 5 3 5 7v10z"/>
   ${p.b ? (sun ? `<circle class="glow" cx="${x}" cy="${y}" r="20"/><circle class="sun" cx="${x}" cy="${y}" r="11"/>` : `<path class="sun" transform="translate(${x - 11} ${y - 11})" d="M14 1a10.500 10.500 0 1 0 7 15.500A9 9 0 0 1 14 1z"/>`) : ''}
  </svg>`;
}
function heroText(p) {
  const s = startDate(S), long = d => fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' });
  if (p.k === 'pre') { const n = dayDiff(p.d, s); return ['Ramadan starts in', `${n} ${n === 1 ? 'day' : 'days'}`, `Expected on ${long(s)}. The moon sighting decides the final date.`]; }
  if (p.k === 'end') return ['Ramadan has ended', 'Eid Mubarak', 'May Allah accept your fasts and prayers.'];
  if (p.k === 'iftar') return ['It is iftar time', 'Break your fast', `Iftar began at ${clock(p.b)}`];
  if (p.k === 'fast') return ['Time left until iftar', left(p.b - now()), `Break your fast at ${clock(p.b)}`];
  return ['Time left to eat and drink', left(p.b - now()), `Sahari ends at ${clock(p.b)}`];
}
function hero(p) {
  const [a, b, c] = heroText(p), t = times(p.d, S), nx = p.k === 'night' ? times(addDays(p.d, 1), S) : t;
  const ends = p.b ? `<dl class="ends"><div><dt>${p.k === 'night' ? 'Next sahari ends' : 'Sahari ends'}</dt><dd>${clock(nx.sahari)}</dd></div><div><dt>${p.k === 'night' ? 'Today’s iftar' : 'Iftar'}</dt><dd>${clock(t.iftar)}</dd></div></dl>` : '';
  const btn = p.k === 'iftar' ? '<button class="pill" data-act="dua" data-v="iftar">Read the iftar dua</button>' : p.k === 'pre' ? '<button class="pill" data-act="mode" data-v="preview">See what a Ramadan day looks like</button>' : '';
  return `<section class="hero" data-k="${p.k}"><div class="in"><div class="say"><p class="date">${p.r ? `${p.r} Ramadan, ` : ''}${fmtDate(p.d, { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1><span id="h-a">${a}</span><strong id="h-b">${b}</strong></h1><p class="sub" id="h-c">${c}</p>${btn}</div><div class="see">${picture(p)}</div>${ends}</div></section>`;
}
function prayerList(d) {
  const t = times(d, S), n = now(), e = entry(d).p || {}, isToday = d === today(), list = PRAYERS.filter(p => p[0] !== 'tar' || ramDay(addDays(d, 1), S));
  const next = isToday && list.find(p => (t[p[0]] || t.isha) > n)?.[0];
  return `<ul class="rows">${list.map(([k, name, hint]) => {
    const at = t[k] || t.isha, can = at <= n, m = e[k], open = V.open === d + k;
    return `<li class="${k === next ? 'next' : ''}"><div class="row"><button class="tick ${m || ''}" data-act="tick" data-d="${d}" data-v="${k}" data-key="t${d}${k}" ${can ? '' : 'aria-disabled="true"'} aria-label="${name}: ${m ? MARKS[m] + '. Change' : can ? 'mark as prayed' : 'not started yet'}">${m ? ic(m === 'missed' ? 'cross' : 'check') : ''}</button>
      <div class="what"><b>${name}</b><small>${m ? MARKS[m] : k === next ? `Next, in ${left(at - n)}` : hint}</small></div><time>${k === 'tar' ? '' : clock(at)}</time></div>
      ${open ? `<div class="chips" role="group" aria-label="How did you pray ${name}?">${Object.entries(MARKS).map(([v, l]) => `<button data-act="mark" data-d="${d}" data-p="${k}" data-v="${v}" data-key="m${k}${v}" aria-pressed="${m === v}">${l}</button>`).join('')}<button data-act="mark" data-d="${d}" data-p="${k}" data-v="" data-key="m${k}x">Clear</button></div>` : ''}</li>`;
  }).join('')}</ul>`;
}
function fastAsk(d, title) {
  const f = entry(d).f;
  return `<div class="ask"><h2>${title}</h2><div class="three" role="group">${Object.entries(FAST).map(([v, [l]]) => `<button data-act="fast" data-d="${d}" data-v="${v}" data-key="f${d}${v}" aria-pressed="${f === v}" class="${v}">${ic({ yes: 'check', no: 'cross', ex: 'dash' }[v])}${l}</button>`).join('')}</div><p class="note">Excused means illness, travel, a period or another valid reason.</p></div>`;
}
const quranTotal = () => Object.entries(L()).reduce((n, [d, e]) => n + (ramDay(d, S) ? e.q || 0 : 0), 0);
function quranPlan() {
  const d = today(), day = Math.min(daysOf(S), Math.max(1, dayDiff(startDate(S), d) + 1)), done = quranTotal(), t = entry(d).q || 0, all = PAGES * S.goal;
  return { d, done, t, all, target: Math.max(0, Math.ceil((all - (done - t)) / (daysOf(S) - day + 1))) };
}
function quranBox(full) {
  const q = quranPlan(); if (!ramDay(q.d, S)) q.target = 0;
  const pct = q.target ? Math.min(100, q.t / q.target * 100) : 100;
  return `<div class="quran"><h2>Quran reading today</h2><p class="big"><b>${q.t}</b> ${q.target ? `of ${q.target} pages` : 'pages'}</p>${q.target ? `<div class="bar" role="img" aria-label="${Math.round(pct)} percent of today’s pages"><i style="width:${pct}%"></i></div>` : ''}
   <div class="step"><button data-act="q" data-v="-1" data-key="q-1">Take 1 off</button><button data-act="q" data-v="1" data-key="q1">Add 1 page</button><button data-act="q" data-v="5" data-key="q5">Add 5</button></div>
   ${full ? `<p class="big total"><b>${q.done}</b> of ${q.all} pages this Ramadan</p><div class="bar"><i style="width:${Math.min(100, q.done / q.all * 100)}%"></i></div><p>That is about juz ${Math.min(30 * S.goal, Math.floor(q.done / (PAGES / 30)) + 1)}. If you miss a day, the daily number changes so you can still finish.</p><label for="goal">I want to finish the Quran</label><select id="goal" data-set="goal">${[1, 2, 3].map(n => `<option value="${n}" ${S.goal === n ? 'selected' : ''}>${['once', 'twice', 'three times'][n - 1]}</option>`).join('')}</select>` : ''}</div>`;
}

// ---------- Screens ----------
const VIEWS = {
  today() {
    const p = phase(), tz = deviceTZ(), date = new Date(), away = tzName(S.place.tz) !== tzName(tz) && date.toLocaleString('en', { timeZone: S.place.tz }) !== date.toLocaleString('en', { timeZone: tz });
    const loc = !S.ok ? `<div class="tell"><p><b>Is ${esc(placeName())} right?</b> All times and alarms depend on it.</p><div><button class="solid" data-act="okplace">Yes</button><button data-act="place">Change city</button></div></div>`
      : away ? `<div class="tell"><p><b>Your phone is in another time zone.</b> These times are for ${esc(placeName())}.</p><div><button data-act="place">Change city</button></div></div>` : '';
    return hero(p) + loc + `<div class="wrap"><div class="quick">${[['qibla', 'Qibla'], ['beads', 'Tasbih'], ['zakat', 'Zakat'], ['share', 'Share']].map(([k, l]) => `<button data-act="${k}" data-key="quick-${k}">${ic(k)}${l}</button>`).join('')}</div></div><div class="wrap two"><section><h2>Prayers today</h2>${prayerList(p.d)}<p class="note">Tap the circle after you pray. Times are calculated, so please check them with your local mosque.</p></section>
      <div class="side">${p.r ? fastAsk(p.d, 'Are you fasting today?') : ''}<button class="link" data-act="remind">${ic('bell')}<span><b>${Push.state() === 'on' ? 'Reminders are on' : 'Set sahari and iftar alarms'}</b><small>Sahari ${S.remind.sahari ? S.remind.sahariMin + ' min before' : 'off'}, iftar ${S.remind.iftar ? S.remind.iftarMin + ' min before' : 'off'}</small></span></button>${quranBox()}<a class="link" href="#quran">${ic('quran')}<span><b>${S.stop ? 'Continue the Quran' : 'Read the Quran'}</b><small>${S.stop ? `${esc(S.stop.name)}, verse ${S.stop.v}` : 'All 114 surahs, with meaning'}</small></span></a></div></div>`;
  },
  times() {
    const s = startDate(S), td = today(), max = 16 * 36e5;
    return `<div class="wrap"><h1 class="page">Ramadan timetable</h1><p>For <b>${esc(placeName())}</b>. Tap a day to see all prayer times.</p><div class="acts"><button class="solid" data-act="remind">${ic('bell')}Set alarms</button><button data-act="place">Change city</button></div>
     ${isPolar(S) ? '<p class="polar"><b>Your city is very far north or south.</b> Day and night are unusual there, so these times are estimates. Please follow your local mosque.</p>' : ''}<div class="month"><div class="mh"><span>Day</span><span>Sahari ends</span><span></span><span>Iftar</span></div>${Array.from({ length: daysOf(S) }, (_, i) => {
      const d = addDays(s, i), t = times(d, S), len = t.iftar - t.sahari;
      return `<details class="${d === td ? 'now' : ''}" ${d === td ? 'id="now"' : ''}><summary data-key="day${i}"><span class="dn"><b>${i + 1}</b><small>${fmtDate(d, { weekday: 'short' })}<br>${fmtDate(d, { day: 'numeric', month: 'short' })}</small></span><time>${clock(t.sahari)}</time><span class="len"><i style="width:${len / max * 100}%"></i><small>${left(len).replace(' min', ' m')}</small></span><time>${clock(t.iftar)}</time></summary><dl>${PRAYERS.slice(0, 5).map(([k, n]) => `<div><dt>${n}</dt><dd>${clock(t[k])}</dd></div>`).join('')}</dl></details>`;
    }).join('')}</div><p class="note">Day 30 happens only if the new moon is not seen the evening before. Times are calculated with the ${esc(METHODS[rules(S).method][0])} method. Your mosque may differ by a few minutes.</p></div>`;
  },
  track() {
    const seg = [['fast', 'Fasting'], ['salat', 'Salat'], ['quran', 'Quran']], s = startDate(S), td = today(), n = Math.min(daysOf(S), dayDiff(s, td) + 1);
    let body = '';
    if (V.seg === 'fast') {
      const c = k => count(e => e.f === k), owe = Math.max(0, c('no') + c('ex') - S.made[S.mode]), sel = V.day && ramDay(V.day, S) ? V.day : ramDay(td, S) ? td : s;
      body = `<div class="two"><section><div class="sum">${Object.entries(FAST).map(([k, [l]]) => `<div class="${k}"><span class="dot ${k}">${ic({ yes: 'check', no: 'cross', ex: 'dash' }[k])}</span><b>${c(k)}</b> ${l}</div>`).join('')}</div>
       <div class="moon">${Array.from({ length: daysOf(S) }, (_, i) => { const d = addDays(s, i), f = entry(d).f; return `<button class="dot ${f || ''} ${d === td ? 'today' : ''}" data-act="day" data-v="${d}" data-key="d${d}" aria-pressed="${d === sel}" ${d > td ? 'aria-disabled="true"' : ''} aria-label="Day ${i + 1}${f ? ', ' + FAST[f][0] : ''}"><small>${i + 1}</small>${f ? ic({ yes: 'check', no: 'cross', ex: 'dash' }[f]) : ''}</button>`; }).join('')}</div></section>
       <div class="side">${sel <= td ? fastAsk(sel, `Day ${ramDay(sel, S)}, ${fmtDate(sel, { weekday: 'long', day: 'numeric', month: 'long' })}`) : '<div class="ask"><h2>Ramadan has not started</h2><p>You can mark your fasts here from day 1.</p></div>'}
       <div class="ask"><h2>Fasts to make up: ${owe}</h2><p>Missed and excused days are added here.</p><div class="step"><button data-act="made" data-v="1" data-key="made1" ${owe ? '' : 'disabled'}>I made one up</button>${S.made[S.mode] ? '<button data-act="made" data-v="-1" data-key="made-1">Undo</button>' : ''}</div><p class="note">Some people give fidya instead of making up a fast. Ask a scholar you trust.</p></div></div></div>`;
    } else if (V.seg === 'salat') {
      const first = n >= 1 ? s : addDays(td, -6), len = Math.max(1, dayDiff(first, td) + 1), sel = V.day && V.day <= td && V.day >= first ? V.day : td;
      const five = d => PRAYERS.slice(0, 5).filter(p => (entry(d).p || {})[p[0]] && entry(d).p[p[0]] !== 'missed').length;
      body = `<div class="strip" id="strip">${Array.from({ length: len }, (_, i) => { const d = addDays(first, i); return `<button data-act="day" data-v="${d}" data-key="s${d}" aria-pressed="${d === sel}"><small>${fmtDate(d, { weekday: 'short' })}</small><b>${ramDay(d, S) || fmtDate(d, { day: 'numeric' })}</b><small>${five(d)} of 5</small></button>`; }).join('')}</div>
       <section class="narrow"><h2>${sel === td ? 'Today' : fmtDate(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>${prayerList(sel)}<p class="note">Tap a circle to mark a prayer. Tap it again to say how you prayed, or that you missed it.</p></section>`;
    } else body = `<section class="narrow">${quranBox(true)}</section>`;
    return `<div class="wrap"><h1 class="page">My Ramadan</h1><div class="seg" role="group" aria-label="Tracker">${seg.map(([k, l]) => `<button data-act="seg" data-v="${k}" data-key="g${k}" aria-pressed="${V.seg === k}">${l}</button>`).join('')}</div>${body}<p class="note">Everything you mark stays on this phone. Nobody else can see it.</p></div>`;
  },
  quran() {
    return `<div class="wrap"><h1 class="page">Quran</h1>${S.stop ? `<button class="link go" data-act="resume" data-key="resume">${ic('mark')}<span><b>Continue reading</b><small>${esc(S.stop.name)}, verse ${S.stop.v}</small></span></button>` : '<p>All 114 surahs with how to say them and what they mean.</p>'}
     <label for="qfind">Find a surah</label><input id="qfind" type="search" autocomplete="off" placeholder="Name or number, like Yasin or 36" value="${esc(V.qq)}"><div class="surahs" id="qlist">${surahList()}</div>
     <p class="note">Arabic text from Quran.com. Meaning by M. Pickthall (1930). IndoPak text and font by DigitalKhatt.</p></div>`;
  },
  duas() {
    const groups = [['Iftar', 'Iftar'], ['Food', 'Eating'], ['Fasting', 'While fasting'], ['Night', 'Night prayer and Laylat al-Qadr'], ['Salat', 'After salat'], ['Quran', 'Duas from the Quran']];
    const item = (id, t, w) => `<button class="link" data-act="dua" data-v="${id}" data-key="u${id}"><span><b>${t}</b><small>${w}</small></span>${S.fav.includes(id) ? ic('star') : ''}</button>`;
    const fav = [...DUAS.map(x => [x.id, x.t, x.w]), ...SURAHS.map(x => [x.id, x.name, x.en])].filter(x => S.fav.includes(x[0]));
    return `<div class="wrap"><h1 class="page">Duas and surahs</h1><p>Large Arabic with zer, zabar and pesh, how to say it, and what it means.</p>${fav.length ? `<h2>Saved</h2><div class="cards">${fav.map(x => item(...x)).join('')}</div>` : ''}
      ${groups.map(([c, l]) => `<h2>${l}</h2><div class="cards">${DUAS.filter(x => x.c === c).map(x => item(x.id, x.t, x.w)).join('')}</div>`).join('')}
      <h2>Short surahs</h2><div class="cards">${SURAHS.map(x => x.n ? `<button class="link" data-act="surah" data-v="${x.n}" data-key="u${x.id}"><span><b>${x.name}</b><small>${x.en}, ${x.v.length} verses</small></span></button>` : item(x.id, x.name, x.en)).join('')}</div><p class="note">Draft content. A scholar still needs to check the duas, sources and meanings before launch.</p></div>`;
  }
};

// ---------- Pop-up sheets ----------
const sheet = $('#sheet');
let sheetDraw = null, openerKey;
sheet.addEventListener('close', () => {
  if (!sheet.open && openerKey && (document.activeElement === document.body || sheet.contains(document.activeElement))) $(openerKey)?.focus({ preventScroll: true });
});
const openSheet = fn => { sheetDraw = fn; drawSheet(); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; };
const drawSheet = () => {
  const el = document.activeElement, key = el.dataset.key;
  const selector = key ? `[data-key="${CSS.escape(key)}"]` : el.id ? '#' + CSS.escape(el.id) : `[data-act="${el.dataset.act}"]`;
  const y = sheet.scrollTop; sheet.innerHTML = sheetDraw();
  if (sheet.open) { ($(selector, sheet) || $('.sh button', sheet)).focus({ preventScroll: true }); sheet.scrollTop = y; }
};
const head = t => `<div class="sh"><h2 id="sheet-title">${t}</h2><button data-act="close" aria-label="Close">${ic('cross')}</button></div>`;

function duaSheet(id) {
  const q = SURAHS.find(x => x.id === id), u = DUAS.find(x => x.id === id), bis = SURAHS[0].v[0][0];
  const tools = `<div class="tools"><button data-act="size" data-v="-4" data-key="z-" aria-label="Smaller Arabic">A−</button><button data-act="size" data-v="4" data-key="z+" aria-label="Larger Arabic">A+</button><button data-act="fav" data-v="${id}" data-key="fav" aria-pressed="${S.fav.includes(id)}">${ic('star')}${S.fav.includes(id) ? 'Saved' : 'Save'}</button><button data-act="copy" data-v="${id}">Copy</button></div>`;
  const ar = t => `<p class="ar" lang="ar" dir="rtl" style="font-size:${S.size / 16}rem">${t}</p>`;
  if (q) return head(`${q.name}`) + `<p>${q.en}${q.note ? '. ' + q.note : ''}</p>${tools}${q.n && q.n !== 1 ? ar(bis) : ''}${q.v.map((v, i) => `<div class="verse">${ar(v[0].trim() + (q.v.length > 1 ? ` <span class="num">${(i + 1).toLocaleString('ar-EG')}</span>` : ''))}<p class="tr">${esc(v[1])}</p><p>${esc(v[2])}</p></div>`).join('')}<p class="note">Arabic text from Quran.com. Meaning by M. Pickthall (1930).</p>`;
  return head(u.t) + `<p>${u.w}</p>${tools}${ar(u.ar)}<h3>How to say it</h3><p class="tr">${u.tr}</p><h3>What it means</h3><p>${u.en}</p><h3>Where it comes from</h3><p>${u.s}. ${{ Sound: 'Graded sound.', Weak: 'Graded weak.', Quran: 'From the Quran.' }[u.g] || 'Grade not checked yet.'}</p>`;
}

// ---------- Quran ----------
let QURAN = null, INDO = null;
const loadJson = async u => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); };
async function loadQuran() {
  if (!QURAN) QURAN = await loadJson('data/quran.json');
  if (S.script === 'indopak' && !INDO) try { INDO = await loadJson('data/quran-indopak.json'); } catch { toast('IndoPak style needs internet the first time. Showing Madinah style.'); }
}
const noQuran = () => toast('The Quran did not load. Check your internet and try again.');
const plain = x => norm(x).replace(/[٠-٩۰-۹০-৯]/g, c => { const p = c.codePointAt(0); return p - (p < 0x6f0 ? 0x660 : p < 0x9e6 ? 0x6f0 : 0x9e6); }).replace(/[^a-z0-9]/g, '');
function surahList() {
  if (!QURAN) return '<p>Loading…</p>';
  const q = plain(V.qq), l = QURAN.filter(s => !V.qq.trim() || q && (String(s.n) === q || plain(s.name).includes(q) || plain(s.en).includes(q)));
  return l.map(s => `<button class="link" data-act="surah" data-v="${s.n}" data-key="s-${s.n}"><b class="no">${s.n}</b><span><b>${esc(s.name)}</b><small>${esc(s.en)}, ${s.v.length} verses</small></span></button>`).join('') || '<p>No surah found. Try its number, from 1 to 114.</p>';
}
function quranSheet(n) {
  const s = QURAN[n - 1], indo = S.script === 'indopak' && INDO, ar = (t, no) => `<p class="ar ${indo ? 'indo' : ''}" lang="ar" dir="rtl" style="font-size:${S.size / 16}rem">${t}${no && !indo ? ` <span class="num">${no.toLocaleString('ar-EG')}</span>` : ''}</p>`;
  return head(esc(s.name)) + `<p>${esc(s.en)}. Surah ${n}, ${s.v.length} verses.</p>
   <div class="tools"><button data-act="size" data-v="-4" data-key="z-" aria-label="Smaller Arabic">A−</button><button data-act="size" data-v="4" data-key="z+" aria-label="Larger Arabic">A+</button><button data-act="mean" data-key="mean" aria-pressed="${S.mean}">Meaning</button><label class="vh" for="script">Arabic style</label><select id="script" data-key="script" data-set="script"><option value="madinah" ${indo ? '' : 'selected'}>Madinah style</option><option value="indopak" ${indo ? 'selected' : ''}>IndoPak style</option></select></div>
   ${n === 1 || n === 9 ? '' : ar(indo ? BISMILLAH_INDO() : QURAN[0].v[0][0])}
   ${s.v.map(([a, tr, en], i) => { const on = S.stop?.n === n && S.stop.v === i + 1; return `<div class="verse" id="v${i + 1}">${ar(indo ? keepEnd(INDO[n - 1][i]) : esc(a), i + 1)}${S.mean ? `<p class="tr">${esc(tr)}</p><p>${esc(en)}</p>` : ''}<button class="stop" data-act="stop" data-n="${n}" data-v="${i + 1}" data-key="stop${i + 1}" aria-pressed="${on}">${ic('mark')}${on ? 'I stopped here' : `Stop at ${i + 1}`}</button></div>`; }).join('')}
   ${n < 114 ? `<button class="solid wide" data-act="surah" data-v="${n + 1}">Next: ${esc(QURAN[n].name)}</button>` : ''}`;
}
const keepEnd = t => esc(t).replace(/(\S+ \u06dd\S*)$/, '<span class="nw">$1</span>'); // the verse mark stays beside the last word
const BISMILLAH_INDO = () => esc(INDO[0][0]).replace(/[\s\u00a0]*[\u06dd\u0660-\u0669\u06f0-\u06f9]+[^]*$/, '');
async function openSurah(n, v) {
  try { await loadQuran(); } catch { return noQuran(); }
  openSheet(() => quranSheet(n));
  if (v > 1) requestAnimationFrame(() => requestAnimationFrame(() => { const el = $('#v' + v, sheet); $('.stop', el)?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'start' }); }));
}

// ---------- Qibla, tasbih, zakat ----------
let compassOff = null, heading = null;
function qiblaSheet() {
  const b = qibla(S.place.la, S.place.lo), turn = heading == null ? 0 : -heading;
  return head('Qibla') + `<p id="q-say" class="q-say" role="status">${qiblaSay(b)}</p>
   <svg class="dial" viewBox="0 0 200 200" role="img" aria-label="Qibla is ${Math.round(b)} degrees from north"><path class="top" d="M100 2l7 11H93z"/><g id="dial" style="transform:rotate(${turn}deg)"><circle cx="100" cy="104" r="84"/>${[['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(([l, a]) => `<text x="100" y="52" transform="rotate(${a} 100 104)">${l}</text>`).join('')}<g transform="rotate(${b} 100 104)"><path class="hand" d="M100 60l10 44H90z"/><path class="kaaba" d="M90 12h20v20H90z"/><path class="band" d="M90 17h20v3.500H90z"/></g><circle class="hub" cx="100" cy="104" r="5"/></g></svg>
   ${compassOff ? '' : `<button class="solid wide" data-act="compass" data-key="compass">${ic('qibla')}Use my phone’s compass</button>`}
   <p class="note">From ${esc(placeName())}, about ${Math.round(qiblaKm(S.place.la, S.place.lo)).toLocaleString('en')} km from the Kaaba. Hold your phone flat and away from metal. If you can, compare with a mosque nearby.</p>`;
}
function qiblaSay(b) {
  if (heading == null) return `Face <b>${Math.round(b)}°</b> from north, towards the <b>${compassWord(b)}</b>.`;
  const d = ((b - heading + 540) % 360) - 180;
  return Math.abs(d) < 5 ? '<b>You are facing the Qibla.</b>' : `Turn <b>${Math.abs(Math.round(d))}°</b> to your <b>${d > 0 ? 'right' : 'left'}</b>.`;
}
async function startCompass() {
  const D = window.DeviceOrientationEvent;
  try { if (D?.requestPermission && await D.requestPermission() !== 'granted') return toast('Compass was not allowed.'); } catch { return toast('Compass is not available here.'); }
  if (!sheet.open || sheetDraw !== qiblaSheet) return;
  const type = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  const on = e => {
    const h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha + (screen.orientation?.angle || 0) : null);
    if (h == null || !sheet.open || sheetDraw !== qiblaSheet) return;
    heading = (h + 360) % 360; const dial = $('#dial'), b = qibla(S.place.la, S.place.lo), say = qiblaSay(b);
    dial.style.transform = `rotate(${-heading}deg)`; if ($('#q-say').innerHTML !== say) $('#q-say').innerHTML = say;
  };
  addEventListener(type, on); compassOff = () => { removeEventListener(type, on); compassOff = heading = null; };
  setTimeout(() => { if (heading == null && compassOff) { compassOff(); if (sheet.open && sheetDraw === qiblaSheet) { drawSheet(); toast('No compass found on this device. Use the direction shown.'); } } }, 2500);
  drawSheet();
}
sheet.addEventListener('close', () => compassOff?.());

const beadsSheet = () => {
  const { k, n } = S.beads, z = ZIKR[k], done = n >= z.goal;
  return head('Tasbih') + `<div class="seg words" role="group" aria-label="Words">${ZIKR.map((x, i) => `<button data-act="zikr" data-v="${i}" data-key="zk${i}" aria-pressed="${i === k}">${x.name}</button>`).join('')}</div>
   <p class="ar mid" lang="ar" dir="rtl" style="font-size:${S.size / 16}rem">${z.ar}</p><p class="mid">${z.en}</p>
   <button class="bead" data-act="bead" data-key="bead" aria-label="Count. ${n} of ${z.goal}"><b>${n}</b><small>${done ? 'Done' : `of ${z.goal}`}</small></button>
   <div class="step mid"><button data-act="zikr" data-v="${k}" data-key="zero">Start again</button>${done && k < 2 ? `<button class="solid" data-act="zikr" data-v="${k + 1}" data-key="nextz">Next: ${ZIKR[k + 1].name}</button>` : ''}</div>
   <p class="note">${ZIKR_NOTE}</p>`;
};
const zakatSheet = () => {
  const f = (k, l, h) => `<label for="z-${k}">${l}</label><input id="z-${k}" data-z="${k}" type="number" inputmode="decimal" min="0" step="any" placeholder="0" value="${V.z[k] || ''}">${h ? `<small>${h}</small>` : ''}`;
  return head('Zakat') + `<p>Add what you have kept for one lunar year. Use the same currency everywhere.</p>
   ${f('cash', 'Cash and savings')}${f('gold', 'Gold, in grams')}${f('goldPrice', 'Price of 1 gram of gold today')}${f('silver', 'Silver, in grams')}${f('silverPrice', 'Price of 1 gram of silver today')}${f('goods', 'Things you sell in a business', 'What they are worth today')}${f('owed', 'Money others will pay back to you')}${f('debts', 'Debts you must pay now', 'This is taken away from the total')}
   <label for="z-by">Compare with</label><select id="z-by" data-z="by"><option value="silver" ${V.z.by === 'silver' ? 'selected' : ''}>Silver, 612.36 g</option><option value="gold" ${V.z.by === 'gold' ? 'selected' : ''}>Gold, 87.48 g</option></select>
   <div class="ask zout" id="zout" role="status">${zakatSay()}</div><p class="note">${ZAKAT_NOTE} These numbers are not saved.</p>`;
};
function zakatSay() {
  const z = zakat(V.z), m = x => x.toLocaleString('en', { maximumFractionDigits: 2 });
  if (z.missing) return `<p>Add the price of 1 gram of ${V.z.gold > 0 && !(V.z.goldPrice > 0) ? 'gold' : V.z.silver > 0 && !(V.z.silverPrice > 0) ? 'silver' : V.z.by} to see your zakat.</p>`;
  return z.due ? `<p>Your zakat is about</p><p class="big"><b>${m(z.due)}</b></p><p>This is 2.5% of ${m(z.total)}.</p>` : `<p><b>No zakat is due on this amount.</b></p><p>You have ${m(z.total)}. Zakat starts at ${m(z.limit)}.</p>`;
}

let CITIES = null;
const norm = x => x.normalize('NFD').replace(/[\u0300-\u036f‘’']/g, '').toLowerCase();
async function loadCities() { if (CITIES) return; try { CITIES = (await (await fetch('data/cities.json')).json()).map(r => { r.k = norm(r[0]); return r; }); const n = {}; for (const r of CITIES) { const k = r[0] + r[1]; (n[k] ??= []).push(r); } for (const l of Object.values(n)) if (l.length > 1) for (const r of l) r.zone = TZ[r[4]].split('/').pop().replace(/_/g, ' '); } catch { CITIES = []; } if (sheet.open && sheetDraw === placeSheet) fillPlaces(); }
const placeSheet = () => head('Where are you?') + `<p>Sahari and iftar are different in every city, so pick the closest one.</p>${inFrame ? '' : `<button class="solid wide" data-act="gps">${ic('pin')}Use my location</button>`}<label for="find">Search for a city or country</label><input id="find" type="search" autocomplete="off" placeholder="For example Dhaka, London, Turkey" value="${esc(V.q)}"><div id="found"></div>`;
function fillPlaces() {
  const box = $('#found'); if (!box) return;
  if (!CITIES) { box.innerHTML = '<p>Loading cities…</p>'; return; }
  const q = norm(V.q.trim()), city = r => `<button class="link" data-act="city" data-v="${CITIES.indexOf(r)}"><span><b>${esc(r[0])}</b><small>${esc(COUNTRIES[r[1]])}${r.zone ? `, ${esc(r.zone)} time` : ''}</small></span></button>`, land = ([c, n]) => `<button class="link" data-act="land" data-v="${c}"><span><b>${esc(n)}</b><small>See cities</small></span></button>`;
  let h;
  if (V.cc) { const l = CITIES.filter(r => r[1] === V.cc && (!q || r.k.includes(q))).slice(0, 60); h = `<div class="crumb"><b>Cities in ${esc(COUNTRIES[V.cc])}</b><button data-act="land" data-v="">All countries</button></div>${l.map(city).join('') || '<p>No city found. Try a bigger city nearby.</p>'}`; }
  else if (q) { const l = Object.entries(COUNTRIES).filter(c => norm(c[1]).startsWith(q)).slice(0, 4), a = [], b = []; for (const r of CITIES) { if (r.k.startsWith(q)) a.push(r); else if (r.k.includes(q)) b.push(r); if (a.length >= 30) break; } h = l.map(land).join('') + [...a, ...b].slice(0, 30).map(city).join('') || '<p>Nothing found. Check the spelling, or try a bigger city nearby.</p>'; }
  else h = `<h3>Countries</h3>${Object.entries(COUNTRIES).map(land).join('')}`;
  box.innerHTML = h;
}
async function setPlace(p) { S.place = p; S.ok = true; S.method = S.asr = S.sAdj = S.iAdj = null; save(); setClock(); sheet.close(); draw(); toast(`Times are now for ${p.n}`); await resync(); }

const dl = { save: null };
function remindSheet() {
  const r = S.remind, t = times(ramDay(cityDate(Date.now(), S.place.tz), S) ? cityDate(Date.now(), S.place.tz) : startDate(S), S), st = Push.state();
  const tog = (k, l, s) => `<label class="tog"><span><b>${l}</b><small>${s}</small></span><input type="checkbox" role="switch" id="r-${k}" data-key="r-${k}" data-rem="${k}" ${r[k] ? 'checked' : ''}></label>`;
  const pick = (k, opts, l) => `<label class="pick" for="r-${k}">${l}<select id="r-${k}" data-key="r-${k}" data-rem="${k}">${opts.map(o => `<option value="${o}" ${r[k] === o ? 'selected' : ''}>${o} minutes before</option>`).join('')}</select></label>`;
  const steps = l => `<ol class="how">${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
  const act = {
    preview: `<h3>Turn on</h3><p>Notifications start working when this app is on its own web address. This preview link cannot send them.</p>`,
    'install-ios': `<h3>First, add the app to your Home Screen</h3>${steps(['Tap the <b>Share</b> button in Safari.', 'Choose <b>Add to Home Screen</b>, then <b>Add</b>.', 'Open <b>Ramadan</b> from your Home Screen and come back here.'])}<p class="note">iPhone allows notifications only from the Home Screen app.</p>`,
    none: `<h3>Turn on</h3><p>This browser cannot get notifications right now. Use the calendar alarms below, or open the app in Chrome or Safari.</p>`,
    blocked: `<h3>Notifications are blocked</h3><p>Open your phone settings, find this app or your browser, and allow notifications. Then come back here.</p>`,
    ready: `${Push.installEvent ? '<button class="wide" data-act="install">Add to Home Screen</button>' : ''}<button class="solid wide" data-act="push-on">${ic('bell')}Turn on notifications</button><p class="note">To send them, our server keeps your reminder times and your browser’s push address. It never gets your city or your trackers. You can turn this off at any time.</p>`,
    on: `${pending() ? '<p class="polar"><b>Your alarms are not updated yet.</b> Open the app with internet to finish.</p>' : ''}<p class="good">${ic('check')}Notifications are on for this phone.</p><div class="step"><button data-act="push-test">Send a test now</button><button data-act="push-off">Turn off</button></div>`
  }[st];
  return head('Alarms and reminders') + `<div class="city">${ic('pin')}<span><b>${esc(placeName())}</b><small>Sahari ends ${clock(t.sahari)}, iftar ${clock(t.iftar)}</small></span><button data-act="place">Change</button></div>
   ${tog('sahari', 'Sahari alarm', 'Wakes you up to eat')}${r.sahari ? pick('sahariMin', [90, 60, 45, 30, 15], 'Sahari alarm time') : ''}${tog('iftar', 'Iftar alarm', 'A warning before it is time')}${r.iftar ? pick('iftarMin', [15, 10, 5], 'Iftar alarm time') : ''}
   ${tog('iftarNow', 'At iftar time', 'With the dua to read')}${tog('dua', 'Gentle dua reminders', 'One a day, plus the last ten nights')}${tog('prayers', 'Prayer times', 'When each of the five prayers starts')}
   ${act}${dl.save ? `<h3>Alarms that work without internet</h3><p>Save sahari and iftar times with your selected alarms to your phone’s calendar. If you change city, do this again.</p><button class="wide" data-act="ics">Save calendar alarms</button>` : ''}<p class="note">Alerts use your phone’s normal notification sound and stay quiet in silent mode. For sahari, also set your clock alarm until you trust these.</p>`;
}

function setSheet() {
  const r = rules(S), step = (k, v, l, h) => `<div class="num-row"><span><b>${l}</b><small>${h}</small></span><div><button data-act="adj" data-p="${k}" data-v="-1" data-key="${k}-" aria-label="${l}: less">−</button><output>${v}</output><button data-act="adj" data-p="${k}" data-v="1" data-key="${k}+" aria-label="${l}: more">+</button></div></div>`, min = v => (v > 0 ? '+' : '') + v + ' min';
  return head('Settings') + `<div class="city">${ic('pin')}<span><b>${esc(placeName())}</b><small>Your city</small></span><button data-act="place">Change</button></div>
   ${step('shift', fmtDate(startDate(S), { day: 'numeric', month: 'short' }), 'First day of Ramadan', 'Change this if your country announces another day')}
   <label for="days">Length of Ramadan</label><select id="days" data-set="days"><option value="30" ${S.days === 30 ? 'selected' : ''}>30 days</option><option value="29" ${S.days === 29 ? 'selected' : ''}>29 days</option></select><p class="note">Choose 29 if the Eid moon is seen after day 29. Alarms for day 30 then stop.</p>
   ${step('sAdj', min(r.sAdj), 'Sahari time', 'Match your mosque if it is earlier or later')}${step('iAdj', min(r.iAdj), 'Iftar time', 'Match your mosque if it is earlier or later')}
   <label for="asr">Asr time</label><select id="asr" data-set="asr"><option value="std" ${r.asr === 'std' ? 'selected' : ''}>Standard (Shafi, Maliki, Hanbali)</option><option value="late" ${r.asr === 'late' ? 'selected' : ''}>Later (Hanafi)</option></select>
   <label for="method">How times are calculated</label><select id="method" data-set="method">${Object.entries(METHODS).map(([k, m]) => `<option value="${k}" ${r.method === k ? 'selected' : ''}>${esc(m[0])}</option>`).join('')}</select><p class="note">We picked the usual one for your country. Change it only if your mosque uses another.</p>
   <label class="tog"><span><b>24-hour clock</b><small>Show 17:50 instead of 5:50 pm</small></span><input type="checkbox" role="switch" id="h24" data-set="h24" ${S.h24 ? 'checked' : ''}></label>
   <h3>Your data</h3><p>Your trackers are saved only on this device.</p><div class="step">${dl.save ? '<button data-act="backup">Save a backup</button>' : ''}<button data-act="restore">Open a backup</button><button data-act="wipe">${V.wipe ? 'Tap again to delete all' : 'Delete everything'}</button></div><input type="file" id="file" accept=".json" hidden>
   <h3>About</h3><p>Free and open source. No account. ${adsOn(inPlay) ? 'This Play Store version shows one small ad to pay for the reminder server.' : 'No ads and no tracking.'} City data from GeoNames.</p><p class="about"><a href="privacy.html">Privacy</a> <a href="notices.html">Credits</a> <a href="https://github.com/connectfazla/ramadan-companion">Source code</a></p>`;
}

// ---------- Draw ----------
const TABS = [['today', 'Today'], ['times', 'Timetable'], ['track', 'Tracker'], ['quran', 'Quran'], ['duas', 'Duas']];
const tab = () => { const h = location.hash.slice(1); return Object.hasOwn(VIEWS, h) ? h : 'today'; };
function draw() {
  const active = document.activeElement, k = active.dataset.key, href = active.getAttribute('href'), t = tab(), sx = $('#strip')?.scrollLeft;
  const openDays = t === 'times' ? [...document.querySelectorAll('.month details')].map(el => el.open) : [];
  $('#top').innerHTML = `<div class="bar-top"><button class="where" data-act="place" data-key="place" aria-label="City: ${esc(placeName())}. Change">${ic('pin')}<span>${esc(S.place.n)}</span>${ic('down')}</button><button class="round" data-act="remind" data-key="bell" aria-label="Alarms and reminders">${ic('bell')}</button><button class="round" data-act="settings" data-key="gear" aria-label="Settings">${ic('gear')}</button></div>
   ${S.mode === 'preview' ? `<div class="demo"><span>Preview with sample entries</span><label class="vh" for="slot">Time of day</label><select id="slot" data-set="slot">${[['sahari', 'Before sahari'], ['day', 'While fasting'], ['iftar', 'At iftar'], ['night', 'At night'], ['now', 'My time now']].map(([v, l]) => `<option value="${v}" ${S.slot === v ? 'selected' : ''}>${l}</option>`).join('')}</select><button data-act="mode" data-v="real">Exit</button></div>` : ''}`;
  $('#main').innerHTML = VIEWS[t]();
  $('#main').dataset.v = t;
  showAd(t);
  if (t === 'quran' && !QURAN) loadQuran().then(() => { if ($('#qlist')) $('#qlist').innerHTML = surahList(); }, () => { if ($('#qlist')) $('#qlist').innerHTML = '<p>The Quran did not load. Check your internet, then open this tab again.</p>'; });
  $('#tabs').innerHTML = TABS.map(([v, l]) => `<a href="#${v}" ${v === t ? 'aria-current="page"' : ''}>${ic(v)}<span>${l}</span></a>`).join('');
  if (openDays.length) document.querySelectorAll('.month details').forEach((el, i) => el.open = openDays[i]);
  if (!sheet.open) {
    const target = k ? $(`[data-key="${CSS.escape(k)}"]`) : active.id ? document.getElementById(active.id) : href ? $(`#tabs a[href="${CSS.escape(href)}"]`) : null;
    target?.focus({ preventScroll: true });
  }
  const st = $('#strip'); if (st) st.scrollLeft = sx ?? 1e5;
  lastKey = tickKey();
}
// ---------- Play Store ad spot (off until both ids in js/tools.js are filled in) ----------
let inPlay = document.referrer.startsWith('android-app://');
try { if (inPlay) sessionStorage.play = 1; else inPlay = !!sessionStorage.play; } catch {}
function showAd(t) {
  const el = $('#ad'), on = adsOn(inPlay) && S.mode === 'real' && AD_TABS.includes(t); el.hidden = !on;
  if (!on || el.dataset.on) return; // loaded once, so taps never reload it
  el.dataset.on = 1; el.innerHTML = `<small>Advertisement</small><ins class="adsbygoogle" data-ad-client="${AD.client}" data-ad-slot="${AD.slot}"></ins>`;
  const j = document.createElement('script'); j.async = true; j.crossOrigin = 'anonymous'; j.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + AD.client; document.head.append(j);
  (window.adsbygoogle ||= []).push({});
}
let lastKey = '';
const tickKey = () => {
  if (tab() === 'today') { const p = phase(); return p.k + p.d + Math.floor(now() / 6e4); }
  return tab() === 'track' && V.seg === 'salat' ? Math.floor(now() / 6e4) : today();
};
setInterval(() => {
  if (sheet.open || tab() === 'duas' || tab() === 'quran') return;
  if (tickKey() !== lastKey) return draw();
  if (tab() !== 'today') return;
  const p = phase();
  if (p.b && p.b - now() < 6e4 && $('#h-b')) $('#h-b').textContent = heroText(p)[1];
}, 1000);
let tt; const toast = m => { const e = $('#toast'); if (e.matches(':popover-open')) e.hidePopover(); e.textContent = m; e.showPopover(); clearTimeout(tt); tt = setTimeout(() => e.hidePopover(), 3500); };
// Not confirmed by the server yet? Remember that, say so, and try again when the internet is back.
const pending = v => { try { if (v === undefined) return !!localStorage['ramadan.sync']; if (v) localStorage['ramadan.sync'] = 1; else delete localStorage['ramadan.sync']; } catch {} };
let rs; const resync = quiet => { if (Push.sub) pending(true); return new Promise(ok => { clearTimeout(rs); rs = setTimeout(async () => {
  if (Push.sub) try { await Push.sync(buildReminders(S, clock, Date.now() - 6e5)); pending(false); } catch { if (!quiet) toast('Your alarms are not updated yet. We will try again when you are online.'); }
  if (sheet.open && sheetDraw === remindSheet) drawSheet(); ok();
}, 600); }); };
const reconnect = async () => { try { await Push.connect(); await Push.forget(); } catch {} if (Push.sub && pending()) await resync(true); else if (sheet.open && sheetDraw === remindSheet) drawSheet(); };
addEventListener('online', reconnect);
// Another tab saved something: use the newest copy, so neither tab overwrites the other
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; load(); S.place ??= guessPlace(); setClock(); draw(); if (sheet.open && sheetDraw !== placeSheet && sheetDraw !== zakatSheet) drawSheet(); });
const saveFile = async (filename, data, done) => { try { await dl.save({ filename, data }); toast(done); } catch (e) { if (e?.code !== 'declined') toast('Your phone could not save the file.'); } };

// ---------- Taps ----------
const ACT = {
  close: () => sheet.close(),
  place: () => { V.q = ''; V.cc = null; openSheet(placeSheet); fillPlaces(); loadCities(); },
  okplace: () => { S.ok = true; save(); draw(); },
  land: v => { V.cc = v || null; V.q = ''; $('#find').value = ''; fillPlaces(); $('#find').focus(); sheet.scrollTop = 0; },
  city: v => { const r = CITIES[v]; setPlace(toPlace(r, TZ[r[4]])); },
  gps: (_, button) => { const current = () => sheet.open && button.isConnected; if (!navigator.geolocation) return toast('Location is not available. Search for your city instead.'); toast('Finding your city…'); navigator.geolocation.getCurrentPosition(async ({ coords: c }) => { await loadCities(); if (!current()) return; if (!CITIES.length) return toast('City list did not load. Try again.'); let b, bd = 1e9; const k = Math.cos(c.latitude * Math.PI / 180); for (const r of CITIES) { const x = r[2] - c.latitude, y = ((r[3] - c.longitude + 540) % 360 - 180) * k, q = x * x + y * y; if (q < bd) { bd = q; b = r; } } setPlace({ n: b[0], cc: b[1], la: +c.latitude.toFixed(2), lo: +c.longitude.toFixed(2), tz: TZ[b[4]] }); }, () => current() && toast('Could not get your location. Search for your city instead.'), { timeout: 15000, maximumAge: 6e5 }); },
  remind: () => openSheet(remindSheet), settings: () => { V.wipe = 0; openSheet(setSheet); }, dua: v => openSheet(() => duaSheet(v)),
  mode: v => { S.mode = v; V.day = V.open = null; save(); setClock(); draw(); scrollTo(0, 0); },
  seg: v => { V.seg = v; V.day = V.open = null; draw(); },
  day: v => { if (v > today()) return toast('That day has not come yet.'); V.day = v; V.open = null; draw(); },
  tick: (v, b) => { const d = b.dataset.d, m = entry(d).p?.[v]; if (b.getAttribute('aria-disabled')) return toast(`This prayer starts at ${clock(times(d, S)[v] || times(d, S).isha)}.`); if (m) { V.open = V.open === d + v ? null : d + v; draw(); } else { V.open = d + v; edit(d, e => e.p[v] = 'ontime'); } },
  mark: (v, b) => { V.open = null; edit(b.dataset.d, e => { if (v) e.p[b.dataset.p] = v; else delete e.p[b.dataset.p]; }); $(`[data-key="t${b.dataset.d}${b.dataset.p}"]`)?.focus(); },
  fast: (v, b) => edit(b.dataset.d, e => { if (e.f === v) delete e.f; else e.f = v; }),
  q: v => edit(today(), e => e.q = Math.max(0, (e.q || 0) + +v)),
  made: v => { S.made[S.mode] = Math.max(0, S.made[S.mode] + +v); save(); draw(); },
  size: v => { S.size = Math.min(58, Math.max(26, S.size + +v)); save(); drawSheet(); },
  fav: v => { S.fav = S.fav.includes(v) ? S.fav.filter(x => x !== v) : [...S.fav, v]; save(); drawSheet(); draw(); },
  copy: v => { const u = DUAS.find(x => x.id === v), q = SURAHS.find(x => x.id === v); navigator.clipboard.writeText(u ? [u.ar, u.tr, u.en, u.s].join('\n\n') : q.v.map(x => x[0].trim()).join('\n')).then(() => toast('Copied'), () => toast('Your phone did not allow copying.')); },
  surah: v => openSurah(+v), resume: () => openSurah(S.stop.n, S.stop.v),
  mean: () => { S.mean = !S.mean; save(); drawSheet(); },
  stop: (v, b) => { const n = +b.dataset.n; S.stop = S.stop?.n === n && S.stop.v === +v ? null : { n, v: +v, name: QURAN[n - 1].name }; save(); drawSheet(); draw(); toast(S.stop ? 'Saved. You can continue from here.' : 'Bookmark removed'); },
  qibla: () => openSheet(qiblaSheet), compass: startCompass, beads: () => openSheet(beadsSheet), zakat: () => { V.z ??= { by: 'silver' }; openSheet(zakatSheet); },
  zikr: v => { S.beads = { k: +v, n: 0 }; save(); drawSheet(); },
  bead: () => { const b = S.beads, z = ZIKR[b.k]; if (b.n >= z.goal) return toast(b.k < 2 ? 'This one is done. Go to the next.' : 'All done. May Allah accept it.'); b.n++; save(); navigator.vibrate?.(b.n === z.goal ? [80, 60, 80] : 15); if (b.n === z.goal) return drawSheet(); const el = $('.bead'); $('b', el).textContent = b.n; el.setAttribute('aria-label', `Count. ${b.n} of ${z.goal}`); },
  share: async () => { const d = ramDay(today(), S) ? today() : startDate(S), t = times(d, S), text = `Ramadan times for ${S.place.n}, ${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}\nSahari ends: ${clock(t.sahari)}\nIftar: ${clock(t.iftar)}`; try { if (navigator.share) await navigator.share({ text, ...(inFrame ? {} : { url: location.origin + location.pathname }) }); else { await navigator.clipboard.writeText(text); toast('Times copied. Paste them in a message.'); } } catch (e) { if (e.name !== 'AbortError') toast('Your phone did not allow sharing.'); } },
  adj: (v, b) => { const k = b.dataset.p, r = rules(S), lim = k === 'shift' ? 2 : 30; S[k] = Math.min(lim, Math.max(-lim, (k === 'shift' ? S.shift : r[k]) + +v)); save(); setClock(); draw(); drawSheet(); resync(); },
  install: async () => { const e = Push.installEvent; Push.installEvent = null; await e.prompt(); drawSheet(); },
  'push-on': async () => { if (!S.ok) { toast('First check that your city is right.'); return ACT.place(); } try { toast(await Push.on(buildReminders(S, clock)) ? 'Reminders are on' : 'Notifications were not allowed.'); } catch (e) { console.error(e); toast('Could not turn on notifications. Try again.'); } drawSheet(); draw(); },
  'push-test': async () => { try { await Push.test(); toast('Sent. It should arrive in a few seconds.'); } catch { toast('The test did not go through. Try again.'); } },
  'push-off': async () => { await Push.off(); drawSheet(); draw(); toast('Reminders are off'); },
  ics: () => saveFile('ramadan-alarms.ics', buildCalendar(S, clock), 'Open the file to add the alarms to your calendar.'),
  backup: () => saveFile('ramadan-backup.json', JSON.stringify(S, null, 1), 'Backup saved'),
  restore: () => $('#file').click(),
  wipe: () => { if (!V.wipe) { V.wipe = 1; return drawSheet(); } V.wipe = 0; V.z = undefined; V.q = V.qq = ''; Push.off(); pending(false); S = { ...blank(), place: guessPlace(), mode: S.mode, log: { preview: {}, real: {} } }; save(); setClock(); sheet.close(); draw(); toast('Everything was deleted, and reminders are off'); }
};
document.addEventListener('click', e => {
  if (e.target === sheet) {
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close();
    return;
  }
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (!sheet.open && ['place', 'remind', 'settings', 'dua', 'surah', 'resume', 'qibla', 'beads', 'zakat'].includes(b.dataset.act)) openerKey = b.dataset.key ? `[data-key="${CSS.escape(b.dataset.key)}"]` : `[data-act="${b.dataset.act}"]`;
  ACT[b.dataset.act](b.dataset.v, b);
});
document.addEventListener('input', e => { if (e.target.id === 'find') { V.q = e.target.value; fillPlaces(); } else if (e.target.id === 'qfind') { V.qq = e.target.value; $('#qlist').innerHTML = surahList(); } else if (e.target.dataset.z) { V.z[e.target.dataset.z] = e.target.value; $('#zout').innerHTML = zakatSay(); } });
document.addEventListener('change', async e => {
  const el = e.target, k = el.dataset.set, r = el.dataset.rem;
  if (r) { S.remind[r] = el.type === 'checkbox' ? el.checked : +el.value; save(); drawSheet(); draw(); resync(); }
  else if (k === 'script') { S.script = el.value; save(); await loadQuran().catch(noQuran); if (S.script === 'indopak' && !INDO) { S.script = 'madinah'; save(); } if (sheet.open) drawSheet(); }
  else if (k) { S[k] = k === 'h24' ? el.checked : k === 'goal' || k === 'days' ? +el.value : el.value; save(); setClock(); draw(); if (sheet.open) drawSheet(); if (k !== 'goal' && k !== 'slot') resync(); }
  else if (el.id === 'file' && el.files[0]) {
    const previous = S;
    try {
      const restored = readBackup(await el.files[0].text());
      if (!sheet.open || !el.isConnected) return;
      S = restored; setClock(); draw(); if (!save()) { S = previous; setClock(); draw(); return; } sheet.close(); toast('Backup opened'); resync();
    } catch { if (S !== previous) { S = previous; setClock(); draw(); } el.value = ''; toast('That file is not a Ramadan companion backup.'); }
  }
});
function route(event) { const h = location.hash.slice(1); if (h.startsWith('dua-') && [...DUAS, ...SURAHS].some(x => x.id === h.slice(4))) { history.replaceState(null, '', '#duas'); V.open = null; draw(); ACT.dua(h.slice(4)); } else { if (sheet.open) sheet.close(); V.open = null; draw(); if (event) $('#main').focus({ preventScroll: true }); scrollTo(0, 0); } }
addEventListener('hashchange', route);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); Push.installEvent = e; if (sheet.open && sheetDraw === remindSheet) drawSheet(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (!sheet.open) { load(); S.place ??= guessPlace(); setClock(); draw(); } reconnect(); });

setClock(); route();
Push.init().then(() => { if (Push.sub) resync(); draw(); if (sheet.open && sheetDraw === remindSheet) drawSheet(); });
if (inFrame) { if (window.claude?.use) window.claude.use('downloads').then(d => { if (d) dl.save = x => d.save(x); if (sheet.open && sheetDraw !== placeSheet) drawSheet(); }); }
else dl.save = async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: filename.endsWith('.ics') ? 'text/calendar' : 'application/json' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); };
}
