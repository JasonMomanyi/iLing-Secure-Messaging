
import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { CryptoService } from './crypto.service';
import { TransportService } from './transport.service';


export interface Message {
  id: string;
  senderId: string; // 'me', 'other', or 'system'
  serverId?: string; // If belongs to a group
  text: string; // Decrypted content for display
  encryptedData?: string; // Stored encrypted
  iv?: string;
  sessionKey?: string; // Stored for demo purposes (would be encrypted with RSA in prod)
  timestamp: number;
  expiryDuration: number; // ms
  expiresAt: number;
  status: 'queued' | 'sent' | 'delivered' | 'read' | 'expired';
  isBurned: boolean;
}

export interface Contact {
  id: string;
  name: string;
  avatarInitials: string;
  lastMessage: string;
  lastMessageTime: number;
  status: 'online' | 'offline';
  publicKeyFingerprint: string;
  verified: boolean;
}

export interface Server {
  id: string;
  name: string;
  initials: string;
  ownerId: string;
  memberIds: string[]; // Added: List of contact IDs in this group
  adminBurnLimit: number; // Maximum allowed expiry in ms
  color: string;
  lastMessage?: string;
  lastMessageTime?: number;
}

export interface UserProfile {
  name: string;
  handle: string;
  status: string;
  avatarColor: string; // Tailwind class
  avatarImage?: string; // Base64 data URL
}

export interface ThemeSettings {
  primaryColor: 'purple' | 'blue' | 'emerald' | 'rose' | 'amber';
  font: 'font-sans' | 'font-serif' | 'font-mono';
  wallpaper: string; // CSS class string
  decoration: 'none' | 'spider-web' | 'butterflies' | 'hearts' | 'music' | 'party' | 'genius' | 'matrix';
}

export type ConnectionStatus = 'online' | 'mesh' | 'offline';
export type TransportMode = 'internet' | 'bluetooth' | 'audio' | 'lora' | 'satellite';

export interface TransportOption {
  id: TransportMode;
  name: string;
  icon: string; // simplistic key for logic
  description: string;
  range: string;
  latency: number;
}

@Injectable({
  providedIn: 'root'
})
export class StoreService {
  private cryptoSvc = inject(CryptoService);
  private transportSvc = inject(TransportService);


  // Mobile UI State
  readonly mobileViewState = signal<'list' | 'chat'>('list');

  // State Signals
  readonly activeContactId = signal<string | null>(null);
  readonly activeServerId = signal<string | null>(null);

  readonly messages = signal<Message[]>([]);

  readonly contacts = signal<Contact[]>([
    { id: '1', name: 'Alice Chen', avatarInitials: 'AC', lastMessage: 'See you in 5 mins', lastMessageTime: Date.now() - 60000, status: 'online', publicKeyFingerprint: 'A1B2 C3D4 E5F6', verified: true },
    { id: '2', name: 'Bob Smith', avatarInitials: 'BS', lastMessage: 'Did you get the file?', lastMessageTime: Date.now() - 3600000, status: 'offline', publicKeyFingerprint: '9988 7766 5544', verified: false },
    { id: '3', name: 'Ghost Protocol', avatarInitials: 'GP', lastMessage: '', lastMessageTime: 0, status: 'online', publicKeyFingerprint: 'UNKNOWN IDENTITY', verified: false }
  ]);

  readonly servers = signal<Server[]>([
    { id: 's1', name: 'Ops Center', initials: 'OC', ownerId: 'system', memberIds: ['1', '2'], adminBurnLimit: 3600000, color: 'bg-indigo-600', lastMessage: 'Briefing started', lastMessageTime: Date.now() - 7200000 }
  ]);

  // User Profile State
  readonly userProfile = signal<UserProfile>({
    name: 'Anonymous User',
    handle: '@operative',
    status: 'Online',
    avatarColor: 'bg-ephemeral'
  });

  // Settings
  readonly defaultExpiry = signal<number>(60 * 60 * 1000); // 1 hour default
  readonly autoDeleteEnabled = signal<boolean>(true);
  readonly screenshotAlert = signal<boolean>(false);

  // Theme State
  readonly theme = signal<ThemeSettings>({
    primaryColor: 'purple',
    font: 'font-sans',
    wallpaper: 'bg-dark-bg',
    decoration: 'none'
  });

  // Network State
  readonly connectionStatus = signal<ConnectionStatus>('online');
  readonly activeTransport = signal<TransportMode>('internet');

