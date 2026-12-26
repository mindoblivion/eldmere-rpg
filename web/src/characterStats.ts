// Character Stats & Combat Attribute System for Eldmere: The Ninth Oath
import type { PlayerState } from "./engine";
import { getItem } from "./data/items";
import { defaultDeepening, remnantBonuses } from "./deepening";

export interface CombatStats {
  attackPower: number;
  meleeAccuracy: number;
  rangedAccuracy: number;
  magicSurge: number;
  armorDefense: number;
  critChance: number;
  critMultiplier: number;
  damageReduction: number;
  dodgeChance: number;
  radianceRegen: number;
  /** Lore bonus: fraction added to every XP grant (capped 25% in addXp). */
  xpBonus: number;
  resistances: {
    fire: number;
    void: number;
    cold: number;
  };
}

export const NEW_SKILLS = [
  { id: "oathkeeping", name: "Oathkeeping", iconEmoji: "🕯️" },
  { id: "wardcraft", name: "Wardcraft", iconEmoji: "🛡️" },
  { id: "cartography", name: "Cartography", iconEmoji: "🗺️" },
];

/**
 * One truthful line per roster skill: how it trains and what the level
 * does. The Skills tab shows this as the row tooltip, so a skill with no
 * benefit or no training path cannot hide behind a bare level number.
 * Keys must cover SKILLS (24) + NEW_SKILLS (3); a test enforces it.
 */
export const SKILL_GUIDE: Record<string, string> = {
  attack: "Train: Accurate melee hits. Benefit: melee accuracy and weapon unlocks.",
  strength: "Train: Aggressive melee hits. Benefit: higher melee max hit.",
  defence: "Train: Defensive hits. Benefit: less damage taken, more dodges, armour unlocks.",
  hitpoints: "Train: dealing damage. Benefit: your maximum health.",
  ranged: "Train: bow hits. Benefit: ranged accuracy, max hit and bow unlocks.",
  prayer: "Train: bury or offer bones. Benefit: Oath Radiance pool and sigil unlocks.",
  magic: "Train: casting spells. Benefit: spell accuracy and max hit.",
  slayer: "Train: Vannor's bounties. Benefit: up to +10% max hit vs your bounty target.",
  agility: "Train: Brindle rooftop course. Benefit: rooftop tokens for Featherstep gear; token chance rises with level.",
  herblore: "Train: brew Plant Cure, then potions. Benefit: stronger potion recipes.",
  farming: "Train: plant Moon Grass, then herb/tree seeds. Benefit: better crops and herbs.",
  construction: "Train: saw planks and build furniture. Benefit: cottage rooms and blessings.",
  thieving: "Train: pickpocket villagers and stalls. Benefit: richer targets, better success.",
  fletching: "Train: cut shafts and make arrows. Benefit: iron arrows and the Yew Shortbow.",
  crafting: "Train: tan hides, spin flax. Benefit: leather gear, bowstrings, Cinderhide body.",
  woodcutting: "Train: chop trees. Benefit: oak, willow and yew logs, faster success.",
  mining: "Train: mine rocks. Benefit: iron and coal ore, faster success.",
  fishing: "Train: net and fly-fishing spots. Benefit: anchovies, trout and salmon.",
  cooking: "Train: cook raw food on a range. Benefit: better food, less burning.",
  smithing: "Train: smelt bars and smith at an anvil. Benefit: iron and steel bars.",
  firemaking: "Train: click logs with a tinderbox. Benefit: burn oak, willow, yew and magic logs.",
  endurance: "Train: taking damage. Benefit: up to +10% damage reduction.",
  hunting: "Train: every kill. Benefit: up to +5% critical chance.",
  lore: "Train: clue scroll steps. Benefit: up to +25% XP on every grant.",
  oathkeeping: "Train: keep a lantern sigil active. Benefit: faster Oath Radiance regen.",
  wardcraft: "Train: dodging blows. Benefit: up to +10% dodge chance.",
  cartography: "Train: clue scroll steps. Benefit: wider clue search radius (+1 per 25 levels).",
};

