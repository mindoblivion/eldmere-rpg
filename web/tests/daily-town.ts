// Daily Oath + town life checks. Run: npm run test:daily-town
// Synthetic heroes only; localStorage is an in-memory mock.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import {
  createInitialState, saveGameState, countItem, addToInventory, changeZone,
} from "../src/engine";
import {
  claimDailyBlessing, claimDailyObjective, dailyBlessingDue, dailyOathView,
  completeTownErrand, townErrandView, storyOnTalk, storyOnKill,
  npcDialogueLines, npcDialogueTopics, townLineContext,
} from "../src/storyEngine";
import {
  DAILY_OBJECTIVES, dailyObjectiveFor, dailyOathCoinsForStreak, localDayKey,
  recordDailyDeed, sanitizeDayKey,
} from "../src/dailyOath";
import {
  TOWN_ERRANDS, TOWN_NPCS, errandAvailable, phaseForTick, sanitizeTownErrands,
  townIdleLine, townScheduleLine, villagerAnchor,
} from "../src/townLife";
import { atmosphereFor } from "../src/canvasFx";
import { gameTick } from "../src/tick";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12, 0, 0);

// ---- Blessing: claim once, printed coins, streak ---------------------------
{
  const s = createInitialState();
  const before = countItem(s.player, "coins");
  check("first claim pays the original 250", claimDailyBlessing(s, day(2026, 6, 1))
    && countItem(s.player, "coins") - before === 250);
  check("same-day second claim refused", !claimDailyBlessing(s, day(2026, 6, 1)));
  check("streak starts at 1", s.player.dailyOathStreak === 1 && s.player.dailyOathTotalClaims === 1);
  const v2 = dailyOathView(s.player, day(2026, 6, 2));
  check("tomorrow prints day-2 streak and 275 coins",
    v2.due && v2.claimStreak === 2 && v2.claimCoins === 275, `${v2.claimStreak}/${v2.claimCoins}`);
  const before2 = countItem(s.player, "coins");
  check("day-2 claim pays the printed 275", claimDailyBlessing(s, day(2026, 6, 2))
    && countItem(s.player, "coins") - before2 === 275);
  check("best streak tracks", s.player.dailyOathBestStreak === 2);
  check("streak bonus caps at 400", dailyOathCoinsForStreak(7) === 400
    && dailyOathCoinsForStreak(30) === 400 && dailyOathCoinsForStreak(1) === 250);
  // Missed day resets the streak, never the best.
  const v4 = dailyOathView(s.player, day(2026, 6, 4));
  check("missed day resets claim streak to 1", v4.claimStreak === 1 && v4.claimCoins === 250);
  claimDailyBlessing(s, day(2026, 6, 4));
  check("best streak survives a reset", s.player.dailyOathStreak === 1
    && s.player.dailyOathBestStreak === 2 && s.player.dailyOathTotalClaims === 3);
}

// ---- Clock manipulation -----------------------------------------------------
{
  const s = createInitialState();
  claimDailyBlessing(s, day(2026, 6, 10));
  check("clock wound back does not re-arm the claim",
    !dailyBlessingDue(s.player, day(2026, 6, 9))
    && !claimDailyBlessing(s, day(2026, 6, 1)));
  check("view flags a future claim day", dailyOathView(s.player, day(2026, 6, 9)).clockAhead);
  const coins = countItem(s.player, "coins");
  check("clock jumped a month grants one claim, streak reset",
    claimDailyBlessing(s, day(2026, 7, 10))
    && countItem(s.player, "coins") - coins === 250
    && s.player.dailyOathStreak === 1);
  check("invalid day keys sanitize away",
    sanitizeDayKey("2026-02-31") === "" && sanitizeDayKey("soon") === ""
    && sanitizeDayKey("2026-06-01") === "2026-06-01");
  check("errand clock-back does not re-arm",
    !errandAvailable({ errand_cook_bread: "2026-06-10" }, "errand_cook_bread", "2026-06-09")
    && errandAvailable({ errand_cook_bread: "2026-06-10" }, "errand_cook_bread", "2026-06-11"));
}

