package com.example.data.model

data class MarketItem(
  val itemId: String,
  val name: String,
  val currentPrice: Long,
  val basePrice: Long,
  val high24h: Long,
  val low24h: Long,
  val change24hPercent: Float,
  val volume24h: Long,
  val priceHistory: List<Long>, // Last 10-15 ticks of prices for sparkline
  val sentiment: MarketSentiment,
  val supply: Int,
  val demand: Int,
  val category: String,
)

enum class MarketSentiment(val label: String, val colorHex: Long) {
  VERY_BULLISH("Very Bullish 🚀", 0xFF00E676),
  BULLISH("Bullish 📈", 0xFF4CAF50),
  NEUTRAL("Stable ⚖️", 0xFFFFD54F),
  BEARISH("Bearish 📉", 0xFFFF7043),
  VERY_BEARISH("Dumping 🔻", 0xFFFF1744),
}

data class PlayerOrder(
  val orderId: Long = System.currentTimeMillis() + (0..999).random(),
  val itemId: String,
  val isBuy: Boolean, // true = Buy, false = Sell
  val quantity: Int,
  val pricePerItem: Long,
  val filledQuantity: Int = 0,
  val status: OrderStatus = OrderStatus.ACTIVE,
  val timestamp: Long = System.currentTimeMillis(),
) {
  val totalPrice: Long get() = quantity * pricePerItem
  val isComplete: Boolean get() = filledQuantity >= quantity
}

enum class OrderStatus {
  ACTIVE,
  FILLED,
  CANCELLED,
}

data class MarketNews(
  val id: Long = System.currentTimeMillis(),
  val headline: String,
  val affectedItemId: String? = null,
  val impactPercent: Float = 0f,
  val isPositive: Boolean = true,
  val timeAgo: String = "Just now",
)
