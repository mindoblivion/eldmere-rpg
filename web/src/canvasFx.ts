// canvasFx.ts — perf-safe visual polish for GameCanvas (Dec 11 2026).
//
// Everything here is original procedural canvas drawing: no new assets, no
// new dependencies. The budget rules that keep it phone-safe:
// - Screen-size gradients (sky, atmosphere, vignette) are cached by
//   (width, height, phase) — created on resize / phase change, not per frame.
// - Per-tile extras are gated by a stable hash so only a fraction of tiles
//   pay, and by videoQuality ("low" skips sparkle/AO detail entirely).
// - Shadows are 3 stacked ellipses (was 2) with a slight south-east offset
//   so light reads as coming from the north-west, matching wall bevels.
// - Animation phases are deterministic functions of tile coords / time —
//   no Math.random in the render loop, so frames never flicker and tests
//   can pin behaviour. settings.reduceMotion freezes pulses/sparkles.

export type FxQuality = "low" | "medium" | "high" | "ultra";
export type DayPhase = "day" | "dusk" | "night" | "dawn";

/** Stable pseudo-random 0..1 for a tile, so small details never flicker. */
export function tileHash(tx: number, ty: number, salt = 0): number {
  const n = Math.sin(tx * 127.1 + ty * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Per-tile ground shade in [-0.035, +0.045]. Replaces the old 3-step
 * ((tx*7+ty*13)%3)*0.016 pattern, whose diagonal stripes were visible on
 * large grass fields. Caller applies lighten() for +, darken() for -.
 */
export function shadeVariation(tx: number, ty: number): number {
  return (tileHash(tx, ty, 9) - 0.44) * 0.08;
}

/** Deterministic warm-light flicker, 0.82..1. Frozen at 0.92 if reduced. */
export function glowPulse(nowMs: number, seed: number, reducedMotion = false): number {
  if (reducedMotion) return 0.92;
  const t = nowMs / 1000;
  return 0.91 + Math.sin(t * 7.3 + seed) * 0.05 + Math.sin(t * 13.7 + seed * 2.1) * 0.04;
}

export interface Atmosphere {
  phase: DayPhase;
  label: string;
  labelColor: string;
  /** Vertical gradient stops [offset, rgba]; empty = paint nothing. */
  stops: ReadonlyArray<readonly [number, string]>;
  /** 0 day .. 1 deep night; drives vignette strength. */
  nightFactor: number;
}

const CYCLE = 300; // ticks; matches the day/night cycle GameCanvas always used

/**
 * Lighting for a cycle tick. Same phase boundaries, labels and peak alphas
 * as the old flat overlay, but expressed as a vertical gradient: dusk/dawn
 * glow sits low (horizon), night is deepest at the top of the screen, and
 * daytime outdoors gets warm sun from above instead of a uniform wash.
 * Indoor zones keep the old behaviour (no daytime wash; dusk/night/dawn
 * still tint, so crypts do not pop when the clock changes).
 */
export function atmosphereFor(cycleTick: number, outdoor: boolean): Atmosphere {
  const tick = ((cycleTick % CYCLE) + CYCLE) % CYCLE;
  if (tick >= 120 && tick < 150) {
    const t = (tick - 120) / 30;
    const r = Math.floor(220 - 205 * t), g = Math.floor(100 - 85 * t), b = Math.floor(30 + 15 * t);
    return {
      phase: "dusk", label: "🌇 Dusk", labelColor: "#FF9800", nightFactor: t,
      stops: [
        [0, `rgba(${r}, ${g}, ${b}, ${(0.30 * t).toFixed(3)})`],
        [0.62, `rgba(${r}, ${g}, ${b}, ${(0.42 * t).toFixed(3)})`],
        [1, `rgba(${Math.floor(r * 0.55)}, ${Math.floor(g * 0.55)}, ${b}, ${(0.48 * t).toFixed(3)})`],
      ],
    };
  }
  if (tick >= 150 && tick < 240) {
    // Peak alpha stays at the old readable 0.38 in the play area (centre),
    // deepening only toward the screen edges.
    return {
      phase: "night", label: "🌙 Night", labelColor: "#8C9EFF", nightFactor: 1,
      stops: [
        [0, "rgba(10, 12, 34, 0.46)"],
        [0.5, "rgba(14, 16, 40, 0.36)"],
        [1, "rgba(8, 10, 28, 0.44)"],
      ],
    };
  }
  if (tick >= 240 && tick < 270) {
    const t = (tick - 240) / 30;
    const r = Math.floor(12 + 243 * t), g = Math.floor(12 + 148 * t), b = Math.floor(35 + 15 * t);
    const a = 1 - t;
    return {
      phase: "dawn", label: "🌅 Dawn", labelColor: "#FFD54F", nightFactor: a,
      stops: [
        [0, `rgba(${r}, ${g}, ${b}, ${(0.30 * a).toFixed(3)})`],
        [0.62, `rgba(${r}, ${g}, ${b}, ${(0.44 * a).toFixed(3)})`],
        [1, `rgba(${Math.floor(r * 0.6)}, ${Math.floor(g * 0.6)}, ${b}, ${(0.48 * a).toFixed(3)})`],
      ],
    };
  }
  if (!outdoor) {
    return { phase: "day", label: "☀️ Day", labelColor: "#FFEE33", nightFactor: 0, stops: [] };
  }
  // Warm sun, strongest at noon (tick 60 of the 0..120 day stretch; the
  // old flat wash peaked at tick 0, i.e. just after dawn).
  const noon = Math.max(0, Math.cos((((tick % 120) - 60) / 120) * Math.PI));
  const top = 0.035 + noon * 0.055;
  return {
    phase: "day", label: "☀️ Day", labelColor: "#FFEE33", nightFactor: 0,
    stops: [
      [0, `rgba(255, 214, 140, ${top.toFixed(3)})`],
      [0.55, `rgba(255, 206, 128, ${(top * 0.45).toFixed(3)})`],
      [1, "rgba(255, 196, 110, 0.012)"],
    ],
  };
}

// --- Cached screen gradients -------------------------------------------------
// Keyed by size + stop signature; a resize or phase change creates one new
// gradient, steady-state frames create none. Cache is tiny and self-clearing.
const gradientCache = new Map<string, CanvasGradient>();
function cachedGradient(
  key: string,
  make: () => CanvasGradient,
): CanvasGradient {
  let grad = gradientCache.get(key);
  if (!grad) {
    if (gradientCache.size > 24) gradientCache.clear();
    grad = make();
    gradientCache.set(key, grad);
  }
  return grad;
}
/** Test hook: number of cached gradients (proves steady-state reuse). */
export function gradientCacheSize(): number {
  return gradientCache.size;
}

/** Sky/void behind the map, tinted by phase so map edges blend at dusk. */
export function drawSkyBackground(
  ctx: CanvasRenderingContext2D, W: number, H: number, phase: DayPhase,
): void {
  const stops: Record<DayPhase, [string, string, string]> = {
    day: ["#10121e", "#171a2a", "#0d0f1a"],
    dusk: ["#14101e", "#241622", "#120d18"],
    night: ["#060612", "#0a0a1a", "#050510"],
    dawn: ["#12101e", "#201824", "#100e18"],
  };
  const [a, b, c] = stops[phase];
  ctx.fillStyle = cachedGradient(`sky|${W}x${H}|${phase}`, () => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, c);
    return g;
  });
  ctx.fillRect(0, 0, W, H);
}

