package com.iling.messenger.ui.screens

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
import androidx.compose.material.icons.filled.GroupAdd
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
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
import com.iling.messenger.data.ProEntitlementState
import com.iling.messenger.data.TransportDiagnostics
import com.iling.messenger.data.UserProfileState
import com.iling.messenger.data.db.ContactEntity
import com.iling.messenger.data.db.GroupEntity
import com.iling.messenger.ui.theme.IlingColors
import com.iling.transport.TransportMode
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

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
    modifier: Modifier = Modifier
) {
    val accent = MaterialTheme.colorScheme.primary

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
                                    text = "PRO",
                                    color = Color(0xFF111827),
                                    fontWeight = FontWeight.Black,
                                    fontSize = 9.sp,
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(4.dp))
                                        .background(Color(0xFFFACC15))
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
                        color = if (proState.isProActive) Color(0xFFFACC15).copy(alpha = 0.16f) else Color(0xFF43B02A).copy(alpha = 0.16f),
                        modifier = Modifier
                            .weight(0.62f)
                            .border(
                                1.dp,
                                if (proState.isProActive) Color(0xFFFACC15).copy(alpha = 0.45f) else Color(0xFF43B02A).copy(alpha = 0.45f),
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
                                text = if (proState.isProActive) "Pro ✓" else "Pro ⚡",
                                color = if (proState.isProActive) Color(0xFFFACC15) else Color(0xFF4ADE80),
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
            item {
                SectionLabel("GROUPS (${groups.size})")
            }

            if (groups.isEmpty()) {
                item {
                    Text(
                        text = "No secure groups yet. Tap New Group to create one.",
                        color = IlingColors.TextMuted,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
            } else {
                items(groups, key = { it.id }) { grp ->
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

            item {
                Spacer(Modifier.height(10.dp))
                SectionLabel("CONTACTS (${contacts.size})")
            }

            if (contacts.isEmpty()) {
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
                                "No paired contacts yet",
                                color = IlingColors.TextPrimary,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 13.sp
                            )
                            Spacer(Modifier.height(4.dp))
                            Text(
                                "Tap NEW CHAT to share your QR code / pairing link or scan a peer's code for E2EE 2-way messaging.",
                                color = IlingColors.TextMuted,
                                fontSize = 12.sp
                            )
                        }
                    }
                }
            } else {
                items(contacts, key = { it.recipientHash }) { contact ->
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

            item { Spacer(Modifier.height(16.dp)) }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(bottom = 8.dp),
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
                text = "iLing Native v2.7 • X25519 + Ed25519 + AES-GCM",
                color = IlingColors.TextMuted.copy(alpha = 0.7f),
                fontSize = 10.sp,
                fontFamily = FontFamily.Monospace
            )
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
