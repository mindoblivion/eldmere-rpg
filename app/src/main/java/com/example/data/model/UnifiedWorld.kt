package com.example.data.model

import com.example.ui.components.GridTile
import com.example.ui.components.WorldEntity
import kotlin.math.abs
import kotlin.math.sqrt

/**
 * Global Continuous World Map for Eldorath Legends.
 * Connects all major cities, regions, biomes, and wilderness into one continuous 100x100 mainland.
 * Players can walk, run, sail, or teleport seamlessly between all regions.
 */
object UnifiedWorld {

  const val WIDTH = 100
  const val HEIGHT = 100

  enum class TileBiome {
    GRASS,
    ROAD_COBBLE,
    DIRT,
    WILDERNESS_ASH,
    WILDERNESS_DITCH,
    SAND_DESERT,
    BEACH_SAND,
    WATER,
    OCEAN_WATER,
    BRIDGE,
    WOOD_FLOOR,
    STONE_FLOOR,
    MARBLE_FLOOR,
    SWAMP,
    JUNGLE_TURF,
    LAVA,
    MOUNTAIN_ROCK,
    FLAX_FIELD
  }

  data class WorldCity(
    val id: String,
    val name: String,
    val subtitle: String,
    val centerTileX: Int,
    val centerTileY: Int,
    val minX: Int,
    val maxX: Int,
    val minY: Int,
    val maxY: Int,
    val musicTrack: String
  )

  val CITIES = listOf(
    WorldCity("wilderness", "The Abyssal Barrens", "Level 1-10 High Risk PvP", 48, 5, 25, 75, 0, 9, "Wilderness"),
    WorldCity("edgeville", "Ravenspire Outpost", "Border Town & Outlands Gate", 45, 14, 35, 52, 10, 18, "Forever"),
    WorldCity("grand_exchange", "Grand Market", "Central Trading Hub", 50, 22, 44, 56, 19, 27, "Trade Parade"),
    WorldCity("varrock", "Valtoria", "Capital City of Eldorath", 55, 34, 46, 68, 28, 48, "Medieval"),
    WorldCity("falador", "Sunwatch Citadel", "White Knights' Mountain Fortress", 28, 42, 20, 36, 34, 50, "Fanfare"),
    WorldCity("catherby", "Mistport Shores", "Coastal Harbor & Flax Fields", 14, 40, 6, 20, 32, 48, "Sea Shanty"),
    WorldCity("ardougne", "Silverglade", "Kingdom of Silverglade", 14, 55, 2, 18, 49, 70, "Kingdom"),
    WorldCity("draynor", "Blackmoss Glen", "Willow Pond & Market Stalls", 40, 58, 32, 47, 52, 68, "Spooky"),
    WorldCity("lumbridge", "Aethelgard", "Kingdom's Historic Heartland", 55, 58, 48, 68, 49, 78, "Harmony"),
    WorldCity("al_kharid", "Qasir Oasis", "Desert Trading Empire", 76, 58, 69, 99, 45, 85, "Arabian"),
    WorldCity("port_sarim", "Port Solaria", "Royal Docks & Sailing Port", 35, 72, 28, 42, 69, 83, "Sea Shanty"),
    WorldCity("karamja", "Isle of Zandur", "Tropical Island & Volcano", 35, 90, 22, 46, 84, 99, "Jungle")
  )

  /**
   * Identifies the current city or region for any global coordinate.
   */
  fun getCurrentCity(x: Int, y: Int): WorldCity {
    return CITIES.find { x in it.minX..it.maxX && y in it.minY..it.maxY }
      ?: WorldCity("wilderness_mainland", "Eldorath Mainland", "The Great Realm", x, y, 0, 100, 0, 100, "Harmony")
  }

