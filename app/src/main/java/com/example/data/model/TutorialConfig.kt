package com.example.data.model

data class TutorialStepDefinition(
  val stepIndex: Int,
  val title: String,
  val instruction: String,
  val targetName: String,
  val targetTileX: Int? = null,
  val targetTileY: Int? = null,
  val requiredTools: List<Pair<String, Long>> = emptyList() // toolItemId to qty given if missing
)

object TutorialConfig {

  val STEPS: List<TutorialStepDefinition> = listOf(
    // Step 0: Guide & Character Customization
    TutorialStepDefinition(
      stepIndex = 0,
      title = "Getting Started",
      instruction = "Speak with the Starter Isle Guide and customize your character's appearance and account mode.",
      targetName = "Starter Isle Guide",
      targetTileX = 9,
      targetTileY = 12
    ),
    // Step 1: Woodcutting & Firemaking
    TutorialStepDefinition(
      stepIndex = 1,
      title = "Survival: Woodcutting & Firemaking",
      instruction = "Chop down an ordinary tree with a bronze axe, then use your tinderbox on the logs to light a campfire.",
      targetName = "Tree",
      targetTileX = 13,
      targetTileY = 12,
      requiredTools = listOf("bronze_axe" to 1L, "tinderbox" to 1L)
    ),
    // Step 2: Fishing & Cooking
    TutorialStepDefinition(
      stepIndex = 2,
      title = "Fishing & Cooking",
      instruction = "Use a small fishing net on the fishing spot to catch raw shrimps, then cook them on a campfire or range.",
      targetName = "Net Fishing Spot",
      targetTileX = 15,
      targetTileY = 15,
      requiredTools = listOf("small_fishing_net" to 1L)
    ),
    // Step 3: Mining
    TutorialStepDefinition(
      stepIndex = 3,
      title = "Mining: Copper & Tin",
      instruction = "Equip or use a bronze pickaxe to prospect and mine copper and tin ore veins from the mining pit.",
      targetName = "Copper Rock",
      targetTileX = 4,
      targetTileY = 14,
      requiredTools = listOf("bronze_pickaxe" to 1L)
    ),
    // Step 4: Smithing (smelt a bar, forge a dagger)
    TutorialStepDefinition(
      stepIndex = 4,
      title = "Smithing: Smelt Bar & Forge Dagger",
      instruction = "Use your copper and tin ore on the furnace to smelt a bronze bar, then use the bar on the anvil with a hammer to forge a dagger.",
      targetName = "Furnace",
      targetTileX = 6,
      targetTileY = 11,
      requiredTools = listOf("hammer" to 1L)
    ),
    // Step 5: Melee Combat (equip dagger, kill a giant rat)
    TutorialStepDefinition(
      stepIndex = 5,
      title = "Melee Combat: Slay Giant Rat",
      instruction = "Equip your bronze dagger from your inventory and defeat a Giant Rat in the training enclosure.",
      targetName = "Giant Rat",
      targetTileX = 4,
      targetTileY = 8,
      requiredTools = listOf("bronze_dagger" to 1L)
    ),
    // Step 6: Bank
    TutorialStepDefinition(
      stepIndex = 6,
      title = "Banking Essentials",
      instruction = "Visit the local Bank Booth or speak to the Banker and deposit an item into your secure vault.",
      targetName = "Bank Booth",
      targetTileX = 10,
      targetTileY = 7
    ),
    // Step 7: Prayer (bury bones, activate Thick Skin, pray at altar)
    TutorialStepDefinition(
      stepIndex = 7,
      title = "Prayer: Bones, Thick Skin & Altar",
      instruction = "Bury bones for Prayer XP, open the Prayer tab to activate Thick Skin, and pray at the altar to recharge your prayer points.",
      targetName = "Altar",
      targetTileX = 13,
      targetTileY = 5,
      requiredTools = listOf("bones" to 1L)
    ),
    // Step 8: Departure
    TutorialStepDefinition(
      stepIndex = 8,
      title = "Departure to Mainland",
      instruction = "Speak to the Guide at the departure dock to conclude your training and set sail for the historic mainland castle of Aethelgard Keep.",
      targetName = "Starter Isle Guide",
      targetTileX = 9,
      targetTileY = 16
    )
  )

