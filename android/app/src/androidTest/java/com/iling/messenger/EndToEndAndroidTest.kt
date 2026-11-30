package com.iling.messenger

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.webkit.WebViewFeature
import com.iling.crypto.IdentityKeyPair
import com.iling.messenger.data.FeatureCatalog
import com.iling.messenger.data.FeatureId
import com.iling.messenger.data.ProEntitlementState
import com.iling.messenger.privacy.PrivacyFilterEngine
import com.iling.protocol.FileTransferCodec
import com.iling.protocol.PairingUriCodec
import com.iling.transport.BlindDropRelayTransport
import com.iling.transport.LocalBlindDropRelay
import com.iling.transport.ProxyConfigSpec
import com.iling.transport.TwoWayMessengerNode
import java.io.ByteArrayOutputStream
import java.nio.charset.StandardCharsets
import java.util.concurrent.CopyOnWriteArrayList
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.torproject.jni.TorService

@RunWith(AndroidJUnit4::class)
class EndToEndAndroidTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun androidKeyVaultAndSqlCipherTwoWayCommunicationWorks() = runBlocking {
        val app = ApplicationProvider.getApplicationContext<IlingApplication>()
        val keyVault = app.keyVault
        val repo = app.repository

        // Ensure KeyVault generates & persists identical identity across reloads
        val id1 = keyVault.getOrCreateIdentity()
        val id2 = keyVault.getOrCreateIdentity()
        assertEquals(id1.recipientHash, id2.recipientHash)

