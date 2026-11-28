package com.iling.crypto;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import org.bouncycastle.crypto.InvalidCipherTextException;
import org.bouncycastle.crypto.digests.SHA256Digest;
import org.bouncycastle.crypto.engines.AESEngine;
import org.bouncycastle.crypto.generators.HKDFBytesGenerator;
import org.bouncycastle.crypto.modes.GCMBlockCipher;
import org.bouncycastle.crypto.params.AEADParameters;
import org.bouncycastle.crypto.params.Ed25519PrivateKeyParameters;
import org.bouncycastle.crypto.params.Ed25519PublicKeyParameters;
import org.bouncycastle.crypto.params.HKDFParameters;
import org.bouncycastle.crypto.params.KeyParameter;
import org.bouncycastle.crypto.params.X25519PrivateKeyParameters;
import org.bouncycastle.crypto.params.X25519PublicKeyParameters;
import org.bouncycastle.crypto.signers.Ed25519Signer;

/**
 * Implements iLing v2 E2EE Sealed-Sender cryptography:
 * Ephemeral X25519 ECDH + HKDF-SHA256 + AES-256-GCM AEAD + inner Ed25519 signature.
 * No symmetric keys are ever transmitted over the network; sender identity stays encrypted inside the envelope.
 */
public final class EnvelopeCipher {
    public static final String HEADER_PREFIX = "v2:";
    public static final String SEALED_SENDER_HINT = "SEALED";
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;
    private static final int SIG_BYTES = 64;
    private static final byte[] HKDF_INFO = "iLing-E2EE-v2".getBytes(StandardCharsets.UTF_8);

    private EnvelopeCipher() {}

    public static SealedEnvelope seal(
            String messageId,
            IdentityKeyPair sender,
            PeerIdentity recipient,
            byte[] payload,
            long timestampMs,
            long burnDurationMs
    ) {
        if (messageId == null || messageId.isBlank()) {
            throw new IllegalArgumentException("messageId must not be blank");
        }
        if (payload == null) {
            throw new IllegalArgumentException("payload must not be null");
        }
        if (burnDurationMs <= 0) {
            throw new IllegalArgumentException("burnDurationMs must be positive");
        }

        SecureRandom rng = new SecureRandom();
        X25519PrivateKeyParameters ephPriv = new X25519PrivateKeyParameters(rng);
        byte[] ephPub = ephPriv.generatePublicKey().getEncoded();
        byte[] sharedSecret = new byte[32];
        byte[] aesKey = null;
        byte[] innerFrame = null;

        try {
            X25519PublicKeyParameters recipientPub = new X25519PublicKeyParameters(recipient.getX25519Public(), 0);
            ephPriv.generateSecret(recipientPub, sharedSecret, 0);
            if (CryptoBytes.isAllZeros(sharedSecret)) {
                throw new SecurityException("X25519 ECDH produced weak all-zero secret");
            }

            byte[] salt = CryptoBytes.concat(ephPub, recipient.getX25519Public());
            aesKey = deriveAesKey(sharedSecret, salt);

            String recipientHash = recipient.getRecipientHash();
            long ttlSeconds = Math.max(1L, (burnDurationMs + 999L) / 1000L);
            byte[] aad = buildAad(messageId, recipientHash, ephPub, ttlSeconds);
            byte[] iv = CryptoBytes.randomBytes(IV_BYTES);

            byte[] senderEdPub = sender.getEd25519PublicUnsafe();
            byte[] senderXPub = sender.getX25519PublicUnsafe();

            // Sign canonical metadata + payload with sender's Ed25519 identity key
            byte[] signInput = buildSignatureInput(aad, senderEdPub, senderXPub, timestampMs, burnDurationMs, payload);
            byte[] signature = signEd25519(sender.getEd25519PrivateUnsafe(), signInput);

            // Inner frame: [version=2][senderEdPub:32][senderXPub:32][timestampMs:8][burnDurationMs:8][payloadLen:4][payload][signature:64]
            innerFrame = ByteBuffer.allocate(1 + 32 + 32 + 8 + 8 + 4 + payload.length + SIG_BYTES)
                    .put((byte) 0x02)
                    .put(senderEdPub)
                    .put(senderXPub)
                    .putLong(timestampMs)
                    .putLong(burnDurationMs)
                    .putInt(payload.length)
                    .put(payload)
                    .put(signature)
                    .array();

            byte[] ciphertext = aesGcmEncrypt(aesKey, iv, aad, innerFrame);

            return new SealedEnvelope(
                    messageId,
                    recipientHash,
                    CryptoBytes.toBase64(ciphertext),
                    CryptoBytes.toBase64(iv),
                    HEADER_PREFIX + CryptoBytes.toBase64(ephPub),
                    SEALED_SENDER_HINT,
                    ttlSeconds
            );
        } finally {
            CryptoBytes.zeroize(sharedSecret);
            CryptoBytes.zeroize(aesKey);
            CryptoBytes.zeroize(innerFrame);
        }
    }

