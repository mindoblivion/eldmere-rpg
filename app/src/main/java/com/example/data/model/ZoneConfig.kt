package com.example.data.model

object ZoneConfig {

  val TUTORIAL_ISLAND: ZoneDefinition = createTutorialIslandZone()
  val BRINDLE_MAINLAND: ZoneDefinition = createBrindleMainlandZone()
  val LUMBRIDGE: ZoneDefinition = MultiCityZones.createLumbridgeZone()
  val VARROCK: ZoneDefinition = MultiCityZones.createVarrockZone()
  val FALADOR: ZoneDefinition = MultiCityZones.createFaladorZone()
  val EDGEVILLE_WILDERNESS: ZoneDefinition = MultiCityZones.createEdgevilleWildernessZone()
  val AL_KHARID: ZoneDefinition = MultiCityZones.createAlKharidZone()
  val GRAND_EXCHANGE: ZoneDefinition = MultiCityZones.createGrandExchangeZone()
  val CATHERBY: ZoneDefinition = MultiCityZones.createCatherbyZone()
  val DRAYNOR_VILLAGE: ZoneDefinition = MultiCityZones.createDraynorVillageZone()
  val KARAMJA: ZoneDefinition = MultiCityZones.createKaramjaZone()
  val ARDOUGNE: ZoneDefinition = MultiCityZones.createArdougneZone()
  val DOOM_LAIR: ZoneDefinition = MultiCityZones.createDoomLairZone()
  val GRIMJAW_LAIR: ZoneDefinition = createGrimjawsLairZone()

  val ZONES: Map<String, ZoneDefinition> = mapOf(
    "starter_isle" to TUTORIAL_ISLAND,
    "tutorial_island" to TUTORIAL_ISLAND,
    "brindle_mainland" to BRINDLE_MAINLAND,
    "brindle_town" to BRINDLE_MAINLAND,
    "lumbridge" to LUMBRIDGE,
    "varrock" to VARROCK,
    "falador" to FALADOR,
    "edgeville_wilderness" to EDGEVILLE_WILDERNESS,
    "al_kharid" to AL_KHARID,
    "grand_exchange" to GRAND_EXCHANGE,
    "catherby" to CATHERBY,
    "draynor_village" to DRAYNOR_VILLAGE,
    "karamja" to KARAMJA,
    "ardougne" to ARDOUGNE,
    "doom_lair" to DOOM_LAIR,
    "grimjaw_lair" to GRIMJAW_LAIR
  )

  fun getZone(id: String): ZoneDefinition {
    return ZONES[id] ?: BRINDLE_MAINLAND
  }

  private fun createTutorialIslandZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val customTiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()

    // Water border around 20x20 island
    for (x in 0 until 20) {
      for (y in 0 until 20) {
        if (x == 0 || x == 19 || y == 0 || y == 19) {
          customTiles[Pair(x, y)] = ZoneTileType.WATER
          blocked.add(Pair(x, y))
        } else {
          customTiles[Pair(x, y)] = ZoneTileType.GRASS
        }
      }
    }

    // Cobblestone path
    for (y in 8..15) {
      customTiles[Pair(9, y)] = ZoneTileType.PATH_COBBLE
    }
    for (x in 6..14) {
      customTiles[Pair(x, 12)] = ZoneTileType.PATH_COBBLE
    }

    // Water fishing area East
    for (y in 8..12) {
      customTiles[Pair(16, y)] = ZoneTileType.WATER
      customTiles[Pair(17, y)] = ZoneTileType.WATER
      blocked.add(Pair(16, y))
      blocked.add(Pair(17, y))
    }

