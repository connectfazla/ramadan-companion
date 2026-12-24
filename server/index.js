// Serves the app and sends reminders at the right moment.
// Stores only: the push address a browser gives us, and a list of times with short messages. No city, no tracker data.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import webpush from 'web-push';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', woff2: 'font/woff2', otf: 'font/otf', txt: 'text/plain; charset=utf-8', xml: 'application/xml' };
// Only real browser push services, so nobody can make this server call other addresses
const PUSH_HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com)$/;
const LATE = 10 * 6e4; // a reminder more than 10 minutes late is dropped, not sent

const compress = promisify(gzip);

function playFiles({ ANDROID_PACKAGE: name, ANDROID_CERT_SHA256: certs, ADSENSE_PUBLISHER: publisher }) {
  const fingerprints = (certs || '').split(',').map(x => x.trim().toUpperCase());
  const valid = /^[A-Za-z]\w*(?:\.[A-Za-z]\w*)+$/.test(name) &&
    fingerprints.every(x => /^(?:[A-F0-9]{64}|(?:[A-F0-9]{2}:){31}[A-F0-9]{2})$/.test(x));
  return new Map([
    ['/.well-known/assetlinks.json', valid && JSON.stringify([{
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: name,
        sha256_cert_fingerprints: fingerprints.map(x => x.match(/[A-F0-9]{2}/g).join(':')) }
    }])],
    ['/ads.txt', /^pub-\d{16}$/.test(publisher) && `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`]
  ]);
}

function encoding(header = '') {
  const weights = new Map();
  for (const value of header.toLowerCase().split(',')) {
    const [name, q] = value.trim().split(/\s*;\s*q\s*=\s*/);
    weights.set(name, q === undefined ? 1 : Number(q));
  }
  const gzipWeight = weights.get('gzip') ?? weights.get('*') ?? 0;
  const identity = weights.get('identity') ?? (weights.get('*') === 0 ? 0 : 1);
  if (gzipWeight > 0 && (!weights.has('identity') || gzipWeight >= identity)) return 'gzip';
  return identity > 0 ? 'identity' : null;
}

function loadKeys(dir) {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  const f = path.join(dir, 'vapid.json');
  if (!existsSync(f)) writeFileSync(f, JSON.stringify(webpush.generateVAPIDKeys()), { mode: 0o600 });
  return JSON.parse(readFileSync(f, 'utf8'));
}
export function checkSubscription(s) {
  if (typeof s?.endpoint !== 'string' || s.endpoint.length >= 1000) return false;
  const u = URL.parse(s.endpoint);
  const key = (x, n) => typeof x === 'string' && x.length < 200 && /^[A-Za-z0-9_-]+$/.test(x) && Buffer.from(x, 'base64url').length === n;
  return u?.protocol === 'https:' && u.href === s.endpoint && !u.port && !u.username && !u.password && !s.endpoint.includes('#') &&
    PUSH_HOSTS.test(u.hostname) && key(s.keys?.p256dh, 65) && key(s.keys?.auth, 16);
}
export function checkItems(a) {
  const str = (x, n) => typeof x === 'string' && x.length <= n;
  return Array.isArray(a) && a.length <= 600 && a.every(i => Number.isSafeInteger(i?.at) && i.at < Date.now() + 120 * 864e5 && str(i.title, 80) && str(i.body, 200) && str(i.hash, 30) && str(i.tag, 12) && /^[a-z0-9-]{1,30}$/.test(i.hash) && /^[a-z]{1,12}$/.test(i.tag) && (i.until === undefined || Number.isSafeInteger(i.until) && i.until >= i.at));
}

