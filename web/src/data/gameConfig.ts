import type { NpcCombatConfig, ResourceNodeDefinition, SkillDefinition } from "../types";

export const SKILLS: SkillDefinition[] = [
  { id: "attack", name: "Attack", iconEmoji: "⚔️", defaultLevel: 1, defaultXp: 0 },
  { id: "strength", name: "Strength", iconEmoji: "💪", defaultLevel: 1, defaultXp: 0 },
  { id: "defence", name: "Defence", iconEmoji: "🛡️", defaultLevel: 1, defaultXp: 0 },
  { id: "hitpoints", name: "Hitpoints", iconEmoji: "❤️", defaultLevel: 10, defaultXp: 1154 },
  { id: "ranged", name: "Ranged", iconEmoji: "🏹", defaultLevel: 1, defaultXp: 0 },
  { id: "prayer", name: "Prayer", iconEmoji: "✨", defaultLevel: 1, defaultXp: 0 },
  { id: "magic", name: "Magic", iconEmoji: "🧙", defaultLevel: 1, defaultXp: 0 },
  { id: "woodcutting", name: "Woodcutting", iconEmoji: "🪓", defaultLevel: 1, defaultXp: 0 },
  { id: "mining", name: "Mining", iconEmoji: "⛏️", defaultLevel: 1, defaultXp: 0 },
  { id: "fishing", name: "Fishing", iconEmoji: "🎣", defaultLevel: 1, defaultXp: 0 },
  { id: "cooking", name: "Cooking", iconEmoji: "🍳", defaultLevel: 1, defaultXp: 0 },
  { id: "smithing", name: "Smithing", iconEmoji: "⚒️", defaultLevel: 1, defaultXp: 0 },
  { id: "firemaking", name: "Firemaking", iconEmoji: "🔥", defaultLevel: 1, defaultXp: 0 },
];

// OSRS XP table
const xpTable: number[] = (() => {
  const table = new Array(100).fill(0);
  let points = 0;
  for (let lvl = 1; lvl < 99; lvl++) {
    points += Math.floor(lvl + 300 * Math.pow(2, lvl / 7));
    table[lvl + 1] = Math.min(Math.floor(points / 4), 200000000);
  }
  return table;
})();

export function getXpForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level >= 99) return 13034431;
  return xpTable[level] ?? 0;
}

export function getLevelForXp(xp: number): number {
  if (xp >= 13034431) return 99;
  for (let lvl = 99; lvl >= 1; lvl--) {
    if (xp >= getXpForLevel(lvl)) return lvl;
  }
  return 1;
}

