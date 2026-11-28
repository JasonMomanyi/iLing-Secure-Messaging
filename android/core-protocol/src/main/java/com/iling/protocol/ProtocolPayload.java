package com.iling.protocol;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;

/**
 * Deterministic binary payload stored inside an encrypted {@link com.iling.crypto.SealedEnvelope}.
 * Zero reflection dependency (R8/ProGuard safe across all Android versions).
 */
public final class ProtocolPayload {
    private static final byte VERSION = 0x02;

    private final MessageKind kind;
    private final String targetMessageId;
    private final String senderAlias;
    private final String senderHandle;
    private final String groupId;
    private final String groupName;
    private final long groupAdminBurnLimitMs;
    private final String body;

    public ProtocolPayload(
            MessageKind kind,
            String targetMessageId,
            String senderAlias,
            String senderHandle,
            String groupId,
            String groupName,
            long groupAdminBurnLimitMs,
            String body
    ) {
        this.kind = kind;
        this.targetMessageId = nonNull(targetMessageId);
        this.senderAlias = nonNull(senderAlias);
        this.senderHandle = nonNull(senderHandle);
        this.groupId = nonNull(groupId);
        this.groupName = nonNull(groupName);
        this.groupAdminBurnLimitMs = groupAdminBurnLimitMs;
        this.body = nonNull(body);
    }

    public MessageKind getKind() { return kind; }
    public String getTargetMessageId() { return targetMessageId; }
    public String getSenderAlias() { return senderAlias; }
    public String getSenderHandle() { return senderHandle; }
    public String getGroupId() { return groupId; }
    public String getGroupName() { return groupName; }
    public long getGroupAdminBurnLimitMs() { return groupAdminBurnLimitMs; }
    public String getBody() { return body; }

    public byte[] encode() {
        byte[] targetB = utf8(targetMessageId);
        byte[] aliasB = utf8(senderAlias);
        byte[] handleB = utf8(senderHandle);
        byte[] groupIdB = utf8(groupId);
        byte[] groupNameB = utf8(groupName);
        byte[] bodyB = utf8(body);

        int size = 2 + 8 + 4 * 6
                + targetB.length + aliasB.length + handleB.length
                + groupIdB.length + groupNameB.length + bodyB.length;

        ByteBuffer buf = ByteBuffer.allocate(size);
        buf.put(VERSION);
        buf.put(kind.getCode());
        putString(buf, targetB);
        putString(buf, aliasB);
        putString(buf, handleB);
        putString(buf, groupIdB);
        putString(buf, groupNameB);
        buf.putLong(groupAdminBurnLimitMs);
        putString(buf, bodyB);
        return buf.array();
    }

    public static ProtocolPayload decode(byte[] bytes) {
        if (bytes == null || bytes.length < 2) {
            throw new IllegalArgumentException("Payload too short");
        }
        ByteBuffer buf = ByteBuffer.wrap(bytes);
        byte version = buf.get();
        if (version != VERSION) {
            throw new IllegalArgumentException("Unsupported payload version: " + version);
        }
        MessageKind kind = MessageKind.fromCode(buf.get());
        String target = getString(buf);
        String alias = getString(buf);
        String handle = getString(buf);
        String groupId = getString(buf);
        String groupName = getString(buf);
        if (buf.remaining() < 8) {
            throw new IllegalArgumentException("Truncated payload");
        }
        long adminBurnLimit = buf.getLong();
        String body = getString(buf);
        return new ProtocolPayload(kind, target, alias, handle, groupId, groupName, adminBurnLimit, body);
    }

    private static String nonNull(String s) {
        return s == null ? "" : s;
    }

    private static byte[] utf8(String s) {
        return s.getBytes(StandardCharsets.UTF_8);
    }

    private static void putString(ByteBuffer buf, byte[] data) {
        buf.putInt(data.length);
        buf.put(data);
    }

    private static String getString(ByteBuffer buf) {
        if (buf.remaining() < 4) {
            throw new IllegalArgumentException("Truncated string length");
        }
        int len = buf.getInt();
        if (len < 0 || len > buf.remaining()) {
            throw new IllegalArgumentException("Invalid string length: " + len);
        }
        byte[] data = new byte[len];
        buf.get(data);
        return new String(data, StandardCharsets.UTF_8);
    }
}
