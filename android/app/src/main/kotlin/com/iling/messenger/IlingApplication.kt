package com.iling.messenger

import android.app.Application
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.iling.messenger.data.MessengerRepository
import com.iling.messenger.data.PreferencesRepository
import com.iling.messenger.security.KeyVaultManager
import com.iling.messenger.service.BurnReaperWorker
import java.util.* 
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

class IlingApplication : Application() {
    lateinit var keyVault: KeyVaultManager
        private set
    lateinit var preferences: PreferencesRepository
        private set
    lateinit var repository: MessengerRepository
        private set

    override fun onCreate() {
        super.onCreate()
        keyVault = KeyVaultManager(this)
        preferences = PreferencesRepository(this)
        repository = MessengerRepository(this, keyVault, preferences)

        val burnWork = PeriodicWorkRequestBuilder<BurnReaperWorker>(15, TimeUnit.MINUTES).build()
        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "iling_burn_reaper",
            ExistingPeriodicWorkPolicy.KEEP,
            burnWork
        )
    }
}
