// Character stats + expanded skills for Dungeon Quest.
//
// Pure module: imports only data/types, never the engine, so the engine (or
// any integrator) can import this without an import cycle. Equipment bonuses
// arrive through the `equipBonus(key)` callback, which the integrator wires
// to engine.getEquipmentBonus(player, key). Known bonus keys are the
// ItemDefinition fields in types.ts: attackBonus, attackSlash, attackCrush,
// attackStab, attackRanged, attackMagic, defenceBonus, defenceMelee,
// defenceRanged, defenceMagic, strengthBonus, rangedStrengthBonus,
// magicDamageBonusPercent, prayerBonus.
//
// Units: critChance, accuracy, evasion, damageReduction, resistances,
// moveSpeedBonus, xpBonus and goldBonus are fractions (0.10 = +10%).
// carryBonus is extra inventory slots; regenPerTick is HP per game tick.
//
// Attribute formulas (skill levels clamped 1..99; missing skills use their
// SKILLS/NEW_SKILLS default, so Hitpoints defaults to 10, everything else 1):
//   might     = round(0.60*Strength + 0.30*Attack + 0.10*Endurance)
//   dexterity = round(0.45*Ranged + 0.35*Agility + 0.20*Thieving)
//   intellect = round(0.50*Magic + 0.30*Lore + 0.20*Enchanting)
//   spirit    = round(0.70*Prayer + 0.30*Lore)
//   vitality  = round(0.60*Hitpoints + 0.40*Endurance)
//   charisma  = round(0.80*Persuasion + 0.20*Lore)
//   luck      = round(0.50*Thieving + 0.25*Hunting + 0.25*Slayer)
// Derived formulas are documented inline in deriveStats. Caps: critChance
// <= 35%, each resistance <= 75%, damageReduction <= 60%, evasion <= 40%.

import { SKILLS, getLevelForXp, getXpForLevel } from "./data/gameConfig";
import type { SkillDefinition } from "./types";

export type SkillCategory = "combat" | "gathering" | "crafting" | "social";

export interface SkillUnlock {
  level: number;
  text: string;
}

export interface NewSkillDefinition extends SkillDefinition {
  category: SkillCategory;
  description: string;
  unlocks: SkillUnlock[];
}

export interface Attributes {
  might: number;
  dexterity: number;
  intellect: number;
  spirit: number;
  vitality: number;
  charisma: number;
  luck: number;
}

export interface Resistances {
  fire: number;
  frost: number;
  poison: number;
  shadow: number;
  holy: number;
}

export interface DerivedStats {
  maxHp: number;
  maxPrayer: number;
  attackRating: number;
  strengthBonus: number;
  rangedRating: number;
  magicRating: number;
  defenceRating: number;
  critChance: number; // fraction, capped at 0.35
  critMultiplier: number; // e.g. 1.5 = crits deal 150% damage
  accuracy: number; // fraction, 0.05..0.95
  evasion: number; // fraction, capped at 0.40
  damageReduction: number; // fraction, capped at 0.60
  resistances: Resistances; // fractions, each capped at 0.75
  moveSpeedBonus: number; // fraction, capped at 0.25
  xpBonus: number; // fraction, capped at 0.25
  goldBonus: number; // fraction, capped at 0.35
  carryBonus: number; // extra inventory slots
  regenPerTick: number; // HP regenerated per game tick
  attributes: Attributes;
}

/** Structural player shape: the real PlayerState satisfies this as-is. */
export interface StatsPlayerLike {
  skills: Record<string, { xp: number; level: number }>;
  equipment?: Record<string, string | undefined>;
}

/** Equipment bonus keys understood by deriveStats / shown on the sheet. */
export const EQUIPMENT_BONUS_KEYS = [
  "attackBonus", "attackSlash", "attackCrush", "attackStab",
  "attackRanged", "attackMagic",
  "defenceBonus", "defenceMelee", "defenceRanged", "defenceMagic",
  "strengthBonus", "rangedStrengthBonus", "magicDamageBonusPercent",
  "prayerBonus",
] as const;

