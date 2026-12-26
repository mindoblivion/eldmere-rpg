// Eldmere Deepening (Lane A, 2026-12-26): scaled Expedition Keys +
// Boss Remnants. Standalone pure module — no imports, no DOM, no RNG,
// no clock. Every number a player sees interpolates from the constants
// and formulas in this file (the kindled.ts one-constants-home rule).
//
// Design fences, from the base-tree audit (see INTEGRATION.md):
//  * Depth 1 is exactly today's game: x1.00 stats, no affixes, base
//    chest rewards. Existing routes that never touch a key are unchanged.
//  * Affixes only touch spawn stats or chest rewards, never the tick
//    loop, so integration is spawn-time + chest-time only.
//  * Unique/pet drop odds NEVER scale with depth or grade. The base
//    chest functions already protect the printed bestiary odds
//    (finishRaidAndReward / finishThornsRaid / openCryptChest); depth
//    scales coins and supplies only.
//  * A failed or abandoned run never lowers a key. Grades raise keys;
//    nothing takes them down.
//  * Save shape is one add-only field (`deepening` on the player),
//    sanitized by sanitizeDeepening, tolerant of old/corrupt saves and
//    of unknown future keys (the sanitizeSideways precedent).

// ---------------------------------------------------------------------------
// Expedition Keys: depths
// ---------------------------------------------------------------------------

export const MAX_DEPTH = 10;
export const MIN_DEPTH = 1;

/** Per depth above 1: +30% enemy HP. Depth 10 = x3.70 HP. */
export const HP_MULT_PER_DEPTH = 0.30;
/** Per depth above 1: +7% enemy max hit (gentle: boss max hits already
 *  approach a 99-Hitpoints hero's pool; telegraphs stay dodgeable). */
export const MAXHIT_MULT_PER_DEPTH = 0.07;
/** Per depth above 1: +2 to every defence bonus. Depth 10 = +18. */
export const DEF_ADD_PER_DEPTH = 2;
/** Per depth above 1: +5 displayed combat levels. */
export const LEVEL_ADD_PER_DEPTH = 5;
/** Per depth above 1: +25% chest coins. Depth 10 = x3.25 before grade. */
export const REWARD_MULT_PER_DEPTH = 0.25;
/** +1 Dawnlight Brew and +1 Super Battle Potion per this many depths. */
export const SUPPLY_STEP_DEPTHS = 3;

export type ExpeditionId =
  | "chambers_of_the_deep"
  | "theatre_of_thorns"
  | "sunken_crypts";

export interface ExpeditionDef {
  id: ExpeditionId;
  name: string;
  /** Zone id the run is fought in (identical to id today). */
  zoneId: string;
  /** What must fall to clear, in plain words for the key dialog. */
  clearText: string;
  /** Grade par time at Depth 1, in ticks (1 tick = 0.6s). Scales with
   *  the depth HP multiplier so grades stay reachable as HP grows. */
  parTicks: number;
  /** Chest coins at Depth 1, grade C — mirrors the base chest exactly:
   *  Chambers min(250000, 44500 raid points x 5) = 222,500; Thorns
   *  50,000; Crypts 0 guaranteed (its 1/8 item roll is untouched). */
  baseCoins: number;
  /** Crypts only: guaranteed bonus coins per depth above 1 (x grade),
   *  because its base chest has no guaranteed coins to multiply. */
  bonusCoinsPerDepth: number;
  baseBrew: number;
  baseSuperPotion: number;
}

export const EXPEDITIONS: ExpeditionDef[] = [
  {
    id: "chambers_of_the_deep", name: "Chambers of the Deep",
    zoneId: "chambers_of_the_deep",
    clearText: "Defeat Ferron, Mossasaur and the Great Ulm, then claim the spoils chest.",
    parTicks: 900, baseCoins: 222_500, bonusCoinsPerDepth: 0,
    baseBrew: 5, baseSuperPotion: 3,
  },
  {
    id: "theatre_of_thorns", name: "Theatre of Thorns",
    zoneId: "theatre_of_thorns",
    clearText: "Defeat Verza Thorne, then claim the sanguine chest.",
    parTicks: 360, baseCoins: 50_000, bonusCoinsPerDepth: 0,
    baseBrew: 4, baseSuperPotion: 2,
  },
  {
    id: "sunken_crypts", name: "Sunken Crypts",
    zoneId: "sunken_crypts",
    clearText: "Defeat all six Crypt Wardens, then open the rewards chest.",
    parTicks: 240, baseCoins: 0, bonusCoinsPerDepth: 7_500,
    baseBrew: 0, baseSuperPotion: 0,
  },
];

const EXPEDITION_BY_ID = new Map<string, ExpeditionDef>(
  EXPEDITIONS.map((e) => [e.id, e]),
);

export function isExpeditionId(v: unknown): v is ExpeditionId {
  return typeof v === "string" && EXPEDITION_BY_ID.has(v);
}

export function expeditionDef(id: ExpeditionId): ExpeditionDef {
  return EXPEDITION_BY_ID.get(id) as ExpeditionDef;
}

export function clampDepth(v: unknown): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : MIN_DEPTH;
  return Math.min(MAX_DEPTH, Math.max(MIN_DEPTH, n));
}

export interface DepthScaling {
  depth: number;
  hpMult: number;
  maxHitMult: number;
  defAdd: number;
  levelAdd: number;
  rewardMult: number;
}

export function depthScaling(depth: number): DepthScaling {
  const d = clampDepth(depth);
  const above = d - 1;
  return {
    depth: d,
    hpMult: 1 + HP_MULT_PER_DEPTH * above,
    maxHitMult: 1 + MAXHIT_MULT_PER_DEPTH * above,
    defAdd: DEF_ADD_PER_DEPTH * above,
    levelAdd: LEVEL_ADD_PER_DEPTH * above,
    rewardMult: 1 + REWARD_MULT_PER_DEPTH * above,
  };
}

