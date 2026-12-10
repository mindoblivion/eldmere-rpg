// Eldmere: The Ninth Oath — original story content (pure data, no engine imports).
//
// The kingdom of Eldmere, the Nine Oaths and their nine sworn orders, the
// Concord of the Three Lanterns (three of the nine oaths, the three with
// lanterns), and the Dimming. You are an oathbound squire of the Ninth Oath.
// (Final rename 2026-12-09, Walter-locked, superseding the interim title
// "Oathbound: Legends of Vhaldris": every id/objective below is unchanged,
// display text only.)
// See STORY-BIBLE.md (repo parent folder) for the world, cast, and endings.
//
// Id conventions — every id below was verified against the existing game:
//   talk    -> targetId is an existing entity id      (data/zones.ts)
//   kill    -> targetId is an existing combat entityType (data/zones.ts / gameConfig.ts)
//   boss    -> targetId is an existing boss entityType
//   collect -> targetId is an existing item id        (data/items.ts); count = amount to hold
//   visit   -> targetId is an existing zone id        (data/zones.ts)
//   skill   -> targetId is an existing skill id       (data/gameConfig.ts); count = level to reach
//   choice  -> targetId is the quest's own id; resolved via the quest's choice block
// giverNpcId is an existing entity id. NPC_DIALOGUE is keyed by entityType.
// The three pre-existing quests (cooks_errand, restless_spirit, embermaw_quest)
// are the prologue chapters; story_01 is gated on cooks_errand.

export type StoryObjectiveKind = "talk" | "kill" | "collect" | "visit" | "skill" | "boss" | "choice";

export interface StoryObjective {
  kind: StoryObjectiveKind;
  targetId: string;
  count?: number;
  text: string;
  hint: string;
}

export interface StoryQuest {
  id: string;
  title: string;
  act: number;
  main: boolean;
  giverNpcId: string;
  prereqQuestId?: string;
  summary: string;
  intro: string[];
  objectives: StoryObjective[];
  completeText: string[];
  choice?: {
    prompt: string;
    options: { id: string; label: string; resultText: string; factionId?: string; factionDelta?: number }[];
  };
  rewards: {
    coins?: number;
    xp?: { skill: string; amount: number }[];
    items?: { itemId: string; count: number }[];
    questPoints: number;
    faction?: { factionId: string; delta: number }[];
    title?: string;
    codexId?: string;
  };
}

export const FACTIONS: { id: string; name: string; description: string; emoji: string }[] = [
  {
    id: "adventurers_guild",
    name: "The Adventurers' Guild of Brindle",
    description:
      "Charter, ranks, and honest work for honest coin. The Guild keeps the Fourth Oath, the Oath of the Open Ledger — honest work, honestly recorded, rank by deed and not birth — and holds the charter of the Ninth Oath, knighting its squires the same way. Guildmaster Brian's people believe Eldmere is saved by competent folk doing jobs properly — and that a hero is just a neighbour who showed up.",
    emoji: "⚔️",
  },
  {
    id: "church_three_lanterns",
    name: "The Church of the Three Lanterns",
    description:
      "Keepers of the Concord's rites and Brindle's graveyard, and of the first three of the Nine Oaths — Dawnlight, Wildheart, and Duskfire, the Three Lanterns every town still lights. Father Joshua's church holds that the old promise must be renewed exactly as it was sworn: all nine oaths, not only the three with flames.",
    emoji: "🕯️",
  },
  {
    id: "emberkin",
    name: "The Emberkin",
    description:
      "Volcano-dwellers sworn to the Third Oath, Duskfire — endurance — who tend its flame and test heroes in the Ember Caves. They respect strength honestly earned, and they alone will say the Hollow King's name without flinching.",
    emoji: "🌋",
  },
  {
    id: "seedwardens",
    name: "The Seedwardens",
    description:
      "Farmers, herbalists, and keepers of the seed-vault, led by Seed Master Martin and sworn to the Second Oath, Wildheart — tend the living land. Wildheart's people believe Eldmere is its soil and seasons — and that some things should be composted, not preserved.",
    emoji: "🌾",
  },
  {
    id: "ashen_blade",
    name: "The Order of the Ashen Blade",
    description:
      "Monster hunters under Slayer Master Vannor, sworn to the Fifth Oath, the Oath of the Ashen Blade — vigilance: keep the ledger of what breeds in the dark, and kill it. While the other eight orders argue philosophy, the Ashen Blade keeps killing the symptoms.",
    emoji: "🗡️",
  },
];

// ---------------------------------------------------------------------------
// Main arc: Act I — The Dimming at Brindle
// ---------------------------------------------------------------------------

