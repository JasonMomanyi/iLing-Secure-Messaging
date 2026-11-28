import { Component, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService, ThemeSettings } from '../services/store.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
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
        <!-- iLing Pro & M-Pesa Wallet -->
        <section class="space-y-3">
          <h3 class="text-[#38BDF8] font-semibold uppercase tracking-wider text-xs">iLing Pro &amp; Mobile Money Wallet</h3>
          <div class="rounded-xl p-5 border border-[#0FA3E2]/40 bg-gradient-to-br from-[#0FA3E2]/15 via-dark-surface to-dark-bg space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-base font-bold text-white">
                    {{ store.premiumSvc.isPro() ? store.premiumSvc.entitlement().planLabel : 'Upgrade to iLing Pro' }}
                  </span>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded"
                        [ngClass]="store.premiumSvc.isPro() ? 'bg-[#23A559]/20 text-[#34D399]' : 'bg-[#FACC15]/20 text-[#FACC15]'">
                    {{ store.premiumSvc.isPro() ? 'ACTIVE' : 'FROM 10 KES ($0.08)' }}
                  </span>
                </div>
                <p class="text-xs text-gray-300 mt-1">
                  Unlock 1.2s priority relay sync, 5s/10s Stealth Burn timers, 30-day Vault &amp; verified Pro crown.
                  Direct M-Pesa test transfers route to <strong class="text-white font-mono">0794463828</strong> (+254 794 463 828).
                </p>
              </div>
              <button (click)="openPro.emit()" class="px-4 py-2.5 bg-[#FACC15] hover:bg-[#EAB308] text-[#111827] text-xs font-black rounded-xl whitespace-nowrap">
                {{ store.premiumSvc.isPro() ? 'Manage Pass & Funds' : 'Pay with M-Pesa / Card' }}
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
          </div>
        </section>

        <!-- Developer Details & App Download -->
        <section class="space-y-3">
          <h3 class="text-ephemeral font-semibold uppercase tracking-wider text-xs">Developer &amp; App Releases</h3>
          <div class="bg-dark-surface rounded-xl p-5 border border-dark-input space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <div class="text-sm font-bold text-white">{{ store.premiumSvc.developer.name }}</div>
                <div class="text-xs text-gray-400">Creator of iLing Secure Messaging</div>
              </div>
              <a [href]="store.premiumSvc.developer.latestReleaseUrl" target="_blank" rel="noopener noreferrer"
                 class="px-3.5 py-2 rounded-lg bg-[#23A559] hover:opacity-90 text-white text-xs font-bold">
                Download Android APK ↗
              </a>
            </div>
            <div class="grid sm:grid-cols-3 gap-2 pt-2 border-t border-dark-divider text-xs">
              <a [href]="store.premiumSvc.developer.websiteUrl" target="_blank" rel="noopener noreferrer"
                 class="p-2.5 rounded-lg bg-dark-bg border border-dark-input hover:border-ephemeral text-gray-200 truncate">
                <div class="text-[10px] text-gray-500 uppercase font-bold">Website</div>
                <div class="font-mono text-ephemeral-light truncate">{{ store.premiumSvc.developer.websiteDisplay }}</div>
              </a>
              <a [href]="store.premiumSvc.developer.discordProfileUrl" target="_blank" rel="noopener noreferrer"
                 class="p-2.5 rounded-lg bg-dark-bg border border-dark-input hover:border-ephemeral text-gray-200 truncate">
                <div class="text-[10px] text-gray-500 uppercase font-bold">Discord Profile</div>
                <div class="font-mono text-ephemeral-light truncate">ID: {{ store.premiumSvc.developer.discordUserId }}</div>
              </a>
              <a [href]="store.premiumSvc.developer.discordServerUrl" target="_blank" rel="noopener noreferrer"
                 class="p-2.5 rounded-lg bg-dark-bg border border-dark-input hover:border-ephemeral text-gray-200 truncate">
                <div class="text-[10px] text-gray-500 uppercase font-bold">Discord Server</div>
                <div class="font-mono text-ephemeral-light truncate">discord.gg/TaSkJfsf57</div>
              </a>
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
