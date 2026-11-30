package com.iling.messenger.ui.screens

import android.annotation.SuppressLint
import android.net.Uri
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.VpnLock
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.iling.messenger.privacy.PrivacyFilterEngine
import com.iling.messenger.privacy.TorProxyUiState
import com.iling.messenger.ui.components.AnimatedFireButton
import com.iling.messenger.ui.components.FireBurnSweepOverlay
import com.iling.messenger.ui.theme.IlingColors
import org.torproject.jni.TorService
import java.io.ByteArrayInputStream

private data class BrowserBookmark(val label: String, val url: String, val onion: Boolean = false)

private val PRIVACY_BOOKMARKS = listOf(
    BrowserBookmark("DuckDuckGo", "https://duckduckgo.com"),
    BrowserBookmark("DDG .onion", "http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion", onion = true),
    BrowserBookmark("Check Tor", "https://check.torproject.org"),
    BrowserBookmark("PrivacyGuides", "https://www.privacyguides.org/en/")
)

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun PrivacyBrowserDialog(
    initialUrl: String,
    torState: TorProxyUiState,
    httpsOnly: Boolean,
    trackerBlock: Boolean,
    isProUnlocked: Boolean,
    onStartTor: () -> Unit,
    onOpenProxySheet: () -> Unit,
    onOpenPro: () -> Unit,
    onDismiss: () -> Unit
) {
    val torActive = torState.torStatus == TorService.STATUS_ON && torState.torSocksPort > 0
    val resolvedInitial = remember(initialUrl) {
        PrivacyFilterEngine.normalizeBrowserUrl(initialUrl, httpsOnly = httpsOnly, torActive = torActive)
    }

    var urlInput by remember { mutableStateOf(resolvedInitial) }
    var activeUrl by remember { mutableStateOf(resolvedInitial) }
    var blockedCount by remember { mutableIntStateOf(0) }
    var pageLoading by remember { mutableStateOf(false) }
    var isFireBurning by remember { mutableStateOf(false) }
    var webViewRef by remember { mutableStateOf<WebView?>(null) }

    val needsTorForOnion = PrivacyFilterEngine.isOnionUrl(activeUrl) && !torActive

    fun destroyBrowserSession(wv: WebView?) {
        runCatching {
            CookieManager.getInstance().removeAllCookies(null)
            CookieManager.getInstance().flush()
            WebStorage.getInstance().deleteAllData()
            wv?.clearHistory()
            wv?.clearCache(true)
            wv?.clearFormData()
            wv?.loadUrl("about:blank")
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            destroyBrowserSession(webViewRef)
        }
    }

    Dialog(
        onDismissRequest = {
            destroyBrowserSession(webViewRef)
            onDismiss()
        },
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            color = IlingColors.DarkBg,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .padding(8.dp)
                .fillMaxSize()
                .border(1.dp, Color(0xFF7C3AED).copy(alpha = 0.45f), RoundedCornerShape(16.dp))
        ) {
            Box(modifier = Modifier.fillMaxSize()) {
                Column(modifier = Modifier.fillMaxSize()) {
                    // Browser Header & Navigation
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(IlingColors.DarkSurface)
                            .padding(horizontal = 6.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        IconButton(onClick = { webViewRef?.goBack() }, modifier = Modifier.size(32.dp)) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = Color.White, modifier = Modifier.size(17.dp))
                        }
                        IconButton(onClick = { webViewRef?.goForward() }, modifier = Modifier.size(32.dp)) {
                            Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = "Forward", tint = IlingColors.TextSecondary, modifier = Modifier.size(17.dp))
                        }

                        // Firefox Focus / Brave-inspired Address Bar
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(10.dp))
                                .background(IlingColors.DarkBg)
                                .border(
                                    1.dp,
                                    if (PrivacyFilterEngine.isOnionUrl(activeUrl)) Color(0xFFA855F7) else IlingColors.DarkDivider,
                                    RoundedCornerShape(10.dp)
                                )
                                .padding(horizontal = 8.dp, vertical = 7.dp)
                        ) {
                            Icon(
                                imageVector = if (PrivacyFilterEngine.isOnionUrl(activeUrl)) Icons.Default.VpnLock else Icons.Default.Lock,
                                contentDescription = null,
                                tint = if (PrivacyFilterEngine.isOnionUrl(activeUrl)) Color(0xFFC084FC) else Color(0xFF34D399),
                                modifier = Modifier.size(14.dp)
                            )
                            Spacer(Modifier.width(6.dp))
                            BasicTextField(
                                value = urlInput,
                                onValueChange = { urlInput = it },
                                singleLine = true,
                                textStyle = TextStyle(
                                    color = Color.White,
                                    fontFamily = FontFamily.Monospace,
                                    fontSize = 12.sp
                                ),
                                cursorBrush = SolidColor(Color(0xFF38BDF8)),
                                keyboardOptions = KeyboardOptions(
                                    keyboardType = KeyboardType.Uri,
                                    imeAction = ImeAction.Go
                                ),
                                keyboardActions = KeyboardActions(onGo = {
                                    val normalized = PrivacyFilterEngine.normalizeBrowserUrl(urlInput, httpsOnly, torActive)
                                    urlInput = normalized
                                    activeUrl = normalized
                                    webViewRef?.loadUrl(normalized)
                                }),
                                modifier = Modifier.weight(1f)
                            )
                        }

                        IconButton(onClick = { webViewRef?.reload() }, modifier = Modifier.size(32.dp)) {
                            Icon(Icons.Default.Refresh, contentDescription = "Reload", tint = IlingColors.TextSecondary, modifier = Modifier.size(17.dp))
                        }

                        AnimatedFireButton(
                            contentDesc = "Burn Browser Session",
                            onClick = { isFireBurning = true }
                        )

                        IconButton(
                            onClick = {
                                destroyBrowserSession(webViewRef)
                                onDismiss()
                            },
                            modifier = Modifier.size(32.dp)
                        ) {
                            Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White, modifier = Modifier.size(18.dp))
                        }
                    }

                    // Shields & Tor Status Strip + Quick Bookmarks
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(IlingColors.DarkSidebar)
                            .horizontalScroll(rememberScrollState())
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(Color(0xFFF97316).copy(alpha = 0.16f))
                                .padding(horizontal = 8.dp, vertical = 4.dp)
                        ) {
                            Icon(Icons.Default.Shield, contentDescription = null, tint = Color(0xFFFB923C), modifier = Modifier.size(12.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Shields: $blockedCount blocked", color = Color(0xFFFDBA74), fontSize = 10.sp, fontWeight = FontWeight.Bold)
                        }

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (torActive) Color(0xFFA855F7).copy(alpha = 0.24f) else IlingColors.DarkSurface)
                                .border(1.dp, if (torActive) Color(0xFFA855F7) else IlingColors.DarkDivider, RoundedCornerShape(8.dp))
                                .clickable { onOpenProxySheet() }
                                .padding(horizontal = 8.dp, vertical = 4.dp)
                        ) {
                            Text(
                                text = if (torActive) "🧅 Tor ON (${torState.torSocksPort})" else "Router: ${torState.mode.name}",
                                color = if (torActive) Color(0xFFE9D5FF) else IlingColors.TextSecondary,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }

                        PRIVACY_BOOKMARKS.forEach { bm ->
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(IlingColors.DarkSurface)
                                    .clickable {
                                        val norm = PrivacyFilterEngine.normalizeBrowserUrl(bm.url, httpsOnly, torActive)
                                        urlInput = norm
                                        activeUrl = norm
                                        if (!PrivacyFilterEngine.isOnionUrl(norm) || torActive) {
                                            webViewRef?.loadUrl(norm)
                                        }
                                    }
                                    .padding(horizontal = 8.dp, vertical = 4.dp)
                            ) {
                                Text(
                                    bm.label,
                                    color = if (bm.onion) Color(0xFFC084FC) else Color(0xFF38BDF8),
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                        }
                    }

                    if (pageLoading) {
                        LinearProgressIndicator(
                            modifier = Modifier.fillMaxWidth().height(2.dp),
                            color = Color(0xFF38BDF8),
                            trackColor = Color.Transparent
                        )
                    }

                    if (needsTorForOnion) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .weight(1f)
                                .padding(24.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center
                        ) {
                            Icon(Icons.Default.VpnLock, contentDescription = null, tint = Color(0xFFC084FC), modifier = Modifier.size(56.dp))
                            Spacer(Modifier.height(12.dp))
                            Text(
                                "Tor Circuit Required for .onion Links",
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 16.sp
                            )
                            Spacer(Modifier.height(6.dp))
                            Text(
                                "Status: ${torState.statusDetail}",
                                color = IlingColors.TextSecondary,
                                fontSize = 12.sp
                            )
                            Spacer(Modifier.height(16.dp))
                            if (!isProUnlocked) {
                                Button(
                                    onClick = onOpenPro,
                                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFACC15), contentColor = Color(0xFF0F172A))
                                ) {
                                    Text("Unlock Pro to Enable Built-in Tor", fontWeight = FontWeight.Bold)
                                }
                            } else {
                                Button(
                                    onClick = onStartTor,
                                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF7C3AED), contentColor = Color.White)
                                ) {
                                    Text(
                                        if (torState.torStatus == TorService.STATUS_STARTING) "Bootstrapping Tor..." else "Connect Built-in Tor & Open .onion",
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    } else {
                        AndroidView(
                            modifier = Modifier
                                .fillMaxWidth()
                                .weight(1f),
                            factory = { ctx ->
                                WebView(ctx).apply {
                                    CookieManager.getInstance().setAcceptCookie(true)
                                    CookieManager.getInstance().setAcceptThirdPartyCookies(this, false)
                                    settings.apply {
                                        javaScriptEnabled = true
                                        domStorageEnabled = true
                                        databaseEnabled = false
                                        allowFileAccess = false
                                        allowContentAccess = false
                                        saveFormData = false
                                        mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                                        setGeolocationEnabled(false)
                                        // Clean Firefox Focus mobile compatibility header
                                        userAgentString = "Mozilla/5.0 (Android 15; Mobile; rv:132.0) Gecko/132.0 Firefox/132.0"
                                    }
                                    webViewClient = object : WebViewClient() {
                                        override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                                            val raw = request?.url?.toString() ?: return false
                                            val clean = PrivacyFilterEngine.normalizeBrowserUrl(raw, httpsOnly, torActive)
                                            urlInput = clean
                                            activeUrl = clean
                                            if (clean != raw) {
                                                view?.loadUrl(clean)
                                                return true
                                            }
                                            return false
                                        }

                                        override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest?): WebResourceResponse? {
                                            val url = request?.url?.toString() ?: return null
                                            if (trackerBlock && PrivacyFilterEngine.isTrackerDomain(url)) {
                                                blockedCount += 1
                                                return WebResourceResponse("text/plain", "utf-8", ByteArrayInputStream(ByteArray(0)))
                                            }
                                            return null
                                        }

                                        override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                                            pageLoading = true
                                            if (!url.isNullOrBlank() && url != "about:blank") {
                                                val clean = Uri.parse(url).toString()
                                                urlInput = clean
                                                activeUrl = clean
                                            }
                                        }

                                        override fun onPageFinished(view: WebView?, url: String?) {
                                            pageLoading = false
                                        }
                                    }
                                    webViewRef = this
                                    loadUrl(activeUrl)
                                }
                            },
                            update = { wv ->
                                webViewRef = wv
                            }
                        )
                    }
                }

                FireBurnSweepOverlay(
                    burning = isFireBurning,
                    onBurnFinished = {
                        isFireBurning = false
                        blockedCount = 0
                        destroyBrowserSession(webViewRef)
                        onDismiss()
                    }
                )
            }
        }
    }
}
