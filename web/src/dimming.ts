// Realm Dimming + Gloom Sight — pure logic (Lane A, Dec 26 2026).
//
// Original Eldmere adaptation of two ideas from the icon-lessons
// report (items 2 and 4): a world that brightens or dims region by
// region as you act, and a curiosity currency that lets you see more
// of the hidden world. Renamed, re-themed to the lantern identity,
// rebuilt for a cute offline tile RPG. No copied names or systems.
//
// Standalone pure module: no imports, no engine/React/DOM, no I/O.
// The integrator drops this file at web/src/dimming.ts and wires the
// hooks listed in the Lane A report. Region ids and zone groupings
// match ledgers.ts LEDGER_REGIONS exactly (7 regions, all 16 zones
// once), and the shrine/secret id maps below were verified against
// shrines.ts, sideways.ts and lantern.ts in the merged tree.
//
// How the meter works (printed in the journal, DIMMING_RULES_TEXT):
//  * Each region has a Dimming meter from -100 (gloomiest) to +100
//    (brightest). Five tiers: Gloomy, Dim, Steady, Bright, Radiant.
//  * Part of the meter is DERIVED from deeds the save already proves
//    (shrines relit, lantern secrets and gloom secrets claimed), so
//    an old hero opens the journal with credit for work already done
//    and the integrator must NOT record those deeds again.
//  * The rest is recorded drift in the add-only `player.dimming`
//    save field: boss kills and finished quests brighten a region;
//    deaths, dark choices and camping in the Gloom dim it. The
//    integrator calls applyDimmingDeed at those exact moments.
//  * Effects are printed exactly, never hidden math: shop prices,
//    loot and Hollow-elite chance per tier (DIMMING_TIERS below).
//    Bright is safer and cheaper; dim is richer and more dangerous.
//    Neither is "wrong" — dim is a farming choice, bright is a
//    comfort choice, and the journal always says how to brighten.
//  * New heroes are protected: until 10 Quest Points the meter can
//    never fall into Dim, and Starter Isle can never dim at all.
//  * Difficulty-aware: on Story difficulty every dim penalty is
//    halved (prices move halfway back to normal, elite chance is
//    halved) and bright benefits are never reduced. Dimming never
//    locks a quest, ending or area on any difficulty.
//
// Gloom Sight (printed, SIGHT_RULES_TEXT):
//  * Earned by curiosity: first boss kills, first secret claims,
//    first wisp notes read, felling Hollow Echoes. Never bought,
//    never traded, never needed for the story — every upgrade is
//    perception, lore or cosmetics only (gatesStory: false, pinned
//    by test). Spending happens at the cottage/codex.
//  * Hoarding has a printed cost: holding more than 20 Sight makes
//    Gloom pressure build faster (the Gloom notices a bright mind).
//    Spend it or accept the risk; the balance caps at 99.
//
// Nothing here mutates its inputs; every action returns new state.

export type DimmingDifficulty = "story" | "oathsworn" | "ashen" | "nightmare";

// ---- Regions (same roster as ledgers.ts LEDGER_REGIONS) --------------
export interface DimmingRegion {
  id: string;
  name: string;
  emoji: string;
  zoneIds: string[];
  zoneNames: string[];
}

