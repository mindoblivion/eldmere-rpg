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
  val runesRequired: Map<String, Int>,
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
      runesRequired = mapOf("air_rune" to 1, "mind_rune" to 1),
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
      runesRequired = mapOf("air_rune" to 1, "water_rune" to 1, "mind_rune" to 1),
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
      runesRequired = mapOf("air_rune" to 1, "earth_rune" to 2, "mind_rune" to 1),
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
      runesRequired = mapOf("air_rune" to 2, "fire_rune" to 3, "mind_rune" to 1),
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
      runesRequired = mapOf("nature_rune" to 1, "fire_rune" to 3),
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
      runesRequired = mapOf("law_rune" to 1, "air_rune" to 1, "earth_rune" to 1),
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
    var x = x0
    var y = y0
    var n = 1 + dx + dy
    val xInc = if (x1 > x0) 1 else -1
    val yInc = if (y1 > y0) 1 else -1
    var error = dx - dy

    dx *= 2
    dy *= 2

    while (n > 0) {
      // Don't check the start or end tiles for blocking
      if ((x != x0 || y != y0) && (x != x1 || y != y1)) {
        if (blockedTiles.contains(Pair(x, y))) {
          return false
        }
      }

      if (error > 0) {
        x += xInc
        error -= dy
      } else if (error < 0) {
        y += yInc
        error += dx
      } else {
        // Diagonal step
        x += xInc
        y += yInc
        error += dx - dy
        n--
      }
      n--
    }

    return true
  }

  /**
   * Helper to check if player/NPC has enough runes for a spell,
   * accounting for unlimited elemental staves equipped.
   */
  fun hasRunesForSpell(
    spell: SpellDefinition,
    inventory: List<Pair<String, Long>>,
    equippedWeaponId: String?
  ): Boolean {
    val unlimitedRune = when (equippedWeaponId) {
      "staff_of_air" -> "air_rune"
      "staff_of_water" -> "water_rune"
      "staff_of_earth" -> "earth_rune"
      "staff_of_fire" -> "fire_rune"
      else -> null
    }

    val invMap = inventory.associate { it.first to it.second }

    for ((runeId, reqQty) in spell.runesRequired) {
      if (runeId == unlimitedRune) continue
      val available = invMap[runeId] ?: 0L
      if (available < reqQty) return false
    }

    return true
  }

  /**
   * Consumes runes required for a spell (ignoring staff infinite runes).
   */
  fun getRunesToDeduct(
    spell: SpellDefinition,
    equippedWeaponId: String?
  ): Map<String, Int> {
    val unlimitedRune = when (equippedWeaponId) {
      "staff_of_air" -> "air_rune"
      "staff_of_water" -> "water_rune"
      "staff_of_earth" -> "earth_rune"
      "staff_of_fire" -> "fire_rune"
      else -> null
    }

    return spell.runesRequired.filter { (runeId, _) -> runeId != unlimitedRune }
  }
}
