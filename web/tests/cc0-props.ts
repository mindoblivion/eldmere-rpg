// CC0-pack prop wiring (Dec 13): the eight Quaternius/KayKit sprites are
// placed on free tiles, blocking props block pathfinding, ground dressing
// (flowers) does not, and no placement shares a tile with an entity
// spawn, a zone spawn, or another prop. Sprite/anchor wiring lives in
// GameCanvas PROP_DEFS (not importable here without React).
import { ZONES } from "../src/data/zones";

let pass = 0, fail = 0;
function check(name: string, cond: boolean) {
  if (cond) { pass++; } else { fail++; console.log("FAIL", name); }
}

const expected: { id: string; zone: string; tileX: number; tileY: number; blocks: boolean }[] = [
  { id: "cc0_bush_flowers", zone: "starter_isle", tileX: 4, tileY: 10, blocks: true },
  { id: "cc0_flowers", zone: "starter_isle", tileX: 15, tileY: 8, blocks: false },
  { id: "cc0_rock", zone: "starter_isle", tileX: 3, tileY: 15, blocks: true },
  { id: "cc0_wooden_fence", zone: "starter_isle", tileX: 5, tileY: 16, blocks: true },
  { id: "cc0_wooden_fence", zone: "starter_isle", tileX: 5, tileY: 17, blocks: true },
  { id: "cc0_wagon", zone: "brindle_mainland", tileX: 31, tileY: 13, blocks: true },
  { id: "cc0_bed", zone: "brindle_mainland", tileX: 25, tileY: 9, blocks: true },
  { id: "cc0_torch", zone: "brindle_mainland", tileX: 22, tileY: 26, blocks: true },
  { id: "cc0_dead_tree", zone: "brindle_mainland", tileX: 9, tileY: 10, blocks: true },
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

// Every cc0_* prop placed anywhere is one of the eight wired sprites.
const known = new Set(expected.map(e => e.id));
for (const zone of Object.values(ZONES)) {
  for (const pr of zone.props ?? []) {
    if (pr.id.startsWith("cc0_")) check(`${pr.id} is a known CC0-pack sprite`, known.has(pr.id));
  }
}

console.log(`cc0-props: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
