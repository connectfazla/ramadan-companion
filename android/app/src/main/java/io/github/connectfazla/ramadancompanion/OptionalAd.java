package io.github.connectfazla.ramadancompanion;

import android.app.Activity;
import com.google.android.libraries.ads.mobile.sdk.MobileAds;
import com.google.android.libraries.ads.mobile.sdk.common.AdLoadCallback;
import com.google.android.libraries.ads.mobile.sdk.common.AdRequest;
import com.google.android.libraries.ads.mobile.sdk.common.FullScreenContentError;
import com.google.android.libraries.ads.mobile.sdk.common.LoadAdError;
import com.google.android.libraries.ads.mobile.sdk.common.RequestConfiguration;
import com.google.android.libraries.ads.mobile.sdk.initialization.InitializationConfig;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAd;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAdEventCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import java.util.function.Consumer;

/** The only ad in the app. It runs when someone taps Watch ad. Nothing reaches Google before that. */
final class OptionalAd {
    private static boolean started;

    static boolean available() {
        return !BuildConfig.ADMOB_REWARDED_ID.isEmpty();
    }

    /** Call on the UI thread. Answers "earned", "closed" or "none" exactly once. */
    static void show(Activity activity, Consumer<String> done) {
        ConsentInformation consent = UserMessagingPlatform.getConsentInformation(activity);
        Runnable next = () -> {
            if (consent.canRequestAds()) new Thread(() -> load(activity, done)).start();
            else done.accept("none");
        };
        consent.requestConsentInfoUpdate(activity, new ConsentRequestParameters.Builder().build(),
            () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, error -> next.run()),
            error -> next.run());
    }

    /** Lets people change an earlier consent answer. Answers false where no choice is needed. */
    static void choices(Activity activity, Consumer<Boolean> done) {
        ConsentInformation consent = UserMessagingPlatform.getConsentInformation(activity);
        consent.requestConsentInfoUpdate(activity, new ConsentRequestParameters.Builder().build(), () -> {
            boolean needed = consent.getPrivacyOptionsRequirementStatus()
                == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
            if (needed) UserMessagingPlatform.showPrivacyOptionsForm(activity, error -> done.accept(true));
            else done.accept(false);
        }, error -> done.accept(false));
    }

    private static synchronized void start(Activity activity) {
        if (started) return;
        // General audience ads only. No personalisation and no location.
        RequestConfiguration rules = new RequestConfiguration.Builder()
            .setMaxAdContentRating(RequestConfiguration.MaxAdContentRating.MAX_AD_CONTENT_RATING_G)
            .setPublisherPrivacyPersonalizationState(RequestConfiguration.PublisherPrivacyPersonalizationState.DISABLED)
            .setCoarseLocationCollectionEnabled(false)
            .build();
        MobileAds.initialize(activity.getApplicationContext(),
            new InitializationConfig.Builder(BuildConfig.ADMOB_APP_ID).setRequestConfiguration(rules).build());
        started = true;
    }

    private static void load(Activity activity, Consumer<String> done) {
        try {
            start(activity);
        } catch (RuntimeException e) {
            done.accept("none");
            return;
        }
        RewardedAd.load(new AdRequest.Builder(BuildConfig.ADMOB_REWARDED_ID).build(), new AdLoadCallback<RewardedAd>() {
            @Override
            public void onAdFailedToLoad(LoadAdError error) {
                done.accept("none");
            }

            @Override
            public void onAdLoaded(RewardedAd ad) {
                activity.runOnUiThread(() -> {
                    if (activity.isFinishing() || activity.isDestroyed()) {
                        done.accept("none");
                        return;
                    }
                    boolean[] earned = { false };
                    ad.setAdEventCallback(new RewardedAdEventCallback() {
                        @Override
                        public void onAdDismissedFullScreenContent() {
                            done.accept(earned[0] ? "earned" : "closed");
                        }

                        @Override
                        public void onAdFailedToShowFullScreenContent(FullScreenContentError error) {
                            done.accept("none");
                        }
                    });
                    ad.show(activity, reward -> earned[0] = true);
                });
            }
        });
    }
}
