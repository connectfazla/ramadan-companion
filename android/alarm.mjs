// Cloud check on a debug APK: with no internet and the app closed, an alarm must still arrive.
// Talks to the app's WebView over adb. Release builds do not allow this, so it skips them.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const app = process.argv[2], wait = ms => new Promise(done => setTimeout(done, ms));
const adb = (...args) => execFileSync('adb', args, { maxBuffer: 1e8 });
const sh = command => adb('shell', command).toString();

const socket = `webview_devtools_remote_${sh('pidof ' + app).trim()}`;
if (!sh('cat /proc/net/unix').includes(socket)) { console.log('Not a debug build. Alarm check skipped.'); process.exit(0); }
adb('forward', 'tcp:9222', 'localabstract:' + socket);
const [page] = (await (await fetch('http://localhost:9222/json')).json()).filter(p => p.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map();
await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
ws.onmessage = ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m); };
let id = 0;
async function run(expression) {
  const m = await new Promise(done => { waiting.set(++id, done); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
  if (m.result.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails));
  return m.result.result.value;
}
const shot = name => writeFileSync(`smoke/${name}.png`, adb('exec-out', 'screencap', '-p'));

await run(`localStorage['ramadan.v1'] = JSON.stringify({ ...JSON.parse(localStorage['ramadan.v1'] || '{}'), lang: 'bn', ok: true, seen: true,
  place: { n: 'Dhaka', cc: 'BD', la: 23.81, lo: 90.41, tz: 'Asia/Dhaka' } }); location.reload()`);
await wait(6000);
for (const tab of ['today', 'times', 'quran', 'duas']) { await run(`location.hash = '${tab}'`); await wait(1500); shot(tab); }

const title = 'Alarm check ' + Date.now(), at = Date.now() + 45000;
await run(`(async () => {
  const { LocalNotifications, Ramadan } = Capacitor.Plugins;
  await LocalNotifications.createChannel({ id: 'fast', name: 'Sehri and iftar', importance: 4 });
  await Ramadan.schedule({ enabled: true, notifications: [{ at: ${at}, until: ${at + 600000}, tag: 'iftar', title: '${title}', body: 'x', extra: { hash: 'today' }, channelId: 'fast' }] });
})()`);
ws.close();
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
