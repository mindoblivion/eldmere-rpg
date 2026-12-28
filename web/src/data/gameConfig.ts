import type {
  CombatAchievementTask, NpcCombatConfig, ResourceNodeDefinition, SkillDefinition, TreasureAlbumCategory,
} from "../types";

export const SKILLS: SkillDefinition[] = [
  { id: "attack", name: "Attack", iconEmoji: "⚔️", defaultLevel: 1, defaultXp: 0 },
  { id: "strength", name: "Strength", iconEmoji: "💪", defaultLevel: 1, defaultXp: 0 },
  { id: "defence", name: "Defence", iconEmoji: "🛡️", defaultLevel: 1, defaultXp: 0 },
  { id: "hitpoints", name: "Hitpoints", iconEmoji: "❤️", defaultLevel: 10, defaultXp: 1154 },
  { id: "ranged", name: "Ranged", iconEmoji: "🏹", defaultLevel: 1, defaultXp: 0 },
  { id: "prayer", name: "Prayer", iconEmoji: "✨", defaultLevel: 1, defaultXp: 0 },
  { id: "magic", name: "Magic", iconEmoji: "🧙", defaultLevel: 1, defaultXp: 0 },
  { id: "slayer", name: "Slayer", iconEmoji: "💀", defaultLevel: 1, defaultXp: 0 },
  { id: "agility", name: "Agility", iconEmoji: "🏃", defaultLevel: 1, defaultXp: 0 },
  { id: "herblore", name: "Herblore", iconEmoji: "🧪", defaultLevel: 1, defaultXp: 0 },
  { id: "farming", name: "Farming", iconEmoji: "🌱", defaultLevel: 1, defaultXp: 0 },
  { id: "construction", name: "Construction", iconEmoji: "🔨", defaultLevel: 1, defaultXp: 0 },
  { id: "thieving", name: "Thieving", iconEmoji: "🗡️", defaultLevel: 1, defaultXp: 0 },
  { id: "fletching", name: "Fletching", iconEmoji: "🏹", defaultLevel: 1, defaultXp: 0 },
  { id: "crafting", name: "Crafting", iconEmoji: "💎", defaultLevel: 1, defaultXp: 0 },
  { id: "woodcutting", name: "Woodcutting", iconEmoji: "🪓", defaultLevel: 1, defaultXp: 0 },
  { id: "mining", name: "Mining", iconEmoji: "⛏️", defaultLevel: 1, defaultXp: 0 },
  { id: "fishing", name: "Fishing", iconEmoji: "🎣", defaultLevel: 1, defaultXp: 0 },
  { id: "cooking", name: "Cooking", iconEmoji: "🍳", defaultLevel: 1, defaultXp: 0 },
  { id: "smithing", name: "Smithing", iconEmoji: "⚒️", defaultLevel: 1, defaultXp: 0 },
  { id: "firemaking", name: "Firemaking", iconEmoji: "🔥", defaultLevel: 1, defaultXp: 0 },
  // Promoted 2026-12-18: these three already trained as hidden companion
  // skills (damage taken, kills, clue scrolls) but were invisible in the
  // roster and their XP was dropped on reload. They are real skills now,
  // each with a derived benefit in characterStats.deriveStats.
  { id: "endurance", name: "Endurance", iconEmoji: "🏋️", defaultLevel: 1, defaultXp: 0 },
  { id: "hunting", name: "Hunting", iconEmoji: "🐾", defaultLevel: 1, defaultXp: 0 },
  { id: "lore", name: "Lore", iconEmoji: "📚", defaultLevel: 1, defaultXp: 0 },
];

