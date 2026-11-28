package com.iling.crypto;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import org.bouncycastle.crypto.params.Ed25519PrivateKeyParameters;
import org.bouncycastle.crypto.params.Ed25519PublicKeyParameters;
import org.bouncycastle.crypto.params.X25519PrivateKeyParameters;
import org.bouncycastle.crypto.params.X25519PublicKeyParameters;

/**
 * Local device cryptographic identity consisting of X25519 (key agreement) and Ed25519 (signatures).
 */
public final class IdentityKeyPair {
    public static final int KEY_SIZE = 32;
    private static final int SERIALIZED_LEN = 1 + KEY_SIZE * 4;

    private final byte[] x25519Private;
    private final byte[] x25519Public;
    private final byte[] ed25519Private;
    private final byte[] ed25519Public;
    private boolean destroyed;

    private IdentityKeyPair(
            byte[] x25519Private,
            byte[] x25519Public,
            byte[] ed25519Private,
            byte[] ed25519Public
    ) {
        this.x25519Private = Arrays.copyOf(x25519Private, KEY_SIZE);
        this.x25519Public = Arrays.copyOf(x25519Public, KEY_SIZE);
        this.ed25519Private = Arrays.copyOf(ed25519Private, KEY_SIZE);
        this.ed25519Public = Arrays.copyOf(ed25519Public, KEY_SIZE);
    }

    public static IdentityKeyPair generate() {
        SecureRandom rng = new SecureRandom();
        X25519PrivateKeyParameters xPriv = new X25519PrivateKeyParameters(rng);
        X25519PublicKeyParameters xPub = xPriv.generatePublicKey();
        Ed25519PrivateKeyParameters edPriv = new Ed25519PrivateKeyParameters(rng);
        Ed25519PublicKeyParameters edPub = edPriv.generatePublicKey();

        byte[] xPrivBytes = xPriv.getEncoded();
        byte[] edPrivBytes = edPriv.getEncoded();
        try {
            return new IdentityKeyPair(xPrivBytes, xPub.getEncoded(), edPrivBytes, edPub.getEncoded());
        } finally {
            CryptoBytes.zeroize(xPrivBytes);
            CryptoBytes.zeroize(edPrivBytes);
        }
    }

    public static IdentityKeyPair fromPrivateSeeds(byte[] x25519Private, byte[] ed25519Private) {
        if (x25519Private == null || x25519Private.length != KEY_SIZE
                || ed25519Private == null || ed25519Private.length != KEY_SIZE) {
            throw new IllegalArgumentException("Private seeds must be 32 bytes each");
        }
        X25519PrivateKeyParameters xPriv = new X25519PrivateKeyParameters(x25519Private, 0);
        Ed25519PrivateKeyParameters edPriv = new Ed25519PrivateKeyParameters(ed25519Private, 0);
        return new IdentityKeyPair(
                x25519Private,
                xPriv.generatePublicKey().getEncoded(),
                ed25519Private,
                edPriv.generatePublicKey().getEncoded()
        );
    }

    public static IdentityKeyPair deserialize(byte[] raw) {
        if (raw == null || raw.length != SERIALIZED_LEN || raw[0] != 0x02) {
            throw new IllegalArgumentException("Invalid serialized IdentityKeyPair");
        }
        ByteBuffer buf = ByteBuffer.wrap(raw);
        buf.get(); // version byte
        byte[] xPriv = new byte[KEY_SIZE];
        byte[] xPub = new byte[KEY_SIZE];
        byte[] edPriv = new byte[KEY_SIZE];
        byte[] edPub = new byte[KEY_SIZE];
        buf.get(xPriv);
        buf.get(xPub);
        buf.get(edPriv);
        buf.get(edPub);
        try {
            IdentityKeyPair candidate = fromPrivateSeeds(xPriv, edPriv);
            if (!CryptoBytes.constantTimeEquals(candidate.x25519Public, xPub)
                    || !CryptoBytes.constantTimeEquals(candidate.ed25519Public, edPub)) {
                throw new IllegalArgumentException("Corrupted IdentityKeyPair public key mismatch");
            }
            return candidate;
        } finally {
            CryptoBytes.zeroize(xPriv);
            CryptoBytes.zeroize(edPriv);
        }
    }

