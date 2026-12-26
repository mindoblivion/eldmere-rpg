// Daily Oath — offline retention built on the old daily blessing.
//
// Pure date/reward logic only: no engine imports, no network, no storage.
// storyEngine wires this into the game state; engine.ts sanitizes the
// add-only save fields with the helpers at the bottom. The local calendar
// day is the only clock, so the oath works in airplane mode and needs no
// INTERNET permission.
//
// Clock-manipulation rules (deliberately boring):
// - A claim is due only when today is strictly AFTER the last claim day.
//   Winding the clock back never re-arms a claim.
// - Winding the clock forward grants at most one claim, and a gap of more
//   than one day resets the streak to 1 instead of stacking rewards.
// - Claiming on a future date then returning to the real date simply waits:
//   the next claim is due the day after that future date. No farm, no loss
//   of anything already earned.

export const DAILY_OATH_BASE_COINS = 250;
export const DAILY_OATH_STREAK_STEP = 25;
/** Streak bonus caps at +150 (day 7 and beyond pays 400). */
export const DAILY_OATH_STREAK_BONUS_CAP = 150;
export const DAILY_OATH_OBJECTIVE_COINS = 150;

export type DailyObjectiveKind = "talk" | "kill" | "visit" | "errand";

export interface DailyObjective {
  id: string;
  kind: DailyObjectiveKind;
  /** How many of the deed finish it. */
  needed: number;
  title: string;
  /** Printed exactly as the player reads it; progress is appended by the UI. */
  text: string;
  rewardCoins: number;
}

/**
 * Seven deeds rotating by local date. Every one is finishable in a single
 * short session from wherever the hero wakes up — no boss, no rare drop,
 * no shop purchase — because a daily that needs an hour is a chore.
 */
export const DAILY_OBJECTIVES: DailyObjective[] = [
  { id: "oath_talk_town", kind: "talk", needed: 2, title: "Hear the Town", text: "Talk to 2 townsfolk", rewardCoins: DAILY_OATH_OBJECTIVE_COINS },
  { id: "oath_slay_three", kind: "kill", needed: 3, title: "Keep the Roads", text: "Defeat 3 monsters", rewardCoins: DAILY_OATH_OBJECTIVE_COINS },
  { id: "oath_errand_one", kind: "errand", needed: 1, title: "A Neighbour's Errand", text: "Finish 1 town errand", rewardCoins: DAILY_OATH_OBJECTIVE_COINS },
  { id: "oath_travel_one", kind: "visit", needed: 1, title: "Walk the Lantern Road", text: "Travel to another place", rewardCoins: DAILY_OATH_OBJECTIVE_COINS },
  { id: "oath_slay_five", kind: "kill", needed: 5, title: "Thin the Wilds", text: "Defeat 5 monsters", rewardCoins: DAILY_OATH_OBJECTIVE_COINS },
  { id: "oath_talk_three", kind: "talk", needed: 3, title: "Lantern Gossip", text: "Talk to 3 townsfolk", rewardCoins: DAILY_OATH_OBJECTIVE_COINS },
  { id: "oath_errand_talk", kind: "talk", needed: 1, title: "One Kind Word", text: "Talk to 1 townsperson", rewardCoins: DAILY_OATH_OBJECTIVE_COINS },
];

