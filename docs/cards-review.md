# Share cards and print review

Cards reuse the app’s 14 duas, including their Arabic marks, English and Bangla meanings, titles and citations. The second iftar card includes the existing warning about the report. No new grade or ruling was added. A scholar still needs to review the app’s wording, including the differences in spelling and context recorded in [the dua review](dua-review.md) and [the Bangla review](bn-review.md).

## Sources checked

These are the editions opened to check the words and references. In the Muslim collection, the Arabic reference number differs from the item number. The Quran verses use Uthmani spelling. Cards keep the app’s marked spelling. No text or dataset was imported from these sites.

| Card | Published reference |
| --- | --- |
| iftar | [Abu Dawud 2357](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/2357.json) |
| laka | [Abu Dawud 2358](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/2358.json) |
| bismillah | [Abu Dawud 3767](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/3767.json) and [Tirmidhi 1858](https://amrayn.com/tirmidhi/25/1858) |
| forgot | [Abu Dawud 3767](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/3767.json) |
| after | [Tirmidhi 3458](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-tirmidhi/3458.json) |
| host | [Abu Dawud 3854](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/3854.json) |
| angry | [Muslim 1151a](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-muslim/sections/13.json), item 2703, Arabic number 1151.01 |
| moon | [Tirmidhi 3451](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-tirmidhi/3451.json) |
| qadr | [Ibn Majah 3850](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-ibnmajah/3850.json) and [Bukhari 2020](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-bukhari/2020.json) for the occasion |
| witr | [Abu Dawud 1430](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud/1430.json) and [Nasai 1699](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nasai/1699.json) |
| salam | [Muslim 591](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-muslim/sections/5.json), item 1334. The request for forgiveness appears in the explanation. |
| rabbana | [Quran 2:201](https://quran.com/2/201) |
| zalamna | [Quran 7:23](https://quran.com/7/23) |
| ilm | [Quran 20:114](https://quran.com/20/114) |

## Fonts and data

The existing [credits](../public/notices.html) cover all reused assets. No third-party files were added. The bundled [Atkinson Hyperlegible Next](../public/fonts/atkinson-LICENSE.txt), [Scheherazade New](../public/fonts/scheherazade-LICENSE.txt) and [Noto Sans Bengali](../public/fonts/noto-sans-bengali-LICENSE.txt) licences use the [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/). “The requirement for fonts to remain under this license does not apply to any document created using the fonts or their derivatives.”

The app uses [GeoNames](https://www.geonames.org/) city names under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). “You must give appropriate credit, provide a link to the license, and indicate if changes were made.”

The app uses adhan-js under the [MIT licence](https://raw.githubusercontent.com/batoulapps/adhan-js/master/LICENSE). “The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.”

Cards show the chosen city and calculated times. They contain no coordinates, trackers or web address.

## Output choices

The day card uses today in the selected city and the chosen clock format. Both month layouts use the 24 hour clock and follow the 29 or 30 day setting, the selected Asr method and any time adjustments. Printing keeps the calculation note and any polar warning from Times. On Android WebView the print action opens the month image instead.

The sheet starts square and uses the app theme. A greeting name is optional, limited to 40 characters and cleared on close. The PNG is prepared locally before the share tap. A native bridge can set its active property to false or return false to fall back to browser sharing. Cancelling a share does not start a download.