// XP table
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
  // Safe practice target: maxHit 0, huge HP, no drops, no XP (engine-guarded).
  practice_dummy: {
    id: "practice_dummy", name: "Practice Dummy", combatLevel: 1, hp: 120, attackSpeed: 4, maxHit: 0,
    attackLevel: 1, strengthLevel: 1, defenceLevel: 1, defBonus: 0,
    aggressive: false, aggroRange: 0, wanderRange: 0, respawnTicks: 20,
    emoji: "🎯", examineText: "A straw dummy for safe practice. It cannot hurt you.",
    alwaysDrops: [], dropTable: [],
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
  // First-hour mini-boss (2026-12-25): the lowest catalogued boss before
  // this was Malakor (Combat 22, 100 HP, plus two Combat 22 skeletons in a
  // gated crypt) — a mid-game wall, not a teacher. Snagtooth sits on
  // Brindle's south road, is non-aggressive so nobody is ambushed, and his
  // Toll Slam telegraph (tick.ts) is the lesson: step off the red tiles.
  boss_snagtooth: {
    id: "boss_snagtooth", name: "Snagtooth, the Toll-Taker", combatLevel: 12, hp: 9, attackSpeed: 5, maxHit: 2,
    attackLevel: 8, strengthLevel: 8, defenceLevel: 5, defBonus: 0, rangedDefBonus: 0, magicDefBonus: 0,
    attackStyle: "MELEE", aggressive: false, aggroRange: 0, wanderRange: 1, respawnTicks: 60,
    emoji: "👺", examineText: "A goblin toll-taker shaking down the south road. Watch his wind-up: step off the red tiles!",
    isBoss: true, bossTitle: "Toll-Taker of the South Road",
    alwaysDrops: ["bones"],
    dropTable: [
      { itemId: "coins", qtyMin: 100, qtyMax: 250, chance: 1.0 },
      { itemId: "cooked_chicken", qtyMin: 1, qtyMax: 1, chance: 0.5 },
    ],
  },
  boss_grimjaw: {
    id: "boss_grimjaw", name: "Grimjaw, the Goblin Warlord", combatLevel: 45, hp: 160, attackSpeed: 5, maxHit: 14,
    attackLevel: 45, strengthLevel: 48, defenceLevel: 40, defBonus: 20, rangedDefBonus: 15, magicDefBonus: 10,
    attackStyle: "MELEE", aggressive: false, aggroRange: 0, wanderRange: 2, respawnTicks: 100,
    emoji: "👺", examineText: "The fearsome Goblin Warlord of the south.", isBoss: true, bossTitle: "Goblin Warlord",
    // Coins come from the table below: an always-drop of 1 coin was noise.
    alwaysDrops: ["big_bones"],
    dropTable: [
      { itemId: "coins", qtyMin: 500, qtyMax: 2500, chance: 1.0 },
      { itemId: "granite_maul", qtyMin: 1, qtyMax: 1, chance: 0.25, isRare: true },
      { itemId: "steel_scimitar", qtyMin: 1, qtyMax: 1, chance: 0.35 },
      { itemId: "clue_scroll", qtyMin: 1, qtyMax: 1, chance: 0.15, isRare: true },
      { itemId: "bounty_tokens", qtyMin: 5, qtyMax: 15, chance: 0.8 },
      { itemId: "pet_goblin", qtyMin: 1, qtyMax: 1, chance: 0.08, isRare: true },
    ],
  },
  boss_malakor: {
    id: "boss_malakor", name: "Malakor, the Skeletal Warlord", combatLevel: 22, hp: 100, attackSpeed: 4, maxHit: 6,
    attackLevel: 22, strengthLevel: 24, defenceLevel: 20, defBonus: 15, rangedDefBonus: 15, magicDefBonus: -5,
    attackStyle: "MELEE", aggressive: true, aggroRange: 4, wanderRange: 2, respawnTicks: 80,
    emoji: "💀", examineText: "An ancient fallen warlord cursed to guard the crypt.", isBoss: true, bossTitle: "Restless Crypt Guardian",
    // Sella's oath medallion comes from the offering altar only, so the story item
    // cannot be duplicated by a boss drop.
    alwaysDrops: ["big_bones"],
    dropTable: [
      { itemId: "coins", qtyMin: 800, qtyMax: 3500, chance: 1.0 },
      { itemId: "ghostspeak_amulet", qtyMin: 1, qtyMax: 1, chance: 0.6 },
      { itemId: "death_rune", qtyMin: 20, qtyMax: 60, chance: 0.75 },
      { itemId: "blood_rune", qtyMin: 10, qtyMax: 30, chance: 0.5 },
      { itemId: "prayer_potion_4", qtyMin: 1, qtyMax: 2, chance: 0.3 },
      { itemId: "pet_skeleton", qtyMin: 1, qtyMax: 1, chance: 0.06, isRare: true },
    ],
  },
  boss_elvarg: {
    id: "boss_elvarg", name: "Embermaw the Cinderwyrm", combatLevel: 60, hp: 260, attackSpeed: 4, maxHit: 20,
    attackLevel: 55, strengthLevel: 60, defenceLevel: 52, defBonus: 40, rangedDefBonus: 40, magicDefBonus: 30,
    attackStyle: "MELEE", aggressive: true, aggroRange: 5, wanderRange: 2, respawnTicks: 120,
    emoji: "🐲", examineText: "The legendary fire-breathing dragon of Cindervale!", isBoss: true, bossTitle: "Terror of Cindervale",
    alwaysDrops: ["dragon_bones", "green_dragonhide"],
    dropTable: [
      { itemId: "coins", qtyMin: 5000, qtyMax: 20000, chance: 1.0 },
      { itemId: "dragon_scimitar", qtyMin: 1, qtyMax: 1, chance: 0.35, isRare: true },
      { itemId: "dragon_platelegs", qtyMin: 1, qtyMax: 1, chance: 0.20, isRare: true },
      { itemId: "draconic_visage", qtyMin: 1, qtyMax: 1, chance: 0.08, isRare: true },
      { itemId: "bounty_tokens", qtyMin: 15, qtyMax: 40, chance: 1.0 },
      { itemId: "clue_scroll", qtyMin: 1, qtyMax: 1, chance: 0.25, isRare: true },
      { itemId: "pet_baby_dragon", qtyMin: 1, qtyMax: 1, chance: 0.05, isRare: true },
    ],
  },
  cinder_whelp: {
    id: "cinder_whelp", name: "Cinder Whelp", combatLevel: 35, hp: 45, attackSpeed: 4, maxHit: 8,
    attackLevel: 32, strengthLevel: 34, defenceLevel: 28, defBonus: 15, rangedDefBonus: 15, magicDefBonus: 10,
    attackStyle: "MELEE", aggressive: true, aggroRange: 6, wanderRange: 2, respawnTicks: 0,
    emoji: "🦎", examineText: "A fiery dragon hatchling defending Embermaw's nest.",
    alwaysDrops: ["bones"],
    dropTable: [
      { itemId: "coins", qtyMin: 80, qtyMax: 300, chance: 0.9 },
      { itemId: "fire_rune", qtyMin: 15, qtyMax: 40, chance: 0.7 },
    ],
  },
  goblin_bruiser: {
    id: "goblin_bruiser", name: "Grimjaw's Bruiser", combatLevel: 30, hp: 50, attackSpeed: 4, maxHit: 7,
    attackLevel: 28, strengthLevel: 30, defenceLevel: 25, defBonus: 12, rangedDefBonus: 10, magicDefBonus: 5,
    attackStyle: "MELEE", aggressive: true, aggroRange: 6, wanderRange: 2, respawnTicks: 0,
    emoji: "👺", examineText: "A burly goblin enforcer loyal to Warlord Grimjaw.",
    alwaysDrops: ["bones"],
    dropTable: [
      { itemId: "coins", qtyMin: 50, qtyMax: 200, chance: 0.9 },
      { itemId: "iron_dagger", qtyMin: 1, qtyMax: 1, chance: 0.2 },
    ],
  },
  // Slayer Monsters
  bloodveld: {
    id: "bloodveld", name: "Crypt Sump-Leech", combatLevel: 76, hp: 120, attackSpeed: 4, maxHit: 12,
    attackLevel: 65, strengthLevel: 70, defenceLevel: 60, defBonus: 20, magicDefBonus: -20,
    attackStyle: "MELEE", aggressive: true, aggroRange: 4, wanderRange: 2, respawnTicks: 40,
    emoji: "👅", examineText: "A bloated sump-dweller from the Slayer Crypt.",
    alwaysDrops: ["bones"],
    dropTable: [
      { itemId: "coins", qtyMin: 200, qtyMax: 1200, chance: 0.9 },
      { itemId: "blood_rune", qtyMin: 10, qtyMax: 35, chance: 0.6 },
      { itemId: "grimy_ranarr", qtyMin: 1, qtyMax: 2, chance: 0.25 },
      { itemId: "grimy_torstol", qtyMin: 1, qtyMax: 1, chance: 0.1 },
    ],
  },
  dark_beast: {
    id: "dark_beast", name: "The Hollowhorn", combatLevel: 182, hp: 220, attackSpeed: 4, maxHit: 22,
    attackLevel: 120, strengthLevel: 130, defenceLevel: 110, defBonus: 45,
    attackStyle: "MELEE", aggressive: true, aggroRange: 5, wanderRange: 3, respawnTicks: 50,
    emoji: "🐂", examineText: "A horned predator of the deep dark, low in the Slayer Crypt.",
    alwaysDrops: ["big_bones"],
    dropTable: [
      { itemId: "coins", qtyMin: 1500, qtyMax: 6000, chance: 1.0 },
      { itemId: "death_rune", qtyMin: 30, qtyMax: 80, chance: 0.8 },
      { itemId: "torstol_seed", qtyMin: 1, qtyMax: 2, chance: 0.2 },
      { itemId: "abyssal_whip_blood", qtyMin: 1, qtyMax: 1, chance: 0.05, isRare: true },
    ],
  },
  // Emberkin Ember Cave Monsters
  ember_bat: {
    id: "ember_bat", name: "Ember Bat", combatLevel: 22, hp: 20, attackSpeed: 4, maxHit: 4,
    attackLevel: 25, strengthLevel: 25, defenceLevel: 20, defBonus: 5,
    attackStyle: "MELEE", aggressive: true, aggroRange: 6, wanderRange: 3, respawnTicks: 9999,
    emoji: "🦇", examineText: "A flaming Emberkin bat that drains prayer!",
    alwaysDrops: [],
    dropTable: [{ itemId: "ember_tokens", qtyMin: 10, qtyMax: 30, chance: 1.0 }],
  },
  ember_slug: {
    id: "ember_slug", name: "Ember Slug", combatLevel: 45, hp: 45, attackSpeed: 4, maxHit: 7,
    attackLevel: 45, strengthLevel: 45, defenceLevel: 40, defBonus: 15,
    attackStyle: "MELEE", aggressive: true, aggroRange: 6, wanderRange: 3, respawnTicks: 9999,
    emoji: "🔥", examineText: "A tough molten volcanic creature.",
    alwaysDrops: [],
    dropTable: [{ itemId: "ember_tokens", qtyMin: 25, qtyMax: 60, chance: 1.0 }],
  },
  ember_ranger: {
    id: "ember_ranger", name: "Obsidian Ranger", combatLevel: 60, hp: 70, attackSpeed: 4, maxHit: 9,
    attackLevel: 55, strengthLevel: 58, defenceLevel: 48, defBonus: 30,
    attackStyle: "RANGED", aggressive: true, aggroRange: 7, wanderRange: 3, respawnTicks: 9999,
    emoji: "🏹", examineText: "Throws devastating razor-sharp obsidian rings!",
    alwaysDrops: [],
    dropTable: [{ itemId: "ember_tokens", qtyMin: 60, qtyMax: 150, chance: 1.0 }],
  },
  molten_healer: {
    id: "molten_healer", name: "Molten Healer", combatLevel: 90, hp: 130, attackSpeed: 4, maxHit: 14,
    attackLevel: 78, strengthLevel: 84, defenceLevel: 70, defBonus: 40,
    attackStyle: "MELEE", aggressive: true, aggroRange: 7, wanderRange: 2, respawnTicks: 9999,
    emoji: "👹", examineText: "A massive hulking brute that regenerates health in combat.",
    alwaysDrops: [],
    dropTable: [{ itemId: "ember_tokens", qtyMin: 150, qtyMax: 350, chance: 1.0 }],
  },
  boss_tztok_jad: {
    id: "boss_tztok_jad", name: "Cinderlord Vharos", combatLevel: 150, hp: 320, attackSpeed: 6, maxHit: 24,
    attackLevel: 130, strengthLevel: 135, defenceLevel: 110, defBonus: 80, rangedDefBonus: 80, magicDefBonus: 80,
    attackStyle: "MAGIC", aggressive: true, aggroRange: 8, wanderRange: 2, respawnTicks: 9999,
    emoji: "🌋", examineText: "The legendary master of the Emberkin Ember Caves. Slay him for the Ember Cape!", isBoss: true, bossTitle: "Master of the Ember Caves",
    // The table below is the single source: listing the same ids in
    // alwaysDrops dropped the cape and the tokens twice.
    alwaysDrops: [],
    dropTable: [
      { itemId: "ember_tokens", qtyMin: 8000, qtyMax: 16000, chance: 1.0 },
      { itemId: "ember_cape", qtyMin: 1, qtyMax: 1, chance: 1.0 },
      { itemId: "pet_tztok_jad", qtyMin: 1, qtyMax: 1, chance: 0.2, isRare: true },
      { itemId: "emberkin_maul", qtyMin: 1, qtyMax: 1, chance: 0.5, isRare: true },
      { itemId: "obsidian_shield", qtyMin: 1, qtyMax: 1, chance: 0.5, isRare: true },
    ],
  },
  // Wave 10 of the Ember Caves spawns "boss_magmaw", but it had no stat
  // block at all: createWaveEntity fell back to 50 HP, so the "titan" died
  // in one hit. It sits one step above Embermaw, as the arena finale should.
  boss_magmaw: {
    id: "boss_magmaw", name: "Magmaw the Titan", combatLevel: 100, hp: 220, attackSpeed: 5, maxHit: 18,
    attackLevel: 95, strengthLevel: 100, defenceLevel: 80, defBonus: 45, rangedDefBonus: 40, magicDefBonus: 35,
    attackStyle: "MELEE", aggressive: true, aggroRange: 8, wanderRange: 1, respawnTicks: 9999,
    emoji: "🌋", examineText: "The titan that rises from the last cinder of the Ember Caves.", isBoss: true, bossTitle: "Titan of the Ember Caves",
    alwaysDrops: [],
    dropTable: [
      { itemId: "ember_tokens", qtyMin: 4000, qtyMax: 8000, chance: 1.0 },
      { itemId: "emberkin_maul", qtyMin: 1, qtyMax: 1, chance: 0.2, isRare: true },
    ],
  },
  // === Chambers of the Deep Raid Bosses ===
  boss_tekton: {
    id: "boss_tekton", name: "Ferron the Obsidian Smith", combatLevel: 650, hp: 450, attackSpeed: 4, maxHit: 38,
    attackLevel: 320, strengthLevel: 350, defenceLevel: 280, defBonus: 90, rangedDefBonus: 70, magicDefBonus: 60,
    attackStyle: "MELEE", aggressive: true, aggroRange: 8, wanderRange: 3, respawnTicks: 9999,
    emoji: "🔨", examineText: "A giant obsidian titan hammering burning anvil meteors!", isBoss: true, bossTitle: "Obsidian Smith",
    alwaysDrops: ["coins"],
    dropTable: [
      { itemId: "coins", qtyMin: 25000, qtyMax: 60000, chance: 1.0 },
      { itemId: "dexterous_prayer_scroll", qtyMin: 1, qtyMax: 1, chance: 0.15, isRare: true },
      { itemId: "stamina_potion", qtyMin: 2, qtyMax: 4, chance: 0.8 },
    ],
  },
  boss_mutadile: {
    id: "boss_mutadile", name: "Mossasaur & Tree of Life", combatLevel: 580, hp: 400, attackSpeed: 4, maxHit: 32,
    attackLevel: 280, strengthLevel: 300, defenceLevel: 240, defBonus: 65, rangedDefBonus: 60, magicDefBonus: 50,
    attackStyle: "RANGED", aggressive: true, aggroRange: 8, wanderRange: 3, respawnTicks: 9999,
    emoji: "🐊", examineText: "A ferocious mutated beast that feeds from the sacred Tree of Life.", isBoss: true, bossTitle: "Tree Guardian",
    alwaysDrops: ["coins"],
    dropTable: [
      { itemId: "coins", qtyMin: 20000, qtyMax: 50000, chance: 1.0 },
      { itemId: "arcane_prayer_scroll", qtyMin: 1, qtyMax: 1, chance: 0.15, isRare: true },
      { itemId: "saradomin_brew_4", qtyMin: 3, qtyMax: 6, chance: 0.8 },
    ],
  },
  boss_olm: {
    id: "boss_olm", name: "The Great Ulm", combatLevel: 1043, hp: 800, attackSpeed: 4, maxHit: 55,
    attackLevel: 550, strengthLevel: 600, defenceLevel: 420, defBonus: 100, rangedDefBonus: 95, magicDefBonus: 90,
    attackStyle: "MAGIC", aggressive: true, aggroRange: 10, wanderRange: 1, respawnTicks: 9999,
    emoji: "🐉", examineText: "The ancient subterranean dragon wurm of the Chambers of the Deep!", isBoss: true, bossTitle: "The Great Ulm",
    alwaysDrops: ["coins"],
    dropTable: [
      { itemId: "twisted_bow", qtyMin: 1, qtyMax: 1, chance: 0.08, isRare: true },
      { itemId: "elder_maul", qtyMin: 1, qtyMax: 1, chance: 0.12, isRare: true },
      { itemId: "ancestral_robe_top", qtyMin: 1, qtyMax: 1, chance: 0.1, isRare: true },
      { itemId: "ancestral_robe_bottom", qtyMin: 1, qtyMax: 1, chance: 0.1, isRare: true },
      { itemId: "ancestral_hat", qtyMin: 1, qtyMax: 1, chance: 0.12, isRare: true },
      { itemId: "pet_olmlet", qtyMin: 1, qtyMax: 1, chance: 0.15, isRare: true },
      { itemId: "clue_scroll_master", qtyMin: 1, qtyMax: 1, chance: 0.6, isRare: true },
      { itemId: "coins", qtyMin: 150000, qtyMax: 500000, chance: 1.0 },
    ],
  },
  // === Emberwilds World Bosses ===
  boss_chaos_elemental: {
    id: "boss_chaos_elemental", name: "Rift Wraith", combatLevel: 305, hp: 250, attackSpeed: 5, maxHit: 28,
    attackLevel: 270, strengthLevel: 250, defenceLevel: 220, defBonus: 50, rangedDefBonus: 50, magicDefBonus: 50,
    attackStyle: "MAGIC", aggressive: true, aggroRange: 7, wanderRange: 4, respawnTicks: 60,
    emoji: "🌌", examineText: "A floating cloud of pure, unbridled chaotic magic in the Deep Emberwilds!", isBoss: true, bossTitle: "Lord of Chaos",
    alwaysDrops: ["bounty_tokens"],
    dropTable: [
      { itemId: "pet_chaos_elemental", qtyMin: 1, qtyMax: 1, chance: 0.1, isRare: true },
      { itemId: "dragon_pickaxe", qtyMin: 1, qtyMax: 1, chance: 0.25, isRare: true },
      { itemId: "wilderness_loot_key", qtyMin: 1, qtyMax: 1, chance: 0.75 },
      { itemId: "clue_scroll_hard", qtyMin: 1, qtyMax: 1, chance: 0.4 },
      { itemId: "bounty_tokens", qtyMin: 200, qtyMax: 600, chance: 1.0 },
    ],
  },
  boss_venenatis: {
    id: "boss_venenatis", name: "Venomara the Spider Queen", combatLevel: 464, hp: 350, attackSpeed: 4, maxHit: 50,
    attackLevel: 350, strengthLevel: 380, defenceLevel: 260, defBonus: 70, rangedDefBonus: 60, magicDefBonus: 40,
    attackStyle: "MAGIC", aggressive: true, aggroRange: 7, wanderRange: 3, respawnTicks: 70,
    emoji: "🕷️", examineText: "A giant venomous arachnid residing in the web-covered Emberwilds ruins.", isBoss: true, bossTitle: "Spider Queen",
    alwaysDrops: ["bounty_tokens"],
    dropTable: [
      { itemId: "ring_of_the_gods", qtyMin: 1, qtyMax: 1, chance: 0.2, isRare: true },
      { itemId: "pet_venenatis", qtyMin: 1, qtyMax: 1, chance: 0.1, isRare: true },
      { itemId: "dragon_pickaxe", qtyMin: 1, qtyMax: 1, chance: 0.25, isRare: true },
      { itemId: "wilderness_loot_key", qtyMin: 1, qtyMax: 1, chance: 0.8 },
      { itemId: "bounty_tokens", qtyMin: 300, qtyMax: 800, chance: 1.0 },
    ],
  },
  boss_callisto: {
    id: "boss_callisto", name: "Ursalor the Elder Bear", combatLevel: 470, hp: 380, attackSpeed: 4, maxHit: 55,
    attackLevel: 360, strengthLevel: 400, defenceLevel: 300, defBonus: 85, rangedDefBonus: 80, magicDefBonus: 35,
    attackStyle: "MELEE", aggressive: true, aggroRange: 7, wanderRange: 3, respawnTicks: 70,
    emoji: "🐻", examineText: "A monstrous rampaging bear with seismic ground slams!", isBoss: true, bossTitle: "The Great Bear",
    alwaysDrops: ["bounty_tokens"],
    dropTable: [
      { itemId: "dragon_pickaxe", qtyMin: 1, qtyMax: 1, chance: 0.25, isRare: true },
      { itemId: "pet_callisto", qtyMin: 1, qtyMax: 1, chance: 0.1, isRare: true },
      { itemId: "wilderness_loot_key", qtyMin: 1, qtyMax: 1, chance: 0.8 },
      { itemId: "clue_scroll_hard", qtyMin: 1, qtyMax: 1, chance: 0.5 },
      { itemId: "bounty_tokens", qtyMin: 350, qtyMax: 900, chance: 1.0 },
    ],
  },
};

