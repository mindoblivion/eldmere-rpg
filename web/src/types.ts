// Core type definitions for Eldmere: The Ninth Oath web port

export type EquipmentSlot =
  | "HEAD" | "CAPE" | "AMULET" | "WEAPON" | "BODY"
  | "SHIELD" | "LEGS" | "GLOVES" | "BOOTS" | "RING" | "AMMO";

export type ItemTier = "COMMON" | "UNCOMMON" | "RARE" | "LEGENDARY" | "MYTHIC";

export interface ItemDefinition {
  id: string;
  name: string;
  examine: string;
  tier: ItemTier;
  value: number;
  slot?: EquipmentSlot;
  isConsumable?: boolean;
  isStackable?: boolean;
  isSurpriseChest?: boolean;
  isPet?: boolean;
  isSeed?: boolean;
  isHerb?: boolean;
  isPotion?: boolean;
  isMysteryBox?: boolean;
  healAmount?: number;
  prayerRestore?: number;
  prayerXp?: number;
  farmingXp?: number;
  herbalismXp?: number;
  boostStat?: string;
  levelRequirement?: number;
  skillRequirement?: string;
  attackBonus?: number;
  defenceBonus?: number;
  attackSlash?: number;
  attackCrush?: number;
  attackStab?: number;
  attackRanged?: number;
  attackMagic?: number;
  defenceMelee?: number;
  defenceRanged?: number;
  defenceMagic?: number;
  strengthBonus?: number;
  rangedStrengthBonus?: number;
  magicDamageBonusPercent?: number;
  prayerBonus?: number;
  attackSpeedTicks?: number;
  specialAttackCost?: number;
  specialAttackName?: string;
  specialAttackDescription?: string;
  iconEmoji: string;
}

export interface NpcDropEntry {
  itemId: string;
  qtyMin: number;
  qtyMax: number;
  chance: number;
  isRare?: boolean;
}

export interface NpcCombatConfig {
  id: string;
  name: string;
  combatLevel: number;
  hp: number;
  attackSpeed: number;
  maxHit: number;
  attackLevel?: number;
  strengthLevel?: number;
  defenceLevel?: number;
  rangedLevel?: number;
  magicLevel?: number;
  defBonus?: number;
  magicDefBonus?: number;
  rangedDefBonus?: number;
  attackStyle?: "MELEE" | "RANGED" | "MAGIC";
  attackRange?: number;
  aggressive?: boolean;
  aggroRange?: number;
  wanderRange?: number;
  respawnTicks?: number;
  emoji: string;
  examineText: string;
  alwaysDrops: string[];
  dropTable: NpcDropEntry[];
  isBoss?: boolean;
  bossTitle?: string;
}

export interface ResourceNodeDefinition {
  id: string;
  skillName: string;
  requiredLevel: number;
  xpAwarded: number;
  rewardedItem: string;
  lowChance: number;
  highChance: number;
  baseIntervalTicks: number;
  toolRequiredPrefix: string;
  depletionChance: number;
  respawnTicks: number;
  actionName: string;
}

export type ZoneTileType =
  | "GRASS" | "PATH_COBBLE" | "DIRT" | "SAND" | "WATER" | "BRIDGE"
  | "FLOOR_WOOD" | "FLOOR_STONE" | "WALL_STONE" | "WALL_WOOD" | "FENCE"
  | "JUNGLE" | "OCEAN_WATER" | "BEACH_SAND" | "LAVA" | "SWAMP_MUCK"
  | "MARBLE_STONE" | "AUTUMN_DIRT" | "SNOW";

export interface ZoneEntitySpawn {
  id: string;
  entityType: string;
  name: string;
  emoji: string;
  tileX: number;
  tileY: number;
  examineText: string;
  combatLevel?: number;
  wanderRadius?: number;
  isBlocked?: boolean;
  isNpc?: boolean;
  isCombatNpc?: boolean;
  isResource?: boolean;
  isInteractiveObject?: boolean;
  chatterLines?: string[];
}

export interface ZonePropPlacement {
  id: string;
  tileX: number;
  tileY: number;
  /** Block pathfinding on the footprint tile (default true; ground loot opts out). */
  blocks?: boolean;
}

