// Canvas-FX checks: gradient lighting, soft shadows, prop grounding,
// water sparkle gating, and gradient caching (the perf contract).
// Run: npm run test:canvas-fx
import {
  atmosphereFor, shadeVariation, glowPulse, tileHash,
  drawSoftShadow, drawPropGrounding, drawGlowPool, drawEdgeShade,
  drawWaterSparkle, drawVignette, drawAtmosphere, gradientCacheSize,
  telegraphCue, drawTelegraphPattern,
  darkenColour, lightenColour, parseColour, groundCachePlan, staticTileLists,
  GROUND_CACHE_MARGIN_CSS,
  lanternFlicker, drawLanternLight, drawRevealSparkle,
  lanternRevealProgress, LANTERN_REVEAL_MS,
} from "../src/canvasFx";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

// Atmosphere: same phase boundaries/labels as the old flat overlay.
check("tick 60 outdoor = day sun gradient", atmosphereFor(60, true).phase === "day" && atmosphereFor(60, true).stops.length === 3);
check("tick 60 indoor = no daytime wash", atmosphereFor(60, false).stops.length === 0);
check("tick 135 = dusk", atmosphereFor(135, true).phase === "dusk" && atmosphereFor(135, true).label.includes("Dusk"));
check("tick 200 = night, nightFactor 1", atmosphereFor(200, true).phase === "night" && atmosphereFor(200, true).nightFactor === 1);
check("tick 255 = dawn", atmosphereFor(255, false).phase === "dawn");
check("tick wraps (360 = 60)", atmosphereFor(360, true).phase === atmosphereFor(60, true).phase);
check("noon sun stronger than morning", (() => {
  const a = (s: string) => Number(s.match(/([\d.]+)\)$/)?.[1] ?? 0);
  return a(atmosphereFor(60, true).stops[0][1]) > a(atmosphereFor(5, true).stops[0][1]);
})());
check("night centre alpha stays readable (<=0.38)", (() => {
  const mid = atmosphereFor(200, true).stops[1][1];
  return Number(mid.match(/([\d.]+)\)$/)?.[1]) <= 0.38;
})());

// Shade variation: bounded, deterministic, not the old 3-step stripes.
let shadeOk = true; const seen = new Set<string>();
for (let x = 0; x < 40; x++) for (let y = 0; y < 40; y++) {
  const v = shadeVariation(x, y);
  if (v < -0.036 || v > 0.046 || v !== shadeVariation(x, y)) shadeOk = false;
  seen.add(v.toFixed(4));
}
check("shadeVariation bounded + deterministic", shadeOk);
check("shadeVariation is not 3-step striped", seen.size > 100, `${seen.size} distinct values / 1600 tiles`);
check("tileHash in [0,1)", tileHash(3, 7, 1) >= 0 && tileHash(3, 7, 1) < 1);

// Glow pulse: bounded flicker, frozen under reduced motion.
let pulseOk = true;
for (let t = 0; t < 10000; t += 137) {
  const p = glowPulse(t, 2.5);
  if (p < 0.81 || p > 1.001) pulseOk = false;
}
check("glowPulse within [0.81, 1.0]", pulseOk);
check("glowPulse frozen when reduced", glowPulse(0, 1, true) === glowPulse(99999, 1, true));

// Draw contract against a recording stub ctx.
function stubCtx() {
  const calls: string[] = [];
  let gradients = 0;
  const grad = { addColorStop: () => calls.push("stop") };
  const ctx: any = {
    save: () => calls.push("save"), restore: () => calls.push("restore"),
    beginPath: () => {}, closePath: () => {}, moveTo: () => {}, lineTo: () => {},
    ellipse: () => calls.push("ellipse"), arc: () => calls.push("arc"),
    fill: () => calls.push("fill"), stroke: () => calls.push("stroke"),
    fillRect: () => calls.push("fillRect"),
    createRadialGradient: () => { gradients++; return grad; },
    createLinearGradient: () => { gradients++; return grad; },
    fillStyle: "", strokeStyle: "", lineWidth: 1, globalAlpha: 1,
    globalCompositeOperation: "source-over",
  };
  return { ctx, calls, gradients: () => gradients };
}
const fills = (c: string[]) => c.filter(x => x === "fill").length;

let s = stubCtx();
drawSoftShadow(s.ctx, 100, 100, 30, 15);
check("soft shadow = 3 feathered fills", fills(s.calls) === 3);

s = stubCtx();
drawPropGrounding(s.ctx, 100, 100, 80, 40, 1.8);
check("prop grounding = shadow + contact (4 fills)", fills(s.calls) === 4);

s = stubCtx();
drawGlowPool(s.ctx, 100, 100, 90, 0.95);
check("glow pool additive + state restored",
  s.calls.includes("save") && s.calls[s.calls.length - 1] === "restore" && fills(s.calls) === 1);

