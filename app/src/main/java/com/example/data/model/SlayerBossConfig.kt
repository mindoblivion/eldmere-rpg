package com.example.data.model

data class SlayerTaskConfig(
  val monsterGroupId: String,
  val displayName: String,
  val minKills: Int,
  val maxKills: Int,
  val weight: Int,
  val levelReq: Int = 1,
  val combatReq: Int = 1,
  val location: String,
  val matchingNpcIds: List<String>,
  val iconEmoji: String = "💀"
)

data class SlayerRewardShopItem(
  val id: String,
  val name: String,
  val description: String,
  val pointsCost: Int,
  val iconEmoji: String,
  val requiresDefence: Int = 1,
  val requiresSlayer: Int = 1,
  val itemId: String? = null
)

object SlayerConfig {
  val TASKS: List<SlayerTaskConfig> = listOf(
    SlayerTaskConfig(
      monsterGroupId = "chickens",
      displayName = "Chickens",
      minKills = 15,
      maxKills = 30,
      weight = 6,
      levelReq = 1,
      combatReq = 1,
      location = "Brindle Farm Coop",
      matchingNpcIds = listOf("chicken", "chicken_1", "chicken_2", "chicken_3", "chicken_4", "chicken_5"),
      iconEmoji = "🐔"
    ),
    SlayerTaskConfig(
      monsterGroupId = "cows",
      displayName = "Cows",
      minKills = 15,
      maxKills = 30,
      weight = 6,
      levelReq = 1,
      combatReq = 1,
      location = "Brindle Pasture",
      matchingNpcIds = listOf("cow", "cow_1", "cow_2", "cow_3", "cow_4", "cow_5"),
      iconEmoji = "🐄"
    ),
    SlayerTaskConfig(
      monsterGroupId = "giant_rats",
      displayName = "Giant Rats",
      minKills = 20,
      maxKills = 40,
      weight = 6,
      levelReq = 1,
      combatReq = 1,
      location = "Brindle Riverbank",
      matchingNpcIds = listOf("giant_rat", "giant_rat_1", "giant_rat_2", "rat"),
      iconEmoji = "🐀"
    ),
    SlayerTaskConfig(
      monsterGroupId = "goblins",
      displayName = "Goblins",
      minKills = 20,
      maxKills = 40,
      weight = 8,
      levelReq = 1,
      combatReq = 1,
      location = "South Goblin Camp",
      matchingNpcIds = listOf("goblin", "goblin_1", "goblin_2", "goblin_3", "goblin_4"),
      iconEmoji = "🧌"
    ),
    SlayerTaskConfig(
      monsterGroupId = "cave_bats",
      displayName = "Cave Bats",
      minKills = 20,
      maxKills = 40,
      weight = 7,
      levelReq = 1,
      combatReq = 5,
      location = "Northern Rocks",
      matchingNpcIds = listOf("cave_bat", "cave_bat_1", "cave_bat_2", "cave_bat_3", "cave_bat_4"),
      iconEmoji = "🦇"
    ),
    SlayerTaskConfig(
      monsterGroupId = "poachers",
      displayName = "Poachers",
      minKills = 15,
      maxKills = 30,
      weight = 6,
      levelReq = 1,
      combatReq = 10,
      location = "Northern Forest Edge",
      matchingNpcIds = listOf("poacher", "poacher_1", "poacher_2", "poacher_3"),
      iconEmoji = "🏹"
    ),
    SlayerTaskConfig(
      monsterGroupId = "hedge_mages",
      displayName = "Hedge Mages",
      minKills = 15,
      maxKills = 30,
      weight = 6,
      levelReq = 1,
      combatReq = 10,
      location = "East River Bank",
      matchingNpcIds = listOf("hedge_mage", "hedge_mage_1", "hedge_mage_2", "hedge_mage_3"),
      iconEmoji = "🧙"
    ),
    SlayerTaskConfig(
      monsterGroupId = "skeletons",
      displayName = "Skeletons",
      minKills = 25,
      maxKills = 45,
      weight = 8,
      levelReq = 10,
      combatReq = 20,
      location = "West Brindle Graveyard",
      matchingNpcIds = listOf("skeleton", "skeleton_1", "skeleton_2", "skeleton_3"),
      iconEmoji = "💀"
    ),
    SlayerTaskConfig(
      monsterGroupId = "dark_acolytes",
      displayName = "Dark Acolytes",
      minKills = 15,
      maxKills = 30,
      weight = 5,
      levelReq = 15,
      combatReq = 20,
      location = "West Graveyard Crypts",
      matchingNpcIds = listOf("dark_acolyte", "dark_acolyte_1", "dark_acolyte_2"),
      iconEmoji = "🧙‍♂️"
    )
  )

