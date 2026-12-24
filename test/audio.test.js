import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const scripts = ['quran', 'duas', 'i18n', 'audio'].map(name => read('js/' + name + '.js')).join('\n;');
const { verseAudio, duaReading, DUAS, SURAHS } = vm.runInNewContext(scripts + '\n;({ verseAudio, duaReading, DUAS, SURAHS })');

test('chapter and verse numbers match both Quran Foundation recording paths', () => {
  assert.equal(verseAudio('minshawi', 2, 255), 'https://verses.quran.foundation/Minshawi/Murattal/mp3/002255.mp3');
  assert.equal(verseAudio('alafasy', 114, 6), 'https://verses.quran.foundation/Alafasy/mp3/114006.mp3');
});

test('Quran duas play exactly one whole verse, short surahs use the reader and hadith duas have no audio', () => {
  for (const d of DUAS) {
    const reading = duaReading(d.id);
    if (d.g === 'Quran') {
      assert.equal(`Quran ${reading.n}:${reading.only}`, d.s);
      assert.ok(reading.excerpt);
    } else assert.equal(reading, undefined, d.id);
  }
  for (const s of SURAHS) assert.deepEqual({ ...duaReading(s.id) }, s.n ? { n: s.n } : { n: 2, only: 255 });
});

// Simulate media events without a network, a browser or a copy of a recording.
function setup(reading, count = 3) {
  const events = {}, handlers = {}, requests = [], tracks = [], buttons = {};
  const mediaSession = { setActionHandler: (name, fn) => { handlers[name] = fn; } };
  const navigator = { mediaSession, onLine: true };
  const state = { lang: 'en', reciter: 'minshawi' };
  class Audio {
    dataset = {};
    constructor() { tracks.push(this); }
    async play() { this.ended = this.paused = false; this.onplaying(); }
    pause() { this.paused = true; }
    end() { this.ended = true; this.onended(); }
    load() {}
    removeAttribute(key) { delete this[key]; }
  }
  const context = vm.createContext({
    S: state, Audio, navigator, AbortController, setTimeout, clearTimeout, URL,
    MediaMetadata: class { constructor(fields) { Object.assign(this, fields); } },
    fetch: async src => { requests.push(src); return { ok: true, blob: () => new Blob(['test']) }; }
  });
  const create = vm.runInContext(scripts + '\n;createRecitation', context);
  const element = () => ({
    setAttribute(key, value) { this[key] = value; },
    removeAttribute(key) { delete this[key]; },
    getBoundingClientRect: () => ({ top: 0, bottom: 0 }),
    insertAdjacentHTML() {}
  });
  const opening = element();
  const rows = Array.from({ length: count }, (_, i) => {
    const button = { ...element(), dataset: { v: i + 1 } };
    return { ...element(), previousElementSibling: opening, querySelector: () => button };
  });
  const sheet = {
    ...element(), open: true, addEventListener: (key, fn) => { events[key] = fn; },
    querySelectorAll: () => rows,
    querySelector: key => key === '.player' ? sheet : buttons[key] ??= element()
  };
  const player = create(sheet, { ic: x => x, esc: x => x, ICON: {}, save() {} });
  player.open(reading);
  player.draw();
  return { ...player, rows, opening, state, handlers, session: mediaSession, navigator, events, tracks, requests,
    status: buttons['[role="status"]'], close() { sheet.open = false; events.close(); } };
}

test('opening plays once, repeat loops only the verse, preloaded files advance and playback ends', async () => {
  const r = setup({ n: 112 }, 4);
  assert.equal(r.tracks.length, 0);
  r.act('toggle');
  const [audio] = r.tracks;
  assert.match(audio.src, /001001.mp3$/);
  assert.equal(r.opening['aria-current'], 'true');
  assert.match(r.requests[0], /112001.mp3$/);
  await new Promise(resolve => setImmediate(resolve));
  audio.end();
  assert.match(audio.src, /^blob:/);
  assert.equal(r.rows[0]['aria-current'], 'true');
  assert.equal(r.session.metadata.title, 'Verse 1');
  r.act('repeat');
  audio.end();
  assert.match(audio.dataset.src, /112001.mp3$/);
  r.act('repeat');
  for (let i = 2; i <= 4; i++) {
    audio.end();
    assert.match(audio.dataset.src, new RegExp('11200' + i + '.mp3$'));
    assert.equal(r.rows[i - 1]['aria-current'], 'true');
    assert.equal(r.rows[i - 2]['aria-current'], undefined);
  }
  audio.end();
  assert.ok(audio.paused);
  assert.equal(r.session.metadata, null);
  assert.equal(r.handlers.play, null);
  assert.equal(r.rows[3]['aria-current'], undefined);
});

test('no extra opening for 1 or 9, bookmarks or individual duas', () => {
  for (const [reading, file] of [[{ n: 1 }, '001001'], [{ n: 9 }, '009001'], [{ n: 2, start: 3 }, '002003'],
    [duaReading('rabbana'), '002201'], [duaReading('q2-255'), '002255']]) {
    const r = setup(reading);
    r.act('toggle');
    assert.ok(r.tracks[0].src.endsWith(file + '.mp3'));
    if (reading.only) {
      r.tracks[0].end();
      assert.equal(r.requests.length, 0);
      assert.ok(r.tracks[0].paused);
    }
    r.close();
  }
});

test('verse controls, Media Session, redraw, language, reciter change and sheet cleanup', () => {
  const r = setup({ n: 97 });
  r.act('2');
  const [audio] = r.tracks;
  assert.match(audio.src, /097002.mp3$/);
  r.handlers.pause();
  assert.ok(audio.paused);
  r.state.lang = 'bn';
  r.draw();
  r.handlers.play();
  assert.equal(r.session.metadata.title, 'আয়াত ২');
  r.handlers.nexttrack();
  assert.match(audio.dataset.src, /097003.mp3$/);
  r.handlers.previoustrack();
  r.events.change({ target: { id: 'reciter', value: 'alafasy' } });
  assert.equal(r.state.reciter, 'alafasy');
  assert.match(audio.src, /Alafasy\/mp3\/097002.mp3$/);
  assert.equal(r.tracks.length, 1);
  r.close();
  assert.ok(audio.paused);
  assert.equal(audio.onended, null);
  assert.equal(audio.src, undefined);
  assert.equal(r.handlers.nexttrack, null);
});

test('offline and failed requests can be retried without skipping the verse', () => {
  const r = setup({ n: 9 });
  r.navigator.onLine = false;
  r.act('2');
  assert.match(r.status.textContent, /internet/);
  assert.equal(r.requests.length, 0);
  r.navigator.onLine = true;
  r.act('toggle');
  r.tracks.at(-1).onerror();
  assert.match(r.status.textContent, /Try again/);
  r.act('toggle');
  assert.match(r.tracks.at(-1).src, /009002.mp3$/);
  assert.equal(r.status.textContent, '');
  r.close();
});
