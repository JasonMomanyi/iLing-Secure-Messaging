package com.iling.messenger

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.iling.crypto.IdentityKeyPair
import com.iling.protocol.PairingUriCodec
import com.iling.transport.BlindDropRelayTransport
import com.iling.transport.LocalBlindDropRelay
import com.iling.transport.TwoWayMessengerNode
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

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
}
