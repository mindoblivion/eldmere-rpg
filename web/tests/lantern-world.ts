// Lantern world checks (Lane B, 2026-12-26). Run: npm run test:lantern
// The nine lanterns are derived from handed-in quests only: no new save
// fields, truthful counts, town/cottage/arena props burn as progress says,
// NPCs and bosses react to how the Ninth was lit, and arena kindling
// restores radiance without touching telegraphs.
import "./seed";
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import {
  createInitialState, saveGameState, loadSavedPlayerState, changeZone,
  addToInventory,
} from "../src/engine";
import { SAVE_KEY } from "../src/saveSlots";
import {
  STORY_QUESTS, questById, completeQuest, chooseOption, choiceConsequence,
  worldFlavor, journalViewModel, npcDialogueTopics, townLineContext,
} from "../src/storyEngine";
import {
  LANTERN_MILESTONES, LANTERN_TOTAL, TOWN_LANTERN_PROPS, lanternState,
  lanternSummary, propLanternView, npcLanternReaction, bossLanternReaction,
  canKindleArenaLantern, flameTint,
} from "../src/lanternWorld";
import { townIdleLine } from "../src/townLife";
import { ZONES } from "../src/data/zones";
import { gameTick } from "../src/tick";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}
const done = (choiceId?: string) =>
  ({ stage: 1, progress: [], done: true, ...(choiceId ? { choiceId } : {}) }) as any;
const chatText = (s: any) => s.chatLogs.map((c: any) => c.message).join("\n");

// ---- Milestones are real quests with printed titles that cannot drift. ----
check("nine lanterns", LANTERN_TOTAL === 9 && LANTERN_MILESTONES.length === 9);
check("every milestone quest exists and title matches",
  LANTERN_MILESTONES.every(m => questById(m.questId)?.title === m.questTitle),
  LANTERN_MILESTONES.filter(m => questById(m.questId)?.title !== m.questTitle)
    .map(m => m.questId).join(","));
check("milestones cover all eight main quests",
  STORY_QUESTS.filter(q => q.main)
    .every(q => LANTERN_MILESTONES.some(m => m.questId === q.id)));

// ---- Fresh hero: 0/9, next is the Hearth, flavour says so. -----------------
{
  const s = createInitialState();
  const ls = lanternState(s.player);
  check("fresh hero has 0/9 lit", ls.litCount === 0 && ls.next?.id === "hearth"
    && ls.ninthFlame === null);
  check("fresh flavour is truthful", worldFlavor(s).label.includes("0/9"),
    worldFlavor(s).label);
  check("summary names the next quest",
    lanternSummary(ls).includes("The Unlit Hearth"), lanternSummary(ls));
  // Quest points alone must never claim lanterns (the old worldFlavor bug).
  s.player.questPoints = 27;
  check("quest points do not light lanterns",
    lanternState(s.player).litCount === 0
    && worldFlavor(s).label.includes("0/9"), worldFlavor(s).label);
}

// ---- Prayer vs steel: flame, count, faction, reactions differ. -------------
function heroThroughAct3(choiceId: string) {
  const s = createInitialState();
  s.player.storyQuests = {
    act1_the_unlit_hearth: done(),
    side_the_toll_takers_bell: done(),
    act1_whispers_in_the_crypt: done(),
    act1_blade_of_the_oath: done(),
    act2_rebuilding_the_sea_cutter: done(),
    act2_fall_of_embermaw: done(),
    act3_the_ninth_lantern: done(choiceId),
  } as any;
  return s;
}
{
  const prayer = heroThroughAct3("relight_with_prayer");
  const steel = heroThroughAct3("relight_with_steel");
  const p = lanternState(prayer.player);
  const st = lanternState(steel.player);
  check("act3 hand-in lights 7/9 with the chosen flame",
    p.litCount === 7 && p.ninthFlame === "prayer"
    && st.litCount === 7 && st.ninthFlame === "steel"
    && p.next?.id === "wild");
  check("ninth faction follows the choice",
    p.lanterns.find(l => l.id === "ninth")?.factionId === "lantern_keepers"
    && st.lanterns.find(l => l.id === "ninth")?.factionId === "iron_vow");
  check("flavour prints count and flame",
    worldFlavor(prayer).label.includes("7/9")
    && worldFlavor(prayer).label.includes("quiet prayer flame")
    && worldFlavor(steel).label.includes("forge flame"));
  check("priest reacts to prayer, Brian to steel",
    (npcLanternReaction("npc_priest", p) ?? "").includes("prayer")
    && npcLanternReaction("npc_priest", st) === null
    && (npcLanternReaction("npc_shopkeeper_weapons", st) ?? "").includes("forge flame")
    && npcLanternReaction("npc_shopkeeper_weapons", p) === null);
  check("town idle line carries the reaction",
    townIdleLine("npc_priest", { phase: "day", seed: 2, lantern: p })
      === npcLanternReaction("npc_priest", p));
  const topics = npcDialogueTopics("brindle_priest", "npc_priest",
    townLineContext(prayer));
  const lanternTopic = topics.find(t => t.id === "lanterns");
  check("lantern topic prints the true count and next lantern",
    !!lanternTopic && lanternTopic.label.includes("7/9")
    && lanternTopic.lines.join(" ").includes("Wild Lantern"),
    lanternTopic?.label);
  check("boss reactions differ by flame",
    (bossLanternReaction("boss_malakor", p) ?? "").includes("prayer")
    && (bossLanternReaction("boss_malakor", st) ?? "").includes("Steel")
    && bossLanternReaction("boss_malakor", lanternState(createInitialState().player)) === null);
  check("flame tints differ", flameTint("prayer").join() !== flameTint("steel").join());
  const vm = journalViewModel(prayer);
  check("journal lanterns agree with derivation",
    vm.lanterns.litCount === 7 && vm.lanternSummary.includes("7/9"));
}

