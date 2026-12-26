// Hearth — the living cottage museum and a town that remembers
// (Lane B, Dec 26 2026).
//
// Standalone pure module: no imports, no engine/React/DOM, no I/O, no
// mutation of inputs. Drop at web/src/hearth.ts. Every id/name below was
// verified against the merged tree (bossCodex.ts 13 bosses,
// deepening.ts 26 remnants, gameConfig.ts Treasure Album 20 items in
// 3 categories + 13 furniture recipes, storyEngine.ts 21 quests worth
// 40 QP, ledgers.ts 7 regions x 4 tiers, townLife.ts 13 town NPCs);
// a rename in the game must fail a cross-check test rather than
// silently emptying a shelf. Existing systems are untouched:
// displayedTrophy still works (it seeds trophy slot 1, see below),
// remnant attunement still grants its printed stats (displaying a
// remnant grants nothing), and furniture blessings are unchanged.
//
// The museum is a plain 3x3 for a phone screen: 3 trophy plinths,
// 3 remnant shelves, 3 album frames. A piece can only be shown once
// it is truly earned (boss defeated / remnant owned / album item
// found). Comfort is printed exactly and pays out only as a cottage
// rest descriptor for the integrator — no combat, drop or price
// changes. Deed memory is DERIVED from quests done, bosses defeated
// and ledger tiers claimed, so an old hero is remembered on day one;
// nothing new has to be recorded for the town to know.

export type DisplayKind = "trophy" | "remnant" | "album";
export const DISPLAY_KINDS: DisplayKind[] = ["trophy", "remnant", "album"];
export const SLOTS_PER_KIND = 3;

export const HEARTH_RULES =
  "Your cottage is a museum: 3 trophy plinths, 3 remnant shelves and 3 album frames. "
  + "Show only what you have earned — a defeated boss's trophy, an owned remnant, a found album treasure. "
  + "Comfort = filled slots + 1 for each kind on show (max 12), and comfort sets the price of resting at your own hearth. "
  + "Brindle remembers your deeds: quests, bosses and claimed ledger tiers raise how the town greets you. "
  + "Displaying a piece grants no stats; attuned remnants and furniture blessings work exactly as before.";

// ---- Rosters (verified ids; see header) -------------------------------

export interface TrophyDef { bossId: string; bossName: string; trophyName: string; combatLevel: number }
const T = (bossId: string, bossName: string, trophyName: string, combatLevel: number): TrophyDef =>
  ({ bossId, bossName, trophyName, combatLevel });
export const HEARTH_TROPHIES: TrophyDef[] = [
  T("boss_snagtooth", "Snagtooth, the Toll-Taker", "Snagtooth's Toll Bell", 12),
  T("boss_malakor", "Malakor, the Skeletal Warlord", "Malakor's Cracked War-Helm", 22),
  T("boss_grimjaw", "Grimjaw, the Goblin Warlord", "Grimjaw's Iron Jaw-Trap", 45),
  T("boss_embermaw", "Embermaw the Cinderwyrm", "Embermaw's Cinder Scale", 60),
  T("boss_chaos_wisp", "Chaos Wisp", "Chaos Wisp's Unlit Lantern", 305),
  T("boss_venomara", "Venomara the Spider Queen", "Venomara's Silk Crown", 464),
  T("boss_ursalor", "Ursalor the Elder Bear", "Ursalor's Elder Claw", 470),
  T("boss_mutadile", "Mossasaur & Tree of Life", "Mossasaur's Heartwood Cutting", 580),
  T("boss_zilyana", "Commander Zilvara", "Zilvara's Dawnlight Plume", 596),
  T("boss_graardor", "General Graalor", "Graalor's Warbringer Standard", 624),
  T("boss_tekton", "Ferron the Obsidian Smith", "Ferron's Obsidian Hammerhead", 650),
  T("boss_verza", "Verza Thorne", "Verza's Sanguine Rose", 150),
  T("boss_ulm", "The Great Ulm", "Ulm's Crystal Fang", 1043),
];

export interface RemnantDisplayDef { id: string; bossId: string; name: string; printed: string }
const R = (id: string, bossId: string, name: string, printed: string): RemnantDisplayDef =>
  ({ id, bossId, name, printed });
