# Optional accounts

The app works without an account. Signing in keeps a copy of the trackers, Quran bookmark, saved duas, reading goal and guide checklist, so they survive a lost phone. City, alarms and settings are never sent.

## How it works

* `public/js/account.js` talks to Supabase directly. There is no library and no server of our own.
* The app sends people to Google and gets back a signed ID token, which Supabase Auth checks. A nonce that never leaves the phone until then makes a stolen token useless. Google returns to our own address, so its sign-in screen names our site and not Supabase.
* The Android app opens the browser. Google returns to `public/signed-in.html`, which opens the app through `io.github.connectfazla.ramadancompanion://signin`.
* Each person has one row in `saves`. Row level security lets them reach only that row. `supabase/saves.test.sql` checks this and rolls everything back.
* The records are sent as a flat list. A change made on this phone since the last sync wins, and everything else comes from the account. `rev` stops two phones from overwriting each other.
* Signing out removes the records from the phone after the account has all of them. Deleting the account removes the user and the row, and keeps the records on the phone.

## Set up your own

1. Make a Supabase project and run `supabase/saves.sql` in the SQL editor. Then run `supabase/saves.test.sql`. Every line should say `true`.
2. In Google Cloud, set up the consent screen and make an OAuth client of type **Web application**. Add two redirect addresses: `https://<your app>/` and `https://<your app>/signed-in.html`. Publish the consent screen, or only test users can sign in.
3. In Supabase, open **Authentication**, **Sign In / Providers**, **Google**. Turn it on and add the client ID and secret. Turn the Email provider off.
4. In **URL Configuration**, set the site address.
5. Put your project address, publishable key, Google client ID and Android return address at the top of `public/js/account.js`. Never put a secret key there.

The sign-in button shows only while Google is on in Supabase. Turning Google off hides it again without an app update.
