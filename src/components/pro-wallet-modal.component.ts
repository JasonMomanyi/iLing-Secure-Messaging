import { Component, computed, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PaymentMethodId, PremiumService, ProPlanId } from '../services/premium.service';
import { StoreService } from '../services/store.service';

@Component({
  selector: 'app-pro-wallet-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 z-[110] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto" (click)="close.emit()">
      <div class="w-full max-w-xl bg-dark-surface rounded-2xl overflow-hidden border border-[#1EA7DF]/40 shadow-2xl my-auto max-h-[94vh] flex flex-col" (click)="$event.stopPropagation()">
        <!-- Header matching blue Add Funds / Upgrade card banner -->
        <header class="bg-gradient-to-r from-[#0FA3E2] via-[#1396D4] to-[#2563EB] px-5 py-4 flex items-center justify-between text-white flex-shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center font-black text-base">
              ⚡
            </div>
            <div>
              <h2 class="text-base sm:text-lg font-bold leading-tight">iLing Pro — Upgrade & Add Funds</h2>
              <p class="text-[11px] text-white/85">Safaricom M-Pesa • Airtel Money • Card • PayPal • Crypto</p>
            </div>
          </div>
          <button (click)="close.emit()" class="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-bold">✕</button>
        </header>

        <div class="p-5 space-y-5 overflow-y-auto bg-dark-bg">
          <!-- Active Pro Banner -->
          @if (premium.isPro()) {
            <div class="p-3.5 rounded-xl bg-[#23A559]/15 border border-[#23A559]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div class="text-xs font-bold text-[#34D399] uppercase tracking-wider">
                  ✓ {{ premium.entitlement().planLabel }} Active {{ premium.entitlement().sandbox ? '(Sandbox QA)' : '' }}
                </div>
                <div class="text-[11px] text-gray-300 font-mono mt-0.5">
                  Pass: {{ premium.entitlement().passToken }} • Valid until {{ formatExpiry(premium.entitlement().expiresAtMs) }}
                </div>
              </div>
              <button (click)="premium.clearProForTesting()" class="text-[11px] text-gray-400 hover:text-white underline self-start sm:self-center">
                Reset Pass
              </button>
            </div>
          }

          <!-- Plan Selector -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label class="text-xs font-bold text-gray-300 uppercase tracking-wider">Choose Service Plan</label>
              <span class="text-[11px] text-[#38BDF8] font-mono">1 USD = {{ premium.merchant.fxKesPerUsd }} KES</span>
            </div>
            <div class="grid sm:grid-cols-3 gap-2.5">
              @for (plan of premium.plans; track plan.id) {
                <button (click)="selectPlan(plan.id, plan.kesAmount)"
                        class="text-left p-3 rounded-xl border transition-all"
                        [ngClass]="selectedPlanId() === plan.id ? 'border-[#0FA3E2] bg-[#0FA3E2]/15' : 'border-dark-divider bg-dark-surface hover:border-gray-600'">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-white">{{ plan.label }}</span>
                    @if (plan.id === 'test_pass') {
                      <span class="text-[9px] px-1.5 py-0.5 rounded bg-[#23A559]/20 text-[#34D399] font-bold">TEST</span>
                    }
                  </div>
                  <div class="text-base font-black text-[#38BDF8] mt-1">{{ plan.kesAmount }} KES</div>
                  <div class="text-[10px] text-gray-400">≈ \${{ plan.usdAmount.toFixed(2) }} USD • {{ plan.durationDays >= 3650 ? 'Lifetime' : plan.durationDays + 'd' }}</div>
                </button>
              }
            </div>
          </div>

          <!-- Payment Method Dropdown & Visual Logos -->
          <div class="space-y-2.5">
            <label class="block text-xs font-bold text-gray-300 uppercase tracking-wider">Choose Payment Method ↓</label>
            <select [ngModel]="selectedMethod()" (ngModelChange)="selectedMethod.set($event)"
                    class="w-full bg-dark-surface border border-dark-input focus:border-[#0FA3E2] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white outline-none">
              @for (m of premium.methods; track m.id) {
                <option [ngValue]="m.id">◆ {{ m.label }} | {{ m.countryTag }}</option>
              }
            </select>

            <!-- Brand Logo Strip -->
            <div class="flex flex-wrap items-center gap-2 pt-1">
              <!-- M-PESA Official-style Vector Logo -->
              <button (click)="selectedMethod.set('mpesa_kenya')"
                      class="px-2.5 py-1.5 rounded-lg bg-white flex items-center gap-1 border-2 transition-all"
                      [ngClass]="selectedMethod() === 'mpesa_kenya' ? 'border-[#23A559] scale-[1.03]' : 'border-transparent opacity-80'">
                <svg class="w-20 h-5" viewBox="0 0 120 30" aria-label="M-PESA">
                  <text x="2" y="22" font-family="Arial, sans-serif" font-weight="900" font-size="18" fill="#1F2937">M</text>
                  <rect x="20" y="3" width="12" height="24" rx="2" fill="#43B02A" stroke="#1F2937" stroke-width="1.2"/>
                  <rect x="22.5" y="7" width="7" height="12" rx="1" fill="#FFFFFF"/>
                  <path d="M16 15 C22 10, 29 19, 36 12" stroke="#E11D48" stroke-width="2.2" fill="none" stroke-linecap="round"/>
                  <text x="38" y="22" font-family="Arial, sans-serif" font-weight="900" font-size="17" fill="#43B02A">PESA</text>
                </svg>
              </button>

              <!-- Airtel Money Logo -->
              <button (click)="selectedMethod.set('airtel_kenya')"
                      class="px-2.5 py-1.5 rounded-lg bg-white flex items-center gap-1.5 border-2 transition-all"
                      [ngClass]="selectedMethod() === 'airtel_kenya' ? 'border-[#E11D48] scale-[1.03]' : 'border-transparent opacity-80'">
                <svg class="w-4 h-4" viewBox="0 0 24 24" aria-label="Airtel Money">
                  <circle cx="12" cy="12" r="10" fill="#ED1C24"/>
                  <path d="M15.5 7.5c-3.5.5-6.5 3-7 6.5-.2 1.6.7 2.8 2 2.9 1.6.2 3-1 3.7-2.4.6-1.2 1.8-4.7 1.3-7z" fill="#FFFFFF"/>
                </svg>
                <span class="text-[11px] font-extrabold text-[#ED1C24]">airtel money</span>
              </button>

              <!-- Visa & Mastercard -->
              <button (click)="selectedMethod.set('card_global')"
                      class="px-2.5 py-1.5 rounded-lg bg-white flex items-center gap-1.5 border-2 transition-all"
                      [ngClass]="selectedMethod() === 'card_global' ? 'border-[#2563EB] scale-[1.03]' : 'border-transparent opacity-80'">
                <span class="text-[11px] font-black italic text-[#1A1F71]">VISA</span>
                <svg class="w-5 h-3.5" viewBox="0 0 28 18" aria-label="Mastercard">
                  <circle cx="10" cy="9" r="7" fill="#EB001B"/>
                  <circle cx="18" cy="9" r="7" fill="#F79E1B" fill-opacity="0.88"/>
                </svg>
              </button>

              <!-- PayPal -->
              <button (click)="selectedMethod.set('paypal_global')"
                      class="px-2.5 py-1.5 rounded-lg bg-white flex items-center gap-1 border-2 transition-all"
                      [ngClass]="selectedMethod() === 'paypal_global' ? 'border-[#0070BA] scale-[1.03]' : 'border-transparent opacity-80'">
                <svg class="w-3.5 h-4" viewBox="0 0 24 24" aria-label="PayPal">
                  <path d="M7 20L9.5 4h6c3.2 0 5 1.6 4.5 4.6-.5 3-2.6 4.6-5.8 4.6h-2.5L10.7 20H7z" fill="#003087"/>
                  <path d="M10.5 20L12.5 8h4.8c2.3 0 3.7 1.2 3.2 3.5-.4 2.2-2 3.5-4.3 3.5h-2.2L13 20h-2.5z" fill="#0070BA" fill-opacity="0.85"/>
                </svg>
                <span class="text-[11px] font-extrabold text-[#003087]">Pay<span class="text-[#0070BA]">Pal</span></span>
              </button>

              <!-- Crypto USDT / BTC -->
              <button (click)="selectedMethod.set('crypto_usdt')"
                      class="px-2.5 py-1.5 rounded-lg bg-[#111827] flex items-center gap-1 border-2 transition-all"
                      [ngClass]="selectedMethod() === 'crypto_usdt' ? 'border-[#26A17B] scale-[1.03]' : 'border-dark-divider opacity-85'">
                <span class="w-3.5 h-3.5 rounded-full bg-[#26A17B] text-white text-[9px] font-black flex items-center justify-center">₮</span>
                <span class="text-[11px] font-bold text-gray-100">USDT / BTC</span>
              </button>
            </div>
          </div>

          <!-- Instruction Card mirroring the screenshot layout -->
          <div class="bg-dark-surface border border-dark-input rounded-xl p-4 space-y-3">
            <div class="flex items-center justify-between">
              <div class="text-xs font-bold text-white uppercase tracking-wider">Instruction</div>
              @if (selectedMethod() === 'mpesa_kenya') {
                <span class="px-2 py-0.5 rounded bg-[#43B02A]/20 text-[#43B02A] text-[10px] font-black">M-PESA KENYA</span>
              } @else {
                <span class="px-2 py-0.5 rounded bg-ephemeral/20 text-ephemeral-light text-[10px] font-black">{{ activeMethodOption().label }}</span>
              }
            </div>

            <!-- Direct Merchant Destination Pill -->
            <div class="p-3 rounded-lg bg-[#23A559]/10 border border-[#23A559]/40 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div class="text-[10px] font-bold uppercase text-[#34D399]">Direct Test Recipient (Safaricom / Mobile Money)</div>
                <div class="text-sm font-black font-mono text-white">
                  {{ premium.merchant.localNumber }} <span class="text-xs text-gray-300 font-normal">({{ premium.merchant.displayNumber }})</span>
                </div>
              </div>
              <button (click)="copyMerchantNumber()" class="px-3 py-1.5 rounded-lg bg-[#23A559] hover:opacity-90 text-white text-xs font-bold">
                {{ copiedNumber() ? '✓ Copied!' : 'Copy 0794463828' }}
              </button>
            </div>

            <ol class="text-xs text-gray-300 space-y-1 list-decimal list-inside leading-relaxed">
              <li>Enter amount in <strong>KES</strong> (min <span class="text-[#F87171] font-semibold">0.08 USD = 10 KES</span>).</li>
              <li>Enter your mobile number or wallet details below.</li>
              <li>Send directly via M-Pesa Send Money to <strong class="text-white">{{ premium.merchant.localNumber }}</strong> ({{ premium.merchant.displayNumber }}), or confirm live Daraja STK prompt if enabled.</li>
              <li>Paste your confirmation code / SMS below to unlock <strong>iLing Pro</strong>.</li>
            </ol>

            <div class="text-[11px] font-semibold text-[#F87171]">
              Minimum deposit: {{ premium.merchant.minUsd.toFixed(2) }} USD = {{ premium.merchant.minKes }} KES
              <span class="text-gray-400 font-normal ml-2">(1 USD = {{ premium.merchant.fxKesPerUsd }} KES)</span>
            </div>
          </div>

          <!-- Form Inputs -->
          <div class="space-y-3">
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-[#38BDF8] uppercase mb-1">Enter Amount (KES)</label>
                <input type="number" min="10" [(ngModel)]="amountKes"
                       class="w-full bg-dark-surface border border-dark-input focus:border-[#0FA3E2] rounded-xl px-3.5 py-2.5 text-sm font-bold text-white outline-none"
                       placeholder="10">
                <div class="text-[10px] text-gray-400 mt-1">≈ \${{ usdEquivalent() }} USD • Unlocks {{ resolvedPlanLabel() }}</div>
              </div>

              @if (selectedMethod() === 'mpesa_kenya' || selectedMethod() === 'airtel_kenya') {
                <div>
                  <label class="block text-[11px] font-bold text-gray-300 uppercase mb-1">Your Phone Number</label>
                  <input [(ngModel)]="payerPhone"
                         class="w-full bg-dark-surface border border-dark-input focus:border-[#0FA3E2] rounded-xl px-3.5 py-2.5 text-sm font-mono text-white outline-none"
                         placeholder="0794463828">
                  <div class="text-[10px] text-gray-400 mt-1">Safaricom / Airtel Kenya format (07... or 2547...)</div>
                </div>
              } @else {
                <div>
                  <label class="block text-[11px] font-bold text-gray-300 uppercase mb-1">Account / Wallet Label</label>
                  <input [(ngModel)]="payerPhone"
                         class="w-full bg-dark-surface border border-dark-input focus:border-[#0FA3E2] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                         placeholder="Email or Wallet ID (optional)">
                </div>
              }
            </div>

            <!-- Yellow CTA matching Add Funds Securely -->
            <button (click)="initiatePayment()" [disabled]="premium.busy()"
                    class="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] disabled:opacity-50 text-[#111827] font-black text-sm shadow-lg transition-all">
              {{ premium.busy() ? 'Processing...' : (premium.darajaLive() && selectedMethod() === 'mpesa_kenya' ? '🚀 Send M-Pesa STK Prompt' : '🚀 Add Funds & Generate Order') }}
            </button>
          </div>

          @if (premium.errorMessage()) {
            <div class="p-3 rounded-xl bg-state-danger/15 border border-state-danger text-state-danger text-xs">
              {{ premium.errorMessage() }}
            </div>
          }

          @if (premium.statusMessage()) {
            <div class="p-3 rounded-xl bg-[#0FA3E2]/15 border border-[#0FA3E2]/50 text-[#BAE6FD] text-xs leading-relaxed">
              {{ premium.statusMessage() }}
            </div>
          }

          <!-- Transaction Reference Confirmation Box -->
          @if (premium.currentOrder(); as order) {
            <div class="p-4 rounded-xl bg-dark-surface border border-[#FACC15]/40 space-y-3">
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-white">Order <span class="font-mono text-[#FACC15]">{{ order.id }}</span></span>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                      [ngClass]="order.status === 'confirmed' ? 'bg-state-success/20 text-state-success' : 'bg-state-warning/20 text-state-warning'">
                  {{ order.status }}
                </span>
              </div>

              @if (order.status !== 'confirmed') {
                <div>
                  <label class="block text-[11px] font-bold text-gray-300 uppercase mb-1">
                    {{ selectedMethod() === 'mpesa_kenya' ? 'Paste M-Pesa Code or Confirmation SMS' : 'Paste Transaction Reference' }}
                  </label>
                  <input [(ngModel)]="txReferenceInput"
                         class="w-full bg-dark-bg border border-dark-input rounded-lg px-3 py-2 text-xs font-mono text-white outline-none focus:border-[#23A559]"
                         placeholder="e.g. TJ48X9P2KQ Confirmed. Ksh10.00 sent to 0794463828...">
                </div>
                <button (click)="confirmReference(order.id)" [disabled]="!txReferenceInput.trim() || premium.busy()"
                        class="w-full py-2.5 rounded-lg bg-[#23A559] hover:opacity-90 disabled:opacity-45 text-white text-xs font-bold">
                  Verify Transfer & Unlock iLing Pro
                </button>
              }
            </div>
          }

          <!-- Transparent QA Sandbox Option + Feature Breakdown -->
          <div class="p-3.5 rounded-xl bg-dark-surface/70 border border-dark-divider flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div class="text-xs font-bold text-gray-200">Unlocked by iLing Pro</div>
              <div class="text-[11px] text-gray-400">
                1.2s priority relay sync • 5s/10s Stealth Burn + 30d Vault • Custom DTN boost • Verified Pro Crown
              </div>
            </div>
            <button (click)="activateSandbox()" [disabled]="premium.busy()"
                    class="px-3 py-1.5 rounded-lg bg-ephemeral/20 hover:bg-ephemeral/35 border border-ephemeral/40 text-ephemeral-light text-[11px] font-bold whitespace-nowrap">
              Try Sandbox QA Pass
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ProWalletModalComponent {
  close = output<void>();
  premium = inject(PremiumService);
  private store = inject(StoreService);

  selectedPlanId = signal<ProPlanId>('test_pass');
  selectedMethod = signal<PaymentMethodId>('mpesa_kenya');
  amountKes = 10;
  payerPhone = '0794463828';
  txReferenceInput = '';
  copiedNumber = signal(false);

  activeMethodOption = computed(
    () => this.premium.methods.find((m) => m.id === this.selectedMethod()) || this.premium.methods[0]
  );

  selectPlan(planId: ProPlanId, kes: number) {
    this.selectedPlanId.set(planId);
    this.amountKes = kes;
  }

  usdEquivalent(): string {
    const val = (Number(this.amountKes) || 10) / this.premium.merchant.fxKesPerUsd;
    return val.toFixed(2);
  }

  resolvedPlanLabel(): string {
    const kes = Number(this.amountKes) || 10;
    if (kes >= 1299) return 'Vault Lifetime';
    if (kes >= 259) return 'Pro Monthly (30d)';
    return 'Test Service Pass (7d)';
  }

  async copyMerchantNumber() {
    await navigator.clipboard.writeText(this.premium.merchant.localNumber);
    this.copiedNumber.set(true);
    setTimeout(() => this.copiedNumber.set(false), 2000);
  }

  async initiatePayment() {
    const recipientHash = this.store.myRecipientHash();
    await this.premium.createOrder({
      recipientHash,
      planId: this.selectedPlanId(),
      method: this.selectedMethod(),
      amountKes: Number(this.amountKes) || 10,
      phone: this.payerPhone,
    });
  }

  async confirmReference(orderId: string) {
    await this.premium.confirmPaymentReference(
      this.store.myRecipientHash(),
      orderId,
      this.txReferenceInput
    );
  }

  async activateSandbox() {
    await this.premium.activateSandboxPass(this.store.myRecipientHash(), this.selectedPlanId());
  }

  formatExpiry(ms: number): string {
    return new Date(ms).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
  }
}
