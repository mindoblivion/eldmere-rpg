// Town life — Brindle's people have a day, not just a dialogue box.
//
// Pure data + pickers: no engine imports, so engine.ts can sanitize the
// errand save field and storyEngine/Dialogs can render lines without a
// cycle. Schedules describe what each person is doing at each phase of the
// existing day/night cycle (canvasFx boundaries, 300 ticks). Nobody who
// runs a shop, bank or quest moves or closes: their schedule is flavour in
// dialogue, never a locked door. Only the two plaza villagers physically
// drift between schedule anchors (tick.ts), and they sell nothing.

import type { DayPhase } from "./canvasFx";
import { sanitizeDayKey } from "./dailyOath";
import { npcLanternReaction, type LanternState } from "./lanternWorld";

export type { DayPhase };

export const DAY_CYCLE_TICKS = 300;

/**
 * Phase for a game tick plus the inn-rest clock offset. Boundaries match
 * canvasFx.atmosphereFor exactly, so the line a villager says and the light
 * on screen always agree.
 */
export function phaseForTick(tick: number, clockOffsetTicks = 0): DayPhase {
  const t = (((Math.floor(tick + clockOffsetTicks) % DAY_CYCLE_TICKS) + DAY_CYCLE_TICKS)
    % DAY_CYCLE_TICKS);
  if (t >= 120 && t < 150) return "dusk";
  if (t >= 150 && t < 240) return "night";
  if (t >= 240 && t < 270) return "dawn";
  return "day";
}

export const PHASE_LABEL: Record<DayPhase, string> = {
  dawn: "Dawn",
  day: "Daytime",
  dusk: "Dusk",
  night: "Night",
};

export interface TownErrand {
  id: string;
  /** Entity type that offers it. Dialog NPCs only — never a shop jump. */
  npcType: string;
  itemId: string;
  itemName: string;
  count: number;
  /** Exact coins paid, printed before the player commits. */
  rewardCoins: number;
  ask: string;
  thanks: string;
}

/**
 * One small favour per person per day. Items are things a new hero already
 * meets (bread, logs, bones, feathers, a cooked chicken) and the pay beats
 * the shop price, so helping neighbours is worth the walk but never a wage.
 */
export const TOWN_ERRANDS: TownErrand[] = [
  {
    id: "errand_cook_bread", npcType: "npc_cook", itemId: "bread", itemName: "Bread",
    count: 2, rewardCoins: 80,
    ask: "The refugee queue outruns my ovens. Two loaves of bread would see tonight through.",
    thanks: "Warm bread, warm hall. You have a cook's thanks.",
  },
  {
    id: "errand_priest_bones", npcType: "npc_priest", itemId: "bones", itemName: "Bones",
    count: 3, rewardCoins: 90,
    ask: "Bring me 3 bones and I will lay them to rest properly, instead of leaving them for the mist.",
    thanks: "There. Whatever they were, they can sleep now.",
  },
  {
    id: "errand_guard_rations", npcType: "npc_town_guard", itemId: "cooked_chicken", itemName: "Cooked chicken",
    count: 1, rewardCoins: 110,
    ask: "Night watch runs on an empty stomach. One cooked chicken and the gate stays sharp till dawn.",
    thanks: "Fed and vigilant. Brindle sleeps easier tonight.",
  },
  {
    id: "errand_villager_logs", npcType: "npc_villager", itemId: "logs", itemName: "Logs",
    count: 3, rewardCoins: 75,
    ask: "Our hearth eats logs faster than I can haul them. Three bundles would help no end.",
    thanks: "That is tonight sorted. Come by the fire sometime.",
  },
  {
    id: "errand_wren_feathers", npcType: "npc_grace", itemId: "feathers", itemName: "Feathers",
    count: 10, rewardCoins: 90,
    ask: "I stitch feathers into every Featherstep seam. Ten good ones and I will pay fair.",
    thanks: "Light as a rooftop runner. Perfect.",
  },
];

export function errandForNpc(npcType: string): TownErrand | null {
  return TOWN_ERRANDS.find(e => e.npcType === npcType) ?? null;
}

/** Add-only save field: errand id -> local day key last finished. */
export type TownErrandsDone = Record<string, string>;

/**
 * An errand is offered again only on a later local day. Same clock rules
 * as the Daily Oath: winding back never re-arms it.
 */
export function errandAvailable(
  done: TownErrandsDone | undefined,
  errandId: string,
  todayKey: string,
): boolean {
  const last = sanitizeDayKey(done?.[errandId]);
  return !last || todayKey > last;
}

