import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const scripts = ['adhan.umd.min', 'geo', 'duas', 'bn-content', 'bn-places', 'i18n', 'bd', 'times', 'reminders', 'native']
  .map(name => read('public/js/' + name + '.js')).join('\n;');

function phone(browser = false) {
  const calls = { permission: 'prompt', exact: 'denied', channels: [], enabled: false };
  const listeners = {}, addListener = (name, fn) => { listeners[name] = fn; };
  const Plugins = {
    App: { addListener, minimizeApp() { calls.minimized = true; } },
    LocalNotifications: {
      addListener,
      checkPermissions: () => ({ display: calls.permission }),
      requestPermissions: () => ({ display: calls.permission = calls.answer || 'granted' }),
      checkExactNotificationSetting: () => ({ exact_alarm: calls.exact }),
      changeExactNotificationSetting: () => { calls.exact = 'granted'; },
      createChannel: channel => calls.channels.push(channel),
      listChannels: () => ({ channels: calls.channels }),
      schedule: ({ notifications }) => { calls.test = notifications[0]; },
      removeAllDeliveredNotifications() { calls.cleared = true; }
    },
    Ramadan: {
      status: () => ({ enabled: calls.enabled }),
      widget: ({ data }) => { calls.widget = data; },
      schedule: ({ notifications, enabled }) => { calls.queue = notifications; calls.enabled = enabled; },
      settings: () => Promise.resolve()
    },
    Filesystem: {},
    Share: { share: options => { calls.share = options; } },
    Geolocation: { async getCurrentPosition(options) { return options; } }
  };
  class FileReader {
    async readAsDataURL(blob) {
      this.result = 'data:;base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64');
      this.onload();
    }
  }
  const ctx = vm.createContext({
    Blob, FileReader,
    navigator: { userAgent: '' }, location: {}, Intl,
    Capacitor: browser ? undefined : { getPlatform: () => 'android', Plugins },
    Date: class extends Date { static now() { return Date.parse('2027-02-07T19:00Z'); } }
  });
  const { Push, S, expected } = vm.runInContext(`var window = globalThis, self = window, top = self;
    ${scripts}
    let S = { place: { n: 'Dhaka', cc: 'BD', tz: 'Asia/Dhaka', la: 23.81, lo: 90.41 },
      lang: 'bn', shift: 0, remind: { prayers: true } };
    ({ Push, S, expected: () => buildReminders(S, t => formatClock(t, S)) })`, ctx);
  const ACT = {}, sheet = { open: true, close() { this.open = false; } };
  Push.bindAndroid?.({ ACT, sheet, clock: vm.runInContext('t => formatClock(t, S)', ctx), refresh() {} });
  return { ctx, calls, listeners, ACT, Push, S, Plugins, expected, sheet };
}

test('the ordinary web app keeps Web Push and its own file and location handlers', () => {
  const { ctx, Push } = phone(true);
  assert.equal(Push.controls, undefined);
  for (const name of ['nativeSave', 'nativeShare', 'nativeLocation', 'nativePrint']) assert.equal(ctx[name], undefined);
  assert.match(read('public/sw.js'), /'js\/native.js'/);
});

test('local reminders match all 280 web alerts and preserve both alerts at sunset', async () => {
  const { Push, calls, ACT, S, expected } = phone();
  await Push.init();
  assert.equal(Push.state(), 'ready');
  assert.equal(calls.queue, undefined);
  assert.equal(await Push.on(), true);
  assert.equal(calls.queue.length, 280);
  assert.deepEqual(calls.channels.map(c => [c.id, c.importance]), [['fast', 4], ['other', 3]]);
  for (const [i, item] of expected().entries()) {
    const n = calls.queue[i];
    assert.equal(n.at, item.at);
    assert.equal(n.until, item.until);
    assert.equal(n.title, item.title);
    assert.equal(n.body, item.body);
    assert.equal(n.extra.hash, item.hash);
    assert.equal(n.channelId, ['sahari', 'iftar'].includes(item.tag) ? 'fast' : 'other');
  }
  assert.equal(calls.queue.filter(x => x.channelId === 'fast').length, 90);
  assert.match(Push.controls(), /allow-alarms/);
  assert.doesNotMatch(Push.controls().replace(/<[^>]*>/g, ''), /[a-z0-9]/i);
  await ACT['allow-alarms']();
  assert.doesNotMatch(Push.controls(), /allow-alarms/);
  S.lang = 'en';
  S.days = 29;
  S.remind.sahariMin = 90;
  S.remind.dua = false;
  S.iAdj = 3;
  await Push.sync();
  assert.equal(calls.queue.length, 29 * 8);
  assert.equal(calls.queue[0].title, 'Time for sehri');
  assert.equal(calls.queue[0].at, expected()[0].at);
  await Push.test();
  assert.equal(calls.test.isExactNotification, false);
  assert.equal(calls.test.channelId, 'fast');
  await Promise.all([Push.sync(), Push.off()]);
  assert.equal(calls.enabled, false);
  assert.equal(calls.queue.length, 0);
  assert.ok(calls.cleared);
});

