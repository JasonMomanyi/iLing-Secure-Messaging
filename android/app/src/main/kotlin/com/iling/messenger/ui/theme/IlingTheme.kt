package com.iling.messenger.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import com.iling.messenger.data.AccentPreset
import com.iling.messenger.data.FontStyle
import com.iling.messenger.data.ThemeState
import com.iling.messenger.data.WallpaperPreset

object IlingColors {
    val DarkBg = Color(0xFF313338)
    val DarkSidebar = Color(0xFF1E1F22)
    val DarkSurface = Color(0xFF2B2D31)
    val DarkInput = Color(0xFF383A40)
    val DarkHover = Color(0xFF35373C)
    val DarkDivider = Color(0xFF1F2023)

    val StateWarning = Color(0xFFF0B232)
    val StateDanger = Color(0xFFF23F42)
    val StateSuccess = Color(0xFF23A559)

    val TextPrimary = Color(0xFFF2F3F5)
    val TextSecondary = Color(0xFFB5BAC1)
    val TextMuted = Color(0xFF80848E)

    val AvatarPalette = listOf(
        0xFF5865F2L,
        0xFF2563EBL,
        0xFF059669L,
        0xFFE11D48L,
        0xFFD97706L,
        0xFF9333EAL,
        0xFF4F46E5L,
        0xFF0D9488L,
        0xFF4B5563L
    )

    fun accentColor(preset: AccentPreset): Color = when (preset) {
        AccentPreset.PURPLE -> Color(0xFF5865F2)
        AccentPreset.BLUE -> Color(0xFF3B82F6)
        AccentPreset.EMERALD -> Color(0xFF23A559)
        AccentPreset.ROSE -> Color(0xFFF23F42)
        AccentPreset.AMBER -> Color(0xFFF0B232)
    }

    fun accentDark(preset: AccentPreset): Color = when (preset) {
        AccentPreset.PURPLE -> Color(0xFF4752C4)
        AccentPreset.BLUE -> Color(0xFF2563EB)
        AccentPreset.EMERALD -> Color(0xFF148C46)
        AccentPreset.ROSE -> Color(0xFFE11D48)
        AccentPreset.AMBER -> Color(0xFFD97706)
    }

    fun wallpaperBrush(preset: WallpaperPreset): Brush = when (preset) {
        WallpaperPreset.DISCORD_DARK -> Brush.verticalGradient(listOf(DarkBg, DarkBg))
        WallpaperPreset.MIDNIGHT -> Brush.verticalGradient(
            listOf(Color(0xFF111827), Color(0xFF1A1C2E), Color(0xFF111827))
        )
        WallpaperPreset.TWILIGHT -> Brush.linearGradient(
            listOf(Color(0xFF1F102E), DarkBg, Color(0xFF101A2E))
        )
        WallpaperPreset.FOREST -> Brush.linearGradient(
            listOf(Color(0xFF111827), Color(0xFF061612), Color(0xFF111827))
        )
        WallpaperPreset.MATRIX -> Brush.verticalGradient(
            listOf(Color(0xFF002200), DarkBg, DarkBg)
        )
    }
}

@Composable
fun IlingTheme(
    themeState: ThemeState,
    content: @Composable () -> Unit
) {
    val accent = IlingColors.accentColor(themeState.accent)
    val fontFamily = when (themeState.font) {
        FontStyle.SANS -> FontFamily.SansSerif
        FontStyle.SERIF -> FontFamily.Serif
        FontStyle.MONO -> FontFamily.Monospace
    }

    val colorScheme = darkColorScheme(
        primary = accent,
        onPrimary = Color.White,
        secondary = IlingColors.accentDark(themeState.accent),
        background = IlingColors.DarkBg,
        onBackground = IlingColors.TextPrimary,
        surface = IlingColors.DarkSurface,
        onSurface = IlingColors.TextPrimary,
        surfaceVariant = IlingColors.DarkInput,
        onSurfaceVariant = IlingColors.TextSecondary,
        error = IlingColors.StateDanger,
        outline = IlingColors.DarkDivider
    )

    val base = Typography()
    val typography = Typography(
        displaySmall = base.displaySmall.copy(fontFamily = fontFamily),
        headlineMedium = base.headlineMedium.copy(fontFamily = fontFamily),
        headlineSmall = base.headlineSmall.copy(fontFamily = fontFamily),
        titleLarge = base.titleLarge.copy(fontFamily = fontFamily),
        titleMedium = base.titleMedium.copy(fontFamily = fontFamily),
        bodyLarge = base.bodyLarge.copy(fontFamily = fontFamily),
        bodyMedium = base.bodyMedium.copy(fontFamily = fontFamily),
        bodySmall = base.bodySmall.copy(fontFamily = fontFamily),
        labelMedium = base.labelMedium.copy(fontFamily = fontFamily),
        labelSmall = base.labelSmall.copy(fontFamily = fontFamily)
    )

    MaterialTheme(
        colorScheme = colorScheme,
        typography = typography,
        content = content
    )
}
