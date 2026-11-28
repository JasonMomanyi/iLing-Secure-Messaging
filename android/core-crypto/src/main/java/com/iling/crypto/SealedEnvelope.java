package com.iling.crypto;

/**
 * Encrypted blind-drop wire envelope compatible with iLing D1 schema (id, recipient_hash, encrypted_blob, iv, session_key, sender_fp, ttl).
 */
public final class SealedEnvelope {
    private final String id;
    private final String recipientHash;
    private final String encryptedBlobBase64;
    private final String ivBase64;
    private final String ephemeralKeyHeader;
    private final String senderHint;
    private final long ttlSeconds;

    public SealedEnvelope(
            String id,
            String recipientHash,
            String encryptedBlobBase64,
            String ivBase64,
            String ephemeralKeyHeader,
            String senderHint,
            long ttlSeconds
    ) {
        this.id = id;
        this.recipientHash = recipientHash;
        this.encryptedBlobBase64 = encryptedBlobBase64;
        this.ivBase64 = ivBase64;
        this.ephemeralKeyHeader = ephemeralKeyHeader;
        this.senderHint = senderHint;
        this.ttlSeconds = ttlSeconds;
    }

    public String getId() { return id; }
    public String getRecipientHash() { return recipientHash; }
    public String getEncryptedBlobBase64() { return encryptedBlobBase64; }
    public String getIvBase64() { return ivBase64; }
    public String getEphemeralKeyHeader() { return ephemeralKeyHeader; }
    public String getSenderHint() { return senderHint; }
    public long getTtlSeconds() { return ttlSeconds; }
}
