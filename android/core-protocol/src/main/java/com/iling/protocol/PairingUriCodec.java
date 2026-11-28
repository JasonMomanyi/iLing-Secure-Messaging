package com.iling.protocol;

import com.iling.crypto.CryptoBytes;
import com.iling.crypto.PeerIdentity;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Encodes and parses offline QR pairing links:
 * {@code iling://v1/pair?n=<alias>&h=<handle>&x=<x25519_b64url>&ed=<ed25519_b64url>&ep=<endpoint>}
 */
public final class PairingUriCodec {
    public static final String SCHEME_PREFIX = "iling://v1/pair?";

    private PairingUriCodec() {}

    public static final class PairingBundle {
        private final String alias;
        private final String handle;
        private final PeerIdentity peerIdentity;
        private final String endpointHint;

        public PairingBundle(String alias, String handle, PeerIdentity peerIdentity, String endpointHint) {
            this.alias = alias;
            this.handle = handle;
            this.peerIdentity = peerIdentity;
            this.endpointHint = endpointHint == null ? "" : endpointHint;
        }

        public String getAlias() { return alias; }
        public String getHandle() { return handle; }
        public PeerIdentity getPeerIdentity() { return peerIdentity; }
        public String getEndpointHint() { return endpointHint; }
    }

    public static String encode(String alias, String handle, PeerIdentity identity, String endpointHint) {
        StringBuilder sb = new StringBuilder(SCHEME_PREFIX);
        sb.append("n=").append(urlEncode(alias == null || alias.isBlank() ? "Operative" : alias.trim()));
        sb.append("&h=").append(urlEncode(handle == null || handle.isBlank() ? "@operative" : handle.trim()));
        sb.append("&x=").append(CryptoBytes.toBase64Url(identity.getX25519Public()));
        sb.append("&ed=").append(CryptoBytes.toBase64Url(identity.getEd25519Public()));
        if (endpointHint != null && !endpointHint.isBlank()) {
            sb.append("&ep=").append(urlEncode(endpointHint.trim()));
        }
        return sb.toString();
    }

    public static String encodeShareUrl(
            String webBaseUrl,
            String alias,
            String handle,
            PeerIdentity identity,
            String endpointHint
    ) {
        String base = (webBaseUrl == null || webBaseUrl.isBlank())
                ? "https://iling-secure-v1.pages.dev"
                : webBaseUrl.trim().replaceAll("/+$", "");
        return base + "/?pair=" + urlEncode(encode(alias, handle, identity, endpointHint));
    }

    public static PairingBundle parse(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Empty pairing code");
        }
        String trimmed = raw.trim();
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            int q = trimmed.indexOf('?');
            if (q >= 0) {
                for (String pair : trimmed.substring(q + 1).split("&")) {
                    int eq = pair.indexOf('=');
                    if (eq > 0 && "pair".equals(urlDecode(pair.substring(0, eq)))) {
                        trimmed = urlDecode(pair.substring(eq + 1)).trim();
                        break;
                    }
                }
            }
        }
        if (!trimmed.startsWith(SCHEME_PREFIX)) {
            throw new IllegalArgumentException("Expected iling://v1/pair URI or ?pair= invite link");
        }
        String query = trimmed.substring(SCHEME_PREFIX.length());
        Map<String, String> params = new LinkedHashMap<>();
        for (String pair : query.split("&")) {
            int idx = pair.indexOf('=');
            if (idx > 0) {
                String k = urlDecode(pair.substring(0, idx));
                String v = urlDecode(pair.substring(idx + 1));
                params.put(k, v);
            }
        }
        String x = params.get("x");
        String ed = params.get("ed");
        if (x == null || ed == null) {
            throw new IllegalArgumentException("Pairing URI missing X25519 or Ed25519 public key");
        }
        PeerIdentity peer = new PeerIdentity(CryptoBytes.fromBase64Url(x), CryptoBytes.fromBase64Url(ed));
        String alias = params.getOrDefault("n", "Peer " + peer.getFingerprint().substring(0, 4));
        String handle = params.getOrDefault("h", "@peer");
        String ep = params.getOrDefault("ep", "");
        return new PairingBundle(alias, handle, peer, ep);
    }

    private static String urlEncode(String val) {
        return URLEncoder.encode(val, StandardCharsets.UTF_8);
    }

    private static String urlDecode(String val) {
        return URLDecoder.decode(val, StandardCharsets.UTF_8);
    }
}
