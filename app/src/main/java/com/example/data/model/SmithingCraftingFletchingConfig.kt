package com.example.data.model

enum class SmithingCategory(val displayName: String, val iconEmoji: String) {
  WEAPONS("Weapons", "⚔️"),
  ARMOUR("Armour", "🛡️"),
  TOOLS("Tools", "⚒️"),
  OTHER("Other", "📦")
}

data class SmeltingRecipe(
  val barId: String,
  val barName: String,
  val requiredOres: List<Pair<String, Int>>,
  val levelRequired: Int,
  val xpAwarded: Float,
  val successRate: Float = 1.0f,
  val failureMessage: String = "The ore is too impure and you fail to smelt it.",
  val ticksRequired: Int = 4,
  val iconEmoji: String = "🥉"
)

data class AnvilSmithingRecipe(
  val id: String,
  val productId: String,
  val productName: String,
  val category: SmithingCategory,
  val barId: String,
  val barName: String,
  val barsRequired: Int,
  val productQty: Int = 1,
  val baseLevelReq: Int,
  val levelOffset: Int,
  val xpPerBar: Float,
  val ticksRequired: Int = 5,
  val iconEmoji: String = "⚔️"
) {
  val levelRequired: Int
    get() = baseLevelReq + levelOffset

  val totalXp: Float
    get() = xpPerBar * barsRequired
}

data class FletchingLogRecipe(
  val id: String,
  val logId: String,
  val logName: String,
  val productId: String,
  val productName: String,
  val productQty: Int = 1,
  val levelRequired: Int,
  val xpAwarded: Float,
  val ticksRequired: Int = 3,
  val iconEmoji: String = "🏹"
)

data class ArrowFeatheringRecipe(
  val shaftsId: String = "arrow_shafts",
  val feathersId: String = "feathers",
  val batchQty: Int = 15,
  val productId: String = "headless_arrows",
  val levelRequired: Int = 1,
  val xpAwarded: Float = 1.0f,
  val iconEmoji: String = "🥢"
)

data class ArrowTippingRecipe(
  val tipsId: String,
  val tipsName: String,
  val headlessId: String = "headless_arrows",
  val batchQty: Int = 15,
  val productId: String,
  val productName: String,
  val levelRequired: Int,
  val xpAwarded: Float,
  val iconEmoji: String = "🎯"
)

data class BowStringingRecipe(
  val unstrungId: String,
  val unstrungName: String,
  val bowstringId: String = "bowstring",
  val productId: String,
  val productName: String,
  val levelRequired: Int,
  val xpAwarded: Float,
  val ticksRequired: Int = 3,
  val iconEmoji: String = "🏹"
)

data class TanningRecipe(
  val inputId: String = "cowhide",
  val inputName: String = "Cowhide",
  val outputId: String = "leather",
  val outputName: String = "Leather",
  val costPerHide: Long = 1L
)

data class LeatherCraftingRecipe(
  val id: String,
  val productId: String,
  val productName: String,
  val leatherRequired: Int = 1,
  val levelRequired: Int,
  val xpAwarded: Float,
  val ticksRequired: Int = 3,
  val usesThread: Boolean = true,
  val iconEmoji: String = "🥋"
)

data class FlaxSpinningRecipe(
  val inputId: String = "flax",
  val inputName: String = "Flax",
  val outputId: String = "bowstring",
  val outputName: String = "Bowstring",
  val levelRequired: Int = 10,
  val xpAwarded: Float = 15.0f,
  val ticksRequired: Int = 3,
  val iconEmoji: String = "🧶"
)

object SmithingConfig {