export const DIMMING_REGIONS: DimmingRegion[] = [
  { id: "starter_isle", name: "Starter Isle", emoji: "⛵",
    zoneIds: ["starter_isle"], zoneNames: ["Starter Isle"] },
  { id: "brindle", name: "Brindle & the Toll Road", emoji: "🏮",
    zoneIds: ["brindle_mainland", "grimjaw_lair"],
    zoneNames: ["Brindle (Mainland)", "Grimjaw's Lair"] },
  { id: "buried_roads", name: "The Buried Roads", emoji: "🕯️",
    zoneIds: ["skeleton_crypt", "slayer_crypt", "sunken_crypts"],
    zoneNames: ["Restless Graveyard Crypt", "Slayer Dungeon", "Sunken Crypts"] },
  { id: "cindervale", name: "Cindervale & the Ember Caves", emoji: "🌋",
    zoneIds: ["cindervale_isle", "dragon_crypt", "ember_caves"],
    zoneNames: ["Cindervale Volcanic Isle", "Cindervale Dragon Crypt", "Emberkin Ember Caves"] },
  { id: "emberwilds", name: "Deep Emberwilds", emoji: "🌑",
    zoneIds: ["deep_emberwilds"], zoneNames: ["Deep Emberwilds (Danger Zone)"] },
  { id: "hearth_hall", name: "Hearth, Hall & Green Rows", emoji: "🏠",
    zoneIds: ["hero_cottage", "guild_hall", "farming_guild"],
    zoneNames: ["Hero's Cottage", "Guild Hall", "Farming Guild Sanctuary"] },
  { id: "expeditions", name: "The Three Expeditions", emoji: "🐉",
    zoneIds: ["chambers_of_the_deep", "theatre_of_thorns", "shattered_gods_dungeon"],
    zoneNames: ["Chambers of the Deep", "Theatre of Thorns", "Shattered Gods Dungeon"] },
];

export const DIMMING_REGION_IDS = new Set(DIMMING_REGIONS.map(r => r.id));

export function dimmingRegionForZone(zoneId: string): DimmingRegion | null {
  return DIMMING_REGIONS.find(r => r.zoneIds.includes(zoneId)) ?? null;
}

// ---- Tiers and their exact printed effects ----------------------------
export type DimmingTierId = "gloomy" | "dim" | "steady" | "bright" | "radiant";

export interface DimmingTier {
  id: DimmingTierId;
  label: string;
  emoji: string;
  /** Lowest meter value in this tier. */
  minMeter: number;
  /** Shop buy prices are multiplied by this (0.90 = 10% cheaper). */
  shopBuyMult: number;
  /** Shop sell prices are multiplied by this (1.10 = 10% more). */
  shopSellMult: number;
  /** Coin drops and loot chance are multiplied by this. */
  lootMult: number;
  /** Chance (%) a non-boss creature spawns as a Hollow elite. */
  eliteChancePct: number;
  blurb: string;
}

export const DIMMING_TIERS: DimmingTier[] = [
  { id: "gloomy", label: "Gloomy", emoji: "🌑", minMeter: -100,
    shopBuyMult: 1.10, shopSellMult: 0.90, lootMult: 1.30, eliteChancePct: 20,
    blurb: "The Gloom is bold here. Richer loot, Hollow elites, wary shopkeepers." },
  { id: "dim", label: "Dim", emoji: "🌒", minMeter: -59,
    shopBuyMult: 1.05, shopSellMult: 0.95, lootMult: 1.15, eliteChancePct: 10,
    blurb: "Shadows linger. Better loot, some Hollow elites, dearer shops." },
  { id: "steady", label: "Steady", emoji: "🏮", minMeter: -24,
    shopBuyMult: 1.00, shopSellMult: 1.00, lootMult: 1.00, eliteChancePct: 0,
    blurb: "An ordinary light. Normal prices, normal loot, no Hollow elites." },
  { id: "bright", label: "Bright", emoji: "☀️", minMeter: 25,
    shopBuyMult: 0.95, shopSellMult: 1.05, lootMult: 1.05, eliteChancePct: 0,
    blurb: "Roads feel safer. Cheaper shops and a little extra loot." },
  { id: "radiant", label: "Radiant", emoji: "✨", minMeter: 60,
    shopBuyMult: 0.90, shopSellMult: 1.10, lootMult: 1.10, eliteChancePct: 0,
    blurb: "The region glows. Best prices, generous loot, festivals in the air." },
];

export const DIMMING_MIN = -100;
export const DIMMING_MAX = 100;
/** Until this many Quest Points, no region can fall below Steady. */
export const DIMMING_EARLY_QP = 10;
export const DIMMING_EARLY_FLOOR = -24;

export function dimmingTierForMeter(meter: number): DimmingTier {
  const m = clampMeter(meter);
  let tier = DIMMING_TIERS[0];
  for (const t of DIMMING_TIERS) if (m >= t.minMeter) tier = t;
  return tier;
}

