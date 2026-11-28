package com.iling.protocol;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Thread-safe bounded LRU packet deduplication filter with hop-TTL checks for BLE/LAN mesh flooding.
 */
public final class PacketDeduplicator {
    private final Map<String, Long> seen;
    private final int maxHops;

    public PacketDeduplicator(int maxEntries, int maxHops) {
        if (maxEntries <= 0) throw new IllegalArgumentException("maxEntries must be > 0");
        if (maxHops <= 0) throw new IllegalArgumentException("maxHops must be > 0");
        this.maxHops = maxHops;
        this.seen = Collections.synchronizedMap(new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, Long> eldest) {
                return size() > maxEntries;
            }
        });
    }

    /**
     * Marks packet as seen if unseen and returns true when the packet should be processed/relayed.
     */
    public boolean markAndCheck(String packetId, int currentHop, long nowMs) {
        if (packetId == null || packetId.isBlank() || currentHop < 0 || currentHop > maxHops) {
            return false;
        }
        synchronized (seen) {
            if (seen.containsKey(packetId)) {
                return false;
            }
            seen.put(packetId, nowMs);
            return true;
        }
    }

    public boolean canRelayFurther(int currentHop) {
        return currentHop + 1 <= maxHops;
    }

    public int size() {
        synchronized (seen) {
            return seen.size();
        }
    }
}
