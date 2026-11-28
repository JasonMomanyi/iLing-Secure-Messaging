package com.iling.messenger.security;

import android.app.Activity;
import android.database.ContentObserver;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;

/**
 * Pure Java privacy bridge enforcing FLAG_SECURE, Android 14+ ScreenCaptureCallback,
 * MediaStore screenshot observer fallback on API 21-33, and IME incognito flags on API 26+.
 */
public final class ScreenSecurityBridge {
    public interface ScreenshotListener {
        void onScreenshotDetected();
    }

    private Activity.ScreenCaptureCallback api34Callback;
    private ContentObserver legacyObserver;

    public static void applyFlagSecure(Activity activity, boolean enabled) {
        if (activity == null) return;
        if (enabled) {
            activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        } else {
            activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        }
    }

    public static int resolveIncognitoImeOptions(int baseOptions, boolean incognitoEnabled) {
        if (incognitoEnabled && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return baseOptions | EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING;
        }
        return baseOptions;
    }

    public void registerScreenshotMonitor(Activity activity, ScreenshotListener listener) {
        if (activity == null || listener == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            if (api34Callback == null) {
                api34Callback = listener::onScreenshotDetected;
            }
            try {
                activity.registerScreenCaptureCallback(activity.getMainExecutor(), api34Callback);
            } catch (SecurityException ignored) {
            }
        } else {
            if (legacyObserver == null) {
                legacyObserver = new ContentObserver(new Handler(Looper.getMainLooper())) {
                    @Override
                    public void onChange(boolean selfChange, Uri uri) {
                        if (uri != null && uri.toString().toLowerCase().contains("screenshot")) {
                            listener.onScreenshotDetected();
                        }
                    }
                };
                try {
                    activity.getContentResolver().registerContentObserver(
                            MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                            true,
                            legacyObserver
                    );
                } catch (SecurityException ignored) {
                }
            }
        }
    }

    public void unregisterScreenshotMonitor(Activity activity) {
        if (activity == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && api34Callback != null) {
            try {
                activity.unregisterScreenCaptureCallback(api34Callback);
            } catch (IllegalStateException ignored) {
            }
        }
        if (legacyObserver != null) {
            try {
                activity.getContentResolver().unregisterContentObserver(legacyObserver);
            } catch (Exception ignored) {
            }
            legacyObserver = null;
        }
    }
}