  /**
   * Deterministic continuous biome & tile type resolver for any (x, y) on the 100x100 continent.
   */
  fun getTileBiome(x: Int, y: Int): TileBiome {
    // 1. Deep Wilderness & Inferno Pit (Row 0..9)
    if (y < 10 && x in 25..75) {
      if (x in 58..62 && y in 2..6 && !(x == 60 && y == 4)) return TileBiome.LAVA
      if (x == 60 && y == 4) return TileBiome.BRIDGE // Obsidian bridge over lava
      return TileBiome.WILDERNESS_ASH
    }

    // 2. Wilderness Ditch (Row 10, x in 30..70)
    if (y == 10 && x in 30..70) {
      return TileBiome.WILDERNESS_DITCH
    }

    // 3. Grand Market (Central Circular Marble Hub)
    val geDist = sqrt(((x - 50) * (x - 50) + (y - 22) * (y - 22)).toDouble()).toFloat()
    if (geDist <= 4.2f) {
      return TileBiome.MARBLE_FLOOR
    }
    if ((x in 45..47 && y in 19..21) || (x in 53..55 && y in 23..25)) {
      return TileBiome.GRASS // GE Flower garden
    }

    // 4. River Lum running north-south (x in 65..67, y in 36..78)
    if (x in 65..67 && y in 36..78) {
      if (y in 57..59) return TileBiome.BRIDGE // Historic Aethelgard East Bridge
      return TileBiome.WATER
    }

    // 5. Silverglade Canal (x in 9..10, y in 50..68)
    if (x in 9..10 && y in 50..68) {
      if (y in 57..59) return TileBiome.BRIDGE // Silverglade stone bridge
      return TileBiome.WATER
    }

    // 6. Blackmoss Willow Pond (x in 43..46, y in 55..58)
    if (x in 43..46 && y in 55..58) {
      return TileBiome.WATER
    }

    // 7. Southern Sea / Port Solaria & Zandur Straits (y in 76..85 && x in 26..44)
    if (y in 77..84 && x in 25..46) {
      if ((x in 34..36 && y in 76..78) || (x in 34..36 && y in 83..85)) return TileBiome.BRIDGE // Docks
      return TileBiome.OCEAN_WATER
    }

    // 8. Mistport Coastal Ocean (y >= 44 && x in 6..20)
    if (y >= 44 && x in 6..20) {
      if (x in 14..16 && y in 44..46) return TileBiome.BRIDGE // Mistport Fishing Pier
      if (y in 43..44) return TileBiome.BEACH_SAND
      return TileBiome.OCEAN_WATER
    }

    // 9. Northern Mountain Pass (x in 17..23, y in 36..46)
    if (x in 17..23 && y in 36..46) {
      if (y in 39..41) return TileBiome.ROAD_COBBLE // Mountain pass road
      return TileBiome.MOUNTAIN_ROCK
    }

    // 10. City Interiors / Buildings / Banks
    // Ravenspire Bank
    if (x in 43..47 && y in 13..16) return TileBiome.WOOD_FLOOR
    // Valtoria West Bank
    if (x in 50..53 && y in 32..36) return TileBiome.WOOD_FLOOR
    // Sunwatch Castle
    if (x in 24..30 && y in 39..45) return TileBiome.MARBLE_FLOOR
    // Sunwatch Bank
    if (x in 30..34 && y in 40..43) return TileBiome.WOOD_FLOOR
    // Aethelgard Castle courtyard
    if (x in 52..57 && y in 55..61) return TileBiome.STONE_FLOOR
    // Qasir Palace
    if (x in 78..85 && y in 56..64) return TileBiome.STONE_FLOOR
    // Qasir Bank
    if (x in 74..78 && y in 56..59) return TileBiome.WOOD_FLOOR
    // Blackmoss Bank
    if (x in 38..41 && y in 55..58) return TileBiome.WOOD_FLOOR
    // Mistport Bank
    if (x in 12..16 && y in 38..41) return TileBiome.WOOD_FLOOR
    // Silverglade Royal Bank
    if (x in 12..16 && y in 53..57) return TileBiome.MARBLE_FLOOR

    // 11. Skilling Fields & Specialty Soils
    // Stargazer Flax Field
    if (x in 15..17 && y in 35..37) return TileBiome.FLAX_FIELD
    // Aethelgard Swamp
    if (x in 50..64 && y in 68..78) return TileBiome.SWAMP
    // Qasir Desert
    if (x in 69..99 && y in 45..85) return TileBiome.SAND_DESERT
    // Blackmoss Autumnal Loam
    if (x in 34..46 && y in 52..66) return TileBiome.DIRT
    // Port Solaria Beach
    if (x in 30..40 && y in 70..77) return TileBiome.BEACH_SAND
    // Zandur Jungle
    if (x in 22..46 && y in 85..99) {
      if (x in 33..37 && y in 86..89) return TileBiome.BEACH_SAND
      return TileBiome.JUNGLE_TURF
    }

    // 12. Interconnecting Cobblestone Roads (The Great Highway of Eldorath)
    // Aethelgard to Valtoria (North-South Road)
    if (x == 55 && y in 34..58) return TileBiome.ROAD_COBBLE
    // Valtoria to Grand Market & Ravenspire
    if (x in 49..51 && y in 14..34) return TileBiome.ROAD_COBBLE
    // Aethelgard to Blackmoss (East-West Road)
    if (y == 58 && x in 40..55) return TileBiome.ROAD_COBBLE
    // Blackmoss to Port Solaria Road
    if (x in 37..38 && y in 58..72) return TileBiome.ROAD_COBBLE
    // Blackmoss to Sunwatch Road
    if ((x in 30..40 && y == 50) || (x == 30 && y in 42..50)) return TileBiome.ROAD_COBBLE
    // Sunwatch to Mistport (over mountain pass)
    if (y == 40 && x in 14..30) return TileBiome.ROAD_COBBLE
    // Mistport to Silverglade Road
    if ((x in 12..14 && y in 41..55) || (y == 55 && x in 12..16)) return TileBiome.ROAD_COBBLE
    // Aethelgard to Qasir Road
    if (y == 58 && x in 55..76) return TileBiome.ROAD_COBBLE

    // Default lush green meadows of the mainland
    return TileBiome.GRASS
  }

