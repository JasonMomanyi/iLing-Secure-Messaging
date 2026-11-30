package com.iling.messenger

import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.iling.messenger.security.ScreenSecurityBridge
import com.iling.messenger.service.MessengerSyncService
import com.iling.messenger.ui.ActiveConversation
import com.iling.messenger.ui.ActivePane
import com.iling.messenger.ui.IlingViewModel
import com.iling.messenger.ui.components.DecorationOverlay
import com.iling.messenger.ui.screens.AddContactDialog
import com.iling.messenger.ui.screens.ChatScreen
import com.iling.messenger.ui.screens.ConversationsScreen
import com.iling.messenger.ui.screens.CreateGroupDialog
import com.iling.messenger.ui.screens.OnboardingGuideDialog
import com.iling.messenger.ui.screens.PrivacyBrowserDialog
import com.iling.messenger.ui.screens.ProWalletDialog
import com.iling.messenger.ui.screens.SettingsScreen
import com.iling.messenger.ui.screens.TorProxySheet
import com.iling.messenger.ui.screens.TransportNetworkDialog
import com.iling.messenger.ui.screens.VerifySafetyNumberDialog
import com.iling.messenger.ui.theme.IlingColors
import com.iling.messenger.ui.theme.IlingTheme
import org.torproject.jni.TorService

class MainActivity : AppCompatActivity() {
    private val viewModel: IlingViewModel by viewModels()
    private val screenSecurityBridge = ScreenSecurityBridge()
    private var unlockedState by mutableStateOf(false)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        startSyncServiceSafely()
        handleDeepLink(intent)

        val needsLock = viewModel.privacy.value.biometricLock
        unlockedState = !needsLock
        if (needsLock) {
            promptBiometricUnlock()
        }

        setContent {
            val theme by viewModel.theme.collectAsStateWithLifecycle()
            val privacy by viewModel.privacy.collectAsStateWithLifecycle()

            LaunchedEffect(privacy.screenSecurity) {
                ScreenSecurityBridge.applyFlagSecure(this@MainActivity, privacy.screenSecurity)
            }

            IlingTheme(themeState = theme) {
                if (!unlockedState) {
                    LockGateScreen(onRetryUnlock = { promptBiometricUnlock() })
                } else {
                    IlingRootScreen(viewModel = viewModel)
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleDeepLink(intent)
    }

    override fun onStart() {
        super.onStart()
        screenSecurityBridge.registerScreenshotMonitor(this) {
            viewModel.onScreenshotDetected()
        }
    }

    override fun onStop() {
        screenSecurityBridge.unregisterScreenshotMonitor(this)
        super.onStop()
    }

    private fun handleDeepLink(intent: Intent?) {
        val uri = intent?.data ?: return
        val data = uri.toString()
        if (data.startsWith("iling://v1/pair")) {
            viewModel.handleIncomingPairingUri(data)
        } else if (uri.host == "iling-secure-v1.pages.dev") {
            val nested = uri.getQueryParameter("pair")
            if (!nested.isNullOrBlank()) {
                viewModel.handleIncomingPairingUri(nested)
            }
        }
    }

    private fun startSyncServiceSafely() {
        runCatching {
            val svcIntent = Intent(this, MessengerSyncService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(this, svcIntent)
            } else {
                startService(svcIntent)
            }
        }
    }

    private fun promptBiometricUnlock() {
        val bm = BiometricManager.from(this)
        val authenticators = BiometricManager.Authenticators.BIOMETRIC_WEAK or
                BiometricManager.Authenticators.DEVICE_CREDENTIAL
        if (bm.canAuthenticate(authenticators) != BiometricManager.BIOMETRIC_SUCCESS) {
            unlockedState = true
            return
        }
        val executor = ContextCompat.getMainExecutor(this)
        val prompt = BiometricPrompt(this, executor, object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                unlockedState = true
            }
        })
        val info = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Unlock iLing")
            .setSubtitle("Authenticate to access encrypted channels")
            .setAllowedAuthenticators(authenticators)
            .build()
        prompt.authenticate(info)
    }
}

