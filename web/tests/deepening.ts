// Standalone tests for deepening.ts (Lane A). No imports from the game.
// Run:  node deepening.test.ts          (Node >= 22.6, type stripping)
//   or: bun deepening.test.ts
// When copied into the game as web/tests/deepening.ts, change the import
// to "../src/deepening" and run it like tests/kindled.ts (esbuild+node).
import {
  MAX_DEPTH, EXPEDITIONS, AFFIXES, BOSS_REMNANTS, MAX_ATTUNED_REMNANTS,
  affixCountForDepth, affixesFor, depthScaling, scaleExpeditionStats,
  parTicksFor, gradeClear, scaledExpeditionReward,
  defaultDeepening, sanitizeDeepening,
  beginExpeditionRun, recordExpeditionDeath, bankRunTicks,
  finishExpeditionRun, abandonExpeditionRun,
  remnantsForBoss, onBossDefeated, chooseRemnant,
  attuneRemnant, unattuneRemnant, remnantBonuses,
  DEEPENING_RULES_TEXT, expeditionKeyLines, remnantChoiceLines,
  gradeLine, deepeningSummaryLines,
} from "../src/deepening";

let f = 0;
const check = (n: string, ok: boolean, d = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " (" + d + ")" : ""}`);
  if (!ok) f++;
};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

// --- roster / constants -----------------------------------------------------
check("3 expeditions, zone ids match", EXPEDITIONS.length === 3
  && EXPEDITIONS.every((e) => e.id === e.zoneId));
check("8 affixes, unique ids, printed lines",
  AFFIXES.length === 8 && new Set(AFFIXES.map((a) => a.id)).size === 8
  && AFFIXES.every((a) => a.printed.length > 10));
check("26 remnants = 13 bosses x 2, unique ids",
  BOSS_REMNANTS.length === 26
  && new Set(BOSS_REMNANTS.map((r) => r.id)).size === 26
  && new Set(BOSS_REMNANTS.map((r) => r.bossId)).size === 13
  && [...new Set(BOSS_REMNANTS.map((r) => r.bossId))]
    .every((b) => remnantsForBoss(b).length === 2));
check("every remnant prints its exact number",
  BOSS_REMNANTS.every((r) => /\d/.test(r.printed) && r.printed.includes("attuned")));

// --- depth scaling ----------------------------------------------------------
check("depth 1 is identity", (() => {
  const s = depthScaling(1);
  return s.hpMult === 1 && s.maxHitMult === 1 && s.defAdd === 0
    && s.levelAdd === 0 && s.rewardMult === 1;
})());
check("depth 10 scaling exact", (() => {
  const s = depthScaling(10);
  return near(s.hpMult, 3.7) && near(s.maxHitMult, 1.63) && s.defAdd === 18
    && s.levelAdd === 45 && near(s.rewardMult, 3.25);
})());
check("depth clamps", depthScaling(0).depth === 1 && depthScaling(99).depth === MAX_DEPTH
  && depthScaling(NaN).depth === 1);

const ulm = { hp: 800, maxHit: 55, combatLevel: 1043, attackSpeed: 4, defBonus: 100, rangedDefBonus: 90, magicDefBonus: 80, aggroRange: 3 };
check("scale depth1 no affixes = base", (() => {
  const s = scaleExpeditionStats(ulm, 1, []);
  return s.hp === 800 && s.maxHit === 55 && s.combatLevel === 1043
    && s.attackSpeed === 4 && s.defBonus === 100 && s.poiseMult === 1;
})());
check("scale depth10 ulm", (() => {
  const s = scaleExpeditionStats(ulm, 10, []);
  return s.hp === 2960 && s.maxHit === 90 && s.defBonus === 118
    && s.rangedDefBonus === 108 && s.magicDefBonus === 98 && s.combatLevel === 1088;
})(), JSON.stringify(scaleExpeditionStats(ulm, 10, [])));
check("affix stat effects compose", (() => {
  const aff = AFFIXES.filter((a) => ["ironhide", "heavy_hands", "warded", "swift", "unbowed", "keen"].includes(a.id));
  const s = scaleExpeditionStats(ulm, 1, aff);
  return s.hp === 920 && s.maxHit === 61 && s.defBonus === 110
    && s.attackSpeed === 3 && s.poiseMult === 1.5 && s.aggroRange === 5;
})());
check("swift floors at 3 ticks, 0 maxHit stays 0", (() => {
  const swift = AFFIXES.filter((a) => a.id === "swift");
  const s = scaleExpeditionStats({ ...ulm, attackSpeed: 3, maxHit: 0 }, 5, swift);
  return s.attackSpeed === 3 && s.maxHit === 0;
})());

// --- affixes ----------------------------------------------------------------
check("affix counts by depth",
  [1, 2, 3, 4, 6, 7, 9, 10].map(affixCountForDepth).join(",") === "0,1,1,2,2,3,3,4");
check("affixes deterministic, no repeats, vary by expedition", (() => {
  for (const e of EXPEDITIONS) {
    for (let d = 1; d <= MAX_DEPTH; d++) {
      const a = affixesFor(e.id, d).map((x) => x.id);
      const b = affixesFor(e.id, d).map((x) => x.id);
      if (a.join() !== b.join() || new Set(a).size !== a.length) return false;
      if (a.length !== affixCountForDepth(d)) return false;
    }
  }
  return affixesFor("chambers_of_the_deep", 10).map((a) => a.id).join()
    !== affixesFor("theatre_of_thorns", 10).map((a) => a.id).join();
})());

// --- grading ----------------------------------------------------------------
check("par scales with hp mult", parTicksFor("chambers_of_the_deep", 1) === 900
  && parTicksFor("chambers_of_the_deep", 10) === 3330
  && parTicksFor("sunken_crypts", 1) === 240);
check("flawless at par = S/100", (() => {
  const g = gradeClear({ expeditionId: "theatre_of_thorns", depth: 1, cleared: true, deaths: 0, ticksUsed: 360 });
  return g.grade === "S" && g.score === 100 && g.timePenalty === 0;
})());
check("1 death fast = A/75, 2 deaths = C/50", (() => {
  const a = gradeClear({ expeditionId: "theatre_of_thorns", depth: 1, cleared: true, deaths: 1, ticksUsed: 100 });
  const c = gradeClear({ expeditionId: "theatre_of_thorns", depth: 1, cleared: true, deaths: 2, ticksUsed: 100 });
  return a.grade === "A" && a.score === 75 && c.grade === "C" && c.score === 50;
})());
check("time penalty caps at 40 (2x par and beyond)", (() => {
  const g = gradeClear({ expeditionId: "sunken_crypts", depth: 1, cleared: true, deaths: 0, ticksUsed: 480 });
  const g2 = gradeClear({ expeditionId: "sunken_crypts", depth: 1, cleared: true, deaths: 0, ticksUsed: 99999 });
  return g.timePenalty === 40 && g.score === 60 && g.grade === "B" && g2.timePenalty === 40;
})());
check("not cleared = F however fast",
  gradeClear({ expeditionId: "sunken_crypts", depth: 1, cleared: false, deaths: 0, ticksUsed: 1 }).grade === "F");

// --- rewards ----------------------------------------------------------------
check("depth1 grade C = base chests exactly", (() => {
  const ch = scaledExpeditionReward("chambers_of_the_deep", 1, "C");
  const th = scaledExpeditionReward("theatre_of_thorns", 1, "C");
  const cr = scaledExpeditionReward("sunken_crypts", 1, "C");
  return ch.coins === 222500 && ch.brew === 5 && ch.superPotion === 3
    && th.coins === 50000 && th.brew === 4 && th.superPotion === 2
    && cr.coins === 0 && cr.brew === 0 && cr.superPotion === 0
    && ch.uniqueOddsUnchanged && th.uniqueOddsUnchanged && cr.uniqueOddsUnchanged;
})());
check("depth10 grade S chambers coins/supplies", (() => {
  // affixes at chambers d10 include rotation; compute affix-free explicitly
  const r = scaledExpeditionReward("chambers_of_the_deep", 10, "S", []);
  return r.coins === Math.round(222500 * 3.25 * 1.5) && r.brew === 8 && r.superPotion === 6;
})(), JSON.stringify(scaledExpeditionReward("chambers_of_the_deep", 10, "S", [])));
check("crypt bonus coins per depth, grade-scaled", (() => {
  const r = scaledExpeditionReward("sunken_crypts", 5, "A", []);
  return r.coins === Math.round(7500 * 4 * 1.25) && r.brew === 0;
})());
check("gilded + stocked affixes pay as printed", (() => {
  const aff = AFFIXES.filter((a) => a.id === "gilded" || a.id === "stocked");
  const r = scaledExpeditionReward("theatre_of_thorns", 1, "C", aff);
  return r.coins === 62500 && r.brew === 5 && r.superPotion === 3;
})());
check("grade F pays nothing",
  scaledExpeditionReward("chambers_of_the_deep", 10, "F").coins === 0);
check("rewards rise with depth and grade", (() => {
  let prev = -1;
  for (let d = 1; d <= MAX_DEPTH; d++) {
    const c = scaledExpeditionReward("chambers_of_the_deep", d, "B", []).coins;
    if (c <= prev) return false;
    prev = c;
  }
  return scaledExpeditionReward("chambers_of_the_deep", 5, "S", []).coins
    > scaledExpeditionReward("chambers_of_the_deep", 5, "C", []).coins;
})());

// --- sanitizer --------------------------------------------------------------
check("sanitize absent/corrupt = defaults", (() => {
  for (const v of [undefined, null, 42, "junk", [], { expeditions: "x" }]) {
    const s = sanitizeDeepening(v);
    if (s.expeditions.chambers_of_the_deep.keyDepth !== 1 || s.activeRun !== null
      || s.remnantsOwned.length !== 0) return false;
  }
  return true;
})());
check("sanitize clamps, dedupes, drops unknown ids", (() => {
  const s = sanitizeDeepening({
    expeditions: { chambers_of_the_deep: { keyDepth: 99, bestDepth: 4, bestGrade: "S", clears: -3, attempts: 7 } },
    remnantsOwned: ["remnant_ulm_fang", "remnant_ulm_fang", "remnant_nope", 7],
    remnantsAttuned: ["remnant_ulm_fang", "remnant_verza_rose"],
    pendingRemnantChoices: ["boss_ulm", "boss_verza", "boss_nope"],
    activeRun: { expeditionId: "chambers_of_the_deep", depth: 99, startedTick: -5, deaths: 2 },
  });
  return s.expeditions.chambers_of_the_deep.keyDepth === MAX_DEPTH
    && s.expeditions.chambers_of_the_deep.clears === 0
    && s.remnantsOwned.join() === "remnant_ulm_fang"
    && s.remnantsAttuned.join() === "remnant_ulm_fang"
    && s.pendingRemnantChoices.join() === "boss_verza"
    && s.activeRun?.depth === MAX_DEPTH && s.activeRun?.startedTick === 0
    && s.activeRun?.deaths === 2;
})());
check("sanitize key never below best, grade needs a clear", (() => {
  const s = sanitizeDeepening({
    expeditions: { sunken_crypts: { keyDepth: 1, bestDepth: 6, bestGrade: "A" },
      theatre_of_thorns: { keyDepth: 3, bestDepth: 0, bestGrade: "S" } },
  });
  return s.expeditions.sunken_crypts.keyDepth === 6
    && s.expeditions.theatre_of_thorns.bestGrade === null;
})());
check("sanitize cross-checks defeatedBosses when supplied", (() => {
  const raw = { remnantsOwned: ["remnant_ulm_fang"], pendingRemnantChoices: ["boss_verza"] };
  const unchecked = sanitizeDeepening(raw);
  const checked = sanitizeDeepening(raw, ["boss_verza"]);
  return unchecked.remnantsOwned.length === 1
    && checked.remnantsOwned.length === 0
    && checked.pendingRemnantChoices.join() === "boss_verza";
})());
check("sanitize keeps unknown future keys, drops dangerous", (() => {
  const s = sanitizeDeepening(JSON.parse(
    '{"futureField":{"x":1},"__proto__":{"polluted":true},"constructor":1}'));
  return (s as any).futureField?.x === 1
    && ({} as any).polluted === undefined
    && !Object.prototype.hasOwnProperty.call(s, "constructor");
})());
check("sanitize attuned cap", (() => {
  const owned = BOSS_REMNANTS.slice(0, 6).map((r) => r.id);
  const s = sanitizeDeepening({ remnantsOwned: owned, remnantsAttuned: owned });
  return s.remnantsAttuned.length === MAX_ATTUNED_REMNANTS;
})());
check("round-trip: sanitized state sanitizes to itself", (() => {
  const s = sanitizeDeepening({
    expeditions: { theatre_of_thorns: { keyDepth: 5, bestDepth: 4, bestGrade: "A", clears: 9, attempts: 11 } },
    remnantsOwned: ["remnant_verza_rose"], remnantsAttuned: ["remnant_verza_rose"],
    pendingRemnantChoices: ["boss_ulm"],
    activeRun: { expeditionId: "theatre_of_thorns", depth: 5, startedTick: 10, ticksBanked: 30, deaths: 1 },
  });
  return JSON.stringify(sanitizeDeepening(JSON.parse(JSON.stringify(s))))
    === JSON.stringify(s);
})());

// --- run lifecycle ----------------------------------------------------------
check("begin rejects above key / double run, counts attempt", (() => {
  const s0 = defaultDeepening();
  const above = beginExpeditionRun(s0, "sunken_crypts", 2, 0);
  const ok = beginExpeditionRun(s0, "sunken_crypts", 1, 100);
  const twice = beginExpeditionRun(ok.state, "theatre_of_thorns", 1, 100);
  return !above.ok && above.reason === "depth-above-key"
    && ok.ok && ok.state.expeditions.sunken_crypts.attempts === 1
    && s0.activeRun === null && s0.expeditions.sunken_crypts.attempts === 0
    && !twice.ok && twice.reason === "run-active";
})());
check("S clear at key depth raises key +2, records bests", (() => {
  const begun = beginExpeditionRun(defaultDeepening(), "chambers_of_the_deep", 1, 0);
  const done = finishExpeditionRun(begun.state, { cleared: true, tick: 900 });
  return !!done && done.grade.grade === "S" && done.keyBefore === 1 && done.keyAfter === 3
    && done.newBestDepth && done.state.activeRun === null
    && done.state.expeditions.chambers_of_the_deep.bestGrade === "S"
    && done.state.expeditions.chambers_of_the_deep.clears === 1
    && done.reward.coins === Math.round(222500 * 1.5);
})());
check("C clear does not raise key; fail never lowers it", (() => {
  let s = defaultDeepening();
  s.expeditions.theatre_of_thorns.keyDepth = 4;
  const begun = beginExpeditionRun(s, "theatre_of_thorns", 4, 0);
  let st = recordExpeditionDeath(recordExpeditionDeath(begun.state));
  const done = finishExpeditionRun(st, { cleared: true, tick: 10 });
  const begun2 = beginExpeditionRun(done!.state, "theatre_of_thorns", 4, 0);
  const failed = finishExpeditionRun(begun2.state, { cleared: false, tick: 10 });
  return done!.grade.grade === "C" && done!.keyAfter === 4
    && failed!.grade.grade === "F" && failed!.keyAfter === 4
    && failed!.reward.coins === 0;
})());
check("clear below key depth pays that depth, key unchanged", (() => {
  const s = defaultDeepening();
  s.expeditions.chambers_of_the_deep.keyDepth = 6;
  const begun = beginExpeditionRun(s, "chambers_of_the_deep", 2, 0);
  const done = finishExpeditionRun(begun.state, { cleared: true, tick: 10 });
  return !!done && done.grade.grade === "S" && done.keyAfter === 6
    && done.state.expeditions.chambers_of_the_deep.bestDepth === 2;
})());
check("key caps at MAX_DEPTH", (() => {
  const s = defaultDeepening();
  s.expeditions.sunken_crypts.keyDepth = 10;
  const begun = beginExpeditionRun(s, "sunken_crypts", 10, 0);
  const done = finishExpeditionRun(begun.state, { cleared: true, tick: 10 });
  return done!.keyAfter === MAX_DEPTH;
})());
check("banked ticks survive a tick reset (save/load)", (() => {
  const begun = beginExpeditionRun(defaultDeepening(), "sunken_crypts", 1, 5000);
  const banked = bankRunTicks(begun.state, 5200); // 200 ticks banked
  const reloaded = sanitizeDeepening(JSON.parse(JSON.stringify(banked)));
  // New session: tick restarted at 0, finish 40 ticks in = 240 = par.
  const done = finishExpeditionRun(
    { ...reloaded, activeRun: { ...reloaded.activeRun!, startedTick: 0 } },
    { cleared: true, tick: 40 });
  return done!.grade.ticksUsed === 240 && done!.grade.grade === "S";
})());
check("abandon clears run, no attempt refund, finish without run = null", (() => {
  const begun = beginExpeditionRun(defaultDeepening(), "sunken_crypts", 1, 0);
  const abandoned = abandonExpeditionRun(begun.state);
  return abandoned.activeRun === null
    && abandoned.expeditions.sunken_crypts.attempts === 1
    && finishExpeditionRun(abandoned, { cleared: true, tick: 1 }) === null;
})());
check("transitions never mutate their input", (() => {
  const s = defaultDeepening();
  const snapshot = JSON.stringify(s);
  const begun = beginExpeditionRun(s, "sunken_crypts", 1, 0);
  recordExpeditionDeath(begun.state);
  finishExpeditionRun(begun.state, { cleared: true, tick: 1 });
  onBossDefeated(s, "boss_ulm");
  return JSON.stringify(s) === snapshot && begun.state.activeRun?.deaths === 0;
})());

// --- remnants ---------------------------------------------------------------
check("first defeat queues choice, grants nothing yet", (() => {
  const r = onBossDefeated(defaultDeepening(), "boss_ulm");
  return r.outcome === "choice-pending"
    && r.state.pendingRemnantChoices.join() === "boss_ulm"
    && r.state.remnantsOwned.length === 0;
})());
check("choose 1 of 2, rematch earns the other, third defeat is complete", (() => {
  let s = onBossDefeated(defaultDeepening(), "boss_ulm").state;
  const bad = chooseRemnant(s, "boss_ulm", "remnant_verza_rose");
  const chosen = chooseRemnant(s, "boss_ulm", "remnant_ulm_fang");
  s = chosen.state;
  const rematch = onBossDefeated(s, "boss_ulm");
  const third = onBossDefeated(rematch.state, "boss_ulm");
  return !bad.ok && bad.reason === "not-this-boss"
    && chosen.ok && chosen.state.pendingRemnantChoices.length === 0
    && rematch.outcome === "earned-other" && rematch.remnant?.id === "remnant_ulm_dream"
    && rematch.state.remnantsOwned.length === 2
    && third.outcome === "already-complete";
})());
check("repeat defeat before choosing keeps one pending choice", (() => {
  let s = onBossDefeated(defaultDeepening(), "boss_verza").state;
  s = onBossDefeated(s, "boss_verza").state;
  return s.pendingRemnantChoices.join() === "boss_verza" && s.remnantsOwned.length === 0;
})());
check("unknown boss is a no-op", (() => {
  const s = defaultDeepening();
  const r = onBossDefeated(s, "boss_magmaw"); // arena boss, not in Codex
  return r.outcome === "unknown-boss" && r.state === s;
})());
check("first 3 remnants auto-attune, 4th waits for cottage swap", (() => {
  let s = defaultDeepening();
  for (const boss of ["boss_snagtooth", "boss_malakor", "boss_grimjaw", "boss_ursalor"]) {
    s = onBossDefeated(s, boss).state;
    s = chooseRemnant(s, boss, remnantsForBoss(boss)[0].id).state;
  }
  const full = attuneRemnant(s, "remnant_ursalor_claw");
  const swapped = attuneRemnant(
    unattuneRemnant(s, "remnant_snagtooth_clapper"), "remnant_ursalor_claw");
  return s.remnantsOwned.length === 4 && s.remnantsAttuned.length === 3
    && !full.ok && full.reason === "attuned-full"
    && swapped.ok && swapped.state.remnantsAttuned.includes("remnant_ursalor_claw");
})());
check("remnant bonuses aggregate and cap", (() => {
  const s = defaultDeepening();
  s.remnantsOwned = ["remnant_chaos_wisp_lantern", "remnant_mutadile_sap", "remnant_ulm_dream"];
  s.remnantsAttuned = [...s.remnantsOwned];
  const b = remnantBonuses(s);
  return b.radianceRegen === 2 && near(b.xpBonus, 0.02) && b.attackPower === 0;
})());
check("unattuned/unowned remnants grant nothing", (() => {
  const s = defaultDeepening();
  s.remnantsOwned = ["remnant_ulm_fang"];
  return remnantBonuses(s).critMultiplier === 0;
})());

// --- printed text -----------------------------------------------------------
check("rules text prints the numbers", DEEPENING_RULES_TEXT.includes("Depth 1 to 10")
  && DEEPENING_RULES_TEXT.includes("+30% Hitpoints")
  && DEEPENING_RULES_TEXT.includes("never lowers a key")
  && DEEPENING_RULES_TEXT.includes("Unique and pet drop odds never change"));
check("key lines: depth1 plain, depth10 affixes+rewards", (() => {
  const s = defaultDeepening();
  s.expeditions.chambers_of_the_deep.keyDepth = 10;
  const d1 = expeditionKeyLines(s, "chambers_of_the_deep", 1).join("\n");
  const d10 = expeditionKeyLines(s, "chambers_of_the_deep", 10).join("\n");
  return d1.includes("No affixes") && d1.includes("222,500 coins at grade C")
    && (d10.match(/Affix —/g) ?? []).length === 4
    && d10.includes("x3.70") && d10.includes("Unique and pet odds never change");
})());
check("choice + summary + grade lines render", (() => {
  let s = onBossDefeated(defaultDeepening(), "boss_ulm").state;
  const choice = remnantChoiceLines("boss_ulm").join("\n");
  s = chooseRemnant(s, "boss_ulm", "remnant_ulm_fang").state;
  const summary = deepeningSummaryLines(s).join("\n");
  const begun = beginExpeditionRun(s, "sunken_crypts", 1, 0);
  const done = finishExpeditionRun(begun.state, { cleared: true, tick: 100 });
  return choice.includes("Choose 1 now") && choice.includes("Crystal Fang Splinter")
    && summary.includes("1/26 owned") && summary.includes("key Depth 1/10")
    && gradeLine(done!).includes("grade S") && gradeLine(done!).includes("Key rises to Depth 3");
})());

console.log(f ? `\n${f} FAILURES` : "\nALL PASS");
process.exit(f ? 1 : 0);
