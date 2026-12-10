// Deep loot / RNG system for Dungeon Quest.
//
// Pure module: no engine, DOM, or save-state imports. Every random function
// takes a seedable `rng: () => number` (returning [0, 1)) so tests and the
// integrator can reproduce any roll. Defaults to Math.random.
//
// POLICY (Google Play): every chance in this file is printed to the player
// verbatim (see formatChance / buildBestiary / casketOdds and LootUI.tsx).
// All loot is earned in-game only — coins/tokens are earned currency, there
// is no real-money purchase path for any drop, casket, or chest here, and
// nothing in this module may be sold for real money. All names are original.
//
// INTEGRATOR NOTES:
//  * BOSS_DROP_TABLES *replace* COMBAT_NPCS[id].dropTable for bosses (the old
//    tables drop pets/uniques at 5–35%, which leaves no chase). alwaysDrops
//    still apply. Non-boss NPCs keep their existing dropTable.
//  * rollKillLoot() is the single source of truth for a kill's loot and
//    buildBestiary() prints exactly the chances rollKillLoot() rolls.
//  * NEW_LOOT_ITEMS must be merged into ITEMS (data/items.ts) by the
//    integrator; until then getLootItem() resolves them from here.
//  * Affixed drops carry `affix` metadata; the current InventoryItem shape
//    (itemId + amount) cannot persist it — store affix data alongside the
//    inventory slot if affixed gear should survive a save.

import { COMBAT_NPCS } from "./data/gameConfig";
import { ITEMS } from "./data/items";
import type { ItemDefinition, ItemTier } from "./types";

export type Rng = () => number;

/** Deterministic mulberry32 RNG for tests / reproducible rolls. */
export function createSeededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rollQty = (q: number | [number, number], rng: Rng): number =>
  Array.isArray(q) ? q[0] + Math.floor(rng() * (q[1] - q[0] + 1)) : q;
export const qtyText = (q: number | [number, number]): string =>
  Array.isArray(q) ? `${q[0].toLocaleString()}–${q[1].toLocaleString()}` : `${q}`;

// ---------------------------------------------------------------------------
// Rarity tiers. Existing ItemTier has no EPIC; epic is a display/affix tier
// that maps back to RARE in ItemDefinition.tier until types.ts grows EPIC.
// ---------------------------------------------------------------------------
export type RarityId = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
export const RARITY_ORDER: RarityId[] = ["common", "uncommon", "rare", "epic", "legendary", "mythic"];

export interface RarityTier {
  id: RarityId;
  label: string;
  color: string;
  /** Ground-loot light beam presentation. height/width in tiles, 0 = none. */
  beam: { color: string; height: number; width: number; particles: number };
  /** Sound cue id for the integrator to map onto soundEngine (audio.ts). */
  soundCueId: string;
  /** Relative weight when rolling a rarity (affixed gear). Printed in UI. */
  dropWeight: number;
  itemTier: ItemTier;
  /** Multiplier applied to affix stat mods at this rarity. */
  affixScale: number;
  /** Number of affixes rolled onto gear of this rarity. */
  affixCount: number;
}

export const RARITY_TIERS: Record<RarityId, RarityTier> = {
  common:    { id: "common",    label: "Common",    color: "#C0B29F", beam: { color: "#C0B29F", height: 0,   width: 0,    particles: 0 },  soundCueId: "loot_common",    dropWeight: 1000, itemTier: "COMMON",    affixScale: 0,   affixCount: 0 },
  uncommon:  { id: "uncommon",  label: "Uncommon",  color: "#4CAF50", beam: { color: "#4CAF50", height: 0.6, width: 0.18, particles: 4 },  soundCueId: "loot_uncommon",  dropWeight: 400,  itemTier: "UNCOMMON",  affixScale: 1,   affixCount: 1 },
  rare:      { id: "rare",      label: "Rare",      color: "#2196F3", beam: { color: "#2196F3", height: 1.0, width: 0.24, particles: 8 },  soundCueId: "loot_rare",      dropWeight: 120,  itemTier: "RARE",      affixScale: 1.6, affixCount: 1 },
  epic:      { id: "epic",      label: "Epic",      color: "#AB47BC", beam: { color: "#AB47BC", height: 1.5, width: 0.32, particles: 14 }, soundCueId: "loot_epic",      dropWeight: 35,   itemTier: "RARE",      affixScale: 2.4, affixCount: 2 },
  legendary: { id: "legendary", label: "Legendary", color: "#FF9800", beam: { color: "#FF9800", height: 2.2, width: 0.42, particles: 22 }, soundCueId: "loot_legendary", dropWeight: 8,    itemTier: "LEGENDARY", affixScale: 3.5, affixCount: 2 },
  mythic:    { id: "mythic",    label: "Mythic",    color: "#FF1744", beam: { color: "#FF1744", height: 3.0, width: 0.55, particles: 36 }, soundCueId: "loot_mythic",    dropWeight: 1,    itemTier: "MYTHIC",    affixScale: 5,   affixCount: 3 },
};

export const rarityFromItemTier = (tier: ItemTier): RarityId =>
  tier === "MYTHIC" ? "mythic" : tier === "LEGENDARY" ? "legendary"
  : tier === "RARE" ? "rare" : tier === "UNCOMMON" ? "uncommon" : "common";

/** Printed odds helpers — the exact strings shown to players. */
export function percentText(chance: number): string {
  if (chance >= 1) return "100%";
  const pct = chance * 100;
  return `${pct >= 10 ? pct.toFixed(1) : pct >= 1 ? pct.toFixed(2) : pct.toFixed(3)}%`;
}
export function oneInText(chance: number): string {
  if (chance >= 1) return "Always";
  if (chance <= 0) return "Never";
  const n = 1 / chance;
  return `1/${n >= 100 ? Math.round(n).toLocaleString() : n.toFixed(n % 1 === 0 ? 0 : 1)}`;
}
export const formatChance = (chance: number): string =>
  chance >= 1 ? "Always (100%)" : `${oneInText(chance)} · ${percentText(chance)}`;

/** Mean kills to see one drop at this chance (geometric expectation). */
export const expectedKills = (chance: number): number => (chance > 0 ? 1 / chance : Infinity);
/** Kills needed for `confidence` (0..1) probability of at least one drop. */
export const killsForConfidence = (chance: number, confidence = 0.9): number =>
  chance >= 1 ? 1 : chance <= 0 ? Infinity : Math.ceil(Math.log(1 - confidence) / Math.log(1 - chance));

