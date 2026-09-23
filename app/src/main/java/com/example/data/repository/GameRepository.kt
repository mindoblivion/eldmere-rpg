package com.example.data.repository

import com.example.data.local.AppDatabase
import com.example.data.local.CollectionLogEntity
import com.example.data.local.EquippedItemEntity
import com.example.data.local.InventoryItemEntity
import com.example.data.local.PlayerProfileEntity
import com.example.data.local.ServerSettingsEntity
import com.example.data.local.SkillEntity
import com.example.data.model.CombatStyle
import com.example.data.model.EquipmentSlot
import com.example.data.model.GameCatalog
import com.example.data.model.ItemDefinition
import com.example.data.model.OverheadPrayer
import com.example.data.model.SkillProgress
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.firstOrNull

class GameRepository(private val db: AppDatabase) {

  val playerProfile: Flow<PlayerProfileEntity?> = db.playerDao().getPlayerProfile()
  val inventoryItems: Flow<List<InventoryItemEntity>> = db.inventoryDao().getAllInventoryItems()
  val equippedItems: Flow<List<EquippedItemEntity>> = db.equipmentDao().getAllEquippedItems()
  val skills: Flow<List<SkillEntity>> = db.skillsDao().getAllSkills()
  val collectionLog: Flow<List<CollectionLogEntity>> = db.collectionLogDao().getCollectionLog()
  val serverSettings: Flow<ServerSettingsEntity?> = db.serverSettingsDao().getServerSettings()

  suspend fun initializeDefaultDataIfEmpty() {
    val existingProfile = db.playerDao().getPlayerProfile().firstOrNull()
    if (existingProfile == null) {
      db.playerDao().updatePlayerProfile(
        PlayerProfileEntity(
          id = 1,
          playerName = "ImpactLegend",
          currentHp = 99,
          maxHp = 99,
          currentPrayer = 99,
          maxPrayer = 99,
          specialAttackEnergy = 100,
          runEnergy = 100,
          coins = 250_000_000L,
          bloodMoney = 1_500L,
          donorPoints = 50,
          totalBossKills = 0,
          totalDeaths = 0,
          activeCombatStyle = "ACCURATE",
          activeOverhead = "NONE",
          isSpecialAttackEnabled = false
        )
      )
    }

    val existingInv = db.inventoryDao().getAllInventoryItems().firstOrNull()
    if (existingInv.isNullOrEmpty()) {
      val starterItems = listOf(
        InventoryItemEntity(0, "scythe_of_vitur_overcharged", 1),
        InventoryItemEntity(1, "twisted_bow_impact", 1),
        InventoryItemEntity(2, "dragon_claws_or", 1),
        InventoryItemEntity(3, "dragon_arrows", 1000),
        InventoryItemEntity(4, "super_combat_potion", 4),
        InventoryItemEntity(5, "saradomin_brew", 4),
        InventoryItemEntity(6, "saradomin_brew", 4),
        InventoryItemEntity(7, "prayer_potion", 4),
        InventoryItemEntity(8, "anglerfish", 10),
        InventoryItemEntity(9, "cooked_shark", 15),
        InventoryItemEntity(10, "impact_mystery_box", 3),
        InventoryItemEntity(11, "casket_50m", 1)
      )
      db.inventoryDao().insertAllSlots(starterItems)
    }

    val existingEquipment = db.equipmentDao().getAllEquippedItems().firstOrNull()
    if (existingEquipment.isNullOrEmpty()) {
      val starterGear = listOf(
        EquippedItemEntity("HEAD", "torva_full_helm"),
        EquippedItemEntity("BODY", "torva_platebody"),
        EquippedItemEntity("LEGS", "torva_platelegs"),
        EquippedItemEntity("WEAPON", "ancient_godsword"),
        EquippedItemEntity("SHIELD", "divine_spirit_shield"),
        EquippedItemEntity("CAPE", "infernal_max_cape"),
        EquippedItemEntity("AMULET", "amulet_of_torture_or"),
        EquippedItemEntity("GLOVES", "ferocious_gloves"),
        EquippedItemEntity("BOOTS", "primordial_boots"),
        EquippedItemEntity("RING", "berserker_ring_i")
      )
      for (gear in starterGear) {
        db.equipmentDao().equipItem(gear)
      }
    }

    val existingSkills = db.skillsDao().getAllSkills().firstOrNull()
    if (existingSkills.isNullOrEmpty()) {
      val skillNames = listOf(
        "Attack", "Strength", "Defence", "Hitpoints",
        "Ranged", "Prayer", "Magic", "Cooking",
        "Woodcutting", "Fishing", "Mining", "Slayer"
      )
      val defaultSkills = skillNames.map { name ->
        val level = if (name in listOf("Attack", "Strength", "Defence", "Hitpoints", "Ranged", "Magic")) 99 else 90
        val xp = SkillProgress.getXpForLevel(level)
        SkillEntity(name, level, xp)
      }
      db.skillsDao().insertAllSkills(defaultSkills)
    }

    val existingSettings = db.serverSettingsDao().getServerSettings().firstOrNull()
    if (existingSettings == null) {
      db.serverSettingsDao().updateServerSettings(
        ServerSettingsEntity(
          id = 1,
          xpMultiplier = 50,
          dropRateMultiplier = 2.5f,
          doubleDropsActive = false,
          wellOfGoodwillDonated = 420_000_000L,
          wellOfGoodwillGoal = 1_000_000_000L,
          serverMode = "REGULAR"
        )
      )
    }
  }

