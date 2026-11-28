package com.iling.crypto;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Arrays;
import org.bouncycastle.util.encoders.Base64;

/**
 * Low-level byte, encoding, hashing, and constant-time memory hygiene helpers.
 */
public final class CryptoBytes {
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final char[] HEX_DIGITS = "0123456789abcdef".toCharArray();

    private CryptoBytes() {}

    public static byte[] randomBytes(int length) {
        byte[] out = new byte[length];
        SECURE_RANDOM.nextBytes(out);
        return out;
    }

    public static byte[] sha256(byte[] input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return digest.digest(input);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    public static String sha256Hex(byte[] input) {
        return toHex(sha256(input));
    }

    public static String toHex(byte[] bytes) {
        char[] hex = new char[bytes.length * 2];
        for (int i = 0; i < bytes.length; i++) {
            int v = bytes[i] & 0xFF;
            hex[i * 2] = HEX_DIGITS[v >>> 4];
            hex[i * 2 + 1] = HEX_DIGITS[v & 0x0F];
        }
        return new String(hex);
    }

    public static byte[] fromHex(String hex) {
        if (hex == null || (hex.length() & 1) != 0) {
            throw new IllegalArgumentException("Invalid hex string");
        }
        int len = hex.length() / 2;
        byte[] out = new byte[len];
        for (int i = 0; i < len; i++) {
            int hi = Character.digit(hex.charAt(i * 2), 16);
            int lo = Character.digit(hex.charAt(i * 2 + 1), 16);
            if (hi < 0 || lo < 0) {
                throw new IllegalArgumentException("Invalid hex character");
            }
            out[i] = (byte) ((hi << 4) | lo);
        }
        return out;
    }

    public static String toBase64(byte[] data) {
        return new String(Base64.encode(data), StandardCharsets.US_ASCII);
    }

    public static byte[] fromBase64(String b64) {
        if (b64 == null) {
            throw new IllegalArgumentException("Null base64 input");
        }
        return Base64.decode(b64.trim());
    }

    public static String toBase64Url(byte[] data) {
        return toBase64(data).replace('+', '-').replace('/', '_').replace("=", "");
    }

    public static byte[] fromBase64Url(String b64Url) {
        if (b64Url == null) {
            throw new IllegalArgumentException("Null base64url input");
        }
        String padded = b64Url.trim().replace('-', '+').replace('_', '/');
        int mod = padded.length() % 4;
        if (mod == 2) padded += "==";
        else if (mod == 3) padded += "=";
        else if (mod == 1) throw new IllegalArgumentException("Invalid base64url length");
        return fromBase64(padded);
    }

    public static boolean constantTimeEquals(byte[] a, byte[] b) {
        return a != null && b != null && MessageDigest.isEqual(a, b);
    }

    public static boolean isAllZeros(byte[] bytes) {
        int acc = 0;
        for (byte b : bytes) {
            acc |= (b & 0xFF);
        }
        return acc == 0;
    }

    public static byte[] concat(byte[]... chunks) {
        int total = 0;
        for (byte[] chunk : chunks) {
            total += chunk.length;
        }
        byte[] result = new byte[total];
        int pos = 0;
        for (byte[] chunk : chunks) {
            System.arraycopy(chunk, 0, result, pos, chunk.length);
            pos += chunk.length;
        }
        return result;
    }

    public static void zeroize(byte[] data) {
        if (data != null) {
            Arrays.fill(data, (byte) 0);
        }
    }

    public static void zeroize(char[] data) {
        if (data != null) {
            Arrays.fill(data, '\0');
        }
    }
}