// ---------------------------------------------------------------------------
// New item definitions (integrator merges into ITEMS). Values are examine /
// kept-on-death ranking; see LOOT.md — chase items should not be shop-sellable
// at 60% of value or they become a coin fountain.
// ---------------------------------------------------------------------------
function newItem(
  id: string, name: string, examine: string, tier: ItemTier, value: number,
  opts: Partial<ItemDefinition> = {},
): ItemDefinition {
  return { id, name, examine, tier, value, iconEmoji: opts.iconEmoji ?? "✨", ...opts };
}

export const NEW_LOOT_ITEMS: Record<string, ItemDefinition> = Object.fromEntries([
  // Rare-table gems
  newItem("uncut_moonstone", "Uncut Moonstone", "A pale gem that glows faintly at night. Cut it for Crafting XP.", "UNCOMMON", 800, { iconEmoji: "🌙" }),
  newItem("uncut_dawnstone", "Uncut Dawnstone", "A warm amber gem, bright as first light.", "RARE", 4000, { iconEmoji: "🌅" }),
  newItem("uncut_voidstone", "Uncut Voidstone", "A gem so dark it seems to swallow the light around it.", "LEGENDARY", 25000, { iconEmoji: "🌌" }),
  // Boss chase uniques
  newItem("grimjaw_warbrand", "Grimjaw's Warbrand", "The goblin warlord's own notched blade. It hums before a fight.", "RARE", 180000, { slot: "WEAPON", attackSlash: 52, attackStab: 20, strengthBonus: 50, attackSpeedTicks: 4, levelRequirement: 40, skillRequirement: "Attack", iconEmoji: "🗡️" }),
  newItem("malakor_gravecaller", "Gravecaller Sceptre", "Malakor's sceptre. The dead lean closer when it is raised.", "RARE", 220000, { slot: "WEAPON", attackMagic: 18, magicDamageBonusPercent: 8, prayerBonus: 4, attackSpeedTicks: 4, levelRequirement: 45, skillRequirement: "Magic", iconEmoji: "🪄" }),
  newItem("magmaw_heartstone", "Magmaw's Heartstone", "A still-warm stone from the Titan's chest. It beats, slowly.", "LEGENDARY", 900000, { slot: "AMULET", strengthBonus: 6, prayerBonus: 3, defenceMagic: 10, iconEmoji: "🌋" }),
  newItem("ferron_anvilbrand", "Ferron's Anvilbrand", "Forged on the Obsidian Smith's own anvil, mid-battle.", "LEGENDARY", 1200000, { slot: "WEAPON", attackCrush: 96, strengthBonus: 98, attackSpeedTicks: 5, levelRequirement: 70, skillRequirement: "Attack", iconEmoji: "🔨" }),
  newItem("mossasaur_bloomstaff", "Bloomheart Staff", "A living staff cut from the Tree of Life. It flowers in spring.", "LEGENDARY", 1100000, { slot: "WEAPON", attackMagic: 22, magicDamageBonusPercent: 10, attackSpeedTicks: 4, levelRequirement: 70, skillRequirement: "Magic", iconEmoji: "🌸" }),
  newItem("voidtouched_blade", "Voidtouched Blade", "A blade the Chaos Wisp unmade and remade wrong, on purpose.", "LEGENDARY", 1500000, { slot: "WEAPON", attackSlash: 92, attackStab: 60, strengthBonus: 88, attackSpeedTicks: 4, levelRequirement: 70, skillRequirement: "Attack", iconEmoji: "🌌" }),
  newItem("venomara_fangdagger", "Venomara's Fang", "One of the Spider Queen's fangs, hafted. Still dripping.", "LEGENDARY", 1300000, { slot: "WEAPON", attackStab: 84, attackSlash: 40, strengthBonus: 78, attackSpeedTicks: 4, levelRequirement: 70, skillRequirement: "Attack", iconEmoji: "🕷️" }),
  newItem("ursalor_clawgauntlets", "Ursalor's Claw Gauntlets", "Gauntlets set with the Elder Bear's claws.", "LEGENDARY", 1000000, { slot: "GLOVES", attackSlash: 10, strengthBonus: 9, defenceBonus: 12, defenceMelee: 12, levelRequirement: 65, iconEmoji: "🐻" }),
  newItem("pet_graalor_pup", "Pet Graalor Pup", "A tiny war-pup with enormous opinions. (Click to summon/dismiss)", "MYTHIC", 5000000, { isPet: true, isConsumable: true, iconEmoji: "🐺" }),
  newItem("pet_zilvara_falcon", "Pet Zilvara Falcon", "A dawn-feathered falcon that circles your head. (Click to summon/dismiss)", "MYTHIC", 5000000, { isPet: true, isConsumable: true, iconEmoji: "🦅" }),
  // Casket uniques
  newItem("festival_hat", "Festival Hat", "A ridiculous, wonderful hat from a Brindle street festival.", "RARE", 60000, { slot: "HEAD", defenceBonus: 2, prayerBonus: 1, iconEmoji: "🎩" }),
  newItem("gilded_scimitar", "Gilded Scimitar", "A scimitar dipped in gold leaf. Ceremonial, but sharp.", "LEGENDARY", 800000, { slot: "WEAPON", attackSlash: 58, strengthBonus: 55, attackSpeedTicks: 4, levelRequirement: 45, skillRequirement: "Attack", iconEmoji: "✨" }),
].map((d) => [d.id, d]));

export function getLootItem(id: string): ItemDefinition {
  return NEW_LOOT_ITEMS[id] ?? ITEMS[id] ?? {
    id, name: id.replace(/_/g, " "), examine: "An unknown item.",
    tier: "COMMON", value: 1, iconEmoji: "📦",
  };
}
export const itemRarity = (id: string): RarityId => rarityFromItemTier(getLootItem(id).tier);

// ---------------------------------------------------------------------------
// Affixes. Mods use ItemDefinition bonus keys so they can be summed straight
// into equipment bonuses. minRarity gates the pool; weight is relative.
// ---------------------------------------------------------------------------
export type AffixMods = Partial<Record<
  "attackSlash" | "attackCrush" | "attackStab" | "attackRanged" | "attackMagic" |
  "strengthBonus" | "rangedStrengthBonus" | "magicDamageBonusPercent" |
  "defenceMelee" | "defenceRanged" | "defenceMagic" | "prayerBonus", number>>;

