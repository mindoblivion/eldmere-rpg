package com.example.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "player_profile")
data class PlayerProfileEntity(
  @PrimaryKey val id: Int = 1,
  val playerName: String = "ImpactLegend",
  val gender: String = "Male",
  val skinColor: String = "Standard",
  val hairStyle: Int = 1,
  val hairColor: String = "Dark Brown",
  val topColor: String = "Brown",
  val legsColor: String = "Khaki",
  val accountType: String = "Main", // "Main", "Ironman", "Hardcore Ironman", "Ultimate Ironman"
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
