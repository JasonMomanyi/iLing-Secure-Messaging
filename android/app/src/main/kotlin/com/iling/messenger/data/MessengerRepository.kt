package com.iling.messenger.data

import android.content.Context
import com.iling.crypto.CryptoBytes
import com.iling.crypto.IdentityKeyPair
import com.iling.crypto.PeerIdentity
import com.iling.messenger.data.db.ContactEntity
import com.iling.messenger.data.db.GroupEntity
import com.iling.messenger.data.db.IlingDatabase
import com.iling.messenger.data.db.MessageEntity
import com.iling.messenger.privacy.PrivacyFilterEngine
import com.iling.messenger.privacy.TorProxyManager
import com.iling.messenger.security.KeyVaultManager
import com.iling.protocol.FileTransferCodec
import com.iling.protocol.GroupPolicyValidator
import com.iling.protocol.MessageKind
import com.iling.protocol.PairingUriCodec
import com.iling.protocol.RichMessageCodec
import com.iling.transport.BlindDropRelayTransport
import com.iling.transport.LocalBlindDropRelay
import com.iling.transport.TransportEngine
import com.iling.transport.TransportMode
import com.iling.transport.TwoWayMessengerNode
import com.iling.transport.android.AudioModemAndroidTransport
import com.iling.transport.android.BleMeshTransport
import com.iling.transport.android.LanNsdMeshTransport
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.net.Inet4Address
import java.net.NetworkInterface
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

data class TransportDiagnostics(
    val activeMode: TransportMode = TransportMode.INTERNET_RELAY,
    val statusText: String = "Initializing",
    val localRelayRunning: Boolean = false,
    val localRelayPort: Int = 8787,
    val lanListeningPort: Int = -1,
    val deviceLanIp: String = "127.0.0.1",
    val lastSyncTimeMs: Long = 0L,
    val lastRelayHealthy: Boolean? = null
)

