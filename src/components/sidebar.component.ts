
import { Component, inject, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService, Contact, TransportMode } from '../services/store.service';
import { CryptoService } from '../services/crypto.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    @keyframes scan-line {
      0% { top: 10%; opacity: 0; }
      10% { opacity: 1; }
      90% { opacity: 1; }
      100% { top: 90%; opacity: 0; }
    }
    .animate-scan {
      animation: scan-line 2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }
    .contact-item.active {
      background-color: rgba(var(--color-ephemeral-default), 0.1);
      color: #fff;
    }
    .contact-item:hover {
      background-color: #35373C;
    }
    .contact-item.active:hover {
        background-color: rgba(var(--color-ephemeral-default), 0.15);
    }
    .custom-scroll::-webkit-scrollbar {
      width: 4px;
    }
    .custom-scroll::-webkit-scrollbar-thumb {
      background: #202225;
      border-radius: 4px;
    }
  `],
  template: `
    <div class="flex flex-col h-full bg-dark-sidebar relative">
      
      <!-- Pinned Active User Profile (Top) -->
      <div class="p-3 bg-dark-sidebar flex-shrink-0 z-20">
        <div class="relative overflow-hidden rounded-xl border border-ephemeral/30 bg-gradient-to-br from-ephemeral/10 via-dark-surface to-dark-bg p-3 shadow-[0_0_15px_rgba(var(--color-ephemeral-default),0.15)] transition-all active:scale-[0.98]">
           
           <!-- Glow Background -->
           <div class="absolute -top-10 -right-10 w-24 h-24 bg-ephemeral/20 blur-2xl rounded-full pointer-events-none"></div>

           <div class="relative z-10">
             <!-- Top Row: Avatar & Identity -->
             <div class="flex items-center gap-3 mb-3 cursor-pointer" (click)="openSettings.emit()">
                <div class="relative">
                  <!-- Avatar Container -->
                  <div class="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md ring-2 ring-ephemeral/50 transition-transform group-hover:scale-105 overflow-hidden bg-dark-surface"
                       [ngClass]="!store.userProfile().avatarImage ? store.userProfile().avatarColor : ''">
                    @if(store.userProfile().avatarImage) {
                       <img [src]="store.userProfile().avatarImage" class="w-full h-full object-cover">
                    } @else {
                       {{ getMyInitials() }}
                    }
                  </div>
                  <div class="absolute bottom-0 right-0 w-3.5 h-3.5 bg-state-success rounded-full border-2 border-dark-surface"></div>
                </div>
                
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between">
                    <h2 class="text-base font-bold text-white truncate">{{ store.userProfile().name }}</h2>
                    <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                  </div>
                  <!-- Status / Handle -->
                  <div class="flex items-center justify-between">
                      <p class="text-xs text-ephemeral font-mono truncate">{{ store.userProfile().handle }}</p>
                      @if(store.userProfile().status) {
                         <p class="text-[10px] text-gray-500 truncate ml-2 max-w-[80px]">"{{ store.userProfile().status }}"</p>
                      }
                  </div>
                </div>
             </div>

             <!-- Action Grid -->
             <div class="grid grid-cols-2 gap-2 mt-1">
                <button (click)="openTransportModal.set(true)" class="flex items-center justify-center gap-2 py-1.5 px-2 bg-dark-bg/50 hover:bg-dark-bg text-xs font-medium text-gray-300 rounded border border-dark-divider transition-colors">
                   <svg class="w-3.5 h-3.5 text-ephemeral" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                   {{ activeTransportLabel() }}
                </button>
                <button (click)="openGuide.emit()" class="flex items-center justify-center gap-2 py-1.5 px-2 bg-dark-bg/50 hover:bg-dark-bg text-xs font-medium text-gray-300 rounded border border-dark-divider transition-colors">
                   <svg class="w-3.5 h-3.5 text-state-warning" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
                   Guide
                </button>
             </div>
           </div>
        </div>
      </div>

      <!-- Prominent Create Actions -->
      <div class="px-3 pt-2 pb-1 grid grid-cols-2 gap-2">
         <button (click)="openAddContact()" class="flex items-center justify-center gap-2 bg-ephemeral/10 hover:bg-ephemeral/20 border border-ephemeral/30 text-ephemeral hover:text-white p-2 rounded-lg transition-all active:scale-95 group">
             <div class="bg-ephemeral rounded-full w-5 h-5 flex items-center justify-center text-white">
                 <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
             </div>
             <span class="text-xs font-bold uppercase tracking-wide">New Chat</span>
         </button>
         <button (click)="openCreateServer()" class="flex items-center justify-center gap-2 bg-dark-surface hover:bg-dark-input border border-dark-divider text-gray-300 hover:text-white p-2 rounded-lg transition-all active:scale-95 group">
             <div class="bg-gray-700 group-hover:bg-gray-600 rounded-full w-5 h-5 flex items-center justify-center text-white transition-colors">
                 <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
             </div>
             <span class="text-xs font-bold uppercase tracking-wide">New Group</span>
         </button>
      </div>

      <!-- Network Warning -->
      @if(store.connectionStatus() !== 'online') {
          <div class="mx-3 mt-1 mb-2 px-3 py-1.5 rounded bg-state-warning/10 border border-state-warning/20 text-state-warning text-[10px] font-bold text-center uppercase tracking-wide cursor-pointer animate-pulse"
               (click)="openTransportModal.set(true)">
              Running on {{ activeTransportLabel() }} Mesh
          </div>
      }

      <!-- Main Scrollable List -->
      <div class="flex-1 overflow-y-auto px-2 space-y-0.5 custom-scroll pb-4">
        
        <!-- Secure Groups Section -->
        <div class="mt-4 mb-2 px-3 flex items-center justify-between group">
           <span class="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Groups</span>
        </div>

        @for (server of store.servers(); track server.id) {
           <div (click)="store.selectServer(server.id)"
               class="contact-item group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all relative border border-transparent hover:border-dark-divider"
               [class.active]="store.activeServerId() === server.id">
            
            <div class="relative flex-shrink-0">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-sm transition-transform group-hover:scale-105"
                   [ngClass]="server.color">
                {{ server.initials }}
              </div>
            </div>
            
            <div class="flex-1 min-w-0 overflow-hidden">
                <div class="flex justify-between items-center mb-0.5">
                    <h3 class="text-sm font-bold truncate transition-colors" 
                        [class.text-white]="store.activeServerId() === server.id"
                        [class.text-gray-300]="store.activeServerId() !== server.id"
                        [class.group-hover:text-white]="store.activeServerId() !== server.id">
                        {{ server.name }}
                    </h3>
                    <span class="text-[10px] text-gray-600">{{ formatTime(server.lastMessageTime) }}</span>
                </div>
                <p class="text-xs text-gray-500 truncate group-hover:text-gray-400">
                    {{ server.lastMessage }}
                </p>
            </div>
          </div>
        }

        <!-- Direct Messages Section -->
        <div class="mt-6 mb-2 px-3 flex items-center justify-between">
            <span class="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Contacts</span>
        </div>
        
        @for (contact of store.contacts(); track contact.id) {
          <div (click)="store.selectContact(contact.id)"
               class="contact-item group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all relative border border-transparent hover:border-dark-divider"
               [class.active]="store.activeContactId() === contact.id">
            
            <div class="relative flex-shrink-0">
              <div class="w-10 h-10 rounded-full bg-dark-surface flex items-center justify-center text-sm font-medium text-gray-300 shadow-sm">
                {{ contact.avatarInitials }}
              </div>
              @if (contact.status === 'online') {
                <span class="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-dark-sidebar rounded-full flex items-center justify-center">
                    <span class="w-2.5 h-2.5 bg-state-success rounded-full"></span>
                </span>
              }
            </div>
            
            <div class="flex-1 min-w-0 overflow-hidden">
                <div class="flex justify-between items-center mb-0.5">
                    <h3 class="text-sm font-bold truncate transition-colors" 
                        [class.text-white]="store.activeContactId() === contact.id"
                        [class.text-gray-300]="store.activeContactId() !== contact.id"
                        [class.group-hover:text-white]="store.activeContactId() !== contact.id">
                        {{ contact.name }}
                    </h3>
                    <div class="flex items-center gap-1">
                      @if (contact.verified) {
                          <svg class="w-3 h-3 text-state-success flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path></svg>
                      }
                      <span class="text-[10px] text-gray-600">{{ formatTime(contact.lastMessageTime) }}</span>
                    </div>
                </div>
                <p class="text-xs text-gray-500 truncate group-hover:text-gray-400">
                    {{ contact.lastMessage }}
                </p>
            </div>
          </div>
        }
      </div>

      <!-- Minimal Footer (Version) -->
      <div class="p-2 text-center">
         <div class="text-[10px] text-gray-700 font-mono">iLing v2.3-invites</div>
      </div>
      
      <!-- Modals -->

      <!-- Add Contact Modal (Refined) -->
      @if (showAddContactModal()) {
        <div class="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
             (click)="closeAddContact()">
          <div class="bg-dark-surface rounded-xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col border border-ephemeral/20" (click)="$event.stopPropagation()">
            <header class="p-4 bg-dark-surface border-b border-dark-divider flex justify-between items-center">
               <h3 class="text-white font-bold uppercase tracking-wide text-sm">New Connection</h3>
               <button (click)="closeAddContact()" class="text-gray-500 hover:text-white"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
            </header>
            
            <!-- Tabs -->
            <div class="p-2 grid grid-cols-3 gap-1 bg-dark-bg border-b border-dark-divider">
                 <button (click)="activeTab.set('manual')" 
                         class="py-2 text-[10px] font-bold uppercase tracking-wide rounded transition-colors"
                         [class.bg-dark-surface]="activeTab() === 'manual'" 
                         [class.text-white]="activeTab() === 'manual'" 
                         [class.text-gray-500]="activeTab() !== 'manual'">Manual</button>
                 <button (click)="activeTab.set('scan')" 
                         class="py-2 text-[10px] font-bold uppercase tracking-wide rounded transition-colors"
                         [class.bg-dark-surface]="activeTab() === 'scan'" 
                         [class.text-white]="activeTab() === 'scan'" 
                         [class.text-gray-500]="activeTab() !== 'scan'">Scan QR</button>
                 <button (click)="activeTab.set('mycode')" 
                         class="py-2 text-[10px] font-bold uppercase tracking-wide rounded transition-colors"
                         [class.bg-dark-surface]="activeTab() === 'mycode'" 
                         [class.text-white]="activeTab() === 'mycode'" 
                         [class.text-gray-500]="activeTab() !== 'mycode'">My Code</button>
            </div>

            <div class="p-6 bg-dark-surface min-h-[300px] flex flex-col justify-center">
               
               <!-- Manual Tab -->
               @if (activeTab() === 'manual') {
                 <div class="space-y-4 animate-fade-in">
                    <div>
                        <label class="block text-xs uppercase text-gray-500 font-bold mb-1">Username</label>
                        <input [(ngModel)]="newContactName" class="w-full bg-dark-bg border border-dark-input p-3 rounded-lg text-white placeholder-gray-600 focus:border-ephemeral outline-none transition-colors" placeholder="e.g. Shadow">
                    </div>
                    <div>
                        <label class="block text-xs uppercase text-gray-500 font-bold mb-1">Public Key ID</label>
                        <div class="relative">
                           <input [(ngModel)]="newContactKey" class="w-full bg-dark-bg border border-dark-input p-3 rounded-lg text-white placeholder-gray-600 font-mono text-xs focus:border-ephemeral outline-none transition-colors pr-10" placeholder="XXXX-XXXX-XXXX-XXXX">
                           <button class="absolute right-2 top-2.5 text-gray-500 hover:text-white" title="Paste">
                              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path></svg>
                           </button>
                        </div>
                    </div>
                    <button (click)="addContact()" class="w-full py-3 bg-ephemeral hover:bg-ephemeral-dark text-white rounded-lg font-bold shadow-lg shadow-ephemeral/10 mt-2">
                        Initiate Handshake
                    </button>
                 </div>
               } 
               
               <!-- Scan Tab -->
               @else if (activeTab() === 'scan') {
                 <div class="flex flex-col items-center animate-fade-in">
                    <div class="w-64 h-64 bg-black rounded-lg relative overflow-hidden border-2 border-dark-input mb-4">
                        <div class="absolute inset-0 bg-[url('https://picsum.photos/400/300?grayscale')] opacity-40 bg-cover"></div>
                        <div class="absolute w-full h-1 bg-state-success animate-scan shadow-[0_0_10px_#23A559]"></div>
                        <div class="absolute inset-0 border-[20px] border-black/50"></div>
                        <div class="absolute inset-0 flex items-center justify-center">
                            <div class="w-48 h-48 border-2 border-white/30 rounded-lg relative">
                                <div class="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-white"></div>
                                <div class="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-white"></div>
                                <div class="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-white"></div>
                                <div class="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-white"></div>
                            </div>
                        </div>
                    </div>
                    <button (click)="simulateScan()" class="px-6 py-2 bg-dark-bg border border-dark-input hover:border-ephemeral text-white rounded-full font-medium transition-colors">
                        Simulate Capture
                    </button>
                 </div>
               }

               <!-- My Code Tab -->
               @else if (activeTab() === 'mycode') {
                 <div class="flex flex-col items-center text-center animate-fade-in space-y-4">
                    <div class="bg-white p-3 rounded-lg shadow-xl">
                        <!-- Generates a QR Code based on the fingerprint -->
                        <img [src]="'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + myFingerprint()" 
                             class="w-48 h-48 mix-blend-multiply" 
                             alt="My Identity QR">
                    </div>
                    <div class="w-full">
                        <p class="text-xs text-gray-500 uppercase font-bold mb-1">Your Device Identity</p>
                        <div class="flex items-center gap-2 bg-dark-bg p-2 rounded border border-dark-input">
                            <code class="flex-1 font-mono text-xs text-ephemeral-light break-all">{{ myFingerprint() }}</code>
                            <button (click)="copyFingerprint()" class="p-1.5 hover:bg-dark-surface rounded text-gray-400 hover:text-white transition-colors" title="Copy">
                                @if (copied()) {
                                    <svg class="w-5 h-5 text-state-success" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                                } @else {
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path></svg>
                                }
                            </button>
                        </div>
                    </div>
                 </div>
               }
            </div>
          </div>
        </div>
      }

      <!-- Create Server Modal (Updated with Members) -->
      @if (showCreateServerModal()) {
         <div class="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
             (click)="showCreateServerModal.set(false)">
           <div class="bg-dark-surface rounded-xl w-full max-w-sm shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-ephemeral/20" (click)="$event.stopPropagation()">
              <div class="p-6 pb-4">
                  <h3 class="text-xl font-bold text-white mb-1">Initialize Secure Group</h3>
                  <p class="text-xs text-gray-400 mb-4">Create a compartmentalized channel for team operations.</p>
                  
                  <div class="space-y-4">
                      <div>
                          <label class="block text-xs uppercase text-gray-500 font-bold mb-1">Group Identifier</label>
                          <input [(ngModel)]="newServerName" class="w-full bg-dark-bg border border-dark-input p-3 rounded-lg text-white placeholder-gray-600 focus:border-ephemeral outline-none transition-colors" placeholder="e.g. Operations Alpha">
                      </div>
                      
                      <div>
                          <label class="block text-xs uppercase text-gray-500 font-bold mb-1">Burn Policy</label>
                          <select [(ngModel)]="newServerBurnLimit" class="w-full bg-dark-bg border border-dark-input p-3 rounded-lg text-white outline-none">
                              <option [value]="60000">1 Minute</option>
                              <option [value]="3600000">1 Hour</option>
                              <option [value]="86400000">1 Day</option>
                              <option [value]="604800000">1 Week</option>
                          </select>
                          <p class="text-[10px] text-gray-500 mt-1">Maximum message lifespan enforced by admin.</p>
                      </div>
                  </div>
              </div>

              <!-- Member Selection List -->
              <div class="flex-1 overflow-y-auto px-6 border-t border-dark-divider bg-dark-bg/50">
                  <div class="sticky top-0 bg-dark-bg/95 backdrop-blur py-2 z-10 border-b border-dark-divider mb-2">
                      <label class="block text-xs uppercase text-gray-500 font-bold">Add Members ({{ selectedMemberIds().size }})</label>
                  </div>
                  <div class="space-y-1 pb-4">
                      @if (store.contacts().length === 0) {
                          <div class="text-center py-4 text-gray-500 text-xs">No contacts available to add.</div>
                      }
                      @for (contact of store.contacts(); track contact.id) {
                          <div (click)="toggleMemberSelection(contact.id)"
                               class="flex items-center justify-between p-2 rounded cursor-pointer hover:bg-dark-input transition-colors group">
                               <div class="flex items-center gap-3">
                                   <div class="w-8 h-8 rounded-full bg-dark-surface flex items-center justify-center text-xs font-bold text-gray-300">
                                       {{ contact.avatarInitials }}
                                   </div>
                                   <div>
                                       <div class="text-sm font-bold text-gray-200 group-hover:text-white">{{ contact.name }}</div>
                                       <div class="text-[10px] text-gray-500 font-mono">{{ contact.publicKeyFingerprint.substring(0, 9) }}...</div>
                                   </div>
                               </div>
                               <div class="w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all"
                                    [class.border-ephemeral]="selectedMemberIds().has(contact.id)"
                                    [class.bg-ephemeral]="selectedMemberIds().has(contact.id)"
                                    [class.border-gray-600]="!selectedMemberIds().has(contact.id)">
                                   @if (selectedMemberIds().has(contact.id)) {
                                       <svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>
                                   }
                               </div>
                          </div>
                      }
                  </div>
              </div>

              <div class="p-4 bg-dark-surface border-t border-dark-divider flex gap-2">
                  <button (click)="showCreateServerModal.set(false)" class="flex-1 py-2 text-gray-400 hover:text-white font-medium text-sm">Cancel</button>
                  <button (click)="createServer()" [disabled]="!newServerName" class="flex-1 py-2 bg-ephemeral hover:bg-ephemeral-dark disabled:opacity-50 text-white rounded-lg font-bold text-sm shadow-lg shadow-ephemeral/10">Create Group</button>
              </div>
           </div>
         </div>
      }

      <!-- Transport Selection Modal -->
      @if (openTransportModal()) {
        <div class="fixed inset-0 z-[100] bg-black/80 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
             (click)="openTransportModal.set(false)">
           <div class="bg-dark-surface w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl overflow-hidden border border-ephemeral/20 shadow-2xl" (click)="$event.stopPropagation()">
              <div class="p-4 border-b border-dark-divider flex justify-between items-center bg-dark-bg">
                  <div>
                      <h3 class="text-white font-bold">Network Layer</h3>
                      <p class="text-xs text-gray-400">Select physical transport medium</p>
                  </div>
                  <button (click)="openTransportModal.set(false)" class="p-1 rounded-full hover:bg-dark-surface text-gray-500">
                      <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                  </button>
              </div>
              <div class="p-2 space-y-1 bg-dark-bg">
                @for (opt of store.transportOptions; track opt.id) {
                    <button (click)="selectTransport(opt.id)" class="w-full text-left p-3 rounded-xl hover:bg-dark-surface border border-transparent hover:border-dark-divider flex items-center gap-3 group transition-all"
                            [class.bg-ephemeral-dark-10]="store.activeTransport() === opt.id"
                            [class.border-ephemeral]="store.activeTransport() === opt.id">
                        <div class="w-10 h-10 rounded-full flex items-center justify-center text-gray-400 group-hover:text-white transition-colors"
                             [class.bg-ephemeral]="store.activeTransport() === opt.id"
                             [class.text-white]="store.activeTransport() === opt.id"
                             [class.bg-dark-surface]="store.activeTransport() !== opt.id">
                             @if (opt.icon === 'globe') { <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"></path></svg> }
                             @if (opt.icon === 'bluetooth') { <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg> }
                             @if (opt.icon === 'audio') { <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.536 8.464a5 5 0 000 7.072m-2.828-9.9a9 9 0 000 12.728M12 18.25v-12.5"></path></svg> }
                             @if (opt.icon === 'radio') { <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"></path></svg> }
                             @if (opt.icon === 'satellite') { <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg> }
                        </div>
                        <div class="flex-1">
                            <div class="text-white font-bold text-sm">{{ opt.name }}</div>
                            <div class="text-xs text-gray-500">{{ opt.range }} • {{ opt.latency }}ms</div>
                        </div>
                        @if(store.activeTransport() === opt.id) {
                            <div class="w-3 h-3 rounded-full bg-ephemeral shadow-[0_0_8px_#5865F2]"></div>
                        }
                    </button>
                }
              </div>
           </div>
        </div>
      }
    </div>
  `
})
export class SidebarComponent {
  store = inject(StoreService);
  cryptoSvc = inject(CryptoService);
  openSettings = output<void>();
  openGuide = output<void>();

  verifyingContact = signal<Contact | null>(null);
  myFingerprint = signal<string>('');
  
  openTransportModal = signal<boolean>(false);
  
  // Add Contact State
  showAddContactModal = signal<boolean>(false);
  activeTab = signal<'manual' | 'scan' | 'mycode'>('manual');
  newContactName = '';
  newContactKey = '';
  copied = signal<boolean>(false);

  // Create Server State
  showCreateServerModal = signal<boolean>(false);
  newServerName = '';
  newServerBurnLimit = 3600000; // 1h default
  selectedMemberIds = signal<Set<string>>(new Set());

  // Computeds
  activeTransportLabel = computed(() => {
    const active = this.store.transportOptions.find(t => t.id === this.store.activeTransport());
    return active ? active.name : 'Unknown Net';
  });

  constructor() {
    // Wait for crypto init then get fingerprint
    this.cryptoSvc.getPublicKeyFingerprint().then(fp => this.myFingerprint.set(fp));
  }

  getMyInitials(): string {
    const name = this.store.userProfile().name || 'ME';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  }

  openVerification(contact: Contact) {
    this.verifyingContact.set(contact);
  }

  closeVerification() {
    this.verifyingContact.set(null);
  }

  verify() {
    const c = this.verifyingContact();
    if(c) {
      this.store.markContactVerified(c.id);
      this.verifyingContact.set(null);
    }
  }
  
  selectTransport(id: TransportMode) {
    this.store.setTransport(id);
    this.openTransportModal.set(false);
  }
  
  // Add Contact Logic
  openAddContact() {
    this.activeTab.set('manual');
    this.showAddContactModal.set(true);
  }

  addContact() {
    if (this.newContactName && this.newContactKey) {
      this.store.addContact(this.newContactName, this.newContactKey);
      this.closeAddContact();
    }
  }

  // Group Logic
  openCreateServer() {
    this.newServerName = '';
    this.selectedMemberIds.set(new Set());
    this.showCreateServerModal.set(true);
  }

  toggleMemberSelection(id: string) {
    this.selectedMemberIds.update(set => {
        const newSet = new Set(set);
        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }
        return newSet;
    });
  }

  createServer() {
      if (this.newServerName) {
          const memberList = Array.from(this.selectedMemberIds());
          this.store.createServer(this.newServerName, this.newServerBurnLimit, memberList);
          this.showCreateServerModal.set(false);
          this.newServerName = '';
          this.selectedMemberIds.set(new Set());
      }
  }

  simulateScan() {
    this.newContactName = "Ghost-" + Math.floor(Math.random() * 999);
    this.newContactKey = "A1B2-C3D4-E5F6-7890";
    this.activeTab.set('manual'); 
  }

  copyFingerprint() {
    navigator.clipboard.writeText(this.myFingerprint());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  closeAddContact() {
    this.showAddContactModal.set(false);
    this.newContactName = '';
    this.newContactKey = '';
  }

  formatTime(ts?: number): string {
    if (!ts) return '';
    const date = new Date(ts);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
}