export const HEARTH_REMNANTS: RemnantDisplayDef[] = [
  R("remnant_snagtooth_clapper", "boss_snagtooth", "Toll Bell Clapper", "+3 Attack Power while attuned."),
  R("remnant_snagtooth_step", "boss_snagtooth", "Toll-Taker's Step", "+1% Dodge Chance while attuned."),
  R("remnant_malakor_helm", "boss_malakor", "War-Helm Shard", "+3 Armour Defence while attuned."),
  R("remnant_malakor_chill", "boss_malakor", "Grave Chill", "+5% Void Resistance while attuned."),
  R("remnant_grimjaw_jaw", "boss_grimjaw", "Iron Jaw Tooth", "+3 Attack Power while attuned."),
  R("remnant_grimjaw_hide", "boss_grimjaw", "Warlord's Hide", "+1% Damage Reduction while attuned."),
  R("remnant_embermaw_scale", "boss_embermaw", "Cinder Scale Chip", "+5% Fire Resistance while attuned."),
  R("remnant_embermaw_heart", "boss_embermaw", "Wyrmfire Heart", "+0.05 Critical Multiplier while attuned."),
  R("remnant_chaos_wisp_lantern", "boss_chaos_wisp", "Unlit Lantern Wick", "+1 Oath Radiance regen while attuned."),
  R("remnant_chaos_wisp_spark", "boss_chaos_wisp", "Spellfire Spark", "+1% Critical Chance while attuned."),
  R("remnant_venomara_silk", "boss_venomara", "Silk Crown Strand", "+1% Dodge Chance while attuned."),
  R("remnant_venomara_venom", "boss_venomara", "Venom Thread", "+1% Critical Chance while attuned."),
  R("remnant_ursalor_claw", "boss_ursalor", "Elder Claw", "+3 Attack Power while attuned."),
  R("remnant_ursalor_hide", "boss_ursalor", "Elder Hide", "+3 Armour Defence while attuned."),
  R("remnant_mutadile_heartwood", "boss_mutadile", "Heartwood Cutting", "+3 Armour Defence while attuned."),
  R("remnant_mutadile_sap", "boss_mutadile", "River Sap Phial", "+1 Oath Radiance regen while attuned."),
  R("remnant_zilyana_plume", "boss_zilyana", "Dawnlight Plume", "+1% Critical Chance while attuned."),
  R("remnant_zilyana_ward", "boss_zilyana", "Dawn Ward", "+1% Damage Reduction while attuned."),
  R("remnant_graardor_standard", "boss_graardor", "Warbringer Standard Cloth", "+3 Attack Power while attuned."),
  R("remnant_graardor_plate", "boss_graardor", "Siege Plate Rivet", "+3 Armour Defence while attuned."),
  R("remnant_tekton_hammerhead", "boss_tekton", "Obsidian Hammerhead", "+0.05 Critical Multiplier while attuned."),
  R("remnant_tekton_skin", "boss_tekton", "Obsidian Skin", "+1% Damage Reduction while attuned."),
  R("remnant_verza_rose", "boss_verza", "Sanguine Rose Petal", "+1% Critical Chance while attuned."),
  R("remnant_verza_veil", "boss_verza", "Thorn Veil", "+1% Dodge Chance while attuned."),
  R("remnant_ulm_fang", "boss_ulm", "Crystal Fang Splinter", "+0.05 Critical Multiplier while attuned."),
  R("remnant_ulm_dream", "boss_ulm", "Deep Dream Mote", "+2% XP on every grant while attuned."),
];

export interface AlbumDisplayDef { itemId: string; name: string; categoryId: string; categoryName: string }
const A = (itemId: string, name: string, categoryId: string, categoryName: string): AlbumDisplayDef =>
  ({ itemId, name, categoryId, categoryName });
export const HEARTH_ALBUM: AlbumDisplayDef[] = [
  A("twisted_bow", "Wyrmstring Bow", "raids_deep", "Chambers of the Deep"),
  A("elder_maul", "Primordial Maul", "raids_deep", "Chambers of the Deep"),
  A("ancestral_robe_top", "Archaic Robe Top", "raids_deep", "Chambers of the Deep"),
  A("ancestral_robe_bottom", "Archaic Robe Bottom", "raids_deep", "Chambers of the Deep"),
  A("ancestral_hat", "Archaic Hat", "raids_deep", "Chambers of the Deep"),
  A("dexterous_prayer_scroll", "Scroll of Precision", "raids_deep", "Chambers of the Deep"),
  A("arcane_prayer_scroll", "Scroll of Insight", "raids_deep", "Chambers of the Deep"),
  A("dragon_scimitar", "Dragon Scimitar", "bosses_eldmere", "Eldmere Bosses"),
  A("dragon_platelegs", "Cindersteel Platelegs", "bosses_eldmere", "Eldmere Bosses"),
  A("dragon_platebody", "Cindersteel Platebody", "bosses_eldmere", "Eldmere Bosses"),
  A("granite_maul", "Granite Maul", "bosses_eldmere", "Eldmere Bosses"),
  A("draconic_visage", "Cindercrest Visage", "bosses_eldmere", "Eldmere Bosses"),
  A("fire_cape", "Cinderlord's Mantle", "bosses_eldmere", "Eldmere Bosses"),
  A("obsidian_shield", "Emberglass Shield", "bosses_eldmere", "Eldmere Bosses"),
  A("bounty_tokens", "Bounty Tokens", "emberwilds", "Deep Emberwilds"),
  A("wilderness_loot_key", "Emberwilds Loot Key", "emberwilds", "Deep Emberwilds"),
  A("dragon_pickaxe", "Dragon Pickaxe", "emberwilds", "Deep Emberwilds"),
  A("ring_of_the_gods", "Ring of the Gods", "emberwilds", "Deep Emberwilds"),
  A("ember_cape", "Ember Cape", "emberwilds", "Deep Emberwilds"),
  A("combat_hilt", "Ghalak's Combat Hilt", "emberwilds", "Deep Emberwilds"),
];

