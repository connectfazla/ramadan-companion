# Ramadan on Android

## Install on your phone

1. Open [Releases](https://github.com/connectfazla/ramadan-companion/releases/latest) on an Android 8 or newer phone. Under **Assets**, download the file ending in `.apk`, for example `ramadan-companion-v1.2.3.apk`. The file ending in `.sha256` is for checking the download. If there is no APK yet, wait for a signed release.
2. Tap the download. If Android asks, choose **Settings**, allow **Install unknown apps** for that browser or file manager, then go back and tap **Install**. Turn that permission off again afterwards. Only install files from the project’s release page.
3. Open **Ramadan**. Check the city and the first day of Ramadan. You can search for your city without sharing your location. If you use location, approximate is enough.
4. Tap the bell. Pick your reminders and tap **Turn on notifications**. Tap **Allow** if Android asks. On Android 12 or newer, tap **Allow alarms** if shown. In **Alarms and reminders**, allow Ramadan to set alarms, then return. Without that permission, reminders may be late.
5. Tap **Send a test now**. Check the sound and tap the notification. It should open Today. Check both categories in the phone’s notification settings. Silent mode, Do Not Disturb and low volume can silence notifications. Keep a separate clock alarm for sehri until you trust the reminders.
6. To add the widget, touch and hold an empty space on your Home screen. Tap **Widgets**, find **Ramadan: Sehri, Iftar & Quran** and drag it into place. Hold the widget to resize it. Tap it to open the app.

The app works offline from the first launch. You can keep Wi-Fi and mobile data off. After restarting the phone, unlock it once. After using **Force stop** or changing alarm access, reopen Ramadan. To stop reminders, tap the bell and **Turn off**.

### If reminders are late

In **Settings**, open **Apps**, choose **Ramadan**, then **Battery** and select **Unrestricted** or **Allow background usage**. Names vary by phone.

* On Xiaomi, Redmi or Poco, allow **Background autostart** and choose **No restrictions** under battery saver for Ramadan.
* On Samsung, open **Battery**, then **Background usage limits**. Remove Ramadan from sleeping and deep sleeping apps and add it to **Never auto sleeping apps**.
* On Oppo, Realme, Vivo or Huawei, allow automatic launch and background activity for Ramadan.

Check the city, time zone and automatic clock. Check **Notifications** and **Special app access** → **Alarms and reminders**. Open Ramadan again and try a test. You can also save calendar alarms from the bell screen.

### Updates and backups

Install a newer signed APK from the same source over the existing app. A web update alone does not update the installed app. Save a backup in Settings before switching devices or install sources. Android may refuse an update if Play and GitHub use different signing keys. Uninstalling erases local data. Open your backup after reinstalling and enable notifications again. Backups contain private tracker data. Keep them somewhere safe.

## Build and test in GitHub Actions

All APKs are built in the cloud. Push to `main` or a branch such as `android-test/widget`. You can also open **Actions → Android → Run workflow** and select a branch. Manual runs always build a debug APK. GitHub shows the manual button once the workflow is on the default branch.

1. Open the workflow run. The build job installs Node 24, JDK 21 and Android platform 36, runs the tests, syncs the bundled web files and builds the APK. The debug artifact is **debug-apk**.
2. The smoke job installs that run’s APK on a clean Android 16 emulator, disables mobile data and Wi-Fi, and launches the app. It checks that the app stays open, the WebView appears and the logs contain no app crash or ANR.
3. Download **android-smoke-36** (test branches and releases add older Android versions) for screenshots and logcat, including failure diagnostics when available. The files expire after seven days. Inspect the screenshots for missing or clipped content. On debug builds the job also sets an alarm, closes the app, and checks that the alarm arrives without internet. Widgets and Back still need a test by hand.
4. For a name change, keep `appName` in `capacitor.config.json` and `app_name` in Android’s `strings.xml` in sync. Update the Bangla translation in `values-bn`. The launcher uses the separate short label **Ramadan**.

The APK bundles `public/` including the Quran, fonts and cities. The app ID is `io.github.connectfazla.ramadancompanion`. The minimum API is Capacitor 9’s default 26. Compile and target are 36. AndroidX Core 1.18 and the compatible Geolocation plugin 8.2.7 keep API 36 support. Geolocation 9 requires API 37. Keep these constraints when updating packages. All Capacitor packages are development dependencies. The existing server can still use `npm ci --omit=dev --ignore-scripts`.

## Release

Use a permanent private release keystore managed by the publisher. Back it up securely. Add the following GitHub Actions repository secrets under **Settings** → **Secrets and variables** → **Actions**.

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64 of the entire keystore, on one line |
| `ANDROID_KEYSTORE_PASSWORD` | Store password |
| `ANDROID_KEY_ALIAS` | Release key alias |
| `ANDROID_KEY_PASSWORD` | Key password |

Protect release tags and review workflow changes before signing. Push a fresh tag like `v1.2.3` on the reviewed revision to build a release. The Android workflow strips the leading v for versionName and uses its increasing GitHub run number for versionCode. Keep the workflow identity and use a new tag for every update. Reruns reuse the same version code. Missing secrets or a debug identity fail the release. The smoke job tests the signed APK before publishing it and its SHA-256 checksum on GitHub Releases. Download the signed AAB from the **play-bundle** artifact for [Play](play-store.md).

Check the downloaded file with `sha256sum --check ramadan-companion-v1.2.3.apk.sha256`.

## Offline behavior and checks

* App settings and trackers use the existing local state and backup validation. Native notification enrollment stays on the device. The only native schedule data is the derived reminder queue and a widget snapshot in private SharedPreferences. Automatic Android backups are disabled. Google sign-in opens in the browser and returns through the `<application ID>://signin` link. The native path skips service worker registration, web push and the reminder server. External links use Android’s browser. The ad spot is off.
* `buildReminders()` supplies every time, title, message and destination. At most 280 messages are currently possible per month. Android alarm limits vary by device. Some Samsung devices limit pending alarms to 500. This implementation uses just two reminder slots, one per channel, and at most one widget alarm. Each delivery arms the next item from each queue. Boot after unlock, a package update, clock changes and granting exact alarm access also restore the queue. No daily network check is needed. Opening the app or changing settings rebuilds it. Missed alerts expire after ten minutes or at the event if sooner.
* Exact fasting alarms use Android alarm clock scheduling to wake the phone even for two closely spaced alerts. They can appear as the phone’s next alarm. They play the high importance channel’s notification sound. Other alerts use normal importance and exact idle alarms, which Android can throttle. If exact access is denied, both use inexact idle alarms. Android cancels exact alarms on revocation. Open the app again to replace them. The Capacitor Local Notifications plugin displays the alerts and handles taps. See [Android alarm guidance](https://developer.android.com/develop/background-work/services/alarms/schedule) and [notification permission](https://developer.android.com/develop/ui/views/notifications/notification-permission).
* The widget uses the city’s local dates. Each refresh supplies at least 60 days ahead and covers Ramadan plus two weeks for the current season. The safety cap is 400 days. A launcher Chronometer uses the phone’s digits. Non-waking alarms update the next event and city midnight, with an hourly launcher refresh as a fallback. The display can lag when exact alarms are disabled. When dates run out, open the app. The selected city’s country appears if there is no Bangla city name.
* Use `window.nativeSave(filename, dataOrBlob, mime)` for the system save picker, `window.nativeShare({ title, text, blob, filename })` for the share sheet and `window.nativePrint()` for Android printing or Save as PDF. These functions only exist in the app. Exports use the private cache and require no general storage permission. The WebView compass uses the existing orientation handler and needs no additional Android permission.
* Before release, try a clean offline install, both languages, both themes, a location refusal, backup and restore, file and text sharing, printing, the compass, Back with a sheet open, and an external link. Check both notification permissions granted and refused, tap a cold-start iftar alert, test in Doze and after reboot, and confirm that changing city or turning off prevents old alerts. Resize the widget and check midnight, sehri, iftar and expired dates.

## Licences

The launcher, monochrome, splash and notification graphics derive from the project’s existing icons. There is no new religious text, dataset, font, music or sound file.

[Capacitor](https://github.com/ionic-team/capacitor/blob/main/LICENSE), [Local Notifications](https://unpkg.com/@capacitor/local-notifications@9.0.1/LICENSE), [App](https://unpkg.com/@capacitor/app@9.0.3/LICENSE), [Share](https://unpkg.com/@capacitor/share@9.0.3/LICENSE), [Filesystem](https://unpkg.com/@capacitor/filesystem@9.0.0/LICENSE) and [Geolocation](https://unpkg.com/@capacitor/geolocation@8.2.7/LICENSE) use the MIT licence. It grants permission “to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software”. “The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.” See the bundled Credits page. The Gradle wrapper uses [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).

## The optional ad

The app never shows an ad by itself. Settings and the Sunset sky card can offer one short ad. Watching it opens that card design for 30 days. If Google has no ad to show, the design opens anyway. The website always has it.

The offer stays hidden until you add two repository variables under **Settings → Secrets and variables → Actions → Variables**, then make a new release:

* `ADMOB_APP_ID`, such as `ca-app-pub-0000000000000000~0000000000`
* `ADMOB_REWARDED_ID`, such as `ca-app-pub-0000000000000000/0000000000`

Debug builds always use Google’s public test ad. Never tap your own live ads. The wording must describe only the reward. AdMob does not allow asking people to watch ads to support you.
