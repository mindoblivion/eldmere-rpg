// Quest and tutorial progression rules.
//
// These used to live inline in Dialogs.tsx render code, which made them
// impossible to test and allowed rewards to fire twice when the dialog
// re-rendered before a deferred update ran. Every mutation here is guarded
// by the current step so calling it twice is harmless.

import type { GameState, PlayerState } from "./engine";
import { addChat, addToInventory, addXp, countItem, removeFromInventory } from "./engine";
import { storyTrackerObjective } from "./storyEngine";
export { QUEST_ITEMS } from "./engine";


function hasAnywhere(player: PlayerState, itemId: string): boolean {
  if (countItem(player, itemId) > 0) return true;
  if (Object.values(player.equipment ?? {}).includes(itemId)) return true;
  return (player.bank?.[itemId] ?? 0) > 0;
}

/** Give back a quest-critical item if the player has lost it. Returns true if replaced. */
function replaceIfLost(state: GameState, itemId: string, label: string): boolean {
  if (hasAnywhere(state.player, itemId)) return false;
  if (!addToInventory(state.player, itemId, 1)) {
    addChat(state, `Your inventory is full. Make room so I can give you a new ${label}.`, "#FF9800");
    return false;
  }
  addChat(state, `You receive a replacement ${label}.`, "#FFD700");
  return true;
}

// ---------------------------------------------------------------- Tutorial

export type TutorialNpc = "npc_guide" | "npc_fishing_tutor" | "npc_mining_tutor" | "npc_combat_tutor";

/**
 * Tutorial steps:
 * 0 talk to guide, 1 chop logs, 2 fish + cook shrimps, 3 mine + smelt bronze,
 * 4 forge dagger, 5 report to Combat Instructor, 6 kill a giant rat, 7 take the ferry.
 */
export function talkTutorialNpc(state: GameState, npc: TutorialNpc): void {
  const p = state.player;
  const step = p.tutorialStep ?? 0;
  if (npc === "npc_guide") {
    if (step === 0) p.tutorialStep = 1;
    else if (step === 1 && countItem(p, "logs") > 0) p.tutorialStep = 2;
  } else if (npc === "npc_fishing_tutor") {
    if (step === 2 && countItem(p, "shrimps") > 0) p.tutorialStep = 3;
  } else if (npc === "npc_mining_tutor" || npc === "npc_combat_tutor") {
    if (step === 5) p.tutorialStep = 6;
  }
}

// ---------------------------------------------------------------- The Cook's Errand

export const COOK_INGREDIENTS = [
  { itemId: "top_quality_flour", entityId: "brindle_flour_bin", label: "Top-quality Flour", where: "Kitchen (North-West)" },
  { itemId: "super_fresh_egg", entityId: "egg_nest", label: "Super-fresh Egg", where: "Chicken coop (South-East)" },
  { itemId: "fresh_milk", entityId: "cow_1", label: "Fresh Milk", where: "Cow pasture (South-West)" },
] as const;

export function missingCookIngredients(player: PlayerState) {
  return COOK_INGREDIENTS.filter(i => countItem(player, i.itemId) === 0);
}

export function startCooksErrand(state: GameState): void {
  if ((state.player.quests.cooks_errand ?? 0) !== 0) return;
  state.player.quests.cooks_errand = 1;
  addChat(state, "📜 Quest Started: The Cook's Errand! Gather Flour, Egg, and Milk.", "#FFD700");
}

export function completeCooksErrand(state: GameState): boolean {
  const p = state.player;
  if (p.quests.cooks_errand !== 1 || missingCookIngredients(p).length > 0) return false;
  for (const i of COOK_INGREDIENTS) removeFromInventory(p, i.itemId, 1);
  addToInventory(p, "coins", 500);
  addToInventory(p, "cooked_shark", 10);
  addXp(p, "cooking", 500);
  p.quests.cooks_errand = 100;
  p.questPoints = (p.questPoints ?? 0) + 1;
  addChat(state, "🎉 Quest Complete: The Cook's Errand! (+1 Quest Point)", "#00FF44");
  return true;
}

/** Cows are combat NPCs, but while the player needs milk a click should milk them. */
export function wantsToMilkCow(player: PlayerState): boolean {
  return player.quests.cooks_errand === 1 && countItem(player, "fresh_milk") === 0;
}

// ---------------------------------------------------------------- Restless Ghost

export function startRestlessSpirit(state: GameState): void {
  const p = state.player;
  if ((p.quests.restless_spirit ?? 0) === 0) {
    addToInventory(p, "spirit_tongue_amulet", 1);
    p.quests.restless_spirit = 1;
    addChat(state, "📜 Quest Started: The Restless Spirit! Received Spirit-Tongue Amulet.", "#FFD700");
  } else if (p.quests.restless_spirit === 1) {
    replaceIfLost(state, "spirit_tongue_amulet", "Spirit-Tongue Amulet");
  }
}

