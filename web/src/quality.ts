// Crafted-gear quality rules (PLAN.md §3.3, Slice 0 Foundations).
//
// Pure module: no imports, no React/DOM/IO, no save fields. It prints and
// rolls the numbers only; gameplay wiring (inventory, strike stats, sell
// value) comes with the tier work. Odds are true percentages and are shown
// to the player before a craft.
//
// Anchors from the plan:
//   at skill level <= requirement : Plain 80% / Fine 18% / Masterwork 2%
//   at skill level >= requirement + 20 : Plain 45% / Fine 42% / Masterwork 13%
// Between the anchors every level moves linearly. Pity: 10 crafts of a tier
// without Fine or better guarantee the next one is Fine or better.

export type GearQuality = "plain" | "fine" | "masterwork";

export const QUALITY_ORDER: GearQuality[] = ["plain", "fine", "masterwork"];

/** Crafts of the same tier without Fine+ that guarantee the next craft. */
export const QUALITY_PITY_CRAFTS = 10;

/** Levels above the requirement that reach the best anchors. */
export const QUALITY_SPAN = 20;

export interface QualityOdds {
  /** Percent chance of a plain craft. */
  plain: number;
  /** Percent chance of a fine craft. */
  fine: number;
  /** Percent chance of a masterwork craft. */
  masterwork: number;
}

export interface QualityMultiplier {
  /** Multiplier on the item's stats (+8% fine, +16% masterwork). */
  stats: number;
  /** Multiplier on sell or NPC order value (+15% fine, +50% masterwork). */
  value: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** True when the requirement and skill are usable numbers. */
function safeLevels(reqLevel: number, skillLevel: number): { req: number; skill: number } {
  return {
    req: Number.isFinite(reqLevel) ? Math.max(0, reqLevel) : 0,
    skill: Number.isFinite(skillLevel) ? Math.max(0, skillLevel) : 0,
  };
}

/**
 * Printed odds at the player's current skill level. The three values always
 * sum to 100 and are never negative.
 */
export function qualityOdds(reqLevel: number, skillLevel: number): QualityOdds {
  const { req, skill } = safeLevels(reqLevel, skillLevel);
  const t = Math.min(1, Math.max(0, (skill - req) / QUALITY_SPAN));
  const plain = round2(80 - 35 * t);
  const fine = round2(18 + 24 * t);
  const masterwork = round2(100 - plain - fine);
  return { plain, fine, masterwork };
}

/** Stat and value multipliers for a crafted quality. */
export function qualityMultiplier(quality: GearQuality): QualityMultiplier {
  switch (quality) {
    case "fine":
      return { stats: 1.08, value: 1.15 };
    case "masterwork":
      return { stats: 1.16, value: 1.5 };
    default:
      return { stats: 1, value: 1 };
  }
}

/** The odds a craft actually uses, with pity applied. */
export function effectiveOdds(
  odds: QualityOdds,
  guaranteedFine: boolean,
): QualityOdds {
  if (!guaranteedFine) return odds;
  return { plain: 0, fine: round2(odds.fine + odds.plain), masterwork: odds.masterwork };
}

/**
 * Pick a quality from a 0..1 roll. Deterministic so tests can pin every
 * boundary. When `guaranteedFine` is true a plain result upgrades to fine.
 */
export function rollQuality(
  odds: QualityOdds,
  roll: number,
  guaranteedFine = false,
): GearQuality {
  const r = Number.isFinite(roll) ? Math.min(1, Math.max(0, roll)) : 0;
  const plain = Math.max(0, odds.plain);
  const fine = Math.max(0, odds.fine);
  const effective = effectiveOdds({ plain, fine, masterwork: Math.max(0, odds.masterwork) }, guaranteedFine);
  const plainCut = effective.plain / 100;
  const fineCut = (effective.plain + effective.fine) / 100;
  if (r < plainCut) return "plain";
  if (r < fineCut) return "fine";
  return "masterwork";
}

function pityCounter(craftsWithoutFine: number): number {
  if (!Number.isFinite(craftsWithoutFine)) return 0;
  return Math.min(QUALITY_PITY_CRAFTS, Math.max(0, Math.floor(craftsWithoutFine)));
}

/** True when the next craft of this tier is guaranteed Fine or better. */
export function pityGuaranteed(craftsWithoutFine: number): boolean {
  return pityCounter(craftsWithoutFine) >= QUALITY_PITY_CRAFTS;
}

/**
 * Update the printed pity counter after a craft. When the counter has reached
 * the limit the craft was guaranteed Fine+ and the counter resets.
 */
export function applyCraftToPity(craftsWithoutFine: number, result: GearQuality): number {
  const n = pityCounter(craftsWithoutFine);
  if (n >= QUALITY_PITY_CRAFTS) return 0;
  if (result === "plain") return Math.min(QUALITY_PITY_CRAFTS, n + 1);
  return 0;
}

/** Short line printed on the recipe card. */
export function pityText(craftsWithoutFine: number): string {
  const n = pityCounter(craftsWithoutFine);
  if (n >= QUALITY_PITY_CRAFTS) return "Next craft is guaranteed Fine or better.";
  const left = QUALITY_PITY_CRAFTS - n;
  if (n === 0) return `Fine guaranteed in at most ${left} crafts.`;
  return `Fine guaranteed in at most ${left} more craft${left === 1 ? "" : "s"}.`;
}
