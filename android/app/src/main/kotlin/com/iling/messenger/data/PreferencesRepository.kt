package com.iling.messenger.data

import android.content.Context
import android.content.SharedPreferences
import com.iling.transport.TransportMode
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

enum class AccentPreset(val key: String, val label: String) {
    PURPLE("purple", "Blurple"),
    BLUE("blue", "Cobalt"),
    EMERALD("emerald", "Emerald"),
    ROSE("rose", "Crimson"),
    AMBER("amber", "Amber");

    companion object {
        fun fromKey(k: String?): AccentPreset = entries.firstOrNull { it.key == k } ?: PURPLE
    }
}

enum class FontStyle(val key: String, val label: String) {
    SANS("sans", "Sans"),
    SERIF("serif", "Serif"),
    MONO("mono", "Mono");

    companion object {
        fun fromKey(k: String?): FontStyle = entries.firstOrNull { it.key == k } ?: SANS
    }
}

enum class WallpaperPreset(val key: String, val label: String) {
    DISCORD_DARK("minimal", "Discord Dark"),
    MIDNIGHT("midnight", "Midnight Mist"),
    TWILIGHT("twilight", "Twilight Zone"),
    FOREST("forest", "Deep Forest"),
    MATRIX("matrix", "Digital Rain");

    companion object {
        fun fromKey(k: String?): WallpaperPreset = entries.firstOrNull { it.key == k } ?: DISCORD_DARK
    }
}

enum class DecorationPreset(val key: String, val label: String, val emoji: String) {
    NONE("none", "None", "🚫"),
    SPIDER_WEB("spider-web", "Webs", "🕸️"),
    BUTTERFLIES("butterflies", "Nature", "🦋"),
    HEARTS("hearts", "Love", "❤️"),
    MUSIC("music", "Rhythm", "🎵"),
    PARTY("party", "Party", "🎉"),
    GENIUS("genius", "Genius", "💡"),
    MATRIX("matrix", "Hacker", "💻");

    companion object {
        fun fromKey(k: String?): DecorationPreset = entries.firstOrNull { it.key == k } ?: NONE
    }
}

data class UserProfileState(
    val name: String = "Anonymous Operative",
    val handle: String = "@operative",
    val status: String = "Online",
    val avatarColorHex: Long = 0xFF5865F2
)

data class ThemeState(
    val accent: AccentPreset = AccentPreset.PURPLE,
    val font: FontStyle = FontStyle.SANS,
    val wallpaper: WallpaperPreset = WallpaperPreset.DISCORD_DARK,
    val decoration: DecorationPreset = DecorationPreset.NONE
)

data class PrivacyNetworkState(
    val incognitoKeyboard: Boolean = true,
    val screenSecurity: Boolean = true,
    val biometricLock: Boolean = false,
    val defaultBurnMs: Long = 3_600_000L,
    val transportMode: TransportMode = TransportMode.INTERNET_RELAY,
    val relayUrl: String = "https://iling-secure-v1.pages.dev",
    val backupRelayUrl: String = "",
    val vaultPinHash: String = "",
    val guideDismissed: Boolean = false,
    val proxyMode: String = "DIRECT",
    val proxyHost: String = "127.0.0.1",
    val proxyPort: Int = 9050,
    val httpsOnlyBrowser: Boolean = true,
    val trackerBlockBrowser: Boolean = true,
    val exifScrubEnabled: Boolean = true
)

data class ProEntitlementState(
    val active: Boolean = false,
    val tier: String = "free",
    val planLabel: String = "Free Core",
    val licenseKey: String = "",
    val expiresAtMs: Long = 0L,
    val activeSupport: Boolean = false,
    val sandbox: Boolean = false
) {
    val isProActive: Boolean
        get() = active && (expiresAtMs == 0L || expiresAtMs > System.currentTimeMillis()) &&
            (tier == "pro" || tier == "max")

    val isMaxActive: Boolean
        get() = active && (expiresAtMs == 0L || expiresAtMs > System.currentTimeMillis()) &&
            tier == "max"
}