// ---- Rotating objective -----------------------------------------------------
{
  const ids = new Set<string>();
  for (let d = 1; d <= 7; d++) ids.add(dailyObjectiveFor(day(2026, 6, d)).id);
  check("objective rotates through all 7 deeds in a week", ids.size === 7, [...ids].join(","));
  check("same local date, same deed",
    dailyObjectiveFor(day(2026, 6, 3)).id === dailyObjectiveFor(new Date(2026, 5, 3, 23, 59)).id);
  check("every deed prints a positive reward",
    DAILY_OBJECTIVES.every(o => o.rewardCoins > 0 && o.needed > 0 && o.text.length > 0));

  // Find a talk day and drive it through the real story hook.
  let talkDay = day(2026, 6, 1);
  while (dailyObjectiveFor(talkDay).kind !== "talk") {
    talkDay = new Date(talkDay.getTime() + 86_400_000);
  }
  const s = createInitialState();
  const objective = dailyObjectiveFor(talkDay);
  // storyOnTalk stamps with the real today; drive the pure recorder for the
  // dated deed, then the hook for shape.
  const fields: any = {};
  check("talk deed counts distinct townsfolk only",
    recordDailyDeed(fields, "talk", talkDay, "npc_cook") === 1
    && recordDailyDeed(fields, "talk", talkDay, "npc_cook") === null
    && (objective.needed === 1 || recordDailyDeed(fields, "talk", talkDay, "npc_priest") === 2));
  check("wrong-kind deed does not count",
    recordDailyDeed({}, objective.kind === "kill" ? "visit" : "kill", talkDay) === null);
  const stale: any = { dailyOathObjectiveOn: "2020-01-01", dailyOathObjectiveProgress: 99 };
  check("stale progress resets on a new day",
    recordDailyDeed(stale, objective.kind, talkDay, "npc_cook") === 1);
  const future: any = { dailyOathObjectiveOn: "2999-01-01", dailyOathObjectiveProgress: 1 };
  check("future-stamped progress is frozen", recordDailyDeed(future, objective.kind, talkDay, "npc_cook") === null);

  // Claim path: seed a finished deed for the real today and claim it.
  const today = new Date();
  s.zoneId = "brindle_mainland"; // errands reachable, deed unswapped
  const todays = dailyObjectiveFor(today);
  s.player.dailyOathObjectiveOn = localDayKey(today);
  s.player.dailyOathObjectiveProgress = todays.needed;
  const view = dailyOathView(s.player, today);
  check("finished deed is claimable at the printed reward",
    view.objectiveClaimable && view.objective.rewardCoins === todays.rewardCoins);
  const before = countItem(s.player, "coins");
  check("deed claim pays exactly the printed coins",
    claimDailyObjective(s, today) && countItem(s.player, "coins") - before === todays.rewardCoins);
  check("deed bonus cannot be claimed twice", !claimDailyObjective(s, today));
  // Errand deed swaps for a talk deed until Brindle is reachable, and
  // progress stamped for one deed never fills another.
  let errandDay = day(2026, 6, 1);
  while (dailyObjectiveFor(errandDay).kind !== "errand") {
    errandDay = new Date(errandDay.getTime() + 86_400_000);
  }
  check("errand deed is reachable-aware",
    dailyObjectiveFor(errandDay).kind === "errand"
    && dailyObjectiveFor(errandDay, { errandReachable: false }).kind === "talk");
  const swapped: any = {
    dailyOathObjectiveOn: localDayKey(errandDay),
    dailyOathObjectiveId: "oath_talk_town", dailyOathObjectiveProgress: 2,
  };
  // Playfix lane A: a deed with progress today is pinned all day. The
  // Starter-Isle talk swap must not swap back in Brindle and eat a
  // finished deed; it stays visible and claimable there.
  const pinnedView = dailyOathView(swapped, errandDay);
  check("finished talk deed stays pinned after reaching town",
    pinnedView.objective.id === "oath_talk_town"
    && pinnedView.objectiveProgress === 2
    && pinnedView.objectiveClaimable);
  check("pinned deed does not also count the errand deed",
    recordDailyDeed(swapped, "errand", errandDay) === null
    && swapped.dailyOathObjectiveId === "oath_talk_town");
  check("unfinished deed cannot be claimed", (() => {
    const s2 = createInitialState();
    return !claimDailyObjective(s2, today);
  })());
  // Hooks do not crash on a fresh hero whatever today's deed is.
  storyOnTalk(s, "brindle_cook", "npc_cook");
  storyOnKill(s, "goblin");
  check("story hooks run clean", true);
}

