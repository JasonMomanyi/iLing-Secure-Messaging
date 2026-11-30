package com.iling.transport

import com.iling.crypto.IdentityKeyPair
import com.iling.crypto.PeerIdentity
import com.iling.crypto.SealedEnvelope
import com.iling.protocol.MessageKind
import com.iling.protocol.OutboxQueue
import com.iling.protocol.PacketDeduplicator
import com.iling.protocol.ProtocolCodec
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import java.util.UUID

/**
 * Stateful 2-way secure messaging node uniting cryptography, DTN outbox retries,
 * deduplication, delivery/read ACKs, group fan-out, and interchangeable physical transports.
 */
class TwoWayMessengerNode(
    val identity: IdentityKeyPair,
    var alias: String,
    var handle: String,
    private var transport: TransportEngine
) {
    sealed interface NodeEvent {
        data class DirectMessageReceived(
            val messageId: String,
            val sender: PeerIdentity,
            val senderAlias: String,
            val senderHandle: String,
            val text: String,
            val timestampMs: Long,
            val burnDurationMs: Long
        ) : NodeEvent

        data class GroupMessageReceived(
            val messageId: String,
            val sender: PeerIdentity,
            val senderAlias: String,
            val groupId: String,
            val groupName: String,
            val adminBurnLimitMs: Long,
            val text: String,
            val timestampMs: Long,
            val burnDurationMs: Long
        ) : NodeEvent

        data class DeliveryAckReceived(val targetMessageId: String, val from: PeerIdentity) : NodeEvent
        data class ReadAckReceived(val targetMessageId: String, val from: PeerIdentity) : NodeEvent
        data class BurnNoticeReceived(val targetMessageId: String, val from: PeerIdentity) : NodeEvent
        data class ScreenshotAlertReceived(val groupId: String, val detail: String, val from: PeerIdentity) : NodeEvent
        data class ReactionReceived(val targetMessageId: String, val emoji: String, val from: PeerIdentity) : NodeEvent
        data class PresencePingReceived(val pingId: String, val from: PeerIdentity, val timestampMs: Long) : NodeEvent
        data class PresencePongReceived(val pingId: String, val from: PeerIdentity, val rttMs: Long, val timestampMs: Long) : NodeEvent
        data class FileOfferReceived(
            val messageId: String,
            val sender: PeerIdentity,
            val senderAlias: String,
            val senderHandle: String,
            val encodedFileBody: String,
            val timestampMs: Long,
            val burnDurationMs: Long
        ) : NodeEvent
    }

    private val outbox = OutboxQueue(1_000L, 30_000L)
    private val deduplicator = PacketDeduplicator(1024, 6)
    private val _events = MutableSharedFlow<NodeEvent>(extraBufferCapacity = 64)
    val events: SharedFlow<NodeEvent> = _events.asSharedFlow()

    fun start() {
        transport.start(identity.recipientHash)
    }

    fun stop() {
        transport.stop()
    }

    fun switchTransport(next: TransportEngine) {
        if (transport === next) return
        transport.stop()
        transport = next
        transport.start(identity.recipientHash)
    }

    fun activeTransport(): TransportEngine = transport

    fun sendDirectText(
        recipient: PeerIdentity,
        text: String,
        burnDurationMs: Long,
        messageId: String = UUID.randomUUID().toString()
    ): Boolean {
        val now = System.currentTimeMillis()
        val envelope = ProtocolCodec.sealDirectMessage(
            messageId, identity, recipient, alias, handle, text, now, burnDurationMs
        )
        return dispatchWithOutbox(envelope, now, burnDurationMs)
    }

    fun sendGroupText(
        members: List<PeerIdentity>,
        groupId: String,
        groupName: String,
        adminBurnLimitMs: Long,
        text: String,
        burnDurationMs: Long
    ): List<String> {
        val now = System.currentTimeMillis()
        val envelopes = ProtocolCodec.sealGroupFanOut(
            identity, members, groupId, groupName, adminBurnLimitMs, alias, handle, text, now, burnDurationMs
        )
        val ids = ArrayList<String>(envelopes.size)
        for (env in envelopes) {
            ids.add(env.id)
            dispatchWithOutbox(env, now, burnDurationMs)
        }
        return ids
    }

    fun sendControl(
        kind: MessageKind,
        recipient: PeerIdentity,
        targetMessageId: String,
        groupId: String = "",
        detail: String = ""
    ): Boolean {
        val now = System.currentTimeMillis()
        val env = ProtocolCodec.sealControlPacket(
            kind, targetMessageId, identity, recipient, alias, handle, groupId, detail, now, 120_000L
        )
        return dispatchWithOutbox(env, now, 120_000L)
    }

    fun sendPresencePing(recipient: PeerIdentity, pingId: String = UUID.randomUUID().toString()): Boolean {
        val now = System.currentTimeMillis()
        return sendControl(MessageKind.PRESENCE_PING, recipient, pingId, "", now.toString())
    }

    fun sendFileOffer(
        recipient: PeerIdentity,
        encodedFileBody: String,
        burnDurationMs: Long,
        messageId: String = UUID.randomUUID().toString()
    ): Boolean {
        val now = System.currentTimeMillis()
        val envelope = ProtocolCodec.sealControlPacket(
            MessageKind.FILE_OFFER,
            messageId,
            identity,
            recipient,
            alias,
            handle,
            "",
            encodedFileBody,
            now,
            burnDurationMs
        )
        return dispatchWithOutbox(envelope, now, burnDurationMs)
    }

    /**
     * Retries queued DTN envelopes and polls inbound envelopes, sending real DELIVERY_ACK back on chat receipts.
     */
    fun syncOnce(autoSendDeliveryAck: Boolean = true): List<NodeEvent> {
        val now = System.currentTimeMillis()
        for (pending in outbox.pollReady(now)) {
            if (transport.sendEnvelope(pending)) {
                outbox.markDelivered(pending.id)
            } else {
                outbox.markFailed(pending.id, now)
            }
        }

        val inbound = transport.fetchInbound(identity.recipientHash)
        val emitted = ArrayList<NodeEvent>()
        for (env in inbound) {
            if (!deduplicator.markAndCheck(env.id, 0, now)) {
                transport.deleteFromRelay(env.id)
                continue
            }
            try {
                val opened = ProtocolCodec.openEnvelope(identity, env)
                val p = opened.payload
                val event: NodeEvent? = when (p.kind) {
                    MessageKind.DIRECT_CHAT -> {
                        if (autoSendDeliveryAck) {
                            sendControl(MessageKind.DELIVERY_ACK, opened.sender, opened.messageId)
                        }
                        NodeEvent.DirectMessageReceived(
                            opened.messageId, opened.sender, p.senderAlias, p.senderHandle,
                            p.body, opened.timestampMs, opened.burnDurationMs
                        )
                    }
                    MessageKind.GROUP_CHAT -> {
                        if (autoSendDeliveryAck) {
                            sendControl(MessageKind.DELIVERY_ACK, opened.sender, opened.messageId, p.groupId)
                        }
                        NodeEvent.GroupMessageReceived(
                            opened.messageId, opened.sender, p.senderAlias, p.groupId,
                            p.groupName, p.groupAdminBurnLimitMs, p.body, opened.timestampMs, opened.burnDurationMs
                        )
                    }
                    MessageKind.DELIVERY_ACK -> NodeEvent.DeliveryAckReceived(p.targetMessageId, opened.sender)
                    MessageKind.READ_ACK -> NodeEvent.ReadAckReceived(p.targetMessageId, opened.sender)
                    MessageKind.BURN_NOTIFY -> NodeEvent.BurnNoticeReceived(p.targetMessageId, opened.sender)
                    MessageKind.SCREENSHOT_ALERT -> NodeEvent.ScreenshotAlertReceived(p.groupId, p.body, opened.sender)
                    MessageKind.REACTION -> NodeEvent.ReactionReceived(p.targetMessageId, p.body, opened.sender)
                    MessageKind.PRESENCE_PING -> {
                        sendControl(MessageKind.PRESENCE_PONG, opened.sender, p.targetMessageId, "", p.body)
                        NodeEvent.PresencePingReceived(p.targetMessageId, opened.sender, opened.timestampMs)
                    }
                    MessageKind.PRESENCE_PONG -> {
                        val sentAt = p.body.toLongOrNull() ?: opened.timestampMs
                        val rtt = (System.currentTimeMillis() - sentAt).coerceAtLeast(1L)
                        NodeEvent.PresencePongReceived(p.targetMessageId, opened.sender, rtt, System.currentTimeMillis())
                    }
                    MessageKind.FILE_OFFER -> {
                        if (autoSendDeliveryAck) {
                            sendControl(MessageKind.DELIVERY_ACK, opened.sender, p.targetMessageId)
                        }
                        NodeEvent.FileOfferReceived(
                            p.targetMessageId.ifEmpty { opened.messageId },
                            opened.sender,
                            p.senderAlias,
                            p.senderHandle,
                            p.body,
                            opened.timestampMs,
                            opened.burnDurationMs
                        )
                    }
                    MessageKind.HANDSHAKE_HELLO -> null
                }
                transport.deleteFromRelay(env.id)
                if (event != null) {
                    emitted.add(event)
                    _events.tryEmit(event)
                }
            } catch (_: SecurityException) {
                // Reject tampered or misaddressed envelope without acking
            }
        }
        return emitted
    }

    fun pendingOutboxCount(): Int = outbox.size()

    private fun dispatchWithOutbox(envelope: SealedEnvelope, nowMs: Long, burnDurationMs: Long): Boolean {
        return if (transport.sendEnvelope(envelope)) {
            true
        } else {
            outbox.enqueue(envelope, nowMs, burnDurationMs)
            false
        }
    }
}
