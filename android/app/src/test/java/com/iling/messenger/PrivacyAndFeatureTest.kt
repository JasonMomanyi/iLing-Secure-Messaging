package com.iling.messenger

import com.iling.messenger.data.FeatureCatalog
import com.iling.messenger.data.FeatureId
import com.iling.messenger.data.FeatureTier
import com.iling.messenger.data.ProEntitlementState
import com.iling.messenger.privacy.PrivacyFilterEngine
import com.iling.protocol.FileTransferCodec
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PrivacyAndFeatureTest {
    @Test
    fun baseFeaturesAreUnlockedWhileProAndMaxAreSeparated() {
        val freeState = ProEntitlementState()
        assertTrue(FeatureCatalog.isUnlocked(freeState, FeatureId.LIVE_PING_PONG))
        assertTrue(FeatureCatalog.isUnlocked(freeState, FeatureId.EPHEMERAL_FILE_BASE))
        assertTrue(FeatureCatalog.isUnlocked(freeState, FeatureId.FIRE_BURN_SWEEP))
        assertTrue(FeatureCatalog.isUnlocked(freeState, FeatureId.PRIVACY_BROWSER_BASE))
        assertFalse(FeatureCatalog.isUnlocked(freeState, FeatureId.TOR_ONION_ROUTING))
        assertFalse(FeatureCatalog.isUnlocked(freeState, FeatureId.SECRET_VAULT_FOLDER))
        assertEquals(FileTransferCodec.MAX_BYTES_FREE, FeatureCatalog.maxFileBytes(freeState))

        val proState = ProEntitlementState(
            active = true,
            tier = "pro",
            expiresAtMs = System.currentTimeMillis() + 60_000L
        )
        assertTrue(FeatureCatalog.isUnlocked(proState, FeatureId.TOR_ONION_ROUTING))
        assertTrue(FeatureCatalog.isUnlocked(proState, FeatureId.CUSTOM_PROXY_ROUTER))
        assertTrue(FeatureCatalog.isUnlocked(proState, FeatureId.EXIF_IMAGE_SCRUB))
        assertFalse(FeatureCatalog.isUnlocked(proState, FeatureId.SECRET_VAULT_FOLDER))
        assertFalse(FeatureCatalog.isUnlocked(proState, FeatureId.TOR_CIRCUIT_NEWNYM))
        assertEquals(FileTransferCodec.MAX_BYTES_PRO, FeatureCatalog.maxFileBytes(proState))

        val maxState = ProEntitlementState(
            active = true,
            tier = "max",
            expiresAtMs = System.currentTimeMillis() + 60_000L
        )
        assertTrue(FeatureCatalog.isUnlocked(maxState, FeatureId.TOR_CIRCUIT_NEWNYM))
        assertTrue(FeatureCatalog.isUnlocked(maxState, FeatureId.SECRET_VAULT_FOLDER))
        assertEquals(FileTransferCodec.MAX_BYTES_MAX, FeatureCatalog.maxFileBytes(maxState))
        assertTrue(FeatureCatalog.byTier(FeatureTier.FREE).isNotEmpty())
        assertTrue(FeatureCatalog.byTier(FeatureTier.PRO).isNotEmpty())
        assertTrue(FeatureCatalog.byTier(FeatureTier.MAX).isNotEmpty())
    }

    @Test
    fun privacyFilterCleansTrackersUpgradesHttpsAndClassifiesOnion() {
        assertTrue(PrivacyFilterEngine.isOnionUrl("http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion"))
        assertFalse(PrivacyFilterEngine.isOnionUrl("https://duckduckgo.com"))

        assertTrue(PrivacyFilterEngine.isTrackerDomain("https://www.google-analytics.com/analytics.js"))
        assertTrue(PrivacyFilterEngine.isTrackerDomain("https://connect.facebook.net/en_US/fbevents.js"))
        assertFalse(PrivacyFilterEngine.isTrackerDomain("https://jasonmomanyi.co.ke"))

        val cleaned = PrivacyFilterEngine.normalizeBrowserUrl(
            "http://example.com/path?utm_source=x&fbclid=123&page=2",
            httpsOnly = true,
            torActive = false
        )
        assertEquals("https://example.com/path?page=2", cleaned)

        val onionKeptHttp = PrivacyFilterEngine.normalizeBrowserUrl(
            "duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion/?utm_medium=ad&q=iling",
            httpsOnly = true,
            torActive = true
        )
        assertEquals("http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion/?q=iling", onionKeptHttp)
    }
}
