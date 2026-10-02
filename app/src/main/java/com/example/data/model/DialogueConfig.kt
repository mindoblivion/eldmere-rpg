package com.example.data.model

object DialogueConfig {

  val DIALOGUE_TREES: Map<String, DialogueTree> = mapOf(
    // 1. Tutorial & Realm Quest Guide
    "npc_guide" to DialogueTree(
      npcId = "npc_guide",
      startNodeId = "guide_start",
      nodes = mapOf(
        "guide_start" to DialogueNode(
          id = "guide_start",
          speaker = "Starter Isle Guide",
          speakerEmoji = "🧙",
          text = "Greetings, adventurer! Welcome to ${GameConstants.GAME_NAME} in the realm of ${GameConstants.WORLD_NAME}. I am here to guide your journey.",
          options = listOf(
            DialogueOption("I'd like to customize my character appearance.", "guide_customization"),
            DialogueOption("What should I do next on Starter Isle?", "guide_next_step"),
            DialogueOption("Tell me about the world of ${GameConstants.WORLD_NAME}.", "guide_lore"),
            DialogueOption("I'm ready to travel to the mainland town of Brindle!", "guide_leave_check")
          )
        ),
        "guide_customization" to DialogueNode(
          id = "guide_customization",
          speaker = "Starter Isle Guide",
          speakerEmoji = "🧙",
          text = "Opening the Character Design interface now. Choose your preferred look and account mode!",
          action = DialogueAction.OpenCharacterCustomization,
          nextNodeId = "guide_after_customization"
        ),
        "guide_after_customization" to DialogueNode(
          id = "guide_after_customization",
          speaker = "Starter Isle Guide",
          speakerEmoji = "🧙",
          text = "You look splendid! Now continue through your survival and combat training.",
          options = listOf(
            DialogueOption("What's my next task?", "guide_next_step"),
            DialogueOption("Thank you, Guide.", null)
          )
        ),
        "guide_next_step" to DialogueNode(
          id = "guide_next_step",
          speaker = "Starter Isle Guide",
          speakerEmoji = "🧙",
          text = "Follow the hints in the top guide box. Practice Woodcutting, Fishing, Cooking, Mining, Combat, Banking, and Prayer!",
          options = listOf(
            DialogueOption("Give me starter tools if I lost them.", "guide_give_tools"),
            DialogueOption("Understood, I'll get to it!", null)
          )
        ),
        "guide_give_tools" to DialogueNode(
          id = "guide_give_tools",
          speaker = "Starter Isle Guide",
          speakerEmoji = "🧙",
          text = "Here is a fresh set of basic tools: an axe, tinderbox, net, pickaxe, and dagger.",
          action = DialogueAction.GiveItem("bronze_axe", 1L),
          options = listOf(
            DialogueOption("Thank you very much!", null)
          )
        ),
        "guide_lore" to DialogueNode(
          id = "guide_lore",
          speaker = "Starter Isle Guide",
          speakerEmoji = "🧙",
          text = "${GameConstants.WORLD_NAME} is a vast world filled with daring quests, dangerous dungeons, flourishing towns like Brindle, and ancient wilderness riches.",
          options = listOf(
            DialogueOption("Sounds exciting! Take me to Brindle when I'm ready.", "guide_start"),
            DialogueOption("Goodbye for now.", null)
          )
        ),
        "guide_leave_check" to DialogueNode(
          id = "guide_leave_check",
          speaker = "Starter Isle Guide",
          speakerEmoji = "🧙",
          text = "Are you ready to depart Starter Isle and begin your adventure in the mainland town of Brindle?",
          options = listOf(
            DialogueOption("Yes! Teleport me to the mainland town of Brindle.", "guide_leave_confirm"),
            DialogueOption("Not yet, I want to practice more on the island.", null)
          )
        ),
        "guide_leave_confirm" to DialogueNode(
          id = "guide_leave_confirm",
          speaker = "Starter Isle Guide",
          speakerEmoji = "🧙",
          text = "Safe travels in ${GameConstants.WORLD_NAME}, brave adventurer! Welcome to Brindle!",
          action = DialogueAction.CompleteTutorial("brindle_mainland", 20, 20)
        )
      )
    ),

    // 2. The Cook in Brindle Kitchen (Quest: The Cook's Larder)
    "npc_cook" to DialogueNodeTreeBuilder.buildCookTree(),

    // 3. Town Guard at Brindle South Gate (Quest: Goblin Trouble)
    "npc_town_guard" to DialogueNodeTreeBuilder.buildTownGuardTree(),

    // 4. Banker in Brindle Bank
    "npc_banker" to DialogueTree(
      npcId = "npc_banker",
      startNodeId = "banker_start",
      nodes = mapOf(
        "banker_start" to DialogueNode(
          id = "banker_start",
          speaker = "Banker",
          speakerEmoji = "🧑‍💼",
          text = "Good day! Welcome to the Bank of ${GameConstants.WORLD_NAME}. How may I assist you today?",
          options = listOf(
            DialogueOption("I'd like to access my bank account, please.", "banker_open_bank"),
            DialogueOption("What is the Bank?", "banker_info"),
            DialogueOption("Goodbye.", null)
          )
        ),
        "banker_open_bank" to DialogueNode(
          id = "banker_open_bank",
          speaker = "Banker",
          speakerEmoji = "🧑‍💼",
          text = "Accessing your secure vault now...",
          action = DialogueAction.OpenBank
        ),
        "banker_info" to DialogueNode(
          id = "banker_info",
          speaker = "Banker",
          speakerEmoji = "🧑‍💼",
          text = "You can deposit your items, gear, and gold here safely. Your items are accessible at any bank booth across ${GameConstants.WORLD_NAME}.",
          options = listOf(
            DialogueOption("Open my bank now.", "banker_open_bank"),
            DialogueOption("Thanks for the info.", null)
          )
        )
      )
    ),

    // 5. Brindle General Store Shopkeeper
    "npc_shopkeeper_general" to DialogueTree(
      npcId = "npc_shopkeeper_general",
      startNodeId = "gen_start",
      nodes = mapOf(
        "gen_start" to DialogueNode(
          id = "gen_start",
          speaker = "Shopkeeper",
          speakerEmoji = "🏪",
          text = "Welcome to the Brindle General Store! We sell everyday tools, pots, buckets, fresh bread, and angling gear.",
          options = listOf(
            DialogueOption("Let's see what you have for sale.", "gen_open"),
            DialogueOption("Can I sell my items here?", "gen_sell_info"),
            DialogueOption("No thanks, just looking around.", null)
          )
        ),
        "gen_open" to DialogueNode(
          id = "gen_open",
          speaker = "Shopkeeper",
          speakerEmoji = "🏪",
          text = "Here is our general inventory catalog.",
          action = DialogueAction.OpenShop("brindle_general_store")
        ),
        "gen_sell_info" to DialogueNode(
          id = "gen_sell_info",
          speaker = "Shopkeeper",
          speakerEmoji = "🏪",
          text = "Certainly! You can sell any item directly from your inventory on our shop screen for coins.",
          options = listOf(
            DialogueOption("Show me the shop.", "gen_open"),
            DialogueOption("Good to know.", null)
          )
        )
      )
    ),

    // 6. Brian - Brindle Sword & Armor Shopkeeper
    "npc_shopkeeper_weapons" to DialogueTree(
      npcId = "npc_shopkeeper_weapons",
      startNodeId = "weap_start",
      nodes = mapOf(
        "weap_start" to DialogueNode(
          id = "weap_start",
          speaker = "Brian (Armourer)",
          speakerEmoji = "⚔️",
          text = "Greetings, warrior! In need of fine bronze and iron blades, scimitars, or heavy plate armours?",
          options = listOf(
            DialogueOption("Show me your weaponry and armours.", "weap_open"),
            DialogueOption("What combat level do I need for iron?", "weap_advice"),
            DialogueOption("I'm fine for now.", null)
          )
        ),
        "weap_open" to DialogueNode(
          id = "weap_open",
          speaker = "Brian (Armourer)",
          speakerEmoji = "⚔️",
          text = "Take a look at our forged goods.",
          action = DialogueAction.OpenShop("brindle_weapon_shop")
        ),
        "weap_advice" to DialogueNode(
          id = "weap_advice",
          speaker = "Brian (Armourer)",
          speakerEmoji = "⚔️",
          text = "Bronze and Iron only require Level 1 in Attack and Defence! Steel weaponry requires Level 5 Attack.",
          options = listOf(
            DialogueOption("Let me browse the shop.", "weap_open"),
            DialogueOption("Thanks!", null)
          )
        )
      )
    ),

    // 7. Haf - Brindle Master Blacksmith (Quest: The Blacksmith's Order)
    "npc_shopkeeper_smithing" to DialogueNodeTreeBuilder.buildBlacksmithTree(),

    // 8. Ellis - Brindle Tanner
    "npc_tanner" to DialogueNodeTreeBuilder.buildTannerTree(),

    // Wizard Zephyr - Brindle Rune Merchant
    "npc_wizard_zephyr" to DialogueTree(
      npcId = "npc_wizard_zephyr",
      startNodeId = "zephyr_start",
      nodes = mapOf(
        "zephyr_start" to DialogueNode(
          id = "zephyr_start",
          speaker = "Wizard Zephyr",
          speakerEmoji = "🧙‍♂️",
          text = "Greetings! I am Wizard Zephyr, master of elemental manas and arcane staves. How may I assist your magical pursuits?",
          options = listOf(
            DialogueOption("Show me your manas and staves.", "zephyr_open_shop"),
            DialogueOption("Tell me about magic spells.", "zephyr_magic_info"),
            DialogueOption("Goodbye.", null)
          )
        ),
        "zephyr_open_shop" to DialogueNode(
          id = "zephyr_open_shop",
          speaker = "Wizard Zephyr",
          speakerEmoji = "🧙‍♂️",
          text = "Browse my collection of elemental manas and basic staves.",
          action = DialogueAction.OpenShop("brindle_mana_shop")
        ),
        "zephyr_magic_info" to DialogueNode(
          id = "zephyr_magic_info",
          speaker = "Wizard Zephyr",
          speakerEmoji = "🧙‍♂️",
          text = "Open your Spellbook tab on the HUD! Equip a staff for elemental mana savings or set spells to autocast.",
          options = listOf(
            DialogueOption("Show me the mana shop.", "zephyr_open_shop"),
            DialogueOption("Thanks for the guidance!", null)
          )
        )
      )
    ),

    // 9. Fishing Tutor near East River
    "npc_fishing_tutor" to DialogueTree(
      npcId = "npc_fishing_tutor",
      startNodeId = "fish_start",
      nodes = mapOf(
        "fish_start" to DialogueNode(
          id = "fish_start",
          speaker = "Fishing Tutor",
          speakerEmoji = "🎣",
          text = "Ahoy there! The Brindle River is rich with fresh shrimps, anchovies, trout, and salmon. Looking for angling tips?",
          options = listOf(
            DialogueOption("What gear do I need for fishing?", "fish_tips"),
            DialogueOption("Where can I cook my fish?", "fish_cook"),
            DialogueOption("Thanks, old timer!", null)
          )
        ),
        "fish_tips" to DialogueNode(
          id = "fish_tips",
          speaker = "Fishing Tutor",
          speakerEmoji = "🎣",
          text = "Use a small fishing net on the shallow spots for shrimps (level 1). For trout (level 20) and salmon (level 30), equip a fly fishing rod with feathers as lure!",
          options = listOf(
            DialogueOption("Where can I buy rods and feathers?", "fish_where_buy"),
            DialogueOption("Understood, thanks!", null)
          )
        ),
        "fish_where_buy" to DialogueNode(
          id = "fish_where_buy",
          speaker = "Fishing Tutor",
          speakerEmoji = "🎣",
          text = "The Brindle General Store in the town plaza sells nets, fly fishing rods, and feathers. Or hunt chickens south of town for feathers!",
          options = listOf(
            DialogueOption("Great advice, thank you!", null)
          )
        ),
        "fish_cook" to DialogueNode(
          id = "fish_cook",
          speaker = "Fishing Tutor",
          speakerEmoji = "🎣",
          text = "You can light a campfire anywhere using a tinderbox on logs, or visit the Cook's range in the western kitchen for lower burn rates.",
          options = listOf(
            DialogueOption("Good to know!", null)
          )
        )
      )
    ),

    // 8. Wandering Old Sailor
    "npc_old_sailor" to DialogueTree(
      npcId = "npc_old_sailor",
      startNodeId = "sailor_start",
      nodes = mapOf(
        "sailor_start" to DialogueNode(
          id = "sailor_start",
          speaker = "Old Sailor",
          speakerEmoji = "⚓",
          text = "Arr! The tides of ${GameConstants.WORLD_NAME} whisper tales of ancient sea beasts and pirate plunder!",
          options = listOf(
            DialogueOption("Tell me a sea yarn, sailor!", "sailor_yarn"),
            DialogueOption("Ever been to the Wilderness?", "sailor_wildy"),
            DialogueOption("Carry on, sailor.", null)
          )
        ),
        "sailor_yarn" to DialogueNode(
          id = "sailor_yarn",
          speaker = "Old Sailor",
          speakerEmoji = "⚓",
          text = "They say if ye throw a shark into a volcano, a 50M GP casket floats back up! ...Or maybe that was just the rum talkin'.",
          options = listOf(
            DialogueOption("Haha, brilliant!", null)
          )
        ),
        "sailor_wildy" to DialogueNode(
          id = "sailor_wildy",
          speaker = "Old Sailor",
          speakerEmoji = "⚓",
          text = "The Wilderness north of Ravenspire is no place for landlubbers! Never bring more than 3 items ye aren't willing to lose to PKers.",
          options = listOf(
            DialogueOption("I'll keep that in mind.", null)
          )
        )
      )
    ),

    // 9. Ambient Villager
    "npc_villager" to DialogueTree(
      npcId = "npc_villager",
      startNodeId = "villager_start",
      nodes = mapOf(
        "villager_start" to DialogueNode(
          id = "villager_start",
          speaker = "Brindle Villager",
          speakerEmoji = "🧑",
          text = "Nice weather today in Brindle! Are you an adventurer from the island?",
          options = listOf(
            DialogueOption("Yes, just arrived!", "villager_welcome"),
            DialogueOption("What's interesting around here?", "villager_town_info"),
            DialogueOption("Have a good day.", null)
          )
        ),
        "villager_welcome" to DialogueNode(
          id = "villager_welcome",
          speaker = "Brindle Villager",
          speakerEmoji = "🧑",
          text = "Welcome to our humble town! The Cook in the kitchen and the Town Guard at the south gate might have some work for you.",
          options = listOf(
            DialogueOption("I'll go check with them!", null)
          )
        ),
        "villager_town_info" to DialogueNode(
          id = "villager_town_info",
          speaker = "Brindle Villager",
          speakerEmoji = "🧑",
          text = "To the south is our cow pasture and chicken coop, and east across the bridge is the river. Watch out for goblins past the southern wall!",
          options = listOf(
            DialogueOption("Thanks for the directions.", null)
          )
        )
      )
    )
  )

