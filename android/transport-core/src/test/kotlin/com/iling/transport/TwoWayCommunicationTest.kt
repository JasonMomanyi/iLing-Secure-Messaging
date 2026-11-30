package com.iling.transport

import com.iling.crypto.IdentityKeyPair
import com.iling.protocol.FileTransferCodec
import com.iling.protocol.MessageKind
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Test
import java.nio.charset.StandardCharsets

class TwoWayCommunicationTest {

    @Test
    fun verifiedTwoWayCommunicationOverBlindDropHttpRelay() {
        LocalBlindDropRelay().use { relay ->
            val port = relay.start(0)
            val baseUrl = "http://127.0.0.1:$port"

            val aliceId = IdentityKeyPair.generate()
            val bobId = IdentityKeyPair.generate()

            val alice = TwoWayMessengerNode(aliceId, "Alice", "@alice", BlindDropRelayTransport(baseUrl))
            val bob = TwoWayMessengerNode(bobId, "Bob", "@bob", BlindDropRelayTransport(baseUrl))
            alice.start()
            bob.start()

            // 1. Alice sends E2EE message to Bob
            assertTrue(alice.sendDirectText(bobId.toPeerIdentity(), "Hello Bob over Blind-Drop!", 60_000L, "msg-ab-1"))
            assertEquals(1, relay.storedCount)

            // 2. Bob polls -> receives message, deletes from relay, auto-sends DELIVERY_ACK to Alice
            val bobEvents = bob.syncOnce(autoSendDeliveryAck = true)
            assertEquals(1, bobEvents.size)
            val received = bobEvents[0] as TwoWayMessengerNode.NodeEvent.DirectMessageReceived
            assertEquals("msg-ab-1", received.messageId)
            assertEquals("Hello Bob over Blind-Drop!", received.text)
            assertEquals(aliceId.toPeerIdentity(), received.sender)

            // 3. Alice polls -> receives Bob's DELIVERY_ACK
            val aliceAckEvents = alice.syncOnce()
            assertEquals(1, aliceAckEvents.size)
            val ack = aliceAckEvents[0] as TwoWayMessengerNode.NodeEvent.DeliveryAckReceived
            assertEquals("msg-ab-1", ack.targetMessageId)
            assertEquals(bobId.toPeerIdentity(), ack.from)

            // 4. Bob replies back to Alice + Alice sends READ_ACK and BURN_NOTIFY
            assertTrue(bob.sendDirectText(aliceId.toPeerIdentity(), "Copy Alice, loud and clear!", 45_000L, "msg-ba-1"))
            val aliceReplyEvents = alice.syncOnce(autoSendDeliveryAck = true)
            assertEquals(1, aliceReplyEvents.size)
            val reply = aliceReplyEvents[0] as TwoWayMessengerNode.NodeEvent.DirectMessageReceived
            assertEquals("Copy Alice, loud and clear!", reply.text)

            assertTrue(alice.sendControl(MessageKind.BURN_NOTIFY, bobId.toPeerIdentity(), "msg-ab-1"))
            val bobControlEvents = bob.syncOnce()
            assertTrue(bobControlEvents.any { it is TwoWayMessengerNode.NodeEvent.DeliveryAckReceived })
            assertTrue(bobControlEvents.any { it is TwoWayMessengerNode.NodeEvent.BurnNoticeReceived })

            // Blind-drop relay retains zero delivered messages
            assertEquals(0, relay.storedCount)
            alice.stop()
            bob.stop()
        }
    }

    @Test
    fun verifiedTwoWayCommunicationOverDirectLanSockets() {
        val aliceId = IdentityKeyPair.generate()
        val bobId = IdentityKeyPair.generate()

        val aliceLan = LanSocketTransport(0)
        val bobLan = LanSocketTransport(0)
        val alice = TwoWayMessengerNode(aliceId, "Alice", "@alice", aliceLan)
        val bob = TwoWayMessengerNode(bobId, "Bob", "@bob", bobLan)

        alice.start()
        bob.start()

        aliceLan.registerPeerEndpoint(bobId.recipientHash, "127.0.0.1", bobLan.listeningPort)
        bobLan.registerPeerEndpoint(aliceId.recipientHash, "127.0.0.1", aliceLan.listeningPort)

        assertTrue(alice.sendDirectText(bobId.toPeerIdentity(), "Direct P2P over LAN!", 30_000L, "lan-1"))

        val bobEvents = waitUntilEvents(bob)
        assertEquals(1, bobEvents.size)
        val msg = bobEvents[0] as TwoWayMessengerNode.NodeEvent.DirectMessageReceived
        assertEquals("Direct P2P over LAN!", msg.text)

        // Delivery ACK traveled back over direct TCP socket to Alice!
        val aliceEvents = waitUntilEvents(alice)
        assertEquals(1, aliceEvents.size)
        assertTrue(aliceEvents[0] is TwoWayMessengerNode.NodeEvent.DeliveryAckReceived)

        // Bob sends 2-way reply over direct TCP socket
        assertTrue(bob.sendDirectText(aliceId.toPeerIdentity(), "LAN reply confirmed", 30_000L, "lan-2"))
        val aliceReply = waitUntilEvents(alice)
        val replyMsg = aliceReply[0] as TwoWayMessengerNode.NodeEvent.DirectMessageReceived
        assertEquals("LAN reply confirmed", replyMsg.text)

        alice.stop()
        bob.stop()
    }

