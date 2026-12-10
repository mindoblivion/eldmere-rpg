// Story quest engine: drives STORY_QUESTS / FACTIONS / CODEX_ENTRIES /
// NPC_DIALOGUE / BOUNTIES / GUILD_RANKS from storyContent.ts (content owned
// by the story sibling; this file is mechanics only).
//
// Objective semantics:
//   talk   targetId = NPC entity id or entity type; counted by storyOnTalk
//   kill   targetId = entity type or entity id; counted by storyOnKill
//   boss   same as kill (boss entity type/id)
//   collect targetId = itemId; checked live against inventory (not consumed)
//   visit  targetId = zoneId; counted by storyOnVisit, also live zone match
//   skill  targetId = skillId, count = required level; checked live
//   choice satisfied once the player picks a quest choice (chooseOption)
// All objectives progress in parallel once the quest is started. Completion
// is claimed at the giver NPC (dialog) or via completeQuest directly;
// rewards grant exactly once (done flag set before granting).

import type { GameState, PlayerState } from "./engine";
import {
  addChat, addToInventory, addXp, countItem, ensureStoryState, getSkillLevel,
} from "./engine";
import { getItem } from "./data/items";
import { soundEngine } from "./audio";
import {
  FACTIONS, STORY_QUESTS, CODEX_ENTRIES, NPC_DIALOGUE, BOUNTIES, GUILD_RANKS,
} from "./storyContent";

// ------------------------------------------------------------------ shapes
// Content contract (storyContent.ts). Inner reward/choice/bounty shapes are
// normalized defensively below so reasonable variations still work.

export interface StoryObjective {
  kind: "talk" | "kill" | "collect" | "visit" | "skill" | "boss" | "choice";
  targetId: string;
  count?: number;
  text: string;
  hint: string;
}

export interface StoryQuest {
  id: string;
  title: string;
  act: number | string;
  main: boolean;
  giverNpcId: string;
  prereqQuestId?: string;
  summary: string;
  intro: string[];
  objectives: StoryObjective[];
  completeText: string[];
  choice?: any;
  rewards: {
    coins?: number;
    xp?: any;
    items?: any;
    questPoints: number;
    faction?: any;
    title?: string;
    codexId?: string;
  };
}

const asList = (raw: any): any[] =>
  Array.isArray(raw) ? raw : raw && typeof raw === "object" ? Object.values(raw) : [];

export const allStoryQuests = (): StoryQuest[] => asList(STORY_QUESTS) as StoryQuest[];
export const storyQuestById = (id: string): StoryQuest | undefined =>
  allStoryQuests().find(q => q.id === id);
export const allFactions = (): any[] => asList(FACTIONS);
export const allCodexEntries = (): any[] => asList(CODEX_ENTRIES);
export const allBounties = (): any[] => asList(BOUNTIES);
export const allGuildRanks = (): any[] =>
  asList(GUILD_RANKS).slice().sort((a, b) => rankThreshold(a) - rankThreshold(b));

function rankThreshold(r: any): number {
  return r?.questPoints ?? r?.minQuestPoints ?? r?.points ?? r?.threshold ?? r?.requiredQuestPoints ?? 0;
}
export const rankName = (r: any): string => r?.rank ?? r?.name ?? r?.title ?? r?.id ?? "Unranked";

/** NPC dialogue lines for an entity id or type, whatever shape content uses. */
export function npcDialogueLines(entityId: string, entityType?: string): string[] {
  const raw: any = NPC_DIALOGUE as any;
  const entry = raw?.[entityId] ?? (entityType ? raw?.[entityType] : undefined);
  if (!entry) return [];
  if (typeof entry === "string") return [entry];
  if (Array.isArray(entry)) return entry.filter((l: any) => typeof l === "string");
  const lines = entry.lines ?? entry.greeting ?? entry.idle ?? entry.default ?? entry.text;
  if (typeof lines === "string") return [lines];
  if (Array.isArray(lines)) return lines.filter((l: any) => typeof l === "string");
  return [];
}