  suspend fun updatePlayerProfile(profile: PlayerProfileEntity) {
    db.playerDao().updatePlayerProfile(profile)
  }

  suspend fun updateVitals(hp: Int, prayer: Int, spec: Int) {
    db.playerDao().updateCombatVitals(hp, prayer, spec)
  }

  suspend fun addCoins(amount: Long) {
    val current = db.playerDao().getPlayerProfile().firstOrNull()?.coins ?: 0L
    db.playerDao().updateCoins((current + amount).coerceAtLeast(0L))
  }

  suspend fun addBloodMoney(amount: Long) {
    val current = db.playerDao().getPlayerProfile().firstOrNull()?.bloodMoney ?: 0L
    db.playerDao().updateBloodMoney((current + amount).coerceAtLeast(0L))
  }

  suspend fun equipItemFromInventory(slotIndex: Int) {
    val invItems = db.inventoryDao().getAllInventoryItems().firstOrNull() ?: return
    val invItem = invItems.find { it.slotIndex == slotIndex } ?: return
    val itemDef = GameCatalog.getItem(invItem.itemId)
    val targetSlot = itemDef.slot ?: return

    val equipped = db.equipmentDao().getAllEquippedItems().firstOrNull() ?: emptyList()
    val currentlyEquippedInSlot = equipped.find { it.slotName == targetSlot.name }

    // Equip target
    db.equipmentDao().equipItem(EquippedItemEntity(targetSlot.name, itemDef.id))

    // If currently wearing something, put it in inventory slot; else clear or decrement
    if (currentlyEquippedInSlot != null) {
      db.inventoryDao().insertOrUpdateSlot(
        InventoryItemEntity(slotIndex, currentlyEquippedInSlot.itemId, 1)
      )
    } else {
      if (invItem.amount > 1) {
        db.inventoryDao().insertOrUpdateSlot(
          InventoryItemEntity(slotIndex, invItem.itemId, invItem.amount - 1)
        )
      } else {
        db.inventoryDao().clearSlot(slotIndex)
      }
    }
  }

  suspend fun unequipItem(slotName: String) {
    val equipped = db.equipmentDao().getAllEquippedItems().firstOrNull() ?: return
    val item = equipped.find { it.slotName == slotName } ?: return
    val invItems = db.inventoryDao().getAllInventoryItems().firstOrNull() ?: emptyList()

    // Find first empty slot (0..27)
    val occupiedSlots = invItems.map { it.slotIndex }.toSet()
    val emptySlot = (0 until 28).firstOrNull { it !in occupiedSlots }

    if (emptySlot != null) {
      db.equipmentDao().unequipSlot(slotName)
      db.inventoryDao().insertOrUpdateSlot(InventoryItemEntity(emptySlot, item.itemId, 1))
    }
  }