export interface Affix {
  id: string;
  name: string;
  kind: "prefix" | "suffix";
  mods: AffixMods;
  minRarity: RarityId;
  weight: number;
  appliesTo: "weapon" | "armour" | "any";
}

const affix = (id: string, name: string, kind: Affix["kind"], mods: AffixMods,
  minRarity: RarityId, appliesTo: Affix["appliesTo"], weight = 100): Affix =>
  ({ id, name, kind, mods, minRarity, appliesTo, weight });

export const AFFIXES: Affix[] = [
  // Prefixes
  affix("emberforged", "Emberforged", "prefix", { strengthBonus: 2 }, "uncommon", "weapon"),
  affix("frostbitten", "Frostbitten", "prefix", { attackStab: 2, defenceMagic: 1 }, "uncommon", "any"),
  affix("stormbound", "Stormbound", "prefix", { attackRanged: 2, rangedStrengthBonus: 1 }, "uncommon", "weapon"),
  affix("gravetouched", "Gravetouched", "prefix", { attackMagic: 2, prayerBonus: 1 }, "rare", "any"),
  affix("dawnlit", "Dawnlit", "prefix", { prayerBonus: 2, defenceMagic: 1 }, "uncommon", "armour"),
  affix("voidkissed", "Voidkissed", "prefix", { attackSlash: 3, magicDamageBonusPercent: 1 }, "epic", "weapon", 60),
  affix("thornwoven", "Thornwoven", "prefix", { defenceMelee: 3, defenceRanged: 2 }, "rare", "armour"),
  affix("runescarred", "Runescarred", "prefix", { attackMagic: 3 }, "rare", "weapon"),
  affix("bloodwarm", "Bloodwarm", "prefix", { strengthBonus: 3, attackCrush: 2 }, "epic", "weapon", 60),
  affix("starfallen", "Starfallen", "prefix", { attackMagic: 2, magicDamageBonusPercent: 2 }, "legendary", "any", 35),
  affix("mireborn", "Mireborn", "prefix", { defenceMelee: 2, defenceMagic: 2 }, "uncommon", "armour"),
  affix("gilded", "Gilded", "prefix", { prayerBonus: 1, attackSlash: 1, attackRanged: 1, attackMagic: 1 }, "rare", "any", 70),
  affix("hollowed", "Hollowed", "prefix", { attackCrush: 4, strengthBonus: 2 }, "mythic", "weapon", 20),
  // Suffixes
  affix("of_the_bear", "of the Bear", "suffix", { strengthBonus: 2, defenceMelee: 1 }, "uncommon", "any"),
  affix("of_embers", "of Embers", "suffix", { attackSlash: 2 }, "uncommon", "weapon"),
  affix("of_the_deep", "of the Deep", "suffix", { defenceMagic: 3, attackMagic: 1 }, "rare", "armour"),
  affix("of_thorns", "of Thorns", "suffix", { defenceRanged: 3 }, "uncommon", "armour"),
  affix("of_the_wisp", "of the Wisp", "suffix", { attackMagic: 2, rangedStrengthBonus: 1 }, "rare", "weapon"),
  affix("of_dawn", "of Dawn", "suffix", { prayerBonus: 2 }, "uncommon", "any"),
  affix("of_the_crypt", "of the Crypt", "suffix", { defenceMelee: 2, prayerBonus: 1 }, "rare", "armour"),
  affix("of_the_warlord", "of the Warlord", "suffix", { attackSlash: 2, attackCrush: 2, attackStab: 2 }, "epic", "weapon", 60),
  affix("of_the_tide", "of the Tide", "suffix", { attackRanged: 2, defenceRanged: 1 }, "uncommon", "any"),
  affix("of_the_hunt", "of the Hunt", "suffix", { rangedStrengthBonus: 2 }, "rare", "weapon"),
  affix("of_the_chapel", "of the Chapel", "suffix", { prayerBonus: 3, defenceMagic: 1 }, "epic", "armour", 60),
  affix("of_the_forge", "of the Forge", "suffix", { attackCrush: 3, defenceMelee: 1 }, "rare", "any"),
  affix("of_the_hollow", "of the Hollow", "suffix", { magicDamageBonusPercent: 2, attackMagic: 2 }, "legendary", "weapon", 35),
];
export const AFFIX_PREFIXES = AFFIXES.filter((a) => a.kind === "prefix");
export const AFFIX_SUFFIXES = AFFIXES.filter((a) => a.kind === "suffix");

/** Chance an eligible gear drop rolls affixes at all. Printed in UI/docs. */
export const AFFIX_DROP_CHANCE = 0.25;

/** Roll a rarity from RARITY_TIERS drop weights (optionally floored). */
export function rollRarity(rng: Rng = Math.random, minRarity: RarityId = "common"): RarityId {
  const pool = RARITY_ORDER.slice(RARITY_ORDER.indexOf(minRarity));
  const total = pool.reduce((s, r) => s + RARITY_TIERS[r].dropWeight, 0);
  let roll = rng() * total;
  for (const r of pool) { roll -= RARITY_TIERS[r].dropWeight; if (roll < 0) return r; }
  return pool[pool.length - 1];
}
/** Printed probability of each rarity when affixed gear rolls (floor: uncommon). */
export function affixRarityOdds(): { rarity: RarityId; chance: number }[] {
  const pool = RARITY_ORDER.slice(1);
  const total = pool.reduce((s, r) => s + RARITY_TIERS[r].dropWeight, 0);
  return pool.map((rarity) => ({
    rarity,
    chance: AFFIX_DROP_CHANCE * (RARITY_TIERS[rarity].dropWeight / total),
  }));
}

export interface AffixedItem {
  baseItemId: string;
  displayName: string;
  rarity: RarityId;
  color: string;
  affixes: Affix[];
  mods: AffixMods;
}

function pickWeighted<T extends { weight: number }>(pool: T[], rng: Rng): T | null {
  if (!pool.length) return null;
  let roll = rng() * pool.reduce((s, a) => s + a.weight, 0);
  for (const a of pool) { roll -= a.weight; if (roll < 0) return a; }
  return pool[pool.length - 1];
}

/**
 * Roll affixes onto a base item at a given rarity. `roll` is the seedable RNG.
 * Common gear is never affixed; counts/scales come from RARITY_TIERS.
 */
