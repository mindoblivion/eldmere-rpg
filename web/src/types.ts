// Core type definitions for Dungeon Quest web port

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
  isMysteryBox?: boolean;
  healAmount?: number;
  prayerRestore?: number;
  prayerXp?: number;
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
}

export interface Hitsplat {
  id: number;
  damage: number;
  isHeal?: boolean;
  isMax?: boolean;
  tileX: number;
  tileY: number;
  timestamp: number;
}

export interface ChatLogEntry {
  id: number;
  message: string;
  color: string;
}

export interface InventoryItem {
  itemId: string;
  amount: number;
}

export type CombatStyle = "ACCURATE" | "AGGRESSIVE" | "DEFENSIVE";
