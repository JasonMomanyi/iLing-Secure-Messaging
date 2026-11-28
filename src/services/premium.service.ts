import { Injectable, computed, effect, signal } from '@angular/core';
import { TransportService } from './transport.service';

export type SubscriptionTier = 'free' | 'pro' | 'max';

export interface TierSpec {
  id: 'pro' | 'max';
  name: string;
  priceLabel: string;
  kesAmount: number;
  billing: string;
  badge: string;
  features: readonly string[];
}

export interface LicenseState {
  tier: SubscriptionTier;
  planName: string;
  licenseKey: string;
  expiresAtMs: number;
  sandbox: boolean;
}

export interface StkSessionState {
  sessionId: string;
  gateway: string;
  status: 'idle' | 'pending' | 'confirmed' | 'failed';
  message: string;
  sandbox: boolean;
}

export const COMMUNITY_LINKS = {
  developerName: 'Jason Momanyi',
  websiteUrl: 'https://jasonmomanyi.co.ke',
  discordProfileUrl: 'https://discord.com/users/1092210946547654730',
  discordServerUrl: 'https://discord.gg/TaSkJfsf57',
  latestReleaseUrl: 'https://github.com/JasonMomanyi/iLing-Secure-Messaging/releases/latest',
  webOrigin: 'https://iling-secure-v1.pages.dev',
} as const;

export const TIER_SPECS: readonly TierSpec[] = [
  {
    id: 'pro',
    name: 'iLing Pro',
    priceLabel: 'KES 200',
    kesAmount: 200,
    billing: 'One-Time License',
    badge: 'PRO',
    features: [
      '1.2s priority cloud relay & 100 DTN outbox slots',
      'Fixed 256B traffic-analysis block padding',
      '5s / 10s Stealth Burn & 30-Day Archive timers',
      'One-tap Decoy Vault Lock screen cover',
      'Zero-identity Anonymous License Key restore',
    ],
  },
  {
    id: 'max',
    name: 'iLing Max',
    priceLabel: 'KES 800 / yr',
    kesAmount: 800,
    billing: 'Yearly + Active Support',
    badge: 'MAX',
    features: [
      'Everything in Pro included',
      'Active Developer Support desk (Telegram & Discord priority)',
      'Biometric/PIN-locked Secret Chat Vault folder',
      'Forward-Secrecy Key Rotation & Backup Relay failover',
      'Silent Send (no sound) & priority Telegram bridge',
    ],
  },
];

const STORAGE_LICENSE = 'iling_license_v3';

@Injectable({
  providedIn: 'root',
})
export class PremiumService {
  readonly community = COMMUNITY_LINKS;
  readonly tiers = TIER_SPECS;

  readonly license = signal<LicenseState>(this.loadLicense());
  readonly stkConfigured = signal<boolean>(false);
  readonly activeGateway = signal<string>('sandbox_ready');
  readonly stkSession = signal<StkSessionState>({
    sessionId: '',
    gateway: '',
    status: 'idle',
    message: '',
    sandbox: false,
  });
  readonly busy = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly supportResult = signal<string>('');

  private pollHandle: ReturnType<typeof setInterval> | null = null;

  readonly activeTier = computed<SubscriptionTier>(() => {
    const cur = this.license();
    if (cur.tier === 'free') return 'free';
    if (cur.tier === 'pro') return 'pro';
    return cur.expiresAtMs > Date.now() ? 'max' : 'free';
  });

  readonly isPro = computed(() => {
    const t = this.activeTier();
    return t === 'pro' || t === 'max';
  });

  readonly isMax = computed(() => this.activeTier() === 'max');

  constructor(private transportSvc: TransportService) {
    effect(() => {
      localStorage.setItem(STORAGE_LICENSE, JSON.stringify(this.license()));
    });
  }

  private apiBase(): string {
    const url = this.transportSvc.getRelayDisplayUrl().replace(/\/+$/, '');
    return url.startsWith('http') ? url : COMMUNITY_LINKS.webOrigin;
  }

  async checkGatewayStatus(): Promise<void> {
    try {
      const res = await fetch(`${this.apiBase()}/api/payments`);
      if (!res.ok) return;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return;
      const data = await res.json();
      this.stkConfigured.set(Boolean(data?.stkConfigured));
      this.activeGateway.set(String(data?.gateway || 'sandbox_ready'));
    } catch {
      // Keep cached status cleanly
    }
  }