    public byte[] serialize() {
        ensureAlive();
        ByteBuffer buf = ByteBuffer.allocate(SERIALIZED_LEN);
        buf.put((byte) 0x02);
        buf.put(x25519Private);
        buf.put(x25519Public);
        buf.put(ed25519Private);
        buf.put(ed25519Public);
        return buf.array();
    }

    public PeerIdentity toPeerIdentity() {
        ensureAlive();
        return new PeerIdentity(x25519Public, ed25519Public);
    }

    public String getRecipientHash() {
        ensureAlive();
        return CryptoBytes.sha256Hex(x25519Public);
    }

    public String getFingerprint() {
        return toPeerIdentity().getFingerprint();
    }

    /**
     * Computes a symmetric 60-digit Safety Number (Signal-style) plus 4x4 hex summary.
     * Both Alice and Bob produce the exact same string regardless of caller order.
     */
    public String computeSafetyNumber(PeerIdentity peer) {
        ensureAlive();
        byte[] mine = CryptoBytes.concat(ed25519Public, x25519Public);
        byte[] theirs = CryptoBytes.concat(peer.getEd25519Public(), peer.getX25519Public());
        byte[] ordered;
        if (compareLex(mine, theirs) <= 0) {
            ordered = CryptoBytes.concat("iLing-Safety-v2".getBytes(StandardCharsets.UTF_8), mine, theirs);
        } else {
            ordered = CryptoBytes.concat("iLing-Safety-v2".getBytes(StandardCharsets.UTF_8), theirs, mine);
        }
        byte[] digest = CryptoBytes.sha256(ordered);
        // Stretch deterministically via chained SHA-256 rounds to get 60 decimal digits (12 groups of 5)
        StringBuilder sb = new StringBuilder(71);
        byte[] block = digest;
        for (int i = 0; i < 12; i++) {
            if (i > 0 && i % 4 == 0) {
                sb.append('\n');
            } else if (i > 0) {
                sb.append(' ');
            }
            if (i % 6 == 0 && i > 0) {
                block = CryptoBytes.sha256(block);
            }
            int offset = (i % 6) * 5;
            long val = 0;
            for (int b = 0; b < 5; b++) {
                val = (val << 8) | (block[(offset + b) % block.length] & 0xFFL);
            }
            long fiveDigits = Math.abs(val) % 100_000L;
            sb.append(String.format(java.util.Locale.US, "%05d", fiveDigits));
        }
        return sb.toString();
    }

    byte[] getX25519PrivateUnsafe() {
        ensureAlive();
        return x25519Private;
    }

    byte[] getX25519PublicUnsafe() {
        ensureAlive();
        return x25519Public;
    }

    byte[] getEd25519PrivateUnsafe() {
        ensureAlive();
        return ed25519Private;
    }

    byte[] getEd25519PublicUnsafe() {
        ensureAlive();
        return ed25519Public;
    }

    public void zeroize() {
        destroyed = true;
        CryptoBytes.zeroize(x25519Private);
        CryptoBytes.zeroize(ed25519Private);
    }

    private void ensureAlive() {
        if (destroyed) {
            throw new IllegalStateException("IdentityKeyPair has been zeroized");
        }
    }

    private static int compareLex(byte[] a, byte[] b) {
        int len = Math.min(a.length, b.length);
        for (int i = 0; i < len; i++) {
            int diff = (a[i] & 0xFF) - (b[i] & 0xFF);
            if (diff != 0) return diff;
        }
        return Integer.compare(a.length, b.length);
    }
}
