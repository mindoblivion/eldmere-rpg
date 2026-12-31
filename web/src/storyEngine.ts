// Story, Dialogue & Codex Engine for Eldmere: The Ninth Oath
//
// This is the ONLY quest system. The old `player.quests` counters and the
// separate Embermaw step machine were removed; every quest, its objectives,
// rewards, gating and the HUD tracker live here.
import type { GameState, PlayerState } from "./engine";
import { addChat, addToInventory, addXp, countItem, removeFromInventory, markLanternReveal, refillOathFlask, ensureOathModes, noteLedger, noteQuestDimming, noteQuestSigilArt } from "./engine";
import { recordStoryCompletion, badgeDef, FINAL_MAIN_QUEST_ID } from "./oathModes";
import { DEEPENING_RULES_TEXT } from "./deepening";
import { KINDLED_RULES_TEXT, DIFFICULTY_RULES_TEXT } from "./kindled";
import { soundEngine } from "./audio";
import { getItem } from "./data/items";
import { bossCodexEntry } from "./data/bossCodex";
import {
  dailyBlessingDueOn, dailyObjectiveFor, dailyOathView, localDayKey,
  nextStreak, recordDailyDeed, dailyOathCoinsForStreak,
  type DailyObjectiveKind,
} from "./dailyOath";
// Lane A carried-lantern summary vs lane B nine-lantern summary: same
// name in their modules, aliased here so both survive integration.
import { lanternSummary as carriedLanternSummary } from "./lantern";
import { sidewaysSummary, GLOOM_RULES_TEXT } from "./sideways";
import { LANTERN_SHRINES, isShrineLit, shrineSummary } from "./shrines";
import { wispSummary } from "./wisps";
import {
  errandAvailable, errandForNpc, phaseForTick, townIdleLine, townProfile,
  type TownErrand, type TownLineContext,
} from "./townLife";

export { dailyOathView, dailyObjectiveFor, localDayKey, dailyOathCoinsForStreak };
export type { DailyOathView, DailyObjective } from "./dailyOath";
export { errandForNpc, phaseForTick, townIdleLine, townScheduleLine } from "./townLife";
export type { TownErrand, TownLineContext } from "./townLife";
import {
  lanternState, lanternForQuest, lanternSummary as worldLanternSummary, lanternTopicLines,
  TOWN_LANTERN_PROPS,
  flameForChoice, flameLabel, ARENA_LANTERN_RULE,
} from "./lanternWorld";
export { lanternState, lanternSummary, ARENA_LANTERN_RULE } from "./lanternWorld";
export type { LanternState, LanternView } from "./lanternWorld";

export const INN_REST_COST = 10;

export interface StoryObjective {
  text: string;
  kind?: "kill" | "visit" | "talk" | "item" | "skill" | "boss" | "wave";
  target?: string;
  /** Boss objectives carry the NPC id here so the journal can show a boss tip. */
  targetId?: string;
  countNeeded?: number;
  hint?: string;
  /** Talk objectives only count while this item is worn. */
  requiresEquipped?: string;
  /** Item objectives only: check the pack but do NOT take the items on hand-in. */
  keepItem?: boolean;
}

/** A branch the player picks once per quest (faction alignment, ending path). */
export interface StoryChoice {
  id: string;
  label: string;
  prompt?: string;
  factionId?: string;
  rep?: number;
  lines?: string[];
}

export interface StoryQuest {
  id: string;
  act: number;
  title: string;
  main: boolean;
  summary: string;
  /** NPC lines shown before the player accepts the quest. */
  intro: string[];
  /** NPC lines shown when the quest is ready to hand in. */
  completeText: string[];
  /** Hand-in lines per branch. The key is the choiceId that selects them. */
  choiceCompleteText?: Record<string, string[]>;
  choices?: StoryChoice[];
  giverNpc: string;
  /** Second NPC that can hand the quest in (e.g. the ghost, not the priest). */
  turnInNpc?: string;
  /** Items granted on accept, and re-granted if the player loses them. */
  giveOnStart?: string[];
  /** Previous quest id that must be finished first. */
  requires?: string;
  objectives: StoryObjective[];
  rewardCoins: number;
  rewardXpSkill?: string;
  rewardXpAmount?: number;
  /** Second skill trained by the quest, so the story also grows combat power. */
  rewardXp2Skill?: string;
  rewardXp2Amount?: number;
  rewardItem?: string;
  rewardTitle?: string;
  qp: number;
}

