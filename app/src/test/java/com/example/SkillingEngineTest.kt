package com.example

import com.example.data.model.GameCatalog
import com.example.data.model.SmithingConfig
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SkillingEngineTest {

  @Test
  fun testWoodcuttingResources() {
    val tree = GameCatalog.RESOURCES["tree"]
    assertNotNull("Tree resource should exist", tree)
    assertEquals("Woodcutting", tree!!.skillName)
    assertEquals("logs", tree.rewardedItem)
    assertEquals(1, tree.requiredLevel)
    assertTrue("Tree should have positive base XP", tree.xpAwarded > 0f)
  }

  @Test
  fun testMiningResources() {
    val copper = GameCatalog.RESOURCES["copper_rock"]
    assertNotNull("Copper rock should exist", copper)
    assertEquals("Mining", copper!!.skillName)
    assertEquals("copper_ore", copper.rewardedItem)

    val tin = GameCatalog.RESOURCES["tin_rock"]
    assertNotNull("Tin rock should exist", tin)
    assertEquals("Mining", tin!!.skillName)
    assertEquals("tin_ore", tin.rewardedItem)
  }

  @Test
  fun testFishingResources() {
    val netSpot = GameCatalog.RESOURCES["net_spot"] ?: GameCatalog.RESOURCES["net_fishing_spot"]
    assertNotNull("Net fishing spot should exist", netSpot)
    assertEquals("Fishing", netSpot!!.skillName)
    assertTrue("Should reward raw shrimp", netSpot.rewardedItem.contains("shrimp"))
  }

  @Test
  fun testSmeltingBronzeBarRecipe() {
    val bronzeRecipe = SmithingConfig.SMELTING_RECIPES.find { it.barId == "bronze_bar" }
    assertNotNull("Bronze bar smelting recipe should exist", bronzeRecipe)
    assertEquals("Bronze Bar", bronzeRecipe!!.barName)
    assertEquals(1, bronzeRecipe.levelRequired)
    assertTrue("Should require copper and tin ores", bronzeRecipe.requiredOres.any { it.first == "copper_ore" })
    assertTrue("Should require copper and tin ores", bronzeRecipe.requiredOres.any { it.first == "tin_ore" })
  }

  @Test
  fun testAnvilSmithingBronzeDaggerRecipe() {
    val bronzeDagger = SmithingConfig.ANVIL_RECIPES.find { it.productId == "bronze_dagger" }
    assertNotNull("Bronze dagger recipe should exist", bronzeDagger)
    assertEquals("bronze_bar", bronzeDagger!!.barId)
    assertEquals(1, bronzeDagger.barsRequired)
    assertEquals(1, bronzeDagger.levelRequired)
  }
}