  suspend fun addItemToInventory(itemId: String, amount: Long = 1): Boolean {
    val invItems = db.inventoryDao().getAllInventoryItems().firstOrNull() ?: emptyList()
    // If coins or stackable, check if already in inv
    val isStackable = itemId == "coins" || itemId == "blood_money" || itemId == "dragon_arrows"
    if (isStackable) {
      val existing = invItems.find { it.itemId == itemId }
      if (existing != null) {
        db.inventoryDao().insertOrUpdateSlot(
          InventoryItemEntity(existing.slotIndex, itemId, existing.amount + amount)
        )
        return true
      }
    }

    // Otherwise find empty slots
    val occupiedSlots = invItems.map { it.slotIndex }.toSet()
    val emptySlot = (0 until 28).firstOrNull { it !in occupiedSlots }
    if (emptySlot != null) {
      db.inventoryDao().insertOrUpdateSlot(InventoryItemEntity(emptySlot, itemId, amount))
      return true
    }
    return false // Inventory full
  }

  suspend fun removeItemFromInventory(slotIndex: Int, amount: Long = 1) {
    val invItems = db.inventoryDao().getAllInventoryItems().firstOrNull() ?: return
    val item = invItems.find { it.slotIndex == slotIndex } ?: return
    if (item.amount > amount) {
      db.inventoryDao().insertOrUpdateSlot(InventoryItemEntity(slotIndex, item.itemId, item.amount - amount))
    } else {
      db.inventoryDao().clearSlot(slotIndex)
    }
  }

  suspend fun removeSpecificItem(itemId: String, amount: Long = 1): Boolean {
    val invItems = db.inventoryDao().getAllInventoryItems().firstOrNull() ?: return false
    val item = invItems.find { it.itemId == itemId } ?: return false
    if (item.amount >= amount) {
      removeItemFromInventory(item.slotIndex, amount)
      return true
    }
    return false
  }

  suspend fun recordBossDrop(bossId: String, itemId: String) {
    val key = "${bossId}_${itemId}"
    val existing = db.collectionLogDao().getBossCollectionLog(bossId).firstOrNull()
      ?.find { it.key == key }
    val newCount = (existing?.count ?: 0) + 1
    db.collectionLogDao().recordDrop(CollectionLogEntity(key, bossId, itemId, newCount))
  }

  suspend fun addXp(skillName: String, rawXp: Long) {
    val settings = db.serverSettingsDao().getServerSettings().firstOrNull()
    val multiplier = settings?.xpMultiplier ?: 50
    val totalXpToAdd = rawXp * multiplier

    val allSkills = db.skillsDao().getAllSkills().firstOrNull() ?: emptyList()
    val currentSkill = allSkills.find { it.skillName.equals(skillName, ignoreCase = true) }
      ?: SkillEntity(skillName, 1, 0L)

    val newTotalXp = currentSkill.currentXp + totalXpToAdd
    val newLevel = SkillProgress.getLevelForXp(newTotalXp)

    db.skillsDao().insertOrUpdateSkill(
      SkillEntity(currentSkill.skillName, newLevel, newTotalXp)
    )
  }

  suspend fun updateServerSettings(settings: ServerSettingsEntity) {
    db.serverSettingsDao().updateServerSettings(settings)
  }

  suspend fun clearInventory() {
    db.inventoryDao().clearAll()
  }

