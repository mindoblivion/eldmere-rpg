// Dead-end walk: every story quest, branch, bounty and riddle step must have
// a reachable next state. A missing target, a broken chain or a branch that
// cannot be handed in fails here. Run with `npm run test:walk`.
import "./seed";
import { ZONES } from "../src/data/zones";
import { ITEMS } from "../src/data/items";
import { RIDDLE_STEPS_DATABASE, COMBAT_NPCS, SLAYER_BOUNTY_OPTIONS } from "../src/data/gameConfig";
import {
  STORY_QUESTS, BOUNTIES, questById, questUnlocked, canComplete, chooseOption,
  choiceOptions, choicePrompt, choiceConsequence, branchNote, storyComplete,
  endgameGoalsFor, questCompleteLines, FACTIONS, factionForQuest, factionRepFor,
  factionTierFor, journalViewModel, activeObjective, rewardLine, completeQuest,
  type StoryQuest,
} from "../src/storyEngine";
import { createInitialState } from "../src/engine";
import { BOSS_CODEX } from "../src/data/bossCodex";
import { bossRecommendation } from "../src/progressionEngine";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

const zoneIds = new Set(Object.keys(ZONES));
// Every entity id and entity type in the world, so an objective can point at
// a real NPC or monster instead of a typo.
const entityKeys = new Set<string>();
for (const zone of Object.values(ZONES)) {
  for (const e of zone.entities as any[]) {
    if (e?.id) entityKeys.add(e.id);
    if (e?.entityType) entityKeys.add(e.entityType);
  }
}

// ---- The quest chain: one path from the first quest to the last, no orphans.
const mainQuests = STORY_QUESTS.filter(q => q.main);
check("the story has at least one main quest", mainQuests.length > 0, `${mainQuests.length}`);
// Three parallel opening quests can start at once; every other quest must
// name a real prerequisite.
const roots = STORY_QUESTS.filter(q => !q.requires);
check("the story has opening quests", roots.length >= 1, roots.map(q => q.id).join(", "));
const missingRequires = STORY_QUESTS.filter(q => q.requires && !questById(q.requires));
check("every prerequisite is a real quest", missingRequires.length === 0,
  missingRequires.map(q => `${q.id} -> ${q.requires}`).join(", "));
// Monsters that the Ember Caves waves create at run time (not placed in a zone).
const WAVE_SPAWNS = new Set(["ember_bat", "ember_slug", "ember_ranger", "molten_healer", "boss_magmaw"]);

// Walk forward from the opening quest: each quest unlocks the next.
const reachable = new Set<string>(roots.map(q => q.id));
let grew = true;
while (grew) {
  grew = false;
  const player = createInitialState().player;
  player.storyQuests = {} as any;
  for (const id of reachable) player.storyQuests[id] = { stage: 1, progress: [], done: true } as any;
  for (const q of STORY_QUESTS) {
    if (reachable.has(q.id)) continue;
    if (q.requires && reachable.has(q.requires) && questUnlocked(player, q)) {
      reachable.add(q.id);
      grew = true;
    }
  }
}
const stranded = STORY_QUESTS.filter(q => !reachable.has(q.id)).map(q => q.id);
check("every quest unlocks from the opening quest", stranded.length === 0, stranded.join(", "));
check("the last main quest is reachable", reachable.has("act5_the_ninth_oath"));

// ---- Every objective points at something that exists.
const ALLOWED_KINDS = new Set(["kill", "visit", "talk", "item", "skill", "boss", "wave"]);
const brokenObjectives: string[] = [];
for (const q of STORY_QUESTS) {
  if (!q.objectives || q.objectives.length === 0) brokenObjectives.push(`${q.id}: no objectives`);
  for (const obj of q.objectives ?? []) {
    const kind = obj.kind ?? "";
    const tag = `${q.id}/${kind}/${obj.targetId ?? obj.target ?? "?"}`;
    if (!ALLOWED_KINDS.has(kind)) { brokenObjectives.push(`${tag}: unknown kind`); continue; }
    if (!obj.hint || !obj.hint.trim()) brokenObjectives.push(`${tag}: no hint`);
    if ((obj.countNeeded ?? 1) < 1) brokenObjectives.push(`${tag}: countNeeded < 1`);
    if (kind === "boss") {
      const ok = !!obj.targetId && (entityKeys.has(obj.targetId) || !!COMBAT_NPCS[obj.targetId]);
      if (!ok) brokenObjectives.push(`${tag}: boss missing`);
    } else if (kind === "kill" || kind === "talk") {
      if (!obj.target || !entityKeys.has(obj.target)) brokenObjectives.push(`${tag}: entity missing`);
    } else if (kind === "visit" || kind === "wave") {
      if (!obj.target || !zoneIds.has(obj.target)) brokenObjectives.push(`${tag}: zone missing`);
    } else if (kind === "item") {
      if (!obj.target || !ITEMS[obj.target]) brokenObjectives.push(`${tag}: item missing`);
    }
  }
}
check("every objective has a reachable target, hint and count", brokenObjectives.length === 0,
  brokenObjectives.slice(0, 6).join("; "));

