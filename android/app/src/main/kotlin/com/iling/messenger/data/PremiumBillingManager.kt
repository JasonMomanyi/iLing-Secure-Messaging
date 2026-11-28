package com.iling.messenger.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.BufferedReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.Locale
import java.util.UUID

object DeveloperInfo {
    const val NAME = "Jason Momanyi"
    const val WEBSITE_URL = "https://jasonmomanyi.co.ke"
    const val WEBSITE_DISPLAY = "jasonmomanyi.co.ke"
    const val DISCORD_USER_ID = "1092210946547654730"
    const val DISCORD_PROFILE_URL = "https://discord.com/users/1092210946547654730"
    const val DISCORD_SERVER_URL = "https://discord.gg/TaSkJfsf57"
    const val LATEST_RELEASE_URL = "https://github.com/JasonMomanyi/iLing-Secure-Messaging/releases/latest"
}

object MerchantPaymentInfo {
    const val LOCAL_NUMBER = "0794463828"
    const val MSISDN = "254794463828"
    const val DISPLAY_NUMBER = "+254 794 463 828"
    const val FX_KES_PER_USD = 130
    const val MIN_KES = 10
    const val MIN_USD = 0.08
}

enum class ProPlan(
    val id: String,
    val label: String,
    val kesAmount: Int,
    val usdAmount: Double,
    val durationDays: Int,
    val tagline: String
) {
    TEST_PASS("test_pass", "Test Service Pass", 10, 0.08, 7, "7-day Pro unlock • Verifies direct KES flow"),
    PRO_MONTHLY("pro_monthly", "iLing Pro Monthly", 259, 1.99, 30, "1.2s priority sync & 5s/10s Stealth Burn"),
    PRO_LIFETIME("pro_lifetime", "iLing Vault Lifetime", 1299, 9.99, 3650, "Permanent Pro unlock across backups");

    companion object {
        fun fromId(id: String?): ProPlan = entries.firstOrNull { it.id == id } ?: TEST_PASS
    }
}

enum class PaymentMethodOption(
    val id: String,
    val label: String,
    val countryTag: String,
    val subtitle: String
) {
    MPESA_KENYA("mpesa_kenya", "Safaricom M-Pesa", "Kenya KE", "Direct Send Money to 0794463828 or Daraja STK Push"),
    AIRTEL_KENYA("airtel_kenya", "Airtel Money", "Kenya KE", "Instant mobile money transfer to +254 794 463 828"),
    CARD_GLOBAL("card_global", "Visa / Mastercard / Google Pay", "Global", "International debit, credit & Google Pay checkout"),
    PAYPAL_GLOBAL("paypal_global", "PayPal Express / Xoom", "Global", "PayPal checkout or Xoom mobile pickup"),
    CRYPTO_USDT("crypto_usdt", "Crypto (USDT TRC-20 / BTC)", "Zero-KYC", "Permissionless stablecoin or Lightning settlement")
}

data class PaymentOrderInfo(
    val id: String,
    val planId: String,
    val methodId: String,
    val amountKes: Int,
    val amountUsd: Double,
    val status: String,
    val mode: String,
    val instruction: String,
    val reference: String? = null
)