// === Zone aliases ===
// data/zones.ts spawns enemies under their Eldmere ids, while the stat blocks
// above still carry the original keys. Without these aliases the spawn falls
// back to 1 HP, no drops and no quest credit. One stat block per enemy: the
// alias copies the base block and only changes the id.
const COMBAT_ALIASES: Record<string, string> = {
  boss_embermaw: "boss_elvarg",
  boss_chaos_wisp: "boss_chaos_elemental",
  boss_venomara: "boss_venenatis",
  boss_ursalor: "boss_callisto",
  boss_ulm: "boss_olm",
  boss_verza: "boss_tztok_jad",
  bloodfiend: "bloodveld",
};

for (const [alias, base] of Object.entries(COMBAT_ALIASES)) {
  if (COMBAT_NPCS[alias] || !COMBAT_NPCS[base]) continue;
  COMBAT_NPCS[alias] = { ...COMBAT_NPCS[base], id: alias };
}

// Shattered Gods Dungeon bosses had no stat block at all.
COMBAT_NPCS.boss_graardor = {
  id: "boss_graardor", name: "General Graalor", combatLevel: 624, hp: 600, attackSpeed: 4, maxHit: 42,
  attackLevel: 340, strengthLevel: 380, defenceLevel: 300, defBonus: 95, rangedDefBonus: 80, magicDefBonus: 60,
  attackStyle: "MELEE", aggressive: true, aggroRange: 8, wanderRange: 2, respawnTicks: 9999,
  emoji: "🛡️", examineText: "Warbringer High Warlord of the frozen battleground.", isBoss: true, bossTitle: "Warbringer High Warlord",
  alwaysDrops: ["big_bones", "coins"],
  dropTable: [
    { itemId: "coins", qtyMin: 30000, qtyMax: 70000, chance: 1.0 },
    { itemId: "dragon_scimitar", qtyMin: 1, qtyMax: 1, chance: 0.2, isRare: true },
    { itemId: "dragon_platebody", qtyMin: 1, qtyMax: 1, chance: 0.15, isRare: true },
    { itemId: "prayer_potion_4", qtyMin: 2, qtyMax: 4, chance: 0.7 },
  ],
};