// ---- Givers and turn-in NPCs must stand somewhere in the world.
const badGivers: string[] = [];
for (const q of STORY_QUESTS) {
  for (const npc of [q.giverNpc, q.turnInNpc].filter(Boolean) as string[]) {
    if (!entityKeys.has(npc)) badGivers.push(`${q.id} -> ${npc}`);
  }
}
check("every quest giver and turn-in NPC exists in a zone", badGivers.length === 0, badGivers.join(", "));

// ---- Branches: each option can be chosen once and unlocks the hand-in.
function questState(q: StoryQuest) {
  const state = createInitialState();
  state.player.storyQuests = {} as any;
  for (const other of STORY_QUESTS) {
    if (other.id === q.id) continue;
    if (other.requires && other.id !== "act5_the_ninth_oath") continue;
    state.player.storyQuests[other.id] = { stage: 1, progress: [], done: true } as any;
  }
  state.player.storyQuests[q.id] = {
    stage: 1, progress: q.objectives.map(o => o.countNeeded ?? 1), done: false,
  } as any;
  return state;
}
const choiceQuests = STORY_QUESTS.filter(q => choiceOptions(q).length > 0);
check("the story has a real branch", choiceQuests.length >= 1, `${choiceQuests.length} quest(s)`);
for (const q of choiceQuests) {
  const options = choiceOptions(q);
  check(`${q.id}: at least two clear options`,
    options.length >= 2 && options.every(o => o.id && o.label && o.lines && o.lines.length > 0));
  check(`${q.id}: the prompt is shown`, !!choicePrompt(q));
  // Hand-in is blocked until the player picks a path.
  const before = questState(q);
  check(`${q.id}: hand-in waits for the choice`, canComplete(before, q.id) === false);
  for (const opt of options) {
    const state = questState(q);
    const chosen = chooseOption(state, q.id, opt.id);
    const stored = state.player.storyQuests[q.id]?.choiceId;
    const repOk = !opt.factionId || (state.player.factionRep?.[opt.factionId] ?? 0) > 0;
    check(`${q.id}: option "${opt.id}" applies`, chosen && stored === opt.id && repOk);
  }
}

// ---- The Act 3 branch must give the final quest a different ending.
function endingFor(choiceId: string): string[] {
  const state = createInitialState();
  state.player.storyQuests = {
    act3_the_ninth_lantern: { stage: 1, progress: [0, 0], done: true, choiceId } as any,
  } as any;
  return questCompleteLines(state, questById("act5_the_ninth_oath")!);
}
{
  const prayer = endingFor("relight_with_prayer").join(" ");
  const steel = endingFor("relight_with_steel").join(" ");
  check("the Act 3 branch changes the ending", prayer.length > 0 && steel.length > 0 && prayer !== steel,
    prayer === steel ? "both endings are the same" : "");
}


