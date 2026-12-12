// Mesh-wave prop wiring (Dec 11): the six new iso props are placed exactly
// once each, on free tiles that block pathfinding, clear of entity spawns
// and zone spawn tiles. Sprite/anchor wiring lives in GameCanvas PROP_DEFS
// (not importable here without React); this guards the zone placements.
import { ZONES } from "../src/data/zones";

let pass = 0, fail = 0;
function check(name: string, cond: boolean) {
  if (cond) { pass++; } else { fail++; console.log("FAIL", name); }
}

const expected: Record<string, { zone: string; tileX: number; tileY: number }> = {
  lantern_shrine: { zone: "starter_isle", tileX: 12, tileY: 5 },
  oath_stone: { zone: "starter_isle", tileX: 14, tileY: 5 },
  market_stall: { zone: "brindle_mainland", tileX: 18, tileY: 26 },
  village_well: { zone: "brindle_mainland", tileX: 12, tileY: 11 },
  clue_casket: { zone: "brindle_mainland", tileX: 8, tileY: 9 },
  lantern_signpost: { zone: "brindle_mainland", tileX: 22, tileY: 27 },
};

for (const [id, want] of Object.entries(expected)) {
  const placed: { zone: string; tileX: number; tileY: number }[] = [];
  for (const zone of Object.values(ZONES)) {
    for (const pr of zone.props ?? []) {
      if (pr.id === id) placed.push({ zone: zone.id, tileX: pr.tileX, tileY: pr.tileY });
    }
  }
  check(`${id} placed exactly once`, placed.length === 1);
  if (placed.length !== 1) continue;
  check(`${id} in ${want.zone} at ${want.tileX},${want.tileY}`,
    placed[0].zone === want.zone && placed[0].tileX === want.tileX && placed[0].tileY === want.tileY);
  const zone = ZONES[want.zone];
  check(`${id} tile blocks pathfinding`, zone.blockedTiles.has(`${want.tileX},${want.tileY}`));
  check(`${id} tile clear of entity spawns`,
    !zone.entities.some(e => e.tileX === want.tileX && e.tileY === want.tileY));
  check(`${id} tile is not the zone spawn`,
    !(zone.spawnTileX === want.tileX && zone.spawnTileY === want.tileY));
  check(`${id} tile inside zone`,
    want.tileX > 0 && want.tileY > 0 && want.tileX < zone.width - 1 && want.tileY < zone.height - 1);
  // No other prop shares the tile (existing duplicate-tile props elsewhere
  // in Brindle are pre-existing and not this test's business).
  const sharing = (zone.props ?? []).filter(pr => pr.tileX === want.tileX && pr.tileY === want.tileY);
  check(`${id} tile has no second prop`, sharing.length === 1);
}

console.log(`mesh-props: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