class PreferencesRepository(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences("iling_prefs_v2", Context.MODE_PRIVATE)

    private val _profile = MutableStateFlow(loadProfile())
    val profile: StateFlow<UserProfileState> = _profile.asStateFlow()

    private val _theme = MutableStateFlow(loadTheme())
    val theme: StateFlow<ThemeState> = _theme.asStateFlow()

    private val _privacy = MutableStateFlow(loadPrivacy())
    val privacy: StateFlow<PrivacyNetworkState> = _privacy.asStateFlow()

    private val _pro = MutableStateFlow(loadPro())
    val pro: StateFlow<ProEntitlementState> = _pro.asStateFlow()

    fun updateProfile(transform: (UserProfileState) -> UserProfileState) {
        val next = transform(_profile.value)
        _profile.value = next
        prefs.edit()
            .putString("profile_name", next.name)
            .putString("profile_handle", next.handle)
            .putString("profile_status", next.status)
            .putLong("profile_color", next.avatarColorHex)
            .apply()
    }

    fun updateTheme(transform: (ThemeState) -> ThemeState) {
        val next = transform(_theme.value)
        _theme.value = next
        prefs.edit()
            .putString("theme_accent", next.accent.key)
            .putString("theme_font", next.font.key)
            .putString("theme_wallpaper", next.wallpaper.key)
            .putString("theme_decoration", next.decoration.key)
            .apply()
    }

    fun updatePrivacy(transform: (PrivacyNetworkState) -> PrivacyNetworkState) {
        val next = transform(_privacy.value)
        _privacy.value = next
        prefs.edit()
            .putBoolean("priv_incognito", next.incognitoKeyboard)
            .putBoolean("priv_screen_sec", next.screenSecurity)
            .putBoolean("priv_biometric", next.biometricLock)
            .putLong("priv_burn_ms", next.defaultBurnMs)
            .putString("net_transport", next.transportMode.name)
            .putString("net_relay_url", next.relayUrl)
            .putString("net_backup_relay_url", next.backupRelayUrl)
            .putString("priv_vault_pin", next.vaultPinHash)
            .putBoolean("guide_dismissed", next.guideDismissed)
            .putString("net_proxy_mode", next.proxyMode)
            .putString("net_proxy_host", next.proxyHost)
            .putInt("net_proxy_port", next.proxyPort)
            .putBoolean("browser_https_only", next.httpsOnlyBrowser)
            .putBoolean("browser_tracker_block", next.trackerBlockBrowser)
            .putBoolean("priv_exif_scrub", next.exifScrubEnabled)
            .apply()
    }

    fun updatePro(transform: (ProEntitlementState) -> ProEntitlementState) {
        val next = transform(_pro.value)
        _pro.value = next
        prefs.edit()
            .putBoolean("pro_active", next.active)
            .putString("pro_tier", next.tier)
            .putString("pro_plan_label", next.planLabel)
            .putString("pro_license_key", next.licenseKey)
            .putLong("pro_expires_at", next.expiresAtMs)
            .putBoolean("pro_active_support", next.activeSupport)
            .putBoolean("pro_sandbox", next.sandbox)
            .apply()
    }

    private fun loadProfile(): UserProfileState = UserProfileState(
        name = prefs.getString("profile_name", "Anonymous Operative") ?: "Anonymous Operative",
        handle = prefs.getString("profile_handle", "@operative") ?: "@operative",
        status = prefs.getString("profile_status", "Online") ?: "Online",
        avatarColorHex = prefs.getLong("profile_color", 0xFF5865F2)
    )

    private fun loadTheme(): ThemeState = ThemeState(
        accent = AccentPreset.fromKey(prefs.getString("theme_accent", AccentPreset.PURPLE.key)),
        font = FontStyle.fromKey(prefs.getString("theme_font", FontStyle.SANS.key)),
        wallpaper = WallpaperPreset.fromKey(prefs.getString("theme_wallpaper", WallpaperPreset.DISCORD_DARK.key)),
        decoration = DecorationPreset.fromKey(prefs.getString("theme_decoration", DecorationPreset.NONE.key))
    )

    private fun loadPrivacy(): PrivacyNetworkState {
        val tName = prefs.getString("net_transport", TransportMode.INTERNET_RELAY.name)
        val mode = TransportMode.entries.firstOrNull { it.name == tName } ?: TransportMode.INTERNET_RELAY
        return PrivacyNetworkState(
            incognitoKeyboard = prefs.getBoolean("priv_incognito", true),
            screenSecurity = prefs.getBoolean("priv_screen_sec", true),
            biometricLock = prefs.getBoolean("priv_biometric", false),
            defaultBurnMs = prefs.getLong("priv_burn_ms", 3_600_000L),
            transportMode = mode,
            relayUrl = prefs.getString("net_relay_url", "https://iling-secure-v1.pages.dev") ?: "https://iling-secure-v1.pages.dev",
            backupRelayUrl = prefs.getString("net_backup_relay_url", "") ?: "",
            vaultPinHash = prefs.getString("priv_vault_pin", "") ?: "",
            guideDismissed = prefs.getBoolean("guide_dismissed", false),
            proxyMode = prefs.getString("net_proxy_mode", "DIRECT") ?: "DIRECT",
            proxyHost = prefs.getString("net_proxy_host", "127.0.0.1") ?: "127.0.0.1",
            proxyPort = prefs.getInt("net_proxy_port", 9050),
            httpsOnlyBrowser = prefs.getBoolean("browser_https_only", true),
            trackerBlockBrowser = prefs.getBoolean("browser_tracker_block", true),
            exifScrubEnabled = prefs.getBoolean("priv_exif_scrub", true)
        )
    }

    private fun loadPro(): ProEntitlementState {
        val active = prefs.getBoolean("pro_active", false)
        val expires = prefs.getLong("pro_expires_at", 0L)
        val tier = prefs.getString("pro_tier", "free") ?: "free"
        if (!active || (expires > 0L && expires <= System.currentTimeMillis()) || (tier != "pro" && tier != "max")) {
            return ProEntitlementState()
        }
        return ProEntitlementState(
            active = true,
            tier = tier,
            planLabel = prefs.getString("pro_plan_label", if (tier == "max") "iLing Max" else "iLing Pro") ?: "iLing Pro",
            licenseKey = prefs.getString("pro_license_key", "") ?: "",
            expiresAtMs = expires,
            activeSupport = prefs.getBoolean("pro_active_support", tier == "max"),
            sandbox = prefs.getBoolean("pro_sandbox", false)
        )
    }
}
