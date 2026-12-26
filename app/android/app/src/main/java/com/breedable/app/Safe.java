package com.breedable.app;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Keeps the player's key in the app's own private storage, which no other app can read. Backups are off, so it never leaves the phone (PRV-001).
@CapacitorPlugin(name = "Safe")
public class Safe extends Plugin {

    private SharedPreferences store() {
        return getContext().getSharedPreferences("safe", Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void get(PluginCall call) {
        call.resolve(new JSObject().put("value", store().getString("key", null)));
    }

    @PluginMethod
    public void set(PluginCall call) {
        if (store().edit().putString("key", call.getString("value")).commit()) call.resolve();
        else call.reject("not saved");
    }
}