  suspend fun equipPreset(presetId: String) {
    db.equipmentDao().clearAllEquipment()
    db.inventoryDao().clearAll()

    when (presetId) {
      "TRIBRID_NH" -> {
        db.equipmentDao().equipItem(EquippedItemEntity("HEAD", "ancestral_hat"))
        db.equipmentDao().equipItem(EquippedItemEntity("BODY", "ancestral_robe_top"))
        db.equipmentDao().equipItem(EquippedItemEntity("LEGS", "ancestral_robe_bottom"))
        db.equipmentDao().equipItem(EquippedItemEntity("WEAPON", "toxic_blowpipe"))
        db.equipmentDao().equipItem(EquippedItemEntity("SHIELD", "avernic_defender"))
        db.equipmentDao().equipItem(EquippedItemEntity("CAPE", "infernal_max_cape"))
        db.equipmentDao().equipItem(EquippedItemEntity("AMULET", "amulet_of_torture_or"))
        db.equipmentDao().equipItem(EquippedItemEntity("BOOTS", "primordial_boots"))
        db.equipmentDao().equipItem(EquippedItemEntity("RING", "berserker_ring_i"))

        val inv = listOf(
          InventoryItemEntity(0, "dragon_claws_or", 1),
          InventoryItemEntity(1, "armadyl_godsword", 1),
          InventoryItemEntity(2, "super_combat_potion", 4),
          InventoryItemEntity(3, "sanfew_serum", 4),
          InventoryItemEntity(4, "super_restore", 4),
          InventoryItemEntity(5, "super_restore", 4),
          InventoryItemEntity(6, "saradomin_brew", 4),
          InventoryItemEntity(7, "saradomin_brew", 4),
          InventoryItemEntity(8, "anglerfish", 1),
          InventoryItemEntity(9, "anglerfish", 1),
          InventoryItemEntity(10, "cooked_shark", 1),
          InventoryItemEntity(11, "cooked_shark", 1),
          InventoryItemEntity(12, "cooked_shark", 1),
          InventoryItemEntity(13, "cooked_shark", 1),
          InventoryItemEntity(14, "cooked_shark", 1),
          InventoryItemEntity(15, "cooked_shark", 1),
          InventoryItemEntity(16, "cooked_shark", 1),
          InventoryItemEntity(17, "cooked_shark", 1)
        )
        db.inventoryDao().insertAllSlots(inv)
      }
      "DHAROK_RISK" -> {
        db.equipmentDao().equipItem(EquippedItemEntity("HEAD", "dharok_helm"))
        db.equipmentDao().equipItem(EquippedItemEntity("BODY", "dharok_platebody"))
        db.equipmentDao().equipItem(EquippedItemEntity("LEGS", "dharok_platelegs"))
        db.equipmentDao().equipItem(EquippedItemEntity("WEAPON", "dharok_greataxe"))
        db.equipmentDao().equipItem(EquippedItemEntity("CAPE", "infernal_max_cape"))
        db.equipmentDao().equipItem(EquippedItemEntity("AMULET", "amulet_of_torture_or"))
        db.equipmentDao().equipItem(EquippedItemEntity("BOOTS", "primordial_boots"))
        db.equipmentDao().equipItem(EquippedItemEntity("RING", "berserker_ring_i"))

        val inv = listOf(
          InventoryItemEntity(0, "dragon_claws_or", 1),
          InventoryItemEntity(1, "super_combat_potion", 4),
          InventoryItemEntity(2, "super_restore", 4),
          InventoryItemEntity(3, "anglerfish", 1),
          InventoryItemEntity(4, "anglerfish", 1),
          InventoryItemEntity(5, "cooked_shark", 1),
          InventoryItemEntity(6, "cooked_shark", 1),
          InventoryItemEntity(7, "cooked_shark", 1),
          InventoryItemEntity(8, "cooked_shark", 1),
          InventoryItemEntity(9, "cooked_shark", 1),
          InventoryItemEntity(10, "cooked_shark", 1),
          InventoryItemEntity(11, "cooked_shark", 1)
        )
        db.inventoryDao().insertAllSlots(inv)
      }
      "PURE_60_ATT" -> {
        db.equipmentDao().equipItem(EquippedItemEntity("WEAPON", "dragon_dagger_p"))
        db.equipmentDao().equipItem(EquippedItemEntity("AMULET", "amulet_of_torture_or"))
        db.equipmentDao().equipItem(EquippedItemEntity("CAPE", "infernal_max_cape"))
        db.equipmentDao().equipItem(EquippedItemEntity("RING", "berserker_ring_i"))

        val inv = listOf(
          InventoryItemEntity(0, "granite_maul_or", 1),
          InventoryItemEntity(1, "armadyl_godsword", 1),
          InventoryItemEntity(2, "super_combat_potion", 4),
          InventoryItemEntity(3, "super_restore", 4),
          InventoryItemEntity(4, "anglerfish", 1),
          InventoryItemEntity(5, "anglerfish", 1),
          InventoryItemEntity(6, "cooked_shark", 1),
          InventoryItemEntity(7, "cooked_shark", 1),
          InventoryItemEntity(8, "cooked_shark", 1),
          InventoryItemEntity(9, "cooked_shark", 1),
          InventoryItemEntity(10, "cooked_shark", 1),
          InventoryItemEntity(11, "cooked_shark", 1)
        )
        db.inventoryDao().insertAllSlots(inv)
      }
      "MAX_PVM" -> {
        db.equipmentDao().equipItem(EquippedItemEntity("HEAD", "torva_full_helm"))
        db.equipmentDao().equipItem(EquippedItemEntity("BODY", "torva_platebody"))
        db.equipmentDao().equipItem(EquippedItemEntity("LEGS", "torva_platelegs"))
        db.equipmentDao().equipItem(EquippedItemEntity("WEAPON", "scythe_of_vitur_overcharged"))
        db.equipmentDao().equipItem(EquippedItemEntity("SHIELD", "avernic_defender"))
        db.equipmentDao().equipItem(EquippedItemEntity("CAPE", "infernal_max_cape"))
        db.equipmentDao().equipItem(EquippedItemEntity("AMULET", "amulet_of_torture_or"))
        db.equipmentDao().equipItem(EquippedItemEntity("BOOTS", "primordial_boots"))
        db.equipmentDao().equipItem(EquippedItemEntity("RING", "berserker_ring_i"))

        val inv = listOf(
          InventoryItemEntity(0, "twisted_bow_impact", 1),
          InventoryItemEntity(1, "dragon_arrows", 2500),
          InventoryItemEntity(2, "tumeken_shadow", 1),
          InventoryItemEntity(3, "dragon_claws_or", 1),
          InventoryItemEntity(4, "super_combat_potion", 4),
          InventoryItemEntity(5, "saradomin_brew", 4),
          InventoryItemEntity(6, "saradomin_brew", 4),
          InventoryItemEntity(7, "super_restore", 4),
          InventoryItemEntity(8, "super_restore", 4),
          InventoryItemEntity(9, "anglerfish", 1),
          InventoryItemEntity(10, "anglerfish", 1),
          InventoryItemEntity(11, "cooked_shark", 1)
        )
        db.inventoryDao().insertAllSlots(inv)
      }
    }
  }

