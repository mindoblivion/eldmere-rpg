// Offerings — summoned mini-bosses (PLAN.md Slice 1, 2026-12-28).
//
// Pure module: no React, no DOM, no I/O, no mutation of its inputs. State
// lives in the add-only `player.offering` save field and is sanitized with
// sanitizeOfferingState. Every number on the printed card comes from the
// real tables (OFFERING_RECIPES, COMBAT_NPCS, LANTERN_SHRINES).
import type { GameState } from "./engine";
import { TOOL_YIELD_BONUS } from "./data/gameConfig";
import { getItem } from "./data/items";
import { LANTERN_SHRINES } from "./shrines";

export type OfferingId = "hearth_wisp";

export interface OfferingDef {
  id: OfferingId;
  name: string;
  offeringItemId: string;
  bossNpcId: string;
  zoneId: string;
  shrineId: string;
  shrineName: string;
  /** Shrine tile: the offering must be used within OFFERING_RANGE tiles. */
  x: number;
  y: number;
  trophyItemId: string;
  blurb: string;
}

/** How close (Chebyshev tiles) the hero must stand to the zone shrine. */
export const OFFERING_RANGE = 3;

const brindleShrine = LANTERN_SHRINES.find(s => s.id === "shrine_brindle");

export const OFFERINGS: OfferingDef[] = [
  {
    id: "hearth_wisp",
    name: "Hearth Wisp",
    offeringItemId: "hearth_wisp_offering",
    bossNpcId: "boss_hearth_wisp",
    zoneId: "brindle_mainland",
    shrineId: "shrine_brindle",
    shrineName: brindleShrine?.name ?? "Shrine of the Plaza Hearth",
    x: brindleShrine?.x ?? 18,
    y: brindleShrine?.y ?? 19,
    trophyItemId: "hearth_wisp_trophy",
    blurb: "Craft a Hearth Wisp Offering (cooked meal + lantern moth wing + oak vessel), then use it beside the Brindle plaza shrine. The summoned wisp is a mini-boss, not a Boss Codex boss, and its ember trophy is guaranteed on defeat.",
  },
];

export const OFFERING_RULES =
  "An offering is a cooked meal, a gathered trophy and a crafted vessel. "
  + "Use it within 3 tiles of the zone shrine to call the Hearth Wisp. "
  + "The Hearth Wisp is a summoned mini-boss (not in the Boss Codex). "
  + "Defeating it always drops the Hearth Wisp Ember. If you fall, only the used offering is gone.";

export interface OfferingState {
  version: 1;
  /** Offering ids summoned at least once. */
  summoned: OfferingId[];
  /** Offering ids whose boss was defeated at least once. */
  defeated: OfferingId[];
  [key: string]: unknown;
}

export function defaultOfferingState(): OfferingState {
  return { version: 1, summoned: [], defeated: [] };
}

const VALID_IDS = new Set<string>(OFFERINGS.map(o => o.id));
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function rec(v: unknown): Record<string, any> {
  return v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, any> : {};
}

function idList(raw: unknown): OfferingId[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is OfferingId => typeof x === "string" && VALID_IDS.has(x)))];
}

/** Tolerant sanitizer: old/corrupt saves load as empty; unknown keys ride through. */
export function sanitizeOfferingState(raw: unknown): OfferingState {
  const input = rec(raw);
  const out: OfferingState = {
    version: 1,
    summoned: idList(input.summoned),
    defeated: idList(input.defeated),
  };
  for (const [k, v] of Object.entries(input)) {
    if (k === "version" || k === "summoned" || k === "defeated") continue;
    if (DANGEROUS_KEYS.has(k)) continue;
    out[k] = v;
  }
  return out;
}

export function offeringById(id: string | null | undefined): OfferingDef | null {
  return OFFERINGS.find(o => o.id === id) ?? null;
}

// ---- Tool yield bonus (tools are gear: printed +yield chance) -------------

export interface OfferingToolActor {
  inventory?: ({ itemId?: string; amount?: number } | null)[];
  equipment?: Record<string, string | undefined>;
}

/** Highest printed bonus yield chance for a tool the hero carries, by skill. */
export function toolYieldChance(player: OfferingToolActor, skillName: string): number {
  let best = 0;
  const consider = (itemId: string | undefined) => {
    if (!itemId) return;
    const def = TOOL_YIELD_BONUS[itemId];
    if (def && def.skillName === skillName && def.bonus > best) best = def.bonus;
  };
  consider(player.equipment?.WEAPON);
  for (const slot of player.inventory ?? []) consider(slot?.itemId);
  return best;
}

// ---- Summon check ---------------------------------------------------------

export interface OfferingActorLike {
  zoneId?: string;
  tileX?: number;
  tileY?: number;
  inventory?: ({ itemId?: string; amount?: number } | null)[];
}

export interface SummonCheck {
  ok: boolean;
  reason: string;
  def: OfferingDef;
}

function countInPack(actor: OfferingActorLike, itemId: string): number {
  let n = 0;
  for (const slot of actor.inventory ?? []) {
    if (slot && slot.itemId === itemId) n += Math.max(0, slot.amount ?? 0);
  }
  return n;
}

/** Can this hero summon the offering's boss right now? Truthful reason either way. */
export function canSummonCheck(stateOrActor: OfferingActorLike | GameState, offeringId: OfferingId = "hearth_wisp"): SummonCheck {
  const def = offeringById(offeringId)!;
  // Accept a full GameState (engine, Dialogs) or a small actor-shaped fixture.
  const raw: any = stateOrActor;
  const actor: OfferingActorLike = raw && raw.player
    ? { zoneId: raw.zoneId, tileX: raw.player.tileX, tileY: raw.player.tileY, inventory: raw.player.inventory }
    : raw;
  if (countInPack(actor, def.offeringItemId) < 1) {
    return { ok: false, def, reason: `Carry a ${getItem(def.offeringItemId).name} first.` };
  }
  if (actor.zoneId !== def.zoneId) {
    return { ok: false, def, reason: `Use it at the ${def.shrineName} in Brindle.` };
  }
  const dx = Math.abs((actor.tileX ?? -999) - def.x);
  const dy = Math.abs((actor.tileY ?? -999) - def.y);
  if (Math.max(dx, dy) > OFFERING_RANGE) {
    return { ok: false, def, reason: `Stand within ${OFFERING_RANGE} tiles of the ${def.shrineName}.` };
  }
  return { ok: true, def, reason: `Ready to call the ${def.name} at the ${def.shrineName}.` };
}

// ---- State transitions (pure, return new state) --------------------------

export function recordSummon(state: OfferingState | undefined, id: OfferingId = "hearth_wisp"): OfferingState {
  const next = sanitizeOfferingState(state);
  if (!next.summoned.includes(id)) next.summoned.push(id);
  return next;
}

export function recordDefeat(state: OfferingState | undefined, id: OfferingId = "hearth_wisp"): OfferingState {
  const next = sanitizeOfferingState(state);
  if (!next.defeated.includes(id)) next.defeated.push(id);
  return next;
}

/** One truthful line for the Works tab. */
export function offeringSummary(state: Pick<GameState, "player">): string {
  const st = sanitizeOfferingState((state.player as any).offering);
  return OFFERINGS.map(def => {
    const called = st.summoned.includes(def.id);
    const won = st.defeated.includes(def.id);
    const status = won ? "ember earned" : called ? "called; not yet defeated" : "not called yet";
    return `${def.name}: ${status}.`;
  }).join(" ");
}
