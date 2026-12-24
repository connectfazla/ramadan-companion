// Works out every reminder for the month, then hands the list to the push server or a calendar file.
// The server gets exact moments and short messages. It never gets the city or anything from the trackers.
const REMIND_DEFAULT = { sahari: true, sahariMin: 45, iftar: true, iftarMin: 5, iftarNow: true, dua: true, prayers: false };
const inFrame = (() => { try { return self !== top; } catch { return true; } })();
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// Calendar and schedule builders can also run standalone with just the English data.
const reminderText = lang => typeof translate === 'function' ? (...args) => translate(lang, ...args)
  : (parts, ...args) => typeof parts === 'string' ? parts : String.raw(parts, ...args);

function buildReminders(s, clock, from = Date.now()) {
  const T = reminderText(s.lang);
  const r = { ...REMIND_DEFAULT, ...s.remind }, out = [], add = (at, title, body, hash, tag, until) => at > from && out.push({ at, title, body, hash, tag, ...(until && { until }) });
  const dua = id => DUAS.find(x => x.id === id);
  for (let n = 1; n <= daysOf(s); n++) {
    const d = addDays(startDate(s), n - 1), t = times(d, s);
    if (!sane(t)) continue;
    if (r.sahari) add(t.sahari - r.sahariMin * 6e4, T('Time for sehri'), T`Eat and drink until ${clock(t.sahari)}. That is ${r.sahariMin} minutes from now.`, 'today', 'sahari', t.sahari);
    if (r.iftar) add(t.iftar - r.iftarMin * 6e4, T`Iftar in ${r.iftarMin} minutes`, T`Iftar is at ${clock(t.iftar)}. A good time to make dua.`, 'dua-iftar', 'iftar', t.iftar);
    if (r.iftarNow) add(t.iftar, T('It is iftar time'), T('You can break your fast now. Tap to read the iftar dua.'), 'dua-iftar', 'iftar');
    if (r.dua) {
      const q = dua(DAILY_DUAS[(n - 1) % DAILY_DUAS.length]);
      const title = typeof localDua === 'function' ? localDua(q.id, s.lang)?.t || q.t : q.t;
      add(t.asr + 20 * 6e4, T('A dua for today'), title ? T`${title}. Tap to read it.` : T('Tap to read today’s dua.'), 'dua-' + q.id, 'dua');
      if (n >= 20 && n < daysOf(s)) add(t.isha + 45 * 6e4, T('One of the last ten nights'), T('Tap to read the dua for Laylat al-Qadr.'), 'dua-qadr', 'night');
    }
    if (r.prayers) for (const [k, name] of [['fajr', 'Fajr'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']]) add(t[k], T`Time for ${T(name)}`, T`${T(name)} started at ${clock(t[k])}.`, 'today', 'salat');
  }
  return out.sort((a, b) => a.at - b.at);
}

function buildCalendar(s, clock) {
  const T = reminderText(s.lang);
  const r = { ...REMIND_DEFAULT, ...s.remind }, z = ts => new Date(ts).toISOString().replace(/[-:]|\.\d+/g, ''), e = x => x.replace(/([,;\\])/g, '\\$1');
  const ev = (id, at, title, ...alarms) => ['BEGIN:VEVENT', `UID:${id}@ramadan-companion`, 'DTSTAMP:' + z(Date.now()), 'DTSTART:' + z(at), 'DTEND:' + z(at + 3e5), 'SUMMARY:' + e(title),
    ...alarms.filter(min => min !== false).flatMap(min => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(title), min ? `TRIGGER:-PT${min}M` : 'TRIGGER:PT0M', 'END:VALARM']), 'END:VEVENT'];
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ramadan companion//EN', 'CALSCALE:GREGORIAN'];
  for (let n = 1; n <= daysOf(s); n++) {
    const d = addDays(startDate(s), n - 1), t = times(d, s);
    if (!sane(t)) continue;
    l.push(...ev('sahari-' + d, t.sahari, T`Sehri ends ${clock(t.sahari)}`, r.sahari && r.sahariMin), ...ev('iftar-' + d, t.iftar, T`Iftar ${clock(t.iftar)}`, r.iftar && r.iftarMin, r.iftarNow ? 0 : false));
  }
  return [...l, 'END:VCALENDAR', ''].join('\r\n');
}

const Push = {
  key: null, sub: null, installEvent: null,
  async init() {
    if (inFrame || !('serviceWorker' in navigator)) return;
    try {
      await navigator.serviceWorker.register('sw.js');
      if (!('PushManager' in self)) return await this.connect();
      this.sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); // first, so it is right offline too
      await this.connect();
    } catch (e) { console.warn('Push is not available', e); }
  },
  async connect() { if (this.key || !('PushManager' in self || isIOS)) return; const c = await fetch('api/config'); if (c.ok) this.key = (await c.json()).key; },
  // What the person can do right now
  state() {
    if (inFrame) return 'preview';
    if (isIOS && !isInstalled()) return this.key ? 'install-ios' : 'none'; // no server, no notifications: do not promise them
    if (this.sub && 'Notification' in self && Notification.permission === 'granted') return 'on';
    if (!this.key || !('Notification' in self)) return 'none';
    if (Notification.permission === 'denied') return 'blocked';
    return 'ready';
  },
  async post(path, body) {
    const r = await fetch('api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('Server said ' + r.status);
  },
  async on(items) {
    if (await Notification.requestPermission() !== 'granted') return false;
    const b = atob(this.key.replace(/-/g, '+').replace(/_/g, '/')), key = Uint8Array.from(b, c => c.charCodeAt(0));
    const reg = await navigator.serviceWorker.ready;
    this.sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    try { await this.sync(items); return true; }
    catch (e) { const sub = this.sub; this.sub = null; await sub.unsubscribe().catch(() => {}); throw e; }
  },
  async sync(items) { if (this.sub) await this.post('subscribe', { subscription: this.sub.toJSON(), items }); },
  async test() { await this.post('test', { endpoint: this.sub.endpoint }); },
  async off() { const s = this.sub; this.sub = null; if (!s) return; try { localStorage['ramadan.off'] = s.endpoint; } catch {} await s.unsubscribe(); await this.forget().catch(() => {}); },
  // Deleting from the server is retried until the server confirms it
  async forget() { const endpoint = localStorage['ramadan.off']; if (!endpoint) return; await this.post('unsubscribe', { endpoint }); delete localStorage['ramadan.off']; }
};