// ---------------------------------------------------------------------------
// Printed affixes (deterministic per expedition + depth: no hidden roll,
// the same affixes every attempt at that depth, shown before entry)
// ---------------------------------------------------------------------------

export type AffixId =
  | "ironhide" | "heavy_hands" | "warded" | "swift"
  | "unbowed" | "keen" | "gilded" | "stocked";

export interface AffixDef {
  id: AffixId;
  name: string;
  /** One plain line, printed on the key before entry. */
  printed: string;
  hpMult?: number;
  maxHitMult?: number;
  defAdd?: number;
  /** Ticks subtracted from attack speed (floor MIN_ATTACK_SPEED_TICKS). */
  attackSpeedDelta?: number;
  /** Multiplier on the boss poise pool. */
  poiseMult?: number;
  aggroAdd?: number;
  coinMult?: number;
  supplyAdd?: number;
}

export const MIN_ATTACK_SPEED_TICKS = 3;

export const AFFIXES: AffixDef[] = [
  { id: "ironhide", name: "Ironhide", printed: "Enemies have +15% Hitpoints.", hpMult: 1.15 },
  { id: "heavy_hands", name: "Heavy Hands", printed: "Enemies hit +10% harder (max hit).", maxHitMult: 1.10 },
  { id: "warded", name: "Warded", printed: "Enemies have +10 to all defence bonuses.", defAdd: 10 },
  { id: "swift", name: "Swift", printed: "Enemies attack 1 tick faster (never faster than every 3 ticks).", attackSpeedDelta: -1 },
  { id: "unbowed", name: "Unbowed", printed: "Boss poise bars are 50% larger.", poiseMult: 1.5 },
  { id: "keen", name: "Keen", printed: "Enemies notice you from 2 tiles farther away.", aggroAdd: 2 },
  { id: "gilded", name: "Gilded", printed: "The chest pays +25% coins.", coinMult: 1.25 },
  { id: "stocked", name: "Stocked", printed: "The chest holds +1 Dawnlight Brew and +1 Super Battle Potion.", supplyAdd: 1 },
];

const AFFIX_BY_ID = new Map<string, AffixDef>(AFFIXES.map((a) => [a.id, a]));

export function affixDef(id: AffixId): AffixDef {
  return AFFIX_BY_ID.get(id) as AffixDef;
}

/** Depth 1: none (today's game). 2-3: 1. 4-6: 2. 7-9: 3. 10: 4. */
export function affixCountForDepth(depth: number): number {
  const d = clampDepth(depth);
  if (d <= 1) return 0;
  if (d <= 3) return 1;
  if (d <= 6) return 2;
  if (d <= 9) return 3;
  return 4;
}

/**
 * The affixes printed on a key: a fixed rotation through AFFIXES,
 * offset per expedition and depth. Deterministic, no repeats within a
 * depth, identical on every attempt — learnable, never a surprise roll.
 */
export function affixesFor(id: ExpeditionId, depth: number): AffixDef[] {
  const d = clampDepth(depth);
  const count = affixCountForDepth(d);
  if (count === 0) return [];
  const expeditionIndex = EXPEDITIONS.findIndex((e) => e.id === id);
  const start = (expeditionIndex * 3 + (d - 2)) % AFFIXES.length;
  const out: AffixDef[] = [];
  for (let i = 0; i < count; i++) out.push(AFFIXES[(start + i) % AFFIXES.length]);
  return out;
}

// ---------------------------------------------------------------------------
// Spawn scaling (pure: base stats in, scaled stats out)
// ---------------------------------------------------------------------------

export interface ScalableStats {
  hp: number;
  maxHit: number;
  combatLevel: number;
  attackSpeed: number;
  defBonus: number;
  rangedDefBonus: number;
  magicDefBonus: number;
  aggroRange: number;
}

export interface ScaledStats extends ScalableStats {
  /** Multiply the boss poise pool by this at spawn (Unbowed). */
  poiseMult: number;
}

/**
 * Scale one expedition enemy. Depth 1 with no affixes returns the base
 * stats unchanged. HP/max hit round up so scaling never rounds a boss
 * back down to its base; a 0 max hit stays 0.
 */
export function scaleExpeditionStats(
  base: ScalableStats,
  depth: number,
  affixes: AffixDef[] = [],
): ScaledStats {
  const s = depthScaling(depth);
  let hpMult = s.hpMult;
  let maxHitMult = s.maxHitMult;
  let defAdd = s.defAdd;
  let speedDelta = 0;
  let aggroAdd = 0;
  let poiseMult = 1;
  for (const a of affixes) {
    if (a.hpMult) hpMult *= a.hpMult;
    if (a.maxHitMult) maxHitMult *= a.maxHitMult;
    if (a.defAdd) defAdd += a.defAdd;
    if (a.attackSpeedDelta) speedDelta += a.attackSpeedDelta;
    if (a.aggroAdd) aggroAdd += a.aggroAdd;
    if (a.poiseMult) poiseMult *= a.poiseMult;
  }
  return {
    hp: Math.max(1, Math.ceil(base.hp * hpMult)),
    maxHit: base.maxHit > 0 ? Math.max(1, Math.ceil(base.maxHit * maxHitMult)) : 0,
    combatLevel: base.combatLevel + s.levelAdd,
    attackSpeed: Math.max(MIN_ATTACK_SPEED_TICKS, base.attackSpeed + speedDelta),
    defBonus: base.defBonus + defAdd,
    rangedDefBonus: base.rangedDefBonus + defAdd,
    magicDefBonus: base.magicDefBonus + defAdd,
    aggroRange: base.aggroRange + aggroAdd,
    poiseMult,
  };
}

// ---------------------------------------------------------------------------
// Graded clear
// ---------------------------------------------------------------------------

export type Grade = "S" | "A" | "B" | "C" | "F";

