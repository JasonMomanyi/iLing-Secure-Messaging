package com.iling.protocol;

import com.iling.crypto.EnvelopeCipher;
import com.iling.crypto.IdentityKeyPair;
import com.iling.crypto.PeerIdentity;
import com.iling.crypto.SealedEnvelope;
import com.iling.crypto.UnsealedMessage;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * High-level protocol facade combining E2EE sealing, group fan-out, ACKs, and compact mesh framing.
 */
public final class ProtocolCodec {
    private static final byte MESH_MAGIC_0 = 'I';
    private static final byte MESH_MAGIC_1 = 'L';
    private static final byte MESH_VERSION = 0x02;

    private ProtocolCodec() {}

    public static final class OpenedPacket {
        private final String messageId;
        private final PeerIdentity sender;
        private final long timestampMs;
        private final long burnDurationMs;
        private final ProtocolPayload payload;

        public OpenedPacket(
                String messageId,
                PeerIdentity sender,
                long timestampMs,
                long burnDurationMs,
                ProtocolPayload payload
        ) {
            this.messageId = messageId;
            this.sender = sender;
            this.timestampMs = timestampMs;
            this.burnDurationMs = burnDurationMs;
            this.payload = payload;
        }

        public String getMessageId() { return messageId; }
        public PeerIdentity getSender() { return sender; }
        public long getTimestampMs() { return timestampMs; }
        public long getBurnDurationMs() { return burnDurationMs; }
        public ProtocolPayload getPayload() { return payload; }
    }

    public static final class MeshFrame {
        private final int hopCount;
        private final SealedEnvelope envelope;

        public MeshFrame(int hopCount, SealedEnvelope envelope) {
            this.hopCount = hopCount;
            this.envelope = envelope;
        }

        public int getHopCount() { return hopCount; }
        public SealedEnvelope getEnvelope() { return envelope; }
    }

    public static SealedEnvelope sealDirectMessage(
            String messageId,
            IdentityKeyPair sender,
            PeerIdentity recipient,
            String senderAlias,
            String senderHandle,
            String text,
            long timestampMs,
            long burnDurationMs
    ) {
        ProtocolPayload payload = new ProtocolPayload(
                MessageKind.DIRECT_CHAT,
                "",
                senderAlias,
                senderHandle,
                "",
                "",
                0L,
                text
        );
        return EnvelopeCipher.seal(messageId, sender, recipient, payload.encode(), timestampMs, burnDurationMs);
    }

    /**
     * Encrypts a group message individually per member while strictly enforcing {@code adminBurnLimitMs}.
     */
    public static List<SealedEnvelope> sealGroupFanOut(
            IdentityKeyPair sender,
            List<PeerIdentity> members,
            String groupId,
            String groupName,
            long adminBurnLimitMs,
            String senderAlias,
            String senderHandle,
            String text,
            long timestampMs,
            long burnDurationMs
    ) {
        if (!GroupPolicyValidator.isCompliant(adminBurnLimitMs, burnDurationMs)) {
            throw new IllegalArgumentException(
                    "Protocol Mismatch: burnDurationMs (" + burnDurationMs + ") exceeds adminBurnLimit (" + adminBurnLimitMs + ")"
            );
        }
        ProtocolPayload payload = new ProtocolPayload(
                MessageKind.GROUP_CHAT,
                "",
                senderAlias,
                senderHandle,
                groupId,
                groupName,
                adminBurnLimitMs,
                text
        );
        byte[] encoded = payload.encode();
        List<SealedEnvelope> out = new ArrayList<>(members.size());
        for (PeerIdentity member : members) {
            String perRecipientId = UUID.randomUUID().toString();
            out.add(EnvelopeCipher.seal(perRecipientId, sender, member, encoded, timestampMs, burnDurationMs));
        }
        return out;
    }

