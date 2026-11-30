package com.iling.protocol;

/**
 * Application-layer frame types encrypted inside every SealedEnvelope.
 */
public enum MessageKind {
    DIRECT_CHAT((byte) 1),
    GROUP_CHAT((byte) 2),
    DELIVERY_ACK((byte) 3),
    READ_ACK((byte) 4),
    BURN_NOTIFY((byte) 5),
    SCREENSHOT_ALERT((byte) 6),
    HANDSHAKE_HELLO((byte) 7),
    REACTION((byte) 8),
    PRESENCE_PING((byte) 9),
    PRESENCE_PONG((byte) 10),
    FILE_OFFER((byte) 11);

    private final byte code;

    MessageKind(byte code) {
        this.code = code;
    }

    public byte getCode() {
        return code;
    }

    public static MessageKind fromCode(byte code) {
        for (MessageKind k : values()) {
            if (k.code == code) return k;
        }
        throw new IllegalArgumentException("Unknown MessageKind code: " + code);
    }
}