  val SMELTING_RECIPES: List<SmeltingRecipe> = listOf(
    SmeltingRecipe(
      barId = "bronze_bar",
      barName = "Bronze Bar",
      requiredOres = listOf("copper_ore" to 1, "tin_ore" to 1),
      levelRequired = 1,
      xpAwarded = 6.2f,
      successRate = 1.0f,
      iconEmoji = "🥉"
    ),
    SmeltingRecipe(
      barId = "iron_bar",
      barName = "Iron Bar",
      requiredOres = listOf("iron_ore" to 1),
      levelRequired = 15,
      xpAwarded = 12.5f,
      successRate = 0.50f,
      failureMessage = "The ore is too impure and you fail to smelt it.",
      iconEmoji = "⚪"
    ),
    SmeltingRecipe(
      barId = "steel_bar",
      barName = "Steel Bar",
      requiredOres = listOf("iron_ore" to 1, "coal_ore" to 2),
      levelRequired = 30,
      xpAwarded = 17.5f,
      successRate = 1.0f,
      iconEmoji = "🔩"
    ),
    SmeltingRecipe(
      barId = "gold_bar",
      barName = "Gold Bar",
      requiredOres = listOf("gold_ore" to 1),
      levelRequired = 40,
      xpAwarded = 22.5f,
      successRate = 1.0f,
      iconEmoji = "🪙"
    ),
    SmeltingRecipe(
      barId = "mithril_bar",
      barName = "Mithril Bar",
      requiredOres = listOf("mithril_ore" to 1, "coal_ore" to 4),
      levelRequired = 50,
      xpAwarded = 30.0f,
      successRate = 1.0f,
      iconEmoji = "🔷"
    ),
    SmeltingRecipe(
      barId = "adamantite_bar",
      barName = "Adamantite Bar",
      requiredOres = listOf("adamantite_ore" to 1, "coal_ore" to 6),
      levelRequired = 70,
      xpAwarded = 37.5f,
      successRate = 1.0f,
      iconEmoji = "🟩"
    ),
    SmeltingRecipe(
      barId = "manite_bar",
      barName = "Manite Bar",
      requiredOres = listOf("manite_ore" to 1, "coal_ore" to 8),
      levelRequired = 85,
      xpAwarded = 50.0f,
      successRate = 1.0f,
      iconEmoji = "🌸"
    )
  )

