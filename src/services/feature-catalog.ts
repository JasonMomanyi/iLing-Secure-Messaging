export type FeatureTier = 'free' | 'pro' | 'max';

export type FeatureId =
  | 'live_ping_pong'
  | 'ephemeral_file_base'
  | 'fire_burn_sweep'
  | 'privacy_browser_base'
  | 'safety_number_shield'
  | 'tor_onion_gateway'
  | 'custom_proxy_relay'
  | 'large_file_pro'
  | 'exif_image_scrub'
  | 'stealth_burn_timers'
  | 'decoy_vault_lock'
  | 'priority_sync_padding'
  | 'secret_vault_folder'
  | 'silent_send'
  | 'identity_key_rotation'
  | 'backup_relay_failover'
  | 'max_file_tier'
  | 'active_priority_support';

export interface FeatureSpec {
  id: FeatureId;
  tier: FeatureTier;
  title: string;
  summary: string;
}

export const FILE_LIMIT_BYTES = {
  free: 131072, // 128 KB
  pro: 393216,  // 384 KB
  max: 655360,  // 640 KB
} as const;

export const FEATURE_CATALOG: readonly FeatureSpec[] = [
  { id: 'live_ping_pong', tier: 'free', title: 'Live Presence Ping/Pong', summary: 'Verify peer responsiveness before sending sensitive files' },
  { id: 'ephemeral_file_base', tier: 'free', title: 'Ephemeral File Share (128 KB)', summary: 'Encrypted auto-burning file transfers' },
  { id: 'fire_burn_sweep', tier: 'free', title: 'Instant Fire Burn', summary: 'Animated flame sweep destroying chat and files immediately' },
  { id: 'privacy_browser_base', tier: 'free', title: 'Inbuilt Privacy Browser', summary: 'Mozilla/Brave tracker cleaner, HTTPS upgrade & instant burn' },
  { id: 'safety_number_shield', tier: 'free', title: 'Signal-Grade E2EE Core', summary: 'X25519 + Ed25519 + AES-GCM + screenshot focus shield' },

  { id: 'tor_onion_gateway', tier: 'pro', title: 'Tor & .onion Relay Support', summary: 'Route relay links through Tor / Android Orbot handoff' },
  { id: 'custom_proxy_relay', tier: 'pro', title: 'Custom Relay Proxy Endpoint', summary: 'Point web transport to custom hardened proxy mirrors' },
  { id: 'large_file_pro', tier: 'pro', title: 'Pro File Share (384 KB) + View-Once', summary: 'Larger auto-burn files and view-once attachment locks' },
  { id: 'exif_image_scrub', tier: 'pro', title: 'Client Image EXIF Scrubber', summary: 'Canvas re-encode strips GPS and camera metadata pre-send' },
  { id: 'stealth_burn_timers', tier: 'pro', title: 'Stealth 5s / 10s & 30d Timers', summary: 'Flash expiration and 30-day archive options' },
  { id: 'decoy_vault_lock', tier: 'pro', title: 'One-Tap Decoy Scratchpad', summary: 'Instantly veil messages behind a focus timer screen' },
  { id: 'priority_sync_padding', tier: 'pro', title: '1.2s Sync & 256B Padding', summary: 'Fast polling and fixed-size ciphertext padding' },

  { id: 'max_file_tier', tier: 'max', title: 'Max File Share (640 KB)', summary: 'Maximum D1-safe encrypted file payload allowance' },
  { id: 'secret_vault_folder', tier: 'max', title: 'PIN-Locked Secret Vault', summary: 'Shielded conversation folder protected by local PIN' },
  { id: 'silent_send', tier: 'max', title: 'Silent Send Mode', summary: 'Send messages without triggering receiver alerts' },
  { id: 'identity_key_rotation', tier: 'max', title: 'Session Key Rotation', summary: 'Rotate X25519 + Ed25519 keys for forward secrecy' },
  { id: 'backup_relay_failover', tier: 'max', title: 'Backup Relay Failover', summary: 'Automatic secondary relay fallback if primary drops' },
  { id: 'active_priority_support', tier: 'max', title: 'Active Priority Support', summary: 'Direct encrypted developer support tickets all year' },
];

export function hasFeatureAccess(currentTier: FeatureTier, feature: FeatureId): boolean {
  const spec = FEATURE_CATALOG.find((f) => f.id === feature);
  if (!spec) return true;
  if (spec.tier === 'free') return true;
  if (spec.tier === 'pro') return currentTier === 'pro' || currentTier === 'max';
  return currentTier === 'max';
}

export function maxFileBytesForTier(currentTier: FeatureTier): number {
  return FILE_LIMIT_BYTES[currentTier];
}
