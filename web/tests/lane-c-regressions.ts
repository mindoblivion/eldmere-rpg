// Lane C playfix regressions (2026-12-26): Ashen resurrection,
// Deepening pre-clear exploit + sticky scaling, ending/Second Oath
// gate mismatch, memorial count, Iron/Ashen ledger alternative,
// NG+ chests/active-run/ledger stamps, story-over repeat, codex
// count + Embermaw unlock, save sanitizers, bounty guard, and the
// plain-language prints (real reward names, Oath Points spelled).
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, handlePlayerDeath, ensureStoryState, addToInventory,
  countItem, eatBestFood, startExpeditionRun, abandonRun, ledgerSnapshot,
  type GameState,
} from "../src/engine";
import { gameTick } from "../src/tick";
import {
  STORY_QUESTS, questById, startQuest, completeQuest, storyComplete,
  questCompleteLines, rewardLine, codexUnlockedCount, storyOnKill,
  acceptBounty, completeBounty, branchNote,
} from "../src/storyEngine";
import { defaultOathModes, applySecondOath, verifySecondOathTransform } from "../src/oathModes";
import { defaultLedgerState, ledgerViewModel } from "../src/ledgers";
import { DEEPENING_RULES_TEXT, remnantChoiceLines } from "../src/deepening";
import { canEnterZone } from "../src/progressionEngine";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
function fresh(): GameState {
  for (const key of Object.keys(store)) delete store[key];
  return createInitialState();
}
const chatCount = (s: GameState, needle: string) =>
  s.chatLogs.filter(c => c.message.includes(needle)).length;
function markDone(s: GameState, id: string) {
  const q = questById(id)!;
  s.player.storyQuests[id] = {
    stage: 2, done: true,
    progress: q.objectives.map(o => o.countNeeded ?? 1),
    ...(q.choices ? { choiceId: q.choices[0].id } : {}),
  } as any;
}
function makeReady(s: GameState, id: string) {
  const q = questById(id)!;
  s.player.storyQuests[id] = {
    stage: 1,
    progress: q.objectives.map(o => o.countNeeded ?? 1),
    ...(q.choices ? { choiceId: q.choices[0].id } : {}),
  } as any;
  for (const o of q.objectives) {
    if (o.kind === "item" && o.target) addToInventory(s.player, o.target, o.countNeeded ?? 1);
  }
}

// ---- P0: Ashen hero stays fallen in-session; memorial counts mains ----
{
  const s = fresh();
  s.player.oathModes = defaultOathModes("ashen", 1000);
  markDone(s, "act1_the_unlit_hearth");
  markDone(s, "act1_whispers_in_the_crypt");
  s.player.hp = 0;
  handlePlayerDeath(s);
  check("ashen death falls", s.player.oathModes.status === "fallen" && s.player.hp === 0);
  check("memorial counts main quests done",
    s.player.oathModes.memorial?.mainQuestsDone === 2,
    String(s.player.oathModes.memorial?.mainQuestsDone));
  gameTick(s);
  check("next tick does not resurrect", s.player.hp === 0
    && s.player.oathModes.status === "fallen"
    && chatCount(s, "patches you up") === 0 && chatCount(s, "Respawning") === 0);
  handlePlayerDeath(s);
  gameTick(s);
  check("repeated death hooks stay fallen", s.player.hp === 0);
  addToInventory(s.player, "bread", 3);
  check("food cannot undo an Ashen death", !eatBestFood(s, 1) && s.player.hp === 0);
}