    @Test
    fun audioFskModemRoundTrip() {
        val raw = "iLing-FSK-Secure-Payload-v2".toByteArray(StandardCharsets.UTF_8)
        val pcm = AudioFskCodec.modulate(raw)
        val decoded = AudioFskCodec.demodulate(pcm)
        assertArrayEquals(raw, decoded)
    }

    @Test
    fun presencePingPongAndEncryptedBurningFileTransferOverRelay() {
        LocalBlindDropRelay().use { relay ->
            val port = relay.start(0)
            val baseUrl = "http://127.0.0.1:$port"

            val aliceId = IdentityKeyPair.generate()
            val bobId = IdentityKeyPair.generate()
            val alice = TwoWayMessengerNode(aliceId, "Alice", "@alice", BlindDropRelayTransport(baseUrl))
            val bob = TwoWayMessengerNode(bobId, "Bob", "@bob", BlindDropRelayTransport(baseUrl))
            alice.start()
            bob.start()

            // 1. Confirm peer is active and responding via PRESENCE_PING -> PRESENCE_PONG
            assertTrue(alice.sendPresencePing(bobId.toPeerIdentity(), "ping-42"))
            val bobPing = bob.syncOnce()
            assertTrue(bobPing.any { it is TwoWayMessengerNode.NodeEvent.PresencePingReceived })

            val alicePong = alice.syncOnce()
            val pong = alicePong.filterIsInstance<TwoWayMessengerNode.NodeEvent.PresencePongReceived>().firstOrNull()
            assertNotNull(pong)
            assertEquals("ping-42", pong!!.pingId)
            assertTrue(pong.rttMs >= 1L)

            // 2. Send E2EE auto-burning file offer
            val fileBytes = "top-secret-file-payload".toByteArray(StandardCharsets.UTF_8)
            val encodedFile = FileTransferCodec.encode("intel.txt", "text/plain", true, fileBytes)
            assertTrue(alice.sendFileOffer(bobId.toPeerIdentity(), encodedFile, 30_000L, "file-1"))

            val bobFiles = bob.syncOnce(autoSendDeliveryAck = true)
            val offer = bobFiles.filterIsInstance<TwoWayMessengerNode.NodeEvent.FileOfferReceived>().firstOrNull()
            assertNotNull(offer)
            assertEquals("file-1", offer!!.messageId)
            val decoded = FileTransferCodec.decode(offer.encodedFileBody)
            assertEquals("intel.txt", decoded.fileName)
            assertArrayEquals(fileBytes, decoded.bytes)

            val aliceAck = alice.syncOnce()
            assertTrue(aliceAck.any { it is TwoWayMessengerNode.NodeEvent.DeliveryAckReceived && it.targetMessageId == "file-1" })

            // 3. Fire burn immediate delete signal
            assertTrue(alice.sendControl(MessageKind.BURN_NOTIFY, bobId.toPeerIdentity(), "file-1"))
            val bobBurn = bob.syncOnce()
            assertTrue(bobBurn.any { it is TwoWayMessengerNode.NodeEvent.BurnNoticeReceived && it.targetMessageId == "file-1" })

            alice.stop()
            bob.stop()
        }
    }

    @Test
    fun proxyConfigSpecRulesAreConsistent() {
        val direct = ProxyConfigSpec.direct()
        assertFalse(direct.isProxied)
        assertEquals("", direct.toWebViewRule())

        val tor = ProxyConfigSpec.orbotDefault()
        assertTrue(tor.isProxied)
        assertEquals("socks5://127.0.0.1:9050", tor.toWebViewRule())

        val httpProxy = ProxyConfigSpec(ProxyConfigSpec.Mode.CUSTOM_HTTP, "127.0.0.1", 8118)
        assertEquals("http://127.0.0.1:8118", httpProxy.toWebViewRule())
    }

    private fun waitUntilEvents(node: TwoWayMessengerNode): List<TwoWayMessengerNode.NodeEvent> {
        repeat(20) {
            val ev = node.syncOnce()
            if (ev.isNotEmpty()) return ev
            Thread.sleep(25)
        }
        return emptyList()
    }
}
