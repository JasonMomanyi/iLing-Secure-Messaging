
import { Component, inject, signal, effect, ElementRef, ViewChild, AfterViewChecked, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService, Message } from '../services/store.service';

@Component({
  selector: 'app-chat-view',
  standalone: true,
  imports: [CommonModule, FormsModule],
  host: {
    '(window:keyup)': 'onWindowKeyUp($event)'
  },
  template: `
    @if (activeContext(); as context) {
      
      <!-- Privacy Shield (unchanged) -->
      @if (!securityEnabled()) {
        <div class="absolute inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
          <div class="bg-dark-surface rounded-lg p-6 max-w-sm w-full text-center">
            <h3 class="text-xl font-bold text-white mb-2">Secure Channel</h3>
            <p class="text-gray-400 text-sm mb-6">Enter secure mode to decrypt messages.</p>
            <button (click)="enableSecurity()" class="w-full py-3 bg-ephemeral text-white rounded font-medium">
              Enter Channel
            </button>
          </div>
        </div>
      }

      <!-- Visual Alarm -->
      @if (store.screenshotAlert()) {
        <div class="absolute inset-0 z-40 bg-state-danger/20 pointer-events-none animate-pulse"></div>
        <div class="absolute top-20 left-1/2 transform -translate-x-1/2 z-50 bg-state-danger text-white px-4 py-1 rounded font-bold shadow-lg animate-bounce text-sm">
          SCREENSHOT DETECTED
        </div>
      }

      <!-- Privacy Mismatch Toast -->
      @if (showPrivacyMismatch()) {
          <div class="absolute bottom-24 left-1/2 transform -translate-x-1/2 z-50 bg-state-danger text-white px-4 py-3 rounded shadow-lg animate-bounce flex items-center gap-3 w-max max-w-[90%]">
             <svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
             <div class="text-sm">
                 <div class="font-bold">Protocol Mismatch</div>
                 <div>Privacy settings do not allow you to text. Max burn limit is {{ formatDuration(context.adminLimit) }}.</div>
             </div>
          </div>
      }

      <div class="flex flex-col h-full bg-dark-bg">
        <!-- Header -->
        <header class="h-14 px-4 border-b border-dark-divider flex items-center justify-between bg-dark-surface shadow-sm flex-shrink-0 z-10">
          <div class="flex items-center gap-3 overflow-hidden">
            <!-- Mobile Back Button -->
            <button class="lg:hidden text-gray-400 hover:text-white mr-1" (click)="store.exitChat()">
               <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path></svg>
            </button>
            
            <div class="text-xl font-bold text-gray-500">
                {{ context.type === 'server' ? '#' : '@' }}
            </div>
            <div>
                <h2 class="text-base font-bold text-white truncate leading-tight">{{ context.name }}</h2>
                <div class="text-[10px] text-gray-400 font-mono hidden sm:block">
                   {{ context.detail }}
                </div>
            </div>
          </div>
          
          <div class="flex items-center gap-4">
             <button class="text-gray-400 hover:text-state-danger transition-colors" (click)="store.wipeAll()">
               <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
             </button>
          </div>
        </header>

        <!-- Message Area -->
        <div #scrollContainer 
             class="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-6 scrollbar-hide"
             [ngClass]="store.theme().wallpaper">
             
          <!-- Welcome Message -->
          <div class="mt-8 mb-8 px-4">
             <div class="w-16 h-16 rounded-full bg-dark-surface flex items-center justify-center text-2xl font-bold text-white mb-4">
               {{ context.initials }}
             </div>
             <h1 class="text-2xl font-bold text-white mb-1">Welcome to {{ context.name }}.</h1>
             <p class="text-gray-400 text-sm">
                 This is a secure, ephemeral channel. Messages are E2E encrypted.
                 @if (context.adminLimit > 0) {
                     <br><span class="text-ephemeral">Group Policy: Messages burn after {{ formatDuration(context.adminLimit) }}.</span>
                 }
             </p>
          </div>

          @for (msg of store.currentConversationMessages(); track msg.id) {
            <div class="group flex gap-4 px-2 py-1 animate-fade-in relative"
                 [style.opacity]="calculateOpacity(msg)">
              
              @if (msg.senderId === 'system') {
                 <div class="w-full flex justify-center py-2">
                     <span class="bg-state-danger/10 text-state-danger text-xs px-2 py-1 rounded">{{ msg.text }}</span>
                 </div>
              } @else {
                  <!-- Avatar -->
                  <div class="flex-shrink-0 pt-1 cursor-pointer">
                     @if (msg.senderId === 'me') {
                        <div class="w-10 h-10 rounded-full bg-ephemeral flex items-center justify-center text-white text-sm font-bold overflow-hidden"
                             [ngClass]="!store.userProfile().avatarImage ? store.userProfile().avatarColor : ''">
                             @if(store.userProfile().avatarImage) {
                               <img [src]="store.userProfile().avatarImage" class="w-full h-full object-cover">
                             } @else {
                               ME
                             }
                        </div>
                     } @else {
                        <div class="w-10 h-10 rounded-full bg-dark-surface flex items-center justify-center text-white text-sm font-bold">{{ context.initials }}</div>
                     }
                  </div>
                  
                  <div class="flex-1 min-w-0">
                      <div class="flex items-baseline gap-2 mb-1">
                          <span class="font-medium text-white cursor-pointer hover:underline text-sm">
                              {{ msg.senderId === 'me' ? store.userProfile().name : (context.type === 'server' ? 'Operative' : context.name) }}
                          </span>
                          <span class="text-[10px] text-gray-500">{{ formatTime(msg.timestamp) }}</span>
                          
                          <!-- Expire Timer visual -->
                          <span class="text-[10px] text-gray-600 ml-auto tabular-nums">{{ calculateTimeRemaining(msg) }} left</span>
                      </div>
                      
                      <!-- Message Bubble -->
                      <div class="whitespace-pre-wrap break-words leading-relaxed text-[0.9375rem] p-3 rounded-2xl w-fit max-w-[95%] shadow-sm relative group-hover:shadow-md transition-shadow"
                           [ngClass]="{
                             'bg-gradient-to-br from-ephemeral/20 to-ephemeral/5 border border-ephemeral/30 text-gray-100 rounded-tl-none': msg.senderId === 'me',
                             'bg-dark-input/60 border border-transparent text-gray-300 rounded-tl-none': msg.senderId !== 'me'
                           }">
                        {{ msg.text }}
                      </div>
                  </div>

                  <!-- Hover Actions -->
                  <div class="absolute right-4 top-2 bg-dark-surface border border-dark-input rounded shadow-sm opacity-0 group-hover:opacity-100 flex items-center transition-opacity">
                     <button class="p-1.5 hover:bg-dark-hover text-state-danger transition-colors" title="Delete" (click)="store.burnMessage(msg.id)">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                     </button>
                  </div>
              }
            </div>
          }
          <div class="h-2"></div>
        </div>

        <!-- Input Area (Sticky Bottom) -->
        <div class="p-4 bg-dark-bg flex-shrink-0 z-20 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div class="bg-dark-input rounded-lg flex items-center px-4 py-2.5 shadow-inner border border-dark-divider focus-within:border-ephemeral/50 transition-colors">
            <button class="text-gray-400 hover:text-gray-200 mr-3">
               <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
            </button>
            
            <input 
              #msgInput
              type="text"
              [(ngModel)]="messageText"
              (keydown.enter)="onEnter($event)"
              placeholder="Message {{ context.name }}"
              class="flex-1 bg-transparent text-gray-200 placeholder-gray-500 outline-none text-[0.9375rem]"
              autocomplete="off">
              
            <div class="flex items-center gap-3 ml-2">
                <!-- Expiry Icon Indicator -->
                <div class="text-gray-500 hover:text-ephemeral cursor-pointer relative group">
                   <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                   
                   <!-- Expiry Dropdown/Tooltip -->
                   <div class="absolute bottom-full mb-2 -left-8 w-40 bg-black border border-gray-700 rounded shadow-xl hidden group-hover:block z-50 overflow-hidden">
                     <div class="text-[10px] text-gray-400 p-2 border-b border-gray-700 uppercase font-bold">Self-Destruct Timer</div>
                     <div class="flex flex-col">
                        <button (click)="expirySelection = '60000'" [class.text-ephemeral]="expirySelection === '60000'" class="px-2 py-2 text-left hover:bg-gray-800 text-xs">1 Minute</button>
                        <button (click)="expirySelection = '3600000'" [class.text-ephemeral]="expirySelection === '3600000'" class="px-2 py-2 text-left hover:bg-gray-800 text-xs">1 Hour</button>
                        <button (click)="expirySelection = '86400000'" [class.text-ephemeral]="expirySelection === '86400000'" class="px-2 py-2 text-left hover:bg-gray-800 text-xs">1 Day</button>
                        <button (click)="expirySelection = '604800000'" [class.text-ephemeral]="expirySelection === '604800000'" class="px-2 py-2 text-left hover:bg-gray-800 text-xs">1 Week</button>
                     </div>
                   </div>
                </div>
                
                <button 
                  (click)="send()"
                  [disabled]="!messageText.trim()"
                  class="text-ephemeral hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                  <svg class="w-5 h-5 transform rotate-90" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z"></path></svg>
                </button>
            </div>
          </div>
        </div>

      </div>
    } @else {
      <!-- Empty State / Desktop Placeholder -->
      <div class="h-full flex flex-col items-center justify-center text-gray-500 bg-dark-bg p-8 text-center">
        <div class="w-24 h-24 rounded-full bg-dark-surface flex items-center justify-center mb-6 shadow-xl border border-dark-input">
           <svg class="w-12 h-12 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z"></path></svg>
        </div>
        <h3 class="text-lg font-bold text-gray-400 mb-2">No active secure channel</h3>
        <p class="text-sm">Select a contact or group from the sidebar to start an encrypted session.</p>
      </div>
    }
  `
})
export class ChatViewComponent implements AfterViewChecked {
  store = inject(StoreService);
  messageText = '';
  expirySelection: string = '3600000'; // Default 1h
  securityEnabled = signal<boolean>(false);
  showPrivacyMismatch = signal<boolean>(false);

  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  // Computed Context for Header & Logic
  activeContext = computed(() => {
    const server = this.store.activeServer();
    if (server) {
      return {
        type: 'server',
        name: server.name,
        initials: server.initials,
        detail: 'Secure Group • ' + (server.adminBurnLimit > 0 ? 'Limit: ' + this.formatDuration(server.adminBurnLimit) : 'Unlimited'),
        adminLimit: server.adminBurnLimit
      };
    }
    const contact = this.store.activeContact();
    if (contact) {
      return {
        type: 'contact',
        name: contact.name,
        initials: contact.avatarInitials,
        detail: contact.publicKeyFingerprint,
        adminLimit: 0 // No strict admin limit for DMs in this model, or could be user preference
      };
    }
    return null;
  });

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  scrollToBottom(): void {
    try {
      if (this.scrollContainer) {
        this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
      }
    } catch (err) { }
  }

