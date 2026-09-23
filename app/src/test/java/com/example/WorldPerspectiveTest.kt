package com.example

import com.example.ui.components.OsrsCameraPerspective
import com.example.ui.components.WorldTheme
import com.example.ui.components.getTileElevation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class WorldPerspectiveTest {

  @Test
  fun testPerspectiveTiltRatios() {
    // 2.5D Classic should have a 0.50 tilt ratio for authentic isometric diamond geometry
    assertEquals(0.50f, OsrsCameraPerspective.CLASSIC_25D.tiltRatio, 0.001f)
    // Low Horizon should have a lower tilt (flatter angle)
    assertTrue(OsrsCameraPerspective.CINEMATIC_LOW.tiltRatio < OsrsCameraPerspective.CLASSIC_25D.tiltRatio)
    // Tactical High should have a steeper tilt (more top-down)
    assertTrue(OsrsCameraPerspective.TACTICAL_HIGH.tiltRatio > OsrsCameraPerspective.CLASSIC_25D.tiltRatio)
  }

  @Test
  fun testEdgevilleWildernessElevations() {
    // River Lum sunken bed should be negative elevation
    val riverElev = getTileElevation(WorldTheme.EDGEVILLE_WILDERNESS, 17, 10)
    assertEquals(-14f, riverElev, 0.01f)

    // River Bridge should be raised above water level
    val bridgeElev = getTileElevation(WorldTheme.EDGEVILLE_WILDERNESS, 17, 12)
    assertEquals(4f, bridgeElev, 0.01f)
    assertTrue("Bridge must be significantly higher than the river chasm", bridgeElev > riverElev)

    // Edgeville Bank foundation slab should be elevated
    val bankElev = getTileElevation(WorldTheme.EDGEVILLE_WILDERNESS, 9, 15)
    assertEquals(10f, bankElev, 0.01f)

    // Wilderness ditch ridge barrier should be elevated
    val ditchElev = getTileElevation(WorldTheme.EDGEVILLE_WILDERNESS, 9, 10)
    assertEquals(14f, ditchElev, 0.01f)

    // Sunken ditch trench should be negative
    val trenchElev = getTileElevation(WorldTheme.EDGEVILLE_WILDERNESS, 9, 9)
    assertEquals(-6f, trenchElev, 0.01f)
  }

  @Test
  fun testGrandExchangeAndDoomElevations() {
    // Grand Exchange center marble dais
    val geCenterElev = getTileElevation(WorldTheme.GRAND_EXCHANGE, 9, 9)
    assertEquals(12f, geCenterElev, 0.01f)

    // GE fountain sunken basin
    val geFountainElev = getTileElevation(WorldTheme.GRAND_EXCHANGE, 14, 4)
    assertEquals(-8f, geFountainElev, 0.01f)

    // Doom's Lair molten lava chasm
    val lavaElev = getTileElevation(WorldTheme.DOOM_LAIR, 5, 8)
    assertEquals(-16f, lavaElev, 0.01f)

    // Doom's Lair obsidian bridge stepping stone
    val steppingStoneElev = getTileElevation(WorldTheme.DOOM_LAIR, 9, 8)
    assertEquals(6f, steppingStoneElev, 0.01f)
    assertTrue("Stepping stones must be raised above molten lava", steppingStoneElev > lavaElev)
  }

  @Test
  fun testCameraOrbitalRotationMath() {
    // When camera is facing North (yaw = 0)
    val yawZero = 0f
    val cosZ = kotlin.math.cos(yawZero)
    val sinZ = kotlin.math.sin(yawZero)
    assertEquals(1.0f, cosZ, 0.001f)
    assertEquals(0.0f, sinZ, 0.001f)

    // Rotating 90 degrees (Math.PI / 2)
    val yaw90 = (Math.PI / 2.0).toFloat()
    val cos90 = kotlin.math.cos(yaw90)
    val sin90 = kotlin.math.sin(yaw90)
    assertEquals(0.0f, cos90, 0.001f)
    assertEquals(1.0f, sin90, 0.001f)

    // Check circular coordinate rotation projection:
    // A point at (dx=2, dy=0) rotated 90 deg: rotX = dx*cos - dy*sin = 0, rotY = dx*sin + dy*cos = 2
    val dx = 2f
    val dy = 0f
    val rotX = dx * cos90 - dy * sin90
    val rotY = dx * sin90 + dy * cos90
    assertEquals(0.0f, rotX, 0.001f)
    assertEquals(2.0f, rotY, 0.001f)
  }
}
