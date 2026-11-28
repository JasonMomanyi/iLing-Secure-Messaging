import { Component, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StoreService } from '../services/store.service';
import { CommunityIconsComponent } from './community-icons.component';

@Component({
  selector: 'app-guide',
  standalone: true,
  imports: [CommonModule, CommunityIconsComponent],
  template: `
    <div class="fixed inset-0 z-[100] bg-dark-bg/95 backdrop-blur-md flex items-center justify-center p-4 lg:p-8 animate-fade-in">
      <div class="bg-dark-surface border border-ephemeral/30 rounded-2xl w-full max-w-4xl h-full max-h-[90vh] shadow-2xl overflow-hidden flex flex-col">
        <header class="p-5 border-b border-dark-input bg-dark-bg flex justify-between items-center flex-shrink-0">
          <div class="flex items-center gap-3">
            <img src="logo-dark.png" alt="iLing" class="w-11 h-11 rounded-xl bg-dark-surface p-1 border border-ephemeral/30 object-contain">
            <div>
              <h2 class="text-xl font-bold text-white">iLing Quickstart & Operator's Manual</h2>
              <p class="text-xs text-gray-400">Cross-Platform E2EE Messaging (Web ↔ Android APK)</p>
            </div>
          </div>
          <button (click)="close.emit()" class="text-gray-400 hover:text-white p-2 rounded-full hover:bg-dark-surface">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </header>

        <div class="flex-1 overflow-y-auto p-6 space-y-8">
          <!-- Hero + Quick Actions -->
          <section class="bg-dark-bg rounded-xl p-5 border border-ephemeral/25 space-y-4">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span class="text-[11px] uppercase tracking-widest font-bold text-ephemeral">No Phone Numbers • No Accounts</span>
                <h1 class="text-2xl font-bold text-white mt-1">How to Connect 2 Devices in 30 Seconds</h1>
                <p class="text-sm text-gray-400 mt-1">
                  Your browser just generated local <strong class="text-gray-200">X25519 + Ed25519</strong> keys. Share your invite link or scan QR codes to start talking 2-way with another browser or the native Android app.
                </p>
              </div>
              <div class="flex flex-wrap gap-2 flex-shrink-0">
                <button (click)="copyInvite()" class="px-4 py-2 bg-ephemeral hover:bg-ephemeral-dark text-white text-xs font-bold rounded-lg transition-colors">
                  {{ copied() ? '✓ Invite Link Copied!' : 'Copy My Invite Link' }}
                </button>
                <button (click)="startPairing.emit()" class="px-4 py-2 bg-dark-surface hover:bg-dark-input border border-ephemeral/40 text-ephemeral-light text-xs font-bold rounded-lg transition-colors">
                  Open Pair / QR Modal
                </button>
              </div>
            </div>
          </section>

          <!-- 4 Concrete Steps -->
          <section class="grid md:grid-cols-2 gap-4">
            <div class="bg-dark-bg p-4 rounded-xl border border-dark-input">
              <div class="text-xs font-bold text-ephemeral uppercase mb-1">Step 1 • Share Your Identity</div>
              <h3 class="text-white font-bold mb-1">Open "New Chat" → "My Code"</h3>
              <p class="text-xs text-gray-400 leading-relaxed">
                Tap <strong>Copy My Invite Link</strong> or show your offline QR code. Sending someone the <code>https://iling-secure-v1.pages.dev/?pair=...</code> URL lets them pair with you in one click.
              </p>
            </div>

            <div class="bg-dark-bg p-4 rounded-xl border border-dark-input">
              <div class="text-xs font-bold text-ephemeral uppercase mb-1">Step 2 • Pair Both Sides</div>
              <h3 class="text-white font-bold mb-1">Scan QR or Paste Peer Link</h3>
              <p class="text-xs text-gray-400 leading-relaxed">
                On the second device (Chrome/Edge or iLing Android APK), paste the pairing link or scan the QR with the camera. You only need to pair once—each contact's X25519/Ed25519 keys stay saved locally.
              </p>
            </div>

            <div class="bg-dark-bg p-4 rounded-xl border border-dark-input">
              <div class="text-xs font-bold text-ephemeral uppercase mb-1">Step 3 • Choose Transport</div>
              <h3 class="text-white font-bold mb-1">Relay, Web Bluetooth, or Audio FSK</h3>
              <p class="text-xs text-gray-400 leading-relaxed">
                <strong>Cloud Relay</strong> works anywhere over HTTPS (Cloudflare D1 blind drop). <strong>Bluetooth LE</strong> connects directly to nearby Android iLing nodes via Web Bluetooth GATT. <strong>Audio FSK</strong> sends acoustic frames over speaker & mic.
              </p>
            </div>

            <div class="bg-dark-bg p-4 rounded-xl border border-dark-input">
              <div class="text-xs font-bold text-ephemeral uppercase mb-1">Step 4 • Verify & Burn</div>
              <h3 class="text-white font-bold mb-1">Safety Numbers & Ephemeral Decay</h3>
              <p class="text-xs text-gray-400 leading-relaxed">
                Tap the Shield icon inside any chat to compare your <strong>60-digit Safety Number</strong>. Every message carries a strict burn timer and delivery ACKs (✓ / ✓✓) encrypted end-to-end with Sealed Sender.
              </p>
            </div>
          </section>

          <!-- Native Android App + Pro + Developer Links -->
          <section class="bg-dark-bg/80 p-5 rounded-xl border border-dark-input space-y-4">
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h4 class="text-white font-bold text-sm">Download the Native Android App (Java + Kotlin)</h4>
                <p class="text-xs text-gray-400 mt-1">
                  Supports Android 5.0–16 with SQLCipher encrypted database, Hardware Keystore, NSD LAN Wi-Fi P2P, BLE Mesh, FLAG_SECURE, and iLing Pro M-Pesa integration.
                </p>
              </div>
              <div class="flex flex-wrap gap-2">
                <button (click)="openPro.emit()" class="magic-shimmer-btn watermelon-spring px-4 py-2 bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#111827] text-xs font-black rounded-lg whitespace-nowrap">
                  iLing Pro / Max
                </button>
                <a [href]="store.premiumSvc.community.latestReleaseUrl" target="_blank" rel="noopener noreferrer"
                   class="watermelon-spring px-4 py-2 bg-state-success text-white text-xs font-bold rounded-lg whitespace-nowrap hover:opacity-90">
                  Android APK
                </a>
              </div>
            </div>
            <div class="pt-3 border-t border-dark-divider flex flex-wrap items-center justify-between gap-3 text-xs text-gray-400">
              <div class="flex items-center gap-2 font-mono">
                <span>By <strong class="text-white">{{ store.premiumSvc.community.developerName }}</strong></span>
                <span class="px-2 py-0.5 rounded bg-[#2AABEE]/15 text-[#2AABEE] text-[10px]">{{ store.telegramRefCode() }}</span>
              </div>
              <app-community-icons [telegramShareUrl]="telegramShareUrl()"></app-community-icons>
            </div>
          </section>
        </div>

        <footer class="p-4 border-t border-dark-input bg-dark-bg flex justify-between items-center">
          <button (click)="openTransport.emit()" class="text-xs text-ephemeral hover:underline font-medium">
            Configure Network / Bluetooth Transport →
          </button>
          <button (click)="close.emit()" class="px-6 py-2.5 bg-ephemeral hover:bg-ephemeral-dark text-white font-bold rounded-xl text-sm">
            Enter iLing
          </button>
        </footer>
      </div>
    </div>
  `,
})
export class GuideComponent {
  store = inject(StoreService);
  close = output<void>();
  startPairing = output<void>();
  openTransport = output<void>();
  openPro = output<void>();
  copied = signal(false);

  telegramShareUrl(): string {
    const shareUrl = typeof window !== 'undefined' ? window.location.origin : 'https://iling-secure-v1.pages.dev';
    return this.store.premiumSvc.buildTelegramShareUrl(shareUrl, this.store.telegramRefCode());
  }

  async copyInvite() {
    const url = await this.store.getMyShareableUrl();
    await navigator.clipboard.writeText(url);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2500);
  }
}