export const STORY_QUESTS: StoryQuest[] = [
  // FIRST-HOUR ARC (2026-12-25): listed first on purpose — activeObjective
  // offers quests in array order, so once The Unlit Hearth is done the gold
  // objective bar points here before Whispers/Blade. It is a side quest
  // with no gate on anything else: existing heroes may ignore it forever,
  // and heroes mid-quest keep their active objective (active beats offered).
  // It ends in the game's first boss, teaching telegraphs/dodging, and its
  // Strength/Defence XP bridges the Combat 10 crypt gate that otherwise
  // leaves a fresh hero grinding goblins after the hearth.
  {
    id: "side_the_toll_takers_bell",
    act: 1,
    title: "The Toll-Taker's Bell",
    main: false,
    summary: "Snagtooth the goblin toll-taker is shaking down Brindle's south road. Clear his scouts, face him, and learn the first boss lesson: when the ground turns red, step off it.",
    intro: [
      "Town Guard: 'You fed the hearth, so you can hold a blade. Snagtooth's gang is taxing my south road.'",
      "'Clear three of his goblin scouts, then face Snagtooth himself. When he winds up, the ground turns red — step off the red tiles, then hit him.'",
      "'Bring bread. Win, and his toll bell is yours for your cottage trophy hall.'",
    ],
    completeText: [
      "Town Guard: 'The road is ours again, and you stepped like a duellist. The bell suits your cottage.'",
    ],
    giverNpc: "npc_town_guard",
    requires: "act1_the_unlit_hearth",
    objectives: [
      { text: "Defeat 3 Goblin scouts on the south road", kind: "kill", target: "goblin", countNeeded: 3, hint: "South road, past the Town Guard — eat bread if hurt" },
      { text: "Defeat Snagtooth, the Toll-Taker — step off the red tiles when he winds up!", kind: "boss", targetId: "boss_snagtooth", countNeeded: 1, hint: "South road toll post, past the Town Guard" },
      { text: "Visit your Hero's Cottage — Snagtooth's Toll Bell can be displayed there", kind: "visit", target: "hero_cottage", countNeeded: 1, hint: "House Portal, west Brindle" },
    ],
    rewardCoins: 1000,
    rewardXpSkill: "strength",
    rewardXpAmount: 1500,
    rewardXp2Skill: "defence",
    rewardXp2Amount: 1000,
    rewardItem: "iron_scimitar",
    rewardTitle: "Tollbreaker",
    qp: 1,
  },
  // ACT 1: The Cold Hearth of Brindle
  {
    id: "act1_the_unlit_hearth",
    act: 1,
    title: "The Unlit Hearth",
    main: true,
    summary: "Brindle's hearth-lantern has gone cold and the refugee queue is hungry. Head Cook Bram will bake ember loaves to relight it — if you fetch what the ovens need.",
    intro: [
      "Head Cook: 'No ember loaves, no hearth-lantern — and that queue has not eaten since the road closed.'",
      "'Fetch stone-milled flour from the bakery bin, a warm egg from the roost, and a pail of morning milk from the pasture. The ovens do the rest.'",
    ],
    completeText: [
      "Head Cook: 'Ember loaves in the oven and the hearth-lantern lit. The queue eats tonight.'",
    ],
    giverNpc: "npc_cook",
    objectives: [
      { text: "Collect Stone-milled Hearth Flour from the bakery bin", kind: "item", target: "top_quality_flour", countNeeded: 1, hint: "North-West Bakery" },
      { text: "Collect a Warm Roost Egg", kind: "item", target: "super_fresh_egg", countNeeded: 1, hint: "South-East Chicken coop" },
      { text: "Collect a Pail of Morning Milk from the pasture cow", kind: "item", target: "fresh_milk", countNeeded: 1, hint: "South-West Pasture" },
    ],
    rewardCoins: 500,
    rewardXpSkill: "cooking",
    rewardXpAmount: 650,
    rewardXp2Skill: "attack",
    rewardXp2Amount: 3000,
    rewardTitle: "Hearthtender of Brindle",
    qp: 1,
  },
  {
    id: "act1_whispers_in_the_crypt",
    act: 1,
    title: "Whispers in the Crypt",
    main: true,
    summary: "Warden Sella's watch never ended: crypt reavers stole the oath medallion she must present to close it. Recover it, and let her stand down.",
    intro: [
      "Father Joshua: 'Sella still walks her old watch. Reavers took her oath medallion into the crypt, and without it she cannot be relieved.'",
      "'Wear the Warden's Listening Charm so her oath-words reach you, then bring the medallion back to her.'",
    ],
    completeText: [
      "Father Joshua: 'Her watch is closed and the graveyard is quiet. Well relieved, oathsworn.'",
    ],
    giverNpc: "npc_priest",
    requires: "act1_the_unlit_hearth",
    turnInNpc: "npc_ghost",
    giveOnStart: ["ghostspeak_amulet"],
    objectives: [
      { text: "Retrieve Sella's Oath Medallion from the Graveyard Crypt", kind: "item", target: "golden_skull", countNeeded: 1, hint: "Graveyard Crypt" },
      { text: "Wear the Warden's Listening Charm and relieve Sella of her watch", kind: "talk", target: "npc_ghost", countNeeded: 1, hint: "North Graveyard", requiresEquipped: "ghostspeak_amulet" },
    ],
    rewardCoins: 1200,
    rewardXpSkill: "prayer",
    rewardXpAmount: 1250,
    rewardXp2Skill: "strength",
    rewardXp2Amount: 3000,
    rewardItem: "prayer_potion_4",
    rewardTitle: "Warden's Respite",
    qp: 1,
  },
  {
    id: "act1_blade_of_the_oath",
    act: 1,
    title: "Blade of the Ninth Oath",
    main: true,
    summary: "Guildmaster Brian recognizes the dormant flame in your soul. Prove your mettle against the goblins south of Brindle and the skeletons in the crypt.",
    intro: [
      "Guildmaster Brian: 'Every sworn squire earns a blade before a title.'",
      "'Clear the goblins south of the village, then face the bones in the crypt.'",
    ],
    completeText: [
      "Guildmaster Brian: 'Not bad, squire. The oath takes you.'",
    ],
    giverNpc: "npc_shopkeeper_weapons",
    requires: "act1_whispers_in_the_crypt",
    objectives: [
      { text: "Defeat 5 Goblins south of Brindle Village", kind: "kill", target: "goblin", countNeeded: 5, hint: "Southern Plains" },
      { text: "Defeat a Restless Skeleton in the Graveyard Crypt", kind: "kill", target: "skeleton", countNeeded: 1, hint: "Graveyard Crypt" },
    ],
    rewardCoins: 800,
    rewardXpSkill: "attack",
    rewardXpAmount: 800,
    rewardXp2Skill: "defence",
    rewardXp2Amount: 4000,
    rewardItem: "steel_scimitar",
    rewardTitle: "Squire of the Ninth Oath",
    qp: 1,
  },

  // ACT 2: Ash and Ember
  {
    id: "act2_rebuilding_the_sea_cutter",
    act: 2,
    title: "The Sea Wraith's Call",
    main: true,
    summary: "Storm winds split the hull of Bram's lantern ferry. Bring oak strakes and hull nails so the crossing to Cindervale can resume.",
    intro: [
      "Captain Bram: 'The lantern ferry took the storm broadside. Her hull is split along the strakes.'",
      "'Three oak strake planks and ten hull nails, and she crosses to Cindervale again by dusk.'",
    ],
    completeText: [
      "Captain Bram: 'She floats true again. Board when you are ready.'",
    ],
    giverNpc: "npc_captain_bram",
    requires: "act1_blade_of_the_oath",
    objectives: [
      { text: "Supply 3 Oak Strake Planks to Captain Bram", kind: "item", target: "plank_oak", countNeeded: 3, hint: "Brindle General Store" },
      { text: "Supply 10 Hull Nails to Captain Bram", kind: "item", target: "steel_nails", countNeeded: 10, hint: "Brindle General Store" },
    ],
    rewardCoins: 2500,
    rewardXpSkill: "construction",
    rewardXpAmount: 2000,
    rewardXp2Skill: "attack",
    rewardXp2Amount: 6000,
    rewardTitle: "Navigator of the Straits",
    qp: 2,
  },
  {
    id: "act2_fall_of_embermaw",
    act: 2,
    title: "Embermaw's Caldera",
    main: true,
    summary: "Cross the strait to Cindervale and drive the Cinderwyrm Embermaw from the Second Lantern it has claimed as a nest.",
    intro: [
      "Captain Bram: 'The ferry is sound and the strait is calm enough. Embermaw nests around the Second Lantern, so its breath guards the flame.'",
      "'Take the lantern ferry from the eastern dock, and keep that emberward shield raised when the wyrm breathes.'",
    ],
    completeText: [
      "Captain Bram: 'The nest is broken and the Second Lantern burns over the strait again.'",
    ],
    giverNpc: "npc_captain_bram",
    requires: "act2_rebuilding_the_sea_cutter",
    giveOnStart: ["dragonscale_shield"],
    objectives: [
      { text: "Sail to the Cindervale Dragon Crypt", kind: "visit", target: "dragon_crypt", countNeeded: 1, hint: "Eastern Port Dock" },
      { text: "Slay Cinderwyrm Embermaw inside the Dragon Crypt", kind: "boss", targetId: "boss_embermaw", countNeeded: 1, hint: "Cindervale Caldera" },
    ],
    rewardCoins: 10000,
    rewardXpSkill: "strength",
    rewardXpAmount: 18500,
    rewardXp2Skill: "defence",
    rewardXp2Amount: 12000,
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
    summary: "Reach Wave 5 in the Ember Caves, break Malakor in the Graveyard Crypt, and relight the Ninth Lantern of Eldmere. How you light it is remembered.",
    intro: [
      "Guildmaster Brian: 'The last lantern is cold. Only an oathsworn hero can light it.'",
      "'Prove yourself in the Ember Caves, then break the warlord in the deep crypt.'",
    ],
    completeText: [
      "Guildmaster Brian: 'The Ninth Lantern burns. Eldmere remembers your name.'",
    ],
    // The branch chosen here changes the closing scene of the story in Act 5.
    choiceCompleteText: {
      relight_with_prayer: [
        "Guildmaster Brian: 'The Ninth Lantern burns with a quiet, steady flame. Eldmere remembers your name.'",
      ],
      relight_with_steel: [
        "Guildmaster Brian: 'The Ninth Lantern burns like a forge mouth. Eldmere remembers your name.'",
      ],
    },
    giverNpc: "npc_shopkeeper_weapons",
    requires: "act2_fall_of_embermaw",
    // The first real branch: the player decides how the last lantern is lit.
    // It sets faction standing and is remembered in the journal.
    choices: [
      {
        id: "relight_with_prayer",
        label: "Kneel and relight it with prayer",
        prompt: "How will you light the Ninth Lantern?",
        factionId: "lantern_keepers",
        rep: 100,
        lines: ["You kneel, and the lantern takes the flame from your oath."],
      },
      {
        id: "relight_with_steel",
        label: "Strike the flint on your blade",
        prompt: "How will you light the Ninth Lantern?",
        factionId: "iron_vow",
        rep: 100,
        lines: ["You strike steel, and the lantern roars like a forge."],
      },
    ],
    objectives: [
      { text: "Reach Wave 5 in the Ember Caves arena", kind: "wave", target: "ember_caves", countNeeded: 5, hint: "Ember Caves" },
      { text: "Slay Skeleton Warlord Malakor in the Graveyard Crypt", kind: "boss", targetId: "boss_malakor", countNeeded: 1, hint: "Graveyard Crypt" },
    ],
    rewardCoins: 25000,
    rewardXpSkill: "defence",
    rewardXpAmount: 25000,
    rewardItem: "oath_sigil_hearth",
    rewardTitle: "Grandmaster of Eldmere",
    qp: 5,
  },

  // ACT 4: The Wild Sigil
  {
    id: "act4_sigil_of_the_wild",
    act: 4,
    title: "The Sigil of the Wild",
    main: true,
    summary: "The wild sigil did not fall to a beast. Grimjaw's band carried the first half out of the cinders, and the second half only wakes in the heat of the Ember Caves.",
    intro: [
      "Beastwarden Vannor: 'Grimjaw's band looted the wild sigil and ran. The first half sits in his lair, south of Brindle.'",
      "'Cross the north boundary into the Deep Emberwilds first, so the wild knows your scent. The second half still sleeps in the Ember Caves arena — it wakes at Wave 7.'",
    ],
    completeText: [
      "Beastwarden Vannor: 'Grimjaw's hoard gave up the first half, and the cinders gave up the second. The wild sigil burns whole.'",
    ],
    giverNpc: "npc_slayer_master",
    requires: "act3_the_ninth_lantern",
    objectives: [
      { text: "Cross the boundary into the Deep Emberwilds", kind: "visit", target: "deep_emberwilds", countNeeded: 1, hint: "North boundary of Brindle" },
      { text: "Slay Grimjaw the Goblin Warlord and take the stolen half", kind: "boss", targetId: "boss_grimjaw", countNeeded: 1, hint: "Grimjaw's Lair, south of Brindle" },
      { text: "Reach Wave 7 in the Ember Caves arena", kind: "wave", target: "ember_caves", countNeeded: 7, hint: "Ember Caves" },
    ],
    rewardCoins: 40000,
    rewardXpSkill: "slayer",
    rewardXpAmount: 20000,
    rewardXp2Skill: "ranged",
    rewardXp2Amount: 30000,
    rewardItem: "wildheart_cape",
    rewardTitle: "Wildwarden",
    qp: 6,
  },

  // ACT 5: The Ninth Oath sworn
  {
    id: "act5_the_ninth_oath",
    act: 5,
    title: "The Ninth Oath",
    main: true,
    summary: "Three oathbreakers broke their vows and the last sigil went cold. Wake it in the final cinder of the Ember Caves, then swear the Ninth Oath at their two broken halls.",
    intro: [
      "Guildmaster Brian: 'Three oathbreakers broke their vows, and the last sigil went cold with them.'",
      "'Wake it in the last cinder of the arena — Magmaw, at Wave 10. Then enter their two broken halls: the Shattered Gods Dungeon by Brindle's west gate, and the Theatre of Thorns by the south gate. The oath will answer you.'",
    ],
    completeText: [
      "Guildmaster Brian: 'Nine lanterns burn, and the last one burns for you. The Ninth Oath is sworn.'",
    ],
    // Two endings. The key is the Act 3 choice, so how the player lit the
    // Ninth Lantern changes the last scene of the game.
    choiceCompleteText: {
      relight_with_prayer: [
        "Guildmaster Brian: 'Nine lanterns burn, and the last one burns for you. The Ninth Oath is sworn.'",
        "The flame you lit with prayer carries you home. Lantern Keepers lift a lamp as you pass.",
      ],
      relight_with_steel: [
        "Guildmaster Brian: 'Nine lanterns burn, and the last one burns for you. The Ninth Oath is sworn.'",
        "The flame you struck from steel rings in your wake. Iron Vow smiths bow their heads as you pass.",
      ],
    },
    giverNpc: "npc_shopkeeper_weapons",
    requires: "act4_sigil_of_the_wild",
    objectives: [
      { text: "Slay Magmaw the Titan in the final Ember Caves wave", kind: "boss", targetId: "boss_magmaw", countNeeded: 1, hint: "Ember Caves, wave 10" },
      { text: "Enter the Shattered Gods Dungeon", kind: "visit", target: "shattered_gods_dungeon", countNeeded: 1, hint: "West gate of Brindle" },
      { text: "Enter the Theatre of Thorns", kind: "visit", target: "theatre_of_thorns", countNeeded: 1, hint: "South gate of Brindle" },
    ],
    rewardCoins: 75000,
    rewardXpSkill: "attack",
    rewardXpAmount: 60000,
    rewardXp2Skill: "defence",
    rewardXp2Amount: 60000,
    rewardItem: "dawnlight_cape",
    rewardTitle: "Ninth Oathsworn",
    qp: 8,
  },
  // SIDE QUESTS (main: false) — optional work from Brindle's people.
  // They grant oath points like any quest, but storyComplete/endgame only
  // wait on the eight main quests.
  {
    id: "side_bats_in_the_belfry",
    act: 1,
    title: "Bats in the Belfry",
    main: false,
    summary: "Cave bats roost in the Slayer Crypt and their screeching carries into the chapel. Father Joshua wants the roost thinned.",
    intro: [
      "Father Joshua: 'The bats under the hill scream through every prayer.'",
      "'Thin the roost in the Slayer Crypt, and the chapel can hear itself think.'",
    ],
    completeText: ["Father Joshua: 'Quiet at last. The wardens thank you.'"],
    giverNpc: "npc_priest",
    requires: "act1_blade_of_the_oath",
    objectives: [
      { text: "Defeat 5 Cave Bats in the Slayer Crypt", kind: "kill", target: "cave_bat", countNeeded: 5, hint: "Slayer Crypt" },
    ],
    rewardCoins: 1500,
    rewardXpSkill: "hunting",
    rewardXpAmount: 1200,
    rewardXp2Skill: "prayer",
    rewardXp2Amount: 800,
    rewardItem: "prayer_potion_4",
    rewardTitle: "Batwarden of Brindle",
    qp: 1,
  },
  {
    id: "side_feathers_for_the_furrows",
    act: 1,
    title: "Feathers for the Furrows",
    main: false,
    summary: "Seed Master Martin lines his seed beds with feathers to keep the frost off. He needs a fresh bundle from Brindle's chickens.",
    intro: [
      "Seed Master Martin: 'Frost takes the young shoots first. Feathers keep them warm.'",
      "'Bring me twenty feathers and I will teach you what the furrows know.'",
    ],
    completeText: ["Seed Master Martin: 'Warm beds, happy seeds. You have a farmer's patience.'"],
    giverNpc: "npc_seed_master",
    objectives: [
      { text: "Bring 20 Feathers to Seed Master Martin", kind: "item", target: "feathers", countNeeded: 20, hint: "Chickens around Brindle" },
    ],
    rewardCoins: 2000,
    rewardXpSkill: "farming",
    rewardXpAmount: 1500,
    rewardXp2Skill: "lore",
    rewardXp2Amount: 1000,
    rewardTitle: "Friend of the Furrows",
    qp: 1,
  },
  {
    id: "side_roads_of_brindle",
    act: 2,
    title: "Roads of Brindle",
    main: false,
    summary: "Goblin scouts south of Brindle are marking the grain road for a raid. The Town Guard wants the road cleared before the next wagon rolls.",
    intro: [
      "Town Guard: 'Scouts on the south road again, counting our wagons.'",
      "'Clear eight of them and the grain rolls safe.'",
    ],
    completeText: ["Town Guard: 'Road is clear. Brindle eats because of you.'"],
    giverNpc: "npc_town_guard",
    requires: "act1_blade_of_the_oath",
    objectives: [
      { text: "Defeat 8 Goblins south of Brindle Village", kind: "kill", target: "goblin", countNeeded: 8, hint: "Southern Plains" },
    ],
    rewardCoins: 3000,
    rewardXpSkill: "endurance",
    rewardXpAmount: 2000,
    rewardXp2Skill: "hunting",
    rewardXp2Amount: 1500,
    rewardTitle: "Roadwarden",
    qp: 1,
  },
  {
    id: "side_ashes_remember",
    act: 4,
    title: "Ashes Remember",
    main: false,
    summary: "Kolvar reads the names of the fallen in ash, but the crypt skeletons keep scattering his pages. Still them, and he will read yours kindly.",
    intro: [
      "Kolvar: 'The dead below keep turning my pages with their rattling.'",
      "'Still six of the crypt skeletons, and I will teach you to read ash.'",
    ],
    completeText: ["Kolvar: 'The pages rest. Ash remembers you now, Ashreader.'"],
    giverNpc: "npc_kolvar",
    requires: "act4_sigil_of_the_wild",
    objectives: [
      { text: "Defeat 6 Restless Skeletons in the Graveyard Crypt", kind: "kill", target: "skeleton", countNeeded: 6, hint: "Graveyard Crypt" },
    ],
    rewardCoins: 15000,
    rewardXpSkill: "lore",
    rewardXpAmount: 8000,
    rewardXp2Skill: "endurance",
    rewardXp2Amount: 4000,
    rewardItem: "super_combat_potion",
    rewardTitle: "Ashreader",
    qp: 1,
  },
  {
    id: "side_supper_for_the_refugees",
    act: 1,
    title: "Supper for the Refugees",
    main: false,
    summary: "The hearth burns again, but the refugee queue still grows. Head Cook Bram needs cooked trout for a proper supper.",
    intro: [
      "Head Cook: 'Bread keeps them standing. Trout makes them smile.'",
      "'Bring me five cooked trout and supper is on the house.'",
    ],
    completeText: ["Head Cook: 'Five trout, still warm. You feed more than bellies, friend.'"],
    giverNpc: "npc_cook",
    requires: "act1_the_unlit_hearth",
    objectives: [
      { text: "Bring 5 cooked Trout to Head Cook Bram", kind: "item", target: "trout", countNeeded: 5, hint: "Fish and cook trout" },
    ],
    rewardCoins: 2500,
    rewardXpSkill: "cooking",
    rewardXpAmount: 1800,
    rewardXp2Skill: "fishing",
    rewardXp2Amount: 1200,
    rewardTitle: "Friend of the Refugees",
    qp: 1,
  },
  {
    id: "side_iron_for_the_guard",
    act: 2,
    title: "Iron for the Guard",
    main: false,
    summary: "The Town Guard's spearheads are worn thin. The general storekeeper will pay for iron ore to have them reforged.",
    intro: [
      "General Storekeeper: 'The Guard cannot hold the road with blunt spears.'",
      "'Five lumps of iron ore and the smith can make them sharp again.'",
    ],
    completeText: ["General Storekeeper: 'Good iron. The Guard will sleep easier tonight.'"],
    giverNpc: "npc_shopkeeper_general",
    requires: "act1_blade_of_the_oath",
    objectives: [
      { text: "Bring 5 Iron Ore to the General Store", kind: "item", target: "iron_ore", countNeeded: 5, hint: "Mine iron rocks" },
    ],
    rewardCoins: 3500,
    rewardXpSkill: "mining",
    rewardXpAmount: 2200,
    rewardXp2Skill: "smithing",
    rewardXp2Amount: 1500,
    rewardTitle: "Quartermaster's Friend",
    qp: 1,
  },
  {
    id: "side_wrens_rooftop_run",
    act: 2,
    title: "Wren's Rooftop Run",
    main: false,
    summary: "Wren, the agility master, only trains runners who can earn their marks. Prove your feet on the Brindle course.",
    intro: [
      "Wren: 'Featherstep cloth is wasted on heavy feet.'",
      "'Earn ten Rooftop Tokens on the course and I will call you a runner.'",
    ],
    completeText: ["Wren: 'Light feet, quick heart. The rooftops know you now.'"],
    giverNpc: "npc_grace",
    requires: "act1_blade_of_the_oath",
    objectives: [
      { text: "Bring 10 Rooftop Tokens to Wren", kind: "item", target: "mark_of_grace", countNeeded: 10, hint: "Brindle agility course" },
    ],
    rewardCoins: 4000,
    rewardXpSkill: "agility",
    rewardXpAmount: 3000,
    rewardXp2Skill: "endurance",
    rewardXp2Amount: 2000,
    rewardTitle: "Rooftop Runner",
    qp: 1,
  },
  {
    id: "side_blood_in_the_crypt",
    act: 4,
    title: "Blood in the Crypt",
    main: false,
    summary: "Crypt sump-leeches nest in the Slayer Crypt and grow bolder by the night. Beastwarden Vannor wants two of them put down.",
    intro: [
      "Beastwarden Vannor: 'Sump-leeches in my crypt. Bold ones, too.'",
      "'Put down two and the slayers can work in peace.'",
    ],
    completeText: ["Beastwarden Vannor: 'Clean work. The crypt breathes easier.'"],
    giverNpc: "npc_slayer_master",
    requires: "act4_sigil_of_the_wild",
    objectives: [
      { text: "Defeat 2 Crypt Sump-Leeches in the Slayer Crypt", kind: "kill", target: "bloodfiend", countNeeded: 2, hint: "Slayer Crypt" },
    ],
    rewardCoins: 20000,
    rewardXpSkill: "slayer",
    rewardXpAmount: 10000,
    rewardXp2Skill: "hunting",
    rewardXp2Amount: 6000,
    rewardItem: "super_combat_potion",
    rewardTitle: "Sump-Leech Bane",
    qp: 1,
  },
  {
    id: "side_timber_for_the_ferry",
    act: 2,
    title: "Timber for the Ferry",
    main: false,
    summary: "Captain Bram's ferry takes a beating on the Cindervale crossing. He needs sound oak timber for repairs before the next sailing.",
    intro: [
      "Captain Bram: 'She creaks like an old gate, and I will not sail a leaky hull.'",
      "'Bring me ten oak logs and she will cross proud again.'",
    ],
    completeText: ["Captain Bram: 'Good oak, straight grain. The strait thanks you.'"],
    giverNpc: "npc_captain_bram",
    requires: "act1_blade_of_the_oath",
    objectives: [
      { text: "Bring 10 Oak Logs to Captain Bram", kind: "item", target: "oak_logs", countNeeded: 10, hint: "Chop oak trees" },
    ],
    rewardCoins: 4000,
    rewardXpSkill: "woodcutting",
    rewardXpAmount: 3000,
    rewardXp2Skill: "construction",
    rewardXp2Amount: 2000,
    rewardTitle: "Ferry Friend",
    qp: 1,
  },
  {
    id: "side_bones_for_the_chapel",
    act: 1,
    title: "Bones for the Chapel",
    main: false,
    summary: "Father Joshua tends the chapel graves, but restless bones keep turning up in the churchyard. He asks for them to be gathered and laid to rest properly.",
    intro: [
      "Father Joshua: 'The churchyard gives up its dead too easily these days.'",
      "'Gather ten heavy chapel bones and I will see them rested with prayer.'",
    ],
    completeText: ["Father Joshua: 'They rest now. The chapel is quieter for your kindness.'"],
    giverNpc: "npc_priest",
    requires: "act1_the_unlit_hearth",
    objectives: [
      { text: "Bring 10 Heavy Chapel Bones to Father Joshua", kind: "item", target: "big_bones", countNeeded: 10, hint: "Giants and crypt beasts drop them" },
    ],
    rewardCoins: 2500,
    rewardXpSkill: "prayer",
    rewardXpAmount: 2500,
    rewardXp2Skill: "lore",
    rewardXp2Amount: 1500,
    rewardTitle: "Chapel Keeper",
    qp: 1,
  },
  {
    id: "side_embers_for_the_champion",
    act: 4,
    title: "Embers for the Champion",
    main: false,
    summary: "The Emberkin Champion keeps the count in the Ember Caves, and the count is paid in ember tokens. Earn fifty and prove you belong in the caves.",
    intro: [
      "Emberkin Champion: 'Anyone can enter the caves. Few leave richer.'",
      "'Bring me fifty ember tokens and I will know your name.'",
    ],
    completeText: ["Emberkin Champion: 'Fifty tokens. The caves respect you now.'"],
    giverNpc: "npc_emberkin_master",
    requires: "act4_sigil_of_the_wild",
    objectives: [
      { text: "Bring 50 Ember Tokens to the Emberkin Champion", kind: "item", target: "ember_tokens", countNeeded: 50, hint: "Ember Caves waves" },
    ],
    rewardCoins: 15000,
    rewardXpSkill: "firemaking",
    rewardXpAmount: 8000,
    rewardXp2Skill: "slayer",
    rewardXp2Amount: 6000,
    rewardTitle: "Emberfriend",
    qp: 1,
  },
  {
    id: "side_the_beast_below",
    act: 4,
    title: "The Beast Below",
    main: false,
    summary: "The Hollowhorn prowls the Slayer Crypt, and even Sella's shade fears its tread. Put it down so the dead can rest.",
    intro: [
      "Sella, Unquiet Warden: 'Something below hunts even the dead. I hear its hooves on the deep floor.'",
      "'Slay the Hollowhorn in the crypt, and we shall all sleep.'",
    ],
    completeText: ["Sella, Unquiet Warden: 'The hooves are silent. Rest, at last, for all of us.'"],
    giverNpc: "npc_ghost",
    requires: "act4_sigil_of_the_wild",
    objectives: [
      { text: "Defeat the Hollowhorn in the Slayer Crypt", kind: "kill", target: "dark_beast", countNeeded: 1, hint: "Slayer Crypt, deep floor" },
    ],
    rewardCoins: 25000,
    rewardXpSkill: "slayer",
    rewardXpAmount: 12000,
    rewardXp2Skill: "prayer",
    rewardXp2Amount: 6000,
    rewardItem: "super_combat_potion",
    rewardTitle: "Beastbane",
    qp: 1,
  },
  // ---- Slice 1 (PLAN.md): loop-teaching side quests. Side class, 0 Oath
  // Points on purpose: the 40-point total and the story endings do not move.
  {
    id: "side_a_lantern_for_the_road",
    act: 1,
    title: "A Lantern for the Road",
    main: false,
    summary: "Bramble hares have moved into Brindle's outskirts and lantern moths now drift by the lane. Thin the hares, gather a glowing wing, and learn what the wild gives back.",
    intro: [
      "Town Guard: 'Road's busier than it used to be. Hares in the bramble, moths by the lane.'",
      "'Clear three bramble hares and bring me one lantern moth wing. Fight, then loot: that is how a hero gets fed.'",
    ],
    completeText: ["Town Guard: 'You see? Fight, loot, walk on. The road pays those who look.'"],
    giverNpc: "npc_town_guard",
    objectives: [
      { text: "Defeat 3 Bramble Hares in Brindle's outskirts", kind: "kill", target: "bramble_hare", countNeeded: 3, hint: "South of the plaza, near the General Store" },
      { text: "Bring 1 Lantern Moth Wing to the Town Guard", kind: "item", target: "lantern_moth_wing", countNeeded: 1, hint: "Lantern moths drift east of the plaza" },
    ],
    rewardCoins: 150,
    rewardXpSkill: "attack",
    rewardXpAmount: 200,
    rewardXp2Skill: "hunting",
    rewardXp2Amount: 100,
    qp: 0,
  },
  {
    id: "side_ore_and_oak",
    act: 1,
    title: "Ore and Oak",
    main: false,
    summary: "A forge cannot run on empty hands. Mine copper and tin at Brindle's north rocks, and chop oak north of town for your first tools and vessel.",
    intro: [
      "Town Guard: 'A blade is only as good as what feeds it. Mine, chop, gather.'",
      "'Take these tools: a bronze pickaxe and a bronze axe. Bring me two copper ore, two tin ore and two oak logs. Journal → Works prints where every ingredient comes from.'",
    ],
    completeText: ["Town Guard: 'Ore and oak in hand. Now the forge can teach you.'"],
    giverNpc: "npc_town_guard",
    requires: "side_a_lantern_for_the_road",
    giveOnStart: ["bronze_pickaxe", "bronze_axe"],
    objectives: [
      { text: "Gather 2 Copper Ore", kind: "item", target: "copper_ore", countNeeded: 2, hint: "Copper rocks north of Brindle's plaza" },
      { text: "Gather 2 Tin Ore", kind: "item", target: "tin_ore", countNeeded: 2, hint: "Tin rocks north of Brindle's plaza" },
      { text: "Gather 2 Oak Logs", kind: "item", target: "oak_logs", countNeeded: 2, hint: "Oak trees north of Brindle" },
    ],
    rewardCoins: 200,
    rewardXpSkill: "mining",
    rewardXpAmount: 250,
    rewardXp2Skill: "woodcutting",
    rewardXp2Amount: 250,
    qp: 0,
  },
  {
    id: "side_your_first_blade",
    act: 1,
    title: "Your First Blade",
    main: false,
    summary: "Smelt two bronze bars at Brindle's furnace, then hammer them into a bronze sword at the anvil by the Weapon Shop.",
    intro: [
      "Town Guard: 'Smelting is the Forge loop's first half. Two copper and two tin make two bronze bars at the furnace.'",
      "'Take both bars to the anvil by the Weapon Shop and hammer a bronze sword. The Works tab prints the exact bars and levels.'",
    ],
    completeText: ["Town Guard: 'Now that blade is yours, because you made it. Keep it.'"],
    giverNpc: "npc_town_guard",
    requires: "side_ore_and_oak",
    objectives: [
      { text: "Smelt 2 Bronze Bars, then smith a Bronze Sword at Brindle's anvil (Smithing 5)", kind: "item", target: "bronze_sword", countNeeded: 1, keepItem: true, hint: "Furnace and anvil by the Weapon Shop — needs a hammer" },
    ],
    rewardCoins: 400,
    rewardXpSkill: "smithing",
    rewardXpAmount: 500,
    qp: 0,
  },
  {
    id: "side_the_offering",
    act: 1,
    title: "The Offering",
    main: false,
    summary: "Cook a meal, take a lantern moth wing and set them in an oak vessel. Carry the Hearth Wisp Offering to Brindle's shrine to call the wisp, then defeat it.",
    intro: [
      "Town Guard: 'There is an old rite at the plaza shrine. A meal, a trophy and a vessel make an offering.'",
      "'Cook a Raw Chicken, take a Lantern Moth Wing, and craft a Hearth Vessel from two Oak Logs in the Works tab. Craft the Hearth Wisp Offering there too.'",
      "'Stand at the Shrine of the Plaza Hearth and use the offering. Answer with steel, and its ember is yours.'",
    ],
    completeText: ["Town Guard: 'You called a wisp and walked away. The shrine likes you.'"],
    giverNpc: "npc_town_guard",
    requires: "side_your_first_blade",
    objectives: [
      { text: "Defeat the Hearth Wisp you summoned at Brindle's shrine", kind: "boss", targetId: "boss_hearth_wisp", countNeeded: 1, hint: "Craft a Hearth Wisp Offering in Works, then use it beside the plaza shrine" },
    ],
    rewardCoins: 500,
    rewardXpSkill: "cooking",
    rewardXpAmount: 400,
    rewardXp2Skill: "crafting",
    rewardXp2Amount: 250,
    qp: 0,
  },
];


