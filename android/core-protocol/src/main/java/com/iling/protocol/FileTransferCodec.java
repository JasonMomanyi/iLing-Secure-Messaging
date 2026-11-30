package com.iling.protocol;

import com.iling.crypto.CryptoBytes;
import java.io.UnsupportedEncodingException;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;

/**
 * Self-destructing E2EE file payload codec with SHA-256 integrity verification.
 */
public final class FileTransferCodec {
    private static final String PREFIX = "::file1::";
    public static final int MAX_BYTES_FREE = 131_072;   // 128 KB
    public static final int MAX_BYTES_PRO = 393_216;    // 384 KB
    public static final int MAX_BYTES_MAX = 655_360;    // 640 KB

    private FileTransferCodec() {}

    public static final class FilePayload {
        private final String fileName;
        private final String mimeType;
        private final long sizeBytes;
        private final String sha256Hex;
        private final boolean viewOnce;
        private final byte[] bytes;

        public FilePayload(
                String fileName,
                String mimeType,
                long sizeBytes,
                String sha256Hex,
                boolean viewOnce,
                byte[] bytes
        ) {
            this.fileName = fileName;
            this.mimeType = mimeType;
            this.sizeBytes = sizeBytes;
            this.sha256Hex = sha256Hex;
            this.viewOnce = viewOnce;
            this.bytes = bytes;
        }

        public String getFileName() { return fileName; }
        public String getMimeType() { return mimeType; }
        public long getSizeBytes() { return sizeBytes; }
        public String getSha256Hex() { return sha256Hex; }
        public boolean isViewOnce() { return viewOnce; }
        public byte[] getBytes() { return bytes; }
    }

    public static boolean isFilePayload(String rawBody) {
        return rawBody != null && rawBody.startsWith(PREFIX);
    }

    public static String encode(
            String fileName,
            String mimeType,
            boolean viewOnce,
            byte[] data
    ) {
        if (data == null || data.length == 0) {
            throw new IllegalArgumentException("File payload cannot be empty");
        }
        if (data.length > MAX_BYTES_MAX) {
            throw new IllegalArgumentException("Encrypted file exceeds 640 KB transport limit");
        }
        String safeName = sanitizeFileName(fileName);
        String safeMime = (mimeType == null || mimeType.trim().isEmpty())
                ? "application/octet-stream"
                : mimeType.trim();
        String hash = sha256Hex(data);

        String metaQuery = "n=" + urlEncode(safeName)
                + "&m=" + urlEncode(safeMime)
                + "&s=" + data.length
                + "&h=" + hash
                + "&v=" + (viewOnce ? "1" : "0");

        String headerB64 = CryptoBytes.toBase64(metaQuery.getBytes(StandardCharsets.UTF_8));
        String bodyB64 = CryptoBytes.toBase64(data);
        return PREFIX + headerB64 + "\n" + bodyB64;
    }

    public static FilePayload decode(String rawBody) {
        if (!isFilePayload(rawBody)) {
            throw new IllegalArgumentException("Not a valid file envelope");
        }
        int nl = rawBody.indexOf('\n');
        if (nl < 0) {
            throw new IllegalArgumentException("Malformed file envelope header");
        }
        String metaB64 = rawBody.substring(PREFIX.length(), nl);
        String dataB64 = rawBody.substring(nl + 1).trim();

        String query = new String(CryptoBytes.fromBase64(metaB64), StandardCharsets.UTF_8);
        String fileName = "file.bin";
        String mimeType = "application/octet-stream";
        long expectedSize = -1L;
        String expectedHash = "";
        boolean viewOnce = false;

        for (String pair : query.split("&")) {
            int eq = pair.indexOf('=');
            if (eq <= 0) continue;
            String k = pair.substring(0, eq);
            String v = urlDecode(pair.substring(eq + 1));
            switch (k) {
                case "n": fileName = sanitizeFileName(v); break;
                case "m": mimeType = v; break;
                case "s":
                    try { expectedSize = Long.parseLong(v); } catch (NumberFormatException ignored) {}
                    break;
                case "h": expectedHash = v.toLowerCase(Locale.US); break;
                case "v": viewOnce = "1".equals(v); break;
                default: break;
            }
        }

        byte[] data = CryptoBytes.fromBase64(dataB64);
        if (expectedSize >= 0 && data.length != expectedSize) {
            throw new IllegalArgumentException("File byte length mismatch");
        }
        String actualHash = sha256Hex(data);
        if (!expectedHash.isEmpty() && !expectedHash.equals(actualHash)) {
            throw new IllegalArgumentException("File SHA-256 integrity mismatch");
        }
        return new FilePayload(fileName, mimeType, data.length, actualHash, viewOnce, data);
    }

    public static String sanitizeFileName(String raw) {
        String cleaned = (raw == null ? "file.bin" : raw).replaceAll("[\\\\/:*?\"<>|\\r\\n]", "_").trim();
        if (cleaned.isEmpty()) cleaned = "file.bin";
        return cleaned.length() > 100 ? cleaned.substring(0, 100) : cleaned;
    }

    public static String sha256Hex(byte[] data) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(data);
            return CryptoBytes.toHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 missing", e);
        }
    }

    private static String urlEncode(String s) {
        try {
            return URLEncoder.encode(s, StandardCharsets.UTF_8.name());
        } catch (UnsupportedEncodingException e) {
            return "";
        }
    }

    private static String urlDecode(String s) {
        try {
            return URLDecoder.decode(s, StandardCharsets.UTF_8.name());
        } catch (UnsupportedEncodingException e) {
            return "";
        }
    }
}
