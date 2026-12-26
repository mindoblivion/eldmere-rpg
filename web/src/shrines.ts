// Lantern Shrines (Step Sideways wave, Lane B, Dec 26 2026).
//
// One unlit shrine stands near the entrance of every zone except the
// three expedition arenas (Ember Caves, Chambers of the Deep, Theatre
// of Thorns): those keep their own entry rules and active-instance
// state machines, so a shrine inside them could be used to skip a wave
// or raid start. That exclusion is printed in the journal, not hidden.
//
// Rules (printed in the shrine dialog, the journal and the codex, kept
// in sync with the engine actions in engine.ts):
//  * Stand beside a shrine and tap it. Relighting needs your carried
//    oath lantern taught AND lit — a doused lantern kindles nothing.
//  * A lit shrine lights SHRINE_RADIUS tiles around it in dark zones.
//  * Rest at a lit shrine: Hitpoints, Oath Radiance (prayer), Special
//    Attack and Run Energy refill to full (amounts printed in chat),
//    resting steps you out of the Gloom, and the zone's ordinary
//    creatures return to their posts (warned on the rest button).
//    Bosses, quest state, secrets and lit shrines never reset.
//  * Fast travel runs shrine to shrine only: stand beside a lit shrine
//    and choose another lit shrine. It is blocked in the Gloom, in
//    combat, while a boss fight is live, and inside an active
//    expedition; the Deep Emberwilds wards also block travel OUT of
//    that shrine (walk south past the boundary, as Home Teleport
//    already requires). Zone entry gates (dragon shield, Combat
//    levels, the Starter Isle ferry rule) still apply on arrival.
//  * Death wakes you at your chosen wake shrine — the last shrine you
//    relit or rested at, unless you pick another lit shrine or Brindle
//    Plaza in the journal/shrine dialog. Tutorial deaths on Starter
//    Isle still wake with the Guide. The gravestone rules are
//    unchanged wherever you wake.
//
// This module is pure data + predicates (no engine import) so engine,
// canvas, HUD, dialogs and tests read the same truth. State-changing
// actions live in engine.ts (relightShrine / restAtShrine /
// travelToShrine / setRespawnShrine).

import type { SidewaysState } from "./sideways";
export type { SidewaysState } from "./sideways";
export { defaultSidewaysState } from "./sideways";

export interface LanternShrine {
  id: string;
  zoneId: string;
  /** Zone display name, printed in journal/map lists. */
  zoneName: string;
  name: string;
  x: number;
  y: number;
  /** Free tile beside the shrine where travel/death arrival stands. */
  arriveX: number;
  arriveY: number;
  /** One lore line, shown on relight and in the journal list. */
  lore: string;
}

/** Tiles a lit shrine lights in a dark zone (same reach as a placed lantern). */
export const SHRINE_RADIUS = 3;

// Tiles were checked against each zone's blocked/prop/entity/building
// tiles: every shrine stands on a free tile near the zone entrance
// (Starter Isle reuses the existing lantern_shrine prop tile by the
// altar), and every arrival tile is free and reachable from spawn.
// tests/sideways-shrines.ts pins all of that against the live zones.
export const LANTERN_SHRINES: LanternShrine[] = [
  {
    id: "shrine_starter_isle", zoneId: "starter_isle", zoneName: "Starter Isle",
    name: "Shrine of First Light", x: 12, y: 5, arriveX: 12, arriveY: 6,
    lore: "Every Keeper's road starts at a small light somebody bothered to tend.",
  },
  {
    id: "shrine_brindle", zoneId: "brindle_mainland", zoneName: "Brindle (Mainland)",
    name: "Shrine of the Plaza Hearth", x: 18, y: 19, arriveX: 19, arriveY: 20,
    lore: "Brindle built its plaza around this stone, then forgot why. The stone remembers.",
  },
  {
    id: "shrine_grimjaw", zoneId: "grimjaw_lair", zoneName: "Grimjaw's Lair",
    name: "Shrine of the Toll Road", x: 10, y: 21, arriveX: 11, arriveY: 21,
    lore: "Grimjaw charges a toll for the road. He has never once charged the shrine.",
  },
  {
    id: "shrine_skeleton_crypt", zoneId: "skeleton_crypt", zoneName: "Restless Graveyard Crypt",
    name: "Shrine of the Quiet Graves", x: 10, y: 19, arriveX: 11, arriveY: 19,
    lore: "The wardens lit this before every watch, so the dead would know the living were near.",
  },
  {
    id: "shrine_dragon_crypt", zoneId: "dragon_crypt", zoneName: "Cindervale Dragon Crypt",
    name: "Shrine of Ash and Scale", x: 12, y: 23, arriveX: 13, arriveY: 23,
    lore: "Dragonfire cannot melt it and dragon pride will not touch it. Small mercies.",
  },
  {
    id: "shrine_slayer_crypt", zoneId: "slayer_crypt", zoneName: "Slayer Dungeon",
    name: "Shrine of the Patient Blade", x: 11, y: 21, arriveX: 12, arriveY: 21,
    lore: "Slayers rest here before the deep floor, and leave one candle for whoever follows.",
  },
  {
    id: "shrine_hero_cottage", zoneId: "hero_cottage", zoneName: "Hero's Cottage",
    name: "Shrine of the Home Hearth", x: 10, y: 17, arriveX: 11, arriveY: 17,
    lore: "A shrine by your own door: the road home should end in lamplight.",
  },
  {
    id: "shrine_deep_emberwilds", zoneId: "deep_emberwilds", zoneName: "Deep Emberwilds (Danger Zone)",
    name: "Shrine of the Last Boundary", x: 14, y: 28, arriveX: 15, arriveY: 28,
    lore: "The wards let light in and nothing out. Past this stone, you walk home like everyone else.",
  },
  {
    id: "shrine_cindervale", zoneId: "cindervale_isle", zoneName: "Cindervale Volcanic Isle",
    name: "Shrine of the Boiling Strait", x: 10, y: 20, arriveX: 11, arriveY: 20,
    lore: "Ferrymen swear the flame leans toward Brindle, even when the wind says otherwise.",
  },
  {
    id: "shrine_farming_guild", zoneId: "farming_guild", zoneName: "Farming Guild Sanctuary",
    name: "Shrine of Green Rows", x: 8, y: 16, arriveX: 9, arriveY: 16,
    lore: "Seedlings are raised in its light through the cold months. It has never once gone out by itself.",
  },
  {
    id: "shrine_guild_hall", zoneId: "guild_hall", zoneName: "Guild Hall",
    name: "Shrine of the Sworn Banner", x: 7, y: 14, arriveX: 8, arriveY: 14,
    lore: "New guilds light it together and argue, happily, about whose oath it heard first.",
  },
  {
    id: "shrine_sunken_crypts", zoneId: "sunken_crypts", zoneName: "Sunken Crypts",
    name: "Shrine of the Drowned Bell", x: 10, y: 20, arriveX: 11, arriveY: 20,
    lore: "Under the floodwater a bell still rings at dusk. The shrine answers with light.",
  },
  {
    id: "shrine_shattered_gods", zoneId: "shattered_gods_dungeon", zoneName: "Shattered Gods Dungeon",
    name: "Shrine of the Frozen Truce", x: 12, y: 22, arriveX: 13, arriveY: 22,
    lore: "Two armies froze mid-battle around this stone. Neither side ever struck it. That was the truce.",
  },
];

