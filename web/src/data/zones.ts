import type { ZoneDefinition, ZoneTileType, ZoneEntitySpawn } from "../types";

function key(x: number, y: number): string { return `${x},${y}`; }

function createTutorialIsland(): ZoneDefinition {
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
    { id: "tut_rat_1", entityType: "giant_rat", name: "Giant rat", emoji: "🐀", tileX: 5, tileY: 8, examineText: "A vicious rodent.", combatLevel: 3, wanderRadius: 2, isCombatNpc: true },
    { id: "tut_chicken_1", entityType: "chicken", name: "Chicken", emoji: "🐔", tileX: 12, tileY: 14, examineText: "A feathery bird.", combatLevel: 1, wanderRadius: 2, isCombatNpc: true },
    { id: "tut_altar", entityType: "altar", name: "Altar", emoji: "✨", tileX: 13, tileY: 5, examineText: "Pray here to recharge prayer.", isInteractiveObject: true, isBlocked: true },
    { id: "tut_dock", entityType: "dock_landmark", name: "Departure Dock", emoji: "⛵", tileX: 9, tileY: 17, examineText: "Take the ferry to the mainland.", isInteractiveObject: true },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  return {
    id: "tutorial_island", name: "Starter Isle", width: 20, height: 20,
    spawnTileX: 9, spawnTileY: 12, musicTrack: "Newbie Melody",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns,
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
  buildHouse(23, 14, 5, 5, 23, 17); // Bank
  buildHouse(13, 14, 5, 5, 17, 17); // Kitchen
  buildHouse(13, 22, 5, 5, 17, 23); // General Store
  buildHouse(23, 22, 5, 5, 23, 23); // Weapon Shop
  buildHouse(13, 8, 5, 5, 15, 12); // Church
  buildHouse(23, 8, 5, 5, 25, 12);
  buildHouse(8, 14, 4, 5, 11, 16);
  buildHouse(8, 22, 4, 5, 11, 24);
  buildHouse(28, 14, 4, 5, 28, 16);
  buildHouse(28, 22, 4, 5, 28, 24);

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
    { id: "brindle_bank_booth_1", entityType: "bank_booth", name: "Bank Booth", emoji: "🏦", tileX: 24, tileY: 15, examineText: "A secure bank counter.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_bank_booth_2", entityType: "bank_booth", name: "Bank Booth", emoji: "🏦", tileX: 26, tileY: 15, examineText: "A secure bank counter.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_cook", entityType: "npc_cook", name: "Cook", emoji: "👨‍🍳", tileX: 15, tileY: 16, examineText: "The head chef of Brindle.", isNpc: true },
    { id: "brindle_kitchen_range", entityType: "cooking_range", name: "Cook's Range", emoji: "🍳", tileX: 14, tileY: 15, examineText: "A top-tier culinary range.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_general_shopkeeper", entityType: "npc_shopkeeper_general", name: "Shopkeeper", emoji: "🏪", tileX: 15, tileY: 24, examineText: "Runs the General Store.", isNpc: true },
    { id: "brindle_weapon_shopkeeper", entityType: "npc_shopkeeper_weapons", name: "Brian (Armourer)", emoji: "⚔️", tileX: 25, tileY: 24, examineText: "Sells weaponry and armor.", isNpc: true },
    { id: "brindle_furnace", entityType: "furnace", name: "Furnace", emoji: "🔥", tileX: 26, tileY: 23, examineText: "A roaring town furnace.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_anvil", entityType: "anvil", name: "Anvil", emoji: "⚒️", tileX: 27, tileY: 24, examineText: "A heavy iron anvil.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_altar", entityType: "altar", name: "Altar of Eldara", emoji: "✨", tileX: 15, tileY: 9, examineText: "Pray here to recharge prayer.", isInteractiveObject: true, isBlocked: true },
    { id: "brindle_priest", entityType: "npc_priest", name: "High Priest Joshua", emoji: "👴", tileX: 14, tileY: 9, examineText: "A devout holy priest.", isNpc: true },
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
    { id: "brindle_fish_net_1", entityType: "net_spot", name: "Net Fishing Spot", emoji: "🐟", tileX: 33, tileY: 16, examineText: "Fresh shrimps and anchovies.", isResource: true },
    { id: "brindle_fish_fly_1", entityType: "fly_fishing_spot", name: "Fly Fishing Spot", emoji: "🎣", tileX: 33, tileY: 24, examineText: "River trout and salmon!", isResource: true },
    // Cows
    { id: "cow_1", entityType: "cow", name: "Cow", emoji: "🐄", tileX: 12, tileY: 32, examineText: "A healthy dairy cow.", combatLevel: 2, wanderRadius: 2, isCombatNpc: true },
    { id: "cow_2", entityType: "cow", name: "Cow", emoji: "🐄", tileX: 15, tileY: 33, examineText: "Moo!", combatLevel: 2, wanderRadius: 2, isCombatNpc: true },
    { id: "cow_3", entityType: "cow", name: "Cow", emoji: "🐄", tileX: 13, tileY: 35, examineText: "Chewing grass.", combatLevel: 2, wanderRadius: 2, isCombatNpc: true },
    { id: "cow_4", entityType: "cow", name: "Cow", emoji: "🐄", tileX: 16, tileY: 32, examineText: "Moo!", combatLevel: 2, wanderRadius: 2, isCombatNpc: true },
    // Chickens
    { id: "chicken_1", entityType: "chicken", name: "Chicken", emoji: "🐔", tileX: 24, tileY: 31, examineText: "Cluck cluck!", combatLevel: 1, wanderRadius: 1, isCombatNpc: true },
    { id: "chicken_2", entityType: "chicken", name: "Chicken", emoji: "🐔", tileX: 26, tileY: 31, examineText: "A feathery bird.", combatLevel: 1, wanderRadius: 1, isCombatNpc: true },
    { id: "chicken_3", entityType: "chicken", name: "Chicken", emoji: "🐔", tileX: 25, tileY: 33, examineText: "Pecking at seeds.", combatLevel: 1, wanderRadius: 1, isCombatNpc: true },
    { id: "chicken_4", entityType: "chicken", name: "Chicken", emoji: "🐔", tileX: 27, tileY: 32, examineText: "Cluck!", combatLevel: 1, wanderRadius: 1, isCombatNpc: true },
    { id: "chicken_5", entityType: "chicken", name: "Chicken", emoji: "🐔", tileX: 28, tileY: 33, examineText: "Drops feathers and bones.", combatLevel: 1, wanderRadius: 1, isCombatNpc: true },
    // Goblins
    { id: "goblin_1", entityType: "goblin", name: "Goblin", emoji: "🧌", tileX: 19, tileY: 36, examineText: "An ugly goblin scout.", combatLevel: 5, wanderRadius: 2, isCombatNpc: true },
    { id: "goblin_2", entityType: "goblin", name: "Goblin", emoji: "🧌", tileX: 22, tileY: 36, examineText: "A grumpy green goblin.", combatLevel: 5, wanderRadius: 2, isCombatNpc: true },
    { id: "goblin_3", entityType: "goblin", name: "Goblin", emoji: "🧌", tileX: 20, tileY: 37, examineText: "Armed with a crude weapon.", combatLevel: 5, wanderRadius: 2, isCombatNpc: true },
    { id: "goblin_4", entityType: "goblin", name: "Goblin", emoji: "🧌", tileX: 23, tileY: 37, examineText: "A menacing goblin raider.", combatLevel: 5, wanderRadius: 2, isCombatNpc: true },
    // Grimjaw cave entrance
    { id: "grimjaw_cave_entrance", entityType: "grimjaw_cave_entrance", name: "Grimjaw's Lair", emoji: "🕳️", tileX: 21, tileY: 38, examineText: "Enter Grimjaw's Lair (Dangerous boss).", isInteractiveObject: true, isBlocked: true },
    // Villagers
    { id: "brindle_villager_1", entityType: "npc_villager", name: "Brindle Villager", emoji: "🧑", tileX: 19, tileY: 19, examineText: "A citizen of Brindle.", wanderRadius: 3, isNpc: true, chatterLines: ["Nice weather today in Brindle.", "The village feast is going to be amazing!"] },
    { id: "brindle_villager_2", entityType: "npc_villager", name: "Brindle Villager", emoji: "👩", tileX: 21, tileY: 21, examineText: "A local townsperson.", wanderRadius: 3, isNpc: true, chatterLines: ["I love the smell of fresh bread.", "Be careful if you go south of the gate!"] },
  ];
  spawns.filter(s => s.isBlocked).forEach(s => blocked.add(key(s.tileX, s.tileY)));

  return {
    id: "brindle_mainland", name: "Brindle (Mainland)", width, height,
    spawnTileX: 20, spawnTileY: 21, musicTrack: "Harmony",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns,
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

  return {
    id: "grimjaw_lair", name: "Grimjaw's Lair", width, height,
    spawnTileX: 12, spawnTileY: 21, musicTrack: "Warpath",
    blockedTiles: blocked, customTileMap: customTiles, entities: spawns,
  };
}

export const ZONES: Record<string, ZoneDefinition> = {
  tutorial_island: createTutorialIsland(),
  brindle_mainland: createBrindleMainland(),
  grimjaw_lair: createGrimjawLair(),
};

export function getZone(id: string): ZoneDefinition {
  return ZONES[id] ?? ZONES["brindle_mainland"];
}
