import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { CryptoService, MessageKind, PeerIdentity } from './crypto.service';
import { hasFeatureAccess, maxFileBytesForTier } from './feature-catalog';
import { PremiumService } from './premium.service';
import { PrivacyBrowserService } from './privacy-browser.service';
import { TransportService, TransportMode } from './transport.service';

export interface Message {
  id: string;
  conversationId: string;
  isGroup: boolean;
  senderId: string; // 'me', 'system', or sender recipientHash
  senderAlias: string;
  text: string;
  timestamp: number;
  expiryDuration: number;
  expiresAt: number;
  status: 'queued' | 'sent' | 'delivered' | 'read' | 'expired';
  isBurned: boolean;
  replyToId?: string;
  replyToAlias?: string;
  replyToSnippet?: string;
  silent?: boolean;
  reactions?: string[];
  attachmentName?: string;
  attachmentMime?: string;
  attachmentSize?: number;
  attachmentSha256?: string;
  attachmentDataUrl?: string;
  isViewOnce?: boolean;
}

export interface Contact {
  id: string; // recipientHash
  name: string;
  handle: string;
  avatarInitials: string;
  lastMessage: string;
  lastMessageTime: number;
  status: 'online' | 'offline';
  x25519PublicBase64: string;
  ed25519PublicBase64: string;
  publicKeyFingerprint: string;
  verified: boolean;
  endpointHint?: string;
  isSecretVault?: boolean;
}

export interface Server {
  id: string;
  name: string;
  initials: string;
  ownerId: string;
  memberIds: string[]; // contact recipientHashes
  adminBurnLimit: number;
  color: string;
  lastMessage?: string;
  lastMessageTime?: number;
}

export interface UserProfile {
  name: string;
  handle: string;
  status: string;
  avatarColor: string;
  avatarImage?: string;
}

export interface ThemeSettings {
  primaryColor: 'purple' | 'blue' | 'emerald' | 'rose' | 'amber';
  font: 'font-sans' | 'font-serif' | 'font-mono';
  wallpaper: string;
  decoration: 'none' | 'spider-web' | 'butterflies' | 'hearts' | 'music' | 'party' | 'genius' | 'matrix';
}

export interface TransportOption {
  id: TransportMode;
  name: string;
  icon: 'globe' | 'bluetooth' | 'audio';
  description: string;
  range: string;
}

const STORAGE_CONTACTS = 'iling_contacts_v2';
const STORAGE_GROUPS = 'iling_groups_v2';
const STORAGE_MESSAGES = 'iling_messages_v2';
const STORAGE_PROFILE = 'iling_profile_v2';
const STORAGE_THEME = 'iling_theme_v2';
const STORAGE_PRIVACY = 'iling_privacy_v2';

@Injectable({
  providedIn: 'root',
})
export class StoreService {
  private cryptoSvc = inject(CryptoService);
  readonly transportSvc = inject(TransportService);
  readonly premiumSvc = inject(PremiumService);
  readonly browserSvc = inject(PrivacyBrowserService);

  readonly mobileViewState = signal<'list' | 'chat'>('list');
  readonly activeContactId = signal<string | null>(null);
  readonly activeServerId = signal<string | null>(null);

  readonly messages = signal<Message[]>(this.loadJson<Message[]>(STORAGE_MESSAGES, []));
  readonly contacts = signal<Contact[]>(this.loadJson<Contact[]>(STORAGE_CONTACTS, []));
  readonly servers = signal<Server[]>(this.loadJson<Server[]>(STORAGE_GROUPS, []));

  readonly userProfile = signal<UserProfile>(
    this.loadJson<UserProfile>(STORAGE_PROFILE, {
      name: 'Anonymous Operative',
      handle: '@operative',
      status: 'Online',
      avatarColor: 'bg-ephemeral',
    })
  );

  readonly defaultExpiry = signal<number>(this.loadPrivacySetting('defaultExpiry', 3600000));
  readonly incognitoKeyboard = signal<boolean>(this.loadPrivacySetting('incognitoKeyboard', true));
  readonly screenSecurityBlur = signal<boolean>(this.loadPrivacySetting('screenSecurityBlur', true));
  readonly windowBlurred = signal<boolean>(false);
  readonly screenshotAlert = signal<boolean>(false);
  readonly pendingInviteUri = signal<string | null>(null);
  readonly myFingerprint = signal<string>('');
  readonly myRecipientHash = signal<string>('');
  readonly nowMs = signal<number>(Date.now());
  readonly activeFolder = signal<'all' | 'direct' | 'groups' | 'vault'>('all');
  readonly searchQuery = signal<string>('');
  readonly vaultUnlocked = signal<boolean>(false);
  readonly decoyLockActive = signal<boolean>(false);
  readonly replyTarget = signal<Message | null>(null);
  readonly silentSend = signal<boolean>(false);
  readonly peerPingStatus = signal<string | null>(null);
  readonly peerResponding = signal<boolean | null>(null);
  readonly exifScrubEnabled = signal<boolean>(true);
  readonly telegramRefCode = computed(() => this.premiumSvc.computeTelegramRefCode(this.myFingerprint()));
  private pendingPongs = new Map<string, number>();