export const DEATH_SCORE_PENALTY = 25;
export const MAX_TIME_SCORE_PENALTY = 40;
export const GRADE_THRESHOLDS: { grade: Grade; minScore: number }[] = [
  { grade: "S", minScore: 90 },
  { grade: "A", minScore: 75 },
  { grade: "B", minScore: 55 },
  { grade: "C", minScore: 0 },
];
/** Chest coin multiplier by grade (depth multiplier applies first). */
export const GRADE_REWARD_MULT: Record<Grade, number> = {
  S: 1.5, A: 1.25, B: 1.1, C: 1, F: 0,
};
/** Key depths gained on a clear at your highest key depth. */
export const GRADE_KEY_UPGRADE: Record<Grade, number> = {
  S: 2, A: 1, B: 1, C: 0, F: 0,
};

export function gradeRank(g: Grade | null): number {
  return g === "S" ? 4 : g === "A" ? 3 : g === "B" ? 2 : g === "C" ? 1 : 0;
}

/** Par time at a depth: Depth-1 par scaled by the HP multiplier. */
export function parTicksFor(id: ExpeditionId, depth: number): number {
  return Math.round(expeditionDef(id).parTicks * depthScaling(depth).hpMult);
}

export interface GradeResult {
  grade: Grade;
  score: number;
  deaths: number;
  ticksUsed: number;
  parTicks: number;
  timePenalty: number;
}

/**
 * Grade a finished run. Score starts at 100, -25 per death, and up to
 * -40 for time over par (reaching -40 at twice par). Flask use is
 * never penalised — the Oath Flask is meant to be drunk. Not cleared
 * is always F, however fast.
 */
export function gradeClear(input: {
  expeditionId: ExpeditionId;
  depth: number;
  cleared: boolean;
  deaths: number;
  ticksUsed: number;
}): GradeResult {
  const parTicks = parTicksFor(input.expeditionId, input.depth);
  const deaths = Math.max(0, Math.floor(input.deaths) || 0);
  const ticksUsed = Math.max(0, Math.floor(input.ticksUsed) || 0);
  const over = Math.max(0, ticksUsed - parTicks);
  const timePenalty = Math.min(
    MAX_TIME_SCORE_PENALTY,
    Math.ceil((over / parTicks) * MAX_TIME_SCORE_PENALTY),
  );
  const score = Math.max(0, 100 - DEATH_SCORE_PENALTY * deaths - timePenalty);
  let grade: Grade = "F";
  if (input.cleared) {
    grade = "C";
    for (const t of GRADE_THRESHOLDS) {
      if (score >= t.minScore) { grade = t.grade; break; }
    }
  }
  return { grade, score, deaths, ticksUsed, parTicks, timePenalty };
}

// ---------------------------------------------------------------------------
// Rewards (coins + supplies only; unique odds never scale)
// ---------------------------------------------------------------------------

export interface ExpeditionReward {
  coins: number;
  brew: number;
  superPotion: number;
  /** Printed promise, kept true by construction: this module has no
   *  drop-table input at all. */
  uniqueOddsUnchanged: true;
}

export function scaledExpeditionReward(
  id: ExpeditionId,
  depth: number,
  grade: Grade,
  affixes: AffixDef[] = affixesFor(id, depth),
): ExpeditionReward {
  const def = expeditionDef(id);
  const d = clampDepth(depth);
  if (grade === "F") return { coins: 0, brew: 0, superPotion: 0, uniqueOddsUnchanged: true };
  const gradeMult = GRADE_REWARD_MULT[grade];
  let coinMult = depthScaling(d).rewardMult * gradeMult;
  let supplyAdd = Math.floor((d - 1) / SUPPLY_STEP_DEPTHS);
  for (const a of affixes) {
    if (a.coinMult) coinMult *= a.coinMult;
    if (a.supplyAdd) supplyAdd += a.supplyAdd;
  }
  const coins = Math.round(
    def.baseCoins * coinMult
    + def.bonusCoinsPerDepth * (d - 1) * gradeMult,
  );
  // Supplies only exist where the base chest already pays them, except
  // Stocked, which adds its printed +1/+1 to any expedition's chest.
  const stockedAdd = affixes.some((a) => a.id === "stocked") ? 1 : 0;
  const depthSupplyAdd = supplyAdd - stockedAdd;
  return {
    coins,
    brew: def.baseBrew > 0 ? def.baseBrew + depthSupplyAdd + stockedAdd : stockedAdd,
    superPotion: def.baseSuperPotion > 0
      ? def.baseSuperPotion + depthSupplyAdd + stockedAdd : stockedAdd,
    uniqueOddsUnchanged: true,
  };
}

// ---------------------------------------------------------------------------
// Boss Remnants: 1-of-2 choice on first defeat, rematch earns the other
// ---------------------------------------------------------------------------

/** Remnants attuned at once. Change them at the cottage (Trophy Hall /
 *  Workshop); the first three earned attune themselves so a remnant is
 *  never a dead reward. */
export const MAX_ATTUNED_REMNANTS = 3;

/** Effect kinds map 1:1 onto deriveStats fields in characterStats.ts,
 *  so integration is one aggregation added in one place. */
export type RemnantKind =
  | "attackPower" | "armorDefense" | "critChance" | "critMultiplier"
  | "damageReduction" | "dodgeChance" | "radianceRegen" | "xpBonus"
  | "fireResist" | "voidResist";

export const REMNANT_CAPS: Record<RemnantKind, number> = {
  attackPower: 9, armorDefense: 9, critChance: 0.03, critMultiplier: 0.15,
  damageReduction: 0.03, dodgeChance: 0.03, radianceRegen: 2, xpBonus: 0.04,
  fireResist: 0.10, voidResist: 0.10,
};

export interface RemnantDef {
  id: string;
  /** Boss Codex id (data/bossCodex.ts) this remnant comes from. */
  bossId: string;
  bossName: string;
  name: string;
  kind: RemnantKind;
  amount: number;
  /** One plain line with the exact number, printed wherever shown. */
  printed: string;
}

