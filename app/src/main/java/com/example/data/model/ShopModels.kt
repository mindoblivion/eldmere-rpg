package com.example.data.model

data class ShopStockItem(
  val itemId: String,
  var currentQty: Int,
  val maxQty: Int = currentQty,
  val restockTicks: Int = 50,
  var tickTimer: Int = 0
)

data class ShopDefinition(
  val id: String,
  val name: String,
  val ownerNpcName: String,
  val townName: String,
  val iconEmoji: String = "🛒",
  val buyMultiplier: Float = 1.0f,
  val sellMultiplierStocked: Float = 0.60f,
  val sellMultiplierGeneral: Float = 0.40f,
  val stock: MutableList<ShopStockItem>
)

object ShopCatalog {

  fun createDefaultShops(): MutableMap<String, ShopDefinition> {
    return mutableMapOf(
      // 1. Mainland Town "Brindle" General Store
      "brindle_general_store" to ShopDefinition(
        id = "brindle_general_store",
        name = "Brindle General Store",
        ownerNpcName = "Shopkeeper",
        townName = "Brindle",
        iconEmoji = "🏪",
        stock = mutableListOf(
          ShopStockItem("tinderbox", 100, 100, 30),
          ShopStockItem("small_fishing_net", 50, 50, 40),
          ShopStockItem("bronze_axe", 30, 30, 50),
          ShopStockItem("bronze_pickaxe", 30, 30, 50),
          ShopStockItem("hammer", 50, 50, 30),
          ShopStockItem("knife", 50, 50, 30),
          ShopStockItem("needle", 50, 50, 30),
          ShopStockItem("thread", 200, 200, 20),
          ShopStockItem("bowstring", 100, 100, 30),
          ShopStockItem("pot", 100, 100, 30),
          ShopStockItem("bucket", 100, 100, 30),
          ShopStockItem("bread", 50, 50, 40),
          ShopStockItem("vial_of_water", 100, 100, 5),
          ShopStockItem("fly_fishing_rod", 30, 30, 50),
          ShopStockItem("feathers", 1000, 1000, 20)
        )
      ),

      // 2. Mainland Town "Brindle" Sword & Armor Shop
      "brindle_weapon_shop" to ShopDefinition(
        id = "brindle_weapon_shop",
        name = "Brindle Blade & Mail",
        ownerNpcName = "Brian",
        townName = "Brindle",
        iconEmoji = "⚔️",
        stock = mutableListOf(
          ShopStockItem("bronze_dagger", 50, 50, 40),
          ShopStockItem("bronze_sword", 40, 40, 45),
          ShopStockItem("bronze_scimitar", 30, 30, 50),
          ShopStockItem("iron_scimitar", 15, 15, 60),
          ShopStockItem("steel_scimitar", 5, 5, 100),
          ShopStockItem("bronze_full_helm", 20, 20, 50),
          ShopStockItem("iron_full_helm", 12, 12, 60),
          ShopStockItem("steel_full_helm", 5, 5, 100),
          ShopStockItem("bronze_platebody", 15, 15, 60),
          ShopStockItem("iron_platebody", 8, 8, 80),
          ShopStockItem("steel_platebody", 3, 3, 120),
          ShopStockItem("bronze_platelegs", 20, 20, 50),
          ShopStockItem("iron_platelegs", 10, 10, 70),
          ShopStockItem("steel_platelegs", 4, 4, 100),
          ShopStockItem("bronze_kiteshield", 20, 20, 50),
          ShopStockItem("iron_kiteshield", 10, 10, 70),
          ShopStockItem("steel_kiteshield", 4, 4, 100),
          ShopStockItem("shortbow", 20, 20, 40),
          ShopStockItem("longbow", 10, 10, 50),
          ShopStockItem("bronze_arrow", 500, 500, 20),
          ShopStockItem("iron_arrow", 250, 250, 30),
          ShopStockItem("leather_chaps", 20, 20, 40),
          ShopStockItem("leather_body", 15, 15, 50),
          ShopStockItem("leather_gloves", 30, 30, 40),
          ShopStockItem("leather_boots", 30, 30, 40)
        )
      ),

      // 3. Brindle Mana Shop (Wizard Zephyr)
      "brindle_mana_shop" to ShopDefinition(
        id = "brindle_mana_shop",
        name = "Zephyr's Arcane Manas",
        ownerNpcName = "Wizard Zephyr",
        townName = "Brindle",
        iconEmoji = "🧙‍♂️",
        stock = mutableListOf(
          ShopStockItem("air_mana", 1000, 1000, 20),
          ShopStockItem("water_mana", 1000, 1000, 20),
          ShopStockItem("earth_mana", 1000, 1000, 20),
          ShopStockItem("fire_mana", 1000, 1000, 20),
          ShopStockItem("mind_mana", 1000, 1000, 20),
          ShopStockItem("staff_basic", 10, 10, 50)
        )
      ),

      // 3. Brindle Smithing & Ore Supplies
      "brindle_smithing_shop" to ShopDefinition(
        id = "brindle_smithing_shop",
        name = "Haf's Smithing Emporium",
        ownerNpcName = "Haf (Blacksmith)",
        townName = "Brindle",
        iconEmoji = "⚒️",
        buyMultiplier = 1.25f, // markup for ore/bars
        sellMultiplierStocked = 0.70f,
        sellMultiplierGeneral = 0.50f,
        stock = mutableListOf(
          ShopStockItem("copper_ore", 100, 100, 20),
          ShopStockItem("tin_ore", 100, 100, 20),
          ShopStockItem("iron_ore", 50, 50, 30),
          ShopStockItem("coal_ore", 50, 50, 30),
          ShopStockItem("bronze_bar", 30, 30, 40),
          ShopStockItem("iron_bar", 20, 20, 50),
          ShopStockItem("steel_bar", 10, 10, 60),
          ShopStockItem("hammer", 50, 50, 30)
        )
      ),

      // 3. Elrik's Arcane Manas (Valtoria Grand Plaza)
      "aubury_magic_shop" to ShopDefinition(
        id = "aubury_magic_shop",
        name = "Elrik's Arcane Manas",
        ownerNpcName = "Archmage Elrik",
        townName = "Valtoria Grand Plaza",
        iconEmoji = "🧙",
        stock = mutableListOf(
          ShopStockItem("air_mana", 1000, 1000, 20),
          ShopStockItem("mind_mana", 1000, 1000, 20),
          ShopStockItem("water_mana", 1000, 1000, 20),
          ShopStockItem("earth_mana", 1000, 1000, 20),
          ShopStockItem("fire_mana", 1000, 1000, 20),
          ShopStockItem("death_mana", 200, 200, 50)
        )
      )
    )
  }

  fun calculateBuyPrice(shop: ShopDefinition, itemId: String): Long {
    val def = GameCatalog.getItem(itemId)
    val base = def.baseValue.coerceAtLeast(1L)
    return (base * shop.buyMultiplier).toLong().coerceAtLeast(1L)
  }

  fun calculateSellPrice(shop: ShopDefinition, itemId: String): Long {
    val def = GameCatalog.getItem(itemId)
    val base = def.baseValue.coerceAtLeast(1L)
    val isStocked = shop.stock.any { it.itemId == itemId }
    val multiplier = if (isStocked) shop.sellMultiplierStocked else shop.sellMultiplierGeneral
    return (base * multiplier).toLong().coerceAtLeast(1L)
  }
}
