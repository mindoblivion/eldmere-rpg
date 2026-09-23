package com.example.data.model

enum class ItemTier(val label: String, val colorHex: Long) {
  COMMON("Common", 0xFF9E9E9E),
  UNCOMMON("Uncommon", 0xFF4CAF50),
  RARE("Rare", 0xFF2196F3),
  LEGENDARY("Legendary", 0xFFFF9800),
  MYTHIC("Mythic (Impact Custom)", 0xFFE040FB),
}

enum class EquipmentSlot {
  HEAD,
  CAPE,
  AMULET,
  WEAPON,
  BODY,
  SHIELD,
  LEGS,
  GLOVES,
  BOOTS,
  RING,
  AMMO,
}

enum class CombatStyle(val title: String) {
  ACCURATE("Accurate (Attack XP)"),
  AGGRESSIVE("Aggressive (Strength XP)"),
  DEFENSIVE("Defensive (Defence XP)"),
  RAPID("Rapid (Ranged XP)"),
  AUTOCAST("Autocast (Magic XP)"),
}

enum class OverheadPrayer(val title: String, val levelReq: Int, val iconName: String) {
  NONE("None", 1, "ic_none"),
  PROTECT_MELEE("Protect from Melee", 43, "ic_prot_melee"),
  PROTECT_MISSILES("Protect from Missiles", 40, "ic_prot_range"),
  PROTECT_MAGIC("Protect from Magic", 37, "ic_prot_magic"),
  SMITE("Smite", 52, "ic_smite"),
  PIETY("Piety (+20% Atk/Str)", 70, "ic_piety"),
  RIGOUR("Rigour (+20% Range)", 74, "ic_rigour"),
  AUGURY("Augury (+25% Magic)", 77, "ic_augury"),
}

data class OsrsXpDropEvent(
  val id: Long = System.currentTimeMillis() + (0..9999).random(),
  val skillName: String,
  val xpAmount: Long,
  val timestamp: Long = System.currentTimeMillis()
)

data class ItemDefinition(
  val id: String,
  val name: String,
  val examine: String,
  val tier: ItemTier,
  val baseValue: Long,
  val slot: EquipmentSlot? = null,
  val isEquippable: Boolean = slot != null,
  val isConsumable: Boolean = false,
  val healAmount: Int = 0,
  val prayerRestore: Int = 0,
  val boostStat: String? = null,
  val isMysteryBox: Boolean = false,
  // Equipment stats
  val attackSlash: Int = 0,
  val attackCrush: Int = 0,
  val attackStab: Int = 0,
  val attackRanged: Int = 0,
  val attackMagic: Int = 0,
  val defenceMelee: Int = 0,
  val defenceRanged: Int = 0,
  val defenceMagic: Int = 0,
  val strengthBonus: Int = 0,
  val rangedStrengthBonus: Int = 0,
  val magicDamageBonusPercent: Int = 0,
  val prayerBonus: Int = 0,
  val attackSpeedTicks: Int = 4, // 4 ticks = 2.4s (standard scimitar/whip)
  val specialAttackCost: Int = 0, // e.g. 50% for DDS, 50% for AGS
  val specialAttackName: String? = null,
  val specialAttackDescription: String? = null,
  val iconEmoji: String = "⚔️",
)

data class DropItem(
  val itemId: String,
  val minQty: Int = 1,
  val maxQty: Int = 1,
  val rateDenominator: Int, // 1 in X (e.g. 64 means 1/64)
  val isRareBroadcast: Boolean = false,
)

data class BossPhase(
  val name: String,
  val hpThresholdPercent: Float,
  val mechanicDescription: String,
  val attackStyle: String,
  val overheadWarning: String? = null,
)

data class BossDefinition(
  val id: String,
  val name: String,
  val combatLevel: Int,
  val maxHp: Int,
  val attackSpeedTicks: Int,
  val maxHit: Int,
  val attackStyle: String,
  val description: String,
  val bannerEmoji: String,
  val phases: List<BossPhase>,
  val dropTable: List<DropItem>,
  val bloodMoneyReward: Int,
  val slayerXpReward: Int,
)

enum class HitsplatType {
  DAMAGE,           // Classic OSRS Red splat (standard hit)
  PRAYER_BLOCKED,   // Classic OSRS Blue splat (prayer-mitigated / blocked damage)
  MISS,             // Classic OSRS Blue splat (0 damage miss)
  POISON,           // Emerald green splat
  VENOM,            // Dark teal splat
  SPECIAL_CRIT,     // Radiant amber-gold splat
  HEAL              // Amethyst purple / emerald heal splat (+HP)
}

data class Hitsplat(
  val id: Long = System.nanoTime(),
  val damage: Int,
  val isTargetPlayer: Boolean = false,
  val isMaxHit: Boolean = false,
  val isHeal: Boolean = false,
  val isSpecial: Boolean = false,
  val isPrayerBlocked: Boolean = false,
  val type: HitsplatType = when {
    isPrayerBlocked -> HitsplatType.PRAYER_BLOCKED
    isHeal -> HitsplatType.HEAL
    isSpecial || isMaxHit -> HitsplatType.SPECIAL_CRIT
    damage == 0 -> HitsplatType.MISS
    else -> HitsplatType.DAMAGE
  },
  val tileX: Float = 0f,
  val tileY: Float = 0f,
  val offsetX: Float = 0f,
  val timestamp: Long = System.currentTimeMillis(),
)

data class CombatLogEntry(
  val id: Long = System.nanoTime(),
  val text: String,
  val colorHex: Long = 0xFFFFFFFF,
)

data class WorldGroundItem(
  val id: String = java.util.UUID.randomUUID().toString(),
  val itemId: String,
  val name: String,
  val qty: Long = 1L,
  val tileX: Int,
  val tileY: Int,
  val valueCoins: Long = 1000L,
  val isValuable: Boolean = false,
  val isBeam: Boolean = false
)

data class SkillProgress(
  val skillName: String,
  val iconEmoji: String,
  val level: Int,
  val currentXp: Long,
) {
  val xpForNextLevel: Long
    get() = getXpForLevel(level + 1)

  val xpForCurrentLevel: Long
    get() = getXpForLevel(level)

  val progressPercent: Float
    get() {
      if (level >= 99) return 1.0f
      val currentInLevel = currentXp - xpForCurrentLevel
      val neededForLevel = xpForNextLevel - xpForCurrentLevel
      return (currentInLevel.toFloat() / neededForLevel.coerceAtLeast(1L).toFloat()).coerceIn(0f, 1f)
    }

  companion object {
    fun getXpForLevel(level: Int): Long {
      if (level <= 1) return 0L
      var points = 0.0
      var output = 0L
      for (lvl in 1 until level) {
        points += Math.floor(lvl + 300.0 * Math.pow(2.0, lvl / 7.0))
        output = Math.floor(points / 4.0).toLong()
      }
      return output
    }

    fun getLevelForXp(xp: Long): Int {
      for (lvl in 99 downTo 1) {
        if (xp >= getXpForLevel(lvl)) return lvl
      }
      return 1
    }
  }
}
