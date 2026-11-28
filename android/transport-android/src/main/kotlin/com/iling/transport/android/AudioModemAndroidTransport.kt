package com.iling.transport.android

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.AudioTrack
import android.media.MediaRecorder
import android.os.Build
import com.iling.crypto.SealedEnvelope
import com.iling.protocol.ProtocolCodec
import com.iling.transport.AudioFskCodec
import com.iling.transport.TransportEngine
import com.iling.transport.TransportMode
import java.util.concurrent.ConcurrentLinkedQueue
import kotlin.concurrent.thread

/**
 * Air-gapped acoustic FSK modem transport driving Android {@link AudioTrack} & {@link AudioRecord}.
 */
@SuppressLint("MissingPermission")
class AudioModemAndroidTransport(
    private val context: Context
) : TransportEngine {

    private val inboundQueue = ConcurrentLinkedQueue<SealedEnvelope>()

    @Volatile
    private var running = false
    @Volatile
    private var localHash = ""
    private var listenerThread: Thread? = null

    override fun getMode(): TransportMode = TransportMode.AUDIO_MODEM

    override fun start(localRecipientHash: String) {
        localHash = localRecipientHash
        if (running) return
        running = true
        if (AndroidTransportCapability.hasAudioRecordPermission(context)) {
            listenerThread = thread(start = true, isDaemon = true, name = "iLing-AudioRx") {
                listenLoop()
            }
        }
    }

    override fun stop() {
        running = false
        listenerThread?.interrupt()
        listenerThread = null
    }

    override fun isRunning(): Boolean = running

    override fun sendEnvelope(envelope: SealedEnvelope): Boolean {
        val frame = ProtocolCodec.encodeMeshFrame(0, envelope)
        if (frame.size > 4096) return false
        val pcm = AudioFskCodec.modulate(frame)
        return playPcm(pcm)
    }

    override fun fetchInbound(recipientHash: String): List<SealedEnvelope> {
        val out = ArrayList<SealedEnvelope>()
        while (true) {
            val env = inboundQueue.poll() ?: break
            if (recipientHash.isEmpty() || recipientHash.equals(env.recipientHash, ignoreCase = true)) {
                out.add(env)
            }
        }
        return out
    }

    override fun deleteFromRelay(envelopeId: String): Boolean = true

    private fun playPcm(samples: ShortArray): Boolean {
        val minBuf = AudioTrack.getMinBufferSize(
            AudioFskCodec.SAMPLE_RATE,
            AudioFormat.CHANNEL_OUT_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        ).coerceAtLeast(samples.size * 2)

        return runCatching {
            val track = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(AudioFskCodec.SAMPLE_RATE)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(minBuf)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build()
            } else {
                @Suppress("DEPRECATION")
                AudioTrack(
                    AudioManager.STREAM_MUSIC,
                    AudioFskCodec.SAMPLE_RATE,
                    AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT,
                    minBuf,
                    AudioTrack.MODE_STATIC
                )
            }
            track.write(samples, 0, samples.size)
            track.play()
            val durationMs = (samples.size * 1000L) / AudioFskCodec.SAMPLE_RATE
            Thread.sleep(durationMs + 50L)
            track.stop()
            track.release()
            true
        }.getOrDefault(false)
    }

    private fun listenLoop() {
        val sampleRate = AudioFskCodec.SAMPLE_RATE
        val windowSamples = sampleRate * 4
        val minBuf = AudioRecord.getMinBufferSize(
            sampleRate,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        ).coerceAtLeast(windowSamples * 2)

        val record = runCatching {
            AudioRecord(
                MediaRecorder.AudioSource.MIC,
                sampleRate,
                AudioFormat.CHANNEL_IN_MONO,
                AudioFormat.ENCODING_PCM_16BIT,
                minBuf
            )
        }.getOrNull() ?: return

        if (record.state != AudioRecord.STATE_INITIALIZED) {
            record.release()
            return
        }

        val buffer = ShortArray(windowSamples)
        record.startRecording()
        try {
            while (running && !Thread.currentThread().isInterrupted) {
                var readTotal = 0
                while (readTotal < windowSamples && running) {
                    val r = record.read(buffer, readTotal, windowSamples - readTotal)
                    if (r <= 0) break
                    readTotal += r
                }
                if (readTotal >= AudioFskCodec.SAMPLES_PER_BIT * 64) {
                    runCatching {
                        val raw = AudioFskCodec.demodulate(buffer)
                        val frame = ProtocolCodec.decodeMeshFrame(raw)
                        if (localHash.isEmpty() || localHash.equals(frame.envelope.recipientHash, ignoreCase = true)) {
                            inboundQueue.add(frame.envelope)
                        }
                    }
                }
            }
        } finally {
            runCatching {
                record.stop()
                record.release()
            }
        }
    }
}
