// lootBeam.ts — ground-loot light beams (wired Dec 11 2026).
//
// The beam spec existed in the Dec 9 loot design (LOOT.md rarity table:
// height/width/particles per tier) but the canvas never drew it — a Mythic
// on the floor looked exactly like a bone. This module is the single source
// for the presentation so GameCanvas only calls drawLootBeam().
//
// Rules:
// - Rank = highest of item tier, ground-item rarity, affix rarity. A Common
//   sword carrying a Legendary affix beams Legendary; the beam must never
//   undersell what is actually on the floor.
// - COMMON gets no beam (height 0): beams mean "worth walking to".
// - Colours match LootUI/CharacterSheet RARITY_COLOR so a drop reads the
//   same on the floor, in the pack, and in the collection log.
// - Animation is a slow pulse + rising motes, phase-seeded by tile so a
//   pile does not throb in unison. prefers-reduced-motion freezes both
//   (static beam, no motes) — checked per draw, cheap matchMedia read is
//   cached by the browser.
// - Glow pass (Dec 11 canvas upgrade): an additive halo column behind the
//   body, a pulsing ground ring at the pool edge, and a bright base flare
//   for Epic+. Three extra fills per beamed item (ground loot is sparse);
//   particle counts and the spec table are unchanged.
// - Pure spec/resolver functions are exported for web/tests/loot-beam.ts.

export type LootBeamTier =
  | "COMMON"
  | "UNCOMMON"
  | "RARE"
  | "EPIC"
  | "LEGENDARY"
  | "MYTHIC";

export interface LootBeamSpec {
  tier: LootBeamTier;
  color: string;
  /** Beam height in tiles; 0 = draw nothing. */
  heightTiles: number;
  /** Beam half-width as a fraction of tile width. */
  widthFrac: number;
  /** Rising motes per beam. */
  particles: number;
}

const RANK: Record<LootBeamTier, number> = {
  COMMON: 0,
  UNCOMMON: 1,
  RARE: 2,
  EPIC: 3,
  LEGENDARY: 4,
  MYTHIC: 5,
};

// Heights/widths/particles from the LOOT.md rarity table (Dec 9 design).
export const LOOT_BEAMS: Record<LootBeamTier, LootBeamSpec> = {
  COMMON:    { tier: "COMMON",    color: "#B0A99F", heightTiles: 0,   widthFrac: 0,    particles: 0 },
  UNCOMMON:  { tier: "UNCOMMON",  color: "#66BB6A", heightTiles: 0.6, widthFrac: 0.18, particles: 4 },
  RARE:      { tier: "RARE",      color: "#42A5F5", heightTiles: 1.0, widthFrac: 0.24, particles: 8 },
  EPIC:      { tier: "EPIC",      color: "#AB47BC", heightTiles: 1.5, widthFrac: 0.32, particles: 14 },
  LEGENDARY: { tier: "LEGENDARY", color: "#FFB300", heightTiles: 2.2, widthFrac: 0.42, particles: 22 },
  MYTHIC:    { tier: "MYTHIC",    color: "#FF5252", heightTiles: 3.0, widthFrac: 0.55, particles: 36 },
};

function asTier(value: string | undefined | null): LootBeamTier | null {
  if (!value) return null;
  const up = value.toUpperCase();
  return up in RANK ? (up as LootBeamTier) : null;
}

/**
 * Resolve the beam for a ground item from every rarity signal it carries.
 * Unknown/absent signals are ignored; no signal at all = COMMON (no beam),
 * never a guessed rarity.
 */
export function lootBeamFor(signals: {
  tier?: string | null;
  rarity?: string | null;
  affixRarity?: string | null;
}): LootBeamSpec {
  let best: LootBeamTier = "COMMON";
  for (const raw of [signals.tier, signals.rarity, signals.affixRarity]) {
    const tier = asTier(raw);
    if (tier && RANK[tier] > RANK[best]) best = tier;
  }
  return LOOT_BEAMS[best];
}

