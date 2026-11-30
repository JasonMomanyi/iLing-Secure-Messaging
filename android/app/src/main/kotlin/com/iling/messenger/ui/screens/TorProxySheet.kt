package com.iling.messenger.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.VpnLock
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.iling.messenger.privacy.TorProxyUiState
import com.iling.messenger.ui.theme.IlingColors
import com.iling.transport.ProxyConfigSpec
import org.torproject.jni.TorService

@Composable
fun TorProxySheet(
    state: TorProxyUiState,
    isProUnlocked: Boolean,
    isMaxUnlocked: Boolean,
    onSelectMode: (ProxyConfigSpec.Mode, String, Int) -> Unit,
    onStartTor: () -> Unit,
    onStopTor: () -> Unit,
    onNewTorCircuit: () -> Unit,
    onVerifyRoute: () -> Unit,
    onOpenBrowser: (String) -> Unit,
    onOpenPro: () -> Unit,
    onDismiss: () -> Unit
) {
    var hostInput by remember(state.customHost) { mutableStateOf(state.customHost) }
    var portInput by remember(state.customPort) { mutableStateOf(state.customPort.toString()) }
    var selectedCustomType by remember(state.mode) {
        mutableStateOf(
            if (state.mode == ProxyConfigSpec.Mode.CUSTOM_HTTP) ProxyConfigSpec.Mode.CUSTOM_HTTP
            else ProxyConfigSpec.Mode.CUSTOM_SOCKS5
        )
    }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            color = IlingColors.DarkSurface,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, Color(0xFFA855F7).copy(alpha = 0.45f), RoundedCornerShape(16.dp))
        ) {
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Default.VpnLock, contentDescription = null, tint = Color(0xFFC084FC), modifier = Modifier.size(20.dp))
                        Text("Tor & Proxy Privacy Router", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                    }
                    IconButton(onClick = onDismiss, modifier = Modifier.size(28.dp)) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White)
                    }
                }

                // Live Route Card
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(IlingColors.DarkBg)
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(
                        text = state.statusDetail,
                        color = if (state.verifiedIsTor) Color(0xFF34D399) else Color(0xFF38BDF8),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                    if (state.torSocksPort > 0 || state.torHttpPort > 0) {
                        Text(
                            text = "SOCKS5: 127.0.0.1:${state.torSocksPort} • HTTP: 127.0.0.1:${state.torHttpPort}",
                            color = IlingColors.TextMuted,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 10.sp
                        )
                    }
                    if (!state.verifiedExitIp.isNullOrBlank()) {
                        Text(
                            text = "Exit IP: ${state.verifiedExitIp} (Tor=${state.verifiedIsTor})",
                            color = Color.White,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 11.sp
                        )
                    }
                }

                // Option 1: Direct
                RouterModeRow(
                    title = "Direct Encrypted TLS",
                    subtitle = "Base Free • Direct connection to blind-drop relay & browser",
                    selected = state.mode == ProxyConfigSpec.Mode.DIRECT,
                    locked = false
                ) {
                    onSelectMode(ProxyConfigSpec.Mode.DIRECT, "127.0.0.1", 9050)
                }

                // Option 2: Embedded Tor
                RouterModeRow(
                    title = "Built-in Tor Onion Router",
                    subtitle = "Pro+ • Native libtor.so SOCKS5 + .onion hidden service support",
                    selected = state.mode == ProxyConfigSpec.Mode.EMBEDDED_TOR,
                    locked = !isProUnlocked
                ) {
                    if (!isProUnlocked) onOpenPro()
                    else onStartTor()
                }

                // Option 3: Orbot
                RouterModeRow(
                    title = "External Orbot Local Proxy",
                    subtitle = if (state.orbotInstalled) "Orbot detected on device (127.0.0.1:9050)" else "Connect to local Orbot on port 9050",
                    selected = state.mode == ProxyConfigSpec.Mode.ORBOT_LOCAL,
                    locked = !isProUnlocked
                ) {
                    if (!isProUnlocked) onOpenPro()
                    else onSelectMode(ProxyConfigSpec.Mode.ORBOT_LOCAL, "127.0.0.1", 9050)
                }

                if (state.torStatus == TorService.STATUS_ON || state.torStatus == TorService.STATUS_STARTING) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = onStopTor, modifier = Modifier.weight(1f)) {
                            Text("Stop Tor", fontSize = 11.sp)
                        }
                        Button(
                            onClick = { if (isMaxUnlocked) onNewTorCircuit() else onOpenPro() },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF7C3AED)),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text(if (isMaxUnlocked) "New Circuit" else "New Circuit (Max)", fontSize = 11.sp)
                        }
                    }
                }

                // Custom Free SOCKS5 / HTTP Proxy Form
                Text("CUSTOM SOCKS5 / HTTP PROXY ROUTER (PRO+)", color = IlingColors.TextMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(
                        ProxyConfigSpec.Mode.CUSTOM_SOCKS5 to "SOCKS5",
                        ProxyConfigSpec.Mode.CUSTOM_HTTP to "HTTP"
                    ).forEach { (m, label) ->
                        val active = selectedCustomType == m
                        Surface(
                            onClick = { selectedCustomType = m },
                            shape = RoundedCornerShape(8.dp),
                            color = if (active) Color(0xFF38BDF8).copy(alpha = 0.2f) else IlingColors.DarkBg,
                            modifier = Modifier.weight(1f)
                        ) {
                            Text(
                                label,
                                color = if (active) Color(0xFF38BDF8) else IlingColors.TextSecondary,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(vertical = 7.dp, horizontal = 12.dp)
                            )
                        }
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = hostInput,
                        onValueChange = { hostInput = it },
                        singleLine = true,
                        label = { Text("Proxy Host / IP") },
                        modifier = Modifier.weight(1.7f)
                    )
                    OutlinedTextField(
                        value = portInput,
                        onValueChange = { portInput = it },
                        singleLine = true,
                        label = { Text("Port") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.weight(1f)
                    )
                }
                Button(
                    onClick = {
                        if (!isProUnlocked) {
                            onOpenPro()
                        } else {
                            onSelectMode(selectedCustomType, hostInput, portInput.toIntOrNull() ?: 9050)
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (isProUnlocked) "Apply Custom Proxy Router" else "Unlock Pro for Custom Proxy")
                }

                Spacer(Modifier.height(2.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = onVerifyRoute,
                        enabled = !state.checkingExit,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(if (state.checkingExit) "Checking..." else "Verify Exit IP", fontSize = 11.sp)
                    }
                    Button(
                        onClick = {
                            onDismiss()
                            onOpenBrowser(
                                if (state.torStatus == TorService.STATUS_ON) {
                                    "http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion"
                                } else {
                                    "https://check.torproject.org"
                                }
                            )
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2563EB)),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Privacy Browser", fontSize = 11.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun RouterModeRow(
    title: String,
    subtitle: String,
    selected: Boolean,
    locked: Boolean,
    onClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(10.dp))
            .background(if (selected) Color(0xFF7C3AED).copy(alpha = 0.16f) else IlingColors.DarkBg)
            .border(1.dp, if (selected) Color(0xFFA855F7) else IlingColors.DarkDivider, RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .padding(10.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
            if (locked) {
                Text("PRO 🔒", color = Color(0xFFFACC15), fontWeight = FontWeight.Black, fontSize = 10.sp)
            } else if (selected) {
                Text("ACTIVE", color = Color(0xFF34D399), fontWeight = FontWeight.Black, fontSize = 10.sp)
            }
        }
        Text(subtitle, color = IlingColors.TextSecondary, fontSize = 11.sp)
    }
}
