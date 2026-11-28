package com.iling.transport;

import com.iling.crypto.SealedEnvelope;
import java.io.IOException;
import java.util.List;

/**
 * Common transport abstraction implemented by HTTP Blind-Drop, LAN P2P, BLE Mesh, and Audio Modem.
 */
public interface TransportEngine {
    TransportMode getMode();

    void start(String localRecipientHash) throws IOException;

    void stop();

    boolean isRunning();

    /**
     * Dispatches an encrypted envelope to the medium.
     *
     * @return true if handed off / accepted by relay or direct peer.
     */
    boolean sendEnvelope(SealedEnvelope envelope);

    /**
     * Retrieves available encrypted envelopes addressed to {@code recipientHash}.
     */
    List<SealedEnvelope> fetchInbound(String recipientHash);

    /**
     * Acknowledges/burns an envelope from a blind-drop queue after successful decryption.
     */
    boolean deleteFromRelay(String envelopeId);
}