        LocalBlindDropRelay().use { relay ->
            val port = relay.start(0)
            val url = "http://127.0.0.1:$port"
            repo.updateRelayUrl(url)

            val bobIdentity = IdentityKeyPair.generate()
            val bobNode = TwoWayMessengerNode(
                bobIdentity,
                "Bob Android Peer",
                "@bob",
                BlindDropRelayTransport(url)
            )
            bobNode.start()

            // Pair Bob into Alice's SQLCipher encrypted database via Pairing URI
            val bobUri = PairingUriCodec.encode("Bob Android Peer", "@bob", bobIdentity.toPeerIdentity(), url)
            val bobContact = repo.addContactFromPairingUri(bobUri)

            // Alice sends E2EE message through Android repo -> Relay
            repo.sendDirectMessage(bobContact.recipientHash, "Android-to-Peer E2EE Check", 60_000L)

            // Bob polls relay -> unseals & verifies signature + sends DELIVERY_ACK
            val bobEvents = bobNode.syncOnce(autoSendDeliveryAck = true)
            assertEquals(1, bobEvents.size)
            val received = bobEvents[0] as TwoWayMessengerNode.NodeEvent.DirectMessageReceived
            assertEquals("Android-to-Peer E2EE Check", received.text)

            // Bob sends reply back to Alice
            assertTrue(bobNode.sendDirectText(repo.identity.toPeerIdentity(), "Reply from Bob verified!", 60_000L))

            // Alice syncs -> receives DELIVERY_ACK and Bob's reply in SQLCipher DB
            var foundDelivered = false
            var foundReply = false
            repeat(10) {
                repo.syncNow()
                val convMessages = repo.observeMessages(bobContact.recipientHash).first()
                foundDelivered = convMessages.any { it.senderId == "me" && it.status == "DELIVERED" }
                foundReply = convMessages.any {
                    it.senderId == bobContact.recipientHash && it.text == "Reply from Bob verified!"
                }
                if (foundDelivered && foundReply) return@repeat
                delay(200)
            }
            assertTrue("Expected outgoing message DELIVERED via Bob ACK", foundDelivered)
            assertTrue("Expected Bob reply decrypted and saved in SQLCipher DB", foundReply)

            bobNode.stop()
        }
    }

    @Test
    fun guideDismissesAndAddContactQrOpens() {
        composeRule.waitForIdle()
        if (composeRule.onAllNodesWithTag("btn_close_guide").fetchSemanticsNodes().isNotEmpty()) {
            composeRule.onNodeWithTag("btn_close_guide").performClick()
            composeRule.waitForIdle()
        }
        composeRule.onNodeWithTag("btn_new_chat").assertIsDisplayed()
        composeRule.onNodeWithTag("btn_new_group").assertIsDisplayed()

        // Open New Connection dialog and inspect My Code QR tab
        composeRule.onNodeWithTag("btn_new_chat").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithText("NEW CONNECTION").assertIsDisplayed()
        composeRule.onNodeWithText("MY CODE").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithText("YOUR DEVICE FINGERPRINT").assertIsDisplayed()
    }

    @Test
    fun featureSeparationBitmapExifScrubAndTorProxyServiceWorkOnDevice() = runBlocking {
        val app = ApplicationProvider.getApplicationContext<IlingApplication>()
        val torProxy = app.repository.torProxy

        // Verify Base vs Pro vs Max feature gates on device
        val freeState = ProEntitlementState()
        val proState = ProEntitlementState(active = true, tier = "pro", expiresAtMs = System.currentTimeMillis() + 60_000L)
        val maxState = ProEntitlementState(active = true, tier = "max", expiresAtMs = System.currentTimeMillis() + 60_000L)

        assertTrue(FeatureCatalog.isUnlocked(freeState, FeatureId.LIVE_PING_PONG))
        assertTrue(FeatureCatalog.isUnlocked(freeState, FeatureId.FIRE_BURN_SWEEP))
        assertFalse(FeatureCatalog.isUnlocked(freeState, FeatureId.TOR_ONION_ROUTING))
        assertTrue(FeatureCatalog.isUnlocked(proState, FeatureId.TOR_ONION_ROUTING))
        assertFalse(FeatureCatalog.isUnlocked(proState, FeatureId.SECRET_VAULT_FOLDER))
        assertTrue(FeatureCatalog.isUnlocked(maxState, FeatureId.TOR_CIRCUIT_NEWNYM))
        assertEquals(FileTransferCodec.MAX_BYTES_FREE, FeatureCatalog.maxFileBytes(freeState))
        assertEquals(FileTransferCodec.MAX_BYTES_PRO, FeatureCatalog.maxFileBytes(proState))
        assertEquals(FileTransferCodec.MAX_BYTES_MAX, FeatureCatalog.maxFileBytes(maxState))

        // Verify Android Bitmap-backed EXIF scrubber & privacy URL normalization
        val srcBitmap = Bitmap.createBitmap(16, 16, Bitmap.Config.ARGB_8888)
        val rawOut = ByteArrayOutputStream()
        srcBitmap.compress(Bitmap.CompressFormat.JPEG, 95, rawOut)
        srcBitmap.recycle()

        val (scrubbedBytes, scrubbedMime) = PrivacyFilterEngine.scrubImageExifBytes(
            rawOut.toByteArray(),
            "image/jpeg"
        )
        assertEquals("image/jpeg", scrubbedMime)
        assertNotNull(BitmapFactory.decodeByteArray(scrubbedBytes, 0, scrubbedBytes.size))
        assertTrue(PrivacyFilterEngine.isOnionUrl("http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion"))
        assertTrue(PrivacyFilterEngine.isTrackerDomain("https://connect.facebook.net/fbevents.js"))
        assertEquals(
            "https://example.com/item?id=9",
            PrivacyFilterEngine.normalizeBrowserUrl("http://example.com/item?utm_source=x&fbclid=y&id=9", httpsOnly = true, torActive = false)
        )

        // Verify WebView PROXY_OVERRIDE detection and embedded TorService lifecycle
        InstrumentationRegistry.getInstrumentation().runOnMainSync {
            torProxy.refreshWebViewProxySupport()
        }
        assertEquals(
            WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE),
            torProxy.state.value.webViewProxySupported
        )
        try {
            torProxy.startEmbeddedTor()
            delay(1500)
            val torState = torProxy.state.value
            assertEquals(ProxyConfigSpec.Mode.EMBEDDED_TOR, torState.mode)
            assertTrue(
                "Expected embedded Tor STARTING or ON, got ${torState.torStatus} (${torState.statusDetail})",
                torState.torStatus == TorService.STATUS_STARTING || torState.torStatus == TorService.STATUS_ON
            )
        } finally {
            torProxy.stopEmbeddedTor()
        }
        val stopDeadline = System.currentTimeMillis() + 3_000L
        while (System.currentTimeMillis() < stopDeadline && torProxy.state.value.torStatus == TorService.STATUS_STOPPING) {
            delay(150)
        }
        assertEquals(ProxyConfigSpec.Mode.DIRECT, torProxy.state.value.mode)
        assertTrue(
            "Expected Tor OFF or STOPPING, got ${torProxy.state.value.torStatus}",
            torProxy.state.value.torStatus == TorService.STATUS_OFF ||
                torProxy.state.value.torStatus == TorService.STATUS_STOPPING
        )
    }

    @Test
    fun presencePingPongFileTransferNoteToSelfAndFireBurnWorkOnDevice() = runBlocking {
        val app = ApplicationProvider.getApplicationContext<IlingApplication>()
        val repo = app.repository
        repo.torProxy.applyProxyConfiguration(ProxyConfigSpec.Mode.DIRECT, "127.0.0.1", 9050)

        val selfContact = repo.ensureSelfNoteContact()
        assertEquals(repo.myRecipientHash(), selfContact.recipientHash)
        assertEquals("Note to Self", selfContact.name)

        LocalBlindDropRelay().use { relay ->
            val port = relay.start(0)
            val url = "http://127.0.0.1:$port"
            repo.updateRelayUrl(url)

            val bobIdentity = IdentityKeyPair.generate()
            val bobNode = TwoWayMessengerNode(
                bobIdentity,
                "Bob File Peer",
                "@bobfile",
                BlindDropRelayTransport(url)
            )
            bobNode.start()

            val bobEvents = CopyOnWriteArrayList<TwoWayMessengerNode.NodeEvent>()
            val poller = launch {
                while (isActive) {
                    runCatching { bobEvents.addAll(bobNode.syncOnce(true)) }
                    delay(120)
                }
            }

            try {
                val bobUri = PairingUriCodec.encode("Bob File Peer", "@bobfile", bobIdentity.toPeerIdentity(), url)
                val bobContact = repo.addContactFromPairingUri(bobUri)

                val pingRtt = repo.verifyPeerResponding(bobContact.recipientHash, 8_000L)
                assertNotNull("Expected peer presence pong RTT", pingRtt)
                assertTrue(pingRtt!! >= 0L)

                val fileContent = "Top-secret phone validation attachment".toByteArray(StandardCharsets.UTF_8)
                val sendRes = repo.sendEncryptedFile(
                    bobContact.recipientHash,
                    "phone-check.txt",
                    "text/plain",
                    fileContent,
                    60_000L,
                    false
                )
                assertTrue("Expected encrypted file send success", sendRes.isSuccess)

                var receivedFile: TwoWayMessengerNode.NodeEvent.FileOfferReceived? = null
                repeat(25) {
                    receivedFile = bobEvents.filterIsInstance<TwoWayMessengerNode.NodeEvent.FileOfferReceived>().firstOrNull()
                    if (receivedFile != null) return@repeat
                    delay(200)
                }
                assertNotNull("Expected Bob to receive FILE_OFFER payload", receivedFile)
                val decoded = FileTransferCodec.decode(receivedFile!!.encodedFileBody)
                assertEquals("phone-check.txt", decoded.fileName)
                assertEquals("Top-secret phone validation attachment", String(decoded.bytes, StandardCharsets.UTF_8))

                // Fire burn must wipe local messages immediately and propagate BURN_NOTIFY
                repo.burnConversationImmediately(bobContact.recipientHash, isGroup = false)
                val remaining = repo.observeMessages(bobContact.recipientHash).first()
                assertTrue("Expected Fire Burn to wipe local thread messages", remaining.isEmpty())

                var receivedBurn: TwoWayMessengerNode.NodeEvent.BurnNoticeReceived? = null
                repeat(20) {
                    receivedBurn = bobEvents.filterIsInstance<TwoWayMessengerNode.NodeEvent.BurnNoticeReceived>().firstOrNull()
                    if (receivedBurn != null) return@repeat
                    delay(200)
                }
                assertNotNull("Expected Fire Burn to transmit BURN_NOTIFY to peer", receivedBurn)
            } finally {
                poller.cancel()
                bobNode.stop()
            }
        }
    }
}
