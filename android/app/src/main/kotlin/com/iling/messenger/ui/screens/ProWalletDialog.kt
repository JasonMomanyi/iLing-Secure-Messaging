package com.iling.messenger.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.fadeIn
import androidx.compose.animation.scaleIn
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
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
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.iling.messenger.R
import com.iling.messenger.data.DeveloperInfo
import com.iling.messenger.data.FeatureCatalog
import com.iling.messenger.data.FeatureTier
import com.iling.messenger.data.ProEntitlementState
import com.iling.messenger.data.ProPlan
import com.iling.messenger.data.StkGatewayStatus
import com.iling.messenger.data.StkSessionInfo
import com.iling.messenger.ui.components.CommunityIconStrip
import com.iling.messenger.ui.theme.IlingColors
import java.util.Locale

private enum class MembershipTab(val label: String) {
    CHECKOUT("M-Pesa STK"),
    RESTORE("Restore Key"),
    SUPPORT("Max Support")
}

@Composable
fun ProWalletDialog(
    proState: ProEntitlementState,
    gatewayStatus: StkGatewayStatus,
    stkSession: StkSessionInfo,
    busy: Boolean,
    supportFeedback: String?,
    pairingUri: String,
    telegramRefCode: String,
    onInitiateStk: (ProPlan, String, Boolean) -> Unit,
    onVerifyLicenseKey: (String) -> Unit,
    onSubmitSupport: (String, String, String, String) -> Unit,
    onResetPro: () -> Unit,
    onShowMessage: (String) -> Unit,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    var activeTab by remember { mutableStateOf(MembershipTab.CHECKOUT) }
    var selectedPlan by remember { mutableStateOf(ProPlan.PRO) }
    var phoneInput by remember { mutableStateOf("") }
    var licenseInput by remember { mutableStateOf(proState.licenseKey) }
    var supportSubject by remember { mutableStateOf("") }
    var supportBody by remember { mutableStateOf("") }
    var supportChannel by remember { mutableStateOf("telegram") }
    var supportHandle by remember { mutableStateOf("") }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            color = IlingColors.DarkSurface,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .padding(12.dp)
                .fillMaxSize()
                .border(1.dp, Color(0xFF0FA3E2).copy(alpha = 0.45f), RoundedCornerShape(18.dp))
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.horizontalGradient(
                                listOf(Color(0xFF0B1F3A), Color(0xFF0E4D64), Color(0xFF15803D))
                            )
                        )
                        .padding(horizontal = 16.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        Image(
                            painter = painterResource(
                                if (proState.isMaxActive) R.drawable.iling_brand_pro else R.drawable.iling_brand_dark
                            ),
                            contentDescription = "iLing Membership",
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(Color.White.copy(alpha = 0.92f))
                                .padding(2.dp)
                        )
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Text("iLing Pro & Max", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            Text(
                                if (gatewayStatus.configured) {
                                    "Live M-Pesa Express (${gatewayStatus.gateway.uppercase(Locale.US)})"
                                } else {
                                    "M-Pesa STK Ready • Zero-PII License Vault"
                                },
                                color = Color.White.copy(alpha = 0.88f),
                                fontSize = 10.sp
                            )
                        }
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White)
                    }
                }

                // Tabs
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(IlingColors.DarkBg)
                        .padding(8.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    MembershipTab.entries.forEach { tab ->
                        val selected = activeTab == tab
                        val scale by animateFloatAsState(
                            targetValue = if (selected) 1.02f else 0.98f,
                            animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
                            label = "tabScale"
                        )
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .weight(1f)
                                .scale(scale)
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (selected) Color(0xFF0FA3E2).copy(alpha = 0.22f) else IlingColors.DarkSurface)
                                .border(
                                    1.dp,
                                    if (selected) Color(0xFF38BDF8) else IlingColors.DarkDivider,
                                    RoundedCornerShape(10.dp)
                                )
                                .clickable { activeTab = tab }
                                .padding(vertical = 8.dp)
                        ) {
                            Text(
                                tab.label,
                                color = if (selected) Color(0xFF38BDF8) else IlingColors.TextSecondary,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp
                            )
                        }
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Active License Banner
                    AnimatedVisibility(
                        visible = proState.isProActive,
                        enter = fadeIn() + scaleIn()
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(Color(0xFF1E3A2F))
                                .border(1.dp, Color(0xFF34D399).copy(alpha = 0.5f), RoundedCornerShape(12.dp))
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column {
                                    Text(
                                        if (proState.isMaxActive) "MAX 👑 ${proState.planLabel}" else "PRO ✓ ${proState.planLabel}",
                                        color = Color(0xFF34D399),
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 13.sp
                                    )
                                    if (proState.licenseKey.isNotBlank()) {
                                        Text(
                                            proState.licenseKey,
                                            color = Color.White,
                                            fontFamily = FontFamily.Monospace,
                                            fontSize = 11.sp
                                        )
                                    }
                                }
                                Row {
                                    if (proState.licenseKey.isNotBlank()) {
                                        IconButton(onClick = {
                                            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                            cm.setPrimaryClip(ClipData.newPlainText("iLing License Key", proState.licenseKey))
                                            onShowMessage("License key copied — keep it safe for device restore")
                                        }) {
                                            Icon(Icons.Default.ContentCopy, contentDescription = "Copy Key", tint = Color.White)
                                        }
                                    }
                                    OutlinedButton(onClick = onResetPro) {
                                        Text("Clear", color = Color.White, fontSize = 11.sp)
                                    }
                                }
                            }
                        }
                    }

                    when (activeTab) {
                        MembershipTab.CHECKOUT -> {
                            Text(
                                "Choose Membership Tier",
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp
                            )

                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                ProPlan.entries.forEach { plan ->
                                    val selected = selectedPlan == plan
                                    val scale by animateFloatAsState(
                                        targetValue = if (selected) 1.02f else 0.99f,
                                        animationSpec = spring(dampingRatio = 0.6f, stiffness = 400f),
                                        label = "planScale"
                                    )
                                    val highlight = if (plan == ProPlan.MAX) Color(0xFF38BDF8) else Color(0xFFFACC15)
                                    Column(
                                        modifier = Modifier
                                            .weight(1f)
                                            .scale(scale)
                                            .clip(RoundedCornerShape(14.dp))
                                            .background(if (selected) highlight.copy(alpha = 0.14f) else IlingColors.DarkBg)
                                            .border(
                                                1.5.dp,
                                                if (selected) highlight else IlingColors.DarkDivider,
                                                RoundedCornerShape(14.dp)
                                            )
                                            .clickable { selectedPlan = plan }
                                            .padding(12.dp),
                                        verticalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Text(
                                            plan.label,
                                            color = if (selected) highlight else Color.White,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 13.sp
                                        )
                                        Text(
                                            "KES ${plan.kesAmount}",
                                            color = Color.White,
                                            fontWeight = FontWeight.Black,
                                            fontSize = 17.sp
                                        )
                                        Text(
                                            plan.tagline,
                                            color = IlingColors.TextSecondary,
                                            fontSize = 10.sp
                                        )
                                        Spacer(Modifier.height(4.dp))
                                        val tier = if (plan == ProPlan.MAX) FeatureTier.MAX else FeatureTier.PRO
                                        FeatureCatalog.byTier(tier).take(4).forEach { feat ->
                                            Text("• ${feat.title}", color = IlingColors.TextSecondary, fontSize = 10.sp, lineHeight = 13.sp)
                                        }
                                    }
                                }
                            }

                            // Explicit Base vs Premium separation card
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(IlingColors.DarkBg)
                                    .border(1.dp, IlingColors.DarkDivider, RoundedCornerShape(12.dp))
                                    .padding(10.dp),
                                verticalArrangement = Arrangement.spacedBy(3.dp)
                            ) {
                                Text("Always Included Free in Base Core:", color = Color(0xFF34D399), fontWeight = FontWeight.Bold, fontSize = 11.sp)
                                FeatureCatalog.byTier(FeatureTier.FREE).forEach { baseFeat ->
                                    Text("✓ ${baseFeat.title}", color = IlingColors.TextMuted, fontSize = 10.sp)
                                }
                            }

                            // M-Pesa STK Form
                            Surface(
                                color = Color.White,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        MpesaBrandBadge()
                                        Text(
                                            "KES ${selectedPlan.kesAmount}",
                                            color = Color(0xFF15803D),
                                            fontWeight = FontWeight.Black,
                                            fontSize = 14.sp
                                        )
                                    }

                                    Text(
                                        "Enter your Safaricom M-Pesa phone number to receive the instant STK Push PIN prompt.",
                                        color = Color(0xFF334155),
                                        fontSize = 11.sp
                                    )

                                    OutlinedTextField(
                                        value = phoneInput,
                                        onValueChange = { phoneInput = it },
                                        singleLine = true,
                                        placeholder = { Text("07XX XXX XXX", color = Color(0xFF94A3B8)) },
                                        label = { Text("Your M-Pesa Number") },
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                                        modifier = Modifier.fillMaxWidth()
                                    )

                                    Button(
                                        enabled = !busy,
                                        onClick = { onInitiateStk(selectedPlan, phoneInput, false) },
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = Color(0xFF15803D),
                                            contentColor = Color.White
                                        ),
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(46.dp)
                                    ) {
                                        Text(
                                            if (busy) "Waiting for M-Pesa PIN..." else "Send M-Pesa STK Push (KES ${selectedPlan.kesAmount})",
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 13.sp
                                        )
                                    }

                                    if (stkSession.needsSandboxFallback) {
                                        OutlinedButton(
                                            enabled = !busy,
                                            onClick = { onInitiateStk(selectedPlan, phoneInput, true) },
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Text(
                                                "Run Sandbox STK Preview (D1 License Issue)",
                                                color = Color(0xFF0F172A),
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 11.sp
                                            )
                                        }
                                    }
                                }
                            }

                            if (stkSession.status != "idle" && stkSession.message.isNotBlank()) {
                                val bg = when (stkSession.status) {
                                    "confirmed" -> Color(0xFF14532D)
                                    "failed" -> Color(0xFF7F1D1D)
                                    else -> Color(0xFF0C4A6E)
                                }
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(bg)
                                        .padding(12.dp),
                                    verticalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Text(
                                        stkSession.message,
                                        color = Color.White,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 12.sp
                                    )
                                    if (stkSession.licenseKey.isNotBlank()) {
                                        Text(
                                            "Issued License Key: ${stkSession.licenseKey}",
                                            color = Color(0xFF86EFAC),
                                            fontFamily = FontFamily.Monospace,
                                            fontSize = 11.sp
                                        )
                                    }
                                }
                            }
                        }

                        MembershipTab.RESTORE -> {
                            Surface(
                                color = IlingColors.DarkBg,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .border(1.dp, IlingColors.DarkDivider, RoundedCornerShape(14.dp))
                            ) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Text(
                                        "Zero-Identity License Restore",
                                        color = Color.White,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp
                                    )
                                    Text(
                                        "iLing verifies only the SHA-256 hash of your anonymous license key (ILNG-PRO-... or ILNG-MAX-...). No phone number or chat identity is stored.",
                                        color = IlingColors.TextSecondary,
                                        fontSize = 11.sp
                                    )
                                    OutlinedTextField(
                                        value = licenseInput,
                                        onValueChange = { licenseInput = it },
                                        singleLine = true,
                                        placeholder = { Text("ILNG-PRO-XXXX-XXXX-XXXX") },
                                        label = { Text("License Key") },
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    Button(
                                        enabled = !busy && licenseInput.isNotBlank(),
                                        onClick = { onVerifyLicenseKey(licenseInput) },
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Text("Verify & Unlock Device", fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }

                        MembershipTab.SUPPORT -> {
                            Surface(
                                color = IlingColors.DarkBg,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .border(1.dp, IlingColors.DarkDivider, RoundedCornerShape(14.dp))
                            ) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Text(
                                        "Active Developer Priority Desk (Max)",
                                        color = Color(0xFF38BDF8),
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp
                                    )
                                    if (!proState.isMaxActive) {
                                        Text(
                                            "Active developer support is included with iLing Max (KES 800/year). Upgrade in the M-Pesa STK tab.",
                                            color = IlingColors.TextSecondary,
                                            fontSize = 12.sp
                                        )
                                    } else {
                                        OutlinedTextField(
                                            value = supportSubject,
                                            onValueChange = { supportSubject = it },
                                            singleLine = true,
                                            label = { Text("Subject") },
                                            modifier = Modifier.fillMaxWidth()
                                        )
                                        OutlinedTextField(
                                            value = supportBody,
                                            onValueChange = { supportBody = it },
                                            minLines = 3,
                                            label = { Text("Issue or Custom Request") },
                                            modifier = Modifier.fillMaxWidth()
                                        )
                                        OutlinedTextField(
                                            value = supportHandle,
                                            onValueChange = { supportHandle = it },
                                            singleLine = true,
                                            label = { Text("Reply Handle (@telegram or Discord user)") },
                                            modifier = Modifier.fillMaxWidth()
                                        )
                                        Button(
                                            enabled = !busy && supportSubject.isNotBlank() && supportBody.isNotBlank(),
                                            onClick = {
                                                onSubmitSupport(supportSubject, supportBody, supportChannel, supportHandle)
                                            },
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Text("Send Priority Support Ticket", fontWeight = FontWeight.Bold)
                                        }
                                        if (!supportFeedback.isNullOrBlank()) {
                                            Text(supportFeedback, color = Color(0xFF34D399), fontSize = 11.sp)
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Community Strip (Custom Icons — No Raw Links)
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(IlingColors.DarkBg)
                            .border(1.dp, IlingColors.DarkDivider, RoundedCornerShape(12.dp))
                            .padding(12.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Text(
                            "${DeveloperInfo.NAME} • Ref $telegramRefCode",
                            color = Color.White,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp
                        )
                        CommunityIconStrip(pairingUrl = pairingUri.ifBlank { DeveloperInfo.WEB_ORIGIN }, refCode = telegramRefCode)
                    }
                }
            }
        }
    }
}

@Composable
fun MpesaBrandBadge(modifier: Modifier = Modifier) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier
            .clip(RoundedCornerShape(8.dp))
            .background(Color(0xFFECFDF5))
            .border(1.dp, Color(0xFF16A34A).copy(alpha = 0.45f), RoundedCornerShape(8.dp))
            .padding(horizontal = 8.dp, vertical = 4.dp)
    ) {
        Text("M", color = Color(0xFF15803D), fontWeight = FontWeight.Black, fontSize = 14.sp)
        Canvas(modifier = Modifier.size(16.dp).padding(horizontal = 2.dp)) {
            val h = size.height
            val w = size.width
            drawLine(
                color = Color(0xFF15803D),
                start = Offset(0f, h * 0.65f),
                end = Offset(w, h * 0.65f),
                strokeWidth = 3f,
                cap = StrokeCap.Round
            )
            val phone = Path().apply {
                moveTo(w * 0.25f, h * 0.15f)
                lineTo(w * 0.78f, h * 0.15f)
                lineTo(w * 0.78f, h * 0.85f)
                lineTo(w * 0.25f, h * 0.85f)
                close()
            }
            drawPath(phone, color = Color(0xFFDC2626), style = Stroke(width = 2.4f))
        }
        Text("PESA", color = Color(0xFF15803D), fontWeight = FontWeight.Black, fontSize = 14.sp)
    }
}
