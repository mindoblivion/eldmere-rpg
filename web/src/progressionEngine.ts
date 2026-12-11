// Progression & World Gating Engine for Eldmere: The Ninth Oath
import type { GameState, PlayerState } from "./engine";
import { COMBAT_NPCS } from "./data/gameConfig";

export interface Gravestone {
  items: { itemId: string; amount: number; affix?: { displayName: string; rarity: string; mods: Record<string, number> } }[];
  zoneId: string;
  deaths: number;
  expiresAt: number;
  /** The reclaim fee is charged once per gravestone, not once per trip. */
  feePaid?: boolean;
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

  // Starter Isle gate: no side door (house portal, raid exit...) may
  // skip the tutorial either.
  if (state.zoneId === "starter_isle"
      && (zoneId === "brindle_mainland" || zoneId === "hero_cottage" || zoneId === "guild_hall")) {
    if ((p.tutorialStep ?? 0) < 7) {
      return {
        ok: false,
        message: "Speak with the Starter Isle instructors and defeat the cellar pest before boarding the ferry!",
      };
    }
    return { ok: true, message: zoneId === "brindle_mainland" ? "⛵ Ferried across the straits to Brindle Mainland. Welcome to Eldmere!" : "" };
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

  // Restless Graveyard Crypt: Malakor guards the story finale, so a weak
  // squire is turned away before the fight starts.
  if (zoneId === "skeleton_crypt") {
    if (combatLvl < 10) {
      return {
        ok: false,
        message: "⚠️ The crypt wardens bar your way. Finish the Act 1 quests first (Combat 10+ required).",
      };
    }
    if (combatLvl < 18) {
      return {
        ok: true,
        message: "⚠️ Warning: Malakor is a Combat 22 warlord (Combat 18+ advised). Bring food.",
      };
    }
  }

  // Deep Wilderness
  if (zoneId === "deep_emberwilds") {
    return {
      ok: true,
      message: "⚠️ Entering Deep Wilderness: Bosses strike with ferocious intensity!",
    };
  }

  // Ember Caves survival arena (Act 3)
  if (zoneId === "ember_caves") {
    if (combatLvl < 20) {
      return {
        ok: false,
        message: "⚠️ The Emberkin Champion turns you away. The waves start at Combat 20 (35+ advised).",
      };
    }
    if (combatLvl < 35) {
      return {
        ok: true,
        message: "⚠️ Warning: The Ember Caves waves climb fast (Combat 35+ advised). Bring food and a shield.",
      };
    }
  }

  // Grimjaw's Lair: warned, not walled (Act 4 sends you here).
  if (zoneId === "grimjaw_lair" && combatLvl < 40) {
    return { ok: true, message: "⚠️ Warning: Grimjaw is a Combat 45 warlord (Combat 40+ advised). Bring food." };
  }
  if ((zoneId === "shattered_gods_dungeon" || zoneId === "theatre_of_thorns") && combatLvl < 60) {
    return { ok: true, message: "⚠️ Warning: the bosses beyond are far above Combat 60. Bring food and a way back." };
  }

  // Chambers of the Deep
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

// Advice that the stat block does not hold. `advised` is a level a normal
// player has won at in the balance probe, so it stays at or below the block's
// own combat level. Names and levels come from COMBAT_NPCS: the journal used to
// carry a second hand-typed copy and drifted from the real data.
interface BossAdvice {
  advised: number;
  weakness: string;
  tips: string;
}

const BOSS_ADVICE: Record<string, BossAdvice> = {
  boss_grimjaw: {
    advised: 40,
    weakness: "Magic spells & Slash attacks",
    tips: "Avoid his ground stomp. Bring cooked trout.",
  },
  boss_malakor: {
    advised: 22,
    weakness: "Crush weapons (Warhammers & Maces)",
    tips: "Wear Ghostspeak Amulet; use Prayer.",
  },
  boss_elvarg: {
    advised: 50,
    weakness: "Stab & Ice / Water elemental surges",
    tips: "Equip Dragonscale Shield vs dragon breath.",
  },
  boss_tztok_jad: {
    advised: 70,
    weakness: "Ranged & precision prayer switches",
    tips: "Watch animations: slam=ranged, tilt=fire.",
  },
  boss_magmaw: {
    advised: 45,
    weakness: "Water spells, crush and ranged attacks",
    tips: "Avoid lava vents; keep food ready.",
  },
};

/** Zone aliases reuse an advice entry; Verza keeps the generic advice. */
const BOSS_ADVICE_ALIASES: Record<string, string> = {
  boss_embermaw: "boss_elvarg",
};

export function bossRecommendation(bossId: string): {
  name: string;
  recommendedCombatLevel: number;
  weakness: string;
  tips: string;
} {
  // COMBAT_NPCS also holds the zone aliases (boss_embermaw -> boss_elvarg),
  // so one lookup covers every id the quests use.
  const block = COMBAT_NPCS[bossId];
  const advice = BOSS_ADVICE[bossId] ?? BOSS_ADVICE[BOSS_ADVICE_ALIASES[bossId] ?? ""];

  if (!block) {
    return {
      name: "Warden of Eldmere",
      recommendedCombatLevel: 15,
      weakness: "Balanced combat style",
      tips: "Keep food in your quick-action belt and retreat if health drops below 30%.",
    };
  }

  const combatLevel = block.combatLevel ?? 1;
  return {
    name: block.name,
    recommendedCombatLevel: advice ? advice.advised : Math.max(1, Math.round(combatLevel * 0.8)),
    weakness: advice ? advice.weakness : "Balanced combat style",
    tips: advice ? advice.tips : "Keep food in your quick-action belt and retreat if health drops below 30%.",
  };
}

export function checkProgression(_player: PlayerState) {}
