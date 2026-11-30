package com.iling.messenger.data.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface ContactDao {
    @Query("SELECT * FROM contacts ORDER BY lastMessageTime DESC, name ASC")
    fun observeAll(): Flow<List<ContactEntity>>

    @Query("SELECT * FROM contacts")
    suspend fun getAll(): List<ContactEntity>

    @Query("SELECT * FROM contacts WHERE recipientHash = :hash LIMIT 1")
    suspend fun findByHash(hash: String): ContactEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(contact: ContactEntity)

    @Query("UPDATE contacts SET verified = :verified WHERE recipientHash = :hash")
    suspend fun setVerified(hash: String, verified: Boolean)

    @Query("UPDATE contacts SET lastMessage = :lastMsg, lastMessageTime = :ts WHERE recipientHash = :hash")
    suspend fun updatePreview(hash: String, lastMsg: String, ts: Long)

    @Query("UPDATE contacts SET isSecretVault = :vault WHERE recipientHash = :hash")
    suspend fun setSecretVault(hash: String, vault: Boolean)

    @Query("UPDATE contacts SET lastPongAtMs = :ts, lastPongRttMs = :rttMs WHERE recipientHash = :hash")
    suspend fun updateLastPong(hash: String, ts: Long, rttMs: Long)
}

@Dao
interface GroupDao {
    @Query("SELECT * FROM groups ORDER BY lastMessageTime DESC, name ASC")
    fun observeAll(): Flow<List<GroupEntity>>

    @Query("SELECT * FROM groups WHERE id = :id LIMIT 1")
    suspend fun findById(id: String): GroupEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(group: GroupEntity)

    @Query("UPDATE groups SET lastMessage = :lastMsg, lastMessageTime = :ts WHERE id = :id")
    suspend fun updatePreview(id: String, lastMsg: String, ts: Long)
}

@Dao
interface MessageDao {
    @Query("SELECT * FROM messages WHERE conversationId = :conversationId ORDER BY timestampMs ASC")
    fun observeConversation(conversationId: String): Flow<List<MessageEntity>>

    @Query("SELECT * FROM messages ORDER BY timestampMs ASC")
    fun observeAll(): Flow<List<MessageEntity>>

    @Query("SELECT * FROM messages WHERE id = :id LIMIT 1")
    suspend fun findById(id: String): MessageEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(message: MessageEntity)

    @Query("UPDATE messages SET status = :status WHERE id = :id")
    suspend fun updateStatus(id: String, status: String)

    @Query("UPDATE messages SET reactionsCsv = :reactionsCsv WHERE id = :id")
    suspend fun updateReactions(id: String, reactionsCsv: String)

    @Query("UPDATE messages SET isBurned = 1, text = 'This message has been burned.' WHERE id = :id")
    suspend fun markBurned(id: String)

    @Query("DELETE FROM messages WHERE id = :id")
    suspend fun deleteById(id: String)

    @Query("SELECT * FROM messages WHERE conversationId = :conversationId")
    suspend fun findByConversation(conversationId: String): List<MessageEntity>

    @Query("DELETE FROM messages WHERE conversationId = :conversationId")
    suspend fun deleteByConversation(conversationId: String)

    @Query("UPDATE messages SET attachmentB64 = '', text = :burnedText, isBurned = 1 WHERE id = :id")
    suspend fun clearAttachmentPayload(id: String, burnedText: String)

    @Query("DELETE FROM messages WHERE expiresAtMs <= :nowMs")
    suspend fun deleteExpired(nowMs: Long): Int

    @Query("DELETE FROM messages")
    suspend fun wipeAll()
}
