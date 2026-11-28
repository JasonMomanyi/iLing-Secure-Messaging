package com.iling.transport;

import com.iling.crypto.SealedEnvelope;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.TimeUnit;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

/**
 * HTTP Blind-Drop client compatible with iLing's Cloudflare Pages / D1 relay (/api/messages)
 * and {@link LocalBlindDropRelay}.
 */
public final class BlindDropRelayTransport implements TransportEngine {
    private static final MediaType JSON_TYPE = MediaType.get("application/json; charset=utf-8");

    private final OkHttpClient client;
    private volatile String baseUrl;
    private volatile boolean running;

    public BlindDropRelayTransport(String baseUrl) {
        this(baseUrl, new OkHttpClient.Builder()
                .connectTimeout(6, TimeUnit.SECONDS)
                .readTimeout(8, TimeUnit.SECONDS)
                .writeTimeout(8, TimeUnit.SECONDS)
                .build());
    }

    public BlindDropRelayTransport(String baseUrl, OkHttpClient client) {
        this.baseUrl = normalizeBaseUrl(baseUrl);
        this.client = client;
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
