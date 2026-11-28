package com.iling.messenger.security;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.security.KeyPairGeneratorSpec;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import com.iling.crypto.CryptoBytes;
import com.iling.crypto.IdentityKeyPair;
import com.iling.crypto.PassphraseCrypto;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.math.BigInteger;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.util.Calendar;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import javax.security.auth.x500.X500Principal;

/**
 * Pure Java hardware-backed Keystore vault supporting Android 5.0 (API 21) through Android 16 (API 36).
 * Protects both the device's {@link IdentityKeyPair} and the SQLCipher 256-bit database passphrase.
 */
public final class KeyVaultManager {
    private static final String ANDROID_KEYSTORE = "AndroidKeyStore";
    private static final String AES_KEY_ALIAS = "iling_master_aes_v2";
    private static final String RSA_KEY_ALIAS = "iling_legacy_rsa_v2";
    private static final String PREFS_NAME = "iling_vault_meta";
    private static final String KEY_WRAPPED_LEGACY = "wrapped_legacy_secret";
    private static final String KEY_FALLBACK_SEED = "fallback_device_seed";
    private static final String FILE_IDENTITY = "iling_identity_v2.enc";
    private static final String FILE_DB_KEY = "iling_sqlcipher_v2.enc";

    private final Context appContext;

    public KeyVaultManager(Context context) {
        this.appContext = context.getApplicationContext();
    }

    public synchronized IdentityKeyPair getOrCreateIdentity() {
        File idFile = new File(appContext.getFilesDir(), FILE_IDENTITY);
        if (idFile.exists()) {
            try {
                byte[] encrypted = readFile(idFile);
                byte[] raw = unwrapSecret(encrypted);
                try {
                    return IdentityKeyPair.deserialize(raw);
                } finally {
                    CryptoBytes.zeroize(raw);
                }
            } catch (Exception ignored) {
                // Corrupt file or keystore reset -> regenerate safely
            }
        }
        IdentityKeyPair fresh = IdentityKeyPair.generate();
        saveIdentity(fresh);
        return fresh;
    }

    public synchronized void saveIdentity(IdentityKeyPair identity) {
        byte[] raw = identity.serialize();
        try {
            byte[] encrypted = wrapSecret(raw);
            writeFile(new File(appContext.getFilesDir(), FILE_IDENTITY), encrypted);
        } finally {
            CryptoBytes.zeroize(raw);
        }
    }

    public synchronized IdentityKeyPair rotateIdentity() {
        IdentityKeyPair fresh = IdentityKeyPair.generate();
        saveIdentity(fresh);
        return fresh;
    }

    public synchronized byte[] getOrCreateDatabasePassphrase() {
        File dbFile = new File(appContext.getFilesDir(), FILE_DB_KEY);
        if (dbFile.exists()) {
            try {
                return unwrapSecret(readFile(dbFile));
            } catch (Exception ignored) {
            }
        }
        byte[] passphrase = CryptoBytes.randomBytes(32);
        byte[] wrapped = wrapSecret(passphrase);
        writeFile(dbFile, wrapped);
        return passphrase;
    }

    public byte[] exportEncryptedBackup(IdentityKeyPair identity, char[] passphrase) {
        byte[] raw = identity.serialize();
        try {
            return PassphraseCrypto.encryptWithPassphrase(passphrase, raw);
        } finally {
            CryptoBytes.zeroize(raw);
        }
    }

    public IdentityKeyPair importEncryptedBackup(byte[] encryptedBackup, char[] passphrase) {
        byte[] raw = PassphraseCrypto.decryptWithPassphrase(passphrase, encryptedBackup);
        try {
            IdentityKeyPair restored = IdentityKeyPair.deserialize(raw);
            saveIdentity(restored);
            return restored;
        } finally {
            CryptoBytes.zeroize(raw);
        }
    }

