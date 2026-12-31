// A drawn phone that plays how to add the app to the Home Screen. It is code, not a video, so it is small, sharp and works offline.
// The buttons differ by browser. Checked on 1 January 2027 against Apple's iOS 27 guide and Chrome Help.
const HOW_WORDS = ['Share', 'View More', 'Add to Home Screen', 'Add', 'Install', 'Install and create shortcut', 'Open in browser'];
const HOW_ICONS = {
  lines: '<path d="M4 7h16M4 12h16M4 17h10"/>', dots: '<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="3.500"/>', kebab: '<path d="M12 5.500v.01M12 12v.01M12 18.500v.01" stroke-width="3.500"/>',
  share: '<path d="M12 15V3M8 6.500 12 3l4 3.500M8 10H5.500v11h13V10H16"/>', more: '<path d="m7 10 5 5 5-5"/>', plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>',
  install: '<path d="M12 5H4v12h16v-3M9 21h6M17 3v8M14 8l3 3 3-3"/>', back: '<path d="m14 6-6 6 6 6"/>', play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M8 5v14M16 5v14"/>'
};
const howIcon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${HOW_ICONS[n]}</svg>`;

// Which buttons this browser has. newShare: iPhones from iOS 26 hide "Add to Home Screen" behind "View More".
function installPath(ua, { inApp, ios, canPrompt, newShare }) {
  if (inApp) return { start: 'inapp', scenes: ['start', 'openin', 'button'] };
  if (!ios) return canPrompt ? { start: 'button', scenes: ['button', 'dialog', 'home'] } : { start: 'kebab', scenes: ['start', 'options', 'dialog', 'home'] };
  const safari = /iPhone|iPod/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPT\//.test(ua) ? +(/Version\/(\d+)/.exec(ua)?.[1] || 0) : 0;
  const more = newShare || safari >= 26 ? ['share'] : [];
  if (safari >= 26) return { start: safari >= 27 ? 'lines' : 'dots', scenes: ['start', 'menu', ...more, 'list', 'add', 'home'] };
  return { start: safari ? 'bottom' : 'top', scenes: ['start', ...more, 'list', 'add', 'home'] };
}

// The phone's own menus follow the phone's language, which is often not the language chosen in the app.
const phoneLanguage = () => { const l = (navigator.language || '').split('-')[0].toLowerCase(); return validLanguage(l) ? l : 'en'; };

function howDemo(path) {
  const { start, scenes } = path, lang = phoneLanguage(), word = k => translate(lang, k), w = k => `<b dir="auto">${word(k)}</b>`;
  const first = {
    lines: () => T('Tap the <b>three lines</b> next to the web address.'), dots: () => T('Tap <b>•••</b> next to the web address.'),
    bottom: () => T`Tap ${w('Share')} at the bottom of the screen.`, top: () => T`Tap ${w('Share')} next to the web address.`,
    kebab: () => T('Tap <b>⋮</b> at the top of your browser.'), inapp: () => T('Tap <b>•••</b> or <b>⋮</b> at the top and choose to open this page in your browser.')
  };
  const green = `<b>${T('Add to Home Screen')}</b>`;
  // Two scenes can belong to one step, so a scene with no text continues the step before it.
  const text = {
    start: first[start], menu: () => T`Tap ${w('Share')}.`, share: () => T`Tap ${w('View More')}.`,
    list: () => start === 'bottom' && !scenes.includes('share') ? T`Scroll down, tap ${w('Add to Home Screen')}, then ${w('Add')}.` : T`Tap ${w('Add to Home Screen')}, then ${w('Add')}.`,
    options: () => T`Tap ${w('Install and create shortcut')} or ${w('Add to Home Screen')}.`, dialog: () => T`Tap ${w('Install')}.`,
    button: () => start === 'inapp' ? T('There, tap <b>Add to Home Screen</b> again.') : T`Tap ${green} above.`,
    home: () => T('Open <b>Ramadan</b> from your Home Screen.')
  };
  let step = -1;
  const steps = [], order = scenes.map(s => { if (text[s]) { steps.push(text[s]()); step++; } return s + ':' + step; });
  const row = (icon, label, hit) => `<p${hit ? ` data-hit="${hit}"` : ''}>${label ? `<span>${word(label)}</span>` : '<u></u>'}${icon ? howIcon(icon) : '<s></s>'}</p>`;
  const address = '<em>app.getramadan.info</em>', at = n => `<b data-hit="start">${howIcon(n)}</b>`;
  const bar = { lines: `<b>${howIcon('back')}</b><span>${at('lines')}${address}</span>`, dots: `<b>${howIcon('back')}</b><span>${address}</span>${at('dots')}`,
    bottom: `<span>${address}</span><div><b>${howIcon('back')}</b>${at('share')}<b><s></s></b></div>`, top: `<span>${address}${at('share')}</span>`, kebab: `<span>${address}</span>${at('kebab')}`, inapp: `<span>${address}</span>${at('dots')}`, button: `<span>${address}</span><b>${howIcon('kebab')}</b>` }[start];
  const icon = '<img src="icons/icon-192.png" alt="">', name = `<span>${icon}<strong>Ramadan</strong></span>`;
  return `<div class="howto" data-order="${order.join(' ')}">
   <div class="stage"><div class="phone ${start}" dir="${language(lang).rtl ? 'rtl' : 'ltr'}" lang="${lang}" aria-hidden="true">
    <div class="web">${icon}<strong>Ramadan</strong><u></u><u></u>${scenes.includes('button') ? `<b class="go" data-hit="button">${T('Add to Home Screen')}</b>` : ''}</div><div class="hbar">${bar}</div>
    <div class="pop" data-on="menu">${row('share', 'Share', 'menu')}${row()}${row()}${row()}</div>
    <div class="pop" data-on="openin">${row()}${row('', 'Open in browser', 'openin')}${row()}</div>
    <div class="pop" data-on="options">${row()}${row()}${row('install', 'Install and create shortcut', 'options')}${row()}</div>
    <div class="panel" data-on="share">${name}<div class="apps"><s></s><s></s><s></s><s></s></div><div class="apps small"><s></s><s></s><s></s><b><span data-hit="share">${howIcon('more')}</span><small>${word('View More')}</small></b></div></div>
    <div class="panel" data-on="list">${name}<div class="hrows">${row()}${row()}${row('plus', 'Add to Home Screen', 'list')}${row()}</div></div>
    <div class="panel tall" data-on="add"><header><u></u><b data-hit="add">${word('Add')}</b></header>${name}<u></u><u></u></div>
    <div class="hask" data-on="dialog">${name}<footer><u></u><b data-hit="dialog">${word('Install')}</b></footer></div>
    <div class="desk" data-on="home">${'<s></s>'.repeat(6)}<b><span data-hit="home">${icon}</span><small>Ramadan</small></b></div>
    <i class="tap"></i></div><button data-act="how-play" data-key="how-play"></button></div>
   <ol class="how">${steps.map((s, i) => `<li><button data-act="how-step" data-v="${i}" data-key="how-${i}">${s}</button></li>`).join('')}</ol>
   ${['lines', 'dots'].includes(start) ? `<p class="note">${T`If you see ${howIcon('share')} at the bottom of the screen, tap that first.`}</p>` : ''}</div>`;
}

// Plays the scenes in turn. Tapping a step repeats only that step, so slow readers can follow it.
const How = {
  timer: 0, el: null, n: 0, only: null, paused: false,
  play(el) {
    clearTimeout(this.timer); this.el = el; if (!el) return;
    this.order = el.dataset.order.split(' ').map(x => { const [scene, step] = x.split(':'); return { scene, step: +step }; });
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.n = 0; this.only = still ? 0 : null; this.paused = still; this.show();
  },
  toggle() { const running = !this.paused && this.only == null; this.paused = running; this.only = null; if (running) this.show(); else this.next(); },
  step(i) { this.only = i; this.paused = false; this.n = this.order.findIndex(o => o.step === i); this.show(); },
  next() {
    const { order, only } = this, all = order.map((o, i) => i).filter(i => only == null || order[i].step === only);
    this.n = all.find(i => i > this.n) ?? all[0]; this.show();
  },
  show() {
    clearTimeout(this.timer);
    const { el } = this, { scene, step } = this.order[this.n], phone = el.querySelector('.phone'), tap = el.querySelector('.tap'), running = !this.paused && this.only == null;
    for (const x of phone.querySelectorAll('[data-on]')) x.classList.toggle('on', x.dataset.on === scene);
    el.querySelectorAll('.how button').forEach((b, i) => i === step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    const button = el.querySelector('[data-act=how-play]'); button.innerHTML = howIcon(running ? 'pause' : 'play'); button.setAttribute('aria-label', running ? T('Pause') : T('Play'));
    // The finger taps the icon at the end of a row, so it never covers the words.
    // offset sizes ignore the slide-in movement, so the finger goes to where the button will be
    let hit = phone.querySelector(`[data-hit="${scene}"]`), wide = hit.tagName === 'P', x = !wide ? hit.offsetWidth / 2 : phone.dir === 'rtl' ? 9 : hit.offsetWidth - 9, y = hit.offsetHeight / 2;
    for (; hit && hit !== phone; hit = hit.offsetParent) { x += hit.offsetLeft; y += hit.offsetTop; }
    tap.style.translate = `${x}px ${y}px`; tap.classList.remove('press'); void tap.offsetWidth; tap.classList.add('press');
    if (!this.paused) this.timer = setTimeout(() => { if (el.isConnected && el.closest('dialog').open) this.next(); }, scene === 'home' ? 3400 : 2600);
  }
};
