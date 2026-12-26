// The Lantern Oath core mechanic (Dec 26 2026).
//
// Audit note: before this module "lantern" was lore and dressing only —
// Lantern Sigils/Radiance (tick.ts, Hud Oaths tab), the lantern shrine and
// signpost props, the Lantern Keepers faction, the Ninth Lantern story
// branch and codex entries (storyEngine.ts). There was no carried light,
// no dark area, and no placeable lantern. "Hollow King" and "Three
// Lanterns" do not appear in the shipped text, so nothing here invents
// them; the mechanic is framed on the existing Ninth Oath / Lantern
// Keepers lore instead.
//
// Rules (printed in the journal codex and the Guide's lesson, kept in
// sync with these constants):
//  * The Starter Isle Guide kindles your oath lantern at tutorial step 0.
//    Lit, it lights a radius of CARRIED_RADIUS tiles around you.
//  * Dark areas (DARK_AREAS) hide what stands beyond your light: the
//    canvas dims those tiles and does not draw creatures or ground loot
//    there (your goal/combat target markers stay visible, so a fight you
//    are already in never goes invisible). Tapping a hidden creature
//    tells you to bring light instead of starting a blind fight.
//  * You may set down up to MAX_PLACED lanterns. Each lights
//    PLACED_RADIUS tiles where it stands, in any zone, until you pick
//    the nearest one back up. Placed lanterns persist in the save.
//  * Gloom gates seal four secret alcoves. A gate tile is impassable
//    until a PLACED lantern stands within PLACED_RADIUS of any gate tile
//    of that secret — then the hidden path is revealed for good
//    (`revealed`), even after the lantern is picked back up. Carried
//    light alone shows the gloom but does not open it: that is what
//    makes placing a lantern a decision, not a decoration.
//  * Stepping onto a secret tile claims it once (`claimed`): coins and
//    Oathkeeping XP, named in chat at claim time.
//
// This module is pure data + predicates (no engine import) so engine,
// canvas, HUD and tests can all read the same truth. State-changing
// actions live in engine.ts (toggleLantern / placeLantern /
// retrieveLantern / claimLanternSecrets).

export interface PlacedLantern {
  zoneId: string;
  x: number;
  y: number;
}

/** Add-only save field `player.lantern`; sanitized in engine.ts. */
export interface LanternState {
  /** The Guide has kindled the lantern (or an old save past the lesson). */
  taught: boolean;
  /** Carried lantern currently lit. */
  lit: boolean;
  placed: PlacedLantern[];
  /** Secret ids whose gloom gate a placed lantern has revealed. */
  revealed: string[];
  /** Secret ids already claimed. */
  claimed: string[];
}

export const CARRIED_RADIUS = 4;
export const PLACED_RADIUS = 3;
export const MAX_PLACED = 3;

export function defaultLanternState(taught: boolean): LanternState {
  return { taught, lit: taught, placed: [], revealed: [], claimed: [] };
}

export interface DarkArea {
  zoneId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

// Whole-zone darkness for the three crypts that already read as unlit
// tombs, plus the Starter Isle gloom grove where the Guide's lesson is
// practised. Boss arenas with telegraphed danger tiles (Theatre, Ember
// Caves, Chambers) are deliberately NOT dark: hiding a telegraph would
// be unfair, and their braziers already light them in the fiction.
export const DARK_AREAS: DarkArea[] = [
  { zoneId: "starter_isle", x: 1, y: 1, w: 6, h: 6, label: "the gloom grove" },
  { zoneId: "skeleton_crypt", x: 0, y: 0, w: 24, h: 24, label: "the Restless Graveyard Crypt" },
  { zoneId: "slayer_crypt", x: 0, y: 0, w: 26, h: 26, label: "the Slayer Crypt" },
  { zoneId: "sunken_crypts", x: 0, y: 0, w: 24, h: 24, label: "the Sunken Crypts" },
];

export function darkAreaAt(zoneId: string, x: number, y: number): DarkArea | null {
  return DARK_AREAS.find(a =>
    a.zoneId === zoneId && x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h) ?? null;
}

export interface LanternSecret {
  id: string;
  zoneId: string;
  x: number;
  y: number;
  name: string;
  /** Impassable gloom tiles sealing the alcove until revealed. */
  gateTiles: { x: number; y: number }[];
  coins: number;
  xp: number; // Oathkeeping XP
  /** Chat line on claim; reward amounts are appended by the claim code. */
  lore: string;
}

// Alcoves sit in zone corners, clear of spawns, exits, bosses and every
// tutorial/quest route, so an unrevealed gate can never block progress.
// Gate tiles were checked against each zone's blocked/prop/entity tiles.
export const LANTERN_SECRETS: LanternSecret[] = [
  {
    id: "secret_starter_grove", zoneId: "starter_isle", x: 2, y: 2,
    name: "the gloom grove cache",
    gateTiles: [
      { x: 4, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 3 }, { x: 4, y: 4 },
      { x: 1, y: 4 }, { x: 2, y: 4 }, { x: 3, y: 4 },
    ],
    coins: 50, xp: 25,
    lore: "A Keeper's cache under the gloom pines: a novice's spare coins, left for whoever brings light.",
  },
  {
    id: "secret_crypt_niche", zoneId: "skeleton_crypt", x: 21, y: 2,
    name: "the warden's niche",
    gateTiles: [
      { x: 19, y: 1 }, { x: 19, y: 2 }, { x: 19, y: 3 },
      { x: 20, y: 4 }, { x: 21, y: 4 }, { x: 22, y: 4 },
    ],
    coins: 500, xp: 100,
    lore: "A warden's niche the gloom kept for a century. The offering bowl is still full.",
  },
  {
    id: "secret_slayer_alcove", zoneId: "slayer_crypt", x: 2, y: 23,
    name: "the slayer's alcove",
    gateTiles: [
      { x: 1, y: 21 }, { x: 2, y: 21 }, { x: 3, y: 21 },
      { x: 4, y: 22 }, { x: 4, y: 23 }, { x: 4, y: 24 },
    ],
    coins: 1000, xp: 150,
    lore: "A dead slayer's bolt-hole, stocked and never reclaimed. The dark kept it faithfully.",
  },
  {
    id: "secret_sunken_vault", zoneId: "sunken_crypts", x: 2, y: 2,
    name: "the sunken vault",
    gateTiles: [
      { x: 4, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 3 },
      { x: 1, y: 4 }, { x: 2, y: 4 }, { x: 3, y: 4 },
    ],
    coins: 750, xp: 125,
    lore: "A vault no flood reached, sealed by gloom instead of water. Its tithe was never collected.",
  },
];

export const SECRET_IDS = new Set(LANTERN_SECRETS.map(s => s.id));

/** Chebyshev distance, matching engine.dist. */
export function tileDist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
}

