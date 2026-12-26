// Step Sideways — the Gloom Realm core (Lane A, Dec 26 2026).
//
// Raise a lit oath lantern and step sideways: the same zone, drained of
// colour, with stronger/richer gloom variants of its creatures, shadow
// stones that only bear weight in the Gloom sealing one claim-once
// secret per open zone, and Hollow Echo hunters that arrive the longer
// you stay. Stepping back is always allowed and always safe.
//
// Printed rules (Guide lesson, journal, codex and HUD all read these
// constants, so the numbers cannot drift):
//  * Requires the lantern lesson (Guide) AND a lit carried lantern.
//  * Dedicated boss arenas refuse the step (BOSS_ARENA_ZONES): their
//    telegraphed fights are tuned for one layer. Bosses in open zones
//    are NOT gloom variants — their stats never change.
//  * Gloom variants (non-boss combat creatures): +50% HP, +25% max hit
//    (rounded up, at least +1 when they can hit at all), +5 combat
//    level, they notice you from 3 tiles, and each drops bonus coins
//    equal to half its base HP (rounded up, minimum 5) on top of its
//    normal loot.
//  * Pressure (Lane D research tuning): gloomTicks counts up while
//    you are in the Gloom outside safe zones. A warning prints at
//    150 ticks (~90s); the first Hollow Echo hunts at 250 ticks
//    (2.5 min), then another every 100 ticks (~60s), at most 3 alive
//    at once, each later Echo a tier stronger. Gloom kills add 4
//    pressure ticks and claiming a secret adds 10 (greed is noticed);
//    felling an Echo resets pressure and grants 200 ticks of immunity
//    (stored as negative gloomTicks). While you are back in the
//    waking world pressure decays 2 ticks per tick toward 0, so
//    flickering in and out does not reset the hunt. Starter Isle,
//    Brindle, the cottage, guild hall and farming guild are safe:
//    pressure does not rise there and no Echo hunts there.
//  * Shadow stones seal a 2x2 corner pocket in each of the 10 open
//    zones. Stones block movement in the waking world (drawn faint,
//    so they are never an invisible wall) and are walkable only in
//    the Gloom. Stepping back from inside a pocket sets you down on
//    solid ground outside the stones — you can never be stranded.
//  * Leaving the zone, dying, or Home Teleport steps you back first.
//
// This module is pure data + predicates (no engine import) so engine,
// canvas, HUD, journal and tests share one truth. State-changing
// actions live in engine.ts (teachSideways / stepSideways /
// tickSideways / claimGloomSecrets, shrine and wisp actions). This
// file owns the ONE shared SidewaysState shape; shrines.ts and
// wisps.ts re-export it, and engine.sanitizeSideways is the single
// sanitizer chokepoint for the whole wave.

/** Add-only save field `player.sideways`; sanitized in engine.ts. */
export interface SidewaysState {
  /** The Guide has taught the step (or an old save past the lesson). */
  taught: boolean;
  inGloom: boolean;
  /** Pressure counter: rises in the Gloom, decays outside it. */
  gloomTicks: number;
  /** Lit lantern-shrine ids (shrines.ts roster). */
  shrinesLit: string[];
  /** Chosen wake shrine id, or null for Brindle Plaza. */
  respawnShrine: string | null;
  /** Read wisp-note ids (wisps.ts roster). */
  wispsRead: string[];
  /** Wisp notes whose once-per-note thank-heal has actually been paid.
   *  Add-only (B10): a note read at full HP or mid-boss-fight is read
   *  but NOT in this list, so re-reading it when hurt claims the heal.
   *  Legacy saves without the field sanitize to wispsRead (heals from
   *  before this field stay spent; no retroactive farm). */
  wispsHealed: string[];
  /** Shadow-stone gloom secret ids already claimed. */
  gloomSecretsClaimed: string[];
  /** Unknown keys from a newer build ride through the sanitizer
   *  untouched (downgrade safety); dangerous keys are dropped. */
  [key: string]: unknown;
}

export function defaultSidewaysState(taught = false): SidewaysState {
  return {
    taught, inGloom: false, gloomTicks: 0,
    shrinesLit: [], respawnShrine: null, wispsRead: [], wispsHealed: [],
    gloomSecretsClaimed: [],
  };
}

