// Writes index.html (English) and bn/index.html (Bangla) from one template. Run: node site/build.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
const here = new URL('.', import.meta.url), HOME = 'https://getramadan.info/', APP = 'https://app.getramadan.info/', CODE = 'https://github.com/connectfazla/ramadan-companion', APK = CODE + '/releases/latest/download/ramadan-companion.apk';
const T = {
  en: {
    title: 'Ramadan 2027 app: sehri and iftar time, alarms, Quran', desc: 'A free, open source Ramadan app. Sehri and iftar time for your city, alarms, prayer times, the Quran, duas and fasting trackers. No account needed.',
    name: 'Ramadan companion', other: 'বাংলা', code: 'Source code', skip: 'Skip to content', menu: 'Menu', links: [['quran', 'Quran'], ['alarms', 'Alarms'], ['timetable', 'Timetable'], ['questions', 'Questions']], open: 'Open the app',
    h1: 'Iftar time for your city, in a free app', lead: 'Set a sehri alarm, follow prayer times, read the Quran and keep track of your fasts. You don’t need an account, and anyone can see the code.',
    apk: 'Install the Android app', web: 'Use it in your browser', ios: 'Add it to your iPhone', note: ['For Android 8 or newer. Open the downloaded file, and allow the install if your phone asks.', 'On an iPhone, open it in Safari and add it to your Home Screen.'], live: 'Try the app here',
    qH: 'After iftar, the Quran is waiting where you left it', q: ['The whole Quran in Arabic, with a translation you can turn on and audio for every verse. The app remembers your last verse. Tap a verse for a short tafsir in Bangla, Arabic, Indonesian or Turkish.', 'Duas come with Arabic, pronunciation, meaning and the book they are from.'],
    aH: 'Wake up for sehri, and be ready for iftar', a: ['Choose how early it should ring before sehri ends. You can get another alarm a few minutes before iftar, and one at iftar time.', 'In the Android app, the alarms stay on your phone and ring without internet. Battery settings can still delay them, so test yours before Ramadan. On an iPhone, save them to your calendar and it will remind you.'],
    dH: 'Plan the month, then mark each day', d: ['See sehri and iftar for every day of Ramadan. If your mosque uses a different time, move it by a few minutes.', 'Mark your fasts, prayers and Quran pages. These records stay on your phone unless you save a backup or sign in with Google to keep a copy.'],
    cH: 'Send the times to your family', c: 'Make a card with your city’s times, a dua or a greeting, then share it or print the whole month.',
    oH: 'Free, and open to everyone', o: 'This app was made as an act of goodwill. The code has an open licence, so anyone can check how it works, fix a mistake, add a language or build their own version.',
    facts: [['Price', 'Free, with nothing locked behind a payment'], ['Ads', 'None appear by themselves. The Android app may offer one you can choose to watch.'], ['Account', 'Not needed. You can sign in to keep your records when you change phones.'], ['Languages', 'English, Bangla, Urdu, Arabic, Indonesian and Turkish'], ['Licence', 'MIT for the code. The Quran text, translations and fonts keep their own licences.']],
    see: 'See the code on GitHub', help: 'Report a mistake',
    fH: 'Good to know', faq: [['Are the times the same as my mosque’s?', 'They may differ by a few minutes. The app calculates times from your city’s position and lets you choose the method. Check them with your mosque and adjust them if needed.'], ['When does Ramadan 2027 start?', 'Around 8 February 2027, depending on the moon and your country. You can change the first day in the app.'], ['Does it work without internet?', 'Yes, for times, trackers, duas and the Quran text once the app is installed. Quran audio needs a connection.'], ['Why does Android warn me when I install it?', 'Android shows a warning for any app that comes from outside Google Play. The file is built in public on GitHub, where you can see every step.'], ['Has a scholar checked it?', 'Not yet. Duas and rulings show their sources, and we would welcome a review. For a personal question, ask a scholar you trust.']],
    eH: 'Ready before the first sehri', scan: 'Scan to open this page on your phone', priv: 'Privacy', shot: { today: 'Today screen with the time left until iftar in London', hand: 'A hand holding an iPhone that shows Al-Fatiha in Arabic with its meaning', tilt: 'An iPhone showing the time left until sehri ends in London', trio: 'Three iPhones with the fasting tracker, the Ramadan timetable for London and the iftar dua' }, cards: ['A Ramadan Mubarak card', 'A card with the month’s timetable', 'A card with the iftar dua'],
  },
  bn: {
    title: 'রমজান ২০২৭: সেহরি ও ইফতারের সময়, অ্যালার্ম, কুরআন', desc: 'বিনামূল্যের ওপেন সোর্স রমজান অ্যাপ। আপনার শহরের সেহরি ও ইফতারের সময়, অ্যালার্ম, নামাজের সময়, কুরআন, দোয়া ও রোজার হিসাব। অ্যাকাউন্ট লাগে না।',
    name: 'রমজান সঙ্গী', other: 'English', code: 'সোর্স কোড', skip: 'মূল লেখায় যান', menu: 'মেনু', links: [['quran', 'কুরআন'], ['alarms', 'অ্যালার্ম'], ['timetable', 'সময়সূচি'], ['questions', 'প্রশ্ন']], open: 'অ্যাপ খুলুন',
    h1: 'আপনার শহরের ইফতারের সময়, বিনামূল্যের অ্যাপে', lead: 'সেহরির অ্যালার্ম দিন, নামাজের সময় দেখুন, কুরআন পড়ুন আর রোজার হিসাব রাখুন। অ্যাকাউন্ট লাগে না, আর কোড সবার জন্য খোলা।',
    apk: 'অ্যান্ড্রয়েড অ্যাপ ইনস্টল করুন', web: 'ব্রাউজারে ব্যবহার করুন', ios: 'আইফোনে যোগ করুন', note: ['অ্যান্ড্রয়েড ৮ বা তার নতুন ফোনে চলে। ডাউনলোড হলে ফাইলটি খুলুন, ফোন অনুমতি চাইলে অনুমতি দিন।', 'আইফোনে সাফারিতে খুলে হোম স্ক্রিনে যোগ করুন।'], live: 'এখানেই অ্যাপটি চালিয়ে দেখুন',
    qH: 'ইফতারের পর যেখানে থেমেছিলেন, সেখান থেকেই কুরআন পড়ুন', q: ['পুরো কুরআন আরবিতে আছে। চাইলে অনুবাদ দেখা যায়, আর প্রতিটি আয়াত শোনা যায়। শেষ কোন আয়াত পড়েছেন, অ্যাপ তা মনে রাখে। আয়াতে চাপ দিলে সংক্ষিপ্ত তাফসির পাবেন।', 'দোয়ার সঙ্গে আছে আরবি, উচ্চারণ, অর্থ ও কোন কিতাব থেকে নেওয়া।'],
    aH: 'সেহরিতে সময়মতো উঠুন, ইফতারের জন্য তৈরি থাকুন', a: ['সেহরি শেষ হওয়ার কত আগে বাজবে, আপনিই ঠিক করুন। ইফতারের কয়েক মিনিট আগে আর ইফতারের সময়ও অ্যালার্ম দেওয়া যায়।', 'অ্যান্ড্রয়েড অ্যাপে অ্যালার্ম ফোনেই থাকে, তাই ইন্টারনেট ছাড়াই বাজে। তবে ব্যাটারি সেটিংসের কারণে দেরি হতে পারে, তাই রমজানের আগেই একবার পরীক্ষা করে নিন। আইফোনে অ্যালার্মগুলো ক্যালেন্ডারে রাখুন, ক্যালেন্ডারই মনে করিয়ে দেবে।'],
    dH: 'পুরো মাস দেখে নিন, প্রতিদিনের হিসাব রাখুন', d: ['রমজানের প্রতিদিনের সেহরি ও ইফতারের সময় দেখুন। আপনার মসজিদের সময় আলাদা হলে কয়েক মিনিট কমবেশি করে নিন।', 'রোজা, নামাজ ও কুরআন পড়ার হিসাব রাখুন। ব্যাকআপ না নিলে এই হিসাব শুধু আপনার ফোনেই থাকে।'],
    cH: 'পরিবারকে সময়সূচি পাঠান', c: 'আপনার শহরের সময়, দোয়া বা শুভেচ্ছা দিয়ে কার্ড বানিয়ে পাঠান। পুরো মাসের সময়সূচি প্রিন্টও করা যায়।',
    oH: 'বিনামূল্যে, সবার জন্য খোলা', o: 'মানুষের উপকারের জন্য এই অ্যাপ বানানো হয়েছে। কোডের লাইসেন্স উন্মুক্ত। তাই যে কেউ দেখতে পারেন এটি কীভাবে কাজ করে, ভুল ঠিক করতে পারেন, নতুন ভাষা যোগ করতে পারেন বা নিজের মতো বানিয়ে নিতে পারেন।',
    facts: [['দাম', 'বিনামূল্যে, কোনো কিছুর জন্য টাকা লাগে না'], ['বিজ্ঞাপন', 'নিজে থেকে কোনো বিজ্ঞাপন আসে না। অ্যান্ড্রয়েড অ্যাপে একটি বিজ্ঞাপন দেখার সুযোগ থাকতে পারে, দেখবেন কি না আপনার ইচ্ছা।'], ['অ্যাকাউন্ট', 'লাগে না। ফোন বদলালেও হিসাব রাখতে চাইলে সাইন ইন করতে পারেন।'], ['ভাষা', 'বাংলা, ইংরেজি, উর্দু, আরবি, ইন্দোনেশীয় ও তুর্কি'], ['লাইসেন্স', 'কোডের জন্য MIT। কুরআনের লেখা, অনুবাদ ও ফন্টের নিজস্ব লাইসেন্স আছে।']],
    see: 'গিটহাবে কোড দেখুন', help: 'ভুল জানান',
    fH: 'জেনে রাখুন', faq: [['সময় কি আমার মসজিদের সঙ্গে মিলবে?', 'কয়েক মিনিট কমবেশি হতে পারে। অ্যাপ আপনার শহরের অবস্থান থেকে সময় হিসাব করে, আর হিসাবের নিয়ম আপনি বেছে নিতে পারেন। মসজিদের সময়ের সঙ্গে মিলিয়ে নিন, দরকার হলে বদলে নিন।'], ['২০২৭ সালের রমজান কবে শুরু?', 'চাঁদ দেখা ও দেশভেদে ৮ ফেব্রুয়ারি ২০২৭-এর কাছাকাছি। বাংলাদেশে ৯ ফেব্রুয়ারি হতে পারে। অ্যাপে প্রথম দিন বদলানো যায়।'], ['ইন্টারনেট ছাড়া কি চলে?', 'হ্যাঁ। অ্যাপ ইনস্টল করা থাকলে সময়, হিসাব, দোয়া ও কুরআনের লেখা ইন্টারনেট ছাড়াই দেখা যায়। কুরআনের অডিও শুনতে ইন্টারনেট লাগে।'], ['ইনস্টল করার সময় অ্যান্ড্রয়েড সতর্ক করে কেন?', 'গুগল প্লের বাইরের যেকোনো অ্যাপে অ্যান্ড্রয়েড সতর্ক করে। এই ফাইলটি গিটহাবে সবার সামনে তৈরি হয়, প্রতিটি ধাপ দেখা যায়।'], ['কোনো আলেম কি যাচাই করেছেন?', 'এখনো না। দোয়া ও মাসআলার সঙ্গে সূত্র দেওয়া আছে। কোনো আলেম যাচাই করে দিলে আমরা খুশি হব। ব্যক্তিগত প্রশ্ন থাকলে বিশ্বস্ত আলেমকে জিজ্ঞেস করুন।']],
    eH: 'প্রথম সেহরির আগেই তৈরি থাকুন', scan: 'ফোনে এই পাতা খুলতে স্ক্যান করুন', priv: 'গোপনীয়তা', shot: { today: 'ঢাকায় ইফতার হতে কত সময় বাকি', hand: 'হাতে ধরা আইফোনে সূরা ফাতিহা ও অর্থ', tilt: 'আইফোনে ঢাকায় সেহরি শেষ হতে কত সময় বাকি', trio: 'তিনটি আইফোনে রোজার হিসাব, ঢাকার রমজানের সময়সূচি ও ইফতারের দোয়া' }, cards: ['রমজান মোবারক কার্ড', 'পুরো মাসের সময়সূচির কার্ড', 'ইফতারের দোয়ার কার্ড'],
  },
};
const D = 'M0 90V70h40V52h8V34l4-8 4 8v18h8v18h60c0-24 22-32 32-46 10 14 32 22 32 46h26c0-14 10-18 16-28 6 10 16 14 16 28h30V52h8V34l4-8 4 8v18h8v18h90v20z';
const skyline = c => `<svg class="line ${c}" viewBox="0 0 1560 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${[0, 1, 2, 3].map(i => `<path transform="translate(${i * 390} 0)" d="${D}"/>`).join('')}</svg>`;
const page = l => {
  const t = T[l], up = l === 'bn' ? '../' : '', self = HOME + (l === 'bn' ? 'bn/' : ''), img = k => `${up}img/${l}-${k}.webp`;
  const shot = (k, w, h) => `<img class="${k}" src="${img(k)}" width="${w}" height="${h}" loading="lazy" alt="${t.shot[k]}">`;
  const phone = `<figure class="phone"><img src="${img('front')}" width="900" height="1856" alt="${t.shot.today}" fetchpriority="high"></figure>`;
  const go = `<p class="go"><a class="btn" href="${APK}">${t.apk}</a><a class="btn ghost" href="${APP}?lang=${l}&amp;install" data-ios="${t.ios}">${t.web}</a></p>`;
  const note = `<p class="note"><span data-for="android">${t.note[0]}</span> <span data-for="iphone">${t.note[1]}</span></p>`;
  const text = (h, p) => `<h2>${h}</h2>${p.map(x => `<p>${x}</p>`).join('')}`;
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t.title}</title><meta name="description" content="${t.desc}">
<link rel="canonical" href="${self}"><link rel="alternate" hreflang="en" href="${HOME}"><link rel="alternate" hreflang="bn" href="${HOME}bn/"><link rel="alternate" hreflang="x-default" href="${HOME}">
<meta name="theme-color" content="#3a1531"><meta property="og:type" content="website"><meta property="og:title" content="${t.title}"><meta property="og:description" content="${t.desc}"><meta property="og:url" content="${self}"><meta property="og:image" content="${HOME}img/share.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${up}img/icon-192.png"><link rel="apple-touch-icon" href="${up}img/icon-180.png">
<link rel="preload" href="${up}fonts/${l === 'bn' ? 'baloo' : 'jakarta'}.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${up}style.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'MobileApplication', name: t.name, operatingSystem: 'Android, Web', applicationCategory: 'LifestyleApplication', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, url: self, license: 'https://opensource.org/license/mit', inLanguage: ['en', 'bn', 'ur', 'ar', 'id', 'tr'] })}</script>
</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
<header><div class="wrap"><a class="brand" href="${self.replace(HOME, '/')}"><img src="${up}img/icon-192.png" width="40" height="40" alt="">${t.name}</a>
<nav id="menu" popover aria-label="${t.menu}">${t.links.map(([id, name]) => `<a href="#${id}">${name}</a>`).join('')}<a class="btn" href="${APP}?lang=${l}">${t.open}</a></nav>
<a class="lang" href="${l === 'bn' ? '/' : '/bn/'}" lang="${l === 'bn' ? 'en' : 'bn'}">${t.other}</a><button class="menu" type="button" popovertarget="menu" aria-label="${t.menu}"><i></i></button></div></header>
<main id="main">
<section class="dusk"><i class="sun" aria-hidden="true"></i>${skyline('far')}
<div class="wrap hero"><div><h1>${t.h1}</h1><p class="lead">${t.lead}</p>${go}${note}</div>
<div class="try">${phone}<button class="btn small" type="button" hidden data-try="${APP}?lang=${l}">${t.live}</button></div></div></section>
<section class="night"><div class="wrap two" id="quran">${shot('hand', 1100, 1995)}<div>${text(t.qH, t.q)}</div></div></section>
<section class="predawn"><div class="wrap two flip" id="alarms"><div>${text(t.aH, t.a)}</div>${shot('tilt', 760, 1778)}</div>${skyline('near')}</section>
<section class="day"><div class="wrap" id="timetable"><div class="cols">${text(t.dH, t.d).replace('</h2>', '</h2><div>')}</div></div>${shot('trio', 2000, 1699)}</div>
<div class="wrap send"><div><h2>${t.cH}</h2><p>${t.c}</p></div><div class="cards">${['sunset', 'light', 'dark'].map((k, i) => `<img src="${img('card-' + k)}" width="640" height="640" loading="lazy" alt="${t.cards[i]}">`).join('')}</div></div></section>
<section class="open"><div class="wrap two top"><div><h2>${t.oH}</h2><p>${t.o}</p><p class="go"><a class="btn dark" href="${CODE}">${t.see}</a><a class="text" href="${CODE}/issues">${t.help}</a></p></div><dl>${t.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></section>
<section class="day faq"><div class="wrap two top" id="questions"><h2>${t.fH}</h2><div>${t.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>
<section class="end"><div class="wrap"><div><h2>${t.eH}</h2>${go}${note}</div><figure class="qr"><img src="${up}img/qr.svg" width="132" height="132" loading="lazy" alt=""><figcaption>${t.scan}</figcaption></figure></div>${skyline('near')}</section>
</main>
<footer><div class="wrap"><span>${t.name}</span><a href="${APP}privacy.html">${t.priv}</a><a href="${CODE}">${t.code}</a><a href="${CODE}/issues">${t.help}</a><a href="mailto:hello@ortha.studio">hello@ortha.studio</a></div></footer>
<script>const m=document.getElementById('menu');m.onclick=e=>{if(e.target.closest('a')&&m.matches(':popover-open'))m.hidePopover()}
for(const b of document.querySelectorAll('[data-try]'))if(matchMedia('(min-width:900px) and (pointer:fine)').matches){b.hidden=false;b.onclick=()=>{const f=document.createElement('iframe'),p=b.previousElementSibling;f.src=b.dataset.try;f.title=b.textContent;f.onload=()=>{p.classList.add('on');f.focus()};p.append(f);b.remove()}}
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent);if(ios||/Android/.test(navigator.userAgent))for(const n of document.querySelectorAll(ios?'[data-for=android]':'[data-for=iphone]'))n.remove();
if(ios)for(const a of document.querySelectorAll('[data-ios]')){a.textContent=a.dataset.ios;a.classList.remove('ghost');a.previousElementSibling.remove()}</script>
<script defer src="/_vercel/insights/script.js"></script>
<script async src="https://us-assets.i.posthog.com/static/array.js" onload="posthog.init('phc_xzCjRBzqc3rs4XWYerUe2AYQhxRAg6DmuivJMjo9Z7rm',{api_host:'https://us.i.posthog.com',cookieless_mode:'always',autocapture:false,capture_pageleave:false,capture_performance:false,disable_session_recording:true,disable_surveys:true,advanced_disable_flags:true})"></script>
<script>window.dataLayer=[];function gtag(){dataLayer.push(arguments)}const noAds={ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};gtag('consent','default',{...noAds,analytics_storage:'denied',region:'AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH'.split(' ')});gtag('consent','default',{...noAds,analytics_storage:'granted'});dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const event=a.href.endsWith('.apk')?'install_android':a.dataset.ios?(ios?'add_to_iphone':'use_in_browser'):a.href.startsWith('https://app.getramadan.info/?')?'open_app':'';if(event){dataLayer.push({event});window.posthog?.capture?.(event)}})</script>
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WWHVMH8Q"></script>
</body>
</html>
`;
};
mkdirSync(new URL('bn/', here), { recursive: true });
writeFileSync(new URL('index.html', here), page('en')); writeFileSync(new URL('bn/index.html', here), page('bn'));
writeFileSync(new URL('robots.txt', here), `User-agent: *\nAllow: /\nSitemap: ${HOME}sitemap.xml\n`);
writeFileSync(new URL('sitemap.xml', here), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${HOME}</loc></url><url><loc>${HOME}bn/</loc></url></urlset>\n`);
