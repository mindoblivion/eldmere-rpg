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
  fun testImpactGgBossesAndItemsExist() {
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
    assertEquals(3, themes.size)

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
  fun testOsrsPathfinder_straightLine() {
    val start = com.example.ui.components.GridTile(2, 2)
    val target = com.example.ui.components.GridTile(2, 5)
    val path = com.example.ui.components.OsrsPathfinder.findPath(start, target, emptySet())

    assertEquals(3, path.size)
    assertEquals(com.example.ui.components.GridTile(2, 3), path[0])
    assertEquals(com.example.ui.components.GridTile(2, 4), path[1])
    assertEquals(com.example.ui.components.GridTile(2, 5), path[2])
  }

  @Test
  fun testOsrsPathfinder_obstacleAvoidance() {
    val start = com.example.ui.components.GridTile(1, 2)
    val target = com.example.ui.components.GridTile(3, 2)
    val blocked = setOf(com.example.ui.components.GridTile(2, 2))

    val path = com.example.ui.components.OsrsPathfinder.findPath(start, target, blocked)
    assertTrue("Should find a path around the obstacle", path.isNotEmpty())
    assertFalse("Path must not step on the blocked tile", path.contains(com.example.ui.components.GridTile(2, 2)))
    assertEquals(target, path.last())
  }

  @Test
  fun testOsrsPathfinder_blockedTargetFindsAdjacent() {
    val start = com.example.ui.components.GridTile(4, 6)
    val bossTarget = com.example.ui.components.GridTile(4, 2)
    val blocked = setOf(bossTarget)

    val path = com.example.ui.components.OsrsPathfinder.findPath(start, bossTarget, blocked)
    assertTrue("Should find path towards adjacent tile of boss", path.isNotEmpty())
    assertFalse("Should not walk into the blocked boss tile", path.contains(bossTarget))
    val distanceToBoss = com.example.ui.components.OsrsPathfinder.chebyshevDistance(path.last(), bossTarget)
    assertEquals("Should arrive adjacent to boss", 1, distanceToBoss)
  }
}
