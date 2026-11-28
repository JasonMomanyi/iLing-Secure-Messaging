package com.iling.messenger.security;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.iling.transport.TransportMode;
import com.iling.transport.android.AndroidTransportCapability;
import java.util.ArrayList;
import java.util.List;

/**
 * Pure Java permission matrix resolving runtime permissions cleanly across Android 5.0-16 (API 21-36).
 */
public final class PermissionMatrix {
    private PermissionMatrix() {}

    public static boolean hasCameraPermission(Context context) {
        return ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA)
                == PackageManager.PERMISSION_GRANTED;
    }

    public static List<String> permissionsForTransport(TransportMode mode) {
        List<String> perms = new ArrayList<>();
        if (mode == TransportMode.BLE_MESH) {
            perms.addAll(AndroidTransportCapability.requiredBlePermissions());
        } else if (mode == TransportMode.LAN_P2P) {
            perms.addAll(AndroidTransportCapability.requiredLanPermissions());
        } else if (mode == TransportMode.AUDIO_MODEM) {
            perms.add(Manifest.permission.RECORD_AUDIO);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            perms.add(Manifest.permission.POST_NOTIFICATIONS);
        }
        return perms;
    }

    public static String[] missingPermissions(Context context, List<String> candidates) {
        List<String> missing = new ArrayList<>();
        for (String perm : candidates) {
            if (ContextCompat.checkSelfPermission(context, perm) != PackageManager.PERMISSION_GRANTED) {
                missing.add(perm);
            }
        }
        return missing.toArray(new String[0]);
    }
}
