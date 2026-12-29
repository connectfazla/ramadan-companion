# Ramadan on Google Play

## Prepare the app

The Android app uses Capacitor 9 and bundles the entire site. It opens offline on first launch. The website and the Android app have separate storage and separate notification permissions. Publishing a website change does not update the Android app.

1. Complete the content reviews and timetable checks in the README. Follow the [Android build and release guide](android.md). Build the signed AAB for the reviewed version and download the **play-bundle** artifact. The APK is for direct installation.
2. Verify your publisher account and complete any [device verification](https://support.google.com/googleplay/android-developer/answer/14316361?hl=en). Create a free app named **Ramadan 2027: Sehri & Iftar**. Use the permanent application ID `io.github.connectfazla.ramadancompanion`. Provide a monitored support contact.
3. Complete [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en). Decide before the first upload whether Play and GitHub installs must update each other. They need matching app signing certificates for that. Play may use a different app signing key from the upload key. Store all keys securely.
4. Check the [target API policy](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en) before submission. This project targets API 36. Check that the version code exceeds every previous upload. Upload the AAB to **Internal testing** first. Use the Play opt-in link on a physical phone and test the installed release.

## App content and Data safety

Complete the [App content declarations](https://support.google.com/googleplay/android-developer/answer/9859455?hl=en), content rating and audience selection. All features work without login, and sign-in only keeps a copy of the records. For ads, answer to match the build you upload. A build made without the two AdMob variables shows no ads, so select **No**. A build made with them offers one ad that people choose to watch, so select **Yes**. The app removes the advertising ID permission, so answer **No** to the advertising ID question. See [the optional ad](android.md#the-optional-ad).

Publish the privacy policy at a public HTTPS address accessible worldwide. Check that it distinguishes local Android alerts from the website’s optional push service. Confirm it describes approximate location, local records, widget visibility, file exports and how to erase data. Use this address in Play Console and check the bundled privacy page.

Review the [Data safety form](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) against the actual signed build, SDK declarations and observed network traffic. The Android app has no analytics. An account is optional. People who sign in with Google share their name, email address and user ID, plus their prayer, fasting and reading records, so declare Personal info (name, email address, user IDs) and, for the records, Political or religious beliefs. Mark them as collected, optional, encrypted in transit, used for app functionality and account management, and deletable. For account deletion, give the address of the privacy page with `#account` at the end. The optional ad is the only part that can share data, so follow [Google’s list for the ads library](https://developers.google.com/admob/android/next-gen/privacy/play-data-disclosure) when it is on. Quran audio is streamed from Quran Foundation, which sees the internet address and the recording requested. Tafsir Ahsanul Bayan loads from the same organisation when the reader opens it, which shows the verse requested. The local schedule, city and tracker entries stay on the device. Optional approximate location is used to find a nearby city. The app does not request background location. Users choose where to save or share exports. Check the location provider and any other SDKs before confirming that no data is collected or shared. The browser reminder API is outside the Android notification path.

## Verify the release

* Test first launch without connectivity. Check bundled Quran data, both languages, permission refusals, the compass, Back, file import and export and external links.
* Confirm Android 13 or newer asks for notifications only on request. Android 12 or newer may need special alarm access. The app uses [SCHEDULE_EXACT_ALARM](https://developer.android.com/develop/background-work/services/alarms/schedule) and handles refusal. Check the reminder sheet’s explanation, the inexact fallback and a return from settings. Check notification taps with the app closed.
* Test a scheduled alarm in airplane mode, after reboot and during idle. Confirm switching off cancels it. Resize the widget, change city, adjust times and check both channels. Verify that no ad request is made before Watch ad is tapped. Keep a record of device versions and results.

## Main store listing

Go to **Grow users → Store presence → Store listing**. Add the support email `hello@ortha.studio` and the following English copy.

**Name:** Ramadan 2027: Sehri & Iftar

**Short description:** Sehri and iftar time for your city, alarms, prayer times, Quran and duas

Google indexes the name, short description and full description. Keep names free of words such as “free”, “best” or “no ads”. Translate the listing into the app’s six languages. Change the year in the name and icon after Ramadan.

| Required phone listing assets | Specification |
| --- | --- |
| App icon | 512 × 512 px, 32-bit PNG with alpha, maximum 1,024 KB. Use a square version without rounded corners, because Play rounds it. |
| Feature graphic | 1,024 × 500 px, JPEG or 24-bit PNG without alpha. |
| Phone screenshots | 2–8 actual screenshots, JPEG or 24-bit PNG without alpha, up to 8 MB each. Each side 320–3,840 px, longer side at most 2.3 times the shorter side. |

Use eight 1,080 × 1,920 portrait captures. Lead with Today, alarms and the timetable. Use test data and add descriptive alt text. Check separate asset requirements before adding other form factors.

Sources — [listing fields and limits](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en), [preview asset specifications](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en).

## Closed test and production access

1. Finish app setup. Go to **Test and release → Testing → Closed testing → Manage track**. Choose countries, add an email list or Google Group under **Testers**, provide a feedback email or URL and save. Create a release, select the tested AAB from the library or upload a newer build, add release notes, review errors and roll out the closed test. Share its opt-in link once available.
2. Personal accounts created **after 13 November 2023** need **at least 12 testers continuously opted in for the preceding 14 days** when applying. Invitations and internal testing do not count. Internal testers must opt out of that track before joining the closed test. Anyone leaving and rejoining restarts their own 14 days. Ask testers to use the features and keep a record of feedback and fixes.
3. Choose **Dashboard → Apply for production**. Describe recruitment, engagement, feedback, audience, app value, changes and readiness. Approval is separate from meeting the time requirement. Continue testing if asked.
4. Once approved, open **Test and release → Production → Create new release**. Choose the tested bundle, confirm countries and release notes, resolve blockers, review the release and submit changes for review. Check Publishing overview for any remaining publication step.

Sources — [test track setup](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en), [personal account testing rules](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en), [release workflow](https://support.google.com/googleplay/android-developer/answer/9859348?hl=en).