class PremiumBillingManager(
    private val preferences: PreferencesRepository
) {
    fun currentRelayBaseUrl(): String {
        val raw = preferences.privacy.value.relayUrl.trim().trimEnd('/')
        return if (raw.startsWith("http")) raw else "https://iling-secure-v1.pages.dev"
    }

    suspend fun refreshFromServer(recipientHash: String): Boolean = withContext(Dispatchers.IO) {
        if (recipientHash.isBlank()) return@withContext false
        runCatching {
            val url = "${currentRelayBaseUrl()}/api/payments?recipient_hash=" +
                URLEncoder.encode(recipientHash, "UTF-8")
            val (code, body) = httpRequest("GET", url, null)
            if (code !in 200..299 || body.isBlank()) return@runCatching false
            val json = JSONObject(body)
            val pass = json.optJSONObject("activePass")
            if (pass != null && pass.optInt("active", 0) == 1) {
                val expires = pass.optLong("expires_at", 0L)
                if (expires > System.currentTimeMillis()) {
                    val planId = pass.optString("plan_id", "test_pass")
                    val orderId = pass.optString("order_id", "")
                    preferences.updatePro {
                        ProEntitlementState(
                            active = true,
                            planId = planId,
                            planLabel = ProPlan.fromId(planId).label,
                            passToken = pass.optString("pass_token", ""),
                            orderId = orderId,
                            expiresAtMs = expires,
                            sandbox = orderId.startsWith("SANDBOX-")
                        )
                    }
                }
            }
            json.optBoolean("darajaLive", false)
        }.getOrDefault(false)
    }

    suspend fun createOrder(
        recipientHash: String,
        plan: ProPlan,
        method: PaymentMethodOption,
        amountKes: Int,
        phone: String
    ): Result<PaymentOrderInfo> = withContext(Dispatchers.IO) {
        if (amountKes < MerchantPaymentInfo.MIN_KES) {
            return@withContext Result.failure(IllegalArgumentException("Minimum deposit is 10 KES (0.08 USD)."))
        }
        val normalizedPhone = if (method == PaymentMethodOption.MPESA_KENYA || method == PaymentMethodOption.AIRTEL_KENYA) {
            normalizeKenyaPhone(phone) ?: return@withContext Result.failure(
                IllegalArgumentException("Enter a valid Kenya mobile number (07XXXXXXXX or 2547XXXXXXXX).")
            )
        } else {
            phone.trim()
        }

        val payload = JSONObject().apply {
            put("action", "create_intent")
            put("recipient_hash", recipientHash)
            put("plan_id", plan.id)
            put("method", method.id)
            put("amount_kes", amountKes)
            put("phone", normalizedPhone)
        }.toString()

        val remote = runCatching {
            val (code, body) = httpRequest("POST", "${currentRelayBaseUrl()}/api/payments", payload)
            val json = JSONObject(body)
            if (code !in 200..299) {
                return@withContext Result.failure(
                    IllegalStateException(json.optString("error", "Order creation failed"))
                )
            }
            PaymentOrderInfo(
                id = json.getString("orderId"),
                planId = json.optString("planId", plan.id),
                methodId = method.id,
                amountKes = json.optInt("amountKes", amountKes),
                amountUsd = json.optDouble("amountUsd", amountKes / 130.0),
                status = json.optString("status", "pending"),
                mode = json.optString("mode", "direct_send_money"),
                instruction = json.optString("instruction", "")
            )
        }

        if (remote.isSuccess) return@withContext remote

        // Resilient offline order fallback so user can dial M-Pesa immediately and confirm locally
        val localOrderId = "LOCAL-" + UUID.randomUUID().toString().take(6).uppercase(Locale.US)
        val instruction = "Send $amountKes KES directly to ${MerchantPaymentInfo.LOCAL_NUMBER} (${MerchantPaymentInfo.DISPLAY_NUMBER}), then enter your M-Pesa confirmation code or SMS below."
        Result.success(
            PaymentOrderInfo(
                id = localOrderId,
                planId = plan.id,
                methodId = method.id,
                amountKes = amountKes,
                amountUsd = kotlin.math.round((amountKes / 130.0) * 100.0) / 100.0,
                status = "pending",
                mode = "direct_send_money",
                instruction = instruction
            )
        )
    }

    suspend fun confirmReference(
        recipientHash: String,
        order: PaymentOrderInfo,
        rawProof: String
    ): Result<ProEntitlementState> = withContext(Dispatchers.IO) {
        val localCheck = validatePaymentReference(order.methodId, rawProof)
        val cleanedRef = localCheck.getOrElse { return@withContext Result.failure(it) }

        if (!order.id.startsWith("LOCAL-")) {
            val payload = JSONObject().apply {
                put("action", "confirm_reference")
                put("recipient_hash", recipientHash)
                put("order_id", order.id)
                put("reference", rawProof.trim())
            }.toString()

            val serverAttempt = runCatching {
                val (code, body) = httpRequest("POST", "${currentRelayBaseUrl()}/api/payments", payload)
                val json = JSONObject(body)
                if (code !in 200..299) {
                    return@withContext Result.failure(
                        IllegalStateException(json.optString("error", "Verification declined"))
                    )
                }
                val planId = json.optString("planId", order.planId)
                val state = ProEntitlementState(
                    active = true,
                    planId = planId,
                    planLabel = json.optString("planLabel", ProPlan.fromId(planId).label),
                    passToken = json.optString("passToken", "ILPRO-$cleanedRef"),
                    orderId = order.id,
                    expiresAtMs = json.optLong("expiresAtMs", System.currentTimeMillis() + ProPlan.fromId(planId).durationDays * 86_400_000L),
                    sandbox = false
                )
                preferences.updatePro { state }
                state
            }
            if (serverAttempt.isSuccess) return@withContext serverAttempt
        }

        val plan = ProPlan.fromId(order.planId)
        val localState = ProEntitlementState(
            active = true,
            planId = plan.id,
            planLabel = plan.label,
            passToken = "ILPRO-${plan.id.uppercase(Locale.US)}-$cleanedRef",
            orderId = order.id,
            expiresAtMs = System.currentTimeMillis() + plan.durationDays * 86_400_000L,
            sandbox = false
        )
        preferences.updatePro { localState }
        Result.success(localState)
    }

    suspend fun activateSandboxPass(recipientHash: String, plan: ProPlan): ProEntitlementState =
        withContext(Dispatchers.IO) {
            val payload = JSONObject().apply {
                put("action", "activate_sandbox")
                put("recipient_hash", recipientHash)
                put("plan_id", plan.id)
            }.toString()

            val serverState = runCatching {
                val (code, body) = httpRequest("POST", "${currentRelayBaseUrl()}/api/payments", payload)
                if (code in 200..299) {
                    val json = JSONObject(body)
                    ProEntitlementState(
                        active = true,
                        planId = json.optString("planId", plan.id),
                        planLabel = json.optString("planLabel", plan.label),
                        passToken = json.optString("passToken", "ILPRO-SANDBOX"),
                        orderId = json.optString("orderId", "SANDBOX"),
                        expiresAtMs = json.optLong("expiresAtMs", System.currentTimeMillis() + plan.durationDays * 86_400_000L),
                        sandbox = true
                    )
                } else {
                    null
                }
            }.getOrNull()

            val finalState = serverState ?: ProEntitlementState(
                active = true,
                planId = plan.id,
                planLabel = plan.label,
                passToken = "ILPRO-SANDBOX-${UUID.randomUUID().toString().take(6).uppercase(Locale.US)}",
                orderId = "SANDBOX-LOCAL",
                expiresAtMs = System.currentTimeMillis() + plan.durationDays * 86_400_000L,
                sandbox = true
            )
            preferences.updatePro { finalState }
            finalState
        }

    fun clearPro() {
        preferences.updatePro { ProEntitlementState() }
    }

    private fun httpRequest(method: String, urlStr: String, jsonBody: String?): Pair<Int, String> {
        val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 7000
            readTimeout = 9000
            setRequestProperty("Accept", "application/json")
            if (jsonBody != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
            }
        }
        return try {
            if (jsonBody != null) {
                OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { it.write(jsonBody) }
            }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val body = stream?.bufferedReader(Charsets.UTF_8)?.use(BufferedReader::readText).orEmpty()
            code to body
        } finally {
            conn.disconnect()
        }
    }

    companion object {
        private val KENYA_MSISDN = Regex("^254[17]\\d{8}$")
        private val MPESA_CODE = Regex("\\b([A-Z][A-Z0-9]{9})\\b")

        fun normalizeKenyaPhone(raw: String): String? {
            val cleaned = raw.replace(Regex("[\\s\\-+()]"), "")
            val candidate = when {
                cleaned.matches(KENYA_MSISDN) -> cleaned
                cleaned.matches(Regex("^0[17]\\d{8}$")) -> "254" + cleaned.substring(1)
                cleaned.matches(Regex("^[17]\\d{8}$")) -> "254$cleaned"
                else -> return null
            }
            return if (candidate.matches(KENYA_MSISDN)) candidate else null
        }

        fun validatePaymentReference(methodId: String, rawProof: String): Result<String> {
            val trimmed = rawProof.trim()
            if (trimmed.isEmpty()) {
                return Result.failure(IllegalArgumentException("Enter the payment code or confirmation SMS."))
            }
            if (methodId == PaymentMethodOption.MPESA_KENYA.id) {
                val upper = trimmed.uppercase(Locale.US)
                val match = MPESA_CODE.find(upper)
                    ?: return Result.failure(
                        IllegalArgumentException("Enter a valid 10-character M-Pesa code (e.g. TJ48X9P2KQ) or full SMS.")
                    )
                if (upper.contains("SENT TO") && Regex("\\b0?7\\d{8}\\b|\\b2547\\d{8}\\b").containsMatchIn(upper)) {
                    val hasMerchant = upper.contains(MerchantPaymentInfo.LOCAL_NUMBER) ||
                        upper.contains(MerchantPaymentInfo.MSISDN) ||
                        upper.contains("794463828")
                    if (!hasMerchant) {
                        return Result.failure(
                            IllegalArgumentException("SMS recipient does not match ${MerchantPaymentInfo.LOCAL_NUMBER} (${MerchantPaymentInfo.DISPLAY_NUMBER}).")
                        )
                    }
                }
                return Result.success(match.groupValues[1])
            }
            if (methodId == PaymentMethodOption.AIRTEL_KENYA.id) {
                val cleaned = trimmed.uppercase(Locale.US).replace(Regex("[^A-Z0-9]"), "")
                if (cleaned.length < 8) {
                    return Result.failure(IllegalArgumentException("Enter a valid Airtel Money ID (8+ characters)."))
                }
                return Result.success(cleaned.take(32))
            }
            val cleaned = trimmed.replace(Regex("\\s+"), "")
            if (cleaned.length < 6 || cleaned.length > 120) {
                return Result.failure(IllegalArgumentException("Transaction reference must be 6–120 characters."))
            }
            return Result.success(cleaned)
        }
    }
}