/**
 * The effects that actually apply, after the difficulty adjustment.
 * Story halves dim penalties (prices halfway back to normal, elite
 * chance halved, rounded down) and never reduces bright benefits or
 * the dim loot bonus. Other difficulties use the printed table as-is;
 * their own loot/damage multipliers (kindled.ts) still apply on top.
 */
export function dimmingEffects(tier: DimmingTier, difficulty?: DimmingDifficulty | string | null): DimmingTier {
  if (difficulty !== "story") return tier;
  const halfway = (mult: number) => mult > 1 && tier.id !== "bright" && tier.id !== "radiant"
    ? 1 + (mult - 1) / 2
    : mult < 1 ? 1 - (1 - mult) / 2 : mult;
  // Loot bonus is a reward, not a penalty: Story keeps it whole.
  return {
    ...tier,
    shopBuyMult: tier.shopBuyMult > 1 ? halfway(tier.shopBuyMult) : tier.shopBuyMult,
    shopSellMult: tier.shopSellMult < 1 ? halfway(tier.shopSellMult) : tier.shopSellMult,
    eliteChancePct: Math.floor(tier.eliteChancePct / 2),
  };
}

/** Exact shop price under these effects. Buy rounds up, sell rounds down, never below 1. */
export function dimmingShopPrice(basePrice: number, effects: DimmingTier, kind: "buy" | "sell"): number {
  const base = Math.max(0, Math.floor(basePrice) || 0);
  if (base === 0) return 0;
  const mult = kind === "buy" ? effects.shopBuyMult : effects.shopSellMult;
  // Epsilon guard: 100 x 1.10 is 110.000...01 in floats and must price at 110, not 111.
  return Math.max(1, kind === "buy" ? Math.ceil(base * mult - 1e-9) : Math.floor(base * mult + 1e-9));
}

/** Exact coin drop under these effects (rounded, never negative). */
export function dimmingLootCoins(baseCoins: number, effects: DimmingTier): number {
  return Math.max(0, Math.round(Math.max(0, baseCoins || 0) * effects.lootMult));
}

/** True if this spawn roll (0 up to but not including 1) makes a Hollow elite. Bosses never roll. */
export function isHollowEliteSpawn(roll: number, effects: DimmingTier): boolean {
  return effects.eliteChancePct > 0 && roll >= 0 && roll < effects.eliteChancePct / 100;
}

/** Hollow elite strength, printed: same shape as a Gloom variant, a step gentler. */
export const HOLLOW_ELITE_HP_MULT = 1.4;
export const HOLLOW_ELITE_MAXHIT_MULT = 1.2;
export const HOLLOW_ELITE_LEVEL_BONUS = 4;
/** Bonus coins for felling a Hollow elite: half its base HP, rounded up, minimum 5. */
export function hollowEliteBonusCoins(baseHp: number): number {
  return Math.max(5, Math.ceil(Math.max(0, baseHp || 0) / 2));
}

// ---- Derived brightening (already proven by the save) -----------------
// Id -> zone maps verified against shrines.ts (13 shrines),
// lantern.ts (4 lantern secrets) and sideways.ts (10 gloom secrets).
export const SHRINE_ZONE: Record<string, string> = {
  shrine_starter_isle: "starter_isle", shrine_brindle: "brindle_mainland",
  shrine_grimjaw: "grimjaw_lair", shrine_skeleton_crypt: "skeleton_crypt",
  shrine_dragon_crypt: "dragon_crypt", shrine_slayer_crypt: "slayer_crypt",
  shrine_hero_cottage: "hero_cottage", shrine_deep_emberwilds: "deep_emberwilds",
  shrine_cindervale: "cindervale_isle", shrine_farming_guild: "farming_guild",
  shrine_guild_hall: "guild_hall", shrine_sunken_crypts: "sunken_crypts",
  shrine_shattered_gods: "shattered_gods_dungeon",
};
export const LANTERN_SECRET_ZONE: Record<string, string> = {
  secret_starter_grove: "starter_isle", secret_crypt_niche: "skeleton_crypt",
  secret_slayer_alcove: "slayer_crypt", secret_sunken_vault: "sunken_crypts",
};
export const GLOOM_SECRET_ZONE: Record<string, string> = {
  gloom_secret_starter_isle: "starter_isle", gloom_secret_brindle_mainland: "brindle_mainland",
  gloom_secret_skeleton_crypt: "skeleton_crypt", gloom_secret_slayer_crypt: "slayer_crypt",
  gloom_secret_hero_cottage: "hero_cottage", gloom_secret_deep_emberwilds: "deep_emberwilds",
  gloom_secret_cindervale_isle: "cindervale_isle", gloom_secret_farming_guild: "farming_guild",
  gloom_secret_guild_hall: "guild_hall", gloom_secret_sunken_crypts: "sunken_crypts",
};