  fun getTree(npcId: String): DialogueTree? {
    return DIALOGUE_TREES[npcId] ?: when (npcId) {
      "npc_cook" -> DialogueNodeTreeBuilder.buildCookTree()
      "npc_town_guard" -> DialogueNodeTreeBuilder.buildTownGuardTree()
      "npc_smith" -> DialogueNodeTreeBuilder.buildBlacksmithTree()
      "npc_tanner" -> DialogueNodeTreeBuilder.buildTannerTree()
      "npc_priest" -> DialogueNodeTreeBuilder.buildPriestTree()
      "npc_slayer_vanya" -> DialogueNodeTreeBuilder.buildSlayerMasterTree()
      else -> null
    }
  }
}

object DialogueNodeTreeBuilder {

  fun buildCookTree(): DialogueTree {
    return DialogueTree(
      npcId = "npc_cook",
      startNodeId = "cook_router",
      nodes = mapOf(
        "cook_router" to DialogueNode(
          id = "cook_router",
          speaker = "Cook",
          speakerEmoji = "👨‍🍳",
          text = "Oh dear, oh dear! The annual village feast is tonight and my pantry is completely bare! Whatever shall I do?",
          options = listOf(
            DialogueOption("I'm happy to help!", "cook_accept_quest"),
            DialogueOption("What do you need for the feast?", "cook_explain_needs"),
            DialogueOption("I have the feast ingredients with me!", "cook_turn_in"),
            DialogueOption("I'll be back later.", "cook_leave")
          )
        ),
        "cook_explain_needs" to DialogueNode(
          id = "cook_explain_needs",
          speaker = "Cook",
          speakerEmoji = "👨‍🍳",
          text = "I need three things:\n1. 5x Cooked shrimps (or trout)\n2. 1x Bucket of milk (use a bucket on a cow in the south field)\n3. 1x Fresh bread (buy from the general store)",
          options = listOf(
            DialogueOption("I'll help you gather them!", "cook_accept_quest"),
            DialogueOption("I have everything right here!", "cook_turn_in"),
            DialogueOption("I'll be back.", null)
          )
        ),
        "cook_accept_quest" to DialogueNode(
          id = "cook_accept_quest",
          speaker = "Cook",
          speakerEmoji = "👨‍🍳",
          text = "Splendid! Bring me 5 cooked shrimps, 1 bucket of milk, and 1 loaf of bread. You'll be well rewarded with gold and cooking secrets!",
          action = DialogueAction.StartQuest("cooks_larder"),
          options = listOf(
            DialogueOption("On it, chef!", null)
          )
        ),
        "cook_turn_in" to DialogueNode(
          id = "cook_turn_in",
          speaker = "Cook",
          speakerEmoji = "👨‍🍳",
          text = "Let me inspect what you brought...",
          options = listOf(
            DialogueOption("Hand over 5 Cooked Shrimps, 1 Milk, and 1 Bread.", "cook_complete_success"),
            DialogueOption("Wait, let me double check my inventory first.", null)
          )
        ),
        "cook_complete_success" to DialogueNode(
          id = "cook_complete_success",
          speaker = "Cook",
          speakerEmoji = "👨‍🍳",
          text = "Magnificent! Fresh river shrimps, pure creamy milk, and warm crusty bread! You have saved the Brindle Village Feast!",
          action = DialogueAction.CompleteQuest("cooks_larder"),
          nextNodeId = "cook_rewards"
        ),
        "cook_rewards" to DialogueNode(
          id = "cook_rewards",
          speaker = "Cook",
          speakerEmoji = "👨‍🍳",
          text = "Here are 500 gold coins, 2 Quest Points, and 300 Cooking XP. You are also officially granted permanent access to my professional kitchen range with lowered burn chances!",
          options = listOf(
            DialogueOption("Thank you, chef! Glad I could help.", null)
          )
        ),
        "cook_leave" to DialogueNode(
          id = "cook_leave",
          speaker = "Cook",
          speakerEmoji = "👨‍🍳",
          text = "Please don't take too long, the village feast begins at dusk!",
          options = listOf(
            DialogueOption("I'll hurry!", null)
          )
        )
      )
    )
  }