/** Dialogue topics ({label, lines}) for an entity, if content provides them. */
export function npcDialogueTopics(entityId: string, entityType?: string): { label: string; lines: string[] }[] {
  const raw: any = NPC_DIALOGUE as any;
  const entry = raw?.[entityId] ?? (entityType ? raw?.[entityType] : undefined);
  if (!entry || !Array.isArray(entry.topics)) return [];
  return entry.topics.filter((t: any) => t && typeof t.label === "string" && Array.isArray(t.lines));
}

// ------------------------------------------------------------- quest state

export type QuestStatus = "locked" | "available" | "active" | "ready" | "done";

export function questStatus(state: GameState, quest: StoryQuest): QuestStatus {
  ensureStoryState(state.player);
  const st = state.player.storyQuests[quest.id];
  if (st?.done) return "done";
  if (st) return canComplete(state, quest.id) ? "ready" : "active";
  if (quest.prereqQuestId) {
    const pre = quest.prereqQuestId;
    const done = state.player.storyQuests[pre]?.done || (state.player.quests?.[pre] ?? 0) >= 100;
    if (!done) return "locked";
  }
  return "available";
}

export function availableQuests(state: GameState): StoryQuest[] {
  return allStoryQuests().filter(q => questStatus(state, q) === "available");
}

/** Quests (available/active/ready) tied to one NPC, matched by id or type. */
export function questsForNpc(state: GameState, entityId: string, entityType?: string) {
  const mine = (q: StoryQuest) => q.giverNpcId === entityId || (!!entityType && q.giverNpcId === entityType);
  const all = allStoryQuests().filter(mine);
  return {
    available: all.filter(q => questStatus(state, q) === "available"),
    active: all.filter(q => questStatus(state, q) === "active"),
    ready: all.filter(q => questStatus(state, q) === "ready"),
  };
}

export function startQuest(state: GameState, questId: string): boolean {
  ensureStoryState(state.player);
  const quest = storyQuestById(questId);
  if (!quest || questStatus(state, quest) !== "available") return false;
  state.player.storyQuests[questId] = {
    stage: 0,
    progress: quest.objectives.map(() => 0),
  };
  if (quest.main || !state.player.storyTrackedQuestId) {
    state.player.storyTrackedQuestId = questId;
  }
  addChat(state, `📜 Quest Started: ${quest.title}`, "#FFD700");
  const first = quest.objectives[0];
  if (first) addChat(state, `🎯 ${first.text}`, "#00E5FF");
  return true;
}

export interface ObjectiveProgress {
  objective: StoryObjective;
  current: number;
  needed: number;
  done: boolean;
}

export function objectiveProgress(state: GameState, quest: StoryQuest): ObjectiveProgress[] {
  ensureStoryState(state.player);
  const st = state.player.storyQuests[quest.id];
  return quest.objectives.map((objective, i) => {
    const needed = objective.count ?? 1;
    let current = st?.progress?.[i] ?? 0;
    if (objective.kind === "collect") current = countItem(state.player, objective.targetId);
    else if (objective.kind === "skill") current = getSkillLevel(state.player, objective.targetId);
    else if (objective.kind === "visit" && state.zoneId === objective.targetId) current = Math.max(current, needed);
    else if (objective.kind === "choice" && st?.choiceId) current = Math.max(current, needed);
    if (st?.done) current = Math.max(current, needed);
    return { objective, current: Math.min(current, needed), needed, done: current >= needed };
  });
}

function syncStage(state: GameState, quest: StoryQuest) {
  const st = state.player.storyQuests[quest.id];
  if (st) st.stage = objectiveProgress(state, quest).filter(o => o.done).length;
}

