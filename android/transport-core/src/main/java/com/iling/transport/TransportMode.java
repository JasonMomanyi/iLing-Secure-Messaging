package com.iling.transport;

/**
 * Supported physical & network transport layers in iLing.
 */
public enum TransportMode {
    INTERNET_RELAY("Web Blind-Drop Relay", "HTTPS / D1 Dead Drop", "~300ms"),
    LAN_P2P("Wi-Fi LAN Mesh (NSD)", "Zero-server mDNS + TCP", "~15ms"),
    BLE_MESH("Bluetooth LE Mesh", "Multi-hop offline GATT", "~100m/hop"),
    AUDIO_MODEM("Audio FSK Modem", "Air-gapped acoustic PCM", "Short range");

    private final String displayName;
    private final String subtitle;
    private final String latencyHint;

    TransportMode(String displayName, String subtitle, String latencyHint) {
        this.displayName = displayName;
        this.subtitle = subtitle;
        this.latencyHint = latencyHint;
    }

    public String getDisplayName() { return displayName; }
    public String getSubtitle() { return subtitle; }
    public String getLatencyHint() { return latencyHint; }
}