// ---- P1: Deepening pre-clear exploit + sticky scaling ----
{
  const s = fresh();
  s.zoneId = "sunken_crypts";
  s.player.cryptState.wardensDefeated = Object.fromEntries(
    Array.from({ length: 6 }, (_, i) => [`crypt_warden_${i + 1}`, true]));
  check("crypt run refused after unscaled clear",
    !startExpeditionRun(s, "sunken_crypts", 1) && !s.player.deepening?.activeRun);
  s.player.cryptState.wardensDefeated = { crypt_warden_1: true };
  check("crypt run refused after partial clear", !startExpeditionRun(s, "sunken_crypts", 1));
  s.player.cryptState.wardensDefeated = {};
  check("crypt run opens before fighting", startExpeditionRun(s, "sunken_crypts", 1));
  abandonRun(s);
}
{
  const s = fresh();
  s.zoneId = "theatre_of_thorns";
  s.entities = [{ type: "boss_verza", isDead: true, isCombatNpc: true } as any];
  s.player.thornsRaidState = { active: false, currentRoom: 1, verzaPhase: 1, raidPoints: 0, deaths: 0, completed: false };
  check("thorns run refused with Verza down, chest unclaimed",
    !startExpeditionRun(s, "theatre_of_thorns", 1));
  s.player.thornsRaidState.completed = true;
  check("thorns run opens after chest claimed (re-enter scaled)",
    startExpeditionRun(s, "theatre_of_thorns", 1));
  abandonRun(s);
}
{
  const s = fresh();
  s.player.raidState = { active: true, currentRoom: 3, raidPoints: 19500, bossHp: 1, bossMaxHp: 1, ulmPhase: 1, ulmLeftHandHp: 0, ulmRightHandHp: 0, deaths: 0, completed: false } as any;
  check("chambers run refused mid-raid", !startExpeditionRun(s, "chambers_of_the_deep", 1));
  s.player.raidState = null;
  check("chambers run opens before raid", startExpeditionRun(s, "chambers_of_the_deep", 1));
  abandonRun(s);
}
{
  const s = fresh();
  s.zoneId = "theatre_of_thorns";
  const verza: any = {
    id: "boss_verza_1", type: "boss_verza", name: "Verza", isCombatNpc: true,
    isBoss: true, isDead: false, currentHp: 320, maxHp: 320, maxHit: 20,
    combatLevel: 100, attackSpeed: 4, defBonus: 0, rangedDefBonus: 0,
    magicDefBonus: 0, aggroRange: 5,
  };
  s.entities = [verza];
  s.player.deepening!.expeditions.theatre_of_thorns.keyDepth = 5;
  check("depth 5 run opens", startExpeditionRun(s, "theatre_of_thorns", 5));
  check("depth 5 scales Verza up", verza.maxHp > 320, String(verza.maxHp));
  abandonRun(s);
  check("abandon un-scales immediately", verza.maxHp === 320 && verza.currentHp <= 320,
    String(verza.maxHp));
  check("depth 1 run opens after abandon", startExpeditionRun(s, "theatre_of_thorns", 1));
  check("depth 1 is the expedition as it has always been", verza.maxHp === 320);
  abandonRun(s);
}

// ---- Ending gate: chain + all gates agree; story-over once ----
{
  check("Act 1 chain: Whispers needs Unlit, Blade needs Whispers",
    questById("act1_whispers_in_the_crypt")?.requires === "act1_the_unlit_hearth"
    && questById("act1_blade_of_the_oath")?.requires === "act1_whispers_in_the_crypt");
  const s = fresh();
  startQuest(s, "act1_blade_of_the_oath");
  check("Blade cannot start before the chain", !s.player.storyQuests["act1_blade_of_the_oath"]);
}
{
  // Grandfathered save: Act 5 handed in with two mains undone.
  const s = fresh();
  s.player.oathModes = defaultOathModes("iron", 1000);
  for (const q of STORY_QUESTS.filter(q => q.main
      && q.id !== "act1_the_unlit_hearth" && q.id !== "act1_whispers_in_the_crypt"
      && q.id !== "act5_the_ninth_oath")) markDone(s, q.id);
  makeReady(s, "act5_the_ninth_oath");
  check("Act 5 hands in", completeQuest(s, "act5_the_ninth_oath"));
  check("no completion/badge/Second-Oath promise with mains undone",
    s.player.oathModes.storyCompletions === 0
    && !s.player.oathModes.badges.includes("iron_oath")
    && chatCount(s, "Second Oath is open") === 0
    && chatCount(s, "The story is over") === 0
    && chatCount(s, "main quests still remain") === 1
    && !storyComplete(s.player));
  const lines = questCompleteLines(s, questById("act5_the_ninth_oath")!);
  check("closing text prints the true lantern count",
    lines.some(l => l.includes("of the nine lanterns burn"))
    && !lines.some(l => l.startsWith("Guildmaster Brian: 'Nine lanterns burn")),
    lines[0]);
  makeReady(s, "act1_the_unlit_hearth");
  completeQuest(s, "act1_the_unlit_hearth");
  check("still no ending with one main left", chatCount(s, "The story is over") === 0);
  makeReady(s, "act1_whispers_in_the_crypt");
  completeQuest(s, "act1_whispers_in_the_crypt");
  check("last main quest ends the story exactly once, badge + Second Oath open",
    storyComplete(s.player)
    && chatCount(s, "The story is over") === 1
    && chatCount(s, "Second Oath is open") === 1
    && s.player.oathModes.storyCompletions === 1
    && s.player.oathModes.badges.includes("iron_oath"));
  makeReady(s, "side_bats_in_the_belfry");
  completeQuest(s, "side_bats_in_the_belfry");
  makeReady(s, "side_roads_of_brindle");
  completeQuest(s, "side_roads_of_brindle");
  check("side quests after the ending do not repeat story-over",
    chatCount(s, "The story is over") === 1
    && s.player.oathModes.storyCompletions === 1);
}