export const COMBAT_NPCS: Record<string, NpcCombatConfig> = {
  chicken: {
    id: "chicken", name: "Chicken", combatLevel: 1, hp: 3, attackSpeed: 4, maxHit: 1,
    attackLevel: 1, strengthLevel: 1, defenceLevel: 1, defBonus: 0,
    aggressive: false, aggroRange: 0, wanderRange: 2, respawnTicks: 25,
    emoji: "🐔", examineText: "A cute little chicken.",
    alwaysDrops: ["bones", "raw_chicken"],
    dropTable: [{ itemId: "feathers", qtyMin: 5, qtyMax: 15, chance: 0.5 }],
  },
  giant_rat: {
    id: "giant_rat", name: "Giant rat", combatLevel: 3, hp: 5, attackSpeed: 4, maxHit: 1,
    attackLevel: 3, strengthLevel: 3, defenceLevel: 3, defBonus: 0,
    aggressive: true, aggroRange: 3, wanderRange: 2, respawnTicks: 30,
    emoji: "🐀", examineText: "A disgusting rodent.",
    alwaysDrops: ["bones"],
    dropTable: [{ itemId: "raw_rat_meat", qtyMin: 1, qtyMax: 1, chance: 0.5 }],
  },
  goblin: {
    id: "goblin", name: "Goblin", combatLevel: 5, hp: 5, attackSpeed: 4, maxHit: 2,
    attackLevel: 5, strengthLevel: 5, defenceLevel: 5, defBonus: 0, magicDefBonus: -5, rangedDefBonus: 2,
    aggressive: false, aggroRange: 0, wanderRange: 2, respawnTicks: 30,
    emoji: "👺", examineText: "An ugly green creature.",
    alwaysDrops: [],
    dropTable: [
      { itemId: "bones", qtyMin: 1, qtyMax: 1, chance: 0.5 },
      { itemId: "coins", qtyMin: 1, qtyMax: 15, chance: 0.6 },
      { itemId: "air_rune", qtyMin: 3, qtyMax: 10, chance: 0.35 },
      { itemId: "mind_rune", qtyMin: 2, qtyMax: 8, chance: 0.25 },
      { itemId: "bronze_dagger", qtyMin: 1, qtyMax: 1, chance: 0.1 },
      { itemId: "bronze_full_helm", qtyMin: 1, qtyMax: 1, chance: 0.05 },
      { itemId: "bronze_sword", qtyMin: 1, qtyMax: 1, chance: 0.05 },
      { itemId: "bronze_scimitar", qtyMin: 1, qtyMax: 1, chance: 1 / 128, isRare: true },
    ],
  },
  cow: {
    id: "cow", name: "Cow", combatLevel: 2, hp: 8, attackSpeed: 4, maxHit: 1,
    attackLevel: 2, strengthLevel: 2, defenceLevel: 2, defBonus: 0, rangedDefBonus: -3,
    aggressive: false, aggroRange: 0, wanderRange: 2, respawnTicks: 30,
    emoji: "🐄", examineText: "Produces milk and beef.",
    alwaysDrops: ["bones", "cowhide", "raw_beef"],
    dropTable: [],
  },
  giant_spider: {
    id: "giant_spider", name: "Giant Spider", combatLevel: 2, hp: 5, attackSpeed: 4, maxHit: 1,
    attackLevel: 2, strengthLevel: 2, defenceLevel: 2, defBonus: 0,
    aggressive: true, aggroRange: 3, wanderRange: 2, respawnTicks: 30,
    emoji: "🕷️", examineText: "A large hairy spider.",
    alwaysDrops: ["bones"],
    dropTable: [{ itemId: "coins", qtyMin: 1, qtyMax: 5, chance: 0.3 }],
  },
  cave_bat: {
    id: "cave_bat", name: "Cave bat", combatLevel: 5, hp: 8, attackSpeed: 3, maxHit: 2,
    attackLevel: 5, strengthLevel: 4, defenceLevel: 5, defBonus: 0, rangedDefBonus: -2,
    aggressive: true, aggroRange: 3, wanderRange: 3, respawnTicks: 25,
    emoji: "🦇", examineText: "An erratic flying cave bat.",
    alwaysDrops: ["bat_bones"],
    dropTable: [{ itemId: "coins", qtyMin: 5, qtyMax: 25, chance: 0.5 }],
  },
  skeleton: {
    id: "skeleton", name: "Skeleton", combatLevel: 22, hp: 25, attackSpeed: 4, maxHit: 5,
    attackLevel: 18, strengthLevel: 19, defenceLevel: 19, defBonus: 5, magicDefBonus: -10, rangedDefBonus: 10,
    attackStyle: "MELEE", aggressive: true, aggroRange: 4, wanderRange: 3, respawnTicks: 35,
    emoji: "💀", examineText: "A reanimated warrior guarding the graveyard.",
    alwaysDrops: ["big_bones"],
    dropTable: [
      { itemId: "coins", qtyMin: 15, qtyMax: 80, chance: 0.8 },
      { itemId: "iron_dagger", qtyMin: 1, qtyMax: 1, chance: 0.25 },
      { itemId: "bronze_arrow", qtyMin: 5, qtyMax: 20, chance: 0.4 },
      { itemId: "prayer_potion_4", qtyMin: 1, qtyMax: 1, chance: 0.05 },
    ],
  },
  boss_grimjaw: {
    id: "boss_grimjaw", name: "Grimjaw, the Goblin Warlord", combatLevel: 45, hp: 150, attackSpeed: 5, maxHit: 12,
    attackLevel: 45, strengthLevel: 48, defenceLevel: 40, defBonus: 20, rangedDefBonus: 15, magicDefBonus: 10,
    attackStyle: "MELEE", aggressive: false, aggroRange: 0, wanderRange: 2, respawnTicks: 9999,
    emoji: "👺", examineText: "The fearsome Goblin Warlord of the south.",
    alwaysDrops: ["big_bones", "coins"],
    dropTable: [
      { itemId: "coins", qtyMin: 500, qtyMax: 2000, chance: 1.0 },
      { itemId: "iron_scimitar", qtyMin: 1, qtyMax: 1, chance: 0.3 },
      { itemId: "steel_scimitar", qtyMin: 1, qtyMax: 1, chance: 0.1, isRare: true },
      { itemId: "clue_scroll", qtyMin: 1, qtyMax: 1, chance: 0.05, isRare: true },
      { itemId: "blood_money", qtyMin: 5, qtyMax: 15, chance: 0.8 },
    ],
  },
};