export const CODEX_ENTRIES = [
  // The four starter entries. Older saves unlocked them with the first quest
  // point, so they keep that fallback in journalViewModel below.
  { id: "codex_ninth_oath", title: "The Ninth Oath", category: "Lore", body: "The Ninth Oath is sworn without a lantern. While eight lanterns guide the great cities of Eldmere, the Ninth is carried only by lone wanderers who step into darkness to kindle forgotten sparks." },
  { id: "codex_brindle", title: "Brindle Village", category: "Geography", body: "A bustling coastal settlement built of rough pine and granite cobbles. It is famous for its lively tavern hearth and the ancient stone chapel dedicated to the fallen wardens." },
  { id: "codex_cindervale", title: "Cindervale Archipelago", category: "Geography", body: "A volcanic island chain shrouded in sulphur smoke. Ancient draconic beasts nest in its calderas, guarding the igneous ruins of the Second Kingdom." },
  { id: "codex_sigils", title: "Lantern Sigils", category: "Magic", body: "Forged by ancient stonewrights and imbued with oathlight. Equipping a sigil allows the squire to channel divine warmth, deflect blades, and purge spectral curses." },

  // Peoples
  { id: "codex_lantern_keepers", title: "The Lantern Keepers", category: "Peoples", body: "Priests, scholars and lamplighters who keep the eight city lanterns burning. They teach that a light is a promise, and that every promise needs a keeper. They send their novices into the dark with one task: return with a spark." },
  { id: "codex_iron_vow", title: "The Iron Vow", category: "Peoples", body: "Smiths, guildmasters and front-line knights. They swear their oath over hot iron, and they judge a hero by the gear the hero keeps in repair. Their guildhall stands north of the Brindle plaza." },
  { id: "codex_sylvan_concord", title: "The Sylvan Concord", category: "Peoples", body: "Rangers, herb growers and beast wardens of the old woods. They trade in seeds, cures and quiet knowledge. They do not trust a blade that has never cut a branch." },

  // Geography
  { id: "codex_deep_emberwilds", title: "The Deep Emberwilds", category: "Geography", body: "The wild land north of Brindle, past the boundary post. Ash falls there like grey snow, and the beasts hunt by smell. Only a hero with good food and a shield should cross." },
  { id: "codex_sunken_crypts", title: "The Sunken Crypts", category: "Geography", body: "Flooded tombs below the graveyard, cut into the rock before Brindle was built. Six Crypt Wardens guard the deep chambers. Water carries sound a long way down there." },
  { id: "codex_shattered_gods", title: "Shattered Gods Dungeon", category: "Geography", body: "A frozen battlefield where two old armies still stand. General Graalor holds the west hall and Commander Zilvara holds the east. The floor is cracked by a blow that no one can name." },
  { id: "codex_theatre_of_thorns", title: "The Theatre of Thorns", category: "Geography", body: "A blood-red arena built for a queen who loves a good ending. Verza Thorne watches from the royal box. The seats are empty, but the applause never stops." },
  { id: "codex_ember_caves", title: "The Ember Caves", category: "Geography", body: "Lava tubes under Cindervale, used as a trial ground. A fighter enters alone and faces one wave after another. The Emberkin Champion keeps the count and pays in ember tokens." },

  // Bestiary
  { id: "codex_grimjaw", title: "Grimjaw, the Goblin Warlord", category: "Bestiary", body: "A goblin chief with a crown of stolen spoons. He raids grain wagons south of Brindle and calls it a tax. He keeps his best loot in the lair behind the southern wall." },
  { id: "codex_embermaw", title: "Embermaw the Cinderwyrm", category: "Bestiary", body: "A green wyrm that sleeps in the caldera of Cindervale. Its breath melts stone, and its scales shrug off common steel. The old ferrymen say it wakes when the mountain hums." },
  { id: "codex_malakor", title: "Malakor the Deathless", category: "Bestiary", body: "A warlord who lost a war and refused the grave. His bones guard the graveyard crypt and the altar where the reavers left Warden Sella's oath medallion. Magic cuts him deeper than steel — his magic defence is his weakest." },

  // History
  { id: "codex_wardens", title: "The Warden Order", category: "History", body: "The first keepers of the Brindle graves. Each warden swore to guard one name and one stone. Their sigils still mark the chapel floor, and their spirits still ask for their due." },
  { id: "codex_cindervale_ferry", title: "The Cindervale Ferry", category: "History", body: "A small ship that crosses the strait to the volcanic isle. Captain Bram will not sail a leaky hull, so he asks for oak strakes and hull nails first. The crossing takes one tide." },
  { id: "codex_grand_market", title: "The Grand Market", category: "History", body: "A trading board run by the market clerk beside the Brindle bank. Prices move with what heroes bring back from the wilds. The clerk keeps every offer in a ledger, and the ledger never sleeps." },

  // Magic and lore
  { id: "codex_ninth_lantern", title: "The Ninth Lantern", category: "Magic", body: "The lantern that has no city. It is lit only when a lone hero carries a spark into a place with no light. When it burns, the eight city lanterns burn a little brighter. The ninth keeper is never named in advance." },
  { id: "codex_slayer_crypt", title: "The Slayer Crypt", category: "Geography", body: "A dungeon under the hill where Brindle's slayers earn their name. Cave bats roost in its rafters and worse things pace its floors. Father Joshua can hear the bats from his chapel." },
  { id: "codex_ashreading", title: "Ashreading", category: "Lore", body: "Kolvar's art: reading the names of the fallen in cooled ash. He says ash remembers everyone it has touched, and that a kind reader is remembered kindly in return." },
  { id: "codex_bloodfiends", title: "Crypt Sump-Leeches", category: "Bestiary", body: "Bloated sump-dwellers that nest in the Slayer Crypt and feed on whatever the dark provides. Slayers cull them before they grow bold enough to hunt the chapel road." },
  { id: "codex_marks_of_grace", title: "Rooftop Tokens", category: "Lore", body: "Small tokens Wren awards for clean laps of the Brindle agility course. Runners trade them for Featherstep cloth, light enough to cross a rooftop without waking the tiles." },
  { id: "codex_dark_beast", title: "The Hollowhorn", category: "Bestiary", body: "A horned predator of the deep dark that prowls the lowest floor of the Slayer Crypt. Even the restless dead keep clear of its hooves. Slayers who face it bring prayer and their best steel." },
  { id: "codex_ember_tokens", title: "Ember Tokens", category: "Lore", body: "Volcanic tokens paid out in the Ember Caves, where the Emberkin Champion keeps the count of every wave. Fifty tokens is the price of being known by name in the caves." },
  { id: "codex_lantern_oath", title: "The Lantern Oath", category: "Magic", body: "Every oathsworn hero carries a lantern, kindled by the Starter Isle Guide. Lit, it lights 4 tiles around you. The gloom grove on Starter Isle, the Restless Graveyard Crypt, the Slayer Crypt and the Sunken Crypts are dark: beyond your light, creatures and loot stay hidden. You may set down up to 3 lanterns (Lantern controls in the Oaths tab); each lights 3 tiles where it stands until you stand beside it and pick it back up. A placed lantern — not carried light alone — burns away gloom gates and reveals the hidden path behind them for good. Four lantern-gate secrets wait behind those gates; step onto one to claim its coins and Oathkeeping XP. Thirteen lantern shrines stand near zone entrances (none in the Ember Caves, Chambers of the Deep or Theatre of Thorns expeditions): relight one with your lit lantern to rest there, travel shrine to shrine, and wake there after death instead of Brindle Plaza. Shrine travel is blocked in the Gloom, in combat and during boss fights; resting steps you out of the Gloom and resets its pressure, and dying resets pressure too. " + GLOOM_RULES_TEXT + " " + KINDLED_RULES_TEXT + " " + DIFFICULTY_RULES_TEXT + " " + DEEPENING_RULES_TEXT },
  { id: "codex_wisp_notes", title: "Wisp Notes", category: "Magic", body: "Little lights left by the Lantern Keepers of old wait near secrets, bosses, shrines and gloom gates. Tap a wisp to read it: most hint true about what waits nearby, but a giggling trickster wisp may mislead, and its card says so plainly. No hero wrote these notes for you and none can answer them — they are old lights, kept offline, and your journal counts the ones you have read. The first read of each note restores 5% of max HP, once per note and never mid-boss-fight. Unread wisps burn brighter than read ones, and gold tutorial wisps never lie, so the world itself shows what is left to find and what to trust." },
  { id: "codex_oathsworn", title: "The Oathsworn", category: "Lore", body: "A hero who has lit the ninth lantern and kept the oath. No king gives this title; the eight lanterns accept it on their own. Oathsworn heroes are welcome in every hall and feared in every crypt." },
];