  readonly transportOptions: TransportOption[] = [
    { id: 'internet', name: 'Web Relay (HTTPS)', icon: 'globe', description: 'Standard encrypted web socket connection.', range: 'Global', latency: 800 },
    { id: 'bluetooth', name: 'Bluetooth LE Mesh', icon: 'bluetooth', description: 'Short-range ad-hoc mesh. Offline.', range: '~100m', latency: 3000 },
    { id: 'audio', name: 'Audio Modem', icon: 'audio', description: 'Ultrasonic data transfer. Air-gapped.', range: 'Audible', latency: 6000 },
    { id: 'lora', name: 'LoRa / GPS Beacon', icon: 'radio', description: 'Long-range low-power radio. Low bandwidth.', range: '5-15km', latency: 12000 },
    { id: 'satellite', name: 'Sat-Link (Iridium)', icon: 'satellite', description: 'Global coverage. Emergency use only.', range: 'Global', latency: 25000 },
  ];

  // Constants / Presets
  readonly colorPresets: Record<string, { default: string, dark: string, light: string }> = {
    purple: { default: '88 101 242', dark: '71 82 196', light: '114 137 218' }, // Discord Blurple
    blue: { default: '59 130 246', dark: '37 99 235', light: '96 165 250' },
    emerald: { default: '35 165 89', dark: '20 140 70', light: '52 211 153' }, // Discord Green
    rose: { default: '242 63 66', dark: '225 29 72', light: '251 113 133' }, // Discord Red
    amber: { default: '240 178 50', dark: '217 119 6', light: '251 191 36' } // Discord Yellow
  };