/** Choice options normalized: [{id,label,faction?,rep?}] or []. */
export function choiceOptions(quest: StoryQuest): { id: string; label: string; faction?: any; rep?: number; resultText?: string }[] {
  const c: any = quest.choice;
  if (!c) return [];
  const opts = Array.isArray(c) ? c : c.options ?? c.choices ?? [];
  return asList(opts).map((o: any, i: number) =>
    typeof o === "string"
      ? { id: o, label: o }
      : { id: o.id ?? `choice_${i}`, label: o.label ?? o.text ?? o.id ?? `Option ${i + 1}`,
          faction: o.faction ?? o.factionId, rep: o.rep ?? o.reputation ?? o.factionDelta, resultText: o.resultText });
}
export const choicePrompt = (quest: StoryQuest): string | null =>
  !quest.choice || Array.isArray(quest.choice) ? null : quest.choice.prompt ?? quest.choice.text ?? null;

export function canComplete(state: GameState, questId: string): boolean {
  const quest = storyQuestById(questId);
  if (!quest) return false;
  ensureStoryState(state.player);
  const st = state.player.storyQuests[questId];
  if (!st || st.done) return false;
  if (choiceOptions(quest).length > 0 && !st.choiceId) return false;
  return objectiveProgress(state, quest).every(o => o.done);
}

/** Record a quest choice (once). Applies any faction rep the option carries. */
export function chooseOption(state: GameState, questId: string, choiceId: string): boolean {
  ensureStoryState(state.player);
  const quest = storyQuestById(questId);
  const st = state.player.storyQuests[questId];
  if (!quest || !st || st.done || st.choiceId) return false;
  const opt = choiceOptions(quest).find(o => o.id === choiceId);
  if (!opt) return false;
  st.choiceId = choiceId;
  quest.objectives.forEach((o, i) => {
    if (o.kind === "choice") st.progress[i] = Math.max(st.progress[i] ?? 0, o.count ?? 1);
  });
  if (opt.resultText) addChat(state, opt.resultText, "#E0D7FF");
  if (opt.faction) applyFactionReward(state, opt.faction, opt.rep);
  addChat(state, `🧭 ${quest.title}: you chose “${opt.label}”.`, "#E040FB");
  syncStage(state, quest);
  return true;
}

// ------------------------------------------------------------------ rewards

function xpRewards(xp: any): { skill: string; amount: number }[] {
  if (!xp) return [];
  if (Array.isArray(xp)) return xp.map((e: any) => ({ skill: e.skill ?? e.skillId ?? e.id, amount: e.amount ?? e.xp ?? 0 })).filter(e => e.skill && e.amount > 0);
  if (typeof xp === "object") {
    if (xp.skill || xp.skillId) return [{ skill: xp.skill ?? xp.skillId, amount: xp.amount ?? xp.xp ?? 0 }];
    return Object.entries(xp).map(([skill, amount]) => ({ skill, amount: amount as number })).filter(e => typeof e.amount === "number" && e.amount > 0);
  }
  return [];
}

function itemRewards(items: any): { itemId: string; qty: number }[] {
  if (!items) return [];
  return asList(items).map((e: any) =>
    typeof e === "string"
      ? { itemId: e, qty: 1 }
      : { itemId: e.itemId ?? e.id, qty: e.qty ?? e.count ?? e.amount ?? 1 },
  ).filter(e => e.itemId && e.qty > 0);
}

function applyFactionReward(state: GameState, faction: any, amount?: number) {
  const p = state.player;
  const grants: [string, number][] = [];
  if (typeof faction === "string") grants.push([faction, amount ?? 25]);
  else if (Array.isArray(faction)) {
    for (const f of faction) {
      if (f && typeof f === "object") grants.push([f.factionId ?? f.id, f.delta ?? f.amount ?? f.rep ?? amount ?? 25]);
    }
  } else if (faction && typeof faction === "object") {
    if (faction.id || faction.factionId) grants.push([faction.id ?? faction.factionId, faction.delta ?? faction.amount ?? faction.rep ?? amount ?? 25]);
    else for (const [id, v] of Object.entries(faction)) if (typeof v === "number") grants.push([id, v]);
  }
  for (const [id, rep] of grants) {
    p.factionRep[id] = (p.factionRep[id] ?? 0) + rep;
    const name = allFactions().find(f => f.id === id)?.name ?? id;
    addChat(state, `🤝 ${name} reputation ${rep >= 0 ? "+" : ""}${rep} (${reputationTier(p.factionRep[id])})`, "#00E5FF");
  }
}

