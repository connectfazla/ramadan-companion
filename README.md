# Ramadan companion

Everything for Ramadan in one place, for any city. Free, open source, no account.

- Sahari and iftar countdown, prayer times and a 30-day timetable
- Alarms and gentle dua reminders, plus calendar alarms that work without internet
- Fasting, salat and Quran trackers that stay on the phone
- The full Quran with meaning, in Madinah or IndoPak style
- Duas with sources, Qibla, tasbih and a zakat calculator

## Run it
Needs Node 22.13 or newer.

    npm install
    npm start        # http://localhost:3000
    npm test

## Put it online
Notifications need HTTPS and a server that is always running, because the server sends each reminder at the right minute.
Keep the data folder between restarts. If the keys in it are lost, everyone has to turn notifications on again.

| Setting | What it does |
|---|---|
| `PORT` | Port, 3000 by default |
| `DATA_DIR` | Folder for keys and reminders, `./.data` by default |
| `CONTACT_URL` | Your `https:` or `mailto:` contact, required by push services |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Optional. Made automatically if missing |
| `TRUST_PROXY` | Set to 1 behind one reverse proxy, so rate limits see real visitors |
| `RATE_LIMIT` | Requests per minute per visitor, 300 by default |

## Privacy
Trackers and the chosen city stay on the phone. If someone turns on notifications, the server stores their browser's push address and a list of times with short messages. Those times could hint at a region.

## Google Play and ads
See `docs/play-store.md`. One small ad spot exists for the Play Store version only. It is off until both ids in `public/js/tools.js` are filled in. It sits at the bottom of Today and Timetable, and never on the Quran, Duas or Tracker tabs or in a pop-up.

## Hosting
See `docs/hosting.md`.

## Before launch
- A scholar must review `docs/dua-review.md`, `docs/tools-review.md` and the content they describe.
- Check times against official timetables. Country defaults are in `public/js/times.js`.
- Update the first day of Ramadan there once it is announced.
- When files change, raise `CACHE` in `public/sw.js`.

## Credits
Prayer times: adhan-js (MIT). Cities: GeoNames (CC BY 4.0). Bangladesh sahari and iftar: fitted to the Islamic Foundation Bangladesh district tables for Ramadan 1448. Arabic Quran text: Quran.com. Meanings of surahs: M. Pickthall (1930). Bangla meanings: Rowwad Translation Center, QuranEnc.com, version 1.1.4. IndoPak Quran text: DigitalKhatt via QUL (CC BY 4.0).
Fonts: Atkinson Hyperlegible Next, Scheherazade New and DigitalKhatt IndoPak (SIL Open Font License).
