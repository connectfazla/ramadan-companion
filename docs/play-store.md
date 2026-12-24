# Ramadan companion on Google Play

Checked 24 December 2026 for an Android phone app. These are release instructions for the publisher. A Trusted Web Activity (TWA) opens the live site in a compatible browser. Changes to the site can change what Play users see without a new Android build.

## Prepare the site and Console

1. Use one HTTPS origin you control. Run the [reminder server](hosting.md) continuously with persistent storage and a real `CONTACT_URL`. Verify that `/`, `/manifest.webmanifest`, `/sw.js` and the manifest icons load. Test offline after a first visit. Complete the content and timetable checks in the README.
2. The privacy page points to GitHub issues for contact. Add a private email there if you have one. Check that Settings → About → Privacy opens `/privacy.html` and enter its full public HTTPS URL in Play Console → App content → Privacy policy. The page must work worldwide without login. Explain the server upload of reminder times and subscription details before asking for notification permission.
3. In Play Console finish identity and package verification tasks. For a new personal account, open the device verification task, scan its QR code and sign in as the account owner in the Play Console app on a physical, non-rooted Android 10+ device.
4. Choose **Create app**. Use the listing name below, a unique permanent application ID in your own namespace, default language English, App, Free and a monitored support email. Complete the policy, export and Play App Signing declarations. Use the same ID everywhere. Each of at least two dot-separated segments must start with a letter and contain only ASCII letters, digits or underscores.

