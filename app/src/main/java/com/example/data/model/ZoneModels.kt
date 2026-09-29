package com.example.data.model

enum class ZoneTileType {
  GRASS,
  PATH_COBBLE,
  DIRT,
  SAND,
  WATER,
  BRIDGE,
  FLOOR_WOOD,
  FLOOR_STONE,
  WALL_STONE,
  WALL_WOOD,
  FENCE,
  JUNGLE,
  OCEAN_WATER,
  BEACH_SAND,
  LAVA,
  SWAMP_MUCK,
  MARBLE_STONE,
  AUTUMN_DIRT,
  SNOW
}

data class ZoneEntitySpawn(
  val id: String,
  val entityType: String,
  val name: String,
  val emoji: String,
  val tileX: Int,
  val tileY: Int,
  val examineText: String,
  val combatLevel: Int = 0,
  val wanderRadius: Int = 0,
  val isBlocked: Boolean = false,
  val isNpc: Boolean = false,
  val isCombatNpc: Boolean = false,
  val isResource: Boolean = false,
  val isInteractiveObject: Boolean = false,
  val chatterLines: List<String> = emptyList()
)

data class ZoneDefinition(
  val id: String,
  val name: String,
  val width: Int,
  val height: Int,
  val spawnTileX: Int,
  val spawnTileY: Int,
  val musicTrack: String,
  val blockedTiles: Set<Pair<Int, Int>>,
  val customTileMap: Map<Pair<Int, Int>, ZoneTileType>,
  val entities: List<ZoneEntitySpawn>
)