  fun buildTownGuardTree(): DialogueTree {
    return DialogueTree(
      npcId = "npc_town_guard",
      startNodeId = "guard_start",
      nodes = mapOf(
        "guard_start" to DialogueNode(
          id = "guard_start",
          speaker = "Town Guard",
          speakerEmoji = "💂",
          text = "Halt, citizen! Goblins have set up an aggressive camp south of the town walls and are menacing local merchants. Can you help us?",
          options = listOf(
            DialogueOption("I'll take care of those goblins!", "guard_accept_quest"),
            DialogueOption("Where is the goblin camp located?", "guard_location"),
            DialogueOption("I have eliminated 5 goblins!", "guard_turn_in"),
            DialogueOption("Not right now, guard.", null)
          )
        ),
        "guard_location" to DialogueNode(
          id = "guard_location",
          speaker = "Town Guard",
          speakerEmoji = "💂",
          text = "Head out the south gate past the cow field. The goblin camp is right along the forest edge.",
          options = listOf(
            DialogueOption("I'll go slay 5 goblins for you!", "guard_accept_quest"),
            DialogueOption("Thanks for the directions.", null)
          )
        ),
        "guard_accept_quest" to DialogueNode(
          id = "guard_accept_quest",
          speaker = "Town Guard",
          speakerEmoji = "💂",
          text = "Slay 5 goblins and report back to me. The town watch will reward you with an Iron Scimitar and combat training!",
          action = DialogueAction.StartQuest("goblin_trouble"),
          options = listOf(
            DialogueOption("Consider it done!", null)
          )
        ),
        "guard_turn_in" to DialogueNode(
          id = "guard_turn_in",
          speaker = "Town Guard",
          speakerEmoji = "💂",
          text = "Outstanding bravery, adventurer! You've dispersed the goblin threat.",
          action = DialogueAction.CompleteQuest("goblin_trouble"),
          nextNodeId = "guard_reward"
        ),
        "guard_reward" to DialogueNode(
          id = "guard_reward",
          speaker = "Town Guard",
          speakerEmoji = "💂",
          text = "Take this sturdy Iron Scimitar, 200 Attack XP, 200 Strength XP, and 1 Quest Point as our gratitude!",
          options = listOf(
            DialogueOption("Thank you, guard! For Brindle!", null)
          )
        )
      )
    )
  }

