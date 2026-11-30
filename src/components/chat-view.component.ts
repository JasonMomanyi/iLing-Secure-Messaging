import { AfterViewChecked, Component, ElementRef, ViewChild, computed, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Contact, Message, StoreService } from '../services/store.service';
import { CommunityIconsComponent } from './community-icons.component';

@Component({
  selector: 'app-chat-view',
  standalone: true,
  imports: [CommonModule, FormsModule, CommunityIconsComponent],
  host: { '(window:keyup)': 'onWindowKeyUp($event)' },
  template: `
    @if (activeContext(); as context) {
      @if (store.screenshotAlert()) {
        <div class="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-state-danger text-white px-4 py-1.5 rounded font-bold shadow-lg text-xs">
          SCREENSHOT DETECTED
        </div>
      }

      @if (showPrivacyMismatch()) {
        <div class="absolute bottom-24 left-1/2 -translate-x-1/2 z-50 bg-state-danger text-white px-4 py-3 rounded shadow-lg text-xs">
          <strong>Protocol Mismatch:</strong> Group max burn limit is {{ formatDuration(context.adminLimit) }}.
        </div>
      }

      <div class="flex flex-col h-full bg-dark-bg">
        <!-- Header -->
        <header class="h-14 px-4 border-b border-dark-divider flex items-center justify-between bg-dark-surface flex-shrink-0">
          <div class="flex items-center gap-3 overflow-hidden">
            <button class="lg:hidden text-gray-400 hover:text-white" (click)="store.exitChat()">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <div class="text-xl font-bold text-ephemeral">{{ context.type === 'server' ? '#' : '@' }}</div>
            <div class="min-w-0">
              <h2 class="text-sm font-bold text-white truncate">{{ context.name }}</h2>
              <div class="text-[10px] text-gray-400 font-mono truncate">{{ context.detail }}</div>
            </div>
          </div>

          <div class="flex items-center gap-2">
            @if (store.premiumSvc.isPro()) {
              <button (click)="store.decoyLockActive.set(true)" title="Quick Decoy Lock"
                      class="watermelon-spring px-2 py-1 rounded-lg bg-dark-bg border border-dark-input hover:border-[#FACC15] text-[10px] font-bold text-gray-300">
                Hide
              </button>
              <button (click)="openPro.emit()" class="magic-shimmer-btn px-2 py-0.5 rounded bg-[#FACC15]/20 border border-[#FACC15]/40 text-[#FACC15] text-[10px] font-black">
                {{ store.premiumSvc.isMax() ? 'MAX 👑' : 'PRO 1.2s' }}
              </button>
            }
            @if (context.contact) {
              <button (click)="toggleVault(context.contact)" [ngClass]="context.contact.isSecretVault ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]' : 'border-dark-input text-gray-400'"
                      class="hover:text-white text-[11px] font-bold border px-2 py-1 rounded-lg">
                {{ context.contact.isSecretVault ? '🔒 Vaulted' : 'Vault' }}
              </button>
              <button (click)="openSafetyVerify(context.contact)" [class.text-state-success]="context.contact.verified" [class.text-gray-400]="!context.contact.verified" class="hover:text-white text-xs font-bold border border-dark-input px-2.5 py-1 rounded-lg">
                {{ context.contact.verified ? '✓ Verified' : 'Verify Keys' }}
              </button>
            }
            <button (click)="triggerFireBurn()" title="Burn Chat Immediately"
                    class="fire-btn-glow px-2 py-1 rounded-lg bg-[#EF4444]/15 border border-[#F97316]/50 text-[#FDBA74] text-xs font-bold">
              🔥
            </button>
            <button class="text-gray-400 hover:text-state-danger" title="Wipe All" (click)="store.wipeAll()">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
        </header>

        <!-- Telegram-Style Asymmetric Messages + Fire Sweep -->
        <div class="relative flex-1 overflow-hidden flex flex-col">
          @if (fireBurning()) {
            <div class="fire-sweep-overlay"></div>
          }
          <div #scrollContainer class="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide" [ngClass]="store.theme().wallpaper">
          <div class="mt-3 mb-5 px-2 text-center">
            <div class="w-12 h-12 mx-auto rounded-full bg-dark-surface flex items-center justify-center text-lg font-bold text-white mb-2 ring-2 ring-[#2AABEE]/30">{{ context.initials }}</div>
            <h1 class="text-base font-bold text-white">{{ context.name }}</h1>
            <p class="text-gray-400 text-[11px] mt-1">
              E2EE X25519 + Ed25519 + AES-256-GCM • {{ store.premiumSvc.isPro() ? '256B Padded' : 'Standard Envelope' }}
              @if (context.adminLimit > 0) {
                <span class="text-ephemeral-light block mt-0.5">Group Burn Limit: {{ formatDuration(context.adminLimit) }}.</span>
              }
            </p>
          </div>

          @for (msg of store.currentConversationMessages(); track msg.id) {
            <div class="group flex flex-col px-1 blur-fade-enter"
                 [ngClass]="msg.senderId === 'system' ? 'items-center' : (msg.senderId === 'me' ? 'items-end' : 'items-start')"
                 [style.opacity]="calculateOpacity(msg)">
              @if (msg.senderId === 'system') {
                <span class="bg-state-danger/15 text-state-danger text-xs px-3 py-1 rounded-full">{{ msg.text }}</span>
              } @else {
                <div class="max-w-[84%] sm:max-w-[74%] rounded-2xl px-3.5 py-2 shadow-sm relative border"
                     [ngClass]="msg.senderId === 'me'
                       ? 'bg-gradient-to-br from-[#1C3B57] to-[#162C46] border-[#2AABEE]/35 text-gray-100 rounded-br-sm'
                       : 'bg-dark-surface border-dark-input text-gray-100 rounded-bl-sm'">

                  @if (context.type === 'server' && msg.senderId !== 'me') {
                    <div class="text-[11px] font-bold text-[#38BDF8] mb-0.5">{{ msg.senderAlias }}</div>
                  }

                  @if (msg.replyToSnippet) {
                    <div class="mb-1.5 pl-2 border-l-2 border-[#38BDF8] bg-black/20 rounded-r py-1 pr-2">
                      <div class="text-[10px] font-bold text-[#38BDF8]">{{ msg.replyToAlias || 'Reply' }}</div>
                      <div class="text-[11px] text-gray-300 truncate max-w-[220px]">{{ msg.replyToSnippet }}</div>
                    </div>
                  }

                  <div class="whitespace-pre-wrap break-words text-[13.5px] leading-snug">
                    @for (seg of parseSegments(msg.text); track $index) {
                      @if (seg.spoiler) {
                        <span (click)="toggleSpoiler(msg.id + '-' + $index)"
                              class="tg-spoiler"
                              [class.revealed]="isSpoilerOpen(msg.id + '-' + $index)"
                              title="Click to reveal spoiler">{{ seg.text }}</span>
                      } @else {
                        <span>{{ seg.text }}</span>
                      }
                    }
                  </div>

                  @if (msg.attachmentName && !msg.isBurned && msg.attachmentDataUrl) {
                    <div class="mt-2 p-2.5 rounded-xl bg-black/30 border border-[#38BDF8]/35 space-y-2 max-w-[260px]">
                      @if (!msg.isViewOnce && msg.attachmentMime?.startsWith('image/')) {
                        <img [src]="msg.attachmentDataUrl" [alt]="msg.attachmentName" class="w-full max-h-40 object-cover rounded-lg">
                      }
                      <div class="text-xs font-bold text-white truncate">{{ msg.attachmentName }}</div>
                      <div class="text-[10px] font-mono text-gray-400">
                        {{ formatFileKb(msg.attachmentSize || 0) }} • SHA256 {{ (msg.attachmentSha256 || '').slice(0, 10) }}...
                      </div>
                      <button (click)="store.consumeAttachment(msg)"
                              class="w-full py-1.5 rounded-lg text-[11px] font-bold border transition-colors"
                              [ngClass]="msg.isViewOnce ? 'bg-[#EF4444]/15 border-[#F97316]/50 text-[#FDBA74]' : 'bg-[#2AABEE]/15 border-[#2AABEE]/40 text-[#38BDF8]'">
                        {{ msg.isViewOnce ? 'Open View-Once & Burn 🔥' : 'Save Encrypted File' }}
                      </button>
                    </div>
                  }

                  @if (extractLinks(msg.text); as links) {
                    @if (links.length > 0 && !msg.isBurned) {
                      <div class="flex flex-wrap gap-1.5 mt-1.5">
                        @for (lnk of links; track lnk) {
                          <button (click)="store.browserSvc.open(lnk)"
                                  class="px-2 py-0.5 rounded-lg bg-[#7C3AED]/20 border border-[#A855F7]/45 text-[#E9D5FF] text-[10px] font-bold hover:bg-[#7C3AED]/30">
                            {{ store.browserSvc.isOnionUrl(lnk) ? '🧅 Open .onion' : '🌐 Privacy Browser' }}
                          </button>
                        }
                      </div>
                    }
                  }

                  <div class="mt-1 flex items-center justify-end gap-1.5 text-[10px] font-mono"
                       [ngClass]="msg.senderId === 'me' ? 'text-[#93C5FD]' : 'text-gray-400'">
                    @if (msg.silent) {
                      <span title="Sent silently">🔇</span>
                    }
                    <span>{{ calculateTimeRemaining(msg) }}</span>
                    <span>•</span>
                    <span>{{ formatTime(msg.timestamp) }}</span>
                    @if (msg.senderId === 'me') {
                      <span class="font-bold" [ngClass]="msg.status === 'delivered' || msg.status === 'read' ? 'text-[#38BDF8]' : 'text-gray-400'">
                        {{ msg.status === 'delivered' || msg.status === 'read' ? '✓✓' : (msg.status === 'sent' ? '✓' : '⏳') }}
                      </span>
                    }
                  </div>
                </div>

                @if (msg.reactions && msg.reactions.length > 0) {
                  <div class="flex flex-wrap gap-1 mt-1 px-1">
                    @for (emoji of msg.reactions; track emoji) {
                      <button (click)="store.toggleReaction(msg.id, emoji)"
                              class="watermelon-spring px-2 py-0.5 rounded-full bg-dark-surface border border-[#2AABEE]/35 text-xs hover:border-[#2AABEE]">
                        {{ emoji }}
                      </button>
                    }
                  </div>
                }

                <div class="flex items-center gap-1 mt-1 opacity-70 group-hover:opacity-100 transition-opacity">
                  @for (em of quickReactions; track em) {
                    <button (click)="store.toggleReaction(msg.id, em)"
                            class="w-6 h-6 rounded-full hover:bg-dark-surface text-xs flex items-center justify-center">{{ em }}</button>
                  }
                  <button (click)="store.replyTarget.set(msg)" class="px-1.5 py-0.5 rounded bg-dark-surface/80 hover:text-white text-[10px] text-gray-400" title="Reply">↩ Reply</button>
                  <button (click)="store.burnMessage(msg.id)" class="px-1.5 py-0.5 rounded bg-dark-surface/80 hover:text-state-danger text-[10px] text-gray-400" title="Burn">🗑</button>
                </div>
              }
            </div>
          }
          </div>
        </div>

        <!-- Composer + Reply Bar + Staged Burning File -->
        <div class="p-3 bg-dark-bg flex-shrink-0 space-y-2 border-t border-dark-divider/50">
          @if (stagedFile(); as sf) {
            <div class="p-3 rounded-xl bg-dark-surface border border-[#38BDF8]/40 space-y-2 blur-fade-enter">
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-bold text-white truncate">📎 {{ sf.name }}</div>
                  <div class="text-[10px] text-gray-400">
                    {{ formatFileKb(sf.size) }} • Tier limit {{ currentMaxFileKb() }} KB
                  </div>
                </div>
                <button (click)="clearStagedFile()" class="text-gray-400 hover:text-white text-xs px-1">✕</button>
              </div>

              <div class="px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between"
                   [ngClass]="store.peerResponding() === true ? 'bg-[#14532D] text-[#86EFAC]' : (store.peerResponding() === false ? 'bg-[#7F1D1D] text-[#FCA5A5]' : 'bg-[#0C4A6E] text-[#BAE6FD]')">
                <span>{{ store.peerPingStatus() || 'Confirming peer online...' }}</span>
                <button (click)="store.pingActivePeer()" class="font-bold underline ml-2">Ping</button>
              </div>

              @if (fileSendError()) {
                <div class="text-[11px] text-state-danger font-bold">{{ fileSendError() }}</div>
              }

              <div class="flex items-center justify-between gap-2">
                <label class="flex items-center gap-1.5 text-[11px] text-gray-300 cursor-pointer">
                  <input type="checkbox" [checked]="stagedViewOnce() && canViewOnce()" (change)="toggleViewOnce($event)">
                  <span>{{ canViewOnce() ? 'View-Once 🔥' : 'View-Once (Pro 🔒)' }}</span>
                </label>
                <div class="flex gap-1.5">
                  @if (store.peerResponding() === false) {
                    <button (click)="sendStagedFile()" class="px-2.5 py-1.5 rounded-lg bg-dark-bg border border-dark-input text-[10px] text-gray-300 font-bold">
                      Queue Offline
                    </button>
                  }
                  <button (click)="sendStagedFile()" [disabled]="store.peerResponding() !== true"
                          class="px-3 py-1.5 rounded-lg bg-[#16A34A] disabled:opacity-45 text-white text-xs font-bold">
                    Send Burning File
                  </button>
                </div>
              </div>
            </div>
          }
          @if (store.replyTarget(); as rt) {
            <div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-dark-surface border-l-4 border-[#2AABEE] blur-fade-enter">
              <div class="min-w-0">
                <div class="text-[11px] font-bold text-[#38BDF8]">Replying to {{ rt.senderId === 'me' ? 'Yourself' : rt.senderAlias }}</div>
                <div class="text-xs text-gray-300 truncate">{{ rt.text }}</div>
              </div>
              <button (click)="store.replyTarget.set(null)" class="text-gray-400 hover:text-white text-xs px-1">✕</button>
            </div>
          }
          <div class="bg-dark-input rounded-xl flex items-center gap-1.5 px-2.5 py-2 border border-dark-divider focus-within:border-[#2AABEE]/70">
            <select [ngModel]="expirySelection" (ngModelChange)="onExpiryChanged($event)" class="bg-dark-surface text-xs text-gray-200 rounded px-2 py-1 outline-none">
              <option value="5000">{{ store.premiumSvc.isPro() ? '5s Pro' : '5s (Pro 🔒)' }}</option>
              <option value="10000">{{ store.premiumSvc.isPro() ? '10s Pro' : '10s (Pro 🔒)' }}</option>
              <option value="15000">15s</option>
              <option value="60000">1m</option>
              <option value="3600000">1h</option>
              <option value="86400000">1d</option>
              <option value="604800000">1w</option>
              <option value="2592000000">{{ store.premiumSvc.isPro() ? '30d Pro' : '30d (Pro 🔒)' }}</option>
            </select>
            <button (click)="toggleSilent()" [title]="store.premiumSvc.isMax() ? 'Toggle Silent Send' : 'Max Feature: Silent Send'"
                    class="px-2 py-1 rounded text-xs font-bold transition-colors"
                    [ngClass]="store.silentSend() && store.premiumSvc.isMax() ? 'bg-[#38BDF8]/20 text-[#38BDF8]' : 'text-gray-400 hover:text-white'">
              {{ store.silentSend() && store.premiumSvc.isMax() ? '🔇' : '🔔' }}
            </button>
            @if (context.contact) {
              <input #fileInput type="file" hidden (change)="onFilePicked($event)">
              <button (click)="fileInput.click()" title="Attach Burning File (Ping Verified)"
                      class="px-1.5 py-1 rounded text-xs text-gray-300 hover:text-white">📎</button>
            }
            <button (click)="wrapSpoiler()" title="Wrap ||spoiler||" class="px-1.5 py-1 rounded text-[11px] font-mono text-gray-400 hover:text-white">||</button>
            <input [(ngModel)]="messageText" (keydown.enter)="onEnter($event)" placeholder="Encrypted message to {{ context.name }}"
                   class="flex-1 bg-transparent text-gray-100 placeholder-gray-500 outline-none text-sm min-w-0" autocomplete="off" spellcheck="false">
            <button (click)="send()" [disabled]="!messageText.trim()" class="magic-shimmer-btn watermelon-spring px-3.5 py-1.5 bg-[#2AABEE] hover:bg-[#1E96D1] disabled:opacity-40 text-white rounded-lg text-xs font-bold">
              Send
            </button>
          </div>
        </div>
      </div>

      <!-- Safety Number Modal -->
      @if (verifyingContact(); as vc) {
        <div class="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4" (click)="verifyingContact.set(null)">
          <div class="bg-dark-surface rounded-xl w-full max-w-sm p-5 border border-ephemeral/30 space-y-4 text-center" (click)="$event.stopPropagation()">
            <h3 class="text-lg font-bold text-white">Verify Safety Number</h3>
            <p class="text-xs text-gray-400">Compare this 60-digit Safety Number with <strong>{{ vc.name }}</strong> (identical on Android & Web):</p>
            <pre class="bg-dark-bg p-3 rounded-lg border border-dark-input font-mono text-sm text-white leading-6 whitespace-pre-wrap">{{ safetyNumberText() }}</pre>
            <div class="text-[11px] font-mono text-ephemeral-light">Fingerprint: {{ vc.publicKeyFingerprint }}</div>
            <div class="flex gap-2">
              <button (click)="verifyingContact.set(null)" class="flex-1 py-2 text-gray-400 text-sm">Close</button>
              <button (click)="toggleVerified(vc)" class="flex-1 py-2 rounded-lg text-white font-bold text-sm" [ngClass]="vc.verified ? 'bg-state-danger' : 'bg-state-success'">
                {{ vc.verified ? 'Clear Verified' : 'Mark Verified' }}
              </button>
            </div>
          </div>
        </div>
      }
    } @else {
      <div class="h-full flex flex-col items-center justify-center text-gray-400 bg-dark-bg p-8 text-center space-y-5 blur-fade-enter">
        <img [src]="store.premiumSvc.isPro() ? 'logo-pro.png' : 'logo-dark.png'" alt="iLing Shield" class="watermelon-spring w-24 h-24 rounded-2xl object-contain">
        <div>
          <h3 class="text-lg font-bold text-gray-200 mb-1">No active secure channel</h3>
          <p class="text-xs text-gray-400 max-w-sm">Pair a second device from the sidebar ("+ Pair Device") or select a chat folder to start encrypted 2-way communication.</p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button (click)="openPro.emit()" class="magic-shimmer-btn watermelon-spring px-4 py-2 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#111827] text-xs font-black">
            iLing Pro / Max (M-Pesa STK)
          </button>
          <a [href]="store.premiumSvc.community.latestReleaseUrl" target="_blank" rel="noopener noreferrer"
             class="watermelon-spring px-4 py-2 rounded-xl bg-[#23A559]/20 border border-[#23A559]/50 text-[#34D399] text-xs font-bold hover:bg-[#23A559]/30">
            Android App APK
          </a>
        </div>
        <app-community-icons [telegramShareUrl]="telegramShareHref()"></app-community-icons>
      </div>
    }
  `,
})
export class ChatViewComponent implements AfterViewChecked {
  store = inject(StoreService);
  openPro = output<void>();
  messageText = '';
  expirySelection = String(this.store.defaultExpiry());
  showPrivacyMismatch = signal(false);
  verifyingContact = signal<Contact | null>(null);
  safetyNumberText = signal('');
  revealedSpoilers = signal<Set<string>>(new Set());
  fireBurning = signal(false);
  stagedFile = signal<File | null>(null);
  stagedViewOnce = signal(false);
  fileSendError = signal('');
  readonly quickReactions = ['❤️', '👍', '🔥', '🔒', '⚡', '👀'];

