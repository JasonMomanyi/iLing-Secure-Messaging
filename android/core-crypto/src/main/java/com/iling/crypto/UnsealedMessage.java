package com.iling.crypto;

import java.util.Arrays;

/**
 * Verified plaintext message unsealed from a {@link SealedEnvelope}.
 */
public final class UnsealedMessage {
    private final String id;
    private final PeerIdentity sender;
    private final long timestampMs;
    private final long burnDurationMs;
    private final byte[] payload;

    public UnsealedMessage(
            String id,
            PeerIdentity sender,
            long timestampMs,
            long burnDurationMs,
            byte[] payload
    ) {
        this.id = id;
        this.sender = sender;
        this.timestampMs = timestampMs;
        this.burnDurationMs = burnDurationMs;
        this.payload = Arrays.copyOf(payload, payload.length);
    }

    public String getId() { return id; }
    public PeerIdentity getSender() { return sender; }
    public long getTimestampMs() { return timestampMs; }
    public long getBurnDurationMs() { return burnDurationMs; }
    public byte[] getPayload() { return Arrays.copyOf(payload, payload.length); }
}