export const STORY_QUESTS: StoryQuest[] = [
  {
    id: "story_01_hearth_gone_cold",
    title: "A Hearth Gone Cold",
    act: 1,
    main: true,
    giverNpcId: "brindle_cook",
    prereqQuestId: "cooks_errand",
    summary:
      "The Lantern Festival banquet you helped cook was never served — Brindle's three lanterns went out in still air. The Head Cook wants the kitchen hearth relit and answers from Father Joshua.",
    intro: [
      "Head Cook: \"You again. Good. You fetched flour, egg, and milk for a festival, and the festival never came. Three hundred years those lanterns burned, and they chose my banquet night to go out.\"",
      "Head Cook: \"The kitchen hearth's gone cold with them, and a cold kitchen in Brindle is a kind of blasphemy. Fetch me good logs, then go and ask Father Joshua why his church bells rang at midnight with nobody pulling the rope.\"",
      "Head Cook: \"And eat something before you go. Heroes who skip meals make poor decisions. I've seen it.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "logs", count: 5, text: "Gather 5 logs for the kitchen hearth", hint: "Chop trees north of Brindle plaza" },
      { kind: "talk", targetId: "brindle_priest", text: "Ask Father Joshua about the midnight bells", hint: "The church, north of the plaza" },
      { kind: "talk", targetId: "brindle_cook", text: "Return to the Head Cook", hint: "The kitchen, north-west Brindle" },
    ],
    completeText: [
      "Head Cook: \"There. A fire that behaves like a fire. Joshua told you about the bells, then. Bells, cold hearths, and my gravy congealing — something is unpicking the Concord, stitch by stitch.\"",
      "Head Cook: \"Take this bread for the road, and mind you come back hungry. Whatever's coming, we'll face it fed.\"",
    ],
    rewards: {
      coins: 250,
      xp: [{ skill: "cooking", amount: 400 }, { skill: "woodcutting", amount: 250 }],
      items: [{ itemId: "bread", count: 5 }],
      questPoints: 1,
      faction: [{ factionId: "adventurers_guild", delta: 5 }],
      codexId: "codex_the_dimming",
    },
  },
  {
    id: "story_02_bells_beneath",
    title: "Bells Beneath the Churchyard",
    act: 1,
    main: true,
    giverNpcId: "brindle_priest",
    prereqQuestId: "story_01_hearth_gone_cold",
    summary:
      "Father Joshua hears bells under the graveyard and the dead are restless again — even after the Restless Spirit found her skull. Descend into the crypt, quiet the skeletons, and bring their bones to rest.",
    intro: [
      "Father Joshua: \"You did a kind thing for Sella — the Restless Spirit, as the town calls her. She rests easier now. But the crypt beneath her grave does not.\"",
      "Father Joshua: \"At midnight the bells ring below the earth, and Malakor's old guard walks. He was a Concord warlord once, buried with a shard of the Hollow Crown for a heart, so that he would guard it forever. Forever, it seems, has been interrupted.\"",
      "Father Joshua: \"Go down, quiet his skeletons, and bring me their bones. The dead of Brindle deserve better than being somebody's alarm bell.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "skeleton_crypt", text: "Descend into the Restless Graveyard Crypt", hint: "Crypt entrance in the north-west graveyard" },
      { kind: "kill", targetId: "skeleton", count: 3, text: "Quiet 3 restless skeletons", hint: "They guard Malakor's vault" },
      { kind: "collect", targetId: "big_bones", count: 3, text: "Gather 3 sets of big bones", hint: "Skeletons drop them as they fall" },
      { kind: "talk", targetId: "brindle_priest", text: "Bring the bones to Father Joshua", hint: "The church, north of the plaza" },
    ],
    completeText: [
      "Father Joshua: \"There. Names I knew, most of them. We'll lay them down properly this time, with the words said slow.\"",
      "Father Joshua: \"You should know what you are walking into. The lanterns, the bells, the goblins in the hills — it is one sickness with many fevers. The Guild will want you next. Brian always knows where the fever burns hottest.\"",
    ],
    choice: {
      prompt: "Father Joshua asks how the bones should be laid to rest.",
      options: [
        {
          id: "bury_with_rites",
          label: "Bury them with the full Lantern rites",
          resultText: "Joshua weeps a little, and pretends it is the incense. The churchyard feels warmer that night.",
          factionId: "church_three_lanterns",
          factionDelta: 10,
        },
        {
          id: "burn_and_scatter",
          label: "Burn them and scatter the ash on the fields",
          resultText: "Joshua nods slowly. \"Wildheart's way. Sella would have approved, I think.\" The fields take the ash like rain.",
          factionId: "seedwardens",
          factionDelta: 10,
        },
      ],
    },
    rewards: {
      coins: 400,
      xp: [{ skill: "prayer", amount: 600 }],
      items: [{ itemId: "prayer_potion_4", count: 1 }],
      questPoints: 1,
      faction: [{ factionId: "church_three_lanterns", delta: 5 }],
      codexId: "codex_concord",
    },
  },
  {
    id: "story_03_jaw_in_the_hills",
    title: "The Jaw in the Hills",
    act: 1,
    main: true,
    giverNpcId: "brindle_weapon_shopkeeper",
    prereqQuestId: "story_02_bells_beneath",
    summary:
      "Goblin scouts are raiding Brindle's south road under a warlord named Grimjaw, who has not slept since he found a shard of black glass in his grandfather's hoard. Guildmaster Brian wants the road open — one way or another.",
    intro: [
      "Guildmaster Brian: \"Right. Joshua's bells, the Cook's hearth, and now goblins on the south road for the first time in my lifetime. This is one job, friend, and it's got your name on the charter.\"",
      "Guildmaster Brian: \"Their warlord's called Grimjaw. Traders say he screams in his sleep and his eyes shine like wet coal. Whatever he's found down in that den, it's riding him harder than he rides his goblins.\"",
      "Guildmaster Brian: \"Clear the scouts, go down into the lair, and settle Grimjaw. How you settle him — that's your call to make and live with. The Guild pays either way.\"",
    ],
    objectives: [
      { kind: "kill", targetId: "goblin", count: 6, text: "Drive off 6 goblin scouts", hint: "South road, below the cow pasture" },
      { kind: "visit", targetId: "grimjaw_lair", text: "Enter Grimjaw's Lair", hint: "The cave mouth at the south road's end" },
      { kind: "boss", targetId: "boss_grimjaw", count: 1, text: "Defeat Grimjaw, the Goblin Warlord", hint: "Bring food and a decent weapon; he hits hard" },
      { kind: "talk", targetId: "brindle_weapon_shopkeeper", text: "Report to Guildmaster Brian", hint: "The weaponry shop, south-east plaza" },
    ],
    completeText: [
      "Guildmaster Brian: \"The road's open and the caravans are already arguing about tolls. Normal service resumed — mostly.\"",
      "Guildmaster Brian: \"That black glass the goblins were guarding... the Cook says the lanterns dimmed the same week Grimjaw dug it up. Coincidence is a luxury, friend. We can't afford it. Bram's been asking for you at the harbour.\"",
    ],
    choice: {
      prompt: "Grimjaw is beaten and begging — the shard's whispering has stopped, and he is only a tired old goblin. What do you tell Brian?",
      options: [
        {
          id: "spare_goblins",
          label: "Spare the den — goblins keep the south road in exchange for trade",
          resultText: "Brian stares, then laughs. \"A goblin toll-keeper. The Concord's seen stranger.\" The den flies a lantern now. A small one. They are very proud of it.",
          factionId: "seedwardens",
          factionDelta: 10,
        },
        {
          id: "drive_them_off",
          label: "Drive the den out of the hills for good",
          resultText: "Brian nods, satisfied. \"Clean road, clean conscience.\" The hills are quiet. Some nights, they are a little too quiet.",
          factionId: "adventurers_guild",
          factionDelta: 10,
        },
      ],
    },
    rewards: {
      coins: 1500,
      xp: [{ skill: "attack", amount: 1200 }, { skill: "defence", amount: 800 }],
      items: [{ itemId: "steel_scimitar", count: 1 }],
      questPoints: 2,
      faction: [{ factionId: "adventurers_guild", delta: 10 }],
      title: "Roadwarden",
      codexId: "codex_grimjaw",
    },
  },
  {
    id: "story_04_salt_smoke_chart",
    title: "Salt, Smoke, and a Sea Chart",
    act: 1,
    main: true,
    giverNpcId: "brindle_captain_bram",
    prereqQuestId: "story_03_jaw_in_the_hills",
    summary:
      "Captain Bram is refitting the Lady Brindle for Cindervale, where Embermaw the dragon guards the second shard. He needs timber, provisions, and a word with Slayer Master Vannor about what flies over the water now.",
    intro: [
      "Captain Bram: \"So you're the one who put Grimjaw down and the lanterns still went out. Aye. That tells me the sickness isn't in the hills. It's in the hoards.\"",
      "Captain Bram: \"Three shards of the Hollow Crown, buried where the light was strongest: a goblin den, a warlord's crypt — and a dragon's hoard on Cindervale. Embermaw's waking, and when a dragon wakes, the sea itself holds its breath.\"",
      "Captain Bram: \"Help me refit the Lady: oak for her hull, trout for the crew, and ask Vannor what his ledger says about the things flying over my harbour. Then we sail, and you can ask the dragon yourself. Politely.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "oak_logs", count: 5, text: "Gather 5 oak logs for the Lady Brindle's hull", hint: "Oak trees north-east of the plaza" },
      { kind: "collect", targetId: "trout", count: 5, text: "Bring 5 cooked trout for the crew", hint: "Fly-fish the river east of town, then cook your catch" },
      { kind: "talk", targetId: "npc_slayer_master", text: "Ask Slayer Master Vannor about the harbour skies", hint: "Vannor keeps his post east of the plaza" },
      { kind: "talk", targetId: "brindle_captain_bram", text: "Return to Captain Bram", hint: "The eastern harbour" },
    ],
    completeText: [
      "Captain Bram: \"Hull sound, crew fed, and Vannor's ledger says the dark is breeding faster than he can bill for it. Cheerful man.\"",
      "Captain Bram: \"Brian will have the formal quest for you — Embermaw's Fall, he calls it, like it's a play. Whatever you do on that isle, remember: the dragon was given that shard in trust. She is not the thief in this story.\"",
    ],
    rewards: {
      coins: 800,
      xp: [{ skill: "fishing", amount: 700 }, { skill: "cooking", amount: 500 }],
      items: [{ itemId: "salmon", count: 5 }],
      questPoints: 1,
      faction: [{ factionId: "adventurers_guild", delta: 5 }],
      codexId: "codex_cindervale",
    },
  },

  // -------------------------------------------------------------------------
  // Main arc: Act II — Three Lanterns of the Nine Oaths
  // -------------------------------------------------------------------------
  {
    id: "story_05_dragons_toll",
    title: "The Dragon's Toll",
    act: 2,
    main: true,
    giverNpcId: "brindle_captain_bram",
    prereqQuestId: "story_04_salt_smoke_chart",
    summary:
      "Embermaw guards the second shard on Cindervale and the Dimming is riding her dreams. Sail with Bram, face the dragon in her crypt, and decide what her bones are for.",
    intro: [
      "Captain Bram: \"Brian's quest said 'slay the dragon' like she was a rat in a pantry. I'll say what he couldn't: Embermaw kept the Concord's trust for three hundred years. If she's burning ships now, something is burning her first.\"",
      "Captain Bram: \"Take the Dragonscale shield Brian gave you, keep your nerve, and face her in the crypt. If she must fall, she falls — but bring her bones home with respect. What we do with them will say who we are.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "dragon_crypt", text: "Sail to Cindervale and enter the Dragon Crypt", hint: "Board the expedition ship at the eastern harbour" },
      { kind: "boss", targetId: "boss_embermaw", count: 1, text: "Face Embermaw the Green Dragon", hint: "A dragonscale shield blunts her fire; bring your best food" },
      { kind: "collect", targetId: "dragon_bones", count: 1, text: "Recover Embermaw's bones", hint: "She drops them as she falls" },
      { kind: "talk", targetId: "brindle_captain_bram", text: "Return to Captain Bram", hint: "The eastern harbour" },
    ],
    completeText: [
      "Captain Bram: \"She's quiet, then. Three hundred years she kept that shard, and the Dimming took her in a season. Whatever is calling the shards home, it is stronger than a dragon's pride. Remember that.\"",
      "Captain Bram: \"Martin's been asking after you. Says the ash is falling on his fields now, and ash, to a Seedwarden, is either a warning or a beginning.\"",
    ],
    choice: {
      prompt: "Embermaw's bones could be enshrined, burned for the fields, or forged by the Emberkin. Bram leaves the call to you.",
      options: [
        {
          id: "enshrine_bones",
          label: "Enshrine them in Brindle church",
          resultText: "Joshua lays them beneath the altar with the words said slow. Pilgrims come. So, quietly, does the light.",
          factionId: "church_three_lanterns",
          factionDelta: 10,
        },
        {
          id: "ash_for_fields",
          label: "Burn them and give the ash to the Seedwardens",
          resultText: "Martin spreads dragon-ash on the seed-beds with his own hands. That spring, the wheat grows tall enough to hide a horse.",
          factionId: "seedwardens",
          factionDelta: 10,
        },
        {
          id: "forge_bones",
          label: "Give them to the Emberkin to forge",
          resultText: "The Emberkin Champion bows over the bones like a mourner, then like a smith. \"She guarded fire. She becomes fire. Fitting.\"",
          factionId: "emberkin",
          factionDelta: 10,
        },
      ],
    },
    rewards: {
      coins: 5000,
      xp: [{ skill: "strength", amount: 4000 }, { skill: "defence", amount: 4000 }],
      items: [{ itemId: "green_dragonhide", count: 1 }],
      questPoints: 2,
      faction: [{ factionId: "adventurers_guild", delta: 10 }],
      title: "Dragonsbane",
      codexId: "codex_embermaw",
    },
  },
  {
    id: "story_06_seeds_in_ash",
    title: "Seeds in Ash",
    act: 2,
    main: true,
    giverNpcId: "brindle_seed_master",
    prereqQuestId: "story_05_dragons_toll",
    summary:
      "Ash from Cindervale is falling on Brindle's fields and the Seedwardens' vault must be secured. Seed Master Martin asks you to learn the farming craft and stock the guild sanctuary.",
    intro: [
      "Seed Master Martin: \"Ash on the fields, friend. The town sees an omen. I see potash — if it's handled right, and a blight if it isn't. That's most of farming, and most of life.\"",
      "Seed Master Martin: \"The Dimming will test Eldmere's belly before its sword-arm. Help me stock the Farming Guild sanctuary: compost for the beds, seed for the vault. And learn the craft yourself. A hero who can grow food is harder to starve out than one who can't.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "farming_guild", text: "Visit the Farming Guild Sanctuary", hint: "Martin can grant you access" },
      { kind: "collect", targetId: "compost", count: 3, text: "Bring 3 buckets of compost", hint: "Martin sells compost and supplies" },
      { kind: "collect", targetId: "watermelon_seed", count: 2, text: "Bring 2 watermelon seeds for the vault", hint: "Seed stock is sold by Martin" },
      { kind: "skill", targetId: "farming", count: 10, text: "Reach level 10 Farming", hint: "Tend the herb and tree patches by the church" },
      { kind: "talk", targetId: "brindle_seed_master", text: "Return to Seed Master Martin", hint: "West Brindle, by the patches" },
    ],
    completeText: [
      "Seed Master Martin: \"Vault stocked, beds fed, and your hands smell of soil. Good. Whatever the dark does, Brindle eats next winter.\"",
      "Seed Master Martin: \"Vannor's ledger will tell you the other half of it — what the ash is feeding under the town. Take him a strong stomach. He respects those.\"",
    ],
    choice: {
      prompt: "One bed in the sanctuary is empty. Martin asks what should grow there.",
      options: [
        {
          id: "memorial_bed",
          label: "A memorial bed for the Dimming's fallen",
          resultText: "Martin plants it himself, naming each seed. The Seedwardens tend it in silence, and it blooms out of season.",
          factionId: "church_three_lanterns",
          factionDelta: 10,
        },
        {
          id: "food_bed",
          label: "Food crops — the living come first",
          resultText: "Martin grins like a sunrise. \"Wildheart's answer. The dead would tell you the same, if you asked them kindly.\"",
          factionId: "seedwardens",
          factionDelta: 10,
        },
      ],
    },
    rewards: {
      coins: 1200,
      xp: [{ skill: "farming", amount: 2500 }],
      items: [{ itemId: "supercompost", count: 3 }],
      questPoints: 1,
      faction: [{ factionId: "seedwardens", delta: 10 }],
      codexId: "codex_seedwardens",
    },
  },
  {
    id: "story_07_slayers_ledger",
    title: "The Slayer's Ledger",
    act: 2,
    main: true,
    giverNpcId: "npc_slayer_master",
    prereqQuestId: "story_06_seeds_in_ash",
    summary:
      "Vannor's ledger shows bloodfiends breeding in the Slayer Crypt at triple the old rate. The Ashen Blade wants proof of what is feeding them — and a hunter willing to collect it.",
    intro: [
      "Slayer Master Vannor: \"Sit. No — stand, you're dripping field on my floor. Martin sent you, so you've heard the gentle half. Here's mine: the crypt under this town is breeding bloodfiends like a wound breeds flies.\"",
      "Slayer Master Vannor: \"The Ashen Blade keeps a ledger of everything that hunts in the dark. Lately the ledger writes itself. Go down, cull the fiends, and bring me the blood runes they hoard. If the Dimming has a heartbeat, I want to hear it in your report.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "slayer_crypt", text: "Enter the Slayer Crypt", hint: "The cave portal in south-west Brindle" },
      { kind: "kill", targetId: "bloodfiend", count: 3, text: "Cull 3 mutated bloodfiends", hint: "They are strong; bring food and prayer" },
      { kind: "collect", targetId: "blood_rune", count: 10, text: "Recover 10 blood runes", hint: "Bloodfiends hoard them" },
      { kind: "talk", targetId: "npc_slayer_master", text: "Report to Slayer Master Vannor", hint: "East of the plaza" },
    ],
    completeText: [
      "Slayer Master Vannor: \"Blood runes, still warm. The fiends aren't just breeding — they're being fed. Something below Brindle is fattening an army it hasn't called yet.\"",
      "Slayer Master Vannor: \"The Emberkin Champion wants to see you. Their caves, their trial, their fire. Go and be tested, hunter. Then we'll know what you're made of. So will you.\"",
    ],
    rewards: {
      coins: 3000,
      xp: [{ skill: "slayer", amount: 3500 }, { skill: "hitpoints", amount: 1500 }],
      items: [{ itemId: "slayer_gem", count: 1 }],
      questPoints: 2,
      faction: [{ factionId: "ashen_blade", delta: 15 }],
      title: "Ledger-Keeper",
      codexId: "codex_ashen_blade",
    },
  },
  {
    id: "story_08_fire_that_answers",
    title: "Fire That Answers",
    act: 2,
    main: true,
    giverNpcId: "emberkin_master",
    prereqQuestId: "story_07_slayers_ledger",
    summary:
      "The Emberkin Champion summons you to the Ember Caves: endure the trial-waves, earn ember tokens, and learn whether Duskfire's flame still answers those who call it.",
    intro: [
      "Emberkin Champion: \"The dragon-slayer. The ledger-keeper. Titles pile up on you like ash on a roof. The Emberkin do not trade in titles. We trade in endurance.\"",
      "Emberkin Champion: \"Duskfire is the lantern of strength — the one that says: endure the dark, do not merely fear it. Enter our caves. Survive the waves. Bring me the tokens you earn, and we shall see if the fire still answers.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "ember_caves", text: "Enter the Emberkin Ember Caves", hint: "The portal in south-east Brindle" },
      { kind: "collect", targetId: "ember_tokens", count: 50, text: "Earn 50 ember tokens in the trial-waves", hint: "Cave creatures drop tokens as they fall" },
      { kind: "skill", targetId: "firemaking", count: 15, text: "Reach level 15 Firemaking", hint: "Light logs with a tinderbox; Duskfire respects practice" },
      { kind: "talk", targetId: "emberkin_master", text: "Present your tokens to the Emberkin Champion", hint: "Inside the Ember Caves" },
    ],
    completeText: [
      "Emberkin Champion: \"Fifty tokens, and the fire answered you every time. Do you understand what that means? Duskfire is not dying. It is being called — the way the shards are called. Something is gathering all the realm's strength into one place.\"",
      "Emberkin Champion: \"One place, one crown, one head. You know whose shape that is. Bram has news from the tide-line. Go, and remember: we will stand with whoever is strong enough to finish this. Even if that is you wearing the crown. Especially then.\"",
    ],
    choice: {
      prompt: "The Champion offers to forge your tokens into a weapon, or bank them toward the Ember Cape.",
      options: [
        {
          id: "forge_weapon",
          label: "Forge strength now — the dark won't wait",
          resultText: "The Champion laughs like a landslide. \"Duskfire's answer.\" The forge-smoke smells of dragon-bone and decision.",
          factionId: "emberkin",
          factionDelta: 10,
        },
        {
          id: "bank_tokens",
          label: "Bank them toward the Ember Cape — endurance first",
          resultText: "The Champion inclines their head. \"Patience in a smith is rare. Patience in a hero is rarer. The cape will know your name.\"",
          factionId: "adventurers_guild",
          factionDelta: 10,
        },
      ],
    },
    rewards: {
      coins: 2500,
      xp: [{ skill: "firemaking", amount: 3000 }, { skill: "strength", amount: 2000 }],
      items: [{ itemId: "ember_tokens", count: 25 }],
      questPoints: 2,
      faction: [{ factionId: "emberkin", delta: 15 }],
      title: "Ember-Tested",
      codexId: "codex_emberkin",
    },
  },

  // -------------------------------------------------------------------------
  // Main arc: Act III — The Hollow Crown
  // -------------------------------------------------------------------------
  {
    id: "story_09_what_tide_buried",
    title: "What the Tide Buried",
    act: 3,
    main: true,
    giverNpcId: "brindle_captain_bram",
    prereqQuestId: "story_08_fire_that_answers",
    summary:
      "The tide has fallen farther than any chart records, baring the Sunken Crypts where the six Crypt Wardens lie. Bram wants you to see what the sea has been hiding — and what is walking out of it.",
    intro: [
      "Captain Bram: \"Thirty years I've sailed this coast and the tide has never fallen this far. The sea is pulling back from something, the way a hand pulls back from a hot pan.\"",
      "Captain Bram: \"The Sunken Crypts are bare to the sky — tombs of the six Wardens who broke the Hollow King's host. Their armour was buried with them. Lately, harbour boys swear the armour walks the mud at night, empty. Go and look. Then tell me the sea is wrong.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "sunken_crypts", text: "Enter the Sunken Crypts", hint: "The mound portal in south-west Brindle" },
      { kind: "kill", targetId: "skeleton", count: 5, text: "Put down 5 risen skeletons", hint: "The Wardens' old guard, in the crypts and churchyard" },
      { kind: "collect", targetId: "big_bones", count: 5, text: "Gather 5 sets of big bones", hint: "Proof for Bram — and rest for the dead" },
      { kind: "talk", targetId: "brindle_captain_bram", text: "Report to Captain Bram", hint: "The eastern harbour" },
    ],
    completeText: [
      "Captain Bram: \"Empty armour and walking bones. The Wardens held the line three hundred years ago, and now even their rest is being conscripted.\"",
      "Captain Bram: \"Joshua's bells are ringing again, louder. Malakor's vault is the heart of it — the first shard, the one under our own churchyard. It's time somebody went down and finished what Sella started.\"",
    ],
    rewards: {
      coins: 4000,
      xp: [{ skill: "prayer", amount: 4000 }, { skill: "attack", amount: 3000 }],
      items: [{ itemId: "prayer_potion_4", count: 2 }],
      questPoints: 2,
      faction: [{ factionId: "ashen_blade", delta: 10 }],
      codexId: "codex_crypt_wardens",
    },
  },
  {
    id: "story_10_wardens_warning",
    title: "The Warden's Warning",
    act: 3,
    main: true,
    giverNpcId: "brindle_priest",
    prereqQuestId: "story_09_what_tide_buried",
    summary:
      "Malakor, the skeletal warlord beneath Brindle churchyard, holds the first shard where his heart was. Father Joshua asks you to face him and recover the golden skull once more — this time to end the vigil, not prolong it.",
    intro: [
      "Father Joshua: \"I have prayed over that crypt for forty years. I know every stone. Last night the stones prayed back, and the voice was Malakor's.\"",
      "Father Joshua: \"He was a good man, by the old accounts. He volunteered for the shard, so no living heart would have to carry it. The Dimming is using his oath like a handle. Go down, face him, and bring Sella's skull up one last time. We end the vigil properly, or it ends us.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "skeleton_crypt", text: "Descend into the Restless Graveyard Crypt", hint: "North-west graveyard" },
      { kind: "boss", targetId: "boss_malakor", count: 1, text: "Defeat Malakor, the Skeletal Warlord", hint: "He is aggressive and relentless; bring food" },
      { kind: "collect", targetId: "golden_skull", count: 1, text: "Recover the golden skull", hint: "Malakor drops it as he falls" },
      { kind: "talk", targetId: "brindle_ghost", text: "Speak with the Restless Spirit", hint: "Wear the Spirit-Tongue Amulet in the graveyard" },
      { kind: "talk", targetId: "brindle_priest", text: "Return to Father Joshua", hint: "The church, north of the plaza" },
    ],
    completeText: [
      "Father Joshua: \"Sella spoke to you, then. Three hundred years she kept that lantern, and her last words were for a stranger with a sword. 'Tell them the promise was never the lanterns,' she said. 'It was the tending.'\"",
      "Father Joshua: \"Two shards quieted, one dragon mourned, and the crown still calls. Kolvar waits at the Sanctum in the Emberwilds. If anyone alive knows how this ends, it is the man who never flinches.\"",
    ],
    rewards: {
      coins: 6000,
      xp: [{ skill: "prayer", amount: 8000 }],
      items: [{ itemId: "spirit_tongue_amulet", count: 1 }],
      questPoints: 2,
      faction: [{ factionId: "church_three_lanterns", delta: 15 }],
      title: "Vigil-Ender",
      codexId: "codex_malakor",
    },
  },
  {
    id: "story_11_gods_shattered",
    title: "Gods, Shattered",
    act: 3,
    main: true,
    giverNpcId: "emberwilds_sanctum_kolvar",
    prereqQuestId: "story_10_wardens_warning",
    summary:
      "Kolvar, keeper of the Sanctum in the Deep Emberwilds, will show you the Shattered Gods Dungeon where the Hollow King's host broke — and ask a squire of the Ninth Oath which of the Three Lanterns, three oaths of the nine, they truly serve.",
    intro: [
      "Kolvar: \"So. The one who quieted the goblin, the dragon, and the dead man. Sit. The Sanctum has waited three hundred years for someone worth explaining things to.\"",
      "Kolvar: \"Aldric the Unlit forged three lanterns into one crown, and the crown forged him into a vacancy. The shards call to each other because the crown wants a head. Every guardian you faced was a lock being picked.\"",
      "Kolvar: \"Walk the Shattered Gods' field, where Graalor and Zilvara still fight their last battle, and bring me runes of law and death — the two magics the crown was made from. You are sworn to the Ninth Oath, the one with no lantern and no flame to hide behind. So choose, with open eyes, which of the three lights you serve.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "deep_emberwilds", text: "Cross into the Deep Emberwilds", hint: "The boundary north of Brindle — dangerous country" },
      { kind: "visit", targetId: "shattered_gods_dungeon", text: "Walk the Shattered Gods Dungeon", hint: "The frozen portal in south-west Brindle" },
      { kind: "collect", targetId: "law_rune", count: 5, text: "Bring Kolvar 5 law runes", hint: "Bought, looted, or traded — Kolvar does not ask" },
      { kind: "collect", targetId: "death_rune", count: 10, text: "Bring Kolvar 10 death runes", hint: "Malakor's crypt is rich in them" },
      { kind: "talk", targetId: "emberwilds_sanctum_kolvar", text: "Return to Kolvar at the Sanctum", hint: "Deep Emberwilds" },
    ],
    completeText: [
      "Kolvar: \"Law and death. The crown's recipe. You hold the ending in your hands now, whether you relight it, scatter it, or wear it.\"",
      "Kolvar: \"One lantern still burns true — the last, on Cindervale, where Embermaw kept her watch. The crown will make its final call there. Brian, Joshua, Martin, the Champion, Vannor — they will all be watching what you choose. So will the dark. Go well.\"",
    ],
    choice: {
      prompt: "Kolvar asks which of the Three Lanterns — three of the Nine Oaths — you serve.",
      options: [
        {
          id: "serve_dawnlight",
          label: "Dawnlight — mercy, and the promise renewed",
          resultText: "Kolvar bows his head. \"Then may your mercy be stronger than Aldric's pride. You will need it to be.\"",
          factionId: "church_three_lanterns",
          factionDelta: 15,
        },
        {
          id: "serve_wildheart",
          label: "Wildheart — the living land, above all crowns",
          resultText: "Kolvar smiles like a crack in stone. \"Martin said you would. The fields are already listening.\"",
          factionId: "seedwardens",
          factionDelta: 15,
        },
        {
          id: "serve_duskfire",
          label: "Duskfire — strength to endure, and to rule if I must",
          resultText: "Kolvar's eyes catch the Sanctum flame. \"Honest. Aldric was honest too, at the start. Remember that, whatever you wear.\"",
          factionId: "emberkin",
          factionDelta: 15,
        },
      ],
    },
    rewards: {
      coins: 8000,
      xp: [{ skill: "magic", amount: 9000 }, { skill: "prayer", amount: 5000 }],
      items: [{ itemId: "chaos_rune", count: 20 }],
      questPoints: 2,
      faction: [{ factionId: "emberkin", delta: 10 }],
      codexId: "codex_hollow_king",
    },
  },
  {
    id: "story_12_last_lantern",
    title: "The Last Lantern",
    act: 3,
    main: true,
    giverNpcId: "brindle_weapon_shopkeeper",
    prereqQuestId: "story_11_gods_shattered",
    summary:
      "The crown makes its final call on Cindervale, where the last true lantern burns and Embermaw's successor guards the hoard. Face the dragon, gather the shards, and decide Eldmere's ending.",
    intro: [
      "Guildmaster Brian: \"This is the last charter I'll ever write with shaking hands, friend. The lanterns are down to one — Cindervale's — and every faction in Eldmere is watching that light.\"",
      "Guildmaster Brian: \"Bram will sail you. The dragon's kin holds the hoard now, and the shards are singing fit to crack stone. Whatever you choose up there — relight, scatter, or wear — the Guild stands behind the person who showed up. That's you. It's always been you.\"",
      "Guildmaster Brian: \"Come home after. The Cook's keeping a hearth lit and a table set, and for once in his life he hasn't complained about either.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "cindervale_isle", text: "Sail to Cindervale Isle", hint: "Bram's ship at the eastern harbour" },
      { kind: "boss", targetId: "boss_embermaw", count: 1, text: "Face the dragon of Cindervale", hint: "The strongest foe of the arc — bring your best gear and food" },
      { kind: "collect", targetId: "dragon_bones", count: 1, text: "Recover the dragon's bones", hint: "The last guardian's due" },
      { kind: "choice", targetId: "story_12_last_lantern", text: "Decide the fate of the Hollow Crown", hint: "Relight, scatter, or claim — Eldmere remembers" },
      { kind: "talk", targetId: "brindle_weapon_shopkeeper", text: "Return to Guildmaster Brian", hint: "The weaponry shop, south-east plaza" },
    ],
    completeText: [
      "Guildmaster Brian: \"It's done, then. Whatever shape Eldmere takes now, it takes it because somebody from nowhere decided it mattered. The charter's closed. The story isn't.\"",
      "Guildmaster Brian: \"The Cook's table is set, Joshua's bells are quiet, Martin's fields are green, and Vannor has already written your name in the ledger — in the front, where the living go. Welcome home. You came to us an oathbound squire of the Ninth Oath, with a borrowed sword; whatever else the songs call you, the charter calls you Knight of the Ninth Watch.\"",
    ],
    choice: {
      prompt: "The shards lie gathered before the last lantern. The crown is whole enough to remake, unmake, or wear. Eldmere waits.",
      options: [
        {
          id: "ending_relight",
          label: "Relight the Concord — return the shards to three lanterns",
          resultText: "Three flames rise — in Brindle church, in Martin's fields, and on Cindervale's shore, where a dragon's kin watches and, slowly, bows. Father Joshua calls it an improvement in the congregation. You are named Lanternbearer, and the promise is sworn again — all nine oaths, by all nine orders, this time.",
          factionId: "church_three_lanterns",
          factionDelta: 25,
        },
        {
          id: "ending_scatter",
          label: "Scatter the shards — grind the crown to grit and sow it",
          resultText: "Martin sows crown-grit in the sanctuary beds with his own hands. No lanterns, no crown: Eldmere will keep its own light or learn the dark honestly. The dead sleep, because nobody is calling them. You are named Ashgardener, and the wheat that spring hides a horse.",
          factionId: "seedwardens",
          factionDelta: 25,
        },
        {
          id: "ending_claim",
          label: "Claim the Hollow Crown — wear what Aldric could not",
          resultText: "The black glass settles, and the Dimming stops — because the dark now has a ruler it recognises. Brindle keeps its lanterns lit out of habit, and a little out of fear. Kolvar bows. Brian does not. You are named the Unlit Sovereign, and the question of what you are becoming begins.",
          factionId: "emberkin",
          factionDelta: 25,
        },
      ],
    },
    rewards: {
      coins: 25000,
      xp: [
        { skill: "attack", amount: 15000 },
        { skill: "defence", amount: 15000 },
        { skill: "prayer", amount: 10000 },
      ],
      items: [{ itemId: "ember_dragon_crest", count: 1 }],
      questPoints: 3,
      faction: [{ factionId: "adventurers_guild", delta: 25 }],
      title: "Lanternbearer",
      codexId: "codex_three_endings",
    },
  },

  // -------------------------------------------------------------------------
  // Side quests — Brindle life, faction flavour, skills, and late-game hunts
  // -------------------------------------------------------------------------
  {
    id: "side_cooks_second_helping",
    title: "Second Helpings",
    act: 1,
    main: false,
    giverNpcId: "brindle_cook",
    summary: "The Head Cook is feeding the night watch while the lanterns are dim, and needs chickens and beef cooked properly — by you, so you learn.",
    intro: [
      "Head Cook: \"The night watch stands in the dark so the town can sleep in it. Least we can do is feed them like heroes.\"",
      "Head Cook: \"Cook me chicken and beef — cooked, mind, not cremated. A watchman with a burnt supper is a watchman thinking about supper instead of the dark.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "cooked_chicken", count: 3, text: "Bring 3 cooked chickens", hint: "Hens south of town; cook on the kitchen range" },
      { kind: "collect", targetId: "cooked_beef", count: 3, text: "Bring 3 cooked beef", hint: "Cattle in the south-west pasture" },
      { kind: "talk", targetId: "brindle_cook", text: "Return to the Head Cook", hint: "The kitchen, north-west Brindle" },
    ],
    completeText: [
      "Head Cook: \"Golden. Crisp. Seasoned. You may yet survive my kitchen, which is more than I say for most dragons.\"",
    ],
    rewards: { coins: 300, xp: [{ skill: "cooking", amount: 600 }], questPoints: 1, faction: [{ factionId: "adventurers_guild", delta: 5 }] },
  },
  {
    id: "side_wrens_rooftops",
    title: "Wren's Rooftops",
    act: 1,
    main: false,
    giverNpcId: "npc_grace",
    summary: "Wren runs Brindle's messages across the rooftops and wants a second pair of feet she can trust. Earn rooftop tokens on the agility course.",
    intro: [
      "Wren: \"You walk like a hero, which is to say loudly and through the middle of everything. Brindle's real roads are up here, on the roofs, where the gulls and I keep the news moving.\"",
      "Wren: \"Run my course, earn your tokens, and I'll know your feet can be trusted. Featherstep gear for those who keep at it — light feet, long life.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "rooftop_token", count: 5, text: "Earn 5 rooftop tokens", hint: "Climb the rough wall by Wren to start the course" },
      { kind: "skill", targetId: "agility", count: 10, text: "Reach level 10 Agility", hint: "Laps of the Brindle rooftop course" },
      { kind: "talk", targetId: "npc_grace", text: "Return to Wren", hint: "West of the plaza" },
    ],
    completeText: [
      "Wren: \"Not bad. You only frightened two gulls and one very surprised chimney sweep. The roofs accept you. So do I.\"",
    ],
    rewards: { coins: 400, xp: [{ skill: "agility", amount: 900 }], items: [{ itemId: "featherstep_boots", count: 1 }], questPoints: 1 },
  },
  {
    id: "side_martins_compost",
    title: "Martin's Compost",
    act: 1,
    main: false,
    giverNpcId: "brindle_seed_master",
    summary: "Seed Master Martin needs hides for the tannery and compost for the beds before the ash season turns.",
    intro: [
      "Seed Master Martin: \"Everything returns to the soil, friend — hides to leather, scraps to compost, heroes to stories. My part of the cycle needs a hand today.\"",
      "Seed Master Martin: \"Cowhides for the tanner, compost for the beds. Unglamorous work. It is also, not coincidentally, the work that keeps Eldmere alive.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "cowhide", count: 5, text: "Gather 5 cowhides", hint: "Cattle in the south-west pasture" },
      { kind: "collect", targetId: "compost", count: 2, text: "Bring 2 compost", hint: "Martin sells compost; the bin by the patches helps too" },
      { kind: "talk", targetId: "brindle_seed_master", text: "Return to Seed Master Martin", hint: "West Brindle, by the patches" },
    ],
    completeText: [
      "Seed Master Martin: \"There we are. The cycle turns another notch. You have a farmer's patience in you — guard it. The dark hates patience.\"",
    ],
    rewards: { coins: 350, xp: [{ skill: "farming", amount: 700 }], items: [{ itemId: "leather", count: 3 }], questPoints: 1, faction: [{ factionId: "seedwardens", delta: 5 }] },
  },
  {
    id: "side_leprechaun_tools",
    title: "The Tool Leprechaun's List",
    act: 1,
    main: false,
    giverNpcId: "npc_leprechaun",
    summary: "The Tool Leprechaun keeps Brindle's farming tools and has misplaced half of them in the most predictable places.",
    intro: [
      "Tool Leprechaun: \"Rakes! Dibbers! Watering cans! I lend them, they wander, I weep. It is the ancient dance of my people.\"",
      "Tool Leprechaun: \"Bring me a rake, a seed dibber, and a watering can, and I shall bless your crops in the old way. The blessing is mostly encouragement, but it is very sincere.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "rake", count: 1, text: "Bring a rake", hint: "Farming supplies are sold around the patches" },
      { kind: "collect", targetId: "seed_dibber", count: 1, text: "Bring a seed dibber", hint: "Martin stocks farming tools" },
      { kind: "collect", targetId: "watering_can", count: 1, text: "Bring a watering can", hint: "Check the general store if Martin is out" },
      { kind: "talk", targetId: "npc_leprechaun", text: "Return to the Tool Leprechaun", hint: "By the farming patches, west Brindle" },
    ],
    completeText: [
      "Tool Leprechaun: \"Tools! Whole! Unbent! You are a marvel. May your weeds be few and your compost ever rich. That is the blessing. I told you it was sincere.\"",
    ],
    rewards: { coins: 250, xp: [{ skill: "farming", amount: 500 }], items: [{ itemId: "plant_cure", count: 2 }], questPoints: 1, faction: [{ factionId: "seedwardens", delta: 5 }] },
  },
  {
    id: "side_bankers_ledger",
    title: "The Banker's Ledger",
    act: 1,
    main: false,
    giverNpcId: "brindle_banker",
    summary: "Brindle's banker is auditing the vault against the Dimming and needs steel bars to reinforce the strongroom door.",
    intro: [
      "Banker: \"Coins I understand. Lanterns going out, bells under graveyards — those are not entries I can balance. But a strongroom door, that I can balance.\"",
      "Banker: \"Bring me steel bars for the reinforcement, and I shall sleep the sleep of the properly audited. The town's savings thank you in advance, at a very reasonable rate.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "iron_ore", count: 4, text: "Mine 4 iron ore", hint: "Iron rocks north of town" },
      { kind: "collect", targetId: "coal_ore", count: 2, text: "Gather 2 coal", hint: "Coal seams and trade both serve" },
      { kind: "collect", targetId: "steel_bar", count: 2, text: "Smelt 2 steel bars", hint: "Furnace by the weaponry shop" },
      { kind: "talk", targetId: "brindle_banker", text: "Return to the Banker", hint: "The bank, east of the plaza" },
    ],
    completeText: [
      "Banker: \"Steel, sound and true. The strongroom is reinforced, the ledger balances, and for one evening the Dimming is somebody else's department.\"",
    ],
    rewards: { coins: 600, xp: [{ skill: "mining", amount: 700 }, { skill: "smithing", amount: 700 }], questPoints: 1 },
  },
  {
    id: "side_shopkeepers_flax",
    title: "Flax and Bowstrings",
    act: 1,
    main: false,
    giverNpcId: "brindle_general_shopkeeper",
    summary: "The general store is out of bowstrings just as every farmer in Brindle wants a bow. Flax, spun and strung, is needed.",
    intro: [
      "Shopkeeper: \"Since the goblins came down the south road, every farmer wants a bow and every bow wants a string. I am a general store, not a miracle.\"",
      "Shopkeeper: \"Bring me flax and finished bowstrings, and I'll pay fair. The town that arms its farmers is a town the dark has to think twice about.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "flax", count: 10, text: "Gather 10 flax", hint: "Flax grows in the fields and trades in town" },
      { kind: "collect", targetId: "bow_string", count: 5, text: "Spin 5 bow strings", hint: "Crafting turns flax into strings" },
      { kind: "talk", targetId: "brindle_general_shopkeeper", text: "Return to the Shopkeeper", hint: "The general store, south of the plaza" },
    ],
    completeText: [
      "Shopkeeper: \"Strings on the shelf and farmers at the door. You've done Brindle a kindness, and kindness, unlike flax, keeps.\"",
    ],
    rewards: { coins: 450, xp: [{ skill: "crafting", amount: 800 }], items: [{ itemId: "bronze_arrow", count: 50 }], questPoints: 1 },
  },
  {
    id: "side_guards_patrol",
    title: "The Guard's Patrol",
    act: 1,
    main: false,
    giverNpcId: "brindle_town_guard",
    prereqQuestId: "story_03_jaw_in_the_hills",
    summary: "The town guard is stretched thin since Grimjaw. A patrol of the south road and a cull of goblin stragglers would let Brindle breathe.",
    intro: [
      "Town Guard: \"Grimjaw's beaten, but his stragglers still skulk the south road, testing the fences. The watch is three men and a dog with opinions.\"",
      "Town Guard: \"Walk the road for us. Put down the stragglers. Let the farmers see a hero on patrol and sleep a little deeper.\"",
    ],
    objectives: [
      { kind: "kill", targetId: "goblin", count: 8, text: "Cull 8 goblin stragglers", hint: "South road, below the cow pasture" },
      { kind: "collect", targetId: "bones", count: 4, text: "Gather 4 bones as proof", hint: "Goblins drop them often enough" },
      { kind: "talk", targetId: "brindle_town_guard", text: "Report to the Town Guard", hint: "The south gate" },
    ],
    completeText: [
      "Town Guard: \"Road's clear and the dog approves of you, which is the highest honour the watch can bestow. Brindle thanks you.\"",
    ],
    rewards: { coins: 700, xp: [{ skill: "defence", amount: 900 }], questPoints: 1, faction: [{ factionId: "adventurers_guild", delta: 5 }] },
  },
  {
    id: "side_villagers_feathers",
    title: "Feathers for the Festival",
    act: 1,
    main: false,
    giverNpcId: "brindle_villager_1",
    summary: "A Brindle villager is making lantern-festival decorations anyway — Dimming or no Dimming — and needs feathers for the garlands.",
    intro: [
      "Brindle Villager: \"The festival was cancelled, the lanterns are dim, and my neighbour says hope is cancelled too. I say we hang the garlands anyway.\"",
      "Brindle Villager: \"Feathers, friend — white ones from the hens, for the garlands. If the light comes back, we'll be ready. If it doesn't, we'll be beautiful in the dark.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "feathers", count: 15, text: "Gather 15 feathers", hint: "Hens south of town drop them" },
      { kind: "talk", targetId: "brindle_villager_1", text: "Return to the villager", hint: "Around the plaza fountain" },
    ],
    completeText: [
      "Brindle Villager: \"Look at that. Garlands up, neighbours smiling in spite of themselves. That's how a town outlasts a Dimming, I reckon. One stubborn decoration at a time.\"",
    ],
    rewards: { coins: 200, xp: [{ skill: "crafting", amount: 400 }], items: [{ itemId: "bread", count: 3 }], questPoints: 1 },
  },
  {
    id: "side_brams_provisions",
    title: "Bram's Provisions",
    act: 2,
    main: false,
    giverNpcId: "brindle_captain_bram",
    prereqQuestId: "story_04_salt_smoke_chart",
    summary: "Bram is provisioning the Lady Brindle for longer voyages and wants salmon, bread, and a crew that eats like it means it.",
    intro: [
      "Captain Bram: \"A ship is a town that floats, and like a town it runs on supper. My crew rows better on salmon than on speeches, and I've tested both.\"",
      "Captain Bram: \"Salmon and bread for the hold, hero. The sea provides, but only to those who fish it.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "salmon", count: 5, text: "Bring 5 cooked salmon", hint: "Fly-fish east of town; cook your catch" },
      { kind: "collect", targetId: "bread", count: 5, text: "Bring 5 bread", hint: "The Cook and the general store both bake" },
      { kind: "talk", targetId: "brindle_captain_bram", text: "Return to Captain Bram", hint: "The eastern harbour" },
    ],
    completeText: [
      "Captain Bram: \"Hold's full and the crew's singing already. You've a sailor's sense of priorities. The Lady thanks you — she creaks it, but I translate.\"",
    ],
    rewards: { coins: 900, xp: [{ skill: "fishing", amount: 1200 }], questPoints: 1 },
  },
  {
    id: "side_butlers_cottage",
    title: "A Cottage Fit for a Hero",
    act: 2,
    main: false,
    giverNpcId: "poh_estate_agent",
    summary: "The Estate Butler is preparing your Hero's Cottage and requires planks, nails, and cloth — a home being, in his words, the first fortification.",
    intro: [
      "Estate Butler: \"A hero without a home is merely a rumour with a sword. Your cottage awaits its finishing touches, and I await materials.\"",
      "Estate Butler: \"Planks, nails, and cloth, if you please. Construction is a noble skill; a well-built parlour has ended more arguments than a well-built wall.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "hero_cottage", text: "Visit your Hero's Cottage", hint: "The house portal west of the plaza" },
      { kind: "collect", targetId: "plank_wood", count: 4, text: "Bring 4 wooden planks", hint: "Sawn from logs; sold by builders" },
      { kind: "collect", targetId: "steel_nails", count: 10, text: "Bring 10 steel nails", hint: "Smithing supplies and general stores" },
      { kind: "collect", targetId: "bolt_of_cloth", count: 1, text: "Bring a bolt of cloth", hint: "For chairs fit to sit in" },
      { kind: "talk", targetId: "poh_estate_agent", text: "Return to the Estate Butler", hint: "Inside the Hero's Cottage" },
    ],
    completeText: [
      "Estate Butler: \"Planks true, nails straight, cloth uncreased. Your cottage stands ready, and so, if I may say so, do you. A home is a lantern you build yourself.\"",
    ],
    rewards: { coins: 1000, xp: [{ skill: "construction", amount: 1800 }], items: [{ itemId: "house_teleport_tab", count: 2 }], questPoints: 1 },
  },
  {
    id: "side_registrars_charter",
    title: "The Registrar's Charter",
    act: 2,
    main: false,
    giverNpcId: "brindle_guild_clerk",
    summary: "The Guild Registrar is opening the Guild Hall for the Dimming muster and needs oak planks and nails for the notice boards and benches.",
    intro: [
      "Guild Registrar: \"Charters, ranks, muster rolls — civilisation is mostly paperwork with better handwriting. The Guild Hall needs benches before the muster, and boards for the bounty notices.\"",
      "Guild Registrar: \"Oak planks and steel nails, hero. Sign here, and here, and — forgive me — here. The Guild thanks you in triplicate.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "guild_hall", text: "Visit the Guild Hall", hint: "Through the guild portal in Brindle" },
      { kind: "collect", targetId: "plank_oak", count: 3, text: "Bring 3 oak planks", hint: "Sawn from oak logs" },
      { kind: "collect", targetId: "steel_nails", count: 6, text: "Bring 6 steel nails", hint: "Smithing supplies" },
      { kind: "talk", targetId: "brindle_guild_clerk", text: "Return to the Guild Registrar", hint: "East of the plaza" },
    ],
    completeText: [
      "Guild Registrar: \"Benches built, boards hung, muster roll open. Your name is entered in the Guild's book in my best hand. That is not a small thing, whatever Brian says.\"",
    ],
    rewards: { coins: 1100, xp: [{ skill: "construction", amount: 1500 }], questPoints: 1, faction: [{ factionId: "adventurers_guild", delta: 10 }] },
  },
  {
    id: "side_ghosts_vigil",
    title: "The Spirit's Vigil",
    act: 2,
    main: false,
    giverNpcId: "brindle_ghost",
    prereqQuestId: "story_02_bells_beneath",
    summary: "The Restless Spirit keeps her vigil in the graveyard and asks for bones to be laid to rest in her name — the small kindnesses that hold the dark back.",
    intro: [
      "Restless Spirit: \"You hear me. So few do, now. Three hundred years I kept the lantern, and the town walks past my grave like a rumour.\"",
      "Restless Spirit: \"The crypt dead are scattered and unquiet. Gather their bones and lay them down gently. It is small work. Small work is what the Concord was, before it was a story.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "bones", count: 10, text: "Gather 10 bones", hint: "The fallen of the crypt, pasture, and road" },
      { kind: "skill", targetId: "prayer", count: 15, text: "Reach level 15 Prayer", hint: "Bury bones and pray at the church altar" },
      { kind: "talk", targetId: "brindle_ghost", text: "Return to the Restless Spirit", hint: "The graveyard, north-west Brindle" },
    ],
    completeText: [
      "Restless Spirit: \"Quieter. The ground feels... tended. Thank you, lantern-keeper. When the last light asks its question, remember the small work. It is the whole answer, wearing plain clothes.\"",
    ],
    rewards: { coins: 500, xp: [{ skill: "prayer", amount: 2000 }], questPoints: 1, faction: [{ factionId: "church_three_lanterns", delta: 10 }] },
  },
  {
    id: "side_kolvars_runes",
    title: "Kolvar's Tithe",
    act: 3,
    main: false,
    giverNpcId: "emberwilds_sanctum_kolvar",
    prereqQuestId: "story_08_fire_that_answers",
    summary: "Kolvar maintains the Sanctum wards with runes of air, fire, and chaos, and accepts a tithe from those the Emberwilds have let live.",
    intro: [
      "Kolvar: \"The Emberwilds let you walk out. That is a debt, though the wilds are too polite to collect. I am not.\"",
      "Kolvar: \"Air for the ward-breath, fire for the ward-flame, chaos for the ward that must never be predictable. Bring them, and the Sanctum stands another season.\"",
    ],
    objectives: [
      { kind: "collect", targetId: "air_rune", count: 20, text: "Bring 20 air runes", hint: "Goblins drop them; shops sell them" },
      { kind: "collect", targetId: "fire_rune", count: 20, text: "Bring 20 fire runes", hint: "Magic shops and monster hoards" },
      { kind: "collect", targetId: "chaos_rune", count: 10, text: "Bring 10 chaos runes", hint: "Rarer — the deep places hoard them" },
      { kind: "talk", targetId: "emberwilds_sanctum_kolvar", text: "Return to Kolvar", hint: "The Sanctum, Deep Emberwilds" },
    ],
    completeText: [
      "Kolvar: \"The wards breathe again. You pay your debts without being chased, which in the Emberwilds makes you nearly a native. Nearly.\"",
    ],
    rewards: { coins: 2000, xp: [{ skill: "magic", amount: 3500 }], items: [{ itemId: "law_rune", count: 5 }], questPoints: 1, faction: [{ factionId: "emberkin", delta: 10 }] },
  },
  {
    id: "side_vannors_dark_beast",
    title: "The Beast in the Ledger",
    act: 3,
    main: false,
    giverNpcId: "npc_slayer_master",
    prereqQuestId: "story_07_slayers_ledger",
    summary: "A dark beast has taken the deepest part of the Slayer Crypt, and Vannor's ledger has a page with its name on it. Only a seasoned hunter should turn that page.",
    intro: [
      "Slayer Master Vannor: \"There's a page in my ledger I keep meaning to close. Dark beast, deepest crypt, appetite like a siege engine. It has eaten two of my hunters' courage and one of their boots.\"",
      "Slayer Master Vannor: \"You're seasoned now. Go down and close the page. Bring me its big bones as the full stop.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "slayer_crypt", text: "Enter the Slayer Crypt", hint: "The cave portal in south-west Brindle" },
      { kind: "kill", targetId: "dark_beast", count: 1, text: "Slay the dark beast", hint: "A fearsome predator — high Slayer and strong gear advised" },
      { kind: "collect", targetId: "big_bones", count: 1, text: "Recover its big bones", hint: "It drops them as it falls" },
      { kind: "talk", targetId: "npc_slayer_master", text: "Return to Slayer Master Vannor", hint: "East of the plaza" },
    ],
    completeText: [
      "Slayer Master Vannor: \"Page closed. I'll write your name under it, hunter — in ink, not pencil. The Ashen Blade doesn't do that for many.\"",
    ],
    rewards: { coins: 6000, xp: [{ skill: "slayer", amount: 8000 }], items: [{ itemId: "slayer_ring", count: 1 }], questPoints: 2, faction: [{ factionId: "ashen_blade", delta: 20 }], title: "Beast-Bane" },
  },
  {
    id: "side_theatre_of_thorns",
    title: "A Night at the Theatre",
    act: 3,
    main: false,
    giverNpcId: "npc_grace",
    prereqQuestId: "story_11_gods_shattered",
    summary: "Wren has heard the Theatre of Thorns performs nightly for an empty throne, and Verza Thorne's court is gathering the Dimming's strength. A late-game expedition for the bravest.",
    intro: [
      "Wren: \"Roof-runners hear everything, and lately the roofs hear music — from the Theatre of Thorns, where nobody living performs. Verza Thorne holds court there for an empty throne.\"",
      "Wren: \"That's the Hollow King's court, rehearsing his return. I'm fast, not suicidal. You, though — you're the story now. Go and close the show.\"",
    ],
    objectives: [
      { kind: "visit", targetId: "theatre_of_thorns", text: "Enter the Theatre of Thorns", hint: "The thorns portal in south-east Brindle" },
      { kind: "boss", targetId: "boss_verza", count: 1, text: "Defeat Verza Thorne", hint: "An endgame foe — bring your finest gear, food, and nerve" },
      { kind: "talk", targetId: "npc_grace", text: "Return to Wren", hint: "West of the plaza" },
    ],
    completeText: [
      "Wren: \"The music's stopped. The roofs are quiet, the gulls are back, and Brindle sleeps without dreaming of thorns. Whatever you are now, hero, the town is glad you're ours.\"",
    ],
    rewards: { coins: 20000, xp: [{ skill: "agility", amount: 6000 }, { skill: "attack", amount: 10000 }], questPoints: 2, faction: [{ factionId: "ashen_blade", delta: 15 }], title: "Thorn-Breaker", codexId: "codex_theatre_thorns" },
  },
];