// ---- Ledger: Iron/Ashen alternative; NG+ stamps/chests/active run ----
{
  const marketTask = (vm: ReturnType<typeof ledgerViewModel>) =>
    vm.regions.find(r => r.region.id === "brindle")!.tiers
      .find(t => t.tier === "medium")!.tasks.find(t => t.task.id === "brindle_market")!;
  check("iron hero completes market task by oath",
    marketTask(ledgerViewModel({ oathModes: { mode: "iron" } }, defaultLedgerState())).done);
  check("ashen hero completes market task by oath",
    marketTask(ledgerViewModel({ oathModes: { mode: "ashen" } }, defaultLedgerState())).done);
  check("standard hero still needs a market offer",
    !marketTask(ledgerViewModel({ oathModes: { mode: "standard" } }, defaultLedgerState())).done
    && marketTask(ledgerViewModel(
      { oathModes: { mode: "standard" }, marketOffers: [{ isCompleted: true }] },
      defaultLedgerState())).done);
  const s = fresh();
  s.player.oathModes = defaultOathModes("iron", 1000);
  check("engine ledger snapshot carries oath mode",
    marketTask(ledgerViewModel(ledgerSnapshot(s) as any, defaultLedgerState())).done);
}
{
  const before: Record<string, unknown> = {
    name: "Wren", class: "Ranger", skills: {}, inventory: [], equipment: {},
    bank: {}, titles: [], storyQuests: {
      act1_the_unlit_hearth: { stage: 2, progress: [1, 1, 1], done: true },
    },
    questPoints: 1, factionRep: { lantern_keepers: 100 },
    bounties: {}, cryptState: { wardensDefeated: { crypt_warden_1: true }, chestsLooted: 6 },
    deepening: { version: 1, activeRun: { expeditionId: "sunken_crypts", depth: 3, startedTick: 10, ticksBanked: 0, deaths: 1 } },
    ledgers: { version: 1, flags: [], claimedTiers: [], completedTasks: [] },
    oathModes: { ...defaultOathModes("standard", 1000), storyCompletions: 1, lastCountedCycle: 0 },
  };
  const after = applySecondOath(before, { now: 2000 })!;
  check("NG+ keeps crypt chests looted, resets wardens",
    (after.cryptState as any).chestsLooted === 6
    && Object.keys((after.cryptState as any).wardensDefeated).length === 0);
  check("NG+ abandons the active Deepening run",
    (after.deepening as any).activeRun === null);
  check("NG+ stamps completed ledger tasks",
    ((after.ledgers as any).completedTasks as string[]).includes("brindle_hearth"));
  const vmAfter = ledgerViewModel({}, after.ledgers as any);
  const hearth = vmAfter.regions.find(r => r.region.id === "brindle")!.tiers
    .find(t => t.tier === "easy")!.tasks.find(t => t.task.id === "brindle_hearth")!;
  check("stamped ledger task stays complete after story reset", hearth.done);
  check("verify accepts the honest transform", verifySecondOathTransform(before, after).ok);
  check("verify catches a carried-over run",
    !verifySecondOathTransform(before,
      { ...after, deepening: { activeRun: { expeditionId: "sunken_crypts", depth: 3 } } }).ok);
  check("verify catches lost chests",
    !verifySecondOathTransform(before,
      { ...after, cryptState: { wardensDefeated: {}, chestsLooted: 0 } }).ok);
}

// ---- Codex count + Embermaw unlock ----
{
  const s = fresh();
  s.player.questPoints = 0;
  s.player.codexUnlocked = ["codex_brindle", "codex_sigils",
    "boss:boss_grimjaw", "boss:boss_malakor", "junk_id"];
  check("codex count ignores boss mirrors and junk", codexUnlockedCount(s.player) === 2);
  s.player.questPoints = 1;
  check("legacy starter entries count with oath points",
    codexUnlockedCount(s.player) === 4);
  const s2 = fresh();
  storyOnKill(s2, "boss_embermaw");
  check("Embermaw kill unlocks its codex entry",
    s2.player.codexUnlocked.includes("codex_embermaw"));
}