test('widget uses local dates, Bangla times and real days even with alerts off', async () => {
  const { Push, calls, S } = phone();
  await Push.init();
  const { days, city } = calls.widget;
  assert.equal(city, 'ঢাকা');
  assert.match(days['2027-02-08'].before, /১ দিন/);
  assert.equal(days['2027-02-09'].before, '');
  assert.equal(days['2027-02-09'].morning, 'ভোর ৫:১৮');
  assert.equal(days['2027-02-09'].evening, 'সন্ধ্যা ৫:৫২');
  assert.ok(days['2027-03-25']);
  S.h24 = true;
  await Push.sync();
  assert.equal(calls.widget.days['2027-02-09'].evening, '১৭:৫২');
});

test('blocked notifications, returning from settings, Back, notification taps and sharing', async () => {
  const { Push, calls, listeners, ctx, sheet } = phone();
  await Push.init();
  calls.answer = 'denied';
  assert.equal(await Push.on(), false);
  assert.equal(Push.state(), 'blocked');
  assert.match(Push.controls(), /allow-alerts/);
  calls.permission = 'granted';
  await Push.connect();
  assert.equal(Push.state(), 'ready');
  listeners.backButton({ canGoBack: true });
  assert.equal(sheet.open, false);
  listeners.backButton({ canGoBack: false });
  assert.equal(calls.minimized, true);
  listeners.localNotificationActionPerformed({ notification: { extra: { hash: 'dua-iftar' } } });
  assert.equal(ctx.location.hash, 'dua-iftar');
  await ctx.nativeShare({ text: 'ঢাকা' });
  assert.equal(calls.share.text, 'ঢাকা');
  assert.equal(calls.share.url, undefined);
  const location = await new Promise((ok, fail) => ctx.nativeLocation.getCurrentPosition(ok, fail, {}));
  assert.equal(location.enableHighAccuracy, false);
});

test('native queue survives reopening and widget failure cannot block fasting alarms', async () => {
  const { Push, calls, Plugins } = phone();
  calls.enabled = true;
  calls.permission = 'granted';
  Plugins.Ramadan.widget = () => { throw Error('widget'); };
  await Push.init();
  assert.equal(Push.state(), 'on');
  assert.equal(calls.queue.filter(n => n.tag === 'sahari').length, 30);
  calls.channels[0].importance = 0;
  await Push.sync();
  assert.equal(Push.state(), 'blocked');
});