export function rollAffixedItem(baseItemId: string, rarity: RarityId, roll: Rng = Math.random): AffixedItem {
  const base = getLootItem(baseItemId);
  const tier = RARITY_TIERS[rarity];
  const isWeapon = base.slot === "WEAPON" || base.slot === "AMMO";
  const eligible = AFFIXES.filter((a) =>
    RARITY_ORDER.indexOf(a.minRarity) <= RARITY_ORDER.indexOf(rarity) &&
    (a.appliesTo === "any" || (isWeapon ? a.appliesTo === "weapon" : a.appliesTo === "armour")));
  const chosen: Affix[] = [];
  const used = new Set<string>();
  // First affix: prefix or suffix by coin flip; then alternate kinds so a
  // 2-affix item reads "Prefix Base of the Suffix", 3-affix adds one more.
  let wantKind: Affix["kind"] = roll() < 0.5 ? "prefix" : "suffix";
  for (let i = 0; i < tier.affixCount; i++) {
    const pool = eligible.filter((a) => a.kind === wantKind && !used.has(a.id));
    const pick = pickWeighted(pool.length ? pool : eligible.filter((a) => !used.has(a.id)), roll);
    if (!pick) break;
    chosen.push(pick); used.add(pick.id);
    wantKind = wantKind === "prefix" ? "suffix" : "prefix";
  }
  const mods: AffixMods = {};
  for (const a of chosen) {
    for (const [k, v] of Object.entries(a.mods) as [keyof AffixMods, number][]) {
      mods[k] = (mods[k] ?? 0) + Math.max(1, Math.round(v * tier.affixScale));
    }
  }
  const prefix = chosen.find((a) => a.kind === "prefix");
  const suffix = chosen.find((a) => a.kind === "suffix");
  const displayName = [prefix?.name, base.name, suffix?.name].filter(Boolean).join(" ");
  return { baseItemId, displayName, rarity, color: tier.color, affixes: chosen, mods };
}

// ---------------------------------------------------------------------------
// Drop tables. Chance entries roll independently; weighted entries pick one.
// ---------------------------------------------------------------------------
export interface LootEntry {
  itemId: string;
  /** Independent-roll probability (chance tables). */
  chance?: number;
  /** Relative weight (pick-one tables: rare table, caskets). */
  weight?: number;
  quantity: number | [number, number];
  /** Chase unique/pet — highlighted in UI, announced on drop. */
  chase?: boolean;
  rarity?: RarityId;
}
export interface LootDrop {
  itemId: string;
  quantity: number;
  rarity: RarityId;
  color: string;
  source: "always" | "table" | "rare-table" | "scroll" | "casket";
  chase: boolean;
  affix?: AffixedItem;
}

const e = (itemId: string, chance: number, quantity: number | [number, number] = 1, chase = false): LootEntry =>
  ({ itemId, chance, quantity, chase: chase || undefined });
const w = (itemId: string, weight: number, quantity: number | [number, number] = 1, chase = false): LootEntry =>
  ({ itemId, weight, quantity, chase: chase || undefined });

function toDrop(entry: LootEntry, source: LootDrop["source"], rng: Rng): LootDrop {
  const rarity = entry.rarity ?? itemRarity(entry.itemId);
  return {
    itemId: entry.itemId, quantity: rollQty(entry.quantity, rng), rarity,
    color: RARITY_TIERS[rarity].color, source, chase: !!entry.chase,
  };
}

/**
 * Roll a table. If entries carry `weight`, exactly one entry is picked
 * (probability = weight / total weight). If they carry `chance`, each entry
 * rolls independently. Mixed tables are treated as chance tables.
 */
export function rollDropTable(table: readonly LootEntry[], rng: Rng = Math.random): LootDrop[] {
  if (table.length && table.every((t) => t.weight !== undefined)) {
    const pick = pickWeighted([...table] as (LootEntry & { weight: number })[], rng);
    return pick ? [toDrop(pick, "table", rng)] : [];
  }
  const drops: LootDrop[] = [];
  for (const entry of table) {
    if (rng() < (entry.chance ?? 0)) drops.push(toDrop(entry, "table", rng));
  }
  return drops;
}

// ---------------------------------------------------------------------------
// Boss drop tables — replace COMBAT_NPCS dropTable for these ids. Chase
// uniques/pets sit at 1/128–1/512; mid gear and supplies stay generous so
// every kill still feels like loot. boss_verza / boss_graardor / boss_zilyana
// exist in zones/story but have no COMBAT_NPCS entry yet; their tables are
// ready for when the integrator gives them combat configs.
// ---------------------------------------------------------------------------
export const BOSS_NAMES: Record<string, { name: string; emoji: string; combatLevel: number }> = {
  boss_verza: { name: "Verza Thorne", emoji: "🩸", combatLevel: 1040 },
  boss_graardor: { name: "General Graalor", emoji: "🛡️", combatLevel: 624 },
  boss_zilyana: { name: "Commander Zilvara", emoji: "⚔️", combatLevel: 596 },
};

