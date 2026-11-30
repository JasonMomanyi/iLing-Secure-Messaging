import { Component, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StoreService } from './services/store.service';
import { ChatViewComponent } from './components/chat-view.component';
import { SidebarComponent } from './components/sidebar.component';
import { SettingsComponent } from './components/settings.component';
import { GuideComponent } from './components/guide.component';
import { ProWalletModalComponent } from './components/pro-wallet-modal.component';
import { PrivacyBrowserModalComponent } from './components/privacy-browser-modal.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    ChatViewComponent,
    SidebarComponent,
    SettingsComponent,
    GuideComponent,
    ProWalletModalComponent,
    PrivacyBrowserModalComponent,
  ],
  templateUrl: './app.component.html',
  styles: [],
})
export class AppComponent {
  store = inject(StoreService);
  @ViewChild(SidebarComponent) sidebar?: SidebarComponent;

  showSettings = false;
  showGuide = this.store.contacts().length === 0 && !this.store.pendingInviteUri();
  showProModal = false;

  toggleSettings() {
    this.showSettings = !this.showSettings;
    if (this.showSettings) {
      this.showGuide = false;
      this.store.mobileViewState.set('chat');
    }
  }

  closeSettings() {
    this.showSettings = false;
    this.store.mobileViewState.set('list');
  }

  toggleGuide() {
    this.showGuide = !this.showGuide;
  }

  openPairFromGuide() {
    this.showGuide = false;
    this.sidebar?.openAddContact('manual');
  }

  openTransportFromGuide() {
    this.showGuide = false;
    this.sidebar?.openTransportModal.set(true);
  }

  openProFromChild() {
    this.showGuide = false;
    this.showProModal = true;
  }
}