  fun buildBlacksmithTree(): DialogueTree {
    return DialogueTree(
      npcId = "npc_shopkeeper_smithing",
      startNodeId = "smith_router",
      nodes = mapOf(
        "smith_router" to DialogueNode(
          id = "smith_router",
          speaker = "Haf (Blacksmith)",
          speakerEmoji = "⚒️",
          text = "Greetings! I am Haf, the master smith of Brindle. The town guard and caravan guards keep our forge busy day and night.",
          options = listOf(
            DialogueOption("Do you have any tasks or work for me?", "smith_quest_check"),
            DialogueOption("I'd like to browse your smithing supplies.", "smith_open_shop"),
            DialogueOption("I have your Blacksmith's Order ready!", "smith_turn_in"),
            DialogueOption("Can you give me smithing tips?", "smith_tips"),
            DialogueOption("Goodbye.", null)
          )
        ),
        "smith_open_shop" to DialogueNode(
          id = "smith_open_shop",
          speaker = "Haf (Blacksmith)",
          speakerEmoji = "⚒️",
          text = "Here are our current ores, metal bars, and smithing hammers.",
          action = DialogueAction.OpenShop("brindle_smithing_shop")
        ),
        "smith_quest_check" to DialogueNode(
          id = "smith_quest_check",
          speaker = "Haf (Blacksmith)",
          speakerEmoji = "⚒️",
          text = "I have a rush order for the town militia:\n• 5x Bronze bars (smelt copper & tin at the furnace)\n• 1x Bronze platebody (forge on the anvil with 5 bars)\n• 15x Arrow shafts (use a knife on logs)\n\nCan you fulfill this order?",
          options = listOf(
            DialogueOption("I'll take the order!", "smith_accept_quest"),
            DialogueOption("I'll think about it.", null)
          )
        ),
        "smith_accept_quest" to DialogueNode(
          id = "smith_accept_quest",
          speaker = "Haf (Blacksmith)",
          speakerEmoji = "⚒️",
          text = "Excellent! Smelt 5 bronze bars, forge a bronze platebody at the anvil, and fletch 15 arrow shafts from wooden logs. Report back when you have all of them.",
          action = DialogueAction.StartQuest("blacksmiths_order"),
          options = listOf(
            DialogueOption("I'll get right to work, Haf!", null)
          )
        ),
        "smith_turn_in" to DialogueNode(
          id = "smith_turn_in",
          speaker = "Haf (Blacksmith)",
          speakerEmoji = "⚒️",
          text = "Let me inspect the equipment you brought...",
          options = listOf(
            DialogueOption("Hand over 5 Bronze Bars, 1 Bronze Platebody, and 15 Arrow Shafts.", "smith_complete_success"),
            DialogueOption("Wait, let me double check my inventory first.", null)
          )
        ),
        "smith_complete_success" to DialogueNode(
          id = "smith_complete_success",
          speaker = "Haf (Blacksmith)",
          speakerEmoji = "⚒️",
          text = "Magnificent craftsmanship! The bars are pure, the platebody is sturdy, and the shafts are straight as an arrow.",
          action = DialogueAction.CompleteQuest("blacksmiths_order"),
          nextNodeId = "smith_rewards"
        ),
        "smith_rewards" to DialogueNode(
          id = "smith_rewards",
          speaker = "Haf (Blacksmith)",
          speakerEmoji = "⚒️",
          text = "Here is your payment: 1,000 gold coins, 500 Smithing XP, 200 Fletching XP, and 1 Quest Point!",
          options = listOf(
            DialogueOption("Thank you, Haf! Happy to help the forge.", null)
          )
        ),
        "smith_tips" to DialogueNode(
          id = "smith_tips",
          speaker = "Haf (Blacksmith)",
          speakerEmoji = "⚒️",
          text = "To smelt bars, bring ore to the furnace. Bronze needs 1 copper and 1 tin. Iron has a 50% success rate unless high level. Steel needs 1 iron and 2 coal. You always need a hammer to forge at the anvil!",
          options = listOf(
            DialogueOption("Show me your shop.", "smith_open_shop"),
            DialogueOption("Thanks for the advice.", null)
          )
        )
      )
    )
  }

