package com.iling.protocol;

import com.iling.crypto.IdentityKeyPair;
import com.iling.crypto.SealedEnvelope;
import org.junit.jupiter.api.Test;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ProtocolCodecTest {

    @Test
    void pairingUriRoundTrip() {
        IdentityKeyPair alice = IdentityKeyPair.generate();
        String uri = PairingUriCodec.encode("Alice Chen", "@alice", alice.toPeerIdentity(), "http://192.168.1.10:8787");
        PairingUriCodec.PairingBundle parsed = PairingUriCodec.parse(uri);

        assertEquals("Alice Chen", parsed.getAlias());
        assertEquals("@alice", parsed.getHandle());
        assertEquals(alice.toPeerIdentity(), parsed.getPeerIdentity());
        assertEquals("http://192.168.1.10:8787", parsed.getEndpointHint());

        String webInvite = PairingUriCodec.encodeShareUrl(
                "https://iling-secure-v1.pages.dev",
                "Alice Chen",
                "@alice",
                alice.toPeerIdentity(),
                "https://iling-secure-v1.pages.dev"
        );
        PairingUriCodec.PairingBundle parsedWeb = PairingUriCodec.parse(webInvite);
        assertEquals("Alice Chen", parsedWeb.getAlias());
        assertEquals(alice.toPeerIdentity(), parsedWeb.getPeerIdentity());
    }

    @Test
    void groupFanOutAndBurnCompliance() {
        IdentityKeyPair alice = IdentityKeyPair.generate();
        IdentityKeyPair bob = IdentityKeyPair.generate();
        IdentityKeyPair carol = IdentityKeyPair.generate();

        // Exceeds adminBurnLimit (60s < 120s)
        assertThrows(IllegalArgumentException.class, () ->
                ProtocolCodec.sealGroupFanOut(
                        alice,
                        List.of(bob.toPeerIdentity(), carol.toPeerIdentity()),
                        "grp-ops",
                        "Ops Center",
                        60_000L,
                        "Alice",
                        "@alice",
                        "Unauthorized long burn",
                        1000L,
                        120_000L
                ));

        // Compliant message fan-out
        List<SealedEnvelope> fanOut = ProtocolCodec.sealGroupFanOut(
                alice,
                List.of(bob.toPeerIdentity(), carol.toPeerIdentity()),
                "grp-ops",
                "Ops Center",
                60_000L,
                "Alice",
                "@alice",
                "Deploy at dawn",
                1000L,
                45_000L
        );
        assertEquals(2, fanOut.size());

        ProtocolCodec.OpenedPacket bobOpened = ProtocolCodec.openEnvelope(bob, fanOut.get(0));
        ProtocolCodec.OpenedPacket carolOpened = ProtocolCodec.openEnvelope(carol, fanOut.get(1));
        assertEquals(MessageKind.GROUP_CHAT, bobOpened.getPayload().getKind());
        assertEquals("Ops Center", bobOpened.getPayload().getGroupName());
        assertEquals("Deploy at dawn", carolOpened.getPayload().getBody());
    }

    @Test
    void meshFrameDeduplicationAndOutboxBackoff() {
        IdentityKeyPair alice = IdentityKeyPair.generate();
        IdentityKeyPair bob = IdentityKeyPair.generate();

        SealedEnvelope env = ProtocolCodec.sealDirectMessage(
                "pkt-1", alice, bob.toPeerIdentity(), "Alice", "@alice", "Over mesh", 5000L, 30_000L
        );
        byte[] wire = ProtocolCodec.encodeMeshFrame(2, env);
        ProtocolCodec.MeshFrame decoded = ProtocolCodec.decodeMeshFrame(wire);
        assertEquals(2, decoded.getHopCount());

        ProtocolCodec.OpenedPacket opened = ProtocolCodec.openEnvelope(bob, decoded.getEnvelope());
        assertEquals("Over mesh", opened.getPayload().getBody());

        PacketDeduplicator dedup = new PacketDeduplicator(100, 5);
        assertTrue(dedup.markAndCheck("pkt-1", 2, 5000L));
        assertFalse(dedup.markAndCheck("pkt-1", 3, 5100L));
        assertFalse(dedup.markAndCheck("pkt-too-far", 6, 5100L));

        OutboxQueue outbox = new OutboxQueue(1000L, 16_000L);
        outbox.enqueue(env, 5000L, 10_000L);
        assertEquals(1, outbox.pollReady(5000L).size());
        outbox.markFailed("pkt-1", 5000L);
        assertEquals(0, outbox.pollReady(5500L).size());
        assertEquals(1, outbox.pollReady(6000L).size());
        assertEquals(1, outbox.pruneExpired(16_000L));
        assertEquals(0, outbox.size());
    }

    @Test
    void richMessageAndReactionRoundTrip() {
        String encoded = RichMessageCodec.encode("Meet at 8 ||behind gate||", "msg-99", "Bob", "Where?", true, 256);
        assertTrue(encoded.startsWith("::tg1::"));
        RichMessageCodec.DecodedBody decoded = RichMessageCodec.decode(encoded);
        assertEquals("Meet at 8 ||behind gate||", decoded.getText());
        assertEquals("msg-99", decoded.getReplyToId());
        assertEquals("Bob", decoded.getReplyToAlias());
        assertEquals("Where?", decoded.getReplyToSnippet());
        assertTrue(decoded.isSilent());

        IdentityKeyPair alice = IdentityKeyPair.generate();
        IdentityKeyPair bob = IdentityKeyPair.generate();
        SealedEnvelope reactEnv = ProtocolCodec.sealControlPacket(
                MessageKind.REACTION, "msg-99", alice, bob.toPeerIdentity(), "Alice", "@alice", "", "❤️", 2000L, 120_000L
        );
        ProtocolCodec.OpenedPacket opened = ProtocolCodec.openEnvelope(bob, reactEnv);
        assertEquals(MessageKind.REACTION, opened.getPayload().getKind());
        assertEquals("❤️", opened.getPayload().getBody());
    }

    @Test
    void fileTransferCodecAndIntegrityValidation() {
        byte[] sample = "confidential-blueprint-pdf-bytes".getBytes();
        String wire = FileTransferCodec.encode("../evil\\secret:doc?.pdf", "application/pdf", true, sample);
        assertTrue(FileTransferCodec.isFilePayload(wire));

        FileTransferCodec.FilePayload decoded = FileTransferCodec.decode(wire);
        assertEquals(".._evil_secret_doc_.pdf", decoded.getFileName());
        assertEquals("application/pdf", decoded.getMimeType());
        assertTrue(decoded.isViewOnce());
        assertEquals(sample.length, decoded.getSizeBytes());
        assertArrayEquals(sample, decoded.getBytes());

        String corrupted = wire.substring(0, wire.length() - 2) + "AA";
        assertThrows(IllegalArgumentException.class, () -> FileTransferCodec.decode(corrupted));
    }
}
