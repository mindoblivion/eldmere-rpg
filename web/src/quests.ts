// Starter Isle tutorial progression.
//
// Quests live in storyEngine.ts. This module only holds the step-based
// onboarding on Starter Isle, which is not a quest and has no rewards.
import type { GameState } from "./engine";
import { countItem, teachLantern, teachSideways } from "./engine";

export type TutorialNpc = "npc_guide" | "npc_fishing_tutor" | "npc_mining_tutor" | "npc_combat_tutor";

/**
 * Tutorial steps:
 * 0 talk to guide (also kindles the oath lantern, lantern.ts), 1 chop logs,
 * 2 fish + cook shrimps, 3 mine + smelt bronze, 4 forge dagger,
 * 5 report to Combat Instructor, 6 kill a giant rat, 7 take the ferry.
 */
export function talkTutorialNpc(state: GameState, npc: TutorialNpc): void {
  const p = state.player;
  const step = p.tutorialStep ?? 0;
  if (npc === "npc_guide") {
    // The lantern lesson rides the first Guide talk, before any dark
    // area matters; teachLantern is idempotent for later talks. The
    // sideways step is taught in the same breath (teachLantern calls
    // teachSideways; the direct call covers heroes whose lantern was
    // already taught by an older save).
    teachLantern(state);
    teachSideways(state);
    if (step === 0) p.tutorialStep = 1;
    else if (step === 1 && countItem(p, "logs") > 0) p.tutorialStep = 2;
  } else if (npc === "npc_fishing_tutor") {
    if (step === 2 && countItem(p, "shrimps") > 0) p.tutorialStep = 3;
  } else if (npc === "npc_combat_tutor") {
    // Step 5 is "report to the Combat Instructor": the Mining Tutor's
    // step-5 line sends the hero to him, so talking to the Mining Tutor
    // must not mark that report done and skip the equip/rat briefing.
    if (step === 5) p.tutorialStep = 6;
  }
  // npc_mining_tutor advances nothing: smelting (3->4) and forging
  // (4->5) advance in tick.ts, and his dialogue only points onward.
}
