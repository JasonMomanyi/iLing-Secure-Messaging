package com.iling.messenger.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.iling.messenger.data.AccentPreset
import com.iling.messenger.data.DecorationPreset
import com.iling.messenger.data.DeveloperInfo
import com.iling.messenger.data.FontStyle
import com.iling.messenger.data.PrivacyNetworkState
import com.iling.messenger.data.FeatureCatalog
import com.iling.messenger.data.FeatureId
import com.iling.messenger.data.ProEntitlementState
import com.iling.messenger.data.ThemeState
import com.iling.messenger.data.UserProfileState
import com.iling.messenger.data.WallpaperPreset
import com.iling.messenger.privacy.TorProxyUiState
import com.iling.messenger.ui.components.CommunityIconStrip
import com.iling.messenger.ui.theme.IlingColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(
    profile: UserProfileState,
    proState: ProEntitlementState,
    theme: ThemeState,
    privacy: PrivacyNetworkState,
    myFingerprint: String,
    myRecipientHash: String,
    myPairingUri: String = DeveloperInfo.WEB_ORIGIN,
    telegramRefCode: String = "ILNG-TG-SECURE",
    torState: TorProxyUiState = TorProxyUiState(),
    onBack: () -> Unit,
    onOpenPro: () -> Unit,
    onUpdateProfile: (name: String, handle: String, status: String, colorHex: Long) -> Unit,
    onSelectAccent: (AccentPreset) -> Unit,
    onSelectDecoration: (DecorationPreset) -> Unit,
    onSelectFont: (FontStyle) -> Unit,
    onSelectWallpaper: (WallpaperPreset) -> Unit,
    onToggleIncognito: (Boolean) -> Unit,
    onToggleScreenSecurity: (Boolean) -> Unit,
    onToggleBiometric: (Boolean) -> Unit,
    onChangeDefaultBurn: (Long) -> Unit,
    onUpdateRelayUrl: (String) -> Unit,
    onUpdateBackupRelayUrl: (String) -> Unit = {},
    onSetVaultPin: (String) -> Unit = {},
    onActivateDecoy: () -> Unit = {},
    onRotateIdentity: () -> Unit = {},
    onOpenTorProxy: () -> Unit = {},
    onOpenBrowser: () -> Unit = {},
    onToggleBrowserHttps: (Boolean) -> Unit = {},
    onToggleBrowserTrackers: (Boolean) -> Unit = {},
    onToggleExifScrub: (Boolean) -> Unit = {},
    onExportBackup: (String) -> Result<String>,
    onImportBackup: (String, String) -> Result<Unit>,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val accent = MaterialTheme.colorScheme.primary
    var name by remember(profile.name) { mutableStateOf(profile.name) }
    var handle by remember(profile.handle) { mutableStateOf(profile.handle) }
    var status by remember(profile.status) { mutableStateOf(profile.status) }
    var relayUrl by remember(privacy.relayUrl) { mutableStateOf(privacy.relayUrl) }
    var backupRelayUrl by remember(privacy.backupRelayUrl) { mutableStateOf(privacy.backupRelayUrl) }
    var vaultPin by remember(privacy.vaultPinHash) { mutableStateOf(privacy.vaultPinHash) }
    var backupPassphrase by remember { mutableStateOf("") }
    var backupBlob by remember { mutableStateOf("") }
    var backupMessage by remember { mutableStateOf<String?>(null) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(IlingColors.DarkBg)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(IlingColors.DarkSurface)
                .padding(horizontal = 8.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = Color.White)
            }
            Text("Settings & Security", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp)
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(20.dp)
        ) {
            // iLing Pro & Max Subscription
            SettingsSection("ILING PRO & MAX", Color(0xFF38BDF8)) {
                Text(
                    text = if (proState.isProActive) {
                        "${proState.planLabel} Active • License ${proState.licenseKey.ifBlank { proState.tier.uppercase() }}"
                    } else {
                        "Pro (KES 200 one-time) unlocks 1.2s priority sync, 256B padding, 5s/10s burn & Decoy Lock. Max (KES 800/yr) adds Active Developer Support, Secret Vault PIN & key rotation."
                    },
                    color = IlingColors.TextSecondary,
                    fontSize = 12.sp,
                    lineHeight = 17.sp
                )
                Button(
                    onClick = onOpenPro,
                    colors = androidx.compose.material3.ButtonDefaults.buttonColors(
                        containerColor = if (proState.isMaxActive) Color(0xFF38BDF8) else Color(0xFFFACC15),
                        contentColor = Color(0xFF0F172A)
                    ),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = if (proState.isProActive) "Manage License & Max Support" else "Pay with M-Pesa STK",
                        fontWeight = FontWeight.Black,
                        fontSize = 12.sp
                    )
                }
            }

            // Identity Section
            SettingsSection("MY IDENTITY", accent) {
                OutlinedTextField(
                    value = name,
                    onValueChange = {
                        name = it
                        onUpdateProfile(it, handle, status, profile.avatarColorHex)
                    },
                    label = { Text("Display Name") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = handle,
                        onValueChange = {
                            handle = it
                            onUpdateProfile(name, it, status, profile.avatarColorHex)
                        },
                        label = { Text("Handle") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = status,
                        onValueChange = {
                            status = it
                            onUpdateProfile(name, handle, it, profile.avatarColorHex)
                        },
                        label = { Text("Status") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }

                Text("AVATAR COLOR", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    IlingColors.AvatarPalette.forEach { hex ->
                        val selected = profile.avatarColorHex == hex
                        Box(
                            modifier = Modifier
                                .size(30.dp)
                                .clip(CircleShape)
                                .background(Color(hex))
                                .border(2.dp, if (selected) Color.White else Color.Transparent, CircleShape)
                                .clickable { onUpdateProfile(name, handle, status, hex) }
                        )
                    }
                }

                Text("PUBLIC KEY FINGERPRINT (Ed25519 + X25519)", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .background(IlingColors.DarkBg)
                        .padding(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        myFingerprint,
                        color = accent,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 13.sp,
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(onClick = { copyText(context, "Fingerprint", myFingerprint) }) {
                        Icon(Icons.Default.ContentCopy, contentDescription = "Copy", tint = IlingColors.TextSecondary)
                    }
                }

                Text(
                    "Blind-Drop Mailbox Hash: ${myRecipientHash.take(24)}...",
                    color = IlingColors.TextMuted,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp
                )
            }

            // Encrypted Identity Backup
            SettingsSection("ENCRYPTED KEY BACKUP", accent) {
                OutlinedTextField(
                    value = backupPassphrase,
                    onValueChange = { backupPassphrase = it },
                    label = { Text("Backup Passphrase") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = backupBlob,
                    onValueChange = { backupBlob = it },
                    label = { Text("Encrypted Key Blob (Base64)") },
                    maxLines = 3,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = {
                            onExportBackup(backupPassphrase).onSuccess {
                                backupBlob = it
                                copyText(context, "iLing Key Backup", it)
                                backupMessage = "Encrypted backup exported & copied."
                            }.onFailure { backupMessage = it.message }
                        },
                        enabled = backupPassphrase.length >= 4,
                        modifier = Modifier.weight(1f)
                    ) { Text("Export", fontSize = 12.sp) }

                    OutlinedButton(
                        onClick = {
                            onImportBackup(backupBlob, backupPassphrase).onSuccess {
                                backupMessage = "Identity restored successfully!"
                            }.onFailure { backupMessage = "Restore failed: ${it.message}" }
                        },
                        enabled = backupPassphrase.isNotEmpty() && backupBlob.isNotBlank(),
                        modifier = Modifier.weight(1f)
                    ) { Text("Restore", fontSize = 12.sp) }
                }
                if (backupMessage != null) {
                    Text(backupMessage!!, color = accent, fontSize = 12.sp)
                }
            }

            // Appearance Section
            SettingsSection("APPEARANCE", accent) {
                Text("SYSTEM ACCENT", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    AccentPreset.entries.forEach { preset ->
                        val active = theme.accent == preset
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(IlingColors.accentColor(preset))
                                .border(2.dp, if (active) Color.White else Color.Transparent, CircleShape)
                                .clickable { onSelectAccent(preset) },
                            contentAlignment = Alignment.Center
                        ) {
                            if (active) Icon(Icons.Default.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                        }
                    }
                }

                Text("UI DECORATIONS", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    DecorationPreset.entries.forEach { dec ->
                        val active = theme.decoration == dec
                        Surface(
                            onClick = { onSelectDecoration(dec) },
                            shape = RoundedCornerShape(10.dp),
                            color = IlingColors.DarkBg,
                            modifier = Modifier.border(1.dp, if (active) accent else IlingColors.DarkDivider, RoundedCornerShape(10.dp))
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(dec.emoji, fontSize = 14.sp)
                                Spacer(Modifier.width(5.dp))
                                Text(dec.label, color = if (active) accent else Color.White, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }

                Text("TYPOGRAPHY", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    FontStyle.entries.forEach { f ->
                        val active = theme.font == f
                        Surface(
                            onClick = { onSelectFont(f) },
                            shape = RoundedCornerShape(8.dp),
                            color = if (active) accent else IlingColors.DarkBg,
                            modifier = Modifier.weight(1f)
                        ) {
                            Box(modifier = Modifier.padding(vertical = 10.dp), contentAlignment = Alignment.Center) {
                                Text(f.label, color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }

                Text("WALLPAPER", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    WallpaperPreset.entries.forEach { wp ->
                        val active = theme.wallpaper == wp
                        Box(
                            modifier = Modifier
                                .width(120.dp)
                                .height(54.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(IlingColors.wallpaperBrush(wp))
                                .border(2.dp, if (active) accent else IlingColors.DarkDivider, RoundedCornerShape(10.dp))
                                .clickable { onSelectWallpaper(wp) }
                                .padding(8.dp),
                            contentAlignment = Alignment.BottomStart
                        ) {
                            Text(wp.label, color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            // Privacy Controls
            SettingsSection("PRIVACY & NETWORK", accent) {
                PrivacyToggleRow(
                    title = "Incognito Keyboard",
                    subtitle = "Disables IME personalized learning (API 26+)",
                    checked = privacy.incognitoKeyboard,
                    onCheckedChange = onToggleIncognito
                )
                PrivacyToggleRow(
                    title = "Screen Security (FLAG_SECURE)",
                    subtitle = "Blocks screenshots, screen recordings & recents previews",
                    checked = privacy.screenSecurity,
                    onCheckedChange = onToggleScreenSecurity
                )
                PrivacyToggleRow(
                    title = "Biometric / PIN App Lock",
                    subtitle = "Require device unlock on launch",
                    checked = privacy.biometricLock,
                    onCheckedChange = onToggleBiometric
                )

                Text("DEFAULT BURN TIMER", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    val burnChoices = buildList {
                        if (proState.isProActive) {
                            add(5_000L to "5s Pro")
                            add(10_000L to "10s Pro")
                        }
                        add(60_000L to "1m")
                        add(3_600_000L to "1h")
                        add(86_400_000L to "1d")
                        add(604_800_000L to "1w")
                        if (proState.isProActive) {
                            add(2_592_000_000L to "30d Pro")
                        }
                    }
                    burnChoices.forEach { (ms, label) ->
                        val active = privacy.defaultBurnMs == ms
                        Surface(
                            onClick = { onChangeDefaultBurn(ms) },
                            shape = RoundedCornerShape(8.dp),
                            color = if (active) accent else IlingColors.DarkBg
                        ) {
                            Text(label, color = Color.White, fontSize = 12.sp, modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp))
                        }
                    }
                }

                OutlinedTextField(
                    value = relayUrl,
                    onValueChange = { relayUrl = it },
                    label = { Text("Relay Endpoint URL") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Button(onClick = { onUpdateRelayUrl(relayUrl) }, modifier = Modifier.fillMaxWidth()) {
                    Text("Apply Relay URL")
                }

                // Pro & Max Privacy Toolkit
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = { if (proState.isProActive) onActivateDecoy() else onOpenPro() },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(if (proState.isProActive) "Decoy Lock" else "Decoy (Pro)", fontSize = 11.sp)
                    }
                    OutlinedButton(
                        onClick = { if (proState.isMaxActive) onRotateIdentity() else onOpenPro() },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(if (proState.isMaxActive) "Rotate Keys" else "Rotate (Max)", fontSize = 11.sp)
                    }
                }

                OutlinedTextField(
                    value = vaultPin,
                    onValueChange = { vaultPin = it },
                    label = { Text("Secret Vault PIN (Max)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedButton(
                    onClick = { if (proState.isMaxActive) onSetVaultPin(vaultPin) else onOpenPro() },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Save Vault PIN")
                }

                OutlinedTextField(
                    value = backupRelayUrl,
                    onValueChange = { backupRelayUrl = it },
                    label = { Text("Backup Failover Relay URL (Max)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedButton(
                    onClick = { if (proState.isMaxActive) onUpdateBackupRelayUrl(backupRelayUrl) else onOpenPro() },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Save Backup Relay")
                }
            }

            // Tor Router & Inbuilt Privacy Browser
            SettingsSection("TOR ROUTER & PRIVACY BROWSER", Color(0xFFC084FC)) {
                Text(
                    text = "Router: ${torState.statusDetail}",
                    color = IlingColors.TextSecondary,
                    fontSize = 12.sp
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = onOpenTorProxy, modifier = Modifier.weight(1f)) {
                        Text(
                            if (FeatureCatalog.isUnlocked(proState, FeatureId.TOR_ONION_ROUTING)) "Tor & Proxy" else "Tor (Pro)",
                            fontSize = 11.sp
                        )
                    }
                    OutlinedButton(onClick = onOpenBrowser, modifier = Modifier.weight(1f)) {
                        Text("Privacy Browser", fontSize = 11.sp)
                    }
                }
                PrivacyToggleRow(
                    title = "HTTPS-Only Browser Upgrade",
                    subtitle = "Automatically upgrade clearnet http:// links to HTTPS",
                    checked = privacy.httpsOnlyBrowser,
                    onCheckedChange = onToggleBrowserHttps
                )
                PrivacyToggleRow(
                    title = "Tracker & Ad Filter (Brave/Focus)",
                    subtitle = "Blocks analytics, pixels & strips UTM/fbclid tracking query strings",
                    checked = privacy.trackerBlockBrowser,
                    onCheckedChange = onToggleBrowserTrackers
                )
                PrivacyToggleRow(
                    title = "Image EXIF Metadata Scrubber (Pro)",
                    subtitle = "Re-encodes images before encryption to strip GPS & camera tags",
                    checked = privacy.exifScrubEnabled && FeatureCatalog.isUnlocked(proState, FeatureId.EXIF_IMAGE_SCRUB),
                    onCheckedChange = { checked ->
                        if (FeatureCatalog.isUnlocked(proState, FeatureId.EXIF_IMAGE_SCRUB)) onToggleExifScrub(checked) else onOpenPro()
                    }
                )
            }

            // Community & Releases (Custom Icons Only)
            SettingsSection("COMMUNITY & RELEASES", accent) {
                Text(
                    text = "${DeveloperInfo.NAME} • Ref $telegramRefCode",
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp
                )
                CommunityIconStrip(
                    pairingUrl = myPairingUri,
                    refCode = telegramRefCode
                )
                OutlinedButton(
                    onClick = { openExternalUrl(context, DeveloperInfo.LATEST_RELEASE_URL) },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Download Latest Android APK", fontSize = 12.sp)
                }
            }

            Spacer(Modifier.height(24.dp))
        }
    }
}

@Composable
private fun DeveloperLinkRow(label: String, value: String, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(8.dp))
            .background(IlingColors.DarkBg)
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, color = IlingColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
        Text("$value ↗", color = MaterialTheme.colorScheme.primary, fontFamily = FontFamily.Monospace, fontSize = 12.sp)
    }
}

private fun openExternalUrl(context: Context, url: String) {
    runCatching {
        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
    }
}

@Composable
private fun SettingsSection(
    title: String,
    accent: Color,
    content: @Composable () -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(title, color = accent, fontSize = 12.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(12.dp))
                .background(IlingColors.DarkSurface)
                .border(1.dp, IlingColors.DarkInput, RoundedCornerShape(12.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            content()
        }
    }
}

@Composable
private fun PrivacyToggleRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
            Text(subtitle, color = IlingColors.TextMuted, fontSize = 11.sp)
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}

private fun copyText(context: Context, label: String, text: String) {
    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
    cm?.setPrimaryClip(ClipData.newPlainText(label, text))
}