export function sanitizeTownErrands(v: unknown): TownErrandsDone {
  const out: TownErrandsDone = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  const known = new Set(TOWN_ERRANDS.map(e => e.id));
  for (const [id, day] of Object.entries(v as Record<string, unknown>)) {
    if (!known.has(id)) continue;
    const key = sanitizeDayKey(day);
    if (key) out[id] = key;
  }
  return out;
}

export interface TownNpcProfile {
  npcType: string;
  /** What they are doing at each phase, shown as a schedule line. */
  schedule: Record<DayPhase, string>;
  /** Idle lines by phase; at least one each, picked deterministically. */
  idle: Record<DayPhase, string[]>;
  /** Lines that replace idle chatter as the hero's quest points grow. */
  progression?: { minQuestPoints: number; line: string }[];
  topics: { id: string; label: string; lines: string[] }[];
}

const P = (
  npcType: string,
  schedule: Record<DayPhase, string>,
  idle: Record<DayPhase, string[]>,
  topics: TownNpcProfile["topics"],
  progression?: TownNpcProfile["progression"],
): TownNpcProfile => ({ npcType, schedule, idle, topics, progression });

export const TOWN_NPCS: Record<string, TownNpcProfile> = {
  npc_cook: P("npc_cook",
    { dawn: "lighting the tavern hearth", day: "cooking for the refugee queue", dusk: "serving the evening bowls", night: "banking the embers for morning" },
    {
      dawn: ["Mind the flour dust. First loaves go in before the mist lifts."],
      day: ["Taste that broth and tell me it needs salt. Everyone else does."],
      dusk: ["Sit anywhere. Bowls come out hot or not at all."],
      night: ["Kitchen is quiet now. Even a hearth needs its rest."],
    },
    [{ id: "cook_refugees", label: "Ask about the refugees", lines: ["They came down the lantern road with what they could carry.", "Feed people first. Questions keep better than soup."] }],
    [
      { minQuestPoints: 2, line: "Hearthtender, the hall still talks about that first fire you fed." },
      { minQuestPoints: 10, line: "Half of Brindle eats better because you keep coming back. I notice these things." },
    ]),
  npc_priest: P("npc_priest",
    { dawn: "ringing the chapel bell softly", day: "tending the lantern shrine", dusk: "lighting candles for the graveyard", night: "keeping the night vigil" },
    {
      dawn: ["First light, first prayer. The lanterns answer a little quicker at dawn."],
      day: ["Rest a moment. The chapel bench has held heavier worries than yours."],
      dusk: ["Candles for the ones who cannot light their own any more."],
      night: ["The graveyard is quiet tonight. I would like to keep it that way."],
    },
    [{ id: "priest_lanterns", label: "Ask about the lanterns", lines: ["Nine lanterns, nine oaths. Brindle keeps the first lit and hopes.", "A lantern does not banish the dark. It gives you somewhere to stand in it."] }],
    [
      { minQuestPoints: 2, line: "Sella rests because of you. The candles burn steadier since." },
      { minQuestPoints: 18, line: "Two lanterns still wait, and yet you stand here calm. That is faith of a kind." },
    ]),
  npc_town_guard: P("npc_town_guard",
    { dawn: "changing the watch at the south gate", day: "walking the plaza round", dusk: "checking the town wall torches", night: "on night watch at the gate" },
    {
      dawn: ["Quiet night. I will take a quiet night over a story any time."],
      day: ["Blade sheathed in town, traveller. Outside the wall is your business."],
      dusk: ["Torches lit, gate watched. Brindle can have its supper in peace."],
      night: ["Halt — oh, it is you. Mind the dark past the wall."],
    },
    [{ id: "guard_roads", label: "Ask about the roads", lines: ["Goblins south, skeletons in the crypt, and worse past the river.", "The bounty board pays honest coin for dishonest creatures."] }],
    [
      { minQuestPoints: 5, line: "The watch sleeps better knowing whose blade is in town." },
      { minQuestPoints: 18, line: "Marshal of the Nine Lanterns, is it? Then the gate is yours as much as mine." },
    ]),
  npc_villager: P("npc_villager",
    { dawn: "drawing water at the plaza well", day: "about the market stalls", dusk: "by the fountain, watching the light go", night: "heading home by lantern light" },
    {
      dawn: ["Morning. Well water is cold enough to wake the dead — not that we want that."],
      day: ["Did you hear the cook is feeding half the road now? Brindle looks after its own."],
      dusk: ["Best hour in Brindle, this. Fountain, last light, no chores left."],
      night: ["Lanterns on, doors barred. That is a Brindle night."],
    },
    [{ id: "villager_town", label: "Ask about Brindle", lines: ["Bank north, shops south, chapel up the hill. Everything a town needs.", "We are small, but the lantern has never gone out. Not once."] }],
    [
      { minQuestPoints: 2, line: "You are the one who got the hearth lit again. We have not forgotten." },
      { minQuestPoints: 10, line: "My kids play at being you now. Wooden swords and all." },
    ]),
  npc_grace: P("npc_grace",
    { dawn: "stretching by the rooftop wall", day: "coaching runners on the roofs", dusk: "timing the last lap of the day", night: "mending Featherstep seams" },
    {
      dawn: ["Up before the mist. That is the whole secret, honestly."],
      day: ["Knees up, eyes forward. The roof does the rest."],
      dusk: ["Last lap in this light. After that, ankles complain."],
      night: ["Even runners sit down sometimes. Seams do not mend themselves."],
    },
    [{ id: "wren_rooftops", label: "Ask about the rooftops", lines: ["Brindle's roofs make a fine course if you respect the gaps.", "Featherstep gear keeps your run energy where it belongs: in your legs."] }],
    [{ minQuestPoints: 5, line: "You move like someone the road has taught. It shows." }]),
  npc_shopkeeper_general: P("npc_shopkeeper_general",
    { dawn: "sweeping the store step", day: "behind the general store counter", dusk: "counting the day's coin", night: "shuttering the store windows" },
    {
      dawn: ["Fresh stock, fair prices. Mostly fair."],
      day: ["Tools, runes, bread — if Brindle needs it, it is probably on a shelf."],
      dusk: ["Last look round before I count up."],
      night: ["Store is shut in spirit, but for you I will open the till."],
    },
    [{ id: "shop_stock", label: "Ask what sells", lines: ["Feathers and runes, runes and feathers. Adventurers are predictable."] }]),
  npc_shopkeeper_weapons: P("npc_shopkeeper_weapons",
    { dawn: "sharpening blades at the forge", day: "drilling squires in the guildhall yard", dusk: "inspecting the weapon racks", night: "reading old campaign maps" },
    {
      dawn: ["A blade kept sharp is a promise kept."],
      day: ["Steel and oath, squire. Pick your edge and train with it."],
      dusk: ["Racks counted, edges oiled. A guildhall sleeps ready."],
      night: ["Maps again. Old roads, older mistakes."],
    },
    [{ id: "brian_guild", label: "Ask about the guild", lines: ["Quest points earn rank here. Rank earns respect. Both are slow, both are real."] }],
    [
      { minQuestPoints: 5, line: "Knight of the Lantern Watch. The squires stand straighter when you pass." },
      { minQuestPoints: 27, line: "Ninth Oathsworn. I have no drill for what you are now." },
    ]),
  npc_banker: P("npc_banker",
    { dawn: "opening the vault ledger", day: "at the bank counter", dusk: "balancing the day's deposits", night: "locking the vault for the night" },
    {
      dawn: ["Ledger open, vault counted. A tidy start."],
      day: ["Your deposits are safe here. Safer than a hero's pockets, anyway."],
      dusk: ["Balancing up. Every coin accounted for, twice."],
      night: ["Vault is locked in spirit. Your account, as ever, is open to you."],
    },
    [{ id: "banker_safety", label: "Ask if the vault is safe", lines: ["Stone walls, iron door, and a banker who counts twice. Yes."] }]),
  npc_seed_master: P("npc_seed_master",
    { dawn: "checking the herb patch dew", day: "sorting seed packets", dusk: "watering the allotments", night: "writing up the planting almanac" },
    {
      dawn: ["Dew on the leaves, promise in the soil."],
      day: ["Moonleaf, frogflax, starwort — plant for the season you have."],
      dusk: ["Water now, harvest later. Farming is mostly patience with mud on it."],
      night: ["Almanac says rain. Almanac always says rain."],
    },
    [{ id: "martin_seeds", label: "Ask what to plant", lines: ["Start with herbs. They forgive beginners. Trees do not."] }]),
  npc_slayer_master: P("npc_slayer_master",
    { dawn: "reading tracks by the north road", day: "assigning slayer bounties", dusk: "sharpening stakes by the guildhall", night: "studying monster lore by candlelight" },
    {
      dawn: ["Tracks tell the truth before monsters do."],
      day: ["Greetings, warrior. The wilds are not getting emptier on their own."],
      dusk: ["Stakes sharp, list ready. Tomorrow's bounties write themselves."],
      night: ["Know the beast before you meet it. That is the whole trade."],
    },
    [{ id: "vannor_bounties", label: "Ask about bounties", lines: ["Take a task, finish it, earn points. Points buy gear that keeps you alive."] }],
    [{ minQuestPoints: 10, line: "Your name is on more finished bounties than most. The beasts have noticed." }]),
  npc_captain_bram: P("npc_captain_bram",
    { dawn: "checking the tide at the dock", day: "mending sail by the ferry", dusk: "watching weather over the strait", night: "tying off for the night" },
    {
      dawn: ["Tide is turning. Sea keeps its own hours, whatever we think."],
      day: ["Sailcloth, oak planks, steel nails. A ship is just chores that float."],
      dusk: ["Red sky over Cindervale. Sailor's warning, every time."],
      night: ["Tied off and quiet. Even the river sleeps."],
    },
    [{ id: "bram_sea", label: "Ask about the crossing", lines: ["The strait to Cindervale is treacherous as a serpent, but she sails true."] }]),
  npc_ghost: P("npc_ghost",
    { dawn: "fading with the first light", day: "drifting among the graves", dusk: "gathering strength in the dusk", night: "walking the graveyard paths" },
    {
      dawn: ["Dawn thins me out... speak quickly, oathsworn."],
      day: ["The graves are quiet. I keep them that way."],
      dusk: ["Dusk is kind to the dead. We are almost ourselves again."],
      night: ["Night is my watch now. Nothing stirs here without me knowing."],
    },
    [{ id: "sella_watch", label: "Ask about her watch", lines: ["I guarded this ground in life. Death changed the hours, not the duty."] }]),
  npc_leprechaun: P("npc_leprechaun",
    { dawn: "polishing farming tools", day: "tending the patches", dusk: "counting seed dibbers", night: "sleeping under the herb leaves" },
    {
      dawn: ["Top of the mornin'. Tools polished, patches waiting."],
      day: ["Plant, wait, harvest. The waiting is the skilled part."],
      dusk: ["Dibbers counted. One always tries to wander off."],
      night: ["Shh. The herbs are dreaming of rain."],
    },
    [{ id: "lep_tools", label: "Ask about farming tools", lines: ["A seed dibber and patience. Everything else is decoration."] }]),
};