function grantItem(state: GameState, itemId: string, qty: number) {
  if (!addToInventory(state.player, itemId, qty)) {
    // Inventory full: bank it rather than lose a quest reward.
    state.player.bank[itemId] = (state.player.bank[itemId] ?? 0) + qty;
    addChat(state, `🎒 Inventory full — ${qty}x ${getItem(itemId).name} sent to your bank.`, "#FF9800");
  }
}

export function completeQuest(state: GameState, questId: string, choiceId?: string): boolean {
  ensureStoryState(state.player);
  const quest = storyQuestById(questId);
  const st = state.player.storyQuests[questId];
  if (!quest || !st || st.done) return false; // idempotent: rewards grant once
  if (choiceId && !st.choiceId) chooseOption(state, questId, choiceId);
  if (!canComplete(state, questId)) return false;

  st.done = true; // set before granting so re-entry can never double-pay
  st.stage = quest.objectives.length;
  const p = state.player;
  const r = quest.rewards ?? ({} as StoryQuest["rewards"]);
  if (r.coins) grantItem(state, "coins", r.coins);
  for (const { skill, amount } of xpRewards(r.xp)) addXp(p, skill, amount); // incl. new skills
  for (const { itemId, qty } of itemRewards(r.items)) grantItem(state, itemId, qty);
  const qp = r.questPoints ?? 0;
  p.questPoints = (p.questPoints ?? 0) + qp;
  if (r.faction) applyFactionReward(state, r.faction);
  if (r.title && !p.titles.includes(r.title)) {
    p.titles.push(r.title);
    if (!p.activeTitle) p.activeTitle = r.title;
    addChat(state, `👑 Title unlocked: ${r.title}`, "#FFD700");
  }
  if (r.codexId) unlockCodex(state, r.codexId);
  if (p.storyTrackedQuestId === questId) p.storyTrackedQuestId = null;
  p.storyToast = { title: quest.title, at: Date.now() };
  addChat(state, `🎉 Quest Complete: ${quest.title}!${qp ? ` (+${qp} Quest Point${qp === 1 ? "" : "s"})` : ""}`, "#00FF44");
  try { soundEngine.playQuestCompleteFanfare(); } catch { /* audio optional headless */ }
  return true;
}

export function unlockCodex(state: GameState, codexId: string): boolean {
  ensureStoryState(state.player);
  if (state.player.codexUnlocked.includes(codexId)) return false;
  state.player.codexUnlocked.push(codexId);
  const entry = allCodexEntries().find(e => e.id === codexId);
  addChat(state, `📖 Codex unlocked: ${entry?.title ?? codexId}`, "#E040FB");
  return true;
}

export function setActiveTitle(state: GameState, title: string | null): boolean {
  ensureStoryState(state.player);
  if (title !== null && !state.player.titles.includes(title)) return false;
  state.player.activeTitle = title;
  return true;
}

// -------------------------------------------------------------------- hooks

function bumpObjectives(state: GameState, kind: string, targetIds: string[]) {
  ensureStoryState(state.player);
  for (const quest of allStoryQuests()) {
    const st = state.player.storyQuests[quest.id];
    if (!st || st.done) continue;
    let changed = false;
    quest.objectives.forEach((o, i) => {
      const matchesKind = o.kind === kind || (kind === "kill" && o.kind === "boss");
      if (matchesKind && targetIds.includes(o.targetId)) {
        const needed = o.count ?? 1;
        const before = st.progress[i] ?? 0;
        if (before < needed) {
          st.progress[i] = before + 1;
          changed = true;
          if (st.progress[i] >= needed) addChat(state, `✅ ${quest.title}: ${o.text}`, "#00FF80");
          else if (needed > 1) addChat(state, `🎯 ${quest.title}: ${o.text} (${st.progress[i]}/${needed})`, "#00E5FF");
        }
      }
    });
    if (changed) {
      syncStage(state, quest);
      if (canComplete(state, quest.id)) {
        addChat(state, `📜 ${quest.title} is ready — return to the quest giver to complete it.`, "#FFD700");
      }
    }
  }
}