// ---- All nine: summary/flavour close the loop. ------------------------------
{
  const s = heroThroughAct3("relight_with_steel");
  s.player.storyQuests["act4_sigil_of_the_wild"] = done();
  s.player.storyQuests["act5_the_ninth_oath"] = done();
  const ls = lanternState(s.player);
  check("all nine lit, no next", ls.litCount === 9 && ls.next === null
    && ls.oathLit && ls.wildLit);
  check("all-nine flavour", worldFlavor(s).label.includes("All nine lanterns burn")
    && worldFlavor(s).label.includes("forge flame"), worldFlavor(s).label);
  check("oath reaction for the villager",
    (npcLanternReaction("npc_villager", ls) ?? "").includes("All nine"));
}

// ---- Physical lanterns: mapped props exist; dark until handed in. ----------
{
  check("every tracked lantern prop stands where the map says",
    TOWN_LANTERN_PROPS.every(p => (ZONES[p.zoneId].props ?? []).some(
      prop => prop.id === p.propId && prop.tileX === p.tileX && prop.tileY === p.tileY)),
    TOWN_LANTERN_PROPS.filter(p => !(ZONES[p.zoneId].props ?? []).some(
      prop => prop.id === p.propId && prop.tileX === p.tileX && prop.tileY === p.tileY))
      .map(p => `${p.zoneId}:${p.propId}@${p.tileX},${p.tileY}`).join(";"));
  const fresh = lanternState(createInitialState().player);
  const dark = propLanternView("brindle_mainland", "street_lamp", 18, 13, fresh);
  check("hearth lamp stands dark for a fresh hero",
    !!dark && !dark.lit && dark.glowScale === 0);
  const s = createInitialState();
  s.player.storyQuests = { act1_the_unlit_hearth: done() } as any;
  const lit = propLanternView("brindle_mainland", "street_lamp", 18, 13,
    lanternState(s.player));
  const cottageWest = propLanternView("hero_cottage", "street_lamp", 10, 6,
    lanternState(s.player));
  const cottageEast = propLanternView("hero_cottage", "street_lamp", 14, 6,
    lanternState(s.player));
  check("hand-in lights the plaza lamp and the cottage west lamp only",
    !!lit?.lit && !!cottageWest?.lit && !!cottageEast && !cottageEast.lit);
  check("ordinary dressing is not a tracked lantern",
    propLanternView("brindle_mainland", "barrel", 18, 22, fresh) === null);
  const brazierFresh = propLanternView("grimjaw_lair", "blender_brazier", 9, 11, fresh);
  const brazierLit = propLanternView("grimjaw_lair", "blender_brazier", 9, 11,
    lanternState(heroThroughAct3("relight_with_steel").player));
  check("arena braziers brighten and take the flame tint",
    !!brazierFresh && !!brazierLit
    && brazierLit.glowScale > brazierFresh.glowScale
    && brazierLit.tint.join() === flameTint("steel").join());
}

