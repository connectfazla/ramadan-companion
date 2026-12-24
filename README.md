# Ramadan companion

Sahari and iftar times for any city, with trackers, duas, surahs and gentle reminders. Free, open source, no account.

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

## Before launch
- A scholar must review every dua, source, grade and meaning in `public/js/duas.js`.
- Check times against official timetables. Country defaults are in `public/js/times.js`.
- Update the first day of Ramadan there once it is announced.
- When files change, raise `CACHE` in `public/sw.js`.

## Credits
Prayer times: adhan-js (MIT). Cities: GeoNames (CC BY 4.0). Arabic Quran text: Quran.com. Meanings of surahs: M. Pickthall (1930).
Fonts: Atkinson Hyperlegible Next and Scheherazade New (SIL Open Font License).