s = stubCtx();
check("edge shade draws only shaded edges",
  drawEdgeShade(s.ctx, 100, 100, 96, 48, true, false) === 1 && fills(s.calls) === 1 &&
  drawEdgeShade(s.ctx, 100, 100, 96, 48, false, false) === 0);

s = stubCtx();
check("water sparkle skipped on low quality",
  drawWaterSparkle(s.ctx, 0, 0, 96, 48, 1, 1, 1000, 1.8, "low") === false && s.calls.length === 0);
let sparkled = 0;
for (let x = 0; x < 30; x++) for (let y = 0; y < 30; y++) {
  const st = stubCtx();
  if (drawWaterSparkle(st.ctx, 0, 0, 96, 48, x, y, 1000, 1.8, "high")) sparkled++;
}
check("water sparkle hash-gated to a minority of tiles", sparkled > 100 && sparkled < 500, `${sparkled}/900 tiles`);

// Gradient caching: same size+phase reuses, no per-frame allocation.
s = stubCtx();
drawVignette(s.ctx, 800, 600, 0);
const afterFirst = gradientCacheSize();
drawVignette(s.ctx, 800, 600, 0);
drawVignette(s.ctx, 800, 600, 0);
check("vignette gradient cached across frames", gradientCacheSize() === afterFirst && s.gradients() === 1);
drawAtmosphere(s.ctx, 800, 600, atmosphereFor(200, true));
const afterNight = gradientCacheSize();
drawAtmosphere(s.ctx, 800, 600, atmosphereFor(210, true)); // same night stops
check("night atmosphere gradient cached", gradientCacheSize() === afterNight);
s = stubCtx();
drawAtmosphere(s.ctx, 800, 600, atmosphereFor(60, false)); // indoor day: nothing
check("indoor day paints no atmosphere", s.calls.length === 0);

// Telegraph cues: pattern + countdown, not colour alone; real wind-up rate.
{
  const slam = telegraphCue("Toll Slam", 3, 3);
  const fire = telegraphCue("Dragonfire Torrent", 3, 3);
  const voidCue = telegraphCue("Chaos Vortex", 2, 2);
  const bolt = telegraphCue("Lightning Surge", 2, 2);
  check("telegraph families have distinct patterns",
    new Set([slam.pattern, fire.pattern, voidCue.pattern, bolt.pattern]).size === 4,
    [slam.pattern, fire.pattern, voidCue.pattern, bolt.pattern].join(","));
  check("water, toxic web and bone spikes read as their own families",
    telegraphCue("Water Surge", 2, 2).icon === "💧"
    && telegraphCue("Toxic Web", 2, 2).icon === "🕸️"
    && telegraphCue("Toxic Web", 2, 2).stroke !== slam.stroke
    && telegraphCue("Bone Spikes", 3, 3).icon === "💀"
    && telegraphCue("Dawnlight Lightning", 2, 2).icon === "⚡");
  check("countdown shows ticks left, urgent on last tick",
    slam.countdown === "3" && !slam.urgent
    && telegraphCue("Toll Slam", 1, 3).urgent
    && telegraphCue("Toll Slam", 0, 3).countdown === "!");
  check("fresh 2- and 3-tick wind-ups start equally unfilled, then fill",
    telegraphCue("Chaos Vortex", 2, 2).progress === telegraphCue("Toll Slam", 3, 3).progress
    && telegraphCue("Chaos Vortex", 1, 2).progress > telegraphCue("Chaos Vortex", 2, 2).progress
    && telegraphCue("Toll Slam", 0, 3).progress === 1,
    `spawn ${telegraphCue("Chaos Vortex", 2, 2).progress}`);
  check("telegraph progress bounded",
    [0, 1, 2, 3, 9].every(t => { const pr = telegraphCue("Ground Slam", t, 3).progress; return pr >= 0.18 && pr <= 1; }));
  // Pattern drawing against a recording stub (clip + strokes, state restored).
  const calls: string[] = [];
  const ctx: any = {
    save: () => calls.push("save"), restore: () => calls.push("restore"),
    beginPath: () => {}, closePath: () => {}, moveTo: () => {}, lineTo: () => {},
    clip: () => calls.push("clip"), arc: () => calls.push("arc"),
    fill: () => calls.push("fill"), stroke: () => calls.push("stroke"),
    strokeStyle: "", fillStyle: "", lineWidth: 1, globalAlpha: 1,
  };
  const drawn = drawTelegraphPattern(ctx, 50, 25, 96, 48, "hatch", "#FF1744", 1);
  check("hatch pattern clips to diamond and strokes",
    drawn > 3 && calls.includes("clip") && calls[0] === "save" && calls[calls.length - 1] === "restore",
    `${drawn} strokes`);
  check("every pattern draws something",
    (["hatch", "chevrons", "dots", "zigzag"] as const).every(pt =>
      drawTelegraphPattern(ctx, 50, 25, 96, 48, pt, "#FFF", 1) > 0));
}



