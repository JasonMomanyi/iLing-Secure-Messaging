package com.iling.protocol;

/**
 * Validates ephemeral burn policy compliance for direct and group channels.
 */
public final class GroupPolicyValidator {
    private GroupPolicyValidator() {}

    /**
     * @param adminBurnLimitMs 0 or negative means unlimited; positive enforces strict upper bound.
     * @param messageExpiryMs  requested message lifespan in milliseconds.
     * @return true if compliant with group policy.
     */
    public static boolean isCompliant(long adminBurnLimitMs, long messageExpiryMs) {
        if (messageExpiryMs <= 0L) {
            return false;
        }
        if (adminBurnLimitMs > 0L && messageExpiryMs > adminBurnLimitMs) {
            return false;
        }
        return true;
    }

    /**
     * Clamps a requested expiry duration so incoming or auto-remediated payloads never exceed policy.
     */
    public static long clampToLimit(long adminBurnLimitMs, long requestedExpiryMs) {
        long positive = Math.max(1_000L, requestedExpiryMs);
        if (adminBurnLimitMs > 0L) {
            return Math.min(positive, adminBurnLimitMs);
        }
        return positive;
    }
}