function remnant(
  bossId: string, bossName: string, slug: string, name: string,
  kind: RemnantKind, amount: number, printed: string,
): RemnantDef {
  return { id: `remnant_${slug}`, bossId, bossName, name, kind, amount, printed };
}

/** Two per catalogued boss (13 bosses, 26 remnants), in Codex order.
 *  The choice is order, not exclusion: a rematch earns the other. */
export const BOSS_REMNANTS: RemnantDef[] = [
  remnant("boss_snagtooth", "Snagtooth, the Toll-Taker", "snagtooth_clapper", "Toll Bell Clapper", "attackPower", 3, "+3 Attack Power while attuned."),
  remnant("boss_snagtooth", "Snagtooth, the Toll-Taker", "snagtooth_step", "Toll-Taker's Step", "dodgeChance", 0.01, "+1% Dodge Chance while attuned."),
  remnant("boss_malakor", "Malakor, the Skeletal Warlord", "malakor_helm", "War-Helm Shard", "armorDefense", 3, "+3 Armour Defence while attuned."),
  remnant("boss_malakor", "Malakor, the Skeletal Warlord", "malakor_chill", "Grave Chill", "voidResist", 0.05, "+5% Void Resistance while attuned."),
  remnant("boss_grimjaw", "Grimjaw, the Goblin Warlord", "grimjaw_jaw", "Iron Jaw Tooth", "attackPower", 3, "+3 Attack Power while attuned."),
  remnant("boss_grimjaw", "Grimjaw, the Goblin Warlord", "grimjaw_hide", "Warlord's Hide", "damageReduction", 0.01, "+1% Damage Reduction while attuned."),
  remnant("boss_embermaw", "Embermaw the Cinderwyrm", "embermaw_scale", "Cinder Scale Chip", "fireResist", 0.05, "+5% Fire Resistance while attuned."),
  remnant("boss_embermaw", "Embermaw the Cinderwyrm", "embermaw_heart", "Wyrmfire Heart", "critMultiplier", 0.05, "+0.05 Critical Multiplier while attuned."),
  remnant("boss_chaos_wisp", "Chaos Wisp", "chaos_wisp_lantern", "Unlit Lantern Wick", "radianceRegen", 1, "+1 Oath Radiance regen while attuned."),
  remnant("boss_chaos_wisp", "Chaos Wisp", "chaos_wisp_spark", "Spellfire Spark", "critChance", 0.01, "+1% Critical Chance while attuned."),
  remnant("boss_venomara", "Venomara the Spider Queen", "venomara_silk", "Silk Crown Strand", "dodgeChance", 0.01, "+1% Dodge Chance while attuned."),
  remnant("boss_venomara", "Venomara the Spider Queen", "venomara_venom", "Venom Thread", "critChance", 0.01, "+1% Critical Chance while attuned."),
  remnant("boss_ursalor", "Ursalor the Elder Bear", "ursalor_claw", "Elder Claw", "attackPower", 3, "+3 Attack Power while attuned."),
  remnant("boss_ursalor", "Ursalor the Elder Bear", "ursalor_hide", "Elder Hide", "armorDefense", 3, "+3 Armour Defence while attuned."),
  remnant("boss_mutadile", "Mossasaur & Tree of Life", "mutadile_heartwood", "Heartwood Cutting", "armorDefense", 3, "+3 Armour Defence while attuned."),
  remnant("boss_mutadile", "Mossasaur & Tree of Life", "mutadile_sap", "River Sap Phial", "radianceRegen", 1, "+1 Oath Radiance regen while attuned."),
  remnant("boss_zilyana", "Commander Zilvara", "zilyana_plume", "Dawnlight Plume", "critChance", 0.01, "+1% Critical Chance while attuned."),
  remnant("boss_zilyana", "Commander Zilvara", "zilyana_ward", "Dawn Ward", "damageReduction", 0.01, "+1% Damage Reduction while attuned."),
  remnant("boss_graardor", "General Graalor", "graardor_standard", "Warbringer Standard Cloth", "attackPower", 3, "+3 Attack Power while attuned."),
  remnant("boss_graardor", "General Graalor", "graardor_plate", "Siege Plate Rivet", "armorDefense", 3, "+3 Armour Defence while attuned."),
  remnant("boss_tekton", "Ferron the Obsidian Smith", "tekton_hammerhead", "Obsidian Hammerhead", "critMultiplier", 0.05, "+0.05 Critical Multiplier while attuned."),
  remnant("boss_tekton", "Ferron the Obsidian Smith", "tekton_skin", "Obsidian Skin", "damageReduction", 0.01, "+1% Damage Reduction while attuned."),
  remnant("boss_verza", "Verza Thorne", "verza_rose", "Sanguine Rose Petal", "critChance", 0.01, "+1% Critical Chance while attuned."),
  remnant("boss_verza", "Verza Thorne", "verza_veil", "Thorn Veil", "dodgeChance", 0.01, "+1% Dodge Chance while attuned."),
  remnant("boss_ulm", "The Great Ulm", "ulm_fang", "Crystal Fang Splinter", "critMultiplier", 0.05, "+0.05 Critical Multiplier while attuned."),
  remnant("boss_ulm", "The Great Ulm", "ulm_dream", "Deep Dream Mote", "xpBonus", 0.02, "+2% XP on every grant while attuned."),
];

const REMNANT_BY_ID = new Map<string, RemnantDef>(
  BOSS_REMNANTS.map((r) => [r.id, r]),
);
const REMNANT_BOSS_IDS = [...new Set(BOSS_REMNANTS.map((r) => r.bossId))];

export function remnantById(id: unknown): RemnantDef | undefined {
  return typeof id === "string" ? REMNANT_BY_ID.get(id) : undefined;
}

export function isRemnantBossId(v: unknown): v is string {
  return typeof v === "string" && REMNANT_BOSS_IDS.includes(v);
}

export function remnantsForBoss(bossId: string): RemnantDef[] {
  return BOSS_REMNANTS.filter((r) => r.bossId === bossId);
}

