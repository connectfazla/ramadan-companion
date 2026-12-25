// The two logs stay separate so trying the preview never changes a real entry.
function blankGuide() {
  const log = () => ({ nights: {}, shawwal: [], extraDay: null });
  return { real: log(), preview: log() };
}

function validGuide(data) {
  const record = v => v && typeof v === 'object' && !Array.isArray(v);
  const date = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d)) && addDays(d, 0) === d;
  return record(data) && ['real', 'preview'].every(k => {
    const g = data[k];
    return record(g) && record(g.nights) && Object.entries(g.nights).every(([d, mask]) =>
      date(d) && Number.isInteger(mask) && mask > 0 && mask <= 15) &&
      Array.isArray(g.shawwal) && g.shawwal.length <= 6 && g.shawwal.every(date) &&
      new Set(g.shawwal).size === g.shawwal.length && (g.extraDay === null || date(g.extraDay));
  });
}

const guideEid = s => addDays(startDate(s), daysOf(s));
function guideNights(s, at) {
  const start = startDate(s);
  return Array.from({ length: daysOf(s) - 20 }, (_, i) => {
    const n = i + 21, date = addDays(start, n - 2), next = addDays(date, 1);
    const sunset = times(date, s).maghrib, dawn = times(next, s).fajr;
    return { n, date, next, sunset, dawn, tonight: at >= sunset && at < dawn };
  });
}

function shawwalDates(s) {
  const eid = guideEid(s), extra = s.guide[s.mode].extraDay === addDays(eid, 29);
  return Array.from({ length: extra ? 29 : 28 }, (_, i) => addDays(eid, i + 1));
}

function guidePlan(s, today, owe) {
  const eid = guideEid(s), plan = [];
  // Two unknown months of 29 or 30 days. Skip every possible 10 to 13 Dhul Hijjah.
  // Stop before even the earliest next Ramadan. Offer just the next few dates.
  for (let i = Math.max(1, dayDiff(eid, today) + 1); i < 11 * 29 && plan.length < Math.min(owe, 6); i++) {
    if (i >= 2 * 29 + 9 && i <= 2 * 30 + 12) continue;
    const date = addDays(eid, i);
    if ([1, 4].includes(new Date(date).getUTCDay())) plan.push(date);
  }
  return plan;
}

function fitraTotal(people, rate, comma) {
  const n = asciiDigits(people.trim()), amount = plainAmount(rate, comma);
  if (!/^\d+$/.test(n) || !amount || !+n || !+amount) return null;
  // Multiply as whole units of the smallest fraction entered, even for three decimal currencies.
  const places = amount.split('.')[1]?.length || 0;
  const product = String(BigInt(n) * BigInt(amount.replace('.', ''))).padStart(places + 1, '0');
  return places ? product.slice(0, -places) + '.' + product.slice(-places) : product;
}