    private byte[] wrapSecret(byte[] plaintext) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                SecretKey key = getOrCreateAesKeystoreKey();
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.ENCRYPT_MODE, key);
                byte[] iv = cipher.getIV();
                byte[] ct = cipher.doFinal(plaintext);
                return ByteBuffer.allocate(1 + 1 + iv.length + ct.length)
                        .put((byte) 0x01)
                        .put((byte) iv.length)
                        .put(iv)
                        .put(ct)
                        .array();
            } catch (Exception ignored) {
            }
        }
        return wrapLegacySecret(plaintext);
    }

    private byte[] unwrapSecret(byte[] blob) throws Exception {
        if (blob == null || blob.length < 4) {
            throw new SecurityException("Empty vault blob");
        }
        byte mode = blob[0];
        if (mode == 0x01 && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            int ivLen = blob[1] & 0xFF;
            byte[] iv = new byte[ivLen];
            byte[] ct = new byte[blob.length - 2 - ivLen];
            System.arraycopy(blob, 2, iv, 0, ivLen);
            System.arraycopy(blob, 2 + ivLen, ct, 0, ct.length);
            SecretKey key = getOrCreateAesKeystoreKey();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, iv));
            return cipher.doFinal(ct);
        }
        if (mode == 0x02) {
            byte[] payload = new byte[blob.length - 1];
            System.arraycopy(blob, 1, payload, 0, payload.length);
            char[] deviceSecret = getOrCreateLegacyPassphrase();
            try {
                return PassphraseCrypto.decryptWithPassphrase(deviceSecret, payload);
            } finally {
                CryptoBytes.zeroize(deviceSecret);
            }
        }
        throw new SecurityException("Unsupported vault mode: " + mode);
    }

    private byte[] wrapLegacySecret(byte[] plaintext) {
        char[] deviceSecret = getOrCreateLegacyPassphrase();
        try {
            byte[] enc = PassphraseCrypto.encryptWithPassphrase(deviceSecret, plaintext);
            return ByteBuffer.allocate(1 + enc.length)
                    .put((byte) 0x02)
                    .put(enc)
                    .array();
        } finally {
            CryptoBytes.zeroize(deviceSecret);
        }
    }

    private SecretKey getOrCreateAesKeystoreKey() throws Exception {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            throw new UnsupportedOperationException("Requires API 23+");
        }
        KeyStore ks = KeyStore.getInstance(ANDROID_KEYSTORE);
        ks.load(null);
        if (ks.containsAlias(AES_KEY_ALIAS)) {
            return (SecretKey) ks.getKey(AES_KEY_ALIAS, null);
        }
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE);
        KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
                AES_KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build();
        kg.init(spec);
        return kg.generateKey();
    }

    @SuppressWarnings("deprecation")
    private char[] getOrCreateLegacyPassphrase() {
        SharedPreferences prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        // Attempt RSA Keystore wrapped secret on API 18-22 devices
        try {
            KeyStore ks = KeyStore.getInstance(ANDROID_KEYSTORE);
            ks.load(null);
            if (!ks.containsAlias(RSA_KEY_ALIAS)) {
                Calendar start = Calendar.getInstance();
                Calendar end = Calendar.getInstance();
                end.add(Calendar.YEAR, 25);
                KeyPairGenerator kpg = KeyPairGenerator.getInstance("RSA", ANDROID_KEYSTORE);
                kpg.initialize(new KeyPairGeneratorSpec.Builder(appContext)
                        .setAlias(RSA_KEY_ALIAS)
                        .setSubject(new X500Principal("CN=iLing Vault"))
                        .setSerialNumber(BigInteger.ONE)
                        .setStartDate(start.getTime())
                        .setEndDate(end.getTime())
                        .build());
                kpg.generateKeyPair();
            }
            String existingWrapped = prefs.getString(KEY_WRAPPED_LEGACY, null);
            if (existingWrapped != null) {
                PrivateKey priv = (PrivateKey) ks.getKey(RSA_KEY_ALIAS, null);
                Cipher dec = Cipher.getInstance("RSA/ECB/PKCS1Padding");
                dec.init(Cipher.DECRYPT_MODE, priv);
                byte[] seed = dec.doFinal(CryptoBytes.fromBase64(existingWrapped));
                return CryptoBytes.toHex(seed).toCharArray();
            } else {
                PublicKey pub = ks.getCertificate(RSA_KEY_ALIAS).getPublicKey();
                byte[] seed = CryptoBytes.randomBytes(32);
                Cipher enc = Cipher.getInstance("RSA/ECB/PKCS1Padding");
                enc.init(Cipher.ENCRYPT_MODE, pub);
                String wrapped = CryptoBytes.toBase64(enc.doFinal(seed));
                prefs.edit().putString(KEY_WRAPPED_LEGACY, wrapped).apply();
                return CryptoBytes.toHex(seed).toCharArray();
            }
        } catch (Exception ignored) {
            // Fallback for API 21-22 devices without lockscreen/TEE RSA support
            String seed = prefs.getString(KEY_FALLBACK_SEED, null);
            if (seed == null) {
                seed = CryptoBytes.toBase64(CryptoBytes.randomBytes(32));
                prefs.edit().putString(KEY_FALLBACK_SEED, seed).apply();
            }
            return seed.toCharArray();
        }
    }

    private static byte[] readFile(File file) throws Exception {
        try (FileInputStream fis = new FileInputStream(file);
             ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[4096];
            int r;
            while ((r = fis.read(buf)) != -1) {
                baos.write(buf, 0, r);
            }
            return baos.toByteArray();
        }
    }

    private static void writeFile(File file, byte[] data) {
        try (FileOutputStream fos = new FileOutputStream(file)) {
            fos.write(data);
            fos.getFD().sync();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to persist vault file", e);
        }
    }
}