export const BOSS_DROP_TABLES: Record<string, LootEntry[]> = {
  boss_grimjaw: [
    e("coins", 1, [500, 2500]), e("bounty_tokens", 0.8, [5, 15]),
    e("steel_scimitar", 0.35), e("granite_maul", 1 / 32), e("cooked_shark", 0.4, [2, 5]),
    e("prayer_potion_4", 0.25), e("death_rune", 0.3, [10, 30]),
    e("grimjaw_warbrand", 1 / 128, 1, true), e("pet_goblin", 1 / 256, 1, true),
  ],
  boss_malakor: [
    e("coins", 1, [800, 3500]), e("death_rune", 0.75, [20, 60]), e("blood_rune", 0.5, [10, 30]),
    e("spirit_tongue_amulet", 0.25), e("prayer_potion_4", 0.3, [1, 2]), e("big_bones", 0.6, [2, 4]),
    e("malakor_gravecaller", 1 / 128, 1, true), e("pet_skeleton", 1 / 256, 1, true),
  ],
  boss_embermaw: [
    e("coins", 1, [5000, 20000]), e("bounty_tokens", 1, [15, 40]),
    e("dragon_scimitar", 1 / 24), e("dragon_plate_leggings", 1 / 48),
    e("cooked_shark", 0.5, [3, 6]), e("blood_rune", 0.4, [15, 40]), e("dragon_bones", 0.5, [1, 3]),
    e("ember_dragon_crest", 1 / 192, 1, true), e("pet_baby_dragon", 1 / 256, 1, true),
  ],
  boss_magmaw: [
    e("ember_tokens", 1, [8000, 16000]), e("emberkin_maul", 1 / 16), e("obsidian_shield", 1 / 16),
    e("cooked_shark", 0.6, [5, 10]), e("super_combat_potion", 0.3),
    e("magmaw_heartstone", 1 / 128, 1, true), e("pet_magmaw", 1 / 128, 1, true),
  ],
  boss_tekton: [
    e("coins", 1, [25000, 60000]), e("stamina_potion", 0.8, [2, 4]),
    e("swift_prayer_scroll", 1 / 64), e("steel_bar", 0.5, [10, 25]), e("blood_rune", 0.4, [30, 80]),
    e("ferron_anvilbrand", 1 / 256, 1, true),
  ],
  boss_mutadile: [
    e("coins", 1, [20000, 50000]), e("dawnlight_brew_4", 0.8, [3, 6]),
    e("mystic_prayer_scroll", 1 / 64), e("grimy_starwort", 0.35, [1, 3]), e("magic_seed", 1 / 32),
    e("mossasaur_bloomstaff", 1 / 256, 1, true),
  ],
  boss_ulm: [
    e("coins", 1, [150000, 500000]), e("blood_rune", 0.7, [50, 150]),
    e("dawnlight_brew_4", 0.6, [4, 8]), e("super_combat_potion", 0.4, [1, 2]),
    e("warpwood_bow", 1 / 384, 1, true), e("primordial_maul", 1 / 256, 1, true),
    e("starwoven_robe_top", 1 / 256, 1, true), e("starwoven_robe_bottom", 1 / 256, 1, true),
    e("starwoven_hat", 1 / 192, 1, true), e("pet_ulmlet", 1 / 512, 1, true),
  ],
  boss_chaos_wisp: [
    e("bounty_tokens", 1, [200, 600]), e("emberwilds_loot_key", 0.5),
    e("dragon_pickaxe", 1 / 64), e("blood_rune", 0.5, [40, 100]), e("death_rune", 0.6, [40, 100]),
    e("voidtouched_blade", 1 / 256, 1, true), e("pet_chaos_wisp", 1 / 384, 1, true),
  ],
  boss_venomara: [
    e("bounty_tokens", 1, [300, 800]), e("emberwilds_loot_key", 0.5),
    e("dragon_pickaxe", 1 / 64), e("ring_of_the_deities", 1 / 96), e("grimy_starwort", 0.4, [1, 2]),
    e("venomara_fangdagger", 1 / 256, 1, true), e("pet_venomara", 1 / 384, 1, true),
  ],
  boss_ursalor: [
    e("bounty_tokens", 1, [350, 900]), e("emberwilds_loot_key", 0.5),
    e("dragon_pickaxe", 1 / 64), e("cooked_shark", 0.6, [5, 10]), e("big_bones", 0.7, [3, 6]),
    e("ursalor_clawgauntlets", 1 / 256, 1, true), e("pet_ursalor", 1 / 384, 1, true),
  ],
  boss_verza: [
    e("coins", 1, [100000, 400000]), e("blood_rune", 0.7, [50, 150]),
    e("dawnlight_brew_4", 0.6, [4, 8]), e("ember_defender", 1 / 128, 1, true),
    e("sanguine_staff", 1 / 256, 1, true), e("scythe_of_thorne", 1 / 384, 1, true),
    e("pet_lil_thorn", 1 / 512, 1, true),
  ],
  boss_graardor: [
    e("coins", 1, [40000, 120000]), e("bounty_tokens", 0.8, [50, 150]),
    e("warbringer_chestplate", 1 / 64), e("warbringer_tassets", 1 / 64),
    e("cooked_shark", 0.6, [5, 10]), e("prayer_potion_4", 0.5, [2, 4]),
    e("warbringer_godblade", 1 / 256, 1, true), e("pet_graalor_pup", 1 / 384, 1, true),
  ],
  boss_zilyana: [
    e("coins", 1, [40000, 120000]), e("bounty_tokens", 0.8, [50, 150]),
    e("skywarden_crossbow", 1 / 96), e("blood_rune", 0.6, [40, 100]),
    e("dawnlight_brew_4", 0.5, [3, 6]), e("prayer_potion_4", 0.5, [2, 4]),
    e("dawnlight_godblade", 1 / 256, 1, true), e("pet_zilvara_falcon", 1 / 384, 1, true),
  ],
};
export const BOSS_IDS = Object.keys(BOSS_DROP_TABLES);

// ---------------------------------------------------------------------------
// Unique chase drops (12+), mapped to bosses / activities. baseItemId is the
// item that actually drops (must exist in ITEMS or NEW_LOOT_ITEMS).
// ---------------------------------------------------------------------------
export interface UniqueDrop {
  id: string;
  itemId: string;
  baseItemId: string;
  name: string;
  sourceId: string;
  sourceName: string;
  /** Per-kill / per-open chance, printed verbatim. */
  chance: number;
  rarity: RarityId;
}
const unique = (itemId: string, sourceId: string, sourceName: string, chance: number): UniqueDrop => ({
  id: `unique_${itemId}`, itemId, baseItemId: itemId, name: getLootItem(itemId).name,
  sourceId, sourceName, chance, rarity: itemRarity(itemId),
});

