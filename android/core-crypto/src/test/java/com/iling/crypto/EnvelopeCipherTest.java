package com.iling.crypto;

import org.junit.jupiter.api.Test;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

class EnvelopeCipherTest {

    @Test
    void aliceToBobAndBobToAliceRoundTrip() {
        IdentityKeyPair alice = IdentityKeyPair.generate();
        IdentityKeyPair bob = IdentityKeyPair.generate();

        byte[] secret = "Meet at Safehouse 7 at 21:00 UTC".getBytes(StandardCharsets.UTF_8);
        SealedEnvelope env = EnvelopeCipher.seal(
                "msg-1001",
                alice,
                bob.toPeerIdentity(),
                secret,
                1_700_000_000_000L,
                60_000L
        );

        assertEquals(EnvelopeCipher.SEALED_SENDER_HINT, env.getSenderHint());
        assertEquals(bob.getRecipientHash(), env.getRecipientHash());
        assertFalse(env.getEncryptedBlobBase64().contains("Safehouse"));

        UnsealedMessage unsealed = EnvelopeCipher.unseal(bob, env);
        assertEquals("msg-1001", unsealed.getId());
        assertEquals(alice.toPeerIdentity(), unsealed.getSender());
        assertEquals("Meet at Safehouse 7 at 21:00 UTC", new String(unsealed.getPayload(), StandardCharsets.UTF_8));

        // Bob replies back to Alice
        SealedEnvelope reply = EnvelopeCipher.seal(
                "msg-1002",
                bob,
                alice.toPeerIdentity(),
                "Copy. Moving now.".getBytes(StandardCharsets.UTF_8),
                1_700_000_005_000L,
                60_000L
        );
        UnsealedMessage replyUnsealed = EnvelopeCipher.unseal(alice, reply);
        assertEquals(bob.toPeerIdentity(), replyUnsealed.getSender());
        assertEquals("Copy. Moving now.", new String(replyUnsealed.getPayload(), StandardCharsets.UTF_8));
    }

    @Test
    void rejectsWrongRecipientAndTamperedCiphertext() {
        IdentityKeyPair alice = IdentityKeyPair.generate();
        IdentityKeyPair bob = IdentityKeyPair.generate();
        IdentityKeyPair eve = IdentityKeyPair.generate();

        SealedEnvelope env = EnvelopeCipher.seal(
                "msg-2001",
                alice,
                bob.toPeerIdentity(),
                "Classified".getBytes(StandardCharsets.UTF_8),
                1_700_000_000_000L,
                30_000L
        );

        // Eve cannot unseal
        assertThrows(SecurityException.class, () -> EnvelopeCipher.unseal(eve, env));

        // Tampered ciphertext rejected
        byte[] blob = CryptoBytes.fromBase64(env.getEncryptedBlobBase64());
        blob[blob.length - 5] ^= 0x5A;
        SealedEnvelope tampered = new SealedEnvelope(
                env.getId(),
                env.getRecipientHash(),
                CryptoBytes.toBase64(blob),
                env.getIvBase64(),
                env.getEphemeralKeyHeader(),
                env.getSenderHint(),
                env.getTtlSeconds()
        );
        assertThrows(SecurityException.class, () -> EnvelopeCipher.unseal(bob, tampered));

        // Tampered TTL (AAD) rejected
        SealedEnvelope tamperedTtl = new SealedEnvelope(
                env.getId(),
                env.getRecipientHash(),
                env.getEncryptedBlobBase64(),
                env.getIvBase64(),
                env.getEphemeralKeyHeader(),
                env.getSenderHint(),
                env.getTtlSeconds() + 10
        );
        assertThrows(SecurityException.class, () -> EnvelopeCipher.unseal(bob, tamperedTtl));
    }

    @Test
    void safetyNumberIsSymmetricBetweenPeers() {
        IdentityKeyPair alice = IdentityKeyPair.generate();
        IdentityKeyPair bob = IdentityKeyPair.generate();

        assertEquals(
                alice.computeSafetyNumber(bob.toPeerIdentity()),
                bob.computeSafetyNumber(alice.toPeerIdentity())
        );
    }

    @Test
    void passphraseBackupRoundTripAndSerialization() {
        IdentityKeyPair alice = IdentityKeyPair.generate();
        byte[] raw = alice.serialize();
        IdentityKeyPair restored = IdentityKeyPair.deserialize(raw);
        assertEquals(alice.getRecipientHash(), restored.getRecipientHash());
        assertEquals(alice.getFingerprint(), restored.getFingerprint());

        char[] pass = "correct-horse-battery-staple".toCharArray();
        byte[] encrypted = PassphraseCrypto.encryptWithPassphrase(pass, raw);
        byte[] decrypted = PassphraseCrypto.decryptWithPassphrase(pass, encrypted);
        assertArrayEquals(raw, decrypted);

        assertThrows(SecurityException.class, () ->
                PassphraseCrypto.decryptWithPassphrase("wrong-pass".toCharArray(), encrypted));
    }
}