// Colour shading: 3-digit hex and rgb() inputs must not become NaN. The old
// hex-only parser made tilePalette's water/elevated shades "rgb(NaN,NaN,NaN)"
// (invalid fillStyle, silently ignored) and did the same to every 3-digit
// TILE_COLORS entry ("#aaa", "#555", "#ddd", "#eef").
{
  check("parseColour #rrggbb", JSON.stringify(parseColour("#3a5a2a")) === "[58,90,42]");
  check("parseColour #rgb expands", JSON.stringify(parseColour("#aaa")) === "[170,170,170]");
  check("parseColour rgb()", JSON.stringify(parseColour("rgb(58,90,42)")) === "[58,90,42]");
  check("parseColour rejects junk", parseColour("banana") === null);
  const shaded = lightenColour("#3a5a2a", 0.04);
  check("darken of a shaded rgb() is a real colour",
    /^rgb\(\d+,\d+,\d+\)$/.test(darkenColour(shaded, 0.15)), darkenColour(shaded, 0.15));
  check("darken #aaa is grey, not NaN", darkenColour("#aaa", 0.5) === "rgb(85,85,85)", darkenColour("#aaa", 0.5));
  check("lighten #555 is a real colour",
    /^rgb\(\d+,\d+,\d+\)$/.test(lightenColour("#555", 0.04)), lightenColour("#555", 0.04));
  check("darken 0 / lighten 0 are identity-ish",
    darkenColour("#3a5a2a", 0) === "rgb(58,90,42)" && lightenColour("#3a5a2a", 0) === "rgb(58,90,42)");
}

// Ground cache geometry: margin covers a few tile steps, blit is a 1:1
// device-pixel copy, and leaving the margin reports not-covered.
{
  const plan = groundCachePlan(1720, 800, 2, 0, 0);
  check("cache margin is whole device px", plan.marginDev === GROUND_CACHE_MARGIN_CSS * 2);
  check("cache size = canvas + 2 margins",
    plan.cacheWDev === 1720 + plan.marginDev * 2 && plan.cacheHDev === 800 + plan.marginDev * 2);
  check("blit size maps 1:1 to device px",
    plan.blitW * 2 === plan.cacheWDev && plan.blitH * 2 === plan.cacheHDev);
  check("fresh cache covers and blits at -margin",
    plan.covers && plan.blitX === -GROUND_CACHE_MARGIN_CSS && plan.blitY === -GROUND_CACHE_MARGIN_CSS);
  // One tile step at zoom 1.8 shifts the world 86.4 x 43.2 CSS px; two
  // steps still covered, three diagonal steps leave the 192px margin.
  check("two tile steps still covered", groundCachePlan(1720, 800, 2, -172.8, -86.4).covers);
  check("three tile steps leave the margin", !groundCachePlan(1720, 800, 2, -259.2, -129.6).covers);
  // Fractional camera (86.4) snaps to whole device pixels: blit offset in
  // device px is an integer, so no bilinear resampling of the cached layer.
  const frac = groundCachePlan(516, 240, 0.6, 86.4, 43.2);
  check("blit offset snaps to device px",
    Number.isInteger(Math.round(frac.blitX * 0.6)) && Math.abs(frac.blitX * 0.6 - Math.round(frac.blitX * 0.6)) < 1e-9,
    `blitX ${frac.blitX}`);
  check("bad dpr falls back to 1", groundCachePlan(860, 400, 0, 0, 0).marginDev === GROUND_CACHE_MARGIN_CSS);
}

// Static tile lists: animated/elevated split, scan order preserved.
{
  const map = new Map([["1,0", "WATER"], ["2,0", "WALL_STONE"], ["0,1", "LAVA"], ["3,1", "FENCE"]]);
  const lists = staticTileLists(4, 2, (tx, ty) => map.get(`${tx},${ty}`) ?? "GRASS",
    new Set(["WATER", "OCEAN_WATER", "LAVA"]), new Set(["WALL_STONE", "WALL_WOOD", "FENCE"]));
  check("animated list = water + lava in scan order",
    JSON.stringify(lists.animated.map(t => t.type)) === '["WATER","LAVA"]');
  check("elevated list = wall + fence in scan order",
    JSON.stringify(lists.elevated.map(t => t.type)) === '["WALL_STONE","FENCE"]');
}