export const UNIQUE_DROPS: UniqueDrop[] = [
  unique("grimjaw_warbrand", "boss_grimjaw", "Grimjaw, the Goblin Warlord", 1 / 128),
  unique("malakor_gravecaller", "boss_malakor", "Malakor, the Skeletal Warlord", 1 / 128),
  unique("ember_dragon_crest", "boss_embermaw", "Embermaw the Green Dragon", 1 / 192),
  unique("magmaw_heartstone", "boss_magmaw", "Magmaw the Titan (Ember Caves)", 1 / 128),
  unique("ferron_anvilbrand", "boss_tekton", "Ferron the Obsidian Smith", 1 / 256),
  unique("mossasaur_bloomstaff", "boss_mutadile", "Mossasaur & Tree of Life", 1 / 256),
  unique("warpwood_bow", "boss_ulm", "The Great Ulm", 1 / 384),
  unique("primordial_maul", "boss_ulm", "The Great Ulm", 1 / 256),
  unique("starwoven_robe_top", "boss_ulm", "The Great Ulm", 1 / 256),
  unique("voidtouched_blade", "boss_chaos_wisp", "Chaos Wisp", 1 / 256),
  unique("venomara_fangdagger", "boss_venomara", "Venomara the Spider Queen", 1 / 256),
  unique("ursalor_clawgauntlets", "boss_ursalor", "Ursalor the Elder Bear", 1 / 256),
  unique("scythe_of_thorne", "boss_verza", "Verza Thorne (Theatre of Thorns)", 1 / 384),
  unique("sanguine_staff", "boss_verza", "Verza Thorne (Theatre of Thorns)", 1 / 256),
  unique("ember_defender", "boss_verza", "Verza Thorne (Theatre of Thorns)", 1 / 128),
  unique("warbringer_godblade", "boss_graardor", "General Graalor", 1 / 256),
  unique("dawnlight_godblade", "boss_zilyana", "Commander Zilvara", 1 / 256),
  unique("dragon_pickaxe", "emberwilds_bosses", "Emberwilds bosses (Wisp / Venomara / Ursalor)", 1 / 64),
  unique("trailblazer_boots", "casket_medium", "Medium reward casket (per roll)", 1 / 1000),
  unique("gilded_scimitar", "casket_hard", "Hard reward casket (per roll)", 5 / 1000),
  unique("first_age_bow", "casket_master", "Master reward casket (per roll)", 1 / 1000),
  unique("festival_hat", "casket_easy", "Easy reward casket (per roll)", 5 / 1000),
];

// ---------------------------------------------------------------------------
// Universal rare-drop table (gem-table style). Access roll first, then one
// weighted pick. Effective chance = access × weight/total — printed as such.
// ---------------------------------------------------------------------------
export const RARE_TABLE_ACCESS = { normal: 1 / 128, boss: 1 / 32 } as const;
export const RARE_DROP_TABLE: LootEntry[] = [
  w("coins", 300, [1000, 10000]),
  w("uncut_moonstone", 220),
  w("nature_rune", 120, [10, 30]),
  w("law_rune", 100, [10, 30]),
  w("death_rune", 80, [15, 40]),
  w("uncut_dawnstone", 60),
  w("blood_rune", 50, [10, 25]),
  w("dragonstone", 30),
  w("uncut_voidstone", 25),
  w("onyx", 10, 1, true),
  w("starwort_seed", 5, 1, true),
]; // weights sum to 1000
export const rareTableTotalWeight = () => RARE_DROP_TABLE.reduce((s, t) => s + (t.weight ?? 0), 0);
export const rareTableChance = (entry: LootEntry, isBoss: boolean): number =>
  (isBoss ? RARE_TABLE_ACCESS.boss : RARE_TABLE_ACCESS.normal) * ((entry.weight ?? 0) / rareTableTotalWeight());

// ---------------------------------------------------------------------------
// Riddle-scroll drops → reward caskets. Scrolls are earned from kills (below)
// and quests only; caskets are earned by completing the scroll's trail.
// Neither is ever sold for real money or earned currency.
// ---------------------------------------------------------------------------
export type CasketTierId = "easy" | "medium" | "hard" | "master";
export function scrollDropFor(npcId: string): { itemId: string; tier: CasketTierId; chance: number } {
  const level = COMBAT_NPCS[npcId]?.combatLevel ?? BOSS_NAMES[npcId]?.combatLevel ?? 1;
  const isBoss = npcId in BOSS_DROP_TABLES;
  if (level >= 300) return { itemId: "riddle_scroll_master", tier: "master", chance: 1 / 256 };
  if (isBoss || level >= 80) return { itemId: "riddle_scroll_hard", tier: "hard", chance: 1 / 192 };
  if (level >= 20) return { itemId: "riddle_scroll_medium", tier: "medium", chance: 1 / 192 };
  return { itemId: "riddle_scroll_easy", tier: "easy", chance: 1 / 160 };
}

export interface CasketDef {
  id: CasketTierId;
  label: string;
  scrollItemId: string;
  casketItemId: string;
  /** Weighted reward rolls per casket open. */
  rolls: number;
  guaranteedCoins: [number, number];
  rewardTable: LootEntry[]; // weights sum to 1000
  earnedVia: string;
}
export const CASKETS: Record<CasketTierId, CasketDef> = {
  easy: {
    id: "easy", label: "Easy", scrollItemId: "riddle_scroll_easy", casketItemId: "reward_casket_easy",
    rolls: 2, guaranteedCoins: [1000, 5000],
    earnedVia: "Easy riddle scrolls drop from low-level monsters (1/160) and quests; finish the trail to earn the casket.",
    rewardTable: [
      w("coins", 350, [500, 3000]), w("air_rune", 150, [50, 150]), w("cooked_shark", 120, [3, 8]),
      w("uncut_moonstone", 100), w("nature_rune", 80, [10, 25]), w("prayer_potion_4", 70),
      w("steel_scimitar", 50), w("uncut_dawnstone", 40), w("dragon_scimitar", 20),
      w("festival_hat", 5, 1, true), w("coins", 15, [10000, 25000]),
    ],
  },
  medium: {
    id: "medium", label: "Medium", scrollItemId: "riddle_scroll_medium", casketItemId: "reward_casket_medium",
    rolls: 3, guaranteedCoins: [5000, 20000],
    earnedVia: "Medium riddle scrolls drop from mid-level monsters (1/192) and quests; finish the trail to earn the casket.",
    rewardTable: [
      w("coins", 323, [2000, 10000]), w("death_rune", 140, [20, 60]), w("cooked_shark", 110, [5, 15]),
      w("uncut_dawnstone", 100), w("prayer_potion_4", 90, [1, 3]), w("blood_rune", 80, [10, 30]),
      w("dragonstone", 60), w("granite_maul", 40), w("dragon_scimitar", 30),
      w("uncut_voidstone", 16), w("trailblazer_boots", 1, 1, true), w("coins", 10, [50000, 100000]),
    ],
  },
  hard: {
    id: "hard", label: "Hard", scrollItemId: "riddle_scroll_hard", casketItemId: "reward_casket_hard",
    rolls: 3, guaranteedCoins: [20000, 75000],
    earnedVia: "Hard riddle scrolls drop from bosses and high-level monsters (1/192) and quests; finish the trail to earn the casket.",
    rewardTable: [
      w("coins", 300, [10000, 50000]), w("blood_rune", 140, [30, 80]), w("cooked_shark", 100, [10, 25]),
      w("dragonstone", 90), w("prayer_potion_4", 80, [2, 5]), w("super_combat_potion", 70),
      w("uncut_voidstone", 60), w("dawnlight_rune_plate", 35), w("wildheart_rune_plate", 35),
      w("duskfire_rune_plate", 35), w("onyx", 20), w("dragon_plate_armor", 20),
      w("gilded_scimitar", 5, 1, true), w("coins", 10, [200000, 400000]),
    ],
  },
  master: {
    id: "master", label: "Master", scrollItemId: "riddle_scroll_master", casketItemId: "reward_casket_master",
    rolls: 4, guaranteedCoins: [75000, 250000],
    earnedVia: "Master riddle scrolls drop from raid/endgame bosses (1/256) and quests; finish the trail to earn the casket.",
    rewardTable: [
      w("coins", 280, [50000, 200000]), w("blood_rune", 130, [50, 150]), w("onyx", 90),
      w("uncut_voidstone", 90), w("super_combat_potion", 80, [1, 3]), w("dawnlight_brew_4", 80, [2, 5]),
      w("dragonstone", 70, [1, 3]), w("starwort_seed", 50), w("magic_seed", 40),
      w("first_age_plate_armor", 1, 1, true), w("first_age_plate_leggings", 1, 1, true),
      w("first_age_full_helmet", 1, 1, true), w("first_age_bow", 1, 1, true),
      w("coins", 86, [500000, 1000000]),
    ],
  },
};
export const CASKET_TIERS = Object.values(CASKETS);

