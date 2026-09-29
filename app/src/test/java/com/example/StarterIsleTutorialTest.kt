package com.example

import com.example.data.model.TutorialConfig
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class StarterIsleTutorialTest {

  @Test
  fun testTotalTutorialStepsCount() {
    val steps = TutorialConfig.STEPS
    assertEquals("Tutorial should have exactly 9 steps (0 to 8)", 9, steps.size)
  }

  @Test
  fun testStep0GuideAndCustomization() {
    val step = TutorialConfig.getStep(0)
    assertEquals(0, step.stepIndex)
    assertEquals("Getting Started", step.title)
    assertEquals("Starter Isle Guide", step.targetName)
    assertEquals(9, step.targetTileX)
    assertEquals(12, step.targetTileY)
  }

  @Test
  fun testStep1WoodcuttingAndFiremaking() {
    val step = TutorialConfig.getStep(1)
    assertEquals(1, step.stepIndex)
    assertTrue("Should mention Woodcutting or Firemaking", step.title.contains("Woodcutting"))
    assertTrue("Should require bronze axe and tinderbox", step.requiredTools.any { it.first == "bronze_axe" })
    assertTrue("Should require tinderbox", step.requiredTools.any { it.first == "tinderbox" })
  }

  @Test
  fun testStep2FishingAndCooking() {
    val step = TutorialConfig.getStep(2)
    assertEquals(2, step.stepIndex)
    assertTrue("Should mention Fishing & Cooking", step.title.contains("Fishing"))
    assertTrue("Should require small fishing net", step.requiredTools.any { it.first == "small_fishing_net" })
  }

  @Test
  fun testStep3Mining() {
    val step = TutorialConfig.getStep(3)
    assertEquals(3, step.stepIndex)
    assertTrue("Should mention Mining", step.title.contains("Mining"))
    assertTrue("Should require bronze pickaxe", step.requiredTools.any { it.first == "bronze_pickaxe" })
  }

  @Test
  fun testStep4Smithing() {
    val step = TutorialConfig.getStep(4)
    assertEquals(4, step.stepIndex)
    assertTrue("Should mention Smithing", step.title.contains("Smithing"))
    assertTrue("Should require hammer", step.requiredTools.any { it.first == "hammer" })
  }

  @Test
  fun testStep5CombatGiantRat() {
    val step = TutorialConfig.getStep(5)
    assertEquals(5, step.stepIndex)
    assertTrue("Should mention Combat", step.title.contains("Combat"))
    assertEquals("Giant Rat", step.targetName)
    assertTrue("Should provide bronze dagger", step.requiredTools.any { it.first == "bronze_dagger" })
  }

  @Test
  fun testStep6Banking() {
    val step = TutorialConfig.getStep(6)
    assertEquals(6, step.stepIndex)
    assertTrue("Should mention Banking", step.title.contains("Banking"))
    assertEquals("Bank Booth", step.targetName)
  }

  @Test
  fun testStep7Prayer() {
    val step = TutorialConfig.getStep(7)
    assertEquals(7, step.stepIndex)
    assertTrue("Should mention Prayer", step.title.contains("Prayer"))
    assertEquals("Altar", step.targetName)
    assertTrue("Should provide bones", step.requiredTools.any { it.first == "bones" })
  }

  @Test
  fun testStep8Departure() {
    val step = TutorialConfig.getStep(8)
    assertEquals(8, step.stepIndex)
    assertTrue("Should mention Departure", step.title.contains("Departure"))
    assertEquals("Starter Isle Guide", step.targetName)
  }

  @Test
  fun testGuideTilesAcrossAllSteps() {
    for (i in 0..8) {
      val guideTile = TutorialConfig.getGuideTile(i)
      assertNotNull("Guide tile for step $i must not be null", guideTile)
      assertTrue("Guide X should be on 19x19 map", guideTile.first in 0..18)
      assertTrue("Guide Y should be on 19x19 map", guideTile.second in 0..18)
    }
  }

  @Test
  fun testGuideDialogueGeneration() {
    for (i in 0..8) {
      val initialDialogue = TutorialConfig.getGuideDialogue(i, isMidStep = false)
      val midDialogue = TutorialConfig.getGuideDialogue(i, isMidStep = true)
      assertTrue("Initial dialogue for step $i should not be blank", initialDialogue.isNotBlank())
      assertTrue("Mid-step dialogue for step $i should not be blank", midDialogue.isNotBlank())
    }
  }
}
