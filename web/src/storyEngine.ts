// Story, Dialogue & Codex Engine for Eldmere: The Ninth Oath
import type { GameState, PlayerState } from "./engine";
import { addChat, addToInventory, addXp } from "./engine";
import { soundEngine } from "./audio";

export const INN_REST_COST = 10;

export interface StoryObjective {
  text: string;
  kind?: "kill" | "visit" | "talk" | "item" | "skill";
  target?: string;
  countNeeded?: number;
  hint?: string;
}

export interface StoryQuest {
  id: string;
  act: number;
  title: string;
  main: boolean;
  summary: string;
  giverNpc: string;
  objectives: StoryObjective[];
  rewardCoins: number;
  rewardXpSkill?: string;
  rewardXpAmount?: number;
  rewardItem?: string;
  rewardTitle?: string;
  qp: number;
}

export const STORY_QUESTS: StoryQuest[] = [
  // ACT 1: The Cold Hearth of Brindle
  {
    id: "act1_the_unlit_hearth",
    act: 1,
    title: "The Unlit Hearth",
    main: true,
    summary: "The town hearth in Brindle is growing dim. Head Cook Bram needs prime ingredients to fuel the tavern fire and feed the incoming refugees.",
    giverNpc: "npc_cook",
    objectives: [
      { text: "Collect Top-quality Flour from the mill bin", kind: "item", target: "top_quality_flour", countNeeded: 1, hint: "North-West Bakery" },
      { text: "Collect a Super-fresh Egg from the roost", kind: "item", target: "super_fresh_egg", countNeeded: 1, hint: "South-East Chicken coop" },
      { text: "Collect Fresh Milk from the meadow cow", kind: "item", target: "fresh_milk", countNeeded: 1, hint: "South-West Pasture" },
    ],
    rewardCoins: 500,
    rewardXpSkill: "cooking",
    rewardXpAmount: 650,
    rewardTitle: "Hearthtender of Brindle",
    qp: 1,
  },
  {
    id: "act1_whispers_in_the_crypt",
    act: 1,
    title: "Whispers in the Crypt",
    main: true,
    summary: "Father Joshua warns that the Restless Spirit of Warden Sella wanders the graveyard because her burial sigil was plundered by Crypt Reavers.",
    giverNpc: "npc_priest",
    objectives: [
      { text: "Equip Ghostspeak Amulet and speak with Father Joshua", kind: "talk", target: "npc_priest", countNeeded: 1, hint: "Village Chapel" },
      { text: "Venture into the Graveyard Crypt and retrieve the Golden Skull", kind: "item", target: "golden_skull", countNeeded: 1, hint: "Skeleton Crypt Entrance" },
      { text: "Return the skull to Sella's spirit in the graveyard", kind: "talk", target: "npc_ghost", countNeeded: 1, hint: "North Graveyard" },
    ],
    rewardCoins: 1200,
    rewardXpSkill: "prayer",
    rewardXpAmount: 1250,
    rewardItem: "prayer_potion_4",
    rewardTitle: "Warden's Respite",
    qp: 1,
  },
  {
    id: "act1_blade_of_the_oath",
    act: 1,
    title: "Blade of the Ninth Oath",
    main: true,
    summary: "Guildmaster Brian recognizes the dormant flame in your soul. Forge your first bronze armament and prove your mettle against the cellar rat.",
    giverNpc: "npc_shopkeeper_weapons",
    objectives: [
      { text: "Defeat 5 Goblins south of Brindle Village", kind: "kill", target: "goblin", countNeeded: 5, hint: "Southern Plains" },
      { text: "Defeat the Giant Rat in the training cellar", kind: "kill", target: "giant_rat", countNeeded: 1, hint: "Starter Cellar" },
    ],
    rewardCoins: 800,
    rewardXpSkill: "attack",
    rewardXpAmount: 800,
    rewardItem: "bronze_scimitar",
    rewardTitle: "Squire of the Ninth Oath",
    qp: 1,
  },

  // ACT 2: Ash and Ember
  {
    id: "act2_rebuilding_the_sea_cutter",
    act: 2,
    title: "The Sea Wraith's Call",
    main: true,
    summary: "Captain Bram's coastal cutter was battered by volcanic storm winds. Bring planks and nails to make her seaworthy.",
    giverNpc: "npc_captain_bram",
    objectives: [
      { text: "Supply 3 Oak Planks to Captain Bram", kind: "item", target: "plank_oak", countNeeded: 3, hint: "Woodcutting & Sawmill" },
      { text: "Supply 10 Steel Nails to Captain Bram", kind: "item", target: "steel_nails", countNeeded: 10, hint: "Smithing Anvil" },
      { text: "Equip an Anti-Dragon or Dragonscale Shield", kind: "item", target: "anti_dragon_shield", countNeeded: 1, hint: "Guildmaster Brian" },
    ],
    rewardCoins: 2500,
    rewardXpSkill: "construction",
    rewardXpAmount: 2000,
    rewardTitle: "Navigator of the Straits",
    qp: 2,
  },
  {
    id: "act2_fall_of_embermaw",
    act: 2,
    title: "Embermaw's Caldera",
    main: true,
    summary: "Sail across the boiling strait to Cindervale Isle and face the fire-breathing Cinderwyrm Embermaw to reclaim the Second Lantern.",
    giverNpc: "npc_captain_bram",
    objectives: [
      { text: "Sail to Cindervale Isle aboard the Sea Wraith", kind: "visit", target: "cindervale_isle", countNeeded: 1, hint: "Eastern Port Dock" },
      { text: "Slay Cinderwyrm Embermaw inside the Dragon Crypt", kind: "kill", target: "boss_elvarg", countNeeded: 1, hint: "Cindervale Caldera" },
    ],
    rewardCoins: 10000,
    rewardXpSkill: "strength",
    rewardXpAmount: 18500,
    rewardItem: "dragon_scimitar",
    rewardTitle: "Bane of the Cinderwyrm",
    qp: 3,
  },

  // ACT 3: The Unlit Way
  {
    id: "act3_the_ninth_lantern",
    act: 3,
    title: "The Ninth Lantern Ignited",
    main: true,
    summary: "Conquer the Trials of the Deep in the Sunken Crypts and relight the Ninth Lantern of Eldmere.",
    giverNpc: "npc_shopkeeper_weapons",
    objectives: [
      { text: "Overcome Wave 5 in the Ember Caves", kind: "kill", target: "tz_kek", countNeeded: 3, hint: "Ember Caves" },
      { text: "Slay Skeleton Warlord Malakor in the Deep Crypt", kind: "kill", target: "boss_malakor", countNeeded: 1, hint: "Graveyard Crypt" },
    ],
    rewardCoins: 25000,
    rewardXpSkill: "defence",
    rewardXpAmount: 25000,
    rewardItem: "oath_sigil_hearth",
    rewardTitle: "Grandmaster of Eldmere",
    qp: 5,
  },
];