  /**
   * Natural elevations for 3D depth and mountains.
   */
  fun getElevation(x: Int, y: Int): Float {
    return when {
      // White Wolf Mountain peak
      x in 17..23 && y in 36..46 -> if (y in 39..41) 4f else 14f
      // Aethelgard Castle watchtowers
      x in 52..57 && y in 55..61 -> 5f
      // Sunwatch Castle battlements
      x in 24..30 && y in 39..45 -> 6f
      // Qasir sand dunes
      x in 70..95 && y in 45..85 && (x + y) % 5 == 0 -> 3.5f
      // Wilderness crags
      y < 10 -> 2f
      else -> 0f
    }
  }

  /**
   * Unified Entities: NPCs, Bank Booths, Anvils, Furnaces, Trees, Rocks, Fishing Spots,
   * placed across the entire unified 100x100 continent!
   */
  fun getAllEntities(): List<WorldEntity> {
    val list = mutableListOf<WorldEntity>()

    // --- OAKHAVEN (Center: 55, 58) ---
    list.add(WorldEntity("lumb_guide", "Oakhaven Guide", tileX = 55, tileY = 59, type = "npc_guide", emoji = "🧙", combatLevel = 0))
    list.add(WorldEntity("lumb_banker", "Oakhaven Banker", tileX = 54, tileY = 56, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0))
    list.add(WorldEntity("lumb_booth_1", "Bank Booth", tileX = 54, tileY = 57, type = "bank_booth"))
    list.add(WorldEntity("lumb_booth_2", "Bank Booth", tileX = 55, tileY = 57, type = "bank_booth"))
    list.add(WorldEntity("lumb_range", "Cooking Range", tileX = 53, tileY = 58, type = "cooking_range", emoji = "🍳"))
    list.add(WorldEntity("lumb_altar", "Church Altar", tileX = 58, tileY = 56, type = "church_altar", emoji = "✨"))
    list.add(WorldEntity("lumb_tree_1", "Tree", tileX = 51, tileY = 61, type = "tree", emoji = "🌲"))
    list.add(WorldEntity("lumb_tree_2", "Tree", tileX = 59, tileY = 61, type = "tree", emoji = "🌲"))
    list.add(WorldEntity("lumb_oak", "Oak Tree", tileX = 57, tileY = 53, type = "oak_tree", emoji = "🌳"))
    // Chickens, Cows, Goblins
    list.add(WorldEntity("lumb_chicken_1", "Chicken", tileX = 50, tileY = 53, type = "chicken", emoji = "🐔", combatLevel = 1))
    list.add(WorldEntity("lumb_chicken_2", "Chicken", tileX = 51, tileY = 52, type = "chicken", emoji = "🐔", combatLevel = 1))
    list.add(WorldEntity("lumb_cow_1", "Cow", tileX = 58, tileY = 64, type = "cow", emoji = "🐄", combatLevel = 2))
    list.add(WorldEntity("lumb_cow_2", "Cow", tileX = 59, tileY = 65, type = "cow", emoji = "🐄", combatLevel = 2))
    list.add(WorldEntity("lumb_goblin_1", "Goblin", tileX = 61, tileY = 58, type = "goblin", emoji = "🧌", combatLevel = 5))
    list.add(WorldEntity("lumb_goblin_2", "Goblin", tileX = 62, tileY = 59, type = "goblin", emoji = "🧌", combatLevel = 5))
    // Swamp Mining & Fishing
    list.add(WorldEntity("lumb_copper_1", "Copper Rock", tileX = 52, tileY = 72, type = "copper_rock", emoji = "🪨"))
    list.add(WorldEntity("lumb_copper_2", "Copper Rock", tileX = 53, tileY = 72, type = "copper_rock", emoji = "🪨"))
    list.add(WorldEntity("lumb_tin_1", "Tin Rock", tileX = 54, tileY = 73, type = "tin_rock", emoji = "🪨"))
    list.add(WorldEntity("lumb_tin_2", "Tin Rock", tileX = 55, tileY = 73, type = "tin_rock", emoji = "🪨"))
    list.add(WorldEntity("lumb_fish_net", "Net Fishing Spot", tileX = 64, tileY = 70, type = "net_spot", emoji = "🐟"))

    // --- IRONSPIRE (Center: 55, 34) ---
    list.add(WorldEntity("varr_fountain", "Grand Fountain", tileX = 55, tileY = 34, type = "water_fountain", emoji = "⛲"))
    list.add(WorldEntity("varr_banker", "Ironspire Banker", tileX = 51, tileY = 33, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0))
    list.add(WorldEntity("varr_booth_1", "Bank Booth", tileX = 51, tileY = 34, type = "bank_booth"))
    list.add(WorldEntity("varr_booth_2", "Bank Booth", tileX = 52, tileY = 34, type = "bank_booth"))
    list.add(WorldEntity("varr_aubury", "Arcane Elrik (Rune Seller)", tileX = 58, tileY = 36, type = "npc_shop_aubury", emoji = "🧙", combatLevel = 0))
    list.add(WorldEntity("varr_tea_stall", "Tea Stall", tileX = 57, tileY = 33, type = "seed_stall", emoji = "🫖"))
    list.add(WorldEntity("varr_guard_1", "Ironspire Guard", tileX = 54, tileY = 30, type = "boss", emoji = "💂", combatLevel = 21, currentHp = 35, maxHp = 35))
    list.add(WorldEntity("varr_guard_2", "Ironspire Guard", tileX = 56, tileY = 30, type = "boss", emoji = "💂", combatLevel = 21, currentHp = 35, maxHp = 35))
    list.add(WorldEntity("varr_furnace", "Furnace", tileX = 49, tileY = 38, type = "furnace", emoji = "🔥"))
    list.add(WorldEntity("varr_anvil", "Smithy Anvil", tileX = 50, tileY = 38, type = "anvil", emoji = "⚒️"))
    list.add(WorldEntity("varr_yew", "Ironspire Yew Tree", tileX = 48, tileY = 32, type = "yew_tree", emoji = "🌳"))
    // Southeast Mine
    list.add(WorldEntity("varr_iron_1", "Iron Rock", tileX = 63, tileY = 40, type = "iron_rock", emoji = "🪨"))
    list.add(WorldEntity("varr_iron_2", "Iron Rock", tileX = 64, tileY = 40, type = "iron_rock", emoji = "🪨"))
    list.add(WorldEntity("varr_silver", "Silver Rock", tileX = 65, tileY = 41, type = "silver_rock", emoji = "⚪"))
    list.add(WorldEntity("varr_clay", "Clay Rock", tileX = 63, tileY = 42, type = "clay_rock", emoji = "🧱"))

    // --- GRAND MARKET (Center: 50, 22) ---
    list.add(WorldEntity("ge_clerk", "Exchange Clerk", tileX = 50, tileY = 21, type = "bank_booth", emoji = "💹"))
    list.add(WorldEntity("ge_booth_1", "Bank Booth", tileX = 49, tileY = 22, type = "bank_booth"))
    list.add(WorldEntity("ge_booth_2", "Bank Booth", tileX = 51, tileY = 22, type = "bank_booth"))
    list.add(WorldEntity("ge_chest", "Bank Chest", tileX = 50, tileY = 23, type = "bank_chest"))
    list.add(WorldEntity("ge_fountain", "Grand Fountain", tileX = 54, tileY = 20, type = "fountain", emoji = "⛲"))
    list.add(WorldEntity("ge_spirit_tree", "Spirit Tree", tileX = 46, tileY = 20, type = "spirit_tree", emoji = "🌳"))
    list.add(WorldEntity("ge_yew", "Grand Yew Tree", tileX = 54, tileY = 24, type = "yew_tree", emoji = "🌳"))

    // --- BORDER TOWN & OUTLANDS (Center: 45, 14) ---
    list.add(WorldEntity("edge_banker", "Border Town Banker", tileX = 45, tileY = 13, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0))
    list.add(WorldEntity("edge_booth_1", "Bank Booth", tileX = 44, tileY = 14, type = "bank_booth"))
    list.add(WorldEntity("edge_booth_2", "Bank Booth", tileX = 46, tileY = 14, type = "bank_booth"))
    list.add(WorldEntity("edge_duradel", "Slayer Master Vanya", tileX = 43, tileY = 13, type = "npc_duradel", emoji = "💀", combatLevel = 0))
    list.add(WorldEntity("edge_furnace", "Furnace", tileX = 41, tileY = 14, type = "furnace", emoji = "🔥"))
    list.add(WorldEntity("edge_anvil", "Anvil", tileX = 42, tileY = 15, type = "anvil", emoji = "⚒️"))
    list.add(WorldEntity("edge_altar", "Monastery Altar", tileX = 38, tileY = 14, type = "church_altar", emoji = "✨"))
    list.add(WorldEntity("edge_yew", "Border Town Yew", tileX = 49, tileY = 13, type = "yew_tree", emoji = "🌳"))
    // Outlands Deep Zone
    list.add(WorldEntity("wildy_pker", "Vanguard Warrior (PKer)", tileX = 48, tileY = 5, type = "boss", emoji = "💀", combatLevel = 118, currentHp = 120, maxHp = 120))
    list.add(WorldEntity("wildy_runite", "Manite Rock", tileX = 52, tileY = 4, type = "manite_rock", emoji = "🌸"))
    list.add(WorldEntity("doom_boss", "Doom (Infernal Master)", tileX = 60, tileY = 3, type = "boss", emoji = "👹", combatLevel = 850, currentHp = 2000, maxHp = 2000))
    list.add(WorldEntity("doom_altar", "Infernal Altar", tileX = 62, tileY = 5, type = "altar", emoji = "🔥"))

    // --- WHITEFALL (Center: 28, 42) ---
    list.add(WorldEntity("fal_banker", "Whitefall Banker", tileX = 32, tileY = 41, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0))
    list.add(WorldEntity("fal_booth_1", "Bank Booth", tileX = 31, tileY = 42, type = "bank_booth"))
    list.add(WorldEntity("fal_booth_2", "Bank Booth", tileX = 33, tileY = 42, type = "bank_booth"))
    list.add(WorldEntity("fal_sir_tiffy", "Sir Alistair", tileX = 28, tileY = 44, type = "npc_sir_tiffy", emoji = "👴", combatLevel = 0))
    list.add(WorldEntity("fal_knight_1", "White Knight", tileX = 26, tileY = 40, type = "white_knight", emoji = "🛡️", combatLevel = 36))
    list.add(WorldEntity("fal_knight_2", "White Knight", tileX = 28, tileY = 40, type = "white_knight", emoji = "🛡️", combatLevel = 36))
    list.add(WorldEntity("fal_park_yew", "Whitefall Park Yew", tileX = 32, tileY = 46, type = "yew_tree", emoji = "🌳"))
    // Whitefall Mining Guild (South)
    list.add(WorldEntity("fal_coal_1", "Coal Rock", tileX = 27, tileY = 49, type = "coal_rock", emoji = "🪨"))
    list.add(WorldEntity("fal_coal_2", "Coal Rock", tileX = 28, tileY = 49, type = "coal_rock", emoji = "🪨"))
    list.add(WorldEntity("fal_mithril", "Mithril Rock", tileX = 29, tileY = 50, type = "mithril_rock", emoji = "🔷"))
    list.add(WorldEntity("fal_adamant", "Adamantite Rock", tileX = 30, tileY = 50, type = "adamantite_rock", emoji = "🟩"))
    list.add(WorldEntity("fal_gem", "Gem Rock", tileX = 26, tileY = 50, type = "gem_rock", emoji = "💎"))

    // --- SHADOWVALE (Center: 40, 58) ---
    list.add(WorldEntity("dray_banker", "Shadowvale Banker", tileX = 39, tileY = 56, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0))
    list.add(WorldEntity("dray_booth_1", "Bank Booth", tileX = 38, tileY = 57, type = "bank_booth"))
    list.add(WorldEntity("dray_booth_2", "Bank Booth", tileX = 40, tileY = 57, type = "bank_booth"))
    list.add(WorldEntity("dray_wom", "Elder Sage", tileX = 37, tileY = 59, type = "npc_wise_old_man", emoji = "🧙", combatLevel = 0))
    list.add(WorldEntity("dray_master_farmer", "Master Farmer", tileX = 41, tileY = 60, type = "npc_master_farmer", emoji = "👨‍🌾", combatLevel = 15))
    list.add(WorldEntity("dray_seed_stall", "Seed Stall", tileX = 42, tileY = 60, type = "seed_stall", emoji = "🌱"))
    list.add(WorldEntity("dray_willow_1", "Willow Tree", tileX = 43, tileY = 54, type = "willow_tree", emoji = "🌳"))
    list.add(WorldEntity("dray_willow_2", "Willow Tree", tileX = 45, tileY = 54, type = "willow_tree", emoji = "🌳"))
    list.add(WorldEntity("dray_willow_3", "Willow Tree", tileX = 44, tileY = 59, type = "willow_tree", emoji = "🌳"))
    list.add(WorldEntity("dray_clay", "Clay Rock", tileX = 36, tileY = 62, type = "clay_rock", emoji = "🧱"))

    // --- PORT SARIM (Center: 35, 72) ---
    list.add(WorldEntity("port_customs", "Customs Officer", tileX = 35, tileY = 72, type = "npc_customs_officer", emoji = "👮", combatLevel = 0))
    list.add(WorldEntity("port_captain", "Captain Tobias", tileX = 36, tileY = 72, type = "npc_customs_officer", emoji = "⛵", combatLevel = 0))
    list.add(WorldEntity("port_fish_net", "Net Fishing Spot", tileX = 36, tileY = 75, type = "net_spot", emoji = "🐟"))
    list.add(WorldEntity("port_fish_rod", "Fly Fishing Spot", tileX = 37, tileY = 75, type = "fly_fishing_spot", emoji = "🎣"))

    // --- DUNESHIRE (Center: 76, 58) ---
    list.add(WorldEntity("alkh_banker", "Duneshire Banker", tileX = 76, tileY = 57, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0))
    list.add(WorldEntity("alkh_booth_1", "Bank Booth", tileX = 75, tileY = 58, type = "bank_booth"))
    list.add(WorldEntity("alkh_booth_2", "Bank Booth", tileX = 77, tileY = 58, type = "bank_booth"))
    list.add(WorldEntity("alkh_shantay", "Desert Guard Rahal", tileX = 76, tileY = 72, type = "npc_shop_shantay", emoji = "👳", combatLevel = 0))
    list.add(WorldEntity("alkh_tanner", "Desert Tanner", tileX = 74, tileY = 62, type = "npc_tanner", emoji = "📜", combatLevel = 0))
    list.add(WorldEntity("alkh_furnace", "Desert Furnace", tileX = 73, tileY = 54, type = "furnace", emoji = "🔥"))
    list.add(WorldEntity("alkh_gold_1", "Gold Rock", tileX = 82, tileY = 64, type = "gold_rock", emoji = "🪙"))
    list.add(WorldEntity("alkh_gold_2", "Gold Rock", tileX = 83, tileY = 64, type = "gold_rock", emoji = "🪙"))
    list.add(WorldEntity("alkh_iron", "Iron Rock", tileX = 81, tileY = 65, type = "iron_rock", emoji = "🪨"))
    list.add(WorldEntity("alkh_kq", "Kalphite Queen", tileX = 80, tileY = 78, type = "boss", emoji = "🦂", combatLevel = 333, currentHp = 500, maxHp = 500))

    // --- MISTPORT & STARGAZER (Center: 14, 40) ---
    list.add(WorldEntity("cath_banker", "Mistport Banker", tileX = 14, tileY = 39, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0))
    list.add(WorldEntity("cath_booth_1", "Bank Booth", tileX = 13, tileY = 40, type = "bank_booth"))
    list.add(WorldEntity("cath_booth_2", "Bank Booth", tileX = 15, tileY = 40, type = "bank_booth"))
    list.add(WorldEntity("cath_range", "Seaside Range", tileX = 12, tileY = 41, type = "cooking_range", emoji = "🍳"))
    list.add(WorldEntity("cath_lobster", "Lobster Cage Spot", tileX = 14, tileY = 45, type = "lobster_spot", emoji = "🦞"))
    list.add(WorldEntity("cath_harpoon", "Harpoon Spot", tileX = 16, tileY = 45, type = "harpoon_spot", emoji = "🦈"))
    list.add(WorldEntity("cath_maple_1", "Maple Tree", tileX = 9, tileY = 36, type = "maple_tree", emoji = "🍁"))
    list.add(WorldEntity("cath_maple_2", "Maple Tree", tileX = 11, tileY = 36, type = "maple_tree", emoji = "🍁"))
    list.add(WorldEntity("cath_flax", "Flax Field", tileX = 16, tileY = 36, type = "flax_plant", emoji = "🌾"))
    list.add(WorldEntity("cath_wheel", "Spinning Wheel", tileX = 17, tileY = 37, type = "spinning_wheel", emoji = "🧶"))

    // --- SILVERGLADE CAPITAL (Center: 14, 55) ---
    list.add(WorldEntity("ard_banker", "Silverglade Banker", tileX = 14, tileY = 54, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0))
    list.add(WorldEntity("ard_booth_1", "Bank Booth", tileX = 13, tileY = 55, type = "bank_booth"))
    list.add(WorldEntity("ard_booth_2", "Bank Booth", tileX = 15, tileY = 55, type = "bank_booth"))
    list.add(WorldEntity("ard_baker_stall", "Baker's Stall", tileX = 12, tileY = 59, type = "baker_stall", emoji = "🥖"))
    list.add(WorldEntity("ard_silk_stall", "Silk Stall", tileX = 14, tileY = 59, type = "silk_stall", emoji = "🧣"))
    list.add(WorldEntity("ard_silver_stall", "Silver Stall", tileX = 15, tileY = 60, type = "silver_stall", emoji = "🪙"))
    list.add(WorldEntity("ard_gem_stall", "Gem Stall", tileX = 13, tileY = 62, type = "gem_stall", emoji = "💎"))
    list.add(WorldEntity("ard_knight", "Knight of Silverglade", tileX = 13, tileY = 60, type = "npc_knight_ardougne", emoji = "⚔️", combatLevel = 46))
    list.add(WorldEntity("ard_altar", "Monastery Altar", tileX = 6, tileY = 56, type = "church_altar", emoji = "✨"))
    list.add(WorldEntity("ard_magic_tree", "Magic Tree", tileX = 6, tileY = 64, type = "magic_tree", emoji = "✨"))

    // --- ISLE OF ZANDUR (Center: 35, 90) ---
    list.add(WorldEntity("kar_customs", "Customs Officer", tileX = 35, tileY = 87, type = "npc_customs_officer", emoji = "👮", combatLevel = 0))
    list.add(WorldEntity("kar_bank_chest", "Jungle Bank Chest", tileX = 35, tileY = 91, type = "bank_chest", emoji = "🏦"))
    list.add(WorldEntity("kar_banana_1", "Banana Tree", tileX = 30, tileY = 92, type = "tree", emoji = "🍌"))
    list.add(WorldEntity("kar_banana_2", "Banana Tree", tileX = 31, tileY = 93, type = "tree", emoji = "🍌"))
    list.add(WorldEntity("kar_harpoon", "Harpoon Fishing Spot", tileX = 36, tileY = 86, type = "harpoon_spot", emoji = "🦈"))
    list.add(WorldEntity("kar_karambwan", "Karambwan Spot", tileX = 37, tileY = 86, type = "karambwan_spot", emoji = "🐙"))
    list.add(WorldEntity("kar_gold", "Gold Rock", tileX = 38, tileY = 95, type = "gold_rock", emoji = "🪙"))
    list.add(WorldEntity("kar_gem", "Gem Rock", tileX = 39, tileY = 95, type = "gem_rock", emoji = "💎"))
    list.add(WorldEntity("kar_spider", "Jungle Spider", tileX = 28, tileY = 95, type = "boss", emoji = "🕷️", combatLevel = 44, currentHp = 60, maxHp = 60))

    return list
  }