// ---- Save persistence + migration -------------------------------------------
{
  for (const k of Object.keys(store)) delete store[k];
  const s = createInitialState();
  claimDailyBlessing(s, day(2026, 6, 1));
  s.player.dailyOathObjectiveOn = "2026-06-01";
  s.player.dailyOathObjectiveProgress = 1;
  s.player.townErrandsDone = { errand_cook_bread: "2026-06-01" };
  saveGameState(s);
  const reloaded = createInitialState();
  check("claim day survives save/reload (was in-memory only)",
    reloaded.player.dailyBlessingOn === "2026-06-01"
    && !dailyBlessingDue(reloaded.player, day(2026, 6, 1))
    && dailyBlessingDue(reloaded.player, day(2026, 6, 2)),
    String(reloaded.player.dailyBlessingOn));
  check("streak/objective/errand fields survive reload",
    reloaded.player.dailyOathStreak === 1
    && reloaded.player.dailyOathObjectiveProgress === 1
    && reloaded.player.townErrandsDone?.errand_cook_bread === "2026-06-01");

  // Old save: none of the new fields. Defaults clean, blessing due.
  store["dungeon_quest_player_save"] = JSON.stringify({
    name: "Old Hero", zoneId: "brindle_mainland", tileX: 20, tileY: 21,
    inventory: [{ itemId: "coins", amount: 42 }],
  });
  const old = createInitialState();
  check("old save migrates with clean daily defaults",
    old.player.name === "Old Hero" && dailyBlessingDue(old.player, day(2026, 6, 1))
    && old.player.dailyOathStreak === 0
    && Object.keys(old.player.townErrandsDone ?? {}).length === 0);

  // Hand-edited save: nonsense values degrade, never crash or farm.
  store["dungeon_quest_player_save"] = JSON.stringify({
    name: "Edited Hero", zoneId: "brindle_mainland", tileX: 20, tileY: 21,
    inventory: [{ itemId: "coins", amount: 42 }],
    dailyBlessingOn: "2026-02-31", dailyOathStreak: 99999,
    dailyOathBestStreak: -5, dailyOathTotalClaims: "lots",
    dailyOathObjectiveOn: "yesterday", dailyOathObjectiveProgress: 500,
    dailyOathTalkedTo: ["npc_cook", 7, "npc_cook"],
    townErrandsDone: { errand_cook_bread: "2026-06-01", errand_fake: "2026-06-01", errand_priest_bones: "nope" },
  });
  const edited = createInitialState();
  check("hand-edited daily fields sanitize",
    edited.player.dailyBlessingOn === undefined
    && edited.player.dailyOathStreak === 0
    && edited.player.dailyOathTotalClaims === 0
    && edited.player.dailyOathObjectiveProgress === 0
    && edited.player.townErrandsDone?.errand_cook_bread === "2026-06-01"
    && !("errand_fake" in (edited.player.townErrandsDone ?? {}))
    && !("errand_priest_bones" in (edited.player.townErrandsDone ?? {})));
  check("sanitizeTownErrands rejects non-objects",
    Object.keys(sanitizeTownErrands("junk")).length === 0
    && Object.keys(sanitizeTownErrands(null)).length === 0);
  delete store["dungeon_quest_player_save"];
}

// ---- Full pack: coins go to the bank, never vanish --------------------------
{
  const s = createInitialState();
  s.player.inventory = s.player.inventory.map(() => ({ itemId: "logs", amount: 1 }));
  const bankBefore = s.player.bank["coins"] ?? 0;
  check("full-pack blessing lands in the bank",
    claimDailyBlessing(s, day(2026, 6, 1))
    && (s.player.bank["coins"] ?? 0) - bankBefore === 250);
}