  fun buildTannerTree(): DialogueTree {
    return DialogueTree(
      npcId = "npc_tanner",
      startNodeId = "tanner_start",
      nodes = mapOf(
        "tanner_start" to DialogueNode(
          id = "tanner_start",
          speaker = "Ellis (Tanner)",
          speakerEmoji = "📜",
          text = "Greetings, adventurer! I can tan your raw cowhides into soft leather for 1 coin each.",
          options = listOf(
            DialogueOption("Tan all my cowhides (1 GP each).", "tanner_tan_all"),
            DialogueOption("How do I craft leather armour?", "tanner_craft_info"),
            DialogueOption("No thanks, Ellis.", null)
          )
        ),
        "tanner_tan_all" to DialogueNode(
          id = "tanner_tan_all",
          speaker = "Ellis (Tanner)",
          speakerEmoji = "📜",
          text = "Right away! Tanning your cowhides into crafting leather...",
          action = DialogueAction.TanCowhides,
          options = listOf(
            DialogueOption("Thank you, Ellis!", null)
          )
        ),
        "tanner_craft_info" to DialogueNode(
          id = "tanner_craft_info",
          speaker = "Ellis (Tanner)",
          speakerEmoji = "📜",
          text = "Buy a needle and thread from the General Store. Use the needle on leather to craft leather gloves, boots, cowl, body, or chaps!",
          options = listOf(
            DialogueOption("Tan my hides now.", "tanner_tan_all"),
            DialogueOption("Good to know, thanks!", null)
          )
        )
      )
    )
  }