export interface CottageBonuses {
  radianceBonus: number;
  hasGildedAltar: boolean;
  hasOakAltar: boolean;
  hasRepairStand: boolean;
  hasPetCushion: boolean;
  hasCombatDummy: boolean;
  hasWorkbench: boolean;
  hasPortalBrindle: boolean;
  hasPortalVolcano: boolean;
  hasWardrobe: boolean;
  hasDragonTrophy: boolean;
  builtCount: number;
}

export function getCottageBonuses(player: PlayerState): CottageBonuses {
  const rooms = player.house?.rooms ?? [];
  const builtFurniture = new Set<string>();
  for (const room of rooms) {
    if (!room?.furniture) continue;
    for (const itemId of Object.values(room.furniture)) {
      if (typeof itemId === "string" && itemId) builtFurniture.add(itemId);
    }
  }
  const hasGildedAltar = builtFurniture.has("gilded_altar");
  const hasOakAltar = builtFurniture.has("oak_altar");
  const radianceBonus = hasGildedAltar ? 2 : hasOakAltar ? 1 : 0;
  const hasRepairStand = builtFurniture.has("repair_stand");
  const hasPetCushion = builtFurniture.has("pet_bed_cushion")
    || rooms.some(r => r.type === "MENAGERIE" && Object.keys(r.furniture ?? {}).length > 0);
  const hasCombatDummy = builtFurniture.has("combat_dummy");
  const hasWorkbench = builtFurniture.has("workbench");
  const hasPortalBrindle = builtFurniture.has("teleport_portal_brindle");
  const hasPortalVolcano = builtFurniture.has("teleport_portal_volcano");
  const hasWardrobe = builtFurniture.has("wardrobe_carved");
  const hasDragonTrophy = builtFurniture.has("trophy_case_dragon");

  return {
    radianceBonus,
    hasGildedAltar,
    hasOakAltar,
    hasRepairStand,
    hasPetCushion,
    hasCombatDummy,
    hasWorkbench,
    hasPortalBrindle,
    hasPortalVolcano,
    hasWardrobe,
    hasDragonTrophy,
    builtCount: builtFurniture.size,
  };
}

/**
 * Derives comprehensive RPG combat attributes from player levels, equipped gear,
 * active affixes, and sworn oath titles.
 */
