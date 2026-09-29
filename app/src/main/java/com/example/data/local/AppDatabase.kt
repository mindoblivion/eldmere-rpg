package com.example.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
  entities = [
    PlayerProfileEntity::class,
    InventoryItemEntity::class,
    EquippedItemEntity::class,
    SkillEntity::class,
    CollectionLogEntity::class,
    ServerSettingsEntity::class,
    NpcCatalogEntity::class,
    ItemCatalogEntity::class,
    KillCountEntity::class,
    NpcSpawnEntity::class,
    WorldObjectStateEntity::class,
    GroundItemEntity::class
  ],
  version = 5,
  exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
  abstract fun playerDao(): PlayerDao
  abstract fun inventoryDao(): InventoryDao
  abstract fun equipmentDao(): EquipmentDao
  abstract fun skillsDao(): SkillsDao
  abstract fun collectionLogDao(): CollectionLogDao
  abstract fun serverSettingsDao(): ServerSettingsDao
  abstract fun npcCatalogDao(): NpcCatalogDao
  abstract fun itemCatalogDao(): ItemCatalogDao
  abstract fun killCountDao(): KillCountDao
  abstract fun npcSpawnsDao(): NpcSpawnsDao
  abstract fun worldObjectStatesDao(): WorldObjectStatesDao
  abstract fun groundItemsDao(): GroundItemsDao

  companion object {
    @Volatile
    private var INSTANCE: AppDatabase? = null

    fun getDatabase(context: Context): AppDatabase {
      return INSTANCE ?: synchronized(this) {
        val instance = Room.databaseBuilder(
          context.applicationContext,
          AppDatabase::class.java,
          "impactps_database"
        )
          .fallbackToDestructiveMigration()
          .build()
        INSTANCE = instance
        instance
      }
    }
  }
}
