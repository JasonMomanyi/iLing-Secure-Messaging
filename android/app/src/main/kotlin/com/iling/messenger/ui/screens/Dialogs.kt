package com.iling.messenger.ui.screens

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.Bluetooth
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Wifi
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import com.iling.messenger.R
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.iling.messenger.data.DeveloperInfo
import com.iling.messenger.data.TransportDiagnostics
import com.iling.messenger.data.db.ContactEntity
import com.iling.messenger.security.PermissionMatrix
import com.iling.messenger.ui.components.OfflineQrCode
import com.iling.messenger.ui.components.QrCameraScanner
import com.iling.messenger.ui.theme.IlingColors
import com.iling.transport.TransportMode

@Composable
fun AddContactDialog(
    initialPairingUri: String?,
    myPairingUri: String,
    myFingerprint: String,
    onDismiss: () -> Unit,
    onAddFromUri: (uri: String, customAlias: String?) -> Unit,
    onAddManualKeys: (name: String, handle: String, x25519: String, ed25519: String, endpoint: String) -> Unit
) {
    val context = LocalContext.current
    val accent = MaterialTheme.colorScheme.primary
    var selectedTab by remember { mutableIntStateOf(0) }
    var pairingUriInput by remember(initialPairingUri) { mutableStateOf(initialPairingUri ?: "") }
    var aliasInput by remember { mutableStateOf("") }
    var advancedManual by remember { mutableStateOf(false) }
    var manualHandle by remember { mutableStateOf("@peer") }
    var manualX25519 by remember { mutableStateOf("") }
    var manualEd25519 by remember { mutableStateOf("") }
    var manualEndpoint by remember { mutableStateOf("") }
    var hasCameraPerm by remember { mutableStateOf(PermissionMatrix.hasCameraPermission(context)) }

    val cameraLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasCameraPerm = granted
    }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = IlingColors.DarkSurface,
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, accent.copy(alpha = 0.3f), RoundedCornerShape(16.dp))
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("NEW CONNECTION", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = IlingColors.TextMuted)
                    }
                }

                TabRow(selectedTabIndex = selectedTab, containerColor = IlingColors.DarkBg) {
                    Tab(selected = selectedTab == 0, onClick = { selectedTab = 0 }, text = { Text("PAIR", fontSize = 11.sp) })
                    Tab(selected = selectedTab == 1, onClick = { selectedTab = 1 }, text = { Text("SCAN QR", fontSize = 11.sp) })
                    Tab(selected = selectedTab == 2, onClick = { selectedTab = 2 }, text = { Text("MY CODE", fontSize = 11.sp) })
                }

                Spacer(Modifier.height(14.dp))

                when (selectedTab) {
                    0 -> {
                        Column(
                            modifier = Modifier.verticalScroll(rememberScrollState()),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            OutlinedTextField(
                                value = aliasInput,
                                onValueChange = { aliasInput = it },
                                label = { Text("Alias (optional)") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )

                            if (!advancedManual) {
                                OutlinedTextField(
                                    value = pairingUriInput,
                                    onValueChange = { pairingUriInput = it },
                                    label = { Text("Paste iling://v1/pair?... link") },
                                    minLines = 3,
                                    maxLines = 4,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("input_pairing_uri")
                                )
                                Button(
                                    onClick = { onAddFromUri(pairingUriInput, aliasInput.ifBlank { null }) },
                                    enabled = pairingUriInput.isNotBlank(),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("btn_pair_submit")
                                ) {
                                    Text("Initiate Encrypted Handshake")
                                }
                            } else {
                                OutlinedTextField(
                                    value = manualHandle,
                                    onValueChange = { manualHandle = it },
                                    label = { Text("Handle") },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth()
                                )
                                OutlinedTextField(
                                    value = manualX25519,
                                    onValueChange = { manualX25519 = it },
                                    label = { Text("X25519 Public Key (Base64)") },
                                    modifier = Modifier.fillMaxWidth()
                                )
                                OutlinedTextField(
                                    value = manualEd25519,
                                    onValueChange = { manualEd25519 = it },
                                    label = { Text("Ed25519 Public Key (Base64)") },
                                    modifier = Modifier.fillMaxWidth()
                                )
                                OutlinedTextField(
                                    value = manualEndpoint,
                                    onValueChange = { manualEndpoint = it },
                                    label = { Text("Optional LAN IP:Port or Relay URL") },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Button(
                                    onClick = {
                                        onAddManualKeys(
                                            aliasInput.ifBlank { "Operative" },
                                            manualHandle,
                                            manualX25519,
                                            manualEd25519,
                                            manualEndpoint
                                        )
                                    },
                                    enabled = manualX25519.isNotBlank() && manualEd25519.isNotBlank(),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text("Import Keys & Pair")
                                }
                            }

                            TextButton(onClick = { advancedManual = !advancedManual }) {
                                Text(if (advancedManual) "Use Pairing Link instead" else "Enter Raw X25519/Ed25519 Keys")
                            }
                        }
                    }

                    1 -> {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            if (hasCameraPerm) {
                                Box(
                                    modifier = Modifier
                                        .size(250.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .border(2.dp, accent, RoundedCornerShape(12.dp))
                                ) {
                                    QrCameraScanner(
                                        onCodeScanned = { code ->
                                            pairingUriInput = code
                                            onAddFromUri(code, null)
                                        },
                                        modifier = Modifier.fillMaxSize()
                                    )
                                }
                                Spacer(Modifier.height(8.dp))
                                Text(
                                    "Point camera at another device's My Code QR",
                                    color = IlingColors.TextMuted,
                                    fontSize = 12.sp
                                )
                            } else {
                                Text(
                                    "Camera permission is required to scan peer QR codes offline.",
                                    color = IlingColors.TextSecondary,
                                    textAlign = TextAlign.Center,
                                    fontSize = 13.sp
                                )
                                Spacer(Modifier.height(12.dp))
                                Button(onClick = { cameraLauncher.launch(Manifest.permission.CAMERA) }) {
                                    Text("Grant Camera Permission")
                                }
                            }
                        }
                    }

                    2 -> {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            OfflineQrCode(content = myPairingUri, size = 200.dp)
                            Text("YOUR DEVICE FINGERPRINT", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                            Text(
                                text = myFingerprint,
                                color = accent,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp
                            )
                            val webInviteUrl = "https://iling-secure-v1.pages.dev/?pair=" +
                                java.net.URLEncoder.encode(myPairingUri, "UTF-8")
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(onClick = { copyToClipboard(context, "iLing Pair Link", myPairingUri) }) {
                                    Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(15.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("iling://", fontSize = 11.sp)
                                }
                                OutlinedButton(onClick = { copyToClipboard(context, "iLing Web Invite", webInviteUrl) }) {
                                    Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(15.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Web Link", fontSize = 11.sp)
                                }
                                Button(onClick = {
                                    val share = Intent(Intent.ACTION_SEND).apply {
                                        type = "text/plain"
                                        putExtra(Intent.EXTRA_TEXT, webInviteUrl)
                                    }
                                    context.startActivity(Intent.createChooser(share, "Share iLing Invite"))
                                }) {
                                    Icon(Icons.Default.Share, contentDescription = null, modifier = Modifier.size(15.dp))
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun CreateGroupDialog(
    contacts: List<ContactEntity>,
    onDismiss: () -> Unit,
    onCreate: (name: String, adminBurnLimitMs: Long, memberHashes: List<String>) -> Unit
) {
    var groupName by remember { mutableStateOf("") }
    var burnLimitMs by remember { mutableLongStateOf(3_600_000L) }
    var selected by remember { mutableStateOf(setOf<String>()) }
    val limits = listOf(
        60_000L to "1 Min",
        3_600_000L to "1 Hour",
        86_400_000L to "1 Day",
        604_800_000L to "1 Week"
    )

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = IlingColors.DarkSurface,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Initialize Secure Group", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                Text("Messages encrypt separately per member and obey max burn policy.", color = IlingColors.TextMuted, fontSize = 12.sp)

                OutlinedTextField(
                    value = groupName,
                    onValueChange = { groupName = it },
                    label = { Text("Group Name") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Text("ADMIN BURN LIMIT", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    limits.forEach { (ms, label) ->
                        val active = burnLimitMs == ms
                        Surface(
                            onClick = { burnLimitMs = ms },
                            shape = RoundedCornerShape(8.dp),
                            color = if (active) MaterialTheme.colorScheme.primary else IlingColors.DarkBg
                        ) {
                            Text(
                                label,
                                color = Color.White,
                                fontSize = 11.sp,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)
                            )
                        }
                    }
                }

                Text("MEMBERS (${selected.size})", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(max = 180.dp)
                        .verticalScroll(rememberScrollState())
                ) {
                    if (contacts.isEmpty()) {
                        Text("No contacts paired yet.", color = IlingColors.TextMuted, fontSize = 12.sp)
                    } else {
                        contacts.forEach { c ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        selected = if (selected.contains(c.recipientHash)) {
                                            selected - c.recipientHash
                                        } else {
                                            selected + c.recipientHash
                                        }
                                    }
                                    .padding(vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Checkbox(
                                    checked = selected.contains(c.recipientHash),
                                    onCheckedChange = { checked ->
                                        selected = if (checked) selected + c.recipientHash else selected - c.recipientHash
                                    }
                                )
                                Column {
                                    Text(c.name, color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                                    Text(c.fingerprint, color = IlingColors.TextMuted, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
                                }
                            }
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(onClick = onDismiss, modifier = Modifier.weight(1f)) { Text("Cancel") }
                    Button(
                        onClick = { onCreate(groupName, burnLimitMs, selected.toList()) },
                        enabled = groupName.isNotBlank(),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Create Group")
                    }
                }
            }
        }
    }
}

@Composable
fun TransportNetworkDialog(
    diagnostics: TransportDiagnostics,
    currentRelayUrl: String,
    contacts: List<ContactEntity>,
    onSelectTransport: (TransportMode) -> Unit,
    onUpdateRelayUrl: (String) -> Unit,
    onToggleLocalRelay: (Boolean) -> Unit,
    onTestRelay: () -> Unit,
    onRegisterManualLanPeer: (recipientHash: String, host: String, port: Int) -> Unit,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    val accent = MaterialTheme.colorScheme.primary
    var relayDraft by remember(currentRelayUrl) { mutableStateOf(currentRelayUrl) }
    var lanHost by remember { mutableStateOf("") }
    var lanPort by remember { mutableStateOf("") }
    var selectedContactHash by remember(contacts) {
        mutableStateOf(contacts.firstOrNull()?.recipientHash ?: "")
    }

    val permLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = IlingColors.DarkSurface,
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, accent.copy(alpha = 0.3f), RoundedCornerShape(16.dp))
        ) {
            Column(
                modifier = Modifier
                    .padding(16.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("Network Layer", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                        Text(diagnostics.statusText, color = accent, fontSize = 11.sp, fontFamily = FontFamily.Monospace)
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = IlingColors.TextMuted)
                    }
                }

                TransportMode.entries.forEach { mode ->
                    val active = diagnostics.activeMode == mode
                    val icon = when (mode) {
                        TransportMode.INTERNET_RELAY -> Icons.Default.Public
                        TransportMode.LAN_P2P -> Icons.Default.Wifi
                        TransportMode.BLE_MESH -> Icons.Default.Bluetooth
                        TransportMode.AUDIO_MODEM -> Icons.Default.GraphicEq
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (active) accent.copy(alpha = 0.14f) else IlingColors.DarkBg)
                            .border(1.dp, if (active) accent else IlingColors.DarkDivider, RoundedCornerShape(12.dp))
                            .clickable {
                                val missing = PermissionMatrix.missingPermissions(
                                    context,
                                    PermissionMatrix.permissionsForTransport(mode)
                                )
                                if (missing.isNotEmpty()) {
                                    permLauncher.launch(missing)
                                }
                                onSelectTransport(mode)
                            }
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(if (active) accent else IlingColors.DarkSurface),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(icon, contentDescription = null, tint = Color.White, modifier = Modifier.size(19.dp))
                        }
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(mode.displayName, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            Text("${mode.subtitle} • ${mode.latencyHint}", color = IlingColors.TextMuted, fontSize = 11.sp)
                        }
                        if (active) {
                            Icon(Icons.Default.Check, contentDescription = "Active", tint = accent)
                        }
                    }
                }

                // Blind-Drop Relay URL + Embedded Relay Host Toggle
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(IlingColors.DarkBg)
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text("BLIND-DROP RELAY CONFIG", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    OutlinedTextField(
                        value = relayDraft,
                        onValueChange = { relayDraft = it },
                        label = { Text("Relay URL (Cloudflare D1 / LAN)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { onUpdateRelayUrl(relayDraft) }, modifier = Modifier.weight(1f)) {
                            Text("Save URL", fontSize = 12.sp)
                        }
                        OutlinedButton(onClick = onTestRelay, modifier = Modifier.weight(1f)) {
                            Text("Ping Relay", fontSize = 12.sp)
                        }
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Host Local Blind-Drop Relay", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                            Text(
                                "Other devices on Wi-Fi connect to http://${diagnostics.deviceLanIp}:${diagnostics.localRelayPort}",
                                color = IlingColors.TextMuted,
                                fontSize = 10.sp
                            )
                        }
                        Switch(
                            checked = diagnostics.localRelayRunning,
                            onCheckedChange = onToggleLocalRelay
                        )
                    }
                }

                // LAN Direct Socket Diagnostics
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(IlingColors.DarkBg)
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        "LAN P2P TCP PORT: ${diagnostics.lanListeningPort} (IP: ${diagnostics.deviceLanIp})",
                        color = IlingColors.TextSecondary,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 10.sp
                    )
                    if (contacts.isNotEmpty()) {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            OutlinedTextField(
                                value = lanHost,
                                onValueChange = { lanHost = it },
                                label = { Text("Peer IP") },
                                singleLine = true,
                                modifier = Modifier.weight(1.4f)
                            )
                            OutlinedTextField(
                                value = lanPort,
                                onValueChange = { lanPort = it },
                                label = { Text("Port") },
                                singleLine = true,
                                modifier = Modifier.weight(0.8f)
                            )
                        }
                        OutlinedButton(
                            onClick = {
                                val port = lanPort.toIntOrNull()
                                if (selectedContactHash.isNotBlank() && lanHost.isNotBlank() && port != null) {
                                    onRegisterManualLanPeer(selectedContactHash, lanHost.trim(), port)
                                }
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Pin Peer LAN Endpoint", fontSize = 12.sp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun VerifySafetyNumberDialog(
    contact: ContactEntity,
    safetyNumber: String,
    onVerify: (Boolean) -> Unit,
    onDismiss: () -> Unit
) {
    val accent = MaterialTheme.colorScheme.primary
    Dialog(onDismissRequest = onDismiss) {
        Surface(shape = RoundedCornerShape(16.dp), color = IlingColors.DarkSurface, modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(18.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("Verify Safety Number", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                Text(
                    "Compare these numbers with ${contact.name} over a separate trusted channel or in person:",
                    color = IlingColors.TextSecondary,
                    fontSize = 12.sp,
                    textAlign = TextAlign.Center
                )
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(IlingColors.DarkBg)
                        .border(1.dp, accent.copy(alpha = 0.4f), RoundedCornerShape(10.dp))
                        .padding(14.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = safetyNumber,
                        color = Color.White,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        textAlign = TextAlign.Center,
                        lineHeight = 24.sp
                    )
                }
                Text(
                    "Fingerprint: ${contact.fingerprint}",
                    color = accent,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(onClick = onDismiss, modifier = Modifier.weight(1f)) { Text("Close") }
                    Button(
                        onClick = { onVerify(!contact.verified) },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (contact.verified) IlingColors.StateDanger else IlingColors.StateSuccess
                        ),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(if (contact.verified) "Clear Verified" else "Mark Verified")
                    }
                }
            }
        }
    }
}

@Composable
fun OnboardingGuideDialog(onClose: () -> Unit) {
    val accent = MaterialTheme.colorScheme.primary
    Dialog(
        onDismissRequest = onClose,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            color = IlingColors.DarkSurface,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .padding(16.dp)
                .fillMaxSize()
                .border(1.dp, accent.copy(alpha = 0.35f), RoundedCornerShape(16.dp))
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(IlingColors.DarkBg)
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Image(
                            painter = painterResource(R.drawable.iling_brand_dark),
                            contentDescription = "iLing",
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .size(42.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(IlingColors.DarkSurface)
                                .padding(3.dp)
                        )
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text("iLing Operator's Manual", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                            Text("Speak Without Footprints", color = IlingColors.TextMuted, fontSize = 12.sp)
                        }
                    }
                    IconButton(onClick = onClose) {
                        Icon(Icons.Default.Close, contentDescription = "Close Guide", tint = IlingColors.TextSecondary)
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .verticalScroll(rememberScrollState())
                        .padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    Image(
                        painter = painterResource(R.drawable.iling_hero_banner),
                        contentDescription = "iLing Circuit Shield",
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(148.dp)
                            .clip(RoundedCornerShape(12.dp))
                    )
                    GuideCard(
                        title = "1. Zero-Trust Cryptographic Identity",
                        body = "iLing generates local X25519 + Ed25519 keypairs inside hardware-backed Android Keystore (with API 21 compatibility fallback). No phone number, email, or central account exists."
                    )
                    GuideCard(
                        title = "2. Sealed-Sender Blind-Drop Protocol",
                        body = "Outgoing messages derive ephemeral ECDH secrets + HKDF-SHA256 + AES-256-GCM AEAD + Ed25519 signatures. The relay sees only SHA-256 mailbox hashes and encrypted blobs—never raw keys or sender identity."
                    )
                    GuideCard(
                        title = "3. Multi-Transport Resilience",
                        body = "Switch seamlessly between Internet Blind-Drop Relays (Cloudflare D1 or built-in LAN Host Relay), zero-server Wi-Fi LAN NSD P2P sockets, offline Bluetooth LE Mesh, and Air-Gapped Audio FSK Modem."
                    )
                    GuideCard(
                        title = "4. Enforced Ephemeral Burn & Screen Security",
                        body = "Every chat and group obeys strict self-destruct timers purged from encrypted SQLCipher storage. FLAG_SECURE, ScreenCaptureCallback alerts, and Incognito Keyboard flags protect data on-screen."
                    )
                    GuideCard(
                        title = "5. iLing Pro & Direct M-Pesa / Card Support",
                        body = "Upgrade from 10 KES ($0.08) via Safaricom M-Pesa (test merchant 0794463828), Airtel Money, Visa/Mastercard, PayPal, or Crypto to unlock 1.2s priority sync and 5s/10s Stealth Burn."
                    )
                    val ctx = LocalContext.current
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(IlingColors.DarkBg)
                            .border(1.dp, accent.copy(alpha = 0.35f), RoundedCornerShape(12.dp))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("Developer: ${DeveloperInfo.NAME}", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        Text(
                            "Website: ${DeveloperInfo.WEBSITE_DISPLAY}",
                            color = accent,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 12.sp,
                            modifier = Modifier.clickable {
                                runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(DeveloperInfo.WEBSITE_URL))) }
                            }
                        )
                        Text(
                            "Discord Profile (ID ${DeveloperInfo.DISCORD_USER_ID}) ↗",
                            color = accent,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 12.sp,
                            modifier = Modifier.clickable {
                                runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(DeveloperInfo.DISCORD_PROFILE_URL))) }
                            }
                        )
                        Text(
                            "Discord Server: ${DeveloperInfo.DISCORD_SERVER_URL} ↗",
                            color = accent,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 12.sp,
                            modifier = Modifier.clickable {
                                runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(DeveloperInfo.DISCORD_SERVER_URL))) }
                            }
                        )
                    }
                }

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(IlingColors.DarkBg)
                        .padding(16.dp)
                ) {
                    Button(
                        onClick = onClose,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("btn_close_guide")
                    ) {
                        Text("Close Guide & Enter Secure Channel")
                    }
                }
            }
        }
    }
}

@Composable
private fun GuideCard(title: String, body: String) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(IlingColors.DarkBg)
            .border(1.dp, IlingColors.DarkDivider, RoundedCornerShape(12.dp))
            .padding(14.dp)
    ) {
        Text(title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
        Spacer(Modifier.height(6.dp))
        Text(body, color = IlingColors.TextSecondary, fontSize = 13.sp, lineHeight = 19.sp)
    }
}

private fun copyToClipboard(context: Context, label: String, text: String) {
    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
    cm?.setPrimaryClip(ClipData.newPlainText(label, text))
}
