package io.github.connectfazla.ramadancompanion;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import com.capacitorjs.plugins.localnotifications.LocalNotification;
import com.capacitorjs.plugins.localnotifications.LocalNotificationManager;
import com.capacitorjs.plugins.localnotifications.NotificationStorage;
import com.getcapacitor.CapConfig;
import com.getcapacitor.JSObject;
import java.util.Collections;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

// Keep the whole ordered month locally. Only the next alarm in each channel
// occupies an Android slot. A delayed dua cannot hold up an iftar alarm.
public class Reminders extends BroadcastReceiver {
    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("ramadan", Context.MODE_PRIVATE);
    }

    static boolean exact(AlarmManager manager) {
        return Build.VERSION.SDK_INT < 31 || manager.canScheduleExactAlarms();
    }

    static synchronized void replace(Context c, JSONArray items) throws JSONException {
        prefs(c).edit().putString("queue", items == null ? null : items.toString()).apply();
        arm(c, items == null ? new JSONArray() : items);
    }

    private static void arm(Context c, JSONArray items) throws JSONException {
        AlarmManager manager = c.getSystemService(AlarmManager.class);
        for (String channel : new String[]{"fast", "other"}) {
            PendingIntent alarm = PendingIntent.getBroadcast(c, 0, new Intent(c, Reminders.class).setAction(channel),
                PendingIntent.FLAG_IMMUTABLE);
            long at = 0;
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.getJSONObject(i);
                if (channel.equals(item.getString("channelId"))) {
                    at = item.getLong("at");
                    break;
                }
            }
            if (at == 0) {
                manager.cancel(alarm);
                continue;
            }
            if (exact(manager)) {
                try {
                    if (channel.equals("fast")) {
                        // Alarm clock events can wake from Doze even five minutes apart.
                        PendingIntent show = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class),
                            PendingIntent.FLAG_IMMUTABLE);
                        manager.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), alarm);
                    } else {
                        manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm);
                    }
                    continue;
                } catch (SecurityException revoked) {
                    // Access can change between the permission check and scheduling.
                }
            }
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm);
        }
    }

    private static synchronized void advance(Context c) throws Exception {
        String saved = prefs(c).getString("queue", null);
        if (saved == null) return;
        long now = System.currentTimeMillis();
        JSONArray queue = new JSONArray(saved), due = new JSONArray();
        while (queue.length() > 0 && queue.getJSONObject(0).getLong("at") <= now) {
            JSONObject item = (JSONObject) queue.remove(0);
            if (now < item.optLong("until", Long.MAX_VALUE) && now - item.getLong("at") < 600000) due.put(item);
        }
        replace(c, queue);
        if (due.length() == 0) return;
        LocalNotificationManager notifications = new LocalNotificationManager(
            new NotificationStorage(c), null, c, CapConfig.loadDefault(c));
        for (int i = 0; i < due.length(); i++) {
            JSONObject item = due.getJSONObject(i);
            // Reuse a slot per kind of alert, keeping simultaneous prayer and iftar taps distinct.
            item.put("id", 2 + (item.getString("tag").hashCode() & 0x3fffffff));
            LocalNotification notification = LocalNotification.Companion.buildNotificationFromJSObject(JSObject.fromJSONObject(item));
            notifications.schedule(null, Collections.singletonList(notification));
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            advance(context);
        } catch (Exception e) {
            android.util.Log.e("Ramadan", "Could not restore alarms", e);
        }
        RamadanWidget.refresh(context);
    }
}