  readonly theme = signal<ThemeSettings>(
    this.loadJson<ThemeSettings>(STORAGE_THEME, {
      primaryColor: 'purple',
      font: 'font-sans',
      wallpaper: 'bg-dark-bg',
      decoration: 'none',
    })
  );

  readonly activeTransport = signal<TransportMode>(
    (localStorage.getItem('iling_transport_v2') as TransportMode) || 'internet'
  );
  readonly connectionStatus = computed<'online' | 'mesh'>(() =>
    this.activeTransport() === 'internet' ? 'online' : 'mesh'
  );

  readonly transportOptions: TransportOption[] = [
    {
      id: 'internet',
      name: 'Cloud Blind-Drop Relay',
      icon: 'globe',
      description: 'Cloudflare D1 encrypted dead-drop. Connects browser↔browser and browser↔Android globally.',
      range: 'Global HTTPS',
    },
    {
      id: 'bluetooth',
      name: 'Bluetooth LE GATT Mesh',
      icon: 'bluetooth',
      description: 'Direct Web Bluetooth connection to nearby Android devices running iLing BLE Mesh.',
      range: '~100m Nearby',
    },
    {
      id: 'audio',
      name: 'Audio FSK Modem',
      icon: 'audio',
      description: 'Air-gapped 1800/2400 Hz acoustic BFSK transfer over speaker and microphone.',
      range: 'Audible / Air-Gapped',
    },
  ];

  readonly colorPresets: Record<string, { default: string; dark: string; light: string }> = {
    purple: { default: '88 101 242', dark: '71 82 196', light: '114 137 218' },
    blue: { default: '59 130 246', dark: '37 99 235', light: '96 165 250' },
    emerald: { default: '35 165 89', dark: '20 140 70', light: '52 211 153' },
    rose: { default: '242 63 66', dark: '225 29 72', light: '251 113 133' },
    amber: { default: '240 178 50', dark: '217 119 6', light: '251 191 36' },
  };

  readonly wallpapers = [
    { id: 'minimal', name: 'Discord Dark', class: 'bg-dark-bg' },
    { id: 'midnight', name: 'Midnight Mist', class: 'bg-gradient-to-b from-gray-900 via-[#1a1c2e] to-gray-900' },
    { id: 'twilight', name: 'Twilight Zone', class: 'bg-gradient-to-tr from-[#1f102e] via-dark-bg to-[#101a2e]' },
    { id: 'forest', name: 'Deep Forest', class: 'bg-gradient-to-br from-gray-900 via-[#061612] to-gray-900' },
    { id: 'matrix', name: 'Digital Rain', class: 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#003300] via-dark-bg to-dark-bg' },
  ];

  readonly activeContact = computed(() =>
    this.contacts().find((c) => c.id === this.activeContactId())
  );

  readonly activeServer = computed(() =>
    this.servers().find((s) => s.id === this.activeServerId())
  );

  readonly currentConversationMessages = computed(() => {
    const serverId = this.activeServerId();
    const contactId = this.activeContactId();
    const convId = serverId || contactId;
    if (!convId) return [];
    return this.messages()
      .filter((m) => m.conversationId === convId)
      .sort((a, b) => a.timestamp - b.timestamp);
  });

  private seenEnvelopeIds = new Set<string>();
  private retryOutbox: { envelope: any; localMsgId?: string; expiresAt: number }[] = [];
  private pollTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.bootstrapIdentity();
    this.checkUrlInviteParam();

    setInterval(() => this.processDecay(), 1000);
    this.scheduleNextPoll();

    // Persist state cleanly
    effect(() => localStorage.setItem(STORAGE_MESSAGES, JSON.stringify(this.messages())));
    effect(() => localStorage.setItem(STORAGE_CONTACTS, JSON.stringify(this.contacts())));
    effect(() => localStorage.setItem(STORAGE_GROUPS, JSON.stringify(this.servers())));
    effect(() => localStorage.setItem(STORAGE_PROFILE, JSON.stringify(this.userProfile())));
    effect(() => localStorage.setItem(STORAGE_THEME, JSON.stringify(this.theme())));
    effect(() => {
      localStorage.setItem(
        STORAGE_PRIVACY,
        JSON.stringify({
          defaultExpiry: this.defaultExpiry(),
          incognitoKeyboard: this.incognitoKeyboard(),
          screenSecurityBlur: this.screenSecurityBlur(),
        })
      );
    });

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

    if (typeof window !== 'undefined') {
      window.addEventListener('blur', () => {
        if (this.screenSecurityBlur()) this.windowBlurred.set(true);
      });
      window.addEventListener('focus', () => this.windowBlurred.set(false));
    }
  }