COMBAT_NPCS.boss_zilyana = {
  id: "boss_zilyana", name: "Commander Zilvara", combatLevel: 596, hp: 550, attackSpeed: 4, maxHit: 38,
  attackLevel: 320, strengthLevel: 330, defenceLevel: 310, defBonus: 85, rangedDefBonus: 90, magicDefBonus: 85,
  attackStyle: "MAGIC", aggressive: true, aggroRange: 8, wanderRange: 2, respawnTicks: 9999,
  emoji: "⚔️", examineText: "Dawnlight High Commander of the frozen battleground.", isBoss: true, bossTitle: "Dawnlight High Commander",
  alwaysDrops: ["big_bones", "coins"],
  dropTable: [
    { itemId: "coins", qtyMin: 30000, qtyMax: 70000, chance: 1.0 },
    { itemId: "dragon_scimitar", qtyMin: 1, qtyMax: 1, chance: 0.2, isRare: true },
    { itemId: "dragon_platelegs", qtyMin: 1, qtyMax: 1, chance: 0.15, isRare: true },
    { itemId: "prayer_potion_4", qtyMin: 2, qtyMax: 4, chance: 0.7 },
  ],
};

export const HERBLORE_RECIPES = [
  {
    // Starter brew (wave3 audit): the lowest recipe used to need Herblore
    // 32, so the skill could never be trained from level 1. Sweetroot and
    // vials are sold by the Tool Leprechaun; the output is a money sink.
    id: "brew_plant_cure",
    name: "Plant Cure",
    herbId: "sweetroot_root",
    secondaryId: "vial_of_water",
    resultId: "plant_cure",
    levelReq: 1,
    xp: 25.0,
    desc: "Brew Sweetroot in a vial of water into Plant Cure for diseased crops.",
  },
  {
    id: "clean_ranarr",
    name: "Clean Mistleaf",
    herbId: "grimy_ranarr",
    secondaryId: "",
    resultId: "clean_ranarr",
    levelReq: 32,
    xp: 7.5,
    desc: "Cleans a grimy Mistleaf for potion making.",
  },
  {
    id: "clean_toadflax",
    name: "Clean Fenlily",
    herbId: "grimy_toadflax",
    secondaryId: "",
    resultId: "clean_toadflax",
    levelReq: 38,
    xp: 8.0,
    desc: "Cleans a grimy Fenlily.",
  },
  {
    id: "clean_torstol",
    name: "Clean Emberroot",
    herbId: "grimy_torstol",
    secondaryId: "",
    resultId: "clean_torstol",
    levelReq: 85,
    xp: 15.0,
    desc: "Cleans the legendary Emberroot herb.",
  },
  {
    id: "brew_prayer_pot",
    name: "Prayer Potion (4)",
    herbId: "clean_ranarr",
    secondaryId: "vial_of_water",
    resultId: "prayer_potion_4",
    levelReq: 38,
    xp: 87.5,
    desc: "Mix Clean Mistleaf with Vial of Water to brew Prayer Potion.",
  },
  {
    id: "brew_super_attack",
    name: "Super Attack (4)",
    herbId: "clean_toadflax",
    secondaryId: "eye_of_newt",
    resultId: "super_attack_potion",
    levelReq: 45,
    xp: 100.0,
    desc: "Mix Clean Fenlily with Eye of Newt to brew Super Attack.",
  },
  {
    id: "brew_super_strength",
    name: "Super Strength (4)",
    herbId: "clean_ranarr",
    secondaryId: "limpwurt_root",
    resultId: "super_strength_potion",
    levelReq: 55,
    xp: 125.0,
    desc: "Mix Clean Mistleaf with Limpwurt Root to brew Super Strength.",
  },
  {
    id: "brew_saradomin_brew",
    name: "Lantern Draught (4)",
    herbId: "clean_toadflax",
    secondaryId: "crushed_nest",
    resultId: "saradomin_brew_4",
    levelReq: 81,
    xp: 180.0,
    desc: "Mix Clean Fenlily with Crushed Bird Nest to brew Lantern Draught.",
  },
  {
    id: "brew_super_combat",
    name: "Super Combat Potion",
    herbId: "clean_torstol",
    secondaryId: "super_attack_potion",
    resultId: "super_combat_potion",
    levelReq: 90,
    xp: 250.0,
    desc: "Combine Clean Emberroot with Super Potions to brew Super Combat.",
  },
];

export const SLAYER_BOUNTY_OPTIONS = [
  { monsterType: "goblin", monsterName: "Goblins", minCount: 5, maxCount: 15, minLevel: 1, xpPerKill: 25, points: 5 },
  { monsterType: "skeleton", monsterName: "Skeletons", minCount: 4, maxCount: 10, minLevel: 10, xpPerKill: 65, points: 10 },
  { monsterType: "cave_bat", monsterName: "Cave Bats", minCount: 5, maxCount: 12, minLevel: 1, xpPerKill: 35, points: 5 },
  // The monster ids must be the ids that really spawn in a zone (or in the
  // Ember Caves waves). Older names here were stat-block aliases, so those
  // tasks could never make progress.
  { monsterType: "bloodfiend", monsterName: "Crypt Sump-Leeches", minCount: 4, maxCount: 8, minLevel: 40, xpPerKill: 150, points: 15 },
  { monsterType: "boss_grimjaw", monsterName: "Grimjaw the Warlord", minCount: 1, maxCount: 1, minLevel: 25, xpPerKill: 450, points: 25 },
  { monsterType: "boss_embermaw", monsterName: "Embermaw the Cinderwyrm", minCount: 1, maxCount: 1, minLevel: 50, xpPerKill: 850, points: 40 },
  { monsterType: "boss_magmaw", monsterName: "Magmaw the Titan (Ember Caves)", minCount: 1, maxCount: 1, minLevel: 70, xpPerKill: 2500, points: 100 },
];


