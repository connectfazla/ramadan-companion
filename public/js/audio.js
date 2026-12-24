// Stream only after a tap. Source, verse boundaries and storage terms in docs/audio-source.md.
Object.assign(BN, {
  'Listen': 'শুনুন',
  'Go to audio controls': 'তিলাওয়াতের বোতামে যান',
  'Pause': 'থামান',
  'Previous verse': 'আগের আয়াত',
  'Next verse': 'পরের আয়াত',
  'Repeat this verse': 'এই আয়াত বারবার শুনুন',
  'Listen to verse {0}': 'আয়াত {0} শুনুন',
  'Pause verse {0}': 'আয়াত {0} থামান',
  'Verse {0}': 'আয়াত {0}',
  'Bismillah': 'বিসমিল্লাহ',
  'Reciter': 'কারি',
  'Minshawi': 'মিনশাওয়ি',
  'Alafasy': 'আলাফাসি',
  'You will hear the whole verse.': 'পুরো আয়াতটি শুনতে পাবেন।',
  'Loading audio…': 'তিলাওয়াত আসছে…',
  'Connect to the internet to listen.': 'শুনতে ইন্টারনেটে যুক্ত হন।',
  'Could not play this verse. Try again or change the reciter.': 'এই আয়াতটি চালানো যায়নি। আবার চেষ্টা করুন বা কারি বদলান।'
});

const RECITERS = {
  minshawi: { name: () => T('Minshawi'), path: 'Minshawi/Murattal/mp3' },
  alafasy: { name: () => T('Alafasy'), path: 'Alafasy/mp3' }
};
function verseAudio(reciter, n, verse) {
  const pad = x => String(x).padStart(3, '0');
  return `https://verses.quran.foundation/${RECITERS[reciter].path}/${pad(n)}${pad(verse)}.mp3`;
}
function duaReading(id) {
  const q = SURAHS.find(s => s.id === id);
  if (q?.n) return { n: q.n };
  if (id === 'q2-255') return { n: 2, only: 255 };
  const dua = DUAS.find(d => d.id === id);
  const match = dua?.g === 'Quran' && /^Quran (\d+):(\d+)$/.exec(dua.s);
  if (match) return { n: +match[1], only: +match[2], excerpt: true };
}