export const CODEX_ENTRIES = [
  { id: "codex_ninth_oath", title: "The Ninth Oath", category: "Lore", body: "The Ninth Oath is sworn without a lantern. While eight lanterns guide the great cities of Eldmere, the Ninth is carried only by lone wanderers who step into darkness to kindle forgotten sparks." },
  { id: "codex_brindle", title: "Brindle Village", category: "Geography", body: "A bustling coastal settlement built of rough pine and granite cobbles. It is famous for its lively tavern hearth and the ancient stone chapel dedicated to the fallen wardens." },
  { id: "codex_cindervale", title: "Cindervale Archipelago", category: "Geography", body: "A volcanic island chain shrouded in sulphur smoke. Ancient draconic beasts nest in its calderas, guarding the igneous ruins of the Second Kingdom." },
  { id: "codex_sigils", title: "Lantern Sigils", category: "Magic", body: "Forged by ancient stonewrights and imbued with oathlight. Equipping a sigil allows the squire to channel divine warmth, deflect blades, and purge spectral curses." },
];

export const FACTIONS = [
  { id: "lantern_keepers", name: "The Lantern Keepers", emoji: "🕯️", description: "Scholars, priests, and torchbearers dedicated to relighting the sacred beacons across Eldmere." },
  { id: "iron_vow", name: "The Iron Vow", emoji: "⚒️", description: "Guildmasters, smiths, and frontline knights sworn to forge unbreakable steel against the tide of shadow." },
  { id: "sylvan_concord", name: "The Sylvan Concord", emoji: "🌿", description: "Rangers and herbalists safeguarding the ancient whisperwoods and living beasts." },
];

