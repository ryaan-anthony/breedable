package com.breedable.app;

import android.Manifest;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

// Asks for Nearby devices, then for Bluetooth to be on. Never location (ENC-016). It does not look for anyone yet.
@CapacitorPlugin(
    name = "Nearby",
    permissions = @Permission(
        alias = "nearby",
        strings = { Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_ADVERTISE, Manifest.permission.BLUETOOTH_CONNECT }
    )
)
public class Nearby extends Plugin {

    private BluetoothAdapter adapter() {
        BluetoothManager m = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        return m == null || !getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE) ? null : m.getAdapter();
    }

    private String now() {
        BluetoothAdapter a = adapter();
        if (a == null) return "none";
        PermissionState p = getPermissionState("nearby");
        if (p == PermissionState.DENIED) return "no";
        if (p != PermissionState.GRANTED) return "ask";
        return a.isEnabled() ? "on" : "off";
    }

    private void answer(PluginCall call) {
        if (call != null) call.resolve(new JSObject().put("state", now()));
    }

    @PluginMethod
    public void state(PluginCall call) {
        answer(call);
    }

    @PluginMethod
    public void ask(PluginCall call) {
        String s = now();
        if (s.equals("ask") || s.equals("no")) requestPermissionForAlias("nearby", call, "allowed");
        else if (s.equals("off")) turnOn(call);
        else answer(call);
    }

    @PermissionCallback
    private void allowed(PluginCall call) {
        if (now().equals("off")) turnOn(call);
        else answer(call);
    }

    private void turnOn(PluginCall call) {
        startActivityForResult(call, new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), "turned");
    }

    @ActivityCallback
    private void turned(PluginCall call, ActivityResult result) {
        answer(call);
    }

    @PluginMethod
    public void settings(PluginCall call) {
        getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null)));
        answer(call);
    }
}
