// Lane B oath-modes battery. Pure module, no storage, no engine.
// Run: esbuild tests/oath-modes.ts --bundle --platform=node --format=esm
//      --outfile=dist-test/oath-modes.mjs && node dist-test/oath-modes.mjs
import {
  ASHEN_RULES_TEXT, IRON_RULES_TEXT, MAX_OATH_CYCLE, SECOND_OATH_RULES_TEXT,
  appendMemorial, applySecondOath, badgeDef, badgeView, canEnterSecondOath,
  canUseGrandMarket, clampDifficultyForMode, cycleBadgeId, defaultOathModes,
  difficultyAllowedFor, marketClosedFor, marketRefusalText, memorialLines,
  oathCycleName, oathScaling, oathSummary, planAshenDeath, recordOrdinaryDeath,
  recordStoryCompletion, sanitizeMemorialHall, sanitizeOathModes, scaleEnemyStats,
  scaledCoinQty, titleForCycle, verifySecondOathTransform,
  type OathModesState,
} from "../src/oathModes";

let f = 0;
const check = (n: string, ok: boolean, d = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " (" + d + ")" : ""}`);
  if (!ok) f++;
};
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ---- defaults + sanitizer ---------------------------------------------
check("default is standard cycle 0 alive",
  eq(defaultOathModes(), {
    v: 1, mode: "standard", cycle: 0, status: "alive", badges: [],
    storyCompletions: 0, lastCountedCycle: -1, deathsRecorded: 0,
    createdAt: null, cycleStartedAt: null, memorial: null,
  }));
check("missing field = pre-wave standard hero", sanitizeOathModes(undefined).mode === "standard");
check("garbage field = standard hero", sanitizeOathModes("junk").cycle === 0);
check("garbage mode = standard", sanitizeOathModes({ mode: "hardcore" }).mode === "standard");
check("cycle clamps to max", sanitizeOathModes({ cycle: 99 }).cycle === MAX_OATH_CYCLE);
check("cycle clamps to 0", sanitizeOathModes({ cycle: -3 }).cycle === 0);
check("cycle floors", sanitizeOathModes({ cycle: 2.9 }).cycle === 2);
check("NaN cycle = 0", sanitizeOathModes({ cycle: NaN }).cycle === 0);
check("completions never lag cycle", sanitizeOathModes({ cycle: 3 }).storyCompletions === 3);
check("badges keep known only, deduped",
  eq(sanitizeOathModes({ badges: ["iron_oath", "iron_oath", "nope", 7, "oath_cycle_2"] }).badges,
    ["iron_oath", "oath_cycle_2"]));
check("future badge cycle rejected", sanitizeOathModes({ badges: ["oath_cycle_99"] }).badges.length === 0);
{
  const s = sanitizeOathModes({ mode: "iron", futureThing: { x: 1 }, __proto__: { polluted: true } });
  check("unknown future keys ride through", eq(s.futureThing, { x: 1 }));
  check("dangerous keys dropped", !("polluted" in ({} as Record<string, unknown>)));
}
check("standard fallen loads alive, never bricked",
  sanitizeOathModes({ mode: "standard", status: "fallen", memorial: { heroName: "X" } }).status === "alive");
check("iron fallen loads alive",
  sanitizeOathModes({ mode: "iron", status: "fallen" }).status === "alive");
{
  const s = sanitizeOathModes({ mode: "ashen", status: "fallen" }, { heroName: "Wren", heroClass: "Ranger" });
  check("ashen fallen always has a memorial", s.status === "fallen" && s.memorial?.heroName === "Wren");
  check("fallen deathsRecorded at least 1", s.deathsRecorded >= 1);
}
check("sanitizer is idempotent",
  eq(sanitizeOathModes(sanitizeOathModes({ mode: "ashen", cycle: 2, badges: ["ashen_oath"] })),
    sanitizeOathModes({ mode: "ashen", cycle: 2, badges: ["ashen_oath"] })));

// ---- market + difficulty rules -----------------------------------------
check("standard market open", !marketClosedFor("standard") && canUseGrandMarket(defaultOathModes()));
check("iron market closed", marketClosedFor("iron") && !canUseGrandMarket(defaultOathModes("iron")));
check("ashen market closed (includes iron)", marketClosedFor("ashen"));
check("fallen cannot trade", !canUseGrandMarket({ mode: "standard", status: "fallen" }));
check("refusal text names shops/bank stay open",
  marketRefusalText({ mode: "iron" }).includes("NPC shops and your bank remain open"));
check("ashen refuses story difficulty", !difficultyAllowedFor("ashen", "story"));
check("ashen allows oathsworn+", difficultyAllowedFor("ashen", "oathsworn") && difficultyAllowedFor("ashen", "nightmare"));
check("iron allows story difficulty", difficultyAllowedFor("iron", "story"));
check("clamp lifts story to oathsworn for ashen", clampDifficultyForMode("ashen", "story") === "oathsworn");
check("clamp leaves others alone", clampDifficultyForMode("iron", "story") === "story");
check("printed rules carry the numbers",
  SECOND_OATH_RULES_TEXT.includes("HP +50%") && SECOND_OATH_RULES_TEXT.includes("coin drops +25%"));
check("ashen rules disambiguate difficulty name", ASHEN_RULES_TEXT.includes("different things"));
check("iron rules name the market closure", IRON_RULES_TEXT.includes("Grand Market is closed"));

// ---- scaling -------------------------------------------------------------
check("cycle 0 scaling is identity", oathScaling(0).hpMult === 1 && oathScaling(0).coinMult === 1);
check("cycle 1 scaling", eq(oathScaling(1), {
  cycle: 1, hpMult: 1.5, maxHitMult: 1.25, combatLevelBonus: 10,
  statLevelBonus: 5, coinMult: 1.25,
}));
check("cycle 9 scaling", oathScaling(9).hpMult === 5.5 && oathScaling(9).combatLevelBonus === 90);
{
  const goblin = { hp: 5, maxHit: 2, combatLevel: 5, attackLevel: 1, strengthLevel: 1, defenceLevel: 1 };
  const scaled = scaleEnemyStats(goblin, 1);
  check("goblin cycle1: hp 8, maxHit 3, level 15",
    scaled.hp === 8 && scaled.maxHit === 3 && scaled.combatLevel === 15, JSON.stringify(scaled));
  check("scaling never mutates base", goblin.hp === 5 && goblin.maxHit === 2);
  check("cycle 0 returns equal copy", eq(scaleEnemyStats(goblin, 0), goblin));
}
{
  const boss = { hp: 260, maxHit: 20, combatLevel: 60, isBoss: true };
  const scaled = scaleEnemyStats(boss, 2);
  check("bosses scale (Embermaw cycle2: 520hp/30hit/80)",
    scaled.hp === 520 && scaled.maxHit === 30 && scaled.combatLevel === 80);
}
{
  const dummy = { hp: 120, maxHit: 0, combatLevel: 1 };
  check("maxHit 0 stays 0", scaleEnemyStats(dummy, 5).maxHit === 0);
}
check("coin qty scales, ceil", scaledCoinQty(100, 1) === 125 && scaledCoinQty(3, 1) === 4);
check("coin qty guards junk", scaledCoinQty(0, 3) === 0 && scaledCoinQty(NaN, 3) === 0);

// ---- titles + badges -------------------------------------------------------
check("no title in cycle 0", titleForCycle(0) === null);
check("cycle titles", titleForCycle(1) === "Twice-Sworn" && titleForCycle(2) === "Thrice-Sworn"
  && titleForCycle(9) === "Tenfold-Sworn");
check("cycle names", oathCycleName(0) === "the first telling" && oathCycleName(1) === "the Second Oath"
  && oathCycleName(9) === "the Tenth Oath");
check("badge defs resolve", badgeDef("iron_oath")?.name === "Iron Oath"
  && badgeDef(cycleBadgeId(3))?.name === "Fourth Oath Complete" && badgeDef("nope") === null);
check("badge view marks earned",
  badgeView({ badges: ["iron_oath"] }).find(b => b.id === "iron_oath")?.earned === true);

// ---- eligibility -----------------------------------------------------------
check("second oath needs story done",
  !canEnterSecondOath(defaultOathModes(), false).ok);
check("second oath open after story", canEnterSecondOath(defaultOathModes(), true).ok);
check("max cycle refused",
  !canEnterSecondOath({ ...defaultOathModes(), cycle: MAX_OATH_CYCLE }, true).ok);
check("fallen refused",
  !canEnterSecondOath({ ...defaultOathModes("ashen"), status: "fallen" }, true).ok);

// ---- Second Oath transform ---------------------------------------------------
function finishedSave(): Record<string, unknown> {
  return {
    saveVersion: 2, name: "Wren", class: "Ranger", emoji: "🏹",
    appearance: { hairStyle: "long", hairColor: "#111111" },
    zoneId: "theatre_of_thorns", tileX: 5, tileY: 6,
    hp: 12, maxHp: 80, prayer: 3, maxPrayer: 40,
    specEnergy: 20, specActive: true, runEnergy: 30, oathFlaskCharges: 1,
    skills: { attack: { xp: 500000, level: 70 }, ranged: { xp: 900000, level: 75 } },
    inventory: [{ itemId: "dragon_scimitar", amount: 1 }, { itemId: "coins", amount: 250000 }, null],
    equipment: { WEAPON: "dawnlight_cape" },
    equipmentAffixes: { WEAPON: { displayName: "Keen", rarity: "RARE", mods: { attack: 3 } } },
    bank: { coins: 1000000, cooked_shark: 40 },
    house: { hasHouse: true, rooms: [{ id: "room_garden" }], housedPets: ["pet_ulmlet"] },
    activePet: "pet_ulmlet",
    treasureAlbum: { dragon_scimitar: 1, twisted_bow: 1 },
    codexUnlocked: ["codex_ninth_oath", "codex_brindle"],
    defeatedBosses: ["boss_malakor", "boss_magmaw"],
    displayedTrophy: "boss_magmaw",
    battleHonours: { completedTasks: ["ca_1"], kc: { boss_magmaw: 3 } },
    completedRiddles: { hard: 2 },
    activeSigils: ["sigil_iron_ward"],
    guild: { name: "Lanterns", guildBank: [{ itemId: "coins", amount: 5 }] },
    farmingPatches: [{ id: "herb_patch_1", stage: 2, seedId: "ranarr_seed" }],
    gravestone: { items: [{ itemId: "lobster", amount: 2 }], zoneId: "brindle_mainland", deaths: 1, expiresAt: 999 },
    difficulty: "ashen", tutorialStep: 7,
    titles: ["Ninth Oathsworn", "Wildwarden"], activeTitle: "Ninth Oathsworn",
    storyQuests: { act5_the_ninth_oath: { stage: 3, progress: [1, 1, 1], done: true } },
    questPoints: 39, factionRep: { iron_vow: 300 },
    bounties: { bounty_goblins: { progress: 10, done: true, claimed: true } },
    storyTrackedQuestId: "side_bats_in_the_belfry",
    slayerTask: { monsterType: "skeleton", countRemaining: 4 },
    emberCave: { active: true, wave: 10, totalWaves: 10, killsThisWave: 0, totalKillsNeeded: 1, emberTokensEarned: 500 },
    raidState: { active: false, completed: true },
    thornsRaidState: { active: false, completed: true },
    cryptState: { wardensDefeated: { w1: true }, chestsLooted: 6 },
    activeRiddle: { itemId: "riddle_scroll_hard" },
    sideways: { taught: true, inGloom: true, gloomTicks: 120, shrinesLit: ["shrine_brindle"], respawnShrine: "shrine_brindle" },
    lantern: { taught: true, lit: true, placed: [], revealed: [], claimed: [] },
    oathModes: { ...defaultOathModes("iron", 1000), storyCompletions: 1, lastCountedCycle: 0, badges: ["iron_oath"] },
    futureFieldFromNewerBuild: { keep: "me" },
  };
}
{
  const before = finishedSave();
  const snapshot = JSON.stringify(before);
  const after = applySecondOath(before, { now: 2000 });
  check("transform returns a record", after !== null);
  check("transform never mutates input", JSON.stringify(before) === snapshot);
  if (after) {
    check("verify passes on honest transform", verifySecondOathTransform(before, after).ok);
    check("story reset", eq(after.storyQuests, {}) && after.questPoints === 0 && eq(after.factionRep, {}));
    check("hero kept", after.name === "Wren" && eq(after.skills, before.skills));
    check("pack/bank/gear kept", eq(after.inventory, before.inventory) && eq(after.bank, before.bank)
      && eq(after.equipment, before.equipment) && eq(after.equipmentAffixes, before.equipmentAffixes));
    check("collection kept", eq(after.treasureAlbum, before.treasureAlbum)
      && eq(after.codexUnlocked, before.codexUnlocked) && eq(after.defeatedBosses, before.defeatedBosses)
      && eq(after.house, before.house) && eq(after.battleHonours, before.battleHonours));
    check("gravestone kept (items never stranded)", eq(after.gravestone, before.gravestone));
    check("unknown future field kept", eq(after.futureFieldFromNewerBuild, { keep: "me" }));
    check("wakes in Brindle at full vitals",
      after.zoneId === "brindle_mainland" && after.hp === 80 && after.prayer === 40
      && after.specEnergy === 100 && after.runEnergy === 100);
    check("flask dropped for loader refill", !("oathFlaskCharges" in after));
    check("gloom layer off, shrines kept",
      (after.sideways as Record<string, unknown>).inGloom === false
      && eq((after.sideways as Record<string, unknown>).shrinesLit, ["shrine_brindle"]));
    check("cycle advanced, mode kept",
      (after.oathModes as OathModesState).cycle === 1
      && (after.oathModes as OathModesState).mode === "iron"
      && (after.oathModes as OathModesState).cycleStartedAt === 2000);
    check("cycle title granted + active, old titles kept",
      (after.titles as string[]).includes("Twice-Sworn")
      && (after.titles as string[]).includes("Ninth Oathsworn")
      && after.activeTitle === "Twice-Sworn");
    // Second cycle on top of the first.
    const third = applySecondOath(
      { ...after, storyQuests: { act5_the_ninth_oath: { done: true } }, questPoints: 27 },
      { now: 3000 });
    check("cycles stack", (third?.oathModes as OathModesState)?.cycle === 2
      && (third?.titles as string[]).includes("Thrice-Sworn"));
  }
  check("verify catches a tampered kept field",
    after !== null && !verifySecondOathTransform(before, { ...after, bank: {} }).ok);
  check("verify catches un-reset story",
    after !== null && !verifySecondOathTransform(before, { ...after, questPoints: 39 }).ok);
  check("verify catches mode flip",
    after !== null && !verifySecondOathTransform(before,
      { ...after, oathModes: { ...(after.oathModes as object), mode: "standard" } }).ok);
}
check("transform refuses non-record", applySecondOath(null as never, { now: 1 }) === null);
check("transform refuses max cycle",
  applySecondOath({ name: "X", oathModes: { ...defaultOathModes(), cycle: MAX_OATH_CYCLE } }, { now: 1 }) === null);
check("transform refuses fallen",
  applySecondOath({ name: "X", oathModes: { ...defaultOathModes("ashen"), status: "fallen" } }, { now: 1 }) === null);
{
  // A pre-wave hero (no oathModes field) swears the Second Oath as standard.
  const after = applySecondOath({ name: "Old", skills: {}, storyQuests: {}, questPoints: 27 }, { now: 5 });
  check("pre-wave hero transforms as standard cycle 1",
    (after?.oathModes as OathModesState)?.mode === "standard"
    && (after?.oathModes as OathModesState)?.cycle === 1);
}

// ---- story completion + badges ----------------------------------------------
{
  const iron = recordStoryCompletion(defaultOathModes("iron", 1000));
  check("iron completion badges + counts",
    eq(iron.newBadges, ["iron_oath"]) && iron.state.storyCompletions === 1);
  const again = recordStoryCompletion(iron.state);
  check("completion is idempotent per cycle",
    again.newBadges.length === 0 && again.state.storyCompletions === 1);
  const cycle1 = recordStoryCompletion({ ...iron.state, cycle: 1 });
  check("cycle 1 completion grants second_oath",
    eq(cycle1.newBadges, ["second_oath"]) && cycle1.state.storyCompletions === 2);
  const cycle3 = recordStoryCompletion({ ...cycle1.state, cycle: 3, lastCountedCycle: 1 });
  check("cycle 3 completion grants cycle badge", eq(cycle3.newBadges, ["oath_cycle_3"]));
  const ashen = recordStoryCompletion(defaultOathModes("ashen", 1000));
  check("ashen completion badges", eq(ashen.newBadges, ["ashen_oath"]));
  const fallen = recordStoryCompletion({ ...defaultOathModes("ashen"), status: "fallen" });
  check("fallen cannot complete", fallen.state.storyCompletions === 0);
}

// ---- Ashen death + memorial ---------------------------------------------------
const ctx = {
  heroName: "Wren", heroClass: "Ranger", combatLevel: 52, totalLevel: 410,
  questPoints: 21, mainQuestsDone: 6, zoneId: "skeleton_crypt",
  cause: "Malakor's bone spikes found their mark.",
};
{
  const alive = { ...defaultOathModes("ashen", 1000), cycle: 1, storyCompletions: 1, lastCountedCycle: 0 };
  const death = planAshenDeath(alive, ctx, 1000 + 3 * 86_400_000);
  check("ashen death plans a memorial", death !== null && death.state.status === "fallen");
  if (death) {
    check("memorial carries the hero", death.memorial.heroName === "Wren"
      && death.memorial.cycle === 1 && death.memorial.mainQuestsDone === 6);
    check("memorial id deterministic",
      planAshenDeath(alive, ctx, 1000 + 3 * 86_400_000)?.memorial.id === death.memorial.id);
    check("second death hook is a no-op", planAshenDeath(death.state, ctx, 9999) === null);
    check("fallen state survives sanitize round-trip",
      sanitizeOathModes(JSON.parse(JSON.stringify(death.state))).status === "fallen");
    const lines = memorialLines(death.memorial);
    check("memorial lines tell the story",
      lines[0].includes("Wren") && lines.some(l => l.includes("6/8"))
      && lines.some(l => l.includes("3 days")));
    // Hall: dedupe + order + cap.
    let hall = appendMemorial([], death.memorial);
    hall = appendMemorial(hall, death.memorial);
    check("hall dedupes the same death", hall.length === 1);
    const older = { ...death.memorial, id: "memorial_old", fallenAt: 500 };
    hall = appendMemorial(hall, older);
    check("hall newest first", hall[0].id === death.memorial.id && hall[1].id === "memorial_old");
    check("hall sanitizer drops junk", sanitizeMemorialHall([null, "x", older]).length === 1);
    check("hall sanitizer tolerates non-list", sanitizeMemorialHall("junk").length === 0);
  }
  check("iron death is not an ashen death", planAshenDeath(defaultOathModes("iron"), ctx, 1) === null);
  check("standard death is not an ashen death", planAshenDeath(defaultOathModes(), ctx, 1) === null);
  check("ordinary death counted for iron",
    recordOrdinaryDeath(defaultOathModes("iron")).deathsRecorded === 1);
  check("ordinary death never touches ashen",
    recordOrdinaryDeath(defaultOathModes("ashen")).deathsRecorded === 0);
}

// ---- summary ---------------------------------------------------------------------
check("summary standard", oathSummary(defaultOathModes()) === "🏮 Oathsworn");
check("summary iron cycle 2",
  oathSummary({ ...defaultOathModes("iron"), cycle: 2, storyCompletions: 2 })
    === "⚒️ Iron Oath · the Third Oath (cycle 2) · story finished 2x");
check("summary fallen",
  oathSummary({ ...defaultOathModes("ashen"), status: "fallen" }).includes("fallen"));

console.log(f ? `\n${f} FAILURES` : "\nALL PASS");
process.exit(f ? 1 : 0);
