import { Component, OnDestroy, OnInit, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FEATURE_CATALOG } from '../services/feature-catalog';
import { PremiumService } from '../services/premium.service';
import { StoreService } from '../services/store.service';
import { CommunityIconsComponent } from './community-icons.component';

@Component({
  selector: 'app-pro-wallet-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, CommunityIconsComponent],
  template: `
    <div class="fixed inset-0 z-[110] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto" (click)="close.emit()">
      <div class="magic-border-beam watermelon-spring w-full max-w-2xl bg-dark-surface rounded-2xl overflow-hidden border border-white/10 shadow-2xl my-auto max-h-[94vh] flex flex-col" (click)="$event.stopPropagation()">
        <!-- Clean Pro / Max Header -->
        <header class="bg-gradient-to-r from-[#0B1F2E] via-[#133A4F] to-[#1D4ED8] px-5 py-4 flex items-center justify-between text-white flex-shrink-0">
          <div class="flex items-center gap-3">
            <img src="logo-pro.png" alt="iLing Pro" class="w-10 h-10 rounded-xl bg-white/95 p-0.5 object-contain shadow">
            <div>
              <h2 class="text-base sm:text-lg font-bold leading-tight">iLing Pro &amp; Max</h2>
              <p class="text-[11px] text-white/80">M-Pesa STK Express • Zero-Identity Privacy Licenses</p>
            </div>
          </div>
          <button (click)="close.emit()" class="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-bold">✕</button>
        </header>

        <!-- Sub-navigation Tabs -->
        <div class="grid grid-cols-3 bg-dark-sidebar border-b border-dark-divider p-1 gap-1 flex-shrink-0">
          <button (click)="tab.set('upgrade')" class="py-2 rounded-lg text-xs font-bold transition-all"
                  [ngClass]="tab() === 'upgrade' ? 'bg-dark-surface text-white shadow' : 'text-gray-400 hover:text-white'">
            M-Pesa Checkout
          </button>
          <button (click)="tab.set('restore')" class="py-2 rounded-lg text-xs font-bold transition-all"
                  [ngClass]="tab() === 'restore' ? 'bg-dark-surface text-white shadow' : 'text-gray-400 hover:text-white'">
            Restore License
          </button>
          <button (click)="tab.set('support')" class="py-2 rounded-lg text-xs font-bold transition-all"
                  [ngClass]="tab() === 'support' ? 'bg-dark-surface text-white shadow' : 'text-gray-400 hover:text-white'">
            Max Support
          </button>
        </div>

        <div class="p-5 space-y-5 overflow-y-auto bg-dark-bg">
          <!-- Current Tier Status -->
          @if (premium.isPro()) {
            <div class="p-3.5 rounded-xl bg-[#23A559]/15 border border-[#23A559]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-2 blur-fade-enter">
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded bg-[#FACC15] text-[#111827] text-[10px] font-black uppercase">
                    {{ premium.activeTier() }}
                  </span>
                  <span class="text-xs font-bold text-[#34D399]">
                    {{ premium.license().planName }} Active {{ premium.license().sandbox ? '(Sandbox)' : '' }}
                  </span>
                </div>
                <div class="text-[11px] text-gray-300 font-mono break-all">
                  Key: {{ premium.license().licenseKey }}
                </div>
              </div>
              <div class="flex items-center gap-2">
                <button (click)="copyLicenseKey()" class="px-2.5 py-1 rounded bg-dark-surface border border-dark-input text-[11px] text-white font-bold">
                  {{ copiedKey() ? '✓ Copied' : 'Copy Key' }}
                </button>
                <button (click)="premium.clearLicense()" class="text-[11px] text-gray-400 hover:text-white underline">
                  Reset
                </button>
              </div>
            </div>
          }

          @if (tab() === 'upgrade') {
            <!-- Two Tiers: Pro KES 200 & Max KES 800/yr -->
            <div class="grid sm:grid-cols-2 gap-3">
              @for (tier of premium.tiers; track tier.id) {
                <button (click)="selectedTier.set(tier.id)"
                        class="text-left p-4 rounded-2xl border transition-all relative overflow-hidden"
                        [ngClass]="selectedTier() === tier.id ? 'border-[#38BDF8] bg-gradient-to-br from-[#0FA3E2]/15 via-dark-surface to-dark-bg shadow-lg' : 'border-dark-divider bg-dark-surface hover:border-gray-600'">
                  <div class="flex items-center justify-between">
                    <span class="text-sm font-black text-white">{{ tier.name }}</span>
                    <span class="text-[10px] px-2 py-0.5 rounded font-black"
                          [ngClass]="tier.id === 'max' ? 'bg-[#FACC15]/20 text-[#FACC15]' : 'bg-[#38BDF8]/20 text-[#38BDF8]'">
                      {{ tier.badge }}
                    </span>
                  </div>
                  <div class="mt-2 flex items-baseline gap-2">
                    <span class="text-2xl font-black text-white">{{ tier.priceLabel }}</span>
                    <span class="text-[11px] text-gray-400">{{ tier.billing }}</span>
                  </div>
                  <ul class="mt-3 space-y-1.5 text-[11px] text-gray-300">
                    @for (feat of tier.features; track feat) {
                      <li class="flex items-start gap-1.5">
                        <span class="text-[#2DD4BF] font-bold">✓</span>
                        <span>{{ feat }}</span>
                      </li>
                    }
                  </ul>
                </button>
              }
            </div>

            <!-- Base Core Included Features vs Premium Separation -->
            <div class="p-3.5 rounded-xl bg-dark-surface border border-dark-input space-y-1.5">
              <div class="text-[11px] font-bold text-[#34D399] uppercase tracking-wider">Always Included Free in Base Core</div>
              <div class="grid sm:grid-cols-2 gap-1 text-[11px] text-gray-400">
                @for (bf of baseFeatures; track bf.id) {
                  <div>✓ {{ bf.title }}</div>
                }
              </div>
            </div>

            <!-- M-Pesa STK Push Box -->
            <div class="bg-dark-surface border border-dark-input rounded-2xl p-4 space-y-3">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <div class="px-2.5 py-1 rounded-lg bg-white inline-flex items-center gap-1">
                    <svg class="w-16 h-4" viewBox="0 0 120 30" aria-label="M-PESA">
                      <text x="2" y="22" font-family="Arial, sans-serif" font-weight="900" font-size="18" fill="#1F2937">M</text>
                      <rect x="20" y="3" width="12" height="24" rx="2" fill="#43B02A" stroke="#1F2937" stroke-width="1.2"/>
                      <rect x="22.5" y="7" width="7" height="12" rx="1" fill="#FFFFFF"/>
                      <path d="M16 15 C22 10, 29 19, 36 12" stroke="#E11D48" stroke-width="2.2" fill="none" stroke-linecap="round"/>
                      <text x="38" y="22" font-family="Arial, sans-serif" font-weight="900" font-size="17" fill="#43B02A">PESA</text>
                    </svg>
                  </div>
                  <span class="text-xs font-bold text-gray-200">Lipa Na M-Pesa STK Express</span>
                </div>
                <span class="text-[10px] font-mono px-2 py-0.5 rounded"
                      [ngClass]="premium.stkConfigured() ? 'bg-[#23A559]/20 text-[#34D399]' : 'bg-state-warning/15 text-state-warning'">
                  {{ premium.stkConfigured() ? 'LIVE STK' : 'SANDBOX READY' }}
                </span>
              </div>

              <div>
                <label class="block text-[11px] font-bold text-gray-400 uppercase mb-1">Your M-Pesa Phone Number</label>
                <input [(ngModel)]="mpesaPhone"
                       type="tel"
                       placeholder="07XX XXX XXX"
                       class="w-full bg-dark-bg border border-dark-input focus:border-[#43B02A] rounded-xl px-3.5 py-2.5 text-sm font-mono text-white outline-none">
                <p class="text-[10px] text-gray-400 mt-1">
                  Enter your Safaricom number to receive the M-Pesa PIN popup. Your phone number is never linked to your chat identity.
                </p>
              </div>

              <button (click)="payStk(false)"
                      [disabled]="premium.busy() || !mpesaPhone.trim()"
                      class="magic-shimmer-btn w-full py-3 rounded-xl bg-gradient-to-r from-[#23A559] to-[#16A34A] disabled:opacity-45 text-white font-black text-sm shadow-lg">
                {{ premium.busy() ? 'Sending M-Pesa Prompt...' : ('Pay KES ' + (selectedTier() === 'max' ? '800' : '200') + ' via M-Pesa STK') }}
              </button>

              @if (!premium.stkConfigured()) {
                <button (click)="payStk(true)" [disabled]="premium.busy() || !mpesaPhone.trim()"
                        class="w-full py-2 rounded-xl bg-dark-bg border border-dark-input hover:border-ephemeral text-xs text-gray-200 font-semibold">
                  Preview End-to-End STK Prompt (Sandbox)
                </button>
              }
            </div>

            @if (premium.stkSession().status !== 'idle') {
              <div class="p-3.5 rounded-xl border text-xs space-y-1 blur-fade-enter"
                   [ngClass]="premium.stkSession().status === 'confirmed' ? 'bg-[#23A559]/15 border-[#23A559]/45 text-[#34D399]' : (premium.stkSession().status === 'failed' ? 'bg-state-danger/15 border-state-danger text-state-danger' : 'bg-[#0FA3E2]/15 border-[#0FA3E2]/45 text-[#BAE6FD]')">
                <div class="font-bold uppercase tracking-wider text-[10px]">
                  STK {{ premium.stkSession().status }} • {{ premium.stkSession().sessionId }}
                </div>
                <div>{{ premium.stkSession().message }}</div>
              </div>
            }
          } @else if (tab() === 'restore') {
            <!-- Privacy-preserving zero-correlation license restore -->
            <div class="bg-dark-surface border border-dark-input rounded-2xl p-4 space-y-3 blur-fade-enter">
              <h3 class="text-sm font-bold text-white">Privacy-Preserving License Restore</h3>
              <p class="text-xs text-gray-400 leading-relaxed">
                iLing never stores your phone number alongside your chat keys. Save your anonymous license key (<code>ILNG-...</code>) or encrypted identity backup and verify here whenever switching devices or logging back in.
              </p>
              <input [(ngModel)]="restoreKeyInput"
                     placeholder="ILNG-PRO-XXXX-XXXX-XXXX-XXXX"
                     class="w-full bg-dark-bg border border-dark-input focus:border-ephemeral rounded-xl px-3.5 py-2.5 text-xs font-mono text-white uppercase outline-none">
              <button (click)="verifyKey()" [disabled]="premium.busy() || restoreKeyInput.trim().length < 12"
                      class="magic-shimmer-btn w-full py-2.5 rounded-xl bg-ephemeral text-white text-xs font-bold">
                {{ premium.busy() ? 'Verifying Commitment...' : 'Verify Anonymous License' }}
              </button>
            </div>
          } @else {
            <!-- Active Developer Support (iLing Max) & Community Icons -->
            <div class="bg-dark-surface border border-dark-input rounded-2xl p-4 space-y-4 blur-fade-enter">
              <div class="flex items-center justify-between">
                <div>
                  <h3 class="text-sm font-bold text-white">Priority Active Support (Max)</h3>
                  <p class="text-xs text-gray-400">Direct developer triage authenticated only by your Max license commitment.</p>
                </div>
                <span class="px-2 py-0.5 rounded text-[10px] font-black"
                      [ngClass]="premium.isMax() ? 'bg-[#FACC15]/20 text-[#FACC15]' : 'bg-dark-bg text-gray-400'">
                  {{ premium.isMax() ? 'MAX UNLOCKED' : 'REQUIRES MAX' }}
                </span>
              </div>

              <div class="space-y-2.5">
                <select [(ngModel)]="supportChannel" class="w-full bg-dark-bg border border-dark-input rounded-xl px-3 py-2 text-xs text-white">
                  <option value="telegram">Preferred Reply: Telegram</option>
                  <option value="discord">Preferred Reply: Discord</option>
                  <option value="iling">Preferred Reply: In-App Session</option>
                </select>
                <input [(ngModel)]="supportHandle" placeholder="Your @handle or Telegram ref (optional)"
                       class="w-full bg-dark-bg border border-dark-input rounded-xl px-3 py-2 text-xs text-white outline-none">
                <input [(ngModel)]="supportSubject" placeholder="Support topic"
                       class="w-full bg-dark-bg border border-dark-input rounded-xl px-3 py-2 text-xs text-white outline-none">
                <textarea [(ngModel)]="supportBody" rows="3" placeholder="Describe your setup or issue..."
                          class="w-full bg-dark-bg border border-dark-input rounded-xl px-3 py-2 text-xs text-white outline-none"></textarea>
                <button (click)="sendSupportTicket()" [disabled]="!premium.isMax() || premium.busy() || !supportSubject.trim() || !supportBody.trim()"
                        class="magic-shimmer-btn w-full py-2.5 rounded-xl bg-[#FACC15] disabled:opacity-40 text-[#111827] text-xs font-black">
                  {{ premium.isMax() ? 'Submit Priority Support Ticket' : 'Upgrade to Max (KES 800/yr) for Active Support' }}
                </button>
              </div>

              @if (premium.supportResult()) {
                <div class="p-2.5 rounded-lg bg-[#23A559]/15 border border-[#23A559]/40 text-[#34D399] text-xs">
                  {{ premium.supportResult() }}
                </div>
              }

              <div class="pt-2 border-t border-dark-divider flex items-center justify-between">
                <span class="text-[11px] font-bold text-gray-400 uppercase">Developer &amp; Community</span>
                <app-community-icons></app-community-icons>
              </div>
            </div>
          }

          @if (premium.errorMessage()) {
            <div class="p-3 rounded-xl bg-state-danger/15 border border-state-danger text-state-danger text-xs">
              {{ premium.errorMessage() }}
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class ProWalletModalComponent implements OnInit, OnDestroy {
  close = output<void>();
  premium = inject(PremiumService);
  private store = inject(StoreService);
  readonly baseFeatures = FEATURE_CATALOG.filter((f) => f.tier === 'free');

  tab = signal<'upgrade' | 'restore' | 'support'>('upgrade');
  selectedTier = signal<'pro' | 'max'>('pro');
  mpesaPhone = '';
  restoreKeyInput = '';
  copiedKey = signal(false);

  supportChannel = 'telegram';
  supportHandle = '';
  supportSubject = '';
  supportBody = '';

  ngOnInit(): void {
    this.premium.checkGatewayStatus();
    if (this.premium.isMax()) {
      this.selectedTier.set('max');
    }
  }

  ngOnDestroy(): void {
    this.premium.stopPolling();
  }

  async payStk(sandboxFallback: boolean): Promise<void> {
    await this.premium.initiateStkPush(this.selectedTier(), this.mpesaPhone, sandboxFallback);
  }

  async verifyKey(): Promise<void> {
    await this.premium.verifyLicenseKey(this.restoreKeyInput);
  }

  async sendSupportTicket(): Promise<void> {
    const ok = await this.premium.submitSupportTicket(
      this.supportSubject,
      this.supportBody,
      this.supportChannel,
      this.supportHandle
    );
    if (ok) {
      this.supportSubject = '';
      this.supportBody = '';
    }
  }

  async copyLicenseKey(): Promise<void> {
    await navigator.clipboard.writeText(this.premium.license().licenseKey);
    this.copiedKey.set(true);
    setTimeout(() => this.copiedKey.set(false), 2000);
  }
}