/** Kill hook: wired in engine.handleNpcDeath. entityType + entity id both match. */
export function storyOnKill(state: GameState, entityType: string, entityId?: string) {
  bumpObjectives(state, "kill", entityId ? [entityType, entityId] : [entityType]);
  // Bounties share the kill stream.
  ensureStoryState(state.player);
  for (const bounty of allBounties()) {
    const bs = state.player.bounties[bounty.id];
    if (!bs || bs.done || bs.claimed) continue;
    const target = bounty.targetId ?? bounty.entityType ?? bounty.monsterType ?? bounty.npcId;
    if (target !== entityType && target !== entityId) continue;
    bs.progress++;
    const needed = bounty.count ?? bounty.killCount ?? 1;
    if (bs.progress >= needed) {
      bs.done = true;
      addChat(state, `🏹 Bounty complete: ${bounty.title ?? bounty.name ?? bounty.id} — claim it at the Town Guard.`, "#FFD700");
    } else {
      addChat(state, `🏹 Bounty: ${bs.progress}/${needed} ${bounty.title ?? bounty.name ?? ""}`, "#00E5FF");
    }
  }
}

/** Talk hook: wired in Dialogs NpcDialog mount (covers shop/bank NPCs too). */
export function storyOnTalk(state: GameState, entityId: string, entityType?: string) {
  bumpObjectives(state, "talk", entityType ? [entityId, entityType] : [entityId]);
}

/** Visit hook: wired in engine.changeZone. */
export function storyOnVisit(state: GameState, zoneId: string) {
  bumpObjectives(state, "visit", [zoneId]);
}

// ------------------------------------------------------------------ bounties

export function bountyStatus(state: GameState, bounty: any): "available" | "active" | "ready" | "claimed" {
  ensureStoryState(state.player);
  const bs = state.player.bounties[bounty.id];
  if (!bs) return "available";
  if (bs.claimed) return "claimed";
  return bs.done ? "ready" : "active";
}

export function acceptBounty(state: GameState, bountyId: string): boolean {
  ensureStoryState(state.player);
  const bounty = allBounties().find(b => b.id === bountyId);
  if (!bounty) return false;
  const bs = state.player.bounties[bountyId];
  if (bs && !bs.claimed) return false;
  if (bs?.claimed && bounty.repeatable === false) return false;
  state.player.bounties[bountyId] = { progress: 0 };
  addChat(state, `🏹 Bounty accepted: ${bounty.title ?? bounty.name ?? bountyId}`, "#FFD700");
  return true;
}

export function completeBounty(state: GameState, bountyId: string): boolean {
  ensureStoryState(state.player);
  const bounty = allBounties().find(b => b.id === bountyId);
  const bs = state.player.bounties[bountyId];
  if (!bounty || !bs || bs.claimed || !bs.done) return false;
  bs.claimed = true; // once only; repeatable bounties re-accept to reset
  const r = bounty.rewards ?? bounty.reward ?? {};
  const coins = r.coins ?? bounty.coins ?? bounty.rewardCoins;
  if (coins) grantItem(state, "coins", coins);
  for (const { skill, amount } of xpRewards(r.xp ?? bounty.xp)) addXp(state.player, skill, amount);
  for (const { itemId, qty } of itemRewards(r.items ?? bounty.items)) grantItem(state, itemId, qty);
  if (r.faction ?? bounty.faction) applyFactionReward(state, r.faction ?? bounty.faction);
  addChat(state, `🎉 Bounty claimed: ${bounty.title ?? bounty.name ?? bountyId}${coins ? ` (+${coins} coins)` : ""}`, "#00FF44");
  try { soundEngine.playQuestCompleteFanfare(); } catch { /* audio optional */ }
  return true;
}

