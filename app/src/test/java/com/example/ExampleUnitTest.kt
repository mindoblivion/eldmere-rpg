package com.example

import com.example.data.model.GameCatalog
import org.junit.Assert.*
import org.junit.Test

class ExampleUnitTest {
  @Test
  fun addition_isCorrect() {
    assertEquals(4, 2 + 2)
  }

  @Test
  fun testEldorathBossesAndItemsExist() {
    val doomBoss = GameCatalog.getBoss("doom")
    assertNotNull("Doom boss should exist", doomBoss)
    assertTrue("Doom name should contain Doom", doomBoss!!.name.contains("Doom"))

    val yamaBoss = GameCatalog.getBoss("yama")
    assertNotNull("Yama boss should exist", yamaBoss)
    assertTrue("Yama name should contain Yama", yamaBoss!!.name.contains("Yama"))

    val araxxorBoss = GameCatalog.getBoss("araxxor")
    assertNotNull("Araxxor boss should exist", araxxorBoss)
    assertTrue("Araxxor name should contain Araxxor", araxxorBoss!!.name.contains("Araxxor"))

    val scythe = GameCatalog.getItem("doom_flame_scythe")
    assertNotNull("Doom Flame Scythe should exist", scythe)
    assertEquals("Doom Flame Scythe", scythe.name)

    val shadow = GameCatalog.getItem("tumekens_shadow")
    assertNotNull("Tumeken's Shadow should exist", shadow)

    assertTrue("Should have at least 12 bosses registered", GameCatalog.BOSSES.size >= 12)
  }

  @Test
  fun testWorldThemesAndEntities() {
    val themes = com.example.ui.components.WorldTheme.values()
    assertTrue(themes.isNotEmpty())
    assertTrue("Should have multiple world themes", themes.size >= 3)

    val entity = com.example.ui.components.WorldEntity(
      id = "test_tree",
      name = "Yew Tree",
      tileX = 2,
      tileY = 3,
      type = "tree"
    )
    assertEquals(2, entity.tileX)
    assertEquals(3, entity.tileY)
  }

  @Test
  fun testPathfinder_straightLine() {
    val start = com.example.ui.components.GridTile(2, 2)
    val target = com.example.ui.components.GridTile(2, 5)
    val path = com.example.ui.components.Pathfinder.findPath(start, target, emptySet())

    assertEquals(3, path.size)
    assertEquals(com.example.ui.components.GridTile(2, 3), path[0])
    assertEquals(com.example.ui.components.GridTile(2, 4), path[1])
    assertEquals(com.example.ui.components.GridTile(2, 5), path[2])
  }

  @Test
  fun testPathfinder_obstacleAvoidance() {
    val start = com.example.ui.components.GridTile(1, 2)
    val target = com.example.ui.components.GridTile(3, 2)
    val blocked = setOf(com.example.ui.components.GridTile(2, 2))

    val path = com.example.ui.components.Pathfinder.findPath(start, target, blocked)
    assertTrue("Should find a path around the obstacle", path.isNotEmpty())
    assertFalse("Path must not step on the blocked tile", path.contains(com.example.ui.components.GridTile(2, 2)))
    assertEquals(target, path.last())
  }

  @Test
  fun testPathfinder_blockedTargetFindsAdjacent() {
    val start = com.example.ui.components.GridTile(4, 6)
    val bossTarget = com.example.ui.components.GridTile(4, 2)
    val blocked = setOf(bossTarget)

    val path = com.example.ui.components.Pathfinder.findPath(start, bossTarget, blocked)
    assertTrue("Should find path towards adjacent tile of boss", path.isNotEmpty())
    assertFalse("Should not walk into the blocked boss tile", path.contains(bossTarget))
    val distanceToBoss = com.example.ui.components.Pathfinder.chebyshevDistance(path.last(), bossTarget)
    assertEquals("Should arrive adjacent to boss", 1, distanceToBoss)
  }

  @Test
  fun testXpTable() {
    // Verified: Level 99 = 13,034,431 XP
    val lvl99Xp = com.example.data.model.SkillProgress.getXpForLevel(99)
    assertEquals(13034431L, lvl99Xp)

    // Level 1 = 0 XP
    val lvl1Xp = com.example.data.model.SkillProgress.getXpForLevel(1)
    assertEquals(0L, lvl1Xp)

    // Level for XP lookup
    assertEquals(99, com.example.data.model.SkillProgress.getLevelForXp(14_000_000L))
    assertEquals(1, com.example.data.model.SkillProgress.getLevelForXp(0L))
  }

  @Test
  fun testHitChanceAndMaxHitFormulas() {
    // Strength 99, Bonus 120 (Standard max gear)
    val strLevel = 99
    val totalStrBonus = 120
    val maxHitBase = ((strLevel * (totalStrBonus + 64)) / 640.0 + 1.0).toInt().coerceAtLeast(1)
    assertEquals(29, maxHitBase) // (99 * 184) / 640 + 1 = 28.46 + 1 = 29

    // Hit Chance Formula
    val attackLevel = 75
    val attackBonus = 80
    val opponentDefence = 70
    val opponentDefenceBonus = 60

    val attRoll = attackLevel * (attackBonus + 64)
    val defRoll = opponentDefence * (opponentDefenceBonus + 64)
    assertTrue(attRoll > defRoll) // 10800 > 8680

    val hitChance = 1.0 - (defRoll + 2.0) / (2.0 * (attRoll + 1.0))
    assertTrue(hitChance in 0.0..1.0)
    assertEquals(0.598, hitChance, 0.01)
  }

