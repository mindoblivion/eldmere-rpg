// First-minute probe: the very first fight, measured with no food and no
// healing. It answers two questions for a new hero:
//   1. How long does the first Giant rat take with the forged bronze dagger?
//   2. Can the practice dummy hurt the hero, and can the hero kill it?
// One game tick is 600 ms. Run with `npm run test:first-minute`.
import "./seed";
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import { createInitialState, equipItem, type GameState } from "../src/engine";
import { gameTick } from "../src/tick";
import { COMBAT_NPCS } from "../src/data/gameConfig";

const TICK_SECONDS = 0.6;

function fresh(): GameState {
  const s = createInitialState();
  s.player.inventory[20] = { itemId: "bronze_dagger", amount: 1 };
  equipItem(s, 20);
  return s;
}

function standNextTo(s: GameState, id: string) {
  const e = s.entities.find(x => x.id === id);
  if (!e) throw new Error(`entity ${id} missing in ${s.zoneId}`);
  s.player.tileX = e.tileX;
  s.player.tileY = e.tileY + 1;
  s.path = [];
  s.skillingTargetId = null;
  s.combatTargetId = id;
}

// Fight until the target dies. No food, no healing.
function fightToDeath(id: string, max = 400) {
  const s = fresh();
  standNextTo(s, id);
  const target = s.entities.find(e => e.id === id)!;
  const startHp = s.player.hp;
  let lowestHp = startHp;
  let ticks = 0;
  while (!target.isDead && ticks < max) {
    s.combatTargetId = id;
    gameTick(s);
    lowestHp = Math.min(lowestHp, s.player.hp);
    ticks++;
    if (s.player.hp <= 0) break;
  }
  return {
    dead: target.isDead,
    seconds: +(ticks * TICK_SECONDS).toFixed(1),
    startHp,
    lowestHp,
    hpLeft: s.player.hp,
    targetHpLeft: target.currentHp,
  };
}

// One fight is too noisy to judge: hit rolls swing the result by 30 seconds.
// Run a set of fights and judge the average, the way a player meets it.
const FIGHTS = 9;
const runs = Array.from({ length: FIGHTS }, () => fightToDeath("tut_rat_1"));
const rat = runs[0];
const times = runs.map(r => r.seconds).sort((a, b) => a - b);
const mean = times.reduce((a, b) => a + b, 0) / times.length;
const median = times[Math.floor(times.length / 2)];
const anyDeath = runs.some(r => r.lowestHp <= 0);
console.log("First fight — new hero, bronze dagger, no food");
console.log(`  fights run:            ${FIGHTS}`);
console.log(`  time to kill:          mean ${mean.toFixed(1)} s, median ${median} s, min ${times[0]} s, max ${times[times.length - 1]} s`);
console.log(`  hero hp:               ${rat.startHp} start, ${Math.min(...runs.map(r => r.lowestHp))} lowest, ${rat.hpLeft} left`);

// The practice dummy must be safe: it deals no damage and survives the whole
// test, so a player can learn the fight buttons without a risk.
const dummyCfg = COMBAT_NPCS.practice_dummy;
let dummyResult: { found: boolean; seconds: number; dealt: number; dummyLeft: number } = {
  found: false, seconds: 0, dealt: 0, dummyLeft: 0,
};
if (dummyCfg) {
  const s = fresh();
  const dummy = s.entities.find(e => e.type === "practice_dummy" || e.id === "tut_practice_dummy");
  if (dummy) {
    standNextTo(s, dummy.id);
    const startHp = s.player.hp;
    let ticks = 0;
    while (!dummy.isDead && ticks < 200) {
      s.combatTargetId = dummy.id;
      gameTick(s);
      ticks++;
    }
    dummyResult = {
      found: true,
      seconds: +(ticks * TICK_SECONDS).toFixed(1),
      dealt: startHp - s.player.hp,
      dummyLeft: dummy.currentHp,
    };
    console.log("");
    console.log("Practice dummy — same hero, 2 minutes of hits");
    console.log(`  hero hp lost:          ${dummyResult.dealt}`);
    console.log(`  dummy hp left:         ${dummyResult.dummyLeft} of ${dummy.maxHp}`);
  }
}

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}
console.log("");
check("the first rat dies every time", runs.every(r => r.dead), `${runs.filter(r => r.dead).length}/${FIGHTS}`);
// The median is the fair number here: one unlucky chase can add 20 s, and a
// single lucky hit can take 15 s off, so the mean alone swings a lot.
// The bar is "quick enough", not a target: dice swings move the median by a
// few seconds between runs, and a 25 to 45 second first fight reads the same.
check("the first fight takes 25 to 45 seconds (median)", median >= 25 && median <= 45, `median ${median.toFixed(1)} s`);
check("the first fight stays under a minute on average", mean <= 60, `mean ${mean.toFixed(1)} s`);
check("the first fight cannot kill the hero", !anyDeath,
  `lowest ${Math.min(...runs.map(r => r.lowestHp))} hp of ${rat.startHp}`);
check("the first fight leaves the hero above 40% hp", runs.every(r => r.lowestHp >= r.startHp * 0.4),
  `lowest ${Math.min(...runs.map(r => r.lowestHp))}/${rat.startHp}`);
check("the practice dummy exists on Starter Isle", dummyResult.found);
check("the practice dummy never hurts the hero", dummyResult.found && dummyResult.dealt === 0,
  `${dummyResult.dealt} damage`);
check("the practice dummy survives two minutes of hits", dummyResult.found && dummyResult.dummyLeft > 0,
  `${dummyResult.dummyLeft} hp left`);

console.log(failures === 0 ? "\nFirst-minute probe passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