// ---- Hand-in and choice chat announce the relighting. ----------------------
{
  const s = createInitialState();
  const q = questById("act1_the_unlit_hearth")!;
  s.player.storyQuests = {
    act1_the_unlit_hearth: {
      stage: 1, progress: q.objectives.map(o => o.countNeeded ?? 1),
    },
  } as any;
  for (const o of q.objectives) {
    if (o.kind === "item" && o.target) addToInventory(s.player, o.target, o.countNeeded ?? 1);
  }
  check("hearth hand-in completes", completeQuest(s, "act1_the_unlit_hearth"));
  check("hand-in chat lights the lantern with the true count",
    chatText(s).includes("Hearth Lantern is lit")
    && chatText(s).includes("1/9 lanterns burn"), chatText(s).slice(-300));

  const act3 = questById("act3_the_ninth_lantern")!;
  const steelOpt = act3.choices!.find(c => c.id === "relight_with_steel")!;
  check("choice button previews the relighting",
    choiceConsequence(steelOpt).includes("forge flame")
    && choiceConsequence(steelOpt).includes("Brindle"),
    choiceConsequence(steelOpt));
  const s2 = heroThroughAct3("relight_with_prayer");
  delete (s2.player.storyQuests as any)["act3_the_ninth_lantern"];
  s2.player.storyQuests["act3_the_ninth_lantern"] = { stage: 1, progress: [5, 1] } as any;
  check("choosing steel is recorded", chooseOption(s2, "act3_the_ninth_lantern", "relight_with_steel"));
  check("choice chat previews the flame",
    chatText(s2).includes("forge flame"), chatText(s2).slice(-300));
  check("choice alone does not light the ninth before hand-in",
    lanternState(s2.player).ninthFlame === null
    && lanternState(s2.player).litCount === 6);
}

// ---- Arena kindling: eligibility + tick integration, once per visit. -------
{
  const base = {
    litCount: 1, prayer: 0, maxPrayer: 10,
    alreadyKindledThisVisit: false, bossAliveInZone: true, nearBrazier: true,
  };
  check("kindle eligibility gates",
    canKindleArenaLantern(base)
    && !canKindleArenaLantern({ ...base, litCount: 0 })
    && !canKindleArenaLantern({ ...base, prayer: 10 })
    && !canKindleArenaLantern({ ...base, alreadyKindledThisVisit: true })
    && !canKindleArenaLantern({ ...base, bossAliveInZone: false })
    && !canKindleArenaLantern({ ...base, nearBrazier: false }));

  const s = createInitialState();
  s.player.storyQuests = {
    act1_the_unlit_hearth: done(),
    act3_the_ninth_lantern: done("relight_with_steel"),
  } as any;
  changeZone(s, "grimjaw_lair");
  s.player.tileX = 9; s.player.tileY = 12; // beside the west brazier (9,11)
  s.player.maxPrayer = 10; s.player.prayer = 0;
  s.player.hp = s.player.maxHp;
  gameTick(s);
  check("stepping beside the brazier kindles it: radiance full",
    s.player.prayer === 10 && chatText(s).includes("kindle the arena lantern"),
    `prayer=${s.player.prayer}`);
  s.player.prayer = 0;
  gameTick(s);
  check("kindling is once per visit", s.player.prayer === 0);
  changeZone(s, "brindle_mainland");
  gameTick(s);
  changeZone(s, "grimjaw_lair");
  s.player.tileX = 9; s.player.tileY = 12;
  s.player.prayer = 0;
  gameTick(s);
  check("a new visit can kindle again", s.player.prayer === 10);

  // Boss reaction on first engage, once per spawn.
  const boss = s.entities.find(e => e.type === "boss_grimjaw")!;
  s.combatTargetId = boss.id;
  s.player.tileX = 11; s.player.tileY = 11;
  s.player.maxHp = 9999; s.player.hp = 9999;
  gameTick(s);
  const reactions = s.chatLogs
    .filter(c => c.message.includes("break it on mine")).length;
  gameTick(s);
  check("boss reacts to the steel flame once on engage",
    reactions === 1
    && s.chatLogs.filter(c => c.message.includes("break it on mine")).length === 1,
    chatText(s).slice(-300));
}

// ---- Saves: the nine stay derived (no fields of their own); lane A's
// add-only carried-lantern field is the only lantern key allowed, and
// runtime kindle/reveal state never reaches the save. -------------------
{
  const s = heroThroughAct3("relight_with_prayer");
  check("save writes", saveGameState(s));
  const raw = store[SAVE_KEY] ?? "";
  const parsed = JSON.parse(raw);
  check("save carries only lane A's lantern field (nine stay derived)",
    Object.keys(parsed).filter(k => /lantern/i.test(k)).every(k => k === "lantern")
    && !raw.includes("arenaLanternKindledZone")
    && !raw.includes("lanternReveal"),
    Object.keys(parsed).filter(k => /lantern/i.test(k)).join(","));
  const loaded = loadSavedPlayerState();
  check("loaded save derives the same lantern state",
    !!loaded && lanternState(loaded as any).litCount === 7
    && lanternState(loaded as any).ninthFlame === "prayer");
  // A pre-Lane-B save shape: storyQuests only, nothing else lantern-shaped.
  const oldShape = { storyQuests: { act1_the_unlit_hearth: { stage: 1, progress: [1, 1, 1], done: true } } };
  check("old save shape derives 1/9", lanternState(oldShape as any).litCount === 1);
}

console.log(failures ? `\n${failures} FAILURE(S)` : "\nAll lantern-world checks passed.");
process.exit(failures ? 1 : 0);