/** The four oldest entries: any save with oath points has seen them. */
export const LEGACY_CODEX_IDS = ["codex_ninth_oath", "codex_brindle", "codex_cindervale", "codex_sigils"];

// Codex unlocks from play: first visit, a named kill, a finished chapter.
// Every id below exists in CODEX_ENTRIES; unlockCodex ignores unknown ids.
const CODEX_ZONE_UNLOCKS: Record<string, string[]> = {
  starter_isle: ["codex_ninth_lantern"],
  brindle_mainland: ["codex_lantern_keepers", "codex_grand_market"],
  cindervale_isle: ["codex_cindervale_ferry"],
  dragon_crypt: ["codex_cindervale"],
  grimjaw_lair: ["codex_grimjaw"],
  skeleton_crypt: ["codex_wardens"],
  ember_caves: ["codex_ember_caves"],
  deep_emberwilds: ["codex_deep_emberwilds"],
  sunken_crypts: ["codex_sunken_crypts"],
  theatre_of_thorns: ["codex_theatre_of_thorns"],
  shattered_gods_dungeon: ["codex_shattered_gods"],
};

const CODEX_BOSS_UNLOCKS: Record<string, string[]> = {
  boss_grimjaw: ["codex_grimjaw"],
  boss_malakor: ["codex_malakor", "codex_wardens"],
  boss_embermaw: ["codex_embermaw"],
  boss_elvarg: ["codex_embermaw"],
  boss_venomara: ["codex_deep_emberwilds"],
  boss_ursalor: ["codex_sylvan_concord"],
  boss_verza: ["codex_theatre_of_thorns"],
  boss_graardor: ["codex_iron_vow"],
  boss_zilyana: ["codex_lantern_keepers"],
};

const CODEX_QUEST_UNLOCKS: Record<string, string[]> = {
  act1_the_unlit_hearth: ["codex_lantern_keepers"],
  act1_whispers_in_the_crypt: ["codex_wardens"],
  act1_blade_of_the_oath: ["codex_iron_vow"],
  act2_rebuilding_the_sea_cutter: ["codex_cindervale_ferry"],
  act2_fall_of_embermaw: ["codex_embermaw"],
  act3_the_ninth_lantern: ["codex_ninth_lantern"],
  act4_sigil_of_the_wild: ["codex_sylvan_concord"],
  act5_the_ninth_oath: ["codex_oathsworn"],
  side_bats_in_the_belfry: ["codex_slayer_crypt"],
  side_ashes_remember: ["codex_ashreading"],
  side_blood_in_the_crypt: ["codex_bloodfiends"],
  side_the_beast_below: ["codex_dark_beast"],
  side_embers_for_the_champion: ["codex_ember_tokens"],
  side_wrens_rooftop_run: ["codex_marks_of_grace"],
};

/**
 * Add codex entries once each. Safe on old saves with no array, and quiet when
 * nothing is new. One chat line lists every title unlocked by this call.
 */
export function unlockCodex(state: GameState, ids: string[]): void {
  const player = state.player;
  if (!Array.isArray(player.codexUnlocked)) player.codexUnlocked = [];
  const fresh: string[] = [];
  for (const id of ids) {
    if (!CODEX_ENTRIES.some(e => e.id === id)) continue;
    if (player.codexUnlocked.includes(id)) continue;
    player.codexUnlocked.push(id);
    fresh.push(id);
  }
  if (!fresh.length) return;
  const titles = fresh.map(id => CODEX_ENTRIES.find(e => e.id === id)?.title ?? id);
  addChat(state, `📖 Codex updated: ${titles.join(", ")}.`, "#00E5FF");
}

export const FACTIONS = [
  { id: "lantern_keepers", name: "The Lantern Keepers", emoji: "🕯️", description: "Scholars, priests, and torchbearers dedicated to relighting the sacred beacons across Eldmere." },
  { id: "iron_vow", name: "The Iron Vow", emoji: "⚒️", description: "Guildmasters, smiths, and frontline knights sworn to forge unbreakable steel against the tide of shadow." },
  { id: "sylvan_concord", name: "The Sylvan Concord", emoji: "🌿", description: "Rangers and herbalists safeguarding the ancient whisperwoods and living beasts." },
];

// Faction standing (Lane A audit, 2026-12-26). Every quest is aligned with
// one faction — seven quests each — and pays the printed +50 on hand-in, so
// all three standings can actually move. Before this, every quest silently
// paid +150 to the Lantern Keepers only: the Iron Vow could reach Friendly
// once via the Act 3 branch and the Sylvan Concord could never move at all,
// while the journal showed tiers (Honored/Exalted) two factions could not
// reach. Standing starts at 50 (Neutral); the Act 3 branch adds +100 to the
// faction it aligns with. Finishing every quest therefore reaches
// 50 + 7*50 = 400 with each faction, and 500 for the branch faction.
export const FACTION_BASE_REP = 50;
export const FACTION_QUEST_REP = 50;
export const FACTION_TIERS = [
  { tier: "Neutral", at: 0 },
  { tier: "Friendly", at: 100 },
  { tier: "Honored", at: 200 },
  { tier: "Exalted", at: 350 },
] as const;