export const BOUNTIES = [
  { id: "bounty_goblins", title: "Curb the Goblin Scavengers", description: "Roving goblins are raiding grain wagons outside Brindle.", targetId: "goblin", needed: 10, rewardCoins: 800 },
  { id: "bounty_skeletons", title: "Silence the Crypt Skeletons", description: "Restless bones stir in the northern graveyard.", targetId: "skeleton", needed: 8, rewardCoins: 1500 },
  { id: "bounty_cave_bats", title: "Clear Cave Swarms", description: "Venomous bats roost along subterranean ore veins.", targetId: "cave_bat", needed: 12, rewardCoins: 1200 },
  { id: "bounty_grimjaw", title: "Wanted: Warlord Grimjaw", description: "Slay the marauding goblin warlord deep in his lair.", targetId: "boss_grimjaw", needed: 1, rewardCoins: 4500 },
  { id: "bounty_malakor", title: "Purge Malakor the Deathless", description: "Lay the cursed skeletal warlord to eternal rest.", targetId: "boss_malakor", needed: 1, rewardCoins: 6000 },
];

export function worldFlavor(state: GameState): { label: string } {
  const qp = state.player.questPoints ?? 0;
  if (qp >= 5) return { label: "✨ The Ninth Lantern radiates warmly across Eldmere." };
  if (qp >= 2) return { label: "🕯️ The Lantern of Brindle glows bright against the mist." };
  return { label: "🌫️ A cool autumn wind whispers through Brindle Plaza." };
}

export function guildRank(player: PlayerState): {
  current: { id: string; title: string; questPoints: number };
  next: { id: string; title: string; questPoints: number } | null;
} {
  const qp = player.questPoints ?? 0;
  if (qp >= 10) {
    return {
      current: { id: "grandmaster", title: "Grandmaster of Eldmere", questPoints: 10 },
      next: null,
    };
  }
  if (qp >= 5) {
    return {
      current: { id: "knight", title: "Knight of the Lantern Watch", questPoints: 5 },
      next: { id: "grandmaster", title: "Grandmaster of Eldmere", questPoints: 10 },
    };
  }
  return {
    current: { id: "squire", title: "Squire of the Ninth Oath", questPoints: 0 },
    next: { id: "knight", title: "Knight of the Lantern Watch", questPoints: 5 },
  };
}

export function rankName(rank: any): string {
  if (!rank) return "Adventurer";
  if (typeof rank === "string") return rank;
  return rank.title ?? rank.name ?? rank.id ?? "Squire of the Ninth Oath";
}

export function questsForNpc(state: GameState, npcType: string): { available: StoryQuest[]; active: StoryQuest[]; ready: StoryQuest[] } {
  const available: StoryQuest[] = [];
  const active: StoryQuest[] = [];
  const ready: StoryQuest[] = [];

  for (const q of STORY_QUESTS) {
    if (q.giverNpc !== npcType) continue;
    const progress = state.player.storyQuests?.[q.id];
    if (progress?.done) continue;

    if (!progress || progress.stage === 0) {
      available.push(q);
    } else if (canComplete(state, q.id)) {
      ready.push(q);
    } else {
      active.push(q);
    }
  }

  return { available, active, ready };
}

