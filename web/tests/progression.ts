// Standalone assertions for progression (XP curve, gates, pacing, death).
// Run like the playthrough:
//   npx esbuild tests/progression.ts --bundle --platform=node --format=esm \
//     --outfile=/tmp/progression.mjs && node /tmp/progression.mjs
import { SKILLS } from "../src/data/gameConfig";
import {
  ACTIVITY_XP_RATES,
  BOSS_TUNING,
  DEATH_PENALTY,
  GRIND_LOOPS,
  LEVEL_CAP,
  MILESTONE_GATES,
  XP_FOR_99,
  combatLevel,
  deathReclaimFee,
  hoursToLevel,
  levelForXp,
  progressToNext,
  totalLevel,
  xpForLevel,
  xpToNext,
} from "../src/progression";

let failures = 0;
let total = 0;
function check(name: string, ok: boolean, detail = "") {
  total++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
const approx = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps;

// --- Curve -----------------------------------------------------------------
check("level cap is 99", LEVEL_CAP === 99);
check("99 = 13,034,431 XP", xpForLevel(99) === 13_034_431 && XP_FOR_99 === 13_034_431);
check("level 1 = 0 XP, level 2 = 83 XP", xpForLevel(1) === 0 && xpForLevel(2) === 83);
check("level 10 = 1,154 XP (Hitpoints start)", xpForLevel(10) === 1154);
check("level 92 is ~half of 99", approx(xpForLevel(92) / xpForLevel(99), 0.5, 0.01), `${xpForLevel(92)} XP`);
let monotonic = true;
let convex = true;
for (let l = 2; l <= 99; l++) {
  if (xpForLevel(l) <= xpForLevel(l - 1)) monotonic = false;
  if (l > 2 && xpForLevel(l) - xpForLevel(l - 1) < xpForLevel(l - 1) - xpForLevel(l - 2)) convex = false;
}
check("curve strictly increasing", monotonic);
check("curve exponential (per-level cost never shrinks)", convex);
check("last level costs >100x the level-10 step",
  xpForLevel(99) - xpForLevel(98) > 100 * (xpForLevel(11) - xpForLevel(10)));
check("levelForXp inverts xpForLevel", [1, 5, 10, 30, 50, 70, 90, 92, 99].every((l) => levelForXp(xpForLevel(l)) === l));
check("levelForXp clamps below/above", levelForXp(0) === 1 && levelForXp(999_999_999) === 99);
check("xpToNext at 0 XP = 83", xpToNext(0) === 83);
check("xpToNext at cap = 0", xpToNext(XP_FOR_99) === 0 && xpToNext(XP_FOR_99 + 5000) === 0);
check("progressToNext bounds", progressToNext(0) === 0 && progressToNext(XP_FOR_99) === 1 &&
  progressToNext(xpForLevel(50)) === 0 && progressToNext(xpForLevel(50) + 1) > 0);

// --- Totals & combat level ---------------------------------------------------
const fresh = Object.fromEntries(SKILLS.map((s) => [s.id, { xp: s.defaultXp, level: s.defaultLevel }]));
check("21 skills", SKILLS.length === 21);
check("fresh total level = 30", totalLevel(fresh) === 30, String(totalLevel(fresh)));
const maxed = Object.fromEntries(SKILLS.map((s) => [s.id, 99]));
check("maxed total level = 2079", totalLevel(maxed) === 2079);
check("fresh combat level = 3", combatLevel(fresh) === 3);
check("maxed combat level = 126", combatLevel(maxed) === 126);
check("combat level rises with melee stats",
  combatLevel({ attack: 60, strength: 60, defence: 50, hitpoints: 60, prayer: 43 }) >= 70);
check("ranged/magic can carry combat level",
  combatLevel({ ranged: 99, defence: 1, hitpoints: 10, prayer: 1 }) >
  combatLevel({ ranged: 1, defence: 1, hitpoints: 10, prayer: 1 }));

// --- Gates -------------------------------------------------------------------
check("at least 12 milestone gates", MILESTONE_GATES.length >= 12, String(MILESTONE_GATES.length));
const gateMax = MILESTONE_GATES.map((g) => Math.max(...g.requirements.map((r) => r.level)));
check("gates sorted/escalating by max requirement",
  gateMax.every((v, i) => i === 0 || v >= gateMax[i - 1]), gateMax.join(","));
check("gates span 1 to 90+", gateMax[0] === 1 && gateMax[gateMax.length - 1] >= 90);
check("all four gate kinds present",
  (["area", "gear", "quest", "boss"] as const).every((k) => MILESTONE_GATES.some((g) => g.kind === k)));
const skillIds = new Set(SKILLS.map((s) => s.id));
check("gate requirements name real skills at sane levels",
  MILESTONE_GATES.every((g) => g.requirements.length > 0 &&
    g.requirements.every((r) => skillIds.has(r.skill) && r.level >= 1 && r.level <= 99)));
check("gate ids unique", new Set(MILESTONE_GATES.map((g) => g.id)).size === MILESTONE_GATES.length);

// --- Grind loops & rates -------------------------------------------------------
check("at least 6 grind loops", GRIND_LOOPS.length >= 6, String(GRIND_LOOPS.length));
check("loops have steps, real skills, positive rates",
  GRIND_LOOPS.every((l) => l.steps.length >= 3 && l.xpPerHourEstimate > 0 &&
    l.skills.every((s) => skillIds.has(s))));
check("no loop is a fountain (>60k XP/hr sustained)",
  GRIND_LOOPS.every((l) => l.xpPerHourEstimate <= 60_000));
check("audited rates: realistic <= theoretical, both positive",
  ACTIVITY_XP_RATES.every((r) => r.realisticXpPerHour > 0 && r.realisticXpPerHour <= r.theoreticalXpPerHour));

// --- Pacing math -----------------------------------------------------------------
check("hoursToLevel zero cases", hoursToLevel(10000, 50, 50) === 0 && hoursToLevel(0, 1, 99) === 0 && hoursToLevel(10000, 60, 50) === 0);
check("hoursToLevel exact math", approx(hoursToLevel(10000, 1, 30), xpForLevel(30) / 10000));
check("hoursToLevel additive over segments",
  approx(hoursToLevel(12345, 1, 99), hoursToLevel(12345, 1, 50) + hoursToLevel(12345, 50, 99), 1e-9));
check("99 takes >20x longer than 1->50 at same rate",
  hoursToLevel(20000, 1, 99) > 20 * hoursToLevel(20000, 1, 50));
check("first hour hook: 6k XP in a skill passes level 20", levelForXp(6000) >= 20, `level ${levelForXp(6000)}`);
check("balanced 99 is a lengthy grind (>300h at 32k/hr late rate)",
  hoursToLevel(32000, 70, 99) + hoursToLevel(14000, 30, 70) + hoursToLevel(6000, 1, 30) > 300);

// --- Death penalty -----------------------------------------------------------------
check("death keeps 3 items, no XP loss", DEATH_PENALTY.keepItems === 3 && DEATH_PENALTY.xpLossPercent === 0);
check("gravestone window set", DEATH_PENALTY.gravestone && DEATH_PENALTY.gravestoneMinutes > 0);
check("reclaim fee scales with combat level", deathReclaimFee(100, 0) > deathReclaimFee(10, 0));
check("reclaim fee scales with unprotected value", deathReclaimFee(50, 1_000_000) > deathReclaimFee(50, 0));
check("reclaim fee capped", deathReclaimFee(126, 1_000_000_000) === DEATH_PENALTY.reclaimFee.maxCoins);
check("reclaim fee exact at base", deathReclaimFee(0, 0) === DEATH_PENALTY.reclaimFee.baseCoins);

// --- Boss tuning ---------------------------------------------------------------------
check("boss tuning covers the named bosses",
  ["boss_grimjaw", "boss_malakor", "boss_embermaw", "boss_magmaw", "boss_ulm"]
    .every((id) => BOSS_TUNING.some((b) => b.bossId === id)));
check("boss recommendations escalate to endgame",
  Math.max(...BOSS_TUNING.map((b) => b.recommendedCombatLevel)) >= 110 &&
  Math.min(...BOSS_TUNING.map((b) => b.recommendedCombatLevel)) <= 40);
check("boss HP recommendations sane", BOSS_TUNING.every((b) => b.recommendedHp >= 30 && b.recommendedHp <= 99));

console.log(`\n${total - failures}/${total} checks passed`);
if (failures > 0) process.exit(1);