export function createApp({ publicDir = ROOT, dir = process.env.DATA_DIR || './.data', send = webpush.sendNotification.bind(webpush), subject = process.env.CONTACT_URL || 'https://example.org' } = {}) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const keys = loadKeys(dir); webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
  const db = new DatabaseSync(path.join(dir, 'reminders.db'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS subs(endpoint TEXT PRIMARY KEY, data TEXT NOT NULL, tested INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS items(endpoint TEXT NOT NULL REFERENCES subs ON DELETE CASCADE, at INTEGER NOT NULL, msg TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS items_at ON items(at); CREATE INDEX IF NOT EXISTS items_sub ON items(endpoint);`);
  if (!db.prepare("SELECT 1 FROM pragma_table_info('items') WHERE name='retry_at'").get())
    db.exec('ALTER TABLE items ADD COLUMN retry_at INTEGER NOT NULL DEFAULT 0');
  // SQLite can reuse a rowid after an unsubscribe while a send is in flight.
  const match = 'rowid=? AND endpoint=? AND at=? AND msg=?';
  const q = {
    sub: db.prepare('INSERT INTO subs(endpoint,data) VALUES(?,?) ON CONFLICT(endpoint) DO UPDATE SET data=excluded.data'),
    get: db.prepare('SELECT * FROM subs WHERE endpoint=?'),
    del: db.prepare('DELETE FROM subs WHERE endpoint=?'),
    gone: db.prepare('DELETE FROM subs WHERE endpoint=? AND data=?'),
    clear: db.prepare('DELETE FROM items WHERE endpoint=? AND (at>? OR msg NOT IN (SELECT value FROM json_each(?)))'),
    add: db.prepare('INSERT INTO items(endpoint,at,msg) VALUES(?,?,?)'),
    expire: db.prepare('DELETE FROM items WHERE at<?'),
    due: db.prepare('SELECT rowid id, endpoint, at, msg FROM items WHERE at<=? AND retry_at<=? ORDER BY at LIMIT 2000'),
    current: db.prepare(`SELECT data FROM subs WHERE endpoint=(SELECT endpoint FROM items WHERE ${match})`),
    done: db.prepare(`DELETE FROM items WHERE ${match}`),
    retry: db.prepare(`UPDATE items SET retry_at=? WHERE ${match}`),
    tested: db.prepare('UPDATE subs SET tested=? WHERE endpoint=?')
  };
  const push = async (row, msg, TTL = 600) => {
    // web-push's socket inactivity timeout alone doesn't bound the whole request.
    const timeout = 10000;
    let timer;
    try {
      await Promise.race([
        send(JSON.parse(row.data), msg, { TTL, urgency: 'high', timeout }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Push timeout')), timeout); })
      ]);
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) q.gone.run(row.endpoint, row.data);
      else console.error('Push failed', e.statusCode || e.code || 'send error');
      return e;
    } finally { clearTimeout(timer); }
  };
  let busy = false;
  async function tick(now = Date.now()) {
    if (busy) return 0;
    busy = true;
    try {
      q.expire.run(now - LATE);
      const rows = q.due.all(now, now), due = rows.values();
      let count = 0;
      async function worker() {
        for (const r of due) {
          const id = [r.id, r.endpoint, r.at, r.msg];
          const current = q.current.get(...id);
          if (!current) continue;
          const { until } = JSON.parse(r.msg), remaining = Math.min(r.at + LATE, until ?? Infinity) - Math.max(now, Date.now());
          if (remaining < 0 || until && remaining === 0) { q.done.run(...id); continue; }
          count++;
          // Keep the row durable until the provider replies.
          const error = await push({ ...r, data: current.data }, r.msg, Math.floor(remaining / 1000));
          const status = error?.statusCode;
          if (error && (!status || status === 408 || status === 429 || status >= 500)) {
            const after = error.headers?.['retry-after'];
            const time = Math.max(now, Date.now());
            const retry = Number.isFinite(Number(after)) ? time + Number(after) * 1000 : Date.parse(after);
            q.retry.run(Math.max(time + 30000, retry || 0), ...id);
          } else q.done.run(...id);
        }
      }
      // A database error in one worker must not release the lock while others are sending.
      const results = await Promise.allSettled(Array.from({ length: Math.min(+process.env.PUSH_CONCURRENCY || 300, rows.length) }, worker));
      const failed = results.find(r => r.status === 'rejected');
      if (failed) throw failed.reason;
      return count;
    } finally { busy = false; }
  }
  const hits = new Map(), resetHits = setInterval(() => hits.clear(), 6e4).unref();
  const api = {
    subscribe({ subscription: s, items }) {
      if (!checkSubscription(s) || !checkItems(items)) return 400;
      const now = Date.now(), seen = new Set();
      db.exec('BEGIN');
      try {
        q.sub.run(s.endpoint, JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }));
        // Future times are replaced. A send that is already due stays only if the new list still has it,
        // so an iftar alert for the old city is never sent after someone changes city.
        const text = ({ title, body, hash, tag, until }) => JSON.stringify({ title, body, hash, tag, until });
        q.clear.run(s.endpoint, now, JSON.stringify(items.filter(i => i.at <= now).map(text)));
        for (const { at, ...m } of items) {
          const msg = text(m);
          if (at <= now || seen.has(at + msg)) continue;
          seen.add(at + msg);
          q.add.run(s.endpoint, at, msg);
        }
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      return 204;
    },
    unsubscribe({ endpoint }) { if (typeof endpoint !== 'string') return 400; q.del.run(endpoint); return 204; },
    async test({ endpoint }) {
      if (typeof endpoint !== 'string') return 400;
      const r = q.get.get(endpoint); if (!r) return 404; if (Date.now() - r.tested < 5e3) return 429; q.tested.run(Date.now(), r.endpoint);
      return await push(r, JSON.stringify({ title: 'Reminders are working', body: 'You will hear from us before sahari and iftar.', hash: 'today', tag: 'test' })) ? 502 : 204;
    }
  };
  const generated = playFiles(process.env), cache = new Map();
  const server = http.createServer(async (req, res) => {
    const end = (c, b = '', h = {}) => { res.writeHead(c, { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', ...h }); res.end(b); };
    try {
      const url = new URL(req.url, 'http://x');
      if (url.pathname === '/api/config') return end(200, JSON.stringify({ key: keys.publicKey }), { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      if (url.pathname.startsWith('/api/')) {
        const fn = Object.hasOwn(api, url.pathname.slice(5)) && api[url.pathname.slice(5)];
        if (!fn) return end(404); if (req.method !== 'POST' || !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return end(405);
        const ip = (process.env.TRUST_PROXY === '1' && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress, n = (hits.get(ip) || 0) + 1; hits.set(ip, n); if (n > (process.env.RATE_LIMIT || 300)) return end(429);
        let size = 0; const parts = []; for await (const c of req) { size += c.length; if (size > 3e5) return end(413); parts.push(c); }
        let body; try { body = JSON.parse(Buffer.concat(parts)); } catch { return end(400); }
        return end(body && typeof body === 'object' ? await fn(body) : 400);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return end(405);
      let pathname;
      try { pathname = decodeURIComponent(url.pathname); } catch { return end(400); }
      pathname = path.posix.normalize(pathname);
      const generatedText = generated.get(pathname);
      if (generatedText === false) return end(404);
      const f = path.join(publicDir, pathname), file = f.endsWith(path.sep) ? f + 'index.html' : f;
      if (!file.startsWith(publicDir + path.sep)) return end(403);
      const type = TYPES[path.extname(file).slice(1)] || 'application/octet-stream';
      const headers = { 'Content-Type': type, 'Cache-Control': 'no-cache' };
      const read = () => generatedText ? Buffer.from(generatedText) : readFile(file);
      let data;
      if (type.startsWith('text/') || type === TYPES.json || type === TYPES.webmanifest) {
        headers.Vary = 'Accept-Encoding';
        const coding = encoding(req.headers['accept-encoding']);
        if (!coding) return end(406, '', headers);
        if (coding === 'gzip') {
          const info = generatedText ? null : await stat(file);
          if (info && !info.isFile()) return end(404);
          // Share one compression job across concurrent requests, including cache warmup.
          const version = info && `${info.ctimeMs}:${info.mtimeMs}:${info.size}`;
          if (cache.get(file)?.version !== version) {
            const body = Promise.resolve(read()).then(compress);
            if (cache.size >= 64) cache.delete(cache.keys().next().value);
            cache.set(file, { version, body });
            body.catch(() => { if (cache.get(file)?.body === body) cache.delete(file); });
          }
          data = await cache.get(file).body;
          headers['Content-Encoding'] = 'gzip';
        }
      }
      data ??= await read();
      headers['Content-Length'] = data.length;
      end(200, req.method === 'HEAD' ? '' : data, headers);
    } catch (e) {
      if (['ENOENT', 'ENOTDIR', 'EISDIR', 'ENAMETOOLONG'].includes(e.code)) return end(404, 'Not found');
      if (e.code === 'ERR_INVALID_ARG_VALUE') return end(400);
      console.error(e); if (!res.headersSent) end(500);
    }
  });
  server.once('close', () => clearInterval(resetHits));
  return { server, tick, db, keys };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { server, tick } = createApp(), port = process.env.PORT || 3000;
  setInterval(() => tick().catch(console.error), 5000);
  server.listen(port, () => console.log(`Ramadan companion on http://localhost:${port}`));
}
