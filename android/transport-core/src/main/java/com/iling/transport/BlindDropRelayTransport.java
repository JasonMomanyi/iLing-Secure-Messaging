package com.iling.transport;

import com.iling.crypto.SealedEnvelope;
import java.io.IOException;
import java.net.InetAddress;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import okhttp3.Dns;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

/**
 * HTTP Blind-Drop client compatible with iLing's Cloudflare Pages / D1 relay (/api/messages),
 * {@link LocalBlindDropRelay}, Tor SOCKS5/HTTP tunnels, and custom proxies.
 */
public final class BlindDropRelayTransport implements TransportEngine {
    private static final MediaType JSON_TYPE = MediaType.get("application/json; charset=utf-8");

    private volatile OkHttpClient client;
    private volatile ProxyConfigSpec proxySpec = ProxyConfigSpec.direct();
    private volatile String baseUrl;
    private volatile boolean running;

    public BlindDropRelayTransport(String baseUrl) {
        this(baseUrl, buildClient(ProxyConfigSpec.direct()));
    }

    public BlindDropRelayTransport(String baseUrl, OkHttpClient client) {
        this.baseUrl = normalizeBaseUrl(baseUrl);
        this.client = client;
    }

    public void applyProxy(ProxyConfigSpec spec) {
        ProxyConfigSpec next = spec == null ? ProxyConfigSpec.direct() : spec;
        if (!next.equals(this.proxySpec)) {
            this.proxySpec = next;
            this.client = buildClient(next);
        }
    }

    public ProxyConfigSpec getProxySpec() {
        return proxySpec;
    }

    private static OkHttpClient buildClient(ProxyConfigSpec spec) {
        boolean proxied = spec.isProxied();
        OkHttpClient.Builder builder = new OkHttpClient.Builder()
                .connectTimeout(proxied ? 14 : 6, TimeUnit.SECONDS)
                .readTimeout(proxied ? 16 : 8, TimeUnit.SECONDS)
                .writeTimeout(proxied ? 16 : 8, TimeUnit.SECONDS);
        if (proxied) {
            builder.proxy(spec.toJavaProxy());
            if (spec.getMode() != ProxyConfigSpec.Mode.CUSTOM_HTTP) {
                // Prevent clearnet local DNS leaks for .onion hidden services on SOCKS5
                builder.dns(hostname -> {
                    if (hostname.toLowerCase(Locale.US).endsWith(".onion")) {
                        return Collections.singletonList(InetAddress.getByAddress(hostname, new byte[]{10, 0, 0, 1}));
                    }
                    return Dns.SYSTEM.lookup(hostname);
                });
            }
        }
        return builder.build();
    }

    public void setBaseUrl(String baseUrl) {
        this.baseUrl = normalizeBaseUrl(baseUrl);
    }

    public String getBaseUrl() {
        return baseUrl;
    }

    @Override
    public TransportMode getMode() {
        return TransportMode.INTERNET_RELAY;
    }

    @Override
    public void start(String localRecipientHash) {
        running = true;
    }

    @Override
    public void stop() {
        running = false;
    }

    @Override
    public boolean isRunning() {
        return running;
    }

    public boolean checkHealth() {
        String current = baseUrl;
        if (current.isEmpty()) return false;
        Request req = new Request.Builder()
                .url(current + "/api/messages?recipient_hash=healthcheck")
                .get()
                .build();
        try (Response resp = client.newCall(req).execute()) {
            return resp.isSuccessful();
        } catch (IOException e) {
            return false;
        }
    }

    @Override
    public boolean sendEnvelope(SealedEnvelope envelope) {
        String current = baseUrl;
        if (current.isEmpty()) return false;
        String payload = RelayJsonCodec.encodeEnvelope(envelope);
        Request req = new Request.Builder()
                .url(current + "/api/messages")
                .post(RequestBody.create(payload, JSON_TYPE))
                .build();
        try (Response resp = client.newCall(req).execute()) {
            return resp.isSuccessful();
        } catch (IOException e) {
            return false;
        }
    }

    @Override
    public List<SealedEnvelope> fetchInbound(String recipientHash) {
        String current = baseUrl;
        if (current.isEmpty() || recipientHash == null || recipientHash.isBlank()) {
            return Collections.emptyList();
        }
        String encoded = URLEncoder.encode(recipientHash, StandardCharsets.UTF_8);
        Request req = new Request.Builder()
                .url(current + "/api/messages?recipient_hash=" + encoded)
                .get()
                .build();
        try (Response resp = client.newCall(req).execute()) {
            if (!resp.isSuccessful() || resp.body() == null) {
                return Collections.emptyList();
            }
            String body = resp.body().string();
            return RelayJsonCodec.decodeEnvelopeList(body);
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    @Override
    public boolean deleteFromRelay(String envelopeId) {
        String current = baseUrl;
        if (current.isEmpty() || envelopeId == null || envelopeId.isBlank()) return false;
        String encoded = URLEncoder.encode(envelopeId, StandardCharsets.UTF_8);
        Request req = new Request.Builder()
                .url(current + "/api/messages?id=" + encoded)
                .delete()
                .build();
        try (Response resp = client.newCall(req).execute()) {
            return resp.isSuccessful();
        } catch (IOException e) {
            return false;
        }
    }

    private static String normalizeBaseUrl(String raw) {
        if (raw == null) return "";
        String trimmed = raw.trim();
        while (trimmed.endsWith("/")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        return trimmed;
    }
}