/** A whole building drawn as one structure: walls, roof, door, windows. */
export interface ZoneBuilding {
  x: number;
  y: number;
  w: number;
  h: number;
  style?: "house" | "tavern" | "shop" | "smithy" | "bank" | "chapel" | "guild" | "castle" | "mill" | "barn";
  name?: string;
}

/** A ploughed field with crop rows. Decorative: it does not block movement. */
export interface ZoneField {
  x: number;
  y: number;
  w: number;
  h: number;
  crop?: "wheat" | "veg";
}

export interface ZoneDefinition {
  id: string;
  name: string;
  width: number;
  height: number;
  spawnTileX: number;
  spawnTileY: number;
  musicTrack: string;
  blockedTiles: Set<string>;
  customTileMap: Map<string, ZoneTileType>;
  entities: ZoneEntitySpawn[];
  props?: ZonePropPlacement[];
  buildings?: ZoneBuilding[];
  fields?: ZoneField[];
}

export interface SkillDefinition {
  id: string;
  name: string;
  iconEmoji: string;
  defaultLevel: number;
  defaultXp: number;
}

export interface GroundItem {
  id: string;
  itemId: string;
  name: string;
  qty: number;
  tileX: number;
  tileY: number;
  value: number;
  despawnTick: number;
  rarity?: string;
  affix?: AffixInstance;
}

export interface HitMarker {
  id: number;
  damage: number;
  /** Word splat instead of a number: "MISS" / "DODGED" (a plain 0 hid both). */
  label?: string;
  /** Fan-out offset so simultaneous splats on one tile stay readable. */
  offsetX?: number;
  offsetY?: number;
  isHeal?: boolean;
  isMax?: boolean;
  isSpec?: boolean;
  kind?: "hit"|"crit"|"spec"|"miss"|"dodged"|"heal"|"player"|"parried"|"poise";
  tileX: number;
  tileY: number;
  timestamp: number;
}

export interface DangerTile {
  id: string;
  x: number;
  y: number;
  explodeTick: number;
  /** Ticks of wind-up it was spawned with (2 or 3); drives the fill rate. */
  windupTicks?: number;
  damage: number;
  label: string;
  sourceNpcName: string;
  sourceId?: string;
}

export interface ChatLogEntry {
  id: number;
  message: string;
  color: string;
}

export interface AffixInstance {
  displayName: string;
  rarity: string;
  mods: Record<string, number>;
}

export interface InventoryItem {
  itemId: string;
  amount: number;
  affix?: AffixInstance; // rolled loot instance (loot.ts), save-safe JSON
}

export type CombatStyle = "ACCURATE" | "AGGRESSIVE" | "DEFENSIVE";

export interface FarmingPatchState {
  id: string;
  patchType: "HERB" | "ALLOTMENT" | "TREE";
  seedId: string | null;
  stage: number; // 0 = empty, 1 = seeded, 2 = growing, 3 = harvestable
  plantedTick: number;
  harvestItemId: string | null;
  harvestQty: number;
}

export interface SlayerTask {
  monsterType: string;
  monsterName: string;
  countRemaining: number;
  totalCount: number;
  xpReward: number;
  pointsReward: number;
}

export interface EmberCaveState {
  active: boolean;
  wave: number;
  totalWaves: number;
  killsThisWave: number;
  totalKillsNeeded: number;
  emberTokensEarned: number;
}

export interface HerbalismRecipe {
  id: string;
  name: string;
  herbId: string;
  secondaryId: string;
  resultId: string;
  levelReq: number;
  xp: number;
  desc: string;
}

export interface GrandMarketOffer {
  id: string;
  itemId: string;
  itemName: string;
  pricePerItem: number;
  totalQty: number;
  fulfilledQty: number;
  isBuyOffer: boolean;
  isCompleted: boolean;
  timestamp: number;
}

// (renamed for originality; see POLICY notes)
export type HouseRoomType = "GARDEN" | "PARLOUR" | "CHAPEL" | "PORTAL_CHAMBER" | "WORKSHOP" | "MENAGERIE";