// app.js keeps its UI helpers in a block. Pass them once, after ACT is ready.
function makeGuide({ $, esc, ic, head, openSheet, drawSheet, sheet, ACT, save, draw, now, today, clock, count, plain, duaInfo, PRAYERS, commaDecimals, showAmount }) {
  const log = () => S.guide[S.mode];
  const owe = () => Math.max(0, count(e => e.f === 'no' || e.f === 'ex') - S.made[S.mode]);
  const dateText = d => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' });
  const marked = (dates = shawwalDates(S), day = today()) => log().shawwal.filter(d => d <= day && dates.includes(d));
  const progress = (done = marked()) => T`Shawwal fasts: ${done.length} of 6`;
  const warning = () => T('This is general information. A scholar still needs to check it. Ask a scholar you trust about your own case.');
  const guideTitle = () => T('Ramadan guide');
  const titles = () => ({
    nights: T('Last ten nights'), eid: T('Eid prayer'), fitra: T('Fitra'), fast: T('Does this break my fast?'), after: T('After Ramadan')
  });
  function featured() {
    const d = today(), r = ramDay(d, S);
    if (d > guideEid(S)) return 'after';
    if (d === guideEid(S) || r >= 28) return 'eid';
    if (r > 20 || r === 20 && now() >= times(d, S).maghrib) return 'nights';
    return 'fast';
  }
  function row(p) {
    const hint = p.k === 'end' ? progress() + '<br>' + T`Fasts to make up: ${owe()}` : titles()[featured()];
    const greeting = p.k === 'end' && p.d <= guideEid(S) ? `<small>${T('Eid Mubarak')}</small>` : '';
    return `<button class="link" data-act="guide" data-key="guide">${ic('mark')}<span><b>${guideTitle()}</b>${greeting}<small>${hint}</small></span></button>`;
  }
  function nextPrayer(d) {
    const next = nextPrayerOf(d, now(), S, PRAYERS);
    const time = next ? clock(next[2]) : T`Tomorrow at ${clock(times(addDays(d, 1), S).fajr)}`;
    return [T('Next prayer'), T(next ? next[1] : 'Fajr'), time];
  }
  function menu() {
    const first = featured(), pages = titles();
    const order = [first, ...Object.keys(pages).filter(k => k !== first)];
    const greeting = first === 'eid' && (today() === guideEid(S) || today() === addDays(guideEid(S), -1) && now() >= times(today(), S).maghrib)
      ? `<p><b>${T('Ramadan has ended')}</b> ${T('May Allah accept your fasts and prayers.')}</p>` : '';
    return `${greeting}<p class="polar">${warning()}</p><div class="cards">${order.map(k =>
      `<button class="link" data-act="guide" data-v="${k}" data-key="guide-${k}"><span><b>${pages[k]}</b>${k === 'after' ? `<small>${progress()}<br>${T`Fasts to make up: ${owe()}`}</small>` : ''}</span>${ic('down')}</button>`).join('')}</div>`;
  }
  const arabic = (ar, tr, meaning) => `<p class="ar" lang="ar" dir="rtl" style="font-size:${S.size / 16}rem">${esc(ar)}</p>
    ${tr ? `<h3>${T('How to say it')}</h3><p class="tr">${esc(tr)}</p>` : ''}${meaning ? `<h3>${T('What it means')}</h3><p>${esc(meaning)}</p>` : ''}`;
  function nights() {
    const u = duaInfo(DUAS.find(x => x.id === 'qadr'));
    const tasks = [T('Night prayer'), T('Quran'), T('Dua'), T('Charity')];
    return `<p>${T('Look for Laylat al-Qadr in the last ten nights, especially the odd nights.')}</p>
      <p class="note">${T('Each night starts at sunset the evening before. Night 21 starts at Maghrib on day 20. Night 30 only comes if Ramadan lasts 30 days. Check with your mosque.')}</p>
      <p class="note">${T('What you mark stays on this phone, unless you sign in or share a backup.')}</p>
      ${guideNights(S, now()).map(({ n, date, next, sunset, dawn, tonight }) => {
        const mask = log().nights[date] || 0;
        return `<details data-night="${date}" ${tonight ? 'open' : ''}><summary><span><b>${T`Night ${n}`}</b> ${n % 2 ? `<i class="tag">${T('Odd')}</i>` : ''}
          <strong data-sunset="${sunset}" data-dawn="${dawn}" ${tonight ? '' : 'hidden'}>${T('Tonight')}</strong>
          <small>${T`Sunset on ${dateText(date)} at ${clock(sunset)}`}</small>
          <small>${T`Until Fajr on ${dateText(next)} at ${clock(dawn)}`}</small></span>${ic('down')}</summary>
          <div role="group" aria-label="${T`Night ${n}`}">${tasks.map((task, i) =>
            `<label class="tog"><span>${task}</span><input type="checkbox" data-night-task="${1 << i}" data-key="${date}-${i}" ${mask & (1 << i) ? 'checked' : ''}></label>`).join('')}</div></details>`;
      }).join('')}
      <h3>${esc(u.t)}</h3>${arabic(u.ar, u.tr, u.en)}<p class="note">${esc(T(u.s))}</p>
      <h3>${T('I’tikaf')}</h3><p>${T('Set aside time to stay in the mosque with the intention of worship. Ask about arrangements before you go.')}</p>
      <p>${T('Scholars differ. The Hanafi school also allows women to use a prayer space at home. Other scholars require a mosque.')}</p>`;
  }
  function eid() {
    return `<h3>${T('Before the Eid prayer')}</h3><p>${T('Bathe and put on your best clean clothes. Eat an odd number of dates before leaving for the Eid al-Fitr prayer.')}</p>
      <h3>${T('One way to say the Eid takbir')}</h3>${arabic(EID_TAKBIR, T('Allahu akbar, Allahu akbar. La ilaha illallah. Wallahu akbar, Allahu akbar. Wa lillahil hamd.'), T('Allah is the greatest. Allah is the greatest. Only Allah deserves worship. Allah is the greatest. Allah is the greatest. All praise belongs to Allah.'))}
      <h3>${T('Two units of prayer')}</h3><p>${T('Follow the imam. Schools count the extra takbirs differently.')}</p>
      <ol class="how"><li>${T('Intend to pray Eid with the imam. Say the opening takbir.')}</li>
      <li>${T('In the first unit, say the extra takbirs before recitation. Hanafis say 3 and Shafi‘is say 7. Follow the imam in bowing and prostrating.')}</li>
      <li>${T('Stand for the second unit. Hanafis say 3 more after recitation, making 6 extra in all. Shafi‘is say 5 before recitation.')}</li>
      <li>${T('Bow, prostrate and sit with the imam. Finish with salam. Stay for the sermon.')}</li></ol>
      <button class="wide" data-act="guide" data-v="fitra">${T('Fitra')}</button>`;
  }
  function fitra() {
    const input = (id, label, mode) => `<label for="fitra-${id}">${label}</label><input type="text" id="fitra-${id}" inputmode="${mode}" maxlength="32" autocomplete="off">`;
    return `<h3>${T('Who gives fitra?')}</h3><p>${T('Fitra is required charity for people in need. Give it before leaving for the Eid prayer. Parents may also need to give for their children.')}</p>
      <p>${T('Hanafis check for a minimum amount of wealth called nisab after basic needs and debts. Other scholars look for a surplus beyond the family’s needs for Eid day and night.')}</p>
      <h3>${T('How much per person?')}</h3><p>${T('A sa’ is a measure of food. The Shafi‘i school calls for one sa’ of a local staple. Hanafis allow half a sa’ of wheat, one sa’ of dates or barley, or the cash value.')}</p>
      <p class="note">${S.place.cc === 'BD' ? T('The Islamic Foundation announces the amount in Bangladesh during Ramadan. Enter this year’s amount below.') : T('Ask your mosque how much to give and whether you can give money.')}</p>
      <div id="fitra-inputs">${input('people', T('People in your family'), 'numeric')}${input('rate', T('Amount per person'), 'decimal')}${input('unit', T('Currency name'), 'text')}</div>
      <p class="polar" role="status" id="fitra-total">${T('Enter the number of people and the amount for each person.')}</p><p class="note">${T('These numbers are not saved.')}</p>`;
  }
  function results(query) {
    const q = plain(query);
    return GUIDE_QUESTIONS.filter(({ question, answer }) =>
      [question, answer, BN[question], BN[answer], T(question), T(answer)].some(x => plain(x).includes(q))).map(({ question, answer, refs, health }) =>
      `<details><summary><b>${T(question)}</b>${ic('down')}</summary><p>${T(answer)}</p>
        ${health ? `<p class="note">${T('Talk to your doctor. Do not stop or change your medicine on your own.')}</p>` : ''}
        <p class="note">${T('Sources')}</p>${refs.map(id => {
          const [name, url] = GUIDE_SOURCES[id];
          return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${T(name)}</a>`;
        }).join('')}</details>`).join('') || `<p role="status">${T('No matching questions. Try another word.')}</p>`;
  }
  const fast = () => `<p class="polar">${warning()}</p><label for="guide-find">${T('Search questions')}</label>
    <input type="search" id="guide-find" autocomplete="off"><div id="guide-results">${results('')}</div>`;
  function after() {
    const d = today(), eid = guideEid(S), extra = addDays(eid, 29), dates = shawwalDates(S), done = marked(dates, d), plan = guidePlan(S, d, owe());
    const expanded = $('#shawwal-days', sheet)?.open ?? (d > eid && d <= extra);
    return `<details id="shawwal-days" ${expanded ? 'open' : ''}><summary><b>${progress(done)}</b>${ic('down')}</summary>
      <p>${T('Choose six days in Shawwal after Eid day. Mark each fast when you finish it.')}</p>
      <p class="note">${T`Based on your settings, Eid is ${dateText(eid)}. Check local moon sightings.`}</p>
      ${d >= extra ? `<label class="tog"><span>${T`My community confirmed ${dateText(extra)} as 30 Shawwal.`}</span><input type="checkbox" data-key="extra" id="guide-extra" ${dates.includes(extra) ? 'checked' : ''}></label>` : ''}
      <div class="step">${dates.map(date => {
        const checked = done.includes(date);
        return `<button data-act="shawwal" data-v="${date}" data-key="shawwal-${date}" aria-pressed="${checked}" ${!checked && (done.length >= 6 || date > d) ? 'disabled' : ''}>${dateText(date)}</button>`;
      }).join('')}</div></details>
      <h3>${T('Make up missed fasts')}</h3><p role="status">${T`Fasts to make up: ${owe()}`}</p>
      <p>${T`Made up so far: ${S.made[S.mode]}`}</p><p class="note">${T('This uses the missed and excused days in your Tracker.')}</p>
      <div class="step"><button data-act="guideMade" data-key="add-made" data-v="1" ${!owe() || d <= eid ? 'disabled' : ''}>${T('I made one up')}</button>
      <button data-act="guideMade" data-key="undo-made" data-v="-1" ${!S.made[S.mode] ? 'disabled' : ''}>${T('Undo')}</button></div>
      ${plan.length ? `<h3>${T('Dates you could try')}</h3><p>${T('Here are some Mondays and Thursdays. Check with your mosque and skip both Eids and the three days after Eid al-Adha.')}</p>
        <p class="tr">${plan.map(dateText).join(', ')}</p>` : ''}
      <p class="note">${T('Some people give fidya instead of making up a fast. Ask a scholar you trust.')}</p>`;
  }

  const pages = { nights, eid, fitra, fast, after };
  const refresh = () => { save(); draw(); drawSheet(); };
  const actions = {
    guide(page) {
      openSheet(() => head(page ? titles()[page] : guideTitle()) + `<div class="guide">${page ?
        `<button data-act="guide" data-key="guide-back">${T('All topics')}</button>` + pages[page]() : menu()}</div>`);
      $('#sheet-title').tabIndex = -1;
      $('#sheet-title').focus({ preventScroll: true });
    },
    shawwal(date) {
      if (!shawwalDates(S).includes(date) || date > today()) return;
      const dates = marked();
      if (dates.includes(date)) log().shawwal = dates.filter(d => d !== date);
      else if (dates.length < 6) log().shawwal = [...dates, date];
      refresh();
    },
    guideMade(v) {
      if (v === '1' && (!owe() || today() <= guideEid(S))) return;
      ACT.made(v);
      drawSheet();
      if (document.activeElement === document.body || document.activeElement.disabled)
        $('button[data-act="guideMade"]:enabled', sheet)?.focus({ preventScroll: true });
    }
  };
  sheet.addEventListener('change', ({ target }) => {
    if (target.dataset.nightTask) {
      const d = target.closest('details').dataset.night, nights = log().nights, bit = +target.dataset.nightTask;
      nights[d] = target.checked ? nights[d] | bit : nights[d] & ~bit;
      if (!nights[d]) delete nights[d];
      save();
    } else if (target.id === 'guide-extra') {
      log().extraDay = target.checked ? addDays(guideEid(S), 29) : null;
      log().shawwal = marked();
      refresh();
    }
  });
  sheet.addEventListener('input', ({ target }) => {
    if (target.id === 'guide-find') $('#guide-results').innerHTML = results(target.value);
    if (target.closest('#fitra-inputs')) {
      const value = id => $('#fitra-' + id).value.trim();
      const total = fitraTotal(value('people'), value('rate'), commaDecimals());
      $('#fitra-total').textContent = total === null ? T('Use a whole number of people and a positive amount.') :
        T`Total for your family: ${showAmount(total)} ${value('unit')}`;
    }
  });
  function updateTonight() {
    const at = now();
    for (const label of sheet.querySelectorAll('[data-night] strong')) {
      const tonight = at >= +label.dataset.sunset && at < +label.dataset.dawn;
      if (label.hidden === tonight) label.hidden = !tonight;
    }
  }
  return { actions, row, nextPrayer, updateTonight };
}
