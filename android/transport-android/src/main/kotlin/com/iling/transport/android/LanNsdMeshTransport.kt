package com.iling.transport.android

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import com.iling.crypto.SealedEnvelope
import com.iling.transport.LanSocketTransport
import com.iling.transport.TransportEngine
import com.iling.transport.TransportMode

/**
 * Combines {@link LanSocketTransport} TCP sockets with Android {@link NsdManager} mDNS
 * service registration & discovery (_iling._tcp.) for zero-server local Wi-Fi P2P messaging.
 */
class LanNsdMeshTransport(
    private val context: Context,
    desiredPort: Int = 0
) : TransportEngine {

    companion object {
        const val SERVICE_TYPE = "_iling._tcp."
    }

    private val socketTransport = LanSocketTransport(desiredPort)
    private val nsdManager: NsdManager? =
        context.applicationContext.getSystemService(Context.NSD_SERVICE) as? NsdManager

    private var registeredServiceName: String? = null
    private var registrationListener: NsdManager.RegistrationListener? = null
    private var discoveryListener: NsdManager.DiscoveryListener? = null

    val listeningPort: Int
        get() = socketTransport.listeningPort

    fun registerManualPeer(recipientHash: String, host: String, port: Int) {
        socketTransport.registerPeerEndpoint(recipientHash, host, port)
    }

    override fun getMode(): TransportMode = TransportMode.LAN_P2P

    override fun start(localRecipientHash: String) {
        socketTransport.start(localRecipientHash)
        val port = socketTransport.listeningPort
        val manager = nsdManager ?: return
        if (port <= 0) return

        val suffix = localRecipientHash.take(10).ifEmpty { "node" }
        val serviceInfo = NsdServiceInfo().apply {
            serviceName = "iLing-$suffix"
            serviceType = SERVICE_TYPE
            setPort(port)
        }

        val regListener = object : NsdManager.RegistrationListener {
            override fun onServiceRegistered(info: NsdServiceInfo) {
                registeredServiceName = info.serviceName
            }
            override fun onRegistrationFailed(serviceInfo: NsdServiceInfo, errorCode: Int) {}
            override fun onServiceUnregistered(arg0: NsdServiceInfo) {}
            override fun onUnregistrationFailed(serviceInfo: NsdServiceInfo, errorCode: Int) {}
        }
        registrationListener = regListener
        runCatching {
            manager.registerService(serviceInfo, NsdManager.PROTOCOL_DNS_SD, regListener)
        }

        val discListener = object : NsdManager.DiscoveryListener {
            override fun onDiscoveryStarted(regType: String) {}
            override fun onServiceFound(service: NsdServiceInfo) {
                if (service.serviceType != SERVICE_TYPE && !service.serviceType.contains("_iling")) return
                if (service.serviceName == registeredServiceName) return
                resolveServiceCompat(manager, service)
            }
            override fun onServiceLost(service: NsdServiceInfo) {
                socketTransport.removeDiscoveredPeer("nsd:${service.serviceName}")
            }
            override fun onDiscoveryStopped(serviceType: String) {}
            override fun onStartDiscoveryFailed(serviceType: String, errorCode: Int) {
                runCatching { manager.stopServiceDiscovery(this) }
            }
            override fun onStopDiscoveryFailed(serviceType: String, errorCode: Int) {
                runCatching { manager.stopServiceDiscovery(this) }
            }
        }
        discoveryListener = discListener
        runCatching {
            manager.discoverServices(SERVICE_TYPE, NsdManager.PROTOCOL_DNS_SD, discListener)
        }
    }

    @Suppress("DEPRECATION")
    private fun resolveServiceCompat(manager: NsdManager, service: NsdServiceInfo) {
        runCatching {
            manager.resolveService(service, object : NsdManager.ResolveListener {
                override fun onResolveFailed(serviceInfo: NsdServiceInfo, errorCode: Int) {}
                override fun onServiceResolved(serviceInfo: NsdServiceInfo) {
                    val host = serviceInfo.host?.hostAddress ?: return
                    val port = serviceInfo.port
                    if (port > 0) {
                        socketTransport.registerDiscoveredPeer("nsd:${serviceInfo.serviceName}", host, port)
                    }
                }
            })
        }
    }

    override fun stop() {
        val manager = nsdManager
        if (manager != null) {
            discoveryListener?.let { runCatching { manager.stopServiceDiscovery(it) } }
            registrationListener?.let { runCatching { manager.unregisterService(it) } }
        }
        discoveryListener = null
        registrationListener = null
        socketTransport.stop()
    }

    override fun isRunning(): Boolean = socketTransport.isRunning

    override fun sendEnvelope(envelope: SealedEnvelope): Boolean = socketTransport.sendEnvelope(envelope)

    override fun fetchInbound(recipientHash: String): List<SealedEnvelope> =
        socketTransport.fetchInbound(recipientHash)

    override fun deleteFromRelay(envelopeId: String): Boolean = socketTransport.deleteFromRelay(envelopeId)
}
