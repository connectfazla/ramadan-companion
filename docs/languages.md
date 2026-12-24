# Language and source review

Checked 24 December 2026. New UI copy, short title glosses, dua meanings and pronunciation aids are drafts. Have fluent readers and a scholar review them before release. No new font, audio, library or remote runtime service is used.

## How to extend the app

The four small dictionaries load after i18n.js and are cached with the app. The worker imports them for test alerts. Each feature can call `Object.assign(UR, { 'Save': 'محفوظ کریں' })` and similarly extend AR, ID, TR and BN. Keep English keys and numbered placeholders identical. Include the feature script in the test's VM and scan list. Run `node --test test/i18n.test.js` for missing keys by language, placeholders, notifications, calendar and backups. The picker uses native names so people can switch back even if they cannot read the screen.

Use the first supported phone preference. Retain the existing Bangla default for English phones with Bangla enabled or in Asia/Dhaka. Country names use the device's Intl.DisplayNames. Only common city aliases are supplied. Urdu and Arabic use right to left with local numerals. The compass and its rotations stay physical. The existing arrows point up or down. None indicates back or forward. Urdu uses system fonts with the existing Scheherazade fallback.

## Quran meanings

The following are separate from the app's MIT licence. The publisher is Encyclopedia of the Noble Quran, [QuranEnc.com](https://quranenc.com). Each file contains only its selected edition. Only the edition needed by the reader is requested and the service worker saves it after first use. Arabic uses the original text without a second text or tafsir. An unavailable translation falls back to the existing English meaning with a notice.