// ---------------------------------------------------------------------------
// Save state (one add-only player field: `deepening`)
// ---------------------------------------------------------------------------

export interface ExpeditionProgress {
  /** Highest depth this hero may attempt. Starts at 1, only rises. */
  keyDepth: number;
  bestDepth: number;
  bestGrade: Grade | null;
  clears: number;
  attempts: number;
}

export interface ActiveExpeditionRun {
  expeditionId: ExpeditionId;
  depth: number;
  /** Tick the run (or its current session segment) started. state.tick
   *  resets to 0 on load, so elapsed time is banked on save — see
   *  bankRunTicks — and ticksBanked carries across sessions. */
  startedTick: number;
  ticksBanked: number;
  deaths: number;
}

export interface DeepeningState {
  version: 1;
  expeditions: Record<ExpeditionId, ExpeditionProgress>;
  activeRun: ActiveExpeditionRun | null;
  remnantsOwned: string[];
  remnantsAttuned: string[];
  /** Boss ids whose 1-of-2 remnant choice is waiting to be made. */
  pendingRemnantChoices: string[];
  /** Unknown future keys ride through sanitizeDeepening untouched
   *  (downgrade safety, the sanitizeSideways precedent). */
  [key: string]: unknown;
}

function freshProgress(): ExpeditionProgress {
  return { keyDepth: 1, bestDepth: 0, bestGrade: null, clears: 0, attempts: 0 };
}

export function defaultDeepening(): DeepeningState {
  return {
    version: 1,
    expeditions: {
      chambers_of_the_deep: freshProgress(),
      theatre_of_thorns: freshProgress(),
      sunken_crypts: freshProgress(),
    },
    activeRun: null,
    remnantsOwned: [],
    remnantsAttuned: [],
    pendingRemnantChoices: [],
  };
}

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_COUNT = 1_000_000;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function intIn(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : fallback;
  return Math.min(max, Math.max(min, n));
}

function knownIdList(v: unknown, known: (id: string) => boolean, cap: number): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const id of v) {
    if (typeof id === "string" && known(id) && !out.includes(id)) out.push(id);
    if (out.length >= cap) break;
  }
  return out;
}

/**
 * Coerce the add-only `deepening` save field. Tolerant, never throws:
 * absent/corrupt input yields defaults (Depth 1 keys, no remnants);
 * ids keep only roster entries, de-duplicated; depths clamp to
 * 1..MAX_DEPTH; attuned is a subset of owned, at most
 * MAX_ATTUNED_REMNANTS; a pending choice survives only for a boss
 * whose pair is still unowned; keyDepth never sits below bestDepth.
 * Unknown future keys ride through untouched except dangerous keys.
 *
 * `defeatedBosses`, when supplied, cross-checks remnants and pending
 * choices against the Boss Codex record: a remnant from a boss the
 * save says was never defeated is dropped. Omit it to sanitize the
 * field standalone.
 */
export function sanitizeDeepening(
  v: unknown,
  defeatedBosses?: readonly string[],
): DeepeningState {
  const rec = isRecord(v) ? v : {};
  const out = defaultDeepening();

  const savedExpeditions = isRecord(rec.expeditions) ? rec.expeditions : {};
  for (const def of EXPEDITIONS) {
    const raw = savedExpeditions[def.id];
    if (!isRecord(raw)) continue;
    const bestDepth = intIn(raw.bestDepth, 0, 0, MAX_DEPTH);
    const bestGrade = raw.bestGrade === "S" || raw.bestGrade === "A"
      || raw.bestGrade === "B" || raw.bestGrade === "C" ? raw.bestGrade : null;
    out.expeditions[def.id] = {
      keyDepth: Math.max(intIn(raw.keyDepth, 1, MIN_DEPTH, MAX_DEPTH), bestDepth, MIN_DEPTH),
      bestDepth,
      // A grade with no cleared depth is incoherent; drop the grade.
      bestGrade: bestDepth > 0 ? bestGrade : null,
      clears: intIn(raw.clears, 0, 0, MAX_COUNT),
      attempts: intIn(raw.attempts, 0, 0, MAX_COUNT),
    };
  }

  if (isRecord(rec.activeRun) && isExpeditionId(rec.activeRun.expeditionId)) {
    const expeditionId = rec.activeRun.expeditionId;
    out.activeRun = {
      expeditionId,
      // A run can never sit above the key that opened it.
      depth: Math.min(
        clampDepth(rec.activeRun.depth),
        out.expeditions[expeditionId].keyDepth,
      ),
      startedTick: intIn(rec.activeRun.startedTick, 0, 0, MAX_COUNT),
      ticksBanked: intIn(rec.activeRun.ticksBanked, 0, 0, MAX_COUNT),
      deaths: intIn(rec.activeRun.deaths, 0, 0, 999),
    };
  }

  const bossDefeated = (bossId: string): boolean =>
    defeatedBosses === undefined || defeatedBosses.includes(bossId);
  out.remnantsOwned = knownIdList(
    rec.remnantsOwned,
    (id) => { const r = remnantById(id); return !!r && bossDefeated(r.bossId); },
    BOSS_REMNANTS.length,
  );
  out.remnantsAttuned = knownIdList(
    rec.remnantsAttuned,
    (id) => out.remnantsOwned.includes(id),
    MAX_ATTUNED_REMNANTS,
  );
  out.pendingRemnantChoices = knownIdList(
    rec.pendingRemnantChoices,
    (bossId) => isRemnantBossId(bossId) && bossDefeated(bossId)
      && !remnantsForBoss(bossId).some((r) => out.remnantsOwned.includes(r.id)),
    REMNANT_BOSS_IDS.length,
  );

  for (const [k, val] of Object.entries(rec)) {
    if (!(k in out) && !DANGEROUS_KEYS.has(k)) out[k] = val;
  }
  return out;
}

