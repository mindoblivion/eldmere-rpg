package com.example.data.model

enum class PrayerGroup {
  DEFENCE,
  STRENGTH,
  ATTACK,
  RANGED,
  MAGIC,
  RESTORE,
  HEAL,
  PROTECT_ITEM,
  PROTECTION
}

data class PrayerStatBoost(
  val stat: String, // "Attack", "Strength", "Defence", "Ranged", "Magic"
  val multiplier: Float
)

data class PrayerDefinition(
  val id: String,
  val name: String,
  val levelReq: Int,
  val drainRate: Int, // Points drained per minute at 0 prayer bonus
  val group: PrayerGroup,
  val boosts: List<PrayerStatBoost> = emptyList(),
  val overhead: OverheadPrayer = OverheadPrayer.NONE,
  val description: String,
  val iconEmoji: String
)

object PrayerConfig {

  val PRAYERS: List<PrayerDefinition> = listOf(
    PrayerDefinition(
      id = "thick_skin",
      name = "Thick Skin",
      levelReq = 1,
      drainRate = 3,
      group = PrayerGroup.DEFENCE,
      boosts = listOf(PrayerStatBoost("Defence", 1.05f)),
      description = "Increases your Defence by 5%.",
      iconEmoji = "🛡️"
    ),
    PrayerDefinition(
      id = "burst_of_strength",
      name = "Burst of Strength",
      levelReq = 4,
      drainRate = 3,
      group = PrayerGroup.STRENGTH,
      boosts = listOf(PrayerStatBoost("Strength", 1.05f)),
      description = "Increases your Strength by 5%.",
      iconEmoji = "💪"
    ),
    PrayerDefinition(
      id = "clarity_of_thought",
      name = "Clarity of Thought",
      levelReq = 7,
      drainRate = 3,
      group = PrayerGroup.ATTACK,
      boosts = listOf(PrayerStatBoost("Attack", 1.05f)),
      description = "Increases your Attack by 5%.",
      iconEmoji = "🎯"
    ),
    PrayerDefinition(
      id = "sharp_eye",
      name = "Sharp Eye",
      levelReq = 8,
      drainRate = 3,
      group = PrayerGroup.RANGED,
      boosts = listOf(
        PrayerStatBoost("Ranged", 1.05f),
        PrayerStatBoost("RangedStrength", 1.05f)
      ),
      description = "Increases your Ranged accuracy and damage by 5%.",
      iconEmoji = "🏹"
    ),
    PrayerDefinition(
      id = "mystic_will",
      name = "Mystic Will",
      levelReq = 9,
      drainRate = 3,
      group = PrayerGroup.MAGIC,
      boosts = listOf(
        PrayerStatBoost("Magic", 1.05f),
        PrayerStatBoost("MagicDefence", 1.05f)
      ),
      description = "Increases your Magic accuracy and defence by 5%.",
      iconEmoji = "🧙"
    ),
    PrayerDefinition(
      id = "rock_skin",
      name = "Rock Skin",
      levelReq = 10,
      drainRate = 6,
      group = PrayerGroup.DEFENCE,
      boosts = listOf(PrayerStatBoost("Defence", 1.10f)),
      description = "Increases your Defence by 10%.",
      iconEmoji = "🪨"
    ),
    PrayerDefinition(
      id = "superhuman_strength",
      name = "Superhuman Strength",
      levelReq = 13,
      drainRate = 6,
      group = PrayerGroup.STRENGTH,
      boosts = listOf(PrayerStatBoost("Strength", 1.10f)),
      description = "Increases your Strength by 10%.",
      iconEmoji = "💥"
    ),
    PrayerDefinition(
      id = "improved_reflexes",
      name = "Improved Reflexes",
      levelReq = 16,
      drainRate = 6,
      group = PrayerGroup.ATTACK,
      boosts = listOf(PrayerStatBoost("Attack", 1.10f)),
      description = "Increases your Attack by 10%.",
      iconEmoji = "⚡"
    ),
    PrayerDefinition(
      id = "rapid_restore",
      name = "Rapid Restore",
      levelReq = 19,
      drainRate = 1,
      group = PrayerGroup.RESTORE,
      description = "Doubles the restore rate of drained stats.",
      iconEmoji = "⏳"
    ),
    PrayerDefinition(
      id = "rapid_heal",
      name = "Rapid Heal",
      levelReq = 22,
      drainRate = 1,
      group = PrayerGroup.HEAL,
      description = "Doubles the restore rate of Hitpoints.",
      iconEmoji = "❤️"
    ),
    PrayerDefinition(
      id = "protect_item",
      name = "Protect Item",
      levelReq = 25,
      drainRate = 1,
      group = PrayerGroup.PROTECT_ITEM,
      description = "Keep 1 extra item on death.",
      iconEmoji = "🛡️"
    ),
    PrayerDefinition(
      id = "hawk_eye",
      name = "Hawk Eye",
      levelReq = 26,
      drainRate = 6,
      group = PrayerGroup.RANGED,
      boosts = listOf(
        PrayerStatBoost("Ranged", 1.10f),
        PrayerStatBoost("RangedStrength", 1.10f)
      ),
      description = "Increases your Ranged accuracy and damage by 10%.",
      iconEmoji = "🦅"
    ),
    PrayerDefinition(
      id = "mystic_lore",
      name = "Mystic Lore",
      levelReq = 27,
      drainRate = 6,
      group = PrayerGroup.MAGIC,
      boosts = listOf(
        PrayerStatBoost("Magic", 1.10f),
        PrayerStatBoost("MagicDefence", 1.10f)
      ),
      description = "Increases your Magic accuracy and defence by 10%.",
      iconEmoji = "🔮"
    ),
    PrayerDefinition(
      id = "steel_skin",
      name = "Steel Skin",
      levelReq = 28,
      drainRate = 12,
      group = PrayerGroup.DEFENCE,
      boosts = listOf(PrayerStatBoost("Defence", 1.15f)),
      description = "Increases your Defence by 15%.",
      iconEmoji = "🛡️"
    ),
    PrayerDefinition(
      id = "ultimate_strength",
      name = "Ultimate Strength",
      levelReq = 31,
      drainRate = 12,
      group = PrayerGroup.STRENGTH,
      boosts = listOf(PrayerStatBoost("Strength", 1.15f)),
      description = "Increases your Strength by 15%.",
      iconEmoji = "💪"
    ),
    PrayerDefinition(
      id = "incredible_reflexes",
      name = "Incredible Reflexes",
      levelReq = 34,
      drainRate = 12,
      group = PrayerGroup.ATTACK,
      boosts = listOf(PrayerStatBoost("Attack", 1.15f)),
      description = "Increases your Attack by 15%.",
      iconEmoji = "🎯"
    ),
    PrayerDefinition(
      id = "protect_from_magic",
      name = "Protect from Magic",
      levelReq = 37,
      drainRate = 12,
      group = PrayerGroup.PROTECTION,
      overhead = OverheadPrayer.PROTECT_MAGIC,
      description = "Protects against magical attacks (100% damage reduction from monsters).",
      iconEmoji = "🔮"
    ),
    PrayerDefinition(
      id = "protect_from_missiles",
      name = "Protect from Missiles",
      levelReq = 40,
      drainRate = 12,
      group = PrayerGroup.PROTECTION,
      overhead = OverheadPrayer.PROTECT_MISSILES,
      description = "Protects against ranged attacks (100% damage reduction from monsters).",
      iconEmoji = "🏹"
    ),
    PrayerDefinition(
      id = "protect_from_melee",
      name = "Protect from Melee",
      levelReq = 43,
      drainRate = 12,
      group = PrayerGroup.PROTECTION,
      overhead = OverheadPrayer.PROTECT_MELEE,
      description = "Protects against melee attacks (100% damage reduction from monsters).",
      iconEmoji = "🗡️"
    ),
    PrayerDefinition(
      id = "smite",
      name = "Smite",
      levelReq = 52,
      drainRate = 18,
      group = PrayerGroup.PROTECTION,
      overhead = OverheadPrayer.SMITE,
      description = "Drains 1/4 of damage dealt from your opponent's Prayer points.",
      iconEmoji = "💀"
    ),
    PrayerDefinition(
      id = "piety",
      name = "Piety",
      levelReq = 70,
      drainRate = 24,
      group = PrayerGroup.DEFENCE,
      boosts = listOf(
        PrayerStatBoost("Defence", 1.25f),
        PrayerStatBoost("Strength", 1.23f),
        PrayerStatBoost("Attack", 1.20f)
      ),
      overhead = OverheadPrayer.PIETY,
      description = "Increases Defence by 25%, Strength by 23%, and Attack by 20%.",
      iconEmoji = "✨"
    ),
    PrayerDefinition(
      id = "rigour",
      name = "Rigour",
      levelReq = 74,
      drainRate = 24,
      group = PrayerGroup.RANGED,
      boosts = listOf(
        PrayerStatBoost("Ranged", 1.20f),
        PrayerStatBoost("RangedStrength", 1.23f),
        PrayerStatBoost("Defence", 1.25f)
      ),
      overhead = OverheadPrayer.RIGOUR,
      description = "Increases Ranged accuracy by 20%, Ranged damage by 23%, and Defence by 25%.",
      iconEmoji = "🦅"
    ),
    PrayerDefinition(
      id = "augury",
      name = "Augury",
      levelReq = 77,
      drainRate = 24,
      group = PrayerGroup.MAGIC,
      boosts = listOf(
        PrayerStatBoost("Magic", 1.25f),
        PrayerStatBoost("MagicDefence", 1.25f),
        PrayerStatBoost("Defence", 1.25f)
      ),
      overhead = OverheadPrayer.AUGURY,
      description = "Increases Magic accuracy by 25%, Magic defence by 25%, and Defence by 25%.",
      iconEmoji = "🦉"
    )
  )

