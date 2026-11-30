package com.iling.messenger.privacy

import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.ServiceConnection
import android.content.pm.PackageManager
import android.os.IBinder
import androidx.localbroadcastmanager.content.LocalBroadcastManager
import androidx.webkit.ProxyConfig
import androidx.webkit.ProxyController
import androidx.webkit.WebViewFeature
import com.iling.messenger.data.PreferencesRepository
import com.iling.transport.BlindDropRelayTransport
import com.iling.transport.ProxyConfigSpec
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import net.freehaven.tor.control.TorControlCommands
import okhttp3.Dns
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import org.torproject.jni.TorService
import java.net.InetAddress
import java.util.Collections
import java.util.Locale
import java.util.concurrent.TimeUnit

data class TorProxyUiState(
    val mode: ProxyConfigSpec.Mode = ProxyConfigSpec.Mode.DIRECT,
    val customHost: String = "127.0.0.1",
    val customPort: Int = 9050,
    val torStatus: String = TorService.STATUS_OFF,
    val torSocksPort: Int = -1,
    val torHttpPort: Int = -1,
    val orbotInstalled: Boolean = false,
    val webViewProxySupported: Boolean = false,
    val statusDetail: String = "Direct encrypted TLS connection",
    val verifiedExitIp: String? = null,
    val verifiedIsTor: Boolean = false,
    val checkingExit: Boolean = false
)

/**
 * Coordinates embedded TorService (tor-android), Orbot/SOCKS5/HTTP proxy rules,
 * OkHttp BlindDropRelayTransport proxying, and WebView ProxyController overrides.
 */
