// Cloud check on a debug APK: with no internet and the app closed, an alarm must still arrive.
import { connect, sh, shot, wait } from './webview.mjs';
const app = process.argv[2], view = await connect(app);
if (!view) { console.log('Not a debug build. Alarm check skipped.'); process.exit(0); }
if (view.url.includes('update.html')) { shot('update'); console.log('Old WebView. The app asks for the update.'); process.exit(0); }
const { run } = view;
// Emulators can drop pings while the web still works, so ask for a real page.
const online = () => run(`fetch('https://api.quran.com/api/v4/chapters/1?' + Date.now(), { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(() => true, () => false)`);
if (await online()) throw Error('The test phone is still online');

await run(`localStorage['ramadan.v1'] = JSON.stringify({ ...JSON.parse(localStorage['ramadan.v1'] || '{}'), lang: 'bn', ok: true, seen: true,
  place: { n: 'Dhaka', cc: 'BD', la: 23.81, lo: 90.41, tz: 'Asia/Dhaka' } }); location.reload()`);
await wait(6000);
for (const tab of ['today', 'times', 'quran', 'duas']) { await run(`location.hash = '${tab}'`); await wait(1500); shot(tab); }

// The short tafsir is inside the app, so it must open with no internet.
await run(`location.hash = 'quran'`); await wait(1500);
await run(`document.querySelector('[data-key=s-112]').click()`); await wait(2500);
await run(`document.querySelector('[data-key=taf1]').click()`); await wait(4000);
const tafsir = await run(`document.querySelector('#taf p:not([role=status])')?.innerText || ''`); shot('tafsir');
if (tafsir.length < 20) throw Error('The tafsir did not open offline');
console.log('Tafsir opened offline.');
await run(`document.querySelector('[data-act=ahsan]').click()`);
const asked = Date.now(), refused = () => run(`!!document.querySelector('#taf .polar')`); // the app gives up after 15 seconds
while (!await refused() && Date.now() - asked < 20000) await wait(500);
if (!await refused()) throw Error('Ahsanul Bayan should say it needs internet. Text now: ' + await run(`document.querySelector('#taf')?.innerText`));
console.log(`Ahsanul Bayan said it needs internet after ${((Date.now() - asked) / 1000).toFixed(1)} seconds.`);
await run(`document.querySelector('#sheet [data-act=close]').click()`);
if (await online()) throw Error('The test phone came back online');

const title = 'Alarm check ' + Date.now(), at = Date.now() + 45000;
await run(`(async () => {
  const { LocalNotifications, Ramadan } = Capacitor.Plugins;
  await LocalNotifications.createChannel({ id: 'fast', name: 'Sehri and iftar', importance: 4 });
  await Ramadan.schedule({ enabled: true, notifications: [{ at: ${at}, until: ${at + 600000}, tag: 'iftar', title: '${title}', body: 'x', extra: { hash: 'today' }, channelId: 'fast' }] });
})()`);
view.close();
sh('input keyevent KEYCODE_HOME');
await wait(3000);
sh('am kill ' + app);
await wait(1000);
let alive = '';
try { alive = sh('pidof ' + app).trim(); } catch {}
console.log(alive ? 'The app process was still in memory.' : 'The app was closed.');
await wait(at - Date.now() + 1000);
for (let i = 0; i < 20; i++) {
  if (sh('dumpsys notification --noredact').includes(title)) {
    console.log(`Alarm arrived within ${Math.round((Date.now() - at) / 1000)} seconds, offline.`);
    sh('cmd statusbar expand-notifications'); await wait(2000); shot('alarm');
    process.exit(0);
  }
  await wait(1000);
}
console.log('::error::The alarm did not arrive');
process.exit(1);
