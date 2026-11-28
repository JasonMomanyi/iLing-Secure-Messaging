package com.iling.transport;

import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.util.zip.CRC32;

/**
 * Pure Java BFSK Audio Modem codec (44.1 kHz 16-bit mono PCM) with sync preamble and CRC-32 validation.
 * Enables air-gapped acoustic short-frame transmission on Android AudioTrack / AudioRecord.
 */
public final class AudioFskCodec {
    public static final int SAMPLE_RATE = 44_100;
    public static final int SAMPLES_PER_BIT = 294; // ~150 bps reliable acoustic symbol rate
    public static final double FREQ_ZERO_HZ = 1_800.0;
    public static final double FREQ_ONE_HZ = 2_400.0;
    private static final byte PREAMBLE_0 = (byte) 0xAA;
    private static final byte PREAMBLE_1 = (byte) 0x55;
    private static final byte SYNC_0 = (byte) 0x49; // 'I'
    private static final byte SYNC_1 = (byte) 0x4C; // 'L'

    private AudioFskCodec() {}

    public static short[] modulate(byte[] payload) {
        if (payload == null || payload.length > 4096) {
            throw new IllegalArgumentException("Audio FSK frame size must be 0..4096 bytes");
        }
        CRC32 crc = new CRC32();
        crc.update(payload);
        byte[] frame = ByteBuffer.allocate(6 + payload.length + 4)
                .put(PREAMBLE_0)
                .put(PREAMBLE_1)
                .put(SYNC_0)
                .put(SYNC_1)
                .putShort((short) payload.length)
                .put(payload)
                .putInt((int) crc.getValue())
                .array();

        int totalBits = frame.length * 8;
        short[] pcm = new short[totalBits * SAMPLES_PER_BIT];
        double phase = 0.0;
        int idx = 0;

        for (byte b : frame) {
            for (int bit = 7; bit >= 0; bit--) {
                boolean one = ((b >> bit) & 1) == 1;
                double freq = one ? FREQ_ONE_HZ : FREQ_ZERO_HZ;
                double step = 2.0 * Math.PI * freq / SAMPLE_RATE;
                for (int s = 0; s < SAMPLES_PER_BIT; s++) {
                    // Raised-edge envelope at bit boundaries to reduce spectral splatter
                    double env = 1.0;
                    if (s < 12) env = s / 12.0;
                    else if (s > SAMPLES_PER_BIT - 12) env = (SAMPLES_PER_BIT - s) / 12.0;
                    pcm[idx++] = (short) (Math.sin(phase) * 24_000.0 * env);
                    phase += step;
                }
            }
        }
        return pcm;
    }

    public static byte[] demodulate(short[] pcm) {
        if (pcm == null || pcm.length < SAMPLES_PER_BIT * 64) {
            throw new IllegalArgumentException("PCM buffer too short for FSK frame");
        }
        int numBits = pcm.length / SAMPLES_PER_BIT;
        boolean[] bits = new boolean[numBits];
        for (int b = 0; b < numBits; b++) {
            int offset = b * SAMPLES_PER_BIT;
            double p0 = goertzelPower(pcm, offset, SAMPLES_PER_BIT, FREQ_ZERO_HZ);
            double p1 = goertzelPower(pcm, offset, SAMPLES_PER_BIT, FREQ_ONE_HZ);
            bits[b] = p1 > p0;
        }

        // Slide bit-by-bit to locate sync pattern 0x49 0x4C after preamble
        for (int start = 0; start <= numBits - (8 * 6); start++) {
            if (readByte(bits, start) == SYNC_0 && readByte(bits, start + 8) == SYNC_1) {
                int lenHi = readByte(bits, start + 16) & 0xFF;
                int lenLo = readByte(bits, start + 24) & 0xFF;
                int payloadLen = (lenHi << 8) | lenLo;
                int totalNeededBits = start + (4 + payloadLen + 4) * 8;
                if (payloadLen >= 0 && payloadLen <= 4096 && totalNeededBits <= numBits) {
                    ByteArrayOutputStream baos = new ByteArrayOutputStream(payloadLen);
                    for (int i = 0; i < payloadLen; i++) {
                        baos.write(readByte(bits, start + 32 + i * 8));
                    }
                    byte[] payload = baos.toByteArray();
                    int crcOffset = start + 32 + payloadLen * 8;
                    int rxCrc = ((readByte(bits, crcOffset) & 0xFF) << 24)
                            | ((readByte(bits, crcOffset + 8) & 0xFF) << 16)
                            | ((readByte(bits, crcOffset + 16) & 0xFF) << 8)
                            | (readByte(bits, crcOffset + 24) & 0xFF);
                    CRC32 crc = new CRC32();
                    crc.update(payload);
                    if ((int) crc.getValue() == rxCrc) {
                        return payload;
                    }
                }
            }
        }
        throw new IllegalStateException("No valid FSK frame with matching CRC-32 found");
    }

    private static int readByte(boolean[] bits, int bitIndex) {
        int val = 0;
        for (int i = 0; i < 8; i++) {
            val = (val << 1) | (bits[bitIndex + i] ? 1 : 0);
        }
        return val;
    }

    private static double goertzelPower(short[] samples, int offset, int len, double targetHz) {
        double k = Math.round((len * targetHz) / SAMPLE_RATE);
        double w = (2.0 * Math.PI / len) * k;
        double coeff = 2.0 * Math.cos(w);
        double q0;
        double q1 = 0.0;
        double q2 = 0.0;
        for (int i = 0; i < len; i++) {
            q0 = coeff * q1 - q2 + samples[offset + i];
            q2 = q1;
            q1 = q0;
        }
        return q1 * q1 + q2 * q2 - q1 * q2 * coeff;
    }
}
