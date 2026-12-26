// Hearth (Lane B): museum slots, deed memory, town greetings, comfort
// perks and the add-only sanitizer. Standalone — imports only
// ../src/hearth, so it runs in laneB and after placement at
// web/tests/hearth.ts unchanged.
// Run: esbuild tests/hearth.ts --bundle --platform=node --format=esm
//      --outfile=/tmp/hearth.mjs && node /tmp/hearth.mjs
import {
  HEARTH_TROPHIES, HEARTH_REMNANTS, HEARTH_ALBUM, HEARTH_QUESTS,
  HEARTH_LEDGER_REGIONS, HEARTH_LEDGER_TIERS, HEARTH_FURNITURE_IDS,
  HEARTH_GREETINGS, DEED_TIERS, COMFORT_LEVELS, MAX_DEED_SCORE, MAX_COMFORT,
  defaultHearthState, sanitizeHearthState, setDisplaySlot, autoFillDisplay,
  isDisplayable, displayableIds, cottageComfort, deedMemory, hearthGreeting,
  hearthView, hearthSummary, type HearthPlayerLike,
} from "../src/hearth";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}

const fresh: HearthPlayerLike = {};
const early: HearthPlayerLike = {
  storyQuests: { act1_the_unlit_hearth: { done: true }, side_the_toll_takers_bell: { done: true } },
  defeatedBosses: ["boss_snagtooth"],
  displayedTrophy: "boss_snagtooth",
  deepening: { remnantsOwned: ["remnant_snagtooth_clapper"], remnantsAttuned: ["remnant_snagtooth_clapper"] },
  treasureAlbum: { dragon_scimitar: 2 },
  house: { rooms: [{ furniture: { chair: "wooden_chair" } }, { furniture: {} }], housedPets: ["pet_skeleton"] },
};
const veteran: HearthPlayerLike = {
  storyQuests: Object.fromEntries(HEARTH_QUESTS.map(q => [q.id, { done: true }])),
  defeatedBosses: HEARTH_TROPHIES.map(t => t.bossId),
  deepening: {
    remnantsOwned: HEARTH_REMNANTS.map(r => r.id),
    remnantsAttuned: ["remnant_ulm_dream", "remnant_ulm_fang", "remnant_verza_rose"],
  },
  treasureAlbum: Object.fromEntries(HEARTH_ALBUM.map(a => [a.itemId, 1])),
  ledgers: { claimedTiers: HEARTH_LEDGER_REGIONS.flatMap(r => HEARTH_LEDGER_TIERS.map(t => `${r.id}:${t}`)) },
};

// ---- Roster integrity (cross-checks against the merged tree) -----------
check("13 trophies, 26 remnants, 20 album, 21 quests",
  HEARTH_TROPHIES.length === 13 && HEARTH_REMNANTS.length === 26
  && HEARTH_ALBUM.length === 20 && HEARTH_QUESTS.length === 21);
check("ids unique in every roster",
  [HEARTH_TROPHIES.map(t => t.bossId), HEARTH_REMNANTS.map(r => r.id),
   HEARTH_ALBUM.map(a => a.itemId), HEARTH_QUESTS.map(q => q.id)]
    .every(ids => new Set(ids).size === ids.length));
check("every remnant names a catalogued boss, 2 per boss",
  HEARTH_TROPHIES.every(t => HEARTH_REMNANTS.filter(r => r.bossId === t.bossId).length === 2));
check("album categories are 7/7/6",
  ["raids_deep", "bosses_eldmere", "emberwilds"]
    .map(c => HEARTH_ALBUM.filter(a => a.categoryId === c).length).join("/") === "7/7/6");
check("quests worth 40 QP, deed max 135 = 40 + 39 + 56",
  HEARTH_QUESTS.reduce((s, q) => s + q.qp, 0) === 40 && MAX_DEED_SCORE === 135);
check("13 furniture ids, 7 ledger regions x 4 tiers",
  HEARTH_FURNITURE_IDS.length === 13 && HEARTH_LEDGER_REGIONS.length === 7
  && HEARTH_LEDGER_TIERS.length === 4);
check("deed tiers and comfort levels rise in order",
  DEED_TIERS.every((t, i) => i === 0 || t.minScore > DEED_TIERS[i - 1].minScore)
  && COMFORT_LEVELS.every((l, i) => i === 0 || l.minComfort > COMFORT_LEVELS[i - 1].minComfort)
  && COMFORT_LEVELS[COMFORT_LEVELS.length - 1].minComfort === MAX_COMFORT);

// ---- Eligibility ---------------------------------------------------------
check("fresh hero can display nothing",
  displayableIds(fresh, "trophy").length === 0 && displayableIds(fresh, "remnant").length === 0
  && displayableIds(fresh, "album").length === 0);