/** Printed per-roll and per-casket odds for every casket reward. */
export function casketOdds(tier: CasketTierId) {
  const def = CASKETS[tier];
  const total = def.rewardTable.reduce((s, t) => s + (t.weight ?? 0), 0);
  return def.rewardTable.map((entry) => {
    const perRoll = (entry.weight ?? 0) / total;
    return {
      entry, itemId: entry.itemId, name: getLootItem(entry.itemId).name,
      quantity: entry.quantity, chase: !!entry.chase, perRoll,
      perCasket: 1 - Math.pow(1 - perRoll, def.rolls),
    };
  });
}

const avgQty = (q: number | [number, number]) => (Array.isArray(q) ? (q[0] + q[1]) / 2 : q);
/** Expected coin value of opening one casket (item values × printed odds). */
export function casketExpectedValue(tier: CasketTierId): number {
  const def = CASKETS[tier];
  const total = def.rewardTable.reduce((s, t) => s + (t.weight ?? 0), 0);
  const perRoll = def.rewardTable.reduce((s, t) =>
    s + ((t.weight ?? 0) / total) * avgQty(t.quantity) * getLootItem(t.itemId).value, 0);
  return avgQty(def.guaranteedCoins) + def.rolls * perRoll;
}

/** Expected *coin* payout only (excludes item value) — the inflation number. */
export function casketCoinExpectedValue(tier: CasketTierId): number {
  const def = CASKETS[tier];
  const total = def.rewardTable.reduce((s, t) => s + (t.weight ?? 0), 0);
  const perRoll = def.rewardTable
    .filter((t) => t.itemId === "coins")
    .reduce((s, t) => s + ((t.weight ?? 0) / total) * avgQty(t.quantity), 0);
  return avgQty(def.guaranteedCoins) + def.rolls * perRoll;
}

/** Open a casket: guaranteed coins + `rolls` weighted reward picks. */
export function openCasket(tier: CasketTierId, rng: Rng = Math.random): LootDrop[] {
  const def = CASKETS[tier];
  const drops: LootDrop[] = [{
    itemId: "coins", quantity: rollQty(def.guaranteedCoins, rng),
    rarity: "common", color: RARITY_TIERS.common.color, source: "casket", chase: false,
  }];
  for (let i = 0; i < def.rolls; i++) {
    for (const d of rollDropTable(def.rewardTable, rng)) drops.push({ ...d, source: "casket" });
  }
  return mergeDrops(drops);
}

// ---------------------------------------------------------------------------
// Kill loot — the single roll the integrator calls on NPC death.
// ---------------------------------------------------------------------------
function mergeDrops(drops: LootDrop[]): LootDrop[] {
  const out: LootDrop[] = [];
  for (const d of drops) {
    const existing = !d.affix && out.find((o) => o.itemId === d.itemId && !o.affix && o.source === d.source);
    if (existing) existing.quantity += d.quantity;
    else out.push({ ...d });
  }
  return out;
}

export interface KillLootOptions {
  includeRareTable?: boolean; // default true
  includeScroll?: boolean;     // default true
  affixGear?: boolean;         // default true
}

export function rollKillLoot(npcId: string, rng: Rng = Math.random, opts: KillLootOptions = {}): LootDrop[] {
  const config = COMBAT_NPCS[npcId];
  const bossTable = BOSS_DROP_TABLES[npcId];
  if (!config && !bossTable) return [];
  const drops: LootDrop[] = [];

  for (const itemId of config?.alwaysDrops ?? []) {
    drops.push(toDrop({ itemId, chance: 1, quantity: 1 }, "always", rng));
  }
  // Bosses: deep-loot table replaces the legacy dropTable. Others: legacy.
  const table: LootEntry[] = bossTable ?? (config?.dropTable ?? []).map((d) => ({
    itemId: d.itemId, chance: d.chance, quantity: [d.qtyMin, d.qtyMax] as [number, number],
    chase: d.isRare || undefined,
  }));
  drops.push(...rollDropTable(table, rng));

  if (opts.includeRareTable !== false) {
    const access = bossTable ? RARE_TABLE_ACCESS.boss : RARE_TABLE_ACCESS.normal;
    if (rng() < access) {
      for (const d of rollDropTable(RARE_DROP_TABLE, rng)) drops.push({ ...d, source: "rare-table" });
    }
  }
  if (opts.includeScroll !== false) {
    const scroll = scrollDropFor(npcId);
    if (rng() < scroll.chance) {
      drops.push(toDrop({ itemId: scroll.itemId, chance: scroll.chance, quantity: 1 }, "scroll", rng));
    }
  }
  if (opts.affixGear !== false) {
    for (const drop of drops) {
      const def = getLootItem(drop.itemId);
      const eligible = !!def.slot && !def.isPet && !drop.chase && drop.quantity === 1;
      if (eligible && rng() < AFFIX_DROP_CHANCE) {
        const rarity = rollRarity(rng, "uncommon");
        drop.affix = rollAffixedItem(drop.itemId, rarity, rng);
        drop.rarity = rarity;
        drop.color = RARITY_TIERS[rarity].color;
      }
    }
  }
  return mergeDrops(drops);
}