class TorProxyManager(
    context: Context,
    private val preferences: PreferencesRepository,
    private val relayTransport: BlindDropRelayTransport
) {
    private val appContext = context.applicationContext

    private var boundService: TorService? = null
    private var isBound = false
    private var receiverRegistered = false

    private val _state = MutableStateFlow(
        TorProxyUiState(
            mode = parseMode(preferences.privacy.value.proxyMode),
            customHost = preferences.privacy.value.proxyHost,
            customPort = preferences.privacy.value.proxyPort,
            orbotInstalled = detectOrbotInstalled(),
            webViewProxySupported = false
        )
    )
    val state: StateFlow<TorProxyUiState> = _state.asStateFlow()

    private val serviceConn = object : ServiceConnection {
        override fun onServiceConnected(name: ComponentName?, service: IBinder?) {
            val binder = service as? TorService.LocalBinder ?: return
            boundService = binder.service
            isBound = true
            syncPortsAndApply()
        }

        override fun onServiceDisconnected(name: ComponentName?) {
            boundService = null
            isBound = false
        }
    }

    private val statusReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent == null) return
            when (intent.action) {
                TorService.ACTION_STATUS -> {
                    val status = intent.getStringExtra(TorService.EXTRA_STATUS) ?: TorService.STATUS_OFF
                    val detail = when (status) {
                        TorService.STATUS_ON -> "Tor circuit established"
                        TorService.STATUS_STARTING -> "Bootstrapping Tor onion circuit..."
                        TorService.STATUS_STOPPING -> "Stopping Tor daemon..."
                        else -> "Embedded Tor idle"
                    }
                    _state.value = _state.value.copy(torStatus = status, statusDetail = detail)
                    syncPortsAndApply()
                }
                TorService.ACTION_ERROR -> {
                    val err = intent.getStringExtra(Intent.EXTRA_TEXT) ?: "Tor daemon error"
                    _state.value = _state.value.copy(torStatus = "ERROR", statusDetail = err)
                }
            }
        }
    }

    init {
        // Configure OkHttp relay proxy only during startup; defer WebView initialization until UI open.
        relayTransport.applyProxy(activeProxySpec())
    }

    fun refreshWebViewProxySupport(): Boolean {
        val supported = runCatching {
            WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)
        }.getOrDefault(false)
        _state.value = _state.value.copy(webViewProxySupported = supported)
        if (supported) {
            applyWebViewProxy(activeProxySpec(), _state.value.torHttpPort)
        }
        return supported
    }

    fun activeProxySpec(): ProxyConfigSpec {
        val cur = _state.value
        return when (cur.mode) {
            ProxyConfigSpec.Mode.DIRECT -> ProxyConfigSpec.direct()
            ProxyConfigSpec.Mode.EMBEDDED_TOR -> {
                if (cur.torStatus == TorService.STATUS_ON && cur.torSocksPort > 0) {
                    ProxyConfigSpec(ProxyConfigSpec.Mode.EMBEDDED_TOR, "127.0.0.1", cur.torSocksPort)
                } else {
                    ProxyConfigSpec.direct()
                }
            }
            ProxyConfigSpec.Mode.ORBOT_LOCAL -> ProxyConfigSpec.orbotDefault()
            ProxyConfigSpec.Mode.CUSTOM_SOCKS5 -> ProxyConfigSpec(ProxyConfigSpec.Mode.CUSTOM_SOCKS5, cur.customHost, cur.customPort)
            ProxyConfigSpec.Mode.CUSTOM_HTTP -> ProxyConfigSpec(ProxyConfigSpec.Mode.CUSTOM_HTTP, cur.customHost, cur.customPort)
        }
    }

    fun applyProxyConfiguration(mode: ProxyConfigSpec.Mode, host: String, port: Int) {
        val cleanHost = host.trim().ifEmpty { "127.0.0.1" }
        val safePort = port.coerceIn(1, 65535)
        preferences.updatePrivacy {
            it.copy(proxyMode = mode.name, proxyHost = cleanHost, proxyPort = safePort)
        }
        _state.value = _state.value.copy(
            mode = mode,
            customHost = cleanHost,
            customPort = safePort,
            verifiedExitIp = null,
            verifiedIsTor = false
        )
        if (mode == ProxyConfigSpec.Mode.EMBEDDED_TOR) {
            startEmbeddedTor()
        } else {
            applyProxyInternal(mode, cleanHost, safePort)
        }
    }

    fun startEmbeddedTor() {
        registerReceiverIfNeeded()
        preferences.updatePrivacy { it.copy(proxyMode = ProxyConfigSpec.Mode.EMBEDDED_TOR.name) }
        _state.value = _state.value.copy(
            mode = ProxyConfigSpec.Mode.EMBEDDED_TOR,
            torStatus = TorService.STATUS_STARTING,
            statusDetail = "Bootstrapping Tor onion circuit..."
        )
        runCatching {
            val intent = Intent(appContext, TorService::class.java)
            appContext.startService(intent)
            appContext.bindService(intent, serviceConn, Context.BIND_AUTO_CREATE)
        }.onFailure { err ->
            _state.value = _state.value.copy(
                torStatus = "ERROR",
                statusDetail = err.message ?: "Unable to start embedded TorService"
            )
        }
    }

    fun stopEmbeddedTor() {
        if (isBound) {
            runCatching { appContext.unbindService(serviceConn) }
            isBound = false
            boundService = null
        }
        runCatching { appContext.stopService(Intent(appContext, TorService::class.java)) }
        _state.value = _state.value.copy(
            torStatus = TorService.STATUS_OFF,
            torSocksPort = -1,
            torHttpPort = -1,
            mode = if (_state.value.mode == ProxyConfigSpec.Mode.EMBEDDED_TOR) ProxyConfigSpec.Mode.DIRECT else _state.value.mode,
            verifiedExitIp = null,
            verifiedIsTor = false,
            statusDetail = "Embedded Tor stopped"
        )
        if (_state.value.mode == ProxyConfigSpec.Mode.DIRECT) {
            preferences.updatePrivacy { it.copy(proxyMode = ProxyConfigSpec.Mode.DIRECT.name) }
            applyProxyInternal(ProxyConfigSpec.Mode.DIRECT, "127.0.0.1", 9050)
        }
    }

    suspend fun requestNewCircuit(): Boolean = withContext(Dispatchers.IO) {
        val conn = boundService?.torControlConnection ?: return@withContext false
        runCatching {
            conn.signal(TorControlCommands.SIGNAL_NEWNYM)
            _state.value = _state.value.copy(
                statusDetail = "Fresh Tor identity circuit requested (NEWNYM)",
                verifiedExitIp = null
            )
            true
        }.getOrDefault(false)
    }

    suspend fun verifyProxyAndExitIp(): Boolean = withContext(Dispatchers.IO) {
        _state.value = _state.value.copy(checkingExit = true)
        val spec = activeProxySpec()
        val ok = runCatching {
            val client = buildVerificationClient(spec)
            val req = Request.Builder()
                .url("https://check.torproject.org/api/ip")
                .header("Accept", "application/json")
                .get()
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) {
                    _state.value = _state.value.copy(
                        checkingExit = false,
                        statusDetail = "Route check returned HTTP ${resp.code}"
                    )
                    return@runCatching false
                }
                val body = resp.body?.string().orEmpty()
                val json = JSONObject(body)
                val ip = json.optString("IP", "")
                val isTor = json.optBoolean("IsTor", false)
                _state.value = _state.value.copy(
                    checkingExit = false,
                    verifiedExitIp = ip.ifBlank { null },
                    verifiedIsTor = isTor,
                    statusDetail = if (isTor) "Tor verified • Exit IP $ip" else "Direct / Proxy Exit IP $ip"
                )
                true
            }
        }.getOrElse { err ->
            _state.value = _state.value.copy(
                checkingExit = false,
                verifiedExitIp = null,
                verifiedIsTor = false,
                statusDetail = "Proxy check failed: ${err.message ?: "Unreachable"}"
            )
            false
        }
        ok
    }

    private fun syncPortsAndApply() {
        val svc = boundService
        val socks = svc?.socksPort ?: -1
        val httpPort = svc?.httpTunnelPort ?: -1
        if (socks > 0 || httpPort > 0) {
            _state.value = _state.value.copy(
                torSocksPort = socks,
                torHttpPort = httpPort
            )
            if (_state.value.mode == ProxyConfigSpec.Mode.EMBEDDED_TOR && _state.value.torStatus == TorService.STATUS_ON) {
                applyProxyInternal(ProxyConfigSpec.Mode.EMBEDDED_TOR, "127.0.0.1", socks)
            }
        }
    }

    private fun applyProxyInternal(mode: ProxyConfigSpec.Mode, host: String, port: Int) {
        val cur = _state.value
        val spec = when (mode) {
            ProxyConfigSpec.Mode.DIRECT -> ProxyConfigSpec.direct()
            ProxyConfigSpec.Mode.EMBEDDED_TOR -> {
                if (cur.torStatus == TorService.STATUS_ON && cur.torSocksPort > 0) {
                    ProxyConfigSpec(ProxyConfigSpec.Mode.EMBEDDED_TOR, "127.0.0.1", cur.torSocksPort)
                } else {
                    ProxyConfigSpec.direct()
                }
            }
            ProxyConfigSpec.Mode.ORBOT_LOCAL -> ProxyConfigSpec.orbotDefault()
            ProxyConfigSpec.Mode.CUSTOM_SOCKS5 -> ProxyConfigSpec(ProxyConfigSpec.Mode.CUSTOM_SOCKS5, host, port)
            ProxyConfigSpec.Mode.CUSTOM_HTTP -> ProxyConfigSpec(ProxyConfigSpec.Mode.CUSTOM_HTTP, host, port)
        }

        relayTransport.applyProxy(spec)
        applyWebViewProxy(spec, cur.torHttpPort)

        val detail = when (mode) {
            ProxyConfigSpec.Mode.DIRECT -> "Direct encrypted TLS connection"
            ProxyConfigSpec.Mode.EMBEDDED_TOR -> {
                if (cur.torStatus == TorService.STATUS_ON && cur.torSocksPort > 0) {
                    "Tor circuit active (SOCKS5:${cur.torSocksPort} / HTTP:${cur.torHttpPort})"
                } else {
                    "Tor bootstrapping..."
                }
            }
            ProxyConfigSpec.Mode.ORBOT_LOCAL -> "Routing via Orbot 127.0.0.1:9050"
            ProxyConfigSpec.Mode.CUSTOM_SOCKS5 -> "Routing via SOCKS5 $host:$port"
            ProxyConfigSpec.Mode.CUSTOM_HTTP -> "Routing via HTTP Proxy $host:$port"
        }
        _state.value = _state.value.copy(statusDetail = detail)
    }

    private fun applyWebViewProxy(spec: ProxyConfigSpec, torHttpPort: Int) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)) return
        val controller = ProxyController.getInstance()
        val rule = when {
            spec.mode == ProxyConfigSpec.Mode.EMBEDDED_TOR && torHttpPort > 0 ->
                "http://127.0.0.1:$torHttpPort"
            else -> spec.toWebViewRule()
        }
        if (rule.isBlank()) {
            runCatching { controller.clearProxyOverride(Runnable::run) {} }
        } else {
            val cfg = ProxyConfig.Builder()
                .addProxyRule(rule)
                .build()
            runCatching { controller.setProxyOverride(cfg, Runnable::run) {} }
        }
    }

    private fun buildVerificationClient(spec: ProxyConfigSpec): OkHttpClient {
        val builder = OkHttpClient.Builder()
            .connectTimeout(if (spec.isProxied) 15 else 7, TimeUnit.SECONDS)
            .readTimeout(if (spec.isProxied) 18 else 9, TimeUnit.SECONDS)
        if (spec.isProxied) {
            val httpPort = _state.value.torHttpPort
            if (spec.mode == ProxyConfigSpec.Mode.EMBEDDED_TOR && httpPort > 0) {
                builder.proxy(
                    java.net.Proxy(
                        java.net.Proxy.Type.HTTP,
                        java.net.InetSocketAddress("127.0.0.1", httpPort)
                    )
                )
            } else {
                builder.proxy(spec.toJavaProxy())
                if (spec.mode != ProxyConfigSpec.Mode.CUSTOM_HTTP) {
                    builder.dns(
                        object : Dns {
                            override fun lookup(hostname: String): List<InetAddress> {
                                return if (hostname.lowercase(Locale.US).endsWith(".onion")) {
                                    Collections.singletonList(InetAddress.getByAddress(hostname, newIpv4Dummy()))
                                } else {
                                    Dns.SYSTEM.lookup(hostname)
                                }
                            }
                        }
                    )
                }
            }
        }
        return builder.build()
    }

    private fun newIpv4Dummy(): ByteArray = byteArrayOf(10, 0, 0, 1)

    private fun registerReceiverIfNeeded() {
        if (receiverRegistered) return
        val filter = IntentFilter().apply {
            addAction(TorService.ACTION_STATUS)
            addAction(TorService.ACTION_ERROR)
        }
        LocalBroadcastManager.getInstance(appContext).registerReceiver(statusReceiver, filter)
        receiverRegistered = true
    }

    private fun detectOrbotInstalled(): Boolean {
        return runCatching {
            appContext.packageManager.getPackageInfo("org.torproject.android", PackageManager.GET_ACTIVITIES)
            true
        }.getOrDefault(false)
    }

    private fun parseMode(name: String): ProxyConfigSpec.Mode =
        ProxyConfigSpec.Mode.entries.firstOrNull { it.name == name } ?: ProxyConfigSpec.Mode.DIRECT
}