export function townProfile(npcType: string): TownNpcProfile | null {
  return TOWN_NPCS[npcType] ?? null;
}

export interface TownLineContext {
  phase: DayPhase;
  questPoints?: number;
  /** Stable seed (e.g. day ordinal) so a conversation does not flicker. */
  seed?: number;
  /** Derived lantern state, so townsfolk react to the oath (Lane B). */
  lantern?: LanternState;
}

function hashSeed(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * The living line for an NPC right now: the strongest progression line the
 * hero has earned, else an idle line for the phase. Deterministic for a
 * given seed so re-renders never shuffle the words mid-conversation.
 */
export function townIdleLine(npcType: string, ctx: TownLineContext): string | null {
  const profile = townProfile(npcType);
  if (!profile) return null;
  const qp = ctx.questPoints ?? 0;
  const earned = (profile.progression ?? [])
    .filter(p => qp >= p.minQuestPoints)
    .sort((a, b) => b.minQuestPoints - a.minQuestPoints)[0];
  // Lantern reaction (Lane B): how the Ninth was lit is town news. It
  // alternates with the progression line by day seed so neither the oath
  // reaction nor the rank line is ever permanently buried.
  const reaction = ctx.lantern ? npcLanternReaction(npcType, ctx.lantern) : null;
  if (reaction && (!earned || (ctx.seed ?? 0) % 2 === 0)) return reaction;
  if (earned) return earned.line;
  if (reaction) return reaction;
  const lines = profile.idle[ctx.phase];
  if (!lines.length) return null;
  const seed = (ctx.seed ?? 0) + hashSeed(npcType + ctx.phase);
  return lines[seed % lines.length];
}

/** "🌇 Dusk — serving the evening bowls" schedule line for dialogue. */
export function townScheduleLine(npcType: string, phase: DayPhase): string | null {
  const profile = townProfile(npcType);
  if (!profile) return null;
  const icon = phase === "dawn" ? "🌅" : phase === "dusk" ? "🌇" : phase === "night" ? "🌙" : "☀️";
  return `${icon} ${PHASE_LABEL[phase]} — ${profile.schedule[phase]}.`;
}

/**
 * Where a plaza villager drifts at each phase (open cobble around the
 * fountain, market road and inn side of the plaza). Villager 2 stands one
 * tile east so the pair never stack on the same tile.
 */
export function villagerAnchor(entityId: string, phase: DayPhase): { x: number; y: number } {
  const base: Record<DayPhase, { x: number; y: number }> = {
    dawn: { x: 18, y: 19 },
    day: { x: 19, y: 24 },
    dusk: { x: 22, y: 20 },
    night: { x: 18, y: 22 },
  };
  const a = base[phase];
  return entityId.endsWith("_2") ? { x: a.x + 1, y: a.y } : { ...a };
}