check("earned pieces displayable, unearned refused by kind",
  isDisplayable(early, "trophy", "boss_snagtooth")
  && !isDisplayable(early, "trophy", "boss_ulm")
  && isDisplayable(early, "remnant", "remnant_snagtooth_clapper")
  && !isDisplayable(early, "album", "twisted_bow")
  && isDisplayable(early, "album", "dragon_scimitar")
  && !isDisplayable(early, "trophy", "remnant_snagtooth_clapper"));

// ---- Placing, moving, clearing -------------------------------------------
const placed = setDisplaySlot(defaultHearthState(), early, "trophy", 0, "boss_snagtooth");
check("place trophy, mirror legacy field, printed line",
  placed.ok && placed.state.trophySlots[0] === "boss_snagtooth"
  && placed.mirrorDisplayedTrophy === "boss_snagtooth"
  && (placed.printed ?? "").includes("Snagtooth's Toll Bell"));
const moved = setDisplaySlot(placed.state, early, "trophy", 2, "boss_snagtooth");
check("re-placing moves instead of duplicating",
  moved.ok && moved.state.trophySlots[0] === null && moved.state.trophySlots[2] === "boss_snagtooth"
  && moved.mirrorDisplayedTrophy === null);
check("unearned / wrong-kind / bad slot refused with reason, state untouched",
  !setDisplaySlot(defaultHearthState(), early, "trophy", 0, "boss_ulm").ok
  && !setDisplaySlot(defaultHearthState(), early, "album", 0, "boss_snagtooth").ok
  && !setDisplaySlot(defaultHearthState(), early, "trophy", 3, null).ok
  && (setDisplaySlot(defaultHearthState(), early, "trophy", 0, "boss_ulm").reason ?? "").includes("Defeat"));
const cleared = setDisplaySlot(placed.state, early, "trophy", 0, null);
check("clear slot", cleared.ok && cleared.state.trophySlots[0] === null);
check("placing never mutates the input state",
  defaultHearthState().trophySlots.every(s => s === null) && placed.state.trophySlots[2] === null);

// ---- Auto-fill -------------------------------------------------------------
const autoEarly = autoFillDisplay(defaultHearthState(), early);
check("auto-fill + legacy seed shows the 3 early pieces, one per kind",
  autoEarly.filled === 2 && autoEarly.state.trophySlots[0] === "boss_snagtooth"
  && autoEarly.state.remnantSlots[0] === "remnant_snagtooth_clapper"
  && autoEarly.state.albumSlots[0] === "dragon_scimitar");
const autoVet = autoFillDisplay(defaultHearthState(), veteran);
check("auto-fill veteran: proudest trophy first, attuned remnants first",
  autoVet.filled === 9 && autoVet.state.trophySlots[0] === "boss_ulm"
  && autoVet.state.remnantSlots[0] === "remnant_verza_rose");
const kept = setDisplaySlot(defaultHearthState(), veteran, "trophy", 0, "boss_snagtooth").state;
const autoKept = autoFillDisplay(kept, veteran);
check("auto-fill never replaces a player's choice",
  autoKept.state.trophySlots[0] === "boss_snagtooth" && autoKept.filled === 8);
check("auto-fill fresh hero places nothing, says why",
  autoFillDisplay(defaultHearthState(), fresh).filled === 0);

// ---- Comfort ---------------------------------------------------------------
check("bare walls: no rest, printed unlock",
  cottageComfort(defaultHearthState(), fresh).level.name === "Bare Walls"
  && cottageComfort(defaultHearthState(), fresh).level.restCostCoins === null);
const cosy = cottageComfort(autoEarly.state, early);
check("3 kinds shown = comfort 6, Warm Hearth, 5-coin rest printed exact",
  cosy.points === 6 && cosy.level.name === "Warm Hearth" && cosy.level.restCostCoins === 5
  && cosy.printed.includes("for 5 coins") && cosy.next?.pointsAway === 2);
const full = cottageComfort(autoVet.state, veteran);
check("full museum = comfort 12, free rest + flask, no next level",
  full.points === 12 && full.level.restCostCoins === 0 && full.level.flaskRefill && full.next === null);
const tampered = cottageComfort(
  { version: 1, trophySlots: ["boss_ulm", "boss_tekton", "boss_graardor"],
    remnantSlots: [null, null, null], albumSlots: [null, null, null] }, fresh);
check("tampered display earns no comfort", tampered.points === 0);

// ---- Deed memory -------------------------------------------------------------
const memFresh = deedMemory(fresh);
check("fresh hero: score 0, New Face, next tier 3 away",
  memFresh.score === 0 && memFresh.tier.id === "new_face" && memFresh.nextTier?.pointsAway === 3);
const memEarly = deedMemory(early);
check("early deeds: 2 quests (2) + 1 boss (3) = 5, Known in Brindle",
  memEarly.score === 5 && memEarly.tier.id === "known"
  && memEarly.counts.quests === 2 && memEarly.counts.bosses === 1
  && memEarly.notable[0].label.includes("Snagtooth"));
const memVet = deedMemory(veteran);
check("veteran: full 135, Name in the Ledger, no next tier",
  memVet.score === 135 && memVet.tier.id === "name_in_ledger" && memVet.nextTier === null
  && memVet.notable[0].label === "The Ninth Oath");
