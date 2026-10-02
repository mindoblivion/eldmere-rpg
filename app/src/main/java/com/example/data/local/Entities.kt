package com.example.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "player_profile")
data class PlayerProfileEntity(
  @PrimaryKey val id: Int = 1,
  val playerName: String = "EldorathHero",
  val gender: String = "Male",
  val skinColor: String = "Standard",
  val hairStyle: Int = 1,
  val hairColor: String = "Dark Brown",
  val topColor: String = "Brown",
  val legsColor: String = "Khaki",
  val accountType: String = "Main", // "Main", "Ironman", "Hardcore Ironman", "Ultimate Ironman"
  val characterClass: String = "Warrior", // "Warrior", "Mage", "Ranger"
  val characterTrait: String = "Vanguard's Might",
  val isTutorialCompleted: Boolean = false,
  val tutorialStep: Int = 0,
  val currentHp: Int = 99,
  val maxHp: Int = 99,
  val currentPrayer: Int = 99,
  val maxPrayer: Int = 99,
  val specialAttackEnergy: Int = 100,
  val runEnergy: Int = 100,
  val coins: Long = 250_000_000L,
  val bloodMoney: Long = 1_500L,
  val donorPoints: Int = 50,
  val totalBossKills: Int = 0,
  val totalDeaths: Int = 0,
  val activeCombatStyle: String = "ACCURATE",
  val activeOverhead: String = "NONE",
  val isSpecialAttackEnabled: Boolean = false,
  val currentZone: String = "tutorial_island",
  val questProgressData: String = "{}"
)

@Entity(tableName = "inventory_items")
data class InventoryItemEntity(
  @PrimaryKey val slotIndex: Int, // 0..27 for 28 inventory spaces
  val itemId: String,
  val amount: Long,
)

@Entity(tableName = "equipped_items")
data class EquippedItemEntity(
  @PrimaryKey val slotName: String, // HEAD, BODY, WEAPON, etc.
  val itemId: String,
)

@Entity(tableName = "skills")
data class SkillEntity(
  @PrimaryKey val skillName: String,
  val level: Int,
  val currentXp: Long,
)

@Entity(tableName = "collection_log")
data class CollectionLogEntity(
  @PrimaryKey val key: String, // "$bossId-$itemId"
  val bossId: String,
  val itemId: String,
  val count: Int,
)

@Entity(tableName = "server_settings")
data class ServerSettingsEntity(
  @PrimaryKey val id: Int = 1,
  val xpMultiplier: Int = 50,
  val dropRateMultiplier: Float = 2.5f,
  val doubleDropsActive: Boolean = false,
  val wellOfGoodwillDonated: Long = 420_000_000L,
  val wellOfGoodwillGoal: Long = 1_000_000_000L,
  val serverMode: String = "REGULAR",
)

@Entity(tableName = "npc_catalog")
data class NpcCatalogEntity(
  @PrimaryKey val id: String,
  val name: String,
  val combatLevel: Int,
  val maxHp: Int,
  val attackStyle: String,
  val description: String,
  val isBoss: Boolean = false,
  val slayerReq: Int = 1
)

@Entity(tableName = "item_catalog")
data class ItemCatalogEntity(
  @PrimaryKey val id: String,
  val name: String,
  val examine: String,
  val tierName: String,
  val baseValue: Long,
  val isEquippable: Boolean,
  val slotName: String? = null,
  val attackBonus: Int = 0,
  val defenceBonus: Int = 0,
  val strengthBonus: Int = 0,
  val iconEmoji: String = "📦",
  val isConsumable: Boolean = false,
  val healAmount: Int = 0,
  val prayerRestore: Int = 0,
  val boostStat: String? = null,
  val isMysteryBox: Boolean = false,
  val isStackable: Boolean = false,
  val prayerXp: Float = 0f,
  val levelRequirement: Int = 1,
  val skillRequirement: String? = null,
  val attackSlash: Int = 0,
  val attackCrush: Int = 0,
  val attackStab: Int = 0,
  val attackRanged: Int = 0,
  val attackMagic: Int = 0,
  val defenceMelee: Int = 0,
  val defenceRanged: Int = 0,
  val defenceMagic: Int = 0,
  val rangedStrengthBonus: Int = 0,
  val magicDamageBonusPercent: Int = 0,
  val prayerBonus: Int = 0,
  val attackSpeedTicks: Int = 4,
  val specialAttackCost: Int = 0,
  val specialAttackName: String? = null,
  val specialAttackDescription: String? = null,
  val taskBonus: Float = 0f
)

@Entity(tableName = "kill_counts")
data class KillCountEntity(
  @PrimaryKey val monsterId: String,
  val monsterName: String,
  val killCount: Int = 0,
  val bestKillTimeMs: Long = 0L,
  val lastKilledTimestamp: Long = System.currentTimeMillis()
)

@Entity(tableName = "npc_spawns")
data class NpcSpawnEntity(
  @PrimaryKey val spawnId: String,
  val zoneId: String,
  val entityType: String,
  val tileX: Int,
  val tileY: Int,
  val currentHp: Int,
  val maxHp: Int,
  val isDead: Boolean = false,
  val respawnTicksRemaining: Int = 0
)

@Entity(tableName = "world_object_states")
data class WorldObjectStateEntity(
  @PrimaryKey val objectId: String,
  val zoneId: String,
  val tileX: Int,
  val tileY: Int,
  val isDepleted: Boolean = false,
  val respawnTimestamp: Long = 0L
)

@Entity(tableName = "ground_items")
data class GroundItemEntity(
  @PrimaryKey val dropId: String,
  val zoneId: String,
  val tileX: Int,
  val tileY: Int,
  val itemId: String,
  val amount: Long = 1L,
  val droppedTimestamp: Long = System.currentTimeMillis(),
  val isPublic: Boolean = true
)