class MessengerRepository(
    context: Context,
    val keyVault: KeyVaultManager,
    val preferences: PreferencesRepository
) {
    private val appContext = context.applicationContext
    private val db = IlingDatabase.getInstance(appContext, keyVault)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    val billing = PremiumBillingManager(preferences)

    @Volatile
    var identity: IdentityKeyPair = keyVault.getOrCreateIdentity()
        private set

    private val relayTransport = BlindDropRelayTransport(preferences.privacy.value.relayUrl)
    val torProxy = TorProxyManager(appContext, preferences, relayTransport)
    private val lanTransport = LanNsdMeshTransport(appContext, 0)
    private val bleTransport = BleMeshTransport(appContext)
    private val audioTransport = AudioModemAndroidTransport(appContext)
    private val pendingPongs = ConcurrentHashMap<String, Long>()

    private var localRelay: LocalBlindDropRelay? = null
    private val node: TwoWayMessengerNode

    private val _diagnostics = MutableStateFlow(
        TransportDiagnostics(
            activeMode = preferences.privacy.value.transportMode,
            deviceLanIp = detectLocalIpv4()
        )
    )
    val diagnostics: StateFlow<TransportDiagnostics> = _diagnostics.asStateFlow()

    private val _screenshotAlert = MutableStateFlow(false)
    val screenshotAlert: StateFlow<Boolean> = _screenshotAlert.asStateFlow()

    private var loopJob: Job? = null
    private var burnJob: Job? = null

    init {
        val profile = preferences.profile.value
        node = TwoWayMessengerNode(
            identity = identity,
            alias = profile.name,
            handle = profile.handle,
            transport = engineFor(preferences.privacy.value.transportMode)
        )
        runCatching { node.start() }
        startBackgroundLoops()
    }

    fun observeContacts(): Flow<List<ContactEntity>> = db.contactDao().observeAll()
    fun observeGroups(): Flow<List<GroupEntity>> = db.groupDao().observeAll()
    fun observeMessages(conversationId: String): Flow<List<MessageEntity>> =
        db.messageDao().observeConversation(conversationId)

    fun myFingerprint(): String = identity.fingerprint
    fun myRecipientHash(): String = identity.recipientHash

    fun myPairingUri(): String {
        val profile = preferences.profile.value
        val diag = _diagnostics.value
        val endpointHint = if (diag.localRelayRunning) {
            "http://${diag.deviceLanIp}:${diag.localRelayPort}"
        } else {
            preferences.privacy.value.relayUrl
        }
        return PairingUriCodec.encode(profile.name, profile.handle, identity.toPeerIdentity(), endpointHint)
    }

    fun computeSafetyNumber(contact: ContactEntity): String {
        val peer = PeerIdentity.fromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64)
        return identity.computeSafetyNumber(peer)
    }

    fun updateProfile(name: String, handle: String, status: String, colorHex: Long) {
        preferences.updateProfile {
            it.copy(name = name, handle = handle, status = status, avatarColorHex = colorHex)
        }
        node.alias = name
        node.handle = handle
    }

    suspend fun addContactFromPairingUri(rawInput: String, fallbackName: String? = null): ContactEntity =
        withContext(Dispatchers.IO) {
            val bundle = PairingUriCodec.parse(rawInput)
            val peer = bundle.peerIdentity
            val finalName = if (!fallbackName.isNullOrBlank()) fallbackName.trim() else bundle.alias
            val entity = ContactEntity(
                recipientHash = peer.recipientHash,
                name = finalName,
                handle = bundle.handle,
                x25519PublicBase64 = peer.x25519PublicBase64,
                ed25519PublicBase64 = peer.ed25519PublicBase64,
                fingerprint = peer.fingerprint,
                verified = false,
                status = "online",
                lastMessage = "Secure E2EE link paired",
                lastMessageTime = System.currentTimeMillis(),
                endpointHint = bundle.endpointHint
            )
            db.contactDao().upsert(entity)
            registerEndpointHintIfLan(entity)
            entity
        }

    suspend fun addContactManualKeys(
        name: String,
        handle: String,
        x25519Base64: String,
        ed25519Base64: String,
        endpointHint: String = ""
    ): ContactEntity = withContext(Dispatchers.IO) {
        val peer = PeerIdentity.fromBase64(x25519Base64.trim(), ed25519Base64.trim())
        val entity = ContactEntity(
            recipientHash = peer.recipientHash,
            name = name.trim().ifEmpty { "Operative" },
            handle = handle.trim().ifEmpty { "@peer" },
            x25519PublicBase64 = peer.x25519PublicBase64,
            ed25519PublicBase64 = peer.ed25519PublicBase64,
            fingerprint = peer.fingerprint,
            verified = false,
            status = "online",
            lastMessage = "Keys imported manually",
            lastMessageTime = System.currentTimeMillis(),
            endpointHint = endpointHint.trim()
        )
        db.contactDao().upsert(entity)
        registerEndpointHintIfLan(entity)
        entity
    }

    suspend fun verifyContact(recipientHash: String, verified: Boolean = true) {
        withContext(Dispatchers.IO) {
            db.contactDao().setVerified(recipientHash, verified)
        }
    }

    suspend fun setSecretVault(recipientHash: String, secretVault: Boolean) {
        withContext(Dispatchers.IO) {
            db.contactDao().setSecretVault(recipientHash, secretVault)
        }
    }

    fun rotateSessionIdentity(): IdentityKeyPair {
        val next = keyVault.rotateIdentity()
        identity = next
        node.activeTransport().start(next.recipientHash)
        return next
    }

    suspend fun createGroup(name: String, adminBurnLimitMs: Long, memberHashes: List<String>): GroupEntity =
        withContext(Dispatchers.IO) {
            val cleanName = name.trim().ifEmpty { "Secure Group" }
            val initials = cleanName.split(Regex("\\s+")).filter { it.isNotEmpty() }
                .take(2).joinToString("") { it.first().uppercaseChar().toString() }.ifEmpty { "SG" }
            val group = GroupEntity(
                id = UUID.randomUUID().toString(),
                name = cleanName,
                initials = initials,
                ownerId = identity.recipientHash,
                memberHashesCsv = memberHashes.distinct().joinToString(","),
                adminBurnLimitMs = adminBurnLimitMs,
                colorKey = preferences.theme.value.accent.key,
                lastMessage = "Group initialized",
                lastMessageTime = System.currentTimeMillis()
            )
            db.groupDao().upsert(group)
            val sysMsg = MessageEntity(
                id = UUID.randomUUID().toString(),
                conversationId = group.id,
                isGroup = true,
                senderId = "system",
                senderAlias = "System",
                text = "Group created. Admin burn policy: ${formatDuration(adminBurnLimitMs)}.",
                timestampMs = System.currentTimeMillis(),
                expiryDurationMs = adminBurnLimitMs.coerceAtLeast(60_000L),
                expiresAtMs = System.currentTimeMillis() + adminBurnLimitMs.coerceAtLeast(60_000L),
                status = "READ",
                isBurned = false
            )
            db.messageDao().upsert(sysMsg)
            group
        }

    suspend fun sendDirectMessage(
        contactHash: String,
        text: String,
        burnDurationMs: Long,
        replyToId: String = "",
        replyToAlias: String = "",
        replyToSnippet: String = "",
        silent: Boolean = false
    ) {
        withContext(Dispatchers.IO) {
            val contact = db.contactDao().findByHash(contactHash) ?: return@withContext
            val peer = PeerIdentity.fromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64)
            registerEndpointHintIfLan(contact)
            val msgId = UUID.randomUUID().toString()
            val now = System.currentTimeMillis()
            val initial = MessageEntity(
                id = msgId,
                conversationId = contactHash,
                isGroup = false,
                senderId = "me",
                senderAlias = preferences.profile.value.name,
                text = text,
                timestampMs = now,
                expiryDurationMs = burnDurationMs,
                expiresAtMs = now + burnDurationMs,
                status = "QUEUED",
                replyToId = replyToId,
                replyToAlias = replyToAlias,
                replyToSnippet = replyToSnippet,
                isSilent = silent
            )
            db.messageDao().upsert(initial)
            db.contactDao().updatePreview(contactHash, text, now)

            val padBlock = if (preferences.pro.value.isProActive) 256 else 0
            val wireBody = RichMessageCodec.encode(text, replyToId, replyToAlias, replyToSnippet, silent, padBlock)
            val dispatched = node.sendDirectText(peer, wireBody, burnDurationMs, msgId)
            db.messageDao().updateStatus(msgId, if (dispatched) "SENT" else "QUEUED")
        }
    }

    /**
     * Enforces {@link GroupPolicyValidator} and fans out per-member E2EE envelopes.
     */
    suspend fun sendGroupMessage(
        groupId: String,
        text: String,
        burnDurationMs: Long,
        replyToId: String = "",
        replyToAlias: String = "",
        replyToSnippet: String = "",
        silent: Boolean = false
    ): Boolean =
        withContext(Dispatchers.IO) {
            val group = db.groupDao().findById(groupId) ?: return@withContext false
            if (!GroupPolicyValidator.isCompliant(group.adminBurnLimitMs, burnDurationMs)) {
                return@withContext false
            }

            val allContacts = db.contactDao().getAll().associateBy { it.recipientHash }
            val members = group.memberHashes().mapNotNull { hash ->
                allContacts[hash]?.let { c ->
                    registerEndpointHintIfLan(c)
                    PeerIdentity.fromBase64(c.x25519PublicBase64, c.ed25519PublicBase64)
                }
            }

            val msgId = UUID.randomUUID().toString()
            val now = System.currentTimeMillis()
            val entity = MessageEntity(
                id = msgId,
                conversationId = groupId,
                isGroup = true,
                senderId = "me",
                senderAlias = preferences.profile.value.name,
                text = text,
                timestampMs = now,
                expiryDurationMs = burnDurationMs,
                expiresAtMs = now + burnDurationMs,
                status = if (members.isEmpty()) "SENT" else "QUEUED",
                replyToId = replyToId,
                replyToAlias = replyToAlias,
                replyToSnippet = replyToSnippet,
                isSilent = silent
            )
            db.messageDao().upsert(entity)
            db.groupDao().updatePreview(groupId, text, now)

            if (members.isNotEmpty()) {
                val padBlock = if (preferences.pro.value.isProActive) 256 else 0
                val wireBody = RichMessageCodec.encode(text, replyToId, replyToAlias, replyToSnippet, silent, padBlock)
                node.sendGroupText(
                    members = members,
                    groupId = group.id,
                    groupName = group.name,
                    adminBurnLimitMs = group.adminBurnLimitMs,
                    text = wireBody,
                    burnDurationMs = burnDurationMs
                )
                db.messageDao().updateStatus(msgId, "SENT")
            }
            true
        }

    suspend fun sendReaction(conversationId: String, isGroup: Boolean, messageId: String, emoji: String) {
        withContext(Dispatchers.IO) {
            val existing = db.messageDao().findById(messageId)
            if (existing != null) {
                val next = toggleReactionCsv(existing.reactionsCsv, emoji)
                db.messageDao().updateReactions(messageId, next)
            }
            if (!isGroup) {
                db.contactDao().findByHash(conversationId)?.let { c ->
                    val peer = PeerIdentity.fromBase64(c.x25519PublicBase64, c.ed25519PublicBase64)
                    node.sendControl(MessageKind.REACTION, peer, messageId, "", emoji)
                }
            }
        }
    }

    private fun toggleReactionCsv(csv: String, emoji: String): String {
        val list = csv.split(",").filter { it.isNotBlank() }.toMutableList()
        if (list.contains(emoji)) list.remove(emoji) else list.add(emoji)
        return list.takeLast(6).joinToString(",")
    }

    suspend fun ensureSelfNoteContact(): ContactEntity = withContext(Dispatchers.IO) {
        val me = identity.toPeerIdentity()
        val existing = db.contactDao().findByHash(me.recipientHash)
        if (existing != null) return@withContext existing
        val selfContact = ContactEntity(
            recipientHash = me.recipientHash,
            name = "Note to Self",
            handle = "@self",
            x25519PublicBase64 = me.x25519PublicBase64,
            ed25519PublicBase64 = me.ed25519PublicBase64,
            fingerprint = me.fingerprint,
            verified = true,
            status = "online",
            lastMessage = "E2EE personal vault",
            lastMessageTime = System.currentTimeMillis()
        )
        db.contactDao().upsert(selfContact)
        selfContact
    }

    suspend fun verifyPeerResponding(contactHash: String, timeoutMs: Long = 5_500L): Long? = withContext(Dispatchers.IO) {
        if (contactHash == identity.recipientHash) return@withContext 1L
        val contact = db.contactDao().findByHash(contactHash) ?: return@withContext null
        val peer = PeerIdentity.fromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64)
        registerEndpointHintIfLan(contact)
        val pingId = UUID.randomUUID().toString()
        pendingPongs.remove(pingId)
        val sent = node.sendPresencePing(peer, pingId)
        if (!sent) return@withContext null

        val deadline = System.currentTimeMillis() + timeoutMs
        while (System.currentTimeMillis() < deadline) {
            syncNow()
            val rtt = pendingPongs.remove(pingId)
            if (rtt != null) {
                return@withContext rtt
            }
            delay(450L)
        }
        null
    }

    suspend fun sendEncryptedFile(
        contactHash: String,
        fileName: String,
        mimeType: String,
        rawBytes: ByteArray,
        burnDurationMs: Long,
        viewOnce: Boolean
    ): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val pro = preferences.pro.value
            val maxBytes = FeatureCatalog.maxFileBytes(pro)
            val useViewOnce = viewOnce && FeatureCatalog.isUnlocked(pro, FeatureId.LARGE_FILE_PRO)
            val shouldScrubExif = FeatureCatalog.isUnlocked(pro, FeatureId.EXIF_IMAGE_SCRUB) &&
                preferences.privacy.value.exifScrubEnabled

            val (preparedBytes, cleanMime) = if (shouldScrubExif && mimeType.startsWith("image/", ignoreCase = true)) {
                PrivacyFilterEngine.scrubImageExifBytes(rawBytes, mimeType)
            } else {
                rawBytes to mimeType
            }
            if (preparedBytes.size > maxBytes) {
                val kbLimit = maxBytes / 1024
                throw IllegalArgumentException(
                    "File (${preparedBytes.size / 1024} KB) exceeds ${kbLimit} KB tier limit. Upgrade or compress file."
                )
            }

            val contact = db.contactDao().findByHash(contactHash)
                ?: throw IllegalArgumentException("Contact not found")
            val peer = PeerIdentity.fromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64)
            registerEndpointHintIfLan(contact)

            val wireBody = FileTransferCodec.encode(fileName, cleanMime, useViewOnce, preparedBytes)
            val hash = FileTransferCodec.sha256Hex(preparedBytes)
            val msgId = UUID.randomUUID().toString()
            val now = System.currentTimeMillis()
            val label = if (useViewOnce) "📎 View-Once File: $fileName" else "📎 File: $fileName"

            val entity = MessageEntity(
                id = msgId,
                conversationId = contactHash,
                isGroup = false,
                senderId = "me",
                senderAlias = preferences.profile.value.name,
                text = label,
                timestampMs = now,
                expiryDurationMs = burnDurationMs,
                expiresAtMs = now + burnDurationMs,
                status = "QUEUED",
                attachmentName = FileTransferCodec.sanitizeFileName(fileName),
                attachmentMime = cleanMime,
                attachmentSize = preparedBytes.size.toLong(),
                attachmentSha256 = hash,
                attachmentB64 = CryptoBytes.toBase64(preparedBytes),
                isViewOnce = useViewOnce
            )
            db.messageDao().upsert(entity)
            db.contactDao().updatePreview(contactHash, label, now)

            val dispatched = node.sendFileOffer(peer, wireBody, burnDurationMs, msgId)
            db.messageDao().updateStatus(msgId, if (dispatched) "SENT" else "QUEUED")
            msgId
        }
    }

    suspend fun exportOrConsumeAttachment(messageId: String): Result<File> = withContext(Dispatchers.IO) {
        runCatching {
            val msg = db.messageDao().findById(messageId)
                ?: throw IllegalStateException("Attachment already burned")
            if (msg.isBurned || msg.attachmentB64.isBlank()) {
                throw IllegalStateException("File payload has been burned")
            }
            val bytes = CryptoBytes.fromBase64(msg.attachmentB64)
            val dir = File(appContext.cacheDir, "ephemeral_files").apply { mkdirs() }
            val outFile = File(dir, "${msg.id.take(8)}_${FileTransferCodec.sanitizeFileName(msg.attachmentName)}")
            outFile.writeBytes(bytes)

            if (msg.isViewOnce && msg.senderId != "me") {
                db.messageDao().clearAttachmentPayload(msg.id, "🔥 View-Once file opened & burned.")
                db.contactDao().findByHash(msg.conversationId)?.let { c ->
                    val peer = PeerIdentity.fromBase64(c.x25519PublicBase64, c.ed25519PublicBase64)
                    node.sendControl(MessageKind.BURN_NOTIFY, peer, msg.id)
                }
            }
            outFile
        }
    }

    suspend fun burnMessage(messageId: String) {
        withContext(Dispatchers.IO) {
            val msg = db.messageDao().findById(messageId)
            db.messageDao().markBurned(messageId)
            if (msg != null && !msg.isGroup) {
                db.contactDao().findByHash(msg.conversationId)?.let { contact ->
                    val peer = PeerIdentity.fromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64)
                    node.sendControl(MessageKind.BURN_NOTIFY, peer, messageId)
                }
            }
            purgeAttachmentCacheForMessage(messageId)
            delay(500)
            db.messageDao().deleteById(messageId)
        }
    }

    suspend fun burnConversationImmediately(conversationId: String, isGroup: Boolean) {
        withContext(Dispatchers.IO) {
            val items = db.messageDao().findByConversation(conversationId)
            if (!isGroup) {
                db.contactDao().findByHash(conversationId)?.let { contact ->
                    val peer = PeerIdentity.fromBase64(contact.x25519PublicBase64, contact.ed25519PublicBase64)
                    for (m in items) {
                        node.sendControl(MessageKind.BURN_NOTIFY, peer, m.id)
                    }
                    db.contactDao().updatePreview(conversationId, "🔥 Chat burned", System.currentTimeMillis())
                }
            } else {
                db.groupDao().updatePreview(conversationId, "🔥 Group burned", System.currentTimeMillis())
            }
            for (m in items) {
                purgeAttachmentCacheForMessage(m.id)
            }
            db.messageDao().deleteByConversation(conversationId)
        }
    }

    suspend fun wipeAllMessages() {
        withContext(Dispatchers.IO) {
            purgeAllAttachmentCache()
            db.messageDao().wipeAll()
        }
    }

    private fun purgeAttachmentCacheForMessage(messageId: String) {
        val prefix = messageId.take(8)
        File(appContext.cacheDir, "ephemeral_files").listFiles()?.forEach { f ->
            if (f.name.startsWith(prefix)) f.delete()
        }
    }

    private fun purgeAllAttachmentCache() {
        File(appContext.cacheDir, "ephemeral_files").deleteRecursively()
    }

    suspend fun notifyScreenshotDetected(activeConversationId: String?, isGroup: Boolean) {
        _screenshotAlert.value = true
        scope.launch {
            if (activeConversationId != null) {
                val now = System.currentTimeMillis()
                val alert = MessageEntity(
                    id = UUID.randomUUID().toString(),
                    conversationId = activeConversationId,
                    isGroup = isGroup,
                    senderId = "system",
                    senderAlias = "Security",
                    text = "⚠️ SCREENSHOT DETECTED. Conversation privacy may be compromised.",
                    timestampMs = now,
                    expiryDurationMs = 30_000L,
                    expiresAtMs = now + 30_000L,
                    status = "READ"
                )
                db.messageDao().upsert(alert)
                if (!isGroup) {
                    db.contactDao().findByHash(activeConversationId)?.let { c ->
                        val peer = PeerIdentity.fromBase64(c.x25519PublicBase64, c.ed25519PublicBase64)
                        node.sendControl(
                            MessageKind.SCREENSHOT_ALERT, peer, alert.id, "",
                            "Peer captured a screenshot"
                        )
                    }
                }
            }
            delay(3500)
            _screenshotAlert.value = false
        }
    }

    fun switchTransport(mode: TransportMode) {
        preferences.updatePrivacy { it.copy(transportMode = mode) }
        scope.launch {
            runCatching { node.switchTransport(engineFor(mode)) }
            refreshDiagnostics()
        }
    }

    fun updateRelayUrl(url: String) {
        val cleaned = url.trim()
        preferences.updatePrivacy { it.copy(relayUrl = cleaned) }
        relayTransport.setBaseUrl(cleaned)
        scope.launch {
            val healthy = relayTransport.checkHealth()
            _diagnostics.value = _diagnostics.value.copy(lastRelayHealthy = healthy)
        }
    }

    fun updateBackupRelayUrl(url: String) {
        val cleaned = url.trim()
        preferences.updatePrivacy { it.copy(backupRelayUrl = cleaned) }
    }

    fun toggleLocalRelay(enable: Boolean, port: Int = 8787) {
        scope.launch {
            if (enable) {
                if (localRelay == null || localRelay?.isRunning != true) {
                    val srv = LocalBlindDropRelay()
                    val bound = runCatching { srv.start(port) }.getOrDefault(-1)
                    if (bound > 0) {
                        localRelay = srv
                        val localUrl = "http://127.0.0.1:$bound"
                        relayTransport.setBaseUrl(localUrl)
                        preferences.updatePrivacy { it.copy(relayUrl = localUrl) }
                    }
                }
            } else {
                localRelay?.close()
                localRelay = null
            }
            refreshDiagnostics()
        }
    }

    fun registerDirectLanPeer(recipientHash: String, host: String, port: Int) {
        lanTransport.registerManualPeer(recipientHash, host, port)
    }

    suspend fun testRelayHealth(): Boolean = withContext(Dispatchers.IO) {
        val ok = relayTransport.checkHealth()
        _diagnostics.value = _diagnostics.value.copy(lastRelayHealthy = ok)
        ok
    }

    suspend fun syncNow() = withContext(Dispatchers.IO) {
        val events = runCatching { node.syncOnce(autoSendDeliveryAck = true) }.getOrDefault(emptyList())
        for (ev in events) {
            when (ev) {
                is TwoWayMessengerNode.NodeEvent.DirectMessageReceived -> {
                    val decoded = RichMessageCodec.decode(ev.text)
                    ensureContactExists(ev.sender, ev.senderAlias, ev.senderHandle, decoded.text, ev.timestampMs)
                    val entity = MessageEntity(
                        id = ev.messageId,
                        conversationId = ev.sender.recipientHash,
                        isGroup = false,
                        senderId = ev.sender.recipientHash,
                        senderAlias = ev.senderAlias.ifEmpty { ev.sender.fingerprint },
                        text = decoded.text,
                        timestampMs = ev.timestampMs,
                        expiryDurationMs = ev.burnDurationMs,
                        expiresAtMs = System.currentTimeMillis() + ev.burnDurationMs,
                        status = "READ",
                        replyToId = decoded.replyToId,
                        replyToAlias = decoded.replyToAlias,
                        replyToSnippet = decoded.replyToSnippet,
                        isSilent = decoded.isSilent
                    )
                    db.messageDao().upsert(entity)
                    db.contactDao().updatePreview(ev.sender.recipientHash, decoded.text, ev.timestampMs)
                }
                is TwoWayMessengerNode.NodeEvent.GroupMessageReceived -> {
                    val decoded = RichMessageCodec.decode(ev.text)
                    ensureContactExists(ev.sender, ev.senderAlias, "@peer", "", ev.timestampMs)
                    val existingGroup = db.groupDao().findById(ev.groupId)
                    if (existingGroup == null) {
                        db.groupDao().upsert(
                            GroupEntity(
                                id = ev.groupId,
                                name = ev.groupName.ifEmpty { "Secure Group" },
                                initials = ev.groupName.take(2).uppercase().ifEmpty { "SG" },
                                ownerId = ev.sender.recipientHash,
                                memberHashesCsv = ev.sender.recipientHash,
                                adminBurnLimitMs = ev.adminBurnLimitMs,
                                lastMessage = decoded.text,
                                lastMessageTime = ev.timestampMs
                            )
                        )
                    }
                    val clampedBurn = GroupPolicyValidator.clampToLimit(
                        existingGroup?.adminBurnLimitMs ?: ev.adminBurnLimitMs,
                        ev.burnDurationMs
                    )
                    db.messageDao().upsert(
                        MessageEntity(
                            id = ev.messageId,
                            conversationId = ev.groupId,
                            isGroup = true,
                            senderId = ev.sender.recipientHash,
                            senderAlias = ev.senderAlias.ifEmpty { ev.sender.fingerprint },
                            text = decoded.text,
                            timestampMs = ev.timestampMs,
                            expiryDurationMs = clampedBurn,
                            expiresAtMs = System.currentTimeMillis() + clampedBurn,
                            status = "READ",
                            replyToId = decoded.replyToId,
                            replyToAlias = decoded.replyToAlias,
                            replyToSnippet = decoded.replyToSnippet,
                            isSilent = decoded.isSilent
                        )
                    )
                    db.groupDao().updatePreview(ev.groupId, decoded.text, ev.timestampMs)
                }
                is TwoWayMessengerNode.NodeEvent.DeliveryAckReceived -> {
                    db.messageDao().updateStatus(ev.targetMessageId, "DELIVERED")
                }
                is TwoWayMessengerNode.NodeEvent.ReadAckReceived -> {
                    db.messageDao().updateStatus(ev.targetMessageId, "READ")
                }
                is TwoWayMessengerNode.NodeEvent.BurnNoticeReceived -> {
                    db.messageDao().markBurned(ev.targetMessageId)
                    delay(1000)
                    db.messageDao().deleteById(ev.targetMessageId)
                }
                is TwoWayMessengerNode.NodeEvent.ReactionReceived -> {
                    val target = db.messageDao().findById(ev.targetMessageId)
                    if (target != null && ev.emoji.isNotBlank()) {
                        db.messageDao().updateReactions(ev.targetMessageId, toggleReactionCsv(target.reactionsCsv, ev.emoji))
                    }
                }
                is TwoWayMessengerNode.NodeEvent.PresencePingReceived -> {
                    ensureContactExists(ev.from, "Peer ${ev.from.fingerprint.take(4)}", "@peer", "", ev.timestampMs)
                    db.contactDao().updateLastPong(ev.from.recipientHash, System.currentTimeMillis(), 1L)
                }
                is TwoWayMessengerNode.NodeEvent.PresencePongReceived -> {
                    pendingPongs[ev.pingId] = ev.rttMs
                    db.contactDao().updateLastPong(ev.from.recipientHash, ev.timestampMs, ev.rttMs)
                }
                is TwoWayMessengerNode.NodeEvent.FileOfferReceived -> {
                    runCatching { FileTransferCodec.decode(ev.encodedFileBody) }.onSuccess { payload ->
                        val preview = if (payload.isViewOnce) "📎 View-Once: ${payload.fileName}" else "📎 ${payload.fileName}"
                        ensureContactExists(ev.sender, ev.senderAlias, ev.senderHandle, preview, ev.timestampMs)
                        db.messageDao().upsert(
                            MessageEntity(
                                id = ev.messageId,
                                conversationId = ev.sender.recipientHash,
                                isGroup = false,
                                senderId = ev.sender.recipientHash,
                                senderAlias = ev.senderAlias.ifEmpty { ev.sender.fingerprint },
                                text = preview,
                                timestampMs = ev.timestampMs,
                                expiryDurationMs = ev.burnDurationMs,
                                expiresAtMs = System.currentTimeMillis() + ev.burnDurationMs,
                                status = "READ",
                                attachmentName = payload.fileName,
                                attachmentMime = payload.mimeType,
                                attachmentSize = payload.sizeBytes,
                                attachmentSha256 = payload.sha256Hex,
                                attachmentB64 = CryptoBytes.toBase64(payload.bytes),
                                isViewOnce = payload.isViewOnce
                            )
                        )
                        db.contactDao().updatePreview(ev.sender.recipientHash, preview, ev.timestampMs)
                    }
                }
                is TwoWayMessengerNode.NodeEvent.ScreenshotAlertReceived -> {
                    val convId = ev.groupId.ifEmpty { ev.from.recipientHash }
                    val now = System.currentTimeMillis()
                    db.messageDao().upsert(
                        MessageEntity(
                            id = UUID.randomUUID().toString(),
                            conversationId = convId,
                            isGroup = ev.groupId.isNotEmpty(),
                            senderId = "system",
                            senderAlias = "Security",
                            text = "⚠️ Peer screenshot alert: ${ev.detail}",
                            timestampMs = now,
                            expiryDurationMs = 30_000L,
                            expiresAtMs = now + 30_000L,
                            status = "READ"
                        )
                    )
                }
            }
        }
        _diagnostics.value = _diagnostics.value.copy(lastSyncTimeMs = System.currentTimeMillis())
        refreshDiagnostics()
    }

    fun exportEncryptedIdentityBackup(passphrase: String): String {
        val chars = passphrase.toCharArray()
        return try {
            CryptoBytes.toBase64(keyVault.exportEncryptedBackup(identity, chars))
        } finally {
            CryptoBytes.zeroize(chars)
        }
    }

    fun importEncryptedIdentityBackup(base64Blob: String, passphrase: String) {
        val chars = passphrase.toCharArray()
        try {
            val restored = keyVault.importEncryptedBackup(CryptoBytes.fromBase64(base64Blob), chars)
            identity = restored
            // Rebind transport listener to new identity hash
            node.activeTransport().start(restored.recipientHash)
        } finally {
            CryptoBytes.zeroize(chars)
        }
    }

    suspend fun reapExpiredNow(): Int = withContext(Dispatchers.IO) {
        val count = db.messageDao().deleteExpired(System.currentTimeMillis())
        if (count > 0) purgeAllAttachmentCache()
        count
    }

    private suspend fun ensureContactExists(
        peer: PeerIdentity,
        alias: String,
        handle: String,
        preview: String,
        ts: Long
    ) {
        if (db.contactDao().findByHash(peer.recipientHash) == null) {
            db.contactDao().upsert(
                ContactEntity(
                    recipientHash = peer.recipientHash,
                    name = alias.ifEmpty { "Peer ${peer.fingerprint.take(4)}" },
                    handle = handle.ifEmpty { "@peer" },
                    x25519PublicBase64 = peer.x25519PublicBase64,
                    ed25519PublicBase64 = peer.ed25519PublicBase64,
                    fingerprint = peer.fingerprint,
                    verified = false,
                    status = "online",
                    lastMessage = preview,
                    lastMessageTime = ts
                )
            )
        }
    }

    private fun registerEndpointHintIfLan(contact: ContactEntity) {
        val hint = contact.endpointHint.trim()
        if (hint.startsWith("lan://") || (!hint.startsWith("http") && hint.contains(":"))) {
            val clean = hint.removePrefix("lan://")
            val parts = clean.split(":")
            val port = parts.getOrNull(1)?.toIntOrNull()
            if (parts.size == 2 && port != null) {
                lanTransport.registerManualPeer(contact.recipientHash, parts[0], port)
            }
        }
    }

    private fun engineFor(mode: TransportMode): TransportEngine = when (mode) {
        TransportMode.INTERNET_RELAY -> relayTransport
        TransportMode.LAN_P2P -> lanTransport
        TransportMode.BLE_MESH -> bleTransport
        TransportMode.AUDIO_MODEM -> audioTransport
    }

    private fun startBackgroundLoops() {
        loopJob = scope.launch {
            while (isActive) {
                syncNow()
                delay(if (preferences.pro.value.isProActive) 1_200L else 2_800L)
            }
        }
        burnJob = scope.launch {
            while (isActive) {
                reapExpiredNow()
                delay(1_000L)
            }
        }
    }

    private fun refreshDiagnostics() {
        val mode = preferences.privacy.value.transportMode
        val engine = node.activeTransport()
        val statusText = when {
            mode == TransportMode.BLE_MESH -> bleTransport.lastStatusDetail
            engine.isRunning -> "${mode.displayName} Active"
            else -> "${mode.displayName} Standby"
        }
        _diagnostics.value = _diagnostics.value.copy(
            activeMode = mode,
            statusText = statusText,
            localRelayRunning = localRelay?.isRunning == true,
            localRelayPort = localRelay?.port?.takeIf { it > 0 } ?: 8787,
            lanListeningPort = lanTransport.listeningPort,
            deviceLanIp = detectLocalIpv4()
        )
    }

    private fun detectLocalIpv4(): String {
        return runCatching {
            val interfaces = NetworkInterface.getNetworkInterfaces() ?: return "127.0.0.1"
            for (iface in interfaces) {
                if (iface.isLoopback || !iface.isUp) continue
                for (addr in iface.inetAddresses) {
                    if (addr is Inet4Address && !addr.isLoopbackAddress) {
                        return addr.hostAddress ?: "127.0.0.1"
                    }
                }
            }
            "127.0.0.1"
        }.getOrDefault("127.0.0.1")
    }

    private fun formatDuration(ms: Long): String {
        if (ms < 60_000L) return "${ms / 1000L}s"
        if (ms < 3_600_000L) return "${ms / 60_000L}m"
        if (ms < 86_400_000L) return "${ms / 3_600_000L}h"
        return "${ms / 86_400_000L}d"
    }
}
