#!/usr/bin/env bash
# Runs on an isolated GitHub Actions emulator with the APK from the build job.
set -euo pipefail
app=$(jq -er .appId capacitor.config.json)
mkdir -p smoke
capture() {
  adb exec-out screencap -p > smoke/final.png || true
  adb logcat -b all -d -v threadtime > smoke/logcat.txt || true
}
trap capture EXIT

adb logcat -b main -b system -b events -b crash -c || true # Android 8 can refuse this
adb install -r apk/*.apk
adb shell pm grant "$app" android.permission.POST_NOTIFICATIONS || true # Android 13 and newer
adb shell appops set "$app" SCHEDULE_EXACT_ALARM allow || true # Android 12 and newer
adb shell svc wifi disable || true # Android 8 reports an error even when this works
adb shell svc data disable || true
# Mobile data can come back by itself, so use airplane mode too. Android 10 and older need root for it.
adb shell cmd connectivity airplane-mode enable || true
if [[ "$(adb shell settings get global airplane_mode_on | tr -d '\r')" != 1 ]]; then
  adb root || true; adb wait-for-device
  adb shell "settings put global airplane_mode_on 1; am broadcast -a android.intent.action.AIRPLANE_MODE --ez state true" || true
fi
sleep 5
echo "Airplane mode: $(adb shell settings get global airplane_mode_on)"
if adb shell ping -c 1 -W 2 8.8.8.8; then echo "::error::The emulator is still online"; exit 1; fi
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard || true
adb shell am start -W -n "$app/.MainActivity" | tee smoke/start.txt
grep -F 'Status: ok' smoke/start.txt
adb exec-out screencap -p > smoke/launch.png

# Give a cold WebView time to start. A healthy native process alone could
# still be displaying a splash screen or an empty document.
for attempt in {1..10}; do
  adb shell pidof "$app" > /dev/null
  if adb shell uiautomator dump /sdcard/screen.xml &&
     adb exec-out cat /sdcard/screen.xml > smoke/screen.xml &&
     grep -Fq 'android.webkit.WebView' smoke/screen.xml &&
     grep -Fq "package=\"$app\"" smoke/screen.xml; then
    break
  fi
  sleep 2
done
grep -Fq 'android.webkit.WebView' smoke/screen.xml
grep -Fq "package=\"$app\"" smoke/screen.xml
sleep 3
adb shell pidof "$app"
adb shell dumpsys activity activities > smoke/activities.txt
grep -E 'mResumedActivity|topResumedActivity' smoke/activities.txt | grep -F "$app/"
adb logcat -b crash -d > smoke/crashes.txt
adb logcat -b events -d > smoke/events.txt
if grep -F "$app" smoke/crashes.txt || grep -E 'am_crash|am_anr' smoke/events.txt | grep -F "$app"; then
  echo "::error::The app crashed or stopped responding"
  exit 1
fi
adb exec-out screencap -p > smoke/ready.png
# The browser must be able to return to the app after Google sign-in
adb shell am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d "$app://signin" | tee smoke/signin.txt
grep -F "$app/.MainActivity" smoke/signin.txt
adb shell pidof "$app"
test -s smoke/ready.png
node android/alarm.mjs "$app"
node android/ad.mjs "$app"
adb logcat -b crash -d > smoke/crashes.txt
! grep -F "$app" smoke/crashes.txt