// ------------------------------------------------------- factions / guild

export function reputationTier(rep: number): string {
  if (rep >= 300) return "Revered";
  if (rep >= 150) return "Honored";
  if (rep >= 50) return "Friendly";
  if (rep >= 0) return "Neutral";
  if (rep >= -50) return "Unfriendly";
  return "Hostile";
}

/** Guild rank derived from quest points (never stored, so it can't drift). */
export function guildRank(player: PlayerState): { current: any | null; next: any | null; questPoints: number } {
  const qp = player.questPoints ?? 0;
  const ranks = allGuildRanks();
  let current: any = null;
  let next: any = null;
  for (const r of ranks) {
    if (qp >= rankThreshold(r)) current = r;
    else { next = r; break; }
  }
  return { current, next, questPoints: qp };
}

// ------------------------------------------------------------ inn + flavor

export const INN_REST_COST = 15;

/** Rest at the inn: full HP/prayer/run/spec for a small coin fee; dawn breaks. */
export function restAtInn(state: GameState, cost: number = INN_REST_COST): boolean {
  ensureStoryState(state.player);
  const p = state.player;
  if (p.hp >= p.maxHp && p.prayer >= p.maxPrayer && p.runEnergy >= 100) {
    addChat(state, "🛏️ You are already fully rested.", "#AAA");
    return false;
  }
  if (cost > 0) {
    if (countItem(p, "coins") < cost) {
      addChat(state, `🛏️ A night at the inn costs ${cost} coins — you cannot afford it.`, "#FF9800");
      return false;
    }
    // coins are stackable; remove via inventory slot directly
    const slot = p.inventory.find(s => s?.itemId === "coins");
    if (slot) { slot.amount -= cost; if (slot.amount <= 0) p.inventory[p.inventory.indexOf(slot)] = null; }
  }
  p.hp = p.maxHp;
  p.prayer = p.maxPrayer;
  p.runEnergy = 100;
  p.specEnergy = 100;
  // Advance the cosmetic clock to the next dawn.
  const cycle = DAY_CYCLE_TICKS;
  const now = flavorTick(state);
  p.clockOffsetTicks = (p.clockOffsetTicks ?? 0) + ((cycle - (now % cycle)) % cycle) + Math.floor(cycle * 0.25);
  addChat(state, `🛏️ You rest at the inn${cost ? ` (-${cost} coins)` : ""} and wake refreshed at dawn.`, "#00FF80");
  return true;
}

export const DAY_CYCLE_TICKS = 2400; // 24 min at 600ms ticks; cosmetic only
const WEATHERS = [
  { name: "Clear", icon: "☀️" }, { name: "Clear", icon: "☀️" },
  { name: "Overcast", icon: "☁️" }, { name: "Rain", icon: "🌧️" },
  { name: "Fog", icon: "🌫️" }, { name: "Windy", icon: "💨" },
];

function flavorTick(state: GameState): number {
  const storyDone = Object.values(state.player.storyQuests ?? {}).filter(q => q.done).length;
  // Time-based, nudged by story progress so the world visibly moves on.
  return state.tick + (state.player.clockOffsetTicks ?? 0) + storyDone * 300;
}

export function worldFlavor(state: GameState): { phase: string; icon: string; weather: string; weatherIcon: string; label: string } {
  const t = flavorTick(state);
  const fracDay = (t % DAY_CYCLE_TICKS) / DAY_CYCLE_TICKS;
  const phase = fracDay < 0.25 ? "Night" : fracDay < 0.35 ? "Dawn" : fracDay < 0.75 ? "Day" : fracDay < 0.85 ? "Dusk" : "Night";
  const icon = phase === "Day" ? "☀️" : phase === "Dawn" ? "🌅" : phase === "Dusk" ? "🌇" : "🌙";
  const day = Math.floor(t / DAY_CYCLE_TICKS);
  const w = WEATHERS[Math.abs((day * 2654435761) % WEATHERS.length)];
  return { phase, icon, weather: w.name, weatherIcon: w.icon, label: `${icon} ${phase} · ${w.icon} ${w.name}` };
}