// ---- Printed numbers -------------------------------------------------
export const GLOOM_HP_MULT = 1.5;
export const GLOOM_MAXHIT_MULT = 1.25;
export const GLOOM_LEVEL_BONUS = 5;
export const GLOOM_AGGRO_RANGE = 3;
export const GLOOM_BONUS_COIN_MIN = 5;
/** Bonus coins for a gloom-variant kill: half its base HP, rounded up. */
export function gloomBonusCoins(baseHp: number): number {
  return Math.max(GLOOM_BONUS_COIN_MIN, Math.ceil(baseHp / 2));
}

export const ECHO_WARN_TICKS = 150;      // ~90s: printed warning
export const ECHO_FIRST_TICKS = 250;     // 2.5 min: first Hollow Echo
export const ECHO_INTERVAL_TICKS = 100;  // ~60s: each further Echo
export const ECHO_MAX_ALIVE = 3;
export const PRESSURE_DECAY_PER_TICK = 2;
export const PRESSURE_PER_GLOOM_KILL = 4;
export const PRESSURE_PER_SECRET = 10;
export const ECHO_KILL_IMMUNITY_TICKS = 200;
/** Safe zones: pressure does not rise, no Echo hunts (research). */
export const GLOOM_SAFE_ZONES = new Set([
  "starter_isle", "brindle_mainland", "hero_cottage",
  "guild_hall", "farming_guild",
]);
export function isGloomSafeZone(zoneId: string): boolean {
  return GLOOM_SAFE_ZONES.has(zoneId);
}
/** Notice meter 0-100% toward the first Echo, for HUD/journal. */
export function gloomNoticePercent(gloomTicks: number): number {
  return Math.max(0, Math.min(100, Math.floor(gloomTicks / ECHO_FIRST_TICKS * 100)));
}
export const TICK_SECONDS = 0.6;

/** Tier of the Echo that arrives at this pressure (0 = none yet). */
export function echoTierForTicks(gloomTicks: number): number {
  if (gloomTicks < ECHO_FIRST_TICKS) return 0;
  return 1 + Math.floor((gloomTicks - ECHO_FIRST_TICKS) / ECHO_INTERVAL_TICKS);
}

/** Pressure value at which the next Echo arrives. */
export function nextEchoAtTicks(gloomTicks: number): number {
  const tier = echoTierForTicks(gloomTicks);
  return tier === 0
    ? ECHO_FIRST_TICKS
    : ECHO_FIRST_TICKS + tier * ECHO_INTERVAL_TICKS;
}

/** True on the exact tick an Echo should spawn. */
export function isEchoSpawnTick(gloomTicks: number): boolean {
  return gloomTicks >= ECHO_FIRST_TICKS
    && (gloomTicks - ECHO_FIRST_TICKS) % ECHO_INTERVAL_TICKS === 0;
}

/**
 * Hollow Echo stats by tier and hero combat level (printed in the
 * codex): HP 30 + 15 per extra tier + your combat level; max hit
 * 4 + tier + a tenth of your combat level (rounded down, capped 18).
 */
export function hollowEchoStats(tier: number, combatLevel: number): {
  maxHp: number; maxHit: number; combatLevel: number;
  attackLevel: number; strengthLevel: number; defenceLevel: number;
} {
  const t = Math.max(1, Math.floor(tier));
  const cl = Math.max(1, Math.floor(combatLevel) || 1);
  return {
    maxHp: 30 + 15 * (t - 1) + cl,
    maxHit: Math.min(18, 4 + t + Math.floor(cl / 10)),
    combatLevel: 15 + 5 * t + Math.floor(cl / 2),
    attackLevel: 10 + 5 * t + Math.floor(cl / 2),
    strengthLevel: 10 + 5 * t + Math.floor(cl / 2),
    defenceLevel: 8 + 4 * t + Math.floor(cl / 2),
  };
}

/** Bonus coins for felling a Hollow Echo: 25 per tier + combat level. */
export function hollowEchoBonusCoins(tier: number, combatLevel: number): number {
  return 25 * Math.max(1, Math.floor(tier)) + Math.max(1, Math.floor(combatLevel) || 1);
}

