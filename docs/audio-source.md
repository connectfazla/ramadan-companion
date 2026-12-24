# Recitation source and review

Checked 24 December 2026. The player streams from Quran Foundation after the listener presses play. It needs no account, API key or app server. Mohamed Siddiq al-Minshawi (Murattal) is the default. The second voice is Mishary Rashid Alafasy. The app saves only the choice of reciter in its existing settings.

## Permission

The [Quran Foundation Developer Terms](https://api-docs.quran.foundation/legal/developer-terms/) were last updated 20 November 2026. The licence is revocable and subject to the full terms.

* [Section 2.2](https://api-docs.quran.foundation/legal/developer-terms/#22-qf-content-license) says “A Developer may charge for an Application, offer subscriptions or in-app purchases, display advertising, accept donations, or use a freemium model” provided the content is part of the end user experience, is not sold, sublicensed or redistributed, and the application complies with the terms. The Play Store ad belongs on Today and Timetable only.
* [Section 3.1](https://api-docs.quran.foundation/legal/developer-terms/#storage-and-offline-copies) says “Recordings streamed or downloaded directly from Quran Foundation audio hosts, including quranicaudio.com, download.quranicaudio.com, verses.quran.com, verses.quran.foundation, and audio.qurancdn.com, are Quran Foundation Content under these Terms whether or not they are obtained through the APIs.” It adds “Credit Quran Foundation and the reciter, keep downloaded files no longer than 1 week unless they meet the offline download conditions above, and do not rehost them.” The [direct streaming FAQ](https://api-docs.quran.foundation/docs/tutorials/faq/#can-i-stream-recitations-directly-from-quranicaudio-or-your-audio-cdn) confirms this use.
* Credit is in the app’s Credits page. The privacy page names the audio host. No recordings or API responses are in the source tree, exported or served by the app. The player keeps one upcoming verse in memory, aborts outstanding work on close and releases temporary URLs. The service worker ignores external requests.
* The host returned audio over HTTPS with `Access-Control-Allow-Origin: *`. The [offline listening conditions](https://api-docs.quran.foundation/docs/tutorials/faq/#can-my-app-let-users-download-recitations-for-offline-listening) require keeping available recitation records current via Content Sync, including removals and changed URLs. Both reciters are in the recitations list. The app has no authenticated sync client and cannot guarantee timely deletion on an idle device. No Cache API download is offered.
* Before publishing, check the app’s public Terms of Use and privacy policy against [section 3.2](https://api-docs.quran.foundation/legal/developer-terms/#32-security--privacy) and the [privacy requirements](https://api-docs.quran.foundation/legal/developer-privacy/). The existing bundled Quran text has separate provenance and needs its own rights review. This check covers streaming only.

## Recording and verse checks

The [recitations list](https://api.quran.com/api/v4/resources/recitations) identifies [Minshawi, 9](https://api.quran.com/api/v4/recitations/9/by_chapter/112) and [Alafasy, 7](https://api.quran.com/api/v4/recitations/7/by_chapter/112). Files use three digits each for surah and verse. Both Arabic styles share those numbers. Opening rules follow the [chapter list](https://api.quran.com/api/v4/chapters), where only 1 and 9 have `bismillah_pre` false. This is a playback convention for these recordings.

At the start of other surahs, play 1:1 once before verse 1. Repeating the verse skips the introduction. Starting in the middle skips it too. The source’s word times start near zero for the first word of verse 1 in these samples.

| Check | Minshawi | Alafasy |
|---|---|---|
| 1:1 | [timings](https://api.quran.com/api/v4/recitations/9/by_ayah/1:1?fields=segments) · [audio](https://verses.quran.foundation/Minshawi/Murattal/mp3/001001.mp3) | [timings](https://api.quran.com/api/v4/recitations/7/by_ayah/1:1?fields=segments) · [audio](https://verses.quran.foundation/Alafasy/mp3/001001.mp3) |
| 2:1 | [timings](https://api.quran.com/api/v4/recitations/9/by_ayah/2:1?fields=segments) · [audio](https://verses.quran.foundation/Minshawi/Murattal/mp3/002001.mp3) | [timings](https://api.quran.com/api/v4/recitations/7/by_ayah/2:1?fields=segments) · [audio](https://verses.quran.foundation/Alafasy/mp3/002001.mp3) |
| 9:1 | [timings](https://api.quran.com/api/v4/recitations/9/by_ayah/9:1?fields=segments) · [audio](https://verses.quran.foundation/Minshawi/Murattal/mp3/009001.mp3) | [timings](https://api.quran.com/api/v4/recitations/7/by_ayah/9:1?fields=segments) · [audio](https://verses.quran.foundation/Alafasy/mp3/009001.mp3) |
| 112:1 | [timings](https://api.quran.com/api/v4/recitations/9/by_ayah/112:1?fields=segments) · [audio](https://verses.quran.foundation/Minshawi/Murattal/mp3/112001.mp3) | [timings](https://api.quran.com/api/v4/recitations/7/by_ayah/112:1?fields=segments) · [audio](https://verses.quran.foundation/Alafasy/mp3/112001.mp3) |
| 114:1 | [timings](https://api.quran.com/api/v4/recitations/9/by_ayah/114:1?fields=segments) | [timings](https://api.quran.com/api/v4/recitations/7/by_ayah/114:1?fields=segments) |

The existing duas are excerpts from [2:201](https://api.quran.com/api/v4/verses/by_key/2:201?fields=text_uthmani), [7:23](https://api.quran.com/api/v4/verses/by_key/7:23?fields=text_uthmani) and [20:114](https://api.quran.com/api/v4/verses/by_key/20:114?fields=text_uthmani). The player explains that it plays the whole verse. It stops there, as it does for [Ayat al-Kursi](https://api.quran.com/api/v4/verses/by_key/2:255?fields=text_uthmani). No new scripture, hadith text or rulings were added. Both voices returned audio for all four references. Individual recordings across the entire Quran have not been audited.

## Other sources checked

[AlQuran Cloud](https://alquran.cloud/terms-and-conditions) allows personal and educational use but mentions possible removal in commercial products. [QUL’s Minshawi entry](https://qul.tarteel.ai/resources/recitation/muhammad-siddiq-al-minshawi-murattal-ayah-by-ayah?tab=licence) marks its licence reading unverified. [QuranEnc](https://quranenc.com/en/home#terms) describes republication of translations. For this app the Foundation’s own developer terms and specific streaming FAQ give the clearest permission.

[Hisn Muslim](https://www.hisnmuslim.com/) provides a [developer index](https://www.hisnmuslim.com/api/husn.json). I could not verify permission to reuse matching human recordings of the app’s hadith duas there or on [Islamestic](https://www.islamestic.com/dua/). The app offers no audio for those entries and uses no synthetic voice.
