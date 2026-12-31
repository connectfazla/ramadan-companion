// Works offline, and shows reminders when the push server sends them.
const LANGUAGE_FILES = ['js/lang/ur.js', 'js/lang/ar.js', 'js/lang/id.js', 'js/lang/tr.js'];
importScripts('js/i18n.js', ...LANGUAGE_FILES);
const CACHE = 'ramadan-v35';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'js/adhan.umd.min.js', 'js/geo.js', 'js/i18n.js', 'js/audio.js', 'js/bn-content.js', 'js/bn-places.js', 'fonts/baloo-da-2-bengali.woff2', 'js/quran.js', 'js/duas.js', 'js/bd.js', 'js/times.js', 'js/reminders.js', 'js/sky.js', 'js/tools.js', 'js/look.js', 'js/guide-content.js', 'js/guide.js', 'privacy.html', 'terms.html', 'js/legal.js', 'js/quran-text.js', 'notices.html', 'data/quran.json', 'data/cities.json', 'icons/icon-192.png', 'icons/icon-180.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/badge.png', 'fonts/plus-jakarta-sans-latin-wght-normal.woff2', 'fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2', 'fonts/scheherazade-new-arabic-400-normal.woff2'];
FILES.push(...LANGUAGE_FILES);
FILES.push('js/cards.js', 'print.css');
FILES.push('js/native.js', 'js/account.js', 'js/verses.js', 'js/howto.js');
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ramadan-v') && x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/') || u.pathname.startsWith('/_vercel/')) return;
  // Newest version when online, saved copy when not
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { cacheName: CACHE, ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./', { cacheName: CACHE }) : Response.error()))));
});
// Scheduled alerts already contain the chosen language. The server's test alert is fixed.
self.addEventListener('message', e => {
  const lang = e.data?.lang;
  if (validLanguage(lang)) e.waitUntil(caches.open(CACHE).then(c => c.put('notification-language', new Response(lang))));
});
self.addEventListener('push', e => e.waitUntil((async () => {
  let m = {}; try { m = e.data.json(); } catch {}
  let lang;
  if (m.tag === 'test' || !m.title) {
    try { lang = await (await caches.match('notification-language', { cacheName: CACHE }))?.text(); } catch {}
  }
  const T = (...args) => translate(lang, ...args);
  if (m.tag === 'test') {
    m.title = T('Reminders are working');
    m.body = T('You will hear from us before sehri and iftar.');
  }
  await self.registration.showNotification(m.title || T('Ramadan companion'), { body: m.body || '', tag: m.tag, renotify: !!m.tag, icon: 'icons/icon-192.png', badge: 'icons/badge.png', vibrate: [300, 150, 300, 150, 300], requireInteraction: m.tag === 'sahari' || m.tag === 'iftar', data: { hash: m.hash || 'today' } });
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('./#' + e.notification.data.hash, self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => { for (const c of l) try { await c.navigate(url); return await c.focus(); } catch {} return clients.openWindow(url); }));
});