  triggerFireBurn() {
    this.fireBurning.set(true);
    setTimeout(async () => {
      await this.store.burnConversationImmediately();
      this.fireBurning.set(false);
    }, 640);
  }

  onFilePicked(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    this.fileSendError.set('');
    this.stagedFile.set(f);
    this.store.pingActivePeer();
  }

  clearStagedFile() {
    this.stagedFile.set(null);
    this.fileSendError.set('');
    this.store.peerPingStatus.set(null);
    this.store.peerResponding.set(null);
  }

  canViewOnce(): boolean {
    return this.store.premiumSvc.isPro();
  }

  toggleViewOnce(ev: Event) {
    const checked = (ev.target as HTMLInputElement).checked;
    if (!this.canViewOnce()) {
      (ev.target as HTMLInputElement).checked = false;
      this.openPro.emit();
      return;
    }
    this.stagedViewOnce.set(checked);
  }

  currentMaxFileKb(): number {
    const tier = this.store.premiumSvc.activeTier();
    return tier === 'max' ? 640 : tier === 'pro' ? 384 : 128;
  }

  async sendStagedFile() {
    const f = this.stagedFile();
    if (!f) return;
    const expiryMs = parseInt(this.expirySelection, 10);
    const err = await this.store.sendEncryptedFile(f, expiryMs, this.stagedViewOnce());
    if (err) {
      this.fileSendError.set(err);
      return;
    }
    this.clearStagedFile();
  }

