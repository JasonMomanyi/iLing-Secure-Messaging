import { Injectable, computed, effect, signal } from '@angular/core';
import { TransportService } from './transport.service';

export type PaymentMethodId =
  | 'mpesa_kenya'
  | 'airtel_kenya'
  | 'card_global'
  | 'paypal_global'
  | 'crypto_usdt';

export type ProPlanId = 'test_pass' | 'pro_monthly' | 'pro_lifetime';

export interface ProPlan {
  id: ProPlanId;
  label: string;
  tagline: string;
  kesAmount: number;
  usdAmount: number;
  durationDays: number;
}

export interface PaymentMethodOption {
  id: PaymentMethodId;
  label: string;
  countryTag: string;
  subtitle: string;
  minLabel: string;
}

export interface PaymentOrderSummary {
  id: string;
  planId: string;
  method: string;
  amountKes: number;
  amountUsd: number;
  status: string;
  mode: string;
  merchantDisplay: string;
  instruction: string;
  reference?: string;
}

export interface ProEntitlement {
  active: boolean;
  planId: ProPlanId;
  planLabel: string;
  passToken: string;
  orderId: string;
  expiresAtMs: number;
  sandbox: boolean;
}

export const DEVELOPER_INFO = {
  name: 'Jason Momanyi',
  websiteUrl: 'https://jasonmomanyi.co.ke',
  websiteDisplay: 'jasonmomanyi.co.ke',
  discordUserId: '1092210946547654730',
  discordProfileUrl: 'https://discord.com/users/1092210946547654730',
  discordServerUrl: 'https://discord.gg/TaSkJfsf57',
  latestReleaseUrl: 'https://github.com/JasonMomanyi/iLing-Secure-Messaging/releases/latest',
} as const;

export const TEST_MERCHANT_PAYMENT = {
  localNumber: '0794463828',
  msisdn: '254794463828',
  displayNumber: '+254 794 463 828',
  fxKesPerUsd: 130,
  minKes: 10,
  minUsd: 0.08,
} as const;

export const PRO_PLANS: ProPlan[] = [
  {
    id: 'test_pass',
    label: 'Test Service Pass',
    tagline: '7-day Pro unlock • Verifies direct KES flow',
    kesAmount: 10,
    usdAmount: 0.08,
    durationDays: 7,
  },
  {
    id: 'pro_monthly',
    label: 'iLing Pro Monthly',
    tagline: '1.2s priority relay, 5s stealth burn & Pro vault badge',
    kesAmount: 259,
    usdAmount: 1.99,
    durationDays: 30,
  },
  {
    id: 'pro_lifetime',
    label: 'iLing Vault Lifetime',
    tagline: 'Permanent Pro unlock across updates & backups',
    kesAmount: 1299,
    usdAmount: 9.99,
    durationDays: 3650,
  },
];

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: 'mpesa_kenya',
    label: 'Safaricom M-Pesa',
    countryTag: 'Kenya KE',
    subtitle: 'Direct Send Money to 0794463828 or Daraja STK Push',
    minLabel: 'Min 0.08 USD = 10 KES',
  },
  {
    id: 'airtel_kenya',
    label: 'Airtel Money',
    countryTag: 'Kenya KE',
    subtitle: 'Instant mobile money transfer to +254 794 463 828',
    minLabel: 'Min 0.08 USD = 10 KES',
  },
  {
    id: 'card_global',
    label: 'Visa / Mastercard / Google Pay',
    countryTag: 'Global',
    subtitle: 'International debit, credit & mobile wallet cards',
    minLabel: 'USD / KES auto-FX',
  },
  {
    id: 'paypal_global',
    label: 'PayPal Express / Xoom',
    countryTag: 'Global',
    subtitle: 'PayPal account transfer or Xoom mobile pickup',
    minLabel: 'USD / KES',
  },
  {
    id: 'crypto_usdt',
    label: 'Crypto (USDT TRC-20 / BTC)',
    countryTag: 'Zero-KYC',
    subtitle: 'Permissionless stablecoin or Lightning settlement',
    minLabel: 'Privacy settlement',
  },
];

const STORAGE_PRO = 'iling_pro_v1';

@Injectable({
  providedIn: 'root',
})
export class PremiumService {
  readonly developer = DEVELOPER_INFO;
  readonly merchant = TEST_MERCHANT_PAYMENT;
  readonly plans = PRO_PLANS;
  readonly methods = PAYMENT_METHODS;

