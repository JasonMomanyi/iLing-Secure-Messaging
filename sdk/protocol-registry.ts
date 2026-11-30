export type CipherSuiteId = 'X25519-HKDF-SHA256-AES256GCM' | 'ED25519-SHA256-V2';

export interface ProtocolFrameSpec {
  readonly code: number;
  readonly name: string;
  readonly requiresSignature: boolean;
  readonly maxPayloadBytes: number;
  readonly defaultTtlMs: number;
}

export interface DiagnosticCodeEntry {
  readonly code: string;
  readonly severity: 'info' | 'warn' | 'error' | 'critical';
  readonly transport: 'relay' | 'ble' | 'lan' | 'audio' | 'crypto' | 'payment';
  readonly message: string;
}

export const CIPHER_SUITES: readonly CipherSuiteId[] = [
  'X25519-HKDF-SHA256-AES256GCM',
  'ED25519-SHA256-V2',
];

export const PROTOCOL_FRAMES: readonly ProtocolFrameSpec[] = [
  { code: 1, name: 'DIRECT_CHAT', requiresSignature: true, maxPayloadBytes: 65536, defaultTtlMs: 3600000 },
  { code: 2, name: 'GROUP_CHAT', requiresSignature: true, maxPayloadBytes: 65536, defaultTtlMs: 3600000 },
  { code: 3, name: 'DELIVERY_ACK', requiresSignature: true, maxPayloadBytes: 2048, defaultTtlMs: 120000 },
  { code: 4, name: 'READ_ACK', requiresSignature: true, maxPayloadBytes: 2048, defaultTtlMs: 120000 },
  { code: 5, name: 'BURN_NOTIFY', requiresSignature: true, maxPayloadBytes: 2048, defaultTtlMs: 120000 },
  { code: 6, name: 'SCREENSHOT_ALERT', requiresSignature: true, maxPayloadBytes: 4096, defaultTtlMs: 30000 },
  { code: 7, name: 'HANDSHAKE_HELLO', requiresSignature: true, maxPayloadBytes: 4096, defaultTtlMs: 60000 },
  { code: 8, name: 'REACTION', requiresSignature: true, maxPayloadBytes: 1024, defaultTtlMs: 600000 },
  { code: 9, name: 'PRESENCE_PING', requiresSignature: true, maxPayloadBytes: 1024, defaultTtlMs: 30000 },
  { code: 10, name: 'PRESENCE_PONG', requiresSignature: true, maxPayloadBytes: 1024, defaultTtlMs: 30000 },
  { code: 11, name: 'FILE_OFFER', requiresSignature: true, maxPayloadBytes: 655360, defaultTtlMs: 3600000 },
];

export function resolveFrameSpec(code: number): ProtocolFrameSpec | undefined {
  return PROTOCOL_FRAMES.find((frame) => frame.code === code);
}
