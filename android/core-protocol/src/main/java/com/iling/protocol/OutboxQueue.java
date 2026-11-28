package com.iling.protocol;

import com.iling.crypto.SealedEnvelope;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

/**
 * Delay-Tolerant Network (DTN) store-and-forward outbox queue with exponential backoff and TTL pruning.
 */
public final class OutboxQueue {
    public static final class OutboxItem {
        private final SealedEnvelope envelope;
        private final long expiresAtMs;
        private int attempts;
        private long nextAttemptAtMs;

        public OutboxItem(SealedEnvelope envelope, long createdAtMs, long burnDurationMs) {
            this.envelope = envelope;
            this.expiresAtMs = createdAtMs + Math.max(1_000L, burnDurationMs);
            this.attempts = 0;
            this.nextAttemptAtMs = createdAtMs;
        }

        public SealedEnvelope getEnvelope() { return envelope; }
        public long getExpiresAtMs() { return expiresAtMs; }
        public int getAttempts() { return attempts; }
        public long getNextAttemptAtMs() { return nextAttemptAtMs; }

        void recordFailure(long nowMs, long baseBackoffMs, long maxBackoffMs) {
            attempts++;
            long delay = Math.min(maxBackoffMs, baseBackoffMs << Math.min(attempts - 1, 10));
            this.nextAttemptAtMs = nowMs + delay;
        }
    }

    private final List<OutboxItem> queue = new ArrayList<>();
    private final long baseBackoffMs;
    private final long maxBackoffMs;

    public OutboxQueue(long baseBackoffMs, long maxBackoffMs) {
        this.baseBackoffMs = Math.max(250L, baseBackoffMs);
        this.maxBackoffMs = Math.max(this.baseBackoffMs, maxBackoffMs);
    }

    public synchronized void enqueue(SealedEnvelope envelope, long nowMs, long burnDurationMs) {
        queue.add(new OutboxItem(envelope, nowMs, burnDurationMs));
    }

    public synchronized List<SealedEnvelope> pollReady(long nowMs) {
        pruneExpiredLocked(nowMs);
        List<SealedEnvelope> ready = new ArrayList<>();
        for (OutboxItem item : queue) {
            if (item.getNextAttemptAtMs() <= nowMs) {
                ready.add(item.getEnvelope());
            }
        }
        return ready;
    }

    public synchronized void markDelivered(String messageId) {
        Iterator<OutboxItem> it = queue.iterator();
        while (it.hasNext()) {
            if (it.next().getEnvelope().getId().equals(messageId)) {
                it.remove();
            }
        }
    }

    public synchronized void markFailed(String messageId, long nowMs) {
        for (OutboxItem item : queue) {
            if (item.getEnvelope().getId().equals(messageId)) {
                item.recordFailure(nowMs, baseBackoffMs, maxBackoffMs);
            }
        }
        pruneExpiredLocked(nowMs);
    }

    public synchronized int size() {
        return queue.size();
    }

    public synchronized int pruneExpired(long nowMs) {
        return pruneExpiredLocked(nowMs);
    }

    private int pruneExpiredLocked(long nowMs) {
        int removed = 0;
        Iterator<OutboxItem> it = queue.iterator();
        while (it.hasNext()) {
            if (it.next().getExpiresAtMs() <= nowMs) {
                it.remove();
                removed++;
            }
        }
        return removed;
    }
}
