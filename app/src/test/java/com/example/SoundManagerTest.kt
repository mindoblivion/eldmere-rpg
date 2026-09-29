package com.example

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import com.example.util.SoundManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class SoundManagerTest {

  private lateinit var context: Context

  @Before
  fun setUp() {
    context = ApplicationProvider.getApplicationContext()
    SoundManager.init(context)
  }

  @Test
  fun testSoundManagerInitialization() {
    assertNotNull("SoundManager should be initialized", SoundManager)
    assertTrue("Master volume should be in valid range", SoundManager.masterVolume in 0f..1f)
    assertTrue("Music volume should be in valid range", SoundManager.musicVolume in 0f..1f)
    assertTrue("SFX volume should be in valid range", SoundManager.sfxVolume in 0f..1f)
  }

  @Test
  fun testVolumeUpdateSettings() {
    SoundManager.updateSettings(
      master = 0.5f,
      music = 0.4f,
      sfx = 0.8f,
      muted = false,
      musicMuted = false,
      sfxMuted = false
    )

    assertEquals(0.5f, SoundManager.masterVolume, 0.01f)
    assertEquals(0.4f, SoundManager.musicVolume, 0.01f)
    assertEquals(0.8f, SoundManager.sfxVolume, 0.01f)
    assertFalse(SoundManager.isMuted)
    assertFalse(SoundManager.isMusicMuted)
    assertFalse(SoundManager.isSfxMuted)
  }

  @Test
  fun testMuteToggleSettings() {
    SoundManager.updateSettings(
      master = 0.8f,
      music = 0.7f,
      sfx = 0.9f,
      muted = true,
      musicMuted = true,
      sfxMuted = true
    )

    assertTrue(SoundManager.isMuted)
    assertTrue(SoundManager.isMusicMuted)
    assertTrue(SoundManager.isSfxMuted)
  }

  @Test
  fun testAllSoundEffectsEnumValues() {
    val effects = SoundManager.SoundEffect.values()
    assertTrue("Should have at least 20 sound effects registered", effects.size >= 20)

    // Verify critical Starter Isle action sound effects exist
    val effectNames = effects.map { it.name }
    assertTrue(effectNames.contains("CHOP"))
    assertTrue(effectNames.contains("TREE_FALL"))
    assertTrue(effectNames.contains("FISH"))
    assertTrue(effectNames.contains("FISH_CATCH"))
    assertTrue(effectNames.contains("MINE"))
    assertTrue(effectNames.contains("SMELT"))
    assertTrue(effectNames.contains("ANVIL_HIT"))
    assertTrue(effectNames.contains("COMBAT_SWING"))
    assertTrue(effectNames.contains("HIT_DAMAGE"))
    assertTrue(effectNames.contains("HIT_MISS"))
    assertTrue(effectNames.contains("RAT_ATTACK"))
    assertTrue(effectNames.contains("RAT_DEATH"))
    assertTrue(effectNames.contains("EQUIP_ITEM"))
    assertTrue(effectNames.contains("BONES_BURY"))
    assertTrue(effectNames.contains("ALTAR_PRAY"))
  }

  @Test
  fun testPlaySoundDoesNotCrashWhenMutedOrActive() {
    SoundManager.updateSettings(1.0f, 1.0f, 1.0f, false)
    SoundManager.playSound(SoundManager.SoundEffect.CHOP)
    SoundManager.playSound(SoundManager.SoundEffect.FISH)
    SoundManager.playSound(SoundManager.SoundEffect.ANVIL_HIT)
    SoundManager.playSound(SoundManager.SoundEffect.COMBAT_SWING)

    SoundManager.updateSettings(0.0f, 0.0f, 0.0f, true)
    SoundManager.playSound(SoundManager.SoundEffect.CHOP)
    assertTrue(true)
  }
}
