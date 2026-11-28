package com.iling.messenger.ui.screens

import android.graphics.Color as AndroidColor
import android.text.Editable
import android.text.TextWatcher
import android.util.TypedValue
import android.view.KeyEvent
import android.view.inputmethod.EditorInfo
import androidx.appcompat.widget.AppCompatEditText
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.ChatBubbleOutline
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.DeleteSweep
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import com.iling.messenger.data.ProEntitlementState
import com.iling.messenger.data.ThemeState
import com.iling.messenger.data.UserProfileState
import com.iling.messenger.data.db.ContactEntity
import com.iling.messenger.data.db.MessageEntity
import com.iling.messenger.security.ScreenSecurityBridge
import com.iling.messenger.ui.ActiveConversation
import com.iling.messenger.ui.IlingViewModel
import com.iling.messenger.ui.theme.IlingColors
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val BURN_OPTIONS = listOf(
    5_000L to "5 sec (Pro)",
    10_000L to "10 sec (Pro)",
    15_000L to "15 sec",
    60_000L to "1 min",
    3_600_000L to "1 hour",
    86_400_000L to "1 day",
    604_800_000L to "1 week",
    2_592_000_000L to "30 days (Pro)"
)

@Composable
fun ChatScreen(
    conversation: ActiveConversation?,
    messages: List<MessageEntity>,
    profile: UserProfileState,
    proState: ProEntitlementState,
    theme: ThemeState,
    defaultBurnMs: Long,
    incognitoKeyboard: Boolean,
    nowMs: Long,
    screenshotAlert: Boolean,
    protocolMismatchMessage: String?,
    showBackButton: Boolean,
    onBack: () -> Unit,
    onSendMessage: (String, Long) -> Unit,
    onBurnMessage: (String) -> Unit,
    onWipeAll: () -> Unit,
    onVerifyContact: (ContactEntity) -> Unit,
    onOpenPro: () -> Unit,
    modifier: Modifier = Modifier
) {
    val accent = MaterialTheme.colorScheme.primary

    if (conversation == null) {
        Box(
            modifier = modifier
                .fillMaxSize()
                .background(IlingColors.DarkBg)
                .padding(32.dp),
            contentAlignment = Alignment.Center
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Box(
                    modifier = Modifier
                        .size(84.dp)
                        .clip(CircleShape)
                        .background(IlingColors.DarkSurface)
                        .border(1.dp, IlingColors.DarkInput, CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Default.ChatBubbleOutline,
                        contentDescription = null,
                        tint = IlingColors.TextMuted,
                        modifier = Modifier.size(40.dp)
                    )
                }
                Spacer(Modifier.height(16.dp))
                Text(
                    "No active secure channel",
                    color = IlingColors.TextSecondary,
                    fontWeight = FontWeight.Bold,
                    fontSize = 18.sp
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    "Select a contact or group to begin an authenticated E2EE session.",
                    color = IlingColors.TextMuted,
                    fontSize = 13.sp
                )
            }
        }
        return
    }

    val title = when (conversation) {
        is ActiveConversation.Direct -> conversation.contact.name
        is ActiveConversation.Group -> conversation.group.name
    }
    val subtitle = when (conversation) {
        is ActiveConversation.Direct -> conversation.contact.fingerprint
        is ActiveConversation.Group ->
            "Secure Group • Burn Limit: ${IlingViewModel.formatDuration(conversation.group.adminBurnLimitMs)}"
    }
    val initials = when (conversation) {
        is ActiveConversation.Direct -> conversation.contact.initials
        is ActiveConversation.Group -> conversation.group.initials
    }

    var messageText by remember { mutableStateOf("") }
    var selectedBurnMs by remember(conversation, defaultBurnMs) {
        mutableLongStateOf(
            when (conversation) {
                is ActiveConversation.Group -> minOf(defaultBurnMs, conversation.group.adminBurnLimitMs.coerceAtLeast(60_000L))
                is ActiveConversation.Direct -> defaultBurnMs
            }
        )
    }
    var showBurnMenu by remember { mutableStateOf(false) }

    val listState = rememberLazyListState()
    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.size)
        }
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(IlingColors.wallpaperBrush(theme.wallpaper))
            .imePadding()
    ) {
        Column(modifier = Modifier.fillMaxSize()) {
            // Header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(58.dp)
                    .background(IlingColors.DarkSurface)
                    .border(1.dp, IlingColors.DarkDivider)
                    .padding(horizontal = 8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (showBackButton) {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = IlingColors.TextSecondary)
                    }
                }
                Text(
                    text = if (conversation is ActiveConversation.Group) "#" else "@",
                    color = accent,
                    fontWeight = FontWeight.Bold,
                    fontSize = 20.sp,
                    modifier = Modifier.padding(horizontal = 6.dp)
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = title,
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = subtitle,
                        color = IlingColors.TextMuted,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 10.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                if (proState.isProActive) {
                    Text(
                        text = "PRO",
                        color = Color(0xFF111827),
                        fontWeight = FontWeight.Black,
                        fontSize = 9.sp,
                        modifier = Modifier
                            .clip(RoundedCornerShape(4.dp))
                            .background(Color(0xFFFACC15))
                            .clickable { onOpenPro() }
                            .padding(horizontal = 6.dp, vertical = 2.dp)
                    )
                    Spacer(Modifier.width(4.dp))
                }

                if (conversation is ActiveConversation.Direct) {
                    IconButton(
                        onClick = { onVerifyContact(conversation.contact) },
                        modifier = Modifier.testTag("btn_verify_contact")
                    ) {
                        Icon(
                            imageVector = if (conversation.contact.verified) Icons.Default.VerifiedUser else Icons.Default.Shield,
                            contentDescription = "Verify Safety Number",
                            tint = if (conversation.contact.verified) IlingColors.StateSuccess else IlingColors.TextSecondary
                        )
                    }
                }

                IconButton(
                    onClick = onWipeAll,
                    modifier = Modifier.testTag("btn_wipe_all")
                ) {
                    Icon(
                        imageVector = Icons.Default.DeleteSweep,
                        contentDescription = "Wipe all messages",
                        tint = IlingColors.StateDanger
                    )
                }
            }

            // Messages list
            LazyColumn(
                state = listState,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp)
            ) {
                item {
                    Column(modifier = Modifier.padding(top = 20.dp, bottom = 16.dp, start = 4.dp, end = 4.dp)) {
                        Box(
                            modifier = Modifier
                                .size(54.dp)
                                .clip(CircleShape)
                                .background(IlingColors.DarkSurface),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(initials, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                        }
                        Spacer(Modifier.height(10.dp))
                        Text("Welcome to $title.", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                        Spacer(Modifier.height(4.dp))
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.Lock, contentDescription = null, tint = IlingColors.StateSuccess, modifier = Modifier.size(14.dp))
                            Spacer(Modifier.width(5.dp))
                            Text(
                                "End-to-end encrypted with X25519 + Ed25519 + AES-256-GCM.",
                                color = IlingColors.TextSecondary,
                                fontSize = 12.sp
                            )
                        }
                        if (conversation is ActiveConversation.Group && conversation.group.adminBurnLimitMs > 0) {
                            Spacer(Modifier.height(4.dp))
                            Text(
                                "Group Policy: Max burn timer ${IlingViewModel.formatDuration(conversation.group.adminBurnLimitMs)}.",
                                color = accent,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }

                items(messages, key = { it.id }) { msg ->
                    val remaining = (msg.expiresAtMs - nowMs).coerceAtLeast(0L)
                    val ratio = if (msg.expiryDurationMs > 0) remaining.toFloat() / msg.expiryDurationMs else 1f
                    val fadeAlpha = if (ratio < 0.2f) (ratio * 5f).coerceIn(0.25f, 1f) else 1f

                    if (msg.senderId == "system") {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 6.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = msg.text,
                                color = IlingColors.StateDanger,
                                fontSize = 11.sp,
                                modifier = Modifier
                                    .clip(RoundedCornerShape(6.dp))
                                    .background(IlingColors.StateDanger.copy(alpha = 0.14f))
                                    .padding(horizontal = 10.dp, vertical = 5.dp)
                            )
                        }
                    } else {
                        val isMe = msg.senderId == "me"
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .alpha(fadeAlpha)
                                .padding(vertical = 6.dp),
                            verticalAlignment = Alignment.Top
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(CircleShape)
                                    .background(if (isMe) Color(profile.avatarColorHex) else IlingColors.DarkSurface),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = if (isMe) "ME" else initials,
                                    color = Color.White,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold
                                )
                            }

                            Spacer(Modifier.width(10.dp))

                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = if (isMe) profile.name else msg.senderAlias,
                                        color = Color.White,
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 13.sp
                                    )
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        text = formatMsgTime(msg.timestampMs),
                                        color = IlingColors.TextMuted,
                                        fontSize = 10.sp
                                    )
                                    Spacer(Modifier.weight(1f))
                                    Text(
                                        text = "${formatRemaining(remaining)} left",
                                        color = IlingColors.TextMuted,
                                        fontFamily = FontFamily.Monospace,
                                        fontSize = 10.sp
                                    )
                                    Spacer(Modifier.width(6.dp))
                                    if (isMe) {
                                        val statusBadge = when (msg.status) {
                                            "DELIVERED", "READ" -> "✓✓"
                                            "SENT" -> "✓"
                                            else -> "⏳"
                                        }
                                        Text(
                                            text = statusBadge,
                                            color = if (msg.status == "DELIVERED" || msg.status == "READ") {
                                                IlingColors.StateSuccess
                                            } else {
                                                IlingColors.TextMuted
                                            },
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                    IconButton(
                                        onClick = { onBurnMessage(msg.id) },
                                        modifier = Modifier.size(24.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.DeleteForever,
                                            contentDescription = "Burn message",
                                            tint = IlingColors.StateDanger.copy(alpha = 0.75f),
                                            modifier = Modifier.size(15.dp)
                                        )
                                    }
                                }

                                Spacer(Modifier.height(3.dp))

                                Box(
                                    modifier = Modifier
                                        .widthIn(max = 320.dp)
                                        .clip(RoundedCornerShape(topStart = 4.dp, topEnd = 16.dp, bottomEnd = 16.dp, bottomStart = 16.dp))
                                        .background(
                                            if (isMe) {
                                                Brush.linearGradient(listOf(accent.copy(alpha = 0.25f), accent.copy(alpha = 0.08f)))
                                            } else {
                                                Brush.linearGradient(listOf(IlingColors.DarkInput.copy(alpha = 0.85f), IlingColors.DarkInput.copy(alpha = 0.65f)))
                                            }
                                        )
                                        .border(
                                            1.dp,
                                            if (isMe) accent.copy(alpha = 0.35f) else Color.Transparent,
                                            RoundedCornerShape(topStart = 4.dp, topEnd = 16.dp, bottomEnd = 16.dp, bottomStart = 16.dp)
                                        )
                                        .padding(horizontal = 12.dp, vertical = 9.dp)
                                ) {
                                    Text(
                                        text = msg.text,
                                        color = IlingColors.TextPrimary,
                                        fontSize = 14.sp,
                                        lineHeight = 20.sp
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Bottom composer bar with real IME_FLAG_NO_PERSONALIZED_LEARNING
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(IlingColors.DarkBg)
                    .padding(horizontal = 12.dp, vertical = 10.dp)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(IlingColors.DarkInput)
                        .border(1.dp, IlingColors.DarkDivider, RoundedCornerShape(12.dp))
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box {
                        Surface(
                            onClick = { showBurnMenu = true },
                            shape = RoundedCornerShape(8.dp),
                            color = IlingColors.DarkSurface,
                            modifier = Modifier.testTag("btn_burn_picker")
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(Icons.Default.Schedule, contentDescription = "Burn timer", tint = accent, modifier = Modifier.size(15.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(
                                    text = IlingViewModel.formatDuration(selectedBurnMs),
                                    color = IlingColors.TextSecondary,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                        }
                        DropdownMenu(expanded = showBurnMenu, onDismissRequest = { showBurnMenu = false }) {
                            BURN_OPTIONS.forEach { (ms, label) ->
                                val isProTimer = ms == 5_000L || ms == 10_000L || ms == 2_592_000_000L
                                val locked = isProTimer && !proState.isProActive
                                DropdownMenuItem(
                                    text = { Text(if (locked) "$label 🔒" else label) },
                                    onClick = {
                                        showBurnMenu = false
                                        if (locked) {
                                            onOpenPro()
                                        } else {
                                            selectedBurnMs = ms
                                        }
                                    }
                                )
                            }
                        }
                    }

                    Spacer(Modifier.width(8.dp))

                    IncognitoComposeInput(
                        value = messageText,
                        placeholder = "Message $title",
                        incognitoEnabled = incognitoKeyboard,
                        onValueChange = { messageText = it },
                        onSubmit = {
                            if (messageText.isNotBlank()) {
                                onSendMessage(messageText, selectedBurnMs)
                                messageText = ""
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )

                    IconButton(
                        onClick = {
                            if (messageText.isNotBlank()) {
                                onSendMessage(messageText, selectedBurnMs)
                                messageText = ""
                            }
                        },
                        enabled = messageText.isNotBlank(),
                        modifier = Modifier.testTag("btn_send_message")
                    ) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.Send,
                            contentDescription = "Send",
                            tint = if (messageText.isNotBlank()) accent else IlingColors.TextMuted
                        )
                    }
                }
            }
        }

        // Screenshot Alert overlay
        if (screenshotAlert) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 68.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(IlingColors.StateDanger)
                    .padding(horizontal = 16.dp, vertical = 8.dp)
            ) {
                Text("SCREENSHOT DETECTED", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
        }

        // Protocol Mismatch banner
        if (protocolMismatchMessage != null) {
            Row(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 78.dp, start = 16.dp, end = 16.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(IlingColors.StateDanger)
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(Icons.Default.Warning, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text(protocolMismatchMessage, color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@Composable
private fun IncognitoComposeInput(
    value: String,
    placeholder: String,
    incognitoEnabled: Boolean,
    onValueChange: (String) -> Unit,
    onSubmit: () -> Unit,
    modifier: Modifier = Modifier
) {
    val latestOnChange = remember { mutableStateOf(onValueChange) }
    val latestOnSubmit = remember { mutableStateOf(onSubmit) }
    latestOnChange.value = onValueChange
    latestOnSubmit.value = onSubmit

    AndroidView(
        modifier = modifier,
        factory = { ctx ->
            object : AppCompatEditText(ctx) {
                override fun onCreateInputConnection(outAttrs: EditorInfo): android.view.inputmethod.InputConnection? {
                    val ic = super.onCreateInputConnection(outAttrs)
                    outAttrs.imeOptions = ScreenSecurityBridge.resolveIncognitoImeOptions(
                        outAttrs.imeOptions,
                        incognitoEnabled
                    )
                    return ic
                }
            }.apply {
                contentDescription = "message_input"
                hint = placeholder
                setTextColor(AndroidColor.parseColor("#F2F3F5"))
                setHintTextColor(AndroidColor.parseColor("#80848E"))
                background = null
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
                maxLines = 4
                imeOptions = ScreenSecurityBridge.resolveIncognitoImeOptions(
                    EditorInfo.IME_ACTION_SEND,
                    incognitoEnabled
                )
                setOnEditorActionListener { _, actionId, event ->
                    val isEnter = event != null && event.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN
                    if (actionId == EditorInfo.IME_ACTION_SEND || isEnter) {
                        latestOnSubmit.value()
                        true
                    } else {
                        false
                    }
                }
                addTextChangedListener(object : TextWatcher {
                    override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
                    override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                        val txt = s?.toString() ?: ""
                        if (txt != tag) {
                            tag = txt
                            latestOnChange.value(txt)
                        }
                    }
                    override fun afterTextChanged(s: Editable?) {}
                })
            }
        },
        update = { edit ->
            edit.hint = placeholder
            edit.imeOptions = ScreenSecurityBridge.resolveIncognitoImeOptions(
                EditorInfo.IME_ACTION_SEND,
                incognitoEnabled
            )
            if (edit.text?.toString() != value) {
                edit.tag = value
                edit.setText(value)
                edit.setSelection(value.length)
            }
        }
    )
}

private fun formatMsgTime(ts: Long): String =
    SimpleDateFormat("HH:mm", Locale.US).format(Date(ts))

private fun formatRemaining(leftMs: Long): String {
    if (leftMs <= 0L) return "0s"
    if (leftMs > 3_600_000L) return "${(leftMs + 3_599_999L) / 3_600_000L}h"
    if (leftMs > 60_000L) return "${(leftMs + 59_999L) / 60_000L}m"
    return "${(leftMs + 999L) / 1000L}s"
}
