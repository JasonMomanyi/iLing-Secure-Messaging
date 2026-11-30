import { Component, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService, ThemeSettings } from '../services/store.service';
import { CommunityIconsComponent } from './community-icons.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, CommunityIconsComponent],
  styles: [`:host { display: block; height: 100%; overflow: hidden; }`],
  template: `
    <div class="h-full bg-dark-bg text-gray-200 overflow-y-auto">
      <header class="p-5 border-b border-dark-surface sticky top-0 bg-dark-bg z-20 flex items-center gap-4">
        <button (click)="close.emit()" class="p-2 hover:bg-dark-surface rounded-full">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/></svg>
        </button>
        <h2 class="text-xl font-bold">Settings & Security</h2>
      </header>

      <div class="p-6 max-w-2xl mx-auto space-y-8 pb-24">
        <!-- iLing Pro & Max Subscription -->
        <section class="space-y-3">
          <h3 class="text-[#38BDF8] font-semibold uppercase tracking-wider text-xs">iLing Pro &amp; Max Membership</h3>
          <div class="magic-border-beam rounded-xl p-5 bg-gradient-to-br from-[#0FA3E2]/15 via-dark-surface to-dark-bg space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-base font-bold text-white">
                    {{ store.premiumSvc.isMax() ? 'iLing Max Active' : (store.premiumSvc.isPro() ? 'iLing Pro Active' : 'Upgrade Privacy Suite') }}
                  </span>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded"
                        [ngClass]="store.premiumSvc.isMax() ? 'bg-[#38BDF8]/20 text-[#38BDF8]' : (store.premiumSvc.isPro() ? 'bg-[#23A559]/20 text-[#34D399]' : 'bg-[#FACC15]/20 text-[#FACC15]')">
                    {{ store.premiumSvc.isMax() ? 'MAX • SUPPORT' : (store.premiumSvc.isPro() ? 'PRO • LIFETIME' : 'PRO KES 200 • MAX KES 800/YR') }}
                  </span>
                </div>
                <p class="text-xs text-gray-300 mt-1">
                  Instant M-Pesa STK Push checkout, zero-PII anonymous license keys across devices, 256B traffic-padding, Secret Vault, and Max Priority Support.
                </p>
                @if (store.premiumSvc.license().licenseKey) {
                  <div class="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded bg-dark-bg border border-dark-input font-mono text-[11px] text-[#34D399]">
                    <span>{{ store.premiumSvc.license().licenseKey }}</span>
                    <button (click)="copyLicenseKey()" class="text-gray-400 hover:text-white">Copy</button>
                  </div>
                }
              </div>
              <button (click)="openPro.emit()" class="magic-shimmer-btn watermelon-spring px-4 py-2.5 bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#111827] text-xs font-black rounded-xl whitespace-nowrap">
                {{ store.premiumSvc.isPro() ? 'License &amp; Support' : 'Pay with M-Pesa STK' }}
              </button>
            </div>
          </div>
        </section>

        <!-- Identity -->
        <section class="space-y-3">
          <h3 class="text-ephemeral font-semibold uppercase tracking-wider text-xs">My Cryptographic Identity</h3>
          <div class="bg-dark-surface rounded-xl p-5 border border-dark-input space-y-4">
            <div class="grid md:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] uppercase text-gray-400 font-bold mb-1">Display Name</label>
                <input [ngModel]="store.userProfile().name" (ngModelChange)="store.updateProfile({ name: $event })" class="w-full bg-dark-bg border border-dark-input rounded-lg px-3 py-2 text-white text-sm">
              </div>
              <div>
                <label class="block text-[11px] uppercase text-gray-400 font-bold mb-1">Handle</label>
                <input [ngModel]="store.userProfile().handle" (ngModelChange)="store.updateProfile({ handle: $event })" class="w-full bg-dark-bg border border-dark-input rounded-lg px-3 py-2 text-ephemeral font-mono text-sm">
              </div>
            </div>
            <div>
              <label class="block text-[11px] uppercase text-gray-400 font-bold mb-1">Public Key Fingerprint (X25519 + Ed25519)</label>
              <div class="font-mono text-xs bg-dark-bg p-3 rounded border border-dark-input text-ephemeral-light select-all">
                {{ store.myFingerprint() }}
              </div>
            </div>
          </div>
        </section>

        <!-- Encrypted Backup (Cross-Compatible with Android APK) -->
        <section class="space-y-3">
          <h3 class="text-ephemeral font-semibold uppercase tracking-wider text-xs">Encrypted Identity Backup</h3>
          <div class="bg-dark-surface rounded-xl p-5 border border-dark-input space-y-3">
            <input [(ngModel)]="backupPassphrase" type="password" class="w-full bg-dark-bg border border-dark-input rounded-lg px-3 py-2 text-sm text-white" placeholder="Backup Passphrase (min 4 chars)">
            <textarea [(ngModel)]="backupBlob" rows="2" class="w-full bg-dark-bg border border-dark-input rounded-lg px-3 py-2 text-xs font-mono text-white" placeholder="Encrypted key blob (compatible with iLing Android APK)"></textarea>
            <div class="flex gap-2">
              <button (click)="exportBackup()" class="flex-1 py-2 bg-ephemeral text-white text-xs font-bold rounded-lg">Export Backup</button>
              <button (click)="importBackup()" class="flex-1 py-2 bg-dark-bg border border-dark-input text-gray-200 text-xs font-bold rounded-lg">Restore Backup</button>
            </div>
            @if (backupStatus()) {
              <p class="text-xs text-ephemeral-light">{{ backupStatus() }}</p>
            }
          </div>
        </section>

        <!-- Appearance -->
        <section class="space-y-3">
          <h3 class="text-ephemeral font-semibold uppercase tracking-wider text-xs">Appearance</h3>
          <div class="bg-dark-surface rounded-xl p-5 border border-dark-input space-y-5">
            <div>
              <label class="block text-xs font-medium mb-2">System Accent</label>
              <div class="flex gap-3">
                @for (color of colorOptions; track color) {
                  <button (click)="store.updateTheme({ primaryColor: color })" class="w-9 h-9 rounded-full border-2"
                          [class.border-white]="store.theme().primaryColor === color"
                          [class.border-transparent]="store.theme().primaryColor !== color"
                          [style.background-color]="getRGBColor(color)"></button>
                }
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium mb-2">UI Decorations</label>
              <div class="grid grid-cols-4 gap-2">
                @for (dec of decorationOptions; track dec.id) {
                  <button (click)="store.updateTheme({ decoration: dec.id })" class="p-2 rounded-lg border text-xs flex flex-col items-center gap-1"
                          [class.border-ephemeral]="store.theme().decoration === dec.id"
                          [class.border-dark-input]="store.theme().decoration !== dec.id"
                          [class.bg-dark-bg]="true">
                    <span>{{ dec.emoji }}</span>
                    <span>{{ dec.label }}</span>
                  </button>
                }
              </div>
            </div>
          </div>
        </section>

        <!-- Privacy Controls -->
        <section class="space-y-3">
          <h3 class="text-ephemeral font-semibold uppercase tracking-wider text-xs">Working Privacy Controls</h3>
          <div class="bg-dark-surface rounded-xl border border-dark-input divide-y divide-dark-input">
            <label class="p-4 flex items-center justify-between cursor-pointer">
              <div>
                <div class="font-medium text-sm">Blur Screen on Window Unfocus</div>
                <div class="text-xs text-gray-400">Hides chat contents when switching tabs/windows</div>
              </div>
              <input type="checkbox" [checked]="store.screenSecurityBlur()" (change)="toggleBlur($event)">
            </label>

            <div class="p-4 flex items-center justify-between">
              <div>
                <div class="font-medium text-sm">Default Burn Timer</div>
                <div class="text-xs text-gray-400">Default message lifetime for new messages</div>
              </div>
              <select [ngModel]="store.defaultExpiry()" (ngModelChange)="store.defaultExpiry.set(+$event)" class="bg-dark-bg border border-dark-input rounded px-2 py-1 text-sm">
                @if (store.premiumSvc.isPro()) {
                  <option [ngValue]="5000">5 Seconds (Pro)</option>
                  <option [ngValue]="10000">10 Seconds (Pro)</option>
                }
                <option [ngValue]="60000">1 Minute</option>
                <option [ngValue]="3600000">1 Hour</option>
                <option [ngValue]="86400000">1 Day</option>
                <option [ngValue]="604800000">1 Week</option>
                @if (store.premiumSvc.isPro()) {
                  <option [ngValue]="2592000000">30 Days (Pro Vault)</option>
                }
              </select>
            </div>

            <div class="p-4 flex items-center justify-between gap-3">
              <div>
                <div class="font-medium text-sm flex items-center gap-2">
                  <span>One-Tap Decoy Vault Lock</span>
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-[#FACC15]/15 text-[#FACC15] font-bold">PRO</span>
                </div>
                <div class="text-xs text-gray-400">Instantly hide all chats behind a clean Focus Scratchpad screen</div>
              </div>
              <button (click)="activateDecoy()" class="watermelon-spring px-3 py-1.5 rounded-lg bg-dark-bg border border-dark-input hover:border-[#FACC15] text-xs font-bold text-white">
                {{ store.premiumSvc.isPro() ? 'Lock Screen' : 'Unlock Pro' }}
              </button>
            </div>

            <div class="p-4 flex items-center justify-between gap-3">
              <div>
                <div class="font-medium text-sm flex items-center gap-2">
                  <span>256B Fixed-Block Padding</span>
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-[#23A559]/15 text-[#34D399] font-bold">{{ store.premiumSvc.isPro() ? 'ACTIVE' : 'PRO' }}</span>
                </div>
                <div class="text-xs text-gray-400">Masks exact ciphertext payload length from packet sniffers</div>
              </div>
              <span class="text-xs font-mono text-gray-400">{{ store.premiumSvc.isPro() ? '256B padded' : 'Standard' }}</span>
            </div>

            <div class="p-4 flex items-center justify-between gap-3">
              <div>
                <div class="font-medium text-sm flex items-center gap-2">
                  <span>Forward-Secrecy Key Rotation</span>
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8] font-bold">MAX</span>
                </div>
                <div class="text-xs text-gray-400">Generate fresh X25519 + Ed25519 session identity keys</div>
              </div>
              <button (click)="rotateKeys()" class="watermelon-spring px-3 py-1.5 rounded-lg bg-dark-bg border border-dark-input hover:border-[#38BDF8] text-xs font-bold text-[#38BDF8]">
                {{ store.premiumSvc.isMax() ? (keyRotated() ? 'Rotated ✓' : 'Rotate Keys') : 'Unlock Max' }}
              </button>
            </div>

            <div class="p-4 space-y-2">
              <div class="flex items-center justify-between">
                <div class="font-medium text-sm flex items-center gap-2">
                  <span>Secret Vault PIN &amp; Failover Relay</span>
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8] font-bold">MAX</span>
                </div>
                <span class="text-[10px] font-mono text-gray-400">{{ store.premiumSvc.isMax() ? 'Unlocked' : 'Max Tier' }}</span>
              </div>
              <div class="grid sm:grid-cols-2 gap-2">
                <div class="flex gap-1.5">
                  <input [(ngModel)]="vaultPinDraft" type="password" placeholder="Optional Vault PIN" class="flex-1 bg-dark-bg border border-dark-input rounded-lg px-2.5 py-1.5 text-xs text-white font-mono">
                  <button (click)="saveVaultPin()" class="px-3 py-1.5 rounded-lg bg-ephemeral text-white text-xs font-bold">Save PIN</button>
                </div>
                <div class="flex gap-1.5">
                  <input [(ngModel)]="backupRelayDraft" placeholder="Backup https://relay..." class="flex-1 bg-dark-bg border border-dark-input rounded-lg px-2.5 py-1.5 text-xs text-white font-mono">
                  <button (click)="saveBackupRelay()" class="px-3 py-1.5 rounded-lg bg-dark-bg border border-dark-input text-gray-200 text-xs font-bold">Failover</button>
                </div>
              </div>
            </div>

            <div class="p-4 flex items-center justify-between gap-3">
              <div>
                <div class="font-medium text-sm flex items-center gap-2">
                  <span>Inbuilt Privacy Browser &amp; EXIF Stripper</span>
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-[#23A559]/15 text-[#34D399] font-bold">BASE + PRO</span>
                </div>
                <div class="text-xs text-gray-400">HTTPS-Only, UTM/tracker strip, instant 🔥 burn &amp; canvas EXIF scrub (Pro+)</div>
              </div>
              <button (click)="store.browserSvc.open()" class="watermelon-spring px-3 py-1.5 rounded-lg bg-[#2AABEE] text-white text-xs font-bold">
                Open Browser
              </button>
            </div>
          </div>
        </section>

        <!-- Developer & Community Icons -->
        <section class="space-y-3">
          <h3 class="text-ephemeral font-semibold uppercase tracking-wider text-xs">Community &amp; Releases</h3>
          <div class="bg-dark-surface rounded-xl p-5 border border-dark-input space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div class="text-sm font-bold text-white">{{ store.premiumSvc.community.developerName }}</div>
                <div class="text-xs text-gray-400">Ref: <span class="font-mono text-[#2AABEE]">{{ store.telegramRefCode() }}</span></div>
              </div>
              <a [href]="store.premiumSvc.community.latestReleaseUrl" target="_blank" rel="noopener noreferrer"
                 class="watermelon-spring px-3.5 py-2 rounded-lg bg-[#23A559] hover:opacity-90 text-white text-xs font-bold">
                Download Android APK
              </a>
            </div>
            <div class="pt-2 border-t border-dark-divider flex items-center justify-between gap-3 flex-wrap">
              <span class="text-xs text-gray-400">Connect or share via Telegram</span>
              <app-community-icons [telegramShareUrl]="telegramShareUrl()"></app-community-icons>
            </div>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class SettingsComponent {
  close = output<void>();
  openPro = output<void>();
  store = inject(StoreService);

  backupPassphrase = '';
  backupBlob = '';
  backupStatus = signal('');
  vaultPinDraft = localStorage.getItem('iling_vault_pin') || '';
  backupRelayDraft = this.store.transportSvc.getBackupRelayUrl();
  keyRotated = signal(false);

  telegramShareUrl(): string {
    const shareUrl = typeof window !== 'undefined' ? window.location.origin : 'https://iling-secure-v1.pages.dev';
    return this.store.premiumSvc.buildTelegramShareUrl(shareUrl, this.store.telegramRefCode());
  }

  copyLicenseKey() {
    const key = this.store.premiumSvc.license().licenseKey;
    if (key) navigator.clipboard.writeText(key);
  }

  activateDecoy() {
    if (!this.store.premiumSvc.isPro()) {
      this.openPro.emit();
      return;
    }
    this.store.decoyLockActive.set(true);
    this.close.emit();
  }

  async rotateKeys() {
    if (!this.store.premiumSvc.isMax()) {
      this.openPro.emit();
      return;
    }
    await this.store.rotateSessionIdentity();
    this.keyRotated.set(true);
    setTimeout(() => this.keyRotated.set(false), 2500);
  }

  saveVaultPin() {
    if (!this.store.premiumSvc.isMax()) {
      this.openPro.emit();
      return;
    }
    const clean = this.vaultPinDraft.trim();
    if (clean) localStorage.setItem('iling_vault_pin', clean);
    else localStorage.removeItem('iling_vault_pin');
    this.store.vaultUnlocked.set(!clean);
    this.backupStatus.set(clean ? 'Vault PIN saved.' : 'Vault PIN cleared.');
  }

  saveBackupRelay() {
    if (!this.store.premiumSvc.isMax()) {
      this.openPro.emit();
      return;
    }
    this.store.transportSvc.setBackupRelayUrl(this.backupRelayDraft);
    this.backupStatus.set(this.backupRelayDraft.trim() ? 'Failover relay saved.' : 'Failover relay cleared.');
  }

  readonly colorOptions: ThemeSettings['primaryColor'][] = ['purple', 'blue', 'emerald', 'rose', 'amber'];
  readonly decorationOptions: { id: ThemeSettings['decoration']; emoji: string; label: string }[] = [
    { id: 'none', emoji: '🚫', label: 'None' },
    { id: 'spider-web', emoji: '🕸️', label: 'Webs' },
    { id: 'butterflies', emoji: '🦋', label: 'Nature' },
    { id: 'hearts', emoji: '❤️', label: 'Love' },
    { id: 'music', emoji: '🎵', label: 'Rhythm' },
    { id: 'party', emoji: '🎉', label: 'Party' },
    { id: 'genius', emoji: '💡', label: 'Genius' },
    { id: 'matrix', emoji: '💻', label: 'Hacker' },
  ];

  async exportBackup() {
    try {
      const blob = await this.store.exportIdentityBackup(this.backupPassphrase);
      this.backupBlob = blob;
      await navigator.clipboard.writeText(blob);
      this.backupStatus.set('Encrypted identity backup exported & copied!');
    } catch (e: any) {
      this.backupStatus.set(e?.message || 'Export failed');
    }
  }

  async importBackup() {
    try {
      await this.store.importIdentityBackup(this.backupBlob, this.backupPassphrase);
      this.backupStatus.set('Identity restored successfully!');
    } catch (e: any) {
      this.backupStatus.set(e?.message || 'Restore failed');
    }
  }

  toggleBlur(ev: Event) {
    const checked = (ev.target as HTMLInputElement).checked;
    this.store.screenSecurityBlur.set(checked);
  }

  getRGBColor(colorName: string): string {
    const rgb = this.store.colorPresets[colorName]?.default;
    return rgb ? `rgb(${rgb})` : '#5865F2';
  }
}
