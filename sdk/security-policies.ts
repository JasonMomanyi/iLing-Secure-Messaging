export interface ApiLevelPermissionRule {
  readonly apiLevel: number;
  readonly androidVersion: string;
  readonly requiresRuntimeBle: boolean;
  readonly requiresNearbyWifi: boolean;
  readonly supportsScreenCaptureCallback: boolean;
  readonly usesKeystoreStrongBoxCandidate: boolean;
}

export const ANDROID_API_RULES: readonly ApiLevelPermissionRule[] = [
  { apiLevel: 21, androidVersion: '5.0', requiresRuntimeBle: false, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: false },
  { apiLevel: 22, androidVersion: '5.1', requiresRuntimeBle: false, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: false },
  { apiLevel: 23, androidVersion: '6.0', requiresRuntimeBle: false, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: false },
  { apiLevel: 24, androidVersion: '7.0', requiresRuntimeBle: false, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: false },
  { apiLevel: 25, androidVersion: '7.1', requiresRuntimeBle: false, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: false },
  { apiLevel: 26, androidVersion: '8.0', requiresRuntimeBle: false, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: false },
  { apiLevel: 27, androidVersion: '8.1', requiresRuntimeBle: false, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: false },
  { apiLevel: 28, androidVersion: '9', requiresRuntimeBle: false, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: true },
  { apiLevel: 29, androidVersion: '10', requiresRuntimeBle: false, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: true },
  { apiLevel: 30, androidVersion: '11', requiresRuntimeBle: false, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: true },
  { apiLevel: 31, androidVersion: '12', requiresRuntimeBle: true, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: true },
  { apiLevel: 32, androidVersion: '12L', requiresRuntimeBle: true, requiresNearbyWifi: false, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: true },
  { apiLevel: 33, androidVersion: '13', requiresRuntimeBle: true, requiresNearbyWifi: true, supportsScreenCaptureCallback: false, usesKeystoreStrongBoxCandidate: true },
  { apiLevel: 34, androidVersion: '14', requiresRuntimeBle: true, requiresNearbyWifi: true, supportsScreenCaptureCallback: true, usesKeystoreStrongBoxCandidate: true },
  { apiLevel: 35, androidVersion: '15', requiresRuntimeBle: true, requiresNearbyWifi: true, supportsScreenCaptureCallback: true, usesKeystoreStrongBoxCandidate: true },
  { apiLevel: 36, androidVersion: '16', requiresRuntimeBle: true, requiresNearbyWifi: true, supportsScreenCaptureCallback: true, usesKeystoreStrongBoxCandidate: true },
];

export function getPolicyForSdkInt(sdkInt: number): ApiLevelPermissionRule {
  return ANDROID_API_RULES.find((r) => r.apiLevel === sdkInt) || ANDROID_API_RULES[ANDROID_API_RULES.length - 1];
}