// Six new skills. None duplicates the existing 21 in data/gameConfig SKILLS.
export const NEW_SKILLS: NewSkillDefinition[] = [
  {
    id: "endurance", name: "Endurance", iconEmoji: "🫁", defaultLevel: 1, defaultXp: 0,
    category: "combat",
    description: "Toughness under hardship. Raises damage reduction, health regeneration and carrying capacity.",
    unlocks: [
      { level: 10, text: "Second Wind: noticeably faster health regeneration" },
      { level: 30, text: "Pack Mule: +3 carrying capacity from Endurance alone" },
      { level: 60, text: "Iron Skin: strong damage reduction against all harm" },
      { level: 99, text: "Unbreakable: master of Endurance" },
    ],
  },
  {
    id: "enchanting", name: "Enchanting", iconEmoji: "🔮", defaultLevel: 1, defaultXp: 0,
    category: "crafting",
    description: "Binding runes and essences into gear. Sharpens critical strikes and empowers crafted equipment.",
    unlocks: [
      { level: 10, text: "Minor runes can be bound into bronze and iron gear" },
      { level: 30, text: "Keen Edge: enchanted weapons crit more often" },
      { level: 60, text: "Greater runes can be bound into steel and dragon gear" },
      { level: 99, text: "Runelord: master of Enchanting" },
    ],
  },
  {
    id: "hunting", name: "Hunting", iconEmoji: "🦌", defaultLevel: 1, defaultXp: 0,
    category: "gathering",
    description: "Tracking and trapping wild beasts for hides, meat and trophies. Feeds your Luck.",
    unlocks: [
      { level: 10, text: "Track small game: rabbits, birds and giant rats" },
      { level: 30, text: "Pit traps for deer and boar in the wilds" },
      { level: 60, text: "Track dangerous prey: bears and Emberwilds beasts" },
      { level: 99, text: "Master Hunter: no quarry escapes your trail" },
    ],
  },
  {
    id: "lore", name: "Lore", iconEmoji: "📚", defaultLevel: 1, defaultXp: 0,
    category: "social",
    description: "Knowledge of history, runes and old tongues. Raises Intellect, Spirit and experience gained.",
    unlocks: [
      { level: 10, text: "Read weathered inscriptions and riddle scrolls with ease" },
      { level: 30, text: "Scholar's Insight: +4.5% experience from all skills" },
      { level: 60, text: "Decipher ancient Emberkin and crypt runes" },
      { level: 99, text: "Loremaster: keeper of the realm's memory" },
    ],
  },
  {
    id: "survival", name: "Survival", iconEmoji: "🏕️", defaultLevel: 1, defaultXp: 0,
    category: "gathering",
    description: "Living off the land: camps, foraging and weathering fire, frost and poison.",
    unlocks: [
      { level: 10, text: "Forage berries and herbs while travelling" },
      { level: 30, text: "Weatherproof: growing fire and frost resistance" },
      { level: 60, text: "Master camps restore health and prayer in the wilds" },
      { level: 99, text: "Wildheart: at home in any wilderness" },
    ],
  },
  {
    id: "persuasion", name: "Persuasion", iconEmoji: "🗣️", defaultLevel: 1, defaultXp: 0,
    category: "social",
    description: "Silver tongue and noble bearing. Better prices, richer rewards and doors opened with words.",
    unlocks: [
      { level: 10, text: "Haggle: small discount with village merchants" },
      { level: 30, text: "Silver Tongue: +6% gold from rewards and sales" },
      { level: 60, text: "Talk your way past guards and into guarded halls" },
      { level: 99, text: "Voice of the Realm: master of Persuasion" },
    ],
  },
];

/** Category for every skill (existing 21 + new 6), for grouped display. */
export const SKILL_CATEGORIES: Record<string, SkillCategory> = {
  attack: "combat", strength: "combat", defence: "combat", hitpoints: "combat",
  ranged: "combat", prayer: "combat", magic: "combat", slayer: "combat",
  agility: "combat", endurance: "combat",
  woodcutting: "gathering", mining: "gathering", fishing: "gathering",
  farming: "gathering", hunting: "gathering", survival: "gathering",
  herbalism: "crafting", construction: "crafting", fletching: "crafting",
  crafting: "crafting", cooking: "crafting", smithing: "crafting",
  firemaking: "crafting", enchanting: "crafting",
  thieving: "social", lore: "social", persuasion: "social",
};

