import { Injectable } from '@angular/core';
import { ed25519, x25519 } from '@noble/curves/ed25519.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import QRCode from 'qrcode';

export enum MessageKind {
  DIRECT_CHAT = 1,
  GROUP_CHAT = 2,
  DELIVERY_ACK = 3,
  READ_ACK = 4,
  BURN_NOTIFY = 5,
  SCREENSHOT_ALERT = 6,
  HANDSHAKE_HELLO = 7,
  REACTION = 8,
  PRESENCE_PING = 9,
  PRESENCE_PONG = 10,
  FILE_OFFER = 11,
}

export interface PeerIdentity {
  x25519Public: Uint8Array;
  ed25519Public: Uint8Array;
  x25519Base64: string;
  ed25519Base64: string;
  recipientHash: string;
  fingerprint: string;
}

export interface LocalIdentity extends PeerIdentity {
  x25519Private: Uint8Array;
  ed25519Private: Uint8Array;
}

export interface ProtocolPayload {
  kind: MessageKind;
  targetMessageId: string;
  senderAlias: string;
  senderHandle: string;
  groupId: string;
  groupName: string;
  groupAdminBurnLimitMs: number;
  body: string;
}

export interface SealedEnvelope {
  id: string;
  recipient_hash: string;
  encrypted_blob: string;
  iv: string;
  session_key: string;
  sender_fp: string;
  ttl: number;
  created_at?: number;
}

export interface OpenedPacket {
  messageId: string;
  sender: PeerIdentity;
  timestampMs: number;
  burnDurationMs: number;
  payload: ProtocolPayload;
}

export interface PairingBundle {
  alias: string;
  handle: string;
  peer: PeerIdentity;
  endpointHint: string;
}

const STORAGE_ID_KEY = 'iling_id_v2_json';
const HEADER_PREFIX = 'v2:';
const HKDF_INFO = new TextEncoder().encode('iLing-E2EE-v2');
const AAD_MAGIC = new TextEncoder().encode('iLing-v2');
const SAFETY_PREFIX = new TextEncoder().encode('iLing-Safety-v2');
const BACKUP_MAGIC = new TextEncoder().encode('ILBK');

@Injectable({
  providedIn: 'root',
})
export class CryptoService {
  private identity: LocalIdentity | null = null;
  private initPromise: Promise<LocalIdentity> | null = null;

  async initialize(): Promise<LocalIdentity> {
    if (this.identity) return this.identity;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.loadOrCreateIdentity();
    return this.initPromise;
  }

  private async loadOrCreateIdentity(): Promise<LocalIdentity> {
    try {
      const saved = localStorage.getItem(STORAGE_ID_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.xPriv && parsed?.edPriv) {
          const id = this.buildLocalIdentity(
            this.fromBase64(parsed.xPriv),
            this.fromBase64(parsed.edPriv)
          );
          this.identity = id;
          return id;
        }
      }
    } catch {
      // Regenerate cleanly if storage corrupted
    }

