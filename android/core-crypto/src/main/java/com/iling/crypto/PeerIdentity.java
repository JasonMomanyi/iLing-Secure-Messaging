package com.iling.crypto;

import java.util.Arrays;
import java.util.Locale;

/**
 * Public cryptographic identity of a remote contact (X25519 encryption key + Ed25519 signing key).
 */
public final class PeerIdentity {
    public static final int KEY_SIZE = 32;

    private final byte[] x25519Public;
    private final byte[] ed25519Public;

    public PeerIdentity(byte[] x25519Public, byte[] ed25519Public) {
        if (x25519Public == null || x25519Public.length != KEY_SIZE) {
            throw new IllegalArgumentException("X25519 public key must be 32 bytes");
        }
        if (ed25519Public == null || ed25519Public.length != KEY_SIZE) {
            throw new IllegalArgumentException("Ed25519 public key must be 32 bytes");
        }
        if (CryptoBytes.isAllZeros(x25519Public)) {
            throw new IllegalArgumentException("Rejected all-zero X25519 public key");
        }
        this.x25519Public = Arrays.copyOf(x25519Public, KEY_SIZE);
        this.ed25519Public = Arrays.copyOf(ed25519Public, KEY_SIZE);
    }

    public static PeerIdentity fromBase64(String x25519B64, String ed25519B64) {
        return new PeerIdentity(CryptoBytes.fromBase64(x25519B64), CryptoBytes.fromBase64(ed25519B64));
    }

    public byte[] getX25519Public() {
        return Arrays.copyOf(x25519Public, KEY_SIZE);
    }

    public byte[] getEd25519Public() {
        return Arrays.copyOf(ed25519Public, KEY_SIZE);
    }

    public String getX25519PublicBase64() {
        return CryptoBytes.toBase64(x25519Public);
    }

    public String getEd25519PublicBase64() {
        return CryptoBytes.toBase64(ed25519Public);
    }

    /**
     * Blind-drop mailbox routing hash: SHA-256(x25519Public) in lowercase hex (64 chars).
     */
    public String getRecipientHash() {
        return CryptoBytes.sha256Hex(x25519Public);
    }

    /**
     * Visual fingerprint formatted as XXXX-XXXX-XXXX-XXXX from SHA-256(ed25519Public || x25519Public).
     */
    public String getFingerprint() {
        byte[] hash = CryptoBytes.sha256(CryptoBytes.concat(ed25519Public, x25519Public));
        String hex = CryptoBytes.toHex(hash).toUpperCase(Locale.US);
        return hex.substring(0, 4) + "-"
                + hex.substring(4, 8) + "-"
                + hex.substring(8, 12) + "-"
                + hex.substring(12, 16);
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) return true;
        if (!(obj instanceof PeerIdentity)) return false;
        PeerIdentity other = (PeerIdentity) obj;
        return CryptoBytes.constantTimeEquals(x25519Public, other.x25519Public)
                && CryptoBytes.constantTimeEquals(ed25519Public, other.ed25519Public);
    }

    @Override
    public int hashCode() {
        return Arrays.hashCode(x25519Public) * 31 + Arrays.hashCode(ed25519Public);
    }
}
