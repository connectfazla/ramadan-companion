import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../public/js/${f}.js`, import.meta.url), 'utf8');
const plain = x => JSON.parse(JSON.stringify(x));

// A small copy of what Supabase does with the table in supabase/saves.sql
function cloud() {
  const c = { online: true, row: null, dead: false, gone: false, calls: [], before: null };
  c.fetch = async (url, { method, headers, body }) => {
    const u = new URL(url), data = body && JSON.parse(body), reply = (status, x) => ({ ok: status < 300, status, text: async () => x === undefined ? '' : JSON.stringify(x) });
    c.calls.push(method + ' ' + u.pathname);
    if (!c.online) throw TypeError('Failed to fetch');
    assert.ok(headers.apikey);
    const login = { access_token: 'access', refresh_token: 'refresh', expires_in: 3600, user: { id: 'user-1', email: 'a@example.invalid' } };
    if (u.pathname === '/auth/v1/token') return c.dead ? reply(400, { code: 'refresh_token_not_found' }) : reply(200, login);
    if (u.pathname === '/auth/v1/logout') return reply(204);
    if (u.pathname === '/auth/v1/settings') return reply(200, { external: { google: true } });
    assert.equal(headers.Authorization, 'Bearer access');
    if (u.pathname === '/rest/v1/rpc/delete_my_account') { c.row = null; c.gone = true; return reply(204); }
    if (method === 'GET') {
      const not = u.searchParams.get('rev')?.replace('neq.', '');
      return reply(200, c.row && c.row.rev !== Number(not) ? [plain(c.row)] : []);
    }
    c.before?.(); c.before = null;
    if (c.gone) return reply(409, { code: '23503' });
    if (method === 'POST') { if (c.row) return reply(409, { code: '23505' }); c.row = { data: data.data, rev: 1 }; return reply(201, [{ rev: 1 }]); }
    if (!c.row || c.row.rev !== Number(u.searchParams.get('rev').replace('eq.', ''))) return reply(200, []);
    c.row = { data: data.data, rev: c.row.rev + 1 }; return reply(200, [{ rev: c.row.rev }]);
  };
  return c;
}

function phone(c) {
  const store = new Map(), localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const ctx = vm.createContext({ console, URL, URLSearchParams, TextEncoder, AbortSignal, btoa, Date, Intl, crypto: webcrypto, localStorage, fetch: c.fetch, location: { origin: 'https://app.test', pathname: '/' },
    setTimeout: () => 0, clearTimeout() {}, navigator: { userAgent: '', languages: ['en'], locks: { request: (_, f) => f() } } });
  const run = code => vm.runInContext(code, ctx);
  run('var self = globalThis, top = self;' + ['adhan.umd.min', 'geo', 'quran', 'i18n', 'bd', 'times', 'guide', 'account'].map(read).join('\n;'));
  run(`let S = { goal: 1, fav: [], stop: null, made: { real: 0, preview: 0 }, log: { real: {}, preview: null }, guide: blankGuide(), place: { n: 'Dhaka' } };
    const save = () => { localStorage.setItem('s', JSON.stringify(S)); return true; }; save();
    Account.bind({ save, status() {}, draw() {}, load() { const s = localStorage.getItem('s'); if (s) S = JSON.parse(s); return !!s; } });`);
  return {
    run, store, sync: () => run('Account.sync()'), state: () => plain(run('S')), edit: code => run(code + '; save()'), account: () => plain(run('Account.get()')), dirty: () => run('Account.dirty()'),
    async signIn() { await run('Account.start()'); assert.equal(await run(`Account.finish('https://app.test/#id_token=abc&state=' + encodeURIComponent(JSON.parse(localStorage.getItem('ramadan.signin')).state))`), true); await run('Account.sync()'); }
  };
}
const fast = (d, f) => `(S.log.real['${d}'] ??= { p: {} }).f = '${f}'`;

test('records survive packing, and bad values are dropped', () => {
  const p = phone(cloud());
  p.edit(`S.goal = 2; S.fav = ['iftar', 'q-1']; S.stop = { n: 2, v: 255, name: 'Al-Baqarah' }; S.made.real = 3;
    S.log.real = { '2027-02-09': { p: { fajr: 'ontime', tar: 'group' }, f: 'yes', q: 20 } }; S.guide.real = { nights: { '2027-03-01': 5 }, shawwal: ['2027-03-12'], extraDay: '2027-04-08' }`);
  const before = p.state(); p.run('Object.assign(S, unpack(S, pack(S)))');
  assert.deepEqual(p.state(), before);
  assert.equal(JSON.stringify(p.run('pack(S)')).includes('Dhaka'), false, 'the city must not be sent');
  const bad = { goal: 9, made: -1, stop: '200:1 X', extra: '2027-13-40', 'fav <b>': 1, '2027-02-30 fast': 'yes', '2027-02-09 fajr': '<i>', '2027-02-09 pages': 1.5, '__proto__ x': 1 };
  assert.deepEqual(plain(p.run(`pack({ ...S, ...unpack(S, JSON.parse('${JSON.stringify(bad)}')) })`)), { goal: 1, made: 0 });
});

test('two phones end up the same, and each keeps what it changed', async () => {
  const c = cloud(), a = phone(c), b = phone(c);
  a.edit(`S.goal = 3; ${fast('2027-02-09', 'yes')}`); await a.signIn();
  b.edit(fast('2027-02-10', 'no')); await b.signIn(); await a.sync();
  assert.deepEqual(a.state(), b.state()); assert.equal(b.state().goal, 3, 'a default never replaces a saved value');
  a.edit(`delete S.log.real['2027-02-09'].f`); b.edit(`S.fav.push('iftar')`); await a.sync(); await b.sync(); await a.sync();
  assert.deepEqual(a.state().log.real, { '2027-02-10': { p: {}, f: 'no' } }); assert.deepEqual(a.state().fav, ['iftar']); assert.equal(b.dirty(), false);
  const n = c.calls.length; await a.sync(); assert.equal(c.calls.length, n + 1, 'nothing new means one small request');
});

test('a save from another phone in the same moment is kept', async () => {
  const c = cloud(), a = phone(c); await a.signIn();
  c.before = () => { c.row = { data: { ...c.row.data, '2027-02-11 fast': 'yes', 'from a newer app': 7 }, rev: c.row.rev + 1 }; };
  a.edit(fast('2027-02-12', 'ex')); await a.sync();
  for (const k of ['2027-02-11 fast', '2027-02-12 fast', 'from a newer app']) assert.ok(c.row.data[k], k);
  a.edit('S.goal = 2'); await a.sync(); assert.equal(c.row.data['from a newer app'], 7); assert.equal(a.dirty(), false);
});

test('offline changes wait, and losing this phone’s copy deletes nothing in the account', async () => {
  const c = cloud(), a = phone(c); a.edit(fast('2027-02-09', 'yes')); await a.signIn();
  c.online = false; a.edit('S.goal = 2'); await assert.rejects(a.sync()); assert.equal(a.dirty(), true);
  await assert.rejects(a.run('Account.signOut()')); assert.equal(a.state().goal, 2, 'signing out offline must not lose records');
  c.online = true; await a.sync(); assert.equal(c.row.data.goal, 2);
  a.store.delete('s'); a.run(`S = { ...S, goal: 1, log: { real: {} } }`); await a.sync();
  assert.equal(c.row.data['2027-02-09 fast'], 'yes'); assert.equal(a.state().goal, 2);
});

test('sign out empties the phone only, and deleting the account keeps the phone', async () => {
  const c = cloud(), a = phone(c); a.edit(fast('2027-02-09', 'yes')); await a.signIn();
  await a.run('Account.signOut()'); assert.equal(a.account(), null); assert.deepEqual(a.state().log.real, {}); assert.equal(c.row.data['2027-02-09 fast'], 'yes');
  await a.signIn(); assert.equal(a.state().log.real['2027-02-09'].f, 'yes');
  const b = phone(c); await b.signIn();
  await a.run('Account.remove()'); assert.equal(a.account(), null); assert.equal(c.row, null); assert.equal(a.state().log.real['2027-02-09'].f, 'yes');
  b.edit('S.goal = 2'); await assert.rejects(b.sync()); assert.equal(b.account().refresh, null); assert.equal(b.state().goal, 2);
});

test('an ended session asks to sign in again, and foreign links are ignored', async () => {
  const c = cloud(), a = phone(c); await a.signIn();
  a.run(`localStorage.setItem('ramadan.account', JSON.stringify({ ...Account.get(), exp: 0 }))`);
  c.online = false; await assert.rejects(a.sync()); assert.ok(a.account().refresh, 'being offline is not a sign out');
  c.online = true; c.dead = true; await assert.rejects(a.sync()); assert.equal(a.account().refresh, null);
  assert.equal(await a.run(`Account.finish('https://app.test/#id_token=someone-else&state=x')`), false);
});