export function completeRestlessSpirit(state: GameState): boolean {
  const p = state.player;
  if (p.quests.restless_spirit !== 1) return false;
  if (p.equipment.AMULET !== "spirit_tongue_amulet" || countItem(p, "golden_skull") === 0) return false;
  removeFromInventory(p, "golden_skull", 1);
  addXp(p, "prayer", 1125);
  p.quests.restless_spirit = 100;
  p.questPoints = (p.questPoints ?? 0) + 1;
  addChat(state, "🎉 Quest Complete: The Restless Spirit! (+1 Quest Point)", "#00FF44");
  return true;
}

// ---------------------------------------------------------------- Embermaw's Fall

export function startEmbermawQuest(state: GameState): void {
  const p = state.player;
  if ((p.quests.embermaw_quest ?? 0) === 0) {
    addToInventory(p, "dragonscale_shield", 1);
    p.quests.embermaw_quest = 1;
    addChat(state, "📜 Quest Started: Embermaw's Fall! Received Dragonscale Shield.", "#FFD700");
  } else if (p.quests.embermaw_quest === 1) {
    replaceIfLost(state, "dragonscale_shield", "Dragonscale Shield");
  }
}

export function completeEmbermawQuest(state: GameState): boolean {
  const p = state.player;
  if (p.quests.embermaw_quest !== 2) return false;
  addXp(p, "strength", 18650);
  addXp(p, "defence", 18650);
  addToInventory(p, "dragon_scimitar", 1);
  addToInventory(p, "dragon_plate_armor", 1);
  p.quests.embermaw_quest = 100;
  p.questPoints = (p.questPoints ?? 0) + 2;
  addChat(state, "🎉 Quest Complete: Embermaw's Fall! Unlocked Dragon Weapons & Armor! (+2 Quest Points)", "#00FF44");
  return true;
}

// ---------------------------------------------------------------- Objective tracker

export interface Objective { text: string; targetEntityId: string | null; hint: string }

/** Mainland objective shown in the HUD and highlighted on the map. */
export function mainlandObjective(player: PlayerState): Objective | null {
  const q = player.quests;
  if (q.cooks_errand === 1) {
    const missing = missingCookIngredients(player);
    if (missing.length === 0) {
      return { text: "Return the ingredients to the Head Cook (👨‍🍳)", targetEntityId: "brindle_cook", hint: "Kitchen (North-West)" };
    }
    const next = missing[0];
    return {
      text: `Gather ${missing.map(m => m.label).join(", ")} for the Head Cook`,
      targetEntityId: next.entityId,
      hint: next.where,
    };
  }
  if (q.restless_spirit === 1) {
    if (countItem(player, "golden_skull") > 0) {
      const wearing = player.equipment.AMULET === "spirit_tongue_amulet";
      return {
        text: wearing ? "Return the Golden Skull to the Restless Spirit (👻)" : "Equip the Spirit-Tongue Amulet, then speak to the Restless Spirit (👻)",
        targetEntityId: "brindle_ghost",
        hint: "Graveyard (North-West)",
      };
    }
    return { text: "Enter Graveyard Crypt (🕳️) to recover Golden Skull", targetEntityId: "crypt_entrance", hint: "North-West Graveyard" };
  }
  if (q.embermaw_quest === 1) {
    return { text: "Board Cindervale Ship (⛵) & Slay Embermaw the Dragon", targetEntityId: "cindervale_ferry_dock", hint: "Eastern Harbor" };
  }
  if (q.embermaw_quest === 2) {
    return { text: "👑 Return to Guildmaster Brian (⚔️) to claim Embermaw's Fall reward!", targetEntityId: "brindle_weapon_shopkeeper", hint: "Weaponry Shop" };
  }
  return null;
}

/** Fallback objective when no quest is in progress. */
export function nextQuestSuggestion(player: PlayerState): Objective {
  const q = player.quests;
  if ((q.cooks_errand ?? 0) === 0) return { text: "Start The Cook's Errand: speak to the Head Cook (👨‍🍳)", targetEntityId: "brindle_cook", hint: "Kitchen (North-West)" };
  if ((q.restless_spirit ?? 0) === 0) return { text: "Start The Restless Spirit: speak to Father Joshua (👴)", targetEntityId: "brindle_priest", hint: "Church (North)" };
  if ((q.embermaw_quest ?? 0) === 0) return { text: "Start Embermaw's Fall: speak to Guildmaster Brian (⚔️)", targetEntityId: "brindle_weapon_shopkeeper", hint: "Weaponry Shop" };
  return { text: "All main quests complete. Take a Slayer task, run Ember Caves, or try a raid.", targetEntityId: null, hint: "Anywhere" };
}

/**
 * HUD tracker priority: a story quest the player explicitly tracked (or the
 * active main-story quest) outranks the legacy mainland quests; otherwise
 * legacy in-progress quests show first, then any story objective, then the
 * next legacy suggestion. Tutorial objectives are handled by the HUD itself.
 */
export function combinedObjective(state: GameState): Objective {
  const story = storyTrackerObjective(state);
  const trackedId = state.player.storyTrackedQuestId;
  if (story && trackedId && story.questId === trackedId) return story;
  const legacy = mainlandObjective(state.player);
  if (legacy) return legacy;
  if (story) return story;
  return nextQuestSuggestion(state.player);
}