export function deriveStats(player: PlayerState): CombatStats {
  const skills = player.skills ?? {};
  const attackLvl = skills["attack"]?.level ?? 1;
  const strengthLvl = skills["strength"]?.level ?? 1;
  const defenceLvl = skills["defence"]?.level ?? 1;
  const rangedLvl = skills["ranged"]?.level ?? 1;
  const magicLvl = skills["magic"]?.level ?? 1;
  const oathLvl = Math.max(skills["oathkeeping"]?.level ?? 1, skills["prayer"]?.level ?? 1);
  const wardcraftLvl = skills["wardcraft"]?.level ?? 1;
  const enduranceLvl = skills["endurance"]?.level ?? 1;
  const huntingLvl = skills["hunting"]?.level ?? 1;
  const loreLvl = skills["lore"]?.level ?? 1;

  // Base attributes derived from player progression
  let attackPower = Math.floor(strengthLvl * 1.5 + 4);
  let meleeAccuracy = Math.floor(attackLvl * 2.2 + 8);
  let rangedAccuracy = Math.floor(rangedLvl * 2.2 + 8);
  let magicSurge = Math.floor(magicLvl * 2.0 + 5);
  let armorDefense = Math.floor(defenceLvl * 1.8 + 2);
  let critChance = 0.05 + Math.min(0.20, (attackLvl + rangedLvl) * 0.0015);
  let critMultiplier = 1.5 + Math.min(0.5, strengthLvl * 0.005);
  let dodgeChance = Math.min(0.25, defenceLvl * 0.002);
  // Wardcraft (trains when a blow is dodged): warding blows gets easier.
  // Its level used to be read nowhere, so training it changed nothing.
  dodgeChance += Math.min(0.10, Math.max(0, wardcraftLvl - 1) * 0.001);
  let damageReduction = Math.min(0.40, defenceLvl * 0.0035);
  let radianceRegen = 1 + Math.floor(oathLvl / 20);
  // Endurance (trains by taking damage): steadier under blows.
  damageReduction += Math.min(0.10, enduranceLvl * 0.001);
  // Hunting (trains on every kill): knows where the weak point is.
  critChance += Math.min(0.05, huntingLvl * 0.0005);
  // Lore (trains on clue scrolls): every lesson lands a little deeper.
  const xpBonus = Math.min(0.25, Math.max(0, loreLvl - 1) * 0.0025);

  const resistances = {
    fire: 0.0,
    void: 0.0,
    cold: 0.0,
  };

  // Tally equipment bonuses & gear affixes
  const equipment = player.equipment ?? {};
  for (const slotKey of Object.keys(equipment)) {
    const itemId = (equipment as any)[slotKey];
    if (!itemId) continue;
    const item = getItem(itemId);
    if (!item) continue;

    attackPower += Math.floor((item.strengthBonus ?? 0) * 0.8);
    meleeAccuracy += (item.attackSlash ?? 0) + (item.attackCrush ?? 0) + (item.attackStab ?? 0);
    rangedAccuracy += item.attackRanged ?? 0;
    magicSurge += item.attackMagic ?? 0;
    armorDefense += Math.max(item.defenceMelee ?? 0, item.defenceBonus ?? 0); // same stat, two names: never double-count
    damageReduction += Math.min(0.05, (item.defenceBonus ?? 0) * 0.001);

    // Special item perks
    if (itemId.includes("dragon") || itemId.includes("cinder") || itemId.includes("fire")) {
      resistances.fire = Math.min(0.75, resistances.fire + 0.15);
    }
    if (itemId.includes("ghost") || itemId.includes("void") || itemId.includes("crypt")) {
      resistances.void = Math.min(0.60, resistances.void + 0.15);
    }
  }

  // Factor in rolled item affixes if present
  const affixes = player.equipmentAffixes ?? {};
  for (const affix of Object.values(affixes)) {
    if (!affix || !affix.mods) continue;
    if (affix.mods.critChance) critChance += affix.mods.critChance;
    if (affix.mods.critMultiplier) critMultiplier += affix.mods.critMultiplier;
    if (affix.mods.damageReduction) damageReduction += affix.mods.damageReduction;
    if (affix.mods.fireResist) resistances.fire = Math.min(0.85, resistances.fire + affix.mods.fireResist);
    if (affix.mods.voidResist) resistances.void = Math.min(0.85, resistances.void + affix.mods.voidResist);
    if (affix.mods.attackPower) attackPower += affix.mods.attackPower;
    if (affix.mods.dodgeChance) dodgeChance = Math.min(0.40, dodgeChance + affix.mods.dodgeChance);
  }

  // Active Title buffs
  if (player.activeTitle === "Squire of the Ninth Oath") {
    critChance += 0.02;
    damageReduction += 0.03;
  } else if (player.activeTitle === "Knight of the Lantern Watch") {
    damageReduction += 0.06;
    resistances.fire = Math.min(0.85, resistances.fire + 0.10);
  } else if (player.activeTitle === "Grandmaster of Eldmere") {
    critChance += 0.05;
    critMultiplier += 0.2;
    damageReduction += 0.08;
    dodgeChance += 0.05;
  }

  // Active Lantern Sigils (The Ninth Oath system)
  const activeSigils = player.activeSigils ?? [];
  if (activeSigils.includes("sigil_cinder")) {
    attackPower += Math.floor(attackPower * 0.15) + 3;
    resistances.fire = Math.min(0.85, resistances.fire + 0.15);
  }
  if (activeSigils.includes("sigil_iron_ward")) {
    armorDefense += Math.floor(armorDefense * 0.25) + 5;
    damageReduction = Math.min(0.70, damageReduction + 0.08);
  }
  if (activeSigils.includes("sigil_sylvan_eye")) {
    rangedAccuracy += Math.floor(rangedAccuracy * 0.20) + 4;
    critChance += 0.08;
    dodgeChance = Math.min(0.40, dodgeChance + 0.05);
  }
  if (activeSigils.includes("sigil_astral_surge")) {
    magicSurge += Math.floor(magicSurge * 0.25) + 6;
    critChance += 0.05;
  }
  if (activeSigils.includes("sigil_ninth_oath")) {
    critChance += 0.10;
    critMultiplier += 0.3;
    damageReduction = Math.min(0.70, damageReduction + 0.10);
    dodgeChance = Math.min(0.40, dodgeChance + 0.06);
    resistances.fire = Math.min(0.85, resistances.fire + 0.15);
    resistances.void = Math.min(0.85, resistances.void + 0.15);
  }

  // Built Hero's Cottage furniture bonuses (zero when nothing is built)
  const cottage = getCottageBonuses(player);
  if (cottage.hasRepairStand) {
    armorDefense += 2;
  }
  if (cottage.hasDragonTrophy) {
    attackPower += Math.max(2, Math.floor(attackPower * 0.05));
    critChance += 0.02;
  }
  radianceRegen += cottage.radianceBonus;
  const rem = remnantBonuses((player as any).deepening ?? defaultDeepening());
  attackPower += rem.attackPower; armorDefense += rem.armorDefense;
  critChance += rem.critChance; critMultiplier += rem.critMultiplier;
  damageReduction = Math.min(0.70, damageReduction + rem.damageReduction);
  dodgeChance = Math.min(0.40, dodgeChance + rem.dodgeChance);
  radianceRegen += rem.radianceRegen;
  resistances.fire = Math.min(0.85, resistances.fire + rem.fireResist);
  resistances.void = Math.min(0.85, resistances.void + rem.voidResist);

  return {
    attackPower,
    meleeAccuracy,
    rangedAccuracy,
    magicSurge,
    armorDefense,
    critChance: Math.min(0.75, critChance),
    critMultiplier: Math.min(3.0, critMultiplier),
    damageReduction: Math.min(0.70, damageReduction),
    dodgeChance: Math.min(0.40, dodgeChance),
    radianceRegen,
    xpBonus: Math.min(0.25, xpBonus + rem.xpBonus),
    resistances,
  };
}