  fun buildPriestTree(): DialogueTree {
    return DialogueTree(
      npcId = "npc_priest",
      startNodeId = "priest_start",
      nodes = mapOf(
        "priest_start" to DialogueNode(
          id = "priest_start",
          speaker = "High Priest Joshua",
          speakerEmoji = "👴",
          text = "Peace be with you, child. Welcome to the church of Brindle. How may the gods guide you today?",
          options = listOf(
            DialogueOption("Do you have any quests or tasks for me?", "priest_quest_check"),
            DialogueOption("How does the Prayer skill work?", "priest_prayer_info"),
            DialogueOption("How do I recharge my Prayer points?", "priest_recharge_info"),
            DialogueOption("Blessings upon you, Father.", null)
          )
        ),
        "priest_quest_check" to DialogueNode(
          id = "priest_quest_check",
          speaker = "High Priest Joshua",
          speakerEmoji = "👴",
          text = "The graveyard west of town has grown dark. Disturbed skeletons have risen from their graves! Slay 5 Skeletons in the graveyard and offer 10 bones upon this altar to sanctify the ground.",
          options = listOf(
            DialogueOption("I accept the quest: Restless Bones!", "priest_quest_accept"),
            DialogueOption("I will return when I am stronger.", null)
          )
        ),
        "priest_quest_accept" to DialogueNode(
          id = "priest_quest_accept",
          speaker = "High Priest Joshua",
          speakerEmoji = "👴",
          text = "May the holy light protect your blade. Cleanse the 5 skeletons and offer 10 bones on the altar, then speak with me for your reward!",
          action = DialogueAction.StartQuest("restless_bones"),
          options = listOf(
            DialogueOption("I shall not fail.", null)
          )
        ),
        "priest_prayer_info" to DialogueNode(
          id = "priest_prayer_info",
          speaker = "High Priest Joshua",
          speakerEmoji = "👴",
          text = "Burying bones grants divine experience, but offering them on our sacred altar yields 3x as much Prayer XP! You can activate prayers in your Prayer tab to boost Defence, Strength, Attack, or invoke holy Protection from Melee, Missiles, and Magic!",
          options = listOf(
            DialogueOption("Tell me about Prayer drain and equipment.", "priest_drain_info"),
            DialogueOption("Thank you, High Priest.", null)
          )
        ),
        "priest_drain_info" to DialogueNode(
          id = "priest_drain_info",
          speaker = "High Priest Joshua",
          speakerEmoji = "👴",
          text = "Active prayers drain your prayer points over time. Wearing holy equipment with a Prayer Bonus increases your resistance against drain, letting your blessings last much longer!",
          options = listOf(
            DialogueOption("Understood, thank you Father.", null)
          )
        ),
        "priest_recharge_info" to DialogueNode(
          id = "priest_recharge_info",
          speaker = "High Priest Joshua",
          speakerEmoji = "👴",
          text = "Simply tap 'Pray-at' on the holy Altar of Eldara right here in the church to instantly restore all your prayer points to maximum!",
          options = listOf(
            DialogueOption("Thank you Father.", null)
          )
        )
      )
    )
  }

