package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import kotlinx.coroutines.flow.Flow

@Dao
interface PlayerDao {
  @Query("SELECT * FROM player_profile WHERE id = 1 LIMIT 1")
  fun getPlayerProfile(): Flow<PlayerProfileEntity?>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun updatePlayerProfile(player: PlayerProfileEntity)

  @Query("UPDATE player_profile SET coins = :newCoins WHERE id = 1")
  suspend fun updateCoins(newCoins: Long)

  @Query("UPDATE player_profile SET bloodMoney = :newBM WHERE id = 1")
  suspend fun updateBloodMoney(newBM: Long)

  @Query("UPDATE player_profile SET currentHp = :hp, currentPrayer = :prayer, specialAttackEnergy = :spec WHERE id = 1")
  suspend fun updateCombatVitals(hp: Int, prayer: Int, spec: Int)
}

@Dao
interface InventoryDao {
  @Query("SELECT * FROM inventory_items ORDER BY slotIndex ASC")
  fun getAllInventoryItems(): Flow<List<InventoryItemEntity>>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun insertOrUpdateSlot(item: InventoryItemEntity)

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun insertAllSlots(items: List<InventoryItemEntity>)

  @Query("DELETE FROM inventory_items WHERE slotIndex = :slotIndex")
  suspend fun clearSlot(slotIndex: Int)

  @Query("DELETE FROM inventory_items")
  suspend fun clearAll()
}

@Dao
interface EquipmentDao {
  @Query("SELECT * FROM equipped_items")
  fun getAllEquippedItems(): Flow<List<EquippedItemEntity>>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun equipItem(item: EquippedItemEntity)

  @Query("DELETE FROM equipped_items WHERE slotName = :slotName")
  suspend fun unequipSlot(slotName: String)

  @Query("DELETE FROM equipped_items")
  suspend fun clearAllEquipment()
}

@Dao
interface SkillsDao {
  @Query("SELECT * FROM skills")
  fun getAllSkills(): Flow<List<SkillEntity>>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun insertOrUpdateSkill(skill: SkillEntity)

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun insertAllSkills(skills: List<SkillEntity>)
}

@Dao
interface CollectionLogDao {
  @Query("SELECT * FROM collection_log")
  fun getCollectionLog(): Flow<List<CollectionLogEntity>>

  @Query("SELECT * FROM collection_log WHERE bossId = :bossId")
  fun getBossCollectionLog(bossId: String): Flow<List<CollectionLogEntity>>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun recordDrop(entry: CollectionLogEntity)
}

@Dao
interface ServerSettingsDao {
  @Query("SELECT * FROM server_settings WHERE id = 1 LIMIT 1")
  fun getServerSettings(): Flow<ServerSettingsEntity?>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun updateServerSettings(settings: ServerSettingsEntity)
}