export function drawAtmosphere(
  ctx: CanvasRenderingContext2D, W: number, H: number, atm: Atmosphere,
): void {
  if (atm.stops.length === 0) return;
  const key = `atm|${W}x${H}|${atm.stops.map(s => s[1]).join(",")}`;
  ctx.fillStyle = cachedGradient(key, () => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    for (const [offset, colour] of atm.stops) g.addColorStop(offset, colour);
    return g;
  });
  ctx.fillRect(0, 0, W, H);
}

/**
 * Soft vignette: transparent through the middle 55%, feathering to the
 * corners (the old one started darkening at 30% and flattened the scene).
 * Slightly stronger at night, where it doubles as peripheral darkness.
 */
export function drawVignette(
  ctx: CanvasRenderingContext2D, W: number, H: number, nightFactor = 0,
): void {
  const edge = (0.34 + Math.max(0, Math.min(1, nightFactor)) * 0.10).toFixed(3);
  const key = `vig|${W}x${H}|${edge}`;
  ctx.fillStyle = cachedGradient(key, () => {
    const g = ctx.createRadialGradient(
      W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.72,
    );
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.55, "rgba(0,0,0,0)");
    g.addColorStop(0.82, `rgba(0,0,0,${(Number(edge) * 0.42).toFixed(3)})`);
    g.addColorStop(1, `rgba(0,0,0,${edge})`);
    return g;
  });
  ctx.fillRect(0, 0, W, H);
}