export interface QuestDeedDef { id: string; title: string; qp: number }
const Q = (id: string, title: string, qp: number): QuestDeedDef => ({ id, title, qp });
export const HEARTH_QUESTS: QuestDeedDef[] = [
  Q("side_the_toll_takers_bell", "The Toll-Taker's Bell", 1),
  Q("act1_the_unlit_hearth", "The Unlit Hearth", 1),
  Q("act1_whispers_in_the_crypt", "Whispers in the Crypt", 1),
  Q("act1_blade_of_the_oath", "Blade of the Ninth Oath", 1),
  Q("act2_rebuilding_the_sea_cutter", "The Sea Wraith's Call", 2),
  Q("act2_fall_of_embermaw", "Embermaw's Caldera", 3),
  Q("act3_the_ninth_lantern", "The Ninth Lantern Ignited", 5),
  Q("act4_sigil_of_the_wild", "The Sigil of the Wild", 6),
  Q("act5_the_ninth_oath", "The Ninth Oath", 8),
  Q("side_bats_in_the_belfry", "Bats in the Belfry", 1),
  Q("side_feathers_for_the_furrows", "Feathers for the Furrows", 1),
  Q("side_roads_of_brindle", "Roads of Brindle", 1),
  Q("side_ashes_remember", "Ashes Remember", 1),
  Q("side_supper_for_the_refugees", "Supper for the Refugees", 1),
  Q("side_iron_for_the_guard", "Iron for the Guard", 1),
  Q("side_wrens_rooftop_run", "Wren's Rooftop Run", 1),
  Q("side_blood_in_the_crypt", "Blood in the Crypt", 1),
  Q("side_timber_for_the_ferry", "Timber for the Ferry", 1),
  Q("side_bones_for_the_chapel", "Bones for the Chapel", 1),
  Q("side_embers_for_the_champion", "Embers for the Champion", 1),
  Q("side_the_beast_below", "The Beast Below", 1),
];

export const HEARTH_LEDGER_REGIONS: { id: string; name: string }[] = [
  { id: "starter_isle", name: "Starter Isle" },
  { id: "brindle", name: "Brindle & the Toll Road" },
  { id: "buried_roads", name: "The Buried Roads" },
  { id: "cindervale", name: "Cindervale & the Ember Caves" },
  { id: "emberwilds", name: "Deep Emberwilds" },
  { id: "hearth_hall", name: "Hearth, Hall & Green Rows" },
  { id: "expeditions", name: "The Three Expeditions" },
];
export const HEARTH_LEDGER_TIERS = ["easy", "medium", "hard", "elite"] as const;
const TIER_LABEL: Record<string, string> = { easy: "Easy", medium: "Medium", hard: "Hard", elite: "Elite" };

/** FURNITURE_RECIPES ids, for the cottage context line only. */
export const HEARTH_FURNITURE_IDS = [
  "wooden_chair", "oak_armchair", "teak_dining_table", "oak_altar", "gilded_altar",
  "workbench", "repair_stand", "teleport_portal_brindle", "teleport_portal_volcano",
  "pet_bed_cushion", "combat_dummy", "wardrobe_carved", "trophy_case_dragon",
] as const;

// ---- Save-like snapshot ------------------------------------------------

/**
 * Mirrors PlayerState field names so the integrator passes state.player
 * almost as-is. Every field optional: old saves read as "nothing yet".
 */
export interface HearthPlayerLike {
  storyQuests?: Record<string, { done?: boolean } | undefined>;
  defeatedBosses?: string[];
  displayedTrophy?: string | null;
  treasureAlbum?: Record<string, number>;
  deepening?: { remnantsOwned?: string[]; remnantsAttuned?: string[] };
  ledgers?: { claimedTiers?: string[] };
  /** Optional: "region:tier" keys complete but unclaimed, from
   *  ledgerViewModel. Claimed tiers always count; these add memory
   *  for work done before the perk is collected. Never double-counted. */
  ledgerTiersComplete?: string[];
  house?: { rooms?: { furniture?: Record<string, string> }[]; housedPets?: string[] };
}

// ---- Add-only save state ------------------------------------------------

/** Add-only save field `player.hearth`; sanitize with sanitizeHearthState. */
export interface HearthState {
  version: 1;
  /** Boss ids on the 3 plinths. Slot 0 mirrors legacy displayedTrophy. */
  trophySlots: (string | null)[];
  remnantSlots: (string | null)[];
  albumSlots: (string | null)[];
  /** Unknown keys from a newer build ride through untouched
   *  (downgrade safety, the ledgers/deepening convention). */
  [key: string]: unknown;
}

export function defaultHearthState(): HearthState {
  return {
    version: 1,
    trophySlots: [null, null, null],
    remnantSlots: [null, null, null],
    albumSlots: [null, null, null],
  };
}

const TROPHY_BY_ID = new Map(HEARTH_TROPHIES.map(t => [t.bossId, t]));
const REMNANT_BY_ID = new Map(HEARTH_REMNANTS.map(r => [r.id, r]));
const ALBUM_BY_ID = new Map(HEARTH_ALBUM.map(a => [a.itemId, a]));
const QUEST_BY_ID = new Map(HEARTH_QUESTS.map(q => [q.id, q]));
const REGION_BY_ID = new Map(HEARTH_LEDGER_REGIONS.map(r => [r.id, r]));
const FURNITURE_SET = new Set<string>(HEARTH_FURNITURE_IDS);

function list(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}
function rec(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}
function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