  @Test
  fun testDrainResistance() {
    val baseDrainRate = 12 // air_strike or simple prayer rate
    val prayerBonus = 30 // standard high prayer bonus gear

    // Prayer bonus formula: effective drain rate is reduced by factor of 1 + (bonus / 30)
    val finalDrainRate = baseDrainRate / (1.0 + (prayerBonus / 30.0))
    assertEquals(6.0, finalDrainRate, 0.001) // reduced to half with 30 bonus
  }

  @Test
  fun testSlayerTaskSelection() {
    val playerSlayerLevel = 1
    val combatLevel = 10

    val availableTasks = com.example.data.model.SlayerConfig.TASKS.filter {
      playerSlayerLevel >= it.levelReq && combatLevel >= it.combatReq
    }

    // Goblins, chickens, cows, rats, cave bats, poachers should be available at level 10 combat
    assertTrue(availableTasks.isNotEmpty())
    assertTrue(availableTasks.any { it.monsterGroupId == "goblins" })
    assertTrue(availableTasks.any { it.monsterGroupId == "chickens" })
  }

  @Test
  fun testQuestStateTransitions() {
    val progress = com.example.data.model.PlayerQuestProgress("cooks_assistant")
    assertEquals(com.example.data.model.QuestState.NOT_STARTED, progress.state)

    val progressStarted = progress.copy(state = com.example.data.model.QuestState.IN_PROGRESS, currentStep = 1)
    assertEquals(com.example.data.model.QuestState.IN_PROGRESS, progressStarted.state)
    assertEquals(1, progressStarted.currentStep)

    val progressCompleted = progressStarted.copy(state = com.example.data.model.QuestState.COMPLETED)
    assertEquals(com.example.data.model.QuestState.COMPLETED, progressCompleted.state)
  }

  @Test
  fun testShopPriceAndSellCalculations() {
    val defaultShops = com.example.data.model.ShopCatalog.createDefaultShops()
    val generalStore = defaultShops["brindle_general_store"]
    assertNotNull(generalStore)

    // Tinderbox base value is 50L
    val buyPrice = com.example.data.model.ShopCatalog.calculateBuyPrice(generalStore!!, "tinderbox")
    assertEquals(50L, buyPrice)

    // Tinderbox sell value from stocked store (multiplier = 0.60f)
    val sellPrice = com.example.data.model.ShopCatalog.calculateSellPrice(generalStore, "tinderbox")
    assertEquals(30L, sellPrice)
  }

  @Test
  fun testSaveMigrationSimulation() {
    var schemaVersion = 1
    val savedDataMap = mutableMapOf<String, Any>("playerName" to "Adventurer")

    // Simulate migration steps
    if (schemaVersion < 2) {
      savedDataMap["isTutorialCompleted"] = false
      schemaVersion = 2
    }
    if (schemaVersion < 3) {
      savedDataMap["slayerPoints"] = 0
      schemaVersion = 3
    }

    assertEquals(3, schemaVersion)
    assertEquals(false, savedDataMap["isTutorialCompleted"])
    assertEquals(0, savedDataMap["slayerPoints"])
  }

  @Test
  fun testItemsDatabasePopulationAndIntegrity() {
    val items = GameCatalog.ITEMS
    assertTrue("Items database should have over 200 items", items.size >= 200)

    items.values.forEach { item ->
      assertNotNull("Item ID cannot be null", item.id)
      assertTrue("Item ID cannot be empty", item.id.isNotBlank())
      assertNotNull("Item name cannot be null", item.name)
      assertTrue("Item name cannot be empty for ${item.id}", item.name.isNotBlank())
      assertNotNull("Item examine cannot be null", item.examine)
      assertTrue("Item examine cannot be empty for ${item.id}", item.examine.isNotBlank())
      assertTrue("Item base value must be positive for ${item.id}", item.baseValue >= 0)
    }

    // Verify key item categories exist in the database
    assertNotNull("Coins should exist", items["coins"])
    assertNotNull("Air Rune should exist", items["air_rune"])
    assertNotNull("Cooked Shark should exist", items["cooked_shark"])
    assertNotNull("Dragon Dagger p++ should exist", items["dragon_dagger_p"])
    assertNotNull("Armadyl Godsword should exist", items["armadyl_godsword"])
    assertNotNull("Eldorath Bow of Power should exist", items["twisted_bow_eldorath"])
    assertNotNull("Infernal Max Cape should exist", items["infernal_max_cape"])
    assertNotNull("Eldorath Mystery Box should exist", items["eldorath_mystery_box"])
  }
}
