package io.github.connectfazla.ramadancompanion;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.print.PrintManager;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.OutputStream;
import java.nio.file.Files;
import java.util.Locale;

@CapacitorPlugin(name = "Ramadan")
public class RamadanPlugin extends Plugin {
    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(new JSObject().put("enabled", Reminders.prefs(getContext()).contains("queue")));
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        try {
            Reminders.replace(getContext(), call.getBoolean("enabled", false) ? call.getArray("notifications") : null);
            call.resolve();
        } catch (Exception e) {
            call.reject("schedule", e);
        }
    }

    @PluginMethod
    public void widget(PluginCall call) {
        Reminders.prefs(getContext()).edit().putString("widget", call.getObject("data").toString()).apply();
        RamadanWidget.refresh(getContext());
        call.resolve();
    }

    @PluginMethod
    public void settings(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("settings", e);
        }
    }

    @PluginMethod
    public void adStatus(PluginCall call) {
        call.resolve(new JSObject().put("on", OptionalAd.available()));
    }

    @PluginMethod
    public void watchAd(PluginCall call) {
        if (!OptionalAd.available()) {
            call.resolve(new JSObject().put("result", "none"));
            return;
        }
        getActivity().runOnUiThread(() ->
            OptionalAd.show(getActivity(), result -> call.resolve(new JSObject().put("result", result))));
    }

    @PluginMethod
    public void adChoices(PluginCall call) {
        getActivity().runOnUiThread(() ->
            OptionalAd.choices(getActivity(), needed -> call.resolve(new JSObject().put("needed", needed))));
    }

    @PluginMethod
    public void print(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                PrintManager printer = getActivity().getSystemService(PrintManager.class);
                if (printer == null) {
                    call.unavailable("print");
                    return;
                }
                Configuration config = new Configuration(getContext().getResources().getConfiguration());
                config.setLocale(Locale.forLanguageTag(call.getString("lang", "en")));
                String title = getContext().createConfigurationContext(config).getString(R.string.app_name);
                printer.print(title, getBridge().getWebView().createPrintDocumentAdapter(title), null);
                call.resolve();
            } catch (RuntimeException e) {
                call.reject("print", e);
            }
        });
    }

    // The system picker lets the user keep a permanent copy without storage access.
    @PluginMethod
    public void save(PluginCall call) {
        String name = call.getString("filename", "");
        if (name.isEmpty() || !name.equals(new File(name).getName())) {
            call.reject("filename");
            return;
        }
        Intent picker = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("mime")).putExtra(Intent.EXTRA_TITLE, name);
        try {
            startActivityForResult(call, picker, "saved");
        } catch (RuntimeException e) {
            call.reject("save", e);
        }
    }

    @ActivityCallback
    private void saved(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            call.reject("cancel", "declined");
            return;
        }
        getBridge().execute(() -> {
            File file = new File(getContext().getCacheDir(), "exports/" + call.getString("filename"));
            try (OutputStream out = getContext().getContentResolver().openOutputStream(data.getData())) {
                Files.copy(file.toPath(), out);
            } catch (Exception e) {
                call.reject("save", e);
                return;
            }
            call.resolve();
        });
    }
}
