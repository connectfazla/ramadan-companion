import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { get } from 'node:http';
import { gunzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp, checkItems, checkSubscription } from '../server/index.js';

const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/example', keys: { p256dh: Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 1)]).toString('base64url'), auth: Buffer.alloc(16, 1).toString('base64url') } };
const item = (at, title = 'Reminder') => ({ at, title, body: 'Body', hash: 'today', tag: 'test' });

async function setup(t, send = async () => {}, { files, ...env } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'reminders-'));
  const publicDir = files && join(dir, 'public');
  if (files) {
    mkdirSync(publicDir);
    for (const [name, data] of Object.entries(files)) writeFileSync(join(publicDir, name), data);
  }
  const saved = process.env;
  let app;
  try {
    process.env = { ...saved, ANDROID_PACKAGE: '', ANDROID_CERT_SHA256: '', ADSENSE_PUBLISHER: '', ...env };
    app = createApp({ dir, send, publicDir });
  } finally { process.env = saved; }
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => app.server.close(resolve));
    app.db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const origin = 'http://127.0.0.1:' + app.server.address().port;
  const post = (path, body, headers) => fetch(origin + '/api/' + path, {
    method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers }
  }).then(r => r.status);
  const sync = async (items, subscription = sub) => assert.equal(await post('subscribe', { subscription, items }), 204);
  return { ...app, dir, origin, post, sync, publicDir };
}

test('rejects malformed endpoints, coerced fields and incorrect media types', async t => {
  for (const endpoint of [[sub.endpoint], sub.endpoint + '#alias', 'https://user@fcm.googleapis.com/path', ' https://fcm.googleapis.com/path'])
    assert.equal(checkSubscription({ ...sub, endpoint }), false);
  assert.equal(checkSubscription({ ...sub, keys: { ...sub.keys, auth: '' } }), false);
  for (const extra of [{ hash: ['today'] }, { tag: undefined }, { tag: { toString: null } }])
    assert.equal(checkItems([{ ...item(Date.now()), ...extra }]), false);
  const { post, origin } = await setup(t);
  assert.equal(await post('unsubscribe', { endpoint: [sub.endpoint] }), 400);
  assert.equal(await post('test', { endpoint: {} }), 400);
  assert.equal(await post('subscribe', { subscription: sub, items: [] }, { 'content-type': 'application/jsonx' }), 405);
  assert.equal((await fetch(origin + '/%zz')).status, 400);
});

test('TRUST_PROXY=0 ignores forwarded addresses when limiting requests', async t => {
  const { post } = await setup(t);
  const env = process.env;
  process.env = { ...env, TRUST_PROXY: '0', RATE_LIMIT: '1' };
  try {
    const send = ip => post('unsubscribe', sub, { 'x-forwarded-for': ip });
    assert.equal(await send('192.0.2.1'), 204);
    assert.equal(await send('192.0.2.2'), 429);
  } finally { process.env = env; }
});

test('sync replaces future items, strips extra data and keeps distinct simultaneous reminders', async t => {
  const messages = [], at = Date.now() + 60000;
  const { sync, tick } = await setup(t, async (s, msg, opts) => messages.push([JSON.parse(msg), opts.TTL]));
  await sync([item(at, 'old')]);
  await sync([item(at), { ...item(at), private: 'discard' }, item(at, 'other')]);
  assert.equal(await tick(at + 590000), 2);
  assert.deepEqual(messages, [
    [{ title: 'Reminder', body: 'Body', hash: 'today', tag: 'test' }, 10],
    [{ title: 'other', body: 'Body', hash: 'today', tag: 'test' }, 10]
  ]);
});