    const xKeys = x25519.keygen();
    const edKeys = ed25519.keygen();
    const fresh = this.buildLocalIdentity(xKeys.secretKey, edKeys.secretKey);
    this.saveLocalIdentity(fresh);
    return fresh;
  }

  private saveLocalIdentity(id: LocalIdentity): void {
    this.identity = id;
    localStorage.setItem(
      STORAGE_ID_KEY,
      JSON.stringify({
        v: 2,
        xPriv: this.toBase64(id.x25519Private),
        edPriv: this.toBase64(id.ed25519Private),
      })
    );
  }

  private buildLocalIdentity(xPriv: Uint8Array, edPriv: Uint8Array): LocalIdentity {
    const xPub = x25519.getPublicKey(xPriv);
    const edPub = ed25519.getPublicKey(edPriv);
    const peer = this.buildPeerIdentity(xPub, edPub);
    return {
      ...peer,
      x25519Private: new Uint8Array(xPriv),
      ed25519Private: new Uint8Array(edPriv),
    };
  }

  buildPeerIdentity(xPub: Uint8Array, edPub: Uint8Array): PeerIdentity {
    if (xPub.length !== 32 || edPub.length !== 32) {
      throw new Error('Public keys must be 32 bytes each');
    }
    if (this.isAllZeros(xPub)) {
      throw new Error('Rejected all-zero X25519 public key');
    }
    const recipientHash = this.toHex(sha256(xPub));
    const fpHash = this.toHex(sha256(this.concat(edPub, xPub))).toUpperCase();
    const fingerprint = `${fpHash.slice(0, 4)}-${fpHash.slice(4, 8)}-${fpHash.slice(8, 12)}-${fpHash.slice(12, 16)}`;
    return {
      x25519Public: new Uint8Array(xPub),
      ed25519Public: new Uint8Array(edPub),
      x25519Base64: this.toBase64(xPub),
      ed25519Base64: this.toBase64(edPub),
      recipientHash,
      fingerprint,
    };
  }

  peerFromBase64(xB64: string, edB64: string): PeerIdentity {
    return this.buildPeerIdentity(this.fromBase64(xB64), this.fromBase64(edB64));
  }

  async getPublicKeyFingerprint(): Promise<string> {
    return (await this.initialize()).fingerprint;
  }

  async getRecipientHash(): Promise<string> {
    return (await this.initialize()).recipientHash;
  }

  async rotateIdentity(): Promise<LocalIdentity> {
    const xKeys = x25519.keygen();
    const edKeys = ed25519.keygen();
    const fresh = this.buildLocalIdentity(xKeys.secretKey, edKeys.secretKey);
    this.saveLocalIdentity(fresh);
    this.initPromise = Promise.resolve(fresh);
    return fresh;
  }

  encodeRichBody(
    text: string,
    opts?: { replyToId?: string; replyToAlias?: string; replyToSnippet?: string; silent?: boolean; padBlockBytes?: number }
  ): string {
    const safeText = text || '';
    const replyId = (opts?.replyToId || '').trim();
    const silent = Boolean(opts?.silent);
    const padBlock = opts?.padBlockBytes || 0;
    if (!replyId && !silent && padBlock <= 0) return safeText;

    const params = new URLSearchParams();
    if (replyId) {
      params.set('r', replyId);
      params.set('a', opts?.replyToAlias || '');
      params.set('q', (opts?.replyToSnippet || '').slice(0, 90));
    }
    if (silent) params.set('s', '1');

    const encodeHeader = (q: string) => `::tg1::${this.toBase64(new TextEncoder().encode(q))}\n${safeText}`;
    let out = encodeHeader(params.toString());
    if (padBlock > 0) {
      const len = new TextEncoder().encode(out).length;
      const rem = len % padBlock;
      const needed = rem === 0 ? 0 : padBlock - rem;
      const padChars = Math.max(0, Math.floor((needed * 3) / 4));
      if (padChars > 0) {
        params.set('p', 'x'.repeat(padChars));
        out = encodeHeader(params.toString());
      }
    }
    return out;
  }

  decodeRichBody(raw: string): { text: string; replyToId: string; replyToAlias: string; replyToSnippet: string; silent: boolean } {
    if (!raw || !raw.startsWith('::tg1::')) {
      return { text: raw || '', replyToId: '', replyToAlias: '', replyToSnippet: '', silent: false };
    }
    const nl = raw.indexOf('\n');
    if (nl < 0) return { text: raw, replyToId: '', replyToAlias: '', replyToSnippet: '', silent: false };
    try {
      const b64 = raw.slice(7, nl);
      const query = new TextDecoder().decode(this.fromBase64(b64));
      const params = new URLSearchParams(query);
      return {
        text: raw.slice(nl + 1),
        replyToId: params.get('r') || '',
        replyToAlias: params.get('a') || '',
        replyToSnippet: params.get('q') || '',
        silent: params.get('s') === '1',
      };
    } catch {
      return { text: raw, replyToId: '', replyToAlias: '', replyToSnippet: '', silent: false };
    }
  }

  async encodeFileOffer(fileName: string, mimeType: string, viewOnce: boolean, bytes: Uint8Array): Promise<{ wireBody: string; sha256Hex: string }> {
    const cleanName = (fileName || 'file.bin').replace(/[\\/:*?"<>|\r\n]/g, '_').trim().slice(0, 100) || 'file.bin';
    const digest = await crypto.subtle.digest('SHA-256', this.asArrayBuffer(bytes));
    const sha256Hex = this.toHex(new Uint8Array(digest));
    const params = new URLSearchParams();
    params.set('n', cleanName);
    params.set('m', mimeType || 'application/octet-stream');
    params.set('s', String(bytes.length));
    params.set('h', sha256Hex);
    params.set('v', viewOnce ? '1' : '0');
    const metaB64 = this.toBase64(new TextEncoder().encode(params.toString()));
    const dataB64 = this.toBase64(bytes);
    return { wireBody: `::file1::${metaB64}\n${dataB64}`, sha256Hex };
  }

  async decodeFileOffer(rawBody: string): Promise<{
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    sha256Hex: string;
    viewOnce: boolean;
    bytes: Uint8Array;
  }> {
    if (!rawBody || !rawBody.startsWith('::file1::')) {
      throw new Error('Not a valid file envelope');
    }
    const nl = rawBody.indexOf('\n');
    if (nl < 0) throw new Error('Malformed file header');
    const metaStr = new TextDecoder().decode(this.fromBase64(rawBody.slice(9, nl)));
    const params = new URLSearchParams(metaStr);
    const bytes = this.fromBase64(rawBody.slice(nl + 1).trim());
    const expectedSize = parseInt(params.get('s') || '-1', 10);
    if (expectedSize >= 0 && bytes.length !== expectedSize) {
      throw new Error('File byte length mismatch');
    }
    const digest = await crypto.subtle.digest('SHA-256', this.asArrayBuffer(bytes));
    const actualHash = this.toHex(new Uint8Array(digest));
    const expectedHash = (params.get('h') || '').toLowerCase();
    if (expectedHash && expectedHash !== actualHash) {
      throw new Error('File SHA-256 mismatch');
    }
    return {
      fileName: (params.get('n') || 'file.bin').replace(/[\\/:*?"<>|\r\n]/g, '_'),
      mimeType: params.get('m') || 'application/octet-stream',
      sizeBytes: bytes.length,
      sha256Hex: actualHash,
      viewOnce: params.get('v') === '1',
      bytes,
    };
  }

  async getPairingUri(alias: string, handle: string, endpointHint: string): Promise<string> {
    const me = await this.initialize();
    const params = new URLSearchParams();
    params.set('n', (alias || 'Operative').trim());
    params.set('h', (handle || '@operative').trim());
    params.set('x', this.toBase64Url(me.x25519Public));
    params.set('ed', this.toBase64Url(me.ed25519Public));
    if (endpointHint.trim()) {
      params.set('ep', endpointHint.trim());
    }
    return `iling://v1/pair?${params.toString()}`;
  }

  parsePairingInput(rawInput: string): PairingBundle {
    let trimmed = (rawInput || '').trim();
    if (!trimmed) throw new Error('Empty pairing input');

    // Support both shareable https://.../?pair=... URLs and raw iling://v1/pair?... links
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      const nested = url.searchParams.get('pair');
      if (nested) {
        trimmed = nested;
      }
    }

    if (!trimmed.startsWith('iling://v1/pair?')) {
      throw new Error('Expected an iling://v1/pair?... URI or share link');
    }
    const query = trimmed.slice('iling://v1/pair?'.length);
    const params = new URLSearchParams(query);
    const x = params.get('x');
    const ed = params.get('ed');
    if (!x || !ed) {
      throw new Error('Pairing URI missing X25519 or Ed25519 public key');
    }
    const peer = this.buildPeerIdentity(this.fromBase64Url(x), this.fromBase64Url(ed));
    return {
      alias: params.get('n') || `Peer ${peer.fingerprint.slice(0, 4)}`,
      handle: params.get('h') || '@peer',
      peer,
      endpointHint: params.get('ep') || '',
    };
  }

  async generateQrDataUrl(content: string): Promise<string> {
    return await QRCode.toDataURL(content, {
      width: 240,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    });
  }

  async computeSafetyNumber(peer: PeerIdentity): Promise<string> {
    const me = await this.initialize();
    const mine = this.concat(me.ed25519Public, me.x25519Public);
    const theirs = this.concat(peer.ed25519Public, peer.x25519Public);
    const ordered =
      this.compareLex(mine, theirs) <= 0
        ? this.concat(SAFETY_PREFIX, mine, theirs)
        : this.concat(SAFETY_PREFIX, theirs, mine);

    let block = new Uint8Array(sha256(ordered));
    const parts: string[] = [];
    for (let i = 0; i < 12; i++) {
      if (i > 0 && i % 6 === 0) {
        block = new Uint8Array(sha256(block));
      }
      const offset = (i % 6) * 5;
      let val = 0n;
      for (let b = 0; b < 5; b++) {
        val = (val << 8n) | BigInt(block[(offset + b) % block.length]);
      }
      const five = (val % 100000n).toString().padStart(5, '0');
      parts.push(five);
    }
    return `${parts.slice(0, 4).join(' ')}\n${parts.slice(4, 8).join(' ')}\n${parts.slice(8, 12).join(' ')}`;
  }

  async sealPayload(
    messageId: string,
    recipient: PeerIdentity,
    payload: ProtocolPayload,
    timestampMs: number,
    burnDurationMs: number
  ): Promise<SealedEnvelope> {
    const me = await this.initialize();
    const eph = x25519.keygen();
    const sharedSecret = x25519.getSharedSecret(eph.secretKey, recipient.x25519Public);
    if (this.isAllZeros(sharedSecret)) {
      throw new Error('ECDH produced weak all-zero secret');
    }

    const salt = this.concat(eph.publicKey, recipient.x25519Public);
    const aesKeyBytes = hkdf(sha256, sharedSecret, salt, HKDF_INFO, 32);

    const ttlSeconds = Math.max(1, Math.ceil(burnDurationMs / 1000));
    const aad = this.buildAad(messageId, recipient.recipientHash, eph.publicKey, ttlSeconds);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const payloadBytes = this.encodeProtocolPayload(payload);

    const signInput = this.buildSignatureInput(
      aad,
      me.ed25519Public,
      me.x25519Public,
      timestampMs,
      burnDurationMs,
      payloadBytes
    );
    const signature = ed25519.sign(signInput, me.ed25519Private);

    const innerSize = 1 + 32 + 32 + 8 + 8 + 4 + payloadBytes.length + 64;
    const inner = new Uint8Array(innerSize);
    const dv = new DataView(inner.buffer);
    let pos = 0;
    inner[pos++] = 0x02;
    inner.set(me.ed25519Public, pos); pos += 32;
    inner.set(me.x25519Public, pos); pos += 32;
    dv.setBigInt64(pos, BigInt(timestampMs), false); pos += 8;
    dv.setBigInt64(pos, BigInt(burnDurationMs), false); pos += 8;
    dv.setInt32(pos, payloadBytes.length, false); pos += 4;
    inner.set(payloadBytes, pos); pos += payloadBytes.length;
    inner.set(signature, pos);

    const aesKey = await crypto.subtle.importKey(
      'raw',
      this.asArrayBuffer(aesKeyBytes),
      { name: 'AES-GCM' },
      false,
      ['encrypt']
    );
    const ciphertext = new Uint8Array(
      await crypto.subtle.encrypt(
        {
          name: 'AES-GCM',
          iv: this.asArrayBuffer(iv),
          additionalData: this.asArrayBuffer(aad),
          tagLength: 128,
        },
        aesKey,
        this.asArrayBuffer(inner)
      )
    );

    return {
      id: messageId,
      recipient_hash: recipient.recipientHash,
      encrypted_blob: this.toBase64(ciphertext),
      iv: this.toBase64(iv),
      session_key: HEADER_PREFIX + this.toBase64(eph.publicKey),
      sender_fp: 'SEALED',
      ttl: ttlSeconds,
    };
  }

  async unsealEnvelope(envelope: SealedEnvelope): Promise<OpenedPacket> {
    const me = await this.initialize();
    const header = envelope.session_key || '';
    if (!header.startsWith(HEADER_PREFIX)) {
      throw new Error('Unsupported or unauthenticated envelope header');
    }
    const ephPub = this.fromBase64(header.slice(HEADER_PREFIX.length));
    if (ephPub.length !== 32 || this.isAllZeros(ephPub)) {
      throw new Error('Invalid ephemeral X25519 public key');
    }
    if (envelope.recipient_hash.toLowerCase() !== me.recipientHash.toLowerCase()) {
      throw new Error('Envelope recipient_hash mismatch');
    }

    const sharedSecret = x25519.getSharedSecret(me.x25519Private, ephPub);
    if (this.isAllZeros(sharedSecret)) {
      throw new Error('ECDH produced weak all-zero secret');
    }

    const salt = this.concat(ephPub, me.x25519Public);
    const aesKeyBytes = hkdf(sha256, sharedSecret, salt, HKDF_INFO, 32);
    const ttlSeconds = envelope.ttl || 86400;
    const aad = this.buildAad(envelope.id, me.recipientHash, ephPub, ttlSeconds);
    const iv = this.fromBase64(envelope.iv);
    const ciphertext = this.fromBase64(envelope.encrypted_blob);

    const aesKey = await crypto.subtle.importKey(
      'raw',
      this.asArrayBuffer(aesKeyBytes),
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );
    const plaintext = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: this.asArrayBuffer(iv),
          additionalData: this.asArrayBuffer(aad),
          tagLength: 128,
        },
        aesKey,
        this.asArrayBuffer(ciphertext)
      )
    );

    if (plaintext.length < 1 + 32 + 32 + 8 + 8 + 4 + 64 || plaintext[0] !== 0x02) {
      throw new Error('Malformed inner frame');
    }

    const dv = new DataView(plaintext.buffer, plaintext.byteOffset, plaintext.byteLength);
    let pos = 1;
    const senderEdPub = plaintext.slice(pos, pos + 32); pos += 32;
    const senderXPub = plaintext.slice(pos, pos + 32); pos += 32;
    const timestampMs = Number(dv.getBigInt64(pos, false)); pos += 8;
    const burnDurationMs = Number(dv.getBigInt64(pos, false)); pos += 8;
    const payloadLen = dv.getInt32(pos, false); pos += 4;
    if (payloadLen < 0 || pos + payloadLen + 64 !== plaintext.length) {
      throw new Error('Corrupted inner payload length');
    }
    const payloadBytes = plaintext.slice(pos, pos + payloadLen); pos += payloadLen;
    const signature = plaintext.slice(pos, pos + 64);

    const signInput = this.buildSignatureInput(
      aad,
      senderEdPub,
      senderXPub,
      timestampMs,
      burnDurationMs,
      payloadBytes
    );
    if (!ed25519.verify(signature, signInput, senderEdPub, { zip215: false })) {
      throw new Error('Invalid Ed25519 sender signature');
    }

    const sender = this.buildPeerIdentity(senderXPub, senderEdPub);
    const payload = this.decodeProtocolPayload(payloadBytes);
    return {
      messageId: envelope.id,
      sender,
      timestampMs,
      burnDurationMs,
      payload,
    };
  }

  /**
   * Compact binary MeshFrame codec identical to Java ProtocolCodec.encodeMeshFrame / decodeMeshFrame.
   */
  encodeMeshFrame(hopCount: number, env: SealedEnvelope): Uint8Array {
    const enc = new TextEncoder();
    const idB = enc.encode(env.id);
    const rhB = enc.encode(env.recipient_hash);
    const blobB = enc.encode(env.encrypted_blob);
    const ivB = enc.encode(env.iv);
    const hdrB = enc.encode(env.session_key);

    const total = 4 + 8 + 20 + idB.length + rhB.length + blobB.length + ivB.length + hdrB.length;
    const out = new Uint8Array(total);
    const dv = new DataView(out.buffer);
    let pos = 0;
    out[pos++] = 0x49; // 'I'
    out[pos++] = 0x4c; // 'L'
    out[pos++] = 0x02;
    out[pos++] = hopCount & 0xff;
    dv.setBigInt64(pos, BigInt(env.ttl || 86400), false); pos += 8;

    for (const chunk of [idB, rhB, blobB, ivB, hdrB]) {
      dv.setInt32(pos, chunk.length, false); pos += 4;
      out.set(chunk, pos); pos += chunk.length;
    }
    return out;
  }

  decodeMeshFrame(frame: Uint8Array): { hopCount: number; envelope: SealedEnvelope } {
    if (frame.length < 12 || frame[0] !== 0x49 || frame[1] !== 0x4c || frame[2] !== 0x02) {
      throw new Error('Invalid iLing mesh frame');
    }
    const dv = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
    const dec = new TextDecoder();
    let pos = 3;
    const hopCount = frame[pos++] & 0xff;
    const ttl = Number(dv.getBigInt64(pos, false)); pos += 8;
    const readChunk = () => {
      const len = dv.getInt32(pos, false); pos += 4;
      const slice = frame.slice(pos, pos + len); pos += len;
      return dec.decode(slice);
    };
    return {
      hopCount,
      envelope: {
        id: readChunk(),
        recipient_hash: readChunk(),
        encrypted_blob: readChunk(),
        iv: readChunk(),
        session_key: readChunk(),
        sender_fp: 'SEALED',
        ttl,
      },
    };
  }

  /**
   * Cross-compatible encrypted key backup matching Java PassphraseCrypto ('ILBK' + salt16 + iv12 + AES-GCM).
   */
  async exportEncryptedBackup(passphrase: string): Promise<string> {
    if (!passphrase || passphrase.length < 4) {
      throw new Error('Passphrase must be at least 4 characters');
    }
    const me = await this.initialize();
    const rawIdentity = new Uint8Array(1 + 32 * 4);
    rawIdentity[0] = 0x02;
    rawIdentity.set(me.x25519Private, 1);
    rawIdentity.set(me.x25519Public, 33);
    rawIdentity.set(me.ed25519Private, 65);
    rawIdentity.set(me.ed25519Public, 97);

    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const keyBytes = await pbkdf2Async(sha256, new TextEncoder().encode(passphrase), salt, {
      c: 120000,
      dkLen: 32,
    });
    const aesKey = await crypto.subtle.importKey(
      'raw',
      this.asArrayBuffer(keyBytes),
      { name: 'AES-GCM' },
      false,
      ['encrypt']
    );
    const cipher = new Uint8Array(
      await crypto.subtle.encrypt(
        {
          name: 'AES-GCM',
          iv: this.asArrayBuffer(iv),
          additionalData: this.asArrayBuffer(BACKUP_MAGIC),
          tagLength: 128,
        },
        aesKey,
        this.asArrayBuffer(rawIdentity)
      )
    );
    return this.toBase64(this.concat(BACKUP_MAGIC, salt, iv, cipher));
  }

  async importEncryptedBackup(base64Blob: string, passphrase: string): Promise<LocalIdentity> {
    const blob = this.fromBase64(base64Blob);
    if (blob.length < 4 + 16 + 12 + 16) {
      throw new Error('Invalid encrypted backup');
    }
    for (let i = 0; i < 4; i++) {
      if (blob[i] !== BACKUP_MAGIC[i]) throw new Error('Invalid backup header');
    }
    const salt = blob.slice(4, 20);
    const iv = blob.slice(20, 32);
    const cipher = blob.slice(32);
    const keyBytes = await pbkdf2Async(sha256, new TextEncoder().encode(passphrase), salt, {
      c: 120000,
      dkLen: 32,
    });
    const aesKey = await crypto.subtle.importKey(
      'raw',
      this.asArrayBuffer(keyBytes),
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );
    const raw = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: this.asArrayBuffer(iv),
          additionalData: this.asArrayBuffer(BACKUP_MAGIC),
          tagLength: 128,
        },
        aesKey,
        this.asArrayBuffer(cipher)
      )
    );
    if (raw.length !== 129 || raw[0] !== 0x02) {
      throw new Error('Corrupted identity payload');
    }
    const xPriv = raw.slice(1, 33);
    const edPriv = raw.slice(65, 97);
    const restored = this.buildLocalIdentity(xPriv, edPriv);
    this.saveLocalIdentity(restored);
    return restored;
  }

  private encodeProtocolPayload(p: ProtocolPayload): Uint8Array {
    const enc = new TextEncoder();
    const fields = [
      enc.encode(p.targetMessageId || ''),
      enc.encode(p.senderAlias || ''),
      enc.encode(p.senderHandle || ''),
      enc.encode(p.groupId || ''),
      enc.encode(p.groupName || ''),
      enc.encode(p.body || ''),
    ];
    const total = 2 + 8 + 4 * 6 + fields.reduce((acc, f) => acc + f.length, 0);
    const out = new Uint8Array(total);
    const dv = new DataView(out.buffer);
    let pos = 0;
    out[pos++] = 0x02;
    out[pos++] = p.kind;
    for (let i = 0; i < 5; i++) {
      dv.setInt32(pos, fields[i].length, false); pos += 4;
      out.set(fields[i], pos); pos += fields[i].length;
    }
    dv.setBigInt64(pos, BigInt(p.groupAdminBurnLimitMs || 0), false); pos += 8;
    dv.setInt32(pos, fields[5].length, false); pos += 4;
    out.set(fields[5], pos);
    return out;
  }

  private decodeProtocolPayload(bytes: Uint8Array): ProtocolPayload {
    if (bytes.length < 2 || bytes[0] !== 0x02) {
      throw new Error('Unsupported protocol payload');
    }
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const dec = new TextDecoder();
    let pos = 1;
    const kind = bytes[pos++] as MessageKind;
    const readStr = () => {
      const len = dv.getInt32(pos, false); pos += 4;
      const slice = bytes.slice(pos, pos + len); pos += len;
      return dec.decode(slice);
    };
    const targetMessageId = readStr();
    const senderAlias = readStr();
    const senderHandle = readStr();
    const groupId = readStr();
    const groupName = readStr();
    const groupAdminBurnLimitMs = Number(dv.getBigInt64(pos, false)); pos += 8;
    const body = readStr();
    return {
      kind,
      targetMessageId,
      senderAlias,
      senderHandle,
      groupId,
      groupName,
      groupAdminBurnLimitMs,
      body,
    };
  }

  private buildAad(id: string, recipientHash: string, ephPub: Uint8Array, ttlSeconds: number): Uint8Array {
    const enc = new TextEncoder();
    const idB = enc.encode(id);
    const hashB = enc.encode(recipientHash.toLowerCase());
    const out = new Uint8Array(8 + 4 + idB.length + 4 + hashB.length + ephPub.length + 8);
    const dv = new DataView(out.buffer);
    let pos = 0;
    out.set(AAD_MAGIC, pos); pos += 8;
    dv.setInt32(pos, idB.length, false); pos += 4;
    out.set(idB, pos); pos += idB.length;
    dv.setInt32(pos, hashB.length, false); pos += 4;
    out.set(hashB, pos); pos += hashB.length;
    out.set(ephPub, pos); pos += ephPub.length;
    dv.setBigInt64(pos, BigInt(ttlSeconds), false);
    return out;
  }

  private buildSignatureInput(
    aad: Uint8Array,
    senderEdPub: Uint8Array,
    senderXPub: Uint8Array,
    timestampMs: number,
    burnDurationMs: number,
    payload: Uint8Array
  ): Uint8Array {
    const out = new Uint8Array(4 + aad.length + 32 + 32 + 8 + 8 + 4 + payload.length);
    const dv = new DataView(out.buffer);
    let pos = 0;
    dv.setInt32(pos, aad.length, false); pos += 4;
    out.set(aad, pos); pos += aad.length;
    out.set(senderEdPub, pos); pos += 32;
    out.set(senderXPub, pos); pos += 32;
    dv.setBigInt64(pos, BigInt(timestampMs), false); pos += 8;
    dv.setBigInt64(pos, BigInt(burnDurationMs), false); pos += 8;
    dv.setInt32(pos, payload.length, false); pos += 4;
    out.set(payload, pos);
    return out;
  }

  private asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return copy.buffer;
  }

  private concat(...chunks: Uint8Array[]): Uint8Array {
    const total = chunks.reduce((acc, c) => acc + c.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const c of chunks) {
      out.set(c, pos);
      pos += c.length;
    }
    return out;
  }

  private isAllZeros(bytes: Uint8Array): boolean {
    let acc = 0;
    for (const b of bytes) acc |= b;
    return acc === 0;
  }

  private compareLex(a: Uint8Array, b: Uint8Array): number {
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
      if (a[i] !== b[i]) return a[i] - b[i];
    }
    return a.length - b.length;
  }

  private toHex(bytes: Uint8Array): string {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  toBase64(bytes: Uint8Array): string {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  fromBase64(b64: string): Uint8Array {
    const bin = atob(b64.trim());
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  toBase64Url(bytes: Uint8Array): string {
    return this.toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  fromBase64Url(b64Url: string): Uint8Array {
    let padded = b64Url.trim().replace(/-/g, '+').replace(/_/g, '/');
    while (padded.length % 4 !== 0) padded += '=';
    return this.fromBase64(padded);
  }
}