  /**
   * Precomputed Solid/Blocked Tiles for the Unified World Map.
   */
  fun getBlockedTiles(): Set<GridTile> {
    val set = mutableSetOf<GridTile>()

    // Ocean water surrounding Isle of Zandur and Mistport
    for (x in 0 until WIDTH) {
      for (y in 0 until HEIGHT) {
        val biome = getTileBiome(x, y)
        if (biome == TileBiome.WATER || biome == TileBiome.OCEAN_WATER || biome == TileBiome.LAVA) {
          set.add(GridTile(x, y))
        }
        if (biome == TileBiome.MOUNTAIN_ROCK) {
          set.add(GridTile(x, y))
        }
      }
    }

    // Entities that block movement (trees, rocks, bank booths, furnaces, altars, fountains)
    getAllEntities().forEach { entity ->
      if (entity.type in listOf("yew_tree", "tree", "oak_tree", "maple_tree", "magic_tree", "manite_rock", "runite_rock", "copper_rock", "tin_rock", "iron_rock", "coal_rock", "mithril_rock", "adamantite_rock", "gold_rock", "silver_rock", "clay_rock", "gem_rock", "bank_booth", "bank_chest", "furnace", "anvil", "water_fountain", "fountain", "church_altar", "altar", "cooking_range", "spinning_wheel", "seed_stall", "baker_stall", "silk_stall", "silver_stall", "gem_stall")) {
        for (bx in 0 until entity.size) {
          for (by in 0 until entity.size) {
            set.add(GridTile(entity.tileX + bx, entity.tileY + by))
          }
        }
      }
    }

    return set
  }
}
