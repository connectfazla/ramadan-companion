package io.github.connectfazla.ramadancompanion;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.ZoneId;
import org.json.JSONObject;

public class RamadanWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager manager, int[] ids) { refresh(c); }
    @Override public void onDisabled(Context c) { refresh(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) { refresh(c); }

    static synchronized void refresh(Context c) {
        AppWidgetManager widgets = AppWidgetManager.getInstance(c);
        if (widgets == null) return;
        int[] ids = widgets.getAppWidgetIds(new ComponentName(c, RamadanWidget.class));
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent update = PendingIntent.getBroadcast(c, 0,
            new Intent(c, Reminders.class).setAction("widget"), PendingIntent.FLAG_IMMUTABLE);
        alarms.cancel(update);
        if (ids.length == 0) return;

        RemoteViews views = new RemoteViews(c.getPackageName(), R.layout.widget);
        views.setOnClickPendingIntent(R.id.widget, PendingIntent.getActivity(c, 0,
            new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE));
        views.setViewVisibility(R.id.details, View.GONE);
        views.setTextViewText(R.id.city, c.getString(R.string.open_app));
        try {
            JSONObject data = new JSONObject(Reminders.prefs(c).getString("widget", "{}"));
            views.setTextViewText(R.id.city, data.optString("open", c.getString(R.string.open_app)));
            if (data.has("days")) {
                ZoneId zone = ZoneId.of(data.getString("tz"));
                LocalDate today = LocalDate.now(zone);
                JSONObject days = data.getJSONObject("days");
                JSONObject day = days.optJSONObject(today.toString());
                JSONObject tomorrow = days.optJSONObject(today.plusDays(1).toString());
                long now = System.currentTimeMillis();
                long next = today.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
                if (day != null) {
                    boolean after = now >= day.getLong("iftar");
                    boolean morning = after || now < day.getLong("sahari");
                    JSONObject target = after ? tomorrow : day;
                    if (target != null) {
                        long event = target.getLong(morning ? "sahari" : "iftar");
                        next = Math.min(next, event);
                        views.setTextViewText(R.id.city, data.getString("city"));
                        views.setTextViewText(R.id.morning, data.getString("sahari") + "  " + day.getString("morning"));
                        views.setTextViewText(R.id.evening, data.getString("iftar") + "  " + day.getString("evening"));
                        views.setTextViewText(R.id.next, data.getString(morning ? "sahari" : "iftar") + "  " +
                            target.getString(morning ? "morning" : "evening"));
                        String before = day.getString("before");
                        views.setTextViewText(R.id.before, before);
                        views.setViewVisibility(R.id.before, before.isEmpty() ? View.GONE : View.VISIBLE);
                        views.setChronometerCountDown(R.id.countdown, true);
                        views.setChronometer(R.id.countdown, SystemClock.elapsedRealtime() + event - now, null, true);
                        views.setViewVisibility(R.id.details, View.VISIBLE);
                    }
                }
                // A non-wakeup alarm only advances the display. Chronometer ticks in the launcher.
                if (day != null || tomorrow != null) {
                    if (Reminders.exact(alarms)) alarms.setExact(AlarmManager.RTC, next, update);
                    else alarms.set(AlarmManager.RTC, next, update);
                }
            }
        } catch (Exception ignored) {
            views.setViewVisibility(R.id.details, View.GONE);
        }
        widgets.updateAppWidget(ids, views);
    }
}
