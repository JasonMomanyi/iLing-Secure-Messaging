
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StoreService } from './services/store.service';
import { ChatViewComponent } from './components/chat-view.component';
import { SidebarComponent } from './components/sidebar.component';
import { SettingsComponent } from './components/settings.component';
import { GuideComponent } from './components/guide.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, ChatViewComponent, SidebarComponent, SettingsComponent, GuideComponent],
  templateUrl: './app.component.html',
  styles: []
})
export class AppComponent {
  store = inject(StoreService);
  showSettings = false;
  showGuide = true; // Guide visible by default

  toggleSettings() {
    this.showSettings = !this.showSettings;
    
    if (this.showSettings) {
      this.showGuide = false;
      // CRITICAL FOR MOBILE: Switch view to 'chat' (content area) so Settings are visible
      this.store.mobileViewState.set('chat');
    }
  }

  closeSettings() {
    this.showSettings = false;
    // When closing settings, return to the contact list on mobile
    this.store.mobileViewState.set('list');
  }

  toggleGuide() {
    this.showGuide = !this.showGuide;
  }
}