  // Smithing recipes base level: Bronze=1, Iron=15, Steel=30, Mithril=50, Adamant=70, Manite=85
  // Offsets: dagger +0, axe +1, pickaxe +2, sword +4, scimitar +5, helm +7, kiteshield +12, platelegs +14, platebody +14, arrowtips +0
  // XP per bar: Bronze 12.5, Iron 25.0, Steel 37.5, Mithril 50.0, Adamant 62.5, Manite 75.0
  val ANVIL_RECIPES: List<AnvilSmithingRecipe> = run {
    val list = mutableListOf<AnvilSmithingRecipe>()

    val metals = listOf(
      Triple("bronze", "Bronze", Pair(1, 12.5f)),
      Triple("iron", "Iron", Pair(15, 25.0f)),
      Triple("steel", "Steel", Pair(30, 37.5f)),
      Triple("mithril", "Mithril", Pair(50, 50.0f)),
      Triple("adamant", "Adamant", Pair(70, 62.5f)),
      Triple("manite", "Manite", Pair(85, 75.0f))
    )

    for ((prefix, metalName, baseInfo) in metals) {
      val baseLvl = baseInfo.first
      val xpRate = baseInfo.second

      // Weapons
      list.add(AnvilSmithingRecipe(
        id = "${prefix}_dagger",
        productId = "${prefix}_dagger",
        productName = "$metalName Dagger",
        category = SmithingCategory.WEAPONS,
        barId = "${prefix}_bar",
        barName = "$metalName Bar",
        barsRequired = 1,
        baseLevelReq = baseLvl,
        levelOffset = 0,
        xpPerBar = xpRate,
        iconEmoji = "🗡️"
      ))
      list.add(AnvilSmithingRecipe(
        id = "${prefix}_sword",
        productId = "${prefix}_sword",
        productName = "$metalName Sword",
        category = SmithingCategory.WEAPONS,
        barId = "${prefix}_bar",
        barName = "$metalName Bar",
        barsRequired = 1,
        baseLevelReq = baseLvl,
        levelOffset = 4,
        xpPerBar = xpRate,
        iconEmoji = "⚔️"
      ))
      list.add(AnvilSmithingRecipe(
        id = "${prefix}_scimitar",
        productId = "${prefix}_scimitar",
        productName = "$metalName Scimitar",
        category = SmithingCategory.WEAPONS,
        barId = "${prefix}_bar",
        barName = "$metalName Bar",
        barsRequired = 2,
        baseLevelReq = baseLvl,
        levelOffset = 5,
        xpPerBar = xpRate,
        iconEmoji = "⚔️"
      ))

      // Armour
      list.add(AnvilSmithingRecipe(
        id = "${prefix}_full_helm",
        productId = "${prefix}_full_helm",
        productName = "$metalName Full Helm",
        category = SmithingCategory.ARMOUR,
        barId = "${prefix}_bar",
        barName = "$metalName Bar",
        barsRequired = 2,
        baseLevelReq = baseLvl,
        levelOffset = 7,
        xpPerBar = xpRate,
        iconEmoji = "🪖"
      ))
      list.add(AnvilSmithingRecipe(
        id = "${prefix}_kiteshield",
        productId = "${prefix}_kiteshield",
        productName = "$metalName Kiteshield",
        category = SmithingCategory.ARMOUR,
        barId = "${prefix}_bar",
        barName = "$metalName Bar",
        barsRequired = 3,
        baseLevelReq = baseLvl,
        levelOffset = 12,
        xpPerBar = xpRate,
        iconEmoji = "🛡️"
      ))
      list.add(AnvilSmithingRecipe(
        id = "${prefix}_platelegs",
        productId = "${prefix}_platelegs",
        productName = "$metalName Platelegs",
        category = SmithingCategory.ARMOUR,
        barId = "${prefix}_bar",
        barName = "$metalName Bar",
        barsRequired = 3,
        baseLevelReq = baseLvl,
        levelOffset = 16,
        xpPerBar = xpRate,
        iconEmoji = "👖"
      ))
      list.add(AnvilSmithingRecipe(
        id = "${prefix}_platebody",
        productId = "${prefix}_platebody",
        productName = "$metalName Platebody",
        category = SmithingCategory.ARMOUR,
        barId = "${prefix}_bar",
        barName = "$metalName Bar",
        barsRequired = 5,
        baseLevelReq = baseLvl,
        levelOffset = 18,
        xpPerBar = xpRate,
        iconEmoji = "🛡️"
      ))

      // Tools
      list.add(AnvilSmithingRecipe(
        id = "${prefix}_axe",
        productId = "${prefix}_axe",
        productName = "$metalName Axe",
        category = SmithingCategory.TOOLS,
        barId = "${prefix}_bar",
        barName = "$metalName Bar",
        barsRequired = 1,
        baseLevelReq = baseLvl,
        levelOffset = 1,
        xpPerBar = xpRate,
        iconEmoji = "🪓"
      ))
      list.add(AnvilSmithingRecipe(
        id = "${prefix}_pickaxe",
        productId = "${prefix}_pickaxe",
        productName = "$metalName Pickaxe",
        category = SmithingCategory.TOOLS,
        barId = "${prefix}_bar",
        barName = "$metalName Bar",
        barsRequired = 2,
        baseLevelReq = baseLvl,
        levelOffset = 2,
        xpPerBar = xpRate,
        iconEmoji = "⛏️"
      ))

      // Other
      list.add(AnvilSmithingRecipe(
        id = "${prefix}_arrowtips",
        productId = "${prefix}_arrowtips",
        productName = "$metalName Arrowtips (x15)",
        category = SmithingCategory.OTHER,
        barId = "${prefix}_bar",
        barName = "$metalName Bar",
        barsRequired = 1,
        productQty = 15,
        baseLevelReq = baseLvl,
        levelOffset = 0,
        xpPerBar = xpRate,
        iconEmoji = "🔺"
      ))
    }
    list
  }
}

object FletchingConfig {

