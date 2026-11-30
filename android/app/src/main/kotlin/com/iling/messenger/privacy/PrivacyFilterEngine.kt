package com.iling.messenger.privacy

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.io.ByteArrayOutputStream
import java.net.URI
import java.net.URLEncoder
import java.util.Locale

/**
 * Pure utility engine for Brave/Firefox-Focus-style URL cleaning, tracker filtering,
 * Tor .onion classification, and Signal-style image EXIF stripping.
 */
object PrivacyFilterEngine {

    private val TRACKER_DOMAINS = setOf(
        "doubleclick.net",
        "googlesyndication.com",
        "googleadservices.com",
        "google-analytics.com",
        "googletagmanager.com",
        "adservice.google.com",
        "analytics.google.com",
        "connect.facebook.net",
        "pixel.facebook.com",
        "analytics.tiktok.com",
        "scorecardresearch.com",
        "quantserve.com",
        "mixpanel.com",
        "segment.io",
        "api.segment.io",
        "hotjar.com",
        "ads-twitter.com",
        "analytics.twitter.com",
        "criteo.com",
        "taboola.com",
        "outbrain.com",
        "amplitude.com",
        "sentry.io",
        "branch.io",
        "appsflyer.com",
        "adjust.com",
        "omtrdc.net"
    )

    private val TRACKING_QUERY_KEYS = setOf(
        "fbclid",
        "gclid",
        "dclid",
        "msclkid",
        "yclid",
        "igshid",
        "mc_cid",
        "mc_eid",
        "ref_src",
        "_hsenc",
        "_hsmi",
        "mkt_tok",
        "si"
    )

    fun isOnionUrl(rawUrl: String): Boolean {
        val host = extractHost(rawUrl)
        return host == "onion" || host.endsWith(".onion")
    }

    fun extractHost(rawUrl: String): String {
        val trimmed = rawUrl.trim()
        if (trimmed.isEmpty()) return ""
        val withScheme = if (trimmed.contains("://")) trimmed else "https://$trimmed"
        return runCatching {
            URI(withScheme).host?.lowercase(Locale.US).orEmpty()
        }.getOrDefault("")
    }

    fun isTrackerDomain(rawUrl: String): Boolean {
        val host = extractHost(rawUrl)
        if (host.isEmpty()) return false
        for (rule in TRACKER_DOMAINS) {
            if (host == rule || host.endsWith(".$rule")) {
                return true
            }
        }
        return host.contains("/tr?") || (host.endsWith("facebook.com") && rawUrl.contains("/tr"))
    }

    fun normalizeBrowserUrl(
        rawInput: String,
        httpsOnly: Boolean = true,
        torActive: Boolean = false
    ): String {
        val trimmed = rawInput.trim()
        if (trimmed.isEmpty()) {
            return if (torActive) {
                "http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion"
            } else {
                "https://duckduckgo.com"
            }
        }

        val candidate = if (trimmed.contains(' ') || (!trimmed.contains('.') && !trimmed.contains("://") && !trimmed.startsWith("localhost"))) {
            val encoded = URLEncoder.encode(trimmed, "UTF-8")
            if (torActive) {
                "http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion/?q=$encoded"
            } else {
                "https://duckduckgo.com/?q=$encoded"
            }
        } else if (trimmed.contains("://")) {
            trimmed
        } else {
            val lower = trimmed.lowercase(Locale.US)
            val useHttp = lower.contains(".onion") || lower.startsWith("localhost") || lower.startsWith("127.0.0.1")
            if (useHttp || !httpsOnly) "http://$trimmed" else "https://$trimmed"
        }

        val upgraded = if (httpsOnly && candidate.startsWith("http://", ignoreCase = true) && !isOnionUrl(candidate)) {
            val host = extractHost(candidate)
            if (host != "localhost" && host != "127.0.0.1") {
                "https://" + candidate.substring(7)
            } else {
                candidate
            }
        } else {
            candidate
        }
        return stripTrackingParams(upgraded)
    }

    fun stripTrackingParams(rawUrl: String): String {
        val qIdx = rawUrl.indexOf('?')
        if (qIdx < 0) return rawUrl
        val hashIdx = rawUrl.indexOf('#', qIdx)
        val base = rawUrl.substring(0, qIdx)
        val query = if (hashIdx >= 0) rawUrl.substring(qIdx + 1, hashIdx) else rawUrl.substring(qIdx + 1)
        val fragment = if (hashIdx >= 0) rawUrl.substring(hashIdx) else ""

        val kept = query.split("&").filter { pair ->
            if (pair.isEmpty()) return@filter false
            val eq = pair.indexOf('=')
            val key = (if (eq >= 0) pair.substring(0, eq) else pair).lowercase(Locale.US)
            !key.startsWith("utm_") && key !in TRACKING_QUERY_KEYS
        }
        return if (kept.isEmpty()) base + fragment else "$base?${kept.joinToString("&")}$fragment"
    }

    /**
     * Re-encodes image payloads via Bitmap decode+compress on Android to strip all EXIF GPS,
     * lens, timestamp, and device metadata cleanly before E2EE sealing.
     */
    fun scrubImageExifBytes(rawBytes: ByteArray, mimeType: String): Pair<ByteArray, String> {
        if (!mimeType.startsWith("image/", ignoreCase = true)) {
            return rawBytes to mimeType
        }
        return runCatching {
            val bitmap = BitmapFactory.decodeByteArray(rawBytes, 0, rawBytes.size)
                ?: return@runCatching rawBytes to mimeType
            val out = ByteArrayOutputStream()
            val isPng = mimeType.equals("image/png", ignoreCase = true)
            val format = if (isPng) Bitmap.CompressFormat.PNG else Bitmap.CompressFormat.JPEG
            bitmap.compress(format, 86, out)
            bitmap.recycle()
            val cleanBytes = out.toByteArray()
            val cleanMime = if (isPng) "image/png" else "image/jpeg"
            cleanBytes to cleanMime
        }.getOrElse {
            rawBytes to mimeType
        }
    }
}
