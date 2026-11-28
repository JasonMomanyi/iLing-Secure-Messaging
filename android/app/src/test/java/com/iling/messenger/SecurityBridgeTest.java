package com.iling.messenger;

import android.view.inputmethod.EditorInfo;
import com.iling.messenger.security.PermissionMatrix;
import com.iling.messenger.security.ScreenSecurityBridge;
import com.iling.transport.TransportMode;
import org.junit.Test;
import java.util.List;

import static org.junit.Assert.*;

public class SecurityBridgeTest {
    @Test
    public void incognitoImeDisabledDoesNotAlterOptions() {
        int opts = ScreenSecurityBridge.resolveIncognitoImeOptions(EditorInfo.IME_ACTION_SEND, false);
        assertEquals(EditorInfo.IME_ACTION_SEND, opts);
    }

    @Test
    public void permissionMatrixIncludesRequiredEntries() {
        List<String> audioPerms = PermissionMatrix.permissionsForTransport(TransportMode.AUDIO_MODEM);
        assertTrue(audioPerms.contains(android.Manifest.permission.RECORD_AUDIO));
    }
}