  val LOG_RECIPES: List<FletchingLogRecipe> = listOf(
    FletchingLogRecipe("shafts_regular", "logs", "Logs", "arrow_shafts", "Arrow Shafts (x15)", productQty = 15, levelRequired = 1, xpAwarded = 5.0f, iconEmoji = "🥢"),
    FletchingLogRecipe("shortbow_u_regular", "logs", "Logs", "shortbow_u", "Shortbow (u)", productQty = 1, levelRequired = 5, xpAwarded = 5.0f, iconEmoji = "🪵"),
    FletchingLogRecipe("longbow_u_regular", "logs", "Logs", "longbow_u", "Longbow (u)", productQty = 1, levelRequired = 10, xpAwarded = 10.0f, iconEmoji = "🪵"),
    FletchingLogRecipe("oak_shortbow_u", "oak_logs", "Oak Logs", "oak_shortbow_u", "Oak Shortbow (u)", productQty = 1, levelRequired = 20, xpAwarded = 16.5f, iconEmoji = "🪵"),
    FletchingLogRecipe("oak_longbow_u", "oak_logs", "Oak Logs", "oak_longbow_u", "Oak Longbow (u)", productQty = 1, levelRequired = 25, xpAwarded = 25.0f, iconEmoji = "🪵")
  )

  val ARROW_FEATHERING = ArrowFeatheringRecipe(
    shaftsId = "arrow_shafts",
    feathersId = "feathers",
    batchQty = 15,
    productId = "headless_arrows",
    levelRequired = 1,
    xpAwarded = 1.0f
  )

  val ARROW_TIPPING_RECIPES: List<ArrowTippingRecipe> = listOf(
    ArrowTippingRecipe("bronze_arrowtips", "Bronze Arrowtips", "headless_arrows", 15, "bronze_arrow", "Bronze Arrows (x15)", 1, 1.3f, "🎯"),
    ArrowTippingRecipe("iron_arrowtips", "Iron Arrowtips", "headless_arrows", 15, "iron_arrow", "Iron Arrows (x15)", 15, 2.5f, "🎯"),
    ArrowTippingRecipe("steel_arrowtips", "Steel Arrowtips", "headless_arrows", 15, "steel_arrow", "Steel Arrows (x15)", 30, 5.0f, "🎯")
  )

  val BOW_STRINGING_RECIPES: List<BowStringingRecipe> = listOf(
    BowStringingRecipe("shortbow_u", "Shortbow (u)", "bowstring", "shortbow", "Shortbow", 5, 5.0f, 3, "🏹"),
    BowStringingRecipe("longbow_u", "Longbow (u)", "bowstring", "longbow", "Longbow", 10, 10.0f, 3, "🏹"),
    BowStringingRecipe("oak_shortbow_u", "Oak Shortbow (u)", "bowstring", "oak_shortbow", "Oak Shortbow", 20, 16.5f, 3, "🏹"),
    BowStringingRecipe("oak_longbow_u", "Oak Longbow (u)", "bowstring", "oak_longbow", "Oak Longbow", 25, 25.0f, 3, "🏹")
  )
}

object CraftingConfig {

  val TANNING = TanningRecipe(
    inputId = "cowhide",
    inputName = "Cowhide",
    outputId = "leather",
    outputName = "Leather",
    costPerHide = 1L
  )

  val LEATHER_RECIPES: List<LeatherCraftingRecipe> = listOf(
    LeatherCraftingRecipe("leather_gloves", "leather_gloves", "Leather Gloves", leatherRequired = 1, levelRequired = 1, xpAwarded = 13.8f, iconEmoji = "🧤"),
    LeatherCraftingRecipe("leather_boots", "leather_boots", "Leather Boots", leatherRequired = 1, levelRequired = 7, xpAwarded = 16.3f, iconEmoji = "👢"),
    LeatherCraftingRecipe("leather_cowl", "leather_cowl", "Leather Cowl", leatherRequired = 1, levelRequired = 9, xpAwarded = 18.5f, iconEmoji = "🪖"),
    LeatherCraftingRecipe("leather_body", "leather_body", "Leather Body", leatherRequired = 3, levelRequired = 14, xpAwarded = 25.0f, iconEmoji = "🥋"),
    LeatherCraftingRecipe("leather_chaps", "leather_chaps", "Leather Chaps", leatherRequired = 2, levelRequired = 18, xpAwarded = 27.0f, iconEmoji = "👖")
  )

  val FLAX_SPINNING = FlaxSpinningRecipe(
    inputId = "flax",
    inputName = "Flax",
    outputId = "bowstring",
    outputName = "Bowstring",
    levelRequired = 10,
    xpAwarded = 15.0f,
    ticksRequired = 3,
    iconEmoji = "🧶"
  )
}
