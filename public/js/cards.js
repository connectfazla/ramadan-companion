// The editor lives only while its sheet is open. No names or images go into saved data.
Object.assign(BN, {
  'Share a card': 'কার্ড শেয়ার করুন',
  'Share times as text': 'সময়গুলো লিখে শেয়ার করুন',
  'Print timetable': 'সময়সূচি প্রিন্ট করুন',
  'You can share the timetable as a picture and print it from another app.': 'সময়সূচির ছবি শেয়ার করে অন্য অ্যাপ থেকে প্রিন্ট করতে পারেন।',
  'Card': 'কার্ড',
  'Today’s times': 'আজকের সময়সূচি',
  'Dua': 'দোয়া',
  'Ramadan Mubarak': 'রমজান মোবারক',
  'Your name (optional)': 'আপনার নাম (ইচ্ছা হলে)',
  'Size': 'আকার',
  'Square': 'বর্গাকার',
  'Story': 'স্টোরি',
  'Night green': 'গাঢ় সবুজ',
  'Light cream': 'হালকা ক্রিম',
  'Weekday': 'বার',
  'Date': 'তারিখ',
  'Sunset sky': 'গোধূলির আকাশ',
  'Sunset sky card': 'গোধূলির আকাশ কার্ড',
  'Watch one short ad to use the Sunset sky card for 30 days.': 'একটি ছোট বিজ্ঞাপন দেখলে গোধূলির আকাশ কার্ডটি ৩০ দিন ব্যবহার করতে পারবেন।',
  'Watch ad': 'বিজ্ঞাপন দেখুন',
  'The Sunset sky card is open until {0}.': 'গোধূলির আকাশ কার্ডটি {0} পর্যন্ত খোলা।',
  'The Sunset sky card is ready.': 'গোধূলির আকাশ কার্ডটি এখন ব্যবহার করতে পারেন।',
  'The ad was closed early. You can try again any time.': 'বিজ্ঞাপনটি আগেই বন্ধ হয়ে গেছে। যখন খুশি আবার চেষ্টা করতে পারেন।',
  'No ad is available now. The card is open for you anyway.': 'এখন কোনো বিজ্ঞাপন নেই। তবু কার্ডটি আপনার জন্য খুলে দেওয়া হলো।',
  'Ad choices': 'বিজ্ঞাপনের পছন্দ',
  'There is nothing to choose in your country.': 'আপনার দেশে বেছে নেওয়ার কিছু নেই।',
  'There are no ads unless you choose to watch one.': 'আপনি নিজে দেখতে না চাইলে কোনো বিজ্ঞাপন নেই।',
  'Picture saved': 'ছবি রাখা হয়েছে',
  'Could not make the card. Please try again.': 'কার্ড তৈরি হয়নি। আবার চেষ্টা করুন।'
});

function cardMonth(city) {
  const start = startDate(S), state = { ...S, h24: true };
  const columns = [T('Ramadan day'), T('Weekday'), T('Date'), T('Sehri ends'), T('Fajr'), T('Dhuhr'), T('Asr'), T('Iftar'), T('Isha')];
  const rows = Array.from({ length: daysOf(S) }, (_, i) => {
    const d = addDays(start, i), t = times(d, S);
    return [digits(i + 1), fmtDate(d, { weekday: 'short' }), fmtDate(d, { day: 'numeric', month: 'short' }),
      ...[t.sahari, t.fajr, t.dhuhr, t.asr, t.iftar, t.isha].map(ts => formatClock(ts, state))];
  });
  return { city, year: fmtDate(start, { year: 'numeric' }), columns, rows };
}