// ---- Where the step is refused ---------------------------------------
/**
 * Dedicated boss arenas / instances: stepping sideways is refused so
 * a tuned telegraphed fight never gains a second layer mid-pull.
 * Open zones that merely contain a boss (Brindle's Snagtooth, the
 * Emberwilds world bosses, Malakor, Embermaw on Cindervale) still
 * allow the step; the boss itself is never a gloom variant.
 */
export const BOSS_ARENA_ZONES = new Set([
  "grimjaw_lair",
  "dragon_crypt",
  "ember_caves",
  "chambers_of_the_deep",
  "theatre_of_thorns",
  "shattered_gods_dungeon",
]);

export function isBossArenaZone(zoneId: string): boolean {
  return BOSS_ARENA_ZONES.has(zoneId);
}

// ---- Shadow stones + gloom secrets ------------------------------------
export interface GloomSecret {
  id: string;
  zoneId: string;
  /** Secret tile (corner-most pocket tile); claim by standing on it in the Gloom. */
  x: number;
  y: number;
  name: string;
  /** 2x2 pocket sealed by the stones (includes the secret tile). */
  pocket: { x: number; y: number }[];
  /** Shadow stones: blocked in the waking world, walkable in the Gloom. */
  stones: { x: number; y: number }[];
  /** Solid ground outside the stones; stepping back from the pocket lands here. */
  exit: { x: number; y: number };
  coins: number;
  xp: number; // Oathkeeping XP
  lore: string;
}

