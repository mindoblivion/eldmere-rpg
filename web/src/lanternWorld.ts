// Lantern world state (Lane B, 2026-12-26) — the world reacts to the oath.
//
// Pure derivation, no engine imports and NO new save fields: every lantern
// below is lit exactly when its quest has been handed in, read from the
// storyQuests record every save already carries. An old save therefore
// shows its true lantern count on first load, and nothing here can drift
// from quest progress because there is no second counter to drift.
//
// The nine lanterns are the eight main-story hand-ins plus the Toll Road
// (the first-hour side quest that reopens Brindle's south road). The Ninth
// Lantern itself is Act 3: how the player lit it (prayer or steel) is the
// flame the town, the cottage, the arena braziers and the bosses react to.

export type LanternFlame = "prayer" | "steel";

export interface LanternPlayerLike {
  storyQuests?: Record<
    string,
    { done?: boolean; choiceId?: string } | undefined
  >;
}

export interface LanternMilestone {
  id: string;
  name: string;
  /** Quest whose hand-in lights this lantern. */
  questId: string;
  /** Printed quest title; pinned against STORY_QUESTS by the lane test. */
  questTitle: string;
  /** Faction the hand-in serves (the Ninth follows the player's choice). */
  factionId: string | null;
  /** Where the lantern stands, in words a player can check. */
  where: string;
}

export const LANTERN_MILESTONES: LanternMilestone[] = [
  { id: "hearth", name: "Hearth Lantern", questId: "act1_the_unlit_hearth", questTitle: "The Unlit Hearth", factionId: "lantern_keepers", where: "the west lamp on Brindle plaza" },
  { id: "toll_road", name: "Toll Road Lantern", questId: "side_the_toll_takers_bell", questTitle: "The Toll-Taker's Bell", factionId: "iron_vow", where: "the lantern signpost at Brindle's south gate" },
  { id: "chapel", name: "Chapel Lantern", questId: "act1_whispers_in_the_crypt", questTitle: "Whispers in the Crypt", factionId: "lantern_keepers", where: "the torch on Brindle's south road" },
  { id: "oathguard", name: "Oathguard Lantern", questId: "act1_blade_of_the_oath", questTitle: "Blade of the Ninth Oath", factionId: "iron_vow", where: "the east lamp on Brindle plaza" },
  { id: "ferry", name: "Ferry Lantern", questId: "act2_rebuilding_the_sea_cutter", questTitle: "The Sea Wraith's Call", factionId: "iron_vow", where: "kept for the Sea Cutter crossing" },
  { id: "second", name: "Second Lantern of Cindervale", questId: "act2_fall_of_embermaw", questTitle: "Embermaw's Caldera", factionId: "lantern_keepers", where: "reclaimed from Embermaw's caldera" },
  { id: "ninth", name: "The Ninth Lantern", questId: "act3_the_ninth_lantern", questTitle: "The Ninth Lantern Ignited", factionId: null, where: "the lantern keeper east of Brindle plaza" },
  { id: "wild", name: "Wild Lantern", questId: "act4_sigil_of_the_wild", questTitle: "The Sigil of the Wild", factionId: "sylvan_concord", where: "carried for the wild sigil" },
  { id: "oath", name: "Oath Lantern", questId: "act5_the_ninth_oath", questTitle: "The Ninth Oath", factionId: "lantern_keepers", where: "sealed when the Ninth Oath is sworn" },
];

export const LANTERN_TOTAL = LANTERN_MILESTONES.length;

export interface LanternView extends LanternMilestone {
  lit: boolean;
  /** Only the Ninth carries a flame kind, and only once it is lit. */
  flame: LanternFlame | null;
}

export interface LanternState {
  lanterns: LanternView[];
  litCount: number;
  total: number;
  /** How the Ninth was lit, once Act 3 is handed in; null before. */
  ninthFlame: LanternFlame | null;
  ninthLit: boolean;
  wildLit: boolean;
  oathLit: boolean;
  /** First unlit lantern in story order, or null when all nine burn. */
  next: LanternView | null;
}

export function flameForChoice(choiceId: string | undefined): LanternFlame | null {
  if (choiceId === "relight_with_prayer") return "prayer";
  if (choiceId === "relight_with_steel") return "steel";
  return null;
}

export function flameLabel(flame: LanternFlame): string {
  return flame === "prayer" ? "quiet prayer flame" : "forge flame";
}

/** Glow tint per flame: pale gold for prayer, forge orange for steel. */
export function flameTint(flame: LanternFlame | null): [number, number, number] {
  if (flame === "prayer") return [255, 226, 160];
  if (flame === "steel") return [255, 140, 60];
  return [255, 190, 96];
}

