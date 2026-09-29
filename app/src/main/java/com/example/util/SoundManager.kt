package com.example.util

import android.content.Context
import android.content.SharedPreferences
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.sin

object SoundManager {
  private val scope = CoroutineScope(Dispatchers.Default + SupervisorJob())
  private var prefs: SharedPreferences? = null

  var masterVolume: Float = 0.8f
  var musicVolume: Float = 0.7f
  var sfxVolume: Float = 0.9f
  var isMuted: Boolean = false
  var isMusicMuted: Boolean = false
  var isSfxMuted: Boolean = false

  private var currentZoneTrack: String? = null
  private var musicAudioTrack: AudioTrack? = null
  private var isMusicPlaying = false

  // Asynchronous thread-safe Sound Effects Cache
  private val sfxCache = ConcurrentHashMap<SoundEffect, ByteArray>()

  fun init(context: Context) {
    val p = context.getSharedPreferences("game_game_prefs", Context.MODE_PRIVATE)
    prefs = p
    masterVolume = p.getFloat("setting_master_volume", 80f) / 100f
    musicVolume = p.getFloat("setting_music_volume", 70f) / 100f
    sfxVolume = p.getFloat("setting_sfx_volume", 90f) / 100f
    isMuted = p.getBoolean("setting_is_muted", false)
    isMusicMuted = p.getBoolean("setting_is_music_muted", false)
    isSfxMuted = p.getBoolean("setting_is_sfx_muted", false)

    // Preload common sound effects asynchronously on Dispatchers.Default
    preloadCommonEffects()
  }

  fun updateSettings(master: Float, music: Float, sfx: Float, muted: Boolean, musicMuted: Boolean = false, sfxMuted: Boolean = false) {
    masterVolume = master.coerceIn(0f, 1f)
    musicVolume = music.coerceIn(0f, 1f)
    sfxVolume = sfx.coerceIn(0f, 1f)
    isMuted = muted
    isMusicMuted = musicMuted
    isSfxMuted = sfxMuted

    prefs?.edit()?.apply {
      putFloat("setting_master_volume", masterVolume * 100f)
      putFloat("setting_music_volume", musicVolume * 100f)
      putFloat("setting_sfx_volume", sfxVolume * 100f)
      putBoolean("setting_is_muted", isMuted)
      putBoolean("setting_is_music_muted", isMusicMuted)
      putBoolean("setting_is_sfx_muted", isSfxMuted)
      apply()
    }

    // Automatically stop/resume track on dynamic setting toggle
    if (isMuted || isMusicMuted || musicVolume <= 0f) {
      stopMusic()
    } else if (isMusicPlaying == false && currentZoneTrack != null) {
      startZoneMusic(currentZoneTrack!!)
    }
  }

  enum class SoundEffect {
    CLICK, ITEM_PICKUP, DROP, CHOP, TREE_FALL, MINE, FISH, FISH_CATCH, FIRE_CRACKLE,
    COOK, SMELT, ANVIL_HIT, COMBAT_SWING, HIT_DAMAGE, HIT_MISS, LEVEL_UP,
    QUEST_COMPLETE, BUY_SELL, BANK_OPEN, PRAYER_ON_OFF,
    POTION_DRINK, BOSS_PHASE_CHANGE, DEATH,
    RAT_ATTACK, RAT_DEATH, EQUIP_ITEM, BONES_BURY, ALTAR_PRAY
  }

  /**
   * Pre-generates common SFX buffers asynchronously to ensure 0ms latency and 
   * zero GC allocation stutter when sounds trigger in the game.
   */
  private fun preloadCommonEffects() {
    scope.launch {
      SoundEffect.values().forEach { effect ->
        getOrGenerateSfx(effect)
      }
    }
  }