// ---------------------------------------------------------------------------
// Codex — lore entries unlocked through play
// ---------------------------------------------------------------------------

export const CODEX_ENTRIES: { id: string; title: string; category: string; body: string }[] = [
  {
    id: "codex_brindle",
    title: "Brindle, the Harbour Town",
    category: "Places",
    body: "Brindle is not Eldmere's capital — Eldmere, wisely, has none — but it is the Concord's heartland: the fountain where the promise was sworn, the church that keeps the lanterns, the guild that charters heroes, and the harbour that feeds them all. Fish, seeds, and other people's adventures made it prosperous. The Dimming made it important.",
  },
  {
    id: "codex_concord",
    title: "The Concord of the Nine Oaths",
    category: "History",
    body: "Three hundred years ago, in a winter called the Long Dusk, Eldmere's three quarrelling lordships swore at Brindle's fountain that none would rule alone — and the promise they swore was the Nine Oaths, each kept by a sworn order. Three oaths were given lanterns in every town: Dawnlight for mercy, Wildheart for the living land, Duskfire for endurance — the Concord of the Three Lanterns. The other six carry no flame: the Oath of the Open Ledger (honest work, honestly recorded), the Oath of the Ashen Blade (vigilance against what breeds in the dark), the Oath of the Hearth (feed the stranger, keep the home fire), the Oath of the Tide (safe passage and debts honoured), the Oath of Swift Tidings (messages carried true and fast), and the Ninth Oath (stand where the other eight cannot; tend the light no order claims). After Aldric the Unlit, the nine orders swore to no crown, and their squires still earn the knighthood by deeds. You are a squire of the Ninth Oath — the order thinned to a charter in the Guild's ledger and a training berth on Starter Isle.",
  },
  {
    id: "codex_the_dimming",
    title: "The Dimming",
    category: "History",
    body: "The lanterns are going out in still air, prayers come back answered by the wrong voice, and everything that ever guarded a shard of the Hollow Crown is waking up angry. The Church calls it a failing of faith, the Seedwardens a blight, the Ashen Blade a breeding season. They are all describing the same sickness with different fevers.",
  },
  {
    id: "codex_hollow_king",
    title: "Aldric the Unlit, the Hollow King",
    category: "History",
    body: "King Aldric decided three lanterns were three weaknesses, and had them forged into a single crown of black glass. The forging failed. What walked out of the hall wore the crown and nothing else; the man did not. The Concord buried the crown's shards where the light was strongest — a goblin den, a warlord's crypt, a dragon's hoard — and swore Eldmere would never again be ruled by one head.",
  },
  {
    id: "codex_three_lanterns",
    title: "Dawnlight, Wildheart, Duskfire",
    category: "Faith",
    body: "The Three are not gods, exactly, whatever the capes in the Emberwilds Sanctum suggest. They are the first three of the Nine Oaths, virtues given flames: Dawnlight, mercy that renews; Wildheart, the living land that outlasts; Duskfire, strength that endures the dark rather than merely fearing it. The other six oaths — Open Ledger, Ashen Blade, Hearth, Tide, Swift Tidings, and the Ninth — have orders but no lanterns, which the Church calls humility and Kolvar calls an oversight. Eldmere's factions each keep one oath and argue, endlessly, about the other eight.",
  },
  {
    id: "codex_grimjaw",
    title: "Grimjaw, the Goblin Warlord",
    category: "People",
    body: "Grimjaw found a shard of black glass in his grandfather's hoard and did not sleep properly again. His raids on Brindle's south road were less a war than a scream for help in the only language a warlord knows. The Dimming uses its guardians; it does not ask their permission.",
  },
  {
    id: "codex_malakor",
    title: "Malakor, the Skeletal Warlord",
    category: "People",
    body: "A Concord warlord who volunteered to be buried with a crown-shard for a heart, so no living chest would have to carry it. For three hundred years his vigil held. The Dimming turned his oath into a handle, and his guard walked the churchyard at midnight. Even the noblest lock can be picked by the right key.",
  },
  {
    id: "codex_embermaw",
    title: "Embermaw, Terror of Cindervale",
    category: "People",
    body: "The oldest living thing in Eldmere was given a shard to guard, on the reasoning that dragons do not die and do not forget. The Concord forgot that dragons also do not forgive being woken. Embermaw kept the trust for three hundred years; the Dimming took her in a season. She was not the thief in this story.",
  },
  {
    id: "codex_cindervale",
    title: "Cindervale Isle",
    category: "Places",
    body: "A volcanic isle across the water from Brindle, reached by Captain Bram's ship, the Lady Brindle. Its crypt held Embermaw's hoard and the last lantern to burn true. Bram is the only sailor alive who spoke with the dragon and came home with the same number of limbs, and he owes her a debt he will not explain.",
  },
  {
    id: "codex_emberkin",
    title: "The Emberkin",
    category: "Factions",
    body: "The order of the Third Oath. Volcano-dwellers who tend Duskfire's flame and test heroes in the Ember Caves, wave upon wave, for ember tokens and the Ember Cape. They respect strength honestly earned, keep their own counsel, and alone in Eldmere will say the Hollow King's name without flinching. Their Champion has implied, more than once, that a crown properly forged might be a weapon rather than a curse.",
  },
  {
    id: "codex_seedwardens",
    title: "The Seedwardens",
    category: "Factions",
    body: "The order of the Second Oath, Wildheart. Farmers, herbalists, and keepers of the seed-vault under Seed Master Martin. Wildheart's people speak of the Dimming the way farmers speak of blight: a thing to be understood, contained, and outlived. Their sanctuary in the Farming Guild is Eldmere's insurance against every ending — whatever the dark does, Brindle eats next winter.",
  },
  {
    id: "codex_ashen_blade",
    title: "The Order of the Ashen Blade",
    category: "Factions",
    body: "The order of the Fifth Oath. Monster hunters under Slayer Master Vannor, keepers of the ledger of what breeds in the dark. The Order holds that the Dimming is a symptom, not a cause — and that somebody must keep killing the symptoms while everyone else argues philosophy. Names enter the ledger in pencil. The living earn ink.",
  },
  {
    id: "codex_crypt_wardens",
    title: "The Six Crypt Wardens",
    category: "History",
    body: "Concord champions who broke the Hollow King's host and were buried in the Sunken Crypts with their armour, beneath the tide. When the sea pulled back farther than any chart records, harbour boys swore the armour walked the mud at night, empty. Even their rest was conscripted by the Dimming.",
  },
  {
    id: "codex_theatre_thorns",
    title: "The Theatre of Thorns",
    category: "Places",
    body: "A drowned theatre where Verza Thorne's sanguine court performs nightly for an audience of one empty throne. Wren's roof-runners heard the music first. It is the Hollow King's court, rehearsing his return — and like all rehearsals, it assumes the performance is inevitable. It is not.",
  },
  {
    id: "codex_chambers_deep",
    title: "The Chambers of the Deep",
    category: "Places",
    body: "Drowned vaults below the sea, guarded by Ferron the Obsidian Smith, the Mossasaur, and the Great Ulm — the Concord's last, worst idea for a lock. What the vaults hold, the old accounts do not say. That the lock has three guardians and no door anyone admits to suggests the Concord was not being subtle.",
  },
  {
    id: "codex_three_endings",
    title: "The Three Endings",
    category: "History",
    body: "When the shards were gathered before the last lantern, Eldmere's future took one of three shapes: the Concord relit and all nine oaths sworn again by all nine orders; the crown ground to grit and sown in the Seedwardens' fields; or the Hollow Crown claimed by the hero who showed up. All three are victories. None is free. The promise, as Sella said, was never the lanterns. It was the tending.",
  },
];