    public static UnsealedMessage unseal(IdentityKeyPair recipient, SealedEnvelope envelope) {
        if (envelope == null) {
            throw new IllegalArgumentException("Envelope must not be null");
        }
        String header = envelope.getEphemeralKeyHeader();
        if (header == null || !header.startsWith(HEADER_PREFIX)) {
            throw new SecurityException("Unsupported or legacy unauthenticated envelope header");
        }

        byte[] ephPub = CryptoBytes.fromBase64(header.substring(HEADER_PREFIX.length()));
        if (ephPub.length != 32 || CryptoBytes.isAllZeros(ephPub)) {
            throw new SecurityException("Invalid ephemeral X25519 public key");
        }

        String expectedRecipientHash = recipient.getRecipientHash();
        if (!expectedRecipientHash.equalsIgnoreCase(envelope.getRecipientHash())) {
            throw new SecurityException("Envelope recipient_hash mismatch");
        }

        byte[] sharedSecret = new byte[32];
        byte[] aesKey = null;
        byte[] plaintext = null;

        try {
            X25519PrivateKeyParameters myXPriv = new X25519PrivateKeyParameters(recipient.getX25519PrivateUnsafe(), 0);
            X25519PublicKeyParameters ephPubKey = new X25519PublicKeyParameters(ephPub, 0);
            myXPriv.generateSecret(ephPubKey, sharedSecret, 0);
            if (CryptoBytes.isAllZeros(sharedSecret)) {
                throw new SecurityException("X25519 ECDH produced weak all-zero secret");
            }

            byte[] salt = CryptoBytes.concat(ephPub, recipient.getX25519PublicUnsafe());
            aesKey = deriveAesKey(sharedSecret, salt);

            byte[] aad = buildAad(envelope.getId(), expectedRecipientHash, ephPub, envelope.getTtlSeconds());
            byte[] iv = CryptoBytes.fromBase64(envelope.getIvBase64());
            byte[] ciphertext = CryptoBytes.fromBase64(envelope.getEncryptedBlobBase64());
            if (iv.length != IV_BYTES) {
                throw new SecurityException("Invalid AES-GCM IV length");
            }

            plaintext = aesGcmDecrypt(aesKey, iv, aad, ciphertext);
            if (plaintext.length < 1 + 32 + 32 + 8 + 8 + 4 + SIG_BYTES || plaintext[0] != 0x02) {
                throw new SecurityException("Malformed inner frame");
            }

            ByteBuffer buf = ByteBuffer.wrap(plaintext);
            buf.get(); // version
            byte[] senderEdPub = new byte[32];
            byte[] senderXPub = new byte[32];
            buf.get(senderEdPub);
            buf.get(senderXPub);
            long timestampMs = buf.getLong();
            long burnDurationMs = buf.getLong();
            int payloadLen = buf.getInt();
            if (payloadLen < 0 || payloadLen > buf.remaining() - SIG_BYTES) {
                throw new SecurityException("Corrupted inner payload length");
            }
            byte[] payload = new byte[payloadLen];
            buf.get(payload);
            byte[] signature = new byte[SIG_BYTES];
            buf.get(signature);
            if (buf.hasRemaining()) {
                throw new SecurityException("Unexpected trailing bytes in inner frame");
            }

            byte[] signInput = buildSignatureInput(aad, senderEdPub, senderXPub, timestampMs, burnDurationMs, payload);
            if (!verifyEd25519(senderEdPub, signInput, signature)) {
                throw new SecurityException("Invalid Ed25519 sender signature");
            }

            PeerIdentity sender = new PeerIdentity(senderXPub, senderEdPub);
            return new UnsealedMessage(envelope.getId(), sender, timestampMs, burnDurationMs, payload);
        } finally {
            CryptoBytes.zeroize(sharedSecret);
            CryptoBytes.zeroize(aesKey);
            CryptoBytes.zeroize(plaintext);
        }
    }