export function startQuest(state: GameState, questId: string): void {
  const player = state.player;
  if (!player.storyQuests) player.storyQuests = {};
  if (!player.storyQuests[questId]) {
    player.storyQuests[questId] = { stage: 1, progress: [0, 0, 0, 0] };
  } else {
    player.storyQuests[questId].stage = 1;
  }
  const q = STORY_QUESTS.find(sq => sq.id === questId);
  if (q) {
    addChat(state, `📜 Quest Started: ${q.title}!`, "#FFD700");
    soundEngine.playLevelUpJingle();
  }
}

export function canComplete(state: GameState, questId: string): boolean {
  const q = STORY_QUESTS.find(sq => sq.id === questId);
  if (!q) return false;
  const progress = state.player.storyQuests?.[questId];
  if (!progress || progress.done) return false;

  for (let i = 0; i < q.objectives.length; i++) {
    const obj = q.objectives[i];
    const cur = progress.progress[i] ?? 0;
    const needed = obj.countNeeded ?? 1;

    if (obj.kind === "item" && obj.target) {
      let count = 0;
      for (const slot of state.player.inventory) {
        if (slot && slot.itemId === obj.target) count += slot.amount;
      }
      if (count < needed) return false;
    } else if (cur < needed) {
      return false;
    }
  }
  return true;
}

export function completeQuest(state: GameState, questId: string): boolean {
  const q = STORY_QUESTS.find(sq => sq.id === questId);
  if (!q || !canComplete(state, questId)) return false;
  const player = state.player;

  // Consume quest items if needed
  for (const obj of q.objectives) {
    if (obj.kind === "item" && obj.target) {
      let remaining = obj.countNeeded ?? 1;
      for (let idx = 0; idx < player.inventory.length; idx++) {
        const slot = player.inventory[idx];
        if (slot && slot.itemId === obj.target) {
          const take = Math.min(remaining, slot.amount);
          slot.amount -= take;
          remaining -= take;
          if (slot.amount <= 0) player.inventory[idx] = null;
          if (remaining <= 0) break;
        }
      }
    }
  }

  // Mark done
  player.storyQuests[questId].done = true;
  player.questPoints = (player.questPoints ?? 0) + q.qp;

  if (q.rewardCoins) addToInventory(player, "coins", q.rewardCoins);
  if (q.rewardItem) addToInventory(player, q.rewardItem, 1);
  if (q.rewardXpSkill && q.rewardXpAmount) addXp(player, q.rewardXpSkill, q.rewardXpAmount);

  if (q.rewardTitle && !player.titles.includes(q.rewardTitle)) {
    player.titles.push(q.rewardTitle);
    player.activeTitle = q.rewardTitle;
    addChat(state, `👑 NEW TITLE UNLOCKED: "${q.rewardTitle}"!`, "#E040FB");
  }

  // Award faction rep
  if (!player.factionRep) player.factionRep = {};
  player.factionRep["lantern_keepers"] = (player.factionRep["lantern_keepers"] ?? 0) + 150;

  // Transient toast
  player.storyToast = { title: q.title, at: Date.now() };

  soundEngine.playLevelUpJingle();
  addChat(state, `🎉 QUEST COMPLETE: ${q.title}! (+${q.qp} QP)`, "#00FF80");
  return true;
}

export function chooseOption(_state: GameState, _questId: string, _optId: string) {}
export function choiceOptions(_state: GameState, _questId: string) { return []; }
export function choicePrompt(_state: GameState, _questId: string) { return null; }
export function objectiveProgress(state: GameState, questId: string, objIndex: number): number {
  return state.player.storyQuests?.[questId]?.progress?.[objIndex] ?? 0;
}

