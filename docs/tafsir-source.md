# Tafsir sources

Tap a verse in the Quran reader to open its tafsir. English and Urdu have none yet, because the publisher below has no Al-Mukhtasar in those languages.

## Al-Mukhtasar (in the app)

A short tafsir for every verse. Publisher: Encyclopedia of the Noble Quran, [QuranEnc.com](https://quranenc.com). Fetched on 24 December 2026 from `https://quranenc.com/api/v1/translation/sura/<edition>/<surah>`. The files hold the `translation` field unchanged, grouped by surah.

| File | Edition | Version | Last update |
|---|---|---|---|
| `public/data/tafsir-bn.json` | [bengali_mokhtasar](https://quranenc.com/bn/browse/bengali_mokhtasar) | 1.0.0 | 15 October 2020 |
| `public/data/tafsir-ar.json` | [arabic_mokhtasar](https://quranenc.com/ar/browse/arabic_mokhtasar) | 1.0.0 | 15 February 2017 |
| `public/data/tafsir-id.json` | [indonesian_mokhtasar](https://quranenc.com/id/browse/indonesian_mokhtasar) | 1.0.0 | 23 January 2017 |
| `public/data/tafsir-tr.json` | [turkish_mokhtasar](https://quranenc.com/tr/browse/turkish_mokhtasar) | 1.1.0 | 22 August 2021 |

The [QuranEnc terms](languages.md#quran-meanings) apply, separate from the MIT licence. Keep the credit and version under the text, do not edit the text, and keep ads away from it. Check for new versions before each release.

## Ahsanul Bayan (live only, Bangla)

By Salahuddin Yusuf. The app requests one verse from `https://api.quran.com/api/v4/tafsirs/165/by_ayah/<surah>:<verse>` when the reader asks for it. Some verses, such as 112:1, contain only the translation, and the app says so.

The [Quran Foundation developer terms](https://api-docs.quran.foundation/legal/developer-terms/) allow showing this text with credit. They do not allow a copy in a public repository or a prepackaged app. **Do not add this text to the repository or the APK.** The app does not store it.