// ---- Sanitizers + bounty guard ----
{
  const s = fresh();
  const p: any = s.player;
  p.storyQuests = {
    act1_the_unlit_hearth: { stage: 2, progress: [99, 99, 99], done: true },
    act3_the_ninth_lantern: { stage: 1, progress: [99, 99], choiceId: "junk_choice" },
    not_a_quest: { stage: 1, progress: [], done: true },
  };
  p.questPoints = 9999;
  p.factionRep = { lantern_keepers: 999999, not_a_faction: 500 };
  p.codexUnlocked = ["codex_brindle", "junk", "boss:boss_grimjaw"];
  p.defeatedBosses = [];
  p.bounties = {
    bounty_goblins: { progress: 999999 },
    not_a_bounty: { progress: 5, claimed: true },
  };
  p.storyTrackedQuestId = "not_a_quest";
  ensureStoryState(s.player);
  check("unknown quest dropped, progress clamped",
    !p.storyQuests.not_a_quest
    && p.storyQuests.act1_the_unlit_hearth.progress.every((n: number) => n <= 1));
  check("junk choiceId dropped (branch choosable again)",
    p.storyQuests.act3_the_ninth_lantern.choiceId === undefined);
  check("quest points derived from done quests", p.questPoints === 1, String(p.questPoints));
  check("faction rep known-only and capped",
    p.factionRep.lantern_keepers === 500 && !("not_a_faction" in p.factionRep));
  check("codex junk + unearned boss mirror dropped",
    JSON.stringify(p.codexUnlocked) === JSON.stringify(["codex_brindle"]));
  check("bounty progress clamped, unknown dropped",
    p.bounties.bounty_goblins.progress === 10 && !p.bounties.not_a_bounty);
  check("tracked quest validated", p.storyTrackedQuestId === null);
  const s2 = fresh();
  for (const q of STORY_QUESTS.filter(q => q.main)) markDone(s2, q.id);
  s2.player.questPoints = 0;
  ensureStoryState(s2.player);
  check("QP 0 with all mains done derives 27", s2.player.questPoints === 27);
}
{
  const s = fresh();
  acceptBounty(s, "bounty_goblins");
  const coinsBefore = countItem(s.player, "coins");
  completeBounty(s, "bounty_goblins");
  check("completeBounty refuses at 0 progress",
    !s.player.bounties["bounty_goblins"].claimed
    && countItem(s.player, "coins") === coinsBefore);
  s.player.bounties["bounty_goblins"].progress = 7;
  acceptBounty(s, "bounty_goblins");
  check("re-accept keeps progress", s.player.bounties["bounty_goblins"].progress === 7);
  acceptBounty(s, "not_a_bounty");
  check("unknown bounty refused", !s.player.bounties["not_a_bounty"]);
  s.player.bounties["bounty_goblins"].progress = 10;
  completeBounty(s, "bounty_goblins");
  check("completeBounty pays when ready",
    s.player.bounties["bounty_goblins"].claimed === true
    && countItem(s.player, "coins") === coinsBefore + 800);
}

// ---- Plain language prints ----
{
  const ember = rewardLine(questById("act2_fall_of_embermaw")!);
  check("reward line prints the real item name", ember.includes("Cinderwyrm Scimitar"), ember);
  check("reward line spells Oath Points", ember.includes("3 Oath Points") && !/\bOP\b/.test(ember));
  const sigil = rewardLine(questById("act3_the_ninth_lantern")!);
  check("sigil reward real name", sigil.includes("Sigil of the Hearth"), sigil);
  const whispers = rewardLine(questById("act1_whispers_in_the_crypt")!);
  check("potion reward real name", whispers.includes("Prayer potion(4)"), whispers);
  check("deepening text: attune in journal, choose before rematch, open before fighting",
    DEEPENING_RULES_TEXT.includes("Journal → Deepening")
    && !DEEPENING_RULES_TEXT.includes("Hero's Cottage")
    && DEEPENING_RULES_TEXT.includes("choose one first")
    && DEEPENING_RULES_TEXT.includes("Open a key run before you fight"));
  check("remnant choice lines warn about rematch order",
    remnantChoiceLines("boss_grimjaw").join(" ").includes("rematch before choosing earns nothing"));
  const s = fresh();
  const note = branchNote(s, questById("act3_the_ninth_lantern")!) ?? "";
  check("choice timing text matches early buttons",
    note.includes("as soon as this quest is active"), note);
  s.player.combatLevel = 10;
  const gate = canEnterZone(s, "chambers_of_the_deep");
  check("chambers entry warning fires on the real zone id",
    gate.ok && gate.message.includes("Combat 40+"), gate.message);
}

console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURES`);
if (failures > 0) process.exit(1);
