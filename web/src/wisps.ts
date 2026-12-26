// Wisp Notes + the Step Sideways save shape (Dec 26 2026, Wave A lane C).
//
// Wisp Notes are authored, offline flavour: little lights left by the
// Lantern Keepers of old near secrets, bosses, shrines and gloom gates.
// They are NOT messages from other players — Eldmere is single-player
// and offline, and nothing here reads or writes anything off-device.
// Most wisps hint true. A few are tricksters: they giggle, and the
// reading card says so plainly, so a misleading note is flavour the
// player can spot, never a trap dressed as help.
//
// This module is pure data + predicates (no engine import), like
// lantern.ts, so engine, canvas, HUD, journal and tests share one
// truth. State-changing actions live in engine.ts (readWispNote).
//
// Save shape: `player.sideways` is shared by the whole Step Sideways
// wave and owned by sideways.ts; engine.sanitizeSideways is the single
// sanitizer (known-roster filtering for shrines, wisps and gloom
// secrets alike, unknown future keys preserved).

import type { SidewaysState } from "./sideways";
export type { SidewaysState } from "./sideways";
export { defaultSidewaysState } from "./sideways";

export type WispKind = "hint" | "lore" | "trickster";
export type WispAnchor = "secret" | "boss" | "shrine" | "gloom-gate" | "place";

export interface WispNote {
  id: string;
  zoneId: string;
  x: number;
  y: number;
  kind: WispKind;
  anchor: WispAnchor;
  /** Short name for the reading card, e.g. "Wisp by the gloom grove". */
  title: string;
  /** The note itself. Original, authored text; never player-written. */
  text: string;
  /** Teaching note: drawn warm gold and steady, never a lie (research
   *  lane 3: dev guidance must never be mistaken for a trickster). */
  tutorial?: boolean;
}

/** Chebyshev tiles from which a tapped wisp can be read. */
export const WISP_READ_RADIUS = 2;