test('backup, image and PDF exports pass exact bytes through the private cache', async () => {
  const { ctx, Plugins } = phone();
  let file, removed, shared;
  Plugins.Filesystem.writeFile = options => {
    file = options;
    return { uri: 'file:///cache/' + file.path };
  };
  Plugins.Filesystem.deleteFile = async options => { removed = options.path; };
  Plugins.Ramadan.save = ({ mime }) => { assert.equal(mime, 'application/json'); };
  let printLanguage;
  Plugins.Ramadan.print = ({ lang }) => { printLanguage = lang; };
  await ctx.nativePrint();
  assert.equal(printLanguage, 'bn');
  const backup = JSON.stringify({ city: 'ঢাকা' });
  await ctx.nativeSave('backup.json', backup, 'application/json');
  assert.equal(file.directory, 'CACHE');
  assert.equal(Buffer.from(file.data, 'base64').toString(), backup);
  assert.equal(removed, 'exports/backup.json');
  Plugins.Share.share = options => { shared = options.files[0]; };
  const image = new Blob([Uint8Array.of(0, 128, 255)], { type: 'image/png' });
  await ctx.nativeShare({ blob: image, filename: 'card.png' });
  assert.equal(shared, 'file:///cache/exports/card.png');
  assert.equal(file.data, 'AID/');
  Plugins.Ramadan.save = ({ mime }) => {
    assert.equal(mime, 'application/pdf');
    throw Object.assign(Error(), { code: 'declined' });
  };
  await assert.rejects(ctx.nativeSave('calendar.pdf', new Blob(['pdf'], { type: 'application/pdf' })), { code: 'declined' });
  assert.equal(removed, 'exports/calendar.pdf');
});

test('bundled Android project and release workflow keep debug and release signing separate', () => {
  const config = JSON.parse(read('capacitor.config.json'));
  assert.equal(config.appId, 'io.github.connectfazla.ramadancompanion');
  assert.equal(config.webDir, 'public');
  assert.deepEqual(config.server, { errorPath: 'update.html' }); // never a remote address
  const versions = read('android/variables.gradle');
  for (const sdk of ['compile', 'target']) assert.ok(versions.includes(sdk + 'SdkVersion = 36'));
  const gradle = read('android/app/build.gradle');
  assert.match(gradle, /signingConfig signingConfigs\.release/);
  assert.doesNotMatch(gradle, /signingConfigs\.debug/);
  const workflow = read('.github/workflows/android.yml');
  for (const key of ['KEYSTORE_BASE64', 'KEYSTORE_PASSWORD', 'KEY_ALIAS', 'KEY_PASSWORD']) {
    assert.ok(workflow.includes('secrets.ANDROID_' + key));
  }
  assert.match(workflow, /Missing Android release secret/);
  assert.match(workflow, /apksigner" verify/);
  assert.match(workflow, /sha256sum --check/);
  assert.match(workflow, /gh release create/);
});

test('the full Android name matches Capacitor and the launcher label stays short', () => {
  const { appName } = JSON.parse(read('capacitor.config.json'));
  const strings = read('android/app/src/main/res/values/strings.xml');
  assert.ok(strings.includes(`<string name="app_name">${appName.replace('&', '&amp;')}</string>`));
  assert.match(strings, /name="title_activity_main">Ramadan<\/string>/);
  assert.match(read('android/app/src/main/AndroidManifest.xml'), /android:label="@string\/title_activity_main"/);
  assert.ok(!read('public/js/native.js').includes(appName));
  assert.ok(!read('.github/workflows/android.yml').includes(appName));
});

test('manual and test branch runs stay debug and the smoke job gates publishing', () => {
  const workflow = read('.github/workflows/android.yml');
  assert.match(workflow, /workflow_dispatch:/);
  assert.ok(workflow.includes("'android-test/**'"));
  assert.match(workflow, /RELEASE: .*github.event_name == 'push' && github.ref_type == 'tag'/);
  assert.match(workflow, /Build debug APK\s+if: env.RELEASE != 'true'/);
  assert.match(workflow, /Sign APK and Play bundle\s+if: env.RELEASE == 'true'/);
  assert.match(workflow, /smoke:\s+needs: build/);
  assert.match(workflow, /script: bash android\/smoke.sh/);
  assert.match(workflow, /if: always\(\)\s+uses: actions\/upload-artifact@v\d+/);
  assert.match(workflow, /publish:\s+if: github.event_name == 'push' && github.ref_type == 'tag'\s+needs: \[build, smoke\]/);
  const smoke = read('android/smoke.sh');
  assert.match(smoke, /adb install .*apk\/\*\.apk/);
  assert.match(smoke, /adb shell am start -W/);
  assert.match(smoke, /trap capture EXIT/);
  assert.match(smoke, /adb exec-out screencap/);
  assert.match(smoke, /adb logcat -b crash/);
  assert.match(smoke, /am_crash\|am_anr/);
});