export function lanternState(player: LanternPlayerLike): LanternState {
  const quests = player.storyQuests ?? {};
  const ninthDone = !!quests["act3_the_ninth_lantern"]?.done;
  const ninthFlame = ninthDone
    ? flameForChoice(quests["act3_the_ninth_lantern"]?.choiceId)
    : null;
  const lanterns = LANTERN_MILESTONES.map((m): LanternView => ({
    ...m,
    // The Ninth's faction is whichever one the player's choice served.
    factionId: m.id === "ninth"
      ? (ninthFlame === "prayer" ? "lantern_keepers"
        : ninthFlame === "steel" ? "iron_vow" : null)
      : m.factionId,
    lit: !!quests[m.questId]?.done,
    flame: m.id === "ninth" && ninthDone ? ninthFlame : null,
  }));
  const litCount = lanterns.filter(l => l.lit).length;
  return {
    lanterns,
    litCount,
    total: LANTERN_TOTAL,
    ninthFlame,
    ninthLit: ninthDone,
    wildLit: !!quests["act4_sigil_of_the_wild"]?.done,
    oathLit: !!quests["act5_the_ninth_oath"]?.done,
    next: lanterns.find(l => !l.lit) ?? null,
  };
}

/** The milestone a quest hand-in lights, if any (for the hand-in chat). */
export function lanternForQuest(questId: string): LanternMilestone | null {
  return LANTERN_MILESTONES.find(m => m.questId === questId) ?? null;
}

/** One truthful line: count, flame, and what lights next. */
export function lanternSummary(state: LanternState): string {
  if (state.litCount >= state.total) {
    return `All ${state.total} lanterns burn${state.ninthFlame ? `, the Ninth with a ${flameLabel(state.ninthFlame)}` : ""}.`;
  }
  const next = state.next
    ? ` Next: the ${state.next.name} — finish "${state.next.questTitle}".`
    : "";
  const flame = state.ninthFlame
    ? ` The Ninth burns with a ${flameLabel(state.ninthFlame)}.`
    : "";
  return `${state.litCount}/${state.total} lanterns lit.${flame}${next}`;
}

/** Lines for the "Ask about the lanterns" town topic. */
export function lanternTopicLines(state: LanternState): string[] {
  const lines = [
    state.litCount === 0
      ? `None of the nine lanterns burn yet — the first is the ${state.lanterns[0].name}, ${state.lanterns[0].where}.`
      : `${state.litCount} of the nine lanterns burn. Brindle's lamps light one by one as you hand quests in — look at the plaza.`,
  ];
  if (state.ninthFlame) {
    lines.push(state.ninthFlame === "prayer"
      ? "The Ninth burns quiet and steady. The Keepers say a prayer flame never gutters."
      : "The Ninth roars like a forge mouth. The Iron Vow say a steel flame never lies.");
  }
  if (state.next && state.litCount > 0) {
    lines.push(`The next dark one is the ${state.next.name} (${state.next.where}). It lights when "${state.next.questTitle}" is handed in.`);
  }
  if (!state.next) lines.push("Every lantern answers now. Even the mist keeps its distance.");
  return lines;
}

// --- Physical lanterns -------------------------------------------------------
// Brindle's five lantern props are each one of the nine: unlit they stand
// dark (no glow pool, dimmed sprite); handing the quest in lights that
// exact lamp in the world. Coordinates are pinned against zones.ts by the
// lane test so a moved prop cannot silently unlight a lantern.

export interface TownLanternProp {
  zoneId: string;
  propId: string;
  tileX: number;
  tileY: number;
  lanternId: string;
}

export const TOWN_LANTERN_PROPS: TownLanternProp[] = [
  { zoneId: "brindle_mainland", propId: "street_lamp", tileX: 18, tileY: 13, lanternId: "hearth" },
  { zoneId: "brindle_mainland", propId: "lantern_signpost", tileX: 22, tileY: 27, lanternId: "toll_road" },
  { zoneId: "brindle_mainland", propId: "cc0_torch", tileX: 22, tileY: 26, lanternId: "chapel" },
  { zoneId: "brindle_mainland", propId: "street_lamp", tileX: 22, tileY: 13, lanternId: "oathguard" },
  { zoneId: "brindle_mainland", propId: "blender_lantern_keeper", tileX: 26, tileY: 13, lanternId: "ninth" },
  // The cottage pair flanking the chapel altar: the west lamp is the
  // Hearth, the east lamp is the Ninth, so home shows the same truth.
  { zoneId: "hero_cottage", propId: "street_lamp", tileX: 10, tileY: 6, lanternId: "hearth" },
  { zoneId: "hero_cottage", propId: "street_lamp", tileX: 14, tileY: 6, lanternId: "ninth" },
];

