// Progression & World Gating Engine for Eldmere: The Ninth Oath
import type { GameState, PlayerState } from "./engine";

export interface Gravestone {
  items: { itemId: string; amount: number }[];
  zoneId: string;
  deaths: number;
  expiresAt: number;
}

export const deathPenalty = {
  keepItems: 3,
  gravestone: true,
  gravestoneMinutes: 15,
};

export function deathReclaimFee(player: PlayerState): number {
  const deaths = player.gravestone?.deaths ?? 1;
  const baseFee = 250 * Math.min(deaths, 4);
  // Guildmasters and high-standing squires get a discount
  if (player.guild?.rank === "Owner" || player.activeTitle === "Grandmaster of Eldmere") {
    return Math.floor(baseFee * 0.5);
  }
  return baseFee;
}

export function canEnterZone(state: GameState, zoneId: string): { ok: boolean; message: string } {
  const p = state.player;
  const combatLvl = p.combatLevel ?? 3;

  // Starter Isle gate
  if (state.zoneId === "starter_isle" && zoneId === "brindle_mainland") {
    if ((p.quests.starter_isle ?? 0) < 6 && (p.tutorialStep ?? 0) < 6) {
      return {
        ok: false,
        message: "Speak with the Starter Isle instructors and defeat the cellar pest before boarding the ferry!",
      };
    }
    return { ok: true, message: "⛵ Ferried across the straits to Brindle Mainland. Welcome to Eldmere!" };
  }

  // Volcanic Cindervale Isle
  if (zoneId === "cindervale_isle" || zoneId === "dragon_crypt") {
    const hasShield = p.equipment.SHIELD === "anti_dragon_shield" || p.equipment.SHIELD === "dragonscale_shield";
    if (!hasShield && countItem(p, "anti_dragon_shield") === 0 && countItem(p, "dragonscale_shield") === 0) {
      return {
        ok: false,
        message: "⚠️ Scorching dragonfire fills Cindervale! You must possess an Anti-Dragon or Dragonscale Shield to survive.",
      };
    }
  }

  // Sunken Crypt / Skeleton Crypt
  if (zoneId === "skeleton_crypt") {
    if (combatLvl < 8) {
      return {
        ok: true,
        message: "⚠️ Warning: The crypt air is freezing cold and bone wardens roam within (Combat 8+ recommended).",
      };
    }
  }

  // Deep Wilderness
  if (zoneId === "deep_wilderness") {
    return {
      ok: true,
      message: "⚠️ Entering Deep Wilderness: Bosses strike with ferocious intensity!",
    };
  }

  // Chambers of the Deep / Xeric
  if (zoneId === "chambers_of_xeric") {
    if (combatLvl < 40) {
      return {
        ok: true,
        message: "⚠️ RAID CHALLENGE: The Chambers of the Deep test the strongest oathsworn warriors (Combat 40+ advised).",
      };
    }
  }

  return { ok: true, message: "" };
}

function countItem(player: PlayerState, itemId: string): number {
  let count = 0;
  for (const slot of player.inventory) {
    if (slot && slot.itemId === itemId) count += slot.amount;
  }
  return count;
}

export function bossRecommendation(bossId: string): {
  name: string;
  recommendedCombatLevel: number;
  weakness: string;
  tips: string;
} {
  switch (bossId) {
    case "boss_grimjaw":
      return {
        name: "Grimjaw the Warlord",
        recommendedCombatLevel: 20,
        weakness: "Magic spells & Slash attacks",
        tips: "Avoid standing directly in his ground-stomp path. Bring Cooked Trout or Salmon.",
      };
    case "boss_malakor":
      return {
        name: "Malakor the Deathless",
        recommendedCombatLevel: 25,
        weakness: "Crush weapons (Warhammers & Maces)",
        tips: "Equip Ghostspeak or Spirit-Tongue Amulet to pierce his spectral shroud. Use Prayer / Oath Radiance.",
      };
    case "boss_elvarg":
    case "boss_embermaw":
      return {
        name: "Cinderwyrm Embermaw",
        recommendedCombatLevel: 45,
        weakness: "Stab & Ice / Water elemental surges",
        tips: "MANDATORY: Equip Anti-Dragon Shield to deflect fatal dragon breath blasts!",
      };
    case "boss_tztok_jad":
      return {
        name: "Titan Ignis (Ember Caves Master)",
        recommendedCombatLevel: 65,
        weakness: "Ranged & precision prayer switches",
        tips: "Watch his animation: slam indicates ranged rockfalls; head tilt signals volcanic fireblasts.",
      };
    default:
      return {
        name: "Warden of Eldmere",
        recommendedCombatLevel: 15,
        weakness: "Balanced combat style",
        tips: "Keep food in your quick-action belt and retreat if health drops below 30%.",
      };
  }
}

export function checkProgression(_player: PlayerState) {}
