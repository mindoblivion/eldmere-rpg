package com.example.data.repository

import com.example.data.local.AppDatabase
import com.example.data.local.CollectionLogEntity
import com.example.data.local.EquippedItemEntity
import com.example.data.local.GroundItemEntity
import com.example.data.local.InventoryItemEntity
import com.example.data.local.ItemCatalogEntity
import com.example.data.local.KillCountEntity
import com.example.data.local.NpcCatalogEntity
import com.example.data.local.NpcSpawnEntity
import com.example.data.local.PlayerProfileEntity
import com.example.data.local.ServerSettingsEntity
import com.example.data.local.SkillEntity
import com.example.data.local.WorldObjectStateEntity
import com.example.data.model.CombatStyle
import com.example.data.model.EquipmentSlot
import com.example.data.model.GameCatalog
import com.example.data.model.ItemDefinition
import com.example.data.model.OverheadPrayer
import com.example.data.model.SkillProgress
import com.example.data.model.SkillsConfig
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
          playerName = "Adventurer",
          currentHp = 10,
          maxHp = 10,
          currentPrayer = 1,
          maxPrayer = 1,
          specialAttackEnergy = 100,
          runEnergy = 100,
          coins = 100L,
          bloodMoney = 0L,
          donorPoints = 0,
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
        InventoryItemEntity(0, "bronze_sword", 1),
        InventoryItemEntity(1, "bronze_axe", 1),
        InventoryItemEntity(2, "bronze_pickaxe", 1),
        InventoryItemEntity(3, "small_fishing_net", 1),
        InventoryItemEntity(4, "feathers", 25),
        InventoryItemEntity(5, "tinderbox", 1),
        InventoryItemEntity(6, "bread", 5),
        InventoryItemEntity(7, "coins", 100)
      )
      db.inventoryDao().insertAllSlots(starterItems)
    }

    val existingSkills = db.skillsDao().getAllSkills().firstOrNull()
    if (existingSkills.isNullOrEmpty() || existingSkills.all { it.level == 99 }) {
      val defaultSkills = SkillsConfig.SKILLS.map { def ->
        SkillEntity(def.name, def.defaultLevel, def.defaultXp)
      }
      db.skillsDao().insertAllSkills(defaultSkills)
      val prof = db.playerDao().getPlayerProfile().firstOrNull()
      if (prof != null && prof.maxHp == 99) {
        db.playerDao().updatePlayerProfile(prof.copy(currentHp = 10, maxHp = 10, currentPrayer = 1, maxPrayer = 1))
      }
    } else {
      val existingNames = existingSkills.map { it.skillName.lowercase() }.toSet()
      val missingSkills = SkillsConfig.SKILLS.filter { it.name.lowercase() !in existingNames }.map { def ->
        SkillEntity(def.name, def.defaultLevel, def.defaultXp)
      }
      if (missingSkills.isNotEmpty()) {
        db.skillsDao().insertAllSkills(missingSkills)
      }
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

    val existingNpcs = db.npcCatalogDao().getAllNpcs().firstOrNull()
    if (existingNpcs.isNullOrEmpty()) {
      val npcs = listOf(
        NpcCatalogEntity("chicken", "Chicken", 1, 3, "Melee", "A standard farm chicken."),
        NpcCatalogEntity("cow", "Cow", 2, 8, "Melee", "A gentle farm cow."),
        NpcCatalogEntity("goblin", "Goblin", 2, 5, "Melee", "An ugly green creature."),
        NpcCatalogEntity("giant_spider", "Giant Spider", 24, 30, "Melee", "A venomous giant arachnid."),
        NpcCatalogEntity("poacher", "Poacher", 9, 12, "Ranged", "A rogue archer in the woods."),
        NpcCatalogEntity("hedge_mage", "Hedge Mage", 7, 10, "Magic", "A rogue practitioner of wind spells."),
        NpcCatalogEntity("nex", "Nex: The Zarosian God", 1001, 3400, "Magic & Ranged", "Zaros's divine general.", isBoss = true),
        NpcCatalogEntity("vorath", "Vorath the Undead Dragon", 732, 2200, "Dragonfire & Melee", "An ancient skeletal dragon.", isBoss = true),
        NpcCatalogEntity("tzkal_zuk", "TzKal-Zuk", 1400, 4200, "Magma Meteor & Melee", "The supreme champion of the Inferno.", isBoss = true)
      )
      db.npcCatalogDao().insertAllNpcs(npcs)
    }

    val existingItemCount = db.itemCatalogDao().getItemCount()
    if (existingItemCount < GameCatalog.ITEMS.size) {
      val catalogItems = GameCatalog.ITEMS.values.map { def ->
        ItemCatalogEntity(
          id = def.id,
          name = def.name,
          examine = def.examine,
          tierName = def.tier.name,
          baseValue = def.baseValue,
          isEquippable = def.isEquippable,
          slotName = def.slot?.name,
          attackBonus = def.attackBonus + def.attackSlash + def.attackStab,
          defenceBonus = def.defenceBonus + def.defenceMelee,
          strengthBonus = def.strengthBonus,
          iconEmoji = def.iconEmoji,
          isConsumable = def.isConsumable,
          healAmount = def.healAmount,
          prayerRestore = def.prayerRestore,
          boostStat = def.boostStat,
          isMysteryBox = def.isMysteryBox,
          isStackable = def.isStackable,
          prayerXp = def.prayerXp,
          levelRequirement = def.levelRequirement,
          skillRequirement = def.skillRequirement,
          attackSlash = def.attackSlash,
          attackCrush = def.attackCrush,
          attackStab = def.attackStab,
          attackRanged = def.attackRanged,
          attackMagic = def.attackMagic,
          defenceMelee = def.defenceMelee,
          defenceRanged = def.defenceRanged,
          defenceMagic = def.defenceMagic,
          rangedStrengthBonus = def.rangedStrengthBonus,
          magicDamageBonusPercent = def.magicDamageBonusPercent,
          prayerBonus = def.prayerBonus,
          attackSpeedTicks = def.attackSpeedTicks,
          specialAttackCost = def.specialAttackCost,
          specialAttackName = def.specialAttackName,
          specialAttackDescription = def.specialAttackDescription,
          taskBonus = def.taskBonus
        )
      }
      db.itemCatalogDao().insertAllItems(catalogItems)
    }
  }

  val allNpcs: Flow<List<NpcCatalogEntity>> = db.npcCatalogDao().getAllNpcs()
  val allItems: Flow<List<ItemCatalogEntity>> = db.itemCatalogDao().getAllItems()
  val killCounts: Flow<List<KillCountEntity>> = db.killCountDao().getAllKillCounts()

  fun searchItems(query: String): Flow<List<ItemCatalogEntity>> = db.itemCatalogDao().searchItems(query)
  fun getItemsBySlot(slotName: String): Flow<List<ItemCatalogEntity>> = db.itemCatalogDao().getItemsBySlot(slotName)
  fun getItemsByTier(tierName: String): Flow<List<ItemCatalogEntity>> = db.itemCatalogDao().getItemsByTier(tierName)
  suspend fun getItemCount(): Int = db.itemCatalogDao().getItemCount()
  suspend fun getItemById(id: String): ItemCatalogEntity? = db.itemCatalogDao().getItemById(id)

  fun getNpcSpawnsForZone(zoneId: String): Flow<List<NpcSpawnEntity>> = db.npcSpawnsDao().getNpcSpawnsForZone(zoneId)
  fun getObjectStatesForZone(zoneId: String): Flow<List<WorldObjectStateEntity>> = db.worldObjectStatesDao().getObjectStatesForZone(zoneId)
  fun getGroundItemsForZone(zoneId: String): Flow<List<GroundItemEntity>> = db.groundItemsDao().getGroundItemsForZone(zoneId)

  suspend fun updateNpcSpawnState(spawn: NpcSpawnEntity) {
    db.npcSpawnsDao().insertOrUpdateNpcSpawn(spawn)
  }

  suspend fun updateWorldObjectState(state: WorldObjectStateEntity) {
    db.worldObjectStatesDao().updateObjectState(state)
  }

  suspend fun dropGroundItem(zoneId: String, tileX: Int, tileY: Int, itemId: String, amount: Long) {
    val dropId = "drop-${System.currentTimeMillis()}-${(0..999).random()}"
    db.groundItemsDao().dropGroundItem(
      GroundItemEntity(
        dropId = dropId,
        zoneId = zoneId,
        tileX = tileX,
        tileY = tileY,
        itemId = itemId,
        amount = amount,
        droppedTimestamp = System.currentTimeMillis()
      )
    )
  }

  suspend fun pickUpGroundItem(dropId: String) {
    db.groundItemsDao().removeGroundItem(dropId)
  }

  suspend fun recordMonsterKill(monsterId: String, monsterName: String, killTimeMs: Long = 0L) {
    val existing = db.killCountDao().getKillCount(monsterId)
    val newCount = (existing?.killCount ?: 0) + 1
    val bestTime = if (existing == null || existing.bestKillTimeMs == 0L) killTimeMs else minOf(existing.bestKillTimeMs, killTimeMs)
    db.killCountDao().recordKill(
      KillCountEntity(
        monsterId = monsterId,
        monsterName = monsterName,
        killCount = newCount,
        bestKillTimeMs = bestTime,
        lastKilledTimestamp = System.currentTimeMillis()
      )
    )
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
    val isStackable = itemId == "coins" || itemId == "blood_money" || itemId == "dragon_arrows" || itemId == "feathers"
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

  suspend fun setSkillLevel(skillName: String, level: Int) {
    val clampedLevel = level.coerceIn(1, 99)
    val targetXp = SkillProgress.getXpForLevel(clampedLevel)
    val allSkills = db.skillsDao().getAllSkills().firstOrNull() ?: emptyList()
    val currentSkill = allSkills.find { it.skillName.equals(skillName, ignoreCase = true) }
      ?: SkillEntity(skillName, clampedLevel, targetXp)

    val oldLevel = currentSkill.level
    db.skillsDao().insertOrUpdateSkill(
      SkillEntity(currentSkill.skillName, clampedLevel, targetXp)
    )

    if (skillName.equals("Hitpoints", ignoreCase = true) && clampedLevel > oldLevel) {
      val profile = db.playerDao().getPlayerProfile().firstOrNull()
      if (profile != null) {
        val hpDiff = clampedLevel - oldLevel
        db.playerDao().updatePlayerProfile(profile.copy(maxHp = profile.maxHp + hpDiff, currentHp = profile.currentHp + hpDiff))
      }
    }
  }

  suspend fun addXp(skillName: String, rawXp: Long): Pair<Boolean, Int>? {
    val settings = db.serverSettingsDao().getServerSettings().firstOrNull()
    val multiplier = settings?.xpMultiplier ?: 50
    val totalXpToAdd = rawXp * multiplier

    val allSkills = db.skillsDao().getAllSkills().firstOrNull() ?: emptyList()
    val currentSkill = allSkills.find { it.skillName.equals(skillName, ignoreCase = true) }
      ?: SkillEntity(skillName, 1, 0L)

    val oldLevel = currentSkill.level
    val newTotalXp = (currentSkill.currentXp + totalXpToAdd).coerceAtMost(200_000_000L)
    val newLevel = SkillProgress.getLevelForXp(newTotalXp)

    db.skillsDao().insertOrUpdateSkill(
      SkillEntity(currentSkill.skillName, newLevel, newTotalXp)
    )

    if (skillName.equals("Hitpoints", ignoreCase = true) && newLevel > oldLevel) {
      val profile = db.playerDao().getPlayerProfile().firstOrNull()
      if (profile != null) {
        val hpDiff = newLevel - oldLevel
        val newMaxHp = profile.maxHp + hpDiff
        val newCurrHp = profile.currentHp + hpDiff
        db.playerDao().updatePlayerProfile(profile.copy(maxHp = newMaxHp, currentHp = newCurrHp))
      }
    }

    if (newLevel > oldLevel) {
      return Pair(true, newLevel)
    }
    return null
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
        db.equipmentDao().equipItem(EquippedItemEntity("HEAD", "vanguard_full_helm"))
        db.equipmentDao().equipItem(EquippedItemEntity("BODY", "vanguard_platebody"))
        db.equipmentDao().equipItem(EquippedItemEntity("LEGS", "vanguard_platelegs"))
        db.equipmentDao().equipItem(EquippedItemEntity("WEAPON", "scythe_of_vitur_overcharged"))
        db.equipmentDao().equipItem(EquippedItemEntity("SHIELD", "avernic_defender"))
        db.equipmentDao().equipItem(EquippedItemEntity("CAPE", "infernal_max_cape"))
        db.equipmentDao().equipItem(EquippedItemEntity("AMULET", "amulet_of_torture_or"))
        db.equipmentDao().equipItem(EquippedItemEntity("BOOTS", "primordial_boots"))
        db.equipmentDao().equipItem(EquippedItemEntity("RING", "berserker_ring_i"))

        val inv = listOf(
          InventoryItemEntity(0, "twisted_bow_eldorath", 1),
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
    accountType: String,
    characterClass: String = "Warrior",
    characterTrait: String = "Vanguard's Might"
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
        accountType = accountType,
        characterClass = characterClass,
        characterTrait = characterTrait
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

  suspend fun updateCurrentZone(zoneId: String) {
    val current = db.playerDao().getPlayerProfile().firstOrNull() ?: PlayerProfileEntity()
    db.playerDao().updatePlayerProfile(
      current.copy(currentZone = zoneId)
    )
  }

  suspend fun updateQuestProgressData(questDataJson: String) {
    val current = db.playerDao().getPlayerProfile().firstOrNull() ?: PlayerProfileEntity()
    db.playerDao().updatePlayerProfile(
      current.copy(questProgressData = questDataJson)
    )
  }
}