/** Printed derived points. Relighting is the big one; secrets are smaller. */
export const DERIVED_POINTS = { shrineRelit: 10, lanternSecret: 5, gloomSecret: 5 } as const;

/**
 * The save-like snapshot the meter is derived from. Every field is
 * optional so old saves read as "not done yet", never as a crash.
 * Field names mirror PlayerState so the integrator passes state.player.
 */
export interface DimmingPlayerLike {
  questPoints?: number;
  difficulty?: string;
  lantern?: { claimed?: string[] };
  sideways?: { shrinesLit?: string[]; gloomSecretsClaimed?: string[] };
}

/** Derived bright points for one region, from save-proven deeds only. */
export function derivedDimmingPoints(player: DimmingPlayerLike | undefined, regionId: string): number {
  const region = DIMMING_REGIONS.find(r => r.id === regionId);
  if (!region) return 0;
  const inRegion = (map: Record<string, string>, ids: string[] | undefined) =>
    new Set((ids ?? []).filter(id => map[id] && region.zoneIds.includes(map[id]))).size;
  return inRegion(SHRINE_ZONE, player?.sideways?.shrinesLit) * DERIVED_POINTS.shrineRelit
    + inRegion(LANTERN_SECRET_ZONE, player?.lantern?.claimed) * DERIVED_POINTS.lanternSecret
    + inRegion(GLOOM_SECRET_ZONE, player?.sideways?.gloomSecretsClaimed) * DERIVED_POINTS.gloomSecret;
}

// ---- Recorded drift + Gloom Sight state (add-only save field) ---------
export interface DimmingState {
  version: 1;
  /** Recorded meter drift per region id, each -100..100. */
  drift: Record<string, number>;
  /** Gloom Sight balance, 0..99. */
  sight: number;
  /** One-time sight upgrade ids owned (SIGHT_UPGRADES). */
  sightUnlocks: string[];
  /** First-time sight sources already paid, "source:id" entries. */
  sightSeen: string[];
  /** Repeatable lore pages bought with Sight. */
  sightLorePages: number;
  /** Unknown keys from a newer build ride through untouched
   *  (downgrade safety, same convention as SidewaysState);
   *  dangerous keys are dropped by the sanitizer. */
  [key: string]: unknown;
}

export function defaultDimmingState(): DimmingState {
  return { version: 1, drift: {}, sight: 0, sightUnlocks: [], sightSeen: [], sightLorePages: 0 };
}

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const rec = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const list = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
const intIn = (v: unknown, min: number, max: number): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : 0;

export function clampMeter(meter: number): number {
  return Math.max(DIMMING_MIN, Math.min(DIMMING_MAX, Math.floor(meter) || 0));
}