  fun buildSlayerMasterTree(): DialogueTree {
    return DialogueTree(
      npcId = "npc_slayer_vanya",
      startNodeId = "vanya_start",
      nodes = mapOf(
        "vanya_start" to DialogueNode(
          id = "vanya_start",
          speaker = "Slayer Master Vanya",
          speakerEmoji = "💀",
          text = "Greetings, warrior. I am Vanya, Slayer Master of Brindle. I track dangerous beasts and assign bounties. What do you need?",
          options = listOf(
            DialogueOption("I need a Slayer assignment.", "vanya_get_task"),
            DialogueOption("How is my current task progressing?", "vanya_check_task"),
            DialogueOption("Show me your Slayer rewards shop.", "vanya_rewards"),
            DialogueOption("Cancel my current task (costs 30 Slayer points).", "vanya_cancel_task"),
            DialogueOption("Tell me about the Slayer skill.", "vanya_info"),
            DialogueOption("Nothing right now, Vanya.", null)
          )
        ),
        "vanya_get_task" to DialogueNode(
          id = "vanya_get_task",
          speaker = "Slayer Master Vanya",
          speakerEmoji = "💀",
          text = "Checking the bounty board for a task suited to your Slayer and Combat prowess...",
          action = DialogueAction.AssignSlayerTask,
          options = listOf(
            DialogueOption("Thank you, Vanya. I will hunt them down!", null)
          )
        ),
        "vanya_check_task" to DialogueNode(
          id = "vanya_check_task",
          speaker = "Slayer Master Vanya",
          speakerEmoji = "💀",
          text = "Let me check my records on your active contract...",
          action = DialogueAction.CheckSlayerTask,
          options = listOf(
            DialogueOption("Understood, I'll continue the hunt.", null)
          )
        ),
        "vanya_rewards" to DialogueNode(
          id = "vanya_rewards",
          speaker = "Slayer Master Vanya",
          speakerEmoji = "💀",
          text = "Here are the rewards and task upgrades available for your hard-earned Slayer points.",
          action = DialogueAction.OpenSlayerShop
        ),
        "vanya_cancel_task" to DialogueNode(
          id = "vanya_cancel_task",
          speaker = "Slayer Master Vanya",
          speakerEmoji = "💀",
          text = "Canceling an assignment costs 30 Slayer points and resets your task. Would you like to proceed?",
          action = DialogueAction.CancelSlayerTask,
          options = listOf(
            DialogueOption("Cancel task (30 points)", null),
            DialogueOption("Never mind, I'll finish it.", null)
          )
        ),
        "vanya_info" to DialogueNode(
          id = "vanya_info",
          speaker = "Slayer Master Vanya",
          speakerEmoji = "💀",
          text = "Slayer XP is awarded whenever you eliminate a monster assigned to your active task. Higher level monsters require dedicated Slayer training to harm (e.g. Skeletons at lvl 10, Dark Acolytes at lvl 15, and Boss Minions at lvl 20). Completing tasks awards coins and valuable Slayer points!",
          options = listOf(
            DialogueOption("I'd like an assignment!", "vanya_get_task"),
            DialogueOption("Thanks for the guidance, Vanya.", null)
          )
        )
      )
    )
  }
}
