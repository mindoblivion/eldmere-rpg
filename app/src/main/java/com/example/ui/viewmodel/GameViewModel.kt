package com.example.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.local.AppDatabase
import com.example.data.local.CollectionLogEntity
import com.example.data.local.EquippedItemEntity
import com.example.data.local.InventoryItemEntity
import com.example.data.local.ItemCatalogEntity
import com.example.data.local.PlayerProfileEntity
import com.example.data.local.ServerSettingsEntity
import com.example.data.local.SkillEntity
import com.example.data.model.GameCatalog
import com.example.data.model.MarketItem
import com.example.data.model.MarketNews
import com.example.data.model.PlayerOrder
import com.example.data.repository.EconomyRepository
import com.example.data.repository.GameRepository
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class GameViewModel(application: Application) : AndroidViewModel(application) {

  private val database = AppDatabase.getDatabase(application)
  private val gameRepository = GameRepository(database)
  private val economyRepository = EconomyRepository(gameRepository, viewModelScope)

  val playerProfile: StateFlow<PlayerProfileEntity?> = gameRepository.playerProfile
    .stateIn(viewModelScope, SharingStarted.Eagerly, null)

  val inventory: StateFlow<List<InventoryItemEntity>> = gameRepository.inventoryItems
    .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

  val equippedItems: StateFlow<List<EquippedItemEntity>> = gameRepository.equippedItems
    .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

  val skills: StateFlow<List<SkillEntity>> = gameRepository.skills
    .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

  val serverSettings: StateFlow<ServerSettingsEntity?> = gameRepository.serverSettings
    .stateIn(viewModelScope, SharingStarted.Eagerly, null)

  val collectionLog: StateFlow<List<CollectionLogEntity>> = gameRepository.collectionLog
    .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

  val allItemsDatabase: StateFlow<List<ItemCatalogEntity>> = gameRepository.allItems
    .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

  val marketItems: StateFlow<List<MarketItem>> = economyRepository.marketItems
  val playerOrders: StateFlow<List<PlayerOrder>> = economyRepository.playerOrders
  val marketNews: StateFlow<List<MarketNews>> = economyRepository.marketNews
  val serverBroadcasts: StateFlow<List<String>> = economyRepository.serverBroadcasts

  init {
    viewModelScope.launch {
      gameRepository.initializeDefaultDataIfEmpty()
    }
  }

  fun equipItem(slotIndex: Int) {
    viewModelScope.launch {
      gameRepository.equipItemFromInventory(slotIndex)
    }
  }

  fun unequipItem(slotName: String) {
    viewModelScope.launch {
      gameRepository.unequipItem(slotName)
    }
  }

  fun consumeItem(slotIndex: Int) {
    viewModelScope.launch {
      val item = inventory.value.find { it.slotIndex == slotIndex } ?: return@launch
      val def = GameCatalog.getItem(item.itemId)
      if (def.isMysteryBox) {
        // Open Mystery Box
        gameRepository.removeItemFromInventory(slotIndex, 1L)
        val possibleLoot = listOf(
          Pair("twisted_bow_eldorath", 1L),
          Pair("void_scythe", 1L),
          Pair("vanguard_platebody", 1L),
          Pair("ancient_godsword", 1L),
          Pair("dragon_claws_or", 1L),
          Pair("casket_50m", 1L),
          Pair("blood_money", 500L),
          Pair("cooked_shark", 100L)
        )
        val (dropId, qty) = possibleLoot.random()
        gameRepository.addItemToInventory(dropId, qty)
        economyRepository.broadcastAnnouncement("🎁 [BOX OPEN] Player opened ${def.name} and received ${GameCatalog.getItem(dropId).name}!")
      } else {
        gameRepository.removeItemFromInventory(slotIndex, 1L)
      }
    }
  }

  fun dropItem(slotIndex: Int) {
    viewModelScope.launch {
      val item = inventory.value.find { it.slotIndex == slotIndex } ?: return@launch
      gameRepository.removeItemFromInventory(slotIndex, item.amount)
    }
  }

  fun updateVitals(hp: Int, prayer: Int, spec: Int) {
    viewModelScope.launch {
      gameRepository.updateVitals(hp, prayer, spec)
    }
  }

  fun recordBossKill(bossId: String, droppedItems: List<Pair<String, Long>>) {
    viewModelScope.launch {
      // Add items to inventory
      for ((itemId, qty) in droppedItems) {
        if (itemId == "coins") {
          gameRepository.addCoins(qty)
        } else if (itemId == "blood_money") {
          gameRepository.addBloodMoney(qty)
        } else {
          gameRepository.addItemToInventory(itemId, qty)
        }
        gameRepository.recordBossDrop(bossId, itemId)
      }
    }
  }

  val xpDropEvents = kotlinx.coroutines.flow.MutableStateFlow<List<com.example.data.model.XpDropEvent>>(emptyList())
  val levelUpEvents = kotlinx.coroutines.flow.MutableStateFlow<Pair<String, Int>?>(null)
  val sessionTotalXp = kotlinx.coroutines.flow.MutableStateFlow<Long>(0L)
  val lastTrainedSkill = kotlinx.coroutines.flow.MutableStateFlow<String>("Hitpoints")
  val sessionStartTimeMillis: Long = System.currentTimeMillis()

  fun clearLevelUpEvent() {
    levelUpEvents.value = null
  }

  fun setSkillLevel(skillName: String, level: Int) {
    viewModelScope.launch {
      gameRepository.setSkillLevel(skillName, level)
      levelUpEvents.value = Pair(skillName, level)
    }
  }

  fun addXp(skillName: String, amount: Long) {
    viewModelScope.launch {
      val levelUpRes = gameRepository.addXp(skillName, amount)
      val settings = serverSettings.value
      val multiplier = (settings?.xpMultiplier ?: 50).toLong()
      val totalAdded = amount * multiplier

      val newDrop = com.example.data.model.XpDropEvent(
        skillName = skillName,
        xpAmount = totalAdded
      )
      xpDropEvents.value = (xpDropEvents.value + newDrop).takeLast(8)
      sessionTotalXp.value += totalAdded
      lastTrainedSkill.value = skillName

      if (levelUpRes != null && levelUpRes.first) {
        levelUpEvents.value = Pair(skillName, levelUpRes.second)
      }
    }
  }

  fun clearXpDrop(dropId: Long) {
    xpDropEvents.value = xpDropEvents.value.filter { it.id != dropId }
  }

  fun rewardItem(itemId: String, qty: Long) {
    viewModelScope.launch {
      if (itemId == "coins") {
        gameRepository.addCoins(qty)
      } else if (itemId == "blood_money") {
        gameRepository.addBloodMoney(qty)
      } else {
        gameRepository.addItemToInventory(itemId, qty)
      }
    }
  }

  fun updateServerSettings(settings: ServerSettingsEntity) {
    viewModelScope.launch {
      gameRepository.updateServerSettings(settings)
    }
  }

  fun donateWellOfGoodwill(amount: Long) {
    viewModelScope.launch {
      gameRepository.addCoins(-amount)
    }
  }

  fun spawnItem(itemId: String, qty: Long) {
    viewModelScope.launch {
      if (itemId == "coins") {
        gameRepository.addCoins(qty)
      } else if (itemId == "blood_money") {
        gameRepository.addBloodMoney(qty)
      } else {
        gameRepository.addItemToInventory(itemId, qty)
      }
    }
  }

  fun placeBuyOrder(itemId: String, qty: Int, price: Long) {
    viewModelScope.launch {
      economyRepository.placeBuyOrder(itemId, qty, price)
    }
  }

  fun placeSellOrder(itemId: String, qty: Int, price: Long) {
    viewModelScope.launch {
      economyRepository.placeSellOrder(itemId, qty, price)
    }
  }

  fun instantBuy(itemId: String, qty: Int) {
    viewModelScope.launch {
      economyRepository.instantBuy(itemId, qty)
    }
  }

  fun instantSell(itemId: String, qty: Int) {
    viewModelScope.launch {
      economyRepository.instantSell(itemId, qty)
    }
  }

  fun cancelOrder(orderId: Long) {
    viewModelScope.launch {
      economyRepository.cancelOrder(orderId)
    }
  }

  fun broadcastAnnouncement(message: String) {
    economyRepository.broadcastAnnouncement(message)
  }

  fun equipPreset(presetId: String) {
    viewModelScope.launch {
      gameRepository.equipPreset(presetId)
    }
  }

  fun setMaxCombat() {
    viewModelScope.launch {
      gameRepository.setMaxCombat()
      broadcastAnnouncement("⚡ Player activated ::max combat! All combat stats set to 99.")
    }
  }

  fun setPureCombat() {
    viewModelScope.launch {
      gameRepository.setPureCombat()
      broadcastAnnouncement("⚔️ Player converted to 1-Defence 60-Attack Pure build!")
    }
  }

  fun clearInventory() {
    viewModelScope.launch {
      gameRepository.clearInventory()
    }
  }

  fun recordPvpKill(opponentName: String, bountyGp: Long, bmReward: Long) {
    viewModelScope.launch {
      gameRepository.addPvpKill(bountyGp, bmReward)
      broadcastAnnouncement("💀 [PVP] Player vanquished $opponentName in Border Outpost for ${com.example.ui.components.formatGp(bountyGp)} & $bmReward Bounty Tokens!")
    }
  }

  fun saveCharacterCustomization(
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
    viewModelScope.launch {
      gameRepository.saveCharacterCustomization(
        name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType, characterClass, characterTrait
      )
      broadcastAnnouncement("👤 Character profile saved: $name the $characterClass ($characterTrait). Welcome to ${com.example.data.model.GameConstants.WORLD_NAME}!")
    }
  }

  fun updateTutorialStep(step: Int, isCompleted: Boolean = false) {
    viewModelScope.launch {
      gameRepository.updateTutorialStep(step, isCompleted)
    }
  }

  fun updatePlayerZone(zoneId: String) {
    viewModelScope.launch {
      gameRepository.updateCurrentZone(zoneId)
    }
  }

  fun giveItem(itemId: String, amount: Long = 1L) {
    viewModelScope.launch {
      if (itemId == "coins") {
        gameRepository.addCoins(amount)
      } else if (itemId == "blood_money") {
        gameRepository.addBloodMoney(amount)
      } else {
        gameRepository.addItemToInventory(itemId, amount)
      }
    }
  }

  fun takeItem(itemId: String, amount: Long = 1L) {
    viewModelScope.launch {
      if (itemId == "coins") {
        gameRepository.addCoins(-amount)
      } else {
        gameRepository.removeSpecificItem(itemId, amount)
      }
    }
  }

  fun saveQuestProgress(questDataJson: String) {
    viewModelScope.launch {
      gameRepository.updateQuestProgressData(questDataJson)
    }
  }

  fun buyShopItem(itemId: String, costGp: Long, amount: Long) {
    viewModelScope.launch {
      val coinSuccess = gameRepository.removeSpecificItem("coins", costGp)
      if (coinSuccess) {
        gameRepository.addItemToInventory(itemId, amount)
      }
    }
  }

  fun sellShopItem(itemId: String, rewardGp: Long, amount: Long) {
    viewModelScope.launch {
      val itemSuccess = gameRepository.removeSpecificItem(itemId, amount)
      if (itemSuccess) {
        gameRepository.addItemToInventory("coins", rewardGp)
      }
    }
  }
}
