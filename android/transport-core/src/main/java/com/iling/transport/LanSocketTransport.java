package com.iling.transport;

import com.iling.crypto.SealedEnvelope;
import com.iling.protocol.PacketDeduplicator;
import com.iling.protocol.ProtocolCodec;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Zero-server LAN / Wi-Fi Direct P2P transport using length-prefixed {@link ProtocolCodec} binary frames over TCP.
 */
public final class LanSocketTransport implements TransportEngine {
    public static final class PeerEndpoint {
        public final String host;
        public final int port;

        public PeerEndpoint(String host, int port) {
            this.host = host;
            this.port = port;
        }
    }

    private final Map<String, PeerEndpoint> peers = new ConcurrentHashMap<>();
    private final ConcurrentLinkedQueue<SealedEnvelope> inboundQueue = new ConcurrentLinkedQueue<>();
    private final PacketDeduplicator deduplicator = new PacketDeduplicator(512, 4);
    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final int desiredPort;

    private ServerSocket serverSocket;
    private volatile boolean running;
    private volatile String localRecipientHash = "";

    public LanSocketTransport(int desiredPort) {
        this.desiredPort = desiredPort;
    }

    public int getListeningPort() {
        return serverSocket == null ? -1 : serverSocket.getLocalPort();
    }

    public void registerPeerEndpoint(String recipientHash, String host, int port) {
        if (recipientHash != null && !recipientHash.isBlank() && host != null && !host.isBlank() && port > 0) {
            peers.put(recipientHash.toLowerCase(java.util.Locale.US), new PeerEndpoint(host, port));
        }
    }

    public void registerDiscoveredPeer(String key, String host, int port) {
        if (key != null && host != null && port > 0) {
            peers.put(key, new PeerEndpoint(host, port));
        }
    }

    public void removeDiscoveredPeer(String key) {
        if (key != null) peers.remove(key);
    }

    @Override
    public TransportMode getMode() {
        return TransportMode.LAN_P2P;
    }

    @Override
    public synchronized void start(String localRecipientHash) throws IOException {
        this.localRecipientHash = localRecipientHash == null ? "" : localRecipientHash;
        if (running) return;
        serverSocket = new ServerSocket();
        serverSocket.setReuseAddress(true);
        serverSocket.bind(new InetSocketAddress("0.0.0.0", Math.max(0, desiredPort)));
        running = true;
        executor.submit(this::acceptLoop);
    }

    @Override
    public synchronized void stop() {
        running = false;
        if (serverSocket != null) {
            try {
                serverSocket.close();
            } catch (IOException ignored) {
            }
            serverSocket = null;
        }
    }

    @Override
    public boolean isRunning() {
        return running;
    }

    @Override
    public boolean sendEnvelope(SealedEnvelope envelope) {
        byte[] frame = ProtocolCodec.encodeMeshFrame(0, envelope);
        PeerEndpoint target = peers.get(envelope.getRecipientHash().toLowerCase(java.util.Locale.US));
        if (target != null && sendFrame(target, frame)) {
            return true;
        }
        // Broadcast fallback across discovered LAN peers (blind-drop privacy preserved)
        boolean anyDelivered = false;
        for (PeerEndpoint ep : peers.values()) {
            if (sendFrame(ep, frame)) {
                anyDelivered = true;
            }
        }
        return anyDelivered;
    }

    @Override
    public List<SealedEnvelope> fetchInbound(String recipientHash) {
        List<SealedEnvelope> out = new ArrayList<>();
        SealedEnvelope env;
        while ((env = inboundQueue.poll()) != null) {
            if (recipientHash == null || recipientHash.isEmpty()
                    || recipientHash.equalsIgnoreCase(env.getRecipientHash())) {
                out.add(env);
            }
        }
        return out;
    }

    @Override
    public boolean deleteFromRelay(String envelopeId) {
        return true; // Direct peer delivery has no remote relay retention
    }

    private void acceptLoop() {
        while (running && serverSocket != null) {
            try {
                Socket client = serverSocket.accept();
                executor.submit(() -> readSocket(client));
            } catch (IOException e) {
                if (!running) break;
            }
        }
    }

    private void readSocket(Socket socket) {
        try (Socket s = socket) {
            s.setSoTimeout(5000);
            DataInputStream dis = new DataInputStream(s.getInputStream());
            int len = dis.readInt();
            if (len <= 0 || len > 1_048_576) return;
            byte[] data = new byte[len];
            dis.readFully(data);
            ProtocolCodec.MeshFrame frame = ProtocolCodec.decodeMeshFrame(data);
            SealedEnvelope env = frame.getEnvelope();
            if (deduplicator.markAndCheck(env.getId(), frame.getHopCount(), System.currentTimeMillis())) {
                if (localRecipientHash.isEmpty() || localRecipientHash.equalsIgnoreCase(env.getRecipientHash())) {
                    inboundQueue.add(env);
                }
            }
        } catch (Exception ignored) {
        }
    }

    private boolean sendFrame(PeerEndpoint ep, byte[] frame) {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(ep.host, ep.port), 3000);
            socket.setSoTimeout(4000);
            DataOutputStream dos = new DataOutputStream(socket.getOutputStream());
            dos.writeInt(frame.length);
            dos.write(frame);
            dos.flush();
            return true;
        } catch (IOException e) {
            return false;
        }
    }
}