// Lantern light: bounded flame flicker, frozen under reduced motion,
// one additive fill per lantern, reveal sparkle gated by progress/quality.
{
  let flickOk = true; const seenF = new Set<string>();
  for (let t = 0; t < 20000; t += 61) {
    const f = lanternFlicker(t, 3.7);
    if (f < 0.78 || f > 1) flickOk = false;
    seenF.add(f.toFixed(3));
  }
  check("lanternFlicker within [0.78, 1] and actually varies", flickOk && seenF.size > 20,
    `${seenF.size} distinct values`);
  check("lanternFlicker frozen when reduced",
    lanternFlicker(0, 1, true) === lanternFlicker(99999, 1, true));
  check("two lantern seeds do not flicker in sync",
    [0, 500, 1000, 1500].some(t => lanternFlicker(t, 1) !== lanternFlicker(t, 9)));
  // No strobing: adjacent 16ms frames never jump more than 0.05.
  let maxJump = 0;
  for (let t = 0; t < 10000; t += 16) {
    maxJump = Math.max(maxJump, Math.abs(lanternFlicker(t + 16, 2) - lanternFlicker(t, 2)));
  }
  check("lanternFlicker never strobes (frame jump <= 0.05)", maxJump <= 0.05, maxJump.toFixed(3));

  let ls = stubCtx();
  const used = drawLanternLight(ls.ctx, 100, 100, 120, 1000, 3.7);
  check("lantern light = 1 additive fill, state restored, returns flicker",
    fills(ls.calls) === 1 && ls.calls.includes("save") &&
    ls.calls[ls.calls.length - 1] === "restore" && used === lanternFlicker(1000, 3.7));
  ls = stubCtx();
  check("lantern light still drawn frozen under reduced motion",
    drawLanternLight(ls.ctx, 0, 0, 80, 5000, 1, true) === lanternFlicker(0, 1, true) &&
    fills(ls.calls) === 1);

  check("reveal progress clamps 0..1 over LANTERN_REVEAL_MS",
    lanternRevealProgress(1000, 1000) === 0 &&
    lanternRevealProgress(1000, 1000 + LANTERN_REVEAL_MS / 2) === 0.5 &&
    lanternRevealProgress(1000, 99999) === 1 &&
    lanternRevealProgress(Number.NaN, 0) === 1);
  let rs = stubCtx();
  check("reveal sparkle: 12 sparkles + ring mid-reveal",
    drawRevealSparkle(rs.ctx, 100, 100, 120, 0.5, 4, "high") === 12 &&
    fills(rs.calls) === 12 && rs.calls.includes("stroke") &&
    rs.calls[rs.calls.length - 1] === "restore");
  rs = stubCtx();
  check("reveal sparkle: low quality keeps ring, 4 sparkles",
    drawRevealSparkle(rs.ctx, 100, 100, 120, 0.5, 4, "low") === 4 && fills(rs.calls) === 4);
  rs = stubCtx();
  check("reveal sparkle draws nothing before/after the reveal",
    drawRevealSparkle(rs.ctx, 0, 0, 80, 0, 4, "high") === 0 &&
    drawRevealSparkle(rs.ctx, 0, 0, 80, 1, 4, "high") === 0 && rs.calls.length === 0);
  // Reduced motion: same geometry at any progress (nothing moves).
  const geo = (prog: number) => {
    const pts: number[] = [];
    const ctx: any = {
      save: () => {}, restore: () => {}, beginPath: () => {}, closePath: () => {},
      moveTo: (x: number, y: number) => pts.push(x, y),
      lineTo: (x: number, y: number) => pts.push(x, y),
      ellipse: (x: number, y: number, rx: number, ry: number) => pts.push(x, y, rx, ry),
      fill: () => {}, stroke: () => {},
      fillStyle: "", strokeStyle: "", lineWidth: 1, globalCompositeOperation: "",
    };
    drawRevealSparkle(ctx, 100, 100, 120, prog, 4, "high", true);
    return pts.map(n => n.toFixed(3)).join(",");
  };
  check("reveal sparkle geometry frozen under reduced motion", geo(0.1) === geo(0.9));
  check("reveal sparkle geometry moves without reduced motion", (() => {
    const pts = (prog: number) => {
      const out: number[] = [];
      const ctx: any = {
        save: () => {}, restore: () => {}, beginPath: () => {}, closePath: () => {},
        moveTo: (x: number, y: number) => out.push(x, y),
        lineTo: (x: number, y: number) => out.push(x, y),
        ellipse: (x: number, y: number, rx: number) => out.push(rx),
        fill: () => {}, stroke: () => {},
        fillStyle: "", strokeStyle: "", lineWidth: 1, globalCompositeOperation: "",
      };
      drawRevealSparkle(ctx, 100, 100, 120, prog, 4, "high");
      return out.map(n => n.toFixed(2)).join(",");
    };
    return pts(0.2) !== pts(0.8);
  })());
}

console.log(failures === 0 ? "\nCanvas-FX checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
