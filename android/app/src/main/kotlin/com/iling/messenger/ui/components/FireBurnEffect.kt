package com.iling.messenger.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlin.math.sin

@Composable
fun AnimatedFireButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    contentDesc: String = "Burn Immediately"
) {
    val infinite = rememberInfiniteTransition(label = "ember")
    val pulse by infinite.animateFloat(
        initialValue = 0.94f,
        targetValue = 1.12f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 720, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "flamePulse"
    )
    val glowAlpha by infinite.animateFloat(
        initialValue = 0.22f,
        targetValue = 0.55f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 680, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "flameGlow"
    )

    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .size(36.dp)
            .clip(CircleShape)
            .clickable(onClick = onClick)
            .semantics { contentDescription = contentDesc }
            .testTag("btn_fire_burn")
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(
                        Color(0xFFFF6B00).copy(alpha = glowAlpha),
                        Color(0xFFEF4444).copy(alpha = glowAlpha * 0.45f),
                        Color.Transparent
                    )
                )
            )
        }
        Icon(
            imageVector = Icons.Default.LocalFireDepartment,
            contentDescription = contentDesc,
            tint = Color(0xFFFF7A18),
            modifier = Modifier
                .size(21.dp)
                .scale(pulse)
                .padding(1.dp)
        )
    }
}

/**
 * Animated combustion wave that rises bottom-to-top across the screen/chat pane
 * when Fire Burn is triggered, then fires [onBurnFinished] to purge data.
 */
@Composable
fun FireBurnSweepOverlay(
    burning: Boolean,
    onBurnFinished: () -> Unit,
    modifier: Modifier = Modifier
) {
    val progress by animateFloatAsState(
        targetValue = if (burning) 1f else 0f,
        animationSpec = tween(durationMillis = 620, easing = FastOutSlowInEasing),
        label = "fireSweepProgress"
    )

    LaunchedEffect(burning) {
        if (burning) {
            delay(640L)
            onBurnFinished()
        }
    }

    if (!burning && progress <= 0.01f) return

    Canvas(modifier = modifier.fillMaxSize()) {
        val w = size.width
        val h = size.height
        val flameTop = h * (1f - progress * 1.18f)

        // Glowing combustion curtain sweeping upward
        drawRect(
            brush = Brush.verticalGradient(
                colorStops = arrayOf(
                    0.0f to Color.Transparent,
                    (flameTop / h).coerceIn(0f, 1f) to Color(0xFFFF9500).copy(alpha = 0.72f),
                    ((flameTop + h * 0.14f) / h).coerceIn(0f, 1f) to Color(0xFFEF4444).copy(alpha = 0.85f),
                    1.0f to Color(0xFF180808).copy(alpha = 0.92f)
                )
            )
        )

        // Rising embers & flame tongues along the leading edge
        val emberCount = 18
        for (i in 0 until emberCount) {
            val frac = i.toFloat() / (emberCount - 1)
            val x = w * frac + sin(progress * 9f + i * 1.7f) * 18f
            val y = flameTop - (i % 5) * 26f * (0.4f + progress)
            val radius = (18f + (i % 4) * 9f) * (1.15f - progress * 0.35f)
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(
                        Color(0xFFFFE066).copy(alpha = 0.9f),
                        Color(0xFFFF6B00).copy(alpha = 0.75f),
                        Color(0xFFDC2626).copy(alpha = 0f)
                    ),
                    center = Offset(x, y),
                    radius = radius.coerceAtLeast(4f)
                ),
                radius = radius.coerceAtLeast(4f),
                center = Offset(x, y)
            )
        }
    }
}
