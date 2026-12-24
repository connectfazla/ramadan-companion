// Serves the app and sends reminders at the right moment.
// Stores only: the push address a browser gives us, and a list of times with short messages. No city, no tracker data.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import webpush from 'web-push';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' };
// Only real browser push services, so nobody can make this server call other addresses
const PUSH_HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com)$/;
const LATE = 10 * 6e4; // a reminder more than 10 minutes late is dropped, not sent

function loadKeys(dir) {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  const f = path.join(dir, 'vapid.json');
  if (!existsSync(f)) writeFileSync(f, JSON.stringify(webpush.generateVAPIDKeys()), { mode: 0o600 });
  return JSON.parse(readFileSync(f, 'utf8'));
}
export function checkSubscription(s) {
  try { const u = new URL(s.endpoint); return u.protocol === 'https:' && !u.port && PUSH_HOSTS.test(u.hostname) && s.endpoint.length < 1000 && typeof s.keys.p256dh === 'string' && typeof s.keys.auth === 'string' && s.keys.p256dh.length < 200 && s.keys.auth.length < 100; } catch { return false; }
}
export function checkItems(a) {
  const str = (x, n) => typeof x === 'string' && x.length <= n;
  return Array.isArray(a) && a.length <= 600 && a.every(i => Number.isSafeInteger(i?.at) && i.at < Date.now() + 120 * 864e5 && str(i.title, 80) && str(i.body, 200) && /^[a-z0-9-]{1,30}$/.test(i.hash) && /^[a-z]{1,12}$/.test(i.tag));
}

export function createApp({ dir = process.env.DATA_DIR || './.data', send = webpush.sendNotification.bind(webpush), subject = process.env.CONTACT_URL || 'https://example.org' } = {}) {
  mkdirSync(dir, { recursive: true });
  const keys = loadKeys(dir); webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
  const db = new DatabaseSync(path.join(dir, 'reminders.db'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS subs(endpoint TEXT PRIMARY KEY, data TEXT NOT NULL, tested INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS items(endpoint TEXT NOT NULL REFERENCES subs ON DELETE CASCADE, at INTEGER NOT NULL, msg TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS items_at ON items(at); CREATE INDEX IF NOT EXISTS items_sub ON items(endpoint);`);
  const q = {
    sub: db.prepare('INSERT INTO subs(endpoint,data) VALUES(?,?) ON CONFLICT(endpoint) DO UPDATE SET data=excluded.data'), get: db.prepare('SELECT * FROM subs WHERE endpoint=?'), del: db.prepare('DELETE FROM subs WHERE endpoint=?'), clear: db.prepare('DELETE FROM items WHERE endpoint=?'),
    add: db.prepare('INSERT INTO items VALUES(?,?,?)'), due: db.prepare('SELECT i.rowid id, i.at, i.msg, s.data, s.endpoint FROM items i JOIN subs s USING(endpoint) WHERE i.at<=? ORDER BY i.at LIMIT 2000'), done: db.prepare('DELETE FROM items WHERE rowid=?'), tested: db.prepare('UPDATE subs SET tested=? WHERE endpoint=?')
  };
  const push = async (row, msg) => {
    try { await send(JSON.parse(row.data), msg, { TTL: 600, urgency: 'high' }); return true; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) q.del.run(row.endpoint); else console.error('Push failed', e.statusCode || e.message); return false; }
  };
  async function tick(now = Date.now()) {
    const due = q.due.all(now); for (const r of due) q.done.run(r.id); // remove first, so nothing is sent twice
    const live = due.filter(r => now - r.at <= LATE);
    for (let i = 0; i < live.length; i += 100) await Promise.all(live.slice(i, i + 100).map(r => push(r, r.msg)));
    return live.length;
  }
  const hits = new Map(); setInterval(() => hits.clear(), 6e4).unref();
  const api = {
    subscribe({ subscription: s, items }) {
      if (!checkSubscription(s) || !checkItems(items)) return 400;
      db.exec('BEGIN'); try { q.sub.run(s.endpoint, JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } })); q.clear.run(s.endpoint); for (const { at, ...m } of items) if (at > Date.now()) q.add.run(s.endpoint, at, JSON.stringify(m)); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
      return 204;
    },
    unsubscribe({ endpoint }) { q.del.run(String(endpoint)); return 204; },
    async test({ endpoint }) {
      const r = q.get.get(String(endpoint)); if (!r) return 404; if (Date.now() - r.tested < 5e3) return 429; q.tested.run(Date.now(), r.endpoint);
      return await push(r, JSON.stringify({ title: 'Reminders are working', body: 'You will hear from us before sahari and iftar.', hash: 'today', tag: 'test' })) ? 204 : 502;
    }
  };
  const server = http.createServer(async (req, res) => {
    const end = (c, b = '', h = {}) => { res.writeHead(c, { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', ...h }); res.end(b); };
    try {
      const url = new URL(req.url, 'http://x');
      if (url.pathname === '/api/config') return end(200, JSON.stringify({ key: keys.publicKey }), { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      if (url.pathname.startsWith('/api/')) {
        const fn = Object.hasOwn(api, url.pathname.slice(5)) && api[url.pathname.slice(5)];
        if (!fn) return end(404); if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) return end(405);
        const ip = (process.env.TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress, n = (hits.get(ip) || 0) + 1; hits.set(ip, n); if (n > (process.env.RATE_LIMIT || 300)) return end(429);
        let size = 0; const parts = []; for await (const c of req) { size += c.length; if (size > 3e5) return end(413); parts.push(c); }
        let body; try { body = JSON.parse(Buffer.concat(parts)); } catch { return end(400); }
        return end(body && typeof body === 'object' ? await fn(body) : 400);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return end(405);
      const f = path.join(ROOT, path.normalize(decodeURIComponent(url.pathname))), file = f.endsWith(path.sep) ? f + 'index.html' : f;
      if (!file.startsWith(ROOT + path.sep)) return end(403);
      const data = await readFile(file).catch(() => null); if (!data) return end(404, 'Not found');
      end(200, req.method === 'HEAD' ? '' : data, { 'Content-Type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    } catch (e) { console.error(e); if (!res.headersSent) end(500); }
  });
  return { server, tick, db, keys };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { server, tick } = createApp(), port = process.env.PORT || 3000;
  let busy = false; setInterval(async () => { if (busy) return; busy = true; try { await tick(); } catch (e) { console.error(e); } busy = false; }, 5000);
  server.listen(port, () => console.log(`Ramadan companion on http://localhost:${port}`));
}
