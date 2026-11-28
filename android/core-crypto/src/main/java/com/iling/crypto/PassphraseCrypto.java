package com.iling.crypto;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import org.bouncycastle.crypto.digests.SHA256Digest;
import org.bouncycastle.crypto.generators.PKCS5S2ParametersGenerator;
import org.bouncycastle.crypto.params.KeyParameter;

/**
 * Passphrase-based key wrapping (PBKDF2-HMAC-SHA256 + AES-256-GCM) for identity export/import
 * and legacy API 21-22 fallback storage.
 */
public final class PassphraseCrypto {
    private static final int SALT_BYTES = 16;
    private static final int IV_BYTES = 12;
    private static final int ITERATIONS = 120_000;
    private static final byte[] MAGIC = "ILBK".getBytes(StandardCharsets.US_ASCII);

    private PassphraseCrypto() {}

    public static byte[] encryptWithPassphrase(char[] passphrase, byte[] secretData) {
        if (passphrase == null || passphrase.length == 0) {
            throw new IllegalArgumentException("Passphrase must not be empty");
        }
        byte[] salt = CryptoBytes.randomBytes(SALT_BYTES);
        byte[] iv = CryptoBytes.randomBytes(IV_BYTES);
        byte[] key = deriveKey(passphrase, salt);
        try {
            byte[] cipher = EnvelopeCipher.aesGcmEncrypt(key, iv, MAGIC, secretData);
            return ByteBuffer.allocate(MAGIC.length + SALT_BYTES + IV_BYTES + cipher.length)
                    .put(MAGIC)
                    .put(salt)
                    .put(iv)
                    .put(cipher)
                    .array();
        } finally {
            CryptoBytes.zeroize(key);
        }
    }

    public static byte[] decryptWithPassphrase(char[] passphrase, byte[] blob) {
        if (passphrase == null || passphrase.length == 0) {
            throw new IllegalArgumentException("Passphrase must not be empty");
        }
        if (blob == null || blob.length < MAGIC.length + SALT_BYTES + IV_BYTES + 16) {
            throw new SecurityException("Corrupted encrypted backup");
        }
        ByteBuffer buf = ByteBuffer.wrap(blob);
        byte[] magic = new byte[MAGIC.length];
        buf.get(magic);
        if (!CryptoBytes.constantTimeEquals(magic, MAGIC)) {
            throw new SecurityException("Invalid backup header");
        }
        byte[] salt = new byte[SALT_BYTES];
        byte[] iv = new byte[IV_BYTES];
        buf.get(salt);
        buf.get(iv);
        byte[] cipher = new byte[buf.remaining()];
        buf.get(cipher);

        byte[] key = deriveKey(passphrase, salt);
        try {
            return EnvelopeCipher.aesGcmDecrypt(key, iv, MAGIC, cipher);
        } finally {
            CryptoBytes.zeroize(key);
        }
    }

    private static byte[] deriveKey(char[] passphrase, byte[] salt) {
        byte[] passBytes = new String(passphrase).getBytes(StandardCharsets.UTF_8);
        try {
            PKCS5S2ParametersGenerator gen = new PKCS5S2ParametersGenerator(new SHA256Digest());
            gen.init(passBytes, salt, ITERATIONS);
            return ((KeyParameter) gen.generateDerivedParameters(256)).getKey();
        } finally {
            CryptoBytes.zeroize(passBytes);
        }
    }
}
