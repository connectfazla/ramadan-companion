// Optional sign-in with Google through Supabase. The phone always keeps its own copy.
// These values are public. supabase/saves.sql lets each person reach only their own row.
const CLOUD = 'https://mfmokvcszuongbhtwacr.supabase.co';
const CLOUD_KEY = 'sb_publishable_1SNpxze3SYXYZn3MPUOeCw_Wsu4HDkK';
const GOOGLE_ID = '101373924813-pka50jvmno6huc28hppp3rim0j98u8fh.apps.googleusercontent.com';
// Google returns to a page of ours, so its sign-in screen names our own address. That page opens the Android app.
const ANDROID_RETURN = 'https://app.getramadan.info/signed-in.html';

// What a new phone starts with. Without it, defaults would replace saved values on first sign-in.
const PACK_START = { goal: 1, made: 0 };
const STOP = /^(\d+):(\d+) (.{1,40})$/; // surah, verse and the surah's name
const PACK_RULES = (() => {
  const whole = (min, max) => v => Number.isSafeInteger(v) && v >= min && v <= max;
  const one = (...list) => v => list.includes(v), day = '^\\d{4}-\\d{2}-\\d{2} ';
  return [
    [/^goal$/, one(1, 2, 3)], [/^made$/, whole(0, 1e4)], [/^fav [\w-]+$/, one(1)],
    [/^stop$/, v => { const [, n, a] = STOP.exec(v) || []; return n >= 1 && n <= 114 && a >= 1 && a <= 286; }],
    [/^extra$/, v => realDay(v)],
    [RegExp(day + '(fajr|dhuhr|asr|maghrib|isha|tar)$'), one('ontime', 'group', 'late', 'missed')],
    [RegExp(day + 'fast$'), one('yes', 'no', 'ex')], [RegExp(day + 'pages$'), whole(1, 1e5)],
    [RegExp(day + 'night$'), whole(1, 15)], [RegExp(day + 'shawwal$'), one(1)]
  ];
})();
const realDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && addDays(d, 0) === d;

// The records as one flat list, so two phones can be compared entry by entry.
// City, alarms and settings are left out on purpose.
function pack(s) {
  const o = { goal: s.goal, made: s.made.real }, g = s.guide.real;
  if (s.stop) o.stop = `${s.stop.n}:${s.stop.v} ${s.stop.name}`;
  if (g.extraDay) o.extra = g.extraDay;
  for (const id of s.fav) o['fav ' + id] = 1;
  for (const [d, mask] of Object.entries(g.nights)) o[d + ' night'] = mask;
  for (const d of g.shawwal) o[d + ' shawwal'] = 1;
  for (const [d, e] of Object.entries(s.log.real)) {
    for (const [prayer, mark] of Object.entries(e.p || {})) o[d + ' ' + prayer] = mark;
    if (e.f) o[d + ' fast'] = e.f;
    if (e.q) o[d + ' pages'] = e.q;
  }
  return o;
}

// The same list back as saved data. Anything that is not valid is skipped.
function unpack(s, o) {
  const real = {}, g = { nights: {}, shawwal: [], extraDay: null }, fav = [];
  let { goal, made } = PACK_START, stop = null;
  for (const [k, v] of Object.entries(o)) {
    if (!PACK_RULES.some(([key, valid]) => key.test(k) && valid(v))) continue;
    const [d, what] = k.split(' ');
    if (k === 'goal') goal = v;
    else if (k === 'made') made = v;
    else if (k === 'extra') g.extraDay = v;
    else if (k === 'stop') { const [, n, a, name] = STOP.exec(v); stop = { n: +n, v: +a, name }; }
    else if (d === 'fav') fav.push(what);
    else if (!realDay(d)) continue;
    else if (what === 'night') g.nights[d] = v;
    else if (what === 'shawwal') g.shawwal.push(d);
    else {
      const e = real[d] ??= { p: {} };
      if (what === 'fast') e.f = v; else if (what === 'pages') e.q = v; else e.p[what] = v;
    }
  }
  g.shawwal = g.shawwal.sort().slice(0, 6);
  return { goal, stop, fav, made: { ...s.made, real: made }, log: { ...s.log, real }, guide: { ...s.guide, real: g } };
}

// What changed on this phone since the last sync wins. Everything else comes from the account.
function mergePacks(base, mine, theirs) {
  const o = {};
  for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs), ...Object.keys(base)])) {
    // A newer version of the app may save things this one does not know. Leave those alone.
    const known = PACK_RULES.some(([key]) => key.test(k));
    const v = known && mine[k] !== base[k] ? mine[k] : theirs[k];
    if (v !== undefined) o[k] = v;
  }
  return o;
}
const samePack = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => a[x] === b[x]); };