/** Milestone unlocks for every skill, ascending by level. */
export const SKILL_UNLOCKS: Record<string, SkillUnlock[]> = {
  attack: [
    { level: 5, text: "Wield steel weapons" },
    { level: 30, text: "Wield adamant-grade weapons" },
    { level: 60, text: "Wield dragon weapons, including the Dragon Scimitar" },
    { level: 99, text: "Master of Attack" },
  ],
  strength: [
    { level: 10, text: "Hit noticeably harder with every weapon" },
    { level: 40, text: "Wield heavy mauls and warhammers" },
    { level: 70, text: "Devastating max hits against bosses" },
    { level: 99, text: "Master of Strength" },
  ],
  defence: [
    { level: 5, text: "Wear steel armour" },
    { level: 40, text: "Wear rune-grade armour" },
    { level: 70, text: "Wear dragon and raid armour" },
    { level: 99, text: "Master of Defence" },
  ],
  hitpoints: [
    { level: 20, text: "20 max health: survive goblin country" },
    { level: 50, text: "50 max health: ready for dragon fire" },
    { level: 80, text: "80 max health: raid-ready constitution" },
    { level: 99, text: "99 max health: master of Hitpoints" },
  ],
  ranged: [
    { level: 20, text: "Fly fishing spots and stronger bows" },
    { level: 50, text: "Dragonhide armour and rapid-fire bows" },
    { level: 75, text: "Warpwood Bow from the Chambers of the Deep" },
    { level: 99, text: "Master of Ranged" },
  ],
  prayer: [
    { level: 25, text: "Protection prayers against melee" },
    { level: 50, text: "Protection prayers against ranged and magic" },
    { level: 75, text: "Augury-grade offensive prayers" },
    { level: 99, text: "Master of Prayer" },
  ],
  magic: [
    { level: 25, text: "Teleport spells across the mainland" },
    { level: 55, text: "High alchemy and binding spells" },
    { level: 80, text: "Ancient combat spells" },
    { level: 99, text: "Master of Magic" },
  ],
  slayer: [
    { level: 10, text: "Skeleton bounties from the Slayer Master" },
    { level: 40, text: "Bloodfiend bounties" },
    { level: 70, text: "Magmaw the Titan bounties" },
    { level: 99, text: "Master of Slayer" },
  ],
  agility: [
    { level: 10, text: "Brindle rooftop course at full speed" },
    { level: 40, text: "Shortcuts across rivers and rooftops" },
    { level: 70, text: "Faster run-energy recovery and evasion" },
    { level: 99, text: "Master of Agility" },
  ],
  herbalism: [
    { level: 32, text: "Clean Moonleaf weed" },
    { level: 55, text: "Brew Super Strength potions" },
    { level: 81, text: "Brew Dawnlight Brew" },
    { level: 99, text: "Master of Herbalism" },
  ],
  farming: [
    { level: 20, text: "Grow higher-yield allotment crops" },
    { level: 50, text: "Herb patches with rare seeds" },
    { level: 80, text: "Starwort and other legendary crops" },
    { level: 99, text: "Master of Farming" },
  ],
  construction: [
    { level: 15, text: "Plank Workbench for your house" },
    { level: 45, text: "Oak Altar: bonus Prayer XP at home" },
    { level: 75, text: "Gilded Altar: massive Prayer XP at home" },
    { level: 99, text: "Master of Construction" },
  ],
  thieving: [
    { level: 38, text: "Pickpocket Master Farmers for seeds" },
    { level: 55, text: "Pickpocket Ardenmere Knights" },
    { level: 75, text: "Steal from the market gem stall" },
    { level: 99, text: "Master of Thieving" },
  ],
  fletching: [
    { level: 20, text: "String oak and willow bows" },
    { level: 50, text: "Fletch yew bows and steel arrows" },
    { level: 80, text: "Dragon arrows and masterwork bows" },
    { level: 99, text: "Master of Fletching" },
  ],
  crafting: [
    { level: 20, text: "Cut gems and craft jewellery" },
    { level: 63, text: "Craft green dragonhide armour" },
    { level: 84, text: "Craft black dragonhide armour" },
    { level: 99, text: "Master of Crafting" },
  ],
  woodcutting: [
    { level: 15, text: "Chop oak trees" },
    { level: 30, text: "Chop willow trees" },
    { level: 60, text: "Chop yew trees" },
    { level: 99, text: "Master of Woodcutting" },
  ],
  mining: [
    { level: 15, text: "Mine iron ore" },
    { level: 30, text: "Mine coal for steel" },
    { level: 70, text: "Mine adamant and dragon-grade ores" },
    { level: 99, text: "Master of Mining" },
  ],
  fishing: [
    { level: 15, text: "Catch anchovies in nets" },
    { level: 30, text: "Catch salmon by fly fishing" },
    { level: 70, text: "Catch sharks and deep-water fish" },
    { level: 99, text: "Master of Fishing" },
  ],
  cooking: [
    { level: 15, text: "Cook trout without burning most of them" },
    { level: 40, text: "Cook lobsters and fine meals" },
    { level: 80, text: "Cook sharks: the finest field rations" },
    { level: 99, text: "Master of Cooking" },
  ],
  smithing: [
    { level: 15, text: "Smelt iron bars" },
    { level: 30, text: "Smelt steel bars" },
    { level: 70, text: "Forge adamant and dragon-grade gear" },
    { level: 99, text: "Master of Smithing" },
  ],
  firemaking: [
    { level: 15, text: "Burn oak logs" },
    { level: 40, text: "Burn willow and maple logs" },
    { level: 75, text: "Burn magic logs: fire that resists the cold" },
    { level: 99, text: "Master of Firemaking" },
  ],
  endurance: NEW_SKILLS[0].unlocks,
  enchanting: NEW_SKILLS[1].unlocks,
  hunting: NEW_SKILLS[2].unlocks,
  lore: NEW_SKILLS[3].unlocks,
  survival: NEW_SKILLS[4].unlocks,
  persuasion: NEW_SKILLS[5].unlocks,
};