/** Deep-enough copy for pure transitions: inputs are never mutated. */
function cloneDeepening(state: DeepeningState): DeepeningState {
  const expeditions = {} as Record<ExpeditionId, ExpeditionProgress>;
  for (const def of EXPEDITIONS) {
    expeditions[def.id] = { ...state.expeditions[def.id] };
  }
  return {
    ...state,
    version: 1,
    expeditions,
    activeRun: state.activeRun ? { ...state.activeRun } : null,
    remnantsOwned: [...state.remnantsOwned],
    remnantsAttuned: [...state.remnantsAttuned],
    pendingRemnantChoices: [...state.pendingRemnantChoices],
  };
}

// ---------------------------------------------------------------------------
// Run transitions (pure: state in, new state + outcome out)
// ---------------------------------------------------------------------------

export interface BeginRunResult {
  state: DeepeningState;
  ok: boolean;
  reason?: "unknown-expedition" | "depth-above-key" | "run-active";
  run?: ActiveExpeditionRun;
}

/**
 * Open a run at a chosen depth (any depth up to the key; lower depths
 * pay lower rewards and never raise the key). One run at a time.
 */
export function beginExpeditionRun(
  state: DeepeningState,
  expeditionId: ExpeditionId,
  depth: number,
  tick: number,
): BeginRunResult {
  if (!isExpeditionId(expeditionId)) return { state, ok: false, reason: "unknown-expedition" };
  if (state.activeRun) return { state, ok: false, reason: "run-active" };
  const d = clampDepth(depth);
  if (d > state.expeditions[expeditionId].keyDepth) {
    return { state, ok: false, reason: "depth-above-key" };
  }
  const next = cloneDeepening(state);
  next.expeditions[expeditionId].attempts += 1;
  next.activeRun = {
    expeditionId, depth: d,
    startedTick: Math.max(0, Math.floor(tick) || 0),
    ticksBanked: 0, deaths: 0,
  };
  return { state: next, ok: true, run: next.activeRun };
}

/** Count a hero death against the active run (no-op without one). */
export function recordExpeditionDeath(state: DeepeningState): DeepeningState {
  if (!state.activeRun) return state;
  const next = cloneDeepening(state);
  (next.activeRun as ActiveExpeditionRun).deaths += 1;
  return next;
}

/**
 * Bank elapsed ticks before saving (state.tick resets on load, so a
 * raw startedTick would gift or steal grade time across sessions).
 * Call from the save path; harmless when no run is active.
 */
export function bankRunTicks(state: DeepeningState, tick: number): DeepeningState {
  if (!state.activeRun) return state;
  const next = cloneDeepening(state);
  const run = next.activeRun as ActiveExpeditionRun;
  run.ticksBanked += Math.max(0, Math.floor(tick) - run.startedTick);
  run.startedTick = Math.max(0, Math.floor(tick) || 0);
  return next;
}

export interface FinishRunResult {
  state: DeepeningState;
  expeditionId: ExpeditionId;
  depth: number;
  grade: GradeResult;
  reward: ExpeditionReward;
  keyBefore: number;
  keyAfter: number;
  /** True when this clear set a new best depth for the expedition. */
  newBestDepth: boolean;
}

/**
 * Close the active run. Cleared: grade it, pay the scaled chest
 * reward, record bests, and raise the key when the run was at the
 * key's depth (S +2, A/B +1, C +0, capped at MAX_DEPTH). Not
 * cleared: grade F, no reward, key unchanged — never lowered.
 * Returns null when no run is active.
 */
export function finishExpeditionRun(
  state: DeepeningState,
  input: { cleared: boolean; tick: number },
): FinishRunResult | null {
  const run = state.activeRun;
  if (!run) return null;
  const ticksUsed = run.ticksBanked
    + Math.max(0, Math.floor(input.tick) - run.startedTick);
  const grade = gradeClear({
    expeditionId: run.expeditionId, depth: run.depth,
    cleared: input.cleared, deaths: run.deaths, ticksUsed,
  });
  const reward = scaledExpeditionReward(run.expeditionId, run.depth, grade.grade);
  const next = cloneDeepening(state);
  const progress = next.expeditions[run.expeditionId];
  const keyBefore = progress.keyDepth;
  let newBestDepth = false;
  if (input.cleared) {
    progress.clears += 1;
    if (run.depth > progress.bestDepth) {
      progress.bestDepth = run.depth;
      newBestDepth = true;
    }
    if (gradeRank(grade.grade) > gradeRank(progress.bestGrade)) {
      progress.bestGrade = grade.grade;
    }
    if (run.depth >= keyBefore) {
      progress.keyDepth = Math.min(
        MAX_DEPTH, keyBefore + GRADE_KEY_UPGRADE[grade.grade],
      );
    }
  }
  next.activeRun = null;
  return {
    state: next, expeditionId: run.expeditionId, depth: run.depth,
    grade, reward, keyBefore, keyAfter: progress.keyDepth, newBestDepth,
  };
}

/** Walk away from the active run: no reward, key unchanged. */
export function abandonExpeditionRun(state: DeepeningState): DeepeningState {
  if (!state.activeRun) return state;
  const next = cloneDeepening(state);
  next.activeRun = null;
  return next;
}

// ---------------------------------------------------------------------------
// Remnant transitions (pure)
// ---------------------------------------------------------------------------

function grantRemnant(next: DeepeningState, remnantId: string): void {
  if (!next.remnantsOwned.includes(remnantId)) next.remnantsOwned.push(remnantId);
  if (next.remnantsAttuned.length < MAX_ATTUNED_REMNANTS
    && !next.remnantsAttuned.includes(remnantId)) {
    next.remnantsAttuned.push(remnantId);
  }
}

export type BossDefeatedOutcome =
  | "choice-pending" | "earned-other" | "already-complete" | "unknown-boss";

export interface BossDefeatedResult {
  state: DeepeningState;
  outcome: BossDefeatedOutcome;
  /** Set when outcome is "earned-other": the remnant just granted. */
  remnant?: RemnantDef;
}