/** Is this piece earned and therefore displayable right now? */
export function isDisplayable(player: HearthPlayerLike, kind: DisplayKind, id: string): boolean {
  const p = player ?? {};
  if (kind === "trophy") return TROPHY_BY_ID.has(id) && list(p.defeatedBosses).includes(id);
  if (kind === "remnant") return REMNANT_BY_ID.has(id) && list(p.deepening?.remnantsOwned).includes(id);
  return ALBUM_BY_ID.has(id) && num(p.treasureAlbum?.[id]) > 0;
}

/** Every earned piece of a kind, in roster order. */
export function displayableIds(player: HearthPlayerLike, kind: DisplayKind): string[] {
  const roster = kind === "trophy" ? HEARTH_TROPHIES.map(t => t.bossId)
    : kind === "remnant" ? HEARTH_REMNANTS.map(r => r.id)
    : HEARTH_ALBUM.map(a => a.itemId);
  return roster.filter(id => isDisplayable(player, kind, id));
}

export function displayName(kind: DisplayKind, id: string): string | null {
  if (kind === "trophy") return TROPHY_BY_ID.get(id)?.trophyName ?? null;
  if (kind === "remnant") return REMNANT_BY_ID.get(id)?.name ?? null;
  return ALBUM_BY_ID.get(id)?.name ?? null;
}

/** Short plain detail under a displayed piece (phone-width). */
export function displayDetail(player: HearthPlayerLike, kind: DisplayKind, id: string): string | null {
  if (kind === "trophy") {
    const t = TROPHY_BY_ID.get(id);
    return t ? `From ${t.bossName} · Lv ${t.combatLevel}` : null;
  }
  if (kind === "remnant") {
    const r = REMNANT_BY_ID.get(id);
    if (!r) return null;
    const attuned = list(player?.deepening?.remnantsAttuned).includes(id);
    return attuned ? `${r.printed} Attuned.` : `${r.printed} Not attuned.`;
  }
  const a = ALBUM_BY_ID.get(id);
  if (!a) return null;
  const found = Math.floor(num(player?.treasureAlbum?.[id]));
  return `${a.categoryName} · found x${found}`;
}

const SLOT_KEY: Record<DisplayKind, "trophySlots" | "remnantSlots" | "albumSlots"> = {
  trophy: "trophySlots", remnant: "remnantSlots", album: "albumSlots",
};
const SLOT_LABEL: Record<DisplayKind, string> = {
  trophy: "Trophy plinth", remnant: "Remnant shelf", album: "Album frame",
};
const EMPTY_HINT: Record<DisplayKind, string> = {
  trophy: "Empty. Defeat a boss, then show its trophy.",
  remnant: "Empty. Earn a boss remnant, then shelve it.",
  album: "Empty. Find an album treasure, then frame it.",
};

// ---- Sanitizer -----------------------------------------------------------

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const KNOWN_ID: Record<DisplayKind, (id: string) => boolean> = {
  trophy: id => TROPHY_BY_ID.has(id),
  remnant: id => REMNANT_BY_ID.has(id),
  album: id => ALBUM_BY_ID.has(id),
};

function cleanSlots(v: unknown, kind: DisplayKind, player?: HearthPlayerLike): (string | null)[] {
  const raw = Array.isArray(v) ? v : [];
  const seen = new Set<string>();
  const out: (string | null)[] = [];
  for (let i = 0; i < SLOTS_PER_KIND; i++) {
    const id = raw[i];
    if (typeof id === "string" && KNOWN_ID[kind](id) && !seen.has(id)
      && (player === undefined || isDisplayable(player, kind, id))) {
      seen.add(id);
      out.push(id);
    } else {
      out.push(null);
    }
  }
  return out;
}

/**
 * Sanitize an untrusted `player.hearth` value. Never throws. Unknown,
 * duplicated or wrong-kind ids become empty slots; arrays pad/truncate
 * to 3. When `player` is supplied, pieces the save cannot prove were
 * earned are also cleared (the sanitizeDeepening cross-check), and a
 * legacy `displayedTrophy` seeds trophy slot 0 if no plinth is filled,
 * so the old single-plinth choice is never lost in the move. Unknown
 * future keys ride through; dangerous keys are dropped.
 */
export function sanitizeHearthState(raw: unknown, player?: HearthPlayerLike): HearthState {
  const input = rec(raw);
  const out: HearthState = {
    version: 1,
    trophySlots: cleanSlots(input.trophySlots, "trophy", player),
    remnantSlots: cleanSlots(input.remnantSlots, "remnant", player),
    albumSlots: cleanSlots(input.albumSlots, "album", player),
  };
  if (player && !out.trophySlots.some(Boolean)
    && typeof player.displayedTrophy === "string"
    && isDisplayable(player, "trophy", player.displayedTrophy)) {
    out.trophySlots[0] = player.displayedTrophy;
  }
  for (const [k, v] of Object.entries(input)) {
    if (k === "version" || k === "trophySlots" || k === "remnantSlots" || k === "albumSlots") continue;
    if (DANGEROUS_KEYS.has(k)) continue;
    out[k] = v;
  }
  return out;
}

function cloneState(state: HearthState): HearthState {
  const s = sanitizeHearthState(state);
  return { ...s, trophySlots: [...s.trophySlots], remnantSlots: [...s.remnantSlots], albumSlots: [...s.albumSlots] };
}

// ---- Placing pieces -------------------------------------------------------

