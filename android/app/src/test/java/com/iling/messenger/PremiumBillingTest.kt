package com.iling.messenger

import com.iling.messenger.data.DeveloperInfo
import com.iling.messenger.data.PremiumBillingManager
import com.iling.messenger.data.ProPlan
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PremiumBillingTest {
    @Test
    fun normalizesKenyaNumbersTo254Format() {
        assertEquals("254712345678", PremiumBillingManager.normalizeKenyaPhone("0712345678"))
        assertEquals("254712345678", PremiumBillingManager.normalizeKenyaPhone("+254 712 345 678"))
        assertEquals("254712345678", PremiumBillingManager.normalizeKenyaPhone("254712345678"))
        assertEquals("254110000111", PremiumBillingManager.normalizeKenyaPhone("0110000111"))
        assertNull(PremiumBillingManager.normalizeKenyaPhone("12345"))
    }

    @Test
    fun validatesProAndMaxTierPricingAndTelegramRef() {
        assertEquals(200, ProPlan.PRO.kesAmount)
        assertEquals("pro", ProPlan.PRO.id)
        assertEquals(800, ProPlan.MAX.kesAmount)
        assertEquals("max", ProPlan.MAX.id)
        assertEquals(365, ProPlan.MAX.durationDays)

        val refCode = PremiumBillingManager.computeTelegramRefCode("AB12-CD34-EF56")
        assertEquals("ILNG-TG-AB12CD", refCode)

        val shareUrl = PremiumBillingManager.buildTelegramShareUrl("https://iling-secure-v1.pages.dev", refCode)
        assertTrue(shareUrl.startsWith("https://t.me/share/url?"))
        assertTrue(shareUrl.contains("ILNG-TG-AB12CD"))

        assertEquals("https://discord.com/users/1092210946547654730", DeveloperInfo.DISCORD_PROFILE_URL)
        assertEquals("https://jasonmomanyi.co.ke", DeveloperInfo.WEBSITE_URL)
        assertEquals("https://discord.gg/TaSkJfsf57", DeveloperInfo.DISCORD_SERVER_URL)
    }
}
