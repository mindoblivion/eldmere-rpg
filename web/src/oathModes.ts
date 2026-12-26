// Oath Modes — Second Oath (NG+), Iron Oath, Ashen Oath (Lane B, Dec 26 2026).
//
// One add-only save field, `player.oathModes`, carries three things:
//   * Second Oath: after the story ends, swear it again. The hero,
//     skills, gear, bank, house and every collection carry over; the
//     story (quests, oath points, faction standing, bounties) resets
//     and every creature grows stronger by the printed scaling below.
//   * Iron Oath: chosen at hero creation, permanent. The Grand Market
//     is closed to you — everything you own, you earned or made.
//     NPC shops, token shops and your own bank stay open (steel nails
//     are shop-only in the current data, so closing shops would
//     soft-lock Act 2; see SPEC.md).
//   * Ashen Oath: chosen at hero creation, permanent, one life. It
//     includes the Iron restriction. Death ends the hero: a memorial
//     record is kept in the save and in a device-local Hall of the
//     Fallen that survives starting a new hero.
//
// Printed rules (creator, journal, market dialog and memorial screen
// all read these constants, so the numbers cannot drift):
//   * Second Oath needs every main quest done, one cycle at a time,
//     up to cycle 9. Cycle c: creature HP x(1 + 0.5c), max hit
//     x(1 + 0.25c) (rounded up, at least +1 when it can hit at all),
//     combat level +10c, attack/strength/defence/ranged/magic levels
//     +5c, coin drops x(1 + 0.25c). Bosses scale too; the practice
//     dummy and non-combat creatures never change. Entering a cycle
//     grants its title (Twice-Sworn, Thrice-Sworn, ...).
//   * Iron/Ashen are creation-time only and can never be added to, or
//     removed from, an existing hero. A hero from before this wave is
//     a standard hero, forever.
//   * Ashen Oath forbids the Story difficulty (minimum Oathsworn);
//     every other difficulty choice stays free, even mid-quest.
//     "Ashen Oath" (the mode) is not "Ashen" (the difficulty).
//
// This module is pure data + predicates + save-record transforms (no
// engine import, no storage, no clock of its own: `now` is injected),
// so engine, creator, HUD, journal, dialogs and tests share one
// truth. State-changing actions live in engine.ts / saveSlots.ts per
// INTEGRATION.md. The transform functions never mutate their input:
// the Second Oath and the Ashen death are computed on a clone,
// verified, snapshot-written, and only then adopted (snapshot safety
// protocol in INTEGRATION.md).

import {
  completedLedgerTaskIds, sanitizeLedgerState,
} from "./ledgers";

export type OathMode = "standard" | "iron" | "ashen";
export type OathStatus = "alive" | "fallen";

/** The quest whose hand-in ends the story (storyEngine BRANCH_ENDING_QUEST). */
export const FINAL_MAIN_QUEST_ID = "act5_the_ninth_oath";
/** Main quests in the shipped story (storyEngine STORY_QUESTS, main:true). */
export const MAIN_QUEST_COUNT = 8;
/** Highest Second Oath cycle. Cycle 0 is the first telling. */
export const MAX_OATH_CYCLE = 9;
/** Ashen includes the Iron market restriction (hardcore precedent). */
export const ASHEN_INCLUDES_IRON = true;
/** Device-local Hall of the Fallen storage key (separate from the hero save). */
export const MEMORIAL_HALL_KEY = "dungeon_quest_memorial_hall";
export const MEMORIAL_HALL_CAP = 50;

// ---- Printed scaling numbers ----------------------------------------
export const NG_HP_PER_CYCLE = 0.5;
export const NG_MAXHIT_PER_CYCLE = 0.25;
export const NG_COMBAT_LEVEL_PER_CYCLE = 10;
export const NG_STAT_LEVEL_PER_CYCLE = 5;
export const NG_COIN_PER_CYCLE = 0.25;

export interface MemorialRecord {
  /** Deterministic dedupe id: same death written twice is one record. */
  id: string;
  heroName: string;
  heroClass: string;
  mode: OathMode;
  /** Second Oath cycle the hero fell in (0 = first telling). */
  cycle: number;
  combatLevel: number;
  totalLevel: number;
  questPoints: number;
  mainQuestsDone: number;
  storyCompletions: number;
  /** Where and how: zone id plus a short player-facing cause. */
  zoneId: string;
  cause: string;
  /** Epoch ms. */
  fallenAt: number;
  /** Epoch ms the hero was created, or null for a pre-wave hero. */
  createdAt: number | null;
  [key: string]: unknown;
}

