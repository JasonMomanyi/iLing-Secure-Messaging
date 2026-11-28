package com.iling.transport;

import com.iling.crypto.SealedEnvelope;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Pure Java ServerSocket HTTP Blind-Drop Relay implementing the exact /api/messages contract of
 * relay/functions/api/messages.ts. Runs on both Android (local LAN host mode) and desktop JVM tests.
 */
public final class LocalBlindDropRelay implements AutoCloseable {
    private static final class StoredRow {
        final SealedEnvelope envelope;
        final long expiresAtSec;

        StoredRow(SealedEnvelope envelope, long expiresAtSec) {
            this.envelope = envelope;
            this.expiresAtSec = expiresAtSec;
        }
    }

    private final Map<String, StoredRow> rows = new ConcurrentHashMap<>();
    private final ExecutorService workers = Executors.newCachedThreadPool();
    private ServerSocket serverSocket;
    private volatile boolean running;

    public synchronized int start(int port) throws IOException {
        if (running) return serverSocket.getLocalPort();
        serverSocket = new ServerSocket();
        serverSocket.setReuseAddress(true);
        serverSocket.bind(new InetSocketAddress("0.0.0.0", port));
        running = true;
        workers.submit(this::acceptLoop);
        return serverSocket.getLocalPort();
    }

    public int getPort() {
        return serverSocket == null ? -1 : serverSocket.getLocalPort();
    }

    public int getStoredCount() {
        pruneExpired();
        return rows.size();
    }

    public boolean isRunning() {
        return running;
    }

    private void acceptLoop() {
        while (running) {
            try {
                Socket client = serverSocket.accept();
                workers.submit(() -> handleClient(client));
            } catch (IOException e) {
                if (!running) break;
            }
        }
    }

    private void handleClient(Socket socket) {
        try (Socket s = socket) {
            s.setSoTimeout(5000);
            InputStream in = new BufferedInputStream(s.getInputStream());
            OutputStream out = s.getOutputStream();

            String requestLine = readLine(in);
            if (requestLine == null || requestLine.isEmpty()) return;
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) {
                writeResponse(out, 400, "text/plain", "Bad Request");
                return;
            }
            String method = parts[0].toUpperCase(Locale.US);
            String fullPath = parts[1];

            int contentLength = 0;
            while (true) {
                String hdr = readLine(in);
                if (hdr == null || hdr.isEmpty()) break;
                int colon = hdr.indexOf(':');
                if (colon > 0) {
                    String name = hdr.substring(0, colon).trim().toLowerCase(Locale.US);
                    String val = hdr.substring(colon + 1).trim();
                    if ("content-length".equals(name)) {
                        contentLength = Integer.parseInt(val);
                    }
                }
            }

            byte[] bodyBytes = new byte[Math.max(0, Math.min(contentLength, 2 * 1024 * 1024))];
            int read = 0;
            while (read < bodyBytes.length) {
                int r = in.read(bodyBytes, read, bodyBytes.length - read);
                if (r < 0) break;
                read += r;
            }

            int qIdx = fullPath.indexOf('?');
            String path = qIdx >= 0 ? fullPath.substring(0, qIdx) : fullPath;
            String query = qIdx >= 0 ? fullPath.substring(qIdx + 1) : "";

            if ("/api/messages".equals(path)) {
                handleMessages(method, query, new String(bodyBytes, StandardCharsets.UTF_8), out);
            } else if ("/api/health".equals(path)) {
                writeResponse(out, 200, "application/json", "{\"ok\":true}");
            } else {
                writeResponse(out, 404, "text/plain", "Not Found");
            }
        } catch (Exception ignored) {
        }
    }

    private void handleMessages(String method, String query, String body, OutputStream out) throws IOException {
        pruneExpired();
        if ("POST".equals(method)) {
            SealedEnvelope env = RelayJsonCodec.decodeEnvelope(body);
            if (env.getId().isEmpty() || env.getRecipientHash().isEmpty()
                    || env.getEncryptedBlobBase64().isEmpty() || env.getIvBase64().isEmpty()) {
                writeResponse(out, 400, "text/plain", "Missing required fields");
                return;
            }
            long nowSec = System.currentTimeMillis() / 1000L;
            long ttl = env.getTtlSeconds() > 0 ? env.getTtlSeconds() : 86400L;
            rows.put(env.getId(), new StoredRow(env, nowSec + ttl));
            writeResponse(out, 200, "application/json", "{\"success\":true}");
        } else if ("GET".equals(method)) {
            String recipientHash = queryParam(query, "recipient_hash");
            if (recipientHash == null || recipientHash.isEmpty()) {
                writeResponse(out, 400, "text/plain", "Missing recipient_hash");
                return;
            }
            List<SealedEnvelope> matching = new ArrayList<>();
            for (StoredRow row : rows.values()) {
                if (recipientHash.equalsIgnoreCase(row.envelope.getRecipientHash())) {
                    matching.add(row.envelope);
                }
            }
            writeResponse(out, 200, "application/json", RelayJsonCodec.encodeEnvelopeList(matching));
        } else if ("DELETE".equals(method)) {
            String id = queryParam(query, "id");
            if (id == null || id.isEmpty()) {
                writeResponse(out, 400, "text/plain", "Missing id");
                return;
            }
            rows.remove(id);
            writeResponse(out, 200, "application/json", "{\"success\":true}");
        } else {
            writeResponse(out, 405, "text/plain", "Method Not Allowed");
        }
    }

    private void pruneExpired() {
        long nowSec = System.currentTimeMillis() / 1000L;
        Iterator<Map.Entry<String, StoredRow>> it = rows.entrySet().iterator();
        while (it.hasNext()) {
            if (it.next().getValue().expiresAtSec < nowSec) {
                it.remove();
            }
        }
    }

    private static String queryParam(String query, String name) {
        if (query == null || query.isEmpty()) return null;
        for (String pair : query.split("&")) {
            int idx = pair.indexOf('=');
            if (idx > 0) {
                String k = URLDecoder.decode(pair.substring(0, idx), StandardCharsets.UTF_8);
                if (name.equals(k)) {
                    return URLDecoder.decode(pair.substring(idx + 1), StandardCharsets.UTF_8);
                }
            }
        }
        return null;
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        int prev = -1;
        int b;
        while ((b = in.read()) != -1) {
            if (b == '\n') {
                byte[] arr = baos.toByteArray();
                int len = (prev == '\r' && arr.length > 0) ? arr.length - 1 : arr.length;
                return new String(arr, 0, len, StandardCharsets.US_ASCII);
            }
            baos.write(b);
            prev = b;
        }
        return baos.size() == 0 ? null : baos.toString(StandardCharsets.US_ASCII);
    }

    private static void writeResponse(OutputStream out, int code, String contentType, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        String reason = code == 200 ? "OK" : (code == 400 ? "Bad Request" : (code == 404 ? "Not Found" : "Error"));
        String header = "HTTP/1.1 " + code + " " + reason + "\r\n"
                + "Content-Type: " + contentType + "; charset=utf-8\r\n"
                + "Content-Length: " + bytes.length + "\r\n"
                + "Connection: close\r\n\r\n";
        out.write(header.getBytes(StandardCharsets.US_ASCII));
        out.write(bytes);
        out.flush();
    }

    @Override
    public void close() {
        running = false;
        if (serverSocket != null) {
            try {
                serverSocket.close();
            } catch (IOException ignored) {
            }
        }
        workers.shutdownNow();
    }
}