  formatFileKb(bytes: number): string {
    return `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
  }

  extractLinks(text: string): string[] {
    const m = text.match(/(https?:\/\/[^\s]+|[a-z2-7]{16,56}\.onion[^\s]*)/gi);
    return m ? Array.from(new Set(m)) : [];
  }

  telegramShareHref(): string {
    const url = typeof window !== 'undefined' ? window.location.origin : 'https://iling-secure-v1.pages.dev';
    return this.store.premiumSvc.buildTelegramShareUrl(url, this.store.telegramRefCode());
  }

  toggleVault(contact: Contact) {
    if (!this.store.premiumSvc.isMax()) {
      this.openPro.emit();
      return;
    }
    this.store.toggleContactSecretVault(contact.id);
  }

  toggleSilent() {
    if (!this.store.premiumSvc.isMax()) {
      this.openPro.emit();
      return;
    }
    this.store.silentSend.update((v) => !v);
  }

  wrapSpoiler() {
    if (!this.messageText.trim()) {
      this.messageText = '||secret||';
    } else if (!this.messageText.includes('||')) {
      this.messageText = `||${this.messageText.trim()}||`;
    }
  }

  parseSegments(text: string): { text: string; spoiler: boolean }[] {
    const out: { text: string; spoiler: boolean }[] = [];
    const regex = /\|\|(.+?)\|\|/gs;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        out.push({ text: text.slice(lastIndex, match.index), spoiler: false });
      }
      out.push({ text: match[1], spoiler: true });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length || out.length === 0) {
      out.push({ text: text.slice(lastIndex), spoiler: false });
    }
    return out;
  }

  isSpoilerOpen(key: string): boolean {
    return this.revealedSpoilers().has(key);
  }

  toggleSpoiler(key: string) {
    this.revealedSpoilers.update((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  @ViewChild('scrollContainer') private scrollContainer?: ElementRef;

  activeContext = computed(() => {
    const server = this.store.activeServer();
    if (server) {
      return {
        type: 'server' as const,
        name: server.name,
        initials: server.initials,
        detail: `Secure Group • Limit: ${this.formatDuration(server.adminBurnLimit)}`,
        adminLimit: server.adminBurnLimit,
        contact: null as Contact | null,
      };
    }
    const contact = this.store.activeContact();
    if (contact) {
      return {
        type: 'contact' as const,
        name: contact.name,
        initials: contact.avatarInitials,
        detail: `${contact.publicKeyFingerprint} • ${this.store.activeTransport().toUpperCase()}`,
        adminLimit: 0,
        contact,
      };
    }
    return null;
  });

  ngAfterViewChecked() {
    if (this.scrollContainer) {
      const el = this.scrollContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
    }
  }

  async openSafetyVerify(contact: Contact) {
    this.safetyNumberText.set(await this.store.getSafetyNumber(contact));
    this.verifyingContact.set(contact);
  }

  toggleVerified(contact: Contact) {
    this.store.markContactVerified(contact.id, !contact.verified);
    this.verifyingContact.set(null);
  }

  onEnter(e: Event) {
    e.preventDefault();
    this.send();
  }

  onWindowKeyUp(event: KeyboardEvent) {
    if (event.key === 'PrintScreen') {
      this.store.triggerScreenshotAlert();
    }
  }

  onExpiryChanged(val: string) {
    const ms = parseInt(val, 10);
    if ((ms === 5000 || ms === 10000 || ms === 2592000000) && !this.store.premiumSvc.isPro()) {
      this.expirySelection = String(this.store.defaultExpiry());
      this.openPro.emit();
      return;
    }
    this.expirySelection = val;
  }

  send() {
    if (!this.messageText.trim()) return;
    const expiryMs = parseInt(this.expirySelection, 10);
    const serverId = this.store.activeServerId();
    if (serverId && !this.store.checkBurnCompliance(serverId, expiryMs)) {
      this.showPrivacyMismatch.set(true);
      setTimeout(() => this.showPrivacyMismatch.set(false), 4500);
      return;
    }
    this.store.sendMessage(this.messageText.trim(), expiryMs);
    this.messageText = '';
  }

  formatDuration(ms: number): string {
    if (ms < 60000) return `${ms / 1000} sec`;
    if (ms < 3600000) return `${Math.floor(ms / 60000)} min`;
    if (ms < 86400000) return `${Math.floor(ms / 3600000)} hr`;
    return `${Math.floor(ms / 86400000)} days`;
  }

  calculateOpacity(msg: Message): number {
    const left = msg.expiresAt - this.store.nowMs();
    if (left <= 0) return 0;
    const ratio = left / msg.expiryDuration;
    return ratio < 0.2 ? Math.max(0.25, ratio * 5) : 1;
  }

  calculateTimeRemaining(msg: Message): string {
    const left = Math.max(0, msg.expiresAt - this.store.nowMs());
    if (left > 3600000) return `${Math.ceil(left / 3600000)}h`;
    if (left > 60000) return `${Math.ceil(left / 60000)}m`;
    return `${Math.ceil(left / 1000)}s`;
  }

  formatTime(ts: number): string {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}