  async enableSecurity() {
    this.securityEnabled.set(true);
  }

  onEnter(e: Event) {
    e.preventDefault();
    this.send();
  }

  onWindowKeyUp(event: KeyboardEvent) {
    if (event.key === 'PrintScreen') {
      this.store.triggerScreenshotAlert();
    }
    // Attempt to catch standard OS screenshot combos (best effort in browser environment)
    // Mac Cmd+Shift+3 or 4
    if (event.metaKey && event.shiftKey && (event.key === '3' || event.key === '4')) {
      this.store.triggerScreenshotAlert();
    }
    // Windows Win+Shift+S (Snipping Tool) - difficult to capture as OS intercepts, but checking modifiers
    if (event.getModifierState('OS') && event.shiftKey && event.key.toLowerCase() === 's') {
      this.store.triggerScreenshotAlert();
    }
  }

  send() {
    if (!this.messageText.trim()) return;

    const expiryMs = parseInt(this.expirySelection);
    const serverId = this.store.activeServerId();

    // Protocol Mismatch Check
    if (serverId) {
      if (!this.store.checkBurnCompliance(serverId, expiryMs)) {
        this.showPrivacyMismatch.set(true);
        setTimeout(() => this.showPrivacyMismatch.set(false), 5000);
        return;
      }
    }

    this.store.sendMessage(this.messageText, expiryMs);
    this.messageText = '';
  }

  getExpiryLabel(): string {
    return this.formatDuration(parseInt(this.expirySelection));
  }

  formatDuration(ms: number): string {
    if (ms < 60000) return (ms / 1000) + ' sec';
    if (ms < 3600000) return Math.floor(ms / 60000) + ' min';
    if (ms < 86400000) return Math.floor(ms / 3600000) + ' hr';
    if (ms < 604800000) return Math.floor(ms / 86400000) + ' days';
    return Math.floor(ms / 604800000) + ' weeks';
  }

  calculateOpacity(msg: Message): number {
    const now = Date.now();
    const timeLeft = msg.expiresAt - now;
    if (timeLeft <= 0) return 0;
    const ratio = timeLeft / msg.expiryDuration;
    if (ratio < 0.2) return Math.max(0.2, ratio * 5);
    return 1;
  }

  calculateTimeRemaining(msg: Message): string {
    const now = Date.now();
    const left = Math.max(0, msg.expiresAt - now);
    if (left > 3600000) return Math.ceil(left / 3600000) + 'h';
    if (left > 60000) return Math.ceil(left / 60000) + 'm';
    return Math.ceil(left / 1000) + 's';
  }

  formatTime(ts: number): string {
    const date = new Date(ts);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}
