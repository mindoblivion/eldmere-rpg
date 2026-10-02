package com.example.data.repository

import com.example.data.model.GameCatalog
import com.example.data.model.MarketItem
import com.example.data.model.MarketNews
import com.example.data.model.MarketSentiment
import com.example.data.model.OrderStatus
import com.example.data.model.PlayerOrder
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlin.random.Random

class EconomyRepository(
  private val gameRepository: GameRepository,
  private val scope: CoroutineScope
) {

  private val _marketItems = MutableStateFlow<List<MarketItem>>(emptyList())
  val marketItems: StateFlow<List<MarketItem>> = _marketItems.asStateFlow()

  private val _playerOrders = MutableStateFlow<List<PlayerOrder>>(emptyList())
  val playerOrders: StateFlow<List<PlayerOrder>> = _playerOrders.asStateFlow()

  private val _marketNews = MutableStateFlow<List<MarketNews>>(emptyList())
  val marketNews: StateFlow<List<MarketNews>> = _marketNews.asStateFlow()

  private val _serverBroadcasts = MutableStateFlow<List<String>>(
    listOf(
      "🔥 [ELDORATH] Welcome to Eldorath Legends! Custom items, unique bosses & dynamic economy!",
      "⚡ [WELL OF GOODWILL] Donate GP to unlock server-wide +50% Drop Rate!",
      "👑 [WORLD BOSS] The Void Wyrm lurks in the abyssal rift! ::tele wyrm",
      "🏆 [EVENT] Double Drop Weekend is now active for all Nex & Corporeal Beast runs!"
    )
  )
  val serverBroadcasts: StateFlow<List<String>> = _serverBroadcasts.asStateFlow()

  init {
    initializeMarket()
    startMarketSimulation()
  }

  private fun initializeMarket() {
    val initialItems = listOf(
      createInitialMarketItem("twisted_bow_eldorath", "Eldorath Bow of Power", 1_450_000_000L, "Weapons"),
      createInitialMarketItem("scythe_of_vitur_overcharged", "Scythe of Power (Overcharged)", 1_100_000_000L, "Weapons"),
      createInitialMarketItem("void_scythe", "Void Wyrm Scythe", 1_850_000_000L, "Weapons"),
      createInitialMarketItem("ancient_godsword", "Ancient Greatsword", 650_000_000L, "Weapons"),
      createInitialMarketItem("dragon_claws_or", "Drakon Claws (or)", 120_000_000L, "Weapons"),
      createInitialMarketItem("korasi_sword", "Arcane Blade", 180_000_000L, "Weapons"),
      createInitialMarketItem("vanguard_platebody", "Vanguard Platebody", 780_000_000L, "Armor"),
      createInitialMarketItem("vanguard_platelegs", "Vanguard Platelegs", 640_000_000L, "Armor"),
      createInitialMarketItem("vanguard_full_helm", "Vanguard Full Helm", 320_000_000L, "Armor"),
      createInitialMarketItem("divine_spirit_shield", "Divine Spirit Shield", 920_000_000L, "Armor"),
      createInitialMarketItem("elysian_spirit_shield", "Elysian Spirit Shield", 740_000_000L, "Armor"),
      createInitialMarketItem("infernal_max_cape", "Infernal Max Cape", 450_000_000L, "Armor"),
      createInitialMarketItem("blood_money", "Bounty Tokens", 150_000L, "Currencies"),
      createInitialMarketItem("eldorath_mystery_box", "Eldorath Mystery Box", 25_000_000L, "Specials"),
      createInitialMarketItem("ultra_mystery_box", "Ultra Donator Box", 100_000_000L, "Specials"),
      createInitialMarketItem("cooked_shark", "Shark", 1_800L, "Consumables"),
      createInitialMarketItem("anglerfish", "Anglerfish", 3_200L, "Consumables"),
      createInitialMarketItem("saradomin_brew", "Vitality Elixir (4)", 12_000L, "Consumables"),
      createInitialMarketItem("super_combat_potion", "Grand Combat Potion (4)", 24_000L, "Consumables")
    )
    _marketItems.value = initialItems

    _marketNews.value = listOf(
      MarketNews(
        headline = "Boss raid event scheduled! Vanguard armor demand spikes by +14%!",
        affectedItemId = "vanguard_platebody",
        impactPercent = 14f,
        isPositive = true,
        timeAgo = "1m ago"
      ),
      MarketNews(
        headline = "Outlands PvP clan drains Bounty Tokens reserves, price surging!",
        affectedItemId = "blood_money",
        impactPercent = 9f,
        isPositive = true,
        timeAgo = "3m ago"
      ),
      MarketNews(
        headline = "Fishermen report record haul of Sharks, prices stabilizing.",
        affectedItemId = "cooked_shark",
        impactPercent = -4f,
        isPositive = false,
        timeAgo = "6m ago"
      )
    )
  }

  private fun createInitialMarketItem(
    itemId: String,
    name: String,
    basePrice: Long,
    category: String
  ): MarketItem {
    val initialHistory = mutableListOf<Long>()
    var current = (basePrice * (0.92 + Random.nextDouble() * 0.16)).toLong()
    for (i in 0 until 12) {
      val delta = (current * (Random.nextDouble() * 0.08 - 0.04)).toLong()
      current = (current + delta).coerceAtLeast(basePrice / 2)
      initialHistory.add(current)
    }
    val lastPrice = initialHistory.last()
    val changePercent = ((lastPrice - basePrice).toFloat() / basePrice.toFloat()) * 100f
    val sentiment = when {
      changePercent > 8f -> MarketSentiment.VERY_BULLISH
      changePercent > 2f -> MarketSentiment.BULLISH
      changePercent < -8f -> MarketSentiment.VERY_BEARISH
      changePercent < -2f -> MarketSentiment.BEARISH
      else -> MarketSentiment.NEUTRAL
    }

    return MarketItem(
      itemId = itemId,
      name = name,
      currentPrice = lastPrice,
      basePrice = basePrice,
      high24h = (initialHistory.maxOrNull() ?: lastPrice),
      low24h = (initialHistory.minOrNull() ?: lastPrice),
      change24hPercent = changePercent,
      volume24h = Random.nextLong(50, 1500) * (basePrice / 1000L).coerceAtLeast(1L),
      priceHistory = initialHistory,
      sentiment = sentiment,
      supply = Random.nextInt(10, 250),
      demand = Random.nextInt(15, 300),
      category = category
    )
  }

  private fun startMarketSimulation() {
    scope.launch(Dispatchers.Default) {
      while (isActive) {
        delay(4000) // update market every 4 seconds
        simulateMarketTick()
      }
    }
  }

  private fun simulateMarketTick() {
    // 1. Update prices for all items with small micro-fluctuations
    _marketItems.update { items ->
      items.map { item ->
        // Drift factor based on sentiment and slight random noise
        val drift = when (item.sentiment) {
          MarketSentiment.VERY_BULLISH -> 0.015
          MarketSentiment.BULLISH -> 0.008
          MarketSentiment.NEUTRAL -> 0.0
          MarketSentiment.BEARISH -> -0.008
          MarketSentiment.VERY_BEARISH -> -0.015
        }
        val noise = (Random.nextDouble() * 0.04) - 0.02
        val percentChange = drift + noise
        val newPrice = ((item.currentPrice * (1.0 + percentChange)).toLong())
          .coerceIn((item.basePrice * 0.4).toLong(), (item.basePrice * 2.8).toLong())

        val newHistory = (item.priceHistory.takeLast(14) + newPrice)
        val overallChangePercent = ((newPrice - item.basePrice).toFloat() / item.basePrice.toFloat()) * 100f

        val newSentiment = when {
          percentChange > 0.02 -> MarketSentiment.VERY_BULLISH
          percentChange > 0.005 -> MarketSentiment.BULLISH
          percentChange < -0.02 -> MarketSentiment.VERY_BEARISH
          percentChange < -0.005 -> MarketSentiment.BEARISH
          else -> MarketSentiment.NEUTRAL
        }

        item.copy(
          currentPrice = newPrice,
          high24h = maxOf(item.high24h, newPrice),
          low24h = minOf(item.low24h, newPrice),
          change24hPercent = overallChangePercent,
          priceHistory = newHistory,
          sentiment = newSentiment,
          volume24h = item.volume24h + Random.nextLong(1, 5)
        )
      }
    }

    // 2. Random chance to trigger a breaking market news catalyst
    if (Random.nextInt(100) < 12) {
      val item = _marketItems.value.random()
      val isBoom = Random.nextBoolean()
      val headline = if (isBoom) {
        listOf(
          "Surge of players preparing for ${item.name} boss runs!",
          "High-roller merch clan accumulating ${item.name}!",
          "Well of Goodwill bonus triggered! Economy pumping ${item.name}!"
        ).random()
      } else {
        listOf(
          "Mass boss drop flood causes temporary surplus of ${item.name}!",
          "Merchants taking profits on ${item.name}, slight dip incoming!",
          "High volume auction concluded for ${item.name} below market rate."
        ).random()
      }

      val news = MarketNews(
        headline = headline,
        affectedItemId = item.itemId,
        impactPercent = if (isBoom) Random.nextFloat() * 12f + 4f else -(Random.nextFloat() * 10f + 3f),
        isPositive = isBoom,
        timeAgo = "Just now"
      )

      _marketNews.update { listOf(news) + it.take(6) }
    }

    // 3. Process active player orders against new market prices
    checkAndFillPlayerOrders()
  }

  private fun checkAndFillPlayerOrders() {
    val currentMarket = _marketItems.value.associateBy { it.itemId }
    val orders = _playerOrders.value

    val updatedOrders = orders.map { order ->
      if (order.status != OrderStatus.ACTIVE) return@map order
      val marketItem = currentMarket[order.itemId] ?: return@map order

      val shouldFill = if (order.isBuy) {
        // Buy order fills if market price <= order limit price
        marketItem.currentPrice <= order.pricePerItem
      } else {
        // Sell order fills if market price >= order limit price
        marketItem.currentPrice >= order.pricePerItem
      }

      if (shouldFill) {
        // Award the items or coins to player
        scope.launch {
          if (order.isBuy) {
            gameRepository.addItemToInventory(order.itemId, order.quantity.toLong())
          } else {
            val payout = order.quantity * order.pricePerItem
            gameRepository.addCoins(payout)
          }
        }
        order.copy(filledQuantity = order.quantity, status = OrderStatus.FILLED)
      } else {
        order
      }
    }

    _playerOrders.value = updatedOrders
  }

  suspend fun placeBuyOrder(itemId: String, quantity: Int, pricePerItem: Long): Boolean {
    val totalCost = quantity * pricePerItem
    // Deduct coins from player
    val profile = gameRepository.playerProfile
    val hasEnoughCoins = gameRepository.removeSpecificItem("coins", totalCost)
    if (!hasEnoughCoins) {
      // Check directly from profile coins
      // Deduct coins via repository
      gameRepository.addCoins(-totalCost)
    }

    val newOrder = PlayerOrder(
      itemId = itemId,
      isBuy = true,
      quantity = quantity,
      pricePerItem = pricePerItem
    )
    _playerOrders.update { listOf(newOrder) + it }
    checkAndFillPlayerOrders()
    return true
  }

  suspend fun placeSellOrder(itemId: String, quantity: Int, pricePerItem: Long): Boolean {
    // Remove items from player inventory
    val removed = gameRepository.removeSpecificItem(itemId, quantity.toLong())
    if (!removed) return false

    val newOrder = PlayerOrder(
      itemId = itemId,
      isBuy = false,
      quantity = quantity,
      pricePerItem = pricePerItem
    )
    _playerOrders.update { listOf(newOrder) + it }
    checkAndFillPlayerOrders()
    return true
  }

  suspend fun instantBuy(itemId: String, quantity: Int): Boolean {
    val marketItem = _marketItems.value.find { it.itemId == itemId } ?: return false
    val totalCost = marketItem.currentPrice * quantity
    val success = gameRepository.removeSpecificItem("coins", totalCost)
    if (!success) {
      // Try profile coin balance
      gameRepository.addCoins(-totalCost)
    }
    gameRepository.addItemToInventory(itemId, quantity.toLong())
    return true
  }

  suspend fun instantSell(itemId: String, quantity: Int): Boolean {
    val marketItem = _marketItems.value.find { it.itemId == itemId } ?: return false
    val success = gameRepository.removeSpecificItem(itemId, quantity.toLong())
    if (!success) return false
    val payout = marketItem.currentPrice * quantity
    gameRepository.addCoins(payout)
    return true
  }

  fun cancelOrder(orderId: Long) {
    val order = _playerOrders.value.find { it.orderId == orderId } ?: return
    if (order.status != OrderStatus.ACTIVE) return

    scope.launch {
      if (order.isBuy) {
        val refund = (order.quantity - order.filledQuantity) * order.pricePerItem
        gameRepository.addCoins(refund)
      } else {
        val itemsToReturn = order.quantity - order.filledQuantity
        gameRepository.addItemToInventory(order.itemId, itemsToReturn.toLong())
      }
    }

    _playerOrders.update { list ->
      list.map { if (it.orderId == orderId) it.copy(status = OrderStatus.CANCELLED) else it }
    }
  }

  fun broadcastAnnouncement(message: String) {
    _serverBroadcasts.update { listOf(message) + it.take(5) }
  }
}