  val REWARD_SHOP: List<SlayerRewardShopItem> = listOf(
    SlayerRewardShopItem(
      id = "slayer_ring",
      name = "Slayer ring",
      description = "A ring that displays current slayer assignment and kills remaining on hover.",
      pointsCost = 100,
      iconEmoji = "💍",
      itemId = "slayer_ring"
    ),
    SlayerRewardShopItem(
      id = "slayer_helm",
      name = "Slayer helm",
      description = "Grants +10% Melee accuracy and damage bonus when fighting your active Slayer task monster. Requires 10 Defence & 10 Slayer.",
      pointsCost = 400,
      iconEmoji = "🪖",
      requiresDefence = 10,
      requiresSlayer = 10,
      itemId = "slayer_helm"
    ),
    SlayerRewardShopItem(
      id = "block_task_slot",
      name = "Block a task slot",
      description = "Permanently unlocks 1 block slot (up to 3 slots) to prevent unwanted monsters from being assigned by Slayer Masters.",
      pointsCost = 50,
      iconEmoji = "🚫"
    )
  )

  /**
   * Required Slayer level to attack monsters
   */
  fun getRequiredSlayerLevel(npcKey: String): Int {
    val key = npcKey.lowercase()
    return when {
      key.contains("goblin_minion") -> 20
      key.contains("dark_acolyte") -> 15
      key.contains("skeleton") -> 10
      key.contains("cave_bat") -> 1
      else -> 1
    }
  }

  /**
   * Generates a new task for the player from eligible weighted tasks.
   * Can't get the same task twice in a row.
   */
  fun assignRandomTask(
    playerSlayerLevel: Int,
    playerCombatLevel: Int,
    blockedTaskGroupIds: Set<String>,
    lastTaskGroupId: String?
  ): Pair<SlayerTaskConfig, Int>? {
    val eligible = TASKS.filter { task ->
      task.levelReq <= playerSlayerLevel &&
      task.combatReq <= playerCombatLevel &&
      task.monsterGroupId !in blockedTaskGroupIds &&
      task.monsterGroupId != lastTaskGroupId
    }

    if (eligible.isEmpty()) {
      // Fallback without lastTaskGroupId filter if no other eligible tasks
      val fallback = TASKS.filter { task ->
        task.levelReq <= playerSlayerLevel &&
        task.combatReq <= playerCombatLevel &&
        task.monsterGroupId !in blockedTaskGroupIds
      }
      if (fallback.isEmpty()) return null
      val totalWeight = fallback.sumOf { it.weight }
      var roll = (1..totalWeight).random()
      for (task in fallback) {
        roll -= task.weight
        if (roll <= 0) {
          val killCount = (task.minKills..task.maxKills).random()
          return Pair(task, killCount)
        }
      }
      val chosen = fallback.random()
      return Pair(chosen, (chosen.minKills..chosen.maxKills).random())
    }

    val totalWeight = eligible.sumOf { it.weight }
    var roll = (1..totalWeight).random()
    for (task in eligible) {
      roll -= task.weight
      if (roll <= 0) {
        val killCount = (task.minKills..task.maxKills).random()
        return Pair(task, killCount)
      }
    }
    val chosen = eligible.random()
    return Pair(chosen, (chosen.minKills..chosen.maxKills).random())
  }

  /**
   * Calculate Slayer points reward on task completion:
   * 10 points base, 30 points on every 10th task streak, 50 points on every 50th task streak.
   */
  fun calculatePointsReward(newStreak: Int): Int {
    return when {
      newStreak % 50 == 0 -> 50
      newStreak % 10 == 0 -> 30
      else -> 10
    }
  }
}

// ----------------------------------------------------
// BOSS MECHANICS & CONFIGURATION
// ----------------------------------------------------

sealed class AoEPattern {
  data class RandomTargetTiles(val count: Int) : AoEPattern()
  data class RingAroundBoss(val radius: Int) : AoEPattern()
}

sealed class BossAbilityAction {
  data class Summon(
    val minionId: String,
    val name: String,
    val count: Int,
    val maxAlive: Int,
    val hp: Int,
    val maxHit: Int,
    val combatLvl: Int,
    val slayerReq: Int
  ) : BossAbilityAction()

  data class TelegraphedAoE(
    val name: String,
    val pattern: AoEPattern,
    val damageMin: Int,
    val damageMax: Int,
    val telegraphTicks: Int,
    val warningText: String
  ) : BossAbilityAction()

  data class StyleSwitch(
    val warningText: String,
    val newStyle: String // "MELEE" or "RANGED"
  ) : BossAbilityAction()

