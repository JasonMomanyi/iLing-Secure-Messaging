import { Injectable, inject, signal } from '@angular/core';
import { CryptoService, SealedEnvelope } from './crypto.service';

export type TransportMode = 'internet' | 'bluetooth' | 'audio';

export const ILING_BLE_SERVICE_UUID = '7a610001-694c-496e-6700-000000000001';
export const ILING_BLE_CHAR_UUID = '7a610002-694c-496e-6700-000000000001';

@Injectable({
  providedIn: 'root',
})
export class TransportService {
  private crypto = inject(CryptoService);

  private relayUrl = this.loadInitialRelayUrl();
  private backupRelayUrl = localStorage.getItem('iling_backup_relay_url')?.trim().replace(/\/+$/, '') || '';
  private bleChar: any | null = null;
  private bleDeviceName = signal<string>('');
  private broadcast: BroadcastChannel | null = null;
  private localInboundBuffer: SealedEnvelope[] = [];
  private audioCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private audioReceiving = signal<boolean>(false);

  readonly bleStatus = signal<string>('Not paired to BLE peer');
  readonly audioStatus = signal<string>('Audio modem idle');
  readonly relayStatus = signal<string>('Ready');

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.broadcast = new BroadcastChannel('iling-mesh-v2');
      this.broadcast.onmessage = (event) => {
        if (event.data?.type === 'envelope' && event.data.envelope) {
          this.localInboundBuffer.push(event.data.envelope as SealedEnvelope);
        }
      };
    }
  }

  private loadInitialRelayUrl(): string {
    const saved = localStorage.getItem('iling_relay_url');
    if (saved && saved.trim()) return saved.trim().replace(/\/+$/, '');
    if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
      return 'https://iling-secure-v1.pages.dev';
    }
    return '';
  }

  getRelayEndpoint(): string {
    return this.relayUrl ? `${this.relayUrl}/api/messages` : '/api/messages';
  }

  getRelayDisplayUrl(): string {
    return this.relayUrl || (typeof window !== 'undefined' ? window.location.origin : 'https://iling-secure-v1.pages.dev');
  }

  setRelayUrl(url: string): void {
    this.relayUrl = url.trim().replace(/\/+$/, '');
    if (this.relayUrl) {
      localStorage.setItem('iling_relay_url', this.relayUrl);
    } else {
      localStorage.removeItem('iling_relay_url');
    }
  }

  getBackupRelayUrl(): string {
    return this.backupRelayUrl;
  }

  setBackupRelayUrl(url: string): void {
    this.backupRelayUrl = url.trim().replace(/\/+$/, '');
    if (this.backupRelayUrl) {
      localStorage.setItem('iling_backup_relay_url', this.backupRelayUrl);
    } else {
      localStorage.removeItem('iling_backup_relay_url');
    }
  }

  private getRelayEndpoints(): string[] {
    const primary = this.getRelayEndpoint();
    if (!this.backupRelayUrl) return [primary];
    const backup = `${this.backupRelayUrl}/api/messages`;
    return backup === primary ? [primary] : [primary, backup];
  }

  getBleConnectedName(): string {
    return this.bleDeviceName();
  }

  isAudioListening(): boolean {
    return this.audioReceiving();
  }

  isWebBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  /**
   * Connects via Web Bluetooth GATT to a nearby Android device running iLing BleMeshTransport.
   */
  async connectBlePeer(): Promise<boolean> {
    if (!this.isWebBluetoothSupported()) {
      this.bleStatus.set('Web Bluetooth unsupported in this browser (use Chrome/Edge Android/Desktop)');
      return false;
    }
    try {
      const navBle = (navigator as any).bluetooth;
      const device = await navBle.requestDevice({
        filters: [{ services: [ILING_BLE_SERVICE_UUID] }],
        optionalServices: [ILING_BLE_SERVICE_UUID],
      });
      this.bleStatus.set(`Connecting to ${device.name || 'iLing BLE Node'}...`);
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(ILING_BLE_SERVICE_UUID);
      const charac = await service.getCharacteristic(ILING_BLE_CHAR_UUID);
      this.bleChar = charac;
      this.bleDeviceName.set(device.name || 'iLing BLE Peer');

      // Subscribe to GATT Notifications for 2-way Android -> Web Bluetooth reception
      if (charac.startNotifications) {
        let rxChunks: number[] = [];
        charac.addEventListener('characteristicvaluechanged', (ev: any) => {
          const dv: DataView | undefined = ev?.target?.value;
          if (!dv || dv.byteLength < 4) return;
          const bytes = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
          const isLast = (bytes[0] & 0x01) !== 0;
          const seq = ((bytes[1] & 0xff) << 8) | (bytes[2] & 0xff);
          if (seq === 0) rxChunks = [];
          for (let i = 3; i < bytes.length; i++) rxChunks.push(bytes[i]);
          if (!isLast) return;
          try {
            const frame = this.crypto.decodeMeshFrame(new Uint8Array(rxChunks));
            rxChunks = [];
            this.localInboundBuffer.push(frame.envelope);
            this.bleStatus.set(`Received BLE packet from ${this.bleDeviceName()}`);
          } catch {
            rxChunks = [];
          }
        });
        await charac.startNotifications();
      }

      this.bleStatus.set(`2-Way BLE GATT connected to ${this.bleDeviceName()}`);
      device.addEventListener('gattserverdisconnected', () => {
        this.bleChar = null;
        this.bleDeviceName.set('');
        this.bleStatus.set('BLE peer disconnected');
      });
      return true;
    } catch (e: any) {
      this.bleStatus.set(e?.message || 'BLE pairing cancelled');
      return false;
    }
  }

  async sendEnvelope(mode: TransportMode, envelope: SealedEnvelope): Promise<boolean> {
    // Always also bridge across local browser tabs via BroadcastChannel for instant same-device multi-tab testing
    this.broadcast?.postMessage({ type: 'envelope', envelope });

    if (mode === 'bluetooth') {
      return await this.sendViaBle(envelope);
    }
    if (mode === 'audio') {
      return await this.sendViaAudioFsk(envelope);
    }
    return await this.uploadToRelay(envelope);
  }

  async pollInbound(mode: TransportMode, myRecipientHash: string): Promise<SealedEnvelope[]> {
    const out: SealedEnvelope[] = [];

    // Drain BroadcastChannel / Audio RX buffer addressed to us
    const remaining: SealedEnvelope[] = [];
    for (const env of this.localInboundBuffer) {
      if (env.recipient_hash.toLowerCase() === myRecipientHash.toLowerCase()) {
        out.push(env);
      } else {
        remaining.push(env);
      }
    }
    this.localInboundBuffer = remaining;

    if (mode === 'internet') {
      const remote = await this.pollRelay(myRecipientHash);
      out.push(...remote);
    }
    return out;
  }

  async uploadToRelay(msg: SealedEnvelope): Promise<boolean> {
    for (const [idx, endpoint] of this.getRelayEndpoints().entries()) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg),
        });
        if (res.ok) {
          this.relayStatus.set(idx === 0 ? 'Relay Online' : 'Backup Relay Online');
          return true;
        }
        this.relayStatus.set(`Relay HTTP ${res.status}`);
      } catch {
        // Fall through to backup relay if configured
      }
    }
    this.relayStatus.set('Relay Unreachable');
    return false;
  }

  async pollRelay(myHash: string): Promise<SealedEnvelope[]> {
    for (const [idx, endpoint] of this.getRelayEndpoints().entries()) {
      try {
        const res = await fetch(`${endpoint}?recipient_hash=${encodeURIComponent(myHash)}`);
        if (res.ok) {
          this.relayStatus.set(idx === 0 ? 'Relay Online' : 'Backup Relay Online');
          return (await res.json()) as SealedEnvelope[];
        }
        this.relayStatus.set(`Relay HTTP ${res.status}`);
      } catch {
        // Fall through to backup relay if configured
      }
    }
    this.relayStatus.set('Relay Offline');
    return [];
  }

  async deleteFromRelay(id: string): Promise<boolean> {
    for (const endpoint of this.getRelayEndpoints()) {
      try {
        const res = await fetch(`${endpoint}?id=${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        if (res.ok) return true;
      } catch {
        // Try backup endpoint
      }
    }
    return false;
  }

  async pingRelay(): Promise<boolean> {
    for (const [idx, endpoint] of this.getRelayEndpoints().entries()) {
      try {
        const res = await fetch(`${endpoint}?recipient_hash=healthcheck`);
        if (res.ok) {
          this.relayStatus.set(idx === 0 ? 'Relay Online (200 OK)' : 'Backup Relay Online (200 OK)');
          return true;
        }
        this.relayStatus.set(`Relay HTTP ${res.status}`);
      } catch {
        // Try backup endpoint
      }
    }
    this.relayStatus.set('Relay Offline');
    return false;
  }

  /**
   * Sends chunked MeshFrame over Web Bluetooth GATT matching Android BleMeshTransport (16B chunks).
   */
  private async sendViaBle(envelope: SealedEnvelope): Promise<boolean> {
    if (!this.bleChar) {
      const connected = await this.connectBlePeer();
      if (!connected || !this.bleChar) return false;
    }
    try {
      const frame = this.crypto.encodeMeshFrame(0, envelope);
      let offset = 0;
      let seq = 0;
      while (offset < frame.length) {
        const end = Math.min(frame.length, offset + 16);
        const isLast = end === frame.length;
        const chunk = new Uint8Array(3 + (end - offset));
        chunk[0] = isLast ? 0x01 : 0x00;
        chunk[1] = (seq >> 8) & 0xff;
        chunk[2] = seq & 0xff;
        chunk.set(frame.slice(offset, end), 3);
        if (this.bleChar.writeValueWithResponse) {
          await this.bleChar.writeValueWithResponse(chunk);
        } else {
          await this.bleChar.writeValue(chunk);
        }
        offset = end;
        seq++;
      }
      this.bleStatus.set(`Transmitted ${frame.length}B over BLE GATT`);
      return true;
    } catch (e: any) {
      this.bleStatus.set(`BLE send error: ${e?.message || e}`);
      return false;
    }
  }

  /**
   * Acoustic BFSK transmitter (44.1 kHz, 294 samples/bit, 1800/2400 Hz, CRC-32) compatible with Android AudioFskCodec.
   */
  private async sendViaAudioFsk(envelope: SealedEnvelope): Promise<boolean> {
    try {
      const payload = this.crypto.encodeMeshFrame(0, envelope);
      const pcm = this.modulateAudioFsk(payload);
      const ctx = this.audioCtx || new AudioContext({ sampleRate: 44100 });
      this.audioCtx = ctx;
      if (ctx.state === 'suspended') await ctx.resume();

      const buffer = ctx.createBuffer(1, pcm.length, 44100);
      buffer.copyToChannel(pcm, 0);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start();
      this.audioStatus.set(`Transmitting FSK packet (${payload.length}B)`);
      return true;
    } catch (e: any) {
      this.audioStatus.set(`Audio TX error: ${e?.message || e}`);
      return false;
    }
  }

  async toggleAudioListening(): Promise<boolean> {
    if (this.audioReceiving()) {
      this.micStream?.getTracks().forEach((t) => t.stop());
      this.micStream = null;
      this.audioReceiving.set(false);
      this.audioStatus.set('Audio modem idle');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.micStream = stream;
      const ctx = this.audioCtx || new AudioContext({ sampleRate: 44100 });
      this.audioCtx = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const ring: number[] = [];
      const windowTarget = 44100 * 3;

      processor.onaudioprocess = (ev) => {
        if (!this.audioReceiving()) return;
        const ch = ev.inputBuffer.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ring.push(ch[i]);
        if (ring.length >= windowTarget) {
          const sampleArr = new Float32Array(ring.splice(0, windowTarget));
          const decoded = this.tryDemodulateFsk(sampleArr);
          if (decoded) {
            try {
              const frame = this.crypto.decodeMeshFrame(decoded);
              this.localInboundBuffer.push(frame.envelope);
              this.audioStatus.set('Decoded incoming acoustic FSK packet!');
            } catch {
              // Ignore noisy false triggers
            }
          }
        }
      };

      source.connect(processor);
      processor.connect(ctx.destination);
      this.audioReceiving.set(true);
      this.audioStatus.set('Listening for acoustic FSK frames...');
      return true;
    } catch (e: any) {
      this.audioStatus.set(`Microphone denied: ${e?.message || e}`);
      return false;
    }
  }

  private modulateAudioFsk(payload: Uint8Array): Float32Array {
    const sampleRate = 44100;
    const spb = 294;
    const crc = this.crc32(payload);
    const frame = new Uint8Array(6 + payload.length + 4);
    frame[0] = 0xaa;
    frame[1] = 0x55;
    frame[2] = 0x49;
    frame[3] = 0x4c;
    frame[4] = (payload.length >> 8) & 0xff;
    frame[5] = payload.length & 0xff;
    frame.set(payload, 6);
    const dv = new DataView(frame.buffer);
    dv.setUint32(6 + payload.length, crc, false);

    const out = new Float32Array(frame.length * 8 * spb);
    let phase = 0;
    let idx = 0;
    for (const b of frame) {
      for (let bit = 7; bit >= 0; bit--) {
        const freq = ((b >> bit) & 1) === 1 ? 2400 : 1800;
        const step = (2 * Math.PI * freq) / sampleRate;
        for (let s = 0; s < spb; s++) {
          out[idx++] = Math.sin(phase) * 0.65;
          phase += step;
        }
      }
    }
    return out;
  }

  private tryDemodulateFsk(samples: Float32Array): Uint8Array | null {
    const spb = 294;
    const numBits = Math.floor(samples.length / spb);
    if (numBits < 64) return null;
    const bits = new Uint8Array(numBits);
    for (let b = 0; b < numBits; b++) {
      const p0 = this.goertzel(samples, b * spb, spb, 1800);
      const p1 = this.goertzel(samples, b * spb, spb, 2400);
      bits[b] = p1 > p0 ? 1 : 0;
    }
    const readByte = (start: number) => {
      let v = 0;
      for (let i = 0; i < 8; i++) v = (v << 1) | bits[start + i];
      return v;
    };
    for (let s = 0; s <= numBits - 48; s++) {
      if (readByte(s) === 0x49 && readByte(s + 8) === 0x4c) {
        const len = (readByte(s + 16) << 8) | readByte(s + 24);
        if (len > 0 && len <= 4096 && s + (4 + len + 4) * 8 <= numBits) {
          const payload = new Uint8Array(len);
          for (let i = 0; i < len; i++) payload[i] = readByte(s + 32 + i * 8);
          const crcOffset = s + 32 + len * 8;
          const rxCrc =
            ((readByte(crcOffset) << 24) |
              (readByte(crcOffset + 8) << 16) |
              (readByte(crcOffset + 16) << 8) |
              readByte(crcOffset + 24)) >>> 0;
          if (rxCrc === this.crc32(payload)) return payload;
        }
      }
    }
    return null;
  }

  private goertzel(samples: Float32Array, offset: number, len: number, targetHz: number): number {
    const k = Math.round((len * targetHz) / 44100);
    const w = (2 * Math.PI * k) / len;
    const coeff = 2 * Math.cos(w);
    let q1 = 0;
    let q2 = 0;
    for (let i = 0; i < len; i++) {
      const q0 = coeff * q1 - q2 + samples[offset + i];
      q2 = q1;
      q1 = q0;
    }
    return q1 * q1 + q2 * q2 - q1 * q2 * coeff;
  }

  private crc32(data: Uint8Array): number {
    let crc = 0xffffffff;
    for (const b of data) {
      crc ^= b;
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
}
