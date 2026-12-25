// Capacitor injects the plugin proxies before the bundled page loads.
Object.assign(BN, {
  'Get alarms on this phone': 'এই ফোনে অ্যালার্ম পান',
  'The Android app has its own alarms. They work without internet.': 'অ্যান্ড্রয়েড অ্যাপে নিজস্ব অ্যালার্ম আছে। ইন্টারনেট ছাড়াই কাজ করে।',
  'Get the Android app': 'অ্যান্ড্রয়েড অ্যাপ নিন',
  'These reminders work offline. They stay on your phone.': 'ইন্টারনেট ছাড়াও এই নোটিফিকেশনগুলো পাবেন। এগুলো আপনার ফোনেই থাকে।',
  'Allow alarms in settings so reminders arrive on time. Until then they may be late.': 'ঠিক সময়ে নোটিফিকেশন পেতে সেটিংসে অ্যালার্মের অনুমতি দিন। এর আগে দেরি হতে পারে।',
  'Allow alarms': 'অ্যালার্মের অনুমতি দিন',
  'Allow notifications in your phone settings.': 'ফোনের সেটিংসে নোটিফিকেশনের অনুমতি দিন।',
  'Notification settings': 'নোটিফিকেশন সেটিংস',
  'Sehri and iftar': 'সেহরি ও ইফতার',
  'Other reminders': 'অন্যান্য নোটিফিকেশন',
  'Reminders could not be updated. Open the app and try again.': 'নোটিফিকেশন হালনাগাদ করা যায়নি। অ্যাপ খুলে আবার চেষ্টা করুন।',
  'No more reminders are set for this Ramadan.': 'এই রমজানে আর কোনো নোটিফিকেশন রাখা নেই।',
  'Open the app': 'অ্যাপ খুলুন',
  'Ramadan starts in {0} day': 'রমজান শুরু হতে আর {0} দিন',
  'Ramadan starts in {0} days': 'রমজান শুরু হতে আর {0} দিন'
});