export function npcDialogueLines(npcType: string, state: GameState): string[] {
  switch (npcType) {
    case "npc_cook":
      return [
        "Welcome to the Warm Hearth Tavern, traveller!",
        "The fires burn cold without dried oak logs and mountain butter.",
        "Keep your blade close; the mists beyond Brindle carry strange wails.",
      ];
    case "npc_priest":
      return [
        "May the light of the sacred lanterns preserve your soul.",
        "The crypts have grown restless of late. Ancient knights stir in their stone sarcophagi.",
        "Remember, prayer and clean spirit turn spectral horrors to ash.",
      ];
    case "npc_captain_bram":
      return [
        "Ahoy, landlubber! The sea strait to Cindervale is treacherous as a serpent.",
        "We'll need sturdy oak timber and iron nails before my vessel braves the boiling waves.",
      ];
    case "npc_shopkeeper_weapons":
      return [
        "Steel, bronze, or mythic alloy — every warrior of Eldmere needs a sharp edge.",
        "Guildmaster Brian at your service. Train hard, squire, and swear the oath.",
      ];
    default:
      return [
        "Safe travels along the cobblestone paths of Eldmere.",
        "Watch for the lantern sigils; they keep the darkness at bay.",
      ];
  }
}

export function npcDialogueTopics(npcType: string, _state: GameState): { id: string; label: string; lines: string[] }[] {
  return [
    { id: "rumors", label: "Hear local rumors", lines: ["They say a great green wyrm sleeps atop Cindervale caldera.", "Bandits in the deep woods fear the Ninth Oath."] },
    { id: "advice", label: "Ask for adventure advice", lines: ["Cook your catches on a roaring fire to restore hitpoints.", "Equip shields that counter elemental damage."] },
  ];
}

export function storyOnTalk(state: GameState, npcType: string): void {
  // Check if any talk objective matches this NPC
  const player = state.player;
  for (const q of STORY_QUESTS) {
    const prog = player.storyQuests?.[q.id];
    if (!prog || prog.done) continue;
    for (let i = 0; i < q.objectives.length; i++) {
      const obj = q.objectives[i];
      if (obj.kind === "talk" && obj.target === npcType) {
        prog.progress[i] = (prog.progress[i] ?? 0) + 1;
      }
    }
  }
}

export function storyOnKill(state: GameState, npcType: string, _npcId?: string): void {
  const player = state.player;

  // 1. Check story quest kill objectives
  for (const q of STORY_QUESTS) {
    const prog = player.storyQuests?.[q.id];
    if (!prog || prog.done) continue;
    for (let i = 0; i < q.objectives.length; i++) {
      const obj = q.objectives[i];
      if (obj.kind === "kill" && obj.target === npcType) {
        prog.progress[i] = (prog.progress[i] ?? 0) + 1;
        if (prog.progress[i] >= (obj.countNeeded ?? 1)) {
          addChat(state, `✅ Objective Complete: ${obj.text}`, "#00FF80");
        }
      }
    }
  }

  // 2. Check active bounties
  for (const [bId, bState] of Object.entries(player.bounties ?? {})) {
    if (bState.claimed) continue;
    const bDef = BOUNTIES.find(b => b.id === bId);
    if (bDef && bDef.targetId === npcType) {
      bState.progress = (bState.progress ?? 0) + 1;
      if (bState.progress >= bDef.needed && !bState.done) {
        bState.done = true;
        soundEngine.playLevelUpJingle();
        addChat(state, `🏹 BOUNTY READY TO CLAIM: ${bDef.title}! Return to Bounty Board.`, "#00FF80");
      }
    }
  }
}

export function storyOnVisit(state: GameState, zoneId: string): void {
  const player = state.player;
  for (const q of STORY_QUESTS) {
    const prog = player.storyQuests?.[q.id];
    if (!prog || prog.done) continue;
    for (let i = 0; i < q.objectives.length; i++) {
      const obj = q.objectives[i];
      if (obj.kind === "visit" && obj.target === zoneId) {
        prog.progress[i] = (prog.progress[i] ?? 0) + 1;
      }
    }
  }
}