  data class Enrage(
    val attackSpeedTicks: Int,
    val damageMultiplier: Float,
    val warningText: String
  ) : BossAbilityAction()
}

data class BossAbilityRule(
  val intervalTicks: Int,
  val ability: BossAbilityAction
)

data class BossPhaseConfig(
  val phaseNumber: Int,
  val name: String,
  val hpThresholdPercent: Float, // e.g. 1.0f for Phase 1, 0.6f for Phase 2, 0.3f for Phase 3
  val defaultAttackStyle: String,
  val attackSpeedTicks: Int,
  val maxHit: Int,
  val phaseEnterMessage: String,
  val abilities: List<BossAbilityRule>
)

data class BossLairConfig(
  val id: String,
  val name: String,
  val combatLevel: Int,
  val maxHp: Int,
  val respawnTicks: Int = 60,
  val requiredCombatLevel: Int = 20,
  val requiredQuestId: String = "goblin_trouble",
  val arenaSize: Int = 25,
  val spawnTileX: Int = 12,
  val spawnTileY: Int = 12,
  val phases: List<BossPhaseConfig>
)

data class ActiveDangerTelegraph(
  val id: Long = System.nanoTime(),
  val tiles: List<Pair<Int, Int>>,
  var remainingTicks: Int,
  val totalTicks: Int,
  val damageMin: Int,
  val damageMax: Int,
  val name: String
)

object GrimjawBossConfig {
  val LAIR: BossLairConfig = BossLairConfig(
    id = "boss_grimjaw",
    name = "Grimjaw, the Goblin Warlord",
    combatLevel = 45,
    maxHp = 150,
    respawnTicks = 60,
    requiredCombatLevel = 20,
    requiredQuestId = "goblin_trouble",
    arenaSize = 25,
    spawnTileX = 12,
    spawnTileY = 12,
    phases = listOf(
      // Phase 1 (100% -> 60% HP)
      BossPhaseConfig(
        phaseNumber = 1,
        name = "Warlord's Might",
        hpThresholdPercent = 1.0f,
        defaultAttackStyle = "MELEE",
        attackSpeedTicks = 5,
        maxHit = 12,
        phaseEnterMessage = "Grimjaw, the Goblin Warlord roars and raises his massive spiked club!",
        abilities = listOf(
          // "War cry" every 20 ticks -> summons 2 goblin minions (max 4 alive)
          BossAbilityRule(
            intervalTicks = 20,
            ability = BossAbilityAction.Summon(
              minionId = "goblin_minion",
              name = "Goblin Minion",
              count = 2,
              maxAlive = 4,
              hp = 10,
              maxHit = 3,
              combatLvl = 5,
              slayerReq = 20
            )
          )
        )
      ),
      // Phase 2 (60% -> 30% HP)
      BossPhaseConfig(
        phaseNumber = 2,
        name = "Rock Barrage & Ranged Assault",
        hpThresholdPercent = 0.6f,
        defaultAttackStyle = "MELEE",
        attackSpeedTicks = 5,
        maxHit = 12,
        phaseEnterMessage = "Grimjaw enters Phase 2! He stomps the ground and prepares rock throws!",
        abilities = listOf(
          // "Rock throw" every 12 ticks -> telegraphs 3 marked tiles for 2 ticks (10-15 damage)
          BossAbilityRule(
            intervalTicks = 12,
            ability = BossAbilityAction.TelegraphedAoE(
              name = "Rock Throw",
              pattern = AoEPattern.RandomTargetTiles(count = 3),
              damageMin = 10,
              damageMax = 15,
              telegraphTicks = 2,
              warningText = "Grimjaw hurls massive boulders from above! Watch the ground!"
            )
          )
        )
      ),
      // Phase 3 (< 30% HP)
      BossPhaseConfig(
        phaseNumber = 3,
        name = "Enraged Ground Slam",
        hpThresholdPercent = 0.3f,
        defaultAttackStyle = "MELEE",
        attackSpeedTicks = 4,
        maxHit = 14, // +20% damage
        phaseEnterMessage = "Grimjaw becomes ENRAGED! His attack speed increases and he readies his war bow!",
        abilities = listOf(
          // "Ground slam" every 16 ticks -> telegraphs ring radius 2 for 3 ticks (12-18 damage)
          BossAbilityRule(
            intervalTicks = 16,
            ability = BossAbilityAction.TelegraphedAoE(
              name = "Ground Slam",
              pattern = AoEPattern.RingAroundBoss(radius = 2),
              damageMin = 12,
              damageMax = 18,
              telegraphTicks = 3,
              warningText = "Grimjaw charges a devastating Ground Slam! Move away from the inner ring!"
            )
          )
        )
      )
    )
  )
}