const DEFAULT_LEVELS: Record<string, number> = Object.fromEntries(
  [...SKILLS, ...NEW_SKILLS].map((s) => [s.id, s.defaultLevel]),
);

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;

/**
 * Effective level of one skill. The engine stores `level` and the HUD derives
 * it from XP, so take the higher of the two; missing/garbage data falls back
 * to the skill's default level (Hitpoints 10, everything else 1).
 */
function skillLevel(player: StatsPlayerLike, id: string): number {
  const entry = player?.skills?.[id];
  if (!entry) return DEFAULT_LEVELS[id] ?? 1;
  const fromLevel = Number.isFinite(entry.level) ? entry.level : 0;
  const fromXp = Number.isFinite(entry.xp) && entry.xp > 0 ? getLevelForXp(entry.xp) : 0;
  const level = Math.max(fromLevel, fromXp);
  return level > 0 ? clamp(Math.floor(level), 1, 99) : (DEFAULT_LEVELS[id] ?? 1);
}

/** XP progress within the current level, using the game's XP table. */
export function skillProgress(xp: number): { level: number; nextLevelXp: number; progress01: number } {
  const safeXp = Number.isFinite(xp) ? Math.max(0, xp) : 0;
  const level = getLevelForXp(safeXp);
  if (level >= 99) return { level: 99, nextLevelXp: getXpForLevel(99), progress01: 1 };
  const currentLevelXp = getXpForLevel(level);
  const nextLevelXp = getXpForLevel(level + 1);
  const span = nextLevelXp - currentLevelXp;
  const progress01 = span > 0 ? clamp((safeXp - currentLevelXp) / span, 0, 1) : 0;
  return { level, nextLevelXp, progress01 };
}

/**
 * Derive the full stat block from skill levels + equipment bonuses.
 * maxHp/maxPrayer intentionally match the engine today (Hitpoints/Prayer
 * level), so an integrator can adopt this without changing player pools.
 */