/** Add-only save field `player.oathModes`; sanitized by sanitizeOathModes. */
export interface OathModesState {
  v: 1;
  mode: OathMode;
  /** Second Oath cycle: 0 = first telling, 1..9 = sworn again. */
  cycle: number;
  status: OathStatus;
  /** Earned badge ids (BADGE_DEFS + oath_cycle_N), de-duplicated. */
  badges: string[];
  /** Times the main story has been finished (once per cycle at most). */
  storyCompletions: number;
  /** Cycle whose completion was last counted; -1 = none yet. */
  lastCountedCycle: number;
  /** Deaths recorded since this field existed (Ashen: 0 while alive). */
  deathsRecorded: number;
  /** Epoch ms the hero was created, or null for a pre-wave hero. */
  createdAt: number | null;
  /** Epoch ms the current cycle began, or null in cycle 0. */
  cycleStartedAt: number | null;
  /** Set exactly when status is "fallen" (Ashen only). */
  memorial: MemorialRecord | null;
  /** Unknown keys from a newer build ride through the sanitizer
   *  untouched (downgrade safety); dangerous keys are dropped. */
  [key: string]: unknown;
}

export function defaultOathModes(mode: OathMode = "standard", now: number | null = null): OathModesState {
  return {
    v: 1,
    mode: isOathMode(mode) ? mode : "standard",
    cycle: 0,
    status: "alive",
    badges: [],
    storyCompletions: 0,
    lastCountedCycle: -1,
    deathsRecorded: 0,
    createdAt: validEpoch(now),
    cycleStartedAt: null,
    memorial: null,
  };
}

export function isOathMode(v: unknown): v is OathMode {
  return v === "standard" || v === "iron" || v === "ashen";
}

// ---- Mode definitions + printed rules --------------------------------

export interface OathModeDef {
  id: OathMode;
  name: string;
  emoji: string;
  blurb: string;
  rules: string;
}

export const IRON_RULES_TEXT =
  "Iron Oath: the Grand Market is closed to you — no buy offers, no sell offers, " +
  "ever. Everything you own, you earned, gathered or made yourself. NPC shops, " +
  "reward-token shops and your own bank stay open. Chosen when the hero is made; " +
  "it can never be added or removed later. Finish the story to earn the Iron Oath badge.";

export const ASHEN_RULES_TEXT =
  "Ashen Oath: one life. Death ends this hero for good — no gravestone, no waking " +
  "at a shrine. A memorial is kept in the Hall of the Fallen. The Grand Market is " +
  "closed to you, as it is for the Iron Oath, and the Story difficulty is refused " +
  "(Oathsworn or harder). Chosen when the hero is made; it can never be added or " +
  "removed later. Finish the story alive to earn the Ashen Oath badge. " +
  "(Ashen Oath is the mode; Ashen is also a difficulty name — they are different things.)";

export const SECOND_OATH_RULES_TEXT =
  `Second Oath: when every main quest is done, swear the oath again. You keep your ` +
  `hero, skills, gear, pack, bank, house, pets and every collection (codex, treasure ` +
  `album, boss trophies, titles, battle honours). The story starts over — quests, ` +
  `oath points, faction standing and bounties reset, and quest rewards can be earned ` +
  `again. Lantern Ledger tasks already complete stay complete, crypt chests looted ` +
  `stay counted, and any open Deepening key run is abandoned (its key is unchanged). ` +
  `Creatures grow stronger each cycle (up to cycle ${MAX_OATH_CYCLE}): per cycle, ` +
  `HP +${NG_HP_PER_CYCLE * 100}%, max hit +${NG_MAXHIT_PER_CYCLE * 100}%, combat level ` +
  `+${NG_COMBAT_LEVEL_PER_CYCLE}, fighting levels +${NG_STAT_LEVEL_PER_CYCLE}, coin drops ` +
  `+${NG_COIN_PER_CYCLE * 100}%. Bosses scale too. Each cycle grants a new title. ` +
  `Your pre-oath hero is kept as the restore backup, and you can export the save first.`;