export interface LightSource { x: number; y: number; radius: number }

/** Every light currently burning in a zone: carried (if lit) + placed. */
export function lightSources(
  lantern: LanternState | undefined,
  zoneId: string,
  playerX: number,
  playerY: number,
  extra: LightSource[] = [],
): LightSource[] {
  // Extra sources (a lit lantern shrine, shrines.ts) burn whether or
  // not the carried lantern was ever taught.
  const out: LightSource[] = [...extra];
  if (!lantern?.taught) return out;
  if (lantern.lit) out.push({ x: playerX, y: playerY, radius: CARRIED_RADIUS });
  for (const p of lantern.placed) {
    if (p.zoneId === zoneId) out.push({ x: p.x, y: p.y, radius: PLACED_RADIUS });
  }
  return out;
}

/**
 * How lit a tile is: 1 inside a light radius, fading to 0 two tiles
 * beyond it. Non-dark tiles are always 1. The canvas uses the fraction
 * for dimming; gameplay (hidden creatures/loot) uses `isTileLit`.
 */
export function lightLevelAt(
  lantern: LanternState | undefined,
  zoneId: string,
  playerX: number,
  playerY: number,
  x: number,
  y: number,
  extra: LightSource[] = [],
): number {
  if (!darkAreaAt(zoneId, x, y)) return 1;
  let best = 0;
  for (const s of lightSources(lantern, zoneId, playerX, playerY, extra)) {
    const d = tileDist(x, y, s.x, s.y);
    const level = d <= s.radius ? 1 : Math.max(0, 1 - (d - s.radius) / 2);
    if (level > best) best = level;
  }
  return best;
}

/** Fully lit (inside some radius) — the gameplay visibility test. */
export function isTileLit(
  lantern: LanternState | undefined,
  zoneId: string,
  playerX: number,
  playerY: number,
  x: number,
  y: number,
  extra: LightSource[] = [],
): boolean {
  return lightLevelAt(lantern, zoneId, playerX, playerY, x, y, extra) >= 1;
}

/** The secret whose unrevealed gloom gate covers this tile, if any. */
export function gloomGateAt(
  lantern: LanternState | undefined,
  zoneId: string,
  x: number,
  y: number,
): LanternSecret | null {
  for (const s of LANTERN_SECRETS) {
    if (s.zoneId !== zoneId) continue;
    if (lantern?.revealed.includes(s.id)) continue;
    if (s.gateTiles.some(g => g.x === x && g.y === y)) return s;
  }
  return null;
}

/**
 * Secrets a placed lantern at (zoneId,x,y) would reveal: any gate tile
 * within PLACED_RADIUS. Pure, so placement and tests share the rule.
 */
export function secretsRevealedBy(lantern: LanternState, zoneId: string, x: number, y: number): LanternSecret[] {
  return LANTERN_SECRETS.filter(s =>
    s.zoneId === zoneId
    && !lantern.revealed.includes(s.id)
    && s.gateTiles.some(g => tileDist(x, y, g.x, g.y) <= PLACED_RADIUS));
}

/** One-line state for HUD/journal, truthful about counts and radii. */
export function lanternSummary(lantern: LanternState | undefined): string {
  if (!lantern?.taught) return "Speak to the Starter Isle Guide to kindle your oath lantern.";
  const placed = lantern.placed.length;
  const found = lantern.claimed.length;
  return `Carried lantern ${lantern.lit ? `lit (lights ${CARRIED_RADIUS} tiles)` : "unlit"}`
    + ` · ${placed}/${MAX_PLACED} lanterns placed (each lights ${PLACED_RADIUS} tiles)`
    + ` · ${found}/${LANTERN_SECRETS.length} lantern-gate secrets found.`;
}
