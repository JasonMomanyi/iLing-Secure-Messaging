import { Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PremiumService } from '../services/premium.service';

@Component({
  selector: 'app-community-icons',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <!-- Developer Website -->
      <a [href]="premium.community.websiteUrl" target="_blank" rel="noopener noreferrer"
         (mouseenter)="hovered.set('Developer Site')" (mouseleave)="hovered.set('')"
         title="Developer Website"
         class="microlink-tile w-9 h-9 rounded-xl bg-dark-bg border border-dark-input hover:border-ephemeral flex items-center justify-center text-gray-200">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M12 21a9 9 0 100-18 9 9 0 000 18zM3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>
        </svg>
      </a>

      <!-- Discord Direct Profile -->
      <a [href]="premium.community.discordProfileUrl" target="_blank" rel="noopener noreferrer"
         (mouseenter)="hovered.set('Developer Discord')" (mouseleave)="hovered.set('')"
         title="Developer Discord"
         class="microlink-tile w-9 h-9 rounded-xl bg-[#5865F2]/15 border border-[#5865F2]/40 hover:border-[#5865F2] flex items-center justify-center text-[#818CF8]">
        <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M20.3 4.4A19.8 19.8 0 0015.4 3l-.6 1.3a18.2 18.2 0 00-5.6 0L8.6 3A19.8 19.8 0 003.7 4.4C.6 9-.2 13.5.2 17.9a20 20 0 006.1 3.1l1.3-2.1c-.7-.3-1.4-.6-2-1 .2-.1.3-.3.5-.4 3.8 1.8 8 1.8 11.8 0 .2.1.3.3.5.4-.6.4-1.3.7-2 1l1.3 2.1a20 20 0 006.1-3.1c.5-5.1-.8-9.5-3.5-13.5zM8.5 14.8c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2zm7 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2z"/>
        </svg>
      </a>

      <!-- Discord Server -->
      <a [href]="premium.community.discordServerUrl" target="_blank" rel="noopener noreferrer"
         (mouseenter)="hovered.set('Community Server')" (mouseleave)="hovered.set('')"
         title="Discord Community Server"
         class="microlink-tile w-9 h-9 rounded-xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/40 hover:border-[#2DD4BF] flex items-center justify-center text-[#2DD4BF]">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
        </svg>
      </a>

      <!-- Telegram Share / Ref -->
      <a [href]="telegramShareUrl" target="_blank" rel="noopener noreferrer"
         (mouseenter)="hovered.set('Telegram Bridge')" (mouseleave)="hovered.set('')"
         title="Share via Telegram"
         class="microlink-tile w-9 h-9 rounded-xl bg-[#229ED9]/15 border border-[#229ED9]/45 hover:border-[#229ED9] flex items-center justify-center text-[#38BDF8]">
        <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M9.9 15.6l-.4 4.1c.6 0 .8-.2 1.1-.5l2.6-2.5 5.4 3.9c1 .5 1.7.3 2-.9l3.6-16.8c.3-1.4-.5-2-1.5-1.6L1.7 9c-1.4.5-1.4 1.3-.2 1.7l5.4 1.7L19.4 4.5c.6-.4 1.1-.2.7.2"/>
        </svg>
      </a>

      <!-- GitHub Latest Android Release -->
      <a [href]="premium.community.latestReleaseUrl" target="_blank" rel="noopener noreferrer"
         (mouseenter)="hovered.set('Android APK')" (mouseleave)="hovered.set('')"
         title="Latest Android APK"
         class="microlink-tile w-9 h-9 rounded-xl bg-[#23A559]/15 border border-[#23A559]/45 hover:border-[#23A559] flex items-center justify-center text-[#34D399]">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 4v11"/>
        </svg>
      </a>

      @if (hovered() && showHoverLabel) {
        <span class="blur-fade-enter text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-dark-bg border border-dark-divider text-gray-200">
          {{ hovered() }}
        </span>
      }
    </div>
  `,
})
export class CommunityIconsComponent {
  premium = inject(PremiumService);
  @Input() telegramShareUrl = 'https://t.me/share/url?url=https%3A%2F%2Filing-secure-v1.pages.dev';
  @Input() showHoverLabel = true;
  hovered = signal('');
}
