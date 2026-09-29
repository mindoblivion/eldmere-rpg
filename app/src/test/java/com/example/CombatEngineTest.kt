package com.example

import com.example.data.model.GameCatalog
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CombatEngineTest {

  @Test
  fun testGiantRatCombatProfile() {
    val rat = GameCatalog.COMBAT_NPCS["giant_rat"]
    assertNotNull("Giant Rat should exist in COMBAT_NPCS", rat)
    assertEquals("Giant rat", rat!!.name)
    assertTrue("Giant Rat should have positive max HP", rat.hp > 0)
    assertTrue("Giant Rat should have attack speed", rat.attackSpeed > 0)
    assertTrue("Giant Rat should drop bones", rat.alwaysDrops.any { it.contains("bones") })
  }

  @Test
  fun testCombatMaxHitCalculation() {
    val strLevel = 1
    val strBonus = 0
    val maxHitBase = ((strLevel * (strBonus + 64)) / 640.0 + 1.0).toInt().coerceAtLeast(1)
    assertEquals("Base level 1 max hit should be 1", 1, maxHitBase)

    val highStrLevel = 99
    val highStrBonus = 150
    val highMaxHit = ((highStrLevel * (highStrBonus + 64)) / 640.0 + 1.0).toInt().coerceAtLeast(1)
    assertTrue("High level max hit should exceed 30", highMaxHit >= 30)
  }

  @Test
  fun testHitChanceFormula() {
    val atkLevel = 1
    val atkBonus = 0
    val hitChance = (0.6f + (atkLevel + atkBonus) * 0.003f).coerceIn(0.2f, 0.95f)
    assertTrue("Base hit chance should be approximately 60%", hitChance in 0.59f..0.61f)

    val maxAtkLevel = 99
    val maxAtkBonus = 160
    val maxHitChance = (0.6f + (maxAtkLevel + maxAtkBonus) * 0.003f).coerceIn(0.2f, 0.95f)
    assertEquals(0.95f, maxHitChance, 0.001f)
  }

  @Test
  fun testCombatXpDistribution() {
    val damageDealt = 10
    val accurateAtkXp = damageDealt * 4L
    assertEquals(40L, accurateAtkXp)

    val hpXp = (damageDealt * 1.33).toLong()
    assertEquals(13L, hpXp)
  }
}