export function deriveStats(
  player: StatsPlayerLike,
  equipBonus: (key: string) => number,
): DerivedStats {
  const L = (id: string) => skillLevel(player, id);
  const bonus = (key: string): number => {
    try {
      const v = typeof equipBonus === "function" ? equipBonus(key) : 0;
      return Number.isFinite(v) ? v : 0;
    } catch {
      return 0; // a bonus lookup must never break stat derivation
    }
  };

  const attributes: Attributes = {
    might: clamp(Math.round(0.6 * L("strength") + 0.3 * L("attack") + 0.1 * L("endurance")), 1, 99),
    dexterity: clamp(Math.round(0.45 * L("ranged") + 0.35 * L("agility") + 0.2 * L("thieving")), 1, 99),
    intellect: clamp(Math.round(0.5 * L("magic") + 0.3 * L("lore") + 0.2 * L("enchanting")), 1, 99),
    spirit: clamp(Math.round(0.7 * L("prayer") + 0.3 * L("lore")), 1, 99),
    vitality: clamp(Math.round(0.6 * L("hitpoints") + 0.4 * L("endurance")), 1, 99),
    charisma: clamp(Math.round(0.8 * L("persuasion") + 0.2 * L("lore")), 1, 99),
    luck: clamp(Math.round(0.5 * L("thieving") + 0.25 * L("hunting") + 0.25 * L("slayer")), 1, 99),
  };

  // Equipment: attackBonus stacks with the best melee style bonus (as the
  // engine's calcHitChance does); defenceBonus duplicates defenceMelee on
  // most items, so defence takes the best single defence bonus instead of
  // double-counting.
  const meleeStyleBonus = Math.max(bonus("attackSlash"), bonus("attackCrush"), bonus("attackStab"));
  const equipDefence = Math.max(
    bonus("defenceMelee"), bonus("defenceRanged"), bonus("defenceMagic"), bonus("defenceBonus"),
  );
  const magicDefenceEquip = Math.max(bonus("defenceMagic"), 0);
  const prayerEquip = Math.max(bonus("prayerBonus"), 0);

  const resistances: Resistances = {
    fire: clamp(0.002 * L("firemaking") + 0.001 * L("survival") + 0.001 * magicDefenceEquip, 0, 0.75),
    frost: clamp(0.002 * L("survival") + 0.001 * L("magic") + 0.001 * magicDefenceEquip, 0, 0.75),
    poison: clamp(0.003 * L("herbalism") + 0.001 * L("endurance"), 0, 0.75),
    shadow: clamp(0.002 * L("slayer") + 0.001 * L("prayer") + 0.001 * magicDefenceEquip, 0, 0.75),
    holy: clamp(0.003 * L("prayer") + 0.001 * L("lore"), 0, 0.75),
  };

  const attackRating = L("attack") + bonus("attackBonus") + meleeStyleBonus;

  return {
    maxHp: L("hitpoints"),
    maxPrayer: L("prayer"),
    attackRating,
    // Equipment strength plus a small Might contribution (max +9).
    strengthBonus: bonus("strengthBonus") + Math.floor(attributes.might / 10),
    rangedRating: L("ranged") + bonus("attackRanged") + Math.floor(bonus("rangedStrengthBonus") / 2),
    magicRating: L("magic") + bonus("attackMagic") + bonus("magicDamageBonusPercent"),
    defenceRating: L("defence") + equipDefence,
    critChance: clamp(
      0.02 + 0.0015 * attributes.dexterity + 0.001 * attributes.luck + 0.0005 * L("enchanting"),
      0, 0.35,
    ),
    critMultiplier: clamp(1.5 + 0.002 * attributes.might + 0.002 * attributes.intellect, 1.5, 2),
    accuracy: clamp(0.55 + 0.002 * attackRating + 0.001 * attributes.dexterity, 0.05, 0.95),
    evasion: clamp(0.02 + 0.002 * L("agility") + 0.001 * attributes.dexterity, 0, 0.4),
    damageReduction: clamp(
      0.0015 * L("endurance") + 0.001 * L("defence") + 0.0005 * Math.max(equipDefence, 0),
      0, 0.6,
    ),
    resistances,
    moveSpeedBonus: clamp(0.001 * L("agility") + 0.0005 * L("endurance"), 0, 0.25),
    xpBonus: clamp(0.0015 * L("lore") + 0.0005 * attributes.intellect, 0, 0.25),
    goldBonus: clamp(
      0.002 * L("persuasion") + 0.001 * L("thieving") + 0.0005 * attributes.luck,
      0, 0.35,
    ),
    carryBonus: Math.floor(L("endurance") / 10) + Math.floor(attributes.might / 20),
    regenPerTick:
      Math.round((0.01 + 0.001 * attributes.vitality + 0.0005 * L("endurance") + 0.0005 * prayerEquip) * 10000) / 10000,
    attributes,
  };
}

/**
 * Apply a critical-hit roll. `roll` is a uniform value in [0, 1); the hit
 * crits when roll < critChance. Zero/negative base damage never crits.
 */
export function applyCrit(
  baseDamage: number,
  stats: DerivedStats,
  roll: number,
): { damage: number; crit: boolean } {
  const base = Number.isFinite(baseDamage) ? Math.max(0, Math.round(baseDamage)) : 0;
  if (base <= 0) return { damage: 0, crit: false };
  const chance = clamp(stats?.critChance ?? 0, 0, 0.35);
  const crit = Number.isFinite(roll) && roll >= 0 && roll < chance;
  if (!crit) return { damage: base, crit: false };
  const multiplier = clamp(stats?.critMultiplier ?? 1.5, 1, 3);
  return { damage: Math.max(base + 1, Math.round(base * multiplier)), crit: true };
}

/**
 * Reduce incoming damage by flat damage reduction and, for typed damage
 * ("fire" | "frost" | "poison" | "shadow" | "holy", case-insensitive), the
 * matching resistance. The two stack multiplicatively; a positive hit
 * always chips for at least 1.
 */
export function mitigateDamage(incoming: number, stats: DerivedStats, type?: string): number {
  if (!Number.isFinite(incoming) || incoming <= 0) return 0;
  const reduction = clamp(stats?.damageReduction ?? 0, 0, 0.9);
  const key = (type ?? "").toLowerCase() as keyof Resistances;
  const resistance = clamp(stats?.resistances?.[key] ?? 0, 0, 0.75);
  const mitigated = Math.round(incoming * (1 - reduction) * (1 - resistance));
  return Math.max(1, mitigated);
}