  private async bootstrapIdentity() {
    const id = await this.cryptoSvc.initialize();
    this.myFingerprint.set(id.fingerprint);
    this.myRecipientHash.set(id.recipientHash);
    this.premiumSvc.checkGatewayStatus();
    this.pollInbox();
  }

  async rotateSessionIdentity() {
    const fresh = await this.cryptoSvc.rotateIdentity();
    this.myFingerprint.set(fresh.fingerprint);
    this.myRecipientHash.set(fresh.recipientHash);
    this.pollInbox();
  }

  toggleContactSecretVault(contactId: string) {
    this.contacts.update((list) =>
      list.map((c) => (c.id === contactId ? { ...c, isSecretVault: !c.isSecretVault } : c))
    );
  }

  private scheduleNextPoll() {
    if (this.pollTimer !== null) clearTimeout(this.pollTimer);
    const delayMs = this.premiumSvc.isPro() ? 1200 : 3000;
    this.pollTimer = setTimeout(async () => {
      await this.pollInbox();
      this.scheduleNextPoll();
    }, delayMs);
  }

  private checkUrlInviteParam() {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const pair = params.get('pair');
    if (pair && pair.startsWith('iling://v1/pair?')) {
      this.pendingInviteUri.set(pair);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  async getMyPairingUri(): Promise<string> {
    const p = this.userProfile();
    return await this.cryptoSvc.getPairingUri(p.name, p.handle, this.transportSvc.getRelayDisplayUrl());
  }

  async getMyShareableUrl(): Promise<string> {
    const uri = await this.getMyPairingUri();
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://iling-secure-v1.pages.dev';
    return `${origin}/?pair=${encodeURIComponent(uri)}`;
  }

  async getSafetyNumber(contact: Contact): Promise<string> {
    const peer = this.cryptoSvc.peerFromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64);
    return await this.cryptoSvc.computeSafetyNumber(peer);
  }

  updateTheme(partial: Partial<ThemeSettings>) {
    this.theme.update((c) => ({ ...c, ...partial }));
  }

  updateProfile(partial: Partial<UserProfile>) {
    this.userProfile.update((c) => ({ ...c, ...partial }));
  }

  setTransport(mode: TransportMode) {
    this.activeTransport.set(mode);
    localStorage.setItem('iling_transport_v2', mode);
  }

  markContactVerified(contactId: string, verified = true) {
    this.contacts.update((list) =>
      list.map((c) => (c.id === contactId ? { ...c, verified } : c))
    );
  }

  addContactFromUri(rawUri: string, customAlias?: string): Contact {
    const bundle = this.cryptoSvc.parsePairingInput(rawUri);
    return this.upsertContactPeer(
      bundle.peer,
      customAlias?.trim() || bundle.alias,
      bundle.handle,
      bundle.endpointHint
    );
  }

  addContactManualKeys(
    name: string,
    handle: string,
    x25519B64: string,
    ed25519B64: string
  ): Contact {
    const peer = this.cryptoSvc.peerFromBase64(x25519B64, ed25519B64);
    return this.upsertContactPeer(peer, name || 'Operative', handle || '@peer', '');
  }

  private upsertContactPeer(
    peer: PeerIdentity,
    name: string,
    handle: string,
    endpointHint: string
  ): Contact {
    const existing = this.contacts().find((c) => c.id === peer.recipientHash);
    if (existing) {
      this.selectContact(existing.id);
      return existing;
    }
    const initials =
      name
        .trim()
        .split(/\s+/)
        .map((n) => n[0] || '')
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'OP';

    const contact: Contact = {
      id: peer.recipientHash,
      name: name.trim(),
      handle: handle.trim() || '@peer',
      avatarInitials: initials,
      lastMessage: 'E2EE link paired',
      lastMessageTime: Date.now(),
      status: 'online',
      x25519PublicBase64: peer.x25519Base64,
      ed25519PublicBase64: peer.ed25519Base64,
      publicKeyFingerprint: peer.fingerprint,
      verified: false,
      endpointHint,
    };
    this.contacts.update((prev) => [contact, ...prev]);
    this.selectContact(contact.id);
    return contact;
  }

  createServer(name: string, adminBurnLimit: number, memberIds: string[]) {
    const clean = name.trim();
    if (!clean) return;
    const id = this.generateUUID();
    const server: Server = {
      id,
      name: clean,
      initials:
        clean
          .split(/\s+/)
          .map((n) => n[0] || '')
          .join('')
          .slice(0, 2)
          .toUpperCase() || 'SG',
      ownerId: this.myRecipientHash(),
      memberIds,
      adminBurnLimit,
      color: 'bg-ephemeral',
      lastMessage: 'Group created',
      lastMessageTime: Date.now(),
    };
    this.servers.update((prev) => [server, ...prev]);
    const now = Date.now();
    this.messages.update((msgs) => [
      ...msgs,
      {
        id: this.generateUUID(),
        conversationId: id,
        isGroup: true,
        senderId: 'system',
        senderAlias: 'System',
        text: `Group created. Admin burn limit: ${Math.round(adminBurnLimit / 60000)} min.`,
        timestamp: now,
        expiryDuration: Math.max(adminBurnLimit, 60000),
        expiresAt: now + Math.max(adminBurnLimit, 60000),
        status: 'read',
        isBurned: false,
      },
    ]);
    this.selectServer(id);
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
    const server = this.servers().find((s) => s.id === serverId);
    if (!server) return true;
    return !(server.adminBurnLimit > 0 && expiryMs > server.adminBurnLimit);
  }

  async sendMessage(text: string, expiryMs: number) {
    const now = Date.now();
    const profile = this.userProfile();
    const server = this.activeServer();
    const contact = this.activeContact();
    const mode = this.activeTransport();

    if (server) {
      if (!this.checkBurnCompliance(server.id, expiryMs)) return;
      const msgId = this.generateUUID();
      const reply = this.replyTarget();
      const silent = this.silentSend() && this.premiumSvc.isMax();
      const padBytes = this.premiumSvc.isPro() ? 256 : 0;
      const localMsg: Message = {
        id: msgId,
        conversationId: server.id,
        isGroup: true,
        senderId: 'me',
        senderAlias: profile.name,
        text,
        timestamp: now,
        expiryDuration: expiryMs,
        expiresAt: now + expiryMs,
        status: 'queued',
        isBurned: false,
        replyToId: reply?.id,
        replyToAlias: reply?.senderAlias,
        replyToSnippet: reply?.text?.slice(0, 90),
        silent,
      };
      this.replyTarget.set(null);
      this.messages.update((msgs) => [...msgs, localMsg]);
      this.servers.update((sList) =>
        sList.map((s) => (s.id === server.id ? { ...s, lastMessage: text, lastMessageTime: now } : s))
      );

      const wireBody = this.cryptoSvc.encodeRichBody(text, {
        replyToId: reply?.id,
        replyToAlias: reply?.senderAlias,
        replyToSnippet: reply?.text,
        silent,
        padBlockBytes: padBytes,
      });

      let sentAny = server.memberIds.length === 0;
      for (const memberId of server.memberIds) {
        const member = this.contacts().find((c) => c.id === memberId);
        if (!member) continue;
        const peer = this.cryptoSvc.peerFromBase64(member.x25519PublicBase64, member.ed25519PublicBase64);
        const env = await this.cryptoSvc.sealPayload(
          this.generateUUID(),
          peer,
          {
            kind: MessageKind.GROUP_CHAT,
            targetMessageId: '',
            senderAlias: profile.name,
            senderHandle: profile.handle,
            groupId: server.id,
            groupName: server.name,
            groupAdminBurnLimitMs: server.adminBurnLimit,
            body: wireBody,
          },
          now,
          expiryMs
        );
        if (await this.transportSvc.sendEnvelope(mode, env)) sentAny = true;
      }
      if (sentAny) this.updateMessageStatus(msgId, 'sent');
      return;
    }

    if (!contact) return;
    const msgId = this.generateUUID();
    const reply = this.replyTarget();
    const silent = this.silentSend() && this.premiumSvc.isMax();
    const padBytes = this.premiumSvc.isPro() ? 256 : 0;
    const localMsg: Message = {
      id: msgId,
      conversationId: contact.id,
      isGroup: false,
      senderId: 'me',
      senderAlias: profile.name,
      text,
      timestamp: now,
      expiryDuration: expiryMs,
      expiresAt: now + expiryMs,
      status: 'queued',
      isBurned: false,
      replyToId: reply?.id,
      replyToAlias: reply?.senderAlias,
      replyToSnippet: reply?.text?.slice(0, 90),
      silent,
    };
    this.replyTarget.set(null);
    this.messages.update((msgs) => [...msgs, localMsg]);
    this.contacts.update((cList) =>
      cList.map((c) => (c.id === contact.id ? { ...c, lastMessage: text, lastMessageTime: now } : c))
    );

    const wireBody = this.cryptoSvc.encodeRichBody(text, {
      replyToId: reply?.id,
      replyToAlias: reply?.senderAlias,
      replyToSnippet: reply?.text,
      silent,
      padBlockBytes: padBytes,
    });

    const peer = this.cryptoSvc.peerFromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64);
    const env = await this.cryptoSvc.sealPayload(
      msgId,
      peer,
      {
        kind: MessageKind.DIRECT_CHAT,
        targetMessageId: '',
        senderAlias: profile.name,
        senderHandle: profile.handle,
        groupId: '',
        groupName: '',
        groupAdminBurnLimitMs: 0,
        body: wireBody,
      },
      now,
      expiryMs
    );
    const ok = await this.transportSvc.sendEnvelope(mode, env);
    if (ok) {
      this.updateMessageStatus(msgId, 'sent');
    } else if (this.retryOutbox.length < (this.premiumSvc.isPro() ? 100 : 25)) {
      this.retryOutbox.push({ envelope: env, localMsgId: msgId, expiresAt: now + expiryMs });
    }
  }

