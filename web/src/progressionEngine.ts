// Progression integration: milestone gates, boss tuning, death penalty.
// Tuning data lives in progression.ts (sibling-owned); this file maps its
// gates onto zones and enforces them where doing so cannot break the
// existing quest flow:
//   ENFORCED  grimjaw_lair (boss den), chambers_of_the_deep,
//             theatre_of_thorns (endgame raids)
//   SIGNPOST  skeleton_crypt, dragon_crypt, slayer_crypt, deep_emberwilds —
//             entry allowed with a clear "requires X level Y" warning,
//             because early quests (Restless Spirit, Embermaw's Fall,
//             story beats) route through them below gate levels.
// Gear gates are enforced at equip time via item level/skill requirements.

import type { GameState } from "./engine";
import { getSkillLevel } from "./engine";
import {
  LEVEL_CAP, MILESTONE_GATES, DEATH_PENALTY, BOSS_TUNING, deathReclaimFee,
} from "./progression";

export { LEVEL_CAP, deathReclaimFee };

export interface GateCheck { ok: boolean; message: string; enforced: boolean }

const GATE_ZONES: Record<string, { gateId: string; enforced: boolean }> = {
  grimjaw_lair: { gateId: "grimjaw_lair", enforced: true },
  chambers_of_the_deep: { gateId: "deep_endgame", enforced: true },
  theatre_of_thorns: { gateId: "deep_endgame", enforced: true },
  skeleton_crypt: { gateId: "skeleton_crypt", enforced: false },
  dragon_crypt: { gateId: "embermaw_boss", enforced: false },
  slayer_crypt: { gateId: "bloodfiend_slayer", enforced: false },
  deep_emberwilds: { gateId: "deep_endgame", enforced: false },
};

export function gateById(gateId: string) {
  return MILESTONE_GATES.find(g => g.id === gateId) ?? null;
}

/** Unmet requirements for a gate, as "skill level Y (you are Z)" strings. */
export function unmetRequirements(state: GameState, gateId: string): string[] {
  const gate = gateById(gateId);
  if (!gate) return [];
  return gate.requirements
    .filter(r => getSkillLevel(state.player, r.skill) < r.level)
    .map(r => `${r.skill} level ${r.level} (you are ${getSkillLevel(state.player, r.skill)})`);
}

export function checkGate(state: GameState, gateId: string): GateCheck {
  const gate = gateById(gateId);
  const unmet = unmetRequirements(state, gateId);
  if (!gate || unmet.length === 0) return { ok: true, message: "", enforced: true };
  return {
    ok: false,
    enforced: true,
    message: `🔒 ${gate.name} requires ${unmet.join(", ")}. Train up and return!`,
  };
}

/** Zone-entry check enforced in engine.changeZone. */
export function canEnterZone(state: GameState, zoneId: string): GateCheck {
  const mapping = GATE_ZONES[zoneId];
  if (!mapping) return { ok: true, message: "", enforced: true };
  const res = checkGate(state, mapping.gateId);
  if (res.ok) return res;
  if (mapping.enforced) return res;
  // Signpost only: warn clearly, allow entry (quest flow depends on it).
  return { ok: true, enforced: false, message: `⚠️ ${res.message.replace("🔒 ", "")} Enter at your own risk.` };
}

export function bossTuningFor(entityType: string) {
  return BOSS_TUNING.find(b => b.bossId === entityType) ?? null;
}

/** Recommended-level line for journal/dialogue, or null when untuned. */
export function bossRecommendation(entityType: string): string | null {
  const t = bossTuningFor(entityType);
  return t ? `⚠️ Recommended combat level ${t.recommendedCombatLevel}+ · ${t.recommendedHp}+ HP` : null;
}

export interface Gravestone {
  items: { itemId: string; amount: number }[];
  zoneId: string;
  deaths: number;
  expiresAt: number; // epoch ms; unreclaimed items are lost after this
}

export const deathPenalty = DEATH_PENALTY;
