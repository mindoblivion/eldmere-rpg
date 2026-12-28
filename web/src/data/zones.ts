import type { ZoneDefinition, ZoneTileType, ZoneEntitySpawn, ZonePropPlacement, ZoneBuilding, ZoneField } from "../types";

function key(x: number, y: number): string { return `${x},${y}`; }

function createStarterIsle(): ZoneDefinition {
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < 20; x++) {
    for (let y = 0; y < 20; y++) {
      if (x === 0 || x === 19 || y === 0 || y === 19) {
        customTiles.set(key(x, y), "WATER");
        blocked.add(key(x, y));
      } else {
        customTiles.set(key(x, y), "GRASS");
      }
    }
  }
  // Cobblestone path
  for (let y = 8; y <= 15; y++) customTiles.set(key(9, y), "PATH_COBBLE");
  for (let x = 6; x <= 14; x++) customTiles.set(key(x, 12), "PATH_COBBLE");
  // Water fishing area
  for (let y = 8; y <= 12; y++) {
    customTiles.set(key(16, y), "WATER"); customTiles.set(key(17, y), "WATER");
    blocked.add(key(16, y)); blocked.add(key(17, y));
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "tut_guide", entityType: "npc_guide", name: "Starter Isle Guide", emoji: "🧙", tileX: 9, tileY: 12, examineText: "Teaches newcomers how to play.", isNpc: true },
    { id: "tut_combat", entityType: "npc_combat_tutor", name: "Combat Instructor", emoji: "⚔️", tileX: 6, tileY: 8, examineText: "Teaches combat.", isNpc: true },
    { id: "tut_mining", entityType: "npc_mining_tutor", name: "Mining & Smithing Tutor", emoji: "⛏️", tileX: 5, tileY: 12, examineText: "Teaches Mining and Smithing.", isNpc: true },
    { id: "tut_fishing", entityType: "npc_fishing_tutor", name: "Fishing & Cooking Tutor", emoji: "🎣", tileX: 14, tileY: 12, examineText: "Teaches Fishing and Cooking.", isNpc: true },
    { id: "tut_banker", entityType: "npc_banker", name: "Banker", emoji: "🧑‍💼", tileX: 10, tileY: 14, examineText: "A helpful banker.", isNpc: true },
    { id: "tut_bank_booth", entityType: "bank_booth", name: "Bank Booth", emoji: "🏦", tileX: 10, tileY: 13, examineText: "A secure bank booth.", isInteractiveObject: true, isBlocked: true },
    { id: "tut_tree_1", entityType: "tree", name: "Tree", emoji: "🌲", tileX: 13, tileY: 12, examineText: "A healthy tree.", isResource: true, isBlocked: true },
    { id: "tut_tree_2", entityType: "tree", name: "Tree", emoji: "🌲", tileX: 14, tileY: 13, examineText: "A standard tree.", isResource: true, isBlocked: true },
    { id: "tut_fish_spot", entityType: "net_spot", name: "Fishing Spot", emoji: "🐟", tileX: 15, tileY: 10, examineText: "Shrimps and anchovies swim here.", isResource: true },
    { id: "tut_cooking_range", entityType: "cooking_range", name: "Cooking Range", emoji: "🍳", tileX: 12, tileY: 10, examineText: "A warm stove for cooking.", isInteractiveObject: true, isBlocked: true },
    { id: "tut_copper_rock", entityType: "copper_rock", name: "Copper Rock", emoji: "🪨", tileX: 5, tileY: 13, examineText: "A rock vein rich in copper.", isResource: true, isBlocked: true },
    { id: "tut_tin_rock", entityType: "tin_rock", name: "Tin Rock", emoji: "🪨", tileX: 4, tileY: 13, examineText: "A rock vein containing tin.", isResource: true, isBlocked: true },
    { id: "tut_furnace", entityType: "furnace", name: "Furnace", emoji: "🔥", tileX: 6, tileY: 11, examineText: "A furnace for smelting.", isInteractiveObject: true, isBlocked: true },
    { id: "tut_anvil", entityType: "anvil", name: "Anvil", emoji: "⚒️", tileX: 7, tileY: 12, examineText: "An anvil for smithing.", isInteractiveObject: true, isBlocked: true },
    { id: "tut_rat_1", entityType: "giant_rat", name: "Giant rat", emoji: "🐀", tileX: 5, tileY: 8, examineText: "A vicious rodent.", combatLevel: 3, wanderRadius: 1, isCombatNpc: true },
    // Safe practice target in the combat pit, one tile from the instructor.
    { id: "tut_practice_dummy", entityType: "practice_dummy", name: "Practice Dummy", emoji: "🎯", tileX: 7, tileY: 8, examineText: "A straw dummy for safe practice. It cannot hurt you.", combatLevel: 1, wanderRadius: 0, isCombatNpc: true },
    { id: "tut_chicken_1", entityType: "chicken", name: "Chicken", emoji: "🐔", tileX: 12, tileY: 14, examineText: "A feathery bird.", combatLevel: 1, wanderRadius: 2, isCombatNpc: true },
    { id: "tut_altar", entityType: "altar", name: "Altar", emoji: "✨", tileX: 13, tileY: 5, examineText: "Pray here to recharge prayer.", isInteractiveObject: true, isBlocked: true },
    { id: "tut_dock", entityType: "dock_landmark", name: "Departure Dock", emoji: "⛵", tileX: 9, tileY: 17, examineText: "Take the ferry to the mainland.", isInteractiveObject: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));
  // CC0 prop dressing (Quaternius, see LICENSES.md). Footprint tiles block
  // pathfinding except ground loot (coin_pile/potion).
  const props: ZonePropPlacement[] = [
    { id: "dummy", tileX: 7, tileY: 7 },
    { id: "weapon_stand", tileX: 7, tileY: 9 },
    { id: "bench", tileX: 7, tileY: 10 },
    { id: "workbench", tileX: 8, tileY: 11 },
    { id: "anvil", tileX: 8, tileY: 13 },
    { id: "table_large", tileX: 12, tileY: 8 },
    { id: "cauldron", tileX: 12, tileY: 9 },
    { id: "potion", tileX: 13, tileY: 9, blocks: false },
    { id: "bookcase", tileX: 14, tileY: 6 },
    { id: "chest_wood", tileX: 11, tileY: 13 },
    { id: "barrel", tileX: 11, tileY: 11 },
    { id: "crate_wooden", tileX: 11, tileY: 15 },
    { id: "coin_pile", tileX: 10, tileY: 15, blocks: false },
    { id: "stall_empty", tileX: 15, tileY: 15 },
    { id: "street_lamp", tileX: 10, tileY: 9 },
    { id: "street_lamp", tileX: 8, tileY: 15 },
    { id: "well_stone", tileX: 12, tileY: 16 },
    { id: "signpost", tileX: 8, tileY: 13 },
    { id: "hand_cart", tileX: 11, tileY: 17 },
    { id: "campfire", tileX: 12, tileY: 14 },
    // Mesh-wave dressing (Dec 11): shrine + oath stone flank the altar.
    { id: "lantern_shrine", tileX: 12, tileY: 5 },
    { id: "oath_stone", tileX: 14, tileY: 5 },
    // Kenney CC0 dressing (Dec 13): oak by the altar path, hay bale west.
    { id: "kenney_oak", tileX: 15, tileY: 5 },
    { id: "kenney_hay_bale", tileX: 6, tileY: 15 },
    // CC0-pack dressing (Dec 13): Quaternius nature/village + KayKit
    // sprites (see LICENSES.md) — flowering bush west, flowers by the
    // cooking area (ground dressing), rock south-west, fence by the hay.
    { id: "cc0_bush_flowers", tileX: 4, tileY: 10 },
    { id: "cc0_flowers", tileX: 15, tileY: 8, blocks: false },
    { id: "cc0_rock", tileX: 3, tileY: 15 },
    { id: "cc0_wooden_fence", tileX: 5, tileY: 16 },
    { id: "cc0_wooden_fence", tileX: 5, tileY: 17 },
    // Blender-refine dressing (Dec 13): original trophy/banner/amphora/
    // scarecrow sprites (see LICENSES.md) — banner by the dock path,
    // amphorae by the well.
    { id: "blender_banner_stand", tileX: 10, tileY: 16 },
    { id: "blender_amphora_cluster", tileX: 13, tileY: 16 },
    // Blender wave2 dressing (Dec 18): essence crystals east of the
    // altar row, toadstools on the west grass, fish-drying rack by
    // the departure dock.
    { id: "blender_crystal_cluster", tileX: 16, tileY: 5 },
    { id: "blender_mushroom_cluster", tileX: 3, tileY: 12 },
    { id: "blender_fishing_rack", tileX: 8, tileY: 17 },
    // Blender wave3 dressing (Dec 19): lantern keeper greeting by the
    // dock path, rune gate on the north grass, alembic still by the
    // cooking area, rowboat moored by the departure dock.
    { id: "blender_lantern_keeper", tileX: 9, tileY: 16 },
    { id: "blender_rune_gate", tileX: 5, tileY: 4 },
    { id: "blender_alembic_still", tileX: 11, tileY: 8 },
    { id: "blender_rowboat", tileX: 10, tileY: 17 },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));

  return {
    id: "starter_isle", name: "Starter Isle", width: 20, height: 20,
    spawnTileX: 9, spawnTileY: 12, musicTrack: "First Steps",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createBrindleMainland(): ZoneDefinition {
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();
  const width = 40, height = 40;

  for (let x = 0; x < width; x++)
    for (let y = 0; y < height; y++)
      customTiles.set(key(x, y), "GRASS");

  // Borders
  for (let x = 0; x < width; x++) { blocked.add(key(x, 0)); blocked.add(key(x, height - 1)); }
  for (let y = 0; y < height; y++) { blocked.add(key(0, y)); blocked.add(key(width - 1, y)); }

  // Roads
  for (let y = 5; y <= 28; y++) { customTiles.set(key(19, y), "PATH_COBBLE"); customTiles.set(key(20, y), "PATH_COBBLE"); customTiles.set(key(21, y), "PATH_COBBLE"); }
  for (let x = 10; x <= 32; x++) { customTiles.set(key(x, 19), "PATH_COBBLE"); customTiles.set(key(x, 20), "PATH_COBBLE"); customTiles.set(key(x, 21), "PATH_COBBLE"); }
  for (let x = 17; x <= 23; x++) for (let y = 17; y <= 23; y++) customTiles.set(key(x, y), "PATH_COBBLE");

  // River
  for (let x = 33; x <= 36; x++)
    for (let y = 0; y < height; y++) {
      if (y >= 19 && y <= 21 && x >= 33 && x <= 36) { customTiles.set(key(x, y), "BRIDGE"); }
      else { customTiles.set(key(x, y), "WATER"); blocked.add(key(x, y)); }
    }

  // Graveyard area in the Northwest
  for (let x = 4; x <= 9; x++)
    for (let y = 4; y <= 10; y++) {
      customTiles.set(key(x, y), "DIRT");
    }

  // Buildings
  function buildHouse(sx: number, sy: number, w: number, h: number, dx: number, dy: number) {
    for (let x = sx; x < sx + w; x++)
      for (let y = sy; y < sy + h; y++) {
        const isPer = x === sx || x === sx + w - 1 || y === sy || y === sy + h - 1;
        if (isPer) {
          if (x === dx && y === dy) { customTiles.set(key(x, y), "FLOOR_WOOD"); }
          else { customTiles.set(key(x, y), "WALL_STONE"); blocked.add(key(x, y)); }
        } else { customTiles.set(key(x, y), "FLOOR_WOOD"); }
      }
  }
  // Doors sit in the middle of the south wall, where the drawn door is.
  buildHouse(23, 14, 5, 5, 25, 18); // Bank
  buildHouse(13, 14, 5, 5, 15, 18); // Kitchen
  buildHouse(13, 22, 5, 5, 15, 26); // General Store
  buildHouse(23, 22, 5, 5, 25, 26); // Weapon Shop
  buildHouse(13, 8, 5, 5, 15, 12); // Church
  buildHouse(23, 8, 5, 5, 25, 12); // Oath Guildhall

  // Cow pasture
  for (let x = 9; x <= 17; x++) { customTiles.set(key(x, 30), "FENCE"); blocked.add(key(x, 30)); customTiles.set(key(x, 37), "FENCE"); blocked.add(key(x, 37)); }
  for (let y = 30; y <= 37; y++) { customTiles.set(key(9, y), "FENCE"); blocked.add(key(9, y)); customTiles.set(key(17, y), "FENCE"); blocked.add(key(17, y)); }
  customTiles.set(key(17, 33), "PATH_COBBLE"); blocked.delete(key(17, 33));

  // Chicken coop
  for (let x = 23; x <= 29; x++) { customTiles.set(key(x, 30), "FENCE"); blocked.add(key(x, 30)); customTiles.set(key(x, 35), "FENCE"); blocked.add(key(x, 35)); }
  for (let y = 30; y <= 35; y++) { customTiles.set(key(23, y), "FENCE"); blocked.add(key(23, y)); customTiles.set(key(29, y), "FENCE"); blocked.add(key(29, y)); }
  customTiles.set(key(23, 32), "PATH_COBBLE"); blocked.delete(key(23, 32));

  // Town wall south
  for (let x = 1; x <= 32; x++) { if (x < 19 || x > 21) { customTiles.set(key(x, 28), "WALL_STONE"); blocked.add(key(x, 28)); } }

  const spawns: ZoneEntitySpawn[] = [
    { id: "brindle_fountain", entityType: "fountain", name: "Plaza Fountain", emoji: "⛲", tileX: 20, tileY: 20, examineText: "A decorative stone fountain.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_banker", entityType: "npc_banker", name: "Banker", emoji: "🧑‍💼", tileX: 25, tileY: 16, examineText: "A trustworthy banker.", isNpc: true },
    { id: "brindle_ge_clerk", entityType: "npc_ge_clerk", name: "Grand Market Clerk", emoji: "⚖️", tileX: 21, tileY: 16, examineText: "Operates the global market trading board.", isNpc: true },
    { id: "brindle_captain_bram", entityType: "npc_captain_bram", name: "Captain Bram", emoji: "👨‍✈️", tileX: 32, tileY: 9, examineText: "Experienced sea captain who offers the Embermaw voyage to Cindervale Isle!", isNpc: true },
    { id: "brindle_guild_clerk", entityType: "npc_guild_clerk", name: "Guild Registrar", emoji: "📜", tileX: 25, tileY: 13, examineText: "Registers new Guild Charters and manages Guild Halls.", isNpc: true },
    { id: "brindle_seed_master", entityType: "npc_seed_master", name: "Seed Master Martin", emoji: "🌾", tileX: 11, tileY: 8, examineText: "Sells seeds, compost, plant cure, and grants access to the Farming Guild.", isNpc: true },
    { id: "brindle_bank_booth_1", entityType: "bank_booth", name: "Bank Booth", emoji: "🏦", tileX: 24, tileY: 15, examineText: "A secure bank counter.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_bank_booth_2", entityType: "bank_booth", name: "Bank Booth", emoji: "🏦", tileX: 26, tileY: 15, examineText: "A secure bank counter.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_cook", entityType: "npc_cook", name: "Head Cook", emoji: "👨‍🍳", tileX: 15, tileY: 16, examineText: "The head chef of Brindle. Has a quest!", isNpc: true },
    { id: "brindle_kitchen_range", entityType: "cooking_range", name: "Cook's Range", emoji: "🍳", tileX: 14, tileY: 15, examineText: "A top-tier culinary range.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_flour_bin", entityType: "flour_bin", name: "Flour Dispenser", emoji: "🌾", tileX: 14, tileY: 16, examineText: "Stone-milled hearth flour for Bram's ember loaves.", isInteractiveObject: true },
    // Farming & Agriculture
    { id: "farming_herb_patch", entityType: "farming_herb_patch", name: "Herb Farming Patch", emoji: "🌱", tileX: 10, tileY: 10, examineText: "A fertile farming patch for growing medicinal herbs.", isInteractiveObject: true },
    { id: "farming_tree_patch", entityType: "farming_tree_patch", name: "Tree Farming Patch", emoji: "🌳", tileX: 10, tileY: 6, examineText: "A large soil plot for cultivating Magic and Oak trees.", isInteractiveObject: true },
    { id: "npc_leprechaun", entityType: "npc_leprechaun", name: "Tool Leprechaun", emoji: "🧝", tileX: 11, tileY: 9, examineText: "Provides farming tools and advice on crop cultivation.", isNpc: true },
    // Beastwarden
    { id: "npc_slayer_master", entityType: "npc_slayer_master", name: "Beastwarden Vannor", emoji: "🗡️", tileX: 26, tileY: 9, examineText: "Assigns dangerous monster hunting bounties and trades Slayer rewards.", isNpc: true },
    // Agility Master Grace & Rooftop Wall
    { id: "npc_grace", entityType: "npc_grace", name: "Wren (Agility Master)", emoji: "🏃", tileX: 12, tileY: 17, examineText: "Sells lightweight Featherstep outfits for coins.", isNpc: true },
    { id: "brindle_agility_start", entityType: "agility_start_wall", name: "Rough Wall (Agility)", emoji: "🧗", tileX: 12, tileY: 14, examineText: "Climb the rough wall to begin the Brindle Rooftop Agility Course!", isInteractiveObject: true },
    // Obstacles 2-4 (wave3 audit): only the start wall was placed, so laps,
    // Rooftop Tokens and Wren's quest could never be completed.
    { id: "brindle_agility_tightrope", entityType: "agility_tightrope", name: "Tightrope (Agility)", emoji: "🤸", tileX: 13, tileY: 11, examineText: "Walk the tightrope across the rooftops.", isInteractiveObject: true },
    { id: "brindle_agility_vault", entityType: "agility_vault", name: "Rooftop Vault (Agility)", emoji: "🏃", tileX: 16, tileY: 11, examineText: "Vault over the roof gap.", isInteractiveObject: true },
    { id: "brindle_agility_flagpole", entityType: "agility_flagpole", name: "Flagpole (Agility)", emoji: "🚩", tileX: 16, tileY: 14, examineText: "Slide down the flagpole to finish the lap.", isInteractiveObject: true },
    { id: "brindle_gem_stall", entityType: "gem_stall", name: "Market Gem Stall", emoji: "💎", tileX: 19, tileY: 26, examineText: "A market gem stall. Stealing from it needs Thieving 75.", isInteractiveObject: true },
    // Housing & Raids & Emberwilds Portals
    { id: "house_portal_mainland", entityType: "house_portal", name: "House Portal", emoji: "🏠", tileX: 8, tileY: 20, examineText: "Enter your Hero's Cottage !", isInteractiveObject: true, isBlocked: true },
    { id: "raid_deep_portal", entityType: "raid_portal", name: "Chambers of the Deep Portal", emoji: "🐉", tileX: 34, tileY: 28, examineText: "Form a raid expedition and face Ferron, Mossasaur, and the Great Ulm!", isInteractiveObject: true, isBlocked: true },
    { id: "raid_thorns_portal", entityType: "thorns_portal", name: "Theatre of Thorns Portal", emoji: "🩸", tileX: 32, tileY: 28, examineText: "Enter the sanguine raid against Verza Thorne!", isInteractiveObject: true, isBlocked: true },
    { id: "crypts_portal", entityType: "crypts_portal", name: "Sunken Crypts Mound Portal", emoji: "⚰️", tileX: 6, tileY: 28, examineText: "Descend into the tombs of the six Crypt Wardens!", isInteractiveObject: true, isBlocked: true },
    { id: "gwd_entrance_portal", entityType: "gwd_portal", name: "Shattered Gods Dungeon Entrance", emoji: "⚔️", tileX: 2, tileY: 28, examineText: "Enter the frozen battleground of General Graalor & Commander Zilvara!", isInteractiveObject: true, isBlocked: true },
    { id: "emberwilds_boundary", entityType: "emberwilds_boundary", name: "Emberwilds Boundary", emoji: "🚧", tileX: 20, tileY: 2, examineText: "Cross into Deep Emberwilds (dangerous bosses)!", isInteractiveObject: true },
    // Minigame & Crypt Portals
    { id: "emberkin_arena_portal", entityType: "emberkin_portal", name: "Emberkin Ember Caves Portal", emoji: "🌋", tileX: 29, tileY: 28, examineText: "Step into the Emberkin Wave Survival Arena for the Ember Cape!", isInteractiveObject: true, isBlocked: true },
    { id: "slayer_dungeon_portal", entityType: "slayer_dungeon_portal", name: "Slayer Dungeon Cave", emoji: "🕳️", tileX: 4, tileY: 28, examineText: "Enter the depths of the Slayer Crypt (sump-leeches and the Hollowhorn).", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_general_shopkeeper", entityType: "npc_shopkeeper_general", name: "Shopkeeper", emoji: "🏪", tileX: 15, tileY: 24, examineText: "Runs the General Store.", isNpc: true },
    { id: "brindle_weapon_shopkeeper", entityType: "npc_shopkeeper_weapons", name: "Guildmaster Brian", emoji: "⚔️", tileX: 25, tileY: 24, examineText: "Sells weaponry and offers the legendary Embermaw's Fall quest!", isNpc: true },
    { id: "brindle_furnace", entityType: "furnace", name: "Furnace", emoji: "🔥", tileX: 26, tileY: 23, examineText: "A roaring town furnace.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_anvil", entityType: "anvil", name: "Anvil", emoji: "⚒️", tileX: 27, tileY: 24, examineText: "A heavy iron anvil.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_altar", entityType: "altar", name: "Altar of Eldmere", emoji: "✨", tileX: 15, tileY: 9, examineText: "Pray here to recharge prayer.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_priest", entityType: "npc_priest", name: "Father Joshua", emoji: "👴", tileX: 14, tileY: 9, examineText: "Keeper of the chapel graves. Sella's unfinished watch weighs on him.", isNpc: true },
    { id: "brindle_ghost", entityType: "npc_ghost", name: "Sella, Unquiet Warden", emoji: "👻", tileX: 6, tileY: 8, examineText: "A warden's shade, still walking the watch she cannot close.", isNpc: true },
    { id: "crypt_entrance", entityType: "crypt_entrance", name: "Graveyard Crypt", emoji: "🕳️", tileX: 7, tileY: 5, examineText: "Descend into the Restless Crypt (Skeleton Warlord Boss).", isInteractiveObject: true, isBlocked: true },
    { id: "cindervale_ferry_dock", entityType: "cindervale_ferry", name: "Cindervale Expedition Ship", emoji: "⛵", tileX: 33, tileY: 9, examineText: "Sail to the Cindervale Volcano Crypt (Embermaw Boss).", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_town_guard", entityType: "npc_town_guard", name: "Town Guard", emoji: "💂", tileX: 20, tileY: 28, examineText: "A vigilant town watchman.", isNpc: true },
    // Trees
    { id: "tree_n1", entityType: "tree", name: "Tree", emoji: "🌲", tileX: 16, tileY: 5, examineText: "An ordinary tree.", isResource: true, isBlocked: true },
    { id: "tree_n2", entityType: "tree", name: "Tree", emoji: "🌲", tileX: 19, tileY: 4, examineText: "An ordinary tree.", isResource: true, isBlocked: true },
    { id: "tree_oak1", entityType: "oak_tree", name: "Oak Tree", emoji: "🌳", tileX: 22, tileY: 4, examineText: "A sturdy oak tree.", isResource: true, isBlocked: true },
    { id: "tree_oak2", entityType: "oak_tree", name: "Oak Tree", emoji: "🌳", tileX: 25, tileY: 5, examineText: "A sturdy oak tree.", isResource: true, isBlocked: true },
    // Mining rocks
    { id: "rock_iron1", entityType: "iron_rock", name: "Iron Rock", emoji: "🪨", tileX: 11, tileY: 4, examineText: "A rich vein of iron ore.", isResource: true, isBlocked: true },
    { id: "rock_iron2", entityType: "iron_rock", name: "Iron Rock", emoji: "🪨", tileX: 29, tileY: 4, examineText: "A rich vein of iron ore.", isResource: true, isBlocked: true },
    // Fishing spots
    { id: "tree_yew1", entityType: "yew_tree", name: "Yew Tree", emoji: "🌲", tileX: 28, tileY: 5, examineText: "Ancient yew. Requires 60 Woodcutting.", isResource: true, isBlocked: true },
    { id: "tree_yew2", entityType: "yew_tree", name: "Yew Tree", emoji: "🌲", tileX: 31, tileY: 4, examineText: "Ancient yew. Requires 60 Woodcutting.", isResource: true, isBlocked: true },
    { id: "rock_coal1", entityType: "coal_rock", name: "Coal Rock", emoji: "⚫", tileX: 13, tileY: 3, examineText: "A seam of coal. Requires 30 Mining.", isResource: true, isBlocked: true },
    { id: "rock_coal2", entityType: "coal_rock", name: "Coal Rock", emoji: "⚫", tileX: 27, tileY: 3, examineText: "A seam of coal. Requires 30 Mining.", isResource: true, isBlocked: true },
    { id: "brindle_fish_harpoon_1", entityType: "harpoon_spot", name: "Deep Harpoon Spot", emoji: "🦈", tileX: 34, tileY: 20, examineText: "Swordfish and sharks in deep water. Requires 50 Fishing and a harpoon.", isResource: true },
    { id: "brindle_fish_net_1", entityType: "net_spot", name: "Net Fishing Spot", emoji: "🐟", tileX: 33, tileY: 16, examineText: "Fresh shrimps and anchovies.", isResource: true },
    { id: "brindle_fish_fly_1", entityType: "fly_fishing_spot", name: "Fly Fishing Spot", emoji: "🎣", tileX: 33, tileY: 24, examineText: "River trout and salmon!", isResource: true },
    // Cows & Milk
    { id: "cow_1", entityType: "cow", name: "Dairy Cow", emoji: "🐄", tileX: 12, tileY: 32, examineText: "A pasture cow. Click to draw a pail of morning milk.", combatLevel: 2, wanderRadius: 2, isCombatNpc: true },
    { id: "cow_2", entityType: "cow", name: "Dairy Cow", emoji: "🐄", tileX: 15, tileY: 33, examineText: "A pasture cow. Click to draw a pail of morning milk.", combatLevel: 2, wanderRadius: 2, isCombatNpc: true },
    // Chickens & Eggs
    { id: "chicken_1", entityType: "chicken", name: "Hen", emoji: "🐔", tileX: 24, tileY: 31, examineText: "A laying hen. Her eggs stay warm in the roost.", combatLevel: 1, wanderRadius: 1, isCombatNpc: true },
    { id: "egg_nest", entityType: "egg_nest", name: "Egg Nest", emoji: "🪺", tileX: 27, tileY: 31, examineText: "Collect a warm roost egg.", isInteractiveObject: true },
    // Goblins & South Cave
    { id: "goblin_1", entityType: "goblin", name: "Goblin", emoji: "🧌", tileX: 19, tileY: 36, examineText: "An ugly goblin scout.", combatLevel: 5, wanderRadius: 2, isCombatNpc: true },
    { id: "goblin_2", entityType: "goblin", name: "Goblin", emoji: "🧌", tileX: 22, tileY: 36, examineText: "A grumpy green goblin.", combatLevel: 5, wanderRadius: 2, isCombatNpc: true },
    // First-hour mini-boss on the south road (non-aggressive: he only
    // fights heroes who pick the fight, so existing players are never
    // ambushed on a road they already use).
    { id: "boss_snagtooth_1", entityType: "boss_snagtooth", name: "Snagtooth, the Toll-Taker", emoji: "👺", tileX: 20, tileY: 34, examineText: "A goblin toll-taker shaking down the south road. Watch his wind-up: step off the red tiles!", combatLevel: 12, wanderRadius: 1, isCombatNpc: true },
    { id: "grimjaw_cave_entrance", entityType: "grimjaw_cave_entrance", name: "Grimjaw's Lair", emoji: "🕳️", tileX: 21, tileY: 38, examineText: "Enter Grimjaw's Lair (Goblin Warlord Boss).", isInteractiveObject: true, isBlocked: true },
    // Villagers
    { id: "brindle_villager_1", entityType: "npc_villager", name: "Brindle Villager", emoji: "🧑", tileX: 19, tileY: 19, examineText: "A citizen of Brindle.", wanderRadius: 3, isNpc: true, chatterLines: ["Did you hear the Chef is preparing a royal banquet?", "The graveyard crypt has been cursed recently..."] },
    { id: "brindle_villager_2", entityType: "npc_villager", name: "Brindle Villager", emoji: "👩", tileX: 21, tileY: 21, examineText: "A local townsperson.", wanderRadius: 3, isNpc: true, chatterLines: ["Only true heroes dare venture to Cindervale to slay Embermaw!", "Equip a Dragonscale Shield before facing dragons!"] },
    // ---- Slice 1 (PLAN.md): band 1–10 Brindle outskirts families + nodes ----
    { id: "bramble_hare_1", entityType: "bramble_hare", name: "Bramble Hare", emoji: "🐇", tileX: 15, tileY: 29, examineText: "A quick hare from the bramble. It bolts when struck.", combatLevel: 3, wanderRadius: 3, isCombatNpc: true },
    { id: "bramble_hare_2", entityType: "bramble_hare", name: "Bramble Hare", emoji: "🐇", tileX: 12, tileY: 29, examineText: "A quick hare from the bramble.", combatLevel: 3, wanderRadius: 3, isCombatNpc: true },
    { id: "bramble_hare_3", entityType: "bramble_hare", name: "Bramble Hare", emoji: "🐇", tileX: 17, tileY: 29, examineText: "A quick hare from the bramble.", combatLevel: 3, wanderRadius: 3, isCombatNpc: true },
    { id: "lantern_moth_1", entityType: "lantern_moth", name: "Lantern Moth", emoji: "🦋", tileX: 28, tileY: 18, examineText: "A pale moth whose wings hold a little lantern light.", combatLevel: 5, wanderRadius: 3, isCombatNpc: true },
    { id: "lantern_moth_2", entityType: "lantern_moth", name: "Lantern Moth", emoji: "🦋", tileX: 29, tileY: 15, examineText: "A pale moth whose wings hold a little lantern light.", combatLevel: 5, wanderRadius: 3, isCombatNpc: true },
    { id: "lantern_moth_3", entityType: "lantern_moth", name: "Lantern Moth", emoji: "🦋", tileX: 30, tileY: 20, examineText: "A pale moth whose wings hold a little lantern light.", combatLevel: 5, wanderRadius: 3, isCombatNpc: true },
    { id: "elite_brambleback_1", entityType: "elite_brambleback", name: "Old Brambleback", emoji: "🐗", tileX: 10, tileY: 29, examineText: "The old boar of the bramble. A band 1–10 elite.", combatLevel: 9, wanderRadius: 2, isCombatNpc: true },
    { id: "rock_copper_brindle_1", entityType: "copper_rock", name: "Copper Rock", emoji: "🪨", tileX: 30, tileY: 3, examineText: "Copper ore for bronze bars.", isResource: true, isBlocked: true },
    { id: "rock_copper_brindle_2", entityType: "copper_rock", name: "Copper Rock", emoji: "🪨", tileX: 8, tileY: 3, examineText: "Copper ore for bronze bars.", isResource: true, isBlocked: true },
    { id: "rock_tin_brindle_1", entityType: "tin_rock", name: "Tin Rock", emoji: "🪨", tileX: 17, tileY: 3, examineText: "Tin ore for bronze bars.", isResource: true, isBlocked: true },
    { id: "rock_tin_brindle_2", entityType: "tin_rock", name: "Tin Rock", emoji: "🪨", tileX: 32, tileY: 4, examineText: "Tin ore for bronze bars.", isResource: true, isBlocked: true },
    { id: "tree_willow_brindle", entityType: "willow_tree", name: "Willow Tree", emoji: "🌳", tileX: 32, tileY: 3, examineText: "A willow by the north stream. Requires 30 Woodcutting.", isResource: true, isBlocked: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));


  const props: ZonePropPlacement[] = [
    { id: "stall_empty", tileX: 18, tileY: 24 },
    { id: "barrel", tileX: 18, tileY: 22 },
    { id: "crate_wooden", tileX: 18, tileY: 25 },
    { id: "weapon_stand", tileX: 25, tileY: 23 },
    { id: "workbench", tileX: 24, tileY: 25 },
    { id: "anvil", tileX: 26, tileY: 25 },
    { id: "bookcase", tileX: 24, tileY: 9 },
    { id: "dummy", tileX: 24, tileY: 10 },
    { id: "table_large", tileX: 26, tileY: 11 },
    { id: "bench", tileX: 18, tileY: 18 },
    { id: "cauldron", tileX: 14, tileY: 17 }, // west of the door lane: at 15,17 it sealed the kitchen shut
    { id: "potion", tileX: 16, tileY: 15, blocks: false },
    { id: "chest_wood", tileX: 24, tileY: 16 },
    { id: "coin_pile", tileX: 26, tileY: 17, blocks: false },
    { id: "barrel", tileX: 31, tileY: 10 },
    { id: "crate_wooden", tileX: 31, tileY: 11 },
    { id: "street_lamp", tileX: 18, tileY: 13 },
    { id: "street_lamp", tileX: 22, tileY: 13 },
    { id: "well_stone", tileX: 18, tileY: 20 },
    { id: "signpost", tileX: 18, tileY: 18 },
    { id: "hand_cart", tileX: 22, tileY: 17 },
    { id: "campfire", tileX: 11, tileY: 9 },
    // Mesh-wave dressing (Dec 11): stall by the general store, well by the
    // chapel, clue casket in the graveyard, lantern signpost at the south gate.
    { id: "market_stall", tileX: 18, tileY: 26 },
    { id: "village_well", tileX: 12, tileY: 11 },
    { id: "clue_casket", tileX: 8, tileY: 9 },
    { id: "lantern_signpost", tileX: 22, tileY: 27 },
    // Kenney CC0 dressing (Dec 13): the Brindle graveyard gets its graves —
    // crypt, gravestones, coffin and candles around Sella's watch —
    // plus mushrooms by the farming patches, an oak north, hay by the barn.
    { id: "kenney_crypt_small", tileX: 5, tileY: 5 },
    { id: "kenney_gravestone_round", tileX: 4, tileY: 7 },
    { id: "kenney_gravestone_round", tileX: 6, tileY: 6 },
    { id: "kenney_gravestone_cross", tileX: 9, tileY: 6 },
    { id: "kenney_coffin", tileX: 5, tileY: 9 },
    { id: "kenney_candles", tileX: 8, tileY: 7, blocks: false },
    { id: "kenney_pine_crooked", tileX: 4, tileY: 4 },
    { id: "kenney_mushrooms", tileX: 12, tileY: 7, blocks: false },
    { id: "kenney_oak", tileX: 17, tileY: 7 },
    { id: "kenney_hay_bale", tileX: 5, tileY: 31 },
    // CC0-pack dressing (Dec 13): wagon at the dock crates, guildhall
    // bunk, lit torch by the weapon shop, dead tree in the graveyard.
    { id: "cc0_wagon", tileX: 31, tileY: 13 },
    { id: "cc0_bed", tileX: 25, tileY: 9 },
    { id: "cc0_torch", tileX: 22, tileY: 26 },
    { id: "cc0_dead_tree", tileX: 9, tileY: 10 },
    // Blender-refine dressing (Dec 13): trophy in the guildhall, banner
    // at the plaza's south-east corner, amphorae at the dock and in the
    // kitchen, scarecrow east of the wheat field.
    { id: "blender_trophy_cup", tileX: 24, tileY: 11 },
    { id: "blender_banner_stand", tileX: 22, tileY: 22 },
    { id: "blender_amphora_cluster", tileX: 30, tileY: 13 },
    { id: "blender_amphora_cluster", tileX: 16, tileY: 17 },
    { id: "blender_scarecrow", tileX: 7, tileY: 35 },
    // Blender wave2 dressing (Dec 18): toadstools north of the chapel
    // by the Kenney mushrooms, beehive east of the wheat field,
    // fish-drying rack at the dock.
    { id: "blender_mushroom_cluster", tileX: 13, tileY: 7 },
    { id: "blender_beehive", tileX: 9, tileY: 33 },
    { id: "blender_fishing_rack", tileX: 29, tileY: 13 },
    // Blender wave3 dressing (Dec 19): lantern keeper east of the
    // plaza, rune gate north-west, alembic still west of the market,
    // rowboat below the dock rack.
    { id: "blender_lantern_keeper", tileX: 26, tileY: 13 },
    { id: "blender_rune_gate", tileX: 15, tileY: 6 },
    { id: "blender_alembic_still", tileX: 15, tileY: 15 },
    { id: "blender_rowboat", tileX: 28, tileY: 14 },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));

  // Castle Brindle: a walled keep on the west side of town.
  for (let x = 2; x <= 7; x++)
    for (let y = 13; y <= 18; y++) {
      const edge = x === 2 || x === 7 || y === 13 || y === 18;
      if (edge) {
        if (y === 18 && x === 4) { customTiles.set(key(x, y), "PATH_COBBLE"); } // gate
        else { customTiles.set(key(x, y), "WALL_STONE"); blocked.add(key(x, y)); }
      } else {
        customTiles.set(key(x, y), "MARBLE_STONE");
      }
    }

  // Farm land south-west of town: a barn, a mill and two ploughed fields.
  for (let x = 1; x <= 4; x++)
    for (let y = 30; y <= 32; y++) {
      const edge = x === 1 || x === 4 || y === 30 || y === 32;
      if (edge) {
        if (y === 32 && x === 2) { customTiles.set(key(x, y), "DIRT"); } // barn door
        else { customTiles.set(key(x, y), "WALL_WOOD"); blocked.add(key(x, y)); }
      } else {
        customTiles.set(key(x, y), "FLOOR_WOOD");
      }
    }
  for (let x = 6; x <= 8; x++)
    for (let y = 22; y <= 24; y++) {
      const edge = x === 6 || x === 8 || y === 22 || y === 24;
      if (edge) {
        if (y === 24 && x === 7) { customTiles.set(key(x, y), "DIRT"); } // mill door
        else { customTiles.set(key(x, y), "WALL_STONE"); blocked.add(key(x, y)); }
      } else {
        customTiles.set(key(x, y), "FLOOR_STONE");
      }
    }

  const fields: ZoneField[] = [
    { x: 1, y: 34, w: 6, h: 4, crop: "wheat" },
    { x: 30, y: 31, w: 4, h: 3, crop: "veg" },
  ];

  const buildings: ZoneBuilding[] = [
    { x: 1, y: 30, w: 4, h: 3, style: "barn", name: "Brindle Barn" },
    { x: 6, y: 22, w: 3, h: 3, style: "mill", name: "Brindle Windmill" },
    { x: 23, y: 14, w: 5, h: 5, style: "bank", name: "Bank of Brindle" },
    { x: 13, y: 14, w: 5, h: 5, style: "tavern", name: "The Copper Kettle" },
    { x: 13, y: 22, w: 5, h: 5, style: "shop", name: "General Store" },
    { x: 23, y: 22, w: 5, h: 5, style: "smithy", name: "Weapon Shop" },
    { x: 13, y: 8, w: 5, h: 5, style: "chapel", name: "Chapel of the Ninth Oath" },
    { x: 23, y: 8, w: 5, h: 5, style: "guild", name: "Oath Guildhall" },
    { x: 2, y: 13, w: 6, h: 6, style: "castle", name: "Castle Brindle" },
  ];

  return {
    id: "brindle_mainland", name: "Brindle (Mainland)", width, height,
    spawnTileX: 20, spawnTileY: 21, musicTrack: "Harmony",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props, buildings, fields,
  };
}

function createGrimjawLair(): ZoneDefinition {
  const width = 25, height = 25;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++)
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "WATER"); blocked.add(key(x, y));
      } else if (x >= 3 && x <= 21 && y >= 3 && y <= 21) {
        customTiles.set(key(x, y), "PATH_COBBLE");
      } else {
        customTiles.set(key(x, y), "DIRT");
      }
    }

  const spawns: ZoneEntitySpawn[] = [
    { id: "boss_grimjaw_1", entityType: "boss_grimjaw", name: "Grimjaw, the Goblin Warlord", emoji: "👺", tileX: 12, tileY: 10, examineText: "The fearsome Goblin Warlord.", combatLevel: 45, wanderRadius: 2, isCombatNpc: true },
    { id: "grimjaw_exit_ladder", entityType: "cave_exit", name: "Cave Exit", emoji: "🪜", tileX: 12, tileY: 22, examineText: "Climb to exit Grimjaw's Lair.", isInteractiveObject: true, isBlocked: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Grimjaw's throne room: throne + banners behind the boss, braziers at his flanks, pillars at the arena corners.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_throne", tileX: 12, tileY: 6 },
    { id: "blender_banner_stand", tileX: 9, tileY: 7, blocks: false },
    { id: "blender_banner_stand", tileX: 15, tileY: 7, blocks: false },
    { id: "blender_brazier", tileX: 9, tileY: 11, blocks: false },
    { id: "blender_brazier", tileX: 15, tileY: 11, blocks: false },
    { id: "blender_arena_pillar", tileX: 6, tileY: 6 },
    { id: "blender_arena_pillar", tileX: 18, tileY: 6 },
    { id: "blender_arena_pillar", tileX: 6, tileY: 17 },
    { id: "blender_arena_pillar", tileX: 18, tileY: 17 },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "grimjaw_lair", name: "Grimjaw's Lair", width, height,
    spawnTileX: 12, spawnTileY: 21, musicTrack: "Warpath",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createSkeletonCrypt(): ZoneDefinition {
  const width = 24, height = 24;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "WALL_STONE");
        blocked.add(key(x, y));
      } else if (x >= 4 && x <= 19 && y >= 4 && y <= 19) {
        customTiles.set(key(x, y), "FLOOR_STONE");
      } else {
        customTiles.set(key(x, y), "DIRT");
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "boss_malakor_1", entityType: "boss_malakor", name: "Malakor, the Skeletal Warlord", emoji: "💀", tileX: 12, tileY: 9, examineText: "Ancient fallen warlord cursed to guard the crypt.", combatLevel: 22, wanderRadius: 2, isCombatNpc: true },
    { id: "crypt_skel_1", entityType: "skeleton", name: "Restless Skeleton", emoji: "💀", tileX: 9, tileY: 12, examineText: "A crypt guardian.", combatLevel: 22, wanderRadius: 2, isCombatNpc: true },
    { id: "crypt_skel_2", entityType: "skeleton", name: "Restless Skeleton", emoji: "💀", tileX: 15, tileY: 12, examineText: "A crypt guardian.", combatLevel: 22, wanderRadius: 2, isCombatNpc: true },
    { id: "crypt_altar_skull", entityType: "crypt_altar", name: "Reavers' Offering Altar", emoji: "✨", tileX: 12, tileY: 6, examineText: "The reavers left Sella's stolen oath medallion here.", isInteractiveObject: true, isBlocked: true },
    { id: "crypt_exit_ladder", entityType: "crypt_exit", name: "Crypt Ladder", emoji: "🪜", tileX: 12, tileY: 20, examineText: "Climb up to the Graveyard.", isInteractiveObject: true, isBlocked: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Malakor's crypt: pillars + braziers frame the offering altar, banners and graves line the hall.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_arena_pillar", tileX: 7, tileY: 6 },
    { id: "blender_arena_pillar", tileX: 17, tileY: 6 },
    { id: "blender_brazier", tileX: 9, tileY: 7, blocks: false },
    { id: "blender_brazier", tileX: 15, tileY: 7, blocks: false },
    { id: "blender_banner_stand", tileX: 6, tileY: 10, blocks: false },
    { id: "blender_banner_stand", tileX: 18, tileY: 10, blocks: false },
    { id: "kenney_candles", tileX: 9, tileY: 15, blocks: false },
    { id: "kenney_candles", tileX: 15, tileY: 15, blocks: false },
    { id: "kenney_gravestone_round", tileX: 6, tileY: 16 },
    { id: "kenney_gravestone_round", tileX: 18, tileY: 16 },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "skeleton_crypt", name: "Restless Graveyard Crypt", width, height,
    spawnTileX: 12, spawnTileY: 19, musicTrack: "Spooky",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createDragonCrypt(): ZoneDefinition {
  const width = 28, height = 28;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "LAVA");
        blocked.add(key(x, y));
      } else if ((x <= 2 || x >= 25 || y <= 2 || y >= 25) && Math.random() < 0.4) {
        customTiles.set(key(x, y), "LAVA");
        blocked.add(key(x, y));
      } else if (x >= 5 && x <= 22 && y >= 5 && y <= 22) {
        customTiles.set(key(x, y), "AUTUMN_DIRT");
      } else {
        customTiles.set(key(x, y), "DIRT");
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "boss_embermaw_1", entityType: "boss_embermaw", name: "Embermaw the Cinderwyrm", emoji: "🐲", tileX: 14, tileY: 10, examineText: "The legendary fire-breathing dragon of Cindervale!", combatLevel: 60, wanderRadius: 3, isCombatNpc: true },
    { id: "dragon_exit_portal", entityType: "dragon_exit", name: "Escape Portal", emoji: "🌀", tileX: 14, tileY: 24, examineText: "Teleport safely back to Brindle Harbor.", isInteractiveObject: true, isBlocked: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Embermaw's hoard: dark altar and coin piles behind the dragon, braziers and crystals ring the arena.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_dark_altar", tileX: 14, tileY: 6 },
    { id: "coin_pile", tileX: 11, tileY: 7, blocks: false },
    { id: "coin_pile", tileX: 17, tileY: 7, blocks: false },
    { id: "blender_arena_pillar", tileX: 9, tileY: 8 },
    { id: "blender_arena_pillar", tileX: 19, tileY: 8 },
    { id: "blender_brazier", tileX: 10, tileY: 12, blocks: false },
    { id: "blender_brazier", tileX: 18, tileY: 12, blocks: false },
    { id: "blender_crystal_cluster", tileX: 8, tileY: 16 },
    { id: "blender_crystal_cluster", tileX: 20, tileY: 16 },
    { id: "blender_banner_stand", tileX: 8, tileY: 20, blocks: false },
    { id: "blender_banner_stand", tileX: 20, tileY: 20, blocks: false },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "dragon_crypt", name: "Cindervale Dragon Crypt", width, height,
    spawnTileX: 14, spawnTileY: 23, musicTrack: "Dragonfire",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createEmberCaves(): ZoneDefinition {
  const width = 26, height = 26;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "LAVA");
        blocked.add(key(x, y));
      } else if ((x <= 2 || x >= 23 || y <= 2 || y >= 23) && (x + y) % 2 === 0) {
        customTiles.set(key(x, y), "LAVA");
        blocked.add(key(x, y));
      } else if (x >= 4 && x <= 21 && y >= 4 && y <= 21) {
        customTiles.set(key(x, y), "FLOOR_STONE");
      } else {
        customTiles.set(key(x, y), "DIRT");
      }
    }
  }

  // (renamed for originality; see POLICY notes)
  const pillars = [
    { x: 7, y: 7 }, { x: 18, y: 7 },
    { x: 7, y: 18 }, { x: 18, y: 18 },
  ];
  for (const p of pillars) {
    customTiles.set(key(p.x, p.y), "WALL_STONE");
    blocked.add(key(p.x, p.y));
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "emberkin_master", entityType: "npc_emberkin_master", name: "Emberkin Champion", emoji: "🌋", tileX: 13, tileY: 20, examineText: "Coordinator of the Ember Caves survival waves and Ember Tokens rewards.", isNpc: true },
    { id: "emberkin_exit_portal", entityType: "emberkin_exit", name: "Cave Exit Portal", emoji: "🌀", tileX: 13, tileY: 23, examineText: "Exit the Emberkin Ember Caves.", isInteractiveObject: true, isBlocked: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Ember Caves arena: portal backdrop north, braziers/banners mark the wave floor, torches flank the champion.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_portal_ring", tileX: 13, tileY: 5 },
    { id: "blender_brazier", tileX: 10, tileY: 10, blocks: false },
    { id: "blender_brazier", tileX: 16, tileY: 10, blocks: false },
    { id: "blender_banner_stand", tileX: 10, tileY: 16, blocks: false },
    { id: "blender_banner_stand", tileX: 16, tileY: 16, blocks: false },
    { id: "blender_crystal_cluster", tileX: 5, tileY: 12 },
    { id: "blender_crystal_cluster", tileX: 20, tileY: 12 },
    { id: "cc0_torch", tileX: 10, tileY: 20, blocks: false },
    { id: "cc0_torch", tileX: 16, tileY: 20, blocks: false },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "ember_caves", name: "Emberkin Ember Caves", width, height,
    spawnTileX: 13, spawnTileY: 21, musicTrack: "Caldera",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createSlayerCrypt(): ZoneDefinition {
  const width = 26, height = 26;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "WALL_STONE");
        blocked.add(key(x, y));
      } else if (x >= 4 && x <= 21 && y >= 4 && y <= 21) {
        customTiles.set(key(x, y), "FLOOR_STONE");
      } else {
        customTiles.set(key(x, y), "SWAMP_MUCK");
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "slayer_bloodfiend_1", entityType: "bloodfiend", name: "Crypt Sump-Leech", emoji: "👅", tileX: 9, tileY: 9, examineText: "A bloated sump-dweller, swollen on crypt water.", combatLevel: 76, wanderRadius: 3, isCombatNpc: true },
    { id: "slayer_bloodfiend_2", entityType: "bloodfiend", name: "Crypt Sump-Leech", emoji: "👅", tileX: 16, tileY: 9, examineText: "A bloated sump-dweller, swollen on crypt water.", combatLevel: 76, wanderRadius: 3, isCombatNpc: true },
    { id: "slayer_darkbeast_1", entityType: "dark_beast", name: "The Hollowhorn", emoji: "🐂", tileX: 13, tileY: 14, examineText: "A horned predator of the deep dark. Even the dead keep clear.", combatLevel: 182, wanderRadius: 3, isCombatNpc: true },
    // Cave bats were a bounty and a slayer task with no bat anywhere in the
    // world, so the bounty could never be done. They roost in the Slayer Crypt.
    { id: "slayer_cave_bat_1", entityType: "cave_bat", name: "Cave Bat", emoji: "🦇", tileX: 6, tileY: 7, examineText: "A venomous bat roosting in the dark.", combatLevel: 5, wanderRadius: 3, isCombatNpc: true },
    { id: "slayer_cave_bat_2", entityType: "cave_bat", name: "Cave Bat", emoji: "🦇", tileX: 19, tileY: 7, examineText: "A venomous bat roosting in the dark.", combatLevel: 5, wanderRadius: 3, isCombatNpc: true },
    { id: "slayer_cave_bat_3", entityType: "cave_bat", name: "Cave Bat", emoji: "🦇", tileX: 6, tileY: 18, examineText: "A venomous bat roosting in the dark.", combatLevel: 5, wanderRadius: 3, isCombatNpc: true },
    { id: "slayer_crypt_exit", entityType: "slayer_exit", name: "Crypt Exit Ladder", emoji: "🪜", tileX: 13, tileY: 22, examineText: "Climb out of the Slayer Crypt.", isInteractiveObject: true, isBlocked: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Slayer Crypt: dark altar shrine north, pillars mid-hall, braziers light the approach.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_dark_altar", tileX: 13, tileY: 6 },
    { id: "kenney_candles", tileX: 10, tileY: 6, blocks: false },
    { id: "kenney_candles", tileX: 16, tileY: 6, blocks: false },
    { id: "blender_arena_pillar", tileX: 6, tileY: 12 },
    { id: "blender_arena_pillar", tileX: 20, tileY: 12 },
    { id: "blender_brazier", tileX: 10, tileY: 17, blocks: false },
    { id: "blender_brazier", tileX: 16, tileY: 17, blocks: false },
    { id: "blender_banner_stand", tileX: 6, tileY: 20, blocks: false },
    { id: "blender_banner_stand", tileX: 20, tileY: 20, blocks: false },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "slayer_crypt", name: "Slayer Dungeon", width, height,
    spawnTileX: 13, spawnTileY: 21, musicTrack: "Warpath",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createPlayerHouse(): ZoneDefinition {
  const width = 24, height = 24;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "FENCE");
        blocked.add(key(x, y));
      } else if (x >= 4 && x <= 19 && y >= 4 && y <= 19) {
        customTiles.set(key(x, y), "FLOOR_WOOD");
      } else {
        customTiles.set(key(x, y), "GRASS");
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "poh_exit_portal", entityType: "house_exit_portal", name: "House Exit Portal", emoji: "🌀", tileX: 12, tileY: 20, examineText: "Exit your house to Brindle Mainland.", isInteractiveObject: true, isBlocked: true },
    { id: "poh_estate_agent", entityType: "npc_estate_agent", name: "Estate Butler", emoji: "🤵", tileX: 10, tileY: 18, examineText: "Helps you construct rooms and manage your estate furniture.", isNpc: true },
    { id: "poh_altar_chapel", entityType: "poh_altar", name: "Sacred Chapel Altar", emoji: "✨", tileX: 12, tileY: 6, examineText: "Offer bones here for massive bonus Prayer XP!", isInteractiveObject: true, isBlocked: true },
    { id: "cottage_portal_mainland", entityType: "poh_teleport_portal", name: "Mainland Nexus Portal", emoji: "🔮", tileX: 6, tileY: 8, examineText: "Teleport to Brindle Town.", isInteractiveObject: true, isBlocked: true },
    { id: "poh_combat_dummy", entityType: "poh_dummy", name: "Undead Combat Dummy", emoji: "🎯", tileX: 18, tileY: 8, examineText: "Attack to test weapon hits and recharge special attack energy!", isCombatNpc: true, combatLevel: 1 },
    { id: "poh_pet_menagerie", entityType: "poh_menagerie_bed", name: "Pet Menagerie Cushion", emoji: "🛋️", tileX: 16, tileY: 16, examineText: "Manage your pet collection and house companions.", isInteractiveObject: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Cottage trophy spot east of the chapel altar, banner west; bookcase, bed and bench furnish the room.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_trophy_cup", tileX: 16, tileY: 6 },
    { id: "blender_banner_stand", tileX: 8, tileY: 6 },
    // Cottage lantern display (Lane B): west lamp = Hearth Lantern, east
    // lamp = the Ninth; each stands dark until its quest is handed in
    // (lanternWorld.TOWN_LANTERN_PROPS), flanking the chapel altar.
    { id: "street_lamp", tileX: 10, tileY: 6 },
    { id: "street_lamp", tileX: 14, tileY: 6 },
    { id: "bookcase", tileX: 6, tileY: 12 },
    { id: "cc0_bed", tileX: 18, tileY: 12 },
    { id: "bench", tileX: 12, tileY: 14 },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "hero_cottage", name: "Hero's Cottage", width, height,
    spawnTileX: 12, spawnTileY: 18, musicTrack: "CottageHearth",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createDeepChambers(): ZoneDefinition {
  const width = 28, height = 28;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "WALL_STONE");
        blocked.add(key(x, y));
      } else if (x >= 4 && x <= 23 && y >= 4 && y <= 23) {
        customTiles.set(key(x, y), "FLOOR_STONE");
      } else {
        customTiles.set(key(x, y), "LAVA");
      }
    }
  }

  // (renamed for originality; see POLICY notes)
  const pillars = [{ x: 8, y: 8 }, { x: 19, y: 8 }, { x: 8, y: 19 }, { x: 19, y: 19 }];
  for (const p of pillars) {
    customTiles.set(key(p.x, p.y), "WALL_STONE");
    blocked.add(key(p.x, p.y));
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "deep_tekton", entityType: "boss_tekton", name: "Ferron the Obsidian Smith", emoji: "🔨", tileX: 14, tileY: 9, examineText: "The Chamber 1 guardian!", combatLevel: 650, wanderRadius: 2, isCombatNpc: true },
    { id: "deep_mutadile", entityType: "boss_mutadile", name: "Mossasaur & Tree of Life", emoji: "🐊", tileX: 14, tileY: 13, examineText: "The Chamber 2 guardian!", combatLevel: 580, wanderRadius: 2, isCombatNpc: true },
    { id: "deep_ulm", entityType: "boss_ulm", name: "The Great Ulm", emoji: "🐉", tileX: 14, tileY: 6, examineText: "The final ancient Dragon Wurm of the Chambers of the Deep!", combatLevel: 1043, wanderRadius: 1, isCombatNpc: true },
    { id: "deep_chest_reward", entityType: "deep_reward_chest", name: "Chambers of the Deep Reward Chest", emoji: "💎", tileX: 14, tileY: 22, examineText: "Search your raid spoils (Warpwood Bow, Primordial Maul, Starwoven)!", isInteractiveObject: true, isBlocked: true },
    { id: "deep_exit_portal", entityType: "deep_exit", name: "Raid Exit Portal", emoji: "🌀", tileX: 14, tileY: 24, examineText: "Exit the Chambers of the Deep.", isInteractiveObject: true, isBlocked: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Chambers of the Deep: throne behind the Great Ulm, braziers mid-arena, trophy + portal flank the reward chest.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_throne", tileX: 14, tileY: 4 },
    { id: "blender_banner_stand", tileX: 10, tileY: 5, blocks: false },
    { id: "blender_banner_stand", tileX: 18, tileY: 5, blocks: false },
    { id: "blender_arena_pillar", tileX: 6, tileY: 13 },
    { id: "blender_arena_pillar", tileX: 21, tileY: 13 },
    { id: "blender_brazier", tileX: 10, tileY: 16, blocks: false },
    { id: "blender_brazier", tileX: 18, tileY: 16, blocks: false },
    { id: "blender_trophy_cup", tileX: 11, tileY: 22 },
    { id: "blender_portal_ring", tileX: 17, tileY: 22 },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "chambers_of_the_deep", name: "Chambers of the Deep", width, height,
    spawnTileX: 14, spawnTileY: 21, musicTrack: "DeepChambers",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createDeepEmberwilds(): ZoneDefinition {
  const width = 32, height = 32;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "LAVA");
        blocked.add(key(x, y));
      } else if (y >= 26) {
        customTiles.set(key(x, y), "DIRT"); // Safe border near ditch
      } else {
        customTiles.set(key(x, y), "AUTUMN_DIRT"); // Scorched Emberwilds
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "emberwilds_chaos_wisp", entityType: "boss_chaos_wisp", name: "Chaos Wisp", emoji: "🌌", tileX: 16, tileY: 6, examineText: "Floating cosmic terror of the deep Emberwilds.", combatLevel: 305, wanderRadius: 3, isCombatNpc: true },
    { id: "emberwilds_venomara", entityType: "boss_venomara", name: "Venomara the Spider Queen", emoji: "🕷️", tileX: 24, tileY: 12, examineText: "Giant deadly spider queen.", combatLevel: 464, wanderRadius: 3, isCombatNpc: true },
    { id: "emberwilds_ursalor", entityType: "boss_ursalor", name: "Ursalor the Elder Bear", emoji: "🐻", tileX: 8, tileY: 12, examineText: "Ancient raging elder bear.", combatLevel: 470, wanderRadius: 3, isCombatNpc: true },
    { id: "emberwilds_sanctum_kolvar", entityType: "npc_kolvar", name: "Kolvar (Emberwilds Sanctum)", emoji: "🧙", tileX: 16, tileY: 16, examineText: "Imbues Deity Capes and teaches sacred God Spells.", isNpc: true },
    { id: "emberwilds_return_boundary", entityType: "emberwilds_return_boundary", name: "Emberwilds Boundary (Return to Safety)", emoji: "🚧", tileX: 16, tileY: 30, examineText: "Step south to return safely to Brindle Mainland.", isInteractiveObject: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Deep Emberwilds: portal sanctum behind Kolvar, braziers/banners frame him, pillars mark the boss grounds.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_arena_pillar", tileX: 5, tileY: 6 },
    { id: "blender_arena_pillar", tileX: 27, tileY: 6 },
    { id: "blender_crystal_cluster", tileX: 16, tileY: 10, blocks: false },
    { id: "blender_portal_ring", tileX: 16, tileY: 13 },
    { id: "blender_brazier", tileX: 13, tileY: 16, blocks: false },
    { id: "blender_brazier", tileX: 19, tileY: 16, blocks: false },
    { id: "blender_banner_stand", tileX: 13, tileY: 19, blocks: false },
    { id: "blender_banner_stand", tileX: 19, tileY: 19, blocks: false },
    { id: "blender_arena_pillar", tileX: 5, tileY: 20 },
    { id: "blender_arena_pillar", tileX: 27, tileY: 20 },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "deep_emberwilds", name: "Deep Emberwilds (Danger Zone)", width, height,
    spawnTileX: 16, spawnTileY: 28, musicTrack: "Emberwilds",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createCindervaleIsle(): ZoneDefinition {
  const width = 24, height = 24;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "LAVA");
        blocked.add(key(x, y));
      } else if (x >= 8 && x <= 16 && y >= 8 && y <= 16) {
        customTiles.set(key(x, y), "LAVA");
      } else {
        customTiles.set(key(x, y), "AUTUMN_DIRT");
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "embermaw_dragon", entityType: "boss_embermaw", name: "Embermaw the Cinderwyrm", emoji: "🐉", tileX: 12, tileY: 12, examineText: "The legendary dragon of Cindervale Isle!", combatLevel: 60, wanderRadius: 2, isCombatNpc: true },
    { id: "cindervale_return_ship", entityType: "cindervale_return_ship", name: "Lantern Ferry (Return to Port)", emoji: "⛵", tileX: 12, tileY: 22, examineText: "Board Captain Bram's ship to return to Brindle Port.", isInteractiveObject: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Cindervale Isle: pillars/banners/braziers ring the lava pool, coin piles by the landing.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_arena_pillar", tileX: 7, tileY: 7 },
    { id: "blender_arena_pillar", tileX: 17, tileY: 7 },
    { id: "blender_crystal_cluster", tileX: 5, tileY: 12 },
    { id: "blender_banner_stand", tileX: 7, tileY: 12, blocks: false },
    { id: "blender_banner_stand", tileX: 17, tileY: 12, blocks: false },
    { id: "blender_crystal_cluster", tileX: 19, tileY: 12 },
    { id: "blender_brazier", tileX: 7, tileY: 17, blocks: false },
    { id: "blender_brazier", tileX: 17, tileY: 17, blocks: false },
    { id: "coin_pile", tileX: 9, tileY: 18, blocks: false },
    { id: "coin_pile", tileX: 15, tileY: 18, blocks: false },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "cindervale_isle", name: "Cindervale Volcanic Isle", width, height,
    spawnTileX: 12, spawnTileY: 20, musicTrack: "Dragonfire",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createFarmingGuild(): ZoneDefinition {
  const width = 20, height = 20;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "FENCE");
        blocked.add(key(x, y));
      } else {
        customTiles.set(key(x, y), "DIRT");
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "guild_herb_patch_1", entityType: "farming_herb_patch", name: "Guild Herb Patch 1", emoji: "🌱", tileX: 5, tileY: 5, examineText: "High-yield disease-free herb plot.", isInteractiveObject: true },
    { id: "guild_herb_patch_2", entityType: "farming_herb_patch", name: "Guild Herb Patch 2", emoji: "🌱", tileX: 14, tileY: 5, examineText: "High-yield disease-free herb plot.", isInteractiveObject: true },
    { id: "guild_allotment_1", entityType: "farming_allotment_patch", name: "Guild Allotment Plot (Watermelons)", emoji: "🍉", tileX: 5, tileY: 12, examineText: "Allotment plot for watermelons and snape grass.", isInteractiveObject: true },
    { id: "guild_tree_1", entityType: "farming_tree_patch", name: "Guild Fruit Tree Plot (Papaya Trees)", emoji: "🥭", tileX: 14, tileY: 12, examineText: "Tree patch for papayas and palm trees.", isInteractiveObject: true },
    { id: "compost_bin", entityType: "compost_bin", name: "Supercompost Bin", emoji: "🟤", tileX: 10, tileY: 8, examineText: "Deposit weeds and pine ash to make Supercompost!", isInteractiveObject: true },
    { id: "guild_exit_portal", entityType: "guild_exit", name: "Guild Exit Gate", emoji: "🚪", tileX: 10, tileY: 18, examineText: "Return to Brindle Mainland.", isInteractiveObject: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  return {
    id: "farming_guild", name: "Farming Guild Sanctuary", width, height,
    spawnTileX: 10, spawnTileY: 16, musicTrack: "Garden",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns,
  };
}