/**
 * A catalogued boss fell. Own none of its pair: a 1-of-2 choice is
 * queued (chooseRemnant). Own one: the rematch earns the other,
 * granted at once. Own both: nothing. A veteran whose Codex already
 * lists the boss follows the same path on their next defeat — choice
 * first, other on the rematch after that.
 */
export function onBossDefeated(
  state: DeepeningState,
  bossId: string,
): BossDefeatedResult {
  const pair = remnantsForBoss(bossId);
  if (pair.length === 0) return { state, outcome: "unknown-boss" };
  const owned = pair.filter((r) => state.remnantsOwned.includes(r.id));
  if (owned.length >= 2) return { state, outcome: "already-complete" };
  const next = cloneDeepening(state);
  if (owned.length === 1) {
    const other = pair.find((r) => r.id !== owned[0].id) as RemnantDef;
    grantRemnant(next, other.id);
    next.pendingRemnantChoices = next.pendingRemnantChoices.filter((b) => b !== bossId);
    return { state: next, outcome: "earned-other", remnant: other };
  }
  if (!next.pendingRemnantChoices.includes(bossId)) {
    next.pendingRemnantChoices.push(bossId);
  }
  return { state: next, outcome: "choice-pending" };
}

export interface ChooseRemnantResult {
  state: DeepeningState;
  ok: boolean;
  reason?: "no-pending-choice" | "not-this-boss" | "already-owned";
  remnant?: RemnantDef;
}

/** Make the queued 1-of-2 choice. The other remnant is earned by
 *  defeating the boss again. */
export function chooseRemnant(
  state: DeepeningState,
  bossId: string,
  remnantId: string,
): ChooseRemnantResult {
  if (!state.pendingRemnantChoices.includes(bossId)) {
    return { state, ok: false, reason: "no-pending-choice" };
  }
  const chosen = remnantById(remnantId);
  if (!chosen || chosen.bossId !== bossId) {
    return { state, ok: false, reason: "not-this-boss" };
  }
  if (state.remnantsOwned.includes(remnantId)) {
    return { state, ok: false, reason: "already-owned" };
  }
  const next = cloneDeepening(state);
  grantRemnant(next, remnantId);
  next.pendingRemnantChoices = next.pendingRemnantChoices.filter((b) => b !== bossId);
  return { state: next, ok: true, remnant: chosen };
}

/** Attune an owned remnant (cottage action). Fails past the cap. */
export function attuneRemnant(
  state: DeepeningState,
  remnantId: string,
): { state: DeepeningState; ok: boolean; reason?: "not-owned" | "attuned-full" } {
  if (!state.remnantsOwned.includes(remnantId)) {
    return { state, ok: false, reason: "not-owned" };
  }
  if (state.remnantsAttuned.includes(remnantId)) return { state, ok: true };
  if (state.remnantsAttuned.length >= MAX_ATTUNED_REMNANTS) {
    return { state, ok: false, reason: "attuned-full" };
  }
  const next = cloneDeepening(state);
  next.remnantsAttuned.push(remnantId);
  return { state: next, ok: true };
}

export function unattuneRemnant(
  state: DeepeningState,
  remnantId: string,
): DeepeningState {
  if (!state.remnantsAttuned.includes(remnantId)) return state;
  const next = cloneDeepening(state);
  next.remnantsAttuned = next.remnantsAttuned.filter((id) => id !== remnantId);
  return next;
}

export type RemnantBonuses = Record<RemnantKind, number>;

/** Capped totals from attuned remnants, ready to add in deriveStats. */
export function remnantBonuses(state: DeepeningState): RemnantBonuses {
  const totals: RemnantBonuses = {
    attackPower: 0, armorDefense: 0, critChance: 0, critMultiplier: 0,
    damageReduction: 0, dodgeChance: 0, radianceRegen: 0, xpBonus: 0,
    fireResist: 0, voidResist: 0,
  };
  for (const id of state.remnantsAttuned) {
    const r = remnantById(id);
    if (r && state.remnantsOwned.includes(id)) totals[r.kind] += r.amount;
  }
  for (const kind of Object.keys(totals) as RemnantKind[]) {
    totals[kind] = Math.min(REMNANT_CAPS[kind], totals[kind]);
  }
  return totals;
}

// ---------------------------------------------------------------------------
// Printed text (mobile/plain: short lines, exact numbers, no hidden rules)
// ---------------------------------------------------------------------------

function pct(mult: number): string {
  return `x${mult.toFixed(2)}`;
}

export const DEEPENING_RULES_TEXT =
  `Expedition Keys: the Chambers of the Deep, Theatre of Thorns and Sunken Crypts each hold a key, Depth 1 to ${MAX_DEPTH}. ` +
  `Depth 1 is the expedition as it has always been. Each depth above 1: enemies +30% Hitpoints, +7% max hit, +2 defence bonuses, +5 combat levels, chest coins +25%. ` +
  `Affixes are printed on the key before you enter — Depth 2-3: 1 affix, Depth 4-6: 2, Depth 7-9: 3, Depth 10: 4 — and are the same on every attempt at that depth. ` +
  `Clears are graded S/A/B/C from deaths (-${DEATH_SCORE_PENALTY} score each) and time against par (up to -${MAX_TIME_SCORE_PENALTY}); drinking the Oath Flask never lowers a grade. ` +
  `Grade multiplies chest coins (S x${GRADE_REWARD_MULT.S}, A x${GRADE_REWARD_MULT.A}, B x${GRADE_REWARD_MULT.B}, C x${GRADE_REWARD_MULT.C}). ` +
  `Clearing at your key's depth raises the key: S +2 depths, A or B +1, C no rise. A failed run never lowers a key. ` +
  `Unique and pet drop odds never change with depth or grade — only coins and supplies grow. Difficulty still multiplies kill loot and XP as printed; it does not multiply chest coins. ` +
  `Open a key run before you fight: a run cannot open once any of that expedition's clear is already done — claim that chest first, then open the next run before re-entering. ` +
  `Boss Remnants: defeating a Boss Codex boss offers a choice of 1 of its 2 remnants; choose one first, then defeat it again to earn the other (a rematch before choosing earns nothing). ` +
  `Up to ${MAX_ATTUNED_REMNANTS} remnants can be attuned at once; change attunement any time in Journal → Deepening. Attuned bonuses are capped and printed on each remnant.`;

