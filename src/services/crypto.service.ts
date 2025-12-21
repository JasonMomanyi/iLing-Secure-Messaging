
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class CryptoService {
  private keyPair: CryptoKeyPair | null = null;
  private readonly STORAGE_KEY_PUB = 'iling_id_pub_v1';
  private readonly STORAGE_KEY_PRIV = 'iling_id_priv_v1';

  private readonly ALGORITHM = {
    name: 'RSA-OAEP',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256'
  };

  async initialize() {
    if (this.keyPair) return;

    // Try to load existing identity
    const storedPub = localStorage.getItem(this.STORAGE_KEY_PUB);
    const storedPriv = localStorage.getItem(this.STORAGE_KEY_PRIV);

    if (storedPub && storedPriv) {
      try {
        const publicKey = await this.importKey(storedPub, 'spki', ['encrypt']);
        const privateKey = await this.importKey(storedPriv, 'pkcs8', ['decrypt']);
        this.keyPair = { publicKey, privateKey };
        console.log('Identity loaded from secure storage.');
      } catch (e) {
        console.error('Failed to load keys, regenerating identity.', e);
        await this.generateAndSave();
      }
    } else {
      await this.generateAndSave();
    }
  }

  private async generateAndSave() {
    this.keyPair = await window.crypto.subtle.generateKey(
      this.ALGORITHM,
      true,
      ['encrypt', 'decrypt']
    );

    // Export and save for persistence
    const exportedPub = await window.crypto.subtle.exportKey('spki', this.keyPair.publicKey);
    const exportedPriv = await window.crypto.subtle.exportKey('pkcs8', this.keyPair.privateKey);

    localStorage.setItem(this.STORAGE_KEY_PUB, this.arrayBufferToBase64(exportedPub));
    localStorage.setItem(this.STORAGE_KEY_PRIV, this.arrayBufferToBase64(exportedPriv));
    console.log('New Identity generated and saved.');
  }

  async getPublicKeyFingerprint(): Promise<string> {
    await this.initialize();
    if (!this.keyPair) return '';

    const exported = await window.crypto.subtle.exportKey('spki', this.keyPair.publicKey);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', exported);
    const hashArray = Array.from(new Uint8Array(hashBuffer));

    // Format nicely: XXXX-XXXX-XXXX-XXXX
    const hex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    return `${hex.substring(0, 4)}-${hex.substring(4, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}`;
  }

  async hashString(value: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(value);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Simulating the double ratchet encryption flow
  async encryptMessage(content: string): Promise<{ ciphertext: string, iv: string, sessionKey: string }> {
    const sessionKey = await window.crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );

    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoder = new TextEncoder();
    const encodedData = encoder.encode(content);

    const encryptedContent = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      sessionKey,
      encodedData
    );

    const exportedKey = await window.crypto.subtle.exportKey('raw', sessionKey);

    return {
      ciphertext: this.arrayBufferToBase64(encryptedContent),
      iv: this.arrayBufferToBase64(iv),
      sessionKey: this.arrayBufferToBase64(exportedKey)
    };
  }

  async decryptMessage(ciphertext: string, iv: string, sessionKeyBase64: string): Promise<string> {
    const sessionKey = await window.crypto.subtle.importKey(
      'raw',
      this.base64ToArrayBuffer(sessionKeyBase64),
      { name: 'AES-GCM' },
      true,
      ['decrypt']
    );

    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: this.base64ToArrayBuffer(iv) },
      sessionKey,
      this.base64ToArrayBuffer(ciphertext)
    );

    return new TextDecoder().decode(decrypted);
  }

  // Helpers
  private async importKey(base64: string, format: 'spki' | 'pkcs8', usage: KeyUsage[]): Promise<CryptoKey> {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    return await window.crypto.subtle.importKey(
      format,
      bytes.buffer,
      this.ALGORITHM,
      true,
      usage
    );
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}
