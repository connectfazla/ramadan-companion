# Quran text and permissions

Checked 24 December 2026. The full reader and short readings now use the same text sources. The MIT licence covers the app code. Keep each content licence and credit with its own material. See the [public credits](../public/notices.html).

## Madinah Arabic

The [Tanzil download page](https://tanzil.net/download/) and [text types](https://tanzil.net/docs/Quran_Text_Types) identify the Uthmani edition. I used [this numbered UTF-8 download](https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&rub=true&alef=true&tatweel=true&quranType=uthmani&outType=txt-2&agree=true), Uthmani 1.1, with marks, sajdah, rub, superscript alef and tatweel enabled. Its SHA-256 is `7f30c647331a61100ebf24a80507dc0fcdd9f2df97f1312b5b2dfcb982a7f326`.

[Tanzil Project](https://tanzil.net/), copyright © 2007 to 2026. The [text licence](https://tanzil.net/docs/Text_License) and the download identify [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). Follow the specific copying terms in the download.

> Permission is granted to copy and distribute verbatim copies of this text, but CHANGING IT IS NOT ALLOWED.

> This Quran text can be used in any website or application, provided that its source (Tanzil Project) is clearly indicated, and a link is made to tanzil.net to enable users to keep track of changes.

> This copyright notice shall be included in all verbatim copies of the text, and shall be reproduced appropriately in all files derived from or containing substantial portion of this text.

The reader links to Tanzil for updates. In [quran.json](../public/data/quran.json) the outer array still has 114 surahs and each verse is still an array of Arabic, Latin guide and English meaning. The only extra field is `copyright` on the first surah. It holds the full original footer in the same file, including whitespace. JSON has no comments. The [short readings](../public/js/quran.js) also carry the notice in a comment. Its line endings omit trailing spaces.

To reproduce the Arabic, split each numbered line on the two pipes. Check the chapter and verse numbers and copy the entire third field without trimming, normalizing, respelling or reordering marks. Rejoin the lines with LF, add three LF and the notice. [The test](../test/quran-text.test.js) hashes the result against the original download. It also counts the stop signs, 15 sajdah marks, 199 rub signs and several rare small signs.

The opening Bismillah is verse 1 in surah 1. Surah 9 has no opening. Each other first verse contains its own unnumbered opening. The view moves the first four words and following space to a separate paragraph. Surahs 95 and 97 have an extra shadda on the first letter. The comparison ignores shadda only while identifying the prefix. The rendered text uses the exact slices of that row. Copying uses the complete original rows. The separate reading of 2:255 starts at that verse. The IndoPak style keeps its own opening logic.

### Chapter information

[Tanzil metadata](https://tanzil.net/docs/Quran_Metadata) version 1.0, [exact XML](https://tanzil.net/res/text/metadata/quran-data.xml), SHA-256 `8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a`. The root states `copyright="(C) 2008-2009 Tanzil.info" license="cc-by"`. It does not specify a licence version. Use the surah index, transliterated name and English name from `index`, `tname` and `ename`. Count the page starts at or before verse 1 of each chapter for its page number. Check each `ayas` and `start` against the numbered download.

## Latin guide

I used the published [quran-json English transliteration](https://quran-json.risanb.com/transliteration/en/quran.json) from [Risan’s project](https://github.com/risan/quran-json). Its [edition record](https://quran-json.risanb.com/transliteration/index.json) credits “quran-json (generated from the Kemenag Arabic text)” and says “CC BY-SA 4.0, the licence of this repository.” The underlying edition is the Mushaf Standar Indonesia of the Indonesian Ministry of Religious Affairs. The record also warns “machine-generated; not yet reviewed by a qualified reader”. The app makes that limitation visible. A qualified reader should check the guide before release.

The [publisher licence](https://raw.githubusercontent.com/risan/quran-json/73a9326e1a6439e533addb042a4238afe68376c6/LICENSE.txt) and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) allow sharing “for any purpose, even commercially.” Preserve credit and licence links, indicate changes and distribute adaptations of the guide under the same licence. Only the container changed. Each Latin string stays under CC BY-SA 4.0, separate from the Arabic, translation and software.

Match the numeric chapter and verse IDs. Copy each `transliteration` into column 2. Rebuilding the published file from those strings reproduces SHA-256 `aaf3b88d3ca542a7ced6e31db395aafc267c6d8b3b02ef56814326a4a7baa3c8` across all 6,236 verses. This proves source fidelity only. We wrote no transliterator. [Tanzil translations](https://tanzil.net/trans/) restrict use to “non-commercial purposes only”. [QUL’s transliteration](https://qul.tarteel.ai/resources/transliteration/transliteration?tab=licence) requires permission. Neither supplied this column.

The nine short surahs and 2:255 in `js/quran.js` use the corresponding complete triples. The 14 individual duas in [duas.js](../public/js/duas.js) have their own simplified pronunciation drafts in project history (commits `6dbea6c` and `d13c4cf`). The Bangla drafts are in [bn-content.js](../public/js/bn-content.js). These are existing contributions under the [project licence](../LICENSE), which permits “use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies”. The [dua review](dua-review.md) and [Bangla review](bn-review.md) give the per-entry comparisons and links. The comparison sites grant no rights through that review. No third party dua pronunciation dataset was imported here. Authorship beyond the project records and the accuracy of those drafts remain unverified.

## English meaning

Marmaduke Pickthall published *The Meaning of the Glorious Koran* in 1930 and died in 1936. The [catalogue for ebook 16955](https://www.gutenberg.org/ebooks/16955) says “Public domain in the USA.” The [1930 edition record](https://en.wikisource.org/wiki/The_Meaning_of_the_Glorious_Koran) says “public domain in the United States because it was published before January 1, 1931” and “public domain in countries and areas where the copyright term is the author's life plus 89 years or less.” Life plus 70 expired at the end of 2006. Check the applicable country before redistribution.

The [exact plain text file](https://www.gutenberg.org/cache/epub/16955/pg16955.txt), updated 12 December 2020, has SHA-256 `3b96fa3ad318ab9d91db53b25100d5169fafe3a1ecb993e7c36ffff55bf9d8bc`. Its legend identifies “P: = Qur'an Translation by Marmaduke Pickthall”. Extract only those 6,236 paragraphs after the legend. Join wrapped words with spaces. Exclude the other translations, compilation, headers and trademarks in accordance with paragraph 1.C. Align by ordinal position and chapter counts. The printed labels at 17:33, 39:46, 45:32 and 56:26 are malformed.

I checked five transcription errors against the [searchable text of a scan of the 1930 edition](https://archive.org/download/in.ernet.dli.2015.283503/2015.283503.The-Meaning_djvu.txt), SHA-256 `2fde05a1f83a800350696db30d1a07993eedcfb6a563fecf14f1effb19abbeca`. These are the only wording corrections.

| Verse | Digital text | Reading in the 1930 edition |
|---|---|---|
| 2:96 | would be no means | would by no means |
| 5:107 | for them indeed | for then indeed |
| 6:32 | pastime and a spot | pastime and a sport |
| 27:55 | Must ye seek lust | Must ye needs lust |
| 31:14 | concerning his partners | concerning his parents |

The test pins the resulting English arrays. No full line-by-line comparison to the printed edition has been made. The [Bangla translation](bn-quran-source.md) is unchanged.

## IndoPak and fonts

* The [QUL script licence](https://qul.tarteel.ai/resources/quran-script/digital-khatt-indopak-script-ayah-by-ayah?tab=licence) states “The script data is released by QUL under CC BY 4.0.” and “Do not alter the Quran text.” Credit “Digital Khatt Indopak Script - Ayah by Ayah by Amine Anane and DigitalKhatt contributors”. The [CC BY 4.0 terms](https://creativecommons.org/licenses/by/4.0/) allow commercial sharing. The unchanged strings are grouped by surah. [IndoPak tests](../test/indopak.test.js) pin their checksum and font coverage.
* The [QUL font licence](https://qul.tarteel.ai/resources/font/digital-khatt-indopak-font?tab=licence) says “SIL Open Font License 1.1” and “Free to use, change and redistribute, including in commercial products. The font may not be sold on its own.” The [DigitalKhatt release licence](https://raw.githubusercontent.com/DigitalKhatt/indopakfont/pre-universal-2026-11-28/LICENSE) matches the [bundled notice](../public/fonts/digitalkhatt-indopak-LICENSE.txt). The existing WOFF2 conversion stays under OFL 1.1.
* [Scheherazade New](https://software.sil.org/scheherazade/) says “This font software is free to use, modify and redistribute according to the terms of the SIL Open Font License.” See the [bundled OFL 1.1](../public/fonts/scheherazade-LICENSE.txt). Neither font changed.

## Rendering review

I opened all 114 chapters in Chrome. The displayed Arabic (including any separate opening) and Latin guide matched all 6,236 stored rows. System Chrome used Scheherazade New for the sampled Madinah verses. I inspected small high signs, stops and the sajdah sign at 96:19. No dotted circles were visible in the samples. A font character map check covered every source character. HarfBuzz returned no missing glyphs when shaping all 6,236 rows. This does not certify every mark placement on every device.

Screenshots from the reader with the meaning hidden and the default Arabic size follow. The text in these images is © 2007 to 2026 [Tanzil Project](https://tanzil.net/), subject to the copying terms above.

[1](quran-text/1-1.png) · [2 opening](quran-text/2-1.png) · [2:255](quran-text/2-255.png) · [2:282](quran-text/2-282.png) · [9](quran-text/9-1.png) · [36](quran-text/36-1.png) · [55](quran-text/55-1.png) · [96](quran-text/96-1.png) · [96:19](quran-text/96-19.png) · [112](quran-text/112-1.png)

## Audio and privacy review

The [Quran Foundation developer terms](https://api-docs.quran.foundation/legal/developer-terms/) cover direct audio streaming under section 3.1, including “whether or not they are obtained through the APIs.” Section 3.2 requires “Provide a publicly reachable Privacy Policy and Terms of Use for the Application.” The [privacy packet](https://api-docs.quran.foundation/legal/developer-privacy/) describes “minimum expectations for any app that uses Quran Foundation APIs and seeks approval on the Quran Foundation platform.” The [public terms](../public/terms.html) and [privacy page](../public/privacy.html) cover this app’s use.

The reader uses local files. The player requests a recording from https://verses.quran.foundation/ over HTTPS only after the listener starts playback. It can request the following verse in advance. The host sees the internet address and requested file. The policy links to [Quran Foundation privacy](https://quran.com/privacy) and explains sensitive local records, device backups, optional push subscriptions, retention, deletion, ads and possible international processing. There is no account, OAuth token, Quran.com or QuranReflect profile, reflection or account deletion sync. No revocation endpoint applies. Clearing local storage cannot delete server subscriptions or backup files.

Before deployment, confirm the host and push providers, their policies, transfer safeguards and agreements. Check consent for sensitive processing, age policy, a private contact route, response and deletion timelines, backups, security controls and incident response against local law and the Foundation requirements. Section 3.2 requires reporting API incidents within 24 hours. The packet also references Security Rule 6.9. The repository cannot establish those operational commitments or platform approval. No such promises have been added to the policy.