  private val PRAYERS_BY_ID = PRAYERS.associateBy { it.id }

  fun getPrayer(id: String): PrayerDefinition? = PRAYERS_BY_ID[id]

  /**
   * Reads the active prayer multiplier for any stat dynamically from config data.
   */
  fun getStatMultiplier(activePrayerIds: Set<String>, statName: String): Float {
    var multiplier = 1.0f
    for (id in activePrayerIds) {
      val def = PRAYERS_BY_ID[id] ?: continue
      for (boost in def.boosts) {
        if (boost.stat.equals(statName, ignoreCase = true)) {
          multiplier = maxOf(multiplier, boost.multiplier)
        }
      }
    }
    return multiplier
  }

  /**
   * Resolves the active overhead prayer icon from active prayers.
   */
  fun getOverheadForPrayers(activePrayerIds: Set<String>): OverheadPrayer {
    for (id in activePrayerIds) {
      val def = PRAYERS_BY_ID[id] ?: continue
      if (def.overhead != OverheadPrayer.NONE) {
        return def.overhead
      }
    }
    return OverheadPrayer.NONE
  }

  /**
   * Toggles a prayer on or off according to exclusive group rules and level requirements.
   * Returns a Pair of the new set of active prayers and an optional chat message.
   */
  fun togglePrayer(
    activePrayers: Set<String>,
    prayerToToggle: PrayerDefinition,
    prayerLevel: Int
  ): Pair<Set<String>, String?> {
    if (prayerLevel < prayerToToggle.levelReq) {
      return Pair(activePrayers, "You need a Prayer level of ${prayerToToggle.levelReq} to use ${prayerToToggle.name}.")
    }

    if (activePrayers.contains(prayerToToggle.id)) {
      // Toggle off
      val newSet = activePrayers - prayerToToggle.id
      return Pair(newSet, null)
    }

    // Toggle on: filter out conflicting prayers in same group or incompatible combat boost groups
    val newSet = activePrayers.toMutableSet()

    // 1. Remove prayers in the exact same group
    val inSameGroup = PRAYERS.filter { it.group == prayerToToggle.group }.map { it.id }
    newSet.removeAll(inSameGroup.toSet())

    // 2. Incompatible combat style rules (e.g. activating Ranged/Magic removes Melee Atk/Str boosts and vice versa)
    when (prayerToToggle.group) {
      PrayerGroup.RANGED, PrayerGroup.MAGIC -> {
        val meleeBoosts = PRAYERS.filter {
          it.group == PrayerGroup.ATTACK || it.group == PrayerGroup.STRENGTH ||
              (it.id == "piety" || it.id == "chivalry")
        }.map { it.id }
        newSet.removeAll(meleeBoosts.toSet())
        if (prayerToToggle.group == PrayerGroup.RANGED) {
          newSet.removeAll(PRAYERS.filter { it.group == PrayerGroup.MAGIC }.map { it.id }.toSet())
        } else {
          newSet.removeAll(PRAYERS.filter { it.group == PrayerGroup.RANGED }.map { it.id }.toSet())
        }
      }
      PrayerGroup.ATTACK, PrayerGroup.STRENGTH -> {
        val rangedMagicBoosts = PRAYERS.filter {
          it.group == PrayerGroup.RANGED || it.group == PrayerGroup.MAGIC
        }.map { it.id }
        newSet.removeAll(rangedMagicBoosts.toSet())
      }
      else -> {}
    }

    newSet.add(prayerToToggle.id)
    return Pair(newSet, null)
  }
}
