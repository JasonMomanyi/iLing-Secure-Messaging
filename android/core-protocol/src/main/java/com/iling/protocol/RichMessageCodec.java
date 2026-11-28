package com.iling.protocol;

import com.iling.crypto.CryptoBytes;
import java.io.UnsupportedEncodingException;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * Telegram-compatible rich body envelope supporting reply quotes, silent delivery,
 * and Pro traffic-analysis fixed-block padding inside backwards-compatible v2 payloads.
 */
public final class RichMessageCodec {
    private static final String PREFIX = "::tg1::";

    private RichMessageCodec() {}

    public static final class DecodedBody {
        private final String text;
        private final String replyToId;
        private final String replyToAlias;
        private final String replyToSnippet;
        private final boolean silent;

        public DecodedBody(
                String text,
                String replyToId,
                String replyToAlias,
                String replyToSnippet,
                boolean silent
        ) {
            this.text = text == null ? "" : text;
            this.replyToId = replyToId == null ? "" : replyToId;
            this.replyToAlias = replyToAlias == null ? "" : replyToAlias;
            this.replyToSnippet = replyToSnippet == null ? "" : replyToSnippet;
            this.silent = silent;
        }

        public String getText() { return text; }
        public String getReplyToId() { return replyToId; }
        public String getReplyToAlias() { return replyToAlias; }
        public String getReplyToSnippet() { return replyToSnippet; }
        public boolean isSilent() { return silent; }
    }

    public static String encode(
            String text,
            String replyToId,
            String replyToAlias,
            String replyToSnippet,
            boolean silent,
            int padBlockBytes
    ) {
        String safeText = text == null ? "" : text;
        String safeReplyId = replyToId == null ? "" : replyToId.trim();
        if (safeReplyId.isEmpty() && !silent && padBlockBytes <= 0) {
            return safeText;
        }

        StringBuilder meta = new StringBuilder();
        if (!safeReplyId.isEmpty()) {
            meta.append("r=").append(urlEncode(safeReplyId));
            meta.append("&a=").append(urlEncode(replyToAlias == null ? "" : replyToAlias));
            String snippet = replyToSnippet == null ? "" : replyToSnippet;
            if (snippet.length() > 90) snippet = snippet.substring(0, 90);
            meta.append("&q=").append(urlEncode(snippet));
        }
        if (silent) {
            if (meta.length() > 0) meta.append('&');
            meta.append("s=1");
        }

        String baseEncoded = buildHeader(meta.toString()) + "\n" + safeText;
        if (padBlockBytes > 0) {
            int rawBytes = baseEncoded.getBytes(StandardCharsets.UTF_8).length;
            int rem = rawBytes % padBlockBytes;
            int needed = rem == 0 ? 0 : (padBlockBytes - rem);
            int padChars = Math.max(0, (needed * 3) / 4);
            if (padChars > 0) {
                char[] padArr = new char[padChars];
                Arrays.fill(padArr, 'x');
                if (meta.length() > 0) meta.append('&');
                meta.append("p=").append(padArr);
                return buildHeader(meta.toString()) + "\n" + safeText;
            }
        }
        return baseEncoded;
    }

    public static DecodedBody decode(String rawBody) {
        if (rawBody == null || !rawBody.startsWith(PREFIX)) {
            return new DecodedBody(rawBody, "", "", "", false);
        }
        int nl = rawBody.indexOf('\n');
        if (nl < 0) {
            return new DecodedBody(rawBody, "", "", "", false);
        }
        String b64 = rawBody.substring(PREFIX.length(), nl);
        String body = rawBody.substring(nl + 1);
        try {
            String query = new String(CryptoBytes.fromBase64(b64), StandardCharsets.UTF_8);
            String rId = "";
            String rAlias = "";
            String rSnippet = "";
            boolean silent = false;
            for (String pair : query.split("&")) {
                int eq = pair.indexOf('=');
                if (eq <= 0) continue;
                String k = pair.substring(0, eq);
                String v = urlDecode(pair.substring(eq + 1));
                switch (k) {
                    case "r": rId = v; break;
                    case "a": rAlias = v; break;
                    case "q": rSnippet = v; break;
                    case "s": silent = "1".equals(v); break;
                    default: break;
                }
            }
            return new DecodedBody(body, rId, rAlias, rSnippet, silent);
        } catch (Exception e) {
            return new DecodedBody(rawBody, "", "", "", false);
        }
    }

    private static String buildHeader(String query) {
        return PREFIX + CryptoBytes.toBase64(query.getBytes(StandardCharsets.UTF_8));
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
