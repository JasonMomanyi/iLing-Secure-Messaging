import { Injectable, signal } from '@angular/core';

const TRACKING_KEYS = new Set([
  'fbclid', 'gclid', 'dclid', 'msclkid', 'yclid',
  'igshid', 'mc_cid', 'mc_eid', 'ref_src', '_hsenc', '_hsmi', 'mkt_tok', 'si',
]);

@Injectable({
  providedIn: 'root',
})
export class PrivacyBrowserService {
  readonly isOpen = signal(false);
  readonly currentUrl = signal('https://duckduckgo.com/?kae=d');
  readonly httpsOnly = signal(true);
  readonly trackerStripCount = signal(0);

  open(url?: string) {
    const clean = this.normalizeUrl(url || 'https://duckduckgo.com/?kae=d');
    this.currentUrl.set(clean);
    this.isOpen.set(true);
  }

  close() {
    this.isOpen.set(false);
  }

  isOnionUrl(raw: string): boolean {
    try {
      const target = raw.includes('://') ? raw : `http://${raw}`;
      const host = new URL(target).hostname.toLowerCase();
      return host === 'onion' || host.endsWith('.onion');
    } catch {
      return raw.toLowerCase().includes('.onion');
    }
  }

  normalizeUrl(rawInput: string): string {
    const trimmed = (rawInput || '').trim();
    if (!trimmed) return 'https://duckduckgo.com/?kae=d';
    let candidate = trimmed;
    if (!trimmed.includes('://')) {
      if (trimmed.includes(' ') || !trimmed.includes('.')) {
        candidate = `https://duckduckgo.com/?q=${encodeURIComponent(trimmed)}`;
      } else {
        const useHttp = this.isOnionUrl(trimmed) || trimmed.startsWith('localhost') || !this.httpsOnly();
        candidate = `${useHttp ? 'http' : 'https'}://${trimmed}`;
      }
    }
    if (this.httpsOnly() && candidate.startsWith('http://') && !this.isOnionUrl(candidate) && !candidate.includes('localhost')) {
      candidate = `https://${candidate.slice(7)}`;
    }
    return this.stripTrackingParams(candidate);
  }

  stripTrackingParams(rawUrl: string): string {
    try {
      const u = new URL(rawUrl);
      let stripped = 0;
      for (const k of Array.from(u.searchParams.keys())) {
        if (k.toLowerCase().startsWith('utm_') || TRACKING_KEYS.has(k.toLowerCase())) {
          u.searchParams.delete(k);
          stripped++;
        }
      }
      if (stripped > 0) this.trackerStripCount.update((n) => n + stripped);
      return u.toString();
    } catch {
      return rawUrl;
    }
  }

  /**
   * Re-encodes image files through HTML5 Canvas to remove GPS/camera EXIF metadata client-side.
   */
  async scrubImageFile(file: File): Promise<{ bytes: Uint8Array; mime: string }> {
    const raw = new Uint8Array(await file.arrayBuffer());
    if (!file.type.startsWith('image/') || typeof document === 'undefined') {
      return { bytes: raw, mime: file.type || 'application/octet-stream' };
    }
    try {
      const bitmapUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = bitmapUrl;
      });
      URL.revokeObjectURL(bitmapUrl);

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return { bytes: raw, mime: file.type };
      ctx.drawImage(img, 0, 0);
      const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, outMime, 0.86));
      if (!blob) return { bytes: raw, mime: file.type };
      return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: outMime };
    } catch {
      return { bytes: raw, mime: file.type || 'application/octet-stream' };
    }
  }
}