function createGuildHall(): ZoneDefinition {
  const width = 18, height = 18;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "WALL_WOOD");
        blocked.add(key(x, y));
      } else {
        customTiles.set(key(x, y), "FLOOR_WOOD");
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "guild_banner", entityType: "guild_banner", name: "Guild Grand Banner", emoji: "🚩", tileX: 9, tileY: 4, examineText: "Your registered Guild Crest and Motto!", isInteractiveObject: true },
    { id: "guild_bank_chest", entityType: "guild_bank_chest", name: "Shared Guild Coffer", emoji: "🪙", tileX: 9, tileY: 9, examineText: "Shared bank storage for guild members.", isInteractiveObject: true },
    { id: "guild_exit_door", entityType: "guild_exit", name: "Guild Hall Exit Door", emoji: "🚪", tileX: 9, tileY: 16, examineText: "Exit Guild Hall.", isInteractiveObject: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  return {
    id: "guild_hall", name: "Guild Hall", width, height,
    spawnTileX: 9, spawnTileY: 14, musicTrack: "Harmony",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns,
  };
}

function createSunkenCrypts(): ZoneDefinition {
  const width = 24, height = 24;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "WALL_STONE");
        blocked.add(key(x, y));
      } else {
        customTiles.set(key(x, y), "FLOOR_STONE");
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    ...[1,2,3,4,5,6].map(i => ({ id: `crypt_warden_${i}`, entityType: "skeleton", name: "Crypt Warden", emoji: "💀", tileX: 4 + i * 3, tileY: 6 + (i % 2) * 8, examineText: "A warden of the Sunken Crypts. Defeat all six to open the chest.", combatLevel: 22, wanderRadius: 2, isCombatNpc: true })),
    { id: "crypt_chest", entityType: "crypt_chest", name: "Sunken Crypt Rewards Chest", emoji: "⚰️", tileX: 12, tileY: 12, examineText: "Open to claim Crypt Warden armor and death runes!", isInteractiveObject: true, isBlocked: true },
    { id: "crypts_exit", entityType: "crypts_exit", name: "Crypt Stairs Exit", emoji: "🪜", tileX: 12, tileY: 22, examineText: "Exit the Sunken Crypts.", isInteractiveObject: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Sunken Crypts: dark altar north, braziers frame the reward chest, banners mark the stairs approach.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_dark_altar", tileX: 12, tileY: 4 },
    { id: "blender_arena_pillar", tileX: 4, tileY: 4 },
    { id: "blender_arena_pillar", tileX: 20, tileY: 4 },
    { id: "blender_brazier", tileX: 9, tileY: 10, blocks: false },
    { id: "blender_brazier", tileX: 15, tileY: 10, blocks: false },
    { id: "kenney_candles", tileX: 9, tileY: 15, blocks: false },
    { id: "kenney_candles", tileX: 15, tileY: 15, blocks: false },
    { id: "blender_banner_stand", tileX: 5, tileY: 18, blocks: false },
    { id: "blender_banner_stand", tileX: 19, tileY: 18, blocks: false },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "sunken_crypts", name: "Sunken Crypts", width, height,
    spawnTileX: 12, spawnTileY: 20, musicTrack: "Spooky",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createTheatreOfThorns(): ZoneDefinition {
  const width = 24, height = 24;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "WALL_STONE");
        blocked.add(key(x, y));
      } else {
        customTiles.set(key(x, y), "FLOOR_STONE");
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "thorns_verza", entityType: "boss_verza", name: "Verza Thorne", emoji: "🩸", tileX: 12, tileY: 8, examineText: "Sanguine queen of the Theatre of Thorns! Watch her marks: step off the Fireball square and the Rockfall tiles.", combatLevel: 150, wanderRadius: 1, isCombatNpc: true },
    { id: "tob_chest", entityType: "tob_chest", name: "Theatre Sanguine Chest", emoji: "🎁", tileX: 12, tileY: 18, examineText: "Contains Scythe of Thorne, Sanguine Staff, Ember Defender!", isInteractiveObject: true, isBlocked: true },
    { id: "tob_exit", entityType: "tob_exit", name: "Theatre Portal Exit", emoji: "🌀", tileX: 12, tileY: 22, examineText: "Exit Theatre of Thorns.", isInteractiveObject: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Theatre of Thorns: Verza's throne stage north, pillars/banners/braziers frame the boss, candles by the chest.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_throne", tileX: 12, tileY: 5 },
    { id: "blender_arena_pillar", tileX: 6, tileY: 6 },
    { id: "blender_arena_pillar", tileX: 18, tileY: 6 },
    { id: "blender_banner_stand", tileX: 9, tileY: 6, blocks: false },
    { id: "blender_banner_stand", tileX: 15, tileY: 6, blocks: false },
    { id: "blender_brazier", tileX: 9, tileY: 11, blocks: false },
    { id: "blender_brazier", tileX: 15, tileY: 11, blocks: false },
    { id: "kenney_candles", tileX: 9, tileY: 16, blocks: false },
    { id: "kenney_candles", tileX: 15, tileY: 16, blocks: false },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "theatre_of_thorns", name: "Theatre of Thorns", width, height,
    spawnTileX: 12, spawnTileY: 20, musicTrack: "Warpath",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

function createShatteredGodsDungeon(): ZoneDefinition {
  const width = 28, height = 28;
  const blocked = new Set<string>();
  const customTiles = new Map<string, ZoneTileType>();

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        customTiles.set(key(x, y), "WALL_STONE");
        blocked.add(key(x, y));
      } else {
        customTiles.set(key(x, y), "FLOOR_STONE");
      }
    }
  }

  const spawns: ZoneEntitySpawn[] = [
    { id: "gwd_graardor", entityType: "boss_graardor", name: "General Graalor", emoji: "🛡️", tileX: 8, tileY: 8, examineText: "Warbringer High Warlord!", combatLevel: 624, wanderRadius: 2, isCombatNpc: true },
    { id: "gwd_zilyana", entityType: "boss_zilyana", name: "Commander Zilvara", emoji: "⚔️", tileX: 20, tileY: 8, examineText: "Dawnlight High Commander!", combatLevel: 596, wanderRadius: 2, isCombatNpc: true },
    { id: "gwd_exit", entityType: "gwd_exit", name: "Shattered Gods Exit Portal", emoji: "🌀", tileX: 14, tileY: 25, examineText: "Exit Shattered Gods Dungeon.", isInteractiveObject: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  // Arena dressing (Dec 25 2026): Shattered Gods: twin dark altars behind Graalor/Zilvara, central pillar + portal, braziers on the approach.
  // Braziers/banners/candles are blocks:false so boss wander and
  // player pathing are never pinched; solid set pieces sit at the
  // arena edges, clear of spawn, exit and boss tiles.
  const props: ZonePropPlacement[] = [
    { id: "blender_dark_altar", tileX: 8, tileY: 5 },
    { id: "blender_dark_altar", tileX: 20, tileY: 5 },
    { id: "blender_arena_pillar", tileX: 14, tileY: 6 },
    { id: "blender_banner_stand", tileX: 5, tileY: 8, blocks: false },
    { id: "blender_banner_stand", tileX: 23, tileY: 8, blocks: false },
    { id: "blender_brazier", tileX: 11, tileY: 11, blocks: false },
    { id: "blender_brazier", tileX: 17, tileY: 11, blocks: false },
    { id: "blender_portal_ring", tileX: 14, tileY: 16 },
  ];
  props.filter(pr => pr.blocks !== false).forEach(pr => blocked.add(key(pr.tileX, pr.tileY)));
  return {
    id: "shattered_gods_dungeon", name: "Shattered Gods Dungeon", width, height,
    spawnTileX: 14, spawnTileY: 22, musicTrack: "Warpath",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns, props,
  };
}

export const ZONES: Record<string, ZoneDefinition> = {
  starter_isle: createStarterIsle(),
  brindle_mainland: createBrindleMainland(),
  grimjaw_lair: createGrimjawLair(),
  skeleton_crypt: createSkeletonCrypt(),
  dragon_crypt: createDragonCrypt(),
  ember_caves: createEmberCaves(),
  slayer_crypt: createSlayerCrypt(),
  hero_cottage: createPlayerHouse(),
  chambers_of_the_deep: createDeepChambers(),
  deep_emberwilds: createDeepEmberwilds(),
  cindervale_isle: createCindervaleIsle(),
  farming_guild: createFarmingGuild(),
  guild_hall: createGuildHall(),
  sunken_crypts: createSunkenCrypts(),
  theatre_of_thorns: createTheatreOfThorns(),
  shattered_gods_dungeon: createShatteredGodsDungeon(),
};



export function getZone(id: string): ZoneDefinition {
  return ZONES[id] ?? ZONES["brindle_mainland"];
}
