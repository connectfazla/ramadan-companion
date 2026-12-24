package io.github.connectfazla.ramadancompanion;

import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(RamadanPlugin.class);
        super.onCreate(savedInstanceState);
        int green = Color.rgb(15, 63, 44);
        EdgeToEdge.enable(this, SystemBarStyle.dark(green), SystemBarStyle.dark(green));
        getWindow().getDecorView().setBackgroundColor(green);
    }
}