    val spawns = listOf(
      ZoneEntitySpawn(
        id = "tut_guide",
        entityType = "npc_guide",
        name = "Starter Isle Guide",
        emoji = "🧙",
        tileX = 9,
        tileY = 12,
        examineText = "The Starter Isle Guide teaches newcomers how to play ${GameConstants.GAME_NAME}.",
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "tut_survival_expert",
        entityType = "npc_guide",
        name = "Survival Expert",
        emoji = "🧔",
        tileX = 12,
        tileY = 12,
        examineText = "Teaches Woodcutting & Firemaking skills.",
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "tut_chef",
        entityType = "npc_guide",
        name = "Master Chef",
        emoji = "👨‍🍳",
        tileX = 14,
        tileY = 11,
        examineText = "Teaches Fishing & Cooking skills.",
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "tut_smithing_instructor",
        entityType = "npc_guide",
        name = "Mining & Smithing Instructor",
        emoji = "⛏️",
        tileX = 5,
        tileY = 11,
        examineText = "Teaches Mining ores and Smithing weapons.",
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "tut_combat_instructor",
        entityType = "npc_guide",
        name = "Combat Instructor",
        emoji = "⚔️",
        tileX = 6,
        tileY = 8,
        examineText = "Teaches basic melee, ranged, and magic combat mechanics.",
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "tut_banker",
        entityType = "npc_banker",
        name = "Banker",
        emoji = "🧑‍💼",
        tileX = 10,
        tileY = 14,
        examineText = "A helpful banker who manages the island vault.",
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "tut_bank_booth",
        entityType = "bank_booth",
        name = "Bank Booth",
        emoji = "🏦",
        tileX = 10,
        tileY = 13,
        examineText = "A secure bank booth to deposit and withdraw items.",
        isInteractiveObject = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "tut_tree_1",
        entityType = "tree",
        name = "Tree",
        emoji = "🌲",
        tileX = 13,
        tileY = 12,
        examineText = "A healthy oak-like tree suitable for woodcutting.",
        isResource = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "tut_tree_2",
        entityType = "tree",
        name = "Tree",
        emoji = "🌲",
        tileX = 14,
        tileY = 13,
        examineText = "A standard tree.",
        isResource = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "tut_fish_spot",
        entityType = "net_spot",
        name = "Fishing Spot",
        emoji = "🐟",
        tileX = 15,
        tileY = 10,
        examineText = "Small shrimps and anchovies swim here.",
        isResource = true
      ),
      ZoneEntitySpawn(
        id = "tut_cooking_range",
        entityType = "cooking_range",
        name = "Cooking Range",
        emoji = "🍳",
        tileX = 12,
        tileY = 10,
        examineText = "A warm iron stove suitable for cooking food.",
        isInteractiveObject = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "tut_copper_rock",
        entityType = "copper_rock",
        name = "Copper Rock",
        emoji = "🪨",
        tileX = 5,
        tileY = 12,
        examineText = "A rock vein rich in copper ore.",
        isResource = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "tut_tin_rock",
        entityType = "tin_rock",
        name = "Tin Rock",
        emoji = "🪨",
        tileX = 4,
        tileY = 12,
        examineText = "A rock vein containing tin ore.",
        isResource = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "tut_furnace",
        entityType = "furnace",
        name = "Furnace",
        emoji = "🔥",
        tileX = 6,
        tileY = 11,
        examineText = "A small stone furnace for smelting ores into bars.",
        isInteractiveObject = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "tut_anvil",
        entityType = "anvil",
        name = "Anvil",
        emoji = "⚒️",
        tileX = 7,
        tileY = 12,
        examineText = "A small tutorial anvil for smithing weapons and tools.",
        isInteractiveObject = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "tut_rat_1",
        entityType = "giant_rat",
        name = "Giant rat",
        emoji = "🐀",
        tileX = 5,
        tileY = 8,
        examineText = "A vicious rodent in the combat arena.",
        combatLevel = 3,
        wanderRadius = 2,
        isCombatNpc = true
      ),
      ZoneEntitySpawn(
        id = "tut_chicken_1",
        entityType = "chicken",
        name = "Chicken",
        emoji = "🐔",
        tileX = 12,
        tileY = 14,
        examineText = "A feathery bird.",
        combatLevel = 1,
        wanderRadius = 2,
        isCombatNpc = true
      )
    )

    // Add blocked entity positions
    spawns.filter { it.isBlocked }.forEach {
      blocked.add(Pair(it.tileX, it.tileY))
    }