const QUEST_FACTION: Record<string, string> = {
  // Lantern Keepers: hearth, chapel, lanterns, ash and bones.
  act1_the_unlit_hearth: "lantern_keepers",
  act1_whispers_in_the_crypt: "lantern_keepers",
  act2_fall_of_embermaw: "lantern_keepers",
  act3_the_ninth_lantern: "lantern_keepers",
  act5_the_ninth_oath: "lantern_keepers",
  side_ashes_remember: "lantern_keepers",
  side_bones_for_the_chapel: "lantern_keepers",
  // Iron Vow: roads, blades, hulls, guard iron and arena embers.
  side_the_toll_takers_bell: "iron_vow",
  act1_blade_of_the_oath: "iron_vow",
  act2_rebuilding_the_sea_cutter: "iron_vow",
  side_roads_of_brindle: "iron_vow",
  side_iron_for_the_guard: "iron_vow",
  side_blood_in_the_crypt: "iron_vow",
  side_embers_for_the_champion: "iron_vow",
  // Sylvan Concord: furrows, supper, rooftops, timber and wild beasts.
  side_feathers_for_the_furrows: "sylvan_concord",
  side_supper_for_the_refugees: "sylvan_concord",
  side_wrens_rooftop_run: "sylvan_concord",
  side_timber_for_the_ferry: "sylvan_concord",
  act4_sigil_of_the_wild: "sylvan_concord",
  side_bats_in_the_belfry: "sylvan_concord",
  side_the_beast_below: "sylvan_concord",
};

/** The faction a quest's hand-in pays standing to, if any. */
export function factionForQuest(questId: string): (typeof FACTIONS)[number] | undefined {
  return FACTIONS.find(f => f.id === QUEST_FACTION[questId]);
}

/**
 * Standing with one faction. Derived from finished aligned quests (plus the
 * Act 3 branch) so a save from before aligned quests existed is credited
 * for work already done instead of being locked out of the higher tiers;
 * a larger stored value (the old +150-per-quest Lantern total) is kept.
 */
export function factionRepFor(player: PlayerState, factionId: string): number {
  let derived = FACTION_BASE_REP;
  for (const q of STORY_QUESTS) {
    if (QUEST_FACTION[q.id] === factionId && player.storyQuests?.[q.id]?.done) {
      derived += FACTION_QUEST_REP;
    }
  }
  for (const q of STORY_QUESTS) {
    const choiceId = player.storyQuests?.[q.id]?.choiceId;
    const opt = q.choices?.find(c => c.id === choiceId);
    if (opt?.factionId === factionId) derived += opt.rep ?? 50;
  }
  // Stored standing is capped at the derivable maximum (base 50 +
  // seven aligned quests x50 + the Act 3 branch 100 = 500), so a
  // hand-edited save cannot max a faction the quests never earned.
  return Math.min(500, Math.max(player.factionRep?.[factionId] ?? 0, derived));
}

export function factionTierFor(rep: number): {
  tier: string;
  nextTier: string | null;
  nextAt: number | null;
  toNext: number | null;
} {
  let current: (typeof FACTION_TIERS)[number] = FACTION_TIERS[0];
  for (const t of FACTION_TIERS) if (rep >= t.at) current = t;
  const next = FACTION_TIERS.find(t => t.at > rep) ?? null;
  return {
    tier: current.tier,
    nextTier: next?.tier ?? null,
    nextAt: next?.at ?? null,
    toNext: next ? next.at - rep : null,
  };
}

export const BOUNTIES = [
  { id: "bounty_goblins", title: "Curb the Goblin Scavengers", description: "Roving goblins are raiding grain wagons outside Brindle.", targetId: "goblin", needed: 10, rewardCoins: 800 },
  { id: "bounty_skeletons", title: "Silence the Crypt Skeletons", description: "Restless bones stir in the northern graveyard.", targetId: "skeleton", needed: 8, rewardCoins: 1500 },
  { id: "bounty_cave_bats", title: "Clear Cave Swarms", description: "Venomous bats roost along subterranean ore veins.", targetId: "cave_bat", needed: 12, rewardCoins: 1200 },
  { id: "bounty_grimjaw", title: "Wanted: Warlord Grimjaw", description: "Slay the marauding goblin warlord deep in his lair.", targetId: "boss_grimjaw", needed: 1, rewardCoins: 4500 },
  { id: "bounty_malakor", title: "Purge Malakor the Deathless", description: "Lay the cursed skeletal warlord to eternal rest.", targetId: "boss_malakor", needed: 1, rewardCoins: 6000 },
];

// === Quest helpers =========================================================

export function questById(id: string): StoryQuest | undefined {
  return STORY_QUESTS.find(q => q.id === id);
}

export function isQuestDone(player: PlayerState, questId: string): boolean {
  return !!player.storyQuests?.[questId]?.done;
}

/** A quest is offered only when the previous chapter is finished. */
export function questUnlocked(player: PlayerState, quest: StoryQuest): boolean {
  return !quest.requires || isQuestDone(player, quest.requires);
}

/** Give back quest items the player lost (amulet, shield) without duplicating. */
export function ensureQuestItems(state: GameState, quest: StoryQuest): void {
  for (const itemId of quest.giveOnStart ?? []) {
    const worn = Object.values(state.player.equipment ?? {}).includes(itemId);
    const banked = (state.player.bank?.[itemId] ?? 0) > 0;
    if (countItem(state.player, itemId) > 0 || worn || banked) continue;
    if (addToInventory(state.player, itemId, 1)) {
      addChat(state, `You receive a replacement ${getItem(itemId).name}.`, "#FFD700");
    }
  }
}

/** True while an active quest still needs this item (milk, medallion, planks...). */
export function needsItemForActiveQuest(player: PlayerState, itemId: string): boolean {
  for (const quest of STORY_QUESTS) {
    const prog = player.storyQuests?.[quest.id];
    if (!prog || prog.done || prog.stage === 0) continue;
    for (const obj of quest.objectives) {
      if (obj.kind === "item" && obj.target === itemId) return true;
    }
  }
  return false;
}

export function worldFlavor(state: GameState): { label: string } {
  // Derived from handed-in quests (lanternWorld), never from oath points:
  // the old OP tiers claimed lanterns were lit (or still dark) that the
  // player's actual story progress did not support.
  const lanterns = lanternState(state.player);
  if (lanterns.litCount >= lanterns.total) {
    return { label: `👑 All nine lanterns burn${lanterns.ninthFlame ? ` — the Ninth with a ${flameLabel(lanterns.ninthFlame)}` : ""}.` };
  }
  if (lanterns.ninthFlame) {
    return { label: `🕯️ ${lanterns.litCount}/9 lanterns lit — the Ninth burns with a ${flameLabel(lanterns.ninthFlame)}.` };
  }
  if (lanterns.litCount > 0) {
    return { label: `🕯️ ${lanterns.litCount}/9 lanterns lit. Next: the ${lanterns.next?.name}.` };
  }
  return { label: "🌫️ 0/9 lanterns lit. A cool autumn wind whispers through Brindle Plaza." };
}

