// Sigil Arts (weapon skills): six swappable active skills earned from
// bosses/quests, one slotted at a time, slotted only at a lit shrine or
// standing in the Hero's Cottage. Pure module (no engine/DOM import):
// every printed number in chat/UI/docs interpolates from these defs, so
// printed = actual by construction.
//
// Naming: "Sigil" alone already means the Lantern Sigil Oath buffs
// (player.activeSigils, Radiance toggles). Arts therefore use art_* ids,
// the save field `sigilArts`, and the full label "Sigil Art (weapon
// skill)" on first use in each surface — never bare "Sigil".
import { KINDLED_BONUS, KINDLED_EXPIRY_TICKS } from "./kindled";

/** One game tick in seconds; cooldown seconds print from this. */
export const ART_TICK_SECONDS = 0.6;
/** Accuracy caps for art hits: weapon/ranged and spell. */
export const ART_WEAPON_ACC_CAP = 0.98;
export const ART_SPELL_ACC_CAP = 0.95;
/** Exactly one art is slotted at a time (build-small balance surface). */
export const SIGIL_ART_SLOTS = 1;

export type SigilArtEarn =
  | { kind: "boss"; bossId: string; label: string }
  | { kind: "quest"; questId: string; label: string };

export interface SigilArtDef {
  id: string;
  name: string;
  emoji: string;
  earn: SigilArtEarn;
  /** % Special Attack energy, paid on the swing (arming is free). */
  cost: number;
  cooldownTicks: number;
  /** Max-hit multiplier for the art hit (1 = no damage bonus). */
  dmgMult: number;
  /** Hit-chance multiplier, capped at ART_WEAPON_ACC_CAP / ART_SPELL_ACC_CAP. */
  accMult: number;
  /** Fraction of damage dealt healed back, when the hit lands for >0. */
  healFraction?: number;
  /** Ordinary foes are staggered this many ticks on a landed hit. */
  staggerTicks?: number;
  /** Bosses instead take this much poise (replaces ordinary poise gain). */
  bossPoise?: number;
  /** A landed hit makes the hero Kindled for the following hit. */
  grantsKindled?: boolean;
  /** Special Attack energy refunded on a landed hit (capped at 100). */
  refundSpec?: number;
  /** Run Energy refunded on a landed hit (capped at 100). */
  refundRun?: number;
  /** Exact player text, built from the numbers above. */
  printed: string;
}

type RawArt = Omit<SigilArtDef, "printed">;

const pct = (mult: number) => Math.round((mult - 1) * 100);
const capPct = (cap: number) => Math.round(cap * 100);
export const artCooldownSeconds = (art: SigilArtDef): number =>
  Math.round(art.cooldownTicks * ART_TICK_SECONDS);

function printedFor(a: RawArt): string {
  const parts: string[] = [];
  const opening: string[] = [];
  if (a.dmgMult > 1) opening.push(`deals +${pct(a.dmgMult)}% damage (at least +1 max hit)`);
  if (a.accMult > 1) {
    opening.push(
      `has +${pct(a.accMult)}% accuracy (hit chance ×${a.accMult}, max ${capPct(ART_WEAPON_ACC_CAP)}%; spells max ${capPct(ART_SPELL_ACC_CAP)}%)`,
    );
  }
  parts.push(`Next attack ${opening.join(" and ")}.`);
  if (a.staggerTicks || a.bossPoise) {
    parts.push(
      `If it lands for more than 0, an ordinary foe is staggered ${a.staggerTicks} ticks; ` +
      `a boss instead takes +${a.bossPoise} poise (normal poise grace/break rules; ` +
      `this replaces the ordinary poise gain from that hit).`,
    );
  }
  if (a.healFraction) {
    parts.push(`If it lands for more than 0, it heals you for ${Math.round(a.healFraction * 100)}% of the damage dealt.`);
  }
  if (a.grantsKindled) {
    parts.push(
      `If it lands for more than 0, you become Kindled: your following landed hit within ` +
      `${KINDLED_EXPIRY_TICKS} ticks deals +${pct(KINDLED_BONUS)}% damage.`,
    );
  }
  if (a.refundSpec || a.refundRun) {
    parts.push(
      `If it lands for more than 0, you regain +${a.refundSpec}% Special Attack energy ` +
      `and +${a.refundRun} Run Energy (each capped at 100).`,
    );
  }
  parts.push(
    `Costs ${a.cost}% Special Attack energy. Cooldown ${a.cooldownTicks} ticks ` +
    `(${Math.round(a.cooldownTicks * ART_TICK_SECONDS)}s).`,
  );
  return parts.join(" ");
}