function createRecitation(sheet, { ic, ICON, esc, save }) {
  Object.assign(ICON, {
    play: '<path d="M6 4v16l13-8z" fill="currentColor"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
    previous: '<path d="M5 5v14M19 5 9 12l10 7z"/>',
    next: '<path d="M19 5v14M5 5l10 7-10 7z"/>',
    repeat: '<path d="M3 10V8a3 3 0 0 1 3-3h14l-3-3m3 3-3 3M21 14v2a3 3 0 0 1-3 3H4l3 3m-3-3 3-3M11 10l1.5-1v6"/>'
  });
  const session = navigator.mediaSession;
  let reading, rows, bar, activeButton, highlight, voice, verse, last, intro, repeat, running, message, holdUntil;
  let player, ahead, objectURL, slow, timeout, attempt = 0;
  const currentVoice = () => Object.keys(RECITERS).includes(S.reciter) ? S.reciter : 'minshawi';
  const opening = () => !reading.only && verse === 1 && reading.n !== 1 && reading.n !== 9;
  const url = v => verseAudio(voice, reading.n, v);
  const button = (action, label, icon, text = '') =>
    `<button data-act="audio" data-v="${action}" data-key="audio-${action}" aria-label="${label}" title="${label}">${ic(icon)}${text}</button>`;

  function open(next) {
    stop();
    rows = bar = activeButton = highlight = null;
    reading = next;
    if (!reading) return;
    voice = currentVoice();
    verse = reading.only || reading.start || 1;
    intro = opening();
    repeat = false;
    holdUntil = 0;
  }
  // Sheet redraws (font size, meaning, bookmark, script) replace the DOM but keep playback.
  function draw() {
    if (!reading) return;
    if (voice !== currentVoice()) open(reading);
    rows = sheet.querySelectorAll('.verse');
    last = reading.only || rows.length;
    if (verse < 1 || verse > last) { verse = 1; intro = opening(); }
    if (!reading.only) {
      sheet.querySelector('.tools').insertAdjacentHTML('beforeend',
        `<button class="vh audio-skip" data-act="audio" data-v="controls" data-key="audio-controls">${T('Go to audio controls')}</button>`);
      rows.forEach((row, i) => {
        row.insertAdjacentHTML('beforeend', button(i + 1, T`Listen to verse ${i + 1}`, 'play'));
      });
    }
    const choice = Object.entries(RECITERS).map(([key, value]) =>
      `<option value="${key}" ${voice === key ? 'selected' : ''}>${esc(value.name())}</option>`).join('');
    const controls = button('toggle', T('Listen'), 'play', T('Listen'));
    const html = `<div class="player card" role="group" aria-label="${T('Listen')}">
      ${reading.only ? controls : button('previous', T('Previous verse'), 'previous') + controls + button('next', T('Next verse'), 'next')}
      ${button('repeat', T('Repeat this verse'), 'repeat')}
      <select id="reciter" aria-label="${T('Reciter')}">${choice}</select>
      <small role="status"></small></div>`;
    if (reading.excerpt) sheet.querySelector('.tools').insertAdjacentHTML('afterend', html + `<p class="note">${T('You will hear the whole verse.')}</p>`);
    else sheet.insertAdjacentHTML('beforeend', html);
    bar = sheet.querySelector('.player');
    update();
  }
  function update() {
    if (!bar) return;
    const action = name => bar.querySelector(`[data-v="${name}"]`);
    const toggle = (b, on, n) => {
      const label = n ? on ? T`Pause verse ${n}` : T`Listen to verse ${n}` : on ? T('Pause') : T('Listen');
      b.title = label;
      b.setAttribute('aria-label', label);
      b.innerHTML = ic(on ? 'pause' : 'play') + (n ? '' : label);
    };
    toggle(action('toggle'), running);
    action('repeat').setAttribute('aria-pressed', repeat);
    highlight?.removeAttribute('aria-current');
    if (!reading.only) {
      action('previous').disabled = verse === 1;
      action('next').disabled = verse === last;
      const next = rows[verse - 1].querySelector('[data-act="audio"]');
      if (activeButton && activeButton !== next) toggle(activeButton, false, +activeButton.dataset.v);
      activeButton = next;
      toggle(activeButton, running, verse);
    }
    const row = reading.only ? rows[0] : rows[verse - 1];
    highlight = intro ? row.previousElementSibling : row;
    if (player) highlight?.setAttribute('aria-current', 'true');
    bar.querySelector('[role="status"]').textContent = message;
    if (session && player) {
      const title = intro ? T('Bismillah') : T`Verse ${verse}`;
      try {
        session.metadata = new MediaMetadata({ title, artist: RECITERS[voice].name(), album: sheet.querySelector('#sheet-title').textContent });
        session.playbackState = running ? 'playing' : 'paused';
      } catch {}
    }
    return highlight;
  }
  function follow(row) {
    if (!row || Date.now() < holdUntil) return;
    const top = Math.max(sheet.getBoundingClientRect().top, sheet.querySelector('.sh').getBoundingClientRect().bottom);
    const bottom = bar.getBoundingClientRect().top;
    const rect = row.getBoundingClientRect();
    if (rect.top < top || rect.bottom > bottom) {
      sheet.scrollBy({ top: rect.top - top - 8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }
  const hold = () => { holdUntil = Date.now() + 5000; };
  for (const event of ['wheel', 'touchmove', 'pointermove']) {
    sheet.addEventListener(event, e => { if (event !== 'pointermove' || e.buttons) hold(); }, { passive: true });
  }
  sheet.addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End|Tab| )/.test(e.key)) hold(); });

  // Keep one playing element for mobile playback permission. Preload just the next file in memory.
  function preload() {
    const src = intro ? url(verse) : verse < last && url(verse + 1);
    if (!src || repeat && !intro || ahead) return;
    const item = ahead = { src, controller: new AbortController() };
    fetch(src, { signal: item.controller.signal, cache: 'no-store', referrerPolicy: 'no-referrer' })
      .then(r => r.ok ? r.blob() : null).then(blob => { item.blob = blob; }).catch(() => {});
  }
  function release() {
    ahead?.controller.abort();
    ahead = null;
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = null;
  }
  function clearWait() {
    clearTimeout(slow);
    clearTimeout(timeout);
    message = '';
  }
  function waiting() {
    if (!running) return;
    clearWait();
    slow = setTimeout(() => { message = T('Loading audio…'); update(); }, 700);
    timeout = setTimeout(failed, 30000);
  }
  function mediaHandlers(enable) {
    if (!session) return;
    const actions = { play: () => !running && play(), pause, stop: () => { stop(); update(); },
      previoustrack: () => act('previous'), nexttrack: () => act('next') };
    for (const [key, fn] of Object.entries(actions)) {
      try { session.setActionHandler(key, enable ? fn : null); } catch {}
    }
    if (!enable) { session.metadata = null; session.playbackState = 'none'; }
  }
  function pause() {
    attempt++;
    running = false;
    clearWait();
    player?.pause();
    update();
  }
  function stop() {
    attempt++;
    running = false;
    clearWait();
    if (player) {
      player.onended = player.onerror = player.onplaying = player.onpause = player.onwaiting = null;
      player.pause();
      player.removeAttribute('src');
      player.load();
      player = null;
      mediaHandlers(false);
    }
    release();
  }
  function failed() {
    stop();
    message = navigator.onLine === false ? T('Connect to the internet to listen.') : T('Could not play this verse. Try again or change the reciter.');
    update();
  }
  function play() {
    if (!reading || !sheet.open) return;
    if (!player) {
      player = new Audio();
      player.crossOrigin = 'anonymous';
      player.onwaiting = waiting;
      player.onpause = () => { if (running && player.paused && !player.ended) pause(); };
      player.onerror = failed;
      player.onplaying = () => {
        if (!running) return;
        clearWait();
        follow(update());
        preload();
      };
      player.onended = () => {
        if (!running || !player.ended) return;
        if (intro) intro = false;
        else if (!repeat) {
          if (verse === last) {
            stop();
            verse = reading.only || 1;
            intro = opening();
            return update();
          }
          verse++;
        }
        play();
      };
      mediaHandlers(true);
    }
    const src = intro ? verseAudio(voice, 1, 1) : url(verse);
    if (player.dataset.src !== src) {
      const blob = ahead?.src === src && ahead.blob;
      release();
      if (!blob && navigator.onLine === false) return failed();
      player.dataset.src = src;
      player.src = blob ? (objectURL = URL.createObjectURL(blob)) : src;
    } else if (player.ended) player.currentTime = 0;
    const id = ++attempt;
    running = true;
    waiting();
    update();
    player.play().catch(() => { if (id === attempt) failed(); });
  }
  function act(value) {
    if (!reading) return;
    if (value === 'controls') return bar.querySelector('[data-v="toggle"]').focus({ preventScroll: true });
    if (value === 'repeat') {
      repeat = !repeat;
      if (!repeat && running) preload();
      return update();
    }
    if (value === 'toggle' || +value === verse) return running ? pause() : play();
    const target = value === 'previous' ? verse - 1 : value === 'next' ? verse + 1 : +value;
    if (reading.only || !Number.isInteger(target) || target < 1 || target > last) return;
    verse = target;
    intro = opening();
    holdUntil = 0;
    play();
  }
  sheet.addEventListener('change', e => {
    if (e.target.id !== 'reciter' || !Object.hasOwn(RECITERS, e.target.value)) return;
    voice = S.reciter = e.target.value;
    save();
    if (running) play();
    else { stop(); update(); }
  });
  sheet.addEventListener('close', () => { if (!sheet.open) open(null); });
  return { open, draw, act };
}