/** #RRGGBB + alpha -> rgba() string for canvas gradients. */
export function beamRgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export interface LootBeamDrawOpts {
  /** Tile width in px at current zoom. */
  tileW: number;
  /** Tile height in px at current zoom (isometric: ~tileW/2). */
  tileH: number;
  zoom: number;
  nowMs: number;
  /** Tile coords, used only as a deterministic animation phase seed. */
  tileX: number;
  tileY: number;
  /** Force static rendering (tests / reduced motion override). */
  reducedMotion?: boolean;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Draw the beam centred at (cx, cy) — cy is the ground point of the tile.
 * Returns true if anything was drawn. Draw BEFORE the item icon/label so
 * the loot sits inside its own light.
 */
export function drawLootBeam(
  ctx: CanvasRenderingContext2D,
  spec: LootBeamSpec,
  cx: number,
  cy: number,
  opts: LootBeamDrawOpts,
): boolean {
  if (spec.heightTiles <= 0 || spec.widthFrac <= 0) return false;
  const { tileW, tileH, zoom, nowMs, tileX, tileY } = opts;
  const reduced = opts.reducedMotion ?? prefersReducedMotion();
  const phase = (tileX * 31 + tileY * 17) % 628 / 100; // 0..2π-ish, stable per tile
  const pulse = reduced ? 0.85 : 0.78 + Math.sin(nowMs / 420 + phase) * 0.22;

  const halfW = (tileW * spec.widthFrac) / 2;
  const topY = cy - spec.heightTiles * tileH * 2 * zoom * 0.5 - tileH;
  const height = cy - topY;

  ctx.save();

  // Additive halo: a wider, fainter column behind everything, so the beam
  // lights the air around it instead of reading as a flat ribbon. Additive
  // blending brightens what is behind; save/restore contains the mode.
  ctx.globalCompositeOperation = "lighter";
  const halo = ctx.createLinearGradient(cx, cy, cx, topY);
  halo.addColorStop(0, beamRgba(spec.color, 0.16 * pulse));
  halo.addColorStop(0.6, beamRgba(spec.color, 0.06 * pulse));
  halo.addColorStop(1, beamRgba(spec.color, 0));
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 1.9, cy);
  ctx.lineTo(cx - halfW * 0.8, topY);
  ctx.lineTo(cx + halfW * 0.8, topY);
  ctx.lineTo(cx + halfW * 1.9, cy);
  ctx.closePath();
  ctx.fillStyle = halo;
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  // Ground pool: elliptical glow so the beam has a source on the floor.
  const poolR = tileW * (0.28 + spec.widthFrac * 0.5);
  const pool = ctx.createRadialGradient(cx, cy, 0, cx, cy, poolR);
  pool.addColorStop(0, beamRgba(spec.color, 0.42 * pulse));
  pool.addColorStop(0.6, beamRgba(spec.color, 0.16 * pulse));
  pool.addColorStop(1, beamRgba(spec.color, 0));
  ctx.beginPath();
  ctx.ellipse(cx, cy, poolR, poolR * 0.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = pool;
  ctx.fill();

  // Ground ring at the pool edge: a crisp ellipse the eye can lock onto in
  // a loot pile, expanding and fading when motion is allowed.
  const ringFrac = reduced ? 0.72 : 0.5 + 0.42 * (((nowMs / 1500) + phase) % 1);
  ctx.beginPath();
  ctx.ellipse(cx, cy, poolR * ringFrac, poolR * ringFrac * 0.5, 0, 0, Math.PI * 2);
  ctx.strokeStyle = beamRgba(spec.color, (reduced ? 0.38 : 0.42 * (1 - (ringFrac - 0.5) / 0.42)) * pulse);
  ctx.lineWidth = Math.max(1, 1.4 * zoom);
  ctx.stroke();

  // Beam body: tapered column, bright at the floor, dissolving at the top.
  const body = ctx.createLinearGradient(cx, cy, cx, topY);
  body.addColorStop(0, beamRgba(spec.color, 0.50 * pulse));
  body.addColorStop(0.55, beamRgba(spec.color, 0.22 * pulse));
  body.addColorStop(1, beamRgba(spec.color, 0));
  ctx.beginPath();
  ctx.moveTo(cx - halfW, cy);
  ctx.lineTo(cx - halfW * 0.45, topY);
  ctx.lineTo(cx + halfW * 0.45, topY);
  ctx.lineTo(cx + halfW, cy);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();

  // Core line: thin bright spine so Legendary/Mythic read at phone size.
  if (RANK[spec.tier] >= RANK.EPIC) {
    const core = ctx.createLinearGradient(cx, cy, cx, topY);
    core.addColorStop(0, beamRgba("#FFFFFF", 0.55 * pulse));
    core.addColorStop(1, beamRgba("#FFFFFF", 0));
    ctx.beginPath();
    ctx.moveTo(cx - Math.max(1, zoom), cy);
    ctx.lineTo(cx, topY);
    ctx.lineTo(cx + Math.max(1, zoom), cy);
    ctx.closePath();
    ctx.fillStyle = core;
    ctx.fill();
  }

  // Base flare for Epic+: a hot spot where the beam meets the floor.
  if (RANK[spec.tier] >= RANK.EPIC) {
    const flareR = halfW * 1.15;
    const flare = ctx.createRadialGradient(cx, cy, 0, cx, cy, flareR);
    flare.addColorStop(0, beamRgba("#FFFFFF", 0.50 * pulse));
    flare.addColorStop(0.45, beamRgba(spec.color, 0.28 * pulse));
    flare.addColorStop(1, beamRgba(spec.color, 0));
    ctx.beginPath();
    ctx.ellipse(cx, cy, flareR, flareR * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = flare;
    ctx.fill();
  }

  // Rising motes, deterministic per (tile, index) — no Math.random in the
  // render loop, so frames are stable and tests can pin positions.
  if (!reduced && spec.particles > 0) {
    ctx.fillStyle = beamRgba(spec.color, 0.8 * pulse);
    for (let i = 0; i < spec.particles; i++) {
      const seed = Math.sin((tileX * 73 + tileY * 149 + i * 37) * 12.9898) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const rise = ((nowMs / 1600) + frac) % 1;
      const mx = cx + (frac - 0.5) * halfW * 1.6 * (1 - rise * 0.5);
      const my = cy - rise * height;
      const r = Math.max(0.8, 1.6 * zoom * (1 - rise * 0.6));
      ctx.globalAlpha = (1 - rise) * 0.85;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
  return true;
}