export const RESOURCES: Record<string, ResourceNodeDefinition> = {
  tree: { id: "tree", skillName: "Woodcutting", requiredLevel: 1, xpAwarded: 25, rewardedItem: "logs", lowChance: 0.25, highChance: 0.9, baseIntervalTicks: 4, toolRequiredPrefix: "axe", depletionChance: 1.0, respawnTicks: 10, actionName: "Chop down" },
  oak_tree: { id: "oak_tree", skillName: "Woodcutting", requiredLevel: 15, xpAwarded: 37.5, rewardedItem: "oak_logs", lowChance: 0.15, highChance: 0.6, baseIntervalTicks: 4, toolRequiredPrefix: "axe", depletionChance: 0.12, respawnTicks: 25, actionName: "Chop down" },
  willow_tree: { id: "willow_tree", skillName: "Woodcutting", requiredLevel: 30, xpAwarded: 67.5, rewardedItem: "willow_logs", lowChance: 0.12, highChance: 0.5, baseIntervalTicks: 4, toolRequiredPrefix: "axe", depletionChance: 0.10, respawnTicks: 20, actionName: "Chop down" },
  copper_rock: { id: "copper_rock", skillName: "Mining", requiredLevel: 1, xpAwarded: 17.5, rewardedItem: "copper_ore", lowChance: 0.3, highChance: 0.85, baseIntervalTicks: 3, toolRequiredPrefix: "pickaxe", depletionChance: 1.0, respawnTicks: 4, actionName: "Mine" },
  tin_rock: { id: "tin_rock", skillName: "Mining", requiredLevel: 1, xpAwarded: 17.5, rewardedItem: "tin_ore", lowChance: 0.3, highChance: 0.85, baseIntervalTicks: 3, toolRequiredPrefix: "pickaxe", depletionChance: 1.0, respawnTicks: 4, actionName: "Mine" },
  iron_rock: { id: "iron_rock", skillName: "Mining", requiredLevel: 15, xpAwarded: 35, rewardedItem: "iron_ore", lowChance: 0.2, highChance: 0.6, baseIntervalTicks: 3, toolRequiredPrefix: "pickaxe", depletionChance: 1.0, respawnTicks: 6, actionName: "Mine" },
};

export interface FishingSpotConfig {
  id: string;
  skillName: string;
  requiredLevel: number;
  toolRequired: string;
  catches: { itemId: string; level: number; xp: number; chance: number }[];
}

export const FISHING_SPOTS: Record<string, FishingSpotConfig> = {
  net_spot: {
    id: "net_spot", skillName: "Fishing", requiredLevel: 1, toolRequired: "small_fishing_net",
    catches: [
      { itemId: "raw_shrimp", level: 1, xp: 10, chance: 0.5 },
      { itemId: "raw_anchovies", level: 15, xp: 20, chance: 0.2 },
    ],
  },
  fly_fishing_spot: {
    id: "fly_fishing_spot", skillName: "Fishing", requiredLevel: 20, toolRequired: "fly_fishing_rod",
    catches: [
      { itemId: "raw_trout", level: 20, xp: 50, chance: 0.5 },
      { itemId: "raw_salmon", level: 30, xp: 70, chance: 0.25 },
    ],
  },
};

export interface CookingConfig {
  rawId: string;
  cookedId: string;
  burntId: string;
  requiredLevel: number;
  xp: number;
  burnChance: number;
}

export const COOKING_CONFIG: Record<string, CookingConfig> = {
  raw_shrimp: { rawId: "raw_shrimp", cookedId: "shrimps", burntId: "burnt_fish", requiredLevel: 1, xp: 10, burnChance: 0.3 },
  raw_anchovies: { rawId: "raw_anchovies", cookedId: "shrimps", burntId: "burnt_fish", requiredLevel: 1, xp: 10, burnChance: 0.3 },
  raw_trout: { rawId: "raw_trout", cookedId: "trout", burntId: "burnt_fish", requiredLevel: 15, xp: 70, burnChance: 0.2 },
  raw_salmon: { rawId: "raw_salmon", cookedId: "salmon", burntId: "burnt_fish", requiredLevel: 25, xp: 90, burnChance: 0.15 },
  raw_chicken: { rawId: "raw_chicken", cookedId: "cooked_chicken", burntId: "burnt_meat", requiredLevel: 1, xp: 30, burnChance: 0.3 },
  raw_beef: { rawId: "raw_beef", cookedId: "cooked_beef", burntId: "burnt_meat", requiredLevel: 1, xp: 30, burnChance: 0.3 },
  raw_rat_meat: { rawId: "raw_rat_meat", cookedId: "cooked_rat_meat", burntId: "burnt_meat", requiredLevel: 1, xp: 30, burnChance: 0.35 },
};

export interface SmeltingConfig {
  barId: string;
  requiredLevel: number;
  xp: number;
  ores: { itemId: string; qty: number }[];
}

export const SMELTING_CONFIG: SmeltingConfig[] = [
  { barId: "bronze_bar", requiredLevel: 1, xp: 6.2, ores: [{ itemId: "copper_ore", qty: 1 }, { itemId: "tin_ore", qty: 1 }] },
  { barId: "iron_bar", requiredLevel: 15, xp: 12.5, ores: [{ itemId: "iron_ore", qty: 1 }] },
  { barId: "steel_bar", requiredLevel: 30, xp: 17.5, ores: [{ itemId: "iron_ore", qty: 1 }, { itemId: "coal_ore", qty: 2 }] },
];