  /**
   * Thread-safe asynchronous SFX buffer lookup or generator.
   */
  private fun getOrGenerateSfx(effect: SoundEffect): ByteArray {
    return sfxCache.getOrPut(effect) {
      val sampleRate = 22050
      when (effect) {
        SoundEffect.CLICK -> generateTone(sampleRate, 800f, 0.04f, 1.0f)
        SoundEffect.ITEM_PICKUP -> generateArpeggio(sampleRate, floatArrayOf(523f, 659f, 784f), 0.05f, 1.0f)
        SoundEffect.DROP -> generateSweep(sampleRate, 400f, 200f, 0.08f, 1.0f)
        SoundEffect.CHOP -> generateWoodChop(sampleRate, 0.12f, 1.0f)
        SoundEffect.TREE_FALL -> generateTreeFall(sampleRate, 0.38f, 1.0f)
        SoundEffect.MINE -> generateMetalClang(sampleRate, 1350f, 0.12f, 1.0f)
        SoundEffect.FISH -> generateFishingCast(sampleRate, 0.18f, 1.0f)
        SoundEffect.FISH_CATCH -> generateFishCatch(sampleRate, 0.24f, 1.0f)
        SoundEffect.FIRE_CRACKLE -> generateCrackle(sampleRate, 0.2f, 1.0f)
        SoundEffect.COOK -> generateTone(sampleRate, 350f, 0.12f, 1.0f)
        SoundEffect.SMELT -> generateFurnaceSmelt(sampleRate, 0.28f, 1.0f)
        SoundEffect.ANVIL_HIT -> generateAnvilHit(sampleRate, 0.22f, 1.0f)
        SoundEffect.COMBAT_SWING -> generateCombatSwing(sampleRate, 0.11f, 0.9f)
        SoundEffect.HIT_DAMAGE -> generateHitDamage(sampleRate, 0.1f, 1.0f)
        SoundEffect.HIT_MISS -> generateSweep(sampleRate, 600f, 280f, 0.07f, 0.5f)
        SoundEffect.LEVEL_UP -> generateFanfare(sampleRate, 1.0f)
        SoundEffect.QUEST_COMPLETE -> generateFanfare(sampleRate, 1.2f)
        SoundEffect.BUY_SELL -> generateArpeggio(sampleRate, floatArrayOf(587f, 880f), 0.06f, 1.0f)
        SoundEffect.BANK_OPEN -> generateSweep(sampleRate, 200f, 450f, 0.12f, 1.0f)
        SoundEffect.PRAYER_ON_OFF -> generateTone(sampleRate, 987f, 0.08f, 1.0f)
        SoundEffect.POTION_DRINK -> generateGurgle(sampleRate, 0.15f, 1.0f)
        SoundEffect.BOSS_PHASE_CHANGE -> generateRumble(sampleRate, 0.3f, 1.0f)
        SoundEffect.DEATH -> generateSweep(sampleRate, 400f, 80f, 0.4f, 1.0f)
        SoundEffect.RAT_ATTACK -> generateRatAttack(sampleRate, 0.14f, 0.85f)
        SoundEffect.RAT_DEATH -> generateRatDeath(sampleRate, 0.28f, 0.95f)
        SoundEffect.EQUIP_ITEM -> generateEquipItem(sampleRate, 0.09f, 0.9f)
        SoundEffect.BONES_BURY -> generateBuryBones(sampleRate, 0.22f, 1.0f)
        SoundEffect.ALTAR_PRAY -> generateAltarPray(sampleRate, 0.35f, 1.0f)
      }
    }
  }

  fun playSound(effect: SoundEffect) {
    if (isMuted || isSfxMuted || masterVolume <= 0f || sfxVolume <= 0f) return
    val volume = masterVolume * sfxVolume

    scope.launch {
      try {
        val sampleRate = 22050
        val pcm = getOrGenerateSfx(effect) // Ultra fast asynchronous cache lookup
        playPcmBuffer(sampleRate, pcm, volume)
      } catch (e: Exception) {
        // Fallback or ignore audio errors gracefully
      }
    }
  }

  fun onZoneChanged(zoneName: String) {
    if (currentZoneTrack == zoneName) return
    currentZoneTrack = zoneName
    if (isMuted || isMusicMuted || musicVolume <= 0f || masterVolume <= 0f) {
      stopMusic()
      return
    }
    startZoneMusic(zoneName)
  }

  fun pauseMusic() {
    isMusicPlaying = false
    musicAudioTrack?.pause()
  }

  fun resumeMusic() {
    if (!isMuted && !isMusicMuted && musicVolume > 0f && masterVolume > 0f && currentZoneTrack != null) {
      startZoneMusic(currentZoneTrack!!)
    }
  }

  fun stopMusic() {
    isMusicPlaying = false
    try {
      musicAudioTrack?.stop()
      musicAudioTrack?.release()
    } catch (_: Exception) {}
    musicAudioTrack = null
  }

