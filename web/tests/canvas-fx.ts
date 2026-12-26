// Canvas-FX checks: gradient lighting, soft shadows, prop grounding,
// water sparkle gating, and gradient caching (the perf contract).
// Run: npm run test:canvas-fx
import {
  atmosphereFor, shadeVariation, glowPulse, tileHash,
  drawSoftShadow, drawPropGrounding, drawGlowPool, drawEdgeShade,
  drawWaterSparkle, drawVignette, drawAtmosphere, gradientCacheSize,
  telegraphCue, drawTelegraphPattern,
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


console.log(failures === 0 ? "\nCanvas-FX checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
