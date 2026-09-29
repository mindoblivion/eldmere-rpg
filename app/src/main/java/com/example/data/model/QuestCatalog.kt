package com.example.data.model

object QuestCatalog {

  val COOKS_LARDER = QuestDefinition(
    id = "cooks_larder",
    name = "The Cook's Larder",
    description = "The head chef of Brindle needs special ingredients for the upcoming grand village feast.",
    questPoints = 2,
    category = "Free",
    requirements = listOf("None"),
    steps = listOf(
      QuestStepDefinition(
        stepIndex = 0,
        journalDescription = "Speak to the Cook in the Brindle kitchen to hear about his feast dilemma.",
        hint = "Head to the kitchen on the west side of Brindle and talk to the Cook."
      ),
      QuestStepDefinition(
        stepIndex = 1,
        journalDescription = "Collect the required feast ingredients:\n• 5x Cooked shrimps (or trout)\n• 1x Bucket of milk (use a bucket on a cow in the south field)\n• 1x Fresh bread (buy from the general store)",
        hint = "Fish & cook shrimps, milk a cow in the south pasture with a bucket, and purchase bread at the general store."
      ),
      QuestStepDefinition(
        stepIndex = 2,
        journalDescription = "Deliver all ingredients to the Cook in Brindle.",
        hint = "Speak to the Cook in Brindle to hand over the ingredients and claim your reward."
      )
    ),
    reward = QuestReward(
      questPoints = 2,
      coins = 500L,
      xpRewards = mapOf("Cooking" to 300L),
      itemRewards = emptyMap(),
      perks = listOf("Unlocks permanent access to the Cook's high-efficiency range with reduced burn rates!")
    )
  )

  val GOBLIN_TROUBLE = QuestDefinition(
    id = "goblin_trouble",
    name = "Goblin Trouble",
    description = "Goblins south of Brindle are harassing trade caravans. The town guard needs an adventurer to thin their ranks.",
    questPoints = 1,
    category = "Free",
    requirements = listOf("Able to defeat level 5 Goblins"),
    steps = listOf(
      QuestStepDefinition(
        stepIndex = 0,
        journalDescription = "Speak to the Town Guard near the south gates of Brindle.",
        hint = "Find the Town Guard at the southern town gates."
      ),
      QuestStepDefinition(
        stepIndex = 1,
        journalDescription = "Defeat 5 Goblins in the goblin camp south of the town wall.",
        hint = "Head south past the cow pasture to find the goblin encampment."
      ),
      QuestStepDefinition(
        stepIndex = 2,
        journalDescription = "Report back to the Town Guard at the south gate.",
        hint = "Talk to the Town Guard to receive your combat training reward."
      )
    ),
    reward = QuestReward(
      questPoints = 1,
      coins = 0L,
      xpRewards = mapOf("Attack" to 200L, "Strength" to 200L),
      itemRewards = mapOf("iron_scimitar" to 1L),
      perks = listOf("Town Guard's appreciation and an Iron Scimitar.")
    )
  )

  val BLACKSMITHS_ORDER = QuestDefinition(
    id = "blacksmiths_order",
    name = "The Blacksmith's Order",
    description = "Haf the Blacksmith in Brindle needs help fulfilling an urgent order: smelt 5 bronze bars, smith a bronze platebody, and fletch 15 arrow shafts.",
    questPoints = 1,
    category = "Free",
    requirements = listOf("Smithing lvl 1, Fletching lvl 1"),
    steps = listOf(
      QuestStepDefinition(
        stepIndex = 0,
        journalDescription = "Speak to Haf the Blacksmith at the Brindle forge.",
        hint = "Find Haf the Blacksmith near the forge in eastern Brindle."
      ),
      QuestStepDefinition(
        stepIndex = 1,
        journalDescription = "Craft the blacksmith's required order:\n• Smelt 5x Bronze bars (using copper and tin ore at a furnace)\n• Smith 1x Bronze platebody (requires 5 bronze bars and a hammer on an anvil)\n• Fletch 15x Arrow shafts (use a knife on ordinary wooden logs)",
        hint = "Smelt 5 bronze bars at the furnace, forge a bronze platebody at the anvil, and fletch 15 arrow shafts using a knife on logs."
      ),
      QuestStepDefinition(
        stepIndex = 2,
        journalDescription = "Deliver the completed blacksmith's order to Haf in Brindle.",
        hint = "Talk to Haf at the forge to hand over the items and claim your reward."
      )
    ),
    reward = QuestReward(
      questPoints = 1,
      coins = 1000L,
      xpRewards = mapOf("Smithing" to 500L, "Fletching" to 200L),
      itemRewards = emptyMap(),
      perks = listOf("Haf the Blacksmith's appreciation and 1 Quest Point.")
    )
  )

  val RESTLESS_BONES = QuestDefinition(
    id = "restless_bones",
    name = "Restless Bones",
    description = "Spirits in the graveyard west of Brindle are disturbed. High Priest Joshua needs an adventurer to defeat 5 skeletons and offer 10 bones upon the church altar.",
    questPoints = 1,
    category = "Free",
    requirements = listOf("Prayer level 5", "Completion of Goblin Trouble"),
    steps = listOf(
      QuestStepDefinition(
        stepIndex = 0,
        journalDescription = "Speak to High Priest Joshua inside the Brindle church.",
        hint = "Head to the church in north-central Brindle and talk to High Priest Joshua."
      ),
      QuestStepDefinition(
        stepIndex = 1,
        journalDescription = "Defeat 5 Skeletons in the graveyard west of Brindle.",
        hint = "Head west to the fenced graveyard and slay 5 Skeletons."
      ),
      QuestStepDefinition(
        stepIndex = 2,
        journalDescription = "Offer 10 bones (any type) upon the Brindle church altar to sanctify the area.",
        hint = "Use bones on the holy altar inside the Brindle church."
      ),
      QuestStepDefinition(
        stepIndex = 3,
        journalDescription = "Return to High Priest Joshua at the church to claim your holy blessing.",
        hint = "Speak to High Priest Joshua in the church to finish the quest."
      )
    ),
    reward = QuestReward(
      questPoints = 1,
      coins = 300L,
      xpRewards = mapOf("Prayer" to 1000L),
      itemRewards = mapOf("prayer_potion_4" to 2L),
      perks = listOf("High Priest's Holy Blessing, 2x 4-dose Prayer potions, 1,000 Prayer XP.")
    )
  )

  val QUESTS: List<QuestDefinition> = listOf(
    COOKS_LARDER,
    GOBLIN_TROUBLE,
    BLACKSMITHS_ORDER,
    RESTLESS_BONES
  )

  fun getQuest(id: String): QuestDefinition? {
    return QUESTS.find { it.id == id }
  }
}
