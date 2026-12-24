import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const cities = JSON.parse(read('data/cities.json'));
const places = vm.runInNewContext(read('js/bn-places.js') + '\nBN_CITIES');
const defaults = vm.runInNewContext(read('js/geo.js') + '\nTZ_CITY');
const key = ([name, cc]) => name + '|' + cc;

test('Bangla place names use exact city keys and Bengali script', () => {
  const keys = new Set(cities.map(key));
  for (const [id, label] of Object.entries(places)) {
    assert.ok(keys.has(id), id);
    assert.match(label, /^\p{Script=Bengali}+(?:[ -]\p{Script=Bengali}+)*$/u, id);
  }
});

test('all Bangladesh towns, including every district town in the data, have Bangla names', () => {
  for (const city of cities) {
    if (city[1] === 'BD') assert.ok(places[key(city)], key(city));
  }
  assert.equal(places['Chapainawabganj|BD'], 'চাঁপাইনবাবগঞ্জ');
  assert.equal(places['Naogaon|BD'], 'নওগাঁ');
  assert.equal(places['Shariatpur|BD'], 'শরীয়তপুর');
  assert.equal(places['Mathbaria|BD'], 'মঠবাড়িয়া');
});

test('every time zone default has a Bangla name', () => {
  for (const city of Object.values(defaults)) assert.ok(places[key(city)], key(city));
});

test('pilgrimage and other common destinations use their familiar Bangla names', () => {
  assert.equal(places['Makkah (Mecca)|SA'], 'মক্কা');
  assert.equal(places['Madinah (Medina)|SA'], 'মদিনা');
  assert.equal(places['Kolkata|IN'], 'কলকাতা');
  assert.equal(places['Kuala Lumpur|MY'], 'কুয়ালালামপুর');
  assert.equal(places['London|GB'], 'লন্ডন');
});
