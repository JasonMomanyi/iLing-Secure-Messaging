package com.iling.messenger

import com.iling.messenger.data.DeveloperInfo
import com.iling.messenger.data.MerchantPaymentInfo
import com.iling.messenger.data.PaymentMethodOption
import com.iling.messenger.data.PremiumBillingManager
import com.iling.messenger.data.ProPlan
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PremiumBillingTest {
    @Test
    fun normalizesKenyaNumbersTo254Format() {
        assertEquals("254794463828", PremiumBillingManager.normalizeKenyaPhone("0794463828"))
        assertEquals("254794463828", PremiumBillingManager.normalizeKenyaPhone("+254 794 463 828"))
        assertEquals("254794463828", PremiumBillingManager.normalizeKenyaPhone("254794463828"))
        assertNull(PremiumBillingManager.normalizeKenyaPhone("12345"))
    }

    @Test
    fun extractsMpesaCodeAndValidatesMerchantSms() {
        val codeOnly = PremiumBillingManager.validatePaymentReference(
            PaymentMethodOption.MPESA_KENYA.id,
            "tj48x9p2kq"
        )
        assertTrue(codeOnly.isSuccess)
        assertEquals("TJ48X9P2KQ", codeOnly.getOrNull())

        val validSms = PremiumBillingManager.validatePaymentReference(
            PaymentMethodOption.MPESA_KENYA.id,
            "SJ72X9K1PQ Confirmed. Ksh10.00 sent to 0794463828 on 28/11/26 at 9:30 PM."
        )
        assertTrue(validSms.isSuccess)
        assertEquals("SJ72X9K1PQ", validSms.getOrNull())

        val wrongRecipientSms = PremiumBillingManager.validatePaymentReference(
            PaymentMethodOption.MPESA_KENYA.id,
            "SJ72X9K1PQ Confirmed. Ksh10.00 sent to 0711000999 on 28/11/26."
        )
        assertTrue(wrongRecipientSms.isFailure)
    }

    @Test
    fun supportsOtherPaymentOptionsAndDeveloperLinks() {
        assertTrue(
            PremiumBillingManager.validatePaymentReference(
                PaymentMethodOption.PAYPAL_GLOBAL.id,
                "PAYPAL-88X123456"
            ).isSuccess
        )
        assertEquals("0794463828", MerchantPaymentInfo.LOCAL_NUMBER)
        assertEquals(10, ProPlan.TEST_PASS.kesAmount)
        assertEquals("https://discord.com/users/1092210946547654730", DeveloperInfo.DISCORD_PROFILE_URL)
        assertEquals("https://jasonmomanyi.co.ke", DeveloperInfo.WEBSITE_URL)
        assertEquals("https://discord.gg/TaSkJfsf57", DeveloperInfo.DISCORD_SERVER_URL)
    }
}