const RAW_ARTS: RawArt[] = [
  {
    id: "art_toll_bell", name: "Tolling Bell", emoji: "🔔",
    earn: { kind: "boss", bossId: "boss_snagtooth", label: "Defeat Snagtooth" },
    cost: 25, cooldownTicks: 20, dmgMult: 1.25, accMult: 1,
    staggerTicks: 2, bossPoise: 20,
  },
  {
    id: "art_oath_edge", name: "Oath Edge", emoji: "🗡️",
    earn: { kind: "quest", questId: "act1_blade_of_the_oath", label: "Finish quest 'Blade of the Ninth Oath'" },
    cost: 30, cooldownTicks: 25, dmgMult: 1.4, accMult: 1.15,
  },
  {
    id: "art_iron_jaw", name: "Iron Jaw", emoji: "🦷",
    earn: { kind: "boss", bossId: "boss_grimjaw", label: "Defeat Grimjaw" },
    cost: 35, cooldownTicks: 30, dmgMult: 1.2, accMult: 1, healFraction: 0.5,
  },
  {
    id: "art_cinder_wing", name: "Cinder Wing", emoji: "🔥",
    earn: { kind: "boss", bossId: "boss_embermaw", label: "Defeat Embermaw" },
    cost: 40, cooldownTicks: 35, dmgMult: 1.5, accMult: 1, grantsKindled: true,
  },
  {
    id: "art_wild_stride", name: "Wild Stride", emoji: "🌿",
    earn: { kind: "quest", questId: "act4_sigil_of_the_wild", label: "Finish quest 'The Sigil of the Wild'" },
    cost: 25, cooldownTicks: 20, dmgMult: 1, accMult: 1.15,
    refundSpec: 15, refundRun: 30,
  },
  {
    id: "art_sanguine_thorn", name: "Sanguine Thorn", emoji: "🌹",
    earn: { kind: "boss", bossId: "boss_verza", label: "Defeat Verza Thorne" },
    cost: 50, cooldownTicks: 50, dmgMult: 1.75, accMult: 1.25, healFraction: 0.25,
  },
];

export const SIGIL_ARTS: SigilArtDef[] = RAW_ARTS.map(a => ({ ...a, printed: printedFor(a) }));

const BY_ID = new Map(SIGIL_ARTS.map(a => [a.id, a]));

/** Art max hit (B12): floor(base x dmgMult), but a damage art always
 *  adds at least +1 max hit — at base max hit 1, +25%/+40% floored to
 *  no bonus at all while still costing energy and cooldown. */
export function artMaxHit(baseMaxHit: number, art: SigilArtDef): number {
  const base = Math.max(0, Math.floor(baseMaxHit));
  if (art.dmgMult <= 1 || base <= 0) return Math.floor(base * art.dmgMult);
  return Math.max(Math.floor(base * art.dmgMult), base + 1);
}

export function sigilArtById(id: unknown): SigilArtDef | undefined {
  return typeof id === "string" ? BY_ID.get(id) : undefined;
}

/** The art a boss teaches on first defeat, if any. */
export function sigilArtForBoss(bossId: string): SigilArtDef | undefined {
  return SIGIL_ARTS.find(a => a.earn.kind === "boss" && a.earn.bossId === bossId);
}

