package com.iling.transport.android

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothGattServer
import android.bluetooth.BluetoothGattServerCallback
import android.bluetooth.BluetoothGattService
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.os.Build
import android.os.ParcelUuid
import com.iling.crypto.SealedEnvelope
import com.iling.protocol.PacketDeduplicator
import com.iling.protocol.ProtocolCodec
import com.iling.transport.TransportEngine
import com.iling.transport.TransportMode
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ConcurrentLinkedQueue

/**
 * Offline Bluetooth LE Mesh Transport inspired by BitChat/Briar.
 * Features:
 * - Custom GATT mesh service + characteristic with 18-byte chunking (safe on API 21 default 23-byte ATT MTU).
 * - Multi-hop flood forwarding up to 4 hops with {@link PacketDeduplicator}.
 * - Graceful degradation when BLE peripheral/central radio or permissions are unavailable.
 */
@SuppressLint("MissingPermission")
class BleMeshTransport(
    private val context: Context
) : TransportEngine {

    companion object {
        val SERVICE_UUID: UUID = UUID.fromString("7a610001-694c-496e-6700-000000000001")
        val CHAR_UUID: UUID = UUID.fromString("7a610002-694c-496e-6700-000000000001")
        val CCCD_UUID: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")
        private const val CHUNK_PAYLOAD_BYTES = 16
        private const val MAX_HOPS = 4
    }

    private val bluetoothManager: BluetoothManager? =
        context.applicationContext.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    private val adapter: BluetoothAdapter?
        get() = bluetoothManager?.adapter

    private val discoveredDevices = ConcurrentHashMap<String, BluetoothDevice>()
    private val subscribedCentrals = ConcurrentHashMap<String, BluetoothDevice>()
    private val reassemblyBuffers = ConcurrentHashMap<String, ByteArrayOutputStream>()
    private val inboundQueue = ConcurrentLinkedQueue<SealedEnvelope>()
    private val relayOutbox = ConcurrentLinkedQueue<ByteArray>()
    private val deduplicator = PacketDeduplicator(512, MAX_HOPS)

    private var gattServer: BluetoothGattServer? = null
    private var meshCharacteristic: BluetoothGattCharacteristic? = null
    private var scanCallback: ScanCallback? = null
    private var advertiseCallback: AdvertiseCallback? = null

    @Volatile
    private var running = false
    @Volatile
    private var localHash = ""
    @Volatile
    var lastStatusDetail: String = "Idle"
        private set

    override fun getMode(): TransportMode = TransportMode.BLE_MESH

    override fun start(localRecipientHash: String) {
        localHash = localRecipientHash
        if (!AndroidTransportCapability.hasBleHardware(context)) {
            lastStatusDetail = "BLE radio unavailable or disabled"
            running = false
            return
        }
        if (!AndroidTransportCapability.hasBlePermissions(context)) {
            lastStatusDetail = "Bluetooth permissions not granted"
            running = false
            return
        }

        val manager = bluetoothManager ?: return
        val btAdapter = adapter ?: return

        startGattServer(manager)
        startAdvertising(btAdapter)
        startScanning(btAdapter)
        running = true
        lastStatusDetail = "BLE Mesh active"
    }

    override fun stop() {
        running = false
        val btAdapter = adapter
        if (btAdapter != null && AndroidTransportCapability.hasBlePermissions(context)) {
            scanCallback?.let { runCatching { btAdapter.bluetoothLeScanner?.stopScan(it) } }
            advertiseCallback?.let { runCatching { btAdapter.bluetoothLeAdvertiser?.stopAdvertising(it) } }
        }
        runCatching { gattServer?.close() }
        gattServer = null
        meshCharacteristic = null
        scanCallback = null
        advertiseCallback = null
        discoveredDevices.clear()
        subscribedCentrals.clear()
        reassemblyBuffers.clear()
        lastStatusDetail = "Stopped"
    }

    override fun isRunning(): Boolean = running

    override fun sendEnvelope(envelope: SealedEnvelope): Boolean {
        if (!running || (discoveredDevices.isEmpty() && subscribedCentrals.isEmpty())) {
            return false
        }
        val frame = ProtocolCodec.encodeMeshFrame(0, envelope)
        return broadcastRawFrame(frame)
    }

    override fun fetchInbound(recipientHash: String): List<SealedEnvelope> {
        // Opportunistically forward queued relay hops to newly discovered peers
        while (running && (discoveredDevices.isNotEmpty() || subscribedCentrals.isNotEmpty())) {
            val relayFrame = relayOutbox.poll() ?: break
            broadcastRawFrame(relayFrame)
        }

        val out = ArrayList<SealedEnvelope>()
        while (true) {
            val item = inboundQueue.poll() ?: break
            if (recipientHash.isEmpty() || recipientHash.equals(item.recipientHash, ignoreCase = true)) {
                out.add(item)
            }
        }
        return out
    }

    override fun deleteFromRelay(envelopeId: String): Boolean = true

    private fun startGattServer(manager: BluetoothManager) {
        val cb = object : BluetoothGattServerCallback() {
            override fun onConnectionStateChange(device: BluetoothDevice, status: Int, newState: Int) {
                if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    subscribedCentrals.remove(device.address)
                    reassemblyBuffers.remove(device.address)
                }
            }

            override fun onDescriptorWriteRequest(
                device: BluetoothDevice,
                requestId: Int,
                descriptor: BluetoothGattDescriptor,
                preparedWrite: Boolean,
                responseNeeded: Boolean,
                offset: Int,
                value: ByteArray?
            ) {
                if (descriptor.uuid == CCCD_UUID && value != null) {
                    val enabled = value.contentEquals(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE) ||
                        value.contentEquals(BluetoothGattDescriptor.ENABLE_INDICATION_VALUE)
                    if (enabled) {
                        subscribedCentrals[device.address] = device
                    } else {
                        subscribedCentrals.remove(device.address)
                    }
                }
                if (responseNeeded) {
                    gattServer?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, offset, null)
                }
            }

            override fun onCharacteristicWriteRequest(
                device: BluetoothDevice,
                requestId: Int,
                characteristic: BluetoothGattCharacteristic,
                preparedWrite: Boolean,
                responseNeeded: Boolean,
                offset: Int,
                value: ByteArray?
            ) {
                if (characteristic.uuid == CHAR_UUID && value != null && value.size >= 4) {
                    handleIncomingChunk(device.address, value)
                }
                if (responseNeeded) {
                    gattServer?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, offset, null)
                }
            }
        }
        runCatching {
            val server = manager.openGattServer(context, cb)
            val service = BluetoothGattService(SERVICE_UUID, BluetoothGattService.SERVICE_TYPE_PRIMARY)
            val charac = BluetoothGattCharacteristic(
                CHAR_UUID,
                BluetoothGattCharacteristic.PROPERTY_WRITE or
                    BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE or
                    BluetoothGattCharacteristic.PROPERTY_NOTIFY,
                BluetoothGattCharacteristic.PERMISSION_WRITE
            )
            val cccd = BluetoothGattDescriptor(
                CCCD_UUID,
                BluetoothGattDescriptor.PERMISSION_READ or BluetoothGattDescriptor.PERMISSION_WRITE
            )
            charac.addDescriptor(cccd)
            service.addCharacteristic(charac)
            server?.addService(service)
            meshCharacteristic = charac
            gattServer = server
        }
    }

    private fun handleIncomingChunk(peerAddr: String, packet: ByteArray) {
        // Chunk format: [flags:1 (0x01=last)][seq:2][payload...]
        val isLast = (packet[0].toInt() and 0x01) != 0
        val seq = ((packet[1].toInt() and 0xFF) shl 8) or (packet[2].toInt() and 0xFF)
        if (seq == 0) {
            reassemblyBuffers[peerAddr] = ByteArrayOutputStream()
        }
        val buf = reassemblyBuffers.getOrPut(peerAddr) { ByteArrayOutputStream() }
        buf.write(packet, 3, packet.size - 3)
        if (!isLast) return

        reassemblyBuffers.remove(peerAddr)
        val rawFrame = buf.toByteArray()
        runCatching {
            val meshFrame = ProtocolCodec.decodeMeshFrame(rawFrame)
            val env = meshFrame.envelope
            if (!deduplicator.markAndCheck(env.id, meshFrame.hopCount, System.currentTimeMillis())) {
                return
            }
            if (localHash.isEmpty() || localHash.equals(env.recipientHash, ignoreCase = true)) {
                inboundQueue.add(env)
            } else if (deduplicator.canRelayFurther(meshFrame.hopCount)) {
                relayOutbox.add(ProtocolCodec.encodeMeshFrame(meshFrame.hopCount + 1, env))
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun broadcastRawFrame(frame: ByteArray): Boolean {
        var sentAny = false
        val chunks = chunkFrame(frame)
        val server = gattServer
        val charac = meshCharacteristic
        if (server != null && charac != null && subscribedCentrals.isNotEmpty()) {
            for (central in subscribedCentrals.values) {
                runCatching {
                    for (chunk in chunks) {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                            server.notifyCharacteristicChanged(central, charac, false, chunk)
                        } else {
                            charac.value = chunk
                            server.notifyCharacteristicChanged(central, charac, false)
                        }
                        Thread.sleep(15)
                    }
                    sentAny = true
                }
            }
        }
        for (device in discoveredDevices.values) {
            runCatching {
                writeChunksToPeer(device, chunks)
                sentAny = true
            }
        }
        return sentAny
    }

    private fun writeChunksToPeer(device: BluetoothDevice, chunks: List<ByteArray>) {
        val gattCallback = object : BluetoothGattCallback() {
            var index = 0
            override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
                if (newState == BluetoothProfile.STATE_CONNECTED) {
                    gatt.discoverServices()
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    gatt.close()
                }
            }

            override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
                val charac = gatt.getService(SERVICE_UUID)?.getCharacteristic(CHAR_UUID)
                if (charac == null) {
                    gatt.disconnect()
                    return
                }
                writeNextChunk(gatt, charac)
            }

            override fun onCharacteristicWrite(
                gatt: BluetoothGatt,
                characteristic: BluetoothGattCharacteristic,
                status: Int
            ) {
                index++
                if (index < chunks.size) {
                    writeNextChunk(gatt, characteristic)
                } else {
                    gatt.disconnect()
                }
            }

            @Suppress("DEPRECATION")
            private fun writeNextChunk(gatt: BluetoothGatt, charac: BluetoothGattCharacteristic) {
                val chunk = chunks[index]
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    gatt.writeCharacteristic(charac, chunk, BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT)
                } else {
                    charac.value = chunk
                    gatt.writeCharacteristic(charac)
                }
            }
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            device.connectGatt(context, false, gattCallback, BluetoothDevice.TRANSPORT_LE)
        } else {
            device.connectGatt(context, false, gattCallback)
        }
    }

    private fun chunkFrame(frame: ByteArray): List<ByteArray> {
        val chunks = ArrayList<ByteArray>()
        var offset = 0
        var seq = 0
        while (offset < frame.size) {
            val end = minOf(frame.size, offset + CHUNK_PAYLOAD_BYTES)
            val isLast = end == frame.size
            val chunk = ByteBuffer.allocate(3 + (end - offset))
                .put(if (isLast) 0x01.toByte() else 0x00.toByte())
                .putShort(seq.toShort())
                .put(frame, offset, end - offset)
                .array()
            chunks.add(chunk)
            offset = end
            seq++
        }
        return chunks
    }

    private fun startAdvertising(btAdapter: BluetoothAdapter) {
        val advertiser = btAdapter.bluetoothLeAdvertiser ?: return
        val settings = AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
            .setConnectable(true)
            .build()
        val data = AdvertiseData.Builder()
            .addServiceUuid(ParcelUuid(SERVICE_UUID))
            .setIncludeDeviceName(false)
            .build()
        val cb = object : AdvertiseCallback() {}
        advertiseCallback = cb
        runCatching { advertiser.startAdvertising(settings, data, cb) }
    }

    private fun startScanning(btAdapter: BluetoothAdapter) {
        val scanner = btAdapter.bluetoothLeScanner ?: return
        val filter = ScanFilter.Builder()
            .setServiceUuid(ParcelUuid(SERVICE_UUID))
            .build()
        val settings = ScanSettings.Builder()
            .setScanMode(ScanSettings.SCAN_MODE_BALANCED)
            .build()
        val cb = object : ScanCallback() {
            override fun onScanResult(callbackType: Int, result: ScanResult) {
                discoveredDevices[result.device.address] = result.device
            }
        }
        scanCallback = cb
        runCatching { scanner.startScan(listOf(filter), settings, cb) }
    }
}
