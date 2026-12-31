<p align="center"><img src="public/icons/icon-192.png" width="96" alt=""></p>
<h1 align="center">Ramadan: Sehri, Iftar &amp; Quran</h1>
<p align="center">Everything for Ramadan in one free app, for any city in the world.<br>No account needed. Works without internet.</p>
<p align="center">
  <a href="https://app.getramadan.info"><b>Open the app</b></a> ·
  <a href="https://getramadan.info"><b>Website</b></a> ·
  <a href="https://github.com/connectfazla/ramadan-companion/releases/latest/download/ramadan-companion.apk"><b>Download for Android</b></a> ·
  <a href="docs/android.md">Android help</a>
</p>

![The app on six phones: Today, timetable, tracker, Quran, share card and the Ramadan guide](docs/screens/app.png)

15 second video: [English](https://github.com/connectfazla/ramadan-companion/releases/download/v1.2.1/ramadan-2027-en-9x16.mp4) · [বাংলা](https://github.com/connectfazla/ramadan-companion/releases/download/v1.2.1/ramadan-2027-bn-9x16.mp4)

## What it does

| | |
|---|---|
| **Sehri and iftar** | Countdown for your city, all five prayers, and a timetable for the whole month that you can print or share |
| **Alarms** | A warning before sehri ends and before iftar, plus gentle dua and prayer reminders |
| **Quran** | All 114 surahs with meanings, two Arabic styles, bookmarks, a short tafsir under each verse (Bangla, Arabic, Indonesian, Turkish) and verse by verse recitation |
| **Duas** | Large Arabic with vowel marks, the meaning and the source of each dua |
| **Trackers** | Fasts, prayers, Quran reading, make-up fasts and the six fasts of Shawwal |
| **Ramadan guide** | Last ten nights, Eid prayer, a fitra calculator and 21 questions about what breaks a fast |
| **Tools** | Qibla, tasbih, zakat calculator and picture cards to share |

**Languages:** English, বাংলা, اردو, العربية, Bahasa Indonesia, Türkçe

**Bangladesh:** all 64 districts have their own times, fitted to the Islamic Foundation tables for Ramadan 1448. A test checks 3,836 official times. 3,820 match exactly and 16 are one minute off on the careful side.

## Get it on your phone

**Android app.** [Download the app](https://github.com/connectfazla/ramadan-companion/releases/latest/download/ramadan-companion.apk) and open the file. Older versions are in [Releases](https://github.com/connectfazla/ramadan-companion/releases). The alarms run on the phone itself, so they need no internet. There is a home screen widget too. [Step by step help](docs/android.md)

**iPhone.** Open [this link](https://app.getramadan.info/?install) in Safari. It plays each tap for your version of iOS.

**Any other device.** Open the same link in a browser. After the first visit it works offline.

> [!NOTE]
> The live link above has no reminder server behind it. On iPhone and in browsers, use the calendar alarms in the app. The Android app has its own alarms.

## Please check with your mosque

Prayer times are calculated and the moon decides the first and last day. You can shift sehri, iftar and the first day in Settings to match your mosque.

The duas, the guide and the translations were prepared carefully from named sources, but **a scholar has not reviewed them yet**. If you can help, start with these files: [duas](docs/dua-review.md), [guide](docs/guide-review.md), [tools](docs/tools-review.md), [Bangla](docs/bn-review.md) and [the other languages](docs/languages.md).

## Run it yourself

You need Node 22.13 or newer.

```sh
npm install
npm start      # http://localhost:3000
npm test
```

The app is plain HTML, CSS and JavaScript in `public/`. There is no build step.

| Folder | What is in it |
|---|---|
| `public/` | The whole app. Any static host can serve it |
| `site/` | The website about the app. Edit `site/build.mjs`, then run `node site/build.mjs` |
| `server/` | A small Node server that also sends web notifications |
| `android/` | The Android app, built by GitHub Actions |
| `test/` | Tests for times, trackers, translations, reminders and the Quran text |
| `supabase/` | The table and privacy rules for optional accounts |
| `docs/` | Sources, review notes, hosting and store guides |

### Accounts

Sign-in is optional and uses Supabase Auth with Google. To run your own copy, make a Supabase project, run [supabase/saves.sql](supabase/saves.sql), and put your project address and publishable key at the top of `public/js/account.js`. Then follow [docs/accounts.md](docs/accounts.md). The button stays hidden until Google sign-in is on.

### Web notifications

Browser notifications need HTTPS and a server that never sleeps, because the server sends each reminder at the right minute. See [docs/hosting.md](docs/hosting.md). Keep the data folder between restarts. If the keys in it are lost, everyone has to turn notifications on again.

| Setting | What it does |
|---|---|
| `PORT` | Port, 3000 by default |
| `DATA_DIR` | Folder for keys and reminders, `./.data` by default |
| `CONTACT_URL` | Your `https:` or `mailto:` contact, required by push services |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Optional. Made automatically if missing |
| `TRUST_PROXY` | Set to 1 behind one reverse proxy, so rate limits see real visitors |
| `RATE_LIMIT` | Requests per minute per visitor, 300 by default |

### Android builds

Every push builds a test APK in the cloud and opens it on an Android emulator. Pushing a tag like `v1.0.0` publishes a signed APK in Releases. Details are in [docs/android.md](docs/android.md), and store steps are in [docs/play-store.md](docs/play-store.md).

## Privacy

Your city and trackers stay on your phone. If you choose to sign in with Google, a copy of your trackers, bookmark, saved duas and goal is kept in your account on Supabase, and you can delete it in Settings. Your city is never part of it. The Android app has no analytics. The websites count visits with Vercel Web Analytics, Google Analytics (through Google Tag Manager) and PostHog. Google and PostHog also count taps on the install and open buttons on getramadan.info. Only Google sets cookies, and not in the EEA, the UK or Switzerland. Its ad features are off, and none of them learns which part of the app you open. If you turn on notifications on the website, the server keeps your browser's push address and a list of times with short messages, and those times can hint at your region. The Android app sends nothing to that server. When you listen to the Quran, the audio host sees your internet address. The same is true when you open Tafsir Ahsanul Bayan. Full text: [privacy policy](public/privacy.html) and [terms of use](public/terms.html).

There is one small ad spot, meant only for a Google Play version. It is off, and it never appears near the Quran, duas or trackers.

## Help out

Ideas, corrections and translations are welcome. [Open an issue](https://github.com/connectfazla/ramadan-companion/issues) or send a pull request. For anything private, write to hello@ortha.studio.

- **Wrong time for your city?** Send the city, the date and a link to the official timetable.
- **A mistake in a dua or translation?** Send the right wording with its source.
- **A new language?** Copy `public/js/lang/tr.js`, translate the values and add it to `LANGUAGES` in `public/js/i18n.js`. The tests list anything missing.
- When files in `public/` change, raise `CACHE` in `public/sw.js` so phones get the new version.

## Credits

- **Prayer times:** adhan-js (MIT). Cities from GeoNames (CC BY 4.0). Bangladesh sehri and iftar fitted to the Islamic Foundation Bangladesh tables.
- **Arabic Quran text:** Tanzil Project, Uthmani 1.1, unchanged. IndoPak text by DigitalKhatt (CC BY 4.0). See [sources](docs/quran-text-source.md).
- **Pronunciation guide:** quran-json (CC BY-SA 4.0). It is made by computer and still needs review.
- **Quran meanings:** M. Pickthall (1930) in English. Bangla, Urdu, Indonesian and Turkish from QuranEnc.com, unchanged.
- **Tafsir:** Al-Mukhtasar from QuranEnc.com, unchanged, in Bangla, Arabic, Indonesian and Turkish. Ahsanul Bayan in Bangla is shown live from Quran Foundation. See [sources](docs/tafsir-source.md).
- **Recitations:** Mohamed Siddiq al-Minshawi and Mishary Rashid Alafasy, streamed from Quran Foundation.
- **Fonts:** Plus Jakarta Sans, Baloo Da 2, Scheherazade New and DigitalKhatt IndoPak (SIL Open Font License).
- **Android:** Capacitor (MIT).

Editions, versions and full licence texts are on the [credits page](public/notices.html).

The code is free to use under the [MIT License](LICENSE). Texts, fonts and recitations keep their own terms. The iPhone pictures on the website (`site/img/*-front`, `*-hand`, `*-tilt` and `*-trio`) use mockups from [ls.graphics](https://www.ls.graphics) and are not covered by the MIT License.
