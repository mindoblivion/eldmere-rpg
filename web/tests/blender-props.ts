// Blender-refine (Dec 13) + blender wave2 (Dec 18) + wave3
// (Dec 19) prop wiring: the twelve original Blender sprites
// are placed on free tiles, block pathfinding, and no placement shares a
// tile with an entity spawn, a zone spawn, or another prop. Sprite/anchor
// wiring lives in GameCanvas PROP_DEFS (not importable here without React).
import { ZONES } from "../src/data/zones";

let pass = 0, fail = 0;
function check(name: string, cond: boolean) {
  if (cond) { pass++; } else { fail++; console.log("FAIL", name); }
}

const expected: { id: string; zone: string; tileX: number; tileY: number }[] = [
  { id: "blender_banner_stand", zone: "starter_isle", tileX: 10, tileY: 16 },
  { id: "blender_amphora_cluster", zone: "starter_isle", tileX: 13, tileY: 16 },
  { id: "blender_trophy_cup", zone: "brindle_mainland", tileX: 24, tileY: 11 },
  { id: "blender_banner_stand", zone: "brindle_mainland", tileX: 22, tileY: 22 },
  { id: "blender_amphora_cluster", zone: "brindle_mainland", tileX: 30, tileY: 13 },
  { id: "blender_amphora_cluster", zone: "brindle_mainland", tileX: 16, tileY: 17 },
  { id: "blender_scarecrow", zone: "brindle_mainland", tileX: 7, tileY: 35 },
  { id: "blender_crystal_cluster", zone: "starter_isle", tileX: 16, tileY: 5 },
  { id: "blender_mushroom_cluster", zone: "starter_isle", tileX: 3, tileY: 12 },
  { id: "blender_fishing_rack", zone: "starter_isle", tileX: 8, tileY: 17 },
  { id: "blender_mushroom_cluster", zone: "brindle_mainland", tileX: 13, tileY: 7 },
  { id: "blender_beehive", zone: "brindle_mainland", tileX: 9, tileY: 33 },
  { id: "blender_fishing_rack", zone: "brindle_mainland", tileX: 29, tileY: 13 },
  { id: "blender_lantern_keeper", zone: "starter_isle", tileX: 9, tileY: 16 },
  { id: "blender_rune_gate", zone: "starter_isle", tileX: 5, tileY: 4 },
  { id: "blender_alembic_still", zone: "starter_isle", tileX: 11, tileY: 8 },
  { id: "blender_rowboat", zone: "starter_isle", tileX: 10, tileY: 17 },
  { id: "blender_lantern_keeper", zone: "brindle_mainland", tileX: 26, tileY: 13 },
  { id: "blender_rune_gate", zone: "brindle_mainland", tileX: 15, tileY: 6 },
  { id: "blender_alembic_still", zone: "brindle_mainland", tileX: 15, tileY: 15 },
  { id: "blender_rowboat", zone: "brindle_mainland", tileX: 28, tileY: 14 },
];

for (const want of expected) {
  const zone = ZONES[want.zone];
  const placed = (zone.props ?? []).filter(
    pr => pr.id === want.id && pr.tileX === want.tileX && pr.tileY === want.tileY);
  check(`${want.id} at ${want.zone} ${want.tileX},${want.tileY} placed once`, placed.length === 1);
  if (placed.length !== 1) continue;
  check(`${want.id} ${want.tileX},${want.tileY} blocking`,
    zone.blockedTiles.has(`${want.tileX},${want.tileY}`));
  check(`${want.id} ${want.tileX},${want.tileY} clear of entity spawns`,
    !zone.entities.some(e => e.tileX === want.tileX && e.tileY === want.tileY));
  check(`${want.id} ${want.tileX},${want.tileY} is not the zone spawn`,
    !(zone.spawnTileX === want.tileX && zone.spawnTileY === want.tileY));
  const sharing = (zone.props ?? []).filter(pr => pr.tileX === want.tileX && pr.tileY === want.tileY);
  check(`${want.id} ${want.tileX},${want.tileY} tile has no second prop`, sharing.length === 1);
}

// Every blender_* prop placed anywhere is one of the twelve wired sprites.
const known = new Set(expected.map(e => e.id));
for (const zone of Object.values(ZONES)) {
  for (const pr of zone.props ?? []) {
    if (pr.id.startsWith("blender_")) check(`${pr.id} is a known blender sprite`, known.has(pr.id));
  }
}

console.log(`blender-props: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
