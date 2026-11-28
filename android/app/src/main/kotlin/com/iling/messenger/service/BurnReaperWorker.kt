package com.iling.messenger.service

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.iling.messenger.IlingApplication

/**
 * Periodic WorkManager task guaranteeing expired ephemeral messages are physically deleted
 * from encrypted SQLCipher storage even if the UI has been closed.
 */
class BurnReaperWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        val app = applicationContext as? IlingApplication ?: return Result.success()
        app.repository.reapExpiredNow()
        return Result.success()
    }
}
