package com.example.data.model

/**
 * Multi-City World Zone Definitions for Eldorath Legends.
 * Provides authentic, indexed layouts for Lumbridge, Varrock, Falador,
 * Edgeville/Wilderness, Al Kharid, Grand Market, Catherby, Draynor Village,
 * Karamja, Ardougne, and Doom's Lair.
 */
object MultiCityZones {

  fun createLumbridgeZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        val isCastle = y in 2..7 && x in 5..13
        val isSwamp = y >= 14
        tiles[Pair(x, y)] = when {
          isCastle -> ZoneTileType.FLOOR_STONE
          isSwamp -> ZoneTileType.SWAMP_MUCK
          x == 9 && y in 8..14 -> ZoneTileType.PATH_COBBLE
          else -> ZoneTileType.GRASS
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("lumb_guide", "npc_guide", "Lumbridge Guide", "🧙", 9, 10, "Newcomer mentor.", isNpc = true),
      ZoneEntitySpawn("lumb_banker", "npc_banker", "Banker", "🧑‍💼", 8, 8, "Castle vault banker.", isNpc = true),
      ZoneEntitySpawn("lumb_bank_booth", "bank_booth", "Bank Booth", "🏦", 8, 9, "Lumbridge Castle Bank Booth.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("lumb_bank_chest", "bank_chest", "Bank Chest", "🏦", 9, 5, "Bank chest on castle roof.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("lumb_range", "cooking_range", "Cooking Range", "🍳", 8, 10, "Castle culinary stove.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("lumb_church_altar", "church_altar", "Church Altar", "✨", 12, 6, "Recharges Prayer points.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("lumb_tree_1", "tree", "Tree", "🌲", 3, 3, "A standard tree.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("lumb_tree_2", "tree", "Tree", "🌲", 15, 3, "A standard tree.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("lumb_oak", "oak_tree", "Oak Tree", "🌳", 11, 3, "An oak tree.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("lumb_copper", "copper_rock", "Copper Rock", "🪨", 3, 14, "Copper vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("lumb_tin", "tin_rock", "Tin Rock", "🪨", 5, 15, "Tin vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("lumb_iron", "iron_rock", "Iron Rock", "🪨", 15, 15, "Iron vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("lumb_fish_net", "net_spot", "Net Fishing Spot", "🐟", 14, 14, "Fresh shrimp and anchovies.", isResource = true),
      ZoneEntitySpawn("lumb_cow", "cow", "Cow", "🐄", 15, 11, "Moo!", combatLevel = 2, isCombatNpc = true, wanderRadius = 2),
      ZoneEntitySpawn("lumb_chicken", "chicken", "Chicken", "🐔", 2, 2, "Cluck!", combatLevel = 1, isCombatNpc = true, wanderRadius = 2),
      ZoneEntitySpawn("lumb_goblin", "goblin", "Goblin", "🧌", 12, 7, "A pesky goblin.", combatLevel = 5, isCombatNpc = true, wanderRadius = 3)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("lumbridge", "Lumbridge", 19, 19, 9, 10, "Harmony", blocked, tiles, entities)
  }

  fun createVarrockZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        tiles[Pair(x, y)] = when {
          x in 5..8 && y in 10..13 -> ZoneTileType.FLOOR_WOOD // West Bank
          x in 8..11 && y in 8..11 -> ZoneTileType.PATH_COBBLE // Central Square
          x >= 14 && y >= 14 -> ZoneTileType.DIRT // Southeast Mine
          else -> ZoneTileType.PATH_COBBLE
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("varr_banker", "npc_banker", "Varrock Banker", "🧑‍💼", 6, 11, "Guards Varrock West Bank.", isNpc = true),
      ZoneEntitySpawn("varr_bank_booth_1", "bank_booth", "Bank Booth", "🏦", 6, 12, "Varrock West Bank Counter.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("varr_bank_booth_2", "bank_booth", "Bank Booth", "🏦", 7, 12, "Varrock West Bank Counter.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("varr_aubury", "npc_shop_aubury", "Aubury", "🧙", 11, 11, "Sells elemental runes.", isNpc = true),
      ZoneEntitySpawn("varr_guard", "varrock_guard", "Varrock Guard", "💂", 7, 9, "Palace Gate Guard.", combatLevel = 21, isCombatNpc = true),
      ZoneEntitySpawn("varr_anvil", "anvil", "Smithy Anvil", "⚒️", 5, 14, "Hammering anvil.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("varr_furnace", "furnace", "Furnace", "🔥", 4, 14, "Smelting furnace.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("varr_tea_stall", "seed_stall", "Tea Stall", "🫖", 13, 11, "Steal cups of tea.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("varr_iron_rock", "iron_rock", "Iron Rock", "🪨", 15, 15, "Rich iron ore.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("varr_silver_rock", "silver_rock", "Silver Rock", "⚪", 16, 15, "Silver ore vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("varr_clay_rock", "clay_rock", "Clay Rock", "🧱", 14, 16, "Soft clay vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("varr_yew", "yew_tree", "Varrock Yew", "🌳", 3, 4, "A towering yew tree.", isResource = true, isBlocked = true)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("varrock", "Varrock", 19, 19, 9, 12, "Medieval", blocked, tiles, entities)
  }

  fun createFaladorZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        tiles[Pair(x, y)] = when {
          x in 2..8 && y in 2..8 -> ZoneTileType.MARBLE_STONE // White Knight Castle
          x in 10..14 && y in 8..11 -> ZoneTileType.FLOOR_WOOD // East Bank
          else -> ZoneTileType.GRASS
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("fal_banker", "npc_banker", "Falador Banker", "🧑‍💼", 12, 9, "Guards Falador East Bank.", isNpc = true),
      ZoneEntitySpawn("fal_bank_booth_1", "bank_booth", "Bank Booth", "🏦", 11, 10, "Falador Bank Booth.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("fal_bank_booth_2", "bank_booth", "Bank Booth", "🏦", 13, 10, "Falador Bank Booth.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("fal_sir_tiffy", "npc_sir_tiffy", "Sir Tiffy Cashien", "👴", 9, 11, "White Knight Elder on bench.", isNpc = true),
      ZoneEntitySpawn("fal_knight", "white_knight", "White Knight", "🛡️", 6, 7, "Protector of Asgarnia.", combatLevel = 36, isCombatNpc = true),
      ZoneEntitySpawn("fal_coal", "coal_rock", "Coal Rock", "🪨", 3, 14, "Mining guild coal vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("fal_mithril", "mithril_rock", "Mithril Rock", "🔷", 4, 15, "Mining guild mithril vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("fal_gem", "gem_rock", "Gem Rock", "💎", 5, 15, "Shining gem rock.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("fal_yew", "yew_tree", "Falador Park Yew", "🌳", 13, 13, "Majestic park yew tree.", isResource = true, isBlocked = true)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("falador", "Falador", 19, 19, 9, 11, "Fanfare", blocked, tiles, entities)
  }

  fun createEdgevilleWildernessZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        tiles[Pair(x, y)] = when {
          y < 10 -> ZoneTileType.DIRT // Wilderness
          y == 10 -> ZoneTileType.WALL_STONE // Wilderness Ditch
          x in 6..12 && y in 14..18 -> ZoneTileType.FLOOR_WOOD // Bank
          x in 17..18 && y in 8..18 && y != 12 -> ZoneTileType.WATER // River Lum
          x in 16..18 && y == 12 -> ZoneTileType.BRIDGE
          else -> ZoneTileType.GRASS
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("edge_banker", "npc_banker", "Banker", "🧑‍💼", 9, 17, "Edgeville vault guardian.", isNpc = true),
      ZoneEntitySpawn("edge_bank_1", "bank_booth", "Bank Booth", "🏦", 8, 16, "Edgeville Bank Booth.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("edge_bank_2", "bank_booth", "Bank Booth", "🏦", 10, 16, "Edgeville Bank Booth.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("edge_duradel", "npc_duradel", "Duradel", "💀", 7, 14, "Master Slayer trainer.", isNpc = true),
      ZoneEntitySpawn("edge_wom", "npc_wise_old_man", "Wise Old Man", "🧙", 11, 14, "Fabled adventurer.", isNpc = true),
      ZoneEntitySpawn("edge_furnace", "furnace", "Furnace", "🔥", 3, 15, "Smelting furnace.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("edge_anvil", "anvil", "Anvil", "⚒️", 4, 16, "Smithing anvil.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("edge_yew_1", "yew_tree", "Yew Tree", "🌳", 14, 14, "Edgeville yew tree.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("edge_fishing", "net_spot", "Fishing Spot", "🐟", 16, 11, "River fishing spot.", isResource = true),
      ZoneEntitySpawn("edge_chaos_altar", "altar", "Chaos Altar", "✨", 5, 4, "Dangerous Wilderness altar.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("edge_runite", "runite_rock", "Runite Rock", "💎", 14, 3, "High wildy runite ore.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("edge_pker", "boss", "Vanguard Pure", "💀", 10, 6, "Dangerous Wilderness PKer.", combatLevel = 118, isCombatNpc = true)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("edgeville_wilderness", "Edgeville & Wilderness", 19, 19, 9, 13, "Wilderness", blocked, tiles, entities)
  }

  fun createAlKharidZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        tiles[Pair(x, y)] = when {
          x in 6..10 && y in 8..11 -> ZoneTileType.FLOOR_WOOD // Bank
          x >= 13 && y in 8..12 -> ZoneTileType.FLOOR_STONE // Palace
          else -> ZoneTileType.SAND // Desert
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("alkh_banker", "npc_banker", "Al Kharid Banker", "🧑‍💼", 8, 9, "Desert vault keeper.", isNpc = true),
      ZoneEntitySpawn("alkh_bank_booth_1", "bank_booth", "Bank Booth", "🏦", 7, 10, "Al Kharid Bank Counter.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("alkh_bank_booth_2", "bank_booth", "Bank Booth", "🏦", 9, 10, "Al Kharid Bank Counter.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("alkh_shantay", "npc_shop_shantay", "Shantay", "👳", 8, 13, "Desert pass gatekeeper.", isNpc = true),
      ZoneEntitySpawn("alkh_tanner", "npc_tanner", "Desert Tanner", "📜", 5, 12, "Tans desert hides.", isNpc = true),
      ZoneEntitySpawn("alkh_furnace", "furnace", "Desert Furnace", "🔥", 6, 7, "Hot desert smelting furnace.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("alkh_gold", "gold_rock", "Gold Rock", "🪙", 15, 14, "Glittering gold vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("alkh_iron", "iron_rock", "Iron Rock", "🪨", 14, 15, "Desert iron vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("alkh_altar", "altar", "Fire Altar", "🔥", 3, 3, "Ruins of the Fire Altar.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("alkh_kq", "boss", "Kalphite Queen", "🦂", 9, 4, "Monarch of the Kalphite Hive.", combatLevel = 333, isCombatNpc = true)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("al_kharid", "Al Kharid", 19, 19, 8, 12, "Arabian", blocked, tiles, entities)
  }

  fun createGrandExchangeZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        val dist = kotlin.math.sqrt(((x - 9) * (x - 9) + (y - 9) * (y - 9)).toFloat())
        tiles[Pair(x, y)] = when {
          dist <= 3.8f -> ZoneTileType.MARBLE_STONE // Central Hub
          (x in 2..6 && y in 2..6) || (x in 12..16 && y in 12..16) -> ZoneTileType.GRASS // Garden
          else -> ZoneTileType.PATH_COBBLE
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("ge_clerk", "bank_booth", "Exchange Clerk", "💹", 9, 8, "Grand Market trading desk.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ge_booth_1", "bank_booth", "Bank Booth", "🏦", 8, 9, "Exchange Bank Booth.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ge_booth_2", "bank_booth", "Bank Booth", "🏦", 10, 9, "Exchange Bank Booth.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ge_chest", "bank_chest", "Bank Chest", "🏦", 9, 10, "Exchange Bank Chest.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ge_crier", "npc_town_crier", "Town Crier", "📢", 11, 12, "Shouts market trends.", isNpc = true),
      ZoneEntitySpawn("ge_fountain", "fountain", "Grand Fountain", "⛲", 14, 4, "Sparkling marble fountain.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ge_spirit_tree", "spirit_tree", "Spirit Tree", "🌳", 4, 4, "Gnome transport tree.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ge_yew", "yew_tree", "Grand Oak", "🌳", 14, 14, "Sprawling grand tree.", isResource = true, isBlocked = true)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("grand_exchange", "Grand Market", 19, 19, 9, 12, "Trade Parade", blocked, tiles, entities)
  }

  fun createCatherbyZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        tiles[Pair(x, y)] = when {
          y >= 15 && !(x in 12..14 && y <= 17) -> ZoneTileType.OCEAN_WATER // Southern Ocean
          x in 12..14 && y in 14..17 -> ZoneTileType.BRIDGE // Pier
          y in 12..14 -> ZoneTileType.BEACH_SAND // Beach
          x in 7..11 && y in 8..11 -> ZoneTileType.FLOOR_WOOD // Bank
          y <= 3 -> ZoneTileType.WALL_STONE // Mountain
          else -> ZoneTileType.GRASS // Village
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("cath_banker", "npc_banker_catherby", "Catherby Banker", "🧑‍💼", 9, 9, "Guards Catherby Bank.", isNpc = true),
      ZoneEntitySpawn("cath_booth_1", "bank_booth", "Bank Booth", "🏦", 8, 10, "Catherby seaside bank counter.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("cath_booth_2", "bank_booth", "Bank Booth", "🏦", 10, 10, "Catherby seaside bank counter.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("cath_range", "cooking_range", "Seaside Range", "🍳", 6, 11, "Cook fresh catches near the bank.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("cath_lobster", "lobster_spot", "Lobster Cage Spot", "🦞", 13, 16, "Cage prize lobsters from the pier.", isResource = true),
      ZoneEntitySpawn("cath_harpoon", "harpoon_spot", "Harpoon Spot", "🦈", 14, 16, "Harpoon tuna, swordfish, and sharks.", isResource = true),
      ZoneEntitySpawn("cath_maple_1", "maple_tree", "Maple Tree", "🍁", 4, 6, "Seers' Village maple tree.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("cath_maple_2", "maple_tree", "Maple Tree", "🍁", 6, 5, "Seers' Village maple tree.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("cath_flax", "flax_plant", "Flax Field", "🌾", 14, 6, "Lush blue flax fibers.", isInteractiveObject = true, isBlocked = false),
      ZoneEntitySpawn("cath_wheel", "spinning_wheel", "Spinning Wheel", "🧶", 15, 7, "Spin flax into bowstrings.", isInteractiveObject = true, isBlocked = true)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("catherby", "Catherby & Seers", 19, 19, 9, 11, "Sea Shanty", blocked, tiles, entities)
  }

  fun createDraynorVillageZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        tiles[Pair(x, y)] = when {
          x in 12..16 && y in 9..13 -> ZoneTileType.WATER // Willow Pond
          x in 6..10 && y in 8..12 -> ZoneTileType.FLOOR_WOOD // Bank
          x in 8..12 && y in 13..16 -> ZoneTileType.PATH_COBBLE // Market
          else -> ZoneTileType.AUTUMN_DIRT // Autumnal Loam
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("dray_banker", "npc_banker_draynor", "Draynor Banker", "🧑‍💼", 8, 9, "Village bank teller.", isNpc = true),
      ZoneEntitySpawn("dray_booth_1", "bank_booth", "Bank Booth", "🏦", 7, 10, "Draynor Bank Counter.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("dray_booth_2", "bank_booth", "Bank Booth", "🏦", 9, 10, "Draynor Bank Counter.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("dray_wom", "npc_wise_old_man", "Wise Old Man", "🧙", 6, 11, "Lives in Draynor next to the bank.", isNpc = true),
      ZoneEntitySpawn("dray_master_farmer", "npc_master_farmer", "Master Farmer", "👨‍🌾", 9, 14, "Thieving target carrying valuable seeds.", isNpc = true, wanderRadius = 2),
      ZoneEntitySpawn("dray_seed_stall", "seed_stall", "Seed Stall", "🌱", 11, 14, "Steal herb and allotment seeds.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("dray_willow_1", "willow_tree", "Willow Tree", "🌳", 12, 8, "Famous Draynor pond willow.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("dray_willow_2", "willow_tree", "Willow Tree", "🌳", 16, 9, "Weeping pond willow.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("dray_willow_3", "willow_tree", "Willow Tree", "🌳", 14, 14, "Waterside willow tree.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("dray_clay", "clay_rock", "Clay Rock", "🧱", 4, 14, "Potter's clay vein.", isResource = true, isBlocked = true)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("draynor_village", "Draynor Village", 19, 19, 9, 12, "Spooky", blocked, tiles, entities)
  }

  fun createKaramjaZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        tiles[Pair(x, y)] = when {
          y >= 14 && (x < 8 || x > 10) -> ZoneTileType.OCEAN_WATER // Tropical Ocean
          x in 8..10 && y in 12..17 -> ZoneTileType.BRIDGE // Musa Point Pier
          y in 12..13 -> ZoneTileType.BEACH_SAND // Shoreline
          y in 2..5 && x in 2..8 -> ZoneTileType.WALL_STONE // Volcanic Basalt
          else -> ZoneTileType.JUNGLE // Dense Rainforest
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("kar_customs", "npc_customs_officer", "Customs Officer", "👮", 9, 13, "Inspects cargo from Port Sarim.", isNpc = true),
      ZoneEntitySpawn("kar_bank_chest", "bank_chest", "Jungle Bank Chest", "🏦", 9, 10, "Musa Point deposit vault.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("kar_banana_1", "tree", "Banana Tree", "🍌", 4, 11, "Pick sweet bananas from the plantation.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("kar_banana_2", "tree", "Banana Tree", "🍌", 5, 12, "Pick sweet bananas.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("kar_harpoon", "harpoon_spot", "Harpoon Spot", "🦈", 8, 16, "Harpoon tuna and swordfish.", isResource = true),
      ZoneEntitySpawn("kar_karambwan", "karambwan_spot", "Karambwan Spot", "🐙", 10, 16, "Fish for rare Karambwan.", isResource = true),
      ZoneEntitySpawn("kar_gold", "gold_rock", "Gold Rock", "🪙", 3, 4, "Brimhaven gold vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("kar_gem", "gem_rock", "Gem Rock", "💎", 5, 4, "Red topaz and jade gem vein.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("kar_spider", "boss", "Jungle Spider", "🕷️", 14, 8, "Deadly poisonous jungle spider.", combatLevel = 44, isCombatNpc = true)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("karamja", "Karamja & Musa Point", 19, 19, 9, 11, "Jungle", blocked, tiles, entities)
  }

  fun createArdougneZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        tiles[Pair(x, y)] = when {
          x in 7..8 && y !in 11..13 -> ZoneTileType.WATER // Canal
          x in 6..9 && y in 11..13 -> ZoneTileType.BRIDGE // Bridge
          x in 11..15 && y in 4..8 -> ZoneTileType.MARBLE_STONE // Royal Bank
          x in 10..15 && y in 9..14 -> ZoneTileType.PATH_COBBLE // Market
          else -> ZoneTileType.FLOOR_STONE
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("ard_banker_n", "npc_banker_ardougne", "Ardougne Banker", "🧑‍💼", 13, 5, "Royal Bank of Ardougne teller.", isNpc = true),
      ZoneEntitySpawn("ard_bank_booth_1", "bank_booth", "Bank Booth", "🏦", 12, 6, "Ardougne Bank Booth.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ard_bank_booth_2", "bank_booth", "Bank Booth", "🏦", 14, 6, "Ardougne Bank Booth.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ard_baker_stall", "baker_stall", "Baker's Stall", "🥖", 11, 10, "Steal cakes and bread from the baker.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ard_silk_stall", "silk_stall", "Silk Stall", "🧣", 13, 10, "Steal silk bolts (worth 60 GP).", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ard_silver_stall", "silver_stall", "Silver Stall", "🪙", 14, 11, "Steal valuable silver crafts.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ard_gem_stall", "gem_stall", "Gem Stall", "💎", 12, 13, "Steal cut sapphires and rubies.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ard_knight", "npc_knight_ardougne", "Knight of Ardougne", "⚔️", 12, 11, "Patrols the marketplace. Pickpocket for 50 GP.", combatLevel = 46, isCombatNpc = true, wanderRadius = 2),
      ZoneEntitySpawn("ard_altar", "church_altar", "Monastery Altar", "✨", 4, 6, "Ardougne holy prayer altar.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("ard_magic_tree", "magic_tree", "Magic Tree", "✨", 4, 14, "Glows with magical aura.", isResource = true, isBlocked = true)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("ardougne", "East Ardougne", 19, 19, 9, 12, "Kingdom", blocked, tiles, entities)
  }

  fun createDoomLairZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val tiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()
    for (x in 0 until 19) {
      for (y in 0 until 19) {
        tiles[Pair(x, y)] = when {
          y in 8..9 && x in 1..17 && x != 9 -> ZoneTileType.LAVA
          y in 8..9 && x == 9 -> ZoneTileType.BRIDGE
          else -> ZoneTileType.FLOOR_STONE
        }
      }
    }
    val entities = listOf(
      ZoneEntitySpawn("doom_boss", "boss", "Doom", "👹", 8, 3, "Infernal Lair Master.", combatLevel = 850, isCombatNpc = true),
      ZoneEntitySpawn("doom_guard", "boss", "TzHaar-Ket", "🛡️", 5, 5, "Obsidian champion.", combatLevel = 149, isCombatNpc = true),
      ZoneEntitySpawn("doom_obsidian", "runite_rock", "Obsidian Vein", "🪨", 3, 13, "Rare volcanic mineral.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("doom_altar", "altar", "Infernal Altar", "🔥", 15, 13, "Empowered by lava.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("doom_obelisk", "teleport_obelisk", "Lair Obelisk", "⚡", 9, 16, "Trans-dimensional rift.", isInteractiveObject = true, isBlocked = true)
    )
    entities.filter { it.isBlocked }.forEach { blocked.add(Pair(it.tileX, it.tileY)) }
    return ZoneDefinition("doom_lair", "Doom's Lair", 19, 19, 9, 14, "Inferno", blocked, tiles, entities)
  }
}