/** Add-only save sanitizer: safe on missing, old, or tampered saves. */
export function sanitizeDimmingState(raw: unknown): DimmingState {
  const recIn = rec(raw);
  const driftIn = rec(recIn.drift);
  const drift: Record<string, number> = {};
  for (const region of DIMMING_REGIONS) {
    if (region.id in driftIn) drift[region.id] = intIn(driftIn[region.id], DIMMING_MIN, DIMMING_MAX);
  }
  const out: DimmingState = {
    version: 1,
    drift,
    sight: intIn(recIn.sight, 0, SIGHT_CAP),
    sightUnlocks: [...new Set(list(recIn.sightUnlocks).filter(id => SIGHT_UPGRADE_IDS.has(id)))],
    sightSeen: [...new Set(list(recIn.sightSeen).filter(s => /^[a-z_]+:[\w-]+$/.test(s)))].slice(0, 512),
    sightLorePages: intIn(recIn.sightLorePages, 0, 9999),
  };
  for (const [k, v] of Object.entries(recIn)) {
    if (["version", "drift", "sight", "sightUnlocks", "sightSeen", "sightLorePages"].includes(k)) continue;
    if (DANGEROUS_KEYS.has(k)) continue;
    out[k] = v;
  }
  return out;
}

// ---- The meter ---------------------------------------------------------
/**
 * One region's meter: derived points + recorded drift, clamped, with
 * the new-hero floors applied (Starter Isle never dims; before
 * DIMMING_EARLY_QP Quest Points nothing falls below Steady).
 */
export function dimmingMeter(
  state: DimmingState | undefined,
  player: DimmingPlayerLike | undefined,
  regionId: string,
): number {
  let meter = clampMeter(derivedDimmingPoints(player, regionId) + (state?.drift[regionId] ?? 0));
  if (regionId === "starter_isle") meter = Math.max(0, meter);
  else if ((player?.questPoints ?? 0) < DIMMING_EARLY_QP) meter = Math.max(DIMMING_EARLY_FLOOR, meter);
  return meter;
}

/** Meter + tier + difficulty-adjusted effects for the zone you are in. */
export function dimmingForZone(
  state: DimmingState | undefined,
  player: DimmingPlayerLike | undefined,
  zoneId: string,
): { region: DimmingRegion; meter: number; tier: DimmingTier; effects: DimmingTier } | null {
  const region = dimmingRegionForZone(zoneId);
  if (!region) return null;
  const meter = dimmingMeter(state, player, region.id);
  const tier = dimmingTierForMeter(meter);
  return { region, meter, tier, effects: dimmingEffects(tier, player?.difficulty) };
}

// ---- Recorded deeds -----------------------------------------------------
/**
 * Deeds the save cannot prove on its own, recorded as drift. Shrines
 * and secrets are NOT here — they are derived, so recording them
 * would count them twice.
 */
export const DIMMING_DEEDS = {
  boss_defeated: 12,   // a Boss Codex boss falls in this region
  quest_complete: 8,   // a quest is finished in this region
  echo_felled: 6,      // a Hollow Echo hunter is felled here
  death: -6,           // you die in this region (tutorial deaths exempt: Starter Isle floor)
  dark_choice: -10,    // a printed dark story choice in this region
  gloom_camping: -4,   // a Hollow Echo arrives: you stayed in the Gloom too long here
} as const;
export type DimmingDeed = keyof typeof DIMMING_DEEDS;

export const DIMMING_DEED_TEXT: Record<DimmingDeed, string> = {
  boss_defeated: "Defeat a boss here (+12)",
  quest_complete: "Finish a quest here (+8)",
  echo_felled: "Fell a Hollow Echo hunter here (+6)",
  death: "Dying here dims it (-6)",
  dark_choice: "A dark choice here dims it (-10)",
  gloom_camping: "Staying in the Gloom until an Echo hunts dims it (-4)",
};

/**
 * Record one deed. Pass the zone it happened in; the region is looked
 * up. Returns the new state and the exact drift change applied (0 if
 * the zone is unknown or drift is already at its cap).
 */
export function applyDimmingDeed(
  state: DimmingState,
  zoneId: string,
  deed: DimmingDeed,
): { state: DimmingState; regionId: string | null; delta: number } {
  const region = dimmingRegionForZone(zoneId);
  if (!region) return { state, regionId: null, delta: 0 };
  const before = state.drift[region.id] ?? 0;
  const after = clampMeter(before + DIMMING_DEEDS[deed]);
  return {
    state: { ...state, drift: { ...state.drift, [region.id]: after } },
    regionId: region.id,
    delta: after - before,
  };
}