function printMonth({ city, year, columns, rows }, esc) {
  return `<section class="print-month"><h1>${T('Ramadan timetable')} ${year}</h1><h2>${esc(city)}</h2>
    <table><thead><tr>${columns.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([day, ...cells]) => `<tr><th scope="row">${day}</th>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`;
}

async function sendCard(blob, saveFile) {
  const filename = 'ramadan.png', title = T('Ramadan companion');
  try {
    if (typeof nativeShare === 'function' && nativeShare.active !== false &&
        await nativeShare({ title, text: '', blob, filename }) !== false) return;
    if (navigator.share && typeof File === 'function') {
      const files = [new File([blob], filename, { type: blob.type })];
      if (navigator.canShare?.({ files })) return await navigator.share({ title, files });
    }
  } catch (e) {
    if (e.name === 'AbortError' || e.code === 'declined') return;
  }
  return saveFile(filename, blob, T('Picture saved'));
}

function installCards({ ACT, $, sheet, head, openSheet, esc, ic, toast, saveFile, save, today, clock, currentCity, duaInfo, verseCard, SKYLINE, ARCH, SKY }) {
  const cardButton = id => `<button data-act="card" data-v="${esc(id)}">${ic('share')}${T('Share a card')}</button>`;
  const cardActions = () => `<div class="acts card-links">${cardButton('month')}<button data-act="printMonth">${T('Print timetable')}</button></div>`;
  const webView = () => /Android.*; wv\)/i.test(navigator.userAgent) || typeof window.print !== 'function';
  ACT.printMonth = () => webView() ? ACT.card('month') : window.print();
  addEventListener('beforeprint', () => {
    const month = $('#main[data-v="times"] .month');
    if (month && !$('.print-month')) month.insertAdjacentHTML('beforebegin', printMonth(cardMonth(currentCity()), esc));
  });
  addEventListener('afterprint', () => $('.print-month')?.remove());

  ACT.share = () => openSheet(() => head(T('Share')) + `<div class="step">${cardButton('today')}<button data-act="shareText">${T('Share times as text')}</button></div>`);
  const skyline = SKYLINE.match(/ d="([^"]+)"/)[1];
  const types = () => ({ today: T('Today’s times'), verse: T('Verse of the day'), dua: T('Dua'), month: T('Ramadan timetable'), ramadan: T('Ramadan Mubarak'), eid: T('Eid Mubarak') });
  // Extend the arch's sides past the horizon, leaving the base open.
  const frame = ARCH.replace('96', '200').replace('64z', '168');
  let editor, revision = 0;
  sheet.addEventListener('close', () => {
    if (!sheet.open && editor) { editor = null; revision++; $('.card-editor', sheet)?.remove(); }
  });

  ACT.card = id => {
    const dua = DUAS.find(u => u.id === id) || DUAS[0];
    editor = { type: ['month', 'today', 'verse'].includes(id) ? id : 'dua', dua: dua.id, name: '', size: 'square', look: S.theme };
    openSheet(cardSheet);
  };
  function cardSheet() {
    const select = (key, label, list) => `<div class="card-select"><span aria-hidden="true">${esc(list[editor[key]])}</span>${ic('down')}<select data-card="${key}" aria-label="${label}">${Object.entries(list).map(([v, t]) =>
      `<option value="${esc(v)}" ${v === editor[key] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
    const choice = (key, label, list) => `<div role="group" class="seg" aria-label="${label}">${Object.entries(list).map(([v, t]) =>
      `<button data-act="cardChoice" data-p="${key}" data-v="${v}" aria-pressed="${editor[key] === v}">${t}</button>`).join('')}</div>`;
    queueMicrotask(update);
    return head(T('Share a card')) + `<div class="card-editor">
      ${select('type', T('Card'), types())}
      ${select('dua', T('Dua'), Object.fromEntries(DUAS.map(u => [u.id, duaInfo(u).t])))}
      <label>${T('Your name (optional)')}<input type="text" data-card="name" autocomplete="off" maxlength="40" dir="auto" value="${esc(editor.name)}"></label>
      <canvas width="1080" height="1080" role="img"></canvas>
      ${choice('size', T('Size'), { square: T('Square'), story: T('Story') })}
      ${choice('look', T('Look'), { dark: T('Night green'), light: T('Light cream'), sunset: T('Sunset sky') })}
      <div class="sunset-offer"></div>
      <button class="wide solid" data-act="sendCard" disabled>${ic('share')}${T('Share')}</button>
      ${webView() ? `<p class="note">${T('You can share the timetable as a picture and print it from another app.')}</p>` : ''}
    </div>`;
  }
  sheet.addEventListener('input', e => {
    const key = e.target.dataset.card;
    if (!key || !editor) return;
    if (e.target.tagName === 'SELECT') $('span', e.target.parentNode).textContent = e.target.selectedOptions[0].text;
    editor[key] = e.target.value.slice(0, 40);
    update();
  });
  // One extra design. In the Android app it opens with an ad people choose to watch. Everywhere else it is simply there.
  const locked = () => window.nativeAd?.on && !(S.sunset > Date.now());
  let adBusy = false;
  const offer = () => locked() ? `<p>${T('Watch one short ad to use the Sunset sky card for 30 days.')}</p><button data-act="watchAd" data-key="watch-ad" ${adBusy ? 'disabled' : ''}>${adBusy ? T('Loading…') : T('Watch ad')}</button>`
    : `<p>${T`The Sunset sky card is open until ${fmtDate(new Date(S.sunset).toISOString().slice(0, 10), { day: 'numeric', month: 'long' })}.`}</p>`;
  const adSettings = () => window.nativeAd?.on ? `<h3>${T('Sunset sky card')}</h3><div class="ad-offer">${offer()}</div><button data-act="adChoices">${T('Ad choices')}</button>` : '';
  const showOffers = () => sheet.querySelectorAll('.ad-offer').forEach(el => { el.innerHTML = offer(); });
  ACT.watchAd = async () => {
    if (adBusy) return;
    adBusy = true; showOffers();
    const result = await window.nativeAd.watch();
    adBusy = false;
    // If Google has no ad to show, the design opens anyway.
    if (result !== 'closed') { S.sunset = Date.now() + 30 * 864e5; save(); }
    toast(result === 'earned' ? T('The Sunset sky card is ready.') : result === 'closed' ? T('The ad was closed early. You can try again any time.') : T('No ad is available now. The card is open for you anyway.'));
    showOffers();
    if (result !== 'closed' && editor) sheet.querySelector('[data-p=look][data-v=sunset]')?.click();
  };
  ACT.adChoices = async () => { if (!await window.nativeAd.choices()) toast(T('There is nothing to choose in your country.')); };
  ACT.cardChoice = (v, b) => {
    if (b.dataset.p === 'look') {
      const box = $('.sunset-offer', sheet), ask = v === 'sunset' && locked();
      box.innerHTML = ask ? `<div class="ad-offer">${offer()}</div>` : '';
      if (ask) return box.scrollIntoView({ block: 'nearest' });
    }
    editor[b.dataset.p] = v;
    for (const el of b.parentNode.children) el.setAttribute('aria-pressed', el === b);
    update();
  };
  ACT.sendCard = () => sendCard(editor.blob, saveFile);
  async function update() {
    const box = $('.card-editor', sheet);
    if (!editor || !box) return;
    const { type, dua, look, size, name } = editor, version = ++revision;
    const canvas = $('canvas', box), button = $('.solid', box);
    $('[data-card=dua]', box).hidden = type !== 'dua';
    $('label', box).hidden = !['ramadan', 'eid'].includes(type);
    if ($('.note', box)) $('.note', box).hidden = type !== 'month';
    button.disabled = true;
    const original = DUAS.find(item => item.id === dua), u = type === 'verse' ? verseCard() : duaInfo(original);
    try {
      await Promise.all([document.fonts.load('500 40px Jakarta', 'Aā'), document.fonts.load('500 40px Bangla', 'ক'),
        document.fonts.load('40px Scheherazade', u.ar), document.fonts.load('700 40px Scheherazade', u.ar), document.fonts.ready]);
      if (version !== revision) return;
      canvas.height = size === 'story' ? 1920 : 1080;
      let data, description;
      if (type === 'month') {
        data = cardMonth(currentCity());
        description = [types().month, data.city, data.year, data.columns, ...data.rows];
      } else if (type === 'today') {
        const city = currentCity(), d = today(), t = times(d, S), day = ramDay(d, S);
        const date = (day ? T`${day} Ramadan, ` : '') + fmtDate(d, { day: 'numeric', month: 'long', year: 'numeric' });
        data = { city, date, sahari: clock(t.sahari), iftar: clock(t.iftar) };
        description = [city, date, T('Sehri ends'), data.sahari, T('Iftar'), data.iftar];
      } else if (type === 'verse') {
        data = u;
        description = [u.t, u.ar, u.en, u.source];
      } else if (type === 'dua') {
        data = { ...u, source: original.g === 'Weak' ? u.s + ' · ' + u.w : u.s };
        description = [u.t, u.ar, u.en, data.source];
      } else {
        data = { title: types()[type], name: name.trim() };
        description = [data.title, data.name];
      }
      canvas.setAttribute('aria-label', description.join(', '));
      drawCard(canvas, type, look, data, { arch: new Path2D(ARCH), frame: new Path2D(frame), skyline: new Path2D(skyline), SKY });
      // Prepare the PNG before the tap so the share call still has user activation.
      if (data.name) await new Promise(resolve => setTimeout(resolve, 150));
      if (version !== revision) return;
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (version !== revision) return;
      if (!blob) throw Error();
      editor.blob = blob;
      button.disabled = false;
    } catch {
      if (version === revision) toast(T('Could not make the card. Please try again.'));
    }
  }
  return { cardActions, cardButton, adSettings };
}

// Break only at spaces. Narrow the measure until the lines balance without adding a line.
function cardLines(ctx, text, width) {
  const wrap = limit => {
    const lines = [];
    let line = '';
    for (const word of text.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && ctx.measureText(next).width > limit) { lines.push(line); line = word; }
      else line = next;
    }
    return [...lines, line];
  };
  let lines = wrap(width), lo = 0, hi = width;
  if (lines.length > 1) for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2, trial = wrap(mid);
    if (trial.length > lines.length) lo = mid;
    else { hi = mid; lines = trial; }
  }
  return lines;
}

function drawCard(canvas, type, look, data, { arch, frame, skyline, SKY }) {
  const c = canvas.getContext('2d'), h = canvas.height, tall = h > 1080, month = type === 'month';
  const tone = (light, dark, sunset) => look === 'light' ? light : look === 'sunset' ? sunset : dark;
  const rtl = !!language().rtl;
  const ink = tone('#103d31', '#fff9e9', '#fff6e6'), accent = tone('#20694e', '#bce9ac', '#ffdc96');
  const base = tone('#164d3c', '#031f19', '#1d0f24'), sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, tone('#fff5d7', '#05291f', '#241a45'));
  sky.addColorStop(.58, tone('#fffbed', '#0e4635', '#7d3347'));
  sky.addColorStop(1, tone('#f4dda8', '#266651', '#a84f38'));
  c.fillStyle = sky; c.fillRect(0, 0, 1080, h);
  c.textAlign = 'center';
  const font = (size, weight) => `${weight} ${size}px Jakarta, Bangla, Scheherazade, sans-serif`;
  function line(text, x, y, size, weight = 500, color = ink, width = 880) {
    if (month && rtl && size <= 30) size *= /[٠-٩۰-۹]:/.test(text) ? 1.35 : 1.1; // Scheherazade draws small
    c.font = font(size, weight);
    const ratio = width / c.measureText(text).width;
    if (ratio < 1) c.font = font(size * ratio, weight);
    const m = c.measureText(text);
    c.fillStyle = color;
    c.fillText(text, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }
  function star(x, y, r) {
    c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = accent;
    c.fill(new Path2D('M0 -1Q.08 -.08 .74 0Q.08 .08 0 1Q-.08 .08 -.74 0Q-.08 -.08 0 -1'));
    c.restore();
  }
  function moon(x, y, r) {
    c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = tone(accent, '#fff1cb', '#ffe9b8');
    c.fill(new Path2D('M.11 -1A1 1 0 1 0 .99 .18A.81 .81 0 0 1 .11 -1'));
    c.restore();
    star(x + r * .64, y - r * .55, r * .3);
  }
  function horizon() {
    const depth = month ? (tall ? 175 : 95) : (tall ? 415 : 236);
    c.save(); c.translate(0, h - depth); c.scale(1080 / 390, depth / 90);
    c.fillStyle = tone('#dfce9e', '#52846b', '#8a3b3f');
    c.fill(new Path2D('M0 56Q70 44 201 65T390 40V90H0Z'));
    c.fillStyle = tone('#89a988', '#235342', '#4f2238');
    c.fill(new Path2D('M0 70Q200 28 390 66V90H0Z'));
    c.fillStyle = base;
    if (month) {
      c.scale(.36, 1);
      c.fill(skyline); c.translate(390 / .36, 0); c.scale(-1, 1); c.fill(skyline);
    } else c.fill(skyline);
    c.restore();
    const footer = month ? (tall ? 60 : 41) : tall ? 94 : 60;
    c.fillStyle = base; c.fillRect(0, h - footer, 1080, footer);
    line(T('Ramadan companion'), 540, h - footer / 2, month ? (tall ? 28 : 22) : 30, 500, '#f6f8e7');
  }
  if (month) {
    const { city, year, columns, rows } = data;
    const top = tall ? 280 : 149, step = (h - top - (tall ? 186 : 99)) / rows.length;
    const xs = [59, 144, 277, 435, 562, 667, 770, 878, 992], widths = [54, 99, 140, 156, 92, 92, 92, 92, 92];
    if (rtl) xs.forEach((x, i) => { xs[i] = 1080 - x; });
    moon(rtl ? 1010 : 70, tall ? 122 : 68, tall ? 46 : 27);
    line(T('Ramadan timetable') + ' ' + year, 540, tall ? 84 : 42, tall ? 58 : 39, 700, ink, 830);
    line(city, 540, tall ? 162 : 88, tall ? 46 : 31, 550, accent, 830);
    [T('Day'), ...columns.slice(1)].forEach((text, j) => line(text, xs[j], top - (tall ? 38 : 21), tall ? 28 : 21, 650, accent, widths[j]));
    rows.forEach((row, i) => {
      const y = top + i * step;
      if (i % 2 === 0) { c.fillStyle = tone('#1764420d', '#ffffff0b', '#ffffff12'); c.fillRect(31, y, 1018, step); }
      if (i % 5 === 0) { c.fillStyle = tone('#20694e60', '#bce9ac70', '#ffdc9670'); c.fillRect(31, y, 1018, 1.5); }
      row.forEach((text, j) => {
        const fast = j === 3 || j === 7;
        line(text, xs[j], y + step / 2, tall ? 30 : 20, fast || !j ? 750 : 500, fast ? accent : ink, widths[j]);
      });
    });
    horizon();
    return;
  }

  // The app's pointed arch frames the sky. Keep its shoulders clear of the lettering.
  const crown = tall ? 408 : 205;
  for (const inset of [35, 49]) {
    c.save(); c.translate(inset, inset); c.scale((1080 - 2 * inset) / 60, crown / 32);
    c.strokeStyle = tone('#20694e55', '#bce9ac55', '#ffdc9655'); c.lineWidth = .18;
    c.stroke(frame); c.restore();
  }
  const y = tall ? 262 : 148;
  moon(540, y, tall ? 88 : 49);
  for (const side of [-1, 1]) {
    star(540 + side * 148, y + 14, tall ? 18 : 12);
    star(540 + side * 200, y + 40, 7);
    star(540 + side * 364, tall ? 150 : 86, 17);
    star(540 + side * 407, tall ? 197 : 111, 7);
    star(540 + side * 269, tall ? 102 : 54, 6);
  }
  horizon();
  if (type === 'today') {
    line(data.city, 540, tall ? 482 : 294, tall ? 115 : 88, 700);
    line(data.date, 540, tall ? 606 : 387, tall ? 49 : 39, 500, accent);
    const middle = tall ? 1100 : 638;
    c.fillStyle = tone('#20694e55', '#bce9ac55', '#ffdc9655');
    c.fillRect(539, middle - (tall ? 260 : 141), 2, tall ? 520 : 302);
    const timeSize = tall ? 108 : 82;
    c.font = font(timeSize, 700);
    const fit = Math.min(1, 402 / Math.max(c.measureText(data.iftar).width, c.measureText(data.sahari).width));
    [T('Sehri ends'), T('Iftar')].forEach((label, i) => {
      const x = !i === rtl ? 767 : 313, scale = tall ? 3.3 : 1.78;
      const [back, far, near, sun] = SKY[i ? 'maghrib' : 'fajr'];
      c.save(); c.translate(x - scale * 30, middle - scale * 91); c.scale(scale, scale);
      c.fillStyle = back; c.fill(arch);
      c.fillStyle = '#fff4cf'; c.beginPath(); c.arc(30, sun, 8, 0, Math.PI * 2); c.fill();
      c.fillStyle = far; c.fill(new Path2D('M0 56l18-14 16 12 14-9 12 9v42H0z'));
      c.fillStyle = near; c.fill(new Path2D('M0 66l22-10 20 11 18-7v36H0z'));
      c.restore();
      line(label, x, middle + (tall ? 103 : 58), tall ? 48 : 38, 500, accent, 407);
      c.fillStyle = ink; c.font = font(timeSize * fit, 700);
      c.fillText(i ? data.iftar : data.sahari, x, middle + (tall ? 218 : 136) + timeSize * fit * .32);
    });
  } else if (type === 'dua' || type === 'verse') {
    line(data.t, 540, tall ? 469 : 258, tall ? 56 : 41, 650, accent);
    // Use the tallest ink bounds in each paragraph, including marks above and below the baseline.
    function paragraph(text, top, bottom, size, arabic) {
      if (!text) return; // Arabic readers need no separate meaning
      c.direction = arabic ? 'rtl' : 'inherit';
      for (; size > 0; size--) {
        c.font = arabic ? size + 'px Scheherazade' : font(size, 450);
        const lines = cardLines(c, text, 864), metrics = lines.map(l => c.measureText(l));
        const up = Math.max(...metrics.map(m => m.actualBoundingBoxAscent));
        const down = Math.max(...metrics.map(m => m.actualBoundingBoxDescent));
        const step = Math.max(size * (arabic ? 1.65 : 1.38), up + down + Math.max(12, size * .24));
        const height = step * (lines.length - 1) + up + down;
        if (height > bottom - top || metrics.some(m => m.width > 864)) continue;
        c.fillStyle = ink;
        lines.forEach((l, i) => c.fillText(l, 540, (top + bottom - height) / 2 + up + i * step));
        break;
      }
    }
    paragraph(data.ar, tall ? 560 : 314, data.en ? (tall ? 1060 : 581) : tall ? 1372 : 782, tall ? 118 : 94, true);
    paragraph(data.en, tall ? 1140 : 625, tall ? 1372 : 782, tall ? 48 : 38, false);
    line(data.source, 540, tall ? 1465 : 836, tall ? 38 : 30, 600, accent);
  } else {
    const [first, ...rest] = data.title.split(' '), second = rest.join(' '), mid = (tall ? 916 : 523) - (data.name ? 55 : 0);
    const size = tall ? 184 : 148;
    line(first, 540, mid - size * .63, size, 700);
    if (second) line(second, 540, mid + size * .63, size, 500, accent);
    if (data.name) {
      star(540, mid + size * 1.55, 16);
      line(data.name, 540, mid + size * 1.55 + (tall ? 113 : 75), tall ? 66 : 52, 500, ink, 800);
    }
  }
}
