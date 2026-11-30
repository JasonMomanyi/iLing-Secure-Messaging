package com.iling.messenger.data.db

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "contacts")
data class ContactEntity(
    @PrimaryKey val recipientHash: String,
    val name: String,
    val handle: String,
    val x25519PublicBase64: String,
    val ed25519PublicBase64: String,
    val fingerprint: String,
    val verified: Boolean = false,
    val status: String = "online",
    val lastMessage: String = "",
    val lastMessageTime: Long = 0L,
    val endpointHint: String = "",
    val isSecretVault: Boolean = false,
    val lastPongAtMs: Long = 0L,
    val lastPongRttMs: Long = 0L
) {
    val initials: String
        get() = name.trim().split(Regex("\\s+"))
            .filter { it.isNotEmpty() }
            .take(2)
            .joinToString("") { it.first().uppercaseChar().toString() }
            .ifEmpty { "OP" }
}

@Entity(tableName = "groups")
data class GroupEntity(
    @PrimaryKey val id: String,
    val name: String,
    val initials: String,
    val ownerId: String,
    val memberHashesCsv: String,
    val adminBurnLimitMs: Long,
    val colorKey: String = "purple",
    val lastMessage: String = "",
    val lastMessageTime: Long = 0L
) {
    fun memberHashes(): List<String> =
        memberHashesCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() }
}

@Entity(tableName = "messages")
data class MessageEntity(
    @PrimaryKey val id: String,
    val conversationId: String,
    val isGroup: Boolean,
    val senderId: String, // "me", "system", or sender recipientHash
    val senderAlias: String,
    val text: String,
    val timestampMs: Long,
    val expiryDurationMs: Long,
    val expiresAtMs: Long,
    val status: String, // QUEUED, SENT, DELIVERED, READ, EXPIRED
    val isBurned: Boolean = false,
    val replyToId: String = "",
    val replyToAlias: String = "",
    val replyToSnippet: String = "",
    val isSilent: Boolean = false,
    val reactionsCsv: String = "",
    val attachmentName: String = "",
    val attachmentMime: String = "",
    val attachmentSize: Long = 0L,
    val attachmentSha256: String = "",
    val attachmentB64: String = "",
    val isViewOnce: Boolean = false
)