// ---------------------------------------------------------------------------
// Bounties — repeatable hunts posted by the Guild and the Ashen Blade
// ---------------------------------------------------------------------------

export const BOUNTIES: { id: string; title: string; targetId: string; count: number; rewardCoins: number; description: string }[] = [
  { id: "bounty_goblin_scum", title: "South Road Scum", targetId: "goblin", count: 10, rewardCoins: 500, description: "Goblin stragglers still test the south road fences. The watch pays per confirmed cull." },
  { id: "bounty_restless_bones", title: "Rest for the Restless", targetId: "skeleton", count: 8, rewardCoins: 1200, description: "The churchyard crypt stirs at midnight. Father Joshua funds the quieting, the Guild handles the paperwork." },
  { id: "bounty_grimjaw_again", title: "The Jaw, Again", targetId: "boss_grimjaw", count: 1, rewardCoins: 4000, description: "Grimjaw's den needs reminding who keeps the road. Defeat the warlord and report to Brian." },
  { id: "bounty_malakor_vigil", title: "The Vigil Renewed", targetId: "boss_malakor", count: 1, rewardCoins: 5000, description: "Malakor's guard walks again. The Church pays for another season of quiet beneath the graveyard." },
  { id: "bounty_bloodfiend_cull", title: "Ledger Work: Bloodfiends", targetId: "bloodfiend", count: 6, rewardCoins: 6000, description: "Vannor's ledger shows bloodfiends breeding triple-rate in the Slayer Crypt. Thin them." },
  { id: "bounty_dark_beast", title: "Ledger Work: The Dark Beast", targetId: "dark_beast", count: 1, rewardCoins: 12000, description: "A dark beast holds the deepest crypt. Seasoned hunters only; the Ashen Blade pays in full and in ink." },
  { id: "bounty_embermaw_toll", title: "The Dragon's Toll, Collected", targetId: "boss_embermaw", count: 1, rewardCoins: 20000, description: "Cindervale's dragon threatens the sea-lanes. Bram posts the bounty with a heavy heart and a full purse." },
  { id: "bounty_chaos_wisp", title: "The Wisp in the Wilds", targetId: "boss_chaos_wisp", count: 1, rewardCoins: 15000, description: "A chaos wisp haunts the Deep Emberwilds, and Kolvar wants it unmade before it learns the way to Brindle." },
];

