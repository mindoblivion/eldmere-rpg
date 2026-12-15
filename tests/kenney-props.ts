// Kenney CC0 prop wiring (Dec 13): the nine Kenney sprites are placed on
// free tiles, blocking props block pathfinding, ground dressing
// (candles/mushrooms) does not, and no placement shares a tile with an
// entity spawn, a zone spawn, or another prop. Sprite/anchor wiring lives
// in GameCanvas PROP_DEFS (not importable here without React).
import { ZONES } from "../src/data/zones";

let pass = 0, fail = 0;
function check(name: string, cond: boolean) {
  if (cond) { pass++; } else { fail++; console.log("FAIL", name); }
}

const expected: { id: string; zone: string; tileX: number; tileY: number; blocks: boolean }[] = [
  { id: "kenney_oak", zone: "starter_isle", tileX: 15, tileY: 5, blocks: true },
  { id: "kenney_hay_bale", zone: "starter_isle", tileX: 6, tileY: 15, blocks: true },
  { id: "kenney_crypt_small", zone: "brindle_mainland", tileX: 5, tileY: 5, blocks: true },
  { id: "kenney_gravestone_round", zone: "brindle_mainland", tileX: 4, tileY: 7, blocks: true },
  { id: "kenney_gravestone_round", zone: "brindle_mainland", tileX: 6, tileY: 6, blocks: true },
  { id: "kenney_gravestone_cross", zone: "brindle_mainland", tileX: 9, tileY: 6, blocks: true },
  { id: "kenney_coffin", zone: "brindle_mainland", tileX: 5, tileY: 9, blocks: true },
  { id: "kenney_candles", zone: "brindle_mainland", tileX: 8, tileY: 7, blocks: false },
  { id: "kenney_pine_crooked", zone: "brindle_mainland", tileX: 4, tileY: 4, blocks: true },
  { id: "kenney_mushrooms", zone: "brindle_mainland", tileX: 12, tileY: 7, blocks: false },
  { id: "kenney_oak", zone: "brindle_mainland", tileX: 17, tileY: 7, blocks: true },
  { id: "kenney_hay_bale", zone: "brindle_mainland", tileX: 5, tileY: 31, blocks: true },
];

for (const want of expected) {
  const zone = ZONES[want.zone];
  const placed = (zone.props ?? []).filter(
    pr => pr.id === want.id && pr.tileX === want.tileX && pr.tileY === want.tileY);
  check(`${want.id} at ${want.zone} ${want.tileX},${want.tileY} placed once`, placed.length === 1);
  if (placed.length !== 1) continue;
  check(`${want.id} ${want.tileX},${want.tileY} blocking=${want.blocks}`,
    zone.blockedTiles.has(`${want.tileX},${want.tileY}`) === want.blocks);
  check(`${want.id} ${want.tileX},${want.tileY} clear of entity spawns`,
    !zone.entities.some(e => e.tileX === want.tileX && e.tileY === want.tileY));
  check(`${want.id} ${want.tileX},${want.tileY} is not the zone spawn`,
    !(zone.spawnTileX === want.tileX && zone.spawnTileY === want.tileY));
  const sharing = (zone.props ?? []).filter(pr => pr.tileX === want.tileX && pr.tileY === want.tileY);
  check(`${want.id} ${want.tileX},${want.tileY} tile has no second prop`, sharing.length === 1);
}

// Every kenney_* prop placed anywhere is one of the nine wired sprites.
const known = new Set(expected.map(e => e.id));
for (const zone of Object.values(ZONES)) {
  for (const pr of zone.props ?? []) {
    if (pr.id.startsWith("kenney_")) check(`${pr.id} is a known Kenney sprite`, known.has(pr.id));
  }
}

console.log(`kenney-props: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