// ---- Town NPC life ------------------------------------------------------------
{
  const phases = ["dawn", "day", "dusk", "night"] as const;
  check("phase boundaries match the sky (canvasFx)",
    [0, 119, 120, 149, 150, 239, 240, 269, 270, 299].every(t =>
      phaseForTick(t) === atmosphereFor(t, true).phase));
  check("inn-rest offset shifts the phase", phaseForTick(0, 150) === "night");
  check("every town profile has a schedule and idle line per phase",
    Object.values(TOWN_NPCS).every(p => phases.every(ph =>
      p.schedule[ph].length > 0 && p.idle[ph].length > 0)));
  check("idle line is deterministic for a seed",
    townIdleLine("npc_cook", { phase: "day", seed: 42 })
    === townIdleLine("npc_cook", { phase: "day", seed: 42 }));
  check("progression line replaces chatter as OP grows",
    townIdleLine("npc_cook", { phase: "day", questPoints: 0, seed: 1 })
    !== townIdleLine("npc_cook", { phase: "day", questPoints: 10, seed: 1 }));
  check("schedule line names the phase and activity",
    (townScheduleLine("npc_town_guard", "night") ?? "").includes("Night"));
  check("unknown NPC has no town line", townIdleLine("npc_nobody", { phase: "day" }) === null);

  const s = createInitialState();
  s.player.tutorialStep = 99; // past the Starter Isle gate
  changeZone(s, "brindle_mainland");
  const ctx = townLineContext(s);
  check("dialogue lines carry the living line",
    npcDialogueLines("brindle_seed_master", "npc_seed_master", ctx).length >= 2);
  check("dialogue topics lead with the person's own",
    npcDialogueTopics("brindle_cook", "npc_cook", ctx)[0].id === "cook_refugees");
  check("legacy dialogue calls still work",
    npcDialogueLines("x", "npc_cook").length > 0
    && npcDialogueTopics("x", "npc_cook").length > 0);

  // Villagers drift to their anchor; shopkeepers keep their post.
  const villager = s.entities.find(e => e.id === "brindle_villager_1")!;
  const shopkeeper = s.entities.find(e => e.id === "brindle_general_shopkeeper")!;
  const shopTile = { x: shopkeeper.tileX, y: shopkeeper.tileY };
  s.player.tileX = 2; s.player.tileY = 2; // out of the drift path
  s.tick = 0; // day phase
  for (let i = 0; i < 400; i++) gameTick(s);
  const anchor = villagerAnchor("brindle_villager_1", phaseForTick(s.tick, s.player.clockOffsetTicks ?? 0));
  check("villager drifts toward the schedule anchor",
    Math.max(Math.abs(villager.tileX - anchor.x), Math.abs(villager.tileY - anchor.y)) <= 3,
    `at ${villager.tileX},${villager.tileY} anchor ${anchor.x},${anchor.y} tick ${s.tick}`);
  check("shopkeeper never leaves the shop",
    shopkeeper.tileX === shopTile.x && shopkeeper.tileY === shopTile.y);
}

// ---- Town errands -------------------------------------------------------------
{
  const s = createInitialState();
  s.player.tutorialStep = 99;
  changeZone(s, "brindle_mainland");
  check("errands exist for dialog NPCs only, never shop jumps",
    TOWN_ERRANDS.every(e => !["npc_shopkeeper_general", "npc_banker"].includes(e.npcType)));
  const view = townErrandView(s, "npc_cook", day(2026, 6, 1));
  check("cook errand reads have/need/reward truly",
    !!view && view.errand.count === 2 && view.have === countItem(s.player, "bread")
    && view.errand.rewardCoins === 80);
  const breadBefore = countItem(s.player, "bread");
  const coinsBefore = countItem(s.player, "coins");
  check("errand hand-in consumes items and pays printed coins",
    completeTownErrand(s, "npc_cook", day(2026, 6, 1))
    && countItem(s.player, "bread") === breadBefore - 2
    && countItem(s.player, "coins") - coinsBefore === 80);
  check("errand cannot repeat the same day",
    !completeTownErrand(s, "npc_cook", day(2026, 6, 1))
    && townErrandView(s, "npc_cook", day(2026, 6, 1))?.available === false);
  check("errand returns the next day",
    townErrandView(s, "npc_cook", day(2026, 6, 2))?.available === true);
  check("errand without the items refuses and consumes nothing", (() => {
    const s2 = createInitialState();
    s2.player.inventory = s2.player.inventory.map(() => null);
    return !completeTownErrand(s2, "npc_priest", day(2026, 6, 1))
      && countItem(s2.player, "coins") === 0;
  })());
  check("NPC without an errand has no errand view",
    townErrandView(s, "npc_banker", day(2026, 6, 1)) === null);
  // Every errand item is a real item the hero can hold.
  check("errand items exist in the bag economy", TOWN_ERRANDS.every(e => {
    const s3 = createInitialState();
    return addToInventory(s3.player, e.itemId, e.count);
  }));
}

console.log(failures === 0 ? "\nAll daily-town checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