    return ZoneDefinition(
      id = "tutorial_island",
      name = "Starter Isle",
      width = 20,
      height = 20,
      spawnTileX = 9,
      spawnTileY = 11,
      musicTrack = "Newbie Melody",
      blockedTiles = blocked,
      customTileMap = customTiles,
      entities = spawns
    )
  }

  private fun createBrindleMainlandZone(): ZoneDefinition {
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val customTiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()

    val width = 40
    val height = 40

    // Base Grass
    for (x in 0 until width) {
      for (y in 0 until height) {
        customTiles[Pair(x, y)] = ZoneTileType.GRASS
      }
    }

    // Outer boundary walls / blocked borders
    for (x in 0 until width) {
      blocked.add(Pair(x, 0))
      blocked.add(Pair(x, height - 1))
    }
    for (y in 0 until height) {
      blocked.add(Pair(0, y))
      blocked.add(Pair(width - 1, y))
    }

    // Cobblestone Town Roads
    // Main North-South road (x=20, y=5..28)
    for (y in 5..28) {
      customTiles[Pair(19, y)] = ZoneTileType.PATH_COBBLE
      customTiles[Pair(20, y)] = ZoneTileType.PATH_COBBLE
      customTiles[Pair(21, y)] = ZoneTileType.PATH_COBBLE
    }
    // Main East-West road (y=20, x=10..32)
    for (x in 10..32) {
      customTiles[Pair(x, 19)] = ZoneTileType.PATH_COBBLE
      customTiles[Pair(x, 20)] = ZoneTileType.PATH_COBBLE
      customTiles[Pair(x, 21)] = ZoneTileType.PATH_COBBLE
    }

    // Central Plaza (18..22, 18..22)
    for (x in 17..23) {
      for (y in 17..23) {
        customTiles[Pair(x, y)] = ZoneTileType.PATH_COBBLE
      }
    }

    // River on East (x=33..36, y=0..39)
    for (x in 33..36) {
      for (y in 0 until height) {
        if (y in 19..21 && x in 33..36) {
          customTiles[Pair(x, y)] = ZoneTileType.BRIDGE // Bridge across the river
        } else {
          customTiles[Pair(x, y)] = ZoneTileType.WATER
          blocked.add(Pair(x, y))
        }
      }
    }

    // Buildings with Wooden floors & blocked wall perimeters
    fun buildHouse(startX: Int, startY: Int, w: Int, h: Int, doorX: Int, doorY: Int) {
      for (x in startX until startX + w) {
        for (y in startY until startY + h) {
          val isPerimeter = x == startX || x == startX + w - 1 || y == startY || y == startY + h - 1
          if (isPerimeter) {
            if (x == doorX && y == doorY) {
              customTiles[Pair(x, y)] = ZoneTileType.FLOOR_WOOD // Open door
            } else {
              customTiles[Pair(x, y)] = ZoneTileType.WALL_STONE
              blocked.add(Pair(x, y))
            }
          } else {
            customTiles[Pair(x, y)] = ZoneTileType.FLOOR_WOOD
          }
        }
      }
    }

    // 1. Bank Building (x=23..27, y=14..18), door at (23, 17)
    buildHouse(23, 14, 5, 5, 23, 17)

    // 2. Cook's Kitchen (x=13..17, y=14..18), door at (17, 17)
    buildHouse(13, 14, 5, 5, 17, 17)

    // 3. General Store (x=13..17, y=22..26), door at (17, 23)
    buildHouse(13, 22, 5, 5, 17, 23)

    // 4. Sword & Armor Shop (x=23..27, y=22..26), door at (23, 23)
    buildHouse(23, 22, 5, 5, 23, 23)

    // 5. Small Church (x=13..17, y=8..12), door at (15, 12)
    buildHouse(13, 8, 5, 5, 15, 12)

    // 6. Decorative House 1 (x=23..27, y=8..12), door at (25, 12)
    buildHouse(23, 8, 5, 5, 25, 12)

    // 7. Decorative House 2 (x=8..11, y=14..18), door at (11, 16)
    buildHouse(8, 14, 4, 5, 11, 16)

    // 8. Decorative House 3 (x=8..11, y=22..26), door at (11, 24)
    buildHouse(8, 22, 4, 5, 11, 24)

    // 9. Decorative House 4 (x=28..31, y=14..18), door at (28, 16)
    buildHouse(28, 14, 4, 5, 28, 16)

    // 10. Decorative House 5 (x=28..31, y=22..26), door at (28, 24)
    buildHouse(28, 22, 4, 5, 28, 24)

    // Fenced Cow Pasture (Southwest: x=9..17, y=30..37)
    for (x in 9..17) {
      customTiles[Pair(x, 30)] = ZoneTileType.FENCE; blocked.add(Pair(x, 30))
      customTiles[Pair(x, 37)] = ZoneTileType.FENCE; blocked.add(Pair(x, 37))
    }
    for (y in 30..37) {
      customTiles[Pair(9, y)] = ZoneTileType.FENCE; blocked.add(Pair(9, y))
      customTiles[Pair(17, y)] = ZoneTileType.FENCE; blocked.add(Pair(17, y))
    }
    // Gate at (17, 33)
    customTiles[Pair(17, 33)] = ZoneTileType.PATH_COBBLE
    blocked.remove(Pair(17, 33))

    // Fenced Chicken Coop (Southeast: x=23..29, y=30..35)
    for (x in 23..29) {
      customTiles[Pair(x, 30)] = ZoneTileType.FENCE; blocked.add(Pair(x, 30))
      customTiles[Pair(x, 35)] = ZoneTileType.FENCE; blocked.add(Pair(x, 35))
    }
    for (y in 30..35) {
      customTiles[Pair(23, y)] = ZoneTileType.FENCE; blocked.add(Pair(23, y))
      customTiles[Pair(29, y)] = ZoneTileType.FENCE; blocked.add(Pair(29, y))
    }
    // Gate at (23, 32)
    customTiles[Pair(23, 32)] = ZoneTileType.PATH_COBBLE
    blocked.remove(Pair(23, 32))

    // Town Wall at South (y=28, x=1..32 with gate at x=19..21)
    for (x in 1..32) {
      if (x !in 19..21) {
        customTiles[Pair(x, 28)] = ZoneTileType.WALL_STONE
        blocked.add(Pair(x, 28))
      }
    }

    val spawns = mutableListOf(
      // Central Fountain
      ZoneEntitySpawn(
        id = "brindle_fountain",
        entityType = "fountain",
        name = "Plaza Fountain",
        emoji = "⛲",
        tileX = 20,
        tileY = 20,
        examineText = "A decorative stone fountain in the center of Brindle. Fresh, sparkling water flows endlessly.",
        isInteractiveObject = true,
        isBlocked = true
      ),

      // Town Noticeboard / Sign
      ZoneEntitySpawn(
        id = "brindle_town_sign",
        entityType = "town_sign",
        name = "Brindle Town Noticeboard",
        emoji = "🪧",
        tileX = 20,
        tileY = 22,
        examineText = "Welcome to Brindle! 'Peace, Trade, and Prosperity in ${GameConstants.WORLD_NAME}'.",
        isInteractiveObject = true
      ),

      // Bank: 2 booths + Banker
      ZoneEntitySpawn(
        id = "brindle_banker",
        entityType = "npc_banker",
        name = "Banker",
        emoji = "🧑‍💼",
        tileX = 25,
        tileY = 16,
        examineText = "A trustworthy banker guarding the town vault.",
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "brindle_bank_booth_1",
        entityType = "bank_booth",
        name = "Bank Booth",
        emoji = "🏦",
        tileX = 24,
        tileY = 15,
        examineText = "A secure bank counter.",
        isInteractiveObject = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "brindle_bank_booth_2",
        entityType = "bank_booth",
        name = "Bank Booth",
        emoji = "🏦",
        tileX = 26,
        tileY = 15,
        examineText = "A secure bank counter.",
        isInteractiveObject = true,
        isBlocked = true
      ),

      // Kitchen: Cook + Cooking Range
      ZoneEntitySpawn(
        id = "brindle_cook",
        entityType = "npc_cook",
        name = "Cook",
        emoji = "👨‍🍳",
        tileX = 15,
        tileY = 16,
        examineText = "The head chef of Brindle. Looks frantic about the upcoming feast!",
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "brindle_kitchen_range",
        entityType = "cooking_range",
        name = "Cook's Range",
        emoji = "🍳",
        tileX = 14,
        tileY = 15,
        examineText = "A top-tier culinary range that bakes and cooks with exceptional heat control.",
        isInteractiveObject = true,
        isBlocked = true
      ),

      // General Store: Shopkeeper
      ZoneEntitySpawn(
        id = "brindle_general_shopkeeper",
        entityType = "npc_shopkeeper_general",
        name = "Shopkeeper",
        emoji = "🏪",
        tileX = 15,
        tileY = 24,
        examineText = "Runs the Brindle General Store. Buys and sells everyday provisions.",
        isNpc = true
      ),

      // Sword & Armor Shop: Brian
      ZoneEntitySpawn(
        id = "brindle_weapon_shopkeeper",
        entityType = "npc_shopkeeper_weapons",
        name = "Brian (Armourer)",
        emoji = "⚔️",
        tileX = 25,
        tileY = 24,
        examineText = "A burly smith selling bronze, iron, and steel weaponry and armor.",
        isNpc = true
      ),

      // Smithing Shop & Forge: Haf the Blacksmith, Furnace, Anvil
      ZoneEntitySpawn(
        id = "brindle_smithing_shopkeeper",
        entityType = "npc_shopkeeper_smithing",
        name = "Haf (Blacksmith)",
        emoji = "⚒️",
        tileX = 26,
        tileY = 25,
        examineText = "The master blacksmith of Brindle. Sells ores, bars, and hammers, and handles orders.",
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "brindle_furnace",
        entityType = "furnace",
        name = "Furnace",
        emoji = "🔥",
        tileX = 26,
        tileY = 23,
        examineText = "A roaring town furnace used for smelting ores into bars.",
        isInteractiveObject = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "brindle_anvil",
        entityType = "anvil",
        name = "Anvil",
        emoji = "⚒️",
        tileX = 27,
        tileY = 24,
        examineText = "A heavy iron anvil used for smithing weapons, armours, and tools.",
        isInteractiveObject = true,
        isBlocked = true
      ),

      // Tanner: Ellis near cow pasture
      ZoneEntitySpawn(
        id = "brindle_tanner",
        entityType = "npc_tanner",
        name = "Ellis (Tanner)",
        emoji = "📜",
        tileX = 14,
        tileY = 26,
        examineText = "Ellis the Tanner tans raw cowhides into soft leather for 1 coin each.",
        isNpc = true
      ),

      // Spinning Wheel
      ZoneEntitySpawn(
        id = "brindle_spinning_wheel",
        entityType = "spinning_wheel",
        name = "Spinning Wheel",
        emoji = "🧶",
        tileX = 16,
        tileY = 25,
        examineText = "A wooden spinning wheel for spinning flax into bowstrings.",
        isInteractiveObject = true,
        isBlocked = true
      ),

      // Church: Altar & High Priest Joshua
      ZoneEntitySpawn(
        id = "brindle_church_altar",
        entityType = "church_altar",
        name = "Altar of Eldara",
        emoji = "✨",
        tileX = 15,
        tileY = 9,
        examineText = "A sacred holy altar. Pray here to recharge your prayer points.",
        isInteractiveObject = true,
        isBlocked = true
      ),
      ZoneEntitySpawn(
        id = "brindle_priest",
        entityType = "npc_priest",
        name = "High Priest Joshua",
        emoji = "👴",
        tileX = 14,
        tileY = 9,
        examineText = "A devout holy priest of the church.",
        isNpc = true
      ),

      // Town Guard at South Gate
      ZoneEntitySpawn(
        id = "brindle_town_guard",
        entityType = "npc_town_guard",
        name = "Town Guard",
        emoji = "💂",
        tileX = 20,
        tileY = 28,
        examineText = "A vigilant town watchman protecting the southern gate from goblins.",
        isNpc = true
      ),

      // East River: Fishing Tutor & Old Sailor & Fishing Spots
      ZoneEntitySpawn(
        id = "brindle_fishing_tutor",
        entityType = "npc_fishing_tutor",
        name = "Fishing Tutor",
        emoji = "🎣",
        tileX = 31,
        tileY = 18,
        examineText = "An expert river angler offering guidance.",
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "brindle_old_sailor",
        entityType = "npc_old_sailor",
        name = "Old Sailor",
        emoji = "⚓",
        tileX = 31,
        tileY = 22,
        examineText = "A salty old sailor with crazy sea tales.",
        wanderRadius = 2,
        isNpc = true
      ),
      ZoneEntitySpawn(
        id = "brindle_fish_net_1",
        entityType = "net_spot",
        name = "Net Fishing Spot",
        emoji = "🐟",
        tileX = 33,
        tileY = 16,
        examineText = "Fresh shrimps and anchovies swim here in the river shallows.",
        isResource = true
      ),
      ZoneEntitySpawn(
        id = "brindle_fish_fly_1",
        entityType = "fly_fishing_spot",
        name = "Fly Fishing Spot",
        emoji = "🎣",
        tileX = 33,
        tileY = 24,
        examineText = "River trout and salmon leap here!",
        isResource = true
      ),

      // Ambient Wandering Villagers
      ZoneEntitySpawn(
        id = "brindle_villager_1",
        entityType = "npc_villager",
        name = "Brindle Villager",
        emoji = "🧑",
        tileX = 19,
        tileY = 19,
        examineText = "A citizen of Brindle enjoying the sunny day.",
        wanderRadius = 3,
        isNpc = true,
        chatterLines = listOf("Nice weather today in Brindle.", "The village feast is going to be amazing!")
      ),
      ZoneEntitySpawn(
        id = "brindle_villager_2",
        entityType = "npc_villager",
        name = "Brindle Villager",
        emoji = "👩",
        tileX = 21,
        tileY = 21,
        examineText = "A local townsperson going about their daily business.",
        wanderRadius = 3,
        isNpc = true,
        chatterLines = listOf("I love the smell of fresh bread from the store.", "Be careful if you go south of the gate!")
      ),

      // North Forest & Mining (Y: 2..7)
      ZoneEntitySpawn("tree_n1", "tree", "Tree", "🌲", 16, 5, "An ordinary tree.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("tree_n2", "tree", "Tree", "🌲", 19, 4, "An ordinary tree.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("tree_oak1", "oak_tree", "Oak Tree", "🌳", 22, 4, "A sturdy oak tree requiring level 15 Woodcutting.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("tree_oak2", "oak_tree", "Oak Tree", "🌳", 25, 5, "A sturdy oak tree.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("rock_iron1", "iron_rock", "Iron Rock", "🪨", 11, 4, "A rich vein of iron ore (requires Mining level 15).", isResource = true, isBlocked = true),
      ZoneEntitySpawn("rock_iron2", "iron_rock", "Iron Rock", "🪨", 29, 4, "A rich vein of iron ore.", isResource = true, isBlocked = true),
      ZoneEntitySpawn("flax_1", "flax_plant", "Flax Plant", "🌾", 14, 6, "A soft blue-flowered flax plant. Tap Pick to gather flax fibers.", isResource = false, isInteractiveObject = true),
      ZoneEntitySpawn("flax_2", "flax_plant", "Flax Plant", "🌾", 15, 6, "A soft blue-flowered flax plant.", isResource = false, isInteractiveObject = true),
      ZoneEntitySpawn("flax_3", "flax_plant", "Flax Plant", "🌾", 14, 7, "A soft blue-flowered flax plant.", isResource = false, isInteractiveObject = true),
      ZoneEntitySpawn("flax_4", "flax_plant", "Flax Plant", "🌾", 15, 7, "A soft blue-flowered flax plant.", isResource = false, isInteractiveObject = true),

      // South Cow Pasture: 5 Cows
      ZoneEntitySpawn("cow_1", "cow", "Cow", "🐄", 12, 32, "A healthy dairy cow. You can use an empty bucket to milk her!", combatLevel = 2, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("cow_2", "cow", "Cow", "🐄", 15, 33, "Moo!", combatLevel = 2, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("cow_3", "cow", "Cow", "🐄", 13, 35, "Chewing grass contentedly.", combatLevel = 2, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("cow_4", "cow", "Cow", "🐄", 16, 32, "Moo!", combatLevel = 2, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("cow_5", "cow", "Cow", "🐄", 14, 34, "Produces rich milk, raw beef, and cowhides.", combatLevel = 2, wanderRadius = 2, isCombatNpc = true),

      // South Chicken Coop: 5 Chickens
      ZoneEntitySpawn("chicken_1", "chicken", "Chicken", "🐔", 24, 31, "Cluck cluck!", combatLevel = 1, wanderRadius = 1, isCombatNpc = true),
      ZoneEntitySpawn("chicken_2", "chicken", "Chicken", "🐔", 26, 31, "A feathery bird.", combatLevel = 1, wanderRadius = 1, isCombatNpc = true),
      ZoneEntitySpawn("chicken_3", "chicken", "Chicken", "🐔", 25, 33, "Pecking at seeds on the ground.", combatLevel = 1, wanderRadius = 1, isCombatNpc = true),
      ZoneEntitySpawn("chicken_4", "chicken", "Chicken", "🐔", 27, 32, "Cluck!", combatLevel = 1, wanderRadius = 1, isCombatNpc = true),
      ZoneEntitySpawn("chicken_5", "chicken", "Chicken", "🐔", 28, 33, "Drops feathers and bones when defeated.", combatLevel = 1, wanderRadius = 1, isCombatNpc = true),

      // South Goblin Camp: 4 Goblins
      ZoneEntitySpawn("goblin_1", "goblin", "Goblin", "🧌", 19, 36, "An ugly goblin scout.", combatLevel = 5, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("goblin_2", "goblin", "Goblin", "🧌", 22, 36, "A grumpy green goblin.", combatLevel = 5, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("goblin_3", "goblin", "Goblin", "🧌", 20, 37, "Armed with a crude weapon.", combatLevel = 5, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("goblin_4", "goblin", "Goblin", "🧌", 23, 37, "A menacing goblin raider.", combatLevel = 5, wanderRadius = 2, isCombatNpc = true),

      // Northern Forest: 3 Poachers (Ranged)
      ZoneEntitySpawn("poacher_1", "poacher", "Poacher", "🏹", 8, 4, "An illegal poacher firing arrows from the trees.", combatLevel = 9, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("poacher_2", "poacher", "Poacher", "🏹", 10, 4, "A sharp-eyed wilderness hunter.", combatLevel = 9, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("poacher_3", "poacher", "Poacher", "🏹", 12, 5, "Fires deadly bronze and iron arrows.", combatLevel = 9, wanderRadius = 2, isCombatNpc = true),

      // Eastern River: 3 Hedge Mages (Magic)
      ZoneEntitySpawn("hedge_mage_1", "hedge_mage", "Hedge Mage", "🧙", 22, 10, "A rogue hedge wizard practicing elemental strikes.", combatLevel = 7, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("hedge_mage_2", "hedge_mage", "Hedge Mage", "🧙", 24, 12, "Casts Wind Strike spells from across the river.", combatLevel = 7, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("hedge_mage_3", "hedge_mage", "Hedge Mage", "🧙", 23, 15, "A dark practitioner of ancient runes.", combatLevel = 7, wanderRadius = 2, isCombatNpc = true),

      // Northern Rocks: 4 Cave Bats (Erratic Flying)
      ZoneEntitySpawn("cave_bat_1", "cave_bat", "Cave bat", "🦇", 9, 3, "An erratic flying cave bat.", combatLevel = 5, wanderRadius = 3, isCombatNpc = true),
      ZoneEntitySpawn("cave_bat_2", "cave_bat", "Cave bat", "🦇", 10, 3, "An erratic flying cave bat.", combatLevel = 5, wanderRadius = 3, isCombatNpc = true),
      ZoneEntitySpawn("cave_bat_3", "cave_bat", "Cave bat", "🦇", 12, 3, "An erratic flying cave bat.", combatLevel = 5, wanderRadius = 3, isCombatNpc = true),
      ZoneEntitySpawn("cave_bat_4", "cave_bat", "Cave bat", "🦇", 28, 3, "An erratic flying cave bat.", combatLevel = 5, wanderRadius = 3, isCombatNpc = true),

      // West Graveyard: 3 Skeletons & 2 Dark Acolytes & Crypt
      ZoneEntitySpawn("crypt_entrance", "crypt_door", "Crypt Entrance", "🚪", 3, 15, "A dark entrance leading down into the ancient crypts.", isInteractiveObject = true, isBlocked = true),
      ZoneEntitySpawn("skeleton_1", "skeleton", "Skeleton", "💀", 3, 16, "A reanimated warrior guarding the graveyard.", combatLevel = 22, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("skeleton_2", "skeleton", "Skeleton", "💀", 4, 18, "A reanimated warrior with rattling bones.", combatLevel = 22, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("skeleton_3", "skeleton", "Skeleton", "💀", 5, 17, "A fierce skeletal warrior.", combatLevel = 22, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("dark_acolyte_1", "dark_acolyte", "Dark acolyte", "🧙‍♂️", 3, 19, "A cloaked practitioner of dark magic.", combatLevel = 18, wanderRadius = 2, isCombatNpc = true),
      ZoneEntitySpawn("dark_acolyte_2", "dark_acolyte", "Dark acolyte", "🧙‍♂️", 4, 21, "Casts shadowy magic spells from afar.", combatLevel = 18, wanderRadius = 2, isCombatNpc = true),

      // Brindle Town Plaza: Wizard Zephyr (Rune Shop NPC)
      ZoneEntitySpawn("npc_wizard_zephyr", "npc_wizard_zephyr", "Wizard Zephyr", "🧙‍♂️", 22, 20, "Sells elemental runes and basic staves."),

      // Brindle Town Gate: Slayer Master Vanya
      ZoneEntitySpawn("npc_slayer_vanya", "npc_slayer_vanya", "Slayer Master Vanya", "💀", 20, 24, "A seasoned Slayer Master assigning combat tasks.", isNpc = true),

      // South Goblin Camp: Grimjaw's Lair Cave Entrance
      ZoneEntitySpawn("grimjaw_cave_entrance", "grimjaw_cave_entrance", "Grimjaw's Lair", "🕳️", 21, 38, "Enter Grimjaw's Lair (Warning: Dangerous boss encounter).", isInteractiveObject = true, isBlocked = true)
    )

    // Add blocked positions of spawns
    spawns.filter { it.isBlocked }.forEach {
      blocked.add(Pair(it.tileX, it.tileY))
    }

    return ZoneDefinition(
      id = "brindle_mainland",
      name = "Brindle (Mainland)",
      width = width,
      height = height,
      spawnTileX = 20,
      spawnTileY = 21,
      musicTrack = "Harmony",
      blockedTiles = blocked,
      customTileMap = customTiles,
      entities = spawns
    )
  }

  private fun createGrimjawsLairZone(): ZoneDefinition {
    val width = 25
    val height = 25
    val blocked = mutableSetOf<Pair<Int, Int>>()
    val customTiles = mutableMapOf<Pair<Int, Int>, ZoneTileType>()

    for (x in 0 until width) {
      for (y in 0 until height) {
        if (x == 0 || x == width - 1 || y == 0 || y == height - 1) {
          customTiles[Pair(x, y)] = ZoneTileType.WATER
          blocked.add(Pair(x, y))
        } else if (x in 3..21 && y in 3..21) {
          customTiles[Pair(x, y)] = ZoneTileType.PATH_COBBLE
        } else {
          customTiles[Pair(x, y)] = ZoneTileType.DIRT
        }
      }
    }

    val spawns = listOf(
      ZoneEntitySpawn(
        id = "boss_grimjaw_1",
        entityType = "boss_grimjaw",
        name = "Grimjaw, the Goblin Warlord",
        emoji = "👺",
        tileX = 12,
        tileY = 10,
        examineText = "Grimjaw, the fearsome Goblin Warlord of the south.",
        combatLevel = 45,
        wanderRadius = 2,
        isCombatNpc = true
      ),
      ZoneEntitySpawn(
        id = "grimjaw_exit_ladder",
        entityType = "cave_exit",
        name = "Cave Exit",
        emoji = "🪜",
        tileX = 12,
        tileY = 22,
        examineText = "Climb the rope ladder to exit Grimjaw's Lair safely.",
        isInteractiveObject = true,
        isBlocked = true
      )
    )

    spawns.filter { it.isBlocked }.forEach {
      blocked.add(Pair(it.tileX, it.tileY))
    }

    return ZoneDefinition(
      id = "grimjaw_lair",
      name = "Grimjaw's Lair",
      width = width,
      height = height,
      spawnTileX = 12,
      spawnTileY = 21,
      musicTrack = "Warpath",
      blockedTiles = blocked,
      customTileMap = customTiles,
      entities = spawns
    )
  }
}
