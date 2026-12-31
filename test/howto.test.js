import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const context = vm.createContext({});
const path = (ua, o = {}) => ({ ...vm.runInContext('installPath', context)(ua, o) });
vm.runInContext(readFileSync(new URL('../public/js/howto.js', import.meta.url), 'utf8'), context);
const iphone = v => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/${v} Mobile/15E148 Safari/604.1`;
const show = p => p.start + ': ' + [...p.scenes].join(' ');

test('each browser gets its own steps to the Home Screen', () => {
  const ios = { ios: true };
  assert.equal(show(path(iphone('27.0'), ios)), 'lines: start menu share list add home');
  assert.equal(show(path(iphone('26.2'), ios)), 'dots: start menu share list add home');
  assert.equal(show(path(iphone('18.5'), ios)), 'bottom: start list add home');
  assert.equal(show(path(iphone('27.0').replace('Version/27.0', 'CriOS/143.0'), { ios: true, newShare: true })), 'top: start share list add home');
  assert.equal(show(path('Mozilla/5.0 (iPad; CPU OS 18_5 like Mac OS X) Version/18.5 Safari/604.1', ios)), 'top: start list add home');
  assert.equal(show(path('Android Chrome', {})), 'kebab: start options dialog home');
  assert.equal(show(path('Android Chrome', { canPrompt: true })), 'button: button dialog home');
  assert.equal(show(path(iphone('27.0'), { ios: true, inApp: true })), 'inapp: start openin button');
});