/** Short lines for the key dialog at a chosen depth. */
export function expeditionKeyLines(
  state: DeepeningState,
  id: ExpeditionId,
  depth: number,
): string[] {
  const def = expeditionDef(id);
  const d = clampDepth(depth);
  const s = depthScaling(d);
  const progress = state.expeditions[id];
  const affixes = affixesFor(id, d);
  const rewardC = scaledExpeditionReward(id, d, "C", affixes);
  const rewardS = scaledExpeditionReward(id, d, "S", affixes);
  const lines = [
    `${def.name} — Depth ${d} (your key: Depth ${progress.keyDepth} of ${MAX_DEPTH})`,
    def.clearText,
    d === 1
      ? "Depth 1: the expedition as it has always been. No affixes."
      : `Enemies: Hitpoints ${pct(s.hpMult)}, max hit ${pct(s.maxHitMult)}, defence bonuses +${s.defAdd}, combat level +${s.levelAdd}.`,
  ];
  for (const a of affixes) lines.push(`Affix — ${a.name}: ${a.printed}`);
  lines.push(
    `Par time ${Math.round(parTicksFor(id, d) * 0.6)}s. Grade S/A/B/C from deaths and time; flask use never lowers a grade.`,
    `Chest: ${rewardC.coins.toLocaleString("en-US")} coins at grade C, ${rewardS.coins.toLocaleString("en-US")} at grade S`
      + (rewardC.brew > 0 || rewardC.superPotion > 0
        ? `, plus ${rewardC.brew}x Dawnlight Brew and ${rewardC.superPotion}x Super Battle Potion` : "")
      + ". Unique and pet odds never change.",
  );
  if (d < progress.keyDepth) {
    lines.push("Below your key's depth: rewards scale to this depth, and the key does not rise.");
  } else if (d < MAX_DEPTH) {
    lines.push("Clear here to raise your key: S +2 depths, A or B +1, C no rise. Failing never lowers it.");
  } else {
    lines.push("The deepest key. Failing never lowers it.");
  }
  if (progress.bestDepth > 0) {
    lines.push(`Best clear: Depth ${progress.bestDepth}${progress.bestGrade ? `, grade ${progress.bestGrade}` : ""}. Clears ${progress.clears}, attempts ${progress.attempts}.`);
  }
  return lines;
}

/** Lines for the 1-of-2 remnant choice dialog. */
export function remnantChoiceLines(bossId: string): string[] {
  const pair = remnantsForBoss(bossId);
  if (pair.length === 0) return [];
  return [
    `${pair[0].bossName} leaves two remnants. Choose 1 now; only then does defeating the boss again earn the other — a rematch before choosing earns nothing.`,
    ...pair.map((r) => `${r.name}: ${r.printed}`),
    `Up to ${MAX_ATTUNED_REMNANTS} remnants attuned at once; change attunement any time in Journal → Deepening.`,
  ];
}

/** One-line grade report for chat / the chest dialog. */
export function gradeLine(result: FinishRunResult): string {
  const def = expeditionDef(result.expeditionId);
  if (result.grade.grade === "F") {
    return `${def.name} Depth ${result.depth}: not cleared. Your key stays at Depth ${result.keyAfter}.`;
  }
  const rise = result.keyAfter > result.keyBefore
    ? ` Key rises to Depth ${result.keyAfter}.` : "";
  return `${def.name} Depth ${result.depth} cleared — grade ${result.grade.grade} `
    + `(score ${result.grade.score}, deaths ${result.grade.deaths}, `
    + `${Math.round(result.grade.ticksUsed * 0.6)}s against ${Math.round(result.grade.parTicks * 0.6)}s par). `
    + `Chest: ${result.reward.coins.toLocaleString("en-US")} coins`
    + (result.reward.brew > 0 ? `, ${result.reward.brew}x Dawnlight Brew` : "")
    + (result.reward.superPotion > 0 ? `, ${result.reward.superPotion}x Super Battle Potion` : "")
    + `.${rise}`;
}

/** Cottage / journal summary lines. */
export function deepeningSummaryLines(state: DeepeningState): string[] {
  const lines: string[] = [];
  for (const def of EXPEDITIONS) {
    const p = state.expeditions[def.id];
    lines.push(
      `${def.name}: key Depth ${p.keyDepth}/${MAX_DEPTH}`
      + (p.bestDepth > 0 ? `, best Depth ${p.bestDepth} grade ${p.bestGrade ?? "-"}` : ", not yet cleared on a key")
      + `, clears ${p.clears}.`,
    );
  }
  if (state.activeRun) {
    lines.push(`Run in progress: ${expeditionDef(state.activeRun.expeditionId).name} Depth ${state.activeRun.depth}, deaths ${state.activeRun.deaths}.`);
  }
  lines.push(
    `Boss Remnants: ${state.remnantsOwned.length}/${BOSS_REMNANTS.length} owned, `
    + `${state.remnantsAttuned.length}/${MAX_ATTUNED_REMNANTS} attuned.`,
  );
  for (const id of state.remnantsAttuned) {
    const r = remnantById(id);
    if (r) lines.push(`Attuned — ${r.name} (${r.bossName}): ${r.printed}`);
  }
  for (const bossId of state.pendingRemnantChoices) {
    const pair = remnantsForBoss(bossId);
    if (pair.length) lines.push(`Remnant choice waiting: ${pair[0].bossName} — choose 1 of 2.`);
  }
  return lines;
}