  suspend fun setMaxCombat() {
    val maxSkills = listOf(
      SkillEntity("Attack", 99, 13_034_431L),
      SkillEntity("Strength", 99, 13_034_431L),
      SkillEntity("Defence", 99, 13_034_431L),
      SkillEntity("Hitpoints", 99, 13_034_431L),
      SkillEntity("Ranged", 99, 13_034_431L),
      SkillEntity("Prayer", 99, 13_034_431L),
      SkillEntity("Magic", 99, 13_034_431L),
      SkillEntity("Cooking", 99, 13_034_431L),
      SkillEntity("Woodcutting", 99, 13_034_431L),
      SkillEntity("Fishing", 99, 13_034_431L),
      SkillEntity("Mining", 99, 13_034_431L),
      SkillEntity("Slayer", 99, 13_034_431L)
    )
    db.skillsDao().insertAllSkills(maxSkills)
    db.playerDao().updateCombatVitals(99, 99, 100)
  }

  suspend fun setPureCombat() {
    val pureSkills = listOf(
      SkillEntity("Attack", 60, 273_742L),
      SkillEntity("Strength", 99, 13_034_431L),
      SkillEntity("Defence", 1, 0L),
      SkillEntity("Hitpoints", 99, 13_034_431L),
      SkillEntity("Ranged", 99, 13_034_431L),
      SkillEntity("Prayer", 52, 123_660L),
      SkillEntity("Magic", 99, 13_034_431L)
    )
    db.skillsDao().insertAllSkills(pureSkills)
    db.playerDao().updateCombatVitals(99, 52, 100)
  }

  suspend fun addPvpKill(bountyGp: Long, bmReward: Long) {
    addCoins(bountyGp)
    addBloodMoney(bmReward)
    if (kotlin.random.Random.nextInt(100) < 40) {
      addItemToInventory("blood_money_key", 1)
    }
  }

  suspend fun saveCharacterCustomization(
    name: String,
    gender: String,
    skinColor: String,
    hairStyle: Int,
    hairColor: String,
    topColor: String,
    legsColor: String,
    accountType: String
  ) {
    val current = db.playerDao().getPlayerProfile().firstOrNull() ?: PlayerProfileEntity()
    db.playerDao().updatePlayerProfile(
      current.copy(
        playerName = name.ifBlank { "Adventurer" },
        gender = gender,
        skinColor = skinColor,
        hairStyle = hairStyle,
        hairColor = hairColor,
        topColor = topColor,
        legsColor = legsColor,
        accountType = accountType
      )
    )
  }

  suspend fun updateTutorialStep(step: Int, isCompleted: Boolean = false) {
    val current = db.playerDao().getPlayerProfile().firstOrNull() ?: PlayerProfileEntity()
    db.playerDao().updatePlayerProfile(
      current.copy(
        tutorialStep = step,
        isTutorialCompleted = isCompleted
      )
    )
  }
}