export interface SetDisplayResult {
  ok: boolean;
  /** Printed reason when ok is false. */
  reason?: string;
  /** One plain line for a toast, when ok. */
  printed?: string;
  state: HearthState;
  /** Integrator: write this to legacy player.displayedTrophy so the
   *  old plinth/dialogue stay in step. Present on every ok result. */
  mirrorDisplayedTrophy?: string | null;
}

/**
 * Put a piece on a slot, or clear it with id=null. Pure. Placing a
 * piece already shown in another slot of the same kind moves it (the
 * old slot empties) — one tap on a phone, no duplicate to untangle.
 * Unearned or unknown pieces are refused with the reason printed.
 */
export function setDisplaySlot(
  state: HearthState, player: HearthPlayerLike,
  kind: DisplayKind, index: number, id: string | null,
): SetDisplayResult {
  if (!DISPLAY_KINDS.includes(kind) || !Number.isInteger(index) || index < 0 || index >= SLOTS_PER_KIND) {
    return { ok: false, reason: "No such display slot.", state };
  }
  if (id !== null && !KNOWN_ID[kind](id)) {
    return { ok: false, reason: "That piece does not belong on this shelf.", state };
  }
  if (id !== null && !isDisplayable(player, kind, id)) {
    const need = kind === "trophy" ? "Defeat that boss first."
      : kind === "remnant" ? "Earn that remnant first."
      : "Find that treasure first.";
    return { ok: false, reason: `Not earned yet. ${need}`, state };
  }
  const next = cloneState(state);
  const slots = next[SLOT_KEY[kind]];
  if (id !== null) {
    const from = slots.indexOf(id);
    if (from !== -1 && from !== index) slots[from] = null;
  }
  slots[index] = id;
  const label = `${SLOT_LABEL[kind]} ${index + 1}`;
  return {
    ok: true,
    state: next,
    mirrorDisplayedTrophy: next.trophySlots[0],
    printed: id === null ? `${label} cleared.` : `${displayName(kind, id)} now on ${label.toLowerCase()}.`,
  };
}

export interface AutoFillResult {
  state: HearthState;
  /** Pieces newly placed by this call. */
  filled: number;
  printed: string;
  mirrorDisplayedTrophy: string | null;
}

/**
 * Fill only the empty slots with the proudest earned pieces not already
 * shown: trophies by boss level, attuned remnants first, album pieces
 * by times found. Existing choices are never moved or replaced.
 */
export function autoFillDisplay(state: HearthState, player: HearthPlayerLike): AutoFillResult {
  const next = sanitizeHearthState(state, player);
  let filled = 0;
  const rank: Record<DisplayKind, (id: string) => number> = {
    trophy: id => TROPHY_BY_ID.get(id)?.combatLevel ?? 0,
    remnant: id => (list(player.deepening?.remnantsAttuned).includes(id) ? 1 : 0),
    album: id => num(player.treasureAlbum?.[id]),
  };
  for (const kind of DISPLAY_KINDS) {
    const slots = next[SLOT_KEY[kind]];
    const shown = new Set(slots.filter((s): s is string => s !== null));
    const candidates = displayableIds(player, kind)
      .filter(id => !shown.has(id))
      .sort((a, b) => rank[kind](b) - rank[kind](a)); // stable: roster order breaks ties
    for (let i = 0; i < SLOTS_PER_KIND && candidates.length > 0; i++) {
      if (slots[i] === null) { slots[i] = candidates.shift()!; filled++; }
    }
  }
  return {
    state: next,
    filled,
    mirrorDisplayedTrophy: next.trophySlots[0],
    printed: filled === 0
      ? "Nothing new to show yet. Earn a trophy, remnant or treasure."
      : `Placed ${filled} ${filled === 1 ? "piece" : "pieces"} in your cottage museum.`,
  };
}

// ---- Comfort perks (printed exact) ----------------------------------------

export interface ComfortLevel {
  minComfort: number;
  name: string;
  /** Cottage rest price in coins; null = no hearth rest yet. */
  restCostCoins: number | null;
  /** Rest also refills Oath Flask charges to max. */
  flaskRefill: boolean;
  printed: string;
}

const REST_FULL = "restore HP, Oath Radiance and run energy to full";
export const COMFORT_LEVELS: ComfortLevel[] = [
  { minComfort: 0, name: "Bare Walls", restCostCoins: null, flaskRefill: false,
    printed: "No hearth rest yet. Show 1 piece to unlock it." },
  { minComfort: 1, name: "Cosy Corner", restCostCoins: 10, flaskRefill: false,
    printed: `Hearth rest at your cottage: ${REST_FULL} for 10 coins.` },
  { minComfort: 4, name: "Warm Hearth", restCostCoins: 5, flaskRefill: false,
    printed: `Hearth rest at your cottage: ${REST_FULL} for 5 coins.` },
  { minComfort: 8, name: "Proud Museum", restCostCoins: 0, flaskRefill: true,
    printed: `Hearth rest at your cottage: ${REST_FULL} and refill your Oath Flask, free.` },
  { minComfort: 12, name: "The Living Cottage", restCostCoins: 0, flaskRefill: true,
    printed: `Hearth rest at your cottage: ${REST_FULL} and refill your Oath Flask, free. Every shelf is full.` },
];
export const MAX_COMFORT = 12;