export const SHRINE_IDS = new Set(LANTERN_SHRINES.map(s => s.id));

export function shrineById(id: string | null | undefined): LanternShrine | null {
  return LANTERN_SHRINES.find(s => s.id === id) ?? null;
}

export function shrineInZone(zoneId: string): LanternShrine | null {
  return LANTERN_SHRINES.find(s => s.zoneId === zoneId) ?? null;
}

export function isShrineLit(sideways: SidewaysState | undefined, id: string): boolean {
  return !!sideways?.shrinesLit.includes(id);
}

/** The shrine the hero wakes at after death, or null for Brindle Plaza. */
export function wakeShrine(sideways: SidewaysState | undefined): LanternShrine | null {
  if (!sideways?.respawnShrine) return null;
  const shrine = shrineById(sideways.respawnShrine);
  return shrine && isShrineLit(sideways, shrine.id) ? shrine : null;
}

/** Light a lit shrine casts in its zone, for lantern.ts light checks. */
export function shrineLightSource(
  sideways: SidewaysState | undefined,
  zoneId: string,
): { x: number; y: number; radius: number }[] {
  const shrine = shrineInZone(zoneId);
  if (!shrine || !isShrineLit(sideways, shrine.id)) return [];
  return [{ x: shrine.x, y: shrine.y, radius: SHRINE_RADIUS }];
}

/** One-line state for HUD/journal, truthful about the count. */
export function shrineSummary(sideways: SidewaysState | undefined): string {
  const lit = sideways?.shrinesLit.length ?? 0;
  const wake = wakeShrine(sideways);
  return `Lantern shrines ${lit}/${LANTERN_SHRINES.length} lit`
    + ` · you wake ${wake ? `at the ${wake.name} (${wake.zoneName})` : "in Brindle Plaza"} after death.`;
}

/** The printed rules, shared by the shrine dialog and the journal. */
export const SHRINE_RULES =
  `Relight a shrine with your lit oath lantern (${LANTERN_SHRINES.length} shrines, one near the entrance of every zone except the Ember Caves, Chambers of the Deep and Theatre of Thorns expeditions). `
  + "Rest at a lit shrine to refill Hitpoints, Oath Radiance, Special Attack and Run Energy and step out of the Gloom — resting wakes the wilds: ordinary creatures return to their posts, bosses do not reset. "
  + "Fast travel runs from one lit shrine to another, and is blocked in the Gloom, in combat, during a boss fight or an active expedition, and out of the Deep Emberwilds (its wards hold). "
  + "Resting steps you out of the Gloom and resets Gloom pressure to 0. After death you wake at the last shrine you relit or rested at, or in Brindle Plaza if you choose — pick in the journal; dying also resets Gloom pressure to 0. "
  + "Tutorial deaths on Starter Isle still wake with the Guide, and gravestone rules never change.";