export const RESOURCES: Record<string, ResourceNodeDefinition> = {
  tree: { id: "tree", skillName: "Woodcutting", requiredLevel: 1, xpAwarded: 25, rewardedItem: "logs", lowChance: 0.25, highChance: 0.9, baseIntervalTicks: 4, toolRequiredPrefix: "axe", depletionChance: 1.0, respawnTicks: 10, actionName: "Chop down" },
  oak_tree: { id: "oak_tree", skillName: "Woodcutting", requiredLevel: 15, xpAwarded: 37.5, rewardedItem: "oak_logs", lowChance: 0.15, highChance: 0.6, baseIntervalTicks: 4, toolRequiredPrefix: "axe", depletionChance: 0.12, respawnTicks: 25, actionName: "Chop down" },
  willow_tree: { id: "willow_tree", skillName: "Woodcutting", requiredLevel: 30, xpAwarded: 67.5, rewardedItem: "willow_logs", lowChance: 0.12, highChance: 0.5, baseIntervalTicks: 4, toolRequiredPrefix: "axe", depletionChance: 0.10, respawnTicks: 20, actionName: "Chop down" },
  copper_rock: { id: "copper_rock", skillName: "Mining", requiredLevel: 1, xpAwarded: 17.5, rewardedItem: "copper_ore", lowChance: 0.3, highChance: 0.85, baseIntervalTicks: 3, toolRequiredPrefix: "pickaxe", depletionChance: 1.0, respawnTicks: 4, actionName: "Mine" },
  tin_rock: { id: "tin_rock", skillName: "Mining", requiredLevel: 1, xpAwarded: 17.5, rewardedItem: "tin_ore", lowChance: 0.3, highChance: 0.85, baseIntervalTicks: 3, toolRequiredPrefix: "pickaxe", depletionChance: 1.0, respawnTicks: 4, actionName: "Mine" },
  iron_rock: { id: "iron_rock", skillName: "Mining", requiredLevel: 15, xpAwarded: 35, rewardedItem: "iron_ore", lowChance: 0.2, highChance: 0.6, baseIntervalTicks: 3, toolRequiredPrefix: "pickaxe", depletionChance: 1.0, respawnTicks: 6, actionName: "Mine" },
  // Yew/coal nodes exist on the Brindle map (examine: 60 Woodcutting /
  // 30 Mining) but had no resource config, so they were dead scenery and
  // yew logs / coal (steel bars, yew bows) were unobtainable by gathering.
  yew_tree: { id: "yew_tree", skillName: "Woodcutting", requiredLevel: 60, xpAwarded: 175, rewardedItem: "yew_logs", lowChance: 0.08, highChance: 0.35, baseIntervalTicks: 4, toolRequiredPrefix: "axe", depletionChance: 0.08, respawnTicks: 30, actionName: "Chop down" },
  coal_rock: { id: "coal_rock", skillName: "Mining", requiredLevel: 30, xpAwarded: 50, rewardedItem: "coal_ore", lowChance: 0.2, highChance: 0.6, baseIntervalTicks: 3, toolRequiredPrefix: "pickaxe", depletionChance: 1.0, respawnTicks: 6, actionName: "Mine" },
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

// === Construction Blueprints & Furniture Recipes ===
export interface FurnitureRecipe {
  id: string;
  name: string;
  roomType: string;
  slotName: string;
  levelReq: number;
  xp: number;
  emoji: string;
  materials: { itemId: string; qty: number }[];
  bonusDescription: string;
}

export const FURNITURE_RECIPES: FurnitureRecipe[] = [
  { id: "wooden_chair", name: "Crude Wooden Chair", roomType: "PARLOUR", slotName: "chair", levelReq: 1, xp: 29, emoji: "🪑", materials: [{ itemId: "plank_wood", qty: 3 }, { itemId: "steel_nails", qty: 3 }], bonusDescription: "Cozy basic chair for visitors." },
  { id: "oak_armchair", name: "Oak Armchair", roomType: "PARLOUR", slotName: "chair", levelReq: 25, xp: 90, emoji: "🪑", materials: [{ itemId: "plank_oak", qty: 3 }, { itemId: "steel_nails", qty: 3 }], bonusDescription: "Comfortable polished oak armchair." },
  { id: "teak_dining_table", name: "Teak Dining Table", roomType: "PARLOUR", slotName: "table", levelReq: 38, xp: 180, emoji: "🪵", materials: [{ itemId: "plank_teak", qty: 4 }], bonusDescription: "Banquet dining table for housing parties." },
  { id: "oak_altar", name: "Oak Altar", roomType: "CHAPEL", slotName: "altar", levelReq: 45, xp: 195, emoji: "✝️", materials: [{ itemId: "plank_oak", qty: 4 }, { itemId: "bolt_of_cloth", qty: 2 }], bonusDescription: "Provides +150% Prayer XP when offering bones!" },
  { id: "gilded_altar", name: "Gilded Altar", roomType: "CHAPEL", slotName: "altar", levelReq: 75, xp: 650, emoji: "✨", materials: [{ itemId: "plank_mahogany", qty: 4 }, { itemId: "gold_leaf", qty: 2 }], bonusDescription: "Provides massive +350% Prayer XP when offering bones!" },
  { id: "workbench", name: "Plank Workbench", roomType: "WORKSHOP", slotName: "workbench", levelReq: 15, xp: 75, emoji: "⚒️", materials: [{ itemId: "plank_wood", qty: 5 }, { itemId: "steel_nails", qty: 5 }], bonusDescription: "Allows crafting advanced materials in your house." },
  { id: "repair_stand", name: "Armour Repair Stand", roomType: "WORKSHOP", slotName: "repair", levelReq: 55, xp: 240, emoji: "🛡️", materials: [{ itemId: "plank_oak", qty: 4 }, { itemId: "steel_nails", qty: 5 }], bonusDescription: "Repairs damaged crypt armour at a 50% gold discount." },
  { id: "teleport_portal_brindle", name: "Mainland Teleport Portal", roomType: "PORTAL_CHAMBER", slotName: "portal_1", levelReq: 50, xp: 200, emoji: "🌀", materials: [{ itemId: "plank_teak", qty: 3 }, { itemId: "marble_block", qty: 1 }], bonusDescription: "Free unlimited instant teleport to Brindle Mainland!" },
  { id: "teleport_portal_volcano", name: "Volcano Teleport Portal", roomType: "PORTAL_CHAMBER", slotName: "portal_2", levelReq: 70, xp: 350, emoji: "🌋", materials: [{ itemId: "plank_mahogany", qty: 3 }, { itemId: "marble_block", qty: 1 }], bonusDescription: "Free instant teleport straight to the Cindervale Volcano!" },
  { id: "pet_bed_cushion", name: "Luxury Pet Cushion", roomType: "MENAGERIE", slotName: "pet_bed", levelReq: 37, xp: 140, emoji: "🛋️", materials: [{ itemId: "plank_oak", qty: 2 }, { itemId: "bolt_of_cloth", qty: 4 }], bonusDescription: "Houses and feeds your pet companions in comfort." },
  { id: "combat_dummy", name: "Undead Combat Dummy", roomType: "GARDEN", slotName: "dummy", levelReq: 53, xp: 220, emoji: "🎯", materials: [{ itemId: "plank_oak", qty: 3 }, { itemId: "bones", qty: 5 }], bonusDescription: "Practice weapon special attacks with infinite spec energy!" },
  { id: "wardrobe_carved", name: "Carved Mahogany Wardrobe", roomType: "PARLOUR", slotName: "wardrobe", levelReq: 30, xp: 120, emoji: "🚪", materials: [{ itemId: "plank_oak", qty: 3 }, { itemId: "bolt_of_cloth", qty: 2 }], bonusDescription: "Vanity dressing wardrobe to style hair and outfit dyes." },
  { id: "trophy_case_dragon", name: "Cinderwyrm Dragon Trophy", roomType: "PARLOUR", slotName: "trophy", levelReq: 40, xp: 210, emoji: "🐲", materials: [{ itemId: "plank_teak", qty: 3 }, { itemId: "gold_leaf", qty: 1 }], bonusDescription: "Displays a vanquished dragon head: +5% Attack Power and +2% Critical Strike." },
];

// === Treasure Trails Clue Steps Pool ===
export const CLUE_STEPS_DATABASE: Record<string, any[]> = {
  EASY: [
    { id: "easy_1", tier: "EASY", type: "RIDDLE", clueText: "Speak to the chef whose banquet was in peril.", targetZone: "brindle_mainland", targetEntityId: "brindle_cook", hint: "Check the kitchen in Brindle Village." },
    { id: "easy_2", tier: "EASY", type: "SEARCH", clueText: "Search the coop where feathers fly and fresh eggs are laid.", targetZone: "brindle_mainland", targetX: 26, targetY: 32, hint: "Look inside the chicken pen to the south-east." },
    { id: "easy_3", tier: "EASY", type: "COORDINATE", clueText: "Dig near the sparkling shore where trout leap in the river.", targetZone: "brindle_mainland", targetX: 32, targetY: 24, hint: "The river bank by the fly fishing spot, east of town." },
  ],
  MEDIUM: [
    { id: "med_1", tier: "MEDIUM", type: "RIDDLE", clueText: "Seek the priest who keeps the graves where Sella walks her watch.", targetZone: "brindle_mainland", targetEntityId: "brindle_priest", hint: "Father Joshua at the church." },
    { id: "med_2", tier: "MEDIUM", type: "ANAGRAM", clueText: "Anagram: 'NARVON' assigns bloody combat bounties across the realm.", targetZone: "brindle_mainland", targetEntityId: "npc_slayer_master", hint: "Vannor the Beastwarden, near the Oath Guildhall." },
    { id: "med_3", tier: "MEDIUM", type: "SEARCH", clueText: "Search deep in the Goblin Den where Grimjaw hoards his stolen treasures.", targetZone: "grimjaw_lair", targetX: 10, targetY: 10, hint: "The boss chamber of Grimjaw's Lair." },
  ],
  HARD: [
    { id: "hard_1", tier: "HARD", type: "SEARCH", clueText: "Delve into the ancient Graveyard Crypt and search the altar of bones.", targetZone: "skeleton_crypt", targetX: 13, targetY: 7, hint: "Near Skeleton Warlord Malakor." },
    { id: "hard_2", tier: "HARD", type: "COORDINATE", clueText: "Stand on the scorched floor of the Cindervale Dragon Crypt where Embermaw nests.", targetZone: "dragon_crypt", targetX: 12, targetY: 12, hint: "Cindervale Dragon Crypt, below the Cinderwyrm's perch." },
    { id: "hard_3", tier: "HARD", type: "RIDDLE", clueText: "Find the Emberkin smith who sells obsidian weaponry for Ember Tokens.", targetZone: "ember_caves", targetEntityId: "emberkin_master", hint: "Emberkin Wave Arena." },
  ],
  MASTER: [
    { id: "master_1", tier: "MASTER", type: "RIDDLE", clueText: "Descend into the Chambers of the Deep and face Ferron the Obsidian Smith.", targetZone: "chambers_of_the_deep", targetX: 13, targetY: 10, hint: "Raid Chamber 1, at the foot of the obsidian anvil." },
    { id: "master_2", tier: "MASTER", type: "SEARCH", clueText: "Search the deep web-covered ruins of the Emberwilds where Venomara lurks.", targetZone: "deep_emberwilds", targetX: 22, targetY: 12, hint: "Deep Emberwilds, north of the safe border, by the spider queen's nest." },
    { id: "master_3", tier: "MASTER", type: "COORDINATE", clueText: "Stand beside the cosmic vortex of the Chaos Wisp in the Deep Emberwilds.", targetZone: "deep_emberwilds", targetX: 14, targetY: 6, hint: "Deep Emberwilds, north of the safe border, beside the floating wisp." },
  ],
};

// === Rooftop Agility Obstacles (Brindle Course) ===
export const BRINDLE_AGILITY_OBSTACLES = [
  { id: "brindle_roof_1", name: "Rough Wall Climb", levelReq: 1, xpAward: 15, startX: 12, startY: 14, endX: 12, endY: 11, actionText: "Climb up the rough wall" },
  { id: "brindle_roof_2", name: "Tightrope Walk", levelReq: 1, xpAward: 20, startX: 12, startY: 11, endX: 16, endY: 11, actionText: "Walk across the narrow tightrope" },
  { id: "brindle_roof_3", name: "Rooftop Vault", levelReq: 1, xpAward: 25, startX: 16, startY: 11, endX: 16, endY: 14, actionText: "Vault over the roof gap" },
  { id: "brindle_roof_4", name: "Flagpole Slide", levelReq: 1, xpAward: 40, startX: 16, startY: 14, endX: 12, endY: 14, actionText: "Slide down flagpole to ground", lapFinish: true },
];

// === Pet Menagerie & Perks Registry ===
export const PETS_DATABASE: Record<string, { id: string; name: string; emoji: string; dialogue: string; trick: string; perkDescription: string }> = {
  pet_baby_dragon: { id: "pet_baby_dragon", name: "Baby Cinderwyrm", emoji: "🐲", dialogue: "*Tiny roar!* Rawr!", trick: "Breathes a cute puff of green smoke rings!", perkDescription: "+5% Firemaking & Cooking success." },
  pet_tztok_jad: { id: "pet_tztok_jad", name: "Cinderlord", emoji: "🌋", dialogue: "*Stomps feet angrily!* Tok-tok!", trick: "Drops a fiery meteor pebble with a heroic pose!", perkDescription: "+2 Max Hit in the Ember Caves minigame." },
  pet_skeleton: { id: "pet_skeleton", name: "Tiny Skeleton", emoji: "💀", dialogue: "*Rattles ribs merrily!* Clack clack!", trick: "Does an adorable moonwalk dance while rattling bones!", perkDescription: "+10% Prayer XP from burying bones." },
  pet_goblin: { id: "pet_goblin", name: "Mini Grimjaw", emoji: "👺", dialogue: "*Swings tiny club!* Goblins rule!", trick: "Does a joyful victory flip!", perkDescription: "+5% Coin drops from monsters." },
  pet_olmlet: { id: "pet_olmlet", name: "Ulmlet", emoji: "🐉", dialogue: "*Chirps with ancient draconic wisdom!*", trick: "Summons a mini crystal lightning storm!", perkDescription: "+10% Raid Points in Chambers of the Deep." },
  pet_chaos_elemental: { id: "pet_chaos_elemental", name: "Rift Wisp", emoji: "🌌", dialogue: "*Flashes with multicolored chaotic lights!*", trick: "Teleports playfully around in circles!", perkDescription: "+5% Magic accuracy in the Emberwilds." },
  pet_venenatis: { id: "pet_venenatis", name: "Venomara Spiderling", emoji: "🕷️", dialogue: "*Skitters happily!*", trick: "Spins a sparkling silk web hammock!", perkDescription: "+10% Poison resistance." },
  pet_callisto: { id: "pet_callisto", name: "Ursalor Cub", emoji: "🐻", dialogue: "*Playful bear growl!* Grrr!", trick: "Stands on hind legs and roars fiercely!", perkDescription: "+5% Melee defence against wild beasts." },
};

// === Combat Achievements Tasks ===
export const COMBAT_ACHIEVEMENTS = [
  { id: "ca_goblin", name: "Goblin Exterminator", tier: "EASY", desc: "Slay 10 Goblins in Brindle Village.", reqKc: 10, targetNpcId: "goblin", points: 1 },
  { id: "ca_grimjaw", name: "Grimjaw's Demise", tier: "EASY", desc: "Defeat Goblin Boss Grimjaw in his lair.", reqKc: 1, targetNpcId: "boss_grimjaw", points: 2 },
  { id: "ca_malakor", name: "Bone Crusher", tier: "MEDIUM", desc: "Defeat Skeleton Warlord Malakor.", reqKc: 1, targetNpcId: "boss_malakor", points: 3 },
  { id: "ca_jad_1", tier: "HARD", name: "Ember Cave Survivor", desc: "Conquer all 10 waves and slay Cinderlord Vharos in the Emberkin Arena.", reqKc: 1, targetNpcId: "boss_tztok_jad", points: 5 },
  { id: "ca_tekton", tier: "ELITE", name: "Hammer & Anvil", desc: "Slay Ferron the Obsidian Smith in the Chambers of the Deep.", reqKc: 1, targetNpcId: "boss_tekton", points: 6 },
  { id: "ca_olm", tier: "MASTER", name: "Wyrm Bane of the Deep", desc: "Defeat The Great Ulm in the Chambers of the Deep.", reqKc: 1, targetNpcId: "boss_olm", points: 10 },
  { id: "ca_elvarg", tier: "HARD", name: "Cindervale Fireproof", desc: "Slay Embermaw the Cinderwyrm.", reqKc: 1, targetNpcId: "boss_elvarg", points: 5 },
  { id: "ca_wildy_boss", tier: "ELITE", name: "Emberwilds Sovereign", desc: "Defeat the Rift Wraith in the Deep Emberwilds.", reqKc: 1, targetNpcId: "boss_chaos_elemental", points: 7 },
];

// === Collection Log Categories ===
export const COLLECTION_LOG_CATEGORIES = [
  {
    id: "raids_cox",
    name: "Chambers of the Deep",
    emoji: "🐉",
    items: ["twisted_bow", "elder_maul", "ancestral_robe_top", "ancestral_robe_bottom", "ancestral_hat", "pet_olmlet", "dexterous_prayer_scroll", "arcane_prayer_scroll"],
  },
  {
    id: "raids_tob",
    name: "Theatre of Thorns",
    emoji: "🩸",
    items: ["scythe_of_vitur", "sanguinesti_staff", "avernic_defender"],
  },
  {
    id: "bosses_barrows",
    name: "Sunken Crypts",
    emoji: "⚰️",
    items: ["dharoks_greataxe", "dharoks_helm", "dharoks_platebody", "dharoks_platelegs", "guthans_warspear"],
  },
  {
    id: "bosses_gwd",
    name: "Shattered Gods Dungeon",
    emoji: "⚔️",
    items: ["warbringer_godblade", "dawnlight_godblade", "armadyl_godsword", "bandos_chestplate", "bandos_tassets"],
  },
  {
    id: "bosses_wildy",
    name: "Emberwilds Bosses",
    emoji: "🌌",
    items: ["pet_chaos_elemental", "pet_venenatis", "pet_callisto", "dragon_pickaxe", "tyrannical_ring", "voidwaker_blade", "wilderness_loot_key", "bounty_tokens"],
  },
  {
    id: "minigame_fightcaves",
    name: "Emberkin Ember Caves",
    emoji: "🌋",
    items: ["ember_cape", "pet_tztok_jad", "emberkin_maul", "obsidian_shield", "ember_tokens"],
  },
  {
    id: "treasure_trails",
    name: "Treasure Trails",
    emoji: "📜",
    items: ["partyhat_set", "trimmed_rune_armor", "third_age_platebody", "gilded_scimitar", "god_book_saradomin"],
  },
  {
    id: "pets",
    name: "Pet Followers",
    emoji: "🐾",
    items: ["pet_baby_dragon", "pet_tztok_jad", "pet_skeleton", "pet_goblin", "pet_olmlet", "pet_chaos_elemental", "pet_venenatis", "pet_callisto"],
  },
];
// === Thieving Targets ===
export const THIEVING_TARGETS = [
  { id: "man", name: "Village Man", reqLevel: 1, xpAward: 8, failDamage: 1, emoji: "🧔", lootTable: [{ itemId: "coins", qtyMin: 3, qtyMax: 12, chance: 1.0 }] },
  { id: "farmer", name: "Master Farmer", reqLevel: 38, xpAward: 43, failDamage: 3, emoji: "👨‍🌾", lootTable: [{ itemId: "ranarr_seed", qtyMin: 1, qtyMax: 1, chance: 0.15 }, { itemId: "watermelon_seed", qtyMin: 1, qtyMax: 3, chance: 0.4 }] },
  { id: "knight", name: "Lantern Knight", reqLevel: 55, xpAward: 84, failDamage: 4, emoji: "🛡️", lootTable: [{ itemId: "coins", qtyMin: 50, qtyMax: 150, chance: 1.0 }] },
  { id: "gem_stall", name: "Market Gem Stall", reqLevel: 75, xpAward: 160, failDamage: 5, emoji: "💎", lootTable: [{ itemId: "stolen_gem", qtyMin: 1, qtyMax: 2, chance: 1.0 }, { itemId: "dragonstone", qtyMin: 1, qtyMax: 1, chance: 0.1 }] },
];

// === Production Recipes ===
// Starter ladder (wave3 audit): Crafting's only recipe needed level 63 and
// Fletching's only recipes needed 60, with no other XP source, so both
// skills were dead from level 1. Inputs are repeatable (cow hides, farmed
// flax, chopped logs, shop feathers); outputs already exist in items.ts.
export const CRAFTING_RECIPES = [
  { id: "craft_tan_hide", name: "Tan Cowhide", skillName: "Crafting" as const, reqLevel: 1, xp: 25, emoji: "📜", inputs: [{ itemId: "cowhide", qty: 1 }], outputItemId: "leather", outputQty: 1 },
  { id: "craft_leather_gloves", name: "Leather Gloves", skillName: "Crafting" as const, reqLevel: 5, xp: 35, emoji: "🧤", inputs: [{ itemId: "leather", qty: 1 }], outputItemId: "leather_gloves", outputQty: 1 },
  { id: "craft_hearth_vessel", name: "Hearth Vessel", skillName: "Crafting" as const, reqLevel: 1, xp: 20, emoji: "🏺", inputs: [{ itemId: "oak_logs", qty: 2 }], outputItemId: "hearth_vessel", outputQty: 1 },
  { id: "craft_spin_flax", name: "Spin Flax into Bowstring", skillName: "Crafting" as const, reqLevel: 10, xp: 30, emoji: "🧵", inputs: [{ itemId: "flax", qty: 1 }], outputItemId: "bow_string", outputQty: 1 },
  { id: "craft_leather_body", name: "Leather Body", skillName: "Crafting" as const, reqLevel: 14, xp: 70, emoji: "🥋", inputs: [{ itemId: "leather", qty: 2 }], outputItemId: "leather_body", outputQty: 1 },
  { id: "craft_green_body", name: "Green D'hide Body", skillName: "Crafting" as const, reqLevel: 63, xp: 186, emoji: "🥋", inputs: [{ itemId: "green_dragonhide", qty: 3 }], outputItemId: "green_dhide_body", outputQty: 1 },
];

// === Battle Honours (combat achievements) ===
// targetNpcId must match a key in COMBAT_NPCS and an entityType in zones.ts;
// the playthrough test checks both so a rename cannot empty this panel.
export const BATTLE_HONOURS: CombatAchievementTask[] = [
  { id: "bh_rats", name: "Cellar Pest", tier: "EASY", desc: "Defeat 5 Giant rats.", targetNpcId: "giant_rat", reqKc: 5, points: 1 },
  { id: "bh_goblins", name: "Goblin Cull", tier: "EASY", desc: "Defeat 10 Goblins.", targetNpcId: "goblin", reqKc: 10, points: 1 },
  { id: "bh_skeletons", name: "Bone Breaker", tier: "MEDIUM", desc: "Defeat 25 Restless Skeletons.", targetNpcId: "skeleton", reqKc: 25, points: 2 },
  { id: "bh_grimjaw", name: "Warlord's End", tier: "MEDIUM", desc: "Defeat Grimjaw, the Goblin Warlord.", targetNpcId: "boss_grimjaw", reqKc: 1, points: 2 },
  { id: "bh_malakor", name: "Crypt Cleanser", tier: "HARD", desc: "Defeat Malakor, the Skeletal Warlord.", targetNpcId: "boss_malakor", reqKc: 1, points: 3 },
  { id: "bh_embermaw", name: "Wyrm Slayer", tier: "HARD", desc: "Defeat Embermaw in the Cindervale Dragon Crypt.", targetNpcId: "boss_embermaw", reqKc: 1, points: 3 },
  { id: "bh_tekton", name: "Smith of the Deep", tier: "ELITE", desc: "Defeat Ferron the Obsidian Smith.", targetNpcId: "boss_tekton", reqKc: 1, points: 5 },
  { id: "bh_shattered", name: "Shattered Gods", tier: "MASTER", desc: "Defeat General Graalor and Commander Zilvara.", targetNpcId: "boss_graardor", reqKc: 1, points: 8 },
];

// === Treasure Album ===
// Item ids must exist in data/items.ts; the playthrough test checks every id.
export const TREASURE_ALBUM_CATEGORIES: TreasureAlbumCategory[] = [
  {
    id: "raids_deep",
    name: "Chambers of the Deep",
    emoji: "🐉",
    items: ["twisted_bow", "elder_maul", "ancestral_robe_top", "ancestral_robe_bottom", "ancestral_hat", "dexterous_prayer_scroll", "arcane_prayer_scroll"],
  },
  {
    id: "bosses_eldmere",
    name: "Eldmere Bosses",
    emoji: "⚔️",
    items: ["dragon_scimitar", "dragon_platelegs", "dragon_platebody", "granite_maul", "draconic_visage", "fire_cape", "obsidian_shield"],
  },
  {
    id: "emberwilds",
    name: "Deep Emberwilds",
    emoji: "🌋",
    items: ["bounty_tokens", "wilderness_loot_key", "dragon_pickaxe", "ring_of_the_gods", "ember_cape", "combat_hilt"],
  },
];

export const RIDDLE_STEPS_DATABASE = CLUE_STEPS_DATABASE;
export const FLETCHING_RECIPES = [
  { id: "fletch_arrow_shafts", name: "Arrow Shafts (15)", skillName: "Fletching" as const, reqLevel: 1, xp: 15, emoji: "🥢", inputs: [{ itemId: "logs", qty: 1 }], outputItemId: "arrow_shaft", outputQty: 15 },
  { id: "fletch_bronze_arrows", name: "Bronze Arrows (10)", skillName: "Fletching" as const, reqLevel: 5, xp: 25, emoji: "🎯", inputs: [{ itemId: "arrow_shaft", qty: 10 }, { itemId: "feathers", qty: 10 }], outputItemId: "bronze_arrow", outputQty: 10 },
  { id: "fletch_oak_shafts", name: "Arrow Shafts from Oak (30)", skillName: "Fletching" as const, reqLevel: 15, xp: 35, emoji: "🥢", inputs: [{ itemId: "oak_logs", qty: 1 }], outputItemId: "arrow_shaft", outputQty: 30 },
  { id: "fletch_iron_arrows", name: "Iron Arrows (10)", skillName: "Fletching" as const, reqLevel: 25, xp: 45, emoji: "🎯", inputs: [{ itemId: "arrow_shaft", qty: 10 }, { itemId: "feathers", qty: 10 }, { itemId: "iron_bar", qty: 1 }], outputItemId: "iron_arrow", outputQty: 10 },
  { id: "fletch_willow_shafts", name: "Arrow Shafts from Willow (45)", skillName: "Fletching" as const, reqLevel: 30, xp: 55, emoji: "🥢", inputs: [{ itemId: "willow_logs", qty: 1 }], outputItemId: "arrow_shaft", outputQty: 45 },
  { id: "fletch_yew_shortbow", name: "Yew Shortbow", skillName: "Fletching" as const, reqLevel: 60, xp: 75, emoji: "🏹", inputs: [{ itemId: "unstrung_yew_bow", qty: 1 }, { itemId: "bow_string", qty: 1 }], outputItemId: "yew_shortbow", outputQty: 1 },
];
export const HERBALISM_RECIPES = HERBLORE_RECIPES;






// ---- Slice 1 (PLAN.md): band 1–10 Brindle outskirts, Forge T1–T2, offerings ----

// Brindle band 1–10 families and the summonable Hearth Wisp mini-boss.
// The wisp is NOT in the Boss Codex: it is a mini-boss called with an offering.
COMBAT_NPCS.bramble_hare = {
  id: "bramble_hare", name: "Bramble Hare", combatLevel: 3, hp: 6, attackSpeed: 4, maxHit: 1,
  attackLevel: 2, strengthLevel: 2, defenceLevel: 1, defBonus: 0, rangedDefBonus: -2,
  aggressive: false, aggroRange: 0, wanderRange: 3, respawnTicks: 20,
  emoji: "🐇", examineText: "A quick hare that nests in the bramble.",
  alwaysDrops: ["raw_beef"],
  dropTable: [{ itemId: "bones", qtyMin: 1, qtyMax: 1, chance: 0.5 }, { itemId: "feathers", qtyMin: 1, qtyMax: 3, chance: 0.4 }],
};
COMBAT_NPCS.lantern_moth = {
  id: "lantern_moth", name: "Lantern Moth", combatLevel: 5, hp: 8, attackSpeed: 3, maxHit: 2,
  attackLevel: 4, strengthLevel: 4, defenceLevel: 3, defBonus: 0, magicDefBonus: -4,
  aggressive: false, aggroRange: 0, wanderRange: 3, respawnTicks: 25,
  emoji: "🦋", examineText: "A pale moth whose wings hold a little lantern light.",
  alwaysDrops: ["lantern_moth_wing"],
  dropTable: [{ itemId: "coins", qtyMin: 2, qtyMax: 8, chance: 0.6 }],
};
COMBAT_NPCS.elite_brambleback = {
  id: "elite_brambleback", name: "Old Brambleback", combatLevel: 9, hp: 45, attackSpeed: 5, maxHit: 4,
  attackLevel: 9, strengthLevel: 9, defenceLevel: 8, defBonus: 12, rangedDefBonus: 6, magicDefBonus: 0,
  aggressive: false, aggroRange: 0, wanderRange: 2, respawnTicks: 120,
  emoji: "🐗", examineText: "The old boar of the bramble. It winds up before it charges.",
  alwaysDrops: ["brambleback_tusk", "raw_beef"],
  dropTable: [{ itemId: "bones", qtyMin: 1, qtyMax: 1, chance: 0.75 }, { itemId: "bronze_bar", qtyMin: 1, qtyMax: 1, chance: 0.5 }, { itemId: "iron_bar", qtyMin: 1, qtyMax: 1, chance: 0.25 }],
};
COMBAT_NPCS.boss_hearth_wisp = {
  id: "boss_hearth_wisp", name: "Hearth Wisp", combatLevel: 8, hp: 60, attackSpeed: 4, maxHit: 4,
  attackLevel: 8, strengthLevel: 8, defenceLevel: 7, defBonus: 6, rangedDefBonus: 4, magicDefBonus: -6,
  aggressive: true, aggroRange: 6, wanderRange: 0, respawnTicks: 0,
  emoji: "🔥", examineText: "A summoned mini-boss of warm flame. Called by a Hearth Wisp Offering.",
  alwaysDrops: ["hearth_wisp_trophy"],
  dropTable: [],
};

/** Anvil recipes (T1 Bronze and T2 Iron). Smithing skill, bars from the furnace. */
export const SMITHING_RECIPES = [
  { id: "smith_bronze_sword", name: "Bronze sword", skillName: "Smithing" as const, reqLevel: 5, xp: 25, emoji: "🗡️", inputs: [{ itemId: "bronze_bar", qty: 2 }], outputItemId: "bronze_sword", outputQty: 1 },
  { id: "smith_bronze_pickaxe", name: "Bronze pickaxe", skillName: "Smithing" as const, reqLevel: 8, xp: 30, emoji: "⛏️", inputs: [{ itemId: "bronze_bar", qty: 2 }, { itemId: "oak_logs", qty: 1 }], outputItemId: "bronze_pickaxe", outputQty: 1 },
  { id: "smith_bronze_axe", name: "Bronze axe", skillName: "Smithing" as const, reqLevel: 8, xp: 30, emoji: "🪓", inputs: [{ itemId: "bronze_bar", qty: 2 }, { itemId: "oak_logs", qty: 1 }], outputItemId: "bronze_axe", outputQty: 1 },
  { id: "smith_bronze_platebody", name: "Bronze platebody", skillName: "Smithing" as const, reqLevel: 10, xp: 40, emoji: "🛡️", inputs: [{ itemId: "bronze_bar", qty: 3 }], outputItemId: "bronze_platebody", outputQty: 1 },
  { id: "smith_bronze_platelegs", name: "Bronze platelegs", skillName: "Smithing" as const, reqLevel: 10, xp: 35, emoji: "👖", inputs: [{ itemId: "bronze_bar", qty: 2 }], outputItemId: "bronze_platelegs", outputQty: 1 },
  { id: "smith_iron_scimitar", name: "Iron scimitar", skillName: "Smithing" as const, reqLevel: 15, xp: 50, emoji: "⚔️", inputs: [{ itemId: "iron_bar", qty: 2 }], outputItemId: "iron_scimitar", outputQty: 1 },
  { id: "smith_iron_pickaxe", name: "Iron pickaxe", skillName: "Smithing" as const, reqLevel: 17, xp: 55, emoji: "⛏️", inputs: [{ itemId: "iron_bar", qty: 2 }, { itemId: "oak_logs", qty: 1 }], outputItemId: "iron_pickaxe", outputQty: 1 },
  { id: "smith_iron_axe", name: "Iron axe", skillName: "Smithing" as const, reqLevel: 17, xp: 55, emoji: "🪓", inputs: [{ itemId: "iron_bar", qty: 2 }, { itemId: "oak_logs", qty: 1 }], outputItemId: "iron_axe", outputQty: 1 },
];

/** Offering recipes (Hearth): a cooked meal + a gathered trophy + a crafted vessel. */
export const OFFERING_RECIPES = [
  {
    id: "offer_hearth_wisp", name: "Hearth Wisp Offering", skillName: "Cooking" as const, reqLevel: 1, xp: 30, emoji: "🕯️",
    inputs: [{ itemId: "cooked_chicken", qty: 1 }, { itemId: "lantern_moth_wing", qty: 1 }, { itemId: "hearth_vessel", qty: 1 }],
    outputItemId: "hearth_wisp_offering", outputQty: 1,
  },
];

/** Tools are gear: each crafted tool tier adds a printed chance of +1 bonus yield. */
export const TOOL_YIELD_BONUS: Record<string, { skillName: "Mining" | "Woodcutting"; bonus: number }> = {
  bronze_pickaxe: { skillName: "Mining", bonus: 0.05 },
  iron_pickaxe: { skillName: "Mining", bonus: 0.10 },
  bronze_axe: { skillName: "Woodcutting", bonus: 0.05 },
  iron_axe: { skillName: "Woodcutting", bonus: 0.10 },
};