  readonly entitlement = signal<ProEntitlement>(this.loadEntitlement());
  readonly darajaLive = signal<boolean>(false);
  readonly currentOrder = signal<PaymentOrderSummary | null>(null);
  readonly recentOrders = signal<any[]>([]);
  readonly busy = signal<boolean>(false);
  readonly statusMessage = signal<string>('');
  readonly errorMessage = signal<string>('');

  readonly isPro = computed(() => {
    const ent = this.entitlement();
    return ent.active && ent.expiresAtMs > Date.now();
  });

  constructor(private transportSvc: TransportService) {
    effect(() => {
      localStorage.setItem(STORAGE_PRO, JSON.stringify(this.entitlement()));
    });
  }

  private apiBase(): string {
    const url = this.transportSvc.getRelayDisplayUrl().replace(/\/+$/, '');
    return url.startsWith('http') ? url : 'https://iling-secure-v1.pages.dev';
  }

  async refreshFromServer(recipientHash: string): Promise<void> {
    if (!recipientHash) return;
    try {
      const res = await fetch(
        `${this.apiBase()}/api/payments?recipient_hash=${encodeURIComponent(recipientHash)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      this.darajaLive.set(Boolean(data?.darajaLive));
      if (Array.isArray(data?.recentOrders)) {
        this.recentOrders.set(data.recentOrders);
      }
      if (data?.activePass?.active && Number(data.activePass.expires_at) > Date.now()) {
        const planId = (data.activePass.plan_id || 'test_pass') as ProPlanId;
        const plan = PRO_PLANS.find((p) => p.id === planId) || PRO_PLANS[0];
        this.entitlement.set({
          active: true,
          planId,
          planLabel: plan.label,
          passToken: String(data.activePass.pass_token || ''),
          orderId: String(data.activePass.order_id || ''),
          expiresAtMs: Number(data.activePass.expires_at),
          sandbox: String(data.activePass.order_id || '').startsWith('SANDBOX-'),
        });
      }
    } catch {
      // Preserve offline/local state cleanly
    }
  }

  async createOrder(params: {
    recipientHash: string;
    planId: ProPlanId;
    method: PaymentMethodId;
    amountKes: number;
    phone: string;
  }): Promise<PaymentOrderSummary | null> {
    this.busy.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('');
    try {
      const res = await fetch(`${this.apiBase()}/api/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_intent',
          recipient_hash: params.recipientHash,
          plan_id: params.planId,
          method: params.method,
          amount_kes: params.amountKes,
          phone: params.phone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        this.errorMessage.set(data?.error || 'Could not initialize payment order');
        return null;
      }
      const order: PaymentOrderSummary = {
        id: data.orderId,
        planId: data.planId,
        method: params.method,
        amountKes: Number(data.amountKes),
        amountUsd: Number(data.amountUsd),
        status: data.status || 'pending',
        mode: data.mode || 'direct_send_money',
        merchantDisplay: data.merchantDisplay || TEST_MERCHANT_PAYMENT.displayNumber,
        instruction: data.instruction || '',
      };
      this.currentOrder.set(order);
      this.statusMessage.set(order.instruction);
      return order;
    } catch {
      // Offline resilient fallback when testing locally without relay connectivity
      const plan = PRO_PLANS.find((p) => p.id === params.planId) || PRO_PLANS[0];
      const fallbackOrder: PaymentOrderSummary = {
        id: 'LOCAL-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
        planId: plan.id,
        method: params.method,
        amountKes: params.amountKes,
        amountUsd: Number((params.amountKes / TEST_MERCHANT_PAYMENT.fxKesPerUsd).toFixed(2)),
        status: 'pending',
        mode: 'direct_send_money',
        merchantDisplay: TEST_MERCHANT_PAYMENT.displayNumber,
        instruction: `Send ${params.amountKes} KES directly via M-Pesa / mobile money to ${TEST_MERCHANT_PAYMENT.localNumber} (${TEST_MERCHANT_PAYMENT.displayNumber}), then enter your transaction code below.`,
      };
      this.currentOrder.set(fallbackOrder);
      this.statusMessage.set(fallbackOrder.instruction);
      return fallbackOrder;
    } finally {
      this.busy.set(false);
    }
  }

