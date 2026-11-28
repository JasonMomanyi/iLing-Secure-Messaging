package com.iling.messenger.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Call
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
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import com.iling.messenger.R
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.iling.messenger.data.MerchantPaymentInfo
import com.iling.messenger.data.PaymentMethodOption
import com.iling.messenger.data.PaymentOrderInfo
import com.iling.messenger.data.ProEntitlementState
import com.iling.messenger.data.ProPlan
import com.iling.messenger.ui.theme.IlingColors
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun ProWalletDialog(
    proState: ProEntitlementState,
    darajaLive: Boolean,
    currentOrder: PaymentOrderInfo?,
    busy: Boolean,
    statusMessage: String?,
    onCreateOrder: (ProPlan, PaymentMethodOption, Int, String) -> Unit,
    onConfirmReference: (PaymentOrderInfo, String) -> Unit,
    onActivateSandbox: (ProPlan) -> Unit,
    onResetPro: () -> Unit,
    onShowMessage: (String) -> Unit,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    var selectedPlan by remember { mutableStateOf(ProPlan.TEST_PASS) }
    var selectedMethod by remember { mutableStateOf(PaymentMethodOption.MPESA_KENYA) }
    var amountText by remember { mutableStateOf(ProPlan.TEST_PASS.kesAmount.toString()) }
    var phoneInput by remember { mutableStateOf(MerchantPaymentInfo.LOCAL_NUMBER) }
    var txRefInput by remember { mutableStateOf("") }

    val kesValue = (amountText.toIntOrNull() ?: selectedPlan.kesAmount).coerceAtLeast(10)
    val usdText = String.format(Locale.US, "%.2f", kesValue.toDouble() / MerchantPaymentInfo.FX_KES_PER_USD)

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
                // Blue wallet banner matching mobile/web checkout design
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.horizontalGradient(
                                listOf(Color(0xFF0FA3E2), Color(0xFF1396D4), Color(0xFF2563EB))
                            )
                        )
                        .padding(horizontal = 16.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        Image(
                            painter = painterResource(R.drawable.iling_brand_pro),
                            contentDescription = "iLing Pro",
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(Color.White.copy(alpha = 0.92f))
                                .padding(2.dp)
                        )
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Text("iLing Pro — Add Funds", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            Text("M-Pesa • Airtel • Visa/Mastercard • PayPal • Crypto", color = Color.White.copy(alpha = 0.88f), fontSize = 10.sp)
                        }
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White)
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .background(IlingColors.DarkBg)
                        .verticalScroll(rememberScrollState())
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    if (proState.isProActive) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(IlingColors.StateSuccess.copy(alpha = 0.14f))
                                .border(1.dp, IlingColors.StateSuccess.copy(alpha = 0.45f), RoundedCornerShape(12.dp))
                                .padding(12.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    "✓ ${proState.planLabel} Active" + if (proState.sandbox) " (Sandbox)" else "",
                                    color = Color(0xFF34D399),
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp
                                )
                                Text(
                                    "Reset",
                                    color = IlingColors.TextMuted,
                                    fontSize = 11.sp,
                                    modifier = Modifier.clickable { onResetPro() }
                                )
                            }
                            Text(
                                "Pass: ${proState.passToken} • Exp: ${formatDate(proState.expiresAtMs)}",
                                color = IlingColors.TextSecondary,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 10.sp
                            )
                        }
                    }

                    // Service Tiers
                    Text("CHOOSE SERVICE PLAN", color = IlingColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        ProPlan.entries.forEach { plan ->
                            val selected = selectedPlan == plan
                            Column(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(if (selected) Color(0xFF0FA3E2).copy(alpha = 0.16f) else IlingColors.DarkSurface)
                                    .border(
                                        1.5.dp,
                                        if (selected) Color(0xFF0FA3E2) else IlingColors.DarkDivider,
                                        RoundedCornerShape(12.dp)
                                    )
                                    .clickable {
                                        selectedPlan = plan
                                        amountText = plan.kesAmount.toString()
                                    }
                                    .padding(10.dp)
                            ) {
                                Text(plan.label, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 11.sp, maxLines = 1)
                                Spacer(Modifier.height(4.dp))
                                Text("${plan.kesAmount} KES", color = Color(0xFF38BDF8), fontWeight = FontWeight.Black, fontSize = 14.sp)
                                Text("~$${String.format(Locale.US, "%.2f", plan.usdAmount)}", color = IlingColors.TextMuted, fontSize = 10.sp)
                            }
                        }
                    }

                    // Payment Brand Logo Badges + Method Selection
                    Text("CHOOSE PAYMENT METHOD", color = IlingColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState())
                    ) {
                        PaymentMethodOption.entries.forEach { method ->
                            PaymentBrandChip(
                                method = method,
                                selected = selectedMethod == method,
                                onClick = { selectedMethod = method }
                            )
                        }
                    }

                    // Direct Merchant Recipient Box (0794463828 / +254 794 463 828)
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(IlingColors.DarkSurface)
                            .border(1.dp, IlingColors.DarkInput, RoundedCornerShape(12.dp))
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Text("Instruction • ${selectedMethod.label} (${selectedMethod.countryTag})", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            if (selectedMethod == PaymentMethodOption.MPESA_KENYA) {
                                MpesaBrandBadge()
                            }
                        }

                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(Color(0xFF23A559).copy(alpha = 0.13f))
                                .border(1.dp, Color(0xFF23A559).copy(alpha = 0.45f), RoundedCornerShape(10.dp))
                                .padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text("DIRECT TEST MERCHANT NUMBER", color = Color(0xFF34D399), fontWeight = FontWeight.Bold, fontSize = 10.sp)
                            Text(
                                "${MerchantPaymentInfo.LOCAL_NUMBER}  (${MerchantPaymentInfo.DISPLAY_NUMBER})",
                                color = Color.White,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Black,
                                fontSize = 15.sp
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                OutlinedButton(
                                    onClick = {
                                        copyMerchant(context, MerchantPaymentInfo.LOCAL_NUMBER)
                                        onShowMessage("Copied ${MerchantPaymentInfo.LOCAL_NUMBER}")
                                    },
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(14.dp))
                                    Spacer(Modifier.width(5.dp))
                                    Text("Copy Number", fontSize = 11.sp)
                                }
                                Button(
                                    onClick = {
                                        copyMerchant(context, MerchantPaymentInfo.LOCAL_NUMBER)
                                        val dialIntent = Intent(Intent.ACTION_DIAL).apply {
                                            data = Uri.parse("tel:" + Uri.encode("*334#"))
                                        }
                                        context.startActivity(dialIntent)
                                        onShowMessage("Copied 0794463828 — dial *334# to send via M-Pesa")
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF43B02A)),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Icon(Icons.Default.Call, contentDescription = null, modifier = Modifier.size(14.dp), tint = Color.White)
                                    Spacer(Modifier.width(5.dp))
                                    Text("Open M-Pesa", fontSize = 11.sp, color = Color.White)
                                }
                            }
                        }

                        Text(
                            "1. Enter KES amount (Min 0.08 USD = 10 KES | 1 USD = 130 KES).\n" +
                                "2. Enter your phone/account & tap Add Funds Securely.\n" +
                                "3. Send funds directly to 0794463828 (+254 794 463 828).\n" +
                                "4. Paste your M-Pesa confirmation code or SMS below to unlock Pro.",
                            color = IlingColors.TextSecondary,
                            fontSize = 11.sp,
                            lineHeight = 16.sp
                        )
                        Text(
                            "Minimum deposit: 0.08 USD = 10 KES  •  ~$usdText USD",
                            color = Color(0xFFF87171),
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }

                    // Amount & Phone Inputs
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = amountText,
                            onValueChange = { amountText = it.filter { ch -> ch.isDigit() } },
                            label = { Text("Amount (KES)") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            modifier = Modifier.weight(0.9f)
                        )
                        OutlinedTextField(
                            value = phoneInput,
                            onValueChange = { phoneInput = it },
                            label = {
                                Text(
                                    if (selectedMethod == PaymentMethodOption.MPESA_KENYA || selectedMethod == PaymentMethodOption.AIRTEL_KENYA) {
                                        "Your Phone Number"
                                    } else {
                                        "Wallet / Email"
                                    }
                                )
                            },
                            singleLine = true,
                            modifier = Modifier.weight(1.3f)
                        )
                    }

                    // Yellow CTA button matching reference
                    Button(
                        onClick = { onCreateOrder(selectedPlan, selectedMethod, kesValue, phoneInput) },
                        enabled = !busy,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color(0xFFFACC15),
                            contentColor = Color(0xFF111827)
                        ),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                    ) {
                        Text(
                            text = if (busy) "Processing..." else if (darajaLive && selectedMethod == PaymentMethodOption.MPESA_KENYA) {
                                "🚀 Send M-Pesa STK Prompt"
                            } else {
                                "🚀 Add Funds Securely"
                            },
                            fontWeight = FontWeight.Black,
                            fontSize = 14.sp
                        )
                    }

                    if (!statusMessage.isNullOrBlank()) {
                        Text(
                            statusMessage,
                            color = Color(0xFFBAE6FD),
                            fontSize = 12.sp,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(Color(0xFF0FA3E2).copy(alpha = 0.14f))
                                .padding(10.dp)
                        )
                    }

                    if (currentOrder != null) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(IlingColors.DarkSurface)
                                .border(1.dp, Color(0xFFFACC15).copy(alpha = 0.45f), RoundedCornerShape(12.dp))
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text(
                                "Order ${currentOrder.id} • ${currentOrder.amountKes} KES • ${currentOrder.status.uppercase()}",
                                color = Color(0xFFFACC15),
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp
                            )
                            OutlinedTextField(
                                value = txRefInput,
                                onValueChange = { txRefInput = it },
                                label = { Text("M-Pesa Code / Confirmation SMS / Tx Ref") },
                                minLines = 2,
                                maxLines = 3,
                                modifier = Modifier.fillMaxWidth()
                            )
                            Button(
                                onClick = { onConfirmReference(currentOrder, txRefInput) },
                                enabled = txRefInput.isNotBlank() && !busy,
                                colors = ButtonDefaults.buttonColors(containerColor = IlingColors.StateSuccess),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text("Verify Transfer & Unlock iLing Pro", color = Color.White, fontWeight = FontWeight.Bold)
                            }
                        }
                    }

                    // Pro benefits + QA Sandbox Pass
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(IlingColors.DarkSurface)
                            .padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Unlocked by iLing Pro", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            Text("1.2s priority sync • 5s/10s burn • 30d vault • Pro badge", color = IlingColors.TextMuted, fontSize = 10.sp)
                        }
                        Spacer(Modifier.width(8.dp))
                        OutlinedButton(onClick = { onActivateSandbox(selectedPlan) }, enabled = !busy) {
                            Text("QA Sandbox", fontSize = 11.sp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PaymentBrandChip(
    method: PaymentMethodOption,
    selected: Boolean,
    onClick: () -> Unit
) {
    val borderColor = when {
        !selected -> Color.Transparent
        method == PaymentMethodOption.MPESA_KENYA -> Color(0xFF43B02A)
        method == PaymentMethodOption.AIRTEL_KENYA -> Color(0xFFED1C24)
        method == PaymentMethodOption.CARD_GLOBAL -> Color(0xFF2563EB)
        method == PaymentMethodOption.PAYPAL_GLOBAL -> Color(0xFF0070BA)
        else -> Color(0xFF26A17B)
    }

    val containerBg = if (method == PaymentMethodOption.CRYPTO_USDT) Color(0xFF111827) else Color.White

    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(10.dp))
            .background(containerBg)
            .border(2.dp, borderColor, RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        when (method) {
            PaymentMethodOption.MPESA_KENYA -> MpesaBrandBadge()
            PaymentMethodOption.AIRTEL_KENYA -> {
                Box(modifier = Modifier.size(14.dp).clip(CircleShape).background(Color(0xFFED1C24)))
                Spacer(Modifier.width(5.dp))
                Text("airtel money", color = Color(0xFFED1C24), fontWeight = FontWeight.ExtraBold, fontSize = 11.sp)
            }
            PaymentMethodOption.CARD_GLOBAL -> {
                Text("VISA", color = Color(0xFF1A1F71), fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic, fontSize = 12.sp)
                Spacer(Modifier.width(5.dp))
                Canvas(modifier = Modifier.size(width = 22.dp, height = 14.dp)) {
                    drawCircle(color = Color(0xFFEB001B), radius = 6.dp.toPx(), center = Offset(6.dp.toPx(), size.height / 2))
                    drawCircle(color = Color(0xFFF79E1B).copy(alpha = 0.88f), radius = 6.dp.toPx(), center = Offset(14.dp.toPx(), size.height / 2))
                }
            }
            PaymentMethodOption.PAYPAL_GLOBAL -> {
                Text("Pay", color = Color(0xFF003087), fontWeight = FontWeight.ExtraBold, fontSize = 12.sp)
                Text("Pal", color = Color(0xFF0070BA), fontWeight = FontWeight.ExtraBold, fontSize = 12.sp)
            }
            PaymentMethodOption.CRYPTO_USDT -> {
                Box(
                    modifier = Modifier.size(16.dp).clip(CircleShape).background(Color(0xFF26A17B)),
                    contentAlignment = Alignment.Center
                ) {
                    Text("₮", color = Color.White, fontWeight = FontWeight.Black, fontSize = 10.sp)
                }
                Spacer(Modifier.width(5.dp))
                Text("USDT / BTC", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 11.sp)
            }
        }
    }
}

@Composable
private fun MpesaBrandBadge() {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text("M", color = Color(0xFF1F2937), fontWeight = FontWeight.Black, fontSize = 13.sp)
        Spacer(Modifier.width(2.dp))
        Canvas(modifier = Modifier.size(width = 14.dp, height = 18.dp)) {
            drawRoundRect(
                color = Color(0xFF43B02A),
                cornerRadius = androidx.compose.ui.geometry.CornerRadius(2.dp.toPx(), 2.dp.toPx())
            )
            drawRoundRect(
                color = Color.White,
                topLeft = Offset(2.5.dp.toPx(), 3.dp.toPx()),
                size = androidx.compose.ui.geometry.Size(size.width - 5.dp.toPx(), size.height - 8.dp.toPx())
            )
            val wave = Path().apply {
                moveTo(0f, size.height * 0.55f)
                cubicTo(size.width * 0.35f, size.height * 0.25f, size.width * 0.65f, size.height * 0.85f, size.width, size.height * 0.4f)
            }
            drawPath(path = wave, color = Color(0xFFE11D48), style = Stroke(width = 1.8.dp.toPx(), cap = StrokeCap.Round))
        }
        Spacer(Modifier.width(2.dp))
        Text("PESA", color = Color(0xFF43B02A), fontWeight = FontWeight.Black, fontSize = 12.sp)
    }
}

private fun copyMerchant(context: Context, number: String) {
    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
    cm?.setPrimaryClip(ClipData.newPlainText("M-Pesa Test Number", number))
}

private fun formatDate(ms: Long): String =
    SimpleDateFormat("MMM d, yyyy", Locale.US).format(Date(ms))
