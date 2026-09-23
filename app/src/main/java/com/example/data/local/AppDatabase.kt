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
    ServerSettingsEntity::class
  ],
  version = 2,
  exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
  abstract fun playerDao(): PlayerDao
  abstract fun inventoryDao(): InventoryDao
  abstract fun equipmentDao(): EquipmentDao
  abstract fun skillsDao(): SkillsDao
  abstract fun collectionLogDao(): CollectionLogDao
  abstract fun serverSettingsDao(): ServerSettingsDao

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
