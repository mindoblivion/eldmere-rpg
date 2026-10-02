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

@Dao
interface NpcCatalogDao {
  @Query("SELECT * FROM npc_catalog ORDER BY combatLevel ASC")
  fun getAllNpcs(): Flow<List<NpcCatalogEntity>>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun insertAllNpcs(npcs: List<NpcCatalogEntity>)
}

@Dao
interface ItemCatalogDao {
  @Query("SELECT * FROM item_catalog ORDER BY name ASC")
  fun getAllItems(): Flow<List<ItemCatalogEntity>>

  @Query("SELECT * FROM item_catalog WHERE id = :id LIMIT 1")
  suspend fun getItemById(id: String): ItemCatalogEntity?

  @Query("SELECT COUNT(*) FROM item_catalog")
  suspend fun getItemCount(): Int

  @Query("SELECT * FROM item_catalog WHERE slotName = :slotName ORDER BY name ASC")
  fun getItemsBySlot(slotName: String): Flow<List<ItemCatalogEntity>>

  @Query("SELECT * FROM item_catalog WHERE tierName = :tierName ORDER BY baseValue DESC")
  fun getItemsByTier(tierName: String): Flow<List<ItemCatalogEntity>>

  @Query("SELECT * FROM item_catalog WHERE name LIKE '%' || :query || '%' OR examine LIKE '%' || :query || '%' OR id LIKE '%' || :query || '%' ORDER BY name ASC")
  fun searchItems(query: String): Flow<List<ItemCatalogEntity>>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun insertAllItems(items: List<ItemCatalogEntity>)

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun insertItem(item: ItemCatalogEntity)

  @Query("DELETE FROM item_catalog WHERE id = :id")
  suspend fun deleteItem(id: String)
}

@Dao
interface KillCountDao {
  @Query("SELECT * FROM kill_counts")
  fun getAllKillCounts(): Flow<List<KillCountEntity>>

  @Query("SELECT * FROM kill_counts WHERE monsterId = :monsterId LIMIT 1")
  suspend fun getKillCount(monsterId: String): KillCountEntity?

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun recordKill(entry: KillCountEntity)
}

@Dao
interface NpcSpawnsDao {
  @Query("SELECT * FROM npc_spawns WHERE zoneId = :zoneId")
  fun getNpcSpawnsForZone(zoneId: String): Flow<List<NpcSpawnEntity>>

  @Query("SELECT * FROM npc_spawns")
  fun getAllNpcSpawns(): Flow<List<NpcSpawnEntity>>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun insertOrUpdateNpcSpawn(spawn: NpcSpawnEntity)

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun insertAllSpawns(spawns: List<NpcSpawnEntity>)
}

@Dao
interface WorldObjectStatesDao {
  @Query("SELECT * FROM world_object_states WHERE zoneId = :zoneId")
  fun getObjectStatesForZone(zoneId: String): Flow<List<WorldObjectStateEntity>>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun updateObjectState(state: WorldObjectStateEntity)
}

@Dao
interface GroundItemsDao {
  @Query("SELECT * FROM ground_items WHERE zoneId = :zoneId")
  fun getGroundItemsForZone(zoneId: String): Flow<List<GroundItemEntity>>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun dropGroundItem(item: GroundItemEntity)

  @Query("DELETE FROM ground_items WHERE dropId = :dropId")
  suspend fun removeGroundItem(dropId: String)
}