The [API terms](https://quranenc.com/en/home/api) say

> Contents of the translations can be downloaded and re-published, with the following terms and conditions:
>
> 1. No modification, addition, or deletion of the content.
> 2. Clearly referring to the publisher and the source (QuranEnc.com).
> 3. Mentioning the version number when re-publishing the translation.
> 4. Notifying the source (QuranEnc.com) of any note on the translation.
> 5. Updating the translation according to the latest version issued from the source (QuranEnc.com).
> 6. Inappropriate advertisements must not be included when displaying translations of the meanings of the Noble Quran.

The version checkers also require “Keeping the transcript information inside the document.” Retain the following metadata and the in-reader and notices credits when distributing the data. Keep advertising off the reader. Send notes to [QuranEnc](https://quranenc.com/en/home/contact_us). Check each catalogue before release. Update data, credits, hashes and app cache together.

### Urdu 1.1.3

[Muhammad Ibrahim Junagarhi](https://quranenc.com/ur/browse/urdu_junagarhi) · [Catalogue](https://quranenc.com/api/v1/translations/list/ur?localization=en) · [Surah API](https://quranenc.com/api/v1/translation/sura/urdu_junagarhi/1) · [XML](https://quranenc.com/downloads/xml/urdu_junagarhi_v1.1.3-xml.1.xml)

```xml
<meta>
<title>Translation of the meanings of the Noble Qur'an</title>
<language>Urdu</language>
<id>urdu_junagarhi</id>
<source>https://quranenc.com</source>
<url>https://quranenc.com/en/browse/urdu_junagarhi</url>
<updated_at>2025-08-13 14:37:29 (v1.1.3-xml.1)</updated_at>
<check_updates>https://quranenc.com/check/urdu_junagarhi/v1.1.3-xml.1</check_updates>
</meta>
```

- XML SHA-256 `8e1b20411e25cdd915d767acf6afb5c415693b20f629680a02906d6ec822ee68`
- JSON SHA-256 `305b18be78a6ea68683bb68c4781c5145be021a407437e2ccfffce9e6d7ce8ea`
- Verses with notes 4,813. Records differing from XML only in whitespace 1.

### Indonesian 1.0.1

[Indonesian Ministry of Religious Affairs](https://quranenc.com/id/browse/indonesian_affairs) · [Catalogue](https://quranenc.com/api/v1/translations/list/id?localization=en) · [Surah API](https://quranenc.com/api/v1/translation/sura/indonesian_affairs/1) · [XML](https://quranenc.com/downloads/xml/indonesian_affairs_v1.0.1-xml.1.xml)

```xml
<meta>
<title>Translation of the meanings of the Noble Qur'an</title>
<language>Indonesian</language>
<id>indonesian_affairs</id>
<source>https://quranenc.com</source>
<url>https://quranenc.com/en/browse/indonesian_affairs</url>
<updated_at>2025-06-23 10:58:32 (v1.0.1-xml.1)</updated_at>
<check_updates>https://quranenc.com/check/indonesian_affairs/v1.0.1-xml.1</check_updates>
</meta>
```

- XML SHA-256 `45d0014236443e91af1338fe7b60f9e20741c6ff5b4ee82ead960d111f91071b`
- JSON SHA-256 `bad8bde5ed50b7fb189c32e8ad1b4aee1b7b5cec71aff8b5b8bb7d2af91d3148`
- Verses with notes 825. Records differing from XML only in whitespace 0.

### Turkish 1.0.4

[Rowwad Translation Center](https://quranenc.com/tr/browse/turkish_rwwad) · [Catalogue](https://quranenc.com/api/v1/translations/list/tr?localization=en) · [Surah API](https://quranenc.com/api/v1/translation/sura/turkish_rwwad/1) · [XML](https://quranenc.com/downloads/xml/turkish_rwwad_v1.0.4-xml.1.xml)

```xml
<meta>
<title>Translation of the meanings of the Noble Qur'an</title>
<language>Turkish</language>
<id>turkish_rwwad</id>
<source>https://quranenc.com</source>
<url>https://quranenc.com/en/browse/turkish_rwwad</url>
<updated_at>2025-09-28 17:50:52 (v1.0.4-xml.1)</updated_at>
<check_updates>https://quranenc.com/check/turkish_rwwad/v1.0.4-xml.1</check_updates>
</meta>
```

- XML SHA-256 `4ed11226ca9a66e9a8f5242dd1a15e6cbb9edd3ff35d5c4e31815b6abd99ebe1`
- JSON SHA-256 `5ea5a90e1b20261313ce108855f1230801145b42c1920fa472c7e01d110ef0c7`
- Verses with notes 29. Records differing from XML only in whitespace 7.

### Verification

All three version checkers reported current editions. For each linked API route, replace the final 1 with the surah number from 1 through 114. For each result, check sura and aya against its position, then store the translation field followed only when footnotes is nonempty by two line feeds and the entire footnotes field. Use compact UTF-8 JSON with no trailing newline. All 6,236 entries per edition match the corresponding XML in order and text after whitespace comparison. The app stores the original API spacing, including repeated spaces. Urdu 2:285 has an unnumbered note and 5:8 combines two markers on one line. Both remain intact. The offline tests check exact file hashes, verse counts by surah, note markers and totals.

## Short texts

The Arabic prayers and tasbih in the app are unchanged. Urdu and Arabic use the vowelled Arabic directly. Indonesian and Turkish add reading aids based on the displayed Arabic. Arabic omits a second rendering of each dua. The other short meanings are our own wording based on the reports below and on the existing reviewed English draft. The links are references for checking wording, numbering and grades. No third-party hadith dataset or external translation files from those sites are bundled.

The QuranEnc reader links above supply the local surah names for reference. The [Arabic index](https://quranenc.com/assets_3/js/data/quran.min.js?v=1797427095) gives the names and verse counts. The [chapter index](https://api.quran.com/api/v4/chapters?language=en) confirms the English title meanings already in the app. The local titles use familiar spellings and shorter Turkish forms. Glosses are short translations of the existing labels, not tafsir.

The following links are to the published reports consulted through the Hadith API. Muslim numbers in the URL differ from the Arabic edition number. Some local editions abbreviate or omit wording. Use the Arabic report and the existing review in dua-review.md to resolve differences. The direct Sunnah.com pages were unavailable during this check. The weak iftar report retains its warning, the first is labelled Hasan and the two previously unchecked entries have no new grade.

| Item and citation | Editions checked |
|---|---|
| Iftar abudawud 2357 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-abudawud/2357.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/2357.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-abudawud/2357.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-abudawud/2357.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-abudawud/2357.json) |
| Other iftar abudawud 2358 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-abudawud/2358.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/2358.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-abudawud/2358.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-abudawud/2358.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-abudawud/2358.json) |
| Before food and forgotten opening abudawud 3767 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-abudawud/3767.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/3767.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-abudawud/3767.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-abudawud/3767.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-abudawud/3767.json) |
| Before food tirmidhi 1858 | [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-tirmidhi/1858.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-tirmidhi/1858.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-tirmidhi/1858.json) |
| After food tirmidhi 3458 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-tirmidhi/3458.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-tirmidhi/3458.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-tirmidhi/3458.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-tirmidhi/3458.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-tirmidhi/3458.json) |
| Host abudawud 3854 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-abudawud/3854.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/3854.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-abudawud/3854.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-abudawud/3854.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-abudawud/3854.json) |
| While fasting muslim 1151 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-muslim/2703.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-muslim/2703.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-muslim/2703.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-muslim/2703.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-muslim/2703.json) |
| Crescent tirmidhi 3451 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-tirmidhi/3451.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-tirmidhi/3451.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-tirmidhi/3451.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-tirmidhi/3451.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-tirmidhi/3451.json) |
| Night of Decree ibnmajah 3850 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-ibnmajah/3850.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-ibnmajah/3850.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-ibnmajah/3850.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-ibnmajah/3850.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-ibnmajah/3850.json) |
| Last ten nights bukhari 2020 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-bukhari/2020.json) |
| Witr abudawud 1430 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-abudawud/1430.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/1430.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-abudawud/1430.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-abudawud/1430.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-abudawud/1430.json) |
| Three repetitions nasai 1699 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-nasai/1699.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nasai/1699.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-nasai/1699.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-nasai/1699.json) |
| After prayer muslim 591 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-muslim/1334.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-muslim/1334.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-muslim/1334.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-muslim/1334.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-muslim/1334.json) |
| Tasbih counts muslim 596 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-muslim/1349.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-muslim/1349.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-muslim/1349.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-muslim/1349.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-muslim/1349.json) |
| Tasbih phrases muslim 2137 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-muslim/5601.json) · [ara](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-muslim/5601.json) · [urd](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/urd-muslim/5601.json) · [ind](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-muslim/5601.json) · [tur](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/tur-muslim/5601.json) |
| Zakat abudawud 1573 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-abudawud/1573.json) |
| Fatiha bukhari 756 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-bukhari/756.json) |
| Moon sighting bukhari 1909 | [eng](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-bukhari/1909.json) |