// One per open zone (the 10 zones where the step is allowed). Pockets
// sit in corners verified clear of spawns, exits, entities, props and
// buildings, and clear of the lantern-wave secret alcoves, so a stone
// barrier can never seal a quest route. tests/sideways-gloom.ts pins
// all of that against the live zone data.
export const GLOOM_SECRETS: GloomSecret[] = [
  {
    id: "gloom_secret_starter_isle", zoneId: "starter_isle", x: 18, y: 1,
    name: "the sideways cache",
    pocket: [{ x: 18, y: 1 }, { x: 17, y: 1 }, { x: 18, y: 2 }, { x: 17, y: 2 }],
    stones: [{ x: 16, y: 1 }, { x: 16, y: 2 }, { x: 16, y: 3 }, { x: 17, y: 3 }, { x: 18, y: 3 }],
    exit: { x: 15, y: 2 }, coins: 75, xp: 30,
    lore: "A Keeper's sideways cache: coins left on the far side of the light, for the first hero who steps through.",
  },
  {
    id: "gloom_secret_brindle_mainland", zoneId: "brindle_mainland", x: 1, y: 38,
    name: "the toll-road hollow",
    pocket: [{ x: 1, y: 38 }, { x: 2, y: 38 }, { x: 1, y: 37 }, { x: 2, y: 37 }],
    stones: [{ x: 3, y: 38 }, { x: 3, y: 37 }, { x: 3, y: 36 }, { x: 2, y: 36 }, { x: 1, y: 36 }],
    exit: { x: 4, y: 37 }, coins: 250, xp: 60,
    lore: "A toll-road hollow the waking world paved over. The Gloom kept the tolls.",
  },
  {
    id: "gloom_secret_skeleton_crypt", zoneId: "skeleton_crypt", x: 1, y: 1,
    name: "the warden's shadow",
    pocket: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 2 }],
    stones: [{ x: 3, y: 1 }, { x: 3, y: 2 }, { x: 3, y: 3 }, { x: 2, y: 3 }, { x: 1, y: 3 }],
    exit: { x: 4, y: 2 }, coins: 500, xp: 100,
    lore: "The warden's shadow still stands its post here, guarding an offering no living hand collected.",
  },
  {
    id: "gloom_secret_slayer_crypt", zoneId: "slayer_crypt", x: 24, y: 1,
    name: "the beast's larder",
    pocket: [{ x: 24, y: 1 }, { x: 23, y: 1 }, { x: 24, y: 2 }, { x: 23, y: 2 }],
    stones: [{ x: 22, y: 1 }, { x: 22, y: 2 }, { x: 22, y: 3 }, { x: 23, y: 3 }, { x: 24, y: 3 }],
    exit: { x: 21, y: 2 }, coins: 750, xp: 125,
    lore: "A larder the Hollowhorn never found. Slayers stock for the hunt they might not finish.",
  },
  {
    id: "gloom_secret_hero_cottage", zoneId: "hero_cottage", x: 22, y: 22,
    name: "the cottage's other corner",
    pocket: [{ x: 22, y: 22 }, { x: 21, y: 22 }, { x: 22, y: 21 }, { x: 21, y: 21 }],
    stones: [{ x: 20, y: 22 }, { x: 20, y: 21 }, { x: 20, y: 20 }, { x: 21, y: 20 }, { x: 22, y: 20 }],
    exit: { x: 19, y: 21 }, coins: 150, xp: 40,
    lore: "Every cottage has a corner that is only there sideways. Yours kept a housewarming gift.",
  },
  {
    id: "gloom_secret_deep_emberwilds", zoneId: "deep_emberwilds", x: 1, y: 1,
    name: "the ashfall vault",
    pocket: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 2 }],
    stones: [{ x: 3, y: 1 }, { x: 3, y: 2 }, { x: 3, y: 3 }, { x: 2, y: 3 }, { x: 1, y: 3 }],
    exit: { x: 4, y: 2 }, coins: 1500, xp: 200,
    lore: "An ashfall vault at the wilds' edge: what the Emberwilds took, the Gloom itemised.",
  },
  {
    id: "gloom_secret_cindervale_isle", zoneId: "cindervale_isle", x: 1, y: 22,
    name: "the caldera's cold side",
    pocket: [{ x: 1, y: 22 }, { x: 2, y: 22 }, { x: 1, y: 21 }, { x: 2, y: 21 }],
    stones: [{ x: 3, y: 22 }, { x: 3, y: 21 }, { x: 3, y: 20 }, { x: 2, y: 20 }, { x: 1, y: 20 }],
    exit: { x: 4, y: 21 }, coins: 1000, xp: 150,
    lore: "The caldera has a cold side, but only sideways. A ferryman's fare, paid in advance and never claimed.",
  },
  {
    id: "gloom_secret_farming_guild", zoneId: "farming_guild", x: 18, y: 1,
    name: "the fallow row",
    pocket: [{ x: 18, y: 1 }, { x: 17, y: 1 }, { x: 18, y: 2 }, { x: 17, y: 2 }],
    stones: [{ x: 16, y: 1 }, { x: 16, y: 2 }, { x: 16, y: 3 }, { x: 17, y: 3 }, { x: 18, y: 3 }],
    exit: { x: 15, y: 2 }, coins: 200, xp: 50,
    lore: "The fallow row grows one crop a year, sideways. This year's harvest is coin.",
  },
  {
    id: "gloom_secret_guild_hall", zoneId: "guild_hall", x: 1, y: 1,
    name: "the founders' niche",
    pocket: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 2 }],
    stones: [{ x: 3, y: 1 }, { x: 3, y: 2 }, { x: 3, y: 3 }, { x: 2, y: 3 }, { x: 1, y: 3 }],
    exit: { x: 4, y: 2 }, coins: 200, xp: 50,
    lore: "The founders left a niche only a sideways step can reach. Guilds remember their first coin.",
  },
  {
    id: "gloom_secret_sunken_crypts", zoneId: "sunken_crypts", x: 22, y: 22,
    name: "the drowned tithe",
    pocket: [{ x: 22, y: 22 }, { x: 21, y: 22 }, { x: 22, y: 21 }, { x: 21, y: 21 }],
    stones: [{ x: 20, y: 22 }, { x: 20, y: 21 }, { x: 20, y: 20 }, { x: 21, y: 20 }, { x: 22, y: 20 }],
    exit: { x: 19, y: 21 }, coins: 750, xp: 125,
    lore: "A drowned tithe the flood could not spend. The Gloom kept it dry.",
  },
];

export const GLOOM_SECRET_IDS = new Set(GLOOM_SECRETS.map(s => s.id));

export function gloomSecretForZone(zoneId: string): GloomSecret | null {
  return GLOOM_SECRETS.find(s => s.zoneId === zoneId) ?? null;
}

/** The secret whose shadow stones cover this tile, if any. */
export function shadowStoneAt(zoneId: string, x: number, y: number): GloomSecret | null {
  const s = gloomSecretForZone(zoneId);
  return s && s.stones.some(t => t.x === x && t.y === y) ? s : null;
}