export function applyCrit(damage: number, stats: CombatStats, roll: number = Math.random()): { damage: number; crit: boolean } {
  if (damage <= 0) return { damage, crit: false };
  const isCrit = roll < stats.critChance;
  if (!isCrit) return { damage, crit: false };
  const critDmg = Math.max(damage + 2, Math.floor(damage * stats.critMultiplier));
  return { damage: critDmg, crit: true };
}

export function mitigateDamage(incomingDamage: number, stats: CombatStats, damageType?: string): number {
  if (incomingDamage <= 0) return 0;
  let mitigated = incomingDamage * (1 - stats.damageReduction);
  if (damageType && (stats.resistances as any)[damageType]) {
    mitigated *= (1 - (stats.resistances as any)[damageType]);
  }
  return Math.max(0, Math.round(mitigated)); // round: heavy mitigation can zero a 1, light cannot
}

export function getCharacterCombatStats(player: PlayerState): CombatStats {
  return deriveStats(player);
}


/**
 * Which attack style an enemy is actually weakest to, by its defence
 * bonuses (the same numbers the hit-chance formulas read). Returns null on
 * a tie — the old HUD defaulted every enemy to "Weak: melee", including
 * ones whose melee defence was their highest.
 */
export function weakestDefenceStyle(def: {
  defBonus?: number; rangedDefBonus?: number; magicDefBonus?: number;
}): "melee" | "ranged" | "magic" | null {
  const melee = def.defBonus ?? 0;
  // Spawn falls back to defBonus when a style bonus is omitted; match it.
  const ranged = def.rangedDefBonus ?? melee;
  const magic = def.magicDefBonus ?? melee;
  const styles = [["melee", melee], ["ranged", ranged], ["magic", magic]] as const;
  const lowest = Math.min(melee, ranged, magic);
  const winners = styles.filter(([, v]) => v === lowest);
  return winners.length === 1 ? winners[0][0] : null;
}