export interface Comfort {
  /** Filled eligible slots + 1 per kind on show, max 12. */
  points: number;
  filledSlots: number;
  kindsShown: number;
  level: ComfortLevel;
  /** Next level and points still needed, or null at the top. */
  next: { level: ComfortLevel; pointsAway: number } | null;
  printed: string;
}

/**
 * Comfort from the museum as it stands. Only pieces the player can
 * prove were earned count, so a tampered save cannot buy a free rest.
 * The integrator pays the descriptor: charge restCostCoins (refuse if
 * short, like restAtInn), restore HP/Radiance/run energy, refill the
 * flask when flaskRefill, and advance the clock as an inn rest does.
 */
export function cottageComfort(state: HearthState, player: HearthPlayerLike): Comfort {
  const clean = sanitizeHearthState(state, player);
  let filledSlots = 0, kindsShown = 0;
  for (const kind of DISPLAY_KINDS) {
    const n = clean[SLOT_KEY[kind]].filter(s => s !== null).length;
    filledSlots += n;
    if (n > 0) kindsShown++;
  }
  const points = Math.min(MAX_COMFORT, filledSlots + kindsShown);
  const level = [...COMFORT_LEVELS].reverse().find(l => points >= l.minComfort) ?? COMFORT_LEVELS[0];
  const nextLevel = COMFORT_LEVELS.find(l => l.minComfort > points) ?? null;
  return {
    points, filledSlots, kindsShown, level,
    next: nextLevel ? { level: nextLevel, pointsAway: nextLevel.minComfort - points } : null,
    printed: `Comfort ${points}/12 · ${level.name}. ${level.printed}`,
  };
}

// ---- Deed memory ------------------------------------------------------------

/** Printed deed weights: a quest counts its quest points, a boss 3,
 *  a claimed (or complete) ledger tier 2. Max 40 + 39 + 56 = 135. */
export const DEED_POINTS = { boss: 3, ledgerTier: 2 } as const;
export const MAX_DEED_SCORE =
  HEARTH_QUESTS.reduce((s, q) => s + q.qp, 0)
  + HEARTH_TROPHIES.length * DEED_POINTS.boss
  + HEARTH_LEDGER_REGIONS.length * HEARTH_LEDGER_TIERS.length * DEED_POINTS.ledgerTier;

export interface DeedTier { minScore: number; id: string; name: string }
export const DEED_TIERS: DeedTier[] = [
  { minScore: 0, id: "new_face", name: "New Face" },
  { minScore: 3, id: "known", name: "Known in Brindle" },
  { minScore: 12, id: "hearthfriend", name: "Hearthfriend" },
  { minScore: 30, id: "towns_own", name: "The Town's Own" },
  { minScore: 60, id: "living_legend", name: "Living Legend" },
  { minScore: 100, id: "name_in_ledger", name: "Name in the Ledger" },
];

export interface Deed {
  id: string;
  kind: "quest" | "boss" | "ledger";
  /** Short label the town can say out loud, e.g. "The Unlit Hearth". */
  label: string;
  points: number;
}

export interface DeedMemory {
  deeds: Deed[];
  /** Most notable deeds first (points, then roster order). */
  notable: Deed[];
  score: number;
  maxScore: number;
  tier: DeedTier;
  nextTier: { tier: DeedTier; pointsAway: number } | null;
  counts: { quests: number; bosses: number; ledgerTiers: number };
  summary: string;
}

function ledgerDeedKeys(player: HearthPlayerLike): string[] {
  const valid = new Set<string>();
  for (const key of [...list(player.ledgers?.claimedTiers), ...list(player.ledgerTiersComplete)]) {
    const [regionId, tier] = key.split(":");
    if (REGION_BY_ID.has(regionId) && (HEARTH_LEDGER_TIERS as readonly string[]).includes(tier)) {
      valid.add(`${regionId}:${tier}`);
    }
  }
  // Roster order, so memory is stable whatever order the save lists.
  return HEARTH_LEDGER_REGIONS.flatMap(r =>
    HEARTH_LEDGER_TIERS.map(t => `${r.id}:${t}`).filter(k => valid.has(k)));
}

/**
 * What Brindle remembers, derived only from proof already in the save:
 * storyQuests done, defeatedBosses, ledger tiers claimed/complete.
 * Stored questPoints is deliberately not trusted — the quests
 * themselves are the memory. Unknown ids are ignored, never invented.
 */