  async initiateStkPush(tierId: 'pro' | 'max', phone: string, sandboxFallback = false): Promise<boolean> {
    this.stopPolling();
    this.busy.set(true);
    this.errorMessage.set('');
    try {
      const res = await fetch(`${this.apiBase()}/api/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'initiate_stk',
          plan_id: tierId,
          phone: phone.trim(),
          sandbox_fallback: sandboxFallback,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        this.errorMessage.set('Payments endpoint unavailable on this relay URL.');
        return false;
      }
      const data = await res.json();
      if (!res.ok) {
        if (data?.code === 'GATEWAY_NOT_CONFIGURED') {
          this.stkConfigured.set(false);
          this.errorMessage.set('Live M-Pesa gateway awaiting server secrets. Use Sandbox STK Preview below to test.');
        } else {
          this.errorMessage.set(data?.error || 'Could not trigger M-Pesa STK Push');
        }
        return false;
      }
      this.stkSession.set({
        sessionId: String(data.sessionId),
        gateway: String(data.gateway || 'daraja'),
        status: 'pending',
        message: String(data.message || 'Check your phone to enter M-Pesa PIN.'),
        sandbox: Boolean(data.sandbox),
      });
      this.startPolling(String(data.sessionId));
      return true;
    } catch {
      this.errorMessage.set('Network error reaching STK endpoint.');
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  private startPolling(sessionId: string): void {
    this.stopPolling();
    let ticks = 0;
    this.pollHandle = setInterval(async () => {
      ticks++;
      if (ticks > 36) {
        this.stopPolling();
        this.stkSession.update((s) => ({ ...s, status: 'failed', message: 'STK prompt timed out.' }));
        return;
      }
      try {
        const res = await fetch(`${this.apiBase()}/api/payments?session_id=${encodeURIComponent(sessionId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === 'confirmed' && data.licenseKey) {
          this.stopPolling();
          const tier = (data.tier === 'max' ? 'max' : 'pro') as SubscriptionTier;
          this.license.set({
            tier,
            planName: String(data.planName || (tier === 'max' ? 'iLing Max' : 'iLing Pro')),
            licenseKey: String(data.licenseKey),
            expiresAtMs: Number(data.expiresAtMs || Date.now() + 365 * 86400_000),
            sandbox: Boolean(data.sandbox),
          });
          this.stkSession.set({
            sessionId,
            gateway: this.stkSession().gateway,
            status: 'confirmed',
            message: String(data.resultDesc || 'Payment confirmed and license unlocked.'),
            sandbox: Boolean(data.sandbox),
          });
        } else if (data.status === 'failed') {
          this.stopPolling();
          this.stkSession.update((s) => ({
            ...s,
            status: 'failed',
            message: String(data.resultDesc || 'STK payment cancelled or failed.'),
          }));
        } else if (data.resultDesc) {
          this.stkSession.update((s) => ({ ...s, message: String(data.resultDesc) }));
        }
      } catch {
        // Retry next tick
      }
    }, 1800);
  }

  stopPolling(): void {
    if (this.pollHandle !== null) {
      clearInterval(this.pollHandle);
      this.pollHandle = null;
    }
  }

  async verifyLicenseKey(rawKey: string): Promise<boolean> {
    this.busy.set(true);
    this.errorMessage.set('');
    try {
      const res = await fetch(`${this.apiBase()}/api/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify_license',
          license_key: rawKey.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.valid) {
        this.errorMessage.set(data?.error || 'License key invalid or expired.');
        return false;
      }
      const tier = (data.tier === 'max' ? 'max' : 'pro') as SubscriptionTier;
      this.license.set({
        tier,
        planName: String(data.planName || (tier === 'max' ? 'iLing Max' : 'iLing Pro')),
        licenseKey: rawKey.trim().toUpperCase(),
        expiresAtMs: Number(data.expiresAtMs),
        sandbox: Boolean(data.sandbox),
      });
      return true;
    } catch {
      this.errorMessage.set('Unable to verify license key online.');
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  async submitSupportTicket(subject: string, message: string, channel: string, contactHandle: string): Promise<boolean> {
    this.busy.set(true);
    this.errorMessage.set('');
    this.supportResult.set('');
    try {
      const res = await fetch(`${this.apiBase()}/api/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_support',
          license_key: this.license().licenseKey,
          subject,
          message,
          channel,
          contact_handle: contactHandle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        this.errorMessage.set(data?.error || 'Could not submit support request.');
        return false;
      }
      this.supportResult.set(`Ticket ${data.ticketId} queued for Priority Active Support.`);
      return true;
    } catch {
      this.errorMessage.set('Network error sending support ticket.');
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  buildTelegramShareUrl(pairingShareUrl: string, refCode: string): string {
    const text = `Connect on iLing E2EE (${refCode})`;
    return `https://t.me/share/url?url=${encodeURIComponent(pairingShareUrl)}&text=${encodeURIComponent(text)}`;
  }

  computeTelegramRefCode(fingerprint: string): string {
    const clean = (fingerprint || 'CORE').replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase();
    return `ILNG-TG-${clean || 'SECURE'}`;
  }

  clearLicense(): void {
    this.stopPolling();
    this.license.set({
      tier: 'free',
      planName: 'Free Core',
      licenseKey: '',
      expiresAtMs: 0,
      sandbox: false,
    });
    this.stkSession.set({ sessionId: '', gateway: '', status: 'idle', message: '', sandbox: false });
  }

  private loadLicense(): LicenseState {
    try {
      const raw = localStorage.getItem(STORAGE_LICENSE);
      if (raw) {
        const parsed = JSON.parse(raw) as LicenseState;
        if (parsed && parsed.tier !== 'free' && (parsed.tier === 'pro' || parsed.expiresAtMs > Date.now())) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage error
    }
    return { tier: 'free', planName: 'Free Core', licenseKey: '', expiresAtMs: 0, sandbox: false };
  }
}