export interface HouseRoom {
  id: string;
  type: HouseRoomType;
  name: string;
  gridX: number; // 0..2
  gridY: number; // 0..2
  furniture: Record<string, string>; // slot -> furnitureItemId
}

export interface HouseState {
  hasHouse: boolean;
  rooms: HouseRoom[];
  housedPets: string[];
}

// === Treasure Riddles & Riddle Scrolls ===
export type RiddleTier = "EASY" | "MEDIUM" | "HARD" | "MASTER";

export interface RiddleStep {
  id: string;
  tier: RiddleTier;
  type: "RIDDLE" | "COORDINATE" | "ANAGRAM" | "SEARCH";
  riddleText: string;
  targetZone: string;
  targetX?: number;
  targetY?: number;
  targetEntityId?: string;
  hint: string;
  answer?: string;
}

export interface ActiveRiddle {
  itemId: string;
  tier: RiddleTier;
  stepNumber: number;
  totalSteps: number;
  currentStep: RiddleStep;
}

// === Chambers of the Deep Raid ===
export interface RaidState {
  active: boolean;
  currentRoom: number; // 1: Ferron, 2: Mossasaur, 3: Great Ulm
  raidPoints: number;
  bossHp: number;
  bossMaxHp: number;
  ulmPhase: number; // 1: Left Hand, 2: Right Hand, 3: Head/Core
  ulmLeftHandHp: number;
  ulmRightHandHp: number;
  deaths: number;
  completed: boolean;
}

// === Agility & Obstacles ===
export interface AgilityObstacle {
  id: string;
  name: string;
  levelReq: number;
  xpAward: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  actionText: string;
  lapFinish?: boolean;
}

// === Pet Menagerie & Perks ===
export interface PetData {
  id: string;
  name: string;
  emoji: string;
  dialogue: string;
  trick: string;
  perkDescription: string;
}

// === Sunken Crypts Minigame ===
export interface SunkenCryptsState {
  wardensDefeated: Record<string, boolean>; // (renamed for originality; see POLICY notes)
  chestsLooted: number;
}

// === Theatre of Thorns Expedition II ===
export interface ThornsRaidState {
  active: boolean;
  currentRoom: number; // 1: Thorn Matron, 2: Bramble Hulk, 3: Sothren, 4: Verza
  verzaPhase: number; // 1: Pillar throne, 2: Bounce webs, 3: Spider form
  raidPoints: number;
  deaths: number;
  completed: boolean;
}

// === Thieving & Stalls ===
export interface ThievingTarget {
  id: string;
  name: string;
  reqLevel: number;
  xpAward: number;
  failDamage: number;
  emoji: string;
  lootTable: { itemId: string; qtyMin: number; qtyMax: number; chance: number }[];
}

// === Crafting & Fletching Recipes ===
export interface ProductionRecipe {
  id: string;
  name: string;
  skillName: "Fletching" | "Crafting";
  reqLevel: number;
  xp: number;
  emoji: string;
  inputs: { itemId: string; qty: number }[];
  outputItemId: string;
  outputQty: number;
}


// === Battle Honours & Task Tiers ===
export type CombatAchievementTier = "EASY" | "MEDIUM" | "HARD" | "ELITE" | "MASTER";

export interface CombatAchievementTask {
  id: string;
  name: string;
  tier: CombatAchievementTier;
  desc: string;
  targetNpcId?: string;
  reqKc?: number;
  points: number;
}

// === Guild Hall ===
export interface GuildState {
  name: string;
  bannerEmoji: string;
  rank: string;
  memberCount: number;
  guildBank: InventoryItem[];
}

// === Treasure Album ===
export interface TreasureAlbumCategory {
  id: string;
  name: string;
  emoji: string;
  items: string[]; // itemIds
}


// === Story update (quest engine) ===
export interface StoryQuestState {
  stage: number; // objectives completed so far (derived, stored for journal/save)
  progress: number[]; // per-objective counter (talk/kill/visit/boss/choice)
  choiceId?: string;
  done?: boolean;
}

export interface BountyState {
  progress: number;
  done?: boolean; // kill count reached, awaiting claim
  claimed?: boolean;
}