// ---- Faction standing: every faction can move, tiers are reachable. ------
{
  const perFaction = FACTIONS.map(f =>
    STORY_QUESTS.filter(q => factionForQuest(q.id)?.id === f.id).length);
  check("every quest is faction-aligned, seven per faction",
    perFaction.every(n => n === 7), perFaction.join(","));
  const fresh = createInitialState();
  check("fresh standing is 50 Neutral with a named next tier",
    FACTIONS.every(f => factionRepFor(fresh.player, f.id) === 50)
    && factionTierFor(50).tier === "Neutral"
    && factionTierFor(50).nextTier === "Friendly"
    && factionTierFor(50).toNext === 50);
  check("reward line prints the aligned faction before accept",
    rewardLine(questById("side_feathers_for_the_furrows")!)
      .includes("The Sylvan Concord +50 reputation"));
  // Handing in a Sylvan quest pays Sylvan standing, in the open.
  const syl = createInitialState();
  syl.player.storyQuests = {
    side_feathers_for_the_furrows: { stage: 1, progress: [20], done: false },
  } as any;
  syl.player.inventory = [{ itemId: "feathers", amount: 20 }, ...new Array(27).fill(null)] as any;
  check("a Sylvan hand-in pays Sylvan standing",
    completeQuest(syl, "side_feathers_for_the_furrows")
    && factionRepFor(syl.player, "sylvan_concord") === 100
    && factionTierFor(factionRepFor(syl.player, "sylvan_concord")).tier === "Friendly"
    && syl.chatLogs.some(c => c.message.includes("Sylvan Concord reputation +50")));
  check("a Sylvan hand-in does not pay the Lantern Keepers",
    factionRepFor(syl.player, "lantern_keepers") === 50);
  // A pre-alignment save is credited for aligned work already done.
  const old = createInitialState();
  old.player.storyQuests = {} as any;
  for (const q of STORY_QUESTS) {
    if (factionForQuest(q.id)?.id === "sylvan_concord") {
      old.player.storyQuests[q.id] = { stage: 1, progress: [], done: true } as any;
    }
  }
  old.player.factionRep = {};
  check("old saves derive standing from finished aligned quests",
    factionRepFor(old.player, "sylvan_concord") === 400);
  // Finishing everything reaches Exalted with all three, either branch.
  for (const branch of ["relight_with_prayer", "relight_with_steel"]) {
    const done = createInitialState();
    done.player.storyQuests = {} as any;
    for (const q of STORY_QUESTS) {
      done.player.storyQuests[q.id] = {
        stage: 1, progress: [], done: true,
        ...(q.id === "act3_the_ninth_lantern" ? { choiceId: branch } : {}),
      } as any;
    }
    check(`all quests done (${branch}): every faction Exalted`,
      FACTIONS.every(f => factionTierFor(factionRepFor(done.player, f.id)).tier === "Exalted"),
      FACTIONS.map(f => factionRepFor(done.player, f.id)).join(","));
  }
  const vm = journalViewModel(fresh);
  check("journal factions name next tier and how to earn",
    vm.factions.every(r => r.nextTier === "Friendly" && r.toNext === 50
      && r.howToEarn.includes("+50")));
}

// ---- The branch: previewed consequence, chosen once, direction named. ----
{
  const act3 = questById("act3_the_ninth_lantern")!;
  const notes = choiceOptions(act3).map(choiceConsequence);
  check("choice buttons preview faction, permanence and ending memory",
    notes[0].includes("The Lantern Keepers +100 reputation")
    && notes[1].includes("The Iron Vow +100 reputation")
    && notes.every(n => n.includes("remembered in the final oath scene")
      && n.includes("cannot be changed")));
  check("choice preview does not spoil the ending scene",
    notes.every(n => !/lamp|smiths|bow their heads/i.test(n)));
  const state = createInitialState();
  state.player.storyQuests = {} as any;
  for (const q of STORY_QUESTS) {
    state.player.storyQuests[q.id] = q.id === act3.id
      ? { stage: 1, progress: act3.objectives.map(o => o.countNeeded ?? 1), done: false } as any
      : { stage: 1, progress: [], done: true } as any;
  }
  state.player.storyTrackedQuestId = act3.id;
  check("tracker names the pending choice, not a dead hand-in",
    (activeObjective(state)?.text ?? "").includes("make your choice"));
  const row = journalViewModel(state).main.find(r => r.quest.id === act3.id)!;
  check("journal next step names the pending choice",
    (row.nextStep ?? "").includes("make your choice"));
  check("Act 5 journal previews the ending requirement without spoilers",
    (branchNote(state, questById("act5_the_ninth_oath")!) ?? "")
      .includes("side quests never block the ending".toLowerCase().replace("side", "Side")));
  check("first choice applies", chooseOption(state, act3.id, "relight_with_steel"));
  const repAfter = factionRepFor(state.player, "iron_vow");
  check("re-choosing is refused and pays nothing twice",
    chooseOption(state, act3.id, "relight_with_prayer") === false
    && state.player.storyQuests[act3.id]?.choiceId === "relight_with_steel"
    && factionRepFor(state.player, "iron_vow") === repAfter);
  check("journal remembers the chosen path",
    (branchNote(state, act3) ?? "").includes("Strike the flint"));
}

