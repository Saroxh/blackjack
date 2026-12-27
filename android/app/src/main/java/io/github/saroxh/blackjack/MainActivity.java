package io.github.saroxh.blackjack;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle state) {
        registerPlugin(Updater.class);
        super.onCreate(state);
    }
}