/** The art a quest teaches on completion, if any. */
export function sigilArtForQuest(questId: string): SigilArtDef | undefined {
  return SIGIL_ARTS.find(a => a.earn.kind === "quest" && a.earn.questId === questId);
}

export interface SigilArtsState {
  version: 1;
  /** Earned art ids, roster-filtered, deduped, at most SIGIL_ARTS.length. */
  unlocked: string[];
  /** The one slotted art; must be in unlocked, else null. */
  slotted: string | null;
  /** Unknown future keys ride through (deepening precedent). */
  [key: string]: unknown;
}

export function defaultSigilArts(): SigilArtsState {
  return { version: 1, unlocked: [], slotted: null };
}

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Coerce the add-only `sigilArts` save field. Tolerant, never throws.
 *
 * Unlocks are stored ids ∪ ids derived from current progress
 * (defeatedBosses / doneQuests): derivation is the migration that gives
 * pre-wave heroes their already-earned arts on first load, with no
 * re-kill or re-quest. Stored unlocks are NEVER subtracted — Second
 * Oath resets storyQuests while keeping collections, so re-deriving
 * from reset quests must not un-earn a quest art. Stored = earned,
 * forever. Unknown ids are dropped, duplicates deduped, dangerous keys
 * dropped, unknown future keys preserved.
 */
export function sanitizeSigilArts(
  v: unknown,
  progress?: {
    defeatedBosses?: readonly string[];
    doneQuests?: readonly string[];
  },
): SigilArtsState {
  const rec = isRecord(v) ? v : {};
  const out = defaultSigilArts();

  const unlocked: string[] = [];
  const add = (id: unknown) => {
    if (typeof id === "string" && BY_ID.has(id) && !unlocked.includes(id)) {
      unlocked.push(id);
    }
  };
  if (Array.isArray(rec.unlocked)) for (const id of rec.unlocked) add(id);
  for (const art of SIGIL_ARTS) {
    if (art.earn.kind === "boss" && progress?.defeatedBosses?.includes(art.earn.bossId)) add(art.id);
    if (art.earn.kind === "quest" && progress?.doneQuests?.includes(art.earn.questId)) add(art.id);
  }
  out.unlocked = unlocked.slice(0, SIGIL_ARTS.length);
  out.slotted = typeof rec.slotted === "string" && out.unlocked.includes(rec.slotted)
    ? rec.slotted
    : null;

  for (const [k, val] of Object.entries(rec)) {
    if (!(k in out) && !DANGEROUS_KEYS.has(k)) out[k] = val;
  }
  return out;
}

export const SIGIL_ARTS_RULES_TEXT =
  `Sigil Arts (weapon skills): ${SIGIL_ARTS.length} arts earned from bosses and quests, ` +
  `${SIGIL_ART_SLOTS} slotted at a time. Slot or change your art only beside a lit shrine ` +
  `or while standing in your Hero's Cottage (the journal list is read-only). ` +
  `Arm the slotted art with the ART button (key R), then your next attack — weapon, ranged ` +
  `or autocast spell — pays its printed % of Special Attack energy and starts its cooldown; ` +
  `arming is free and tapping ART again disarms. A weapon special attack and a Sigil Art ` +
  `cannot both be armed: arming one disarms the other. The art hit cannot crit and does not ` +
  `use up a Kindled bonus; difficulty damage-dealt applies to it exactly once. Accuracy is ` +
  `capped at ${capPct(ART_WEAPON_ACC_CAP)}% (spells ${capPct(ART_SPELL_ACC_CAP)}%). ` +
  `Cooldowns survive swapping arts, resting and death — shrine rest refills energy, not the ` +
  `cooldown. Arts do not trigger on practice dummies: they stay armed and nothing is spent. ` +
  `Not to confuse with Lantern Sigil Oath buffs (the Radiance toggles in the Oaths tab) — ` +
  `those are a different system.`;