check("stored questPoints is not trusted; unknown ids ignored",
  deedMemory({ storyQuests: { nope: { done: true } }, defeatedBosses: ["boss_nope"],
    ledgers: { claimedTiers: ["nope:easy", "brindle:bogus"] } } as HearthPlayerLike).score === 0);
check("complete-but-unclaimed ledger tier counts once, never twice",
  deedMemory({ ledgers: { claimedTiers: ["brindle:easy"] },
    ledgerTiersComplete: ["brindle:easy", "brindle:medium"] }).score === 4);
check("tier boundaries are exact",
  deedMemory({ defeatedBosses: ["boss_snagtooth"] }).tier.id === "known"
  && deedMemory({ storyQuests: { act1_the_unlit_hearth: { done: true },
      act1_whispers_in_the_crypt: { done: true } } }).tier.id === "new_face");

// ---- Greetings ---------------------------------------------------------------
check("13 town NPCs, a line for every earned tier, none for New Face",
  Object.keys(HEARTH_GREETINGS).length === 13
  && Object.values(HEARTH_GREETINGS).every(lines =>
    lines.length === 6 && lines[0] === null && lines.slice(1).every(l => !!l && l.length <= 110)));
check("New Face gets no greeting line (idle lines carry it)",
  hearthGreeting("npc_cook", fresh).line === null);
const greet = hearthGreeting("npc_cook", early);
check("greeting names the actual deed",
  (greet.line ?? "").includes("Snagtooth") && greet.tier.id === "known"
  && (greet.deedLabel ?? "").includes("Snagtooth"));
check("every NPC greets a veteran by their top deed or ledger name",
  Object.keys(HEARTH_GREETINGS).every(npc => {
    const g = hearthGreeting(npc, veteran);
    return !!g.line && g.tier.id === "name_in_ledger" && !g.line.includes("{deed}");
  }));
check("unknown NPC still gets the generic town memory",
  (hearthGreeting("npc_kolvar", early).line ?? "").includes("Snagtooth"));

// ---- Sanitizer ---------------------------------------------------------------
const dirty = sanitizeHearthState({
  version: 99,
  trophySlots: ["boss_snagtooth", "boss_snagtooth", "remnant_ulm_fang", "boss_ulm"],
  remnantSlots: ["remnant_snagtooth_clapper", 42],
  albumSlots: "nope",
  futureField: { kept: true },
  __proto__: { polluted: true },
  constructor: "x",
}, early);
check("sanitizer: dedupes, drops wrong-kind/unearned, pads to 3",
  JSON.stringify(dirty.trophySlots) === JSON.stringify(["boss_snagtooth", null, null])
  && JSON.stringify(dirty.remnantSlots) === JSON.stringify(["remnant_snagtooth_clapper", null, null])
  && dirty.albumSlots.every(s => s === null));
check("sanitizer preserves unknown keys, drops dangerous, pins version",
  (dirty.futureField as { kept: boolean }).kept === true
  && !Object.prototype.hasOwnProperty.call(dirty, "constructor") && dirty.version === 1
  && ({} as Record<string, unknown>).polluted === undefined);
check("legacy displayedTrophy seeds plinth 1 only when empty and earned",
  sanitizeHearthState(null, early).trophySlots[0] === "boss_snagtooth"
  && sanitizeHearthState({ trophySlots: [null, "boss_snagtooth", null] }, early).trophySlots[0] === null
  && sanitizeHearthState(null, { displayedTrophy: "boss_ulm" }).trophySlots[0] === null);
check("sanitizer without player keeps known ids (standalone load)",
  sanitizeHearthState({ trophySlots: ["boss_ulm"] }).trophySlots[0] === "boss_ulm");
check("sanitizer never throws on junk",
  [null, undefined, 42, "x", [], { trophySlots: "no" }].every(v => {
    const s = sanitizeHearthState(v as unknown, fresh);
    return s.version === 1 && s.trophySlots.length === 3;
  }));

// ---- View model ---------------------------------------------------------------
const view = hearthView(autoEarly.state, early);
check("view: 9 plain rows, filled names + empty hints, plaque, cottage line",
  view.slots.length === 9 && view.filledSlots === 3
  && view.slots[0].name === "Snagtooth's Toll Bell"
  && view.slots[1].detail.includes("Defeat a boss")
  && view.plaque.length === 3 && view.plaque[0].includes("Snagtooth")
  && view.cottageLine.includes("2 rooms") && view.cottageLine.includes("1 furniture"));
check("view rows stay phone-plain (label/name/detail short)",
  view.slots.every(s => s.label.length <= 24 && s.name.length <= 40 && s.detail.length <= 90));
check("summary carries museum, comfort and memory",
  hearthSummary(autoEarly.state, early).includes("Museum 3/9")
  && hearthSummary(autoEarly.state, early).includes("Known in Brindle"));

console.log(failures === 0 ? "\nALL HEARTH TESTS PASSED" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