// ---------------------------------------------------------------------------
// Collection log model. State is the existing player.treasureAlbum record
// (itemId -> count obtained); arrays/Sets of ids are also accepted.
// ---------------------------------------------------------------------------
export interface CollectionCategory {
  id: string; name: string; emoji: string; itemIds: string[];
}
export const COLLECTION_CATEGORIES: CollectionCategory[] = [
  { id: "boss_uniques", name: "Boss Uniques", emoji: "👑",
    itemIds: UNIQUE_DROPS.filter((u) => u.sourceId.startsWith("boss_")).map((u) => u.itemId) },
  { id: "pets", name: "Pet Followers", emoji: "🐾",
    itemIds: ["pet_goblin", "pet_skeleton", "pet_baby_dragon", "pet_magmaw", "pet_ulmlet",
      "pet_chaos_wisp", "pet_venomara", "pet_ursalor", "pet_lil_thorn", "pet_graalor_pup", "pet_zilvara_falcon"] },
  { id: "raid_relics", name: "Raid Relics", emoji: "🐉",
    itemIds: ["warpwood_bow", "primordial_maul", "starwoven_hat", "starwoven_robe_top",
      "starwoven_robe_bottom", "scythe_of_thorne", "sanguine_staff", "ember_defender",
      "swift_prayer_scroll", "mystic_prayer_scroll"] },
  { id: "casket_rewards", name: "Casket Rewards", emoji: "🧰",
    itemIds: ["festival_hat", "trailblazer_boots", "gilded_scimitar", "dawnlight_rune_plate",
      "wildheart_rune_plate", "duskfire_rune_plate", "first_age_plate_armor",
      "first_age_plate_leggings", "first_age_full_helmet", "first_age_bow"] },
  { id: "rare_gems", name: "Rare-Table Gems", emoji: "💎",
    itemIds: ["uncut_moonstone", "uncut_dawnstone", "uncut_voidstone", "dragonstone", "onyx"] },
  { id: "emberwilds", name: "Emberwilds", emoji: "🌌",
    itemIds: ["dragon_pickaxe", "ring_of_the_deities", "voidtouched_blade", "emberwilds_loot_key"] },
];

export type CollectionState = Record<string, number> | readonly string[] | ReadonlySet<string> | null | undefined;
const obtainedSet = (state: CollectionState): Set<string> =>
  !state ? new Set()
  : state instanceof Set || Array.isArray(state) ? new Set(state as Iterable<string>)
  : new Set(Object.entries(state).filter(([, n]) => n > 0).map(([id]) => id));

export function collectionCompletion(state: CollectionState) {
  const obtained = obtainedSet(state);
  const categories = COLLECTION_CATEGORIES.map((cat) => {
    const got = cat.itemIds.filter((id) => obtained.has(id)).length;
    return { ...cat, obtained: got, total: cat.itemIds.length,
      percent: cat.itemIds.length ? (got / cat.itemIds.length) * 100 : 100 };
  });
  // Total dedupes items that appear in more than one category.
  const all = new Set(COLLECTION_CATEGORIES.flatMap((c) => c.itemIds));
  const gotTotal = [...all].filter((id) => obtained.has(id)).length;
  return {
    categories, obtained: gotTotal, total: all.size,
    percent: all.size ? (gotTotal / all.size) * 100 : 100,
  };
}

// ---------------------------------------------------------------------------
// Bestiary view-model: exactly the chances rollKillLoot() rolls, printed.
// ---------------------------------------------------------------------------
export interface BestiaryDrop {
  itemId: string; name: string; emoji: string; rarity: RarityId; color: string;
  chance: number; percentText: string; oneInText: string; quantityText: string;
  source: LootDrop["source"]; chase: boolean; isPet: boolean;
  expectedKills: number;
}
export interface BestiaryEntry {
  npcId: string; name: string; emoji: string; combatLevel: number; isBoss: boolean;
  drops: BestiaryDrop[];
}

export function buildBestiary(npcId: string): BestiaryEntry | null {
  const config = COMBAT_NPCS[npcId];
  const bossTable = BOSS_DROP_TABLES[npcId];
  if (!config && !bossTable) return null;
  const isBoss = !!bossTable || !!config?.isBoss;
  const rows: BestiaryDrop[] = [];
  const push = (itemId: string, chance: number, quantity: number | [number, number],
    source: LootDrop["source"], chase = false) => {
    const def = getLootItem(itemId);
    const rarity = itemRarity(itemId);
    rows.push({
      itemId, name: def.name, emoji: def.iconEmoji, rarity, color: RARITY_TIERS[rarity].color,
      chance, percentText: percentText(chance), oneInText: oneInText(chance),
      quantityText: qtyText(quantity), source, chase, isPet: !!def.isPet,
      expectedKills: expectedKills(chance),
    });
  };
  for (const itemId of config?.alwaysDrops ?? []) push(itemId, 1, 1, "always");
  if (bossTable) {
    for (const t of bossTable) push(t.itemId, t.chance ?? 0, t.quantity, "table", !!t.chase);
  } else {
    for (const d of config?.dropTable ?? []) push(d.itemId, d.chance, [d.qtyMin, d.qtyMax], "table", !!d.isRare);
  }
  for (const t of RARE_DROP_TABLE) push(t.itemId, rareTableChance(t, isBoss), t.quantity, "rare-table", !!t.chase);
  const scroll = scrollDropFor(npcId);
  push(scroll.itemId, scroll.chance, 1, "scroll");
  rows.sort((a, b) => b.chance - a.chance);
  return {
    npcId,
    name: config?.name ?? BOSS_NAMES[npcId]?.name ?? npcId,
    emoji: config?.emoji ?? BOSS_NAMES[npcId]?.emoji ?? "❓",
    combatLevel: config?.combatLevel ?? BOSS_NAMES[npcId]?.combatLevel ?? 0,
    isBoss, drops: rows,
  };
}

/** Every combat NPC + table-only bosses, bosses first then by combat level. */
export function buildAllBestiary(): BestiaryEntry[] {
  const ids = new Set([...Object.keys(COMBAT_NPCS), ...BOSS_IDS]);
  return [...ids]
    .map((id) => buildBestiary(id))
    .filter((b): b is BestiaryEntry => !!b)
    .sort((a, b) => Number(b.isBoss) - Number(a.isBoss) || a.combatLevel - b.combatLevel);
}