Sources — [Chrome TWA setup](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start), [user data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en), [developer verification](https://developer.android.com/developer-verification), [device verification](https://support.google.com/googleplay/android-developer/answer/14316361?hl=en), [create an app](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en), [application ID rules](https://developer.android.com/build/configure-app-module).

## Build the Android wrapper

Use Node 22.13+ as for this project. Set `ORIGIN` in the shell to the production HTTPS origin without a trailing slash. Work in a separate empty directory outside the web repository.

```sh
npm install --global @bubblewrap/cli@1.28.1
bubblewrap init --manifest="$ORIGIN/manifest.webmanifest"
```

1. Allow Bubblewrap to install JDK 17 and the Android command-line tools or supply their paths. Review the licenses. Confirm the host, path `/`, name `Ramadan companion`, launcher name `Ramadan`, package ID, initial version code 1, standalone display, portrait orientation and manifest colors. Use the absolute URLs for `/icons/icon-512.png` and `/icons/maskable-512.png`. Use `/icons/badge.png` for a monochrome notification icon after checking its appearance. Leave Play Billing off. Browser location permission is sufficient for optional city lookup.
2. In the signing-key prompt, the publisher chooses a private upload keystore path and alias, creating a key if needed. Back up the keystore and credentials securely outside version control. Bubblewrap signs the upload. Play signs the installed APKs.
3. Check `twa-manifest.json` for `"enableNotifications": true` and `"fallbackType": "customtabs"`. Notification delegation lets the browser display Web Push under the Android app. Keep the existing browser subscription, server and service worker. If you edited this manifest, run `bubblewrap update --skipVersionUpgrade` to regenerate the project. Generated Android files can be overwritten.
4. Check `app/build.gradle` for `compileSdkVersion 36` and `targetSdkVersion 36`. Since 31 August 2026, new phone apps and updates must target **Android 16, API 36 or higher**. Bubblewrap 1.28.1 sets both to 36. Check the generated Android manifest for `POST_NOTIFICATIONS`, the enabled `.DelegationService` and `NotificationPermissionRequestActivity`. Android 13+ requires runtime permission.
5. Run `bubblewrap doctor`, then `bubblewrap build`. Accept the required SDK licenses and enter the upload-key passwords when prompted. Upload **`app-release-bundle.aab`** to Play. Keep `app-release-signed.apk` for local tests. For later Android releases run `bubblewrap update`, confirm a higher version code, then build again.

Sources — [Bubblewrap CLI and manifest fields](https://github.com/GoogleChromeLabs/bubblewrap/blob/main/packages/cli/README.md), [Gradle template](https://github.com/GoogleChromeLabs/bubblewrap/blob/main/packages/core/template_project/app/build.gradle), [notification permission generation](https://github.com/GoogleChromeLabs/bubblewrap/blob/main/packages/core/src/lib/features/FeatureManager.ts), [Android manifest template](https://github.com/GoogleChromeLabs/bubblewrap/blob/main/packages/core/template_project/app/src/main/AndroidManifest.xml), [notification runtime permission](https://developer.android.com/develop/ui/compose/notifications/notification-permission), [target API policy](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en).

## Verify the Play signing certificates and notifications

1. In **Test and release → Testing → Internal testing → Create new release**, follow Play App Signing setup, upload the AAB and save the draft. Internal testing is useful for checking a Play-installed build.
2. Open **Play Store distribution → Go to Play app signing & Protected with Play → Play Store protection → Manage Play app signing → App signing key**. Copy the SHA-256 fingerprints of all certificates Play uses for distribution. For hybrid signing Google specifies three, the newer classical and post-quantum keys and the older-device classical key. The local upload certificate alone cannot verify a Play install. Only add its fingerprint if you also trust sideloaded builds signed with it.
3. On the web host set `ANDROID_PACKAGE` to the exact application ID and `ANDROID_CERT_SHA256` to the comma-separated fingerprints. Each must be 32 colon-separated hexadecimal byte pairs or 64 hex digits. Restart the service. A missing or invalid value causes a 404 for the entire file.
4. Run `curl -i "$ORIGIN/.well-known/assetlinks.json"`. Expect HTTP 200 directly over HTTPS, no redirect, `application/json`, relation `delegate_permission/common.handle_all_urls`, namespace `android_app`, the package name and every fingerprint. Repeat on each trusted origin if adding more.
5. Roll out to the internal track, opt in and install from Play. Launch in a TWA-capable browser. Browser chrome at the top indicates a Custom Tab fallback. Check the origin, certificate and package first. For Android 12+ App Links diagnostics, set `ANDROID_PACKAGE` locally and run the following on a connected test device. The first command resets link choices for this package.

```sh
adb shell pm set-app-links --package "$ANDROID_PACKAGE" 0 all
adb shell pm verify-app-links --re-verify "$ANDROID_PACKAGE"
# Allow a few minutes for domain verification.
adb shell pm get-app-links "$ANDROID_PACKAGE"
```

Look for `verified` on the production host. Separately confirm the app opens without a browser bar. In **Alarms and reminders**, enable notifications, grant permission, then select **Send a test now**. Check for an actual notification under the app name, tap it to return to Today, then test a scheduled reminder with the app backgrounded. Test deny, re-enable and Turn off. A successful server response alone cannot confirm delivery.

Sources — [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en), [Chrome signing and TWA verification](https://developer.chrome.com/docs/android/trusted-web-activity/android-for-web-devs), [Digital Asset Links hosting](https://developer.android.com/training/app-links/configure-assetlinks), [Android verification commands](https://developer.android.com/training/app-links/verify-applinks), [release steps](https://support.google.com/googleplay/android-developer/answer/9859348?hl=en).

## App content and Data safety

Open **Monitor and improve → Policy and programs → App content**. Complete Privacy policy, Ads, App access (all features available without login), content rating, target audience and the remaining Dashboard declarations. Choose the actual intended ages. Including children brings additional Families requirements.

Under **Data safety → Start**, use the following as the baseline for the current app with ads disabled. Verify hosting logs, push providers and the final Android build first. Google’s form covers all distributed versions and regions, including the web code you control.

| Question or type | Answer for this implementation |
| --- | --- |
| Collect or share any required data types? | **Yes**. Users can use the app without enabling push. |
| Device or other IDs | **Collected, optional, non-ephemeral, App functionality**. The browser push endpoint and subscription keys persist in SQLite. The last test time limits repeats. |
| App activity → Other actions | **Collected, optional, non-ephemeral, App functionality**. Reminder choices become scheduled times and short messages. The server replaces future schedules on sync and removes sent or expired items. |
| IP address | The reminder API counts requests per IP in memory for up to a minute. Include **Fraud prevention, security, and compliance** for IDs used this way. The counter spans requests. Check whether the host also retains identifiers for every visitor, which can make collection required. |
| Shared? | **No** for the baseline only if the host and push services act solely as service providers or another documented exception applies. Verify provider terms. Disclose any separate third-party use. |
| Location, trackers and exports | City lookup and tracker records stay local. The app does not derive location or a belief profile from reminder data. Times can suggest region and practice. If the release or a provider infers location or records beliefs, declare the corresponding data types. User-initiated sharing and local backup/calendar exports do not upload these records to the app server. |
| Encrypted in transit? | **Yes** once HTTPS is enforced and verified for every transfer, including third parties. |
| Accounts and deletion | **No account creation**. **Yes** to a data deletion request mechanism via Alarms and reminders → Turn off. Provide the public `/privacy.html#delete` URL with a working contact. Test the online unsubscribe. The client currently ignores server failure, so verify deletion in SQLite. The subscription has no fixed automatic expiry. |
| Independent security review | Leave unclaimed without qualifying verification. |

These category mappings apply Google's definitions to the app. Google does not prescribe a dedicated category for a generated reminder schedule. Do not send prayer choices, tracker data or inferred religious beliefs to advertisers.

Sources — [Data safety types, purposes, IP addresses and exceptions](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en), [account deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en), [App content declarations](https://support.google.com/googleplay/android-developer/answer/9859455?hl=en).

### Contains ads

Under **Ads → Start declaration** (or **Manage**), select **No** while the app serves no ads. Select **Yes** before any Play release or live site change that shows AdSense ads, even on only some screens. Save. A publisher record by itself does not load an ad.

- Set `ADSENSE_PUBLISHER` to the real `pub-` ID followed by exactly 16 digits. Restart and check `curl -i "$ORIGIN/ads.txt"` against AdSense. Missing or invalid IDs return 404. The separate client and slot settings in the Play ad integration control ad loading. Test on an actual Play install and in a normal browser.
- Before enabling ads, update Data safety for Google's and other vendors' actual collection **and sharing**. Review device or other IDs, IP-derived approximate location, page URLs and ad interactions. Select applicable purposes including **Advertising or marketing**, **Analytics**, **Fraud prevention, security, and compliance** and **Personalization** where used. Check optionality against actual consent choices everywhere.
- Disclose vendors and opt-outs in the privacy policy. Obtain required consent before loading ad code. Personalized ads in the EEA, UK and Switzerland require a Google-certified CMP integrated with the IAB TCF. Never target ads or create audiences based on actual or inferred religious beliefs.

Sources — [TWA support in AdSense](https://support.google.com/adsense/answer/48182?hl=en), [ads.txt guide](https://support.google.com/adsense/answer/12171612?hl=en), [Google partner data use](https://policies.google.com/technologies/partner-sites?hl=en), [AdSense privacy disclosures](https://support.google.com/adsense/answer/1348695?hl=en), [consent requirements](https://support.google.com/adsense/answer/13554116?hl=en), [sensitive targeting restrictions](https://support.google.com/publisherpolicies/answer/10502938?hl=en).

## Main store listing

Go to **Grow users → Store presence → Store listing**. Add the support email and the following English copy.

**Name** (30 characters maximum)

Ramadan companion

**Short description** (80 characters maximum)

Check sahari and iftar times, plan reminders and track your Ramadan days

**Full description** (4,000 characters maximum)

> Choose your city to see today’s sahari, iftar and prayer times. Browse the Ramadan timetable and adjust the times to match your local mosque.
>
> Set optional reminders before sahari and iftar, or save alarms to your calendar. Notifications depend on your connection and device settings.
>
> Keep track of fasting, prayers and Quran reading on your device. Read duas and surahs at your own pace. No account needed.

| Required phone listing assets | Specification |
| --- | --- |
| App icon | 512 × 512 px, 32-bit PNG with alpha, maximum 1,024 KB. Check `public/icons/icon-512.png`. |
| Feature graphic | 1,024 × 500 px, JPEG or 24-bit PNG without alpha. |
| Phone screenshots | 2–8 actual screenshots, JPEG or 24-bit PNG without alpha, up to 8 MB each. Each side 320–3,840 px, longer side at most 2.3 times the shorter side. |

Use four 1,080 × 1,920 portrait captures of Today, Timetable, Tracker and Quran for recommendation eligibility. Use test data and add descriptive alt text. Check separate asset requirements before adding other form factors.

Sources — [listing fields and limits](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en), [preview asset specifications](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en).

## Closed test and production access

1. Finish app setup. Go to **Test and release → Testing → Closed testing → Manage track**. Choose countries, add an email list or Google Group under **Testers**, provide a feedback email or URL and save. Create a release, select the tested AAB from the library or upload a newer build, add release notes, review errors and roll out the closed test. Share its opt-in link once available.
2. Personal accounts created **after 13 November 2023** need **at least 12 testers continuously opted in for the preceding 14 days** when applying. Invitations and internal testing do not count. Internal testers must opt out of that track before joining the closed test. Anyone leaving and rejoining restarts their own 14 days. Ask testers to use the features and keep a record of feedback and fixes.
3. Choose **Dashboard → Apply for production**. Describe recruitment, engagement, feedback, audience, app value, changes and readiness. Approval is separate from meeting the time requirement. Continue testing if asked.
4. Once approved, open **Test and release → Production → Create new release**. Choose the tested bundle, confirm countries and release notes, resolve blockers, review the release and submit changes for review. Check Publishing overview for any remaining publication step.

Sources — [test track setup](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en), [personal account testing rules](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en), [release workflow](https://support.google.com/googleplay/android-developer/answer/9859348?hl=en).