  readonly wallpapers = [
    { id: 'minimal', name: 'Discord Dark', class: 'bg-dark-bg' },
    { id: 'midnight', name: 'Midnight Mist', class: 'bg-gradient-to-b from-gray-900 via-[#1a1c2e] to-gray-900' },
    { id: 'twilight', name: 'Twilight Zone', class: 'bg-gradient-to-tr from-[#1f102e] via-dark-bg to-[#101a2e]' },
    { id: 'forest', name: 'Deep Forest', class: 'bg-gradient-to-br from-gray-900 via-[#061612] to-gray-900' },
    { id: 'matrix', name: 'Digital Rain', class: 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#003300] via-dark-bg to-dark-bg' }
  ];

  // Computed
  readonly activeContact = computed(() =>
    this.contacts().find(c => c.id === this.activeContactId())
  );

  readonly activeServer = computed(() =>
    this.servers().find(s => s.id === this.activeServerId())
  );

  readonly currentConversationMessages = computed(() => {
    const serverId = this.activeServerId();
    const contactId = this.activeContactId();

    return this.messages()
      .filter(m => {
        if (serverId) {
          return m.serverId === serverId;
        }
        if (contactId) {
          // Direct Message logic
          return !m.serverId && (
            m.senderId === 'system' ||
            (m.senderId === 'me' && contactId) ||
            (m.senderId === contactId)
          );
        }
        return false;
      })
      .sort((a, b) => a.timestamp - b.timestamp);
  });

  constructor() {
    this.cryptoSvc.initialize().catch(err => console.error('Crypto Init Error:', err));
    this.seedMessages();
    setInterval(() => this.processDecay(), 1000);
    // Poll every 5 seconds for new messages
    setInterval(() => this.pollInbox(), 5000);


    // Apply Theme Effect
    effect(() => {
      const t = this.theme();

      const colors = this.colorPresets[t.primaryColor];
      if (colors) {
        document.documentElement.style.setProperty('--color-ephemeral-default', colors.default);
        document.documentElement.style.setProperty('--color-ephemeral-dark', colors.dark);
        document.documentElement.style.setProperty('--color-ephemeral-light', colors.light);
      }

      document.body.classList.remove('font-sans', 'font-serif', 'font-mono');
      document.body.classList.add(t.font);
    });
  }

  updateTheme(partial: Partial<ThemeSettings>) {
    this.theme.update(current => ({ ...current, ...partial }));
  }

  updateProfile(partial: Partial<UserProfile>) {
    this.userProfile.update(current => ({ ...current, ...partial }));
  }

  markContactVerified(contactId: string) {
    this.contacts.update(contacts =>
      contacts.map(c => c.id === contactId ? { ...c, verified: true } : c)
    );
  }

  setTransport(mode: TransportMode) {
    this.activeTransport.set(mode);
    this.connectionStatus.set(mode === 'internet' ? 'online' : 'mesh');
  }

  addContact(name: string, fingerprint: string) {
    const newContact: Contact = {
      id: this.generateUUID(),
      name: name,
      avatarInitials: name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase(),
      lastMessage: 'Secure link established',
      lastMessageTime: Date.now(),
      status: 'offline',
      publicKeyFingerprint: fingerprint,
      verified: false
    };

    this.contacts.update(prev => [newContact, ...prev]);
    this.selectContact(newContact.id);
  }

  createServer(name: string, adminBurnLimit: number, memberIds: string[]) {
    const newServer: Server = {
      id: this.generateUUID(),
      name: name,
      initials: name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase(),
      ownerId: 'me',
      memberIds: memberIds,
      adminBurnLimit: adminBurnLimit,
      color: 'bg-ephemeral', // Default color
      lastMessage: 'Group created',
      lastMessageTime: Date.now()
    };
    this.servers.update(prev => [newServer, ...prev]);
    this.selectServer(newServer.id);
  }

  private seedMessages() {
    const now = Date.now();
    const minute = 60 * 1000;

    this.messages.set([
      {
        id: 'msg-1',
        senderId: '1',
        text: 'Hey, are we secure?',
        timestamp: now - (5 * minute),
        expiryDuration: 60 * minute,
        expiresAt: now - (5 * minute) + (60 * minute),
        status: 'read',
        isBurned: false
      },
      {
        id: 'msg-2',
        senderId: 'me',
        text: 'Yes, fully encrypted. Keys verified.',
        timestamp: now - (4 * minute),
        expiryDuration: 60 * minute,
        expiresAt: now - (4 * minute) + (60 * minute),
        status: 'read',
        isBurned: false
      },
      {
        id: 'msg-3',
        senderId: '1',
        text: 'This message will self-destruct in 10 minutes.',
        timestamp: now - (1 * minute),
        expiryDuration: 10 * minute,
        expiresAt: now - (1 * minute) + (10 * minute),
        status: 'read',
        isBurned: false
      },
      // Server Message Seed
      {
        id: 'msg-s1',
        senderId: 'system',
        serverId: 's1',
        text: 'Welcome to Ops Center. Max burn time: 1 hour.',
        timestamp: now - (60 * minute),
        expiryDuration: 24 * 60 * 60 * 1000,
        expiresAt: now + 24 * 60 * 60 * 1000,
        status: 'read',
        isBurned: false
      }
    ]);
  }

  selectContact(id: string) {
    this.activeServerId.set(null);
    this.activeContactId.set(id);
    this.mobileViewState.set('chat');
  }

  selectServer(id: string) {
    this.activeContactId.set(null);
    this.activeServerId.set(id);
    this.mobileViewState.set('chat');
  }

  exitChat() {
    this.mobileViewState.set('list');
    this.activeContactId.set(null);
    this.activeServerId.set(null);
  }

  checkBurnCompliance(serverId: string, expiryMs: number): boolean {
    const server = this.servers().find(s => s.id === serverId);
    if (!server) return true;
    // If server limit is 0 (unlimited), then any expiry is fine. 
    // Assuming adminBurnLimit > 0 means strict limit.
    if (server.adminBurnLimit > 0 && expiryMs > server.adminBurnLimit) {
      return false;
    }
    return true;
  }

  async sendMessage(text: string, expiryMs: number) {
    const now = Date.now();
    // 1. Encrypt content
    const encrypted = await this.cryptoSvc.encryptMessage(text);

    const transport = this.transportOptions.find(t => t.id === this.activeTransport());
    const latency = transport ? transport.latency : 1000;

    const serverId = this.activeServerId();

    const newMessage: Message = {
      id: this.generateUUID(),
      senderId: 'me',
      serverId: serverId || undefined,
      text: text,
      encryptedData: encrypted.ciphertext,
      iv: encrypted.iv,
      sessionKey: encrypted.sessionKey,
      timestamp: now,
      expiryDuration: expiryMs,
      expiresAt: now + expiryMs,
      status: 'queued',
      isBurned: false
    };

    this.messages.update(msgs => [...msgs, newMessage]);

    // 2. Calculate Recipient Hash
    // In a real scenario, we'd hash the recipient's public key. 
    // For this demo (hash of ID/Simulated PK):
    const targetContact = this.activeContactId();
    if (!targetContact) return; // Only supporting 1-1 for now in this snippet

    const recipientHash = await this.cryptoSvc.hashString(targetContact); // Blind Drop Address

    // 3. Upload to Cloudflare D1
    const transportMsg = {
      id: newMessage.id,
      recipient_hash: recipientHash,
      encrypted_blob: newMessage.encryptedData!,
      iv: newMessage.iv!,
      session_key: newMessage.sessionKey, // Send the key (encrypted in real app, raw/base64 here)
      sender_fp: this.userProfile().handle,
      ttl: expiryMs / 1000
    };

    const uploaded = await this.transportSvc.uploadMessage(transportMsg);

    if (uploaded) {
      this.updateMessageStatus(newMessage.id, 'sent');
      // In a real D1 scenario, we don't know if delivered until they ack.
      // For UX, we simulate delivered/read if successful upload for now,
      // or wait for a sophisticated ACK system (out of scope for basic relay).
      setTimeout(() => this.updateMessageStatus(newMessage.id, 'delivered'), 1000);
    } else {
      // Handle failure
      console.error('Failed to upload message');
    }
  }

  // Poll for messages addressed to ME
  async pollInbox() {
    // My "Address" is the hash of my ID (which simulates my Public Key)
    // In prod: hash(myPublicKey)
    const myId = 'me';
    const myHash = await this.cryptoSvc.hashString('me'); // Demo simulation

    const inbound = await this.transportSvc.pollMessages(myHash);

    for (const msg of inbound) {
      // If we haven't processed this ID yet
      if (!this.messages().find(m => m.id === msg.id)) {
        try {
          // Decrypt
          if (!msg.session_key) throw new Error('Missing session key');

          const decryptedText = await this.cryptoSvc.decryptMessage(
            msg.encrypted_blob,
            msg.iv,
            msg.session_key
          );

          const newMessage: Message = {
            id: msg.id,
            senderId: msg.sender_fp || 'Anonymous', // Use FP as ID for now
            text: decryptedText,
            encryptedData: msg.encrypted_blob,
            iv: msg.iv,
            sessionKey: msg.session_key,
            timestamp: Date.now(), // Or use msg.created_at if available in transport
            expiryDuration: (msg.ttl || 86400) * 1000,
            expiresAt: Date.now() + ((msg.ttl || 86400) * 1000),
            status: 'read',
            isBurned: false
          };

          this.messages.update(msgs => [...msgs, newMessage]);

        } catch (e) {
          console.error('Decryption failed', e);
        }
      }
    }
  }


  private async receiveMockReply() {
    const now = Date.now();
    const mockContent = 'Copy that. Deleting traces now.';

    const encrypted = await this.cryptoSvc.encryptMessage(mockContent);
    const decryptedText = await this.cryptoSvc.decryptMessage(
      encrypted.ciphertext,
      encrypted.iv,
      encrypted.sessionKey
    );

    const newMessage: Message = {
      id: this.generateUUID(),
      senderId: '1',
      text: decryptedText,
      encryptedData: encrypted.ciphertext,
      iv: encrypted.iv,
      sessionKey: encrypted.sessionKey,
      timestamp: now,
      expiryDuration: 30000,
      expiresAt: now + 30000,
      status: 'read',
      isBurned: false
    };
    this.messages.update(msgs => [...msgs, newMessage]);
  }

  updateMessageStatus(id: string, status: Message['status']) {
    this.messages.update(msgs =>
      msgs.map(m => m.id === id ? { ...m, status } : m)
    );
  }

  burnMessage(id: string) {
    this.messages.update(msgs =>
      msgs.map(m => m.id === id ? { ...m, isBurned: true, text: 'This message has been burned.' } : m)
    );
    setTimeout(() => {
      this.messages.update(msgs => msgs.filter(m => m.id !== id));
    }, 2000);
  }

  wipeAll() {
    this.messages.set([]);
  }

  triggerScreenshotAlert() {
    this.screenshotAlert.set(true);
    const alertMsg: Message = {
      id: this.generateUUID(),
      senderId: 'system',
      serverId: this.activeServerId() || undefined,
      text: '⚠️ SCREENSHOT DETECTED. The privacy of this conversation may be compromised.',
      timestamp: Date.now(),
      expiryDuration: 30000,
      expiresAt: Date.now() + 30000,
      status: 'read',
      isBurned: false
    };
    this.messages.update(msgs => [...msgs, alertMsg]);
    setTimeout(() => this.screenshotAlert.set(false), 3000);
  }

  private processDecay() {
    const now = Date.now();
    const currentMsgs = this.messages();
    let changed = false;

    const newMsgs = currentMsgs.filter(msg => {
      if (msg.expiresAt <= now) {
        changed = true;
        return false;
      }
      return true;
    });

    if (changed) {
      this.messages.set(newMsgs);
    }
  }

  private generateUUID(): string {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}
