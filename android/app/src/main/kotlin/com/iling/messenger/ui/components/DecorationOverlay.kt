package com.iling.messenger.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.iling.messenger.data.DecorationPreset
import com.iling.messenger.ui.theme.IlingColors

@Composable
fun DecorationOverlay(
    preset: DecorationPreset,
    accentColor: Color,
    modifier: Modifier = Modifier
) {
    if (preset == DecorationPreset.NONE) return

    val transition = rememberInfiniteTransition(label = "decoration")
    val floatOffset by transition.animateFloat(
        initialValue = -10f,
        targetValue = 10f,
        animationSpec = infiniteRepeatable(
            animation = tween(3200, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "float"
    )

    Box(modifier = modifier.fillMaxSize().alpha(0.22f)) {
        when (preset) {
            DecorationPreset.SPIDER_WEB -> {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val w = size.width
                    for (i in 0..5) {
                        val y = i * 50f
                        drawLine(accentColor, Offset(w, 0f), Offset(w - 220f, y), strokeWidth = 2f)
                        drawLine(Color.Gray, Offset(0f, size.height), Offset(220f, size.height - y), strokeWidth = 2f)
                    }
                }
                Text("🕷️", fontSize = 32.sp, modifier = Modifier.align(Alignment.TopStart).offset(28.dp, (90 + floatOffset).dp))
            }
            DecorationPreset.BUTTERFLIES -> {
                Text("🦋", fontSize = 34.sp, modifier = Modifier.align(Alignment.TopStart).offset(24.dp, (60 + floatOffset).dp))
                Text("🦋", fontSize = 26.sp, modifier = Modifier.align(Alignment.CenterEnd).offset((-36).dp, (-floatOffset).dp))
                Text("🦋", fontSize = 40.sp, modifier = Modifier.align(Alignment.BottomStart).offset(72.dp, (-90 + floatOffset).dp))
            }
            DecorationPreset.HEARTS -> {
                Text("♥", fontSize = 54.sp, color = accentColor, modifier = Modifier.align(Alignment.TopEnd).offset((-24).dp, (70 + floatOffset).dp))
                Text("💖", fontSize = 36.sp, modifier = Modifier.align(Alignment.BottomStart).offset(28.dp, (-100 - floatOffset).dp))
            }
            DecorationPreset.MUSIC -> {
                Text("🎵", fontSize = 38.sp, modifier = Modifier.align(Alignment.TopStart).offset(40.dp, (80 + floatOffset).dp))
                Text("🎶", fontSize = 46.sp, color = accentColor, modifier = Modifier.align(Alignment.BottomEnd).offset((-32).dp, (-110 - floatOffset).dp))
            }
            DecorationPreset.PARTY -> {
                Text("🎈", fontSize = 40.sp, modifier = Modifier.align(Alignment.TopStart).offset(30.dp, (70 + floatOffset).dp))
                Text("🎉", fontSize = 42.sp, modifier = Modifier.align(Alignment.TopEnd).offset((-32).dp, (100 - floatOffset).dp))
                Text("✨", fontSize = 32.sp, modifier = Modifier.align(Alignment.BottomCenter).offset(0.dp, (-120 + floatOffset).dp))
            }
            DecorationPreset.GENIUS -> {
                Text("💡", fontSize = 52.sp, modifier = Modifier.align(Alignment.TopEnd).offset((-24).dp, (75 + floatOffset).dp))
                Text("E = mc²", fontSize = 18.sp, fontFamily = FontFamily.Monospace, color = accentColor, modifier = Modifier.align(Alignment.CenterStart).offset(28.dp, 0.dp))
                Text("🧠", fontSize = 36.sp, modifier = Modifier.align(Alignment.BottomEnd).offset((-40).dp, (-100 - floatOffset).dp))
            }
            DecorationPreset.MATRIX -> {
                Text(
                    text = "1001010101110010101001010101001010100111100101 ".repeat(60),
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp,
                    color = IlingColors.StateSuccess,
                    lineHeight = 14.sp
                )
            }
            DecorationPreset.NONE -> Unit
        }
    }
}