// ---------------------------------------------------------- journal / tracker

export function rewardsText(quest: StoryQuest): string {
  const r = quest.rewards ?? ({} as StoryQuest["rewards"]);
  const parts: string[] = [];
  if (r.questPoints) parts.push(`+${r.questPoints} QP`);
  if (r.coins) parts.push(`${r.coins} coins`);
  for (const { skill, amount } of xpRewards(r.xp)) parts.push(`${amount} ${skill} XP`);
  for (const { itemId, qty } of itemRewards(r.items)) parts.push(`${qty}x ${getItem(itemId).name}`);
  if (r.title) parts.push(`Title: ${r.title}`);
  if (r.codexId) parts.push("Codex entry");
  return parts.join(" • ") || "—";
}

export function journalViewModel(state: GameState) {
  ensureStoryState(state.player);
  const questRow = (quest: StoryQuest) => ({
    quest,
    status: questStatus(state, quest),
    objectives: objectiveProgress(state, quest),
    rewards: rewardsText(quest),
    tracked: state.player.storyTrackedQuestId === quest.id,
    choiceId: state.player.storyQuests[quest.id]?.choiceId,
  });
  const quests = allStoryQuests();
  return {
    main: quests.filter(q => q.main).map(questRow),
    side: quests.filter(q => !q.main).map(questRow),
    codex: allCodexEntries().map((entry: any) => ({
      entry,
      unlocked: state.player.codexUnlocked.includes(entry.id),
    })),
    factions: allFactions().map((faction: any) => {
      const rep = state.player.factionRep[faction.id] ?? 0;
      return { faction, rep, tier: reputationTier(rep) };
    }),
    titles: state.player.titles,
    activeTitle: state.player.activeTitle ?? null,
    guild: guildRank(state.player),
    bounties: allBounties().map((bounty: any) => ({
      bounty,
      status: bountyStatus(state, bounty),
      progress: state.player.bounties[bounty.id]?.progress ?? 0,
      needed: bounty.count ?? bounty.killCount ?? 1,
    })),
  };
}

export function trackQuest(state: GameState, questId: string | null) {
  ensureStoryState(state.player);
  state.player.storyTrackedQuestId = questId;
}

export interface TrackerObjective { text: string; targetEntityId: string | null; hint: string; questId: string }

/**
 * Story objective for the HUD tracker. Priority (see quests.combinedObjective):
 * tracked story quest > legacy mainland quest > any active story quest >
 * next available main quest.
 */
export function storyTrackerObjective(state: GameState): TrackerObjective | null {
  ensureStoryState(state.player);
  const quests = allStoryQuests();
  const active = quests.filter(q => ["active", "ready"].includes(questStatus(state, q)));
  const tracked = active.find(q => q.id === state.player.storyTrackedQuestId);
  const pick = tracked ?? active.find(q => q.main) ?? active[0];
  if (pick) {
    if (questStatus(state, pick) === "ready") {
      return { text: `Return to complete: ${pick.title}`, targetEntityId: pick.giverNpcId, hint: "Quest giver", questId: pick.id };
    }
    const next = objectiveProgress(state, pick).find(o => !o.done);
    if (next) {
      const countable = next.needed > 1 && next.objective.kind !== "skill";
      return {
        text: `${pick.title}: ${next.objective.text}${countable ? ` (${next.current}/${next.needed})` : ""}`,
        targetEntityId: ["talk", "kill", "boss"].includes(next.objective.kind) ? next.objective.targetId : null,
        hint: next.objective.hint,
        questId: pick.id,
      };
    }
  }
  const nextMain = quests.find(q => q.main && questStatus(state, q) === "available");
  if (nextMain) {
    return { text: `Begin: ${nextMain.title}`, targetEntityId: nextMain.giverNpcId, hint: nextMain.summary, questId: nextMain.id };
  }
  return null;
}
