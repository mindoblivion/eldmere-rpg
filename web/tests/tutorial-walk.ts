// Walk-to-Goal tutorial completion: a fresh hero finishes Starter Isle
// with one Walk press per objective step. Simulates exactly what the
// Hud button + GameCanvas arrival action do: path to the objective
// target, then act on it (talk / skill / fight) on arrival, chaining
// sub-targets within a step. Run with esbuild + node (see package.json
// test scripts for the pattern).
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, countItem, equipItem, findPath, dist,
  tutorialObjectiveEntityId, tutorialObjectiveTarget, tutorialObjectiveActTarget,
  type GameState,
} from "../src/engine";
import { gameTick } from "../src/tick";
import { talkTutorialNpc, type TutorialNpc } from "../src/quests";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

// ---- Resolver sub-targets mirror the banner.
{
  const s = createInitialState();
  const p = s.player;
  check("step 0 objective is the Guide", tutorialObjectiveEntityId(s) === "tut_guide");
  p.tutorialStep = 1;
  check("step 1 objective is the tree", tutorialObjectiveEntityId(s) === "tut_tree_1");
  p.tutorialStep = 2;
  check("step 2 objective is the fishing spot", tutorialObjectiveEntityId(s) === "tut_fish_spot");
  p.inventory[20] = { itemId: "raw_shrimp", amount: 1 };
  check("holding raw shrimp points at the range", tutorialObjectiveEntityId(s) === "tut_cooking_range");
  p.inventory[20] = { itemId: "copper_ore", amount: 1 };
  p.tutorialStep = 3;
  check("holding copper points at tin", tutorialObjectiveEntityId(s) === "tut_tin_rock");
  p.inventory[21] = { itemId: "tin_ore", amount: 1 };
  check("holding both ores points at the furnace", tutorialObjectiveEntityId(s) === "tut_furnace");
  // Depleted marked tree falls back to the other tree.
  p.tutorialStep = 1;
  const tree = s.entities.find(e => e.id === "tut_tree_1")!;
  tree.depleted = true;
  check("depleted tree acts on stand-in", tutorialObjectiveActTarget(s)?.id === "tut_tree_2");
  tree.depleted = false;
  // Rat avoidance: smithy route stays out of aggro range before step 6,
  // but the Combat Instructor beside the pit is still reachable.
  p.tutorialStep = 3;
  const rat = s.entities.find(e => e.id === "tut_rat_1")!;
  const copper = s.entities.find(e => e.id === "tut_copper_rock")!;
  const path = findPath(s, p.tileX, p.tileY, copper.tileX, copper.tileY);
  check("path to copper exists", path.length > 0, `${path.length} tiles`);
  check("path to copper avoids rat aggro",
    path.every(t => dist(t.x, t.y, rat.tileX, rat.tileY) > 3),
    path.map(t => `${t.x},${t.y}`).join(" "));
  p.tutorialStep = 5;
  const tutor = s.entities.find(e => e.id === "tut_combat")!;
  const tutorPath = findPath(s, p.tileX, p.tileY, tutor.tileX, tutor.tileY);
  check("path to Combat Instructor exists", tutorPath.length > 0, `${tutorPath.length} tiles`);
}

// ---- Fresh hero: one Walk per step, arrival acts, sub-targets chain.
const s: GameState = createInitialState();
const p = s.player;
let walks = 0;
let ticks = 0;
let ratHijacks = 0;
const stepTicks: Record<number, number> = {};

function tick() {
  gameTick(s);
  ticks++;
  if ((p.tutorialStep ?? 0) < 6 && s.combatTargetId === "tut_rat_1") ratHijacks++;
  if (p.hp < p.maxHp * 0.4) p.hp = p.maxHp; // stand-in for eating, as in playthrough
}

// One Walk-to-Goal press for the current step; chains sub-targets until
// the step advances (or the ferry leaves the island).
function walkToGoal(maxTicks = 3000) {
  walks++;
  const startStep = p.tutorialStep ?? 0;
  const startTick = ticks;
  let actedFor: string | null = null;
  for (let n = 0; n < maxTicks; n++) {
    if ((p.tutorialStep ?? 0) !== startStep || s.zoneId !== "starter_isle") break;
    const objective = tutorialObjectiveTarget(s);
    if (!objective) break;
    const acting = s.skillingTargetId === objective.id || s.combatTargetId === objective.id;
    if (acting) actedFor = objective.id;
    if (!acting && actedFor !== objective.id && s.path.length === 0) {
      // Arrival action, mirroring GameApp.handleEntityClick.
      const target = tutorialObjectiveActTarget(s) ?? objective;
      s.path = findPath(s, p.tileX, p.tileY, target.tileX, target.tileY);
      if (target.isCombatNpc) { s.combatTargetId = target.id; s.skillingTargetId = null; }
      else if (target.isResource || target.isInteractiveObject) {
        s.skillingTargetId = target.id; s.combatTargetId = null;
      } else if (target.isNpc) {
        // Walk up first, then talk (pending-dialogue behaviour).
        let guard = 0;
        while (s.path.length > 0 && guard++ < 100) tick();
        talkTutorialNpc(s, target.type as TutorialNpc);
      }
      actedFor = objective.id;
    }
    tick();
  }
  stepTicks[startStep] = ticks - startTick;
  return (p.tutorialStep ?? 0) !== startStep || s.zoneId !== "starter_isle";
}

check("fresh hero on Starter Isle step 0", s.zoneId === "starter_isle" && p.tutorialStep === 0);
for (let step = 0; step <= 7; step++) {
  if (step === 5) {
    const i = p.inventory.findIndex(x => x?.itemId === "bronze_dagger");
    if (i >= 0) equipItem(s, i);
  }
  const advanced = walkToGoal();
  check(`Walk completes step ${step}`, advanced,
    `now step ${p.tutorialStep} zone ${s.zoneId} ticks ${stepTicks[step]}`);
  if (step === 1) check("logs in bag after chop step", countItem(p, "logs") > 0);
  if (!advanced) break;
}
check("one Walk per step (8 total)", walks === 8, `${walks} walks, ${ticks} ticks`);
check("rat never hijacked a goal walk", ratHijacks === 0, `${ratHijacks} hijacks`);
check("tutorial ends on the mainland", s.zoneId === "brindle_mainland", s.zoneId);
check("hero alive", p.hp > 0, `hp ${p.hp}/${p.maxHp}`);

console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