export const OATH_MODE_DEFS: OathModeDef[] = [
  {
    id: "standard", name: "Oathsworn", emoji: "🏮",
    blurb: "The intended Eldmere. Market open, death wakes you at a shrine.",
    rules: "No restrictions. The Grand Market is open and death costs a gravestone, not the hero.",
  },
  {
    id: "iron", name: "Iron Oath", emoji: "⚒️",
    blurb: "Self-sufficient. The Grand Market is closed to you, forever.",
    rules: IRON_RULES_TEXT,
  },
  {
    id: "ashen", name: "Ashen Oath", emoji: "🕯️",
    blurb: "One life, market closed. Death ends the hero; a memorial remains.",
    rules: ASHEN_RULES_TEXT,
  },
];

export function oathModeDef(mode: OathMode): OathModeDef {
  return OATH_MODE_DEFS.find(d => d.id === mode) ?? OATH_MODE_DEFS[0];
}

/** True when the Grand Market refuses this hero (Iron, and Ashen via Iron). */
export function marketClosedFor(mode: OathMode): boolean {
  return mode === "iron" || (mode === "ashen" && ASHEN_INCLUDES_IRON);
}

export function canUseGrandMarket(state: Pick<OathModesState, "mode" | "status">): boolean {
  return state.status === "alive" && !marketClosedFor(state.mode);
}

export function marketRefusalText(state: Pick<OathModesState, "mode">): string {
  const def = oathModeDef(state.mode);
  return `${def.emoji} The Grand Market is closed to the ${def.name}. Everything you own, you earned or made yourself. NPC shops and your bank remain open.`;
}

/** Ashen refuses the Story difficulty; everything else is always free. */
export function difficultyAllowedFor(mode: OathMode, difficultyId: string): boolean {
  return !(mode === "ashen" && difficultyId === "story");
}

/** The difficulty a hero actually plays at, after the Ashen floor. */
export function clampDifficultyForMode(mode: OathMode, difficultyId: string): string {
  return difficultyAllowedFor(mode, difficultyId) ? difficultyId : "oathsworn";
}

// ---- Titles + badges ---------------------------------------------------

const OATH_TITLES: Record<number, string> = {
  1: "Twice-Sworn",
  2: "Thrice-Sworn",
  3: "Fourfold-Sworn",
  4: "Fivefold-Sworn",
  5: "Sixfold-Sworn",
  6: "Sevenfold-Sworn",
  7: "Eightfold-Sworn",
  8: "Ninefold-Sworn",
  9: "Tenfold-Sworn",
};

/** Title granted on entering a Second Oath cycle (null in cycle 0). */
export function titleForCycle(cycle: number): string | null {
  const c = clampCycle(cycle);
  return c === 0 ? null : OATH_TITLES[c];
}