// --- Shadows & grounding -----------------------------------------------------

/**
 * Feathered ground shadow: three stacked ellipses, offset south-east
 * (sun from the north-west, matching wall/tree shading). One extra fill
 * over the old two-layer version; callers are entities/props, not tiles.
 */
export function drawSoftShadow(
  ctx: CanvasRenderingContext2D, cx: number, cy: number,
  rx: number, ry: number, strength = 1,
): void {
  const ox = rx * 0.10, oy = ry * 0.14;
  const layers: ReadonlyArray<readonly [number, number]> = [
    [1, 0.10], [0.72, 0.15], [0.46, 0.20],
  ];
  for (const [scale, alpha] of layers) {
    ctx.beginPath();
    ctx.ellipse(cx + ox * scale, cy + oy * scale, rx * scale, ry * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(8, 6, 4, ${(alpha * strength).toFixed(3)})`;
    ctx.fill();
  }
}

/**
 * Prop grounding: soft shadow sized to the sprite plus a tight, darker
 * contact ellipse at the footprint, so CC0 props sit ON the ground instead
 * of hovering over a generic blob. 4 fills per visible prop.
 */
export function drawPropGrounding(
  ctx: CanvasRenderingContext2D, cx: number, cy: number,
  drawWidth: number, tileH: number, zoom: number,
): void {
  drawSoftShadow(ctx, cx, cy + 2 * zoom, drawWidth * 0.34, tileH * 0.24, 1.05);
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1.5 * zoom, drawWidth * 0.19, tileH * 0.11, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(8, 6, 4, 0.30)";
  ctx.fill();
}

/**
 * Warm light pool for lit props (lamp/campfire). Additive blending so the
 * pool brightens the road instead of painting amber over it; `pulse` is
 * glowPulse() so fires breathe. One gradient + one fill, state restored.
 */
export function drawGlowPool(
  ctx: CanvasRenderingContext2D, cx: number, cy: number,
  radius: number, pulse: number,
): void {
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, `rgba(255, 202, 112, ${(0.34 * pulse).toFixed(3)})`);
  grad.addColorStop(0.45, `rgba(255, 178, 80, ${(0.16 * pulse).toFixed(3)})`);
  grad.addColorStop(0.78, `rgba(255, 160, 60, ${(0.06 * pulse).toFixed(3)})`);
  grad.addColorStop(1, "rgba(255, 150, 50, 0)");
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.beginPath();
  ctx.ellipse(cx, cy, radius, radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

// --- Terrain detail ----------------------------------------------------------

/**
 * Ambient-occlusion shade along the back edges of a ground tile that sits
 * against a wall/fence to its north-west or north-east, so floors tuck
 * under walls instead of butting against them. Only called when a
 * neighbour is elevated; 1 fill per shaded edge.
 */
export function drawEdgeShade(
  ctx: CanvasRenderingContext2D, cx: number, cy: number,
  tileW: number, tileH: number, nw: boolean, ne: boolean,
): number {
  let drawn = 0;
  ctx.fillStyle = "rgba(10, 8, 6, 0.20)";
  if (nw) {
    ctx.beginPath();
    ctx.moveTo(cx - tileW / 2, cy);
    ctx.lineTo(cx, cy - tileH / 2);
    ctx.lineTo(cx, cy - tileH / 2 + tileH * 0.30);
    ctx.lineTo(cx - tileW / 2 + tileW * 0.16, cy + tileH * 0.08);
    ctx.closePath(); ctx.fill(); drawn++;
  }
  if (ne) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - tileH / 2);
    ctx.lineTo(cx + tileW / 2, cy);
    ctx.lineTo(cx + tileW / 2 - tileW * 0.16, cy + tileH * 0.08);
    ctx.lineTo(cx, cy - tileH / 2 + tileH * 0.30);
    ctx.closePath(); ctx.fill(); drawn++;
  }
  return drawn;
}

/**
 * Water sparkle: one short drifting glint arc on ~1 in 3 water tiles
 * (hash-gated), phase-seeded per tile. Skipped on low quality; frozen
 * (still drawn, static phase) under reduced motion. Returns true if drawn.
 * Complements the existing glitter diamond + shore foam in GameCanvas.
 */
export function drawWaterSparkle(
  ctx: CanvasRenderingContext2D, cx: number, cy: number,
  tileW: number, tileH: number, tx: number, ty: number,
  nowMs: number, zoom: number, quality: FxQuality, reducedMotion = false,
): boolean {
  if (quality === "low") return false;
  const h = tileHash(tx, ty, 21);
  if (h < 0.64) return false;
  const phase = reducedMotion ? h * 6.28 : nowMs / 900 + h * 6.28;
  const drift = Math.sin(phase) * tileW * 0.10;
  const alpha = 0.10 + 0.14 * (0.5 + 0.5 * Math.sin(phase * 1.7));
  const gx = cx + (h - 0.5) * tileW * 0.4 + drift;
  const gy = cy + (tileHash(tx, ty, 22) - 0.5) * tileH * 0.4;
  ctx.beginPath();
  ctx.ellipse(gx, gy, tileW * 0.13, tileH * 0.07, 0, Math.PI * 1.08, Math.PI * 1.72);
  ctx.strokeStyle = `rgba(214, 240, 255, ${alpha.toFixed(3)})`;
  ctx.lineWidth = Math.max(1, 1.3 * zoom);
  ctx.stroke();
  // A second, fainter glint on the brightest tiles only.
  if (h > 0.88) {
    ctx.beginPath();
    ctx.ellipse(gx - tileW * 0.16, gy + tileH * 0.14, tileW * 0.08, tileH * 0.045, 0, Math.PI * 1.1, Math.PI * 1.7);
    ctx.strokeStyle = `rgba(214, 240, 255, ${(alpha * 0.6).toFixed(3)})`;
    ctx.stroke();
  }
  return true;
}


// --- Telegraph cues ----------------------------------------------------------
// A danger tile must read without colour: each family gets its own pattern
// (hatch / chevrons / dots / zigzag) plus icon + countdown number, and the
// final tick gets a double border. Pure + deterministic so tests can pin it.

export type TelegraphPattern = "hatch" | "chevrons" | "dots" | "zigzag";

export interface TelegraphCue {
  icon: string;
  stroke: string;
  rgb: string;
  pattern: TelegraphPattern;
  ticksLeft: number;
  /** Last tick before detonation: double border, bigger countdown. */
  urgent: boolean;
  /** 0.18..1 fill fraction, scaled by the tile's real wind-up length. */
  progress: number;
  countdown: string;
}

export function telegraphCue(label: string, ticksLeft: number, windupTicks = 3): TelegraphCue {
  const left = Math.max(0, Math.floor(ticksLeft));
  const windup = Math.max(1, Math.floor(windupTicks) || 3);
  let stroke = "#FF1744", rgb = "255, 23, 68", icon = "⚠️";
  let pattern: TelegraphPattern = "hatch";
  if (/(fire|lava|molten)/i.test(label)) {
    stroke = "#FF5722"; rgb = "255, 87, 34"; icon = "🔥"; pattern = "chevrons";
  } else if (/(toxic|web|venom)/i.test(label)) {
    // Venomara's web used to render as a generic red slam tile.
    stroke = "#76FF03"; rgb = "118, 255, 3"; icon = "🕸️"; pattern = "dots";
  } else if (/bone/i.test(label)) {
    stroke = "#E040FB"; rgb = "224, 64, 251"; icon = "💀"; pattern = "dots";
  } else if (/(void|chaos|crystal)/i.test(label)) {
    stroke = "#E040FB"; rgb = "224, 64, 251"; icon = "🔮"; pattern = "dots";
  } else if (/water/i.test(label)) {
    stroke = "#00B0FF"; rgb = "0, 176, 255"; icon = "💧"; pattern = "zigzag";
  } else if (/lightning/i.test(label)) {
    stroke = "#00E5FF"; rgb = "0, 229, 255"; icon = "⚡"; pattern = "zigzag";
  }
  return {
    icon, stroke, rgb, pattern,
    ticksLeft: left,
    urgent: left <= 1,
    // A 2-tick wind-up (Tekton, Chaos Wisp, ...) fills faster than a 3-tick
    // one; the old fixed /3 made short wind-ups look safer than they were.
    progress: Math.min(1, Math.max(0.18, 1 - left / windup)),
    countdown: left <= 0 ? "!" : String(left),
  };
}

/**
 * Pattern overlay clipped to the danger diamond. Returns strokes drawn.
 * Alpha is kept moderate so the countdown text on top stays legible.
 */
export function drawTelegraphPattern(
  ctx: CanvasRenderingContext2D, cx: number, cy: number,
  tileW: number, tileH: number, pattern: TelegraphPattern,
  stroke: string, zoom: number,
): number {
  let drawn = 0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - tileH / 2);
  ctx.lineTo(cx + tileW / 2, cy);
  ctx.lineTo(cx, cy + tileH / 2);
  ctx.lineTo(cx - tileW / 2, cy);
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = stroke;
  ctx.fillStyle = stroke;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1.2, 1.6 * zoom);
  const step = Math.max(7, 9 * zoom);
  if (pattern === "hatch") {
    for (let d = -tileW; d <= tileW; d += step) {
      ctx.beginPath();
      ctx.moveTo(cx + d, cy - tileH / 2);
      ctx.lineTo(cx + d + tileH / 2, cy + tileH / 2);
      ctx.stroke(); drawn++;
    }
  } else if (pattern === "chevrons") {
    for (let row = -1; row <= 1; row++) {
      const y = cy + row * tileH * 0.28;
      ctx.beginPath();
      ctx.moveTo(cx - tileW * 0.32, y + tileH * 0.10);
      ctx.lineTo(cx, y - tileH * 0.12);
      ctx.lineTo(cx + tileW * 0.32, y + tileH * 0.10);
      ctx.stroke(); drawn++;
    }
  } else if (pattern === "dots") {
    const r = Math.max(1.6, 2.2 * zoom);
    for (let gx = -2; gx <= 2; gx++) {
      for (let gy = -1; gy <= 1; gy++) {
        ctx.beginPath();
        ctx.arc(cx + gx * tileW * 0.18, cy + gy * tileH * 0.26, r, 0, Math.PI * 2);
        ctx.fill(); drawn++;
      }
    }
  } else {
    for (let row = -1; row <= 1; row++) {
      const y = cy + row * tileH * 0.26;
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const x = cx - tileW * 0.36 + i * tileW * 0.18;
        const yy = y + (i % 2 === 0 ? -tileH * 0.07 : tileH * 0.07);
        if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke(); drawn++;
    }
  }
  ctx.restore();
  return drawn;
}

// --- Colour shading ---------------------------------------------------------
// darken/lighten accept "#rgb", "#rrggbb" and "rgb(r, g, b)". The rgb() form
// matters: tilePalette shades a base colour once, then darkens the shaded
// rgb() string again for the water underlay / elevated base. A hex-only
// parser turned that second step into "rgb(NaN,NaN,NaN)", an invalid
// fillStyle the canvas silently ignores, so those diamonds painted with
// whatever colour the previous tile had left behind.

export function parseColour(colour: string): [number, number, number] | null {
  const c = colour.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split("").map(ch => ch + ch).join("") : hex[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(c);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return null;
}

export function darkenColour(colour: string, amt: number): string {
  const p = parseColour(colour);
  if (!p) return colour;
  const f = Math.max(0, Math.min(1, 1 - amt));
  return `rgb(${Math.floor(p[0] * f)},${Math.floor(p[1] * f)},${Math.floor(p[2] * f)})`;
}

export function lightenColour(colour: string, amt: number): string {
  const p = parseColour(colour);
  if (!p) return colour;
  const f = Math.max(0, Math.min(1, amt));
  return `rgb(${Math.min(255, Math.floor(p[0] + (255 - p[0]) * f))},${Math.min(255, Math.floor(p[1] + (255 - p[1]) * f))},${Math.min(255, Math.floor(p[2] + (255 - p[2]) * f))})`;
}

// --- Static ground-layer cache geometry -------------------------------------
// Pass 1 (flat ground) is static per zone/zoom/quality: only the water
// glitter/sparkle and the lava core animate, and both stay inside their own
// tile, so they can be drawn live over a cached ground layer. The cache
// covers the viewport plus a margin on every side; walking re-renders it
// only when the camera leaves the margin (a tile step moves the camera
// ~86 CSS px at the default zoom, the margin is 192). A whole-zone cache is
// not an option: Brindle at zoom 1.8 is ~6912x3456 CSS px before DPR.
//
// The blit is snapped to whole device pixels and the margin is a whole
// number of device pixels, so the cached layer copies 1:1 with no bilinear
// resampling (no softening); the ground sits at most half a device pixel
// from where the vector pass would have put it, under everything else.

export const GROUND_CACHE_MARGIN_CSS = 192;

export interface GroundCachePlan {
  /** Margin in whole device pixels. */
  marginDev: number;
  /** Cache canvas size in device pixels. */
  cacheWDev: number;
  cacheHDev: number;
  /** True while the camera is still inside the cached margin. */
  covers: boolean;
  /** Blit destination in CSS px (device-pixel snapped), for drawImage. */
  blitX: number;
  blitY: number;
  /** Blit size in CSS px; cacheWDev / dpr, so the copy is 1:1. */
  blitW: number;
  blitH: number;
}

/**
 * Geometry for one ground-cache frame. `canvasWDev/HDev` is the visible
 * canvas backing store, `dpr` its CSS-to-device scale, and `dxCss/dyCss`
 * how far the world has shifted on screen since the cache was rendered
 * (renderCam - nowCam). Pure: unit-tested in tests/canvas-fx.ts.
 */
export function groundCachePlan(
  canvasWDev: number, canvasHDev: number, dpr: number,
  dxCss: number, dyCss: number,
): GroundCachePlan {
  const scale = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const marginDev = Math.max(1, Math.round(GROUND_CACHE_MARGIN_CSS * scale));
  const cacheWDev = Math.max(1, Math.round(canvasWDev)) + marginDev * 2;
  const cacheHDev = Math.max(1, Math.round(canvasHDev)) + marginDev * 2;
  const dxDev = Math.round(dxCss * scale);
  const dyDev = Math.round(dyCss * scale);
  return {
    marginDev,
    cacheWDev,
    cacheHDev,
    covers: Math.abs(dxDev) <= marginDev && Math.abs(dyDev) <= marginDev,
    blitX: (dxDev - marginDev) / scale,
    blitY: (dyDev - marginDev) / scale,
    blitW: cacheWDev / scale,
    blitH: cacheHDev / scale,
  };
}

export interface StaticTile { tx: number; ty: number; type: string }

/**
 * The two per-zone tile lists the frame loop used to rediscover by scanning
 * every tile (40x40 in Brindle) with a fresh "tx,ty" string key each frame:
 * animated ground (water/lava overlays) and elevated tiles (wall blocks).
 * Zone tile maps never mutate after creation, so build once per zone.
 */
export function staticTileLists(
  width: number, height: number,
  tileAt: (tx: number, ty: number) => string,
  animatedTypes: ReadonlySet<string>,
  elevatedTypes: ReadonlySet<string>,
): { animated: StaticTile[]; elevated: StaticTile[] } {
  const animated: StaticTile[] = [];
  const elevated: StaticTile[] = [];
  for (let ty = 0; ty < height; ty++) {
    for (let tx = 0; tx < width; tx++) {
      const type = tileAt(tx, ty);
      if (animatedTypes.has(type)) animated.push({ tx, ty, type });
      if (elevatedTypes.has(type)) elevated.push({ tx, ty, type });
    }
  }
  return { animated, elevated };
}