The three Quran supplications use the sense of the prayer portions of [2:201](https://quran.com/2/201), [7:23](https://quran.com/7/23) and [20:114](https://quran.com/20/114). See [7:19](https://quran.com/7/19) for Adam and his wife, [2:255](https://quran.com/2/255) for Ayat al-Kursi and [97](https://quran.com/97) for the night of decree. These short paraphrases are separate from the unchanged QuranEnc reader.

Existing reminders about exemptions and fidya reflect [2:184](https://quran.com/2/184), [2:185](https://quran.com/2/185) and [Bukhari 1951](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-bukhari/1951.json). The app keeps the existing Asr choices and advises asking a trusted scholar. The calculator's existing weights and rate are also given by [Islamic Relief Canada](https://www.islamicreliefcanada.org/what-we-do/zakat). There are differences on [jewellery](https://www.zakat.org/is-there-zakat-on-jewelry), [debt](https://www.nzf.org.uk/knowledge/what-is-nisab/) and the appropriate metal for savings. See the [Hanafi](https://seekersguidance.org/answers/hanafi-fiqh/do-we-calculate-nisab-with-gold-or-silver/) and [Shafi‘i](https://seekersguidance.org/answers/shafii-fiqh/should-the-minimum-zakatable-amount-be-measured-by-the-gold-or-silver-standards/) discussions. No prayer times, tracker rules, thresholds or rulings were changed.