export interface PropLanternView {
  lit: boolean;
  /** Multiplier on the prop's authored glow radius. */
  glowScale: number;
  tint: [number, number, number];
}

/**
 * How a placed prop should burn right now, or null when the prop is not a
 * tracked lantern (ordinary dressing keeps its authored glow).
 * Arena braziers are lanterns too: they burn brighter with every lantern
 * lit and take the Ninth's flame colour once it is kindled.
 */
export function propLanternView(
  zoneId: string,
  propId: string,
  tileX: number,
  tileY: number,
  state: LanternState,
): PropLanternView | null {
  const tracked = TOWN_LANTERN_PROPS.find(p =>
    p.zoneId === zoneId && p.propId === propId
    && p.tileX === tileX && p.tileY === tileY);
  if (tracked) {
    const lantern = state.lanterns.find(l => l.id === tracked.lanternId);
    const lit = !!lantern?.lit;
    return {
      lit,
      glowScale: lit ? (tracked.lanternId === "ninth" ? 1.35 : 1.1) : 0,
      tint: flameTint(tracked.lanternId === "ninth" ? state.ninthFlame : null),
    };
  }
  if (propId === "blender_brazier") {
    return {
      lit: state.litCount > 0,
      glowScale: 0.45 + 0.75 * (state.litCount / state.total),
      tint: flameTint(state.ninthFlame),
    };
  }
  return null;
}

// --- Town reactions ----------------------------------------------------------
// One line per person, keyed to what the player actually did. Flame lines
// only exist after Act 3 is handed in, so nobody reacts to a choice that
// has not been made; the wild/oath lines likewise follow their hand-ins.

const PRAYER_REACTIONS: Record<string, string> = {
  npc_priest: "The Ninth burns with your prayer, and the chapel candles have not guttered since. The Keepers notice such things.",
  npc_cook: "Quiet flame on the plaza, full bowls in my hall. Prayer suits you — sit, eat.",
  npc_villager: "We walk past the lantern keeper at night now, just to see that steady flame you prayed into it.",
  npc_ghost: "Your prayer flame reaches even the graves, oathsworn. The dead rest easier under it.",
  npc_banker: "A prayer flame and a tidy ledger. The Keepers would call that a well-kept account.",
};

const STEEL_REACTIONS: Record<string, string> = {
  npc_shopkeeper_weapons: "You struck the Ninth alight on your own blade. The Iron Vow does not forget a forge flame, squire.",
  npc_town_guard: "That forge flame on the plaza keeps my night watch honest. Steel-lit, gate watched.",
  npc_slayer_master: "A steel flame draws beasts and discourages them in equal measure. Keep your edge as bright.",
  npc_shopkeeper_general: "Forge flame sells lamp oil, would you believe. Half of Brindle wants a light like yours.",
};

const WILD_REACTIONS: Record<string, string> = {
  npc_seed_master: "The Wild Lantern burns and my seedlings lean toward it. The Concord thanks you, truly.",
  npc_grace: "Wild flame lit, rooftops clear. You run like the road itself is watching over you now.",
  npc_leprechaun: "Wild light on the patches! The herbs are dreaming taller dreams since you lit it.",
};

const OATH_REACTIONS: Record<string, string> = {
  npc_captain_bram: "Nine lanterns burning and the strait calm as glass. Sailors will sing about this crossing.",
  npc_banker: "Nine lanterns, every account settled. Brindle has never looked so solvent.",
  npc_villager: "All nine burn now. My kids count them every night and never reach a dark one.",
};

export function npcLanternReaction(
  npcType: string,
  state: LanternState,
): string | null {
  if (state.oathLit && OATH_REACTIONS[npcType]) return OATH_REACTIONS[npcType];
  if (state.ninthFlame === "prayer" && PRAYER_REACTIONS[npcType]) {
    return PRAYER_REACTIONS[npcType];
  }
  if (state.ninthFlame === "steel" && STEEL_REACTIONS[npcType]) {
    return STEEL_REACTIONS[npcType];
  }
  if (state.wildLit && WILD_REACTIONS[npcType]) return WILD_REACTIONS[npcType];
  return null;
}

// --- Boss reactions ----------------------------------------------------------
// Said once per spawn, when the hero first engages. Keyed by the canonical
// boss type tick.ts already resolves aliases to. A boss only reacts to
// lanterns that are actually lit.