// ---- Gloom Sight: earn, spend, hoarding --------------------------------
export const SIGHT_CAP = 99;
/** Holding more than this makes Gloom pressure build faster. */
export const SIGHT_HOARD_THRESHOLD = 20;

export const SIGHT_SOURCES = {
  boss_first: 3,     // first defeat of a Boss Codex boss (per boss id)
  secret_first: 2,   // first claim of a lantern or gloom secret (per secret id)
  wisp_first: 1,     // first read of a wisp note (per wisp id)
  echo_felled: 1,    // each Hollow Echo felled (repeatable, no id)
} as const;
export type SightSource = keyof typeof SIGHT_SOURCES;
const FIRST_TIME_SOURCES = new Set<SightSource>(["boss_first", "secret_first", "wisp_first"]);

export const SIGHT_SOURCE_TEXT: Record<SightSource, string> = {
  boss_first: "First defeat of a boss: +3 Sight (once per boss)",
  secret_first: "First claim of a lantern or gloom secret: +2 Sight (once per secret)",
  wisp_first: "First read of a wisp note: +1 Sight (once per note)",
  echo_felled: "Felling a Hollow Echo: +1 Sight (every time)",
};

export interface SightUpgrade {
  id: string;
  name: string;
  cost: number;
  /** Repeatable sinks (lore pages) can be bought again and again. */
  repeatable: boolean;
  /** Always false: Sight never gates story, quests, areas or endings. */
  gatesStory: false;
  text: string;
}

export const SIGHT_UPGRADES: SightUpgrade[] = [
  { id: "hidden_outlines", name: "Hidden Outlines", cost: 5, repeatable: false, gatesStory: false,
    text: "Creatures hidden in dark areas show a faint outline beyond your lantern light. You still cannot attack what you cannot reach with light." },
  { id: "trickster_marks", name: "Trickster Marks", cost: 6, repeatable: false, gatesStory: false,
    text: "Lying wisp notes are marked with a small crooked sign, so you know which hints to doubt." },
  { id: "gate_hints", name: "Gate Hints", cost: 8, repeatable: false, gatesStory: false,
    text: "Unrevealed gloom gates and unclaimed secrets show a faint hint marker on the minimap." },
  { id: "secret_whispers", name: "Secret Whispers", cost: 12, repeatable: false, gatesStory: false,
    text: "Within 6 tiles of an unclaimed secret you hear a soft whisper and see which way it lies." },
  { id: "lore_page", name: "Codex Lore Page", cost: 3, repeatable: true, gatesStory: false,
    text: "A new page of lantern lore for your codex. Pure reading; buy as many as curiosity demands." },
];
export const SIGHT_UPGRADE_IDS = new Set(SIGHT_UPGRADES.filter(u => !u.repeatable).map(u => u.id));

export function hasSightUpgrade(state: DimmingState | undefined, id: string): boolean {
  return !!state?.sightUnlocks.includes(id);
}

/**
 * Earn Sight. First-time sources need the id of the boss/secret/wisp
 * and pay once per id; echo_felled pays every time. Returns the new
 * state and the exact amount actually banked (0 if already seen or
 * the 99 cap is full — overflow is lost, and that is printed).
 */
export function earnSight(
  state: DimmingState,
  source: SightSource,
  id?: string,
): { state: DimmingState; gained: number; alreadySeen: boolean } {
  const key = FIRST_TIME_SOURCES.has(source) ? `${source}:${id ?? ""}` : null;
  if (key && (!id || state.sightSeen.includes(key))) {
    return { state, gained: 0, alreadySeen: true };
  }
  const gained = Math.min(SIGHT_SOURCES[source], SIGHT_CAP - state.sight);
  return {
    state: {
      ...state,
      sight: state.sight + gained,
      sightSeen: key ? [...state.sightSeen, key] : state.sightSeen,
    },
    gained,
    alreadySeen: false,
  };
}

/**
 * Spend Sight at the cottage/codex. Fails cleanly (state unchanged,
 * ok: false, plain reason) if you cannot afford it or already own a
 * one-time upgrade. Never touches story state.
 */
