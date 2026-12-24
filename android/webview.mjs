// Runs JavaScript in the installed app through adb. Release builds only allow this on test emulators, not on ordinary phones.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
export const wait = ms => new Promise(done => setTimeout(done, ms));
export const adb = (...args) => execFileSync('adb', args, { maxBuffer: 1e8 });
export const sh = command => adb('shell', command).toString();
export const shot = name => writeFileSync(`smoke/${name}.png`, adb('exec-out', 'screencap', '-p'));
export async function connect(app) {
  const socket = `webview_devtools_remote_${sh('pidof ' + app).trim()}`;
  if (!sh('cat /proc/net/unix').includes(socket)) return null;
  adb('forward', 'tcp:9222', 'localabstract:' + socket);
  const [page] = (await (await fetch('http://localhost:9222/json')).json()).filter(p => p.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map();
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m); };
  let id = 0;
  return {
    url: page.url,
    close: () => ws.close(),
    async run(expression) {
      const m = await new Promise(done => { waiting.set(++id, done); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
      if (m.result.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails));
      return m.result.result.value;
    }
  };
}
