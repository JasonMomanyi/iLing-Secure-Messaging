package com.iling.messenger.ui.screens

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.EditNote
import androidx.compose.material.icons.filled.GroupAdd
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.OpenInBrowser
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.VpnLock
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import com.iling.messenger.R
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.iling.messenger.data.DeveloperInfo
import com.iling.messenger.data.ProEntitlementState
import com.iling.messenger.data.TransportDiagnostics
import com.iling.messenger.data.UserProfileState
import com.iling.messenger.data.db.ContactEntity
import com.iling.messenger.data.db.GroupEntity
import com.iling.messenger.ui.components.CommunityIconStrip
import com.iling.messenger.ui.theme.IlingColors
import com.iling.transport.TransportMode
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val FOLDERS = listOf(
    "all" to "All",
    "direct" to "Direct",
    "groups" to "Groups",
    "vault" to "Vault"
)

@Composable
fun ConversationsScreen(
    profile: UserProfileState,
    proState: ProEntitlementState,
    contacts: List<ContactEntity>,
    groups: List<GroupEntity>,
    activeContactHash: String?,
    activeGroupId: String?,
    diagnostics: TransportDiagnostics,
    onSelectContact: (String) -> Unit,
    onSelectGroup: (String) -> Unit,
    onOpenNewChat: () -> Unit,
    onOpenNewGroup: () -> Unit,
    onOpenTransport: () -> Unit,
    onOpenGuide: () -> Unit,
    onOpenPro: () -> Unit,
    onOpenSettings: () -> Unit,
    searchQuery: String = "",
    activeFolder: String = "all",
    vaultUnlocked: Boolean = true,
    pairingUri: String = DeveloperInfo.WEB_ORIGIN,
    telegramRefCode: String = "ILNG-TG-SECURE",
    onSearchQueryChange: (String) -> Unit = {},
    onSelectFolder: (String) -> Unit = {},
    onUnlockVault: (String) -> Boolean = { true },
    torActive: Boolean = false,
    onOpenTorProxy: () -> Unit = {},
    onOpenBrowser: () -> Unit = {},
    onOpenNoteToSelf: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val accent = MaterialTheme.colorScheme.primary
    var vaultPinInput by remember { mutableStateOf("") }

    val cleanQuery = searchQuery.trim().lowercase(Locale.US)
    val visibleGroups = groups.filter { grp ->
        (activeFolder == "all" || activeFolder == "groups") &&
            (cleanQuery.isEmpty() || grp.name.lowercase(Locale.US).contains(cleanQuery) || grp.lastMessage.lowercase(Locale.US).contains(cleanQuery))
    }
    val visibleContacts = contacts.filter { c ->
        val folderMatch = when (activeFolder) {
            "vault" -> c.isSecretVault
            "groups" -> false
            else -> !c.isSecretVault
        }
        val qMatch = cleanQuery.isEmpty() ||
            c.name.lowercase(Locale.US).contains(cleanQuery) ||
            c.fingerprint.lowercase(Locale.US).contains(cleanQuery) ||
            c.lastMessage.lowercase(Locale.US).contains(cleanQuery)
        folderMatch && qMatch
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(IlingColors.DarkSidebar)
    ) {
        // Pinned User Profile Card
        Box(
            modifier = Modifier
                .padding(12.dp)
                .fillMaxWidth()
                .clip(RoundedCornerShape(14.dp))
                .border(1.dp, accent.copy(alpha = 0.35f), RoundedCornerShape(14.dp))
                .background(
                    Brush.linearGradient(
                        listOf(accent.copy(alpha = 0.16f), IlingColors.DarkSurface, IlingColors.DarkBg)
                    )
                )
                .padding(12.dp)
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenSettings() }
                ) {
                    Box(modifier = Modifier.size(46.dp)) {
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .clip(CircleShape)
                                .background(Color(profile.avatarColorHex))
                                .border(2.dp, accent.copy(alpha = 0.6f), CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = initialsOf(profile.name),
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp
                            )
                        }
                        Box(
                            modifier = Modifier
                                .size(13.dp)
                                .align(Alignment.BottomEnd)
                                .clip(CircleShape)
                                .background(IlingColors.StateSuccess)
                                .border(2.dp, IlingColors.DarkSurface, CircleShape)
                        )
                    }

                    Spacer(Modifier.width(12.dp))

                    Column(modifier = Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = profile.name,
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f, fill = false)
                            )
                            if (proState.isProActive) {
                                Spacer(Modifier.width(6.dp))
                                Text(
                                    text = if (proState.isMaxActive) "MAX" else "PRO",
                                    color = Color(0xFF0F172A),
                                    fontWeight = FontWeight.Black,
                                    fontSize = 9.sp,
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(4.dp))
                                        .background(if (proState.isMaxActive) Color(0xFF38BDF8) else Color(0xFFFACC15))
                                        .padding(horizontal = 5.dp, vertical = 1.dp)
                                )
                            }
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = profile.handle,
                                color = accent,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 12.sp,
                                maxLines = 1
                            )
                            if (profile.status.isNotBlank()) {
                                Text(
                                    text = " • ${profile.status}",
                                    color = IlingColors.TextMuted,
                                    fontSize = 11.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }

                    IconButton(
                        onClick = onOpenSettings,
                        modifier = Modifier.testTag("btn_settings")
                    ) {
                        Icon(
                            imageVector = Icons.Default.Settings,
                            contentDescription = "Settings",
                            tint = IlingColors.TextSecondary
                        )
                    }
                }

                // Action grid: Transport, Guide, and iLing Pro
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Surface(
                        onClick = onOpenTransport,
                        shape = RoundedCornerShape(8.dp),
                        color = IlingColors.DarkBg.copy(alpha = 0.7f),
                        modifier = Modifier
                            .weight(1f)
                            .border(1.dp, IlingColors.DarkDivider, RoundedCornerShape(8.dp))
                            .testTag("btn_transport")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.Center
                        ) {
                            Icon(Icons.Default.Bolt, contentDescription = null, tint = accent, modifier = Modifier.size(14.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(
                                text = diagnostics.activeMode.displayName,
                                color = IlingColors.TextSecondary,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }

                    Surface(
                        onClick = onOpenGuide,
                        shape = RoundedCornerShape(8.dp),
                        color = IlingColors.DarkBg.copy(alpha = 0.7f),
                        modifier = Modifier
                            .weight(0.6f)
                            .border(1.dp, IlingColors.DarkDivider, RoundedCornerShape(8.dp))
                            .testTag("btn_guide")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.Center
                        ) {
                            Icon(Icons.AutoMirrored.Filled.MenuBook, contentDescription = null, tint = IlingColors.StateWarning, modifier = Modifier.size(14.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(
                                text = "Guide",
                                color = IlingColors.TextSecondary,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }

                    Surface(
                        onClick = onOpenPro,
                        shape = RoundedCornerShape(8.dp),
                        color = when {
                            proState.isMaxActive -> Color(0xFF38BDF8).copy(alpha = 0.16f)
                            proState.isProActive -> Color(0xFFFACC15).copy(alpha = 0.16f)
                            else -> Color(0xFF43B02A).copy(alpha = 0.16f)
                        },
                        modifier = Modifier
                            .weight(0.62f)
                            .border(
                                1.dp,
                                when {
                                    proState.isMaxActive -> Color(0xFF38BDF8).copy(alpha = 0.45f)
                                    proState.isProActive -> Color(0xFFFACC15).copy(alpha = 0.45f)
                                    else -> Color(0xFF43B02A).copy(alpha = 0.45f)
                                },
                                RoundedCornerShape(8.dp)
                            )
                            .testTag("btn_pro")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.Center
                        ) {
                            Text(
                                text = when {
                                    proState.isMaxActive -> "Max 👑"
                                    proState.isProActive -> "Pro ✓"
                                    else -> "Pro ⚡"
                                },
                                color = when {
                                    proState.isMaxActive -> Color(0xFF38BDF8)
                                    proState.isProActive -> Color(0xFFFACC15)
                                    else -> Color(0xFF4ADE80)
                                },
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Black,
                                maxLines = 1
                            )
                        }
                    }
                }
            }
        }

        // Prominent New Chat / New Group buttons
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 2.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Surface(
                onClick = onOpenNewChat,
                shape = RoundedCornerShape(10.dp),
                color = accent.copy(alpha = 0.14f),
                modifier = Modifier
                    .weight(1f)
                    .border(1.dp, accent.copy(alpha = 0.35f), RoundedCornerShape(10.dp))
                    .testTag("btn_new_chat")
            ) {
                Row(
                    modifier = Modifier.padding(vertical = 10.dp, horizontal = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center
                ) {
                    Box(
                        modifier = Modifier
                            .size(20.dp)
                            .clip(CircleShape)
                            .background(accent),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null, tint = Color.White, modifier = Modifier.size(14.dp))
                    }
                    Spacer(Modifier.width(7.dp))
                    Text("NEW CHAT", color = accent, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                }
            }

            Surface(
                onClick = onOpenNewGroup,
                shape = RoundedCornerShape(10.dp),
                color = IlingColors.DarkSurface,
                modifier = Modifier
                    .weight(1f)
                    .border(1.dp, IlingColors.DarkDivider, RoundedCornerShape(10.dp))
                    .testTag("btn_new_group")
            ) {
                Row(
                    modifier = Modifier.padding(vertical = 10.dp, horizontal = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center
                ) {
                    Box(
                        modifier = Modifier
                            .size(20.dp)
                            .clip(CircleShape)
                            .background(Color(0xFF4E5058)),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Default.GroupAdd, contentDescription = null, tint = Color.White, modifier = Modifier.size(13.dp))
                    }
                    Spacer(Modifier.width(7.dp))
                    Text("NEW GROUP", color = IlingColors.TextSecondary, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                }
            }
        }

        // Privacy Tools Row: Tor/Proxy Router, Inbuilt Privacy Browser, Signal Note-to-Self
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Surface(
                onClick = onOpenTorProxy,
                shape = RoundedCornerShape(8.dp),
                color = if (torActive) Color(0xFF7C3AED).copy(alpha = 0.22f) else IlingColors.DarkSurface,
                modifier = Modifier
                    .weight(1f)
                    .border(1.dp, if (torActive) Color(0xFFA855F7) else IlingColors.DarkDivider, RoundedCornerShape(8.dp))
                    .testTag("btn_tor_proxy")
            ) {
                Row(
                    modifier = Modifier.padding(vertical = 6.dp, horizontal = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center
                ) {
                    Icon(Icons.Default.VpnLock, contentDescription = null, tint = if (torActive) Color(0xFFE9D5FF) else Color(0xFFC084FC), modifier = Modifier.size(13.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(if (torActive) "Tor ON" else "Tor/Proxy", color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                }
            }

            Surface(
                onClick = onOpenBrowser,
                shape = RoundedCornerShape(8.dp),
                color = IlingColors.DarkSurface,
                modifier = Modifier
                    .weight(1f)
                    .border(1.dp, Color(0xFF38BDF8).copy(alpha = 0.4f), RoundedCornerShape(8.dp))
                    .testTag("btn_privacy_browser")
            ) {
                Row(
                    modifier = Modifier.padding(vertical = 6.dp, horizontal = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center
                ) {
                    Icon(Icons.Default.OpenInBrowser, contentDescription = null, tint = Color(0xFF38BDF8), modifier = Modifier.size(13.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Browser", color = Color(0xFF38BDF8), fontSize = 10.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                }
            }

            Surface(
                onClick = onOpenNoteToSelf,
                shape = RoundedCornerShape(8.dp),
                color = IlingColors.DarkSurface,
                modifier = Modifier
                    .weight(0.95f)
                    .border(1.dp, IlingColors.DarkDivider, RoundedCornerShape(8.dp))
                    .testTag("btn_note_to_self")
            ) {
                Row(
                    modifier = Modifier.padding(vertical = 6.dp, horizontal = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center
                ) {
                    Icon(Icons.Default.EditNote, contentDescription = null, tint = Color(0xFF34D399), modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(3.dp))
                    Text("Note", color = Color(0xFF34D399), fontSize = 10.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                }
            }
        }

        // Telegram Search + Folder Filter Bar
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = onSearchQueryChange,
                singleLine = true,
                placeholder = { Text("Search chats, keys, messages...", fontSize = 12.sp) },
                leadingIcon = {
                    Icon(Icons.Default.Search, contentDescription = null, modifier = Modifier.size(16.dp), tint = IlingColors.TextMuted)
                },
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth()
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(IlingColors.DarkBg)
                    .padding(3.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                FOLDERS.forEach { (id, label) ->
                    val active = activeFolder == id
                    val scale by animateFloatAsState(
                        targetValue = if (active) 1.03f else 0.98f,
                        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
                        label = "folderScale"
                    )
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .weight(1f)
                            .scale(scale)
                            .clip(RoundedCornerShape(8.dp))
                            .background(if (active) Color(0xFF2AABEE).copy(alpha = 0.22f) else Color.Transparent)
                            .clickable { onSelectFolder(id) }
                            .padding(vertical = 6.dp)
                    ) {
                        Text(
                            text = label,
                            color = if (active) Color(0xFF38BDF8) else IlingColors.TextMuted,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp
                        )
                    }
                }
            }
        }

        // Mesh / Local Relay banner
        if (diagnostics.activeMode != TransportMode.INTERNET_RELAY || diagnostics.localRelayRunning) {
            val label = if (diagnostics.localRelayRunning) {
                "HOSTING LOCAL RELAY • ${diagnostics.deviceLanIp}:${diagnostics.localRelayPort}"
            } else {
                "RUNNING ON ${diagnostics.activeMode.displayName.uppercase()}"
            }
            Box(
                modifier = Modifier
                    .padding(horizontal = 12.dp, vertical = 6.dp)
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(6.dp))
                    .background(IlingColors.StateWarning.copy(alpha = 0.14f))
                    .border(1.dp, IlingColors.StateWarning.copy(alpha = 0.3f), RoundedCornerShape(6.dp))
                    .clickable { onOpenTransport() }
                    .padding(vertical = 5.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = label,
                    color = IlingColors.StateWarning,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = FontFamily.Monospace
                )
            }
        }

        // Groups & Contacts list
        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .padding(horizontal = 8.dp)
        ) {
            if (activeFolder == "vault" && !proState.isMaxActive) {
                item {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(IlingColors.DarkSurface)
                            .border(1.dp, Color(0xFF38BDF8).copy(alpha = 0.35f), RoundedCornerShape(12.dp))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Icon(Icons.Default.Lock, contentDescription = null, tint = Color(0xFF38BDF8))
                        Text("Secret Vault Folder (Max)", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        Text("Upgrade to iLing Max to store chats behind a PIN-protected Secret Vault.", color = IlingColors.TextMuted, fontSize = 11.sp)
                        Button(onClick = onOpenPro) {
                            Text("Unlock iLing Max", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            } else if (activeFolder == "vault" && !vaultUnlocked) {
                item {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(IlingColors.DarkSurface)
                            .border(1.dp, Color(0xFF38BDF8).copy(alpha = 0.35f), RoundedCornerShape(12.dp))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("Enter Secret Vault PIN", color = Color(0xFF38BDF8), fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        OutlinedTextField(
                            value = vaultPinInput,
                            onValueChange = { vaultPinInput = it },
                            singleLine = true,
                            label = { Text("Vault PIN") },
                            modifier = Modifier.fillMaxWidth()
                        )
                        Button(
                            onClick = { if (onUnlockVault(vaultPinInput)) vaultPinInput = "" },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Unlock Vault")
                        }
                    }
                }
            }

            if (activeFolder == "all" || activeFolder == "groups") {
                item {
                    SectionLabel("GROUPS (${visibleGroups.size})")
                }

                if (visibleGroups.isEmpty()) {
                    item {
                        Text(
                            text = "No matching groups. Tap New Group to create one.",
                            color = IlingColors.TextMuted,
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                        )
                    }
                } else {
                    items(visibleGroups, key = { it.id }) { grp ->
                        val isSelected = activeGroupId == grp.id
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 2.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (isSelected) accent.copy(alpha = 0.16f) else Color.Transparent)
                                .clickable { onSelectGroup(grp.id) }
                                .padding(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(40.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(accent),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(grp.initials, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            }
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "# ${grp.name}",
                                        color = if (isSelected) Color.White else IlingColors.TextPrimary,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(formatTime(grp.lastMessageTime), color = IlingColors.TextMuted, fontSize = 10.sp)
                                }
                                Text(
                                    text = grp.lastMessage.ifEmpty { "Burn limit enforced" },
                                    color = IlingColors.TextMuted,
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }
                }
            }

            if (activeFolder != "groups" && (activeFolder != "vault" || (proState.isMaxActive && vaultUnlocked))) {
                item {
                    Spacer(Modifier.height(10.dp))
                    SectionLabel(if (activeFolder == "vault") "VAULT (${visibleContacts.size})" else "CONTACTS (${visibleContacts.size})")
                }

                if (visibleContacts.isEmpty()) {
                    item {
                        Surface(
                            onClick = onOpenNewChat,
                            shape = RoundedCornerShape(10.dp),
                            color = IlingColors.DarkSurface.copy(alpha = 0.6f),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 8.dp, vertical = 4.dp)
                        ) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Text(
                                    if (activeFolder == "vault") "Vault folder empty" else "No paired contacts yet",
                                    color = IlingColors.TextPrimary,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 13.sp
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    if (activeFolder == "vault") {
                                        "Open any chat and tap Vault in the top bar to shield it here."
                                    } else {
                                        "Tap NEW CHAT to share your QR code / pairing link or scan a peer's code for E2EE 2-way messaging."
                                    },
                                    color = IlingColors.TextMuted,
                                    fontSize = 12.sp
                                )
                            }
                        }
                    }
                } else {
                    items(visibleContacts, key = { it.recipientHash }) { contact ->
                        val isSelected = activeContactHash == contact.recipientHash
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 2.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (isSelected) accent.copy(alpha = 0.16f) else Color.Transparent)
                                .clickable { onSelectContact(contact.recipientHash) }
                                .padding(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(modifier = Modifier.size(40.dp)) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .clip(CircleShape)
                                        .background(IlingColors.DarkSurface),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        contact.initials,
                                        color = IlingColors.TextPrimary,
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 13.sp
                                    )
                                }
                                if (contact.status == "online") {
                                    Box(
                                        modifier = Modifier
                                            .size(11.dp)
                                            .align(Alignment.BottomEnd)
                                            .clip(CircleShape)
                                            .background(IlingColors.StateSuccess)
                                            .border(2.dp, IlingColors.DarkSidebar, CircleShape)
                                    )
                                }
                            }
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = contact.name,
                                            color = if (isSelected) Color.White else IlingColors.TextPrimary,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 14.sp,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        if (contact.verified) {
                                            Spacer(Modifier.width(5.dp))
                                            Icon(
                                                imageVector = Icons.Default.VerifiedUser,
                                                contentDescription = "Verified",
                                                tint = IlingColors.StateSuccess,
                                                modifier = Modifier.size(14.dp)
                                            )
                                        }
                                    }
                                    Text(formatTime(contact.lastMessageTime), color = IlingColors.TextMuted, fontSize = 10.sp)
                                }
                                Text(
                                    text = contact.lastMessage.ifEmpty { contact.fingerprint },
                                    color = IlingColors.TextMuted,
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }
                }
            }

            item { Spacer(Modifier.height(16.dp)) }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 6.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            CommunityIconStrip(
                pairingUrl = pairingUri.ifBlank { DeveloperInfo.WEB_ORIGIN },
                refCode = telegramRefCode
            )
            Row(
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Image(
                    painter = painterResource(
                        if (proState.isProActive) R.drawable.iling_brand_pro else R.drawable.iling_brand_dark
                    ),
                    contentDescription = "iLing",
                    contentScale = ContentScale.Fit,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(Modifier.width(6.dp))
                Text(
                    text = "iLing Native v${com.iling.messenger.BuildConfig.VERSION_NAME} • $telegramRefCode",
                    color = IlingColors.TextMuted.copy(alpha = 0.75f),
                    fontSize = 10.sp,
                    fontFamily = FontFamily.Monospace
                )
            }
        }
    }
}

@Composable
private fun SectionLabel(text: String) {
    Text(
        text = text,
        color = IlingColors.TextMuted,
        fontSize = 10.sp,
        fontWeight = FontWeight.Bold,
        letterSpacing = 1.sp,
        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
    )
}

private fun initialsOf(name: String): String =
    name.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }.take(2)
        .joinToString("") { it.first().uppercaseChar().toString() }.ifEmpty { "ME" }

private fun formatTime(ts: Long): String {
    if (ts <= 0L) return ""
    val now = SimpleDateFormat("yyyyMMdd", Locale.US).format(Date())
    val target = SimpleDateFormat("yyyyMMdd", Locale.US).format(Date(ts))
    return if (now == target) {
        SimpleDateFormat("HH:mm", Locale.US).format(Date(ts))
    } else {
        SimpleDateFormat("MMM d", Locale.US).format(Date(ts))
    }
}