@Composable
private fun LockGateScreen(onRetryUnlock: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(IlingColors.DarkSidebar),
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(24.dp)) {
            Image(
                painter = painterResource(R.drawable.iling_brand_dark),
                contentDescription = "iLing Vault",
                contentScale = ContentScale.Fit,
                modifier = Modifier
                    .width(88.dp)
                    .height(88.dp)
                    .clip(RoundedCornerShape(16.dp))
            )
            Spacer(Modifier.height(14.dp))
            Text("iLing Vault Locked", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 22.sp)
            Spacer(Modifier.height(8.dp))
            Text("Biometric or device credential required", color = IlingColors.TextMuted, fontSize = 13.sp)
            Spacer(Modifier.height(18.dp))
            Button(onClick = onRetryUnlock) {
                Text("Unlock Channel")
            }
        }
    }
}

@Composable
private fun IlingRootScreen(viewModel: IlingViewModel) {
    val profile by viewModel.profile.collectAsStateWithLifecycle()
    val proState by viewModel.proState.collectAsStateWithLifecycle()
    val theme by viewModel.theme.collectAsStateWithLifecycle()
    val privacy by viewModel.privacy.collectAsStateWithLifecycle()
    val diagnostics by viewModel.diagnostics.collectAsStateWithLifecycle()
    val contacts by viewModel.contacts.collectAsStateWithLifecycle()
    val groups by viewModel.groups.collectAsStateWithLifecycle()
    val activeConv by viewModel.activeConversation.collectAsStateWithLifecycle()
    val messages by viewModel.messages.collectAsStateWithLifecycle()
    val activePane by viewModel.activePane.collectAsStateWithLifecycle()
    val showGuide by viewModel.showGuide.collectAsStateWithLifecycle()
    val showProDialog by viewModel.showProDialog.collectAsStateWithLifecycle()
    val gatewayStatus by viewModel.gatewayStatus.collectAsStateWithLifecycle()
    val stkSession by viewModel.stkSession.collectAsStateWithLifecycle()
    val paymentBusy by viewModel.paymentBusy.collectAsStateWithLifecycle()
    val supportFeedback by viewModel.supportFeedback.collectAsStateWithLifecycle()
    val activeFolder by viewModel.activeFolder.collectAsStateWithLifecycle()
    val searchQuery by viewModel.searchQuery.collectAsStateWithLifecycle()
    val vaultUnlocked by viewModel.vaultUnlocked.collectAsStateWithLifecycle()
    val decoyLockActive by viewModel.decoyLockActive.collectAsStateWithLifecycle()
    val replyTarget by viewModel.replyTarget.collectAsStateWithLifecycle()
    val silentSend by viewModel.silentSend.collectAsStateWithLifecycle()
    val torProxyState by viewModel.torProxyState.collectAsStateWithLifecycle()
    val showTorProxySheet by viewModel.showTorProxySheet.collectAsStateWithLifecycle()
    val browserUrl by viewModel.browserUrl.collectAsStateWithLifecycle()
    val peerPingStatus by viewModel.peerPingStatus.collectAsStateWithLifecycle()
    val peerResponding by viewModel.peerResponding.collectAsStateWithLifecycle()
    val isTorActive = torProxyState.torStatus == TorService.STATUS_ON && torProxyState.torSocksPort > 0
    val showAddContact by viewModel.showAddContact.collectAsStateWithLifecycle()
    val pendingPairingUri by viewModel.pendingPairingUri.collectAsStateWithLifecycle()
    val showCreateGroup by viewModel.showCreateGroup.collectAsStateWithLifecycle()
    val showTransportSheet by viewModel.showTransportSheet.collectAsStateWithLifecycle()
    val verifyingContact by viewModel.verifyingContact.collectAsStateWithLifecycle()
    val nowMs by viewModel.currentTimeMs.collectAsStateWithLifecycle()
    val screenshotAlert by viewModel.screenshotAlert.collectAsStateWithLifecycle()
    val mismatchMsg by viewModel.protocolMismatchMessage.collectAsStateWithLifecycle()
    val toastMsg by viewModel.toastMessage.collectAsStateWithLifecycle()

    val snackbarHostState = remember { SnackbarHostState() }
    LaunchedEffect(toastMsg) {
        val m = toastMsg
        if (m != null) {
            snackbarHostState.showSnackbar(m)
            viewModel.clearToast()
        }
    }

    val activeContactHash = (activeConv as? ActiveConversation.Direct)?.contact?.recipientHash
    val activeGroupId = (activeConv as? ActiveConversation.Group)?.group?.id

    Scaffold(
        containerColor = IlingColors.DarkBg,
        snackbarHost = { SnackbarHost(snackbarHostState) }
    ) { innerPadding ->
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            val isTwoPane = maxWidth >= 720.dp

            if (isTwoPane) {
                Row(modifier = Modifier.fillMaxSize()) {
                    ConversationsScreen(
                        profile = profile,
                        proState = proState,
                        contacts = contacts,
                        groups = groups,
                        activeContactHash = activeContactHash,
                        activeGroupId = activeGroupId,
                        diagnostics = diagnostics,
                        onSelectContact = viewModel::selectContact,
                        onSelectGroup = viewModel::selectGroup,
                        onOpenNewChat = { viewModel.setShowAddContact(true) },
                        onOpenNewGroup = { viewModel.setShowCreateGroup(true) },
                        onOpenTransport = { viewModel.setShowTransportSheet(true) },
                        onOpenGuide = { viewModel.setShowGuide(true) },
                        onOpenPro = { viewModel.setShowProDialog(true) },
                        onOpenSettings = viewModel::openSettings,
                        searchQuery = searchQuery,
                        activeFolder = activeFolder,
                        vaultUnlocked = vaultUnlocked,
                        pairingUri = viewModel.myPairingUri(),
                        telegramRefCode = viewModel.telegramRefCode(),
                        onSearchQueryChange = viewModel::setSearchQuery,
                        onSelectFolder = viewModel::selectFolder,
                        onUnlockVault = viewModel::unlockVaultWithPin,
                        torActive = isTorActive,
                        onOpenTorProxy = { viewModel.setShowTorProxySheet(true) },
                        onOpenBrowser = { viewModel.openPrivacyBrowser() },
                        onOpenNoteToSelf = viewModel::openNoteToSelf,
                        modifier = Modifier
                            .width(320.dp)
                            .fillMaxHeight()
                    )

                    Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
                        if (activePane == ActivePane.SETTINGS) {
                            SettingsScreen(
                                profile = profile,
                                proState = proState,
                                theme = theme,
                                privacy = privacy,
                                myFingerprint = viewModel.myFingerprint(),
                                myRecipientHash = viewModel.myRecipientHash(),
                                myPairingUri = viewModel.myPairingUri(),
                                telegramRefCode = viewModel.telegramRefCode(),
                                torState = torProxyState,
                                onBack = viewModel::backToList,
                                onOpenPro = { viewModel.setShowProDialog(true) },
                                onUpdateProfile = viewModel::updateProfile,
                                onSelectAccent = viewModel::setAccent,
                                onSelectDecoration = viewModel::setDecoration,
                                onSelectFont = viewModel::setFont,
                                onSelectWallpaper = viewModel::setWallpaper,
                                onToggleIncognito = viewModel::setIncognitoKeyboard,
                                onToggleScreenSecurity = viewModel::setScreenSecurity,
                                onToggleBiometric = viewModel::setBiometricLock,
                                onChangeDefaultBurn = viewModel::setDefaultBurnMs,
                                onUpdateRelayUrl = viewModel::updateRelayUrl,
                                onUpdateBackupRelayUrl = viewModel::updateBackupRelayUrl,
                                onSetVaultPin = viewModel::setVaultPin,
                                onActivateDecoy = { viewModel.setDecoyLock(true) },
                                onRotateIdentity = viewModel::rotateSessionIdentity,
                                onOpenTorProxy = { viewModel.setShowTorProxySheet(true) },
                                onOpenBrowser = { viewModel.openPrivacyBrowser() },
                                onToggleBrowserHttps = viewModel::setBrowserHttpsOnly,
                                onToggleBrowserTrackers = viewModel::setBrowserTrackerBlock,
                                onToggleExifScrub = viewModel::setExifScrub,
                                onExportBackup = viewModel::exportBackup,
                                onImportBackup = viewModel::importBackup
                            )
                        } else {
                            ChatScreen(
                                conversation = activeConv,
                                messages = messages,
                                profile = profile,
                                proState = proState,
                                theme = theme,
                                defaultBurnMs = privacy.defaultBurnMs,
                                incognitoKeyboard = privacy.incognitoKeyboard,
                                nowMs = nowMs,
                                screenshotAlert = screenshotAlert,
                                protocolMismatchMessage = mismatchMsg,
                                showBackButton = false,
                                onBack = viewModel::backToList,
                                onSendMessage = viewModel::sendMessage,
                                onBurnMessage = viewModel::burnMessage,
                                onWipeAll = viewModel::wipeAll,
                                onVerifyContact = { viewModel.openVerifyDialog(it) },
                                onOpenPro = { viewModel.setShowProDialog(true) },
                                replyTarget = replyTarget,
                                silentSend = silentSend,
                                telegramRefCode = viewModel.telegramRefCode(),
                                peerPingStatus = peerPingStatus,
                                peerResponding = peerResponding,
                                onSetReplyTarget = viewModel::setReplyTarget,
                                onToggleSilentSend = viewModel::toggleSilentSend,
                                onSendReaction = viewModel::sendReaction,
                                onToggleSecretVault = viewModel::toggleContactSecretVault,
                                onActivateDecoyLock = { viewModel.setDecoyLock(true) },
                                onPingPeer = viewModel::pingActivePeerAvailability,
                                onResetPeerPing = viewModel::resetPeerPingStatus,
                                onSendFile = viewModel::sendEncryptedFile,
                                onConsumeAttachment = viewModel::exportOrConsumeAttachment,
                                onBurnConversation = viewModel::burnConversationImmediately,
                                onOpenBrowserUrl = viewModel::openPrivacyBrowser
                            )
                        }
                    }
                }
            } else {
                when (activePane) {
                    ActivePane.LIST -> ConversationsScreen(
                        profile = profile,
                        proState = proState,
                        contacts = contacts,
                        groups = groups,
                        activeContactHash = activeContactHash,
                        activeGroupId = activeGroupId,
                        diagnostics = diagnostics,
                        onSelectContact = viewModel::selectContact,
                        onSelectGroup = viewModel::selectGroup,
                        onOpenNewChat = { viewModel.setShowAddContact(true) },
                        onOpenNewGroup = { viewModel.setShowCreateGroup(true) },
                        onOpenTransport = { viewModel.setShowTransportSheet(true) },
                        onOpenGuide = { viewModel.setShowGuide(true) },
                        onOpenPro = { viewModel.setShowProDialog(true) },
                        onOpenSettings = viewModel::openSettings,
                        searchQuery = searchQuery,
                        activeFolder = activeFolder,
                        vaultUnlocked = vaultUnlocked,
                        pairingUri = viewModel.myPairingUri(),
                        telegramRefCode = viewModel.telegramRefCode(),
                        onSearchQueryChange = viewModel::setSearchQuery,
                        onSelectFolder = viewModel::selectFolder,
                        onUnlockVault = viewModel::unlockVaultWithPin,
                        torActive = isTorActive,
                        onOpenTorProxy = { viewModel.setShowTorProxySheet(true) },
                        onOpenBrowser = { viewModel.openPrivacyBrowser() },
                        onOpenNoteToSelf = viewModel::openNoteToSelf
                    )
                    ActivePane.CHAT -> ChatScreen(
                        conversation = activeConv,
                        messages = messages,
                        profile = profile,
                        proState = proState,
                        theme = theme,
                        defaultBurnMs = privacy.defaultBurnMs,
                        incognitoKeyboard = privacy.incognitoKeyboard,
                        nowMs = nowMs,
                        screenshotAlert = screenshotAlert,
                        protocolMismatchMessage = mismatchMsg,
                        showBackButton = true,
                        onBack = viewModel::backToList,
                        onSendMessage = viewModel::sendMessage,
                        onBurnMessage = viewModel::burnMessage,
                        onWipeAll = viewModel::wipeAll,
                        onVerifyContact = { viewModel.openVerifyDialog(it) },
                        onOpenPro = { viewModel.setShowProDialog(true) },
                        replyTarget = replyTarget,
                        silentSend = silentSend,
                        telegramRefCode = viewModel.telegramRefCode(),
                        peerPingStatus = peerPingStatus,
                        peerResponding = peerResponding,
                        onSetReplyTarget = viewModel::setReplyTarget,
                        onToggleSilentSend = viewModel::toggleSilentSend,
                        onSendReaction = viewModel::sendReaction,
                        onToggleSecretVault = viewModel::toggleContactSecretVault,
                        onActivateDecoyLock = { viewModel.setDecoyLock(true) },
                        onPingPeer = viewModel::pingActivePeerAvailability,
                        onResetPeerPing = viewModel::resetPeerPingStatus,
                        onSendFile = viewModel::sendEncryptedFile,
                        onConsumeAttachment = viewModel::exportOrConsumeAttachment,
                        onBurnConversation = viewModel::burnConversationImmediately,
                        onOpenBrowserUrl = viewModel::openPrivacyBrowser
                    )
                    ActivePane.SETTINGS -> SettingsScreen(
                        profile = profile,
                        proState = proState,
                        theme = theme,
                        privacy = privacy,
                        myFingerprint = viewModel.myFingerprint(),
                        myRecipientHash = viewModel.myRecipientHash(),
                        myPairingUri = viewModel.myPairingUri(),
                        telegramRefCode = viewModel.telegramRefCode(),
                        torState = torProxyState,
                        onBack = viewModel::backToList,
                        onOpenPro = { viewModel.setShowProDialog(true) },
                        onUpdateProfile = viewModel::updateProfile,
                        onSelectAccent = viewModel::setAccent,
                        onSelectDecoration = viewModel::setDecoration,
                        onSelectFont = viewModel::setFont,
                        onSelectWallpaper = viewModel::setWallpaper,
                        onToggleIncognito = viewModel::setIncognitoKeyboard,
                        onToggleScreenSecurity = viewModel::setScreenSecurity,
                        onToggleBiometric = viewModel::setBiometricLock,
                        onChangeDefaultBurn = viewModel::setDefaultBurnMs,
                        onUpdateRelayUrl = viewModel::updateRelayUrl,
                        onUpdateBackupRelayUrl = viewModel::updateBackupRelayUrl,
                        onSetVaultPin = viewModel::setVaultPin,
                        onActivateDecoy = { viewModel.setDecoyLock(true) },
                        onRotateIdentity = viewModel::rotateSessionIdentity,
                        onOpenTorProxy = { viewModel.setShowTorProxySheet(true) },
                        onOpenBrowser = { viewModel.openPrivacyBrowser() },
                        onToggleBrowserHttps = viewModel::setBrowserHttpsOnly,
                        onToggleBrowserTrackers = viewModel::setBrowserTrackerBlock,
                        onToggleExifScrub = viewModel::setExifScrub,
                        onExportBackup = viewModel::exportBackup,
                        onImportBackup = viewModel::importBackup
                    )
                }
            }

            // UI Decoration Overlay
            DecorationOverlay(
                preset = theme.decoration,
                accentColor = MaterialTheme.colorScheme.primary
            )

            // One-Tap Decoy Scratchpad Cover Screen
            if (decoyLockActive) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Color(0xFF0B0F17))
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(18.dp))
                            .background(Color(0xFF131A26))
                            .padding(22.dp)
                    ) {
                        Text("FOCUS SCRATCHPAD", color = Color.Gray, fontFamily = FontFamily.Monospace, fontSize = 11.sp)
                        Spacer(Modifier.height(8.dp))
                        Text("25:00", color = Color.White, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold, fontSize = 36.sp)
                        Spacer(Modifier.height(10.dp))
                        Text(
                            "• Review Q4 distributed sync checklist\n• Verify local storage quotas",
                            color = Color.LightGray,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 12.sp
                        )
                        Spacer(Modifier.height(16.dp))
                        Button(onClick = { viewModel.setDecoyLock(false) }, modifier = Modifier.fillMaxWidth()) {
                            Text("Resume Workspace")
                        }
                    }
                }
            }
        }
    }

    if (showAddContact) {
        AddContactDialog(
            initialPairingUri = pendingPairingUri,
            myPairingUri = viewModel.myPairingUri(),
            myFingerprint = viewModel.myFingerprint(),
            onDismiss = { viewModel.setShowAddContact(false) },
            onAddFromUri = viewModel::addContactFromUri,
            onAddManualKeys = viewModel::addContactManual
        )
    }

    if (showCreateGroup) {
        CreateGroupDialog(
            contacts = contacts,
            onDismiss = { viewModel.setShowCreateGroup(false) },
            onCreate = viewModel::createGroup
        )
    }

    if (showTransportSheet) {
        TransportNetworkDialog(
            diagnostics = diagnostics,
            currentRelayUrl = privacy.relayUrl,
            contacts = contacts,
            onSelectTransport = viewModel::switchTransport,
            onUpdateRelayUrl = viewModel::updateRelayUrl,
            onToggleLocalRelay = viewModel::toggleLocalRelay,
            onTestRelay = viewModel::testRelayHealth,
            onRegisterManualLanPeer = viewModel::registerDirectLanPeer,
            onDismiss = { viewModel.setShowTransportSheet(false) }
        )
    }

    verifyingContact?.let { contact ->
        VerifySafetyNumberDialog(
            contact = contact,
            safetyNumber = viewModel.safetyNumberFor(contact),
            onVerify = { verified -> viewModel.markContactVerified(contact.recipientHash, verified) },
            onDismiss = { viewModel.openVerifyDialog(null) }
        )
    }

    if (showGuide) {
        OnboardingGuideDialog(onClose = { viewModel.setShowGuide(false) })
    }

    if (showProDialog) {
        ProWalletDialog(
            proState = proState,
            gatewayStatus = gatewayStatus,
            stkSession = stkSession,
            busy = paymentBusy,
            supportFeedback = supportFeedback,
            pairingUri = viewModel.myPairingUri(),
            telegramRefCode = viewModel.telegramRefCode(),
            onInitiateStk = viewModel::initiateStkPush,
            onVerifyLicenseKey = viewModel::verifyLicenseKey,
            onSubmitSupport = viewModel::submitSupportTicket,
            onResetPro = viewModel::resetProPass,
            onShowMessage = viewModel::notifyMessage,
            onDismiss = { viewModel.setShowProDialog(false) }
        )
    }

    if (showTorProxySheet) {
        TorProxySheet(
            state = torProxyState,
            isProUnlocked = proState.isProActive,
            isMaxUnlocked = proState.isMaxActive,
            onSelectMode = viewModel::applyProxyConfiguration,
            onStartTor = viewModel::startEmbeddedTor,
            onStopTor = viewModel::stopEmbeddedTor,
            onNewTorCircuit = viewModel::requestNewTorCircuit,
            onVerifyRoute = viewModel::verifyProxyExitIp,
            onOpenBrowser = { url -> viewModel.openPrivacyBrowser(url) },
            onOpenPro = { viewModel.setShowProDialog(true) },
            onDismiss = { viewModel.setShowTorProxySheet(false) }
        )
    }

    browserUrl?.let { targetUrl ->
        PrivacyBrowserDialog(
            initialUrl = targetUrl,
            torState = torProxyState,
            httpsOnly = privacy.httpsOnlyBrowser,
            trackerBlock = privacy.trackerBlockBrowser,
            isProUnlocked = proState.isProActive,
            onStartTor = viewModel::startEmbeddedTor,
            onOpenProxySheet = { viewModel.setShowTorProxySheet(true) },
            onOpenPro = { viewModel.setShowProDialog(true) },
            onDismiss = viewModel::closePrivacyBrowser
        )
    }
}