export function deedMemory(player: HearthPlayerLike): DeedMemory {
  const p = player ?? {};
  const deeds: Deed[] = [];
  for (const q of HEARTH_QUESTS) {
    if (p.storyQuests?.[q.id]?.done) {
      deeds.push({ id: `quest:${q.id}`, kind: "quest", label: q.title, points: q.qp });
    }
  }
  const defeated = new Set(list(p.defeatedBosses));
  for (const t of HEARTH_TROPHIES) {
    if (defeated.has(t.bossId)) {
      deeds.push({ id: `boss:${t.bossId}`, kind: "boss", label: `the fall of ${t.bossName}`, points: DEED_POINTS.boss });
    }
  }
  for (const key of ledgerDeedKeys(p)) {
    const [regionId, tier] = key.split(":");
    deeds.push({
      id: `ledger:${key}`, kind: "ledger", points: DEED_POINTS.ledgerTier,
      label: `the ${REGION_BY_ID.get(regionId)!.name} ${TIER_LABEL[tier]} ledger`,
    });
  }
  const score = deeds.reduce((s, d) => s + d.points, 0);
  const tier = [...DEED_TIERS].reverse().find(t => score >= t.minScore) ?? DEED_TIERS[0];
  const next = DEED_TIERS.find(t => t.minScore > score) ?? null;
  const counts = {
    quests: deeds.filter(d => d.kind === "quest").length,
    bosses: deeds.filter(d => d.kind === "boss").length,
    ledgerTiers: deeds.filter(d => d.kind === "ledger").length,
  };
  return {
    deeds,
    notable: [...deeds].sort((a, b) => b.points - a.points),
    score,
    maxScore: MAX_DEED_SCORE,
    tier,
    nextTier: next ? { tier: next, pointsAway: next.minScore - score } : null,
    counts,
    summary: `Brindle remembers ${counts.quests} quests, ${counts.bosses} bosses, `
      + `${counts.ledgerTiers} ledger tiers. Deeds ${score}/${MAX_DEED_SCORE} · ${tier.name}.`,
  };
}

// ---- Town greetings ---------------------------------------------------------
// One line per townLife NPC per deed tier. {deed} is replaced with the
// hero's most notable deed label, so the town names the actual deed,
// not just the rank. Integrator: show this line ahead of townIdleLine
// when the tier rises, or alternate by day seed like the lantern
// reaction — either way the printed line is the whole behaviour.

const G = (known: string, friend: string, own: string, legend: string, ledger: string) =>
  [null, known, friend, own, legend, ledger] as (string | null)[];

export const HEARTH_GREETINGS: Record<string, (string | null)[]> = {
  npc_cook: G(
    "Sit down, sit down. Anyone who did {deed} eats first here.",
    "Hearthfriend! Your bowl is already poured. We still talk about {deed}.",
    "There's our own. Half this hall eats because of {deed}, near enough.",
    "A living legend, and still hungry. Good. Legends get seconds.",
    "Name in the ledger and a seat by my fire. Both earned, both kept."),
  npc_priest: G(
    "The candles burned steadier after {deed}. I noticed.",
    "Hearthfriend. The chapel remembers {deed} in its prayers.",
    "You are of this town now. Even the graves know of {deed}.",
    "They will sing of {deed} when we are both candle-smoke.",
    "Written in the ledger, read at the altar. Rest here whenever you need."),
  npc_town_guard: G(
    "Heard about {deed}. The watch approves, traveller.",
    "Hearthfriend. Gate's open to you at any hour, after {deed}.",
    "Town's own on the wall tonight. We sleep easier for {deed}.",
    "Living legend at my gate. I'll not ask for your business.",
    "Name in the ledger, blade at our side. Brindle could ask no more."),
  npc_villager: G(
    "You're the one from {deed}, aren't you? Knew it!",
    "Hearthfriend! My kids still act out {deed} with wooden swords.",
    "Morning, neighbour. Town feels smaller and safer since {deed}.",
    "A real living legend, buying bread like the rest of us!",
    "Your name's in the ledger now. We'll tell it by the fountain."),
  npc_grace: G(
    "Word travels fast on rooftops. {deed} — clean work.",
    "Hearthfriend, and quicker every season. {deed} proved it.",
    "Town's own, roof-runner. The tiles know your step since {deed}.",
    "Legends still stretch first. Come on, one lap for {deed}.",
    "Name in the ledger. I'll chalk it on the rooftop wall too."),
  npc_shopkeeper_general: G(
    "After {deed}, your coin is good here. It always was, mind.",
    "Hearthfriend! Shelf's yours. Brindle hasn't forgotten {deed}.",
    "Town's own gets the honest price first. That's you, since {deed}.",
    "A legend in my shop. I'll not raise prices. Much.",
    "Ledger name, ledger credit. Take what you need, settle when you can."),
  npc_shopkeeper_weapons: G(
    "{deed}. The squires asked about it. I told them: train harder.",
    "Hearthfriend. The guildhall stands straighter since {deed}.",
    "Town's own. Your name is on the drill board after {deed}.",
    "Living legend. I have no drill for you, only respect.",
    "Written in the ledger, carved on the rack. Both will outlast us."),
  npc_banker: G(
    "Deposits noted, deeds too. {deed} reached even my ledger.",
    "Hearthfriend. Your account and your name are both in good standing.",
    "Town's own. I count your coin twice and your deeds once — {deed} leads.",
    "A legend's vault is still just a vault. Yours is counted and safe.",
    "Name in the ledger indeed. I keep the page where it is written."),
  npc_seed_master: G(
    "Heard of {deed} between the rows. Good news grows fast here.",
    "Hearthfriend. The allotments remember {deed} kindly.",
    "Town's own. Plant what you like; after {deed}, the soil owes you.",
    "Legends need feeding too. Take the good seed, on the house.",
    "In the ledger and in the almanac. I'll note the season of {deed}."),
  npc_slayer_master: G(
    "{deed}. The beasts have noticed your name. So have I.",
    "Hearthfriend. Finished work like {deed} is the whole trade.",
    "Town's own slayer. Bounties read differently since {deed}.",
    "Living legend. Half my list is afraid of you already.",
    "Name in the ledger. The other half of the list just retired."),
  npc_captain_bram: G(
    "Tide brought word of {deed} before you did. Fine sailing.",
    "Hearthfriend. The ferry runs easier knowing {deed} is done.",
    "Town's own, and welcome aboard. {deed} settled the strait some.",
    "A legend on my dock. She'll sail true for you, always.",
    "In the ledger, in the logbook. Both say: this one returns."),
  npc_ghost: G(
    "Even the dead heard of {deed}. We approve, quietly.",
    "Hearthfriend. The graves rest easier since {deed}.",
    "Town's own, living and dead alike. {deed} is remembered here.",
    "Legends walk my paths and the paths make way.",
    "Your name is written where names are kept. I have seen the page."),
  npc_leprechaun: G(
    "Top of the mornin' to the hero of {deed}!",
    "Hearthfriend! The herbs perked up at {deed}, I swear it.",
    "Town's own. Tools polished, patches proud, after {deed}.",
    "A living legend, and still kind to small gardeners.",
    "In the big ledger! I'll plant something tall to mark it."),
};

