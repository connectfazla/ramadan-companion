// Works offline, and shows reminders when the push server sends them.
const CACHE = 'ramadan-v6';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'js/adhan.umd.min.js', 'js/geo.js', 'js/quran.js', 'js/duas.js', 'js/times.js', 'js/reminders.js', 'js/tools.js', 'js/look.js', 'privacy.html', 'notices.html', 'data/quran.json', 'data/cities.json', 'icons/icon-192.png', 'icons/icon-180.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/badge.png', 'fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2', 'fonts/atkinson-hyperlegible-next-latin-ext-wght-normal.woff2', 'fonts/scheherazade-new-arabic-400-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ramadan-v') && x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  // Newest version when online, saved copy when not
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { cacheName: CACHE, ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./', { cacheName: CACHE }) : Response.error()))));
});
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(m.title || 'Ramadan companion', { body: m.body || '', tag: m.tag, renotify: !!m.tag, icon: 'icons/icon-192.png', badge: 'icons/badge.png', vibrate: [300, 150, 300, 150, 300], requireInteraction: m.tag === 'sahari' || m.tag === 'iftar', data: { hash: m.hash || 'today' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('./#' + e.notification.data.hash, self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => { for (const c of l) try { await c.navigate(url); return await c.focus(); } catch {} return clients.openWindow(url); }));
});
