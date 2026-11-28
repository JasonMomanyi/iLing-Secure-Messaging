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

object DeveloperInfo {
    const val NAME = "Jason Momanyi"
    const val WEBSITE_URL = "https://jasonmomanyi.co.ke"
    const val WEBSITE_DISPLAY = "jasonmomanyi.co.ke"
    const val DISCORD_USER_ID = "1092210946547654730"
    const val DISCORD_PROFILE_URL = "https://discord.com/users/1092210946547654730"
    const val DISCORD_SERVER_URL = "https://discord.gg/TaSkJfsf57"
    const val LATEST_RELEASE_URL = "https://github.com/JasonMomanyi/iLing-Secure-Messaging/releases/latest"
    const val WEB_ORIGIN = "https://iling-secure-v1.pages.dev"
}

enum class ProPlan(
    val id: String,
    val label: String,
    val kesAmount: Int,
    val usdAmount: Double,
    val durationDays: Int,
    val tagline: String,
    val features: List<String>
) {
    PRO(
        id = "pro",
        label = "iLing Pro",
        kesAmount = 200,
        usdAmount = 1.55,
        durationDays = 0,
        tagline = "One-Time Lifetime Pass",
        features = listOf(
            "Priority 1.2s cloud relay sync & 100 DTN retries",
            "5s / 10s Stealth Burn + 30-day archive preset",
            "256B fixed-block traffic-analysis padding",
            "One-tap Decoy Vault Lock & zero-PII license restore"
        )
    ),
    MAX(
        id = "max",
        label = "iLing Max",
        kesAmount = 800,
        usdAmount = 6.20,
        durationDays = 365,
        tagline = "Yearly + Active Support",
        features = listOf(
            "Everything in iLing Pro unlocked all year",
            "Active priority developer support desk",
            "PIN-locked Secret Vault Folder for sensitive chats",
            "Silent Send mode, key rotation & backup relay failover"
        )
    );

    companion object {
        fun fromId(id: String?): ProPlan = entries.firstOrNull { it.id == id } ?: PRO
    }
}

data class StkGatewayStatus(
    val configured: Boolean = false,
    val gateway: String = "sandbox_ready"
)

data class StkSessionInfo(
    val sessionId: String = "",
    val gateway: String = "",
    val status: String = "idle", // idle | pending | confirmed | failed
    val message: String = "",
    val tier: String = "",
    val licenseKey: String = "",
    val sandbox: Boolean = false,
    val needsSandboxFallback: Boolean = false
)

