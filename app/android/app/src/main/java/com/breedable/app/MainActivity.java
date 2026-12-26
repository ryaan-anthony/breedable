package com.breedable.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(Nearby.class);
        registerPlugin(Safe.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