// Every tile below was checked free: inside its zone, not blocked, no
// entity or prop standing on it, and clear of exits and quest routes,
// so a wisp can never block progress (tests/sideways-wisps.ts pins
// this). Boss wisps sit on the approach, not in the arena centre.
// Shrine wisps sit beside the shrine/altar props — never on a shrine
// tile or a shrine arrival tile (cross-lane overlap is test-pinned).
export const WISP_NOTES: WispNote[] = [
  {
    id: "wisp_starter_grove", zoneId: "starter_isle", x: 5, y: 3,
    tutorial: true,
    kind: "hint", anchor: "gloom-gate", title: "Wisp in the gloom grove",
    text: "The gloom ahead is a door that pretends to be a wall. Carried light only shows it. Set a lantern down beside it, and the path behind will stay open for good.",
  },
  {
    id: "wisp_starter_shrine", zoneId: "starter_isle", x: 11, y: 6,
    tutorial: true,
    kind: "lore", anchor: "shrine", title: "Wisp by the lantern shrine",
    text: "Keepers leave a light where the road turns, so the next traveller knows someone passed this way and meant them well. That is the whole of the oath, most days.",
  },
  {
    id: "wisp_starter_dock", zoneId: "starter_isle", x: 9, y: 15,
    kind: "trickster", anchor: "place", title: "Wisp by the departure dock",
    text: "Psst. The ferry captain is secretly three goblins in a coat, and the fare is cheaper if you wink twice. Trust me. I am a very honest light.",
  },
  {
    id: "wisp_brindle_snagtooth", zoneId: "brindle_mainland", x: 20, y: 31,
    kind: "hint", anchor: "boss", title: "Wisp on the south road",
    text: "Something ahead paints the ground red before it strikes. Step off the colour, then answer while it catches its breath. When it is hurt and angry, the paint spreads in a cross — step diagonally.",
  },
  {
    id: "wisp_brindle_chapel", zoneId: "brindle_mainland", x: 15, y: 11,
    kind: "lore", anchor: "shrine", title: "Wisp by the chapel altar",
    text: "Father Joshua rings the bell for the graveyard, not the town. The dead like to know the hour. It reminds them they are finished, and most of them are glad of it.",
  },
  {
    id: "wisp_brindle_graveyard", zoneId: "brindle_mainland", x: 7, y: 7,
    kind: "trickster", anchor: "place", title: "Wisp among the gravestones",
    text: "Dig under the roundest stone with a spoon and you will find the mayor's secret jam. I have seen it. I have tasted it. It tastes of victory and plums.",
  },
  {
    id: "wisp_brindle_boundary", zoneId: "brindle_mainland", x: 20, y: 4,
    kind: "hint", anchor: "place", title: "Wisp at the Emberwilds boundary",
    text: "North of here the ash falls like grey snow and the beasts hunt by smell. Good food, a shield, and a lit lantern. In that order, and do not skip the food.",
  },
  {
    id: "wisp_grimjaw", zoneId: "grimjaw_lair", x: 12, y: 14,
    kind: "hint", anchor: "boss", title: "Wisp in the warren",
    text: "The warlord's slam marks a square around you — move two tiles clear, not one. When he rages, bruisers rush in and the square grows. Thin the crowd, keep moving.",
  },
  {
    id: "wisp_crypt_niche", zoneId: "skeleton_crypt", x: 17, y: 3,
    kind: "hint", anchor: "gloom-gate", title: "Wisp in the Restless Crypt",
    text: "The gloom in the corner is thicker than the rest, and thickness means hiding. A lantern set down nearby burns the hiding away. What it guards has waited a century; it can wait for your light.",
  },
  {
    id: "wisp_malakor", zoneId: "skeleton_crypt", x: 12, y: 13,
    kind: "hint", anchor: "boss", title: "Wisp before the warden's altar",
    text: "The warlord who refused the grave still drills his bones. His spikes rise where you stand, so never stand still — and his old armour never learned to fear magic.",
  },
  {
    id: "wisp_slayer_alcove", zoneId: "slayer_crypt", x: 5, y: 20,
    kind: "hint", anchor: "gloom-gate", title: "Wisp in the Slayer Crypt",
    text: "A slayer once kept a bolt-hole in this dark, stocked for a retreat that never came. The gloom sealed it faithfully. Placed light, not carried light, is the key it respects.",
  },
  {
    id: "wisp_dark_beast", zoneId: "slayer_crypt", x: 13, y: 17,
    kind: "hint", anchor: "boss", title: "Wisp on the deep floor",
    text: "Even the restless dead keep clear of the hooves down here. Bring prayer and your best steel, and let the bloodfiends above teach your hands before this one tests them.",
  },
  {
    id: "wisp_sunken_vault", zoneId: "sunken_crypts", x: 5, y: 3,
    kind: "hint", anchor: "gloom-gate", title: "Wisp in the Sunken Crypts",
    text: "No flood reached the vault in the corner; gloom sealed it instead of water. Set a lantern by the dark and the tithe that was never collected is yours to claim.",
  },
  {
    id: "wisp_sunken_chest", zoneId: "sunken_crypts", x: 12, y: 15,
    kind: "lore", anchor: "secret", title: "Wisp by the crypt chest",
    text: "Water carries sound a long way down here. The wardens counted coins by ear and could name a thief by his splash. Walk soft, and the crypt keeps your secret too.",
  },
  {
    id: "wisp_dragon_crypt", zoneId: "dragon_crypt", x: 14, y: 14,
    kind: "hint", anchor: "boss", title: "Wisp in the dragon crypt",
    text: "She dreams of gold, and her breath is the dream catching fire. A dragonscale shield turns the torrent aside; without one, step diagonally off the cross it paints.",
  },
  {
    id: "wisp_ember_caves", zoneId: "ember_caves", x: 13, y: 17,
    kind: "hint", anchor: "place", title: "Wisp in the Ember Caves",
    text: "The Champion keeps the count of every wave, and pays in ember tokens. Fifty tokens is the price of being known by name here. Eat between waves; pride is not food.",
  },
  {
    id: "wisp_chambers", zoneId: "chambers_of_the_deep", x: 14, y: 16,
    kind: "lore", anchor: "boss", title: "Wisp in the Chambers of the Deep",
    text: "Three old powers hold these halls and none of them agree on anything except this: heroes should knock. Nobody knocks. The chest at the end is their apology.",
  },
  {
    id: "wisp_theatre", zoneId: "theatre_of_thorns", x: 12, y: 12,
    kind: "hint", anchor: "boss", title: "Wisp in the Theatre of Thorns",
    text: "The queen loves a good ending and watches from the royal box. The seats are empty, but the applause never stops. Give her a performance, not a tragedy — watch the floor, not the box.",
  },
  {
    id: "wisp_shattered_centre", zoneId: "shattered_gods_dungeon", x: 14, y: 10,
    kind: "lore", anchor: "place", title: "Wisp between the two halls",
    text: "Two old armies still stand here, frozen mid-argument. The floor is cracked by a blow no one can name. Stand between the generals and you stand on the argument itself.",
  },
  {
    id: "wisp_shattered_west", zoneId: "shattered_gods_dungeon", x: 8, y: 12,
    kind: "hint", anchor: "boss", title: "Wisp in the west hall",
    text: "The general of the west hall judges a hero by the gear they keep in repair. Come mended, come fed, and do not let his first charge teach you the shape of the room.",
  },
  {
    id: "wisp_chaos_wisp", zoneId: "deep_emberwilds", x: 16, y: 9,
    kind: "hint", anchor: "boss", title: "Wisp near the unlit lantern",
    text: "Careful. One of us slipped its glass long ago and learned to feed on spellfire. Its vortex marks where you stand — step off it every time, and do not call it cousin.",
  },
  {
    id: "wisp_venomara", zoneId: "deep_emberwilds", x: 24, y: 15,
    kind: "hint", anchor: "boss", title: "Wisp under the webbed canopy",
    text: "The Spider Queen taxed every traveller a memory, and the husks in her silk still wear Concord colours. Her web marks your tile before it falls. Magic bites deepest on her in return.",
  },
  {
    id: "wisp_ursalor", zoneId: "deep_emberwilds", x: 8, y: 15,
    kind: "lore", anchor: "boss", title: "Wisp in the elder bear's woods",
    text: "The old bear was ancient when the boundary post was a sapling. Hunters leave him the deep woods and he leaves them the road. It is the oldest treaty in Eldmere.",
  },
  {
    id: "wisp_cindervale", zoneId: "cindervale_isle", x: 12, y: 16,
    kind: "lore", anchor: "boss", title: "Wisp below the caldera",
    text: "Sailors say the volcano smokes because she is dreaming of gold. The ferrymen say it smokes because it is a volcano. Both crews bring a shield, just in case.",
  },
  {
    id: "wisp_cottage", zoneId: "hero_cottage", x: 12, y: 8,
    kind: "lore", anchor: "shrine", title: "Wisp by the cottage altar",
    text: "A light left burning at home is a promise you made to yourself. Come back, set the lantern down, and let the road wait outside for one evening.",
  },
  {
    id: "wisp_guild_hall", zoneId: "guild_hall", x: 9, y: 6,
    kind: "lore", anchor: "place", title: "Wisp under the guild banner",
    text: "A guild of one is still a guild if the banner is hung straight. The registrar has seen stranger charters. She has never seen a straighter banner.",
  },
  {
    id: "wisp_farming_guild", zoneId: "farming_guild", x: 10, y: 10,
    kind: "trickster", anchor: "place", title: "Wisp by the compost bin",
    text: "Water the compost with lemonade and it grows prize pumpkins by morning. The leprechaun told me. He was laughing, but that is just his gardening face.",
  },
  {
    id: "wisp_starter_guide", zoneId: "starter_isle", x: 10, y: 11,
    kind: "hint", anchor: "place", title: "Wisp by the Guide", tutorial: true,
    text: "Cold here. When your lantern is kindled, you can step sideways into the Gloom — but do not linger there. Stepping back is always safe; shrine light is for rest and waking.",
  },
  {
    id: "wisp_starter_dock_true", zoneId: "starter_isle", x: 11, y: 16,
    kind: "hint", anchor: "place", title: "Wisp above the dock",
    text: "The ferry captain is one honest sailor, and the fare is the fare. The giggling light nearby means well and knows nothing. Believe the steady ones.",
  },
  {
    id: "wisp_brindle_graveyard_true", zoneId: "brindle_mainland", x: 6, y: 10,
    kind: "lore", anchor: "place", title: "Wisp by the crypt path",
    text: "No jam under these stones, secret or otherwise — only wardens, resting. The giggling wisp invents treasure where there is only quiet. Let them keep it.",
  },
  {
    id: "wisp_farming_true", zoneId: "farming_guild", x: 12, y: 8,
    kind: "hint", anchor: "place", title: "Wisp by the guild patches",
    text: "Compost wants time and turning, not lemonade. The leprechaun laughs because the giggling wisp believes him. Water the patches; patience does the rest.",
  },
  {
    id: "wisp_cottage_hearth", zoneId: "hero_cottage", x: 12, y: 11,
    kind: "lore", anchor: "place", title: "Wisp in the cottage",
    text: "Every trophy on the plinth was a bad day that ended well. Dust them kindly. They are proof the road can be walked and the walker can come home.",
  },
  {
    id: "wisp_guild_records", zoneId: "guild_hall", x: 9, y: 12,
    kind: "lore", anchor: "place", title: "Wisp by the guild chest",
    text: "The registrar records every charter in the same careful hand, grand or humble. Yours is in there. One day someone will read it and stand straighter.",
  },
  {
    id: "wisp_ember_deep", zoneId: "ember_caves", x: 13, y: 14,
    kind: "hint", anchor: "place", title: "Wisp deeper in the caves",
    text: "The waves grow teeth as they grow numbers. Keep food where your hand knows it, and let the braziers mark the ground you have already won.",
  },
  {
    id: "wisp_theatre_seats", zoneId: "theatre_of_thorns", x: 12, y: 15,
    kind: "lore", anchor: "place", title: "Wisp among the empty seats",
    text: "Someone leaves a rose on the same seat before every performance. No one admits it. The queen pretends not to look, which is how you know she does.",
  },
  {
    id: "wisp_chambers_chest", zoneId: "chambers_of_the_deep", x: 11, y: 19,
    kind: "hint", anchor: "secret", title: "Wisp before the deep chest",
    text: "The chest at the end of the halls is real, and so is everything between you and it. Rest, eat, mend — the deep rewards the prepared, not the hurried.",
  },
  {
    id: "wisp_dragon_ferry", zoneId: "dragon_crypt", x: 11, y: 17,
    kind: "lore", anchor: "place", title: "Wisp in the crypt dark",
    text: "Ferrymen leave a coin on this stone for every crossing that ends well. The pile is small and the gratitude is not. The sea keeps its own ledger.",
  },
];