test('a crash during dispatch leaves pending work on disk, successful sends stay removed', async t => {
  const at = Date.now() + 60000;
  const { sync, tick, keys, dir } = await setup(t);
  await sync([item(at), item(at + 1)]);
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { createApp } from '${new URL('../server/index.js', import.meta.url)}';
    await createApp({ send() { process.exit(42); } }).tick(${at + 1});
  `], { env: { ...process.env, DATA_DIR: dir } });
  assert.equal(child.status, 42, child.stderr.toString());
  const restarted = createApp({ dir, send: async () => {} });
  try {
    assert.equal(restarted.keys.publicKey, keys.publicKey);
    assert.equal(await restarted.tick(at + 1), 2);
  } finally { restarted.db.close(); }
  assert.equal(await tick(at + 1), 0);
});

test('resync retains due work, temporary failures respect Retry-After and expiry', async t => {
  const at = Date.now() + 60000;
  const { sync, tick, db } = await setup(t, async (s, msg) => {
    const statusCode = Number(JSON.parse(msg).title);
    if (statusCode) throw Object.assign(new Error(), { statusCode, headers: { 'retry-after': '60' } });
  });
  await sync(['429', '503', '400'].map(title => item(at, title)));
  t.mock.timers.enable({ apis: ['Date'], now: at });
  await sync([...['429', '503', '400'].map(title => item(at, title)), item(at + 1000)]);
  assert.equal(await tick(at), 3);
  assert.equal(await tick(at + 59000), 1);
  assert.equal(await tick(at + 60000), 2);
  assert.equal(await tick(at + 600001), 0);
  assert.equal(db.prepare('SELECT count(*) n FROM items').get().n, 0);
});

test('a stuck provider cannot stall the next batch or cause concurrent duplicate sends', async t => {
  const at = Date.now() + 60000;
  let calls = 0, timeout;
  const { sync, tick } = await setup(t, async (s, msg, opts) => {
    timeout = opts.timeout;
    if (++calls === 1) await new Promise(() => {});
  });
  await sync(Array.from({ length: 101 }, (_, i) => item(at, String(i))));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sending = tick(at);
  assert.equal(await tick(at), 0);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 101);
  assert.equal(timeout, 10000);
  t.mock.timers.tick(timeout);
  assert.equal(await sending, 101);
  assert.equal(await tick(at + 30000), 1);
  assert.equal(await tick(at + 60000), 0);
});

test('completion of an old send cannot delete replacement work with a reused rowid', async t => {
  const at = Date.now() + 60000, pending = Promise.withResolvers();
  const { sync, post, tick } = await setup(t, async () => pending.promise);
  await sync([item(at)]);
  const sending = tick(at);
  assert.equal(await post('unsubscribe', sub), 204);
  await sync([item(at + 1)]);
  pending.resolve();
  await sending;
  assert.equal(await tick(at + 1), 1);
});

test('a delayed gone response cannot cancel a subscription with new keys', async t => {
  const pending = Promise.withResolvers(), started = Promise.withResolvers();
  const { sync, post, db } = await setup(t, () => { started.resolve(); return pending.promise; });
  await sync([]);
  const testing = post('test', sub);
  await started.promise;
  await sync([], { ...sub, keys: { ...sub.keys, auth: Buffer.alloc(16, 2).toString('base64url') } });
  pending.reject({ statusCode: 410 });
  assert.equal(await testing, 502);
  assert.equal(db.prepare('SELECT count(*) n FROM subs').get().n, 1);
});

test('an unsubscribe during a slow batch cancels all sends that have not started', async t => {
  const at = Date.now() + 60000, pending = Promise.withResolvers();
  let calls = 0;
  const { sync, post, tick } = await setup(t, () => { calls++; return pending.promise; });
  await sync(Array.from({ length: 301 }, (_, i) => item(at, String(i))));
  const sending = tick(at);
  assert.equal(calls, 300);
  assert.equal(await post('unsubscribe', sub), 204);
  pending.resolve();
  assert.equal(await sending, 300);
  assert.equal(calls, 300);
});

test('a failed database write does not release the tick lock while another push is pending', async t => {
  const at = Date.now() + 60000, pending = Promise.withResolvers();
  const { sync, tick, db } = await setup(t, async (s, msg) => {
    if (JSON.parse(msg).title === 'slow') await pending.promise;
  });
  await sync([item(at), item(at, 'slow')]);
  db.exec("CREATE TRIGGER fail BEFORE DELETE ON items BEGIN SELECT RAISE(FAIL, 'write failed'); END");
  const sending = assert.rejects(tick(at), /write failed/);
  await new Promise(resolve => setImmediate(resolve));
  db.exec('DROP TRIGGER fail');
  assert.equal(await tick(at), 0);
  pending.resolve();
  await sending;
});

const links = '/.well-known/assetlinks.json';
const android = { ANDROID_PACKAGE: 'org.example.ramadan', ANDROID_CERT_SHA256: 'ab'.repeat(32) };

test('Play files default to 404 and reject partial or malformed settings', async t => {
  for (const env of [
    {},
    { ANDROID_PACKAGE: android.ANDROID_PACKAGE, ADSENSE_PUBLISHER: 'pub-123456789012345' },
    { ANDROID_CERT_SHA256: android.ANDROID_CERT_SHA256, ADSENSE_PUBLISHER: 'pub-12345678901234567' },
    { ...android, ANDROID_PACKAGE: 'org.3bad', ADSENSE_PUBLISHER: 'pub-1234567890123456, OTHER' },
    { ...android, ANDROID_CERT_SHA256: android.ANDROID_CERT_SHA256 + ',AA:BB', ADSENSE_PUBLISHER: 'ca-pub-1234567890123456' },
    { ...android, ANDROID_CERT_SHA256: 'GG'.repeat(32) }
  ]) {
    const { origin } = await setup(t, undefined, env);
    for (const path of [links, '/ads.txt']) assert.equal((await fetch(origin + path)).status, 404);
  }
});

test('Digital Asset Links serves one or several normalized Android signing certificates', async t => {
  const second = Array(32).fill('CD').join(':');
  for (const certs of [[android.ANDROID_CERT_SHA256], [android.ANDROID_CERT_SHA256, second]]) {
    const { origin } = await setup(t, undefined, { ...android, ANDROID_CERT_SHA256: certs.join(', ') });
    const response = await fetch(origin + links, { redirect: 'error' });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'application/json');
    assert.deepEqual(await response.json(), [{
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: android.ANDROID_PACKAGE,
        sha256_cert_fingerprints: [Array(32).fill('AB').join(':'), second].slice(0, certs.length) }
    }]);
    assert.equal((await fetch(origin + '/ads.txt')).status, 404);
  }
});

test('ads.txt uses only the configured AdSense publisher and Google seller ID', async t => {
  const { origin } = await setup(t, undefined, { ADSENSE_PUBLISHER: 'pub-1234567890123456' });
  const response = await fetch(origin + '/ads.txt');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/plain/);
  assert.equal(await response.text(), 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
  assert.equal((await fetch(origin + links)).status, 404);
});

test('OTF fonts use font/otf and are served unchanged', async t => {
  const { origin } = await setup(t, undefined, { files: { 'test.otf': 'OTTO' } });
  const response = await fetch(origin + '/test.otf');
  assert.equal(response.headers.get('content-type'), 'font/otf');
  assert.equal(response.headers.get('content-encoding'), null);
  assert.equal(await response.text(), 'OTTO');
});

// fetch decodes gzip automatically. Inspect the actual wire bytes instead.
function raw(url, encoding, method = 'GET') {
  return new Promise((resolve, reject) => {
    get(url, { method, headers: { 'Accept-Encoding': encoding } }, response => {
      const parts = [];
      response.on('data', chunk => parts.push(chunk));
      response.on('error', reject);
      response.on('end', () => resolve({ ...response.headers, status: response.statusCode, body: Buffer.concat(parts) }));
    }).on('error', reject);
  });
}

test('gzip negotiates text and JSON, varies both representations and invalidates cached content', async t => {
  const text = 'Text '.repeat(500), json = JSON.stringify({ text });
  const files = { 'sample.txt': text, 'sample.json': json, 'manifest.webmanifest': json };
  const { origin, publicDir } = await setup(t, undefined, { files });
  for (const [name, contents] of Object.entries(files)) {
    const url = origin + '/' + name;
    const [a, b] = await Promise.all([raw(url, 'br, Gzip'), raw(url + '?v=1', '*')]);
    assert.equal(a['content-encoding'], 'gzip');
    assert.equal(a.vary, 'Accept-Encoding');
    assert.ok(a.body.length < contents.length);
    assert.equal(gunzipSync(a.body).toString(), contents);
    assert.deepEqual(a.body, b.body);
    const head = await raw(url, 'gzip', 'HEAD');
    assert.equal(head.body.length, 0);
    assert.equal(head['content-length'], String(a.body.length));
    for (const encoding of ['identity', 'br', '*;q=1, gzip;q=0', 'gzip;q=0.1, identity;q=1']) {
      const plain = await raw(url, encoding);
      assert.equal(plain.vary, 'Accept-Encoding');
      assert.equal(plain['content-encoding'], undefined);
      assert.equal(plain.body.toString(), contents);
    }
    assert.equal((await raw(url, 'identity;q=0, gzip;q=0')).status, 406);
    writeFileSync(join(publicDir, name), 'replacement');
    assert.equal(gunzipSync((await raw(url, 'gzip')).body).toString(), 'replacement');
  }
});

test('privacy policy is public HTML using the shared stylesheet', async t => {
  const { origin } = await setup(t);
  const response = await fetch(origin + '/privacy.html');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/html/);
  assert.match(await response.text(), /href="style.css"/);
});

test('changing city drops a due alert, and a warning is never sent after its moment', async t => {
  const at = Date.now() + 60000, sent = [];
  const { sync, tick } = await setup(t, async (s, msg) => { sent.push(JSON.parse(msg).title); });
  await sync([item(at, 'old city iftar')]);
  t.mock.timers.enable({ apis: ['Date'], now: at + 1000 });
  await sync([item(at + 9e6, 'new city iftar')]);
  assert.equal(await tick(at + 1000), 0);
  await sync([{ ...item(at + 2000, 'Iftar in 5 minutes'), until: at + 302000 }, item(at + 302000, 'It is iftar time')]);
  assert.equal(await tick(at + 302000), 1); assert.deepEqual(sent, ['It is iftar time']);
});