interface BossReaction {
  prayer?: string;
  steel?: string;
  /** Said when lanterns burn but the Ninth is not lit yet. */
  lit?: string;
}

const BOSS_REACTIONS: Record<string, BossReaction> = {
  boss_snagtooth: {
    lit: "Snagtooth squints at the lit road behind you: 'Oi. Who turned the lamps back on?'",
  },
  boss_malakor: {
    prayer: "Malakor's helm turns toward the prayer flame: 'You lit the Ninth with a prayer. My oath went unkept — yours will not save you.'",
    steel: "Malakor's bones rattle at the forge flame: 'Steel-lit. The old Concord would have drilled you. Come, then.'",
    lit: "Malakor stirs as lantern light reaches the crypt: 'The lamps again. They always come back.'",
  },
  boss_grimjaw: {
    prayer: "Grimjaw bares his jaw-trap at the prayer flame: 'No goblin bows to a lantern — and no lantern bows me!'",
    steel: "Grimjaw laughs at the forge flame: 'Struck it on your blade? Then break it on mine!'",
    lit: "Grimjaw shades his eyes from the relit road: 'Too bright. We liked the dark toll road.'",
  },
  boss_embermaw: {
    lit: "Embermaw's eyes open on the lantern light: the Second Lantern will not leave the caldera quietly.",
  },
  boss_chaos_elemental: {
    prayer: "The Chaos Wisp orbits your prayer flame, hungry: it remembers slipping its own glass.",
    steel: "The Chaos Wisp flares at the forge flame, feeding on the spellfire of it.",
    lit: "The Chaos Wisp drifts toward the lantern light, an unlit lantern looking for a bearer.",
  },
  boss_zilyana: {
    prayer: "Commander Zilvara salutes the prayer flame: 'A keeper's light. Dawnlight recognises it — and tests it.'",
    steel: "Commander Zilvara's plume dips to the forge flame: 'Iron-lit. The Warbringer would approve. I do not.'",
  },
  boss_graardor: {
    prayer: "General Graalor plants his standard against the prayer flame: 'Prayers broke no siege of mine.'",
    steel: "General Graalor roars approval at the forge flame: 'Steel! Now fall like a soldier!'",
  },
  // Keyed by entity type, not the boss_tztok_jad stat block Verza shares
  // with the Ember Caves boss — he must not speak her lines.
  boss_verza: {
    prayer: "Verza Thorne applauds the prayer flame from her box: 'A quiet light. The roses prefer it — briefly.'",
    steel: "Verza Thorne leans toward the forge flame: 'A forge mouth for a lantern. How theatrical.'",
  },
};

export function bossLanternReaction(
  bossType: string,
  state: LanternState,
): string | null {
  if (state.litCount === 0) return null;
  const entry = BOSS_REACTIONS[bossType];
  if (entry) {
    if (state.ninthFlame && entry[state.ninthFlame]) return entry[state.ninthFlame]!;
    if (entry.lit) return entry.lit;
    if (state.ninthFlame) return null;
    return entry.lit ?? null;
  }
  // Any other catalogued boss notices the Ninth once it burns.
  if (state.ninthLit && bossType.startsWith("boss_")) {
    return state.ninthFlame === "steel"
      ? "The forge flame of the Ninth Lantern throws your shadow long across the arena."
      : "The quiet flame of the Ninth Lantern steadies the arena's dark.";
  }
  return null;
}

// --- Arena lantern kindling --------------------------------------------------
// Boss arenas already carry braziers (blocks:false dressing). Once per
// zone visit, stepping beside one kindles it from the lanterns you have
// lit and restores Oath Radiance in full — the altar's gift, earned by
// relighting the world. Telegraph timing and damage are untouched: this
// rewards the dodge to the brazier, it never moves a red tile.

export interface KindleCheck {
  litCount: number;
  prayer: number;
  maxPrayer: number;
  alreadyKindledThisVisit: boolean;
  bossAliveInZone: boolean;
  nearBrazier: boolean;
}

export function canKindleArenaLantern(check: KindleCheck): boolean {
  return check.litCount > 0
    && check.prayer < check.maxPrayer
    && !check.alreadyKindledThisVisit
    && check.bossAliveInZone
    && check.nearBrazier;
}

export const ARENA_LANTERN_RULE =
  "Arena lanterns: step beside a brazier in a boss arena to kindle it once per visit — Oath Radiance restored in full. It needs at least one lantern lit, and it never moves a telegraph.";