const Android = globalThis.Capacitor?.getPlatform?.() === 'android' ? Capacitor.Plugins : null;
if (Android) {
  const { App, LocalNotifications: alerts, Ramadan, Geolocation, Filesystem, Share } = Android;

  async function cacheFile(filename, data) {
    const blob = data instanceof Blob ? data : new Blob([data]);
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    const file = { directory: 'CACHE', path: 'exports/' + filename.replace(/[/\\]/g, '_') };
    const { uri } = await Filesystem.writeFile({ ...file, data: base64, recursive: true });
    return { uri, file };
  }

  window.nativeSave = async (filename, dataOrBlob, mime) => {
    const { file } = await cacheFile(filename, dataOrBlob);
    try {
      await Ramadan.save({ filename, mime: mime || dataOrBlob.type || 'application/octet-stream' });
    } finally {
      await Filesystem.deleteFile(file).catch(() => {});
    }
  };
  window.nativeShare = async ({ title, text, blob, filename }) => {
    const files = blob ? [(await cacheFile(filename || blob.name || 'ramadan.png', blob)).uri] : undefined;
    try { return await Share.share({ title, text, files, dialogTitle: T('Share') }); }
    catch (error) {
      if (/cancel/i.test(error.message)) throw new DOMException('', 'AbortError');
      throw error;
    }
  };
  window.nativePrint = () => Ramadan.print({ lang: S.lang });
  window.nativeLocation = {
    getCurrentPosition(ok, fail, options) {
      Geolocation.getCurrentPosition({ ...options, enableHighAccuracy: false }).then(ok, fail);
    }
  };

  // The one ad in the app, shown only after a tap on Watch ad
  window.nativeAd = {
    on: false,
    watch: () => Ramadan.watchAd().then(r => r.result, () => 'none'),
    choices: () => Ramadan.adChoices().then(r => r.needed, () => false)
  };
  Ramadan.adStatus?.().then(r => { nativeAd.on = r.on; }, () => {});

  // Use the city's real day even while the sample Ramadan clock is on screen.
  function widget(clock) {
    const { n, cc, tz } = S.place, today = cityDate(Date.now(), tz);
    const left = dayDiff(today, startDate(S));
    const days = {}, end = Math.min(400, Math.max(60, left + daysOf(S) + 14));
    for (let i = 0; i <= end; i++) {
      const date = addDays(today, i), t = times(date, S), count = left - i;
      if (!sane(t)) continue;
      days[date] = {
        sahari: t.sahari, iftar: t.iftar, morning: clock(t.sahari), evening: clock(t.iftar),
        before: count <= 0 ? '' : count === 1 ? T`Ramadan starts in ${count} day` : T`Ramadan starts in ${count} days`
      };
    }
    const city = cityName(n, cc);
    return { tz, city: S.lang === 'bn' && /[a-z]/i.test(city) ? countryName(cc) : city, days, open: T('Open the app'), sahari: T('Sehri ends'), iftar: T('Iftar') };
  }

  // Only one update at a time. An earlier permission check must never undo Turn off.
  let tail = Promise.resolve(), permission, exact, failed, empty, refresh, clock, widgetKey;
  const enqueue = work => tail = tail.catch(() => {}).then(work);
  const errorText = () => T('Reminders could not be updated. Open the app and try again.');
  async function update() {
    failed = false;
    try {
      const k = JSON.stringify([S.place, rules(S), S.shift, S.days, S.lang, S.h24, cityDate(Date.now(), S.place.tz)]);
      if (widgetKey !== k) {
        await Ramadan.widget({ data: widget(clock) });
        widgetKey = k;
      }
    } catch {
      // A widget failure must not prevent time-sensitive alarms.
      widgetKey = null;
    }
    try {
      permission = (await alerts.checkPermissions()).display;
      exact = (await alerts.checkExactNotificationSetting()).exact_alarm === 'granted';
      if (!Push.sub) return;
      await alerts.createChannel({ id: 'fast', name: T('Sehri and iftar'), importance: 4, vibration: true, visibility: 0 });
      await alerts.createChannel({ id: 'other', name: T('Other reminders'), importance: 3, visibility: 0 });
      const notifications = buildReminders(S, clock).map(({ at, until, tag, title, body, hash }) => ({
        at, until, tag, title, body, extra: { hash }, channelId: tag === 'sahari' || tag === 'iftar' ? 'fast' : 'other'
      }));
      empty = !notifications.length;
      await Ramadan.schedule({ notifications, enabled: true });
      const { channels } = await alerts.listChannels();
      if (channels.some(c => !c.importance && notifications.some(n => n.channelId === c.id))) permission = 'denied';
    } catch {
      failed = true;
    }
  }

  Object.assign(Push, {
    bindAndroid(options) {
      clock = options.clock;
      refresh = options.refresh;
      options.ACT['allow-alarms'] = async () => {
        try { await alerts.changeExactNotificationSetting(); await this.sync(); }
        catch { options.toast(errorText()); }
      };
      options.ACT['allow-alerts'] = () => Ramadan.settings().catch(() => options.toast(errorText()));
      App.addListener('backButton', ({ canGoBack }) => {
        if (options.sheet.open) options.sheet.close();
        else if (canGoBack) history.back();
        else App.minimizeApp();
      });
      // Google sign-in happens in the browser, which then opens the app with this link
      App.addListener('appUrlOpen', ({ url }) => options.arrive(url));
      App.getLaunchUrl?.().then(link => { if (link?.url) options.arrive(link.url); }).catch(() => {});
      alerts.addListener('localNotificationActionPerformed', ({ notification }) => {
        if (options.sheet.open) options.sheet.close();
        location.hash = notification?.extra?.hash || 'today';
      });
    },
    init() {
      return enqueue(async () => {
        this.sub = (await Ramadan.status()).enabled || null;
        await update();
      }).catch(() => { failed = true; });
    },
    state() {
      if (failed) return 'error';
      if (permission === 'denied') return 'blocked';
      return this.sub && permission === 'granted' ? 'on' : 'ready';
    },
    controls() {
      const state = this.state();
      const button = (act, label) => `<button class="wide" data-act="${act}">${label}</button>`;
      const prompt = state === 'blocked' ? `<p class="polar">${T('Allow notifications in your phone settings.')}</p>` + button('allow-alerts', T('Notification settings'))
        : failed ? `<p class="polar">${errorText()}</p>`
        : state === 'ready' ? `<button class="solid wide" data-act="push-on">${T('Turn on notifications')}</button>`
        : `<p class="good">${T('Notifications are on for this phone.')}</p>` +
          (exact ? '' : `<p class="polar">${T('Allow alarms in settings so reminders arrive on time. Until then they may be late.')}</p>` + button('allow-alarms', T('Allow alarms'))) +
          (empty ? `<p class="note">${T('No more reminders are set for this Ramadan.')}</p>` : '') +
          button('push-test', T('Send a test now'));
      return `<p class="note">${T('These reminders work offline. They stay on your phone.')}</p>` + prompt +
        (this.sub ? button('push-off', T('Turn off')) : '');
    },
    on() {
      return enqueue(async () => {
        permission = (await alerts.requestPermissions()).display;
        if (permission !== 'granted') return false;
        this.sub = true;
        await update();
        if (failed) throw Error(errorText());
        return this.state() === 'on';
      });
    },
    sync() { return enqueue(update).then(refresh); },
    connect() { return this.sync(); },
    async forget() {},
    test() {
      return alerts.schedule({ notifications: [{ id: 1, channelId: 'fast', isExactNotification: false,
        title: T('Reminders are working'), body: T('You will hear from us before sehri and iftar.'), extra: { hash: 'today' } }] });
    },
    off() {
      return enqueue(async () => {
        await Ramadan.schedule({ notifications: [], enabled: false });
        this.sub = null;
        await alerts.removeAllDeliveredNotifications();
        await update();
      }).then(refresh);
    }
  });
}
