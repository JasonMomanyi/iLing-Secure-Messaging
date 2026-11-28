package com.iling.messenger.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.iling.messenger.IlingApplication
import com.iling.messenger.data.AccentPreset
import com.iling.messenger.data.DecorationPreset
import com.iling.messenger.data.FontStyle
import com.iling.messenger.data.PrivacyNetworkState
import com.iling.messenger.data.PaymentMethodOption
import com.iling.messenger.data.PaymentOrderInfo
import com.iling.messenger.data.ProEntitlementState
import com.iling.messenger.data.ProPlan
import com.iling.messenger.data.ThemeState
import com.iling.messenger.data.TransportDiagnostics
import com.iling.messenger.data.UserProfileState
import com.iling.messenger.data.WallpaperPreset
import com.iling.messenger.data.db.ContactEntity
import com.iling.messenger.data.db.GroupEntity
import com.iling.messenger.data.db.MessageEntity
import com.iling.transport.TransportMode
import kotlinx.coroutines.ExperimentalCoroutinesApi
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

    private val _showProDialog = MutableStateFlow(false)
    val showProDialog: StateFlow<Boolean> = _showProDialog.asStateFlow()

    private val _darajaLive = MutableStateFlow(false)
    val darajaLive: StateFlow<Boolean> = _darajaLive.asStateFlow()

    private val _currentPaymentOrder = MutableStateFlow<PaymentOrderInfo?>(null)
    val currentPaymentOrder: StateFlow<PaymentOrderInfo?> = _currentPaymentOrder.asStateFlow()

    private val _paymentBusy = MutableStateFlow(false)
    val paymentBusy: StateFlow<Boolean> = _paymentBusy.asStateFlow()

    private val _paymentStatusMessage = MutableStateFlow<String?>(null)
    val paymentStatusMessage: StateFlow<String?> = _paymentStatusMessage.asStateFlow()

    val contacts: StateFlow<List<ContactEntity>> = repo.observeContacts()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val groups: StateFlow<List<GroupEntity>> = repo.observeGroups()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private val _selectedContactHash = MutableStateFlow<String?>(null)
    private val _selectedGroupId = MutableStateFlow<String?>(null)
    private val _activePane = MutableStateFlow(ActivePane.LIST)
    val activePane: StateFlow<ActivePane> = _activePane.asStateFlow()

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
    fun safetyNumberFor(contact: ContactEntity): String = repo.computeSafetyNumber(contact)

    fun selectContact(hash: String) {
        _selectedGroupId.value = null
        _selectedContactHash.value = hash
        _activePane.value = ActivePane.CHAT
    }

    fun selectGroup(groupId: String) {
        _selectedContactHash.value = null
        _selectedGroupId.value = groupId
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
        viewModelScope.launch {
            when (conv) {
                is ActiveConversation.Direct -> {
                    repo.sendDirectMessage(conv.contact.recipientHash, clean, burnDurationMs)
                }
                is ActiveConversation.Group -> {
                    val ok = repo.sendGroupMessage(conv.group.id, clean, burnDurationMs)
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
                _darajaLive.value = repo.billing.refreshFromServer(repo.myRecipientHash())
            }
        }
    }

    fun createPaymentOrder(plan: ProPlan, method: PaymentMethodOption, amountKes: Int, phone: String) {
        viewModelScope.launch {
            _paymentBusy.value = true
            _paymentStatusMessage.value = null
            repo.billing.createOrder(repo.myRecipientHash(), plan, method, amountKes, phone)
                .onSuccess { order ->
                    _currentPaymentOrder.value = order
                    _paymentStatusMessage.value = order.instruction
                }
                .onFailure { err ->
                    _paymentStatusMessage.value = err.message ?: "Payment order failed"
                }
            _paymentBusy.value = false
        }
    }

    fun confirmPaymentReference(order: PaymentOrderInfo, rawProof: String) {
        viewModelScope.launch {
            _paymentBusy.value = true
            repo.billing.confirmReference(repo.myRecipientHash(), order, rawProof)
                .onSuccess { ent ->
                    _currentPaymentOrder.value = order.copy(status = "confirmed")
                    _paymentStatusMessage.value = "Verified! ${ent.planLabel} unlocked (${ent.passToken})."
                    showToast("${ent.planLabel} unlocked!")
                }
                .onFailure { err ->
                    _paymentStatusMessage.value = err.message ?: "Verification failed"
                }
            _paymentBusy.value = false
        }
    }

    fun activateSandboxPass(plan: ProPlan) {
        viewModelScope.launch {
            _paymentBusy.value = true
            val ent = repo.billing.activateSandboxPass(repo.myRecipientHash(), plan)
            _paymentBusy.value = false
            _paymentStatusMessage.value = "QA Sandbox ${ent.planLabel} enabled (${ent.passToken})."
            showToast("QA Sandbox Pro activated")
        }
    }

    fun resetProPass() {
        repo.billing.clearPro()
        _currentPaymentOrder.value = null
        _paymentStatusMessage.value = "Reverted to Free Core tier."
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