class PremiumBillingManager(
    private val preferences: PreferencesRepository
) {
    fun currentRelayBaseUrl(): String {
        val raw = preferences.privacy.value.relayUrl.trim().trimEnd('/')
        return if (raw.startsWith("http")) raw else DeveloperInfo.WEB_ORIGIN
    }

    suspend fun fetchGatewayStatus(): StkGatewayStatus = withContext(Dispatchers.IO) {
        runCatching {
            val (code, body) = httpRequest("GET", "${currentRelayBaseUrl()}/api/payments", null)
            if (code !in 200..299 || body.isBlank()) return@runCatching StkGatewayStatus()
            val json = JSONObject(body)
            StkGatewayStatus(
                configured = json.optBoolean("stkConfigured", false),
                gateway = json.optString("gateway", "sandbox_ready")
            )
        }.getOrDefault(StkGatewayStatus())
    }

    suspend fun initiateStkPush(
        plan: ProPlan,
        phone: String,
        sandboxFallback: Boolean = false
    ): StkSessionInfo = withContext(Dispatchers.IO) {
        val msisdn = normalizeKenyaPhone(phone)
            ?: return@withContext StkSessionInfo(
                status = "failed",
                message = "Enter a valid Safaricom M-Pesa number (07XX XXX XXX or 2547XXXXXXXX)."
            )

        val payload = JSONObject().apply {
            put("action", "initiate_stk")
            put("plan_id", plan.id)
            put("phone", msisdn)
            put("sandbox_fallback", sandboxFallback)
        }.toString()

        runCatching {
            val (code, body) = httpRequest("POST", "${currentRelayBaseUrl()}/api/payments", payload)
            val json = if (body.startsWith("{")) JSONObject(body) else JSONObject()
            if (code == 503 && json.optString("code") == "GATEWAY_NOT_CONFIGURED") {
                return@runCatching StkSessionInfo(
                    status = "failed",
                    message = json.optString("error", "Live Daraja/PayHero secrets are not yet active on the relay."),
                    needsSandboxFallback = true
                )
            }
            if (code !in 200..299) {
                return@runCatching StkSessionInfo(
                    status = "failed",
                    message = json.optString("error", "STK initiation failed (HTTP $code).")
                )
            }
            StkSessionInfo(
                sessionId = json.optString("sessionId", ""),
                gateway = json.optString("gateway", "sandbox"),
                status = json.optString("status", "pending"),
                message = json.optString("message", "M-Pesa PIN prompt pushed. Enter PIN on your phone."),
                sandbox = json.optBoolean("sandbox", false)
            )
        }.getOrElse { err ->
            StkSessionInfo(status = "failed", message = err.message ?: "Relay unreachable")
        }
    }

    suspend fun pollStkSession(sessionId: String): StkSessionInfo = withContext(Dispatchers.IO) {
        if (sessionId.isBlank()) return@withContext StkSessionInfo(status = "failed", message = "Missing session ID")
        runCatching {
            val url = "${currentRelayBaseUrl()}/api/payments?session_id=" +
                URLEncoder.encode(sessionId, "UTF-8")
            val (code, body) = httpRequest("GET", url, null)
            if (code !in 200..299 || !body.startsWith("{")) {
                return@runCatching StkSessionInfo(sessionId = sessionId, status = "pending", message = "Awaiting M-Pesa PIN confirmation...")
            }
            val json = JSONObject(body)
            val status = json.optString("status", "pending")
            val licenseKey = json.optString("licenseKey", "")
            val tier = json.optString("tier", "pro")
            val sandbox = json.optBoolean("sandbox", false)
            if (status == "confirmed" && licenseKey.isNotBlank()) {
                val plan = ProPlan.fromId(tier)
                preferences.updatePro {
                    ProEntitlementState(
                        active = true,
                        tier = plan.id,
                        planLabel = json.optString("planName", plan.label),
                        licenseKey = licenseKey,
                        expiresAtMs = json.optLong("expiresAtMs", 0L),
                        activeSupport = plan == ProPlan.MAX,
                        sandbox = sandbox
                    )
                }
            }
            StkSessionInfo(
                sessionId = json.optString("sessionId", sessionId),
                gateway = json.optString("gateway", ""),
                status = status,
                message = json.optString(
                    "resultDesc",
                    if (status == "confirmed") "Payment confirmed." else "Awaiting M-Pesa PIN confirmation..."
                ),
                tier = tier,
                licenseKey = licenseKey,
                sandbox = sandbox
            )
        }.getOrElse {
            StkSessionInfo(sessionId = sessionId, status = "pending", message = "Polling M-Pesa status...")
        }
    }

    suspend fun verifyLicenseKey(rawKey: String): Result<ProEntitlementState> = withContext(Dispatchers.IO) {
        val clean = rawKey.trim().uppercase(Locale.US)
        if (!clean.startsWith("ILNG-")) {
            return@withContext Result.failure(IllegalArgumentException("Enter a valid iLing key starting with ILNG-."))
        }
        val payload = JSONObject().apply {
            put("action", "verify_license")
            put("license_key", clean)
        }.toString()

        runCatching {
            val (code, body) = httpRequest("POST", "${currentRelayBaseUrl()}/api/payments", payload)
            val json = if (body.startsWith("{")) JSONObject(body) else JSONObject()
            if (code !in 200..299) {
                return@withContext Result.failure(
                    IllegalStateException(json.optString("error", "License verification failed (HTTP $code)."))
                )
            }
            val tier = json.optString("tier", "pro")
            val plan = ProPlan.fromId(tier)
            val state = ProEntitlementState(
                active = true,
                tier = plan.id,
                planLabel = json.optString("planName", plan.label),
                licenseKey = clean,
                expiresAtMs = json.optLong("expiresAtMs", 0L),
                activeSupport = json.optBoolean("activeSupport", plan == ProPlan.MAX),
                sandbox = json.optBoolean("sandbox", false)
            )
            preferences.updatePro { state }
            state
        }
    }

    suspend fun submitSupportTicket(
        subject: String,
        message: String,
        channel: String,
        contactHandle: String
    ): Result<String> = withContext(Dispatchers.IO) {
        val key = preferences.pro.value.licenseKey
        if (key.isBlank() || !preferences.pro.value.isMaxActive) {
            return@withContext Result.failure(IllegalStateException("Active iLing Max license required for priority support."))
        }
        val payload = JSONObject().apply {
            put("action", "submit_support")
            put("license_key", key)
            put("subject", subject.trim())
            put("message", message.trim())
            put("channel", channel)
            put("contact_handle", contactHandle.trim())
        }.toString()

        runCatching {
            val (code, body) = httpRequest("POST", "${currentRelayBaseUrl()}/api/payments", payload)
            val json = if (body.startsWith("{")) JSONObject(body) else JSONObject()
            if (code !in 200..299) {
                return@withContext Result.failure(IllegalStateException(json.optString("error", "Ticket failed (HTTP $code)")))
            }
            json.optString("message", "Priority ticket logged (${json.optString("ticketId")}).")
        }
    }

    fun clearPro() {
        preferences.updatePro { ProEntitlementState() }
    }

    private fun httpRequest(method: String, urlStr: String, jsonBody: String?): Pair<Int, String> {
        val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 8000
            readTimeout = 10000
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

        fun computeTelegramRefCode(fingerprint: String): String {
            val clean = fingerprint.replace(Regex("[^a-zA-Z0-9]"), "").uppercase(Locale.US)
            return "ILNG-TG-" + clean.take(6).ifEmpty { "SECURE" }
        }

        fun buildTelegramShareUrl(shareUrl: String, refCode: String): String {
            val text = URLEncoder.encode(
                "Join me on iLing E2EE Messaging ($refCode) — zero accounts, X25519+Ed25519.",
                "UTF-8"
            )
            val url = URLEncoder.encode(shareUrl, "UTF-8")
            return "https://t.me/share/url?url=$url&text=$text"
        }
    }
}
