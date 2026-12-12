// Loot-beam checks: the rarity -> beam resolver and the canvas draw contract.
// Run: esbuild tests/loot-beam.ts --bundle --platform=node --format=esm
//        --outfile=dist-test/loot-beam.mjs && node dist-test/loot-beam.mjs
// (or `npm run test:loot-beam` once the script lands in package.json).
import { LOOT_BEAMS, lootBeamFor, beamRgba, drawLootBeam } from "../src/lootBeam";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

// Resolver: highest signal wins, never undersells the drop.
check("common tier = no beam", lootBeamFor({ tier: "COMMON" }).heightTiles === 0);
check("no signals = common, no guessed rarity", lootBeamFor({}).tier === "COMMON");
check("unknown rarity ignored", lootBeamFor({ tier: "RARE", rarity: "SHINY" }).tier === "RARE");
check("affix rarity outranks item tier",
  lootBeamFor({ tier: "COMMON", affixRarity: "LEGENDARY" }).tier === "LEGENDARY");
check("ground rarity outranks item tier",
  lootBeamFor({ tier: "UNCOMMON", rarity: "EPIC" }).tier === "EPIC");
check("case-insensitive", lootBeamFor({ tier: "mythic" }).tier === "MYTHIC");
check("null signals tolerated", lootBeamFor({ tier: null, rarity: undefined }).tier === "COMMON");

// Spec table: monotone in every dimension, colours match LootUI RARITY_COLOR.
const order = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"] as const;
let monotone = true;
for (let i = 1; i < order.length; i++) {
  const a = LOOT_BEAMS[order[i - 1]], b = LOOT_BEAMS[order[i]];
  if (!(b.heightTiles > a.heightTiles && b.widthFrac > a.widthFrac && b.particles > a.particles)) monotone = false;
}
check("beam spec strictly increases with rarity", monotone);
check("mythic colour matches LootUI", LOOT_BEAMS.MYTHIC.color === "#FF5252");
check("beamRgba converts + clamps", beamRgba("#FF5252", 2) === "rgba(255, 82, 82, 1)");

// Draw contract against a recording stub ctx.
function stubCtx() {
  const calls: string[] = [];
  const grad = { addColorStop: () => calls.push("stop") };
  const ctx: any = {
    save: () => calls.push("save"), restore: () => calls.push("restore"),
    beginPath: () => {}, closePath: () => {}, moveTo: () => {}, lineTo: () => {},
    ellipse: () => calls.push("ellipse"), arc: () => calls.push("arc"),
    fill: () => calls.push("fill"), stroke: () => calls.push("stroke"),
    createRadialGradient: () => grad, createLinearGradient: () => grad,
    fillStyle: "", strokeStyle: "", lineWidth: 1, globalAlpha: 1,
    globalCompositeOperation: "source-over",
  };
  return { ctx, calls };
}
const opts = { tileW: 64, tileH: 32, zoom: 1.8, nowMs: 1000, tileX: 5, tileY: 7 };

let s = stubCtx();
check("common draws nothing", drawLootBeam(s.ctx, LOOT_BEAMS.COMMON, 100, 100, opts) === false && s.calls.length === 0);

s = stubCtx();
check("rare draws pool + body, no motes when reduced-motion",
  drawLootBeam(s.ctx, LOOT_BEAMS.RARE, 100, 100, { ...opts, reducedMotion: true }) === true &&
  s.calls.includes("ellipse") && !s.calls.includes("arc"));

s = stubCtx();
const drawn = drawLootBeam(s.ctx, LOOT_BEAMS.MYTHIC, 100, 100, { ...opts, reducedMotion: false });
check("mythic draws all 36 motes", drawn && s.calls.filter(c => c === "arc").length === 36,
  `${s.calls.filter(c => c === "arc").length} arcs`);
check("ctx state balanced (save/restore, alpha reset)",
  s.calls[0] === "save" && s.calls[s.calls.length - 1] === "restore" && s.ctx.globalAlpha === 1);
check("mythic glow pass: halo + pool + ring + body + core + flare fills, ring stroked",
  s.calls.filter(c => c === "fill").length === 5 + 36 && s.calls.includes("stroke"),
  `${s.calls.filter(c => c === "fill").length} fills`);
check("composite mode restored after halo", s.ctx.globalCompositeOperation === "source-over");

s = stubCtx();
drawLootBeam(s.ctx, LOOT_BEAMS.RARE, 100, 100, { ...opts, reducedMotion: true });
check("rare reduced-motion still gets static ring, no flare arcs",
  s.calls.includes("stroke") && !s.calls.includes("arc"));

console.log(failures === 0 ? "\nLoot-beam checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