export function spendSight(
  state: DimmingState,
  upgradeId: string,
): { state: DimmingState; ok: boolean; reason: string } {
  const upgrade = SIGHT_UPGRADES.find(u => u.id === upgradeId);
  if (!upgrade) return { state, ok: false, reason: "That sight upgrade does not exist." };
  if (!upgrade.repeatable && hasSightUpgrade(state, upgradeId)) {
    return { state, ok: false, reason: `You already have ${upgrade.name}.` };
  }
  if (state.sight < upgrade.cost) {
    return { state, ok: false, reason: `${upgrade.name} costs ${upgrade.cost} Gloom Sight; you have ${state.sight}.` };
  }
  return {
    state: {
      ...state,
      sight: state.sight - upgrade.cost,
      sightUnlocks: upgrade.repeatable ? state.sightUnlocks : [...state.sightUnlocks, upgradeId],
      sightLorePages: upgradeId === "lore_page" ? state.sightLorePages + 1 : state.sightLorePages,
    },
    ok: true,
    reason: `${upgrade.name} learned for ${upgrade.cost} Gloom Sight.`,
  };
}

/**
 * Hoarding pressure: how much faster Gloom pressure builds while you
 * hold this much Sight. Printed tiers; spending back to 20 or below
 * removes it entirely. The integrator multiplies pressure gain by
 * this (sideways.ts gloomTicks) — decay is unchanged.
 */
export function sightHoardPressureMult(sight: number): number {
  if (sight > 50) return 1.5;
  if (sight > 35) return 1.25;
  if (sight > SIGHT_HOARD_THRESHOLD) return 1.1;
  return 1;
}

export function sightHoardText(sight: number): string {
  const mult = sightHoardPressureMult(sight);
  if (mult === 1) return `Holding ${sight} Gloom Sight. Up to ${SIGHT_HOARD_THRESHOLD} is safe; above that the Gloom notices you faster.`;
  return `Holding ${sight} Gloom Sight — the Gloom notices a bright mind: Gloom pressure builds ×${mult} until you spend down to ${SIGHT_HOARD_THRESHOLD} or below.`;
}

// ---- Journal view model + printed text ----------------------------------
export interface DimmingRegionView {
  region: DimmingRegion;
  meter: number;
  tier: DimmingTier;
  effects: DimmingTier;
  derivedPoints: number;
  drift: number;
  /** Exact one-line effects at this tier and difficulty. */
  effectsText: string;
  /** Plain steps to the next brighter tier, or why none is needed. */
  howToBrighten: string;
}

const pct = (mult: number) => `${mult >= 1 ? "+" : ""}${Math.round((mult - 1) * 100)}%`;

export function dimmingEffectsText(effects: DimmingTier): string {
  return `Shop buy prices ${pct(effects.shopBuyMult)}, sell prices ${pct(effects.shopSellMult)}, `
    + `loot ${pct(effects.lootMult)}, Hollow elite chance ${effects.eliteChancePct}%`
    + (effects.eliteChancePct > 0
      ? ` (elites: +${Math.round((HOLLOW_ELITE_HP_MULT-1)*100)}% HP, +${Math.round((HOLLOW_ELITE_MAXHIT_MULT-1)*100)}% max hit, +${HOLLOW_ELITE_LEVEL_BONUS} combat level, bonus coins of half their base HP, minimum 5)`
      : ``) + `.`;
}

export function howToBrightenText(meter: number, regionId: string): string {
  const tier = dimmingTierForMeter(meter);
  if (tier.id === "radiant") return "Radiant already — the brightest a region can be. Keep relighting and helping to hold it there.";
  const next = DIMMING_TIERS[DIMMING_TIERS.indexOf(tier) + 1];
  const need = next.minMeter - meter;
  const floorNote = regionId === "starter_isle" ? " Starter Isle never dims." : "";
  return `${need} more points to ${next.label}. Relight this region's shrines (+${DERIVED_POINTS.shrineRelit} each), `
    + `claim its secrets (+${DERIVED_POINTS.lanternSecret} each), defeat its bosses (+${DIMMING_DEEDS.boss_defeated}), `
    + `finish its quests (+${DIMMING_DEEDS.quest_complete}) or fell Hollow Echoes here (+${DIMMING_DEEDS.echo_felled}). `
    + `Dying here (-6), dark choices (-10) and camping in the Gloom (-4) dim it again.${floorNote}`;
}

