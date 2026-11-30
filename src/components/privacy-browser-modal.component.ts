import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { PrivacyBrowserService } from '../services/privacy-browser.service';
import { StoreService } from '../services/store.service';

@Component({
  selector: 'app-privacy-browser-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 z-[130] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-5">
      <div class="relative bg-dark-surface border border-[#A855F7]/40 rounded-2xl w-full max-w-5xl h-[90vh] shadow-2xl overflow-hidden flex flex-col watermelon-spring">
        @if (fireBurning()) {
          <div class="fire-sweep-overlay"></div>
        }

        <!-- Browser Top Bar (Firefox Focus / Brave Shields Style) -->
        <header class="p-3 bg-dark-bg border-b border-dark-input flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1.5">
            <span class="px-2 py-1 rounded-lg bg-[#7C3AED]/20 border border-[#A855F7]/40 text-[#E9D5FF] text-[10px] font-black uppercase">
              Focus Shield
            </span>
            <span class="px-2 py-1 rounded-lg bg-[#F97316]/15 text-[#FDBA74] text-[10px] font-mono">
              Params Stripped: {{ browserSvc.trackerStripCount() }}
            </span>
          </div>

          <form (submit)="navigate($event)" class="flex-1 min-w-[200px] flex items-center gap-1.5 bg-dark-surface border border-dark-input rounded-xl px-2.5 py-1.5">
            <span class="text-xs">{{ browserSvc.isOnionUrl(browserSvc.currentUrl()) ? '🧅' : '🔒' }}</span>
            <input [(ngModel)]="urlDraft" name="urlDraft"
                   placeholder="Search DuckDuckGo or paste https:// / .onion link..."
                   class="flex-1 bg-transparent text-xs font-mono text-gray-100 outline-none">
            <button type="submit" class="px-2.5 py-1 rounded-lg bg-[#2AABEE] text-white text-[11px] font-bold">Go</button>
          </form>

          <button (click)="toggleHttpsOnly()"
                  class="px-2.5 py-1.5 rounded-lg text-[10px] font-bold border"
                  [ngClass]="browserSvc.httpsOnly() ? 'bg-[#23A559]/15 border-[#23A559]/40 text-[#34D399]' : 'border-dark-input text-gray-400'">
            HTTPS-Only
          </button>

          <button (click)="triggerFireBurn()" title="Burn Session & Erase Trace"
                  class="fire-btn-glow px-3 py-1.5 rounded-lg bg-[#EF4444]/20 border border-[#F97316]/50 text-[#FDBA74] text-xs font-bold flex items-center gap-1">
            <span>🔥</span>
            <span>Burn</span>
          </button>

          <button (click)="browserSvc.close()" class="p-1.5 text-gray-400 hover:text-white">✕</button>
        </header>

        <!-- Quick Privacy Bookmarks -->
        <div class="px-3 py-2 bg-dark-sidebar border-b border-dark-divider flex flex-wrap items-center gap-2 text-[11px]">
          <button (click)="loadBookmark('https://duckduckgo.com/?kae=d')" class="px-2.5 py-1 rounded bg-dark-surface hover:border-[#38BDF8] border border-dark-input text-[#38BDF8]">DuckDuckGo</button>
          <button (click)="loadBookmark('https://check.torproject.org')" class="px-2.5 py-1 rounded bg-dark-surface hover:border-[#A855F7] border border-dark-input text-[#E9D5FF]">Check Tor</button>
          <button (click)="loadBookmark('http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion')" class="px-2.5 py-1 rounded bg-[#7C3AED]/15 border border-[#A855F7]/40 text-[#E9D5FF]">🧅 DDG .onion</button>
          <button (click)="loadBookmark('https://www.wikipedia.org')" class="px-2.5 py-1 rounded bg-dark-surface border border-dark-input text-gray-200">Wikipedia</button>
          <a [href]="browserSvc.currentUrl()" target="_blank" rel="noopener noreferrer" class="ml-auto text-[#38BDF8] hover:underline font-mono">
            Open Externally (no-referrer) ↗
          </a>
        </div>

        <!-- Viewport -->
        <div class="flex-1 bg-dark-bg relative overflow-hidden">
          @if (browserSvc.isOnionUrl(browserSvc.currentUrl())) {
            <div class="h-full flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div class="w-16 h-16 rounded-2xl bg-[#7C3AED]/20 border border-[#A855F7]/40 flex items-center justify-center text-3xl">🧅</div>
              <h3 class="text-lg font-bold text-white">.onion Hidden Service Detected</h3>
              <p class="text-xs text-gray-400 max-w-md leading-relaxed">
                Standard web browsers cannot open raw <code>SOCKS5</code> sockets into the Tor network due to browser sandboxing.
                Use <strong>iLing Native Android v2.9+</strong> with its built-in <strong>Tor Onion Router</strong> (Pro/Max) to load
                <code class="text-[#C084FC]">{{ browserSvc.currentUrl() }}</code> inside the in-app WebView directly over Tor!
              </p>
              <a [href]="store.premiumSvc.community.latestReleaseUrl" target="_blank" rel="noopener noreferrer"
                 class="magic-shimmer-btn px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white text-xs font-bold">
                Get iLing Android APK (Built-in Tor) ↗
              </a>
            </div>
          } @else {
            <iframe [src]="safeUrl()"
                    referrerpolicy="no-referrer"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    class="w-full h-full border-0 bg-white"></iframe>
            <div class="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-black/75 text-[10px] text-gray-300 font-mono">
              Some strict sites block framing (X-Frame-Options); use "Open Externally" above.
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class PrivacyBrowserModalComponent {
  browserSvc = inject(PrivacyBrowserService);
  store = inject(StoreService);
  private sanitizer = inject(DomSanitizer);

  urlDraft = this.browserSvc.currentUrl();
  fireBurning = signal(false);

  safeUrl = computed<SafeResourceUrl>(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(this.browserSvc.currentUrl())
  );

  navigate(ev: Event) {
    ev.preventDefault();
    const clean = this.browserSvc.normalizeUrl(this.urlDraft);
    this.urlDraft = clean;
    this.browserSvc.currentUrl.set(clean);
  }

  loadBookmark(url: string) {
    const clean = this.browserSvc.normalizeUrl(url);
    this.urlDraft = clean;
    this.browserSvc.currentUrl.set(clean);
  }

  toggleHttpsOnly() {
    this.browserSvc.httpsOnly.update((v) => !v);
  }

  triggerFireBurn() {
    this.fireBurning.set(true);
    setTimeout(() => {
      this.fireBurning.set(false);
      this.urlDraft = 'about:blank';
      this.browserSvc.currentUrl.set('https://duckduckgo.com/?kae=d');
      this.browserSvc.close();
    }, 640);
  }
}