// ---------------------------------------------------------------------------
// Guild ranks — earned with quest points
// ---------------------------------------------------------------------------

export const GUILD_RANKS: { rank: string; questPoints: number; title: string }[] = [
  { rank: "Novice", questPoints: 0, title: "Squire of the Ninth Oath" },
  { rank: "Apprentice", questPoints: 3, title: "Guild Apprentice" },
  { rank: "Journeyman", questPoints: 7, title: "Journeyman Adventurer" },
  { rank: "Adept", questPoints: 12, title: "Adept of the Nine Oaths" },
  { rank: "Knight", questPoints: 18, title: "Knight of the Ninth Watch" },
  { rank: "Champion", questPoints: 25, title: "Champion of the Concord" },
  { rank: "Master", questPoints: 33, title: "Master of the Nine Oaths" },
  { rank: "Grandmaster", questPoints: 42, title: "Grandmaster of Eldmere" },
];

// ---------------------------------------------------------------------------
// NPC dialogue — keyed by existing entityType (data/zones.ts)
// ---------------------------------------------------------------------------

export const NPC_DIALOGUE: Record<string, { greeting: string[]; topics: { label: string; lines: string[] }[] }> = {
  npc_cook: {
    greeting: [
      "Head Cook: \"Mind the range, mind the knives, and mind you don't track crypt-dust into my kitchen. What do you need — food, or the other kind of help?\"",
    ],
    topics: [
      {
        label: "About the Lantern Festival",
        lines: [
          "Head Cook: \"Three hundred years of festivals, and mine is the one the lanterns chose to die at. The banquet fed the night watch instead. Waste not, want not — but I'll not pretend it didn't sting.\"",
          "Head Cook: \"When the light comes back — and it will, I'll not hear otherwise — I'm cooking the feast of the age. You're invited. Bring an appetite and leave the sword at the door.\"",
        ],
      },
      {
        label: "About Brindle",
        lines: [
          "Head Cook: \"Brindle runs on fish, seeds, and gossip, in that order. I hear everything worth hearing, usually while pretending not to. A kitchen is a listening post with better smells.\"",
        ],
      },
      {
        label: "Cooking advice",
        lines: [
          "Head Cook: \"Cook what you catch, eat before you delve, and never trust a hero who says he's not hungry. Hunger makes poor decisions, and poor decisions make ghosts. I've fed enough of both.\"",
        ],
      },
    ],
  },
  npc_priest: {
    greeting: [
      "Father Joshua: \"Ah, welcome. Mind the graves on your way in — they mind you, in their fashion. How may the Church serve you today?\"",
    ],
    topics: [
      {
        label: "About the Three Lanterns",
        lines: [
          "Father Joshua: \"Dawnlight for mercy, Wildheart for the living land, Duskfire for endurance. Three flames — the first three of the Nine Oaths, and the only three with lanterns. The other six, Open Ledger, Ashen Blade, Hearth, Tide, Swift Tidings, and your own Ninth, carry no flame at all. One promise, all the same: that no one in Eldmere tends the light alone.\"",
          "Father Joshua: \"The Dimming frightens me less than what it reveals — how many of us had stopped tending, and only noticed when the dark did.\"",
        ],
      },
      {
        label: "About the Restless Spirit",
        lines: [
          "Father Joshua: \"Sella kept the lantern here three hundred years ago, and died the night it first went out. I bring her flowers. She pretends not to notice. It is our arrangement.\"",
        ],
      },
      {
        label: "About the Hollow King",
        lines: [
          "Father Joshua: \"Aldric the Unlit. We speak his name in this church, because fear grows in silence like mould. He wanted all the light in one crown. The crown wanted a head. Neither got what they prayed for.\"",
        ],
      },
    ],
  },
  npc_ghost: {
    greeting: [
      "Restless Spirit: \"You hear me. Stay a moment, then. The graveyard is poor company, and I have had three hundred years of it.\"",
    ],
    topics: [
      {
        label: "Who were you?",
        lines: [
          "Restless Spirit: \"Sella. Lantern-keeper of Brindle, in the year the Long Dusk ended. I died keeping a flame lit, which the poets would call noble and I call draughty.\"",
          "Restless Spirit: \"Joshua brings flowers. Three hundred years dead and a priest still courts my memory. There are worse eternities.\"",
        ],
      },
      {
        label: "About the Dimming",
        lines: [
          "Restless Spirit: \"It is a calling, not a dying. The shards sing to each other, and everything that guarded them wakes up holding a weapon it does not remember drawing.\"",
          "Restless Spirit: \"Remember the small work, lantern-keeper. Bones laid down gently. Hearths relit. It is the whole answer, wearing plain clothes.\"",
        ],
      },
    ],
  },
  npc_shopkeeper_weapons: {
    greeting: [
      "Guildmaster Brian: \"Weapons, charters, and honest advice — in ascending order of price. What can the Guild do for you?\"",
    ],
    topics: [
      {
        label: "About the Guild",
        lines: [
          "Guildmaster Brian: \"The Adventurers' Guild turned monster-hunting into a trade: ranks, charters, a registrar with terrifying handwriting. A hero is just a neighbour who showed up, and we keep the paperwork to prove it.\"",
        ],
      },
      {
        label: "About Embermaw",
        lines: [
          "Guildmaster Brian: \"I wrote 'Embermaw's Fall' on the charter because 'please reason with an ancient dragon who may be possessed by a crown-shard' wouldn't fit. She kept the Concord's trust for three hundred years. Whatever you do out there, remember who the thief is.\"",
        ],
      },
      {
        label: "About the Dimming",
        lines: [
          "Guildmaster Brian: \"Cold hearths, bells underground, goblins on the road. One sickness, many fevers. The Guild's whole way of life depends on a world that may be ending — so we work harder. It's the only spell I know.\"",
        ],
      },
    ],
  },
  npc_captain_bram: {
    greeting: [
      "Captain Bram: \"Mind the ropes, hero. The Lady Brindle is particular about her decks, and so am I. Sailing, or talking?\"",
    ],
    topics: [
      {
        label: "About Cindervale",
        lines: [
          "Captain Bram: \"Volcanic isle, dragon's hoard, last lantern burning true. I've sailed there more than any living captain, which is a smaller club than you'd think, and getting smaller.\"",
        ],
      },
      {
        label: "About Embermaw",
        lines: [
          "Captain Bram: \"She let me live once, when the shard's whispering had her half-mad and my ship was the nearest thing to burn. I owe her. Debts to dragons are the kind you pay or your grandchildren do.\"",
        ],
      },
      {
        label: "Sailing advice",
        lines: [
          "Captain Bram: \"Feed the crew, respect the tide, and never name a storm after anyone you like. The sea provides — but only to those who fish it, feed it, and fear it in the right proportions.\"",
        ],
      },
    ],
  },
  npc_slayer_master: {
    greeting: [
      "Slayer Master Vannor: \"Hunter. Boots off my ledger, eyes on the board. Tasks, bounties, or the truth about what's breeding under this town?\"",
    ],
    topics: [
      {
        label: "About the Ashen Blade",
        lines: [
          "Slayer Master Vannor: \"We keep the ledger of what hunts in the dark. Names go in pencil; the living earn ink. While the realm argues philosophy, somebody has to keep killing the symptoms. That's us.\"",
        ],
      },
      {
        label: "About the Slayer Crypt",
        lines: [
          "Slayer Master Vannor: \"Bloodfiends breeding triple-rate, a dark beast in the deep, and the whole place warm as a wound. Something below Brindle is fattening an army it hasn't called yet.\"",
        ],
      },
      {
        label: "Hunting advice",
        lines: [
          "Slayer Master Vannor: \"Bring food, bring prayer, and bring honesty about when to run. My ledger has a page for heroes who confused courage with arithmetic. It's a long page.\"",
        ],
      },
    ],
  },
  npc_grace: {
    greeting: [
      "Wren: \"Up here, hero — no, don't climb the drainpipe, that one's decorative. News, tokens, or a race?\"",
    ],
    topics: [
      {
        label: "About the rooftops",
        lines: [
          "Wren: \"Brindle's real roads are the roofs. Messages, medicine, warnings — if it crosses town faster than me, it isn't news, it's a fire. The gulls charge rent in crusts. I pay it.\"",
        ],
      },
      {
        label: "About Featherstep gear",
        lines: [
          "Wren: \"Light feet, long life. Earn rooftop tokens, trade them for the Featherstep set, and you'll run like the wind owes you money.\"",
        ],
      },
      {
        label: "Rumours",
        lines: [
          "Wren: \"Latest from the roofs: the theatre in the thorns performs at night for nobody, the tide's fallen past the charts, and the Cook is planning a feast 'for when'. Hope, with a menu. I like it.\"",
        ],
      },
    ],
  },
  npc_seed_master: {
    greeting: [
      "Seed Master Martin: \"Mind the beds, friend, and welcome. Seeds, compost, or counsel? The soil provides all three, at its own pace.\"",
    ],
    topics: [
      {
        label: "About the Seedwardens",
        lines: [
          "Seed Master Martin: \"We keep the seed-vault and the seasons. Wildheart's people. Eldmere is not its lanterns or its crown — it's soil, rain, and the patience to wait for both.\"",
        ],
      },
      {
        label: "About the Dimming",
        lines: [
          "Seed Master Martin: \"A blight, friend. Understood, contained, outlived — that's the order of operations. Ash on the fields is potash if handled right. Most of life is handling things right.\"",
        ],
      },
      {
        label: "Farming advice",
        lines: [
          "Seed Master Martin: \"Compost generously, cure disease early, and never plant in anger. A hero who can grow food is harder to starve out than one who can't.\"",
        ],
      },
    ],
  },
  npc_banker: {
    greeting: [
      "Banker: \"Welcome to the bank of Brindle. Deposits, withdrawals, and — lately — reassurance, all at very reasonable rates.\"",
    ],
    topics: [
      {
        label: "About the vault",
        lines: [
          "Banker: \"Reinforced steel, audited ledgers, and a door that could argue with a dragon. The town's savings sleep soundly, whatever the lanterns are doing.\"",
        ],
      },
      {
        label: "About the Dimming",
        lines: [
          "Banker: \"Coins I understand. Bells under graveyards are not entries I can balance. But I have noticed the town deposits more when it's frightened, and withdraws more when it's hopeful. Fear is liquid. Hope is an investment.\"",
        ],
      },
    ],
  },
  npc_shopkeeper_general: {
    greeting: [
      "Shopkeeper: \"General goods for a specific town. If I haven't got it, you probably shouldn't be carrying it into a crypt anyway.\"",
    ],
    topics: [
      {
        label: "About Brindle",
        lines: [
          "Shopkeeper: \"Since the goblins came down the road, every farmer wants a bow and every bow wants a string. A town that arms its farmers is a town the dark thinks twice about.\"",
        ],
      },
      {
        label: "Trade advice",
        lines: [
          "Shopkeeper: \"Buy rope before you need it, sell loot before it weighs you down, and never haggle with a man holding your supper. That's the whole of commerce.\"",
        ],
      },
    ],
  },
  npc_town_guard: {
    greeting: [
      "Town Guard: \"Halt — oh, it's you. Carry on, hero. The watch is three men and a dog with opinions, and the dog approves of you.\"",
    ],
    topics: [
      {
        label: "About the south road",
        lines: [
          "Town Guard: \"Quieter since Grimjaw. Stragglers test the fences now and then, but the farmers sleep deeper with a patrol on the road. So do I, and I'm not ashamed of it.\"",
        ],
      },
      {
        label: "About the Dimming",
        lines: [
          "Town Guard: \"Standing watch in the dark is the job. Standing watch when the dark stands back — that's new. We keep the lanterns lit at the gate anyway. Habit is a kind of courage.\"",
        ],
      },
    ],
  },
  npc_villager: {
    greeting: [
      "Brindle Villager: \"Oh! A hero, in our plaza. Mind the fountain — the pigeons have claimed it, and they do not negotiate.\"",
    ],
    topics: [
      {
        label: "About the festival",
        lines: [
          "Brindle Villager: \"Cancelled, garlands and all. But we're hanging the decorations anyway. If the light comes back, we'll be ready. If it doesn't, we'll be beautiful in the dark.\"",
        ],
      },
      {
        label: "Rumours",
        lines: [
          "Brindle Villager: \"They say the dragon's kin guards Cindervale now, the theatre in the thorns sings at night, and the Cook is planning a feast 'for when'. I choose to believe the feast.\"",
        ],
      },
    ],
  },
  npc_kolvar: {
    greeting: [
      "Kolvar: \"The Sanctum receives you. Mind the flame — Duskfire is honest, which is more than most fires, or most people, manage.\"",
    ],
    topics: [
      {
        label: "About the Hollow King",
        lines: [
          "Kolvar: \"Aldric the Unlit. I say his name because the Emberkin do not flinch, and because a crown that wants a head should be discussed by people who still have theirs.\"",
          "Kolvar: \"He was honest at the start. Remember that, whatever anyone wears. Especially you.\"",
        ],
      },
      {
        label: "About the deity capes",
        lines: [
          "Kolvar: \"Dawnlight, Wildheart, Duskfire — mercy, land, endurance, woven for those who have proven which flame they serve. Choose as if the realm is watching. Lately, it is.\"",
        ],
      },
      {
        label: "About the Emberwilds",
        lines: [
          "Kolvar: \"Venomara, Ursalor, the Chaos Wisp — great beasts holding court where the light is thinnest. The wilds let the worthy walk out. The unworthy, they keep. Pay your debts here without being chased.\"",
        ],
      },
    ],
  },
  npc_emberkin_master: {
    greeting: [
      "Emberkin Champion: \"The caves are open, the waves are waiting, and the fire is honest. Endurance, tokens, or counsel?\"",
    ],
    topics: [
      {
        label: "About the Ember Caves",
        lines: [
          "Emberkin Champion: \"Wave upon wave, token upon token, until the Ember Cape knows your name. We do not trade in titles. We trade in endurance — the only currency the dark accepts.\"",
        ],
      },
      {
        label: "About Duskfire",
        lines: [
          "Emberkin Champion: \"Duskfire is not dying. It is being called, the way the shards are called. Something gathers all the realm's strength into one place, one crown, one head. We will stand with whoever is strong enough to finish it.\"",
        ],
      },
    ],
  },
  npc_leprechaun: {
    greeting: [
      "Tool Leprechaun: \"Tools! Rakes, dibbers, watering cans — I lend them, they wander, I weep. It is the ancient dance of my people. What do you need?\"",
    ],
    topics: [
      {
        label: "About farming tools",
        lines: [
          "Tool Leprechaun: \"A rake for the weeds, a dibber for the seeds, a can for the thirsty. Return them unbent and I shall bless your crops in the old way. The blessing is encouragement, but very sincere.\"",
        ],
      },
      {
        label: "About the patches",
        lines: [
          "Tool Leprechaun: \"Herb patch, tree patch, and Martin pretending the compost bin is not his favourite child. Tend them and they tend you. That is the whole magic, and it works.\"",
        ],
      },
    ],
  },
  npc_guide: {
    greeting: [
      "Starter Isle Guide: \"Welcome to the Concord's training isle, squire of the Ninth Oath. We teach, we feed, we gently separate you from your illusions. Brindle waits across the water.\"",
    ],
    topics: [
      {
        label: "About Eldmere and the Nine Oaths",
        lines: [
          "Starter Isle Guide: \"Eldmere: a small kingdom held together by a promise — the Nine Oaths, nine sworn orders, and three lanterns lit in every town for the first three of them. Lately the lanterns dim, the dead stir, and the Ninth Oath, the one with no lantern, is down to a charter, a training berth, and you. You have arrived, as squires do, exactly when it is inconvenient.\"",
        ],
      },
      {
        label: "Getting started",
        lines: [
          "Starter Isle Guide: \"Chop, fish, cook, mine, smith, fight a rat, take the ferry. In Brindle, start with the Head Cook — every story in Eldmere begins, sooner or later, in a kitchen.\"",
        ],
      },
    ],
  },
};