export const WISP_IDS = new Set(WISP_NOTES.map(w => w.id));

export function wispById(id: string): WispNote | null {
  return WISP_NOTES.find(w => w.id === id) ?? null;
}

export function wispAt(zoneId: string, x: number, y: number): WispNote | null {
  return WISP_NOTES.find(w => w.zoneId === zoneId && w.x === x && w.y === y) ?? null;
}

export function wispsInZone(zoneId: string): WispNote[] {
  return WISP_NOTES.filter(w => w.zoneId === zoneId);
}

export function wispReadCount(sideways: SidewaysState | undefined): number {
  if (!sideways) return 0;
  return sideways.wispsRead.filter(id => WISP_IDS.has(id)).length;
}

/**
 * One truthful line for the journal/codex: how many notes read, what
 * wisps are, and the trickster warning. Counts derive from the data,
 * so the line can never drift from the world.
 */
export function wispSummary(sideways: SidewaysState | undefined): string {
  const read = wispReadCount(sideways);
  return `Wisp Notes read: ${read}/${WISP_NOTES.length}. `
    + "Little lights left by the Lantern Keepers of old wait near secrets, "
    + "bosses, shrines and gloom gates — tap one to read it. "
    + "Most hint true; a giggling trickster wisp may mislead, and its card says so. "
    + "Each note's thank-heal restores 5% of max HP, once per note; at full HP or mid-boss-fight it is not spent — re-read the note when hurt to claim it. "
    + "No hero wrote these for you and none can answer: they are old lights, kept offline.";
}

/** Reading-card banner for a note kind; tricksters are marked plainly. */
export function wispKindLabel(kind: WispKind): string {
  switch (kind) {
    case "hint": return "A Keeper's hint";
    case "lore": return "An old Keeper's memory";
    case "trickster": return "A trickster wisp — it giggles; its words may mislead";
  }
}

/** Role signature for the reading card — signed by role, never a name,
 *  so no note implies a real player left it (research lane 3). */
export function wispSignature(kind: WispKind): string {
  return kind === "trickster" ? "— a very honest light" : "— a lantern-bearer";
}
