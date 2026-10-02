package com.example.data.model

enum class SpellType {
  COMBAT,
  UTILITY
}

data class SpellDefinition(
  val id: String,
  val name: String,
  val levelReq: Int,
  val baseXp: Float,
  val maxHit: Int = 0,
  val manasRequired: Map<String, Int>,
  val type: SpellType = SpellType.COMBAT,
  val iconEmoji: String,
  val projectileEmoji: String = "✨",
  val elementColorHex: Long = 0xFF00E5FF,
  val description: String = ""
)

object MagicRangedConfig {

  val SPELLS: Map<String, SpellDefinition> = listOf(
    SpellDefinition(
      id = "wind_strike",
      name = "Wind Strike",
      levelReq = 1,
      baseXp = 5.5f,
      maxHit = 2,
      manasRequired = mapOf("air_mana" to 1, "mind_mana" to 1),
      type = SpellType.COMBAT,
      iconEmoji = "💨",
      projectileEmoji = "💨",
      elementColorHex = 0xFF80DEEA,
      description = "A basic wind elemental strike."
    ),
    SpellDefinition(
      id = "water_strike",
      name = "Water Strike",
      levelReq = 5,
      baseXp = 7.5f,
      maxHit = 4,
      manasRequired = mapOf("air_mana" to 1, "water_mana" to 1, "mind_mana" to 1),
      type = SpellType.COMBAT,
      iconEmoji = "💧",
      projectileEmoji = "💧",
      elementColorHex = 0xFF29B6F6,
      description = "A basic water elemental strike."
    ),
    SpellDefinition(
      id = "earth_strike",
      name = "Earth Strike",
      levelReq = 9,
      baseXp = 9.5f,
      maxHit = 6,
      manasRequired = mapOf("air_mana" to 1, "earth_mana" to 2, "mind_mana" to 1),
      type = SpellType.COMBAT,
      iconEmoji = "🪨",
      projectileEmoji = "🪨",
      elementColorHex = 0xFF8D6E63,
      description = "A basic earth elemental strike."
    ),
    SpellDefinition(
      id = "fire_strike",
      name = "Fire Strike",
      levelReq = 13,
      baseXp = 11.5f,
      maxHit = 8,
      manasRequired = mapOf("air_mana" to 2, "fire_mana" to 3, "mind_mana" to 1),
      type = SpellType.COMBAT,
      iconEmoji = "🔥",
      projectileEmoji = "🔥",
      elementColorHex = 0xFFFF7043,
      description = "A basic fire elemental strike."
    ),
    SpellDefinition(
      id = "low_alchemy",
      name = "Low Alchemy",
      levelReq = 21,
      baseXp = 31.0f,
      maxHit = 0,
      manasRequired = mapOf("nature_mana" to 1, "fire_mana" to 3),
      type = SpellType.UTILITY,
      iconEmoji = "🪙",
      elementColorHex = 0xFFFFD54F,
      description = "Converts an inventory item into 60% of its base GP value."
    ),
    SpellDefinition(
      id = "brindle_teleport",
      name = "Brindle Teleport",
      levelReq = 25,
      baseXp = 35.0f,
      maxHit = 0,
      manasRequired = mapOf("law_mana" to 1, "air_mana" to 1, "earth_mana" to 1),
      type = SpellType.UTILITY,
      iconEmoji = "🌀",
      elementColorHex = 0xFFAB47BC,
      description = "Teleports you directly to Brindle town plaza."
    )
  ).associateBy { it.id }

  /**
   * Line of Sight Check using Bresenham's line algorithm.
   */
  fun hasLineOfSight(x0: Int, y0: Int, x1: Int, y1: Int, blockedTiles: Set<Pair<Int, Int>>): Boolean {
    if (x0 == x1 && y0 == y1) return true

    var dx = Math.abs(x1 - x0)
    var dy = Math.abs(y1 - y0)
    val sx = if (x0 < x1) 1 else -1
    val sy = if (y0 < y1) 1 else -1
    var err = dx - dy

    var cx = x0
    var cy = y0

    while (true) {
      if (cx == x1 && cy == y1) break
      val e2 = 2 * err
      if (e2 > -dy) {
        err -= dy
        cx += sx
      }
      if (e2 < dx) {
        err += dx
        cy += sy
      }
      if (cx == x1 && cy == y1) break
      if (blockedTiles.contains(Pair(cx, cy))) {
        return false
      }
    }

    return true
  }

  /**
   * Helper to check if player/NPC has enough manas for a spell,
   * accounting for unlimited elemental staves equipped.
   */
  fun hasManasForSpell(
    spell: SpellDefinition,
    inventory: List<Pair<String, Long>>,
    equippedWeaponId: String?
  ): Boolean {
    val unlimitedMana = when (equippedWeaponId) {
      "staff_of_air" -> "air_mana"
      "staff_of_water" -> "water_mana"
      "staff_of_earth" -> "earth_mana"
      "staff_of_fire" -> "fire_mana"
      else -> null
    }

    val invMap = inventory.associate { it.first to it.second }

    for ((manaId, reqQty) in spell.manasRequired) {
      if (manaId == unlimitedMana) continue
      val available = invMap[manaId] ?: 0L
      if (available < reqQty) return false
    }

    return true
  }

  /**
   * Consumes manas required for a spell (ignoring staff infinite manas).
   */
  fun getManasToDeduct(
    spell: SpellDefinition,
    equippedWeaponId: String?
  ): Map<String, Int> {
    val unlimitedMana = when (equippedWeaponId) {
      "staff_of_air" -> "air_mana"
      "staff_of_water" -> "water_mana"
      "staff_of_earth" -> "earth_mana"
      "staff_of_fire" -> "fire_mana"
      else -> null
    }

    return spell.manasRequired.filter { (manaId, _) -> manaId != unlimitedMana }
  }
}