    private static byte[] deriveAesKey(byte[] sharedSecret, byte[] salt) {
        HKDFBytesGenerator hkdf = new HKDFBytesGenerator(new SHA256Digest());
        hkdf.init(new HKDFParameters(sharedSecret, salt, HKDF_INFO));
        byte[] key = new byte[32];
        hkdf.generateBytes(key, 0, key.length);
        return key;
    }

    private static byte[] buildAad(String id, String recipientHash, byte[] ephPub, long ttlSeconds) {
        byte[] idBytes = id.getBytes(StandardCharsets.UTF_8);
        byte[] hashBytes = recipientHash.toLowerCase(java.util.Locale.US).getBytes(StandardCharsets.UTF_8);
        return ByteBuffer.allocate(8 + 4 + idBytes.length + 4 + hashBytes.length + ephPub.length + 8)
                .put("iLing-v2".getBytes(StandardCharsets.US_ASCII))
                .putInt(idBytes.length)
                .put(idBytes)
                .putInt(hashBytes.length)
                .put(hashBytes)
                .put(ephPub)
                .putLong(ttlSeconds)
                .array();
    }

    private static byte[] buildSignatureInput(
            byte[] aad,
            byte[] senderEdPub,
            byte[] senderXPub,
            long timestampMs,
            long burnDurationMs,
            byte[] payload
    ) {
        return ByteBuffer.allocate(4 + aad.length + 32 + 32 + 8 + 8 + 4 + payload.length)
                .putInt(aad.length)
                .put(aad)
                .put(senderEdPub)
                .put(senderXPub)
                .putLong(timestampMs)
                .putLong(burnDurationMs)
                .putInt(payload.length)
                .put(payload)
                .array();
    }

    private static byte[] signEd25519(byte[] privateKeyBytes, byte[] message) {
        Ed25519PrivateKeyParameters priv = new Ed25519PrivateKeyParameters(privateKeyBytes, 0);
        Ed25519Signer signer = new Ed25519Signer();
        signer.init(true, priv);
        signer.update(message, 0, message.length);
        return signer.generateSignature();
    }

    private static boolean verifyEd25519(byte[] publicKeyBytes, byte[] message, byte[] signature) {
        Ed25519PublicKeyParameters pub = new Ed25519PublicKeyParameters(publicKeyBytes, 0);
        Ed25519Signer verifier = new Ed25519Signer();
        verifier.init(false, pub);
        verifier.update(message, 0, message.length);
        return verifier.verifySignature(signature);
    }

    static byte[] aesGcmEncrypt(byte[] key, byte[] iv, byte[] aad, byte[] plaintext) {
        GCMBlockCipher cipher = new GCMBlockCipher(AESEngine.newInstance());
        AEADParameters params = new AEADParameters(new KeyParameter(key), TAG_BITS, iv, aad);
        cipher.init(true, params);
        byte[] out = new byte[cipher.getOutputSize(plaintext.length)];
        int len = cipher.processBytes(plaintext, 0, plaintext.length, out, 0);
        try {
            len += cipher.doFinal(out, len);
        } catch (InvalidCipherTextException e) {
            throw new IllegalStateException("AES-GCM encryption failed", e);
        }
        return Arrays.copyOf(out, len);
    }

    static byte[] aesGcmDecrypt(byte[] key, byte[] iv, byte[] aad, byte[] ciphertext) {
        GCMBlockCipher cipher = new GCMBlockCipher(AESEngine.newInstance());
        AEADParameters params = new AEADParameters(new KeyParameter(key), TAG_BITS, iv, aad);
        cipher.init(false, params);
        byte[] out = new byte[cipher.getOutputSize(ciphertext.length)];
        int len = cipher.processBytes(ciphertext, 0, ciphertext.length, out, 0);
        try {
            len += cipher.doFinal(out, len);
        } catch (InvalidCipherTextException e) {
            throw new SecurityException("AES-GCM authentication failed", e);
        }
        return Arrays.copyOf(out, len);
    }
}