  private fun startZoneMusic(zoneName: String) {
    stopMusic()
    if (isMuted || isMusicMuted || musicVolume <= 0f || masterVolume <= 0f) return

    isMusicPlaying = true
    scope.launch {
      val sampleRate = 22050
      val baseFreqs = when (zoneName.lowercase()) {
        "starter_isle", "lumbridge" -> floatArrayOf(261.63f, 329.63f, 392.00f, 523.25f)
        "grimjaw_lair", "boss" -> floatArrayOf(130.81f, 138.59f, 164.81f, 196.00f)
        "outlands", "wilderness" -> floatArrayOf(146.83f, 174.61f, 220.00f, 293.66f)
        else -> floatArrayOf(293.66f, 369.99f, 440.00f, 587.33f) // Brindle / Main
      }

      var noteIndex = 0
      val trackVol = masterVolume * musicVolume * 0.25f

      val minBufferSize = AudioTrack.getMinBufferSize(
        sampleRate,
        AudioFormat.CHANNEL_OUT_MONO,
        AudioFormat.ENCODING_PCM_16BIT
      )

      val audioTrack = AudioTrack.Builder()
        .setAudioAttributes(
          AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_GAME)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .build()
        )
        .setAudioFormat(
          AudioFormat.Builder()
            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setSampleRate(sampleRate)
            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
            .build()
        )
        .setBufferSizeInBytes(minBufferSize)
        .build()

      musicAudioTrack = audioTrack
      audioTrack.setVolume(trackVol.coerceIn(0f, 1f))
      audioTrack.play()

      // Generate a tiny single note buffer to save memory
      val blankNote = generateTone(sampleRate, 440f, 0.4f, 1.0f)

      while (isMusicPlaying && currentZoneTrack == zoneName) {
        val freq = baseFreqs[noteIndex % baseFreqs.size]
        noteIndex++
        
        // Dynamically adjust playback gain based on real-time settings changes
        val currentTrackVol = masterVolume * musicVolume * 0.25f
        try {
          audioTrack.setVolume(currentTrackVol.coerceIn(0f, 1f))
        } catch (_: Exception) {}

        val pcm = generateTone(sampleRate, freq, 0.4f, 1.0f)
        audioTrack.write(pcm, 0, pcm.size)
        kotlinx.coroutines.delay(450L)
      }
    }
  }

  private fun playPcmBuffer(sampleRate: Int, pcm: ByteArray, volume: Float) {
    val minBuffer = AudioTrack.getMinBufferSize(
      sampleRate,
      AudioFormat.CHANNEL_OUT_MONO,
      AudioFormat.ENCODING_PCM_16BIT
    )
    val track = AudioTrack.Builder()
      .setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_GAME)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build()
      )
      .setAudioFormat(
        AudioFormat.Builder()
          .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
          .setSampleRate(sampleRate)
          .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
          .build()
      )
      .setBufferSizeInBytes(maxOf(minBuffer, pcm.size))
      .build()

    track.write(pcm, 0, pcm.size)
    
    // Set system playback gain on the fly, eliminating PCM recalculation stutters!
    track.setVolume(volume.coerceIn(0f, 1f))
    track.play()

    scope.launch {
      kotlinx.coroutines.delay((pcm.size * 1000L / (sampleRate * 2)) + 50L)
      try {
        track.stop()
        track.release()
      } catch (_: Exception) {}
    }
  }

  private fun generateTone(sampleRate: Int, freq: Float, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = (1.0 - t / durationSec).coerceIn(0.0, 1.0)
      val sample = (sin(2.0 * Math.PI * freq * t) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateSweep(sampleRate: Int, startFreq: Float, endFreq: Float, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val f = startFreq + (endFreq - startFreq) * (t / durationSec)
      val env = (1.0 - t / durationSec).coerceIn(0.0, 1.0)
      val sample = (sin(2.0 * Math.PI * f * t) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateArpeggio(sampleRate: Int, freqs: FloatArray, noteDurationSec: Float, volume: Float): ByteArray {
    val totalSamples = (sampleRate * noteDurationSec * freqs.size).toInt()
    val buffer = ShortArray(totalSamples)
    var writeIdx = 0
    for (freq in freqs) {
      val noteSamples = (sampleRate * noteDurationSec).toInt()
      for (i in 0 until noteSamples) {
        if (writeIdx >= totalSamples) break
        val t = i.toDouble() / sampleRate
        val env = (1.0 - t / noteDurationSec).coerceIn(0.0, 1.0)
        val sample = (sin(2.0 * Math.PI * freq * t) * env * 32767 * volume).toInt()
        buffer[writeIdx++] = sample.coerceIn(-32768, 32767).toShort()
      }
    }
    return shortToByte(buffer)
  }

  private fun generateFanfare(sampleRate: Int, volume: Float): ByteArray {
    return generateArpeggio(sampleRate, floatArrayOf(523.25f, 659.25f, 783.99f, 1046.50f), 0.08f, volume)
  }

  private fun generateMetalClang(sampleRate: Int, freq: Float, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = Math.exp(-t * 18.0)
      val sample = ((sin(2.0 * Math.PI * freq * t) + 0.5 * sin(2.0 * Math.PI * freq * 1.5 * t)) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateNoiseThump(sampleRate: Int, baseFreq: Float, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = Math.exp(-t * 25.0)
      val noise = (Math.random() * 2.0 - 1.0) * 0.4
      val tone = sin(2.0 * Math.PI * baseFreq * t) * 0.6
      val sample = ((tone + noise) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateWaterSplash(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = (1.0 - t / durationSec)
      val noise = (Math.random() * 2.0 - 1.0) * 0.8
      val sample = (noise * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateCrackle(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = (1.0 - t / durationSec)
      val pop = if (Math.random() > 0.92) (Math.random() * 2.0 - 1.0) else 0.0
      val sample = (pop * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateGurgle(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val mod = sin(2.0 * Math.PI * 15.0 * t) * 80.0
      val sample = (sin(2.0 * Math.PI * (300.0 + mod) * t) * (1.0 - t / durationSec) * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateRumble(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = sin(Math.PI * t / durationSec)
      val noise = (Math.random() * 2.0 - 1.0) * 0.5
      val tone = sin(2.0 * Math.PI * 60.0 * t) * 0.5
      val sample = ((tone + noise) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateWhoosh(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = sin(Math.PI * t / durationSec)
      val freq = 750f - (t / durationSec).toFloat() * 450f
      val tone = sin(2.0 * Math.PI * freq * t) * 0.4
      val noise = (Math.random() * 2.0 - 1.0) * 0.6
      val sample = ((tone + noise) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateWoodChop(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val edgeEnv = Math.exp(-t * 80.0)
      val edgeNoise = (Math.random() * 2.0 - 1.0) * edgeEnv * 0.7
      val woodEnv = Math.exp(-t * 22.0)
      val woodTone = (sin(2.0 * Math.PI * 135.0 * t) + 0.4 * sin(2.0 * Math.PI * 270.0 * t)) * woodEnv * 0.75
      val splinter = if (t in 0.015..0.06 && Math.random() > 0.8) (Math.random() * 2.0 - 1.0) * 0.3 else 0.0
      val sample = ((edgeNoise + woodTone + splinter) * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateFishingCast(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val whistleEnv = (1.0 - t / 0.08).coerceAtLeast(0.0)
      val whistleFreq = 1200.0 - t * 8000.0
      val whistle = if (t < 0.08) sin(2.0 * Math.PI * whistleFreq * t) * whistleEnv * 0.3 else 0.0
      val splashT = (t - 0.06).coerceAtLeast(0.0)
      val splashEnv = if (t >= 0.06) Math.exp(-splashT * 25.0) else 0.0
      val waterNoise = (Math.random() * 2.0 - 1.0) * splashEnv * 0.8
      val bubbleDrop = if (t >= 0.06) sin(2.0 * Math.PI * (280.0 + splashT * 400.0) * splashT) * splashEnv * 0.4 else 0.0
      val sample = ((whistle + waterNoise + bubbleDrop) * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateFurnaceSmelt(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = sin(Math.PI * t / durationSec)
      val flameTone = sin(2.0 * Math.PI * (85.0 + sin(t * 40.0) * 25.0) * t) * 0.4
      val flameRumble = (Math.random() * 2.0 - 1.0) * 0.45
      val sizzle = if (Math.random() > 0.6) (Math.random() * 2.0 - 1.0) * 0.5 else 0.0
      val sample = (((flameTone + flameRumble) * env + sizzle * env) * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateAnvilHit(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val mainEnv = Math.exp(-t * 22.0)
      val impactClick = if (t < 0.008) (Math.random() * 2.0 - 1.0) * 0.8 else 0.0
      val ringTone1 = sin(2.0 * Math.PI * 1820.0 * t) * 0.65
      val ringTone2 = sin(2.0 * Math.PI * 3640.0 * t) * 0.35
      val ringTone3 = sin(2.0 * Math.PI * 910.0 * t) * 0.25
      val primary = impactClick + (ringTone1 + ringTone2 + ringTone3) * mainEnv

      val reboundT = (t - 0.07).coerceAtLeast(0.0)
      val reboundEnv = if (t >= 0.07) Math.exp(-reboundT * 35.0) * 0.4 else 0.0
      val reboundRing = sin(2.0 * Math.PI * 1820.0 * reboundT) * reboundEnv

      val sample = ((primary + reboundRing) * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateCombatSwing(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = sin(Math.PI * t / durationSec)
      val freq = 850.0 - (t / durationSec) * 550.0
      val tone = sin(2.0 * Math.PI * freq * t) * 0.45
      val windNoise = (Math.random() * 2.0 - 1.0) * 0.6
      val sample = ((tone + windNoise) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateHitDamage(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = Math.exp(-t * 28.0)
      val punch = sin(2.0 * Math.PI * 140.0 * t) * 0.6
      val crunch = (Math.random() * 2.0 - 1.0) * 0.55
      val sample = ((punch + crunch) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateRatAttack(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = sin(Math.PI * t / durationSec)
      val freq = 1600.0 + sin(t * 90.0) * 600.0
      val squeak = sin(2.0 * Math.PI * freq * t) * 0.6
      val snapClick = if (t in 0.02..0.05 && Math.random() > 0.7) (Math.random() * 2.0 - 1.0) * 0.4 else 0.0
      val sample = ((squeak + snapClick) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateRatDeath(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val squeakEnv = (1.0 - t / 0.15).coerceAtLeast(0.0)
      val squeakFreq = 2200.0 - t * 8000.0
      val squeak = if (t < 0.15) sin(2.0 * Math.PI * squeakFreq * t) * squeakEnv * 0.6 else 0.0
      val thudT = (t - 0.12).coerceAtLeast(0.0)
      val thudEnv = if (t >= 0.12) Math.exp(-thudT * 20.0) else 0.0
      val thud = sin(2.0 * Math.PI * 75.0 * thudT) * thudEnv * 0.7
      val sample = ((squeak + thud) * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateEquipItem(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env1 = Math.exp(-t * 40.0)
      val clink1 = sin(2.0 * Math.PI * 2400.0 * t) * env1 * 0.6
      val t2 = (t - 0.03).coerceAtLeast(0.0)
      val env2 = if (t >= 0.03) Math.exp(-t2 * 45.0) else 0.0
      val clink2 = sin(2.0 * Math.PI * 1750.0 * t2) * env2 * 0.5
      val leather = (Math.random() * 2.0 - 1.0) * env1 * 0.2
      val sample = ((clink1 + clink2 + leather) * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateBuryBones(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = sin(Math.PI * t / durationSec)
      val dirtNoise = (Math.random() * 2.0 - 1.0) * env * 0.5
      val hum = sin(2.0 * Math.PI * 180.0 * t) * env * 0.4
      val sample = ((dirtNoise + hum) * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateAltarPray(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = Math.exp(-t * 8.0)
      val c5 = sin(2.0 * Math.PI * 523.25 * t) * 0.35
      val e5 = sin(2.0 * Math.PI * 659.25 * t) * 0.3
      val g5 = sin(2.0 * Math.PI * 783.99 * t) * 0.25
      val c6 = sin(2.0 * Math.PI * 1046.50 * t) * 0.2
      val shimmer = sin(2.0 * Math.PI * 12.0 * t) * 0.15
      val sample = (((c5 + e5 + g5 + c6) * (1.0 + shimmer)) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateTreeFall(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = Math.exp(-t * 8.0)
      val crack = if (t < 0.08 && Math.random() > 0.85) (Math.random() * 2.0 - 1.0) * 0.8 else 0.0
      val thud = sin(2.0 * Math.PI * 65.0 * t) * 0.7
      val sample = ((thud + crack) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun generateFishCatch(sampleRate: Int, durationSec: Float, volume: Float): ByteArray {
    val numSamples = (sampleRate * durationSec).toInt()
    val buffer = ShortArray(numSamples)
    for (i in 0 until numSamples) {
      val t = i.toDouble() / sampleRate
      val env = Math.exp(-t * 12.0)
      val popFreq = 320f + (t / durationSec).toFloat() * 500f
      val pop = sin(2.0 * Math.PI * popFreq * t) * 0.4
      val splashNoise = (Math.random() * 2.0 - 1.0) * 0.6
      val sample = ((pop + splashNoise) * env * 32767 * volume).toInt()
      buffer[i] = sample.coerceIn(-32768, 32767).toShort()
    }
    return shortToByte(buffer)
  }

  private fun shortToByte(sData: ShortArray): ByteArray {
    val bytes = ByteArray(sData.size * 2)
    for (i in sData.indices) {
      bytes[i * 2] = (sData[i].toInt() and 0x00FF).toByte()
      bytes[i * 2 + 1] = (sData[i].toInt() shr 8 and 0x00FF).toByte()
    }
    return bytes
  }
}