export function dimmingViewModel(
  state: DimmingState | undefined,
  player: DimmingPlayerLike | undefined,
): DimmingRegionView[] {
  return DIMMING_REGIONS.map(region => {
    const meter = dimmingMeter(state, player, region.id);
    const tier = dimmingTierForMeter(meter);
    const effects = dimmingEffects(tier, player?.difficulty);
    return {
      region, meter, tier, effects,
      derivedPoints: derivedDimmingPoints(player, region.id),
      drift: state?.drift[region.id] ?? 0,
      effectsText: dimmingEffectsText(effects),
      howToBrighten: howToBrightenText(meter, region.id),
    };
  });
}

export function dimmingSummary(
  state: DimmingState | undefined,
  player: DimmingPlayerLike | undefined,
  zoneId?: string,
): string {
  const sight = state?.sight ?? 0;
  const here = zoneId ? dimmingForZone(state, player, zoneId) : null;
  const hereText = here
    ? `${here.region.name} is ${here.tier.label} ${here.tier.emoji} (${here.meter > 0 ? "+" : ""}${here.meter}): ${dimmingEffectsText(here.effects)} `
    : "";
  return `${hereText}Gloom Sight: ${sight}. ${sightHoardText(sight)}`;
}

export const DIMMING_RULES_TEXT =
  "Every region has a Dimming meter from -100 to +100, printed in your journal: "
  + DIMMING_TIERS.map((t, i) => `${t.label} ${t.emoji} (${t.minMeter >= 0 ? "+" : ""}${t.minMeter} to ${i + 1 < DIMMING_TIERS.length ? DIMMING_TIERS[i + 1].minMeter - 1 : DIMMING_MAX}: buy ${pct(t.shopBuyMult)}, sell ${pct(t.shopSellMult)}, loot ${pct(t.lootMult)}, Hollow elites ${t.eliteChancePct}%)`).join("; ")
  + ". Relighting a region's shrines (+10 each) and claiming its secrets (+5 each) brighten it for good; "
  + "defeating its bosses (+12), finishing its quests (+8) and felling Hollow Echoes there (+6) brighten it too. "
  + "Dying there (-6), dark choices (-10) and staying in the Gloom until an Echo hunts you (-4) dim it. "
  + "Dim regions pay richer loot but spawn Hollow elites (+40% HP, +20% max hit, +4 combat level, bonus coins of half their base HP, minimum 5) and their shops charge more; "
  + "bright regions are cheaper and safer. Neither is wrong — dim is a farming choice, bright is a comfort choice. "
  + `New heroes are protected: before ${DIMMING_EARLY_QP} Quest Points no region can fall below Steady, and Starter Isle never dims. `
  + "On Story difficulty dim penalties are halved and bright benefits are never reduced. "
  + "Dimming never locks a quest, area or ending, and bosses are never Hollow elites.";

export const SIGHT_RULES_TEXT =
  "Gloom Sight is earned by curiosity, never bought or traded: "
  + Object.values(SIGHT_SOURCE_TEXT).join("; ").toLowerCase()
  + `. Spend it at your cottage or codex on sight upgrades — ${SIGHT_UPGRADES.map(u => `${u.name} (${u.cost}${u.repeatable ? ", repeatable" : ""})`).join(", ")}`
  + " — perception, lore and cosmetics only. Gloom Sight never gates the story, a quest, an area or an ending. "
  + `Holding more than ${SIGHT_HOARD_THRESHOLD} Sight makes the Gloom notice you faster (pressure ×1.1 above ${SIGHT_HOARD_THRESHOLD}, ×1.25 above 35, ×1.5 above 50), so spend it or accept the risk. `
  + `Your balance caps at ${SIGHT_CAP}; Sight earned past the cap is lost.`;
