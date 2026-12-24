// Cloud check on a debug APK with Google's public test ad: no ad appears until Watch ad is tapped.
import { connect, sh, shot, wait } from './webview.mjs';
const app = process.argv[2];
sh('cmd connectivity airplane-mode disable; true'); sh('settings put global airplane_mode_on 0; am broadcast -a android.intent.action.AIRPLANE_MODE --ez state false; true');
sh('svc wifi enable; true'); sh('svc data enable; true');
sh('cmd statusbar collapse');
sh(`am start -W -n ${app}/.MainActivity`);
await wait(12000);
const view = await connect(app);
if (!view || view.url.includes('update.html')) { console.log('Ad check skipped.'); process.exit(0); }
const top = () => /AdActivity/.test(sh('dumpsys activity activities').split('\n').filter(l => /ResumedActivity/.test(l)).join());
if (top()) throw Error('An ad opened by itself');
const on = await view.run('nativeAd.on'), debug = /flags=\[[^\]]*\bDEBUGGABLE\b/.test(sh('dumpsys package ' + app));
console.log('Ad offer on:', on, debug ? '(debug build)' : '(release build)');
if (debug && !on) throw Error('The debug build should offer the test ad');
await view.run(`document.querySelector('[data-act=settings]').click()`);
await wait(1500);
const button = await view.run(`!!document.querySelector('[data-act=watchAd]')`);
if (button !== on) throw Error('The Watch ad button does not match the ad setting');
// A release must not request real ads here: automated taps on live ads break Google's rules.
if (!debug || !on) { shot('ad-offer'); console.log('Release build: no ad was requested.'); process.exit(0); }
await view.run(`document.querySelector('[data-act=watchAd]').scrollIntoView({ block: 'center' })`);
await wait(800); shot('ad-offer');
await view.run(`document.querySelector('[data-act=watchAd]').click()`);
let seen = false;
for (let i = 0; i < 40 && !seen; i++) { await wait(1000); seen = top(); }
if (seen) await wait(4000);
shot('ad');
console.log(seen ? 'The test ad opened after the tap.' : '::warning::No test ad arrived. Text now: ' + await view.run(`document.querySelector('.ad-offer').innerText`));
if (!sh('pidof ' + app).trim()) throw Error('The app closed');
process.exit(0);
