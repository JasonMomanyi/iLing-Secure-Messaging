package com.iling.messenger.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.iling.messenger.IlingApplication
import com.iling.messenger.data.AccentPreset
import com.iling.messenger.data.DecorationPreset
import com.iling.messenger.data.FeatureCatalog
import com.iling.messenger.data.FeatureId
import com.iling.messenger.data.FontStyle
import com.iling.messenger.data.PremiumBillingManager
import com.iling.messenger.data.PrivacyNetworkState
import com.iling.messenger.data.ProEntitlementState
import com.iling.messenger.data.ProPlan
import com.iling.messenger.data.StkGatewayStatus
import com.iling.messenger.data.StkSessionInfo
import com.iling.messenger.data.ThemeState
import com.iling.messenger.data.TransportDiagnostics
import com.iling.messenger.data.UserProfileState
import com.iling.messenger.data.WallpaperPreset
import com.iling.messenger.data.db.ContactEntity
import com.iling.messenger.data.db.GroupEntity
import com.iling.messenger.data.db.MessageEntity
import com.iling.messenger.privacy.TorProxyUiState
import com.iling.transport.ProxyConfigSpec
import com.iling.transport.TransportMode
import java.io.File
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

enum class ActivePane {
    LIST, CHAT, SETTINGS
}

sealed interface ActiveConversation {
    data class Direct(val contact: ContactEntity) : ActiveConversation
    data class Group(val group: GroupEntity) : ActiveConversation
}

class IlingViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as IlingApplication
    private val repo = app.repository
    private val prefs = app.preferences

    val profile: StateFlow<UserProfileState> = prefs.profile
    val theme: StateFlow<ThemeState> = prefs.theme
    val privacy: StateFlow<PrivacyNetworkState> = prefs.privacy
    val proState: StateFlow<ProEntitlementState> = prefs.pro
    val diagnostics: StateFlow<TransportDiagnostics> = repo.diagnostics
    val screenshotAlert: StateFlow<Boolean> = repo.screenshotAlert
    val torProxyState: StateFlow<TorProxyUiState> = repo.torProxy.state

    private val _showProDialog = MutableStateFlow(false)
    val showProDialog: StateFlow<Boolean> = _showProDialog.asStateFlow()

    private val _gatewayStatus = MutableStateFlow(StkGatewayStatus())
    val gatewayStatus: StateFlow<StkGatewayStatus> = _gatewayStatus.asStateFlow()

    private val _stkSession = MutableStateFlow(StkSessionInfo())
    val stkSession: StateFlow<StkSessionInfo> = _stkSession.asStateFlow()

    private val _paymentBusy = MutableStateFlow(false)
    val paymentBusy: StateFlow<Boolean> = _paymentBusy.asStateFlow()

    private val _supportFeedback = MutableStateFlow<String?>(null)
    val supportFeedback: StateFlow<String?> = _supportFeedback.asStateFlow()

    private var stkPollJob: Job? = null

    val contacts: StateFlow<List<ContactEntity>> = repo.observeContacts()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val groups: StateFlow<List<GroupEntity>> = repo.observeGroups()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private val _selectedContactHash = MutableStateFlow<String?>(null)
    private val _selectedGroupId = MutableStateFlow<String?>(null)
    private val _activePane = MutableStateFlow(ActivePane.LIST)
    val activePane: StateFlow<ActivePane> = _activePane.asStateFlow()

    private val _activeFolder = MutableStateFlow("all")
    val activeFolder: StateFlow<String> = _activeFolder.asStateFlow()

    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    private val _vaultUnlocked = MutableStateFlow(prefs.privacy.value.vaultPinHash.isBlank())
    val vaultUnlocked: StateFlow<Boolean> = _vaultUnlocked.asStateFlow()

    private val _decoyLockActive = MutableStateFlow(false)
    val decoyLockActive: StateFlow<Boolean> = _decoyLockActive.asStateFlow()

    private val _replyTarget = MutableStateFlow<MessageEntity?>(null)
    val replyTarget: StateFlow<MessageEntity?> = _replyTarget.asStateFlow()

    private val _silentSend = MutableStateFlow(false)
    val silentSend: StateFlow<Boolean> = _silentSend.asStateFlow()

    private val _showGuide = MutableStateFlow(!prefs.privacy.value.guideDismissed)
    val showGuide: StateFlow<Boolean> = _showGuide.asStateFlow()

    private val _showAddContact = MutableStateFlow(false)
    val showAddContact: StateFlow<Boolean> = _showAddContact.asStateFlow()

    private val _pendingPairingUri = MutableStateFlow<String?>(null)
    val pendingPairingUri: StateFlow<String?> = _pendingPairingUri.asStateFlow()

    private val _showCreateGroup = MutableStateFlow(false)
    val showCreateGroup: StateFlow<Boolean> = _showCreateGroup.asStateFlow()

    private val _showTransportSheet = MutableStateFlow(false)
    val showTransportSheet: StateFlow<Boolean> = _showTransportSheet.asStateFlow()

    private val _verifyingContact = MutableStateFlow<ContactEntity?>(null)
    val verifyingContact: StateFlow<ContactEntity?> = _verifyingContact.asStateFlow()

    private val _showTorProxySheet = MutableStateFlow(false)
    val showTorProxySheet: StateFlow<Boolean> = _showTorProxySheet.asStateFlow()

    private val _browserUrl = MutableStateFlow<String?>(null)
    val browserUrl: StateFlow<String?> = _browserUrl.asStateFlow()

    private val _peerPingStatus = MutableStateFlow<String?>(null)
    val peerPingStatus: StateFlow<String?> = _peerPingStatus.asStateFlow()

    private val _peerResponding = MutableStateFlow<Boolean?>(null)
    val peerResponding: StateFlow<Boolean?> = _peerResponding.asStateFlow()

    private val _protocolMismatchMessage = MutableStateFlow<String?>(null)
    val protocolMismatchMessage: StateFlow<String?> = _protocolMismatchMessage.asStateFlow()

    private val _toastMessage = MutableStateFlow<String?>(null)
    val toastMessage: StateFlow<String?> = _toastMessage.asStateFlow()

    val currentTimeMs: StateFlow<Long> = flow {
        while (true) {
            emit(System.currentTimeMillis())
            delay(1_000L)
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), System.currentTimeMillis())

    val activeConversation: StateFlow<ActiveConversation?> = combine(
        _selectedContactHash,
        _selectedGroupId,
        contacts,
        groups
    ) { cHash, gId, contactList, groupList ->
        when {
            gId != null -> groupList.firstOrNull { it.id == gId }?.let { ActiveConversation.Group(it) }
            cHash != null -> contactList.firstOrNull { it.recipientHash == cHash }?.let { ActiveConversation.Direct(it) }
            else -> null
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    @OptIn(ExperimentalCoroutinesApi::class)
    val messages: StateFlow<List<MessageEntity>> = combine(_selectedContactHash, _selectedGroupId) { c, g ->
        g ?: c
    }.flatMapLatest { convId ->
        if (convId == null) flowOf(emptyList()) else repo.observeMessages(convId)
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    fun myFingerprint(): String = repo.myFingerprint()
    fun myRecipientHash(): String = repo.myRecipientHash()
    fun myPairingUri(): String = repo.myPairingUri()
    fun telegramRefCode(): String = PremiumBillingManager.computeTelegramRefCode(repo.myFingerprint())
    fun safetyNumberFor(contact: ContactEntity): String = repo.computeSafetyNumber(contact)

    fun selectFolder(folder: String) {
        _activeFolder.value = folder
    }

    fun setSearchQuery(query: String) {
        _searchQuery.value = query
    }

    fun unlockVaultWithPin(pin: String): Boolean {
        val expected = prefs.privacy.value.vaultPinHash
        val ok = expected.isBlank() || pin.trim() == expected
        if (ok) {
            _vaultUnlocked.value = true
            showToast("Secret Vault unlocked")
        } else {
            showToast("Incorrect Vault PIN")
        }
        return ok
    }

    fun setVaultPin(pin: String) {
        val clean = pin.trim()
        prefs.updatePrivacy { it.copy(vaultPinHash = clean) }
        _vaultUnlocked.value = clean.isBlank()
        showToast(if (clean.isBlank()) "Vault PIN cleared" else "Secret Vault PIN updated")
    }

    fun setDecoyLock(active: Boolean) {
        _decoyLockActive.value = active
    }

    fun setReplyTarget(msg: MessageEntity?) {
        _replyTarget.value = msg
    }

    fun toggleSilentSend() {
        if (!FeatureCatalog.isUnlocked(prefs.pro.value, FeatureId.SILENT_SEND)) {
            setShowProDialog(true)
            return
        }
        _silentSend.value = !_silentSend.value
    }

    fun toggleContactSecretVault(contactHash: String) {
        if (!FeatureCatalog.isUnlocked(prefs.pro.value, FeatureId.SECRET_VAULT_FOLDER)) {
            setShowProDialog(true)
            return
        }
        val current = contacts.value.firstOrNull { it.recipientHash == contactHash }?.isSecretVault ?: false
        viewModelScope.launch {
            repo.setSecretVault(contactHash, !current)
            showToast(if (!current) "Moved to Secret Vault" else "Removed from Vault")
        }
    }

    fun rotateSessionIdentity() {
        if (!FeatureCatalog.isUnlocked(prefs.pro.value, FeatureId.IDENTITY_KEY_ROTATION)) {
            setShowProDialog(true)
            return
        }
        viewModelScope.launch {
            repo.rotateSessionIdentity()
            showToast("Rotated session keys (X25519 + Ed25519)")
        }
    }

    fun openNoteToSelf() {
        viewModelScope.launch {
            val selfContact = repo.ensureSelfNoteContact()
            selectContact(selfContact.recipientHash)
        }
    }

    fun openPrivacyBrowser(initialUrl: String = "https://duckduckgo.com") {
        repo.torProxy.refreshWebViewProxySupport()
        _browserUrl.value = initialUrl
    }

    fun closePrivacyBrowser() {
        _browserUrl.value = null
    }

    fun setShowTorProxySheet(show: Boolean) {
        if (show) {
            repo.torProxy.refreshWebViewProxySupport()
        }
        _showTorProxySheet.value = show
    }

    fun applyProxyConfiguration(mode: ProxyConfigSpec.Mode, host: String, port: Int) {
        if (mode != ProxyConfigSpec.Mode.DIRECT && !FeatureCatalog.isUnlocked(prefs.pro.value, FeatureId.CUSTOM_PROXY_ROUTER)) {
            setShowProDialog(true)
            return
        }
        repo.torProxy.applyProxyConfiguration(mode, host, port)
        showToast("Updated privacy router: ${mode.name}")
    }

    fun startEmbeddedTor() {
        if (!FeatureCatalog.isUnlocked(prefs.pro.value, FeatureId.TOR_ONION_ROUTING)) {
            setShowProDialog(true)
            return
        }
        repo.torProxy.startEmbeddedTor()
        showToast("Bootstrapping built-in Tor daemon...")
    }

    fun stopEmbeddedTor() {
        repo.torProxy.stopEmbeddedTor()
        showToast("Tor daemon stopped")
    }

    fun requestNewTorCircuit() {
        if (!FeatureCatalog.isUnlocked(prefs.pro.value, FeatureId.TOR_CIRCUIT_NEWNYM)) {
            setShowProDialog(true)
            return
        }
        viewModelScope.launch {
            val ok = repo.torProxy.requestNewCircuit()
            showToast(if (ok) "Requested fresh Tor exit circuit" else "Start Tor before renewing circuit")
        }
    }

    fun verifyProxyExitIp() {
        viewModelScope.launch {
            repo.torProxy.verifyProxyAndExitIp()
        }
    }

    fun pingActivePeerAvailability() {
        val conv = activeConversation.value as? ActiveConversation.Direct ?: return
        viewModelScope.launch {
            _peerResponding.value = null
            _peerPingStatus.value = "Confirming peer active & responding..."
            val rtt = repo.verifyPeerResponding(conv.contact.recipientHash)
            if (rtt != null) {
                _peerResponding.value = true
                _peerPingStatus.value = "Peer online & responding (${rtt} ms RTT)"
            } else {
                _peerResponding.value = false
                _peerPingStatus.value = "No PONG response yet — peer offline or sleeping"
            }
        }
    }

    fun resetPeerPingStatus() {
        _peerResponding.value = null
        _peerPingStatus.value = null
    }

    fun sendEncryptedFile(
        fileName: String,
        mimeType: String,
        bytes: ByteArray,
        burnDurationMs: Long,
        viewOnce: Boolean
    ) {
        val conv = activeConversation.value as? ActiveConversation.Direct ?: return
        viewModelScope.launch {
            repo.sendEncryptedFile(
                contactHash = conv.contact.recipientHash,
                fileName = fileName,
                mimeType = mimeType,
                rawBytes = bytes,
                burnDurationMs = burnDurationMs,
                viewOnce = viewOnce
            ).onSuccess {
                showToast(if (viewOnce) "View-once file encrypted & sent" else "Burning file encrypted & sent")
            }.onFailure { err ->
                showToast(err.message ?: "Failed to encrypt file")
            }
        }
    }

    fun exportOrConsumeAttachment(messageId: String, onReady: (File, String) -> Unit) {
        viewModelScope.launch {
            repo.exportOrConsumeAttachment(messageId)
                .onSuccess { file ->
                    val mime = messages.value.firstOrNull { it.id == messageId }?.attachmentMime ?: "application/octet-stream"
                    onReady(file, mime)
                }
                .onFailure { err ->
                    showToast(err.message ?: "Attachment unavailable")
                }
        }
    }

    fun burnConversationImmediately() {
        val conv = activeConversation.value ?: return
        viewModelScope.launch {
            when (conv) {
                is ActiveConversation.Direct -> repo.burnConversationImmediately(conv.contact.recipientHash, false)
                is ActiveConversation.Group -> repo.burnConversationImmediately(conv.group.id, true)
            }
            showToast("Chat & files burned cleanly")
        }
    }

    fun sendReaction(messageId: String, emoji: String) {
        val conv = activeConversation.value ?: return
        val convId = when (conv) {
            is ActiveConversation.Direct -> conv.contact.recipientHash
            is ActiveConversation.Group -> conv.group.id
        }
        val isGroup = conv is ActiveConversation.Group
        viewModelScope.launch {
            repo.sendReaction(convId, isGroup, messageId, emoji)
        }
    }

    fun selectContact(hash: String) {
        _selectedGroupId.value = null
        _selectedContactHash.value = hash
        _replyTarget.value = null
        _peerPingStatus.value = null
        _peerResponding.value = null
        _activePane.value = ActivePane.CHAT
    }

    fun selectGroup(groupId: String) {
        _selectedContactHash.value = null
        _selectedGroupId.value = groupId
        _replyTarget.value = null
        _peerPingStatus.value = null
        _peerResponding.value = null
        _activePane.value = ActivePane.CHAT
    }

    fun openSettings() {
        _activePane.value = ActivePane.SETTINGS
    }

    fun backToList() {
        _activePane.value = ActivePane.LIST
    }

    fun setShowGuide(show: Boolean) {
        _showGuide.value = show
        if (!show) {
            prefs.updatePrivacy { it.copy(guideDismissed = true) }
        }
    }

    fun setShowAddContact(show: Boolean) {
        _showAddContact.value = show
        if (!show) _pendingPairingUri.value = null
    }

    fun handleIncomingPairingUri(uri: String) {
        _pendingPairingUri.value = uri
        _showAddContact.value = true
    }

    fun setShowCreateGroup(show: Boolean) {
        _showCreateGroup.value = show
    }

    fun setShowTransportSheet(show: Boolean) {
        _showTransportSheet.value = show
    }

    fun openVerifyDialog(contact: ContactEntity?) {
        _verifyingContact.value = contact
    }

    fun markContactVerified(hash: String, verified: Boolean = true) {
        viewModelScope.launch {
            repo.verifyContact(hash, verified)
            _verifyingContact.value = null
            showToast(if (verified) "Identity verified" else "Verification cleared")
        }
    }

    fun addContactFromUri(uri: String, customAlias: String?) {
        viewModelScope.launch {
            runCatching {
                repo.addContactFromPairingUri(uri, customAlias)
            }.onSuccess { contact ->
                setShowAddContact(false)
                selectContact(contact.recipientHash)
                showToast("Paired with ${contact.name}")
            }.onFailure { err ->
                showToast("Invalid pairing link: ${err.message}")
            }
        }
    }

    fun addContactManual(name: String, handle: String, x25519: String, ed25519: String, endpoint: String) {
        viewModelScope.launch {
            runCatching {
                repo.addContactManualKeys(name, handle, x25519, ed25519, endpoint)
            }.onSuccess { contact ->
                setShowAddContact(false)
                selectContact(contact.recipientHash)
                showToast("Added ${contact.name}")
            }.onFailure { err ->
                showToast("Invalid keys: ${err.message}")
            }
        }
    }

    fun createGroup(name: String, adminBurnLimitMs: Long, memberHashes: List<String>) {
        viewModelScope.launch {
            val group = repo.createGroup(name, adminBurnLimitMs, memberHashes)
            _showCreateGroup.value = false
            selectGroup(group.id)
        }
    }

    fun sendMessage(text: String, burnDurationMs: Long) {
        val clean = text.trim()
        if (clean.isEmpty()) return
        val conv = activeConversation.value ?: return
        val reply = _replyTarget.value
        val silent = _silentSend.value && prefs.pro.value.isMaxActive
        _replyTarget.value = null
        viewModelScope.launch {
            when (conv) {
                is ActiveConversation.Direct -> {
                    repo.sendDirectMessage(
                        contactHash = conv.contact.recipientHash,
                        text = clean,
                        burnDurationMs = burnDurationMs,
                        replyToId = reply?.id ?: "",
                        replyToAlias = reply?.senderAlias ?: "",
                        replyToSnippet = reply?.text?.take(90) ?: "",
                        silent = silent
                    )
                }
                is ActiveConversation.Group -> {
                    val ok = repo.sendGroupMessage(
                        groupId = conv.group.id,
                        text = clean,
                        burnDurationMs = burnDurationMs,
                        replyToId = reply?.id ?: "",
                        replyToAlias = reply?.senderAlias ?: "",
                        replyToSnippet = reply?.text?.take(90) ?: "",
                        silent = silent
                    )
                    if (!ok) {
                        _protocolMismatchMessage.value =
                            "Protocol Mismatch: Group burn limit is ${formatDuration(conv.group.adminBurnLimitMs)}."
                        delay(4500)
                        _protocolMismatchMessage.value = null
                    }
                }
            }
        }
    }

    fun burnMessage(messageId: String) {
        viewModelScope.launch { repo.burnMessage(messageId) }
    }

    fun wipeAll() {
        viewModelScope.launch {
            repo.wipeAllMessages()
            showToast("All local messages wiped")
        }
    }

    fun onScreenshotDetected() {
        val conv = activeConversation.value
        val convId = when (conv) {
            is ActiveConversation.Direct -> conv.contact.recipientHash
            is ActiveConversation.Group -> conv.group.id
            null -> null
        }
        val isGroup = conv is ActiveConversation.Group
        viewModelScope.launch { repo.notifyScreenshotDetected(convId, isGroup) }
    }

    fun switchTransport(mode: TransportMode) {
        repo.switchTransport(mode)
    }

    fun updateRelayUrl(url: String) {
        repo.updateRelayUrl(url)
        showToast("Relay endpoint updated")
    }

    fun updateBackupRelayUrl(url: String) {
        repo.updateBackupRelayUrl(url)
        showToast("Backup relay updated")
    }

    fun toggleLocalRelay(enable: Boolean) {
        repo.toggleLocalRelay(enable)
    }

    fun registerDirectLanPeer(recipientHash: String, host: String, port: Int) {
        repo.registerDirectLanPeer(recipientHash, host, port)
        showToast("Registered LAN peer $host:$port")
    }

    fun testRelayHealth() {
        viewModelScope.launch {
            val ok = repo.testRelayHealth()
            showToast(if (ok) "Relay online & reachable" else "Relay unreachable at ${privacy.value.relayUrl}")
        }
    }

    fun syncNow() {
        viewModelScope.launch { repo.syncNow() }
    }

    fun updateProfile(name: String, handle: String, status: String, colorHex: Long) {
        repo.updateProfile(name, handle, status, colorHex)
    }

    fun setAccent(accent: AccentPreset) = prefs.updateTheme { it.copy(accent = accent) }
    fun setFont(font: FontStyle) = prefs.updateTheme { it.copy(font = font) }
    fun setWallpaper(wp: WallpaperPreset) = prefs.updateTheme { it.copy(wallpaper = wp) }
    fun setDecoration(dec: DecorationPreset) = prefs.updateTheme { it.copy(decoration = dec) }

    fun setIncognitoKeyboard(enabled: Boolean) = prefs.updatePrivacy { it.copy(incognitoKeyboard = enabled) }
    fun setScreenSecurity(enabled: Boolean) = prefs.updatePrivacy { it.copy(screenSecurity = enabled) }
    fun setBiometricLock(enabled: Boolean) = prefs.updatePrivacy { it.copy(biometricLock = enabled) }
    fun setDefaultBurnMs(ms: Long) = prefs.updatePrivacy { it.copy(defaultBurnMs = ms) }
    fun setBrowserHttpsOnly(enabled: Boolean) = prefs.updatePrivacy { it.copy(httpsOnlyBrowser = enabled) }
    fun setBrowserTrackerBlock(enabled: Boolean) = prefs.updatePrivacy { it.copy(trackerBlockBrowser = enabled) }
    fun setExifScrub(enabled: Boolean) = prefs.updatePrivacy { it.copy(exifScrubEnabled = enabled) }

    fun exportBackup(passphrase: String): Result<String> = runCatching {
        repo.exportEncryptedIdentityBackup(passphrase)
    }

    fun importBackup(blob: String, passphrase: String): Result<Unit> = runCatching {
        repo.importEncryptedIdentityBackup(blob, passphrase)
    }

    fun clearToast() {
        _toastMessage.value = null
    }

    fun setShowProDialog(show: Boolean) {
        _showProDialog.value = show
        if (show) {
            viewModelScope.launch {
                _gatewayStatus.value = repo.billing.fetchGatewayStatus()
            }
        } else {
            stkPollJob?.cancel()
            stkPollJob = null
        }
    }

    fun initiateStkPush(plan: ProPlan, phone: String, sandboxFallback: Boolean) {
        stkPollJob?.cancel()
        viewModelScope.launch {
            _paymentBusy.value = true
            val initial = repo.billing.initiateStkPush(plan, phone, sandboxFallback)
            _stkSession.value = initial
            if (initial.status != "pending" || initial.sessionId.isBlank()) {
                _paymentBusy.value = false
                return@launch
            }
            stkPollJob = launch {
                repeat(35) {
                    delay(1_800L)
                    val polled = repo.billing.pollStkSession(initial.sessionId)
                    _stkSession.value = polled
                    if (polled.status == "confirmed") {
                        _paymentBusy.value = false
                        showToast("${plan.label} unlocked!")
                        return@launch
                    }
                    if (polled.status == "failed") {
                        _paymentBusy.value = false
                        return@launch
                    }
                }
                _paymentBusy.value = false
                _stkSession.value = initial.copy(
                    status = "failed",
                    message = "STK confirmation timed out. Enter M-Pesa PIN promptly or try again."
                )
            }
        }
    }

    fun verifyLicenseKey(rawKey: String) {
        viewModelScope.launch {
            _paymentBusy.value = true
            repo.billing.verifyLicenseKey(rawKey)
                .onSuccess { ent ->
                    _stkSession.value = StkSessionInfo(
                        status = "confirmed",
                        message = "Anonymous license restored (${ent.planLabel}).",
                        tier = ent.tier,
                        licenseKey = ent.licenseKey,
                        sandbox = ent.sandbox
                    )
                    showToast("${ent.planLabel} unlocked!")
                }
                .onFailure { err ->
                    _stkSession.value = StkSessionInfo(
                        status = "failed",
                        message = err.message ?: "License verification failed"
                    )
                }
            _paymentBusy.value = false
        }
    }

    fun submitSupportTicket(subject: String, message: String, channel: String, contactHandle: String) {
        viewModelScope.launch {
            _paymentBusy.value = true
            _supportFeedback.value = null
            repo.billing.submitSupportTicket(subject, message, channel, contactHandle)
                .onSuccess { msg ->
                    _supportFeedback.value = msg
                    showToast("Support ticket logged")
                }
                .onFailure { err ->
                    _supportFeedback.value = err.message ?: "Failed to send support ticket"
                }
            _paymentBusy.value = false
        }
    }

    fun resetProPass() {
        stkPollJob?.cancel()
        repo.billing.clearPro()
        _stkSession.value = StkSessionInfo()
        _supportFeedback.value = null
        showToast("Reverted to Free Core tier")
    }

    fun notifyMessage(msg: String) {
        showToast(msg)
    }

    private fun showToast(msg: String) {
        viewModelScope.launch {
            _toastMessage.value = msg
            delay(3000)
            if (_toastMessage.value == msg) {
                _toastMessage.value = null
            }
        }
    }

    companion object {
        fun formatDuration(ms: Long): String {
            if (ms < 60_000L) return "${ms / 1000L} sec"
            if (ms < 3_600_000L) return "${ms / 60_000L} min"
            if (ms < 86_400_000L) return "${ms / 3_600_000L} hr"
            if (ms < 604_800_000L) return "${ms / 86_400_000L} days"
            return "${ms / 604_800_000L} weeks"
        }
    }
}