const Account = (() => {
  const KEY = 'ramadan.account', ASKED = 'ramadan.signin';
  let app, timer;
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const put = a => a ? localStorage.setItem(KEY, JSON.stringify(a)) : localStorage.removeItem(KEY);
  const base64 = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  const random = () => base64(crypto.getRandomValues(new Uint8Array(32)));
  const home = () => typeof Android !== 'undefined' && Android ? ANDROID_RETURN : location.origin + '/';

  async function call(path, { method = 'POST', body, token, headers } = {}) {
    const r = await fetch(CLOUD + path, {
      method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000), cache: 'no-store',
      headers: { apikey: CLOUD_KEY, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }), ...headers }
    });
    const text = await r.text();
    let data = null; try { data = JSON.parse(text); } catch {}
    if (!r.ok) throw Object.assign(Error('Account request failed: ' + r.status), { status: r.status, code: data?.code });
    return data;
  }
  const session = r => ({ id: r.user.id, email: r.user.email, access: r.access_token, refresh: r.refresh_token, exp: Date.now() + r.expires_in * 1000 });

  // The account as it is now, with a working token. Throws if this phone has to sign in again.
  async function ready() {
    const a = get();
    if (!a?.refresh) throw Error('Signed out');
    if (a.exp - Date.now() > 60000) return a;
    try {
      const fresh = session(await call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: a.refresh } }));
      if (get()?.id !== a.id) throw Error('Signed out');
      const next = { ...get(), ...fresh }; put(next); return next;
    } catch (e) {
      if ([400, 401, 403].includes(e.status) && get()?.id === a.id) put({ ...get(), access: null, refresh: null });
      throw e;
    }
  }
  async function rest(path, options) {
    const a = await ready();
    try { return await call('/rest/v1/' + path, { ...options, token: a.access, headers: { Prefer: 'return=representation' } }); }
    catch (e) {
      if (get()?.id === a.id) {
        if (e.status === 401) put({ ...get(), exp: 0 });
        if (e.code === '23503') put({ ...get(), access: null, refresh: null }); // the account was deleted on another phone
      }
      throw e;
    }
  }

  async function syncNow() {
    const { id, rev: seen } = await ready();
    let rows = await rest(`saves?select=data,rev&rev=neq.${seen}`, { method: 'GET' });
    for (let attempt = 0; attempt < 4; attempt++) {
      const a = get();
      if (a?.id !== id) return; // signed out while we waited
      const had = app.load(), rev = rows[0]?.rev ?? a.rev, theirs = rows[0]?.data ?? a.base;
      const next = mergePacks(had ? a.base : PACK_START, pack(S), theirs);
      if (!samePack(pack(S), next)) { Object.assign(S, unpack(S, next)); if (!app.save()) throw Error('Not saved'); app.draw(); }
      if (rev && samePack(next, theirs)) return put({ ...a, base: next, rev });
      try {
        const [row] = rev ? await rest(`saves?select=rev&rev=eq.${rev}`, { method: 'PATCH', body: { data: next } })
          : await rest('saves?select=rev', { body: { data: next } });
        if (row) { const b = get(); if (b?.id === id) put({ ...b, base: next, rev: row.rev }); return; }
      } catch (e) { if (e.code !== '23505') throw e; }
      // Another phone saved first. Read its copy and compare again.
      rows = await rest('saves?select=data,rev', { method: 'GET' });
      if (!rows[0]) { const b = get(); if (b?.id === id) put({ ...b, rev: 0 }); }
    }
    throw Error('Too many changes at once');
  }

  const me = {
    get,
    bind(hooks) { app = hooks; },
    dirty() { const a = get(); return !!a && (!a.rev || !samePack(mergePacks(a.base, pack(S), a.base), a.base)); },
    // One sync at a time, also when the app is open in two tabs
    sync() { clearTimeout(timer); return get()?.refresh ? navigator.locks.request('ramadan-sync', syncNow) : Promise.resolve(); },
    soon() { if (!get()?.refresh || !me.dirty()) return; clearTimeout(timer); timer = setTimeout(() => me.sync().catch(() => {}).then(app.status), 2500); },
    async available() { try { return !!(await call('/auth/v1/settings', { method: 'GET' })).external.google; } catch { return false; } },
    async start() {
      // Google signs the hash of the nonce into its answer. Only this phone knows the nonce, so a stolen answer is useless.
      const nonce = random(), state = S.lang + '.' + random();
      localStorage.setItem(ASKED, JSON.stringify({ nonce, state }));
      const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)))].map(b => b.toString(16).padStart(2, '0')).join('');
      location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: GOOGLE_ID, redirect_uri: home(), response_type: 'id_token', scope: 'openid email profile', nonce: hash, state, prompt: 'select_account' });
    },
    // Google sent the person back. True once signed in, false if this link is not for us.
    async finish(url) {
      const q = new URLSearchParams(new URL(url).hash.slice(1)), token = q.get('id_token');
      let asked = null; try { asked = JSON.parse(localStorage.getItem(ASKED)); } catch {}
      if (!asked || q.get('state') !== asked.state) return false;
      localStorage.removeItem(ASKED);
      if (!token) throw Error('Not signed in');
      const s = session(await call('/auth/v1/token?grant_type=id_token', { body: { provider: 'google', id_token: token, nonce: asked.nonce } })), old = get();
      put({ ...(old?.id === s.id ? { base: old.base, rev: old.rev } : { base: PACK_START, rev: 0 }), ...s });
      return true;
    },
    // Only this phone. Records leave it once the account has them all.
    async signOut() {
      await me.sync();
      if (me.dirty()) throw Error('Not saved yet');
      me.leave();
      Object.assign(S, unpack(S, PACK_START)); app.save(); app.draw();
    },
    leave() { const a = get(); clearTimeout(timer); put(null); if (a?.access) call('/auth/v1/logout?scope=local', { token: a.access }).catch(() => {}); },
    async remove() { await rest('rpc/delete_my_account', { body: {} }); clearTimeout(timer); put(null); }
  };
  return me;
})();
