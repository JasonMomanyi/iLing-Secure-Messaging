package com.iling.messenger.data

import com.iling.protocol.FileTransferCodec

enum class FeatureTier(val label: String) {
    FREE("Base Core"),
    PRO("iLing Pro"),
    MAX("iLing Max")
}

enum class FeatureId {
    LIVE_PING_PONG,
    EPHEMERAL_FILE_BASE,
    FIRE_BURN_SWEEP,
    PRIVACY_BROWSER_BASE,
    SAFETY_NUMBER_SHIELD,
    STEALTH_BURN_TIMERS,
    TRAFFIC_PADDING_256B,
    PRIORITY_SYNC_1200MS,
    DECOY_VAULT_LOCK,
    EXIF_IMAGE_SCRUB,
    LARGE_FILE_PRO,
    TOR_ONION_ROUTING,
    CUSTOM_PROXY_ROUTER,
    SECRET_VAULT_FOLDER,
    SILENT_SEND,
    IDENTITY_KEY_ROTATION,
    BACKUP_RELAY_FAILOVER,
    TOR_CIRCUIT_NEWNYM,
    MAX_FILE_TIER,
    ACTIVE_PRIORITY_SUPPORT
}

data class FeatureSpec(
    val id: FeatureId,
    val tier: FeatureTier,
    val title: String,
    val summary: String
)

object FeatureCatalog {
    val entries: List<FeatureSpec> = listOf(
        // Base Core (Included for every device)
        FeatureSpec(
            FeatureId.LIVE_PING_PONG,
            FeatureTier.FREE,
            "Live Presence Ping/Pong",
            "Confirm peer availability before sending auto-burning files"
        ),
        FeatureSpec(
            FeatureId.EPHEMERAL_FILE_BASE,
            FeatureTier.FREE,
            "Ephemeral File Share (128 KB)",
            "Sealed E2EE file envelopes that burn across both devices"
        ),
        FeatureSpec(
            FeatureId.FIRE_BURN_SWEEP,
            FeatureTier.FREE,
            "Instant Fire Burn",
            "Animated flame sweep that immediately destroys messages and files"
        ),
        FeatureSpec(
            FeatureId.PRIVACY_BROWSER_BASE,
            FeatureTier.FREE,
            "Inbuilt Privacy Browser",
            "Mozilla/Brave-style tracker filter, HTTPS-Only & ephemeral session"
        ),
        FeatureSpec(
            FeatureId.SAFETY_NUMBER_SHIELD,
            FeatureTier.FREE,
            "Signal-Grade E2EE Core",
            "X25519 + Ed25519 + AES-GCM, FLAG_SECURE & incognito keyboard"
        ),

        // iLing Pro (KES 200 one-time)
        FeatureSpec(
            FeatureId.TOR_ONION_ROUTING,
            FeatureTier.PRO,
            "Built-in Tor & .onion Links",
            "Embedded Tor daemon routing relay traffic & .onion sites inside app"
        ),
        FeatureSpec(
            FeatureId.CUSTOM_PROXY_ROUTER,
            FeatureTier.PRO,
            "Custom SOCKS5 / HTTP Proxy",
            "Route iLing relay and privacy browser through Orbot or custom proxy"
        ),
        FeatureSpec(
            FeatureId.LARGE_FILE_PRO,
            FeatureTier.PRO,
            "Pro File Transfer (384 KB) + View-Once",
            "3x encrypted file cap and view-once attachment burn policy"
        ),
        FeatureSpec(
            FeatureId.EXIF_IMAGE_SCRUB,
            FeatureTier.PRO,
            "EXIF & GPS Photo Scrubber",
            "Re-encodes images cleanly before encryption to strip camera metadata"
        ),
        FeatureSpec(
            FeatureId.STEALTH_BURN_TIMERS,
            FeatureTier.PRO,
            "Stealth 5s / 10s & 30d Timers",
            "Ultra-short flash destruction and extended 30-day archive preset"
        ),
        FeatureSpec(
            FeatureId.DECOY_VAULT_LOCK,
            FeatureTier.PRO,
            "One-Tap Decoy Lock",
            "Mask workspace behind an innocent focus timer scratchpad"
        ),
        FeatureSpec(
            FeatureId.PRIORITY_SYNC_1200MS,
            FeatureTier.PRO,
            "1.2s Relay Sync & 256B Padding",
            "Faster poll loop and fixed-block ciphertext length obfuscation"
        ),

        // iLing Max (KES 800/year)
        FeatureSpec(
            FeatureId.TOR_CIRCUIT_NEWNYM,
            FeatureTier.MAX,
            "Tor Circuit Renewal (NEWNYM)",
            "On-demand fresh Tor exit identity + pluggable bridge options"
        ),
        FeatureSpec(
            FeatureId.MAX_FILE_TIER,
            FeatureTier.MAX,
            "Max File Transfer (640 KB)",
            "Maximum encrypted file transfer cap for Cloudflare D1 blind drops"
        ),
        FeatureSpec(
            FeatureId.SECRET_VAULT_FOLDER,
            FeatureTier.MAX,
            "PIN-Locked Secret Vault Folder",
            "Hide sensitive threads inside a dedicated Vault folder"
        ),
        FeatureSpec(
            FeatureId.SILENT_SEND,
            FeatureTier.MAX,
            "Silent Send Mode",
            "Deliver encrypted packets without waking peer notification alerts"
        ),
        FeatureSpec(
            FeatureId.IDENTITY_KEY_ROTATION,
            FeatureTier.MAX,
            "Forward-Secrecy Key Rotation",
            "Regenerate X25519 + Ed25519 session identity keys anytime"
        ),
        FeatureSpec(
            FeatureId.BACKUP_RELAY_FAILOVER,
            FeatureTier.MAX,
            "Backup Failover Relay",
            "Configure secondary relay mirror for resilience"
        ),
        FeatureSpec(
            FeatureId.ACTIVE_PRIORITY_SUPPORT,
            FeatureTier.MAX,
            "Active Developer Support Desk",
            "Direct encrypted priority support tickets included all year"
        )
    )

    fun byTier(tier: FeatureTier): List<FeatureSpec> = entries.filter { it.tier == tier }

    fun isUnlocked(proState: ProEntitlementState, id: FeatureId): Boolean {
        val spec = entries.firstOrNull { it.id == id } ?: return true
        return when (spec.tier) {
            FeatureTier.FREE -> true
            FeatureTier.PRO -> proState.isProActive
            FeatureTier.MAX -> proState.isMaxActive
        }
    }

    fun maxFileBytes(proState: ProEntitlementState): Int = when {
        proState.isMaxActive -> FileTransferCodec.MAX_BYTES_MAX
        proState.isProActive -> FileTransferCodec.MAX_BYTES_PRO
        else -> FileTransferCodec.MAX_BYTES_FREE
    }
}