  fun getStep(stepIndex: Int): TutorialStepDefinition {
    return STEPS.getOrElse(stepIndex.coerceIn(0, STEPS.size - 1)) { STEPS[0] }
  }

  fun getGuideTile(stepIndex: Int): Pair<Int, Int> {
    return when (stepIndex.coerceIn(0, 8)) {
      0 -> Pair(9, 12)  // Arrival & Customization
      1 -> Pair(12, 12) // Near the trees & fire clearing
      2 -> Pair(13, 14) // Near fishing cove & stove
      3 -> Pair(5, 13)  // Just outside the mining pit
      4 -> Pair(5, 11)  // Between furnace and anvil
      5 -> Pair(6, 8)   // Guarding entrance to combat pen
      6 -> Pair(11, 7)  // Inside bank building
      7 -> Pair(12, 5)  // Inside chapel by the altar
      8 -> Pair(9, 16)  // On the dock ready to depart
      else -> Pair(9, 12)
    }
  }

  // Multi-tier dialogue trees for the Guide across all 9 steps
  fun getGuideDialogue(stepIndex: Int, isMidStep: Boolean, lastLine: String? = null): String {
    val pool = when (stepIndex.coerceIn(0, 8)) {
      0 -> if (isMidStep) listOf(
        "Looks like you're still working on this step! Click 'Design' in the banner to customize your looks and ironman rules.",
        "Take your time crafting your identity. When you're happy with your appearance and rules, we can begin survival training.",
        "Your appearance reflects your heroic journey. Open the customization window whenever you're ready!"
      ) else listOf(
        "Greetings, newcomer! Welcome to Starter Isle. I am your guide through the foundational arts of this realm.",
        "Before we set foot on the mainland, you must learn survival, harvesting, smithing, combat, and prayer.",
        "Let us begin by establishing your appearance and playstyle. Click the Design button to finalize your profile!"
      )

      1 -> if (isMidStep) listOf(
        "Looks like you're still working on this step, ally! Equip your bronze axe to chop a tree, then use a tinderbox to spark the logs.",
        "Remember: click the tree to chop it down for logs, then select your tinderbox to ignite a roaring campfire.",
        "The clearing to the east is safe for fires. Don't worry if your tinderbox takes a couple strikes to catch!"
      ) else listOf(
        "Splendid! Your character is ready. Now let us cover essential survival: Woodcutting and Firemaking.",
        "Take this axe and tinderbox. Chop down one of the trees nearby and light the logs into a campfire."
      )

      2 -> if (isMidStep) listOf(
        "Looks like you're still working on this step, ally! Cast your net into the fishing cove to catch shrimps, then cook them.",
        "You can cook raw shrimps over the campfire you just made or on the stone range nearby!",
        "Cooking raw food restores hitpoints in combat. Keep an eye out so you don't burn them!"
      ) else listOf(
        "Well done! A warm fire is every traveler's best friend. Next is subsistence: Fishing and Cooking.",
        "Take this small fishing net. Head down to the water cove, net some raw shrimps, and cook them up!"
      )

      3 -> if (isMidStep) listOf(
        "Looks like you're still working on this step, ally! Head into the mining pit and mine both Copper and Tin ore.",
        "Copper and Tin are the twin ingredients needed to smelt bronze. Strike the colored rocks with your pickaxe!",
        "Once you have an ore of each type, we can move north to the smithing furnace."
      ) else listOf(
        "Delicious! Cooked food will keep you alive when fighting beasts. Now let us explore Mining.",
        "Take this bronze pickaxe. Enter the mining pit to the west and extract both copper and tin ore veins."
      )

      4 -> if (isMidStep) listOf(
        "Looks like you're still working on this step, ally! Use the furnace to smelt a bronze bar, then hammer a bronze dagger at the anvil.",
        "To smelt, interact with the furnace with your ores. Then bring your hammer and bar to the anvil to forge a blade.",
        "A forged dagger is your very first weapon. Make sure you have your hammer in your inventory!"
      ) else listOf(
        "Excellent ores! Now let's turn raw earth into forged steel—or in this case, bronze!",
        "Take this hammer. Smelt your copper and tin into a bronze bar at the furnace, then forge a bronze dagger at the anvil."
      )

      5 -> if (isMidStep) listOf(
        "Looks like you're still working on this step, ally! Equip your bronze dagger and defeat a Giant Rat in the training pen.",
        "I have unlocked the gate to the combat pen for you. Tap your dagger to equip it, then engage the rat!",
        "Watch your hitpoints bar. If you ever take damage, eat one of your cooked shrimps to heal up."
      ) else listOf(
        "A sharp, fine blade! You are now ready to learn the fundamentals of melee combat.",
        "Equip your bronze dagger from your inventory, enter the training enclosure, and slay a Giant Rat!"
      )

      6 -> if (isMidStep) listOf(
        "Looks like you're still working on this step, ally! Head into the building to the north and deposit an item at the Bank Booth.",
        "The bank is where you store your surplus treasures and gear safely across the entire world.",
        "Speak to the banker or click the bank booth, then deposit any item to register your account."
      ) else listOf(
        "Impressive victory! You handled that rat with true warrior courage. Next is security: Banking.",
        "Your backpack only holds 28 items. Head to the bank building just north of here and deposit an item into your vault."
      )

      7 -> if (isMidStep) listOf(
        "Looks like you're still working on this step, ally! Bury your bones, toggle Thick Skin in the Prayer tab, and recharge at the altar.",
        "Burying bones grants divine Prayer XP. Prayers provide defensive buffs that drain prayer points over time.",
        "Pray at the holy altar to completely restore your divine prayer points to maximum!"
      ) else listOf(
        "Your belongings are secure! Now we come to spiritual protection: The art of Prayer.",
        "Take these bones. Bury them for divine favor, toggle Thick Skin in your Prayer tab, and pray at the holy altar!"
      )

      8 -> if (isMidStep) listOf(
        "You have mastered all fundamental skills of Starter Isle! Are you ready to embark for the mainland?",
        "Aethelgard Keep is a bustling mainland haven with shops, quests, guilds, and greater adventures waiting for you.",
        "Whenever you are ready, confirm with me and I will grant passage aboard the mainland ferry!"
      ) else listOf(
        "Congratulations! You have completed all 8 training trials with flying colors.",
        "You have proven yourself worthy of entering the mainland. The ferry at the dock is prepared to take you to Aethelgard Keep!"
      )

      else -> listOf("Welcome to Starter Isle! Speak with me whenever you need guidance.")
    }

    // Never repeat the exact same line twice in a row
    val validLines = if (pool.size > 1 && lastLine != null) pool.filter { it != lastLine } else pool
    return validLines.random()
  }

