
import { Component, inject, output, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CryptoService } from '../services/crypto.service';
import { StoreService, ThemeSettings } from '../services/store.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    :host {
      display: block;
      height: 100%;
      overflow: hidden;
    }
  `],
  template: `
    <div class="h-full bg-dark-bg text-gray-200 overflow-y-auto custom-scroll relative">
      <header class="p-6 border-b border-dark-surface sticky top-0 bg-dark-bg z-20 flex items-center gap-4 shadow-md">
        <button (click)="close.emit()" class="p-2 hover:bg-dark-surface rounded-full transition-colors">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
        </button>
        <h2 class="text-2xl font-bold">Settings & Security</h2>
      </header>

      <div class="p-6 max-w-2xl mx-auto space-y-8 pb-32">
        
        <!-- Identity Section -->
        <section class="space-y-4">
          <h3 class="text-ephemeral font-semibold uppercase tracking-wider text-sm">My Identity</h3>
          <div class="bg-dark-surface rounded-xl p-6 border border-dark-input space-y-6">
             
             <!-- Profile Editor -->
             <div class="flex flex-col md:flex-row gap-6 items-start">
               <!-- Avatar Picker -->
               <div class="flex-shrink-0 relative group">
                  <div class="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold text-white shadow-xl cursor-pointer overflow-hidden border-2 border-transparent hover:border-ephemeral transition-all"
                       [ngClass]="!store.userProfile().avatarImage ? store.userProfile().avatarColor : ''"
                       (click)="triggerFileInput()"
                       title="Click to change avatar">
                    @if(store.userProfile().avatarImage) {
                      <img [src]="store.userProfile().avatarImage" class="w-full h-full object-cover">
                    } @else {
                      {{ getInitials(store.userProfile().name) }}
                    }
                  </div>
                  <!-- Camera Icon Overlay -->
                  <div class="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-full">
                     <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                  </div>
                  <input type="file" #fileInput class="hidden" accept="image/*" (change)="handleImageUpload($event)">
               </div>

               <!-- Form Fields -->
               <div class="flex-1 space-y-4 w-full">
                  <div>
                    <label class="block text-xs uppercase text-gray-500 font-bold mb-1">Display Name</label>
                    <input [ngModel]="store.userProfile().name" (ngModelChange)="updateName($event)" 
                           type="text" class="w-full bg-dark-bg border border-dark-input rounded-lg px-3 py-2 text-white focus:border-ephemeral focus:outline-none transition-colors" placeholder="Your Name">
                  </div>
                  <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs uppercase text-gray-500 font-bold mb-1">Handle</label>
                        <input [ngModel]="store.userProfile().handle" (ngModelChange)="updateHandle($event)" 
                               type="text" class="w-full bg-dark-bg border border-dark-input rounded-lg px-3 py-2 text-ephemeral font-mono text-sm focus:border-ephemeral focus:outline-none transition-colors" placeholder="@alias">
                    </div>
                    <div>
                        <label class="block text-xs uppercase text-gray-500 font-bold mb-1">Custom Status</label>
                        <input [ngModel]="store.userProfile().status" (ngModelChange)="updateStatus($event)" 
                               type="text" class="w-full bg-dark-bg border border-dark-input rounded-lg px-3 py-2 text-gray-300 text-sm focus:border-ephemeral focus:outline-none transition-colors" placeholder="Online">
                    </div>
                  </div>
                  
                  <!-- Avatar Colors (Only show if no image or clear option) -->
                  <div>
                    <label class="block text-xs uppercase text-gray-500 font-bold mb-2">Avatar Background</label>
                    <div class="flex flex-wrap gap-2">
                       <button *ngIf="store.userProfile().avatarImage" (click)="clearAvatarImage()" class="px-2 py-1 text-xs rounded border border-state-danger text-state-danger hover:bg-state-danger/10">Remove Image</button>
                       @for (color of avatarColors; track color) {
                          <button (click)="setAvatarColor(color)" 
                                  class="w-6 h-6 rounded-full border border-transparent hover:border-white transition-all shadow-sm"
                                  [class.ring-2]="store.userProfile().avatarColor === color && !store.userProfile().avatarImage"
                                  [class.ring-white]="store.userProfile().avatarColor === color && !store.userProfile().avatarImage"
                                  [ngClass]="color">
                          </button>
                       }
                    </div>
                  </div>
               </div>
             </div>
             
             <!-- Keys -->
             <div class="space-y-2 pt-4 border-t border-dark-input">
               <label class="text-xs text-gray-500 uppercase">Public Key Fingerprint (Ed25519)</label>
               <div class="font-mono text-sm bg-dark-bg p-3 rounded border border-dark-input break-all text-ephemeral-light select-all">
                 {{ myFingerprint() || 'Generating keys...' }}
               </div>
               <p class="text-xs text-gray-500">Share this fingerprint with contacts to verify your identity.</p>
             </div>
          </div>
        </section>

        <!-- Appearance Section -->
        <section class="space-y-4">
          <h3 class="text-ephemeral font-semibold uppercase tracking-wider text-sm">Appearance</h3>
          <div class="bg-dark-surface rounded-xl border border-dark-input p-6 space-y-6">
            
            <!-- Accent Color -->
            <div>
              <label class="block text-sm font-medium mb-3">System Accent</label>
              <div class="flex flex-wrap gap-4">
                @for (color of colorOptions; track color) {
                  <button 
                    (click)="setPrimaryColor(color)"
                    class="w-10 h-10 rounded-full border-2 transition-all transform hover:scale-110 flex items-center justify-center"
                    [class.border-white]="store.theme().primaryColor === color"
                    [class.border-transparent]="store.theme().primaryColor !== color"
                    [style.background-color]="getRGBColor(color)">
                    @if (store.theme().primaryColor === color) {
                       <svg class="w-5 h-5 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>
                    }
                  </button>
                }
              </div>
            </div>

            <!-- UI Decorations -->
             <div>
              <label class="block text-sm font-medium mb-3">UI Decorations</label>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                 <button (click)="setDecoration('none')" 
                         [class.border-ephemeral]="store.theme().decoration === 'none'"
                         [class.text-ephemeral]="store.theme().decoration === 'none'"
                         class="p-3 rounded-lg border border-dark-input bg-dark-bg hover:bg-dark-input flex flex-col items-center gap-2 transition-all">
                    <span class="text-lg">🚫</span>
                    <span class="text-xs font-bold">None</span>
                 </button>
                 <button (click)="setDecoration('spider-web')" 
                         [class.border-ephemeral]="store.theme().decoration === 'spider-web'"
                         [class.text-ephemeral]="store.theme().decoration === 'spider-web'"
                         class="p-3 rounded-lg border border-dark-input bg-dark-bg hover:bg-dark-input flex flex-col items-center gap-2 transition-all">
                    <span class="text-lg">🕸️</span>
                    <span class="text-xs font-bold">Webs</span>
                 </button>
                 <button (click)="setDecoration('butterflies')" 
                         [class.border-ephemeral]="store.theme().decoration === 'butterflies'"
                         [class.text-ephemeral]="store.theme().decoration === 'butterflies'"
                         class="p-3 rounded-lg border border-dark-input bg-dark-bg hover:bg-dark-input flex flex-col items-center gap-2 transition-all">
                    <span class="text-lg">🦋</span>
                    <span class="text-xs font-bold">Nature</span>
                 </button>
                 <button (click)="setDecoration('hearts')" 
                         [class.border-ephemeral]="store.theme().decoration === 'hearts'"
                         [class.text-ephemeral]="store.theme().decoration === 'hearts'"
                         class="p-3 rounded-lg border border-dark-input bg-dark-bg hover:bg-dark-input flex flex-col items-center gap-2 transition-all">
                    <span class="text-lg">❤️</span>
                    <span class="text-xs font-bold">Love</span>
                 </button>
                 <button (click)="setDecoration('music')" 
                         [class.border-ephemeral]="store.theme().decoration === 'music'"
                         [class.text-ephemeral]="store.theme().decoration === 'music'"
                         class="p-3 rounded-lg border border-dark-input bg-dark-bg hover:bg-dark-input flex flex-col items-center gap-2 transition-all">
                    <span class="text-lg">🎵</span>
                    <span class="text-xs font-bold">Rhythm</span>
                 </button>
                 <button (click)="setDecoration('party')" 
                         [class.border-ephemeral]="store.theme().decoration === 'party'"
                         [class.text-ephemeral]="store.theme().decoration === 'party'"
                         class="p-3 rounded-lg border border-dark-input bg-dark-bg hover:bg-dark-input flex flex-col items-center gap-2 transition-all">
                    <span class="text-lg">🎉</span>
                    <span class="text-xs font-bold">Party</span>
                 </button>
                 <button (click)="setDecoration('genius')" 
                         [class.border-ephemeral]="store.theme().decoration === 'genius'"
                         [class.text-ephemeral]="store.theme().decoration === 'genius'"
                         class="p-3 rounded-lg border border-dark-input bg-dark-bg hover:bg-dark-input flex flex-col items-center gap-2 transition-all">
                    <span class="text-lg">💡</span>
                    <span class="text-xs font-bold">Genius</span>
                 </button>
                 <button (click)="setDecoration('matrix')" 
                         [class.border-ephemeral]="store.theme().decoration === 'matrix'"
                         [class.text-ephemeral]="store.theme().decoration === 'matrix'"
                         class="p-3 rounded-lg border border-dark-input bg-dark-bg hover:bg-dark-input flex flex-col items-center gap-2 transition-all">
                    <span class="text-lg">💻</span>
                    <span class="text-xs font-bold">Hacker</span>
                 </button>
              </div>
             </div>

            <!-- Typography -->
            <div>
              <label class="block text-sm font-medium mb-3">Typography</label>
              <div class="grid grid-cols-3 gap-3">
                <button (click)="setFont('font-sans')" 
                        [class.bg-ephemeral]="store.theme().font === 'font-sans'"
                        [class.bg-dark-bg]="store.theme().font !== 'font-sans'"
                        class="p-2 rounded border border-dark-input hover:border-ephemeral transition-colors font-sans">
                  Sans
                </button>
                <button (click)="setFont('font-serif')"
                        [class.bg-ephemeral]="store.theme().font === 'font-serif'"
                        [class.bg-dark-bg]="store.theme().font !== 'font-serif'"
                        class="p-2 rounded border border-dark-input hover:border-ephemeral transition-colors font-serif">
                  Serif
                </button>
                <button (click)="setFont('font-mono')"
                        [class.bg-ephemeral]="store.theme().font === 'font-mono'"
                        [class.bg-dark-bg]="store.theme().font !== 'font-mono'"
                        class="p-2 rounded border border-dark-input hover:border-ephemeral transition-colors font-mono">
                  Mono
                </button>
              </div>
            </div>

            <!-- Wallpaper -->
            <div>
              <label class="block text-sm font-medium mb-3">Wallpaper</label>
              <div class="grid grid-cols-2 gap-3">
                @for (wp of store.wallpapers; track wp.id) {
                  <button 
                    (click)="setWallpaper(wp.class)"
                    class="relative h-20 rounded-lg border overflow-hidden group transition-all"
                    [class.border-ephemeral]="store.theme().wallpaper === wp.class"
                    [class.border-dark-input]="store.theme().wallpaper !== wp.class">
                    <div [class]="'absolute inset-0 ' + wp.class"></div>
                    <div class="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span class="text-xs font-medium">{{ wp.name }}</span>
                    </div>
                    @if (store.theme().wallpaper === wp.class) {
                       <div class="absolute top-1 right-1 bg-ephemeral rounded-full w-4 h-4 flex items-center justify-center">
                         <svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>
                       </div>
                    }
                  </button>
                }
              </div>
            </div>

          </div>
        </section>

        <!-- Privacy Section (Unchanged) -->
        <section class="space-y-4">
          <h3 class="text-ephemeral font-semibold uppercase tracking-wider text-sm">Privacy Controls</h3>
          <div class="bg-dark-surface rounded-xl overflow-hidden border border-dark-input">
            
            <div class="p-4 border-b border-dark-input flex items-center justify-between">
              <div>
                <div class="font-medium">Incognito Keyboard</div>
                <div class="text-xs text-gray-400">Request keyboard to disable learning (Android only)</div>
              </div>
              <div class="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                <input type="checkbox" checked class="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer right-0 border-ephemeral bg-ephemeral"/>
                <label class="toggle-label block overflow-hidden h-6 rounded-full bg-ephemeral cursor-pointer"></label>
              </div>
            </div>

            <div class="p-4 border-b border-dark-input flex items-center justify-between">
              <div>
                <div class="font-medium">Screen Security</div>
                <div class="text-xs text-gray-400">Block screenshots and task switcher previews</div>
              </div>
               <!-- Static toggle visual for demo -->
               <div class="w-10 h-6 bg-ephemeral rounded-full relative cursor-pointer"><div class="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div></div>
            </div>

            <div class="p-4 flex items-center justify-between">
              <div>
                <div class="font-medium">Global Burn Timer</div>
                <div class="text-xs text-gray-400">Default expiry for new chats</div>
              </div>
              <select class="bg-dark-bg border border-dark-input rounded px-2 py-1 text-sm outline-none">
                <option>1 Hour</option>
                <option>1 Day</option>
                <option>1 Week</option>
              </select>
            </div>

          </div>
        </section>

         <div class="text-center text-xs text-gray-600 mt-10">
           iLing v2.1.0-custom • Licensed under MIT
         </div>

      </div>
    </div>
  `
})
export class SettingsComponent implements OnInit {
  close = output<void>();
  store = inject(StoreService);
  crypto = inject(CryptoService);
  myFingerprint = signal<string>('');

  readonly colorOptions: ThemeSettings['primaryColor'][] = ['purple', 'blue', 'emerald', 'rose', 'amber'];
  
  // Expanded Color Palette
  readonly avatarColors = [
    'bg-ephemeral', 
    'bg-blue-600', 
    'bg-emerald-600', 
    'bg-rose-600', 
    'bg-amber-600', 
    'bg-purple-600',
    'bg-indigo-600',
    'bg-pink-600',
    'bg-orange-600',
    'bg-teal-600',
    'bg-cyan-600',
    'bg-lime-600',
    'bg-red-800',
    'bg-gray-600',
    'bg-slate-700'
  ];

  async ngOnInit() {
    const fp = await this.crypto.getPublicKeyFingerprint();
    this.myFingerprint.set(fp);
  }

  // Profile Updates
  updateName(name: string) {
    this.store.updateProfile({ name });
  }

  updateHandle(handle: string) {
    this.store.updateProfile({ handle });
  }

  updateStatus(status: string) {
    this.store.updateProfile({ status });
  }

  setAvatarColor(color: string) {
    this.store.updateProfile({ avatarColor: color });
  }
  
  clearAvatarImage() {
    this.store.updateProfile({ avatarImage: undefined });
  }

  triggerFileInput() {
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) fileInput.click();
  }

  handleImageUpload(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        this.store.updateProfile({ avatarImage: result });
      };
      reader.readAsDataURL(input.files[0]);
    }
  }

  getInitials(name: string): string {
    return name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'ME';
  }

  // Theme Updates
  setPrimaryColor(color: ThemeSettings['primaryColor']) {
    this.store.updateTheme({ primaryColor: color });
  }
  
  setDecoration(decoration: ThemeSettings['decoration']) {
    this.store.updateTheme({ decoration });
  }

  setFont(font: ThemeSettings['font']) {
    this.store.updateTheme({ font });
  }

  setWallpaper(wallpaper: string) {
    this.store.updateTheme({ wallpaper });
  }

  getRGBColor(colorName: string): string {
    const rgb = this.store.colorPresets[colorName]?.default;
    return rgb ? `rgb(${rgb})` : '#8B5CF6';
  }
}