  async toggleReaction(messageId: string, emoji: string) {
    this.applyReactionLocal(messageId, emoji);
    const contact = this.activeContact();
    if (contact) {
      const peer = this.cryptoSvc.peerFromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64);
      await this.sendControlAck(MessageKind.REACTION, peer, messageId, '', emoji);
    }
  }

  private applyReactionLocal(messageId: string, emoji: string) {
    if (!emoji) return;
    this.messages.update((list) =>
      list.map((m) => {
        if (m.id !== messageId) return m;
        const cur = m.reactions || [];
        const next = cur.includes(emoji) ? cur.filter((e) => e !== emoji) : [...cur, emoji].slice(-6);
        return { ...m, reactions: next };
      })
    );
  }

  async pollInbox() {
    const mode = this.activeTransport();
    const now = Date.now();
    if (this.retryOutbox.length > 0) {
      const stillPending: typeof this.retryOutbox = [];
      for (const item of this.retryOutbox) {
        if (item.expiresAt <= now) continue;
        const ok = await this.transportSvc.sendEnvelope(mode, item.envelope);
        if (ok && item.localMsgId) {
          this.updateMessageStatus(item.localMsgId, 'sent');
        } else if (!ok) {
          stillPending.push(item);
        }
      }
      this.retryOutbox = stillPending;
    }

    const myHash = this.myRecipientHash() || (await this.cryptoSvc.getRecipientHash());
    const inbound = await this.transportSvc.pollInbound(mode, myHash);

    for (const env of inbound) {
      if (this.seenEnvelopeIds.has(env.id)) {
        await this.transportSvc.deleteFromRelay(env.id);
        continue;
      }
      try {
        const opened = await this.cryptoSvc.unsealEnvelope(env);
        this.seenEnvelopeIds.add(env.id);
        const p = opened.payload;
        const sender = opened.sender;

        if (p.kind === MessageKind.DIRECT_CHAT) {
          const rich = this.cryptoSvc.decodeRichBody(p.body);
          this.ensurePeerContact(sender, p.senderAlias, p.senderHandle, rich.text, opened.timestampMs);
          this.appendInboundMessage({
            id: opened.messageId,
            conversationId: sender.recipientHash,
            isGroup: false,
            senderId: sender.recipientHash,
            senderAlias: p.senderAlias || sender.fingerprint,
            text: rich.text,
            timestamp: opened.timestampMs,
            expiryDuration: opened.burnDurationMs,
            expiresAt: Date.now() + opened.burnDurationMs,
            status: 'read',
            isBurned: false,
            replyToId: rich.replyToId || undefined,
            replyToAlias: rich.replyToAlias || undefined,
            replyToSnippet: rich.replyToSnippet || undefined,
            silent: rich.silent,
          });
          await this.sendControlAck(MessageKind.DELIVERY_ACK, sender, opened.messageId, '', '');
        } else if (p.kind === MessageKind.GROUP_CHAT) {
          const rich = this.cryptoSvc.decodeRichBody(p.body);
          this.ensurePeerContact(sender, p.senderAlias, p.senderHandle, '', opened.timestampMs);
          if (!this.servers().some((s) => s.id === p.groupId)) {
            this.servers.update((prev) => [
              {
                id: p.groupId,
                name: p.groupName || 'Secure Group',
                initials: (p.groupName || 'SG').slice(0, 2).toUpperCase(),
                ownerId: sender.recipientHash,
                memberIds: [sender.recipientHash],
                adminBurnLimit: p.groupAdminBurnLimitMs,
                color: 'bg-ephemeral',
                lastMessage: rich.text,
                lastMessageTime: opened.timestampMs,
              },
              ...prev,
            ]);
          }
          this.appendInboundMessage({
            id: opened.messageId,
            conversationId: p.groupId,
            isGroup: true,
            senderId: sender.recipientHash,
            senderAlias: p.senderAlias || sender.fingerprint,
            text: rich.text,
            timestamp: opened.timestampMs,
            expiryDuration: opened.burnDurationMs,
            expiresAt: Date.now() + opened.burnDurationMs,
            status: 'read',
            isBurned: false,
            replyToId: rich.replyToId || undefined,
            replyToAlias: rich.replyToAlias || undefined,
            replyToSnippet: rich.replyToSnippet || undefined,
            silent: rich.silent,
          });
          await this.sendControlAck(MessageKind.DELIVERY_ACK, sender, opened.messageId, p.groupId, '');
        } else if (p.kind === MessageKind.DELIVERY_ACK) {
          this.updateMessageStatus(p.targetMessageId, 'delivered');
        } else if (p.kind === MessageKind.READ_ACK) {
          this.updateMessageStatus(p.targetMessageId, 'read');
        } else if (p.kind === MessageKind.BURN_NOTIFY) {
          this.burnMessageLocal(p.targetMessageId);
        } else if (p.kind === MessageKind.REACTION) {
          this.applyReactionLocal(p.targetMessageId, p.body);
        } else if (p.kind === MessageKind.PRESENCE_PING) {
          this.ensurePeerContact(sender, p.senderAlias, p.senderHandle, '', opened.timestampMs);
          await this.sendControlAck(MessageKind.PRESENCE_PONG, sender, p.targetMessageId, '', p.body);
        } else if (p.kind === MessageKind.PRESENCE_PONG) {
          const sentTs = parseInt(p.body || '0', 10) || opened.timestampMs;
          const rtt = Math.max(1, Date.now() - sentTs);
          this.pendingPongs.set(p.targetMessageId, rtt);
        } else if (p.kind === MessageKind.FILE_OFFER) {
          const decodedFile = await this.cryptoSvc.decodeFileOffer(p.body);
          const dataUrl = `data:${decodedFile.mimeType};base64,${this.cryptoSvc.toBase64(decodedFile.bytes)}`;
          const preview = decodedFile.viewOnce
            ? `📎 View-Once File: ${decodedFile.fileName}`
            : `📎 File: ${decodedFile.fileName}`;
          this.ensurePeerContact(sender, p.senderAlias, p.senderHandle, preview, opened.timestampMs);
          this.appendInboundMessage({
            id: opened.messageId,
            conversationId: sender.recipientHash,
            isGroup: false,
            senderId: sender.recipientHash,
            senderAlias: p.senderAlias || sender.fingerprint,
            text: preview,
            timestamp: opened.timestampMs,
            expiryDuration: opened.burnDurationMs,
            expiresAt: Date.now() + opened.burnDurationMs,
            status: 'read',
            isBurned: false,
            attachmentName: decodedFile.fileName,
            attachmentMime: decodedFile.mimeType,
            attachmentSize: decodedFile.sizeBytes,
            attachmentSha256: decodedFile.sha256Hex,
            attachmentDataUrl: dataUrl,
            isViewOnce: decodedFile.viewOnce,
          });
          await this.sendControlAck(MessageKind.DELIVERY_ACK, sender, opened.messageId, '', '');
        } else if (p.kind === MessageKind.SCREENSHOT_ALERT) {
          this.appendInboundMessage({
            id: this.generateUUID(),
            conversationId: p.groupId || sender.recipientHash,
            isGroup: Boolean(p.groupId),
            senderId: 'system',
            senderAlias: 'Security',
            text: `⚠️ Peer screenshot alert: ${p.body}`,
            timestamp: Date.now(),
            expiryDuration: 30000,
            expiresAt: Date.now() + 30000,
            status: 'read',
            isBurned: false,
          });
        }

        await this.transportSvc.deleteFromRelay(env.id);
      } catch {
        // Ignore unauthenticated/misaddressed frames
      }
    }
  }

  private async sendControlAck(
    kind: MessageKind,
    recipient: PeerIdentity,
    targetMessageId: string,
    groupId: string,
    detail: string
  ) {
    const profile = this.userProfile();
    const env = await this.cryptoSvc.sealPayload(
      this.generateUUID(),
      recipient,
      {
        kind,
        targetMessageId,
        senderAlias: profile.name,
        senderHandle: profile.handle,
        groupId,
        groupName: '',
        groupAdminBurnLimitMs: 0,
        body: detail,
      },
      Date.now(),
      120000
    );
    await this.transportSvc.sendEnvelope(this.activeTransport(), env);
  }

  private ensurePeerContact(
    peer: PeerIdentity,
    alias: string,
    handle: string,
    preview: string,
    ts: number
  ) {
    const existing = this.contacts().find((c) => c.id === peer.recipientHash);
    if (!existing) {
      this.contacts.update((prev) => [
        {
          id: peer.recipientHash,
          name: alias || `Peer ${peer.fingerprint.slice(0, 4)}`,
          handle: handle || '@peer',
          avatarInitials: (alias || 'OP').slice(0, 2).toUpperCase(),
          lastMessage: preview,
          lastMessageTime: ts,
          status: 'online',
          x25519PublicBase64: peer.x25519Base64,
          ed25519PublicBase64: peer.ed25519Base64,
          publicKeyFingerprint: peer.fingerprint,
          verified: false,
        },
        ...prev,
      ]);
    } else if (preview) {
      this.contacts.update((prev) =>
        prev.map((c) => (c.id === peer.recipientHash ? { ...c, lastMessage: preview, lastMessageTime: ts } : c))
      );
    }
  }

  private appendInboundMessage(msg: Message) {
    if (this.messages().some((m) => m.id === msg.id)) return;
    this.messages.update((msgs) => [...msgs, msg]);
  }

  updateMessageStatus(id: string, status: Message['status']) {
    this.messages.update((msgs) => msgs.map((m) => (m.id === id ? { ...m, status } : m)));
  }

  async burnMessage(id: string) {
    const target = this.messages().find((m) => m.id === id);
    this.burnMessageLocal(id);
    if (target && !target.isGroup) {
      const contact = this.contacts().find((c) => c.id === target.conversationId);
      if (contact) {
        const peer = this.cryptoSvc.peerFromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64);
        await this.sendControlAck(MessageKind.BURN_NOTIFY, peer, id, '', '');
      }
    }
  }

  private burnMessageLocal(id: string) {
    this.messages.update((msgs) =>
      msgs.map((m) => (m.id === id ? { ...m, isBurned: true, text: 'This message has been burned.' } : m))
    );
    setTimeout(() => {
      this.messages.update((msgs) => msgs.filter((m) => m.id !== id));
    }, 1500);
  }

  wipeAll() {
    this.messages.set([]);
  }

  async openNoteToSelf() {
    const id = await this.cryptoSvc.initialize();
    const existing = this.contacts().find((c) => c.id === id.recipientHash);
    if (!existing) {
      this.contacts.update((prev) => [
        {
          id: id.recipientHash,
          name: 'Note to Self',
          handle: '@self',
          avatarInitials: 'NS',
          lastMessage: 'Encrypted personal notes',
          lastMessageTime: Date.now(),
          status: 'online',
          x25519PublicBase64: id.x25519Base64,
          ed25519PublicBase64: id.ed25519Base64,
          publicKeyFingerprint: id.fingerprint,
          verified: true,
        },
        ...prev,
      ]);
    }
    this.selectContact(id.recipientHash);
  }

  async pingActivePeer(): Promise<boolean> {
    const contact = this.activeContact();
    if (!contact) return false;
    if (contact.id === this.myRecipientHash()) {
      this.peerResponding.set(true);
      this.peerPingStatus.set('Local Note to Self Ready (1 ms)');
      return true;
    }
    this.peerResponding.set(null);
    this.peerPingStatus.set('Confirming peer active & responding...');
    const pingId = this.generateUUID();
    this.pendingPongs.delete(pingId);
    const peer = this.cryptoSvc.peerFromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64);
    await this.sendControlAck(MessageKind.PRESENCE_PING, peer, pingId, '', String(Date.now()));

    const deadline = Date.now() + 5500;
    while (Date.now() < deadline) {
      await this.pollInbox();
      const rtt = this.pendingPongs.get(pingId);
      if (rtt !== undefined) {
        this.pendingPongs.delete(pingId);
        this.peerResponding.set(true);
        this.peerPingStatus.set(`Peer online & responding (${rtt} ms RTT)`);
        return true;
      }
      await new Promise((r) => setTimeout(r, 450));
    }
    this.peerResponding.set(false);
    this.peerPingStatus.set('No PONG response yet — peer offline or sleeping');
    return false;
  }

  async sendEncryptedFile(file: File, expiryMs: number, viewOnce: boolean): Promise<string | null> {
    const contact = this.activeContact();
    if (!contact) return 'Select a direct contact first';
    const tier = this.premiumSvc.activeTier();
    const maxBytes = maxFileBytesForTier(tier);
    const allowViewOnce = viewOnce && hasFeatureAccess(tier, 'large_file_pro');
    const scrub = hasFeatureAccess(tier, 'exif_image_scrub') && this.exifScrubEnabled();

    const prepared = scrub
      ? await this.browserSvc.scrubImageFile(file)
      : { bytes: new Uint8Array(await file.arrayBuffer()), mime: file.type || 'application/octet-stream' };

    if (prepared.bytes.length === 0) return 'Selected file is empty';
    if (prepared.bytes.length > maxBytes) {
      return `File (${Math.ceil(prepared.bytes.length / 1024)} KB) exceeds ${Math.floor(maxBytes / 1024)} KB ${tier.toUpperCase()} limit`;
    }

    const { wireBody, sha256Hex } = await this.cryptoSvc.encodeFileOffer(file.name, prepared.mime, allowViewOnce, prepared.bytes);
    const dataUrl = `data:${prepared.mime};base64,${this.cryptoSvc.toBase64(prepared.bytes)}`;
    const msgId = this.generateUUID();
    const now = Date.now();
    const label = allowViewOnce ? `📎 View-Once File: ${file.name}` : `📎 File: ${file.name}`;

    this.messages.update((msgs) => [
      ...msgs,
      {
        id: msgId,
        conversationId: contact.id,
        isGroup: false,
        senderId: 'me',
        senderAlias: this.userProfile().name,
        text: label,
        timestamp: now,
        expiryDuration: expiryMs,
        expiresAt: now + expiryMs,
        status: 'queued',
        isBurned: false,
        attachmentName: file.name,
        attachmentMime: prepared.mime,
        attachmentSize: prepared.bytes.length,
        attachmentSha256: sha256Hex,
        attachmentDataUrl: dataUrl,
        isViewOnce: allowViewOnce,
      },
    ]);

    const peer = this.cryptoSvc.peerFromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64);
    const env = await this.cryptoSvc.sealPayload(
      msgId,
      peer,
      {
        kind: MessageKind.FILE_OFFER,
        targetMessageId: msgId,
        senderAlias: this.userProfile().name,
        senderHandle: this.userProfile().handle,
        groupId: '',
        groupName: '',
        groupAdminBurnLimitMs: 0,
        body: wireBody,
      },
      now,
      expiryMs
    );
    const ok = await this.transportSvc.sendEnvelope(this.activeTransport(), env);
    this.updateMessageStatus(msgId, ok ? 'sent' : 'queued');
    return null;
  }

  async consumeAttachment(msg: Message) {
    if (!msg.attachmentDataUrl) return;
    const link = document.createElement('a');
    link.href = msg.attachmentDataUrl;
    link.download = msg.attachmentName || 'iling-file';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (msg.isViewOnce && msg.senderId !== 'me') {
      await this.burnMessage(msg.id);
    }
  }

  async burnConversationImmediately() {
    const serverId = this.activeServerId();
    const contactId = this.activeContactId();
    const targetConvId = serverId || contactId;
    if (!targetConvId) return;
    const targetMsgs = this.messages().filter((m) => m.conversationId === targetConvId);
    if (!serverId && contactId) {
      const contact = this.contacts().find((c) => c.id === contactId);
      if (contact) {
        const peer = this.cryptoSvc.peerFromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64);
        for (const m of targetMsgs) {
          await this.sendControlAck(MessageKind.BURN_NOTIFY, peer, m.id, '', '');
        }
      }
    }
    this.messages.update((msgs) => msgs.filter((m) => m.conversationId !== targetConvId));
  }

  async triggerScreenshotAlert() {
    this.screenshotAlert.set(true);
    const convId = this.activeServerId() || this.activeContactId();
    if (convId) {
      const alertMsg: Message = {
        id: this.generateUUID(),
        conversationId: convId,
        isGroup: Boolean(this.activeServerId()),
        senderId: 'system',
        senderAlias: 'Security',
        text: '⚠️ SCREENSHOT DETECTED. The privacy of this conversation may be compromised.',
        timestamp: Date.now(),
        expiryDuration: 30000,
        expiresAt: Date.now() + 30000,
        status: 'read',
        isBurned: false,
      };
      this.messages.update((msgs) => [...msgs, alertMsg]);
      const contact = this.activeContact();
      if (contact) {
        const peer = this.cryptoSvc.peerFromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64);
        await this.sendControlAck(MessageKind.SCREENSHOT_ALERT, peer, alertMsg.id, '', 'Peer triggered screenshot');
      }
    }
    setTimeout(() => this.screenshotAlert.set(false), 3000);
  }

  async exportIdentityBackup(passphrase: string): Promise<string> {
    return await this.cryptoSvc.exportEncryptedBackup(passphrase);
  }

  async importIdentityBackup(blob: string, passphrase: string): Promise<void> {
    const restored = await this.cryptoSvc.importEncryptedBackup(blob, passphrase);
    this.myFingerprint.set(restored.fingerprint);
    this.myRecipientHash.set(restored.recipientHash);
    this.pollInbox();
  }

  private processDecay() {
    const now = Date.now();
    this.nowMs.set(now);
    const cur = this.messages();
    const next = cur.filter((m) => m.expiresAt > now);
    if (next.length !== cur.length) {
      this.messages.set(next);
    }
  }

  private loadJson<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  private loadPrivacySetting<T>(prop: string, fallback: T): T {
    const saved = this.loadJson<Record<string, any>>(STORAGE_PRIVACY, {});
    return prop in saved ? (saved[prop] as T) : fallback;
  }

  private generateUUID(): string {
    return crypto.randomUUID();
  }
}
