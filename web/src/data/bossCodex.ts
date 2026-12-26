// Boss Codex catalogue (Lane C, 2026-12-25).
// One entry per boss entityType placed in zones.ts. Unlock state lives on
// the player save (defeatedBosses / displayedTrophy, add-only fields);
// this file is static content only — no save shape, no binary art.
// Portraits render through CreatureSprite, which falls back to
// ProceduralSprite when no sprite pack entry exists.

export interface BossCodexEntry {
  /** Boss entityType, e.g. "boss_grimjaw" — also the save/trophy id. */
  id: string;
  name: string;
  /** Shown while locked, so the hunt has a direction without spoiling lore. */
  haunt: string;
  combatLevel: number;
  lore: string;
  tactic: string;
  /** Name of the cottage trophy this boss grants when displayed. */
  trophyName: string;
}

export const BOSS_CODEX: BossCodexEntry[] = [
  {
    id: "boss_snagtooth", name: "Snagtooth, the Toll-Taker", haunt: "The south road out of Brindle, past the Town Guard",
    combatLevel: 12, trophyName: "Snagtooth's Toll Bell",
    lore: "Snagtooth rang his stolen toll bell at every cart on the south road and charged a loaf a wheel. The Town Guard let him, mostly because nobody had yet taught a new hero to step sideways.",
    tactic: "His Toll Slam paints red tiles before it lands — step off them, then hit him while he recovers. Below half health the slam strikes a cross, so step diagonally. Bring bread.",
  },
  {
    id: "boss_malakor", name: "Malakor, the Skeletal Warlord", haunt: "The Restless Crypt below Brindle's graveyard",
    combatLevel: 22, trophyName: "Malakor's Cracked War-Helm",
    lore: "A warlord of the old Concord who refused the grave when his oath went unkept. His bones still drill an army that no longer answers.",
    tactic: "Bring crush weapons and prayer. His guard breaks after each heavy overhead swing — punish the recovery, then step out of the bone nova.",
  },
  {
    id: "boss_grimjaw", name: "Grimjaw, the Goblin Warlord", haunt: "Grimjaw's Lair, south of Brindle",
    combatLevel: 45, trophyName: "Grimjaw's Iron Jaw-Trap",
    lore: "He united the warren clans with one promise: no goblin would ever bow to a lantern again. The jaw-trap he wears is both crown and warning.",
    tactic: "He calls adds at half health. Clear the warren-runners first, keep your back to a wall, and save your special attack for his enrage.",
  },
  {
    id: "boss_embermaw", name: "Embermaw the Cinderwyrm", haunt: "Cindervale Isle and its volcano crypt",
    combatLevel: 60, trophyName: "Embermaw's Cinder Scale",
    lore: "The Cinderwyrm nested in Cindervale's caldera long before the ferry ever sailed. Sailors say the volcano smokes because she is dreaming of gold.",
    tactic: "Dragonscale protection is not optional — her breath ignores ordinary armour. Fight at her flank, eat early, and never stand in the scorch line.",
  },
  {
    id: "boss_chaos_wisp", name: "Chaos Wisp", haunt: "The deep Emberwilds",
    combatLevel: 305, trophyName: "Chaos Wisp's Unlit Lantern",
    lore: "A lantern-flame that slipped its glass during the Shattering and learned to feed on spellfire instead. It still orbits the spot where its bearer fell.",
    tactic: "It mirrors your last combat style. Rotate styles every few hits and keep prayer up — the mirrored burst is the real boss.",
  },
  {
    id: "boss_venomara", name: "Venomara the Spider Queen", haunt: "The deep Emberwilds",
    combatLevel: 464, trophyName: "Venomara's Silk Crown",
    lore: "Venomara wove the Emberwilds' canopy into one web and taxed every traveller a memory. The husks in her silk still wear Concord colours.",
    tactic: "Antipoison before the pull, not after. Burn the egg sacs the moment they drop or the hatchlings will out-damage the queen.",
  },
  {
    id: "boss_ursalor", name: "Ursalor the Elder Bear", haunt: "The deep Emberwilds",
    combatLevel: 470, trophyName: "Ursalor's Elder Claw",
    lore: "Older than the pines he sleeps under, Ursalor was Wildheart's first warden. The Emberwilds did not corrupt him; they merely woke him hungry.",
    tactic: "His maul telegraphs with a raised paw — sidestep, don't tank it. Ranged kiting around the standing stones keeps you out of swipe range.",
  },
  {
    id: "boss_mutadile", name: "Mossasaur & Tree of Life", haunt: "Chambers of the Deep, Chamber 2",
    combatLevel: 580, trophyName: "Mossasaur's Heartwood Cutting",
    lore: "The Tree of Life grew a guardian from river-mud and old oath-water. It does not hate intruders; it simply composts them.",
    tactic: "Kill the healing roots as they sprout or the Mossasaur out-regenerates your damage. Save burst for the tidal surge window.",
  },
  {
    id: "boss_zilyana", name: "Commander Zilvara", haunt: "The Shattered Gods Dungeon",
    combatLevel: 596, trophyName: "Zilvara's Dawnlight Plume",
    lore: "Dawnlight's High Commander held her post through the Shattering and beyond death itself. Her orders still echo; only she remains to obey them.",
    tactic: "Her bodyguards heal her — drop them first. Pray against her ranged volley and close distance between salvos.",
  },
  {
    id: "boss_graardor", name: "General Graalor", haunt: "The Shattered Gods Dungeon",
    combatLevel: 624, trophyName: "Graalor's Warbringer Standard",
    lore: "The Warbringer High Warlord broke three sieges with one standard planted in the gatehouse. The standard never fell. Neither, quite, did he.",
    tactic: "His slam hits everyone in melee range — hit-and-run beats face-tanking. Keep prayer up for the thrown-axe phase.",
  },
  {
    id: "boss_tekton", name: "Ferron the Obsidian Smith", haunt: "Chambers of the Deep, Chamber 1",
    combatLevel: 650, trophyName: "Ferron's Obsidian Hammerhead",
    lore: "Ferron forged the Chambers' doors and then, dissatisfied, forged himself into their lock. His anvil still rings when the Deep is entered.",
    tactic: "He returns to the anvil to repair — that is your free damage window. Dodge the forge meteors; they leave burning ground.",
  },
  {
    id: "boss_verza", name: "Verza Thorne", haunt: "The Theatre of Thorns",
    combatLevel: 1040, trophyName: "Verza's Sanguine Rose",
    lore: "The Sanguine Queen turned her theatre into a garden and her audience into its soil. Every rose in the Theatre of Thorns was once applauding.",
    tactic: "Phase her down evenly and respect the blood pools — standing in them feeds her. The final phase is a damage race; bring your best food.",
  },
  {
    id: "boss_ulm", name: "The Great Ulm", haunt: "Chambers of the Deep, final chamber",
    combatLevel: 1043, trophyName: "Ulm's Crystal Fang",
    lore: "The ancient Dragon Wurm beneath Mount Quillmere dreamed the Chambers into being around itself. Waking it was the expedition's first mistake.",
    tactic: "Crystal rain marks its landing tiles — keep moving. Break the crystal shield before committing specials, and never stack with the lightning walls.",
  },
];

const BY_ID = new Map(BOSS_CODEX.map((b) => [b.id, b]));

export function bossCodexEntry(id: string): BossCodexEntry | undefined {
  return BY_ID.get(id);
}

export function isBossCodexId(id: unknown): id is string {
  return typeof id === "string" && BY_ID.has(id);
}