/** "the Second Oath" for cycle 1, "the first telling" for cycle 0. */
export function oathCycleName(cycle: number): string {
  const c = clampCycle(cycle);
  if (c === 0) return "the first telling";
  const ordinals = ["", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth"];
  return `the ${ordinals[c]} Oath`;
}

export interface BadgeDef {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

export const BADGE_DEFS: BadgeDef[] = [
  {
    id: "iron_oath", name: "Iron Oath", emoji: "⚒️",
    description: "Finished the story with the Grand Market closed.",
  },
  {
    id: "ashen_oath", name: "Ashen Oath", emoji: "🕯️",
    description: "Finished the story on one life, market closed.",
  },
  {
    id: "second_oath", name: "Second Oath", emoji: "🏮",
    description: "Swore the oath again and finished the story a second time.",
  },
];

/** Badge for finishing the story in a given cycle (cycle 0 = second_oath's pair below). */
export function cycleBadgeId(cycle: number): string {
  return `oath_cycle_${clampCycle(cycle)}`;
}

export function badgeDef(id: string): BadgeDef | null {
  const known = BADGE_DEFS.find(b => b.id === id);
  if (known) return known;
  const m = /^oath_cycle_(\d+)$/.exec(id);
  if (m) {
    const cycle = Number(m[1]);
    if (cycle >= 1 && cycle <= MAX_OATH_CYCLE) {
      return {
        id, name: `${oathCycleName(cycle).replace(/^the /, "")} Complete`, emoji: "🔁",
        description: `Finished the story in ${oathCycleName(cycle)} (cycle ${cycle}).`,
      };
    }
  }
  return null;
}

export function badgeView(state: Pick<OathModesState, "badges">): (BadgeDef & { earned: boolean })[] {
  const earned = new Set(state.badges);
  const rows = BADGE_DEFS.map(d => ({ ...d, earned: earned.has(d.id) }));
  for (let c = 2; c <= MAX_OATH_CYCLE; c++) {
    const def = badgeDef(cycleBadgeId(c));
    if (def) rows.push({ ...def, earned: earned.has(def.id) });
  }
  return rows;
}

// ---- Enemy scaling ------------------------------------------------------

export interface EnemyBaseStats {
  hp: number;
  maxHit: number;
  combatLevel: number;
  attackLevel?: number;
  strengthLevel?: number;
  defenceLevel?: number;
  rangedLevel?: number;
  magicLevel?: number;
  isBoss?: boolean;
}

export interface OathScaling {
  cycle: number;
  hpMult: number;
  maxHitMult: number;
  combatLevelBonus: number;
  statLevelBonus: number;
  coinMult: number;
}

export function oathScaling(cycle: number): OathScaling {
  const c = clampCycle(cycle);
  return {
    cycle: c,
    hpMult: 1 + NG_HP_PER_CYCLE * c,
    maxHitMult: 1 + NG_MAXHIT_PER_CYCLE * c,
    combatLevelBonus: NG_COMBAT_LEVEL_PER_CYCLE * c,
    statLevelBonus: NG_STAT_LEVEL_PER_CYCLE * c,
    coinMult: 1 + NG_COIN_PER_CYCLE * c,
  };
}

/**
 * Scale one creature's BASE stats for a cycle. Pure: callers apply this
 * at spawn from the authored config (COMBAT_NPCS), never to a live
 * entity, so re-spawning can never compound. Bosses scale; a maxHit of
 * 0 (practice dummy, shrine) stays 0; HP never drops below base.
 */
export function scaleEnemyStats<T extends EnemyBaseStats>(base: T, cycle: number): T {
  const s = oathScaling(cycle);
  if (s.cycle === 0) return { ...base };
  const lvl = (v: number | undefined) =>
    typeof v === "number" && Number.isFinite(v) ? Math.floor(v) + s.statLevelBonus : v;
  return {
    ...base,
    hp: Math.max(Math.floor(base.hp), Math.ceil(base.hp * s.hpMult)),
    maxHit: base.maxHit > 0
      ? Math.max(Math.floor(base.maxHit) + 1, Math.ceil(base.maxHit * s.maxHitMult))
      : 0,
    combatLevel: Math.floor(base.combatLevel) + s.combatLevelBonus,
    attackLevel: lvl(base.attackLevel),
    strengthLevel: lvl(base.strengthLevel),
    defenceLevel: lvl(base.defenceLevel),
    rangedLevel: lvl(base.rangedLevel),
    magicLevel: lvl(base.magicLevel),
  };
}

/** Coin-drop quantity after the cycle bonus (lootEngine hook). */
export function scaledCoinQty(qty: number, cycle: number): number {
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  return Math.ceil(qty * oathScaling(cycle).coinMult);
}

// ---- Second Oath eligibility + transform --------------------------------

export type SecondOathRefusal = "story-unfinished" | "max-cycle" | "fallen";

export function canEnterSecondOath(
  state: Pick<OathModesState, "cycle" | "status">,
  storyDone: boolean,
): { ok: true } | { ok: false; reason: SecondOathRefusal; message: string } {
  if (state.status === "fallen") {
    return { ok: false, reason: "fallen", message: "A fallen hero cannot swear the oath again." };
  }
  if (!storyDone) {
    return {
      ok: false, reason: "story-unfinished",
      message: "The Second Oath waits until every main quest is done. Side quests never block it.",
    };
  }
  if (clampCycle(state.cycle) >= MAX_OATH_CYCLE) {
    return {
      ok: false, reason: "max-cycle",
      message: `There is no oath past ${oathCycleName(MAX_OATH_CYCLE)}. The lanterns remember you.`,
    };
  }
  return { ok: true };
}

/** Where the hero wakes after swearing again (Brindle Plaza spawn). */
export const SECOND_OATH_WAKE = { zoneId: "brindle_mainland", tileX: 20, tileY: 21 };

export interface SecondOathOptions {
  now: number;
  wake?: { zoneId: string; tileX: number; tileY: number };
}

/**
 * The Second Oath as a pure save-record transform. Input is a plain
 * save-shaped record (the parsed hero save); output is a NEW record.
 * The input is never mutated, so the caller can verify the output
 * (verifySecondOathTransform), snapshot-write it, and only then adopt
 * it — a failed write leaves the live hero exactly as they were.
 *
 * Reset: storyQuests, questPoints, factionRep, bounties, tracked
 * quest, slayer task, Ember Caves / raid / Thorns progress and crypt
 * wardens (the lifetime chests-looted count is kept), any active
 * Deepening key run (abandoned; keys/remnants kept), active riddle,
 * position (wake in Brindle), vitals to full, Gloom layer off.
 * Ledger tasks complete before the reset are stamped into
 * ledgers.completedTasks so NG+ never un-completes diary work.
 * Flask charges are dropped so the loader refills them.
 * Everything else — identity, skills, pack, equipment, bank, house,
 * pets, collections, titles, codex, trophies, shrines, daily oath,
 * gravestone, unknown future fields — rides through untouched.
 * The cycle title is granted and set active.
 *
 * Returns null when the record is not a hero save shape at all.
 */
export function applySecondOath(
  save: Record<string, unknown>,
  opts: SecondOathOptions,
): Record<string, unknown> | null {
  if (!isRecord(save)) return null;
  const out = cloneJson(save);
  if (!out) return null;
  const oath = sanitizeOathModes(out.oathModes);
  const cycle = clampCycle(oath.cycle) + 1;
  if (cycle > MAX_OATH_CYCLE || oath.status === "fallen") return null;

  out.storyQuests = {};
  out.questPoints = 0;
  out.factionRep = {};
  out.bounties = {};
  out.storyTrackedQuestId = null;
  out.slayerTask = null;
  out.emberCave = {
    active: false, wave: 0, totalWaves: 10,
    killsThisWave: 0, totalKillsNeeded: 0, emberTokensEarned: 0,
  };
  out.raidState = null;
  out.thornsRaidState = null;
  // Wardens reset for the new telling; chests looted is a lifetime
  // collection count (Your Records + ledger tasks) and is kept.
  const cryptBefore = isRecord(out.cryptState) ? out.cryptState : {};
  out.cryptState = {
    wardensDefeated: {},
    chestsLooted: clampInt(cryptBefore.chestsLooted, 0, 0, 999_999),
  };
  out.activeRiddle = null;
  // An open key run does not carry into the new cycle: its timer,
  // deaths and depth would stack on NG+ scaling unprinted. Keys,
  // bests and remnants ride through untouched.
  if (isRecord(out.deepening)) {
    out.deepening = { ...out.deepening, activeRun: null };
  }
  // Stamp ledger work proven complete BEFORE the story reset above
  // is read as the new state: derived quest/bounty/faction tasks
  // would otherwise un-complete, stranding finished tiers.
  {
    const ledgerBefore = sanitizeLedgerState(
      isRecord(save.ledgers) ? save.ledgers : undefined);
    const stamped = completedLedgerTaskIds(
      save as never, ledgerBefore);
    out.ledgers = {
      ...ledgerBefore,
      completedTasks: [...new Set([
        ...(ledgerBefore.completedTasks ?? []), ...stamped])],
    };
  }

  const wake = opts.wake ?? SECOND_OATH_WAKE;
  out.zoneId = wake.zoneId;
  out.tileX = wake.tileX;
  out.tileY = wake.tileY;
  if (isFiniteNumber(out.maxHp)) out.hp = out.maxHp;
  if (isFiniteNumber(out.maxPrayer)) out.prayer = out.maxPrayer;
  out.specEnergy = 100;
  out.specActive = false;
  out.runEnergy = 100;
  delete out.oathFlaskCharges; // loader defaults to a full flask
  if (isRecord(out.sideways)) {
    out.sideways = { ...out.sideways, inGloom: false, gloomTicks: 0 };
  }

  const title = titleForCycle(cycle);
  if (title) {
    const titles = Array.isArray(out.titles)
      ? out.titles.filter((t): t is string => typeof t === "string")
      : [];
    if (!titles.includes(title)) titles.push(title);
    out.titles = titles;
    out.activeTitle = title;
  }

  out.oathModes = {
    ...oath,
    cycle,
    cycleStartedAt: validEpoch(opts.now),
  } satisfies OathModesState;
  return out;
}

/**
 * Belt-and-braces check before the snapshot write: the kept half of
 * the hero must be byte-identical, the reset half must be cleared,
 * and the cycle must have advanced by exactly one. Any doubt aborts
 * the transition with the live hero untouched.
 */
export function verifySecondOathTransform(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): { ok: true } | { ok: false; problem: string } {
  const kept = [
    "name", "class", "emoji", "appearance", "skills", "inventory",
    "equipment", "equipmentAffixes", "bank", "house", "activePet",
    "treasureAlbum", "codexUnlocked", "defeatedBosses", "displayedTrophy",
    "battleHonours", "completedRiddles", "activeSigils", "guild",
    "farmingPatches", "gravestone", "difficulty", "tutorialStep", "sigilArts",
  ];
  for (const key of kept) {
    if (key in before && !deepEqualJson(before[key], after[key])) {
      return { ok: false, problem: `kept field changed: ${key}` };
    }
  }
  const titlesBefore = Array.isArray(before.titles) ? before.titles : [];
  const titlesAfter = Array.isArray(after.titles) ? after.titles : [];
  if (!titlesBefore.every(t => titlesAfter.includes(t as never))) {
    return { ok: false, problem: "a title was lost" };
  }
  if (!isRecord(after.storyQuests) || Object.keys(after.storyQuests).length !== 0) {
    return { ok: false, problem: "storyQuests not reset" };
  }
  if (after.questPoints !== 0) return { ok: false, problem: "questPoints not reset" };
  const chestsBefore = isRecord(before.cryptState)
    ? clampInt(before.cryptState.chestsLooted, 0, 0, 999_999) : 0;
  const chestsAfter = isRecord(after.cryptState)
    ? after.cryptState.chestsLooted : undefined;
  if (chestsAfter !== chestsBefore) {
    return { ok: false, problem: "crypt chests looted not kept" };
  }
  if (isRecord(after.deepening) && after.deepening.activeRun !== null
      && after.deepening.activeRun !== undefined) {
    return { ok: false, problem: "active Deepening run carried over" };
  }
  const cycleBefore = sanitizeOathModes(before.oathModes).cycle;
  const oathAfter = sanitizeOathModes(after.oathModes);
  if (oathAfter.cycle !== cycleBefore + 1) {
    return { ok: false, problem: "cycle did not advance by one" };
  }
  if (oathAfter.mode !== sanitizeOathModes(before.oathModes).mode) {
    return { ok: false, problem: "mode changed" };
  }
  if (oathAfter.status !== "alive") return { ok: false, problem: "hero not alive" };
  return { ok: true };
}

// ---- Story completion + badges -------------------------------------------

/**
 * Record a finished story (every main quest done). Pure and idempotent
 * per cycle: a repeated call in the same cycle changes nothing, so a
 * double-fired completion hook can never double-count or re-badge.
 */
export function recordStoryCompletion(
  state: OathModesState,
): { state: OathModesState; newBadges: string[] } {
  const s = sanitizeOathModes(state);
  if (s.status === "fallen" || s.lastCountedCycle >= s.cycle) {
    return { state: s, newBadges: [] };
  }
  const badges = [...s.badges];
  const grant = (id: string) => { if (!badges.includes(id)) badges.push(id); };
  const before = badges.length;
  if (s.mode === "iron") grant("iron_oath");
  if (s.mode === "ashen") grant("ashen_oath");
  if (s.cycle === 1) grant("second_oath");
  if (s.cycle >= 2) grant(cycleBadgeId(s.cycle));
  return {
    state: {
      ...s,
      badges,
      storyCompletions: s.storyCompletions + 1,
      lastCountedCycle: s.cycle,
    },
    newBadges: badges.slice(before),
  };
}

// ---- Ashen death + memorial ------------------------------------------------

export interface AshenDeathContext {
  heroName: string;
  heroClass: string;
  combatLevel: number;
  totalLevel: number;
  questPoints: number;
  mainQuestsDone: number;
  zoneId: string;
  cause: string;
}

export function memorialIdFor(
  heroName: string, mode: OathMode, cycle: number, fallenAt: number,
): string {
  const slug = heroName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "hero";
  return `memorial_${slug}_${mode}_c${clampCycle(cycle)}_${Math.floor(fallenAt)}`;
}

/**
 * The one Ashen death, as a pure transform. Returns null for a
 * non-Ashen hero and for an already-fallen hero (idempotent: a second
 * death hook — tick guard, danger tile, reload at 0 HP — can never
 * write a second memorial or resurrect the hero).
 */
export function planAshenDeath(
  state: OathModesState,
  ctx: AshenDeathContext,
  now: number,
): { state: OathModesState; memorial: MemorialRecord } | null {
  const s = sanitizeOathModes(state);
  if (s.mode !== "ashen" || s.status === "fallen") return null;
  const fallenAt = validEpoch(now) ?? 0;
  const memorial: MemorialRecord = {
    id: memorialIdFor(ctx.heroName, s.mode, s.cycle, fallenAt),
    heroName: cleanText(ctx.heroName, "Adventurer", 32),
    heroClass: cleanText(ctx.heroClass, "Wizard", 32),
    mode: s.mode,
    cycle: s.cycle,
    combatLevel: clampInt(ctx.combatLevel, 1, 1, 999),
    totalLevel: clampInt(ctx.totalLevel, 1, 1, 9999),
    questPoints: clampInt(ctx.questPoints, 0, 0, 9999),
    mainQuestsDone: clampInt(ctx.mainQuestsDone, 0, 0, MAIN_QUEST_COUNT),
    storyCompletions: s.storyCompletions,
    zoneId: cleanText(ctx.zoneId, "", 128),
    cause: cleanText(ctx.cause, "The lantern went out.", 160),
    fallenAt,
    createdAt: s.createdAt,
  };
  return {
    state: {
      ...s,
      status: "fallen",
      deathsRecorded: s.deathsRecorded + 1,
      memorial,
    },
    memorial,
  };
}

/** Count a non-Ashen death (stats only; the hero wakes as usual). */
export function recordOrdinaryDeath(state: OathModesState): OathModesState {
  const s = sanitizeOathModes(state);
  if (s.mode === "ashen" || s.status === "fallen") return s;
  return { ...s, deathsRecorded: s.deathsRecorded + 1 };
}

/** Player-facing memorial lines, shared by the death screen and the Hall. */
export function memorialLines(m: MemorialRecord): string[] {
  const def = oathModeDef(m.mode);
  const lines = [
    `🕯️ ${m.heroName}, ${m.heroClass} of the ${def.name}, has fallen.`,
    `Combat ${m.combatLevel} · Total level ${m.totalLevel} · ${m.questPoints} oath points`,
    `Main quests finished: ${m.mainQuestsDone}/${MAIN_QUEST_COUNT}` +
      (m.cycle > 0 ? ` · fell in ${oathCycleName(m.cycle)} (cycle ${m.cycle})` : ""),
    m.cause,
  ];
  if (m.createdAt !== null && m.fallenAt > m.createdAt) {
    const days = Math.floor((m.fallenAt - m.createdAt) / 86_400_000);
    lines.push(days >= 1
      ? `The oath held for ${days} day${days === 1 ? "" : "s"}.`
      : "The oath held for less than a day.");
  }
  lines.push("The lantern is kept lit in the Hall of the Fallen.");
  return lines;
}

// ---- Hall of the Fallen (device-local, survives a new hero) ---------------

export function sanitizeMemorialHall(v: unknown): MemorialRecord[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: MemorialRecord[] = [];
  for (const raw of v) {
    const m = sanitizeMemorial(raw);
    if (!m || seen.has(m.id)) continue;
    seen.add(m.id);
    out.push(m);
  }
  out.sort((a, b) => b.fallenAt - a.fallenAt);
  return out.slice(0, MEMORIAL_HALL_CAP);
}

/** Append one memorial (dedupe by id, newest first, capped). Pure. */
export function appendMemorial(
  hall: MemorialRecord[], memorial: MemorialRecord,
): MemorialRecord[] {
  return sanitizeMemorialHall([memorial, ...hall]);
}

// ---- Summary ----------------------------------------------------------------

/** One line for the title screen, journal and character sheet. */
export function oathSummary(state: OathModesState): string {
  const s = sanitizeOathModes(state);
  const def = oathModeDef(s.mode);
  const parts = [`${def.emoji} ${def.name}`];
  if (s.cycle > 0) parts.push(`${oathCycleName(s.cycle)} (cycle ${s.cycle})`);
  if (s.status === "fallen") parts.push("fallen 🕯️");
  else if (s.storyCompletions > 0) {
    parts.push(`story finished ${s.storyCompletions}x`);
  }
  return parts.join(" · ");
}

// ---- Sanitizer ----------------------------------------------------------------

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Coerce the add-only oathModes field. Tolerant, never throws: a
 * missing/garbage field is a standard hero in cycle 0 (every hero
 * from before this wave). Invariants enforced here, once:
 *   * fallen is Ashen-only — a hand-edited standard/iron "fallen"
 *     loads alive with no memorial, never bricked;
 *   * an Ashen fallen hero always has a memorial (a minimal one is
 *     synthesized from context when the record is missing);
 *   * cycle clamps to 0..9; completions never lag the cycle
 *     (cycle c implies at least c completions were counted);
 *   * badges keep only known ids, de-duplicated;
 *   * unknown future keys ride through untouched (downgrade safety),
 *     except dangerous keys.
 */
export function sanitizeOathModes(
  v: unknown,
  context?: { heroName?: string; heroClass?: string },
): OathModesState {
  const rec = isRecord(v) ? v : {};
  const mode: OathMode = isOathMode(rec.mode) ? rec.mode : "standard";
  const cycle = clampCycle(rec.cycle);
  let status: OathStatus = rec.status === "fallen" && mode === "ashen" ? "fallen" : "alive";
  let memorial: MemorialRecord | null = null;
  if (status === "fallen") {
    memorial = sanitizeMemorial(rec.memorial) ?? {
      id: memorialIdFor(context?.heroName ?? "Adventurer", mode, cycle, 0),
      heroName: cleanText(context?.heroName, "Adventurer", 32),
      heroClass: cleanText(context?.heroClass, "Wizard", 32),
      mode, cycle,
      combatLevel: 1, totalLevel: 1, questPoints: 0, mainQuestsDone: 0,
      storyCompletions: clampInt(rec.storyCompletions, 0, 0, 999),
      zoneId: "", cause: "The lantern went out.",
      fallenAt: 0, createdAt: validEpoch(rec.createdAt),
    };
    if (memorial.mode !== "ashen") status = "alive", memorial = null;
  }
  const badges = [...new Set(
    (Array.isArray(rec.badges) ? rec.badges : [])
      .filter((b): b is string => typeof b === "string" && badgeDef(b) !== null),
  )].slice(0, 32);
  const storyCompletions = Math.max(
    cycle, clampInt(rec.storyCompletions, 0, 0, 999));
  const out: OathModesState = {
    v: 1,
    mode,
    cycle,
    status,
    badges,
    storyCompletions,
    lastCountedCycle: Math.min(
      cycle, clampInt(rec.lastCountedCycle, -1, -1, MAX_OATH_CYCLE)),
    deathsRecorded: clampInt(rec.deathsRecorded, status === "fallen" ? 1 : 0, 0, 999_999),
    createdAt: validEpoch(rec.createdAt),
    cycleStartedAt: cycle === 0 ? null : validEpoch(rec.cycleStartedAt),
    memorial,
  };
  for (const [k, val] of Object.entries(rec)) {
    if (!(k in out) && !DANGEROUS_KEYS.has(k)) out[k] = val;
  }
  return out;
}

export function sanitizeMemorial(v: unknown): MemorialRecord | null {
  if (!isRecord(v)) return null;
  const mode: OathMode = isOathMode(v.mode) ? v.mode : "ashen";
  const fallenAt = validEpoch(v.fallenAt) ?? 0;
  const heroName = cleanText(v.heroName, "Adventurer", 32);
  const cycle = clampCycle(v.cycle);
  const out: MemorialRecord = {
    id: typeof v.id === "string" && v.id !== ""
      ? v.id.slice(0, 160)
      : memorialIdFor(heroName, mode, cycle, fallenAt),
    heroName,
    heroClass: cleanText(v.heroClass, "Wizard", 32),
    mode,
    cycle,
    combatLevel: clampInt(v.combatLevel, 1, 1, 999),
    totalLevel: clampInt(v.totalLevel, 1, 1, 9999),
    questPoints: clampInt(v.questPoints, 0, 0, 9999),
    mainQuestsDone: clampInt(v.mainQuestsDone, 0, 0, MAIN_QUEST_COUNT),
    storyCompletions: clampInt(v.storyCompletions, 0, 0, 999),
    zoneId: cleanText(v.zoneId, "", 128),
    cause: cleanText(v.cause, "The lantern went out.", 160),
    fallenAt,
    createdAt: validEpoch(v.createdAt),
  };
  for (const [k, val] of Object.entries(v)) {
    if (!(k in out) && !DANGEROUS_KEYS.has(k)) out[k] = val;
  }
  return out;
}

// ---- Small pure helpers --------------------------------------------------------

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function clampCycle(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(MAX_OATH_CYCLE, Math.max(0, Math.floor(n)));
}

function clampInt(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function validEpoch(v: unknown): number | null {
  return isFiniteNumber(v) && v > 0 ? Math.floor(v) : null;
}

function cleanText(v: unknown, fallback: string, maxLen: number): string {
  return typeof v === "string" && v.trim() !== "" ? v.slice(0, maxLen) : fallback;
}

/** JSON deep clone; null when the record cannot be serialized at all. */
function cloneJson<T>(v: T): T | null {
  try {
    return JSON.parse(JSON.stringify(v)) as T;
  } catch {
    return null;
  }
}

function deepEqualJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}
