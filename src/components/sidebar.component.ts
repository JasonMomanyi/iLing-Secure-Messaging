import { Component, ElementRef, OnDestroy, ViewChild, computed, effect, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import jsQR from 'jsqr';
import { CryptoService } from '../services/crypto.service';
import { StoreService } from '../services/store.service';
import { TransportMode } from '../services/transport.service';
import { CommunityIconsComponent } from './community-icons.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule, CommunityIconsComponent],
  styles: [`
    .contact-item.active { background-color: rgba(var(--color-ephemeral-default), 0.14); color: #fff; }
    .contact-item:hover { background-color: #35373C; }
    .custom-scroll::-webkit-scrollbar { width: 4px; }
    .custom-scroll::-webkit-scrollbar-thumb { background: #202225; border-radius: 4px; }
  `],
  template: `
    <div class="flex flex-col h-full bg-dark-sidebar relative">
      <!-- Top Profile Card -->
      <div class="p-3 bg-dark-sidebar flex-shrink-0 z-20">
        <div class="relative overflow-hidden rounded-xl border border-ephemeral/30 bg-gradient-to-br from-ephemeral/15 via-dark-surface to-dark-bg p-3">
          <div class="flex items-center gap-3 mb-3 cursor-pointer" (click)="openSettings.emit()">
            <div class="relative">
              <div class="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-sm overflow-hidden bg-dark-surface ring-2 ring-ephemeral/50"
                   [ngClass]="!store.userProfile().avatarImage ? store.userProfile().avatarColor : ''">
                @if (store.userProfile().avatarImage) {
                  <img [src]="store.userProfile().avatarImage" class="w-full h-full object-cover" alt="Avatar">
                } @else {
                  {{ getMyInitials() }}
                }
              </div>
              <div class="absolute bottom-0 right-0 w-3 h-3 bg-state-success rounded-full border-2 border-dark-surface"></div>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-1.5 min-w-0">
                  <h2 class="text-sm font-bold text-white truncate">{{ store.userProfile().name }}</h2>
                  @if (store.premiumSvc.isMax()) {
                    <span class="px-1.5 py-0.5 rounded bg-[#38BDF8]/20 text-[#38BDF8] text-[9px] font-black">MAX</span>
                  } @else if (store.premiumSvc.isPro()) {
                    <span class="px-1.5 py-0.5 rounded bg-[#FACC15]/20 text-[#FACC15] text-[9px] font-black">PRO</span>
                  }
                </div>
                <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
              </div>
              <p class="text-xs text-ephemeral font-mono truncate">{{ store.userProfile().handle }} • {{ store.myFingerprint().slice(0, 9) }}</p>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-1.5">
            <button (click)="openTransportModal.set(true)" class="flex items-center justify-center gap-1 py-1.5 px-1.5 bg-dark-bg/60 hover:bg-dark-bg text-[10px] font-medium text-gray-200 rounded border border-dark-divider truncate">
              <span class="w-1.5 h-1.5 rounded-full bg-state-success flex-shrink-0"></span>
              <span class="truncate">{{ activeTransportLabel() }}</span>
            </button>
            <button (click)="openGuide.emit()" class="flex items-center justify-center py-1.5 px-1.5 bg-dark-bg/60 hover:bg-dark-bg text-[10px] font-medium text-gray-200 rounded border border-dark-divider">
              Guide
            </button>
            <button (click)="openPro.emit()" class="magic-shimmer-btn watermelon-spring flex items-center justify-center gap-1 py-1.5 px-1.5 rounded border text-[10px] font-bold"
                    [ngClass]="store.premiumSvc.isMax() ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]' : (store.premiumSvc.isPro() ? 'bg-[#FACC15]/15 border-[#FACC15]/40 text-[#FACC15]' : 'bg-[#23A559]/15 border-[#23A559]/40 text-[#34D399]')">
              {{ store.premiumSvc.isMax() ? 'MAX 👑' : (store.premiumSvc.isPro() ? 'Pro ✓' : 'Pro ⚡') }}
            </button>
          </div>
        </div>
      </div>

      <!-- New Chat / New Group -->
      <div class="px-3 pt-1 pb-1.5 grid grid-cols-2 gap-2">
        <button (click)="openAddContact('manual')" class="watermelon-spring flex items-center justify-center gap-2 bg-ephemeral/15 hover:bg-ephemeral/25 border border-ephemeral/35 text-ephemeral-light p-2 rounded-lg text-xs font-bold uppercase">
          + Pair Device
        </button>
        <button (click)="openCreateServer()" class="watermelon-spring flex items-center justify-center gap-2 bg-dark-surface hover:bg-dark-input border border-dark-divider text-gray-200 p-2 rounded-lg text-xs font-bold uppercase">
          + New Group
        </button>
      </div>

      <!-- Privacy Tools Strip: Privacy Browser, Tor Info & Signal Note to Self -->
      <div class="px-3 pb-2 grid grid-cols-3 gap-1.5">
        <button (click)="store.browserSvc.open()" class="watermelon-spring py-1.5 px-2 rounded-lg bg-dark-surface border border-[#38BDF8]/35 text-[#38BDF8] text-[10px] font-bold truncate">
          🌐 Browser
        </button>
        <button (click)="store.browserSvc.open('http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion')" class="watermelon-spring py-1.5 px-2 rounded-lg bg-dark-surface border border-[#A855F7]/35 text-[#E9D5FF] text-[10px] font-bold truncate">
          🧅 .onion
        </button>
        <button (click)="store.openNoteToSelf()" class="watermelon-spring py-1.5 px-2 rounded-lg bg-dark-surface border border-dark-divider text-[#34D399] text-[10px] font-bold truncate">
          📝 Note
        </button>
      </div>

      <!-- Telegram Search + Folder Tabs -->
      <div class="px-3 pb-2 space-y-2">
        <div class="relative">
          <input [ngModel]="store.searchQuery()" (ngModelChange)="store.searchQuery.set($event)"
                 placeholder="Search chats, hashes, messages..."
                 class="w-full bg-dark-bg border border-dark-input focus:border-[#2AABEE] rounded-lg pl-8 pr-7 py-1.5 text-xs text-gray-200 placeholder-gray-500 outline-none">
          <svg class="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"/></svg>
          @if (store.searchQuery()) {
            <button (click)="store.searchQuery.set('')" class="absolute right-2 top-1.5 text-xs text-gray-500 hover:text-white">✕</button>
          }
        </div>
        <div class="grid grid-cols-4 gap-1 bg-dark-bg p-1 rounded-lg border border-dark-divider">
          @for (f of folderTabs; track f.id) {
            <button (click)="selectFolder(f.id)"
                    class="py-1 rounded text-[10px] font-bold transition-colors"
                    [ngClass]="store.activeFolder() === f.id ? 'bg-[#2AABEE]/20 text-[#38BDF8]' : 'text-gray-400 hover:text-gray-200'">
              {{ f.label }}
            </button>
          }
        </div>
      </div>

      @if (store.connectionStatus() !== 'online') {
        <div (click)="openTransportModal.set(true)" class="mx-3 mb-2 px-3 py-1.5 rounded bg-state-warning/10 border border-state-warning/30 text-state-warning text-[10px] font-bold text-center uppercase cursor-pointer">
          Active Medium: {{ activeTransportLabel() }}
        </div>
      }

      <!-- Scrollable List -->
      <div class="flex-1 overflow-y-auto px-2 space-y-0.5 custom-scroll pb-4">
        @if (store.activeFolder() === 'vault') {
          @if (!store.premiumSvc.isMax()) {
            <div class="mx-2 mt-2 p-4 rounded-xl bg-dark-surface border border-[#38BDF8]/30 text-center space-y-2">
              <div class="text-xs font-bold text-white">Secret Vault Folder (Max)</div>
              <p class="text-[11px] text-gray-400">Hide sensitive chats in a PIN-protected Telegram folder with iLing Max.</p>
              <button (click)="openPro.emit()" class="magic-shimmer-btn px-3 py-1.5 rounded-lg bg-[#38BDF8] text-[#0B1120] text-xs font-black">Unlock iLing Max</button>
            </div>
          } @else if (vaultRequiresPin()) {
            <div class="mx-2 mt-2 p-4 rounded-xl bg-dark-surface border border-[#38BDF8]/30 space-y-2">
              <div class="text-xs font-bold text-[#38BDF8]">Enter Vault PIN</div>
              <div class="flex gap-2">
                <input [(ngModel)]="vaultPinEntry" type="password" placeholder="PIN" (keydown.enter)="unlockVault()"
                       class="flex-1 bg-dark-bg border border-dark-input rounded-lg px-2.5 py-1.5 text-xs text-white font-mono">
                <button (click)="unlockVault()" class="px-3 py-1.5 rounded-lg bg-[#2AABEE] text-white text-xs font-bold">Unlock</button>
              </div>
              @if (vaultPinError()) {
                <p class="text-[11px] text-state-danger">{{ vaultPinError() }}</p>
              }
            </div>
          } @else if (visibleContacts().length === 0) {
            <div class="mx-2 mt-2 p-4 rounded-xl bg-dark-surface/60 border border-dashed border-dark-input text-center text-xs text-gray-400">
              No chats in Vault yet. Open any chat and tap "Vault" in the header.
            </div>
          }
        }

        @if (store.activeFolder() === 'all' || store.activeFolder() === 'groups') {
          <div class="mt-2 mb-1 px-3 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
            Groups ({{ visibleServers().length }})
          </div>
          @for (server of visibleServers(); track server.id) {
            <div (click)="store.selectServer(server.id)" class="contact-item flex items-center gap-3 p-2.5 rounded-lg cursor-pointer" [class.active]="store.activeServerId() === server.id">
              <div class="w-9 h-9 rounded-xl bg-ephemeral flex items-center justify-center text-xs font-bold text-white flex-shrink-0">{{ server.initials }}</div>
              <div class="flex-1 min-w-0">
                <div class="flex justify-between items-center">
                  <h3 class="text-sm font-bold text-white truncate"># {{ server.name }}</h3>
                  <span class="text-[10px] text-gray-500">{{ formatTime(server.lastMessageTime) }}</span>
                </div>
                <p class="text-xs text-gray-400 truncate">{{ server.lastMessage || 'Burn policy active' }}</p>
              </div>
            </div>
          }
        }

        @if (store.activeFolder() !== 'groups' && !vaultRequiresPin() && !(store.activeFolder() === 'vault' && !store.premiumSvc.isMax())) {
          <div class="mt-4 mb-1 px-3 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
            {{ store.activeFolder() === 'vault' ? 'Vault Chats' : 'Direct Chats' }} ({{ visibleContacts().length }})
          </div>
          @if (store.contacts().length === 0) {
            <div (click)="openAddContact('mycode')" class="mx-2 p-3 rounded-lg bg-dark-surface/60 border border-dashed border-dark-input cursor-pointer hover:border-ephemeral/50">
              <p class="text-xs font-semibold text-gray-200">No devices paired yet</p>
              <p class="text-[11px] text-gray-400 mt-1">Click here to share your QR / invite link or scan another device.</p>
            </div>
          }
          @for (contact of visibleContacts(); track contact.id) {
            <div (click)="store.selectContact(contact.id)" class="contact-item flex items-center gap-3 p-2.5 rounded-lg cursor-pointer" [class.active]="store.activeContactId() === contact.id">
              <div class="w-9 h-9 rounded-full bg-dark-surface flex items-center justify-center text-xs font-bold text-gray-200 flex-shrink-0">{{ contact.avatarInitials }}</div>
              <div class="flex-1 min-w-0">
                <div class="flex justify-between items-center">
                  <span class="text-sm font-bold text-white truncate flex items-center gap-1">
                    {{ contact.name }}
                    @if (contact.verified) {
                      <span class="text-state-success text-xs" title="Verified Safety Number">✓</span>
                    }
                    @if (contact.isSecretVault) {
                      <span class="text-[10px]" title="Secret Vault">🔒</span>
                    }
                  </span>
                  <span class="text-[10px] text-gray-500">{{ formatTime(contact.lastMessageTime) }}</span>
                </div>
                <p class="text-xs text-gray-400 truncate">{{ contact.lastMessage || contact.publicKeyFingerprint }}</p>
              </div>
            </div>
          }
        }
      </div>

      <!-- Bottom App Download + Custom Community Icons -->
      <div class="p-2.5 border-t border-dark-divider bg-dark-sidebar space-y-2">
        <a [href]="store.premiumSvc.community.latestReleaseUrl" target="_blank" rel="noopener noreferrer"
           class="watermelon-spring w-full py-2 px-3 rounded-lg bg-[#23A559]/15 hover:bg-[#23A559]/25 border border-[#23A559]/40 text-[#34D399] text-xs font-bold flex items-center justify-between transition-colors">
          <span class="flex items-center gap-2">
            <img src="logo-dark.png" alt="iLing" class="w-4 h-4 object-contain">
            <span>Android APK</span>
          </span>
          <span class="text-[10px] font-mono text-[#2AABEE]">{{ store.telegramRefCode() }}</span>
        </a>
        <div class="flex justify-center">
          <app-community-icons [telegramShareUrl]="telegramShareHref()" [showHoverLabel]="false"></app-community-icons>
        </div>
      </div>

      <!-- Add Contact / Pair Device Modal -->
      @if (showAddContactModal()) {
        <div class="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" (click)="closeAddContact()">
          <div class="bg-dark-surface rounded-xl w-full max-w-md shadow-2xl overflow-hidden border border-ephemeral/30" (click)="$event.stopPropagation()">
            <header class="p-4 border-b border-dark-divider flex justify-between items-center">
              <h3 class="text-white font-bold uppercase text-sm">Pair Device (E2EE)</h3>
              <button (click)="closeAddContact()" class="text-gray-400 hover:text-white">✕</button>
            </header>

            <div class="p-2 grid grid-cols-3 gap-1 bg-dark-bg border-b border-dark-divider">
              <button (click)="switchPairTab('manual')" class="py-2 text-[11px] font-bold uppercase rounded" [class.bg-dark-surface]="activeTab() === 'manual'" [class.text-white]="activeTab() === 'manual'" [class.text-gray-500]="activeTab() !== 'manual'">Paste Link</button>
              <button (click)="switchPairTab('scan')" class="py-2 text-[11px] font-bold uppercase rounded" [class.bg-dark-surface]="activeTab() === 'scan'" [class.text-white]="activeTab() === 'scan'" [class.text-gray-500]="activeTab() !== 'scan'">Scan QR</button>
              <button (click)="switchPairTab('mycode')" class="py-2 text-[11px] font-bold uppercase rounded" [class.bg-dark-surface]="activeTab() === 'mycode'" [class.text-white]="activeTab() === 'mycode'" [class.text-gray-500]="activeTab() !== 'mycode'">My Code</button>
            </div>

            <div class="p-5 space-y-4">
              @if (pairError()) {
                <div class="p-2.5 rounded bg-state-danger/15 border border-state-danger text-state-danger text-xs">{{ pairError() }}</div>
              }

              @if (activeTab() === 'manual') {
                <div class="space-y-3">
                  <div>
                    <label class="block text-[11px] uppercase text-gray-400 font-bold mb-1">Alias (Optional)</label>
                    <input [(ngModel)]="newContactName" class="w-full bg-dark-bg border border-dark-input p-2.5 rounded-lg text-white text-sm outline-none focus:border-ephemeral" placeholder="e.g. Alice Android">
                  </div>
                  @if (!advancedManual()) {
                    <div>
                      <label class="block text-[11px] uppercase text-gray-400 font-bold mb-1">Pairing Link (iling://v1/pair?... or https://.../?pair=...)</label>
                      <textarea [(ngModel)]="pairingUriInput" rows="3" class="w-full bg-dark-bg border border-dark-input p-2.5 rounded-lg text-white font-mono text-xs outline-none focus:border-ephemeral" placeholder="Paste invite link from peer's My Code tab"></textarea>
                    </div>
                    <button (click)="pairByUri()" [disabled]="!pairingUriInput.trim()" class="w-full py-2.5 bg-ephemeral hover:bg-ephemeral-dark disabled:opacity-50 text-white rounded-lg font-bold text-sm">
                      Initiate Encrypted Handshake
                    </button>
                  } @else {
                    <input [(ngModel)]="newContactHandle" class="w-full bg-dark-bg border border-dark-input p-2 rounded text-white text-xs" placeholder="@handle">
                    <input [(ngModel)]="manualX25519" class="w-full bg-dark-bg border border-dark-input p-2 rounded text-white font-mono text-xs" placeholder="X25519 Public Key (Base64)">
                    <input [(ngModel)]="manualEd25519" class="w-full bg-dark-bg border border-dark-input p-2 rounded text-white font-mono text-xs" placeholder="Ed25519 Public Key (Base64)">
                    <button (click)="pairByRawKeys()" [disabled]="!manualX25519.trim() || !manualEd25519.trim()" class="w-full py-2.5 bg-ephemeral text-white rounded-lg font-bold text-sm">
                      Import Keys & Pair
                    </button>
                  }
                  <button (click)="advancedManual.set(!advancedManual())" class="text-xs text-ephemeral-light hover:underline">
                    {{ advancedManual() ? 'Use Pairing Link instead' : 'Enter Raw X25519 / Ed25519 Keys' }}
                  </button>
                </div>
              } @else if (activeTab() === 'scan') {
                <div class="flex flex-col items-center space-y-3">
                  <div class="w-64 h-64 bg-black rounded-xl overflow-hidden border-2 border-ephemeral/50 relative flex items-center justify-center">
                    <video #qrVideo class="w-full h-full object-cover" autoplay playsinline muted></video>
                    <canvas #qrCanvas class="hidden"></canvas>
                  </div>
                  <p class="text-xs text-gray-400 text-center">{{ scanStatus() }}</p>
                </div>
              } @else {
                <div class="flex flex-col items-center text-center space-y-3">
                  @if (myQrDataUrl()) {
                    <div class="bg-white p-2.5 rounded-xl shadow-lg">
                      <img [src]="myQrDataUrl()" class="w-48 h-48" alt="My Offline Pairing QR">
                    </div>
                  }
                  <div class="w-full text-left">
                    <p class="text-[10px] text-gray-400 uppercase font-bold mb-1">Your Key Fingerprint</p>
                    <div class="font-mono text-xs text-ephemeral-light bg-dark-bg p-2 rounded border border-dark-input">{{ store.myFingerprint() }}</div>
                  </div>
                  <div class="grid grid-cols-2 gap-2 w-full">
                    <button (click)="copyShareUrl()" class="py-2 bg-ephemeral hover:bg-ephemeral-dark text-white text-xs font-bold rounded-lg">
                      {{ copiedInvite() ? '✓ Copied URL!' : 'Copy Web Invite' }}
                    </button>
                    <button (click)="copyPairingUri()" class="py-2 bg-dark-bg border border-dark-input hover:border-ephemeral text-gray-200 text-xs font-bold rounded-lg">
                      {{ copiedRaw() ? '✓ Copied URI!' : 'Copy iling:// URI' }}
                    </button>
                  </div>
                  <div class="w-full p-2.5 rounded-lg bg-[#2AABEE]/10 border border-[#2AABEE]/30 flex items-center justify-between gap-2">
                    <div class="text-left min-w-0">
                      <div class="text-[10px] uppercase font-bold text-[#38BDF8]">Telegram Ref Code</div>
                      <div class="font-mono text-xs text-white truncate">{{ store.telegramRefCode() }}</div>
                    </div>
                    <a [href]="telegramShareHref()" target="_blank" rel="noopener noreferrer"
                       class="watermelon-spring px-3 py-1.5 rounded-lg bg-[#2AABEE] text-white text-[11px] font-bold whitespace-nowrap">
                      Send on Telegram
                    </a>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
      }

      <!-- Create Group Modal -->
      @if (showCreateServerModal()) {
        <div class="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4" (click)="showCreateServerModal.set(false)">
          <div class="bg-dark-surface rounded-xl w-full max-w-sm border border-ephemeral/30 overflow-hidden" (click)="$event.stopPropagation()">
            <div class="p-5 space-y-3">
              <h3 class="text-lg font-bold text-white">Initialize Secure Group</h3>
              <input [(ngModel)]="newServerName" class="w-full bg-dark-bg border border-dark-input p-2.5 rounded-lg text-white text-sm" placeholder="Group Name">
              <select [(ngModel)]="newServerBurnLimit" class="w-full bg-dark-bg border border-dark-input p-2.5 rounded-lg text-white text-sm">
                <option [ngValue]="60000">Max Burn: 1 Minute</option>
                <option [ngValue]="3600000">Max Burn: 1 Hour</option>
                <option [ngValue]="86400000">Max Burn: 1 Day</option>
                <option [ngValue]="604800000">Max Burn: 1 Week</option>
              </select>
              <div class="max-h-40 overflow-y-auto space-y-1 border-t border-dark-divider pt-2">
                @for (contact of store.contacts(); track contact.id) {
                  <label class="flex items-center gap-2 p-1.5 rounded hover:bg-dark-bg cursor-pointer text-xs text-gray-200">
                    <input type="checkbox" [checked]="selectedMemberIds().has(contact.id)" (change)="toggleMemberSelection(contact.id)">
                    <span>{{ contact.name }}</span>
                  </label>
                }
              </div>
              <div class="flex gap-2 pt-2">
                <button (click)="showCreateServerModal.set(false)" class="flex-1 py-2 text-gray-400 text-sm">Cancel</button>
                <button (click)="createServer()" [disabled]="!newServerName.trim()" class="flex-1 py-2 bg-ephemeral text-white rounded-lg font-bold text-sm">Create</button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Transport Selection & BLE/Audio/Relay Modal -->
      @if (openTransportModal()) {
        <div class="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4" (click)="openTransportModal.set(false)">
          <div class="bg-dark-surface w-full max-w-md rounded-2xl border border-ephemeral/30 overflow-hidden" (click)="$event.stopPropagation()">
            <div class="p-4 border-b border-dark-divider bg-dark-bg flex justify-between items-center">
              <div>
                <h3 class="text-white font-bold">Network & Hardware Layer</h3>
                <p class="text-xs text-gray-400">Select how encrypted envelopes travel</p>
              </div>
              <button (click)="openTransportModal.set(false)" class="text-gray-400 hover:text-white">✕</button>
            </div>

            <div class="p-4 space-y-3 bg-dark-bg max-h-[80vh] overflow-y-auto">
              @for (opt of store.transportOptions; track opt.id) {
                <button (click)="selectTransport(opt.id)" class="w-full text-left p-3 rounded-xl border flex items-start gap-3 transition-all"
                        [ngClass]="store.activeTransport() === opt.id ? 'border-ephemeral bg-ephemeral/10' : 'border-dark-divider bg-dark-surface'">
                  <div class="flex-1">
                    <div class="text-white font-bold text-sm">{{ opt.name }}</div>
                    <div class="text-xs text-gray-400 mt-0.5">{{ opt.description }}</div>
                    <div class="text-[10px] text-ephemeral-light font-mono mt-1">{{ opt.range }}</div>
                  </div>
                  @if (store.activeTransport() === opt.id) {
                    <span class="text-ephemeral text-sm font-bold">✓</span>
                  }
                </button>
              }

              <!-- Web Bluetooth Direct Connect -->
              <div class="p-3 rounded-xl bg-dark-surface border border-dark-divider space-y-2">
                <div class="flex justify-between items-center">
                  <span class="text-xs font-bold text-white uppercase">Web Bluetooth GATT</span>
                  <span class="text-[10px] font-mono text-gray-400">{{ store.transportSvc.bleStatus() }}</span>
                </div>
                <button (click)="connectBle()" class="w-full py-2 bg-ephemeral/20 hover:bg-ephemeral/30 border border-ephemeral/40 text-ephemeral-light text-xs font-bold rounded-lg">
                  Scan & Pair Nearby Android BLE Device
                </button>
              </div>

              <!-- Audio Modem RX Control -->
              <div class="p-3 rounded-xl bg-dark-surface border border-dark-divider space-y-2">
                <div class="flex justify-between items-center">
                  <span class="text-xs font-bold text-white uppercase">Audio FSK Receiver</span>
                  <span class="text-[10px] font-mono text-gray-400">{{ store.transportSvc.audioStatus() }}</span>
                </div>
                <button (click)="toggleAudioRx()" class="w-full py-2 bg-dark-bg border border-dark-input hover:border-ephemeral text-gray-200 text-xs font-bold rounded-lg">
                  {{ store.transportSvc.isAudioListening() ? 'Stop Mic Listening' : 'Start Mic Acoustic FSK RX' }}
                </button>
              </div>

              <!-- Cloud Relay Config -->
              <div class="p-3 rounded-xl bg-dark-surface border border-dark-divider space-y-2">
                <div class="flex justify-between items-center">
                  <span class="text-xs font-bold text-white uppercase">Cloud Blind-Drop Relay</span>
                  <span class="text-[10px] font-mono text-state-success">{{ store.transportSvc.relayStatus() }}</span>
                </div>
                <input [(ngModel)]="relayUrlDraft" class="w-full bg-dark-bg border border-dark-input p-2 rounded text-xs text-white font-mono" placeholder="https://iling-secure-v1.pages.dev">
                <div class="flex gap-2">
                  <button (click)="saveRelayUrl()" class="flex-1 py-1.5 bg-ephemeral text-white text-xs font-bold rounded">Save Relay</button>
                  <button (click)="pingRelay()" class="flex-1 py-1.5 bg-dark-bg border border-dark-input text-gray-200 text-xs font-bold rounded">Ping Relay</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class SidebarComponent implements OnDestroy {
  store = inject(StoreService);
  private cryptoSvc = inject(CryptoService);
  openSettings = output<void>();
  openGuide = output<void>();
  openPro = output<void>();

  @ViewChild('qrVideo') qrVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('qrCanvas') qrCanvas?: ElementRef<HTMLCanvasElement>;

  openTransportModal = signal(false);
  showAddContactModal = signal(false);
  activeTab = signal<'manual' | 'scan' | 'mycode'>('manual');
  advancedManual = signal(false);

  newContactName = '';
  newContactHandle = '@peer';
  pairingUriInput = '';
  manualX25519 = '';
  manualEd25519 = '';
  pairError = signal('');
  myQrDataUrl = signal('');
  copiedInvite = signal(false);
  copiedRaw = signal(false);
  scanStatus = signal('Starting camera...');

  showCreateServerModal = signal(false);
  newServerName = '';
  newServerBurnLimit = 3600000;
  selectedMemberIds = signal<Set<string>>(new Set());
  relayUrlDraft = this.store.transportSvc.getRelayDisplayUrl();
  vaultPinEntry = '';
  vaultPinError = signal('');

  readonly folderTabs: { id: 'all' | 'direct' | 'groups' | 'vault'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'direct', label: 'Direct' },
    { id: 'groups', label: 'Groups' },
    { id: 'vault', label: 'Vault' },
  ];

  visibleServers = computed(() => {
    const q = this.store.searchQuery().trim().toLowerCase();
    return this.store.servers().filter(
      (s) => !q || s.name.toLowerCase().includes(q) || (s.lastMessage || '').toLowerCase().includes(q)
    );
  });

  visibleContacts = computed(() => {
    const q = this.store.searchQuery().trim().toLowerCase();
    const folder = this.store.activeFolder();
    return this.store.contacts().filter((c) => {
      if (folder === 'vault' && !c.isSecretVault) return false;
      if (folder !== 'vault' && c.isSecretVault) return false;
      return !q || c.name.toLowerCase().includes(q) || c.publicKeyFingerprint.toLowerCase().includes(q) || (c.lastMessage || '').toLowerCase().includes(q);
    });
  });

  telegramShareHref(): string {
    const shareUrl = typeof window !== 'undefined' ? window.location.origin : 'https://iling-secure-v1.pages.dev';
    return this.store.premiumSvc.buildTelegramShareUrl(shareUrl, this.store.telegramRefCode());
  }

  selectFolder(folder: 'all' | 'direct' | 'groups' | 'vault') {
    this.store.activeFolder.set(folder);
    this.vaultPinError.set('');
  }

  vaultRequiresPin(): boolean {
    if (this.store.activeFolder() !== 'vault') return false;
    const pin = localStorage.getItem('iling_vault_pin');
    return Boolean(pin) && !this.store.vaultUnlocked();
  }

  unlockVault() {
    const saved = localStorage.getItem('iling_vault_pin') || '';
    if (this.vaultPinEntry.trim() === saved) {
      this.store.vaultUnlocked.set(true);
      this.vaultPinEntry = '';
      this.vaultPinError.set('');
    } else {
      this.vaultPinError.set('Incorrect Vault PIN');
    }
  }

  private cameraStream: MediaStream | null = null;
  private scanTimer: number | null = null;

  activeTransportLabel = computed(() => {
    const active = this.store.transportOptions.find((t) => t.id === this.store.activeTransport());
    return active ? active.name : 'Cloud Relay';
  });

  constructor() {
    effect(() => {
      const pending = this.store.pendingInviteUri();
      if (pending) {
        this.pairingUriInput = pending;
        this.store.pendingInviteUri.set(null);
        this.openAddContact('manual');
      }
    });
  }

  ngOnDestroy() {
    this.stopScanner();
  }

  getMyInitials(): string {
    const name = this.store.userProfile().name || 'ME';
    return name.split(/\s+/).map((n) => n[0] || '').join('').slice(0, 2).toUpperCase() || 'ME';
  }

  openAddContact(tab: 'manual' | 'scan' | 'mycode' = 'manual') {
    this.pairError.set('');
    this.showAddContactModal.set(true);
    this.switchPairTab(tab);
  }

  async switchPairTab(tab: 'manual' | 'scan' | 'mycode') {
    this.activeTab.set(tab);
    this.pairError.set('');
    if (tab === 'mycode') {
      this.stopScanner();
      const uri = await this.store.getMyPairingUri();
      this.myQrDataUrl.set(await this.cryptoSvc.generateQrDataUrl(uri));
    } else if (tab === 'scan') {
      setTimeout(() => this.startScanner(), 60);
    } else {
      this.stopScanner();
    }
  }

  pairByUri() {
    try {
      this.store.addContactFromUri(this.pairingUriInput, this.newContactName);
      this.closeAddContact();
    } catch (e: any) {
      this.pairError.set(e?.message || 'Invalid pairing link');
    }
  }

  pairByRawKeys() {
    try {
      this.store.addContactManualKeys(
        this.newContactName,
        this.newContactHandle,
        this.manualX25519,
        this.manualEd25519
      );
      this.closeAddContact();
    } catch (e: any) {
      this.pairError.set(e?.message || 'Invalid X25519/Ed25519 key material');
    }
  }

  async copyShareUrl() {
    const url = await this.store.getMyShareableUrl();
    await navigator.clipboard.writeText(url);
    this.copiedInvite.set(true);
    setTimeout(() => this.copiedInvite.set(false), 2000);
  }

  async copyPairingUri() {
    const uri = await this.store.getMyPairingUri();
    await navigator.clipboard.writeText(uri);
    this.copiedRaw.set(true);
    setTimeout(() => this.copiedRaw.set(false), 2000);
  }

  closeAddContact() {
    this.stopScanner();
    this.showAddContactModal.set(false);
    this.pairingUriInput = '';
    this.newContactName = '';
  }

  private async startScanner() {
    this.stopScanner();
    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (this.qrVideo?.nativeElement) {
        this.qrVideo.nativeElement.srcObject = this.cameraStream;
      }
      this.scanStatus.set('Point camera at an iLing pairing QR code');
      this.scanTimer = window.setInterval(() => this.scanVideoFrame(), 250);
    } catch {
      this.scanStatus.set('Camera unavailable or permission denied. Use Paste Link tab instead.');
    }
  }

  private scanVideoFrame() {
    const video = this.qrVideo?.nativeElement;
    const canvas = this.qrCanvas?.nativeElement;
    if (!video || !canvas || video.readyState < 2) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(img.data, img.width, img.height);
    if (code?.data) {
      this.pairingUriInput = code.data;
      this.pairByUri();
    }
  }

  private stopScanner() {
    if (this.scanTimer !== null) {
      clearInterval(this.scanTimer);
      this.scanTimer = null;
    }
    this.cameraStream?.getTracks().forEach((t) => t.stop());
    this.cameraStream = null;
  }

  openCreateServer() {
    this.newServerName = '';
    this.selectedMemberIds.set(new Set());
    this.showCreateServerModal.set(true);
  }

  toggleMemberSelection(id: string) {
    this.selectedMemberIds.update((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  createServer() {
    if (this.newServerName.trim()) {
      this.store.createServer(this.newServerName, this.newServerBurnLimit, Array.from(this.selectedMemberIds()));
      this.showCreateServerModal.set(false);
    }
  }

  selectTransport(mode: TransportMode) {
    this.store.setTransport(mode);
  }

  async connectBle() {
    const ok = await this.store.transportSvc.connectBlePeer();
    if (ok) this.store.setTransport('bluetooth');
  }

  async toggleAudioRx() {
    await this.store.transportSvc.toggleAudioListening();
    this.store.setTransport('audio');
  }

  saveRelayUrl() {
    this.store.transportSvc.setRelayUrl(this.relayUrlDraft);
  }

  async pingRelay() {
    this.saveRelayUrl();
    await this.store.transportSvc.pingRelay();
  }

  formatTime(ts?: number): string {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toDateString() === new Date().toDateString()
      ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
}