/** Local calendar day key, YYYY-MM-DD. Lexicographic order = date order. */
export function localDayKey(now: Date): string {
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${m}-${d}`;
}

const DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** A readable, real calendar day key, or "" for anything else. */
export function sanitizeDayKey(v: unknown): string {
  if (typeof v !== "string" || !DAY_KEY_RE.test(v)) return "";
  const [y, m, d] = v.split("-").map(Number);
  // Reject 2026-02-31 and friends: round-trip through UTC must match.
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return "";
  return v;
}

/** Whole days from a to b (b - a); NaN when either key is unreadable. */
export function dayGap(a: string, b: string): number {
  const ka = sanitizeDayKey(a);
  const kb = sanitizeDayKey(b);
  if (!ka || !kb) return NaN;
  const [ay, am, ad] = ka.split("-").map(Number);
  const [by, bm, bd] = kb.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

/** Days since the epoch for a local date, DST-proof (built from Y/M/D). */
export function dayOrdinal(now: Date): number {
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
}

export interface DailyObjectiveOptions {
  /**
   * False while the hero cannot reach a town errand yet (Starter Isle):
   * the errand deed swaps for a talk deed they can finish where they are.
   */
  errandReachable?: boolean;
}

/** Today's rotating deed. Same local date = same deed, on every device. */
export function dailyObjectiveFor(
  now: Date = new Date(),
  opts: DailyObjectiveOptions = {},
): DailyObjective {
  const n = DAILY_OBJECTIVES.length;
  const objective = DAILY_OBJECTIVES[((dayOrdinal(now) % n) + n) % n];
  if (objective.kind === "errand" && opts.errandReachable === false) {
    return DAILY_OBJECTIVES.find(o => o.id === "oath_talk_town") ?? objective;
  }
  return objective;
}

/**
 * The deed progress was stamped for today, if any. Once a deed has
 * progress today it is pinned for the whole day: the errand->talk swap
 * for Starter Isle must not swap back in Brindle and eat a finished
 * talk deed (progress 2/2, then panel showed the errand deed at 0/1).
 */
export function pinnedDailyObjective(
  fields: DailyOathSaveFields, now: Date = new Date(),
): DailyObjective | null {
  if (sanitizeDayKey(fields.dailyOathObjectiveOn) !== localDayKey(now)) return null;
  return DAILY_OBJECTIVES.find(o => o.id === fields.dailyOathObjectiveId) ?? null;
}

export interface DailyOathSaveFields {
  /** Local day key of the last blessing claim (the original field). */
  dailyBlessingOn?: string;
  dailyOathStreak?: number;
  dailyOathBestStreak?: number;
  dailyOathTotalClaims?: number;
  /** Local day key the objective progress below belongs to. */
  dailyOathObjectiveOn?: string;
  dailyOathObjectiveProgress?: number;
  /** Local day key the objective bonus was last claimed. */
  dailyOathObjectiveClaimedOn?: string;
  /** NPC types already counted toward today's talk deed (distinct folk). */
  dailyOathTalkedTo?: string[];
  /** Objective the stored progress belongs to (deed can differ by reach). */
  dailyOathObjectiveId?: string;
}

/** Coins the blessing pays for a claim that lands on this streak day. */
export function dailyOathCoinsForStreak(streak: number): number {
  const s = Number.isFinite(streak) ? Math.max(1, Math.floor(streak)) : 1;
  return DAILY_OATH_BASE_COINS
    + Math.min(DAILY_OATH_STREAK_BONUS_CAP, (s - 1) * DAILY_OATH_STREAK_STEP);
}

/**
 * Streak a claim today would land on: yesterday's claim continues it,
 * anything else (first claim, a missed day, a long clock jump) restarts
 * at 1. A stored streak with no readable last day is not trusted.
 */
export function nextStreak(fields: DailyOathSaveFields, now: Date = new Date()): number {
  const last = sanitizeDayKey(fields.dailyBlessingOn);
  if (!last) return 1;
  if (dayGap(last, localDayKey(now)) !== 1) return 1;
  const prev = sanitizeCount(fields.dailyOathStreak, 3650);
  return Math.min(3650, prev + 1);
}

/** True only when today is after the last claim day (never on clock-back). */
export function dailyBlessingDueOn(fields: DailyOathSaveFields, now: Date = new Date()): boolean {
  const last = sanitizeDayKey(fields.dailyBlessingOn);
  if (!last) return true;
  return localDayKey(now) > last;
}

export interface DailyOathView {
  dayKey: string;
  /** Blessing claimable right now. */
  due: boolean;
  /** Last claim day is in the future: the clock was wound forward. */
  clockAhead: boolean;
  /** Streak as stored (0 before the first claim). */
  streak: number;
  bestStreak: number;
  totalClaims: number;
  /** Streak today's claim would reach, and the exact coins it pays. */
  claimStreak: number;
  claimCoins: number;
  objective: DailyObjective;
  objectiveProgress: number;
  objectiveDone: boolean;
  objectiveClaimed: boolean;
  objectiveClaimable: boolean;
}

/** Everything the HUD card prints, derived in one place so text stays true. */
export function dailyOathView(
  fields: DailyOathSaveFields,
  now: Date = new Date(),
  opts: DailyObjectiveOptions = {},
): DailyOathView {
  const dayKey = localDayKey(now);
  const last = sanitizeDayKey(fields.dailyBlessingOn);
  const objective = pinnedDailyObjective(fields, now) ?? dailyObjectiveFor(now, opts);
  const progressDay = sanitizeDayKey(fields.dailyOathObjectiveOn);
  // Progress from a past day is stale; progress stamped in the future is
  // kept but frozen (clock-back must not let it be re-earned or claimed).
  const progressMatches = !fields.dailyOathObjectiveId
    || fields.dailyOathObjectiveId === objective.id;
  const objectiveProgress = progressDay === dayKey && progressMatches
    ? Math.min(objective.needed, sanitizeCount(fields.dailyOathObjectiveProgress, 999))
    : 0;
  const claimedOn = sanitizeDayKey(fields.dailyOathObjectiveClaimedOn);
  const objectiveClaimed = claimedOn >= dayKey && claimedOn !== "";
  const claimStreak = nextStreak(fields, now);
  return {
    dayKey,
    due: dailyBlessingDueOn(fields, now),
    clockAhead: !!last && last > dayKey,
    streak: sanitizeCount(fields.dailyOathStreak, 3650),
    bestStreak: sanitizeCount(fields.dailyOathBestStreak, 3650),
    totalClaims: sanitizeCount(fields.dailyOathTotalClaims, 100_000),
    claimStreak,
    claimCoins: dailyOathCoinsForStreak(claimStreak),
    objective,
    objectiveProgress,
    objectiveDone: objectiveProgress >= objective.needed,
    objectiveClaimed,
    objectiveClaimable: objectiveProgress >= objective.needed && !objectiveClaimed,
  };
}

/**
 * Record one deed toward today's objective. Returns the new progress, or
 * null when the deed does not count (wrong kind, already done/claimed, or
 * the stored progress day is in the future). Mutates only the save fields.
 */
export function recordDailyDeed(
  fields: DailyOathSaveFields,
  kind: DailyObjectiveKind,
  now: Date = new Date(),
  /** For talk deeds: the NPC type, so one person cannot fill the deed. */
  distinctKey?: string,
  opts: DailyObjectiveOptions = {},
): number | null {
  const dayKey = localDayKey(now);
  const objective = pinnedDailyObjective(fields, now) ?? dailyObjectiveFor(now, opts);
  if (objective.kind !== kind) return null;
  const claimedOn = sanitizeDayKey(fields.dailyOathObjectiveClaimedOn);
  if (claimedOn && claimedOn >= dayKey) return null;
  const progressDay = sanitizeDayKey(fields.dailyOathObjectiveOn);
  if (progressDay && progressDay > dayKey) return null; // clock wound back
  const sameDeed = progressDay === dayKey
    && (!fields.dailyOathObjectiveId || fields.dailyOathObjectiveId === objective.id);
  const current = sameDeed
    ? sanitizeCount(fields.dailyOathObjectiveProgress, 999)
    : 0;
  if (current >= objective.needed) return null;
  if (kind === "talk" && distinctKey) {
    const talked = sameDeed && Array.isArray(fields.dailyOathTalkedTo)
      ? fields.dailyOathTalkedTo : [];
    if (talked.includes(distinctKey)) return null;
    fields.dailyOathTalkedTo = [...talked, distinctKey].slice(0, 32);
  } else if (!sameDeed) {
    fields.dailyOathTalkedTo = [];
  }
  fields.dailyOathObjectiveOn = dayKey;
  fields.dailyOathObjectiveId = objective.id;
  fields.dailyOathObjectiveProgress = current + 1;
  return fields.dailyOathObjectiveProgress;
}

// ---- Save sanitizers (add-only fields; old saves default cleanly) ---------

export function sanitizeCount(v: unknown, max: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(max, Math.floor(n));
}

/** Coerce the Daily Oath fields of a loaded save in place. */
export function sanitizeDailyOathFields(p: Record<string, any>): void {
  p.dailyBlessingOn = sanitizeDayKey(p.dailyBlessingOn) || undefined;
  p.dailyOathStreak = sanitizeCount(p.dailyOathStreak, 3650);
  // A streak with no claim day behind it is hand-edited noise, not
  // history — and it must not inflate the best streak either.
  if (!p.dailyBlessingOn) p.dailyOathStreak = 0;
  p.dailyOathBestStreak = Math.max(
    p.dailyOathStreak,
    sanitizeCount(p.dailyOathBestStreak, 3650),
  );
  p.dailyOathTotalClaims = sanitizeCount(p.dailyOathTotalClaims, 100_000);
  p.dailyOathObjectiveOn = sanitizeDayKey(p.dailyOathObjectiveOn) || undefined;
  p.dailyOathObjectiveProgress = p.dailyOathObjectiveOn
    ? sanitizeCount(p.dailyOathObjectiveProgress, 999)
    : 0;
  p.dailyOathObjectiveClaimedOn = sanitizeDayKey(p.dailyOathObjectiveClaimedOn) || undefined;
  p.dailyOathObjectiveId = DAILY_OBJECTIVES.some(o => o.id === p.dailyOathObjectiveId)
    ? p.dailyOathObjectiveId : undefined;
  p.dailyOathTalkedTo = p.dailyOathObjectiveOn && Array.isArray(p.dailyOathTalkedTo)
    ? [...new Set(p.dailyOathTalkedTo.filter((t: any) => typeof t === "string" && t !== "")
        .map((t: string) => t.slice(0, 64)))].slice(0, 32)
    : [];
}