/** The secret whose sealed pocket covers this tile, if any. */
export function gloomPocketAt(zoneId: string, x: number, y: number): GloomSecret | null {
  const s = gloomSecretForZone(zoneId);
  return s && s.pocket.some(t => t.x === x && t.y === y) ? s : null;
}

/** One-line state for HUD/journal, truthful about counts and pressure. */
export function sidewaysSummary(sideways: SidewaysState | undefined, zoneId?: string): string {
  if (!sideways?.taught) {
    return "Speak to the Starter Isle Guide: with a lit lantern you can step sideways into the Gloom.";
  }
  const found = sideways.gloomSecretsClaimed.length;
  const secrets = `${found}/${GLOOM_SECRETS.length} gloom secrets found`;
  if (sideways.inGloom) {
    // B7: safe zones never raise pressure, so no Echo countdown exists
    // there — printing one froze a fake "next Echo in N ticks" forever.
    if (zoneId !== undefined && isGloomSafeZone(zoneId)) {
      return `🌑 In the Gloom in a safe zone — pressure does not rise and no Hollow Echo hunts here`
        + ` (pressure ${sideways.gloomTicks} ticks, held) · ${secrets}. Step back any time — it is always safe.`;
    }
    const next = nextEchoAtTicks(sideways.gloomTicks) - sideways.gloomTicks;
    return `🌑 In the Gloom (notice ${gloomNoticePercent(sideways.gloomTicks)}%, pressure ${sideways.gloomTicks} ticks; next Hollow Echo in ${next} ticks`
      + ` ≈ ${Math.ceil(next * TICK_SECONDS)}s) · ${secrets}. Step back any time — it is always safe.`;
  }
  const decay = sideways.gloomTicks > 0
    ? ` Pressure ${sideways.gloomTicks} ticks, fading ${PRESSURE_DECAY_PER_TICK} per tick.`
    : "";
  return `Step sideways (Gloom button or G key, lit lantern required): creatures +50% HP,`
    + ` +25% max hit, richer by half their base HP in bonus coins; a Hollow Echo hunts`
    + ` after ${ECHO_FIRST_TICKS} ticks (2.5 min), then every ${ECHO_INTERVAL_TICKS} ticks (~60s); safe in Starter Isle, Brindle, cottage, guild hall and farming guild.`
    + `${decay} ${secrets}.`;
}

/** Full printed rules, shared by the codex entry and the journal. */
export const GLOOM_RULES_TEXT =
  "With your oath lantern lit, tap Step Sideways (or press G) to step into the Gloom: "
  + "the same place, drained of colour. Gloom creatures are stronger and richer — "
  + "+50% HP, +25% max hit, +5 combat level, they notice you from 3 tiles, and each "
  + "drops bonus coins equal to half its base HP (minimum 5) on top of its normal loot. "
  + "Bosses never change, and dedicated boss arenas refuse the step entirely. "
  + "Shadow stones seal one secret in each of the 10 open zones; the stones bear weight "
  + "only in the Gloom, and each secret (coins and Oathkeeping XP) can be claimed once. "
  + "Stay too long and the Gloom notices: a warning at 150 ticks (~90s), the first Hollow "
  + "Echo hunter at 250 ticks (2.5 min), then another every 100 ticks (~60s), at most 3 at "
  + "once, each tier stronger (HP 30 + 15 per extra tier + your combat level; max hit "
  + "4 + tier + a tenth of your combat level, capped at 18 and never more than a quarter "
  + "of your max HP in one hit). Gloom kills add 4 pressure ticks and claiming a secret "
  + "adds 10; felling an Echo pays bonus coins of 25 per tier plus your combat level, "
  + "resets pressure and grants 200 ticks (~2 min) of immunity. Starter Isle, Brindle, "
  + "your cottage, the guild hall and the farming guild are safe: pressure does not rise "
  + "there. Placed lanterns stay in the waking world. Stepping back is always allowed and "
  + "always safe — Echoes cannot follow — but pressure only fades 2 ticks per tick in "
  + "the waking world, so flickering does not reset the hunt. Townsfolk, shops and "
  + "skilling wait in the waking world: step back to talk, trade or gather. Leaving the "
  + "zone, resting at a shrine, dying or Home Teleport steps you back first; "
  + "resting and dying also reset Gloom pressure to 0.";