const GENERIC_GREETING: (string | null)[] = G(
  "Word of {deed} reached me. Well done, traveller.",
  "Hearthfriend. Brindle remembers {deed}.",
  "Town's own. We have not forgotten {deed}.",
  "A living legend, here in Brindle. {deed} is still told.",
  "Your name is in the ledger now, and {deed} is why.");

export interface HearthGreeting {
  npcType: string;
  tier: DeedTier;
  score: number;
  /** Most notable deed named in the line, if any. */
  deedLabel: string | null;
  /** Null at New Face: the town does not know you yet, so the
   *  existing idle/schedule lines carry the conversation. */
  line: string | null;
}

/**
 * How this NPC greets the hero today. Specific lines for the 13
 * townLife NPCs, a plain generic line for anyone else, and null for a
 * New Face with no deeds worth naming.
 */
export function hearthGreeting(npcType: string, player: HearthPlayerLike): HearthGreeting {
  const memory = deedMemory(player);
  const tierIndex = DEED_TIERS.indexOf(memory.tier);
  const template = (HEARTH_GREETINGS[npcType] ?? GENERIC_GREETING)[tierIndex] ?? null;
  const deedLabel = memory.notable[0]?.label ?? null;
  return {
    npcType,
    tier: memory.tier,
    score: memory.score,
    deedLabel,
    line: template === null ? null
      : template.replace("{deed}", deedLabel ?? "your deeds"),
  };
}

// ---- View model (plain rows for a phone dialog) -----------------------------

export interface HearthSlotRow {
  kind: DisplayKind;
  index: number;
  /** "Trophy plinth 1" etc. */
  label: string;
  id: string | null;
  /** Piece name, or "Empty". */
  name: string;
  /** Detail line, or the how-to-earn hint when empty. */
  detail: string;
  /** Earned pieces of this kind the player could place here. */
  eligibleCount: number;
}

export interface HearthView {
  slots: HearthSlotRow[];
  filledSlots: number;
  totalSlots: number;
  comfort: Comfort;
  memory: DeedMemory;
  /** Top 3 deeds as cottage plaque lines. */
  plaque: string[];
  /** Cottage context: rooms, distinct furniture built, housed pets. */
  cottageLine: string;
  summary: string;
  rules: string;
}

export function hearthView(state: HearthState, player: HearthPlayerLike): HearthView {
  const p = player ?? {};
  const clean = sanitizeHearthState(state, p);
  const slots: HearthSlotRow[] = [];
  for (const kind of DISPLAY_KINDS) {
    const eligibleCount = displayableIds(p, kind).length;
    clean[SLOT_KEY[kind]].forEach((id, index) => {
      slots.push({
        kind, index, id, eligibleCount,
        label: `${SLOT_LABEL[kind]} ${index + 1}`,
        name: id ? (displayName(kind, id) ?? "Empty") : "Empty",
        detail: id ? (displayDetail(p, kind, id) ?? "") : EMPTY_HINT[kind],
      });
    });
  }
  const comfort = cottageComfort(clean, p);
  const memory = deedMemory(p);
  const rooms = Array.isArray(p.house?.rooms) ? p.house.rooms : [];
  const furniture = new Set<string>();
  for (const room of rooms) {
    for (const id of Object.values(rec(room?.furniture))) {
      if (typeof id === "string" && FURNITURE_SET.has(id)) furniture.add(id);
    }
  }
  const pets = list(p.house?.housedPets).length;
  return {
    slots,
    filledSlots: comfort.filledSlots,
    totalSlots: SLOTS_PER_KIND * DISPLAY_KINDS.length,
    comfort,
    memory,
    plaque: memory.notable.slice(0, 3).map(d => `Remembered: ${d.label} (+${d.points})`),
    cottageLine: `Cottage: ${rooms.length} rooms · ${furniture.size} furniture built · ${pets} pets housed.`,
    summary: `Museum ${comfort.filledSlots}/9 shown · ${comfort.printed} ${memory.summary}`,
    rules: HEARTH_RULES,
  };
}

/** One-line state for HUD/dialog headers. */
export function hearthSummary(state: HearthState, player: HearthPlayerLike): string {
  return hearthView(state, player).summary;
}