export function guildRank(player: PlayerState): {
  current: { id: string; title: string; questPoints: number };
  next: { id: string; title: string; questPoints: number } | null;
} {
  const qp = player.questPoints ?? 0;
  if (qp >= 27) {
    return {
      current: { id: "ninth_oathsworn", title: "Ninth Oathsworn", questPoints: 27 },
      next: null,
    };
  }
  if (qp >= 18) {
    return {
      current: { id: "oath_marshal", title: "Oath Marshal of the Nine Lanterns", questPoints: 18 },
      next: { id: "ninth_oathsworn", title: "Ninth Oathsworn", questPoints: 27 },
    };
  }
  if (qp >= 10) {
    return {
      current: { id: "grandmaster", title: "Grandmaster of Eldmere", questPoints: 10 },
      next: { id: "oath_marshal", title: "Oath Marshal of the Nine Lanterns", questPoints: 18 },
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

// === Endgame goals =========================================================
// Act 5 used to be the last thing the game said. ENDGAME_GOALS at the bottom of
// this file gives a finished hero one clear next step; the journal lists every
// goal and the HUD banner shows the first unfinished one.

/** True when every story quest is finished, so the endgame goals apply. */
export function storyComplete(player: PlayerState): boolean {
  // Side quests are optional: the story ends when the main quests do.
  const main = STORY_QUESTS.filter(q => q.main);
  return main.length > 0 && main.every(q => isQuestDone(player, q.id));
}

/** Main quests handed in so far (memorial + ending-gate wording). */
export function mainQuestsDone(player: PlayerState): number {
  return STORY_QUESTS.filter(q => q.main && isQuestDone(player, q.id)).length;
}

/**
 * Lore Codex entries actually unlocked. Boss Codex mirrors
 * ("boss:<id>" in codexUnlocked) and unknown ids are not lore
 * entries and never count; the four legacy starter entries count
 * once the hero has any oath points, matching the journal.
 */
export function codexUnlockedCount(player: PlayerState): number {
  const unlocked = new Set(player.codexUnlocked ?? []);
  return CODEX_ENTRIES.filter(entry => unlocked.has(entry.id)
    || ((player.questPoints ?? 0) > 0 && LEGACY_CODEX_IDS.includes(entry.id))).length;
}

export function rankName(rank: any): string {
  if (!rank) return "Adventurer";
  if (typeof rank === "string") return rank;
  return rank.title ?? rank.name ?? rank.id ?? "Squire of the Ninth Oath";
}

export function questsForNpc(
  state: GameState,
  npcIdOrType: string,
  npcType?: string,
): { available: StoryQuest[]; active: StoryQuest[]; ready: StoryQuest[] } {
  const available: StoryQuest[] = [];
  const active: StoryQuest[] = [];
  const ready: StoryQuest[] = [];
  const keys = [npcIdOrType, npcType].filter((k): k is string => !!k);

  for (const q of STORY_QUESTS) {
    const prog = state.player.storyQuests?.[q.id];
    if (prog?.done) continue;
    const gives = keys.includes(q.giverNpc);
    const turnsIn = !!q.turnInNpc && keys.includes(q.turnInNpc);
    if (!gives && !turnsIn) continue;

    // A quest with a separate hand-in NPC is only ready at that NPC. The giver
    // may offer it, but cannot take it back.
    const handInHere = q.turnInNpc ? keys.includes(q.turnInNpc) : gives;
    if (!prog || prog.stage === 0) {
      if (gives && questUnlocked(state.player, q)) available.push(q);
    } else if (canComplete(state, q.id) && handInHere) {
      ready.push(q);
    } else {
      active.push(q);
    }
  }

  return { available, active, ready };
}

export function startQuest(state: GameState, questId: string): void {
  const player = state.player;
  const q = questById(questId);
  if (!q || !questUnlocked(player, q)) return;
  if (!player.storyQuests) player.storyQuests = {};
  if (!player.storyQuests[questId]) {
    player.storyQuests[questId] = { stage: 1, progress: q.objectives.map(() => 0) };
  } else {
    player.storyQuests[questId].stage = 1;
  }
  ensureQuestItems(state, q);
  addChat(state, `📜 Quest Started: ${q.title}!`, "#FFD700");
  soundEngine.playLevelUpJingle();
}

export function canComplete(state: GameState, questId: string): boolean {
  const q = questById(questId);
  if (!q) return false;
  const progress = state.player.storyQuests?.[questId];
  if (!progress || progress.done) return false;
  if (q.choices?.length && !progress.choiceId) return false;

  for (let i = 0; i < q.objectives.length; i++) {
    const obj = q.objectives[i];
    const needed = obj.countNeeded ?? 1;
    const cur = objectiveProgress(state, questId, i);
    if (cur < needed) return false;
  }
  return true;
}

export function completeQuest(state: GameState, questId: string): boolean {
  const q = questById(questId);
  if (!q || !canComplete(state, questId)) return false;
  const player = state.player;

  // Consume quest items if needed
  for (const obj of q.objectives) {
    if (obj.kind === "item" && obj.target && !obj.keepItem) {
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

  const alignedFaction = factionForQuest(questId);
  const repBefore = alignedFaction ? factionRepFor(player, alignedFaction.id) : 0;
  player.storyQuests[questId].done = true;
  noteQuestDimming(state);
  // The HUD pin must not outlive the quest: a stale tracked id left the
  // journal claiming a finished quest was still tracked on the HUD.
  if (player.storyTrackedQuestId === questId) player.storyTrackedQuestId = null;
  player.questPoints = (player.questPoints ?? 0) + q.qp;

  // A full pack must not swallow a quest reward: send it to the bank instead.
  if (q.rewardCoins && !addToInventory(player, "coins", q.rewardCoins)) {
    player.bank["coins"] = (player.bank["coins"] ?? 0) + q.rewardCoins;
    addChat(state, `Your pack was full: ${q.rewardCoins} coins went to your bank.`, "#FFD700");
  }
  if (q.rewardItem && !addToInventory(player, q.rewardItem, 1)) {
    player.bank[q.rewardItem] = (player.bank[q.rewardItem] ?? 0) + 1;
    addChat(state, "Your pack was full: the quest reward went to your bank.", "#FFD700");
  }
  if (q.rewardXpSkill && q.rewardXpAmount) addXp(player, q.rewardXpSkill, q.rewardXpAmount);
  if (q.rewardXp2Skill && q.rewardXp2Amount) addXp(player, q.rewardXp2Skill, q.rewardXp2Amount);

  if (q.rewardTitle && !player.titles.includes(q.rewardTitle)) {
    player.titles.push(q.rewardTitle);
    player.activeTitle = q.rewardTitle;
    addChat(state, `👑 NEW TITLE UNLOCKED: "${q.rewardTitle}"!`, "#E040FB");
  }

  // Aligned standing, paid in the open: the journal reward line prints it
  // before accept and this line confirms it on hand-in. (It used to be a
  // silent +150 to the Lantern Keepers for every quest, whoever it served.)
  if (alignedFaction) {
    if (!player.factionRep) player.factionRep = {};
    const rep = repBefore + FACTION_QUEST_REP;
    player.factionRep[alignedFaction.id] = rep;
    addChat(state,
      `🤝 ${alignedFaction.name} reputation +${FACTION_QUEST_REP} (${factionTierFor(rep).tier}, ${rep}).`,
      "#E040FB");
  }

  player.storyToast = {
    title: q.title,
    at: Date.now(),
    qp: q.qp,
    coins: q.rewardCoins,
    item: q.rewardItem ? getItem(q.rewardItem).name : undefined,
    titleUnlocked: q.rewardTitle,
  };

  soundEngine.playLevelUpJingle();
  addChat(state, `🎉 QUEST COMPLETE: ${q.title}! (+${q.qp} Oath Points)`, "#00FF80");
  // Relighting, in the open: this hand-in lights one of the nine lanterns
  // in the world (Brindle's lamps, the cottage pair, arena braziers).
  const litLantern = lanternForQuest(questId);
  if (litLantern) {
    const now = lanternState(player);
    const flame = litLantern.id === "ninth" && now.ninthFlame
      ? ` It burns with a ${flameLabel(now.ninthFlame)} — Brindle and your cottage show it.`
      : "";
    addChat(state,
      `🕯️ The ${litLantern.name} is lit (${litLantern.where}). ${now.litCount}/9 lanterns burn in Eldmere.${flame}`,
      "#FFD54F");
    // Lane C juice at the relight moment: stinger + reveal sparkle on
    // the physical lantern when it stands in this zone, else the hero.
    soundEngine.playLanternStinger("relight");
    const prop = TOWN_LANTERN_PROPS.find(t => t.zoneId === state.zoneId && t.lanternId === litLantern.id);
    markLanternReveal(state, prop?.tileX ?? player.tileX, prop?.tileY ?? player.tileY);
  }
  // A branch changes the closing lines of the quest, and of the story when
  // this is the last quest.
  const closing = questCompleteLines(state, q);
  if (closing !== q.completeText) {
    for (const line of closing) addChat(state, line, "#E0D7FF");
  }
  unlockCodex(state, CODEX_QUEST_UNLOCKS[questId] ?? []);
  // The story ends exactly once: when this hand-in finishes the LAST
  // main quest. Every ending gate (story-over line, completion count,
  // Iron/Ashen badges, "Second Oath is open", the journal button and
  // swearSecondOath itself) reads storyComplete, so a hero who swore
  // the Ninth Oath with earlier main quests still open (a save from
  // before the Act 1 chain) is told what remains instead of being
  // promised a Second Oath the engine would refuse. Side quests
  // after the ending never repeat the line.
  if (q.main && storyComplete(player)) {
    addChat(state, "🏛️ The story is over. Your journal now lists long-term goals.", "#FFD700");
    const done = recordStoryCompletion(ensureOathModes(player));
    player.oathModes = done.state;
    for (const id of done.newBadges) addChat(state, `🏅 BADGE EARNED: ${badgeDef(id)?.emoji} ${badgeDef(id)?.name} — ${badgeDef(id)?.description}`, "#E040FB");
    addChat(state, "🏮 The Second Oath is open in Journal → Deepening: swear it again, keep everything, face stronger creatures.", "#FFD700");
  } else if (questId === FINAL_MAIN_QUEST_ID) {
    const remaining = STORY_QUESTS.filter(other => other.main && !player.storyQuests[other.id]?.done);
    addChat(state,
      `🏮 The Ninth Oath is sworn, but ${remaining.length} main quest${remaining.length === 1 ? "" : "s"} still remain${remaining.length === 1 ? "s" : ""}: ${remaining.map(r => `"${r.title}"`).join(", ")}. The Second Oath opens when every main quest is done.`,
      "#FFD700");
  }
  // Sigil Art (weapon skill) the quest teaches, after rewards are paid.
  noteQuestSigilArt(state, questId);
  return true;
}

export function choiceOptions(quest: StoryQuest): StoryChoice[] {
  return quest.choices ?? [];
}

/** The quest whose closing scene depends on the Act 3 branch. */
export const BRANCH_ENDING_QUEST = "act5_the_ninth_oath";

/**
 * Hand-in lines for a quest. A quest with choiceCompleteText shows the lines
 * for the branch the player picked. The last quest reads the Act 3 choice,
 * so the ending really differs.
 */
export function questCompleteLines(state: GameState, quest: StoryQuest): string[] {
  let lines = quest.completeText;
  if (quest.choiceCompleteText) {
    const branchQuestId = quest.id === BRANCH_ENDING_QUEST ? "act3_the_ninth_lantern" : quest.id;
    const choiceId = state.player.storyQuests?.[branchQuestId]?.choiceId;
    if (choiceId && quest.choiceCompleteText[choiceId]) lines = quest.choiceCompleteText[choiceId];
  }
  // The closing scene must not claim all nine lanterns burn while one
  // is still dark (the Toll Road lantern is a side quest, so it can
  // legitimately be unlit at the ending). Print the true count.
  if (quest.id === BRANCH_ENDING_QUEST) {
    const lanterns = lanternState(state.player);
    // Count as the hand-in leaves it: this quest lights the oath
    // lantern, whether the lines are previewed at the giver (quest
    // not yet done) or printed by completeQuest (already done).
    const litAfter = lanterns.litCount + (lanterns.oathLit ? 0 : 1);
    if (litAfter < lanterns.total) {
      const waiting = lanterns.lanterns.find(l => !l.lit && l.id !== "oath");
      const next = waiting
        ? ` The ${waiting.name} still waits — finish "${waiting.questTitle}" to light it.`
        : "";
      lines = lines.map(line => line.replace(
        "Nine lanterns burn, and the last one burns for you.",
        `${litAfter} of the nine lanterns burn, and the oath lantern burns for you.${next}`));
    }
  }
  return lines;
}

export function choicePrompt(quest: StoryQuest): string | null {
  if (!quest.choices?.length) return null;
  return quest.choices[0].prompt ?? "Choose your path:";
}

/**
 * What a branch option will do, printed on its button before the player
 * commits: the faction standing it pays and that the ending remembers it.
 * No scene details — the consequence is previewed, the ending is not.
 */
export function choiceConsequence(opt: StoryChoice): string {
  const faction = opt.factionId ? FACTIONS.find(f => f.id === opt.factionId) : undefined;
  const parts: string[] = [];
  if (faction) parts.push(`${faction.name} +${opt.rep ?? 50} reputation`);
  const flame = flameForChoice(opt.id);
  if (flame) {
    parts.push(`lights the Ninth Lantern with a ${flameLabel(flame)} — Brindle, your cottage and the arena braziers will show it`);
  }
  parts.push("remembered in the final oath scene");
  parts.push("cannot be changed");
  return parts.join(" · ");
}

/**
 * Journal note for the two quests the branch touches: Act 3 (where the
 * choice is made) and Act 5 (whose closing scene it changes). Null for
 * every other quest.
 */
export function branchNote(state: GameState, quest: StoryQuest): string | null {
  const choiceId = state.player.storyQuests?.["act3_the_ninth_lantern"]?.choiceId;
  const chosen = questById("act3_the_ninth_lantern")?.choices?.find(c => c.id === choiceId);
  const faction = chosen?.factionId ? FACTIONS.find(f => f.id === chosen.factionId) : undefined;
  if (quest.id === "act3_the_ninth_lantern") {
    return chosen
      ? `🧭 You chose: ${chosen.label}${faction ? ` (${faction.name})` : ""}. The final oath scene will remember it.`
      : "🧭 You choose how to light the lantern — the choice buttons appear as soon as this quest is active, so you may choose now or wait until hand-in. The choice pays faction reputation, cannot be changed once made, and changes the final oath scene.";
  }
  if (quest.id === BRANCH_ENDING_QUEST) {
    return chosen
      ? `🧭 Ending: how you lit the Ninth Lantern${faction ? ` with the ${faction.name}` : ""} decides this quest's closing scene. No other requirement — side quests never block the ending.`
      : isQuestDone(state.player, "act3_the_ninth_lantern")
        ? "🧭 Ending: you finished \"The Ninth Lantern Ignited\" before the branch choice existed, so this quest uses its standard closing scene. Side quests never block the ending."
        : "🧭 Ending: this quest's closing scene depends on the choice you make in \"The Ninth Lantern Ignited\" (Act 3). Side quests never block the ending.";
  }
  return null;
}

/**
 * Record the player's branch once. Applies faction reputation when set.
 * A second call is refused: the choice sets the ending, so re-choosing
 * must neither flip it nor pay the reputation again.
 */
export function chooseOption(state: GameState, questId: string, optId: string): boolean {
  const quest = questById(questId);
  const opt = quest?.choices?.find(c => c.id === optId);
  const prog = state.player.storyQuests?.[questId];
  if (!quest || !opt || !prog || prog.done || prog.stage === 0 || prog.choiceId) return false;
  const repBefore = opt.factionId ? factionRepFor(state.player, opt.factionId) : 0;
  prog.choiceId = optId;
  if (opt.factionId) {
    const rep = opt.rep ?? 50;
    if (!state.player.factionRep) state.player.factionRep = {};
    const total = repBefore + rep;
    state.player.factionRep[opt.factionId] = total;
    const faction = FACTIONS.find(f => f.id === opt.factionId);
    addChat(state,
      `🤝 ${faction?.name ?? opt.factionId} reputation +${rep} (${factionTierFor(total).tier}, ${total}). This choice is remembered.`,
      "#E040FB");
  }
  if (opt.lines?.length) addChat(state, opt.lines.join(" "), "#E0D7FF");
  const flame = flameForChoice(optId);
  if (flame) {
    addChat(state,
      `🕯️ Hand this in and the Ninth Lantern burns with a ${flameLabel(flame)} — the town will react to how you lit it.`,
      "#FFD54F");
  }
  return true;
}

/** Raw counter for one objective (item objectives count the pack). */
export function objectiveProgress(state: GameState, questId: string, objIndex: number): number {
  const quest = questById(questId);
  const obj = quest?.objectives[objIndex];
  if (obj?.kind === "item" && obj.target) return countItem(state.player, obj.target);
  return state.player.storyQuests?.[questId]?.progress?.[objIndex] ?? 0;
}

/** Rows the quest UI renders: objective, done, current, needed, isNext. */
export function objectiveRows(
  state: GameState,
  quest: StoryQuest,
): { objective: StoryObjective; done: boolean; current: number; needed: number; isNext: boolean }[] {
  const prog = state.player.storyQuests?.[quest.id];
  const rows = quest.objectives.map((objective, i) => {
    const needed = objective.countNeeded ?? 1;
    const current = objectiveProgress(state, quest.id, i);
    return { objective, done: !!prog?.done || current >= needed, current: Math.min(current, needed), needed, isNext: false };
  });
  // The HUD banner always points at the first undone objective; mark that
  // same row in the journal/NPC card so the two never disagree about what
  // "next" is. Only for a started quest — an unstarted one has no next yet.
  if (prog && !prog.done && prog.stage > 0) {
    const next = rows.find(r => !r.done);
    if (next) next.isNext = true;
  }
  return rows;
}

export function npcDialogueLines(
  npcId: string,
  npcType?: string,
  ctx?: TownLineContext,
): string[] {
  const living = ctx ? townIdleLine(npcType ?? npcId, ctx) : null;
  const base = npcBaseDialogueLines(npcId, npcType);
  return living && !base.includes(living) ? [living, ...base] : base;
}

function npcBaseDialogueLines(npcId: string, npcType?: string): string[] {
  switch (npcType ?? npcId) {
    case "npc_cook":
      return [
        "Welcome to the Warm Hearth Tavern, traveller!",
        "No ember loaves without flour, eggs and morning milk — and no lit hearth-lantern without loaves.",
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
        "We'll need oak strakes and hull nails before the lantern ferry braves the strait again.",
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

export function npcDialogueTopics(
  npcId: string,
  npcType?: string,
  ctx?: TownLineContext,
): { id: string; label: string; lines: string[] }[] {
  const profile = townProfile(npcType ?? npcId);
  const generic = [
    { id: "rumors", label: "Hear local rumors", lines: ["They say a great green wyrm sleeps atop Cindervale caldera.", "Bandits in the deep woods fear the Ninth Oath."] },
    { id: "advice", label: "Ask for adventure advice", lines: ["Cook your catches on a roaring fire to restore hitpoints.", "Equip shields that counter elemental damage."] },
  ];
  // Lantern topic (Lane B): every townsfolk can report the true count,
  // the flame, and which lantern lights next — derived, never scripted.
  const lanternTopic = ctx?.lantern
    ? [{
        id: "lanterns",
        label: `Ask about the lanterns (${ctx.lantern.litCount}/9 lit)`,
        lines: lanternTopicLines(ctx.lantern),
      }]
    : [];
  // A person with their own topics leads with them; the shared rumours stay
  // as the last word instead of every NPC reciting the same two lines.
  return profile
    ? [...profile.topics, ...lanternTopic, generic[0]]
    : [...lanternTopic, ...generic];
}

/** Count one deed toward today's Daily Oath objective, once per deed. */
function recordDeed(state: GameState, kind: DailyObjectiveKind, distinctKey?: string): void {
  const opts = { errandReachable: state.zoneId !== "starter_isle" };
  const progress = recordDailyDeed(state.player, kind, new Date(), distinctKey, opts);
  if (progress === null) return;
  const objective = dailyOathView(state.player, new Date(), opts).objective;
  if (progress >= objective.needed) {
    addChat(state,
      `🕯️ Daily Oath deed done: ${objective.text}. Claim +${objective.rewardCoins} coins from the Daily Oath card.`,
      "#FFD700");
  }
}

export function storyOnTalk(state: GameState, npcIdOrType: string, npcType?: string): void {
  const player = state.player;
  const talkType = npcType ?? npcIdOrType;
  if (talkType.startsWith("npc_")) recordDeed(state, "talk", talkType);
  const keys = [npcIdOrType, npcType].filter((k): k is string => !!k);

  for (const q of STORY_QUESTS) {
    const prog = player.storyQuests?.[q.id];
    if (!prog || prog.done) continue;
    for (let i = 0; i < q.objectives.length; i++) {
      const obj = q.objectives[i];
      if (obj.kind !== "talk" || !keys.includes(obj.target ?? "")) continue;
      if (obj.requiresEquipped && player.equipment.AMULET !== obj.requiresEquipped) continue;
      prog.progress[i] = (prog.progress[i] ?? 0) + 1;
      if (prog.progress[i] >= (obj.countNeeded ?? 1)) {
        addChat(state, `✅ Objective Complete: ${obj.text}`, "#00FF80");
      }
    }
    // A giver NPC replaces lost quest items when the player returns.
    if (keys.includes(q.giverNpc)) ensureQuestItems(state, q);
  }
}

export function storyOnKill(state: GameState, npcType: string, _npcId?: string): void {
  const player = state.player;
  recordDeed(state, "kill");

  for (const q of STORY_QUESTS) {
    const prog = player.storyQuests?.[q.id];
    if (!prog || prog.done) continue;
    for (let i = 0; i < q.objectives.length; i++) {
      const obj = q.objectives[i];
      const wanted = obj.kind === "boss" ? (obj.targetId ?? obj.target) : obj.target;
      if ((obj.kind === "kill" || obj.kind === "boss") && wanted === npcType) {
        prog.progress[i] = (prog.progress[i] ?? 0) + 1;
        if (prog.progress[i] >= (obj.countNeeded ?? 1)) {
          addChat(state, `✅ Objective Complete: ${obj.text}`, "#00FF80");
        }
      }
    }
  }

  unlockCodex(state, CODEX_BOSS_UNLOCKS[npcType] ?? []);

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

/** Wave-based objectives: progress is the highest wave reached in the arena. */
export function storyOnWave(state: GameState, wave: number): void {
  const player = state.player;
  for (const quest of STORY_QUESTS) {
    const prog = player.storyQuests?.[quest.id];
    if (!prog || prog.done) continue;
    for (let i = 0; i < quest.objectives.length; i++) {
      const obj = quest.objectives[i];
      if (obj.kind !== "wave") continue;
      const before = prog.progress[i] ?? 0;
      const needed = obj.countNeeded ?? 1;
      if (wave <= before) continue;
      prog.progress[i] = wave;
      if (wave >= needed && before < needed) {
        addChat(state, `✅ Objective Complete: ${obj.text}`, "#00FF80");
      }
    }
  }
}

export function storyOnVisit(state: GameState, zoneId: string): void {
  const player = state.player;
  recordDeed(state, "visit");
  for (const q of STORY_QUESTS) {
    const prog = player.storyQuests?.[q.id];
    if (!prog || prog.done) continue;
    for (let i = 0; i < q.objectives.length; i++) {
      const obj = q.objectives[i];
      if (obj.kind === "visit" && obj.target === zoneId) {
        prog.progress[i] = (prog.progress[i] ?? 0) + 1;
        if (prog.progress[i] >= (obj.countNeeded ?? 1)) {
          addChat(state, `✅ Objective Complete: ${obj.text}`, "#00FF80");
        }
      }
    }
  }
  unlockCodex(state, CODEX_ZONE_UNLOCKS[zoneId] ?? []);
}

// === HUD tracker ===========================================================
// One objective for the top banner, the map beacon and "Walk to Goal".

const ITEM_SOURCES: Record<string, string> = {
  top_quality_flour: "brindle_flour_bin",
  super_fresh_egg: "egg_nest",
  fresh_milk: "cow_1",
  golden_skull: "crypt_altar_skull",
  // Both are sold at the General Store. The old targets (a tree and the anvil)
  // could never finish the step, so "Walk to Goal" led nowhere.
  plank_oak: "brindle_general_shopkeeper",
  steel_nails: "brindle_general_shopkeeper",
  feathers: "tut_chicken_1",
  dragonscale_shield: "brindle_weapon_shopkeeper",
  copper_ore: "rock_copper_brindle_1",
  tin_ore: "rock_tin_brindle_1",
  oak_logs: "tree_oak1",
  bronze_bar: "brindle_furnace",
  bronze_sword: "brindle_anvil",
  lantern_moth_wing: "lantern_moth_1",
  hearth_wisp_offering: "brindle_anvil",
};

const NPC_ENTITIES: Record<string, string> = {
  npc_cook: "brindle_cook",
  npc_priest: "brindle_priest",
  npc_ghost: "brindle_ghost",
  npc_shopkeeper_weapons: "brindle_weapon_shopkeeper",
  npc_captain_bram: "brindle_captain_bram",
  npc_slayer_master: "npc_slayer_master",
  npc_seed_master: "brindle_seed_master",
  npc_town_guard: "brindle_town_guard",
  npc_kolvar: "emberwilds_sanctum_kolvar",
};

/** Display names used by the tracker when it points at a person. */
const NPC_NAMES: Record<string, string> = {
  npc_cook: "Head Cook",
  npc_priest: "Father Joshua",
  npc_ghost: "Sella, the Unquiet Warden",
  npc_shopkeeper_weapons: "Guildmaster Brian",
  npc_captain_bram: "Captain Bram",
  npc_slayer_master: "Beastwarden Vannor",
  npc_seed_master: "Seed Master Martin",
  npc_town_guard: "the Town Guard",
  npc_kolvar: "Kolvar",
};

function npcLabel(npcId: string): string {
  return NPC_NAMES[npcId] ?? npcId.replace(/_/g, " ");
}

const ZONE_GATES: Record<string, string> = {
  hero_cottage: "house_portal_mainland",
  dragon_crypt: "cindervale_ferry_dock",
  ember_caves: "emberkin_master",
  deep_emberwilds: "emberwilds_boundary",
  shattered_gods_dungeon: "gwd_entrance_portal",
  theatre_of_thorns: "thorns_portal",
};

export interface TrackedObjective {
  questId: string;
  questTitle: string;
  text: string;
  hint: string;
  targetEntityId: string | null;
  /** Count for the current step, so the HUD can draw a progress bar. */
  current?: number;
  needed?: number;
}

/**
 * The tracked quest if set, else the first active quest with work left.
 * When every objective of a quest is done the tracker points at the NPC who
 * takes the hand-in. With no active quest it points at the next quest giver.
 */
export function activeObjective(state: GameState): TrackedObjective | null {
  const player = state.player;
  const tracked = player.storyTrackedQuestId ? questById(player.storyTrackedQuestId) : undefined;
  const ordered = tracked ? [tracked, ...STORY_QUESTS.filter(q => q.id !== tracked.id)] : STORY_QUESTS;

  for (const quest of ordered) {
    const prog = player.storyQuests?.[quest.id];
    if (!prog || prog.done || prog.stage === 0) continue;
    const rows = objectiveRows(state, quest);
    const next = rows.find(r => !r.done);
    if (!next) {
      // Objectives done. A branch quest still needs its choice before the
      // hand-in unlocks — saying only "hand in" sent the player to an NPC
      // whose Complete button did not exist yet.
      const npc = quest.turnInNpc ?? quest.giverNpc;
      const needsChoice = !!quest.choices?.length && !prog.choiceId;
      return {
        questId: quest.id,
        questTitle: quest.title,
        text: needsChoice
          ? `Return to ${npcLabel(npc)} and make your choice to finish "${quest.title}"`
          : `Return to ${npcLabel(npc)} to hand in "${quest.title}"`,
        // From inside the cottage the hand-in NPC is in another zone, so
        // the hint names the way out instead of leaving a dead Walk button.
        hint: state.zoneId === "hero_cottage"
          ? "Quest ready — leave by the south portal, then find them in Brindle"
          : needsChoice ? "Choice required" : "Quest ready",
        targetEntityId: NPC_ENTITIES[npc] ?? null,
      };
    }
    const obj = next.objective;
    let targetEntityId: string | null = null;
    if (obj.kind === "item" && obj.target) targetEntityId = ITEM_SOURCES[obj.target] ?? null;
    else if (obj.kind === "talk" && obj.target) targetEntityId = NPC_ENTITIES[obj.target] ?? obj.target;
    else if (obj.kind === "visit" && obj.target) targetEntityId = ZONE_GATES[obj.target] ?? null;
    else if (obj.kind === "wave") targetEntityId = ZONE_GATES[obj.target ?? ""] ?? null;
    else if (obj.kind === "boss") targetEntityId = obj.targetId ?? null;
    else if (obj.kind === "kill") targetEntityId = obj.target ?? null;

    return {
      questId: quest.id,
      questTitle: quest.title,
      text: obj.text,
      hint: obj.hint ?? "",
      targetEntityId,
      current: next.current,
      needed: next.needed,
    };
  }

  // No quest in progress: point at the next person who has work to offer.
  for (const quest of ordered) {
    const prog = player.storyQuests?.[quest.id];
    if (prog?.done) continue;
    if (prog && prog.stage > 0) continue;
    if (!questUnlocked(player, quest)) continue;
    return {
      questId: quest.id,
      questTitle: quest.title,
      text: `Speak with ${npcLabel(quest.giverNpc)} to start "${quest.title}"`,
      hint: "New quest",
      targetEntityId: NPC_ENTITIES[quest.giverNpc] ?? null,
    };
  }
  return null;
}

export function journalViewModel(state: GameState) {
  const p = state.player;
  const main: any[] = [];
  const side: any[] = [];

  for (const q of STORY_QUESTS) {
    const prog = p.storyQuests?.[q.id];
    let status = "available";
    if (prog?.done) status = "done";
    else if (prog && prog.stage > 0) status = canComplete(state, q.id) ? "ready" : "active";
    else if (!questUnlocked(p, q)) status = "locked";

    const objectives = objectiveRows(state, q);
    // One explicit next step per row, worded like the HUD banner. A "ready"
    // row used to show all-green objectives and a pill, but never named who
    // takes the hand-in; an "active" row never said which objective is next.
    const needsChoice = status === "active" && !!q.choices?.length && !prog?.choiceId
      && objectives.every(o => o.done);
    const nextStep = status === "ready"
      ? `Return to ${npcLabel(q.turnInNpc ?? q.giverNpc)} to hand in "${q.title}"`
      : needsChoice
        ? `Return to ${npcLabel(q.turnInNpc ?? q.giverNpc)} and make your choice to finish "${q.title}"`
        : status === "active"
          ? (objectives.find(o => o.isNext)?.objective.text ?? null)
          : null;
    const row = {
      quest: q,
      status,
      // A pin on a done/unstarted quest is stale state, not a live track.
      tracked: p.storyTrackedQuestId === q.id && (status === "active" || status === "ready"),
      nextStep,
      rewards: rewardLine(q),
      objectives,
      // A "Locked" pill alone never said what unlocks it, and "Available"
      // never said who starts it — both are the journal's whole job.
      lockedByTitle: status === "locked" && q.requires
        ? (questById(q.requires)?.title ?? null) : null,
      startHint: status === "available"
        ? `Speak with ${npcLabel(q.giverNpc)} to start this quest.` : null,
      branchNote: branchNote(state, q),
    };

    if (q.main) main.push(row);
    else side.push(row);
  }

  // Entries unlock from play. Old saves unlocked the four starter entries with
  // their first oath point, so those four keep that rule and nothing is lost.
  const codex = CODEX_ENTRIES.map(entry => ({
    entry,
    unlocked: (p.codexUnlocked ?? []).includes(entry.id)
      || ((p.questPoints ?? 0) > 0 && LEGACY_CODEX_IDS.includes(entry.id)),
  }));

  const factions = FACTIONS.map(faction => {
    const rep = factionRepFor(p, faction.id);
    const { tier, nextTier, nextAt, toNext } = factionTierFor(rep);
    const alignedLeft = STORY_QUESTS.filter(
      q => QUEST_FACTION[q.id] === faction.id && !p.storyQuests?.[q.id]?.done,
    ).length;
    return {
      faction, rep, tier, nextTier, nextAt, toNext,
      // How standing moves, in one line the Factions tab can print as-is.
      howToEarn: alignedLeft > 0
        ? `+${FACTION_QUEST_REP} for each aligned quest you hand in (${alignedLeft} left — the reward line on each quest names its faction)`
          + ((faction.id === "lantern_keepers" || faction.id === "iron_vow")
            && !p.storyQuests?.["act3_the_ninth_lantern"]?.choiceId
            ? ", plus +100 if you choose this faction's way of lighting the Ninth Lantern in Act 3."
            : ".")
        : "Every aligned quest is handed in; this standing is final.",
    };
  });

  const bounties = BOUNTIES.map(b => {
    const bState = p.bounties?.[b.id];
    let status: "available" | "active" | "ready" | "claimed" = "available";
    if (bState?.claimed) status = "claimed";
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
    // Lantern Oath state in one truthful line for the journal header.
    lantern: carriedLanternSummary(p.lantern),
    // Step Sideways state + printed risks/rewards for the journal.
    sideways: sidewaysSummary(p.sideways, state.zoneId),
    // Wisp Notes read count + what wisps are, for the journal codex tab.
    wisps: wispSummary(p.sideways),
    factions,
    // The nine lanterns, derived from hand-ins (lanternWorld): the journal
    // Factions tab prints lit/unlit, the flame, and what lights next.
    lanterns: lanternState(p),
    lanternSummary: worldLanternSummary(lanternState(p)),
    // Lantern Shrines (shrines.ts): lit/unlit per shrine plus the wake
    // choice, for the journal Factions tab list.
    shrines: {
      summary: shrineSummary(p.sideways),
      litCount: p.sideways?.shrinesLit.length ?? 0,
      total: LANTERN_SHRINES.length,
      respawnShrine: p.sideways?.respawnShrine ?? null,
      list: LANTERN_SHRINES.map(shrine => ({
        shrine,
        lit: isShrineLit(p.sideways, shrine.id),
        wake: p.sideways?.respawnShrine === shrine.id,
      })),
    },
    guild: guildRank(p),
    titles: p.titles ?? ["Squire of the Ninth Oath"],
    activeTitle: p.activeTitle ?? "Squire of the Ninth Oath",
    bounties,
  };
}

/** One-line reward summary for the journal and the quest card. */
export function rewardLine(q: StoryQuest): string {
  const parts: string[] = [];
  if (q.rewardCoins) parts.push(`${q.rewardCoins} coins`);
  if (q.rewardXpSkill && q.rewardXpAmount) parts.push(`${q.rewardXpAmount} ${q.rewardXpSkill} XP`);
  if (q.rewardXp2Skill && q.rewardXp2Amount) parts.push(`${q.rewardXp2Amount} ${q.rewardXp2Skill} XP`);
  if (q.rewardItem) parts.push(getItem(q.rewardItem).name);
  if (q.rewardTitle) parts.push(`title "${q.rewardTitle}"`);
  // A catalogued boss objective also unlocks its Boss Codex entry and
  // cottage trophy on the kill — printed here so the reward is never a
  // surprise the journal forgot to mention.
  for (const obj of q.objectives) {
    if (obj.kind !== "boss") continue;
    const entry = bossCodexEntry(obj.targetId ?? obj.target ?? "");
    if (entry) parts.push(`Boss Codex: ${entry.name} + cottage trophy "${entry.trophyName}"`);
  }
  const aligned = factionForQuest(q.id);
  if (aligned) parts.push(`${aligned.name} +${FACTION_QUEST_REP} reputation`);
  parts.push(`${q.qp} Oath Points`);
  return parts.join(" · ");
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
  const b = BOUNTIES.find(item => item.id === bountyId);
  if (!b) return;
  if (!p.bounties) p.bounties = {};
  // Re-accepting an active (or claimed) bounty must not wipe progress.
  if (p.bounties[bountyId]) return;
  p.bounties[bountyId] = { progress: 0 };
  addChat(state, `🏹 Bounty Accepted: ${b.title}!`, "#00E5FF");
}

export function completeBounty(state: GameState, bountyId: string): void {
  const p = state.player;
  const bState = p.bounties?.[bountyId];
  const b = BOUNTIES.find(item => item.id === bountyId);
  if (!b || !bState || bState.claimed) return;
  // The board only shows Claim when ready; the engine enforces it too,
  // so no caller can pay a bounty that was never finished.
  if (!bState.done && (bState.progress ?? 0) < b.needed) return;

  bState.claimed = true;
  addToInventory(p, "coins", b.rewardCoins);
  soundEngine.playLevelUpJingle();
  addChat(state, `🎉 Bounty Claimed: ${b.title}! Received ${b.rewardCoins} Coins.`, "#00FF80");
}

export function restAtInn(state: GameState): void {
  const player = state.player;
  if (player.oathModes?.status === "fallen") return; // one life means one life
  if (countItem(player, "coins") < INN_REST_COST) {
    addChat(state, `You need ${INN_REST_COST} coins to rest in a warm bed.`, "#FF4444");
    return;
  }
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
  refillOathFlask(state); noteLedger(state, "inn_rest");
  player.clockOffsetTicks = (player.clockOffsetTicks ?? 0) + 500;
  soundEngine.playLevelUpJingle();
  addChat(state, "🛏️ You slept warmly by the hearth. Health, prayer, and stamina fully restored!", "#00FF80");
}

// === Endgame goals =========================================================
// After the last oath the main story is over. These goals give a finished
// hero a visible next step, built only from state the game already tracks.

export interface EndgameGoal {
  id: string;
  title: string;
  description: string;
  unit: string;
  target: number;
  progress: (player: PlayerState) => number;
}

function totalSkillLevels(player: PlayerState): number {
  const skills = (player.skills ?? {}) as Record<string, { level?: number } | undefined>;
  return Object.values(skills).reduce((sum, s) => sum + ((s && s.level) || 0), 0);
}

function namedKills(player: PlayerState): number {
  const kc = ((player.battleHonours && player.battleHonours.kc) || {}) as Record<string, number>;
  return Object.values(kc).reduce((sum, n) => sum + (n || 0), 0);
}

function albumCount(player: PlayerState): number {
  const album = (player.treasureAlbum ?? {}) as Record<string, number>;
  return Object.values(album).filter(n => (n || 0) > 0).length;
}

function coinTotal(player: PlayerState): number {
  const inv = (player.inventory ?? []) as ({ itemId?: string; amount?: number } | null)[];
  return inv.reduce((sum, slot) => sum + (slot && slot.itemId === "coins" ? (slot.amount || 0) : 0), 0);
}

function codexTotal(player: PlayerState): number {
  return codexUnlockedCount(player);
}

/** Long-term goals for a hero who has finished the story. */
export const ENDGAME_GOALS: EndgameGoal[] = [
  { id: "oath_warden", title: "Warden of the Nine", description: "Reach combat level 70.", unit: "combat", target: 70, progress: p => p.combatLevel ?? 1 },
  { id: "oath_trades", title: "Master of Many Trades", description: "Reach total level 500 across all skills.", unit: "levels", target: 500, progress: totalSkillLevels },
  { id: "oath_hunter", title: "Bane of the Deep", description: "Defeat 50 named monsters and bosses.", unit: "kills", target: 50, progress: namedKills },
  { id: "oath_relics", title: "Keeper of Relics", description: "Collect 20 different treasures for the album.", unit: "relics", target: 20, progress: albumCount },
  { id: "oath_fortune", title: "Oathsworn Fortune", description: "Hold 100,000 coins at once.", unit: "coins", target: 100000, progress: coinTotal },
  { id: "oath_huntmaster", title: "Huntmaster of the Nine", description: "Earn 100 slayer points from the Beastwarden.", unit: "points", target: 100, progress: p => p.slayerPoints ?? 0 },
  { id: "oath_lorekeeper", title: "Keeper of the Codex", description: `Unlock all ${CODEX_ENTRIES.length} codex entries.`, unit: "entries", target: CODEX_ENTRIES.length, progress: codexTotal },
];

export function endgameGoalsFor(player: PlayerState): { goal: EndgameGoal; progress: number; done: boolean }[] {
  return ENDGAME_GOALS.map(goal => {
    const progress = Math.min(goal.progress(player), goal.target);
    return { goal, progress, done: progress >= goal.target };
  });
}

/** The first unfinished long-term goal, or null when every goal is met. */
export function nextEndgameGoal(player: PlayerState): { goal: EndgameGoal; progress: number } | null {
  const next = endgameGoalsFor(player).find(row => !row.done);
  return next ? { goal: next.goal, progress: next.progress } : null;
}

// === Daily Oath ============================================================
// The old daily blessing (+250 once a day, HUD button) grown into the
// retention spine: a streak that pays a printed bonus, one rotating deed a
// day with its own printed reward, and town errands feeding both. Local
// date only, no network. Date/streak rules live in dailyOath.ts; the claim
// day is persisted by engine.ts (it once lived only in memory and the
// blessing re-armed on every reload).

/** Pay coins to the pack, or the bank when the pack cannot take them. */
function payCoins(state: GameState, coins: number, what: string): void {
  const p = state.player;
  if (!addToInventory(p, "coins", coins)) {
    p.bank["coins"] = (p.bank["coins"] ?? 0) + coins;
    addChat(state, `Your pack was full: ${coins} coins from ${what} went to your bank.`, "#FFD700");
  }
}

export function dailyBlessingDue(player: PlayerState, now: Date = new Date()): boolean {
  return dailyBlessingDueOn(player, now);
}

/**
 * Claim today's blessing once. Day 1 pays the original 250 coins; each
 * consecutive day adds a printed +25 up to +150. Returns false when today
 * is already claimed or the clock sits before the last claim day.
 */
export function claimDailyBlessing(state: GameState, now: Date = new Date()): boolean {
  const p = state.player;
  if (!dailyBlessingDue(p, now)) return false;
  const streak = nextStreak(p, now);
  const coins = dailyOathCoinsForStreak(streak);
  p.dailyBlessingOn = localDayKey(now);
  p.dailyOathStreak = streak;
  p.dailyOathBestStreak = Math.max(p.dailyOathBestStreak ?? 0, streak);
  p.dailyOathTotalClaims = (p.dailyOathTotalClaims ?? 0) + 1;
  payCoins(state, coins, "the Daily Oath");
  soundEngine.playLevelUpJingle();
  addChat(state,
    streak > 1
      ? `🕯️ Daily Oath kept: +${coins} coins. Day ${streak} of your streak — return tomorrow to keep it burning.`
      : `🕯️ Daily Oath kept: +${coins} coins. Return tomorrow to start a streak.`,
    "#00FF80");
  return true;
}

/** Claim today's finished deed bonus once. False until the deed is done. */
export function claimDailyObjective(state: GameState, now: Date = new Date()): boolean {
  const p = state.player;
  const view = dailyOathView(p, now, { errandReachable: state.zoneId !== "starter_isle" });
  if (!view.objectiveClaimable) return false;
  p.dailyOathObjectiveClaimedOn = view.dayKey;
  payCoins(state, view.objective.rewardCoins, "the Daily Oath deed");
  soundEngine.playLevelUpJingle();
  addChat(state,
    `🕯️ ${view.objective.title} rewarded: +${view.objective.rewardCoins} coins. A new deed waits tomorrow.`,
    "#00FF80");
  return true;
}

// === Town errands ==========================================================
// One small favour per dialog NPC per local day (townLife.TOWN_ERRANDS).
// Errands never gate a shop, bank or quest: they sit under the dialogue as
// an optional button, and the printed pay is the exact pay.

export interface TownErrandView {
  errand: TownErrand;
  have: number;
  /** Offered today (not already finished today / clock not wound back). */
  available: boolean;
  canFinish: boolean;
}

export function townErrandView(
  state: GameState,
  npcType: string,
  now: Date = new Date(),
): TownErrandView | null {
  const errand = errandForNpc(npcType);
  if (!errand) return null;
  const have = countItem(state.player, errand.itemId);
  const available = errandAvailable(state.player.townErrandsDone, errand.id, localDayKey(now));
  return { errand, have, available, canFinish: available && have >= errand.count };
}

/**
 * Hand in an errand: consume the items, pay the printed coins, stamp the
 * day, and count it toward today's deed when the deed asks for one.
 */
export function completeTownErrand(
  state: GameState,
  npcType: string,
  now: Date = new Date(),
): boolean {
  const view = townErrandView(state, npcType, now);
  if (!view || !view.canFinish) return false;
  const { errand } = view;
  if (!removeFromInventory(state.player, errand.itemId, errand.count)) return false;
  if (!state.player.townErrandsDone) state.player.townErrandsDone = {};
  state.player.townErrandsDone[errand.id] = localDayKey(now);
  payCoins(state, errand.rewardCoins, "the errand");
  soundEngine.playLevelUpJingle();
  addChat(state, `🤝 Errand done: +${errand.rewardCoins} coins. "${errand.thanks}"`, "#00FF80");
  const progress = recordDailyDeed(state.player, "errand", now);
  const objective = dailyOathView(state.player, now).objective;
  if (progress !== null && progress >= objective.needed) {
    addChat(state,
      `🕯️ Daily Oath deed done: ${objective.text}. Claim +${objective.rewardCoins} coins from the Daily Oath card.`,
      "#FFD700");
  }
  return true;
}

/** Town-life context for dialogue: phase from the world clock, OP, seed. */
export function townLineContext(state: GameState, now: Date = new Date()): TownLineContext {
  return {
    phase: phaseForTick(state.tick, state.player.clockOffsetTicks ?? 0),
    questPoints: state.player.questPoints ?? 0,
    // One seed per local day: lines feel daily, never flicker mid-talk.
    seed: Math.floor(now.getTime() / 86_400_000),
    lantern: lanternState(state.player),
  };
}
