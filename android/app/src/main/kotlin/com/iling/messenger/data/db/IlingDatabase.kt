package com.iling.messenger.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.iling.messenger.security.KeyVaultManager
import net.zetetic.database.sqlcipher.SupportOpenHelperFactory

@Database(
    entities = [ContactEntity::class, GroupEntity::class, MessageEntity::class],
    version = 3,
    exportSchema = false
)
abstract class IlingDatabase : RoomDatabase() {
    abstract fun contactDao(): ContactDao
    abstract fun groupDao(): GroupDao
    abstract fun messageDao(): MessageDao

    companion object {
        @Volatile
        private var instance: IlingDatabase? = null

        fun getInstance(context: Context, keyVault: KeyVaultManager): IlingDatabase {
            return instance ?: synchronized(this) {
                instance ?: buildDatabase(context.applicationContext, keyVault).also {
                    instance = it
                }
            }
        }

        private fun buildDatabase(context: Context, keyVault: KeyVaultManager): IlingDatabase {
            System.loadLibrary("sqlcipher")
            val passphrase = keyVault.getOrCreateDatabasePassphrase()
            val factory = SupportOpenHelperFactory(passphrase)
            return Room.databaseBuilder(context, IlingDatabase::class.java, "iling_vault_v2.db")
                .openHelperFactory(factory)
                .fallbackToDestructiveMigration(true)
                .build()
        }
    }
}