  val FISHING_TUTOR_TIPS = listOf(
    "🎣 Fishing Tutor: Always keep an eye on water ripples! Higher tier fish require specialized bait, feathers, or harpoons.",
    "🎣 Fishing Tutor: Cooking on an indoor stove or range has a lower chance of burning fish than an outdoor campfire.",
    "🎣 Fishing Tutor: Fish can be eaten in combat to instantly restore Hitpoints. Always pack food before entering dungeons!"
  )

  val COMBAT_TUTOR_TIPS = listOf(
    "⚔️ Combat Tutor: Turn on Auto-Retaliate if you want your character to immediately strike back when attacked.",
    "⚔️ Combat Tutor: Different attack styles grant XP to different skills: Accurate for Attack, Aggressive for Strength, and Defensive for Defence!",
    "⚔️ Combat Tutor: Weapons have distinct combat attack speeds. Daggers strike fast with quick ticks, while greatswords hit with immense crushing blows."
  )

  val STARTER_KIT = listOf(
    "bronze_axe" to 1L,
    "bronze_pickaxe" to 1L,
    "small_fishing_net" to 1L,
    "tinderbox" to 1L,
    "hammer" to 1L,
    "bronze_dagger" to 1L,
    "coins" to 25L
  )

  // Step XP rewards that a player receives from completing each tutorial step
  val TUTORIAL_XP_BREAKDOWN = listOf(
    "Woodcutting (+100 XP)",
    "Firemaking (+100 XP)",
    "Fishing (+85 XP)",
    "Cooking (+90 XP)",
    "Mining (+100 XP)",
    "Smithing (+125 XP)",
    "Attack & Strength (+150 XP)",
    "Prayer (+80 XP)"
  )
}
