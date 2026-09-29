package com.example.data.repository

import com.example.data.model.GameCatalog
import com.example.data.model.ItemDefinition
import com.example.data.model.ZoneConfig
import com.example.data.model.ZoneEntitySpawn

data class SpatialQueryResult(
  val npcs: List<ZoneEntitySpawn>,
  val interactableObjects: List<ZoneEntitySpawn>,
  val resources: List<ZoneEntitySpawn>
)

/**
 * Server-style High Performance Data & Spatial Indexing System.
 * Pre-builds fast O(1) hash maps and spatial grid indexes for instant lookup
 * of NPC spawns, world objects, items, and tile coordinates.
 */
object WorldDataIndex {

  // O(1) Maps for Entity Spawns by ID/Type
  private val npcsById = mutableMapOf<String, MutableList<ZoneEntitySpawn>>()
  private val objectsById = mutableMapOf<String, MutableList<ZoneEntitySpawn>>()
  
  // O(1) Maps for Entity Spawns by Spatial Tile (Zone, Pair(X, Y))
  private val npcsByTile = mutableMapOf<Pair<String, Pair<Int, Int>>, MutableList<ZoneEntitySpawn>>()
  private val objectsByTile = mutableMapOf<Pair<String, Pair<Int, Int>>, MutableList<ZoneEntitySpawn>>()

  init {
    rebuildIndex()
  }

  /**
   * Rebuilds all O(1) indexes from ZoneConfig data.
   */
  fun rebuildIndex() {
    npcsById.clear()
    objectsById.clear()
    npcsByTile.clear()
    objectsByTile.clear()

    ZoneConfig.ZONES.forEach { (zoneId, zone) ->
      for (spawn in zone.entities) {
        val tileKey = Pair(zoneId, Pair(spawn.tileX, spawn.tileY))

        if (spawn.isNpc || spawn.entityType.startsWith("npc_")) {
          npcsById.getOrPut(spawn.id) { mutableListOf() }.add(spawn)
          npcsById.getOrPut(spawn.entityType) { mutableListOf() }.add(spawn)
          npcsByTile.getOrPut(tileKey) { mutableListOf() }.add(spawn)
        }

        if (spawn.isInteractiveObject || spawn.isResource) {
          objectsById.getOrPut(spawn.id) { mutableListOf() }.add(spawn)
          objectsById.getOrPut(spawn.entityType) { mutableListOf() }.add(spawn)
          objectsByTile.getOrPut(tileKey) { mutableListOf() }.add(spawn)
        }
      }
    }
  }

  // --- O(1) LOOKUP API METHODS ---

  fun lookupNpcsById(entityIdOrType: String): List<ZoneEntitySpawn> {
    return npcsById[entityIdOrType] ?: emptyList()
  }

  fun lookupObjectsById(entityIdOrType: String): List<ZoneEntitySpawn> {
    return objectsById[entityIdOrType] ?: emptyList()
  }

  fun lookupNpcsAtTile(zoneId: String, x: Int, y: Int): List<ZoneEntitySpawn> {
    return npcsByTile[Pair(zoneId, Pair(x, y))] ?: emptyList()
  }

  fun lookupObjectsAtTile(zoneId: String, x: Int, y: Int): List<ZoneEntitySpawn> {
    return objectsByTile[Pair(zoneId, Pair(x, y))] ?: emptyList()
  }

  fun lookupItemDefinition(itemId: String): ItemDefinition {
    return GameCatalog.getItem(itemId)
  }

  /**
   * Performs an efficient spatial radius query using Chebyshev distance.
   */
  fun queryEntitiesInRadius(
    zoneId: String,
    centerX: Int,
    centerY: Int,
    radius: Int
  ): SpatialQueryResult {
    val npcs = mutableListOf<ZoneEntitySpawn>()
    val objects = mutableListOf<ZoneEntitySpawn>()
    val resources = mutableListOf<ZoneEntitySpawn>()

    for (x in (centerX - radius)..(centerX + radius)) {
      for (y in (centerY - radius)..(centerY + radius)) {
        val tileKey = Pair(zoneId, Pair(x, y))

        npcsByTile[tileKey]?.let { npcs.addAll(it) }

        objectsByTile[tileKey]?.let { spawns ->
          for (s in spawns) {
            if (s.isResource) resources.add(s)
            if (s.isInteractiveObject) objects.add(s)
          }
        }
      }
    }

    return SpatialQueryResult(
      npcs = npcs.distinctBy { it.id },
      interactableObjects = objects.distinctBy { it.id },
      resources = resources.distinctBy { it.id }
    )
  }
}