    public static SealedEnvelope sealControlPacket(
            MessageKind kind,
            String targetMessageId,
            IdentityKeyPair sender,
            PeerIdentity recipient,
            String senderAlias,
            String senderHandle,
            String groupId,
            String detail,
            long timestampMs,
            long burnDurationMs
    ) {
        ProtocolPayload payload = new ProtocolPayload(
                kind,
                targetMessageId,
                senderAlias,
                senderHandle,
                groupId,
                "",
                0L,
                detail
        );
        return EnvelopeCipher.seal(
                UUID.randomUUID().toString(),
                sender,
                recipient,
                payload.encode(),
                timestampMs,
                burnDurationMs
        );
    }

    public static OpenedPacket openEnvelope(IdentityKeyPair recipient, SealedEnvelope envelope) {
        UnsealedMessage unsealed = EnvelopeCipher.unseal(recipient, envelope);
        ProtocolPayload payload = ProtocolPayload.decode(unsealed.getPayload());
        return new OpenedPacket(
                unsealed.getId(),
                unsealed.getSender(),
                unsealed.getTimestampMs(),
                unsealed.getBurnDurationMs(),
                payload
        );
    }

    /**
     * Compact binary frame for LAN sockets, BLE GATT mesh, and Audio FSK modem.
     */
    public static byte[] encodeMeshFrame(int hopCount, SealedEnvelope env) {
        byte[] idB = env.getId().getBytes(StandardCharsets.UTF_8);
        byte[] rhB = env.getRecipientHash().getBytes(StandardCharsets.UTF_8);
        byte[] blobB = env.getEncryptedBlobBase64().getBytes(StandardCharsets.US_ASCII);
        byte[] ivB = env.getIvBase64().getBytes(StandardCharsets.US_ASCII);
        byte[] hdrB = env.getEphemeralKeyHeader().getBytes(StandardCharsets.US_ASCII);

        int cap = 4 + 8 + 4 * 5 + idB.length + rhB.length + blobB.length + ivB.length + hdrB.length;
        ByteBuffer buf = ByteBuffer.allocate(cap);
        buf.put(MESH_MAGIC_0);
        buf.put(MESH_MAGIC_1);
        buf.put(MESH_VERSION);
        buf.put((byte) (hopCount & 0xFF));
        buf.putLong(env.getTtlSeconds());
        putChunk(buf, idB);
        putChunk(buf, rhB);
        putChunk(buf, blobB);
        putChunk(buf, ivB);
        putChunk(buf, hdrB);
        return buf.array();
    }

    public static MeshFrame decodeMeshFrame(byte[] frameBytes) {
        if (frameBytes == null || frameBytes.length < 12) {
            throw new IllegalArgumentException("Frame too short");
        }
        ByteBuffer buf = ByteBuffer.wrap(frameBytes);
        if (buf.get() != MESH_MAGIC_0 || buf.get() != MESH_MAGIC_1 || buf.get() != MESH_VERSION) {
            throw new IllegalArgumentException("Invalid iLing mesh frame header");
        }
        int hopCount = buf.get() & 0xFF;
        long ttlSeconds = buf.getLong();
        String id = new String(getChunk(buf), StandardCharsets.UTF_8);
        String rh = new String(getChunk(buf), StandardCharsets.UTF_8);
        String blob = new String(getChunk(buf), StandardCharsets.US_ASCII);
        String iv = new String(getChunk(buf), StandardCharsets.US_ASCII);
        String hdr = new String(getChunk(buf), StandardCharsets.US_ASCII);

        SealedEnvelope env = new SealedEnvelope(
                id, rh, blob, iv, hdr, EnvelopeCipher.SEALED_SENDER_HINT, ttlSeconds
        );
        return new MeshFrame(hopCount, env);
    }

    private static void putChunk(ByteBuffer buf, byte[] data) {
        buf.putInt(data.length);
        buf.put(data);
    }

    private static byte[] getChunk(ByteBuffer buf) {
        if (buf.remaining() < 4) throw new IllegalArgumentException("Truncated mesh frame");
        int len = buf.getInt();
        if (len < 0 || len > buf.remaining()) throw new IllegalArgumentException("Invalid chunk len: " + len);
        byte[] out = new byte[len];
        buf.get(out);
        return out;
    }
}
