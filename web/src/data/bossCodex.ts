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
    tactic: "His Toll Slam paints red tiles before it lands — step off them, or tap PARRY (F) so it lands in the window and staggers him. Below half health the slam strikes a cross, so step diagonally. His poise bar breaks after a few solid hits; flask (Q) heals 40%.",
  },
  {
    id: "boss_malakor", name: "Malakor, the Skeletal Warlord", haunt: "The Restless Crypt below Brindle's graveyard",
    combatLevel: 22, trophyName: "Malakor's Cracked War-Helm",
    lore: "A warlord of the old Concord who refused the grave when his oath went unkept. His bones still drill an army that no longer answers.",
    tactic: "His Bone Spikes mark your tile and tiles around you — step off every marked tile before they rise. Magic bites deepest (his magic defence is his weakest); bring food for his melee.",
  },
  {
    id: "boss_grimjaw", name: "Grimjaw, the Goblin Warlord", haunt: "Grimjaw's Lair, south of Brindle",
    combatLevel: 45, trophyName: "Grimjaw's Iron Jaw-Trap",
    lore: "He united the warren clans with one promise: no goblin would ever bow to a lantern again. The jaw-trap he wears is both crown and warning.",
    tactic: "His Ground Slam marks a 3x3 square around you — move two tiles clear. Below half health he enrages: two Goblin Bruisers rush in and the slam grows to 5x5, so kill the bruisers and keep moving. Magic bites deepest.",
  },
  {
    id: "boss_embermaw", name: "Embermaw the Cinderwyrm", haunt: "Cindervale Isle and its volcano crypt",
    combatLevel: 60, trophyName: "Embermaw's Cinder Scale",
    lore: "The Cinderwyrm nested in Cindervale's caldera long before the ferry ever sailed. Sailors say the volcano smokes because she is dreaming of gold.",
    tactic: "Equip the Dragonscale (or anti-dragon) shield — it turns her Dragonfire aside. Her torrent marks a cross around you; step diagonally off it. Below half health she summons two Cinder Whelps and the torrent fills the whole 3x3, so move two tiles clear and eat early.",
  },
  {
    id: "boss_chaos_wisp", name: "Chaos Wisp", haunt: "The deep Emberwilds",
    combatLevel: 305, trophyName: "Chaos Wisp's Unlit Lantern",
    lore: "A lantern-flame that slipped its glass during the Shattering and learned to feed on spellfire instead. It still orbits the spot where its bearer fell.",
    tactic: "His Chaos Vortex marks your tile with a short wind-up — step off it every time it appears. Bring your best damage and food for his magic.",
  },
  {
    id: "boss_venomara", name: "Venomara the Spider Queen", haunt: "The deep Emberwilds",
    combatLevel: 464, trophyName: "Venomara's Silk Crown",
    lore: "Venomara wove the Emberwilds' canopy into one web and taxed every traveller a memory. The husks in her silk still wear Concord colours.",
    tactic: "Her Toxic Web marks your tile with a short wind-up — step off it. The fight is her heavy magic and the web. Magic bites deepest on her in return.",
  },
  {
    id: "boss_ursalor", name: "Ursalor the Elder Bear", haunt: "The deep Emberwilds",
    combatLevel: 470, trophyName: "Ursalor's Elder Claw",
    lore: "Older than the pines he sleeps under, Ursalor was Wildheart's first warden. The Emberwilds did not corrupt him; they merely woke him hungry.",
    tactic: "His Seismic Roar marks the row through you, one tile each side — step north or south off the row. His magic defence is by far his weakest, so spells outpace steel here.",
  },
  {
    id: "boss_mutadile", name: "Mossasaur & Tree of Life", haunt: "Chambers of the Deep, Chamber 2",
    combatLevel: 580, trophyName: "Mossasaur's Heartwood Cutting",
    lore: "The Tree of Life grew a guardian from river-mud and old oath-water. It does not hate intruders; it simply composts them.",
    tactic: "Its Water Surge marks the column through you, one tile above and below — step east or west off the column. Bring food for its ranged hits and steady damage.",
  },
  {
    id: "boss_zilyana", name: "Commander Zilvara", haunt: "The Shattered Gods Dungeon",
    combatLevel: 596, trophyName: "Zilvara's Dawnlight Plume",
    lore: "Dawnlight's High Commander held her post through the Shattering and beyond death itself. Her orders still echo; only she remains to obey them.",
    tactic: "Her Dawnlight Lightning marks a long cross through you — step diagonally off both arms. Close in between crosses and eat through her magic.",
  },
  {
    id: "boss_graardor", name: "General Graalor", haunt: "The Shattered Gods Dungeon",
    combatLevel: 624, trophyName: "Graalor's Warbringer Standard",
    lore: "The Warbringer High Warlord broke three sieges with one standard planted in the gatehouse. The standard never fell. Neither, quite, did he.",
    tactic: "His War Slam marks a 3x3 square around you wherever you stand — move two tiles clear, then re-engage. The slam and his melee are the whole fight. Magic bites deepest.",
  },
  {
    id: "boss_tekton", name: "Ferron the Obsidian Smith", haunt: "Chambers of the Deep, Chamber 1",
    combatLevel: 650, trophyName: "Ferron's Obsidian Hammerhead",
    lore: "Ferron forged the Chambers' doors and then, dissatisfied, forged himself into their lock. His anvil still rings when the Deep is entered.",
    tactic: "His Molten Sparks mark scattered tiles around you — stay off every marked tile. Magic bites deepest, and his melee hits hard, so eat early.",
  },
  {
    id: "boss_verza", name: "Verza Thorne", haunt: "The Theatre of Thorns",
    combatLevel: 150, trophyName: "Verza's Sanguine Rose",
    lore: "The Sanguine Queen turned her theatre into a garden and her audience into its soil. Every rose in the Theatre of Thorns was once applauding.",
    tactic: "She alternates two telegraphs: a Fireball that marks a 3x3 square around you (move two tiles clear) and a Rockfall that marks scattered tiles near you (stay off them). Dodge the marks and race her down.",
  },
  {
    id: "boss_ulm", name: "The Great Ulm", haunt: "Chambers of the Deep, final chamber",
    combatLevel: 1043, trophyName: "Ulm's Crystal Fang",
    lore: "The ancient Dragon Wurm beneath Mount Quillmere dreamed the Chambers into being around itself. Waking it was the expedition's first mistake.",
    tactic: "It alternates Falling Crystal, which marks a 3x3 square around you (move two tiles clear), and a Lightning Surge row through you (step north or south). ",
  },
];

const BY_ID = new Map(BOSS_CODEX.map((b) => [b.id, b]));

export function bossCodexEntry(id: string): BossCodexEntry | undefined {
  return BY_ID.get(id);
}

export function isBossCodexId(id: unknown): id is string {
  return typeof id === "string" && BY_ID.has(id);
}