// ---- After the story: at least one long-term goal must be open.
{
  const state = createInitialState();
  state.player.storyQuests = {} as any;
  for (const q of STORY_QUESTS) {
    state.player.storyQuests[q.id] = { stage: 1, progress: q.objectives.map(o => o.countNeeded ?? 1), done: true } as any;
  }
  check("storyComplete reads a finished story", storyComplete(state.player) === true);
  const goals = endgameGoalsFor(state.player);
  check("the endgame gives at least one goal", goals.length >= 1 && goals.some(g => !g.done),
    `${goals.length} goal(s)`);
}


// ---- Boss Codex truth: levels match stat blocks, tactics match mechanics. -
{
  check("codex combat levels match the real stat blocks",
    BOSS_CODEX.every(b => COMBAT_NPCS[b.id]?.combatLevel === b.combatLevel),
    BOSS_CODEX.filter(b => COMBAT_NPCS[b.id]?.combatLevel !== b.combatLevel)
      .map(b => `${b.id} codex ${b.combatLevel} vs block ${COMBAT_NPCS[b.id]?.combatLevel}`).join(", "));
  const deadMechanics = /egg sac|hatchling|bodyguard|blood pool|crystal shield|anvil|mirror|antipoison|healing root|thrown.axe|guard breaks|bone nova|prayer switch/i;
  check("no codex tactic promises a mechanic that does not exist",
    BOSS_CODEX.every(b => !deadMechanics.test(b.tactic)),
    BOSS_CODEX.filter(b => deadMechanics.test(b.tactic)).map(b => b.id).join(", "));
  check("every codex tactic tells the player how to answer the telegraph",
    BOSS_CODEX.every(b => /marked|red tiles|step|move|stay off/i.test(b.tactic)),
    BOSS_CODEX.filter(b => !/marked|red tiles|step|move|stay off/i.test(b.tactic)).map(b => b.id).join(", "));
  const questBosses = [...new Set(STORY_QUESTS.flatMap(q =>
    q.objectives.filter(o => o.kind === "boss").map(o => o.targetId!)))];
  check("journal boss advice names no dead mechanic either",
    questBosses.every(id => !deadMechanics.test(
      bossRecommendation(id).weakness + " " + bossRecommendation(id).tips)
      && !/ghostspeak|crush|slash|stab/i.test(bossRecommendation(id).weakness)),
    questBosses.join(","));
}

// ---- Bounties and slayer tasks point at monsters that really spawn.
const spawnable = (id: string) => entityKeys.has(id) || WAVE_SPAWNS.has(id);
const badBounties = BOUNTIES.filter(b => !spawnable(b.targetId) || b.needed < 1);
check("every bounty target exists in the world", badBounties.length === 0,
  badBounties.map(b => `${b.id} -> ${b.targetId}`).join(", "));
const badSlayer = SLAYER_BOUNTY_OPTIONS.filter(o => !spawnable(o.monsterType));
check("every slayer task names a monster that spawns", badSlayer.length === 0,
  badSlayer.map(o => `${o.monsterType}`).join(", "));

// ---- Riddle steps: every step must be solvable in its zone.
const badRiddles: string[] = [];
for (const [tier, steps] of Object.entries(RIDDLE_STEPS_DATABASE)) {
  for (const step of steps as any[]) {
    const zone = ZONES[step.targetZone];
    const tag = `${tier}/${step.id}`;
    if (!zone) { badRiddles.push(`${tag}: zone ${step.targetZone} missing`); continue; }
    if (!step.clueText || !step.hint) badRiddles.push(`${tag}: no clue or hint`);
    // A step is solvable when it names an entity that stands in its zone, or
    // when it carries tile coordinates inside the zone. These are the same two
    // rules isAtClueTarget() uses.
    if (step.targetEntityId) {
      const keys = new Set<string>();
      for (const e of zone.entities as any[]) { if (e.id) keys.add(e.id); if (e.entityType) keys.add(e.entityType); }
      if (!keys.has(step.targetEntityId)) badRiddles.push(`${tag}: NPC missing in ${step.targetZone}`);
    } else if (typeof step.targetX === "number" && typeof step.targetY === "number") {
      if (step.targetX < 0 || step.targetY < 0 || step.targetX >= zone.width || step.targetY >= zone.height) {
        badRiddles.push(`${tag}: coordinates outside ${step.targetZone}`);
      }
    } else {
      badRiddles.push(`${tag}: no target entity and no coordinates`);
    }
  }
}
check("every riddle step has a target in its zone", badRiddles.length === 0, badRiddles.slice(0, 5).join("; "));

console.log(failures === 0 ? "\nDead-end walk passed." : `\n${failures} walk check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