  async confirmPaymentReference(recipientHash: string, orderId: string, rawProof: string): Promise<boolean> {
    this.busy.set(true);
    this.errorMessage.set('');
    try {
      if (orderId.startsWith('LOCAL-')) {
        const localParsed = this.validateLocalReference(this.currentOrder()?.method || 'mpesa_kenya', rawProof);
        if (!localParsed.ok) {
          this.errorMessage.set(localParsed.error || 'Invalid transaction reference');
          return false;
        }
        const plan = PRO_PLANS.find((p) => p.id === this.currentOrder()?.planId) || PRO_PLANS[0];
        this.entitlement.set({
          active: true,
          planId: plan.id,
          planLabel: plan.label,
          passToken: `ILPRO-${plan.id.toUpperCase()}-${localParsed.ref}`,
          orderId,
          expiresAtMs: Date.now() + plan.durationDays * 86_400_000,
          sandbox: false,
        });
        this.currentOrder.update((o) => (o ? { ...o, status: 'confirmed', reference: localParsed.ref } : null));
        this.statusMessage.set(`${plan.label} activated!`);
        return true;
      }

      const res = await fetch(`${this.apiBase()}/api/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'confirm_reference',
          recipient_hash: recipientHash,
          order_id: orderId,
          reference: rawProof,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        this.errorMessage.set(data?.error || 'Verification failed');
        return false;
      }

      const planId = (data.planId || 'test_pass') as ProPlanId;
      this.entitlement.set({
        active: true,
        planId,
        planLabel: String(data.planLabel || 'iLing Pro'),
        passToken: String(data.passToken),
        orderId: String(data.orderId),
        expiresAtMs: Number(data.expiresAtMs),
        sandbox: false,
      });
      this.currentOrder.update((o) => (o ? { ...o, status: 'confirmed', reference: data.reference } : null));
      this.statusMessage.set(`Verified ref ${data.reference}. ${data.planLabel} unlocked!`);
      await this.refreshFromServer(recipientHash);
      return true;
    } catch {
      this.errorMessage.set('Could not reach payment verification endpoint. Check connection.');
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  async activateSandboxPass(recipientHash: string, planId: ProPlanId): Promise<void> {
    this.busy.set(true);
    this.errorMessage.set('');
    const plan = PRO_PLANS.find((p) => p.id === planId) || PRO_PLANS[0];
    try {
      const res = await fetch(`${this.apiBase()}/api/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'activate_sandbox',
          recipient_hash: recipientHash,
          plan_id: planId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        this.entitlement.set({
          active: true,
          planId,
          planLabel: String(data.planLabel || plan.label),
          passToken: String(data.passToken),
          orderId: String(data.orderId),
          expiresAtMs: Number(data.expiresAtMs),
          sandbox: true,
        });
        this.statusMessage.set(`QA Sandbox ${plan.label} enabled for testing.`);
        await this.refreshFromServer(recipientHash);
        return;
      }
    } catch {
      // Fallback locally if offline
    } finally {
      this.busy.set(false);
    }
    this.entitlement.set({
      active: true,
      planId,
      planLabel: plan.label,
      passToken: `ILPRO-SANDBOX-${Date.now().toString(36).toUpperCase()}`,
      orderId: 'SANDBOX-LOCAL',
      expiresAtMs: Date.now() + plan.durationDays * 86_400_000,
      sandbox: true,
    });
    this.statusMessage.set(`Local Sandbox ${plan.label} enabled for QA testing.`);
  }

  clearProForTesting(): void {
    this.entitlement.set({
      active: false,
      planId: 'test_pass',
      planLabel: 'Free Core',
      passToken: '',
      orderId: '',
      expiresAtMs: 0,
      sandbox: false,
    });
    this.currentOrder.set(null);
    this.statusMessage.set('Reverted to free Core tier.');
  }

  private validateLocalReference(method: string, rawProof: string): { ok: boolean; ref?: string; error?: string } {
    const trimmed = rawProof.trim();
    if (!trimmed) return { ok: false, error: 'Enter a transaction reference or confirmation SMS.' };
    if (method === 'mpesa_kenya') {
      const upper = trimmed.toUpperCase();
      const m = upper.match(/\b([A-Z][A-Z0-9]{9})\b/);
      if (!m) {
        return { ok: false, error: 'Enter a valid 10-character M-Pesa code (e.g. TJ48X9P2KQ).' };
      }
      return { ok: true, ref: m[1] };
    }
    if (trimmed.length < 6) {
      return { ok: false, error: 'Reference must be at least 6 characters.' };
    }
    return { ok: true, ref: trimmed.toUpperCase().slice(0, 32) };
  }

  private loadEntitlement(): ProEntitlement {
    try {
      const raw = localStorage.getItem(STORAGE_PRO);
      if (raw) {
        const parsed = JSON.parse(raw) as ProEntitlement;
        if (parsed && parsed.expiresAtMs > Date.now()) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage corruption
    }
    return {
      active: false,
      planId: 'test_pass',
      planLabel: 'Free Core',
      passToken: '',
      orderId: '',
      expiresAtMs: 0,
      sandbox: false,
    };
  }
}
