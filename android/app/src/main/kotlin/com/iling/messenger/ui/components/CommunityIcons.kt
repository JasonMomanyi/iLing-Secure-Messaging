package com.iling.messenger.ui.components

import android.content.Intent
import android.net.Uri
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.iling.messenger.data.DeveloperInfo
import com.iling.messenger.data.PremiumBillingManager

@Composable
fun CommunityIconStrip(
    pairingUrl: String = DeveloperInfo.WEB_ORIGIN,
    refCode: String = "ILNG-TG-SECURE",
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val openUrl: (String) -> Unit = { target ->
        runCatching {
            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(target)))
        }
    }

    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        IconTile(
            description = "Website",
            accent = Color(0xFF38BDF8),
            onClick = { openUrl(DeveloperInfo.WEBSITE_URL) }
        ) {
            Canvas(Modifier.size(18.dp)) {
                val r = size.minDimension * 0.42f
                val c = center
                drawCircle(Color(0xFF38BDF8), radius = r, center = c, style = Stroke(2.4f))
                drawOval(
                    Color(0xFF38BDF8),
                    topLeft = Offset(c.x - r * 0.45f, c.y - r),
                    size = androidx.compose.ui.geometry.Size(r * 0.9f, r * 2f),
                    style = Stroke(2.0f)
                )
                drawLine(Color(0xFF38BDF8), Offset(c.x - r, c.y), Offset(c.x + r, c.y), strokeWidth = 2.0f)
            }
        }

        IconTile(
            description = "Developer Discord",
            accent = Color(0xFF5865F2),
            onClick = { openUrl(DeveloperInfo.DISCORD_PROFILE_URL) }
        ) {
            Canvas(Modifier.size(18.dp)) {
                val w = size.width
                val h = size.height
                val p = Path().apply {
                    moveTo(w * 0.22f, h * 0.25f)
                    lineTo(w * 0.78f, h * 0.25f)
                    lineTo(w * 0.88f, h * 0.75f)
                    lineTo(w * 0.65f, h * 0.82f)
                    lineTo(w * 0.58f, h * 0.72f)
                    lineTo(w * 0.42f, h * 0.72f)
                    lineTo(w * 0.35f, h * 0.82f)
                    lineTo(w * 0.12f, h * 0.75f)
                    close()
                }
                drawPath(p, color = Color(0xFF818CF8), style = Stroke(2.2f))
                drawCircle(Color.White, radius = w * 0.08f, center = Offset(w * 0.38f, h * 0.52f))
                drawCircle(Color.White, radius = w * 0.08f, center = Offset(w * 0.62f, h * 0.52f))
            }
        }

        IconTile(
            description = "Discord Community",
            accent = Color(0xFF818CF8),
            onClick = { openUrl(DeveloperInfo.DISCORD_SERVER_URL) }
        ) {
            Canvas(Modifier.size(18.dp)) {
                val w = size.width
                val h = size.height
                drawCircle(Color(0xFF818CF8), radius = w * 0.16f, center = Offset(w * 0.34f, h * 0.42f), style = Stroke(2.1f))
                drawCircle(Color(0xFF818CF8), radius = w * 0.14f, center = Offset(w * 0.68f, h * 0.46f), style = Stroke(2.1f))
                drawLine(Color(0xFF818CF8), Offset(w * 0.16f, h * 0.78f), Offset(w * 0.52f, h * 0.78f), strokeWidth = 2.4f, cap = StrokeCap.Round)
                drawLine(Color(0xFF818CF8), Offset(w * 0.56f, h * 0.78f), Offset(w * 0.86f, h * 0.78f), strokeWidth = 2.4f, cap = StrokeCap.Round)
            }
        }

        IconTile(
            description = "Telegram Share",
            accent = Color(0xFF2AABEE),
            onClick = { openUrl(PremiumBillingManager.buildTelegramShareUrl(pairingUrl, refCode)) }
        ) {
            Canvas(Modifier.size(18.dp)) {
                val w = size.width
                val h = size.height
                val p = Path().apply {
                    moveTo(w * 0.88f, h * 0.18f)
                    lineTo(w * 0.12f, h * 0.48f)
                    lineTo(w * 0.40f, h * 0.60f)
                    lineTo(w * 0.72f, h * 0.34f)
                    lineTo(w * 0.48f, h * 0.65f)
                    lineTo(w * 0.74f, h * 0.84f)
                    close()
                }
                drawPath(p, color = Color(0xFF2AABEE), style = Stroke(2.2f))
            }
        }

        IconTile(
            description = "Latest Android APK",
            accent = Color(0xFF34D399),
            onClick = { openUrl(DeveloperInfo.LATEST_RELEASE_URL) }
        ) {
            Canvas(Modifier.size(18.dp)) {
                val w = size.width
                val h = size.height
                drawLine(Color(0xFF34D399), Offset(w * 0.50f, h * 0.16f), Offset(w * 0.50f, h * 0.66f), strokeWidth = 2.5f, cap = StrokeCap.Round)
                drawLine(Color(0xFF34D399), Offset(w * 0.30f, h * 0.48f), Offset(w * 0.50f, h * 0.68f), strokeWidth = 2.5f, cap = StrokeCap.Round)
                drawLine(Color(0xFF34D399), Offset(w * 0.70f, h * 0.48f), Offset(w * 0.50f, h * 0.68f), strokeWidth = 2.5f, cap = StrokeCap.Round)
                drawLine(Color(0xFF34D399), Offset(w * 0.22f, h * 0.84f), Offset(w * 0.78f, h * 0.84f), strokeWidth = 2.5f, cap = StrokeCap.Round)
            }
        }
    }
}

@Composable
private fun IconTile(
    description: String,
    accent: Color,
    onClick: () -> Unit,
    content: @Composable () -> Unit
) {
    var pressed by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.92f else 1.0f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
        label = "iconTileScale"
    )
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .size(38.dp)
            .scale(scale)
            .clip(RoundedCornerShape(11.dp))
            .background(Color(0xFF141820))
            .border(1.dp, accent.copy(alpha = 0.42f), RoundedCornerShape(11.dp))
            .clickable {
                pressed = !pressed
                onClick()
            }
            .padding(6.dp)
            .semantics { contentDescription = description }
    ) {
        content()
    }
}
