# Bangla Quran meanings

Show this credit with the translation. Link QuranEnc.com to the [Bangla reader](https://quranenc.com/bn/browse/bengali_rwwad). Keep the credit with copies of the data.

- **বাংলা** — বাংলা অনুবাদে রুওয়াদ অনুবাদ সেন্টার · প্রকাশনায় কুরআন কারীম বিশ্বকোষ (QuranEnc.com) · সংস্করণ ১.১.৪
- **English** — Bengali translation by Rowwad Translation Center · Published by Encyclopedia of the Noble Quran (QuranEnc.com) · Version 1.1.4

## Edition

Checked on 24 December 2026. The [publisher's catalogue](https://quranenc.com/api/v1/translations/list/bn?localization=en) identifies [Bengali Translation - Rowwad Translation Center](https://quranenc.com/en/browse/bengali_rwwad) as `bengali_rwwad`, version 1.1.4. The reader's Book metadata names Encyclopedia of the Noble Quran as publisher. The catalogue credits the team as follows.

> Translated by the team of Rowwad Translation Center, in cooperation with the Dawah Association in Rabwah, the Islamic Content Service Association in Languages, and the IslamHouse.com website.

The [QuranEnc catalogue](https://quranenc.com/en/home) also lists Abu Bakr Zakaria and Al-Mukhtasar in Bengali. Only Rowwad appeared in the Bengali download API.

## Permission and obligations

The translation remains subject to QuranEnc's terms, separate from the app's MIT license. The [Terms and Policies on QuranEnc](https://quranenc.com/en/home#terms) and its [API page](https://quranenc.com/en/home/api) say exactly the following.

> Contents of the translations can be downloaded and re-published, with the following terms and conditions:
>
> 1. No modification, addition, or deletion of the content.
> 2. Clearly referring to the publisher and the source (QuranEnc.com).
> 3. Mentioning the version number when re-publishing the translation.
> 4. Notifying the source (QuranEnc.com) of any note on the translation.
> 5. Updating the translation according to the latest version issued from the source (QuranEnc.com).
> 6. Inappropriate advertisements must not be included when displaying translations of the meanings of the Noble Quran.

The [version checker](https://quranenc.com/check/bengali_rwwad/v1.1.4-xml.1) also lists “Keeping the transcript information inside the document.” This document retains the edition details from the [XML export](https://quranenc.com/downloads/xml/bengali_rwwad_v1.1.4-xml.1.xml) used for verification.

```xml
<meta>
<title>Translation of the meanings of the Noble Qur'an</title>
<language>Bengali</language>
<id>bengali_rwwad</id>
<source>https://quranenc.com</source>
<url>https://quranenc.com/en/browse/bengali_rwwad</url>
<updated_at>2026-11-23 12:14:25 (v1.1.4-xml.1)</updated_at>
<check_updates>https://quranenc.com/check/bengali_rwwad/v1.1.4-xml.1</check_updates>
</meta>
```

[QUL's licence entry for this translation](https://qul.tarteel.ai/resources/translation/bn-translation-rowwad-center?tab=licence) explicitly lists “Using it in apps and websites.”, “Using it in commercial and non-commercial projects.” and “Changing formatting or file format as long as the original text itself is not changed.” It also says “Keep the translation's version number with the content, and mention it when republishing.”

Keep ads off the Quran reader as described in the README. The ad on Today or Timetable is separate from the translation. Send translation feedback to [QuranEnc](https://quranenc.com/en/home/contact_us). Check for new editions before release and replace the complete data when updated. Update both credits, these edition details, the test digest and the service worker cache together.

Other sources checked were [Tanzil](https://tanzil.net/trans/) (“The translations provided at this page are for non-commercial purposes only.”) and [Quran Foundation's Quran.com terms](https://quran.com/terms-and-conditions) (“FOR YOUR PERSONAL, NON-COMMERCIAL USE ONLY.”). Neither grant was used.

## Data and verification

A script fetched [QuranEnc's surah API](https://quranenc.com/api/v1/translation/sura/bengali_rwwad/1) for surahs 1 through 114. Each string in `public/data/quran-bn.json` is the exact `translation` field followed, when present, by a blank line (`\n\n`) and the exact `footnotes` field. Preserve line breaks when displaying the text. All 1,219 annotated verses retain their markers and notes. No spelling, punctuation, spacing or digit changes were made.

All 6,236 records matched the versioned XML field for field and the order and verse counts in `public/data/quran.json`. The following Python 3 script reproduces the JSON from that independent export. Run it from the repository root.

```python
import hashlib, json, subprocess
from pathlib import Path
from xml.etree import ElementTree

url = 'https://quranenc.com/downloads/xml/bengali_rwwad_v1.1.4-xml.1.xml'
raw = subprocess.check_output(['curl', '-fsSL', url])
assert hashlib.sha256(raw).hexdigest() == 'e53410ffef86f81ec569445694ccbf45327d8368cd158bc864a8fa826eb31939'
data = Path('public/data')
quran = json.loads((data / 'quran.json').read_bytes())
result = []
for s, surah in enumerate(ElementTree.fromstring(raw).findall('sura_list/sura'), 1):
    assert int(surah.get('number')) == s == quran[s - 1]['n']
    row = []
    for a, aya in enumerate(surah.findall('aya'), 1):
        assert int(aya.get('number')) == a
        text, notes = aya.findtext('translation'), aya.findtext('footnotes')
        assert text and notes is not None
        row.append(text + ('\n\n' + notes if notes else ''))
    assert len(row) == len(quran[s - 1]['v'])
    result.append(row)
assert len(result) == 114 and sum(map(len, result)) == 6236
(data / 'quran-bn.json').write_bytes(json.dumps(result, ensure_ascii=False, separators=(',', ':')).encode())
```

For the website check, Python's `random.Random(20261224).sample` selected 20 distinct verses from all 6,236 in order. All 20 matched the [Bangla website](https://quranenc.com/bn/browse/bengali_rwwad/1) exactly, including the notes on 6:150, 41:12 and 85:4.

```text
6:150  27:58  110:1  38:75  55:30  41:12  19:9  2:245  21:81  75:27
92:18  41:26  10:27  2:24   48:22  1:1    12:85 5:8    15:89  85:4
```

The check also compared all 1,535 verses on those 18 surah pages. For each `/bn/browse/bengali_rwwad/{surah}` page, it matched the verse link and compared the Bengali `.vrs__trx-text` and `.vrs__trx-note` paragraphs after decoding HTML entities and removing the display-only `<br />` before existing newlines. All matched. Run `npm test` for offline checks of the structure, script, markers and complete text digest.