export function journalViewModel(state: GameState) {
  const p = state.player;
  const main: any[] = [];
  const side: any[] = [];

  for (const q of STORY_QUESTS) {
    const prog = p.storyQuests?.[q.id];
    let status = "available";
    if (prog?.done) status = "done";
    else if (canComplete(state, q.id)) status = "ready";
    else if (prog && prog.stage > 0) status = "active";

    const row = {
      quest: q,
      status,
      objectives: q.objectives.map((obj, i) => {
        const cur = obj.kind === "item" && obj.target
          ? countItem(p, obj.target)
          : (prog?.progress?.[i] ?? 0);
        const needed = obj.countNeeded ?? 1;
        return {
          objective: obj,
          done: status === "done" || cur >= needed,
          current: Math.min(cur, needed),
          needed,
        };
      }),
    };

    if (q.main) main.push(row);
    else side.push(row);
  }

  const codex = CODEX_ENTRIES.map(entry => ({
    entry,
    unlocked: (p.codexUnlocked ?? []).includes(entry.id) || (p.questPoints ?? 0) > 0,
  }));

  const factions = FACTIONS.map(faction => {
    const rep = p.factionRep?.[faction.id] ?? 50;
    let tier = "Neutral";
    if (rep >= 500) tier = "Exalted";
    else if (rep >= 250) tier = "Honored";
    else if (rep >= 100) tier = "Friendly";
    return { faction, rep, tier };
  });

  const bounties = BOUNTIES.map(b => {
    const bState = p.bounties?.[b.id];
    let status: "available" | "active" | "ready" | "done" = "available";
    if (bState?.claimed) status = "done";
    else if (bState?.done || (bState && bState.progress >= b.needed)) status = "ready";
    else if (bState) status = "active";

    return {
      bounty: b,
      status,
      progress: bState?.progress ?? 0,
      needed: b.needed,
    };
  });

  return {
    main,
    side,
    codex,
    factions,
    guild: guildRank(p),
    titles: p.titles ?? ["Squire of the Ninth Oath"],
    activeTitle: p.activeTitle ?? "Squire of the Ninth Oath",
    bounties,
  };
}

function countItem(player: PlayerState, itemId: string): number {
  let count = 0;
  for (const slot of player.inventory) {
    if (slot && slot.itemId === itemId) count += slot.amount;
  }
  return count;
}

export function trackQuest(state: GameState, questId: string | null): void {
  state.player.storyTrackedQuestId = questId;
}

export function setActiveTitle(state: GameState, title: string | null): void {
  state.player.activeTitle = title;
  if (title) addChat(state, `👑 Active Title set to: "${title}"`, "#FFD700");
}

export function acceptBounty(state: GameState, bountyId: string): void {
  const p = state.player;
  if (!p.bounties) p.bounties = {};
  p.bounties[bountyId] = { progress: 0 };
  const b = BOUNTIES.find(item => item.id === bountyId);
  if (b) addChat(state, `🏹 Bounty Accepted: ${b.title}!`, "#00E5FF");
}

export function completeBounty(state: GameState, bountyId: string): void {
  const p = state.player;
  const bState = p.bounties?.[bountyId];
  const b = BOUNTIES.find(item => item.id === bountyId);
  if (!b || !bState || bState.claimed) return;

  bState.claimed = true;
  addToInventory(p, "coins", b.rewardCoins);
  soundEngine.playLevelUpJingle();
  addChat(state, `🎉 Bounty Claimed: ${b.title}! Received ${b.rewardCoins} Coins.`, "#00FF80");
}

export function restAtInn(state: GameState): void {
  const player = state.player;
  if (countItem(player, "coins") < INN_REST_COST) {
    addChat(state, `You need ${INN_REST_COST} coins to rest in a warm bed.`, "#FF4444");
    return;
  }
  // Deduct coins
  for (const slot of player.inventory) {
    if (slot && slot.itemId === "coins") {
      slot.amount -= INN_REST_COST;
      if (slot.amount <= 0) slot.amount = 0;
      break;
    }
  }
  player.hp = player.maxHp;
  player.prayer = player.maxPrayer;
  player.runEnergy = 100;
  player.clockOffsetTicks = (player.clockOffsetTicks ?? 0) + 500;
  soundEngine.playLevelUpJingle();
  addChat(state, "🛏️ You slept warmly by the hearth. Health, prayer, and stamina fully restored!", "#00FF80");
}
