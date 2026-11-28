import { AfterViewChecked, Component, ElementRef, ViewChild, computed, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Contact, Message, StoreService } from '../services/store.service';

@Component({
  selector: 'app-chat-view',
  standalone: true,
  imports: [CommonModule, FormsModule],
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

          <div class="flex items-center gap-3">
            @if (store.premiumSvc.isPro()) {
              <button (click)="openPro.emit()" class="px-2 py-0.5 rounded bg-[#FACC15]/20 border border-[#FACC15]/40 text-[#FACC15] text-[10px] font-black">
                PRO 1.2s
              </button>
            }
            @if (context.contact) {
              <button (click)="openSafetyVerify(context.contact)" [class.text-state-success]="context.contact.verified" [class.text-gray-400]="!context.contact.verified" class="hover:text-white text-xs font-bold border border-dark-input px-2.5 py-1 rounded-lg">
                {{ context.contact.verified ? '✓ Verified' : 'Verify Keys' }}
              </button>
            }
            <button class="text-gray-400 hover:text-state-danger" title="Wipe All" (click)="store.wipeAll()">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
        </header>

        <!-- Messages -->
        <div #scrollContainer class="flex-1 overflow-y-auto p-4 space-y-5 scrollbar-hide" [ngClass]="store.theme().wallpaper">
          <div class="mt-4 mb-6 px-2">
            <div class="w-12 h-12 rounded-full bg-dark-surface flex items-center justify-center text-lg font-bold text-white mb-2">{{ context.initials }}</div>
            <h1 class="text-xl font-bold text-white">Welcome to {{ context.name }}.</h1>
            <p class="text-gray-400 text-xs mt-1">
              End-to-end encrypted with X25519 + Ed25519 + AES-256-GCM.
              @if (context.adminLimit > 0) {
                <span class="text-ephemeral-light block mt-1">Group Burn Limit: {{ formatDuration(context.adminLimit) }}.</span>
              }
            </p>
          </div>

          @for (msg of store.currentConversationMessages(); track msg.id) {
            <div class="group flex gap-3 px-2 py-1 relative" [style.opacity]="calculateOpacity(msg)">
              @if (msg.senderId === 'system') {
                <div class="w-full flex justify-center">
                  <span class="bg-state-danger/15 text-state-danger text-xs px-3 py-1 rounded">{{ msg.text }}</span>
                </div>
              } @else {
                <div class="w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
                     [ngClass]="msg.senderId === 'me' ? store.userProfile().avatarColor : 'bg-dark-surface'">
                  {{ msg.senderId === 'me' ? 'ME' : context.initials }}
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="font-semibold text-white text-xs">{{ msg.senderId === 'me' ? store.userProfile().name : msg.senderAlias }}</span>
                    <span class="text-[10px] text-gray-500">{{ formatTime(msg.timestamp) }}</span>
                    <span class="text-[10px] text-gray-500 ml-auto font-mono">{{ calculateTimeRemaining(msg) }} left</span>
                    @if (msg.senderId === 'me') {
                      <span class="text-[11px] font-bold" [class.text-state-success]="msg.status === 'delivered' || msg.status === 'read'" [class.text-gray-500]="msg.status !== 'delivered' && msg.status !== 'read'">
                        {{ msg.status === 'delivered' || msg.status === 'read' ? '✓✓' : (msg.status === 'sent' ? '✓' : '⏳') }}
                      </span>
                    }
                    <button (click)="store.burnMessage(msg.id)" class="text-gray-500 hover:text-state-danger text-xs" title="Burn">🗑</button>
                  </div>
                  <div class="whitespace-pre-wrap break-words text-sm p-3 rounded-2xl w-fit max-w-[90%]"
                       [ngClass]="msg.senderId === 'me' ? 'bg-ephemeral/20 border border-ephemeral/30 text-gray-100 rounded-tl-none' : 'bg-dark-input/80 text-gray-200 rounded-tl-none'">
                    {{ msg.text }}
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Composer -->
        <div class="p-3 bg-dark-bg flex-shrink-0">
          <div class="bg-dark-input rounded-xl flex items-center px-3 py-2 border border-dark-divider focus-within:border-ephemeral/60">
            <select [ngModel]="expirySelection" (ngModelChange)="onExpiryChanged($event)" class="bg-dark-surface text-xs text-gray-200 rounded px-2 py-1 mr-2 outline-none">
              <option value="5000">{{ store.premiumSvc.isPro() ? '5s Pro' : '5s (Pro 🔒)' }}</option>
              <option value="10000">{{ store.premiumSvc.isPro() ? '10s Pro' : '10s (Pro 🔒)' }}</option>
              <option value="15000">15s</option>
              <option value="60000">1m</option>
              <option value="3600000">1h</option>
              <option value="86400000">1d</option>
              <option value="604800000">1w</option>
              <option value="2592000000">{{ store.premiumSvc.isPro() ? '30d Pro' : '30d (Pro 🔒)' }}</option>
            </select>
            <input [(ngModel)]="messageText" (keydown.enter)="onEnter($event)" placeholder="Encrypted message to {{ context.name }}"
                   class="flex-1 bg-transparent text-gray-100 placeholder-gray-500 outline-none text-sm" autocomplete="off" spellcheck="false">
            <button (click)="send()" [disabled]="!messageText.trim()" class="ml-2 px-3 py-1.5 bg-ephemeral hover:bg-ephemeral-dark disabled:opacity-40 text-white rounded-lg text-xs font-bold">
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
      <div class="h-full flex flex-col items-center justify-center text-gray-400 bg-dark-bg p-8 text-center space-y-4">
        <div class="w-20 h-20 rounded-full bg-dark-surface flex items-center justify-center border border-dark-input text-2xl font-bold text-ephemeral">iL</div>
        <div>
          <h3 class="text-lg font-bold text-gray-200 mb-1">No active secure channel</h3>
          <p class="text-xs text-gray-400 max-w-sm">Pair a second device from the sidebar ("+ Pair Device") or select a contact/group to start encrypted 2-way communication.</p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button (click)="openPro.emit()" class="px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#111827] text-xs font-black">
            Upgrade to iLing Pro (M-Pesa / Card)
          </button>
          <a [href]="store.premiumSvc.developer.latestReleaseUrl" target="_blank" rel="noopener noreferrer"
             class="px-4 py-2 rounded-xl bg-[#23A559]/20 border border-[#23A559]/50 text-[#34D399] text-xs font-bold hover:bg-[#23A559]/30">
            Download Android App ↗
          </a>
        </div>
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
