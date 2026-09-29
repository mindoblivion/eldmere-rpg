package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Cancel
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.TrendingDown
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.InventoryItemEntity
import com.example.data.model.GameCatalog
import com.example.data.model.MarketItem
import com.example.data.model.MarketNews
import com.example.data.model.MarketSentiment
import com.example.data.model.OrderStatus
import com.example.data.model.PlayerOrder
import com.example.ui.components.MiniPriceChart
import com.example.ui.components.GameBevelBox
import com.example.ui.components.GameButton
import com.example.ui.components.GameItemSlot
import com.example.ui.components.formatGp
import com.example.ui.components.formatGpAbbreviated
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameLightStone
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

@Composable
fun GrandExchangeScreen(
  marketItems: List<MarketItem>,
  playerOrders: List<PlayerOrder>,
  marketNews: List<MarketNews>,
  playerCoins: Long,
  inventory: List<InventoryItemEntity>,
  onPlaceBuyOrder: (itemId: String, qty: Int, price: Long) -> Unit,
  onPlaceSellOrder: (itemId: String, qty: Int, price: Long) -> Unit,
  onInstantBuy: (itemId: String, qty: Int) -> Unit,
  onInstantSell: (itemId: String, qty: Int) -> Unit,
  onCancelOrder: (orderId: Long) -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedTab by remember { mutableIntStateOf(0) } // 0 = Market, 1 = My Orders, 2 = News
  var selectedCategory by remember { mutableStateOf("All") }
  var searchQuery by remember { mutableStateOf("") }
  var tradeModalItem by remember { mutableStateOf<MarketItem?>(null) }

  val categories = listOf("All", "Weapons", "Armor", "Consumables", "Currencies", "Specials")

  val filteredItems = marketItems.filter { item ->
    val matchesCat = selectedCategory == "All" || item.category == selectedCategory
    val matchesSearch = searchQuery.isBlank() || item.name.contains(searchQuery, ignoreCase = true)
    matchesCat && matchesSearch
  }

  Column(
    modifier = modifier
      .fillMaxSize()
      .background(GameDarkStone)
      .padding(8.dp)
  ) {
    // Grand Market Navigation Header Tabs
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(GameMediumStone, RoundedCornerShape(4.dp))
        .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
        .padding(3.dp),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      listOf("🏛️ Live Market", "📜 My Orders (${playerOrders.count { it.status == OrderStatus.ACTIVE }})", "📰 Market News").forEachIndexed { index, title ->
        val isSelected = selectedTab == index
        Box(
          modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(4.dp))
            .background(if (isSelected) GameLightStone else Color.Transparent)
            .border(
              1.dp,
              if (isSelected) GameBorderGold else Color.Transparent,
              RoundedCornerShape(4.dp)
            )
            .clickable { selectedTab = index }
            .padding(vertical = 6.dp),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = title,
            color = if (isSelected) GameYellow else GameTextParchment,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(6.dp))

    when (selectedTab) {
      0 -> {
        // Market Browser
        Column(modifier = Modifier.fillMaxSize()) {
          // Search & Filter
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically
          ) {
            OutlinedTextField(
              value = searchQuery,
              onValueChange = { searchQuery = it },
              placeholder = { Text("Search items...", color = Color.Gray, fontSize = 11.sp) },
              singleLine = true,
              leadingIcon = {
                Icon(Icons.Default.Search, contentDescription = null, tint = GameGold, modifier = Modifier.size(16.dp))
              },
              modifier = Modifier
                .weight(1f)
                .height(44.dp),
              colors = TextFieldDefaults.colors(
                focusedContainerColor = GameMediumStone,
                unfocusedContainerColor = GameMediumStone,
                focusedTextColor = Color.White,
                unfocusedTextColor = Color.White,
                focusedIndicatorColor = GameBorderGold,
                unfocusedIndicatorColor = GameBorderStone
              )
            )
          }

          Spacer(modifier = Modifier.height(6.dp))

          // Category Pills
          LazyRow(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            items(categories) { cat ->
              val isSelected = selectedCategory == cat
              Box(
                modifier = Modifier
                  .clip(RoundedCornerShape(4.dp))
                  .background(if (isSelected) Color(0xFF423522) else GameMediumStone)
                  .border(
                    1.dp,
                    if (isSelected) GameBorderGold else GameBorderStone,
                    RoundedCornerShape(4.dp)
                  )
                  .clickable { selectedCategory = cat }
                  .padding(horizontal = 8.dp, vertical = 4.dp)
              ) {
                Text(
                  text = cat,
                  color = if (isSelected) GameYellow else GameTextMuted,
                  fontSize = 10.sp,
                  fontWeight = FontWeight.Bold
                )
              }
            }
          }

          Spacer(modifier = Modifier.height(6.dp))

          // Items List
          LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            items(filteredItems) { item ->
              val itemDef = GameCatalog.getItem(item.itemId)
              val isPositive = item.change24hPercent >= 0

              Card(
                colors = CardDefaults.cardColors(containerColor = GameMediumStone),
                modifier = Modifier
                  .fillMaxWidth()
                  .border(1.dp, GameBorderStone, RoundedCornerShape(6.dp))
                  .clickable { tradeModalItem = item }
              ) {
                Row(
                  modifier = Modifier
                    .fillMaxWidth()
                    .padding(8.dp),
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  GameItemSlot(item = itemDef)

                  Spacer(modifier = Modifier.width(8.dp))

                  Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                      Text(
                        text = item.name,
                        color = Color.White,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                      )
                    }

                    Spacer(modifier = Modifier.height(2.dp))

                    Row(
                      horizontalArrangement = Arrangement.spacedBy(8.dp),
                      verticalAlignment = Alignment.CenterVertically
                    ) {
                      Text(
                        text = formatGp(item.currentPrice),
                        color = GameYellow,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = GameFontFamily
                      )

                      Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                          imageVector = if (isPositive) Icons.Default.TrendingUp else Icons.Default.TrendingDown,
                          contentDescription = null,
                          tint = if (isPositive) GameGreen else GameRed,
                          modifier = Modifier.size(12.dp)
                        )
                        Spacer(modifier = Modifier.width(2.dp))
                        Text(
                          text = String.format(java.util.Locale.US, "%+.1f%%", item.change24hPercent),
                          color = if (isPositive) GameGreen else GameRed,
                          fontSize = 10.sp,
                          fontWeight = FontWeight.Bold
                        )
                      }
                    }

                    Text(
                      text = "Sentiment: ${item.sentiment.label}",
                      color = Color(item.sentiment.colorHex),
                      fontSize = 9.sp
                    )
                  }

                  Spacer(modifier = Modifier.width(6.dp))

                  // Mini Sparkline Chart
                  MiniPriceChart(
                    prices = item.priceHistory,
                    isPositive = isPositive,
                    modifier = Modifier
                      .width(60.dp)
                      .height(30.dp)
                  )

                  Spacer(modifier = Modifier.width(6.dp))

                  GameButton(
                    text = "Trade",
                    onClick = { tradeModalItem = item },
                    isPrimary = true
                  )
                }
              }
            }
          }
        }
      }

      1 -> {
        // Player Orders
        Column(modifier = Modifier.fillMaxSize()) {
          Text(
            text = "Active Grand Market Order Book",
            color = GameGold,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )

          Spacer(modifier = Modifier.height(6.dp))

          if (playerOrders.isEmpty()) {
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .background(GameMediumStone, RoundedCornerShape(6.dp))
                .border(1.dp, GameBorderStone, RoundedCornerShape(6.dp)),
              contentAlignment = Alignment.Center
            ) {
              Text(
                text = "You have no active orders.\nBrowse the market to place Buy or Sell orders!",
                color = GameTextMuted,
                fontSize = 12.sp,
                textAlign = androidx.compose.ui.text.style.TextAlign.Center
              )
            }
          } else {
            LazyColumn(
              modifier = Modifier.weight(1f),
              verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
              items(playerOrders) { order ->
                val itemDef = GameCatalog.getItem(order.itemId)
                Card(
                  colors = CardDefaults.cardColors(containerColor = GameMediumStone),
                  modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, GameBorderStone, RoundedCornerShape(6.dp))
                ) {
                  Row(
                    modifier = Modifier
                      .fillMaxWidth()
                      .padding(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                  ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                      GameItemSlot(item = itemDef, amount = order.quantity.toLong())
                      Spacer(modifier = Modifier.width(8.dp))
                      Column {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                          Text(
                            text = if (order.isBuy) "BUY" else "SELL",
                            color = if (order.isBuy) GameGreen else GameOrange,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Black
                          )
                          Spacer(modifier = Modifier.width(4.dp))
                          Text(
                            text = itemDef.name,
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                          )
                        }
                        Text(
                          text = "${order.filledQuantity}/${order.quantity} filled @ ${formatGp(order.pricePerItem)}",
                          color = GameYellow,
                          fontSize = 10.sp
                        )
                        Text(
                          text = "Status: ${order.status}",
                          color = when (order.status) {
                            OrderStatus.FILLED -> GameGreen
                            OrderStatus.ACTIVE -> GameCyan
                            OrderStatus.CANCELLED -> GameRed
                          },
                          fontSize = 10.sp,
                          fontWeight = FontWeight.Bold
                        )
                      }
                    }

                    if (order.status == OrderStatus.ACTIVE) {
                      GameButton(
                        text = "Cancel",
                        onClick = { onCancelOrder(order.orderId) }
                      )
                    } else if (order.status == OrderStatus.FILLED) {
                      Icon(
                        Icons.Default.CheckCircle,
                        contentDescription = "Filled",
                        tint = GameGreen,
                        modifier = Modifier.size(20.dp)
                      )
                    }
                  }
                }
              }
            }
          }
        }
      }

      2 -> {
        // Market News & Economic Events
        Column(modifier = Modifier.fillMaxSize()) {
          Text(
            text = "Grand Market News & Economic Catalysts",
            color = GameGold,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )

          Spacer(modifier = Modifier.height(6.dp))

          LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            items(marketNews) { news ->
              Card(
                colors = CardDefaults.cardColors(containerColor = GameMediumStone),
                modifier = Modifier
                  .fillMaxWidth()
                  .border(1.dp, GameBorderStone, RoundedCornerShape(6.dp))
              ) {
                Row(
                  modifier = Modifier
                    .fillMaxWidth()
                    .padding(10.dp),
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Text(
                    text = if (news.isPositive) "📈" else "📉",
                    fontSize = 22.sp
                  )
                  Spacer(modifier = Modifier.width(8.dp))
                  Column {
                    Text(
                      text = news.headline,
                      color = if (news.isPositive) GameYellow else Color.White,
                      fontSize = 11.sp,
                      fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                      text = "${if (news.impactPercent >= 0) "+" else ""}${String.format(java.util.Locale.US, "%.1f", news.impactPercent)}% Projected Impact • ${news.timeAgo}",
                      color = if (news.isPositive) GameGreen else GameRed,
                      fontSize = 10.sp
                    )
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  // Trade Modal (Buy / Sell / Limit Order)
  tradeModalItem?.let { marketItem ->
    val itemDef = GameCatalog.getItem(marketItem.itemId)
    var tradeMode by remember { mutableIntStateOf(0) } // 0 = Buy, 1 = Sell
    var quantityText by remember { mutableStateOf("1") }
    var priceText by remember { mutableStateOf(marketItem.currentPrice.toString()) }

    val parsedQty = quantityText.toIntOrNull() ?: 1
    val parsedPrice = priceText.toLongOrNull() ?: marketItem.currentPrice
    val totalCost = parsedQty * parsedPrice

    // Check player inventory amount for selling
    val playerOwnedQty = inventory.filter { it.itemId == marketItem.itemId }.sumOf { it.amount }

    AlertDialog(
      onDismissRequest = { tradeModalItem = null },
      title = {
        Row(verticalAlignment = Alignment.CenterVertically) {
          Text(text = itemDef.iconEmoji, fontSize = 24.sp)
          Spacer(modifier = Modifier.width(8.dp))
          Column {
            Text(
              text = itemDef.name,
              color = GameGold,
              fontSize = 14.sp,
              fontWeight = FontWeight.Bold
            )
            Text(
              text = "Market Price: ${formatGp(marketItem.currentPrice)}",
              color = GameYellow,
              fontSize = 11.sp
            )
          }
        }
      },
      text = {
        Column(
          modifier = Modifier.fillMaxWidth(),
          verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          // Buy / Sell Selector
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .background(GameMediumStone, RoundedCornerShape(4.dp))
              .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
              .padding(2.dp)
          ) {
            Box(
              modifier = Modifier
                .weight(1f)
                .clip(RoundedCornerShape(4.dp))
                .background(if (tradeMode == 0) GameGreen.copy(alpha = 0.3f) else Color.Transparent)
                .clickable { tradeMode = 0 }
                .padding(vertical = 6.dp),
              contentAlignment = Alignment.Center
            ) {
              Text(
                text = "Buy Order",
                color = if (tradeMode == 0) GameGreen else GameTextMuted,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold
              )
            }

            Box(
              modifier = Modifier
                .weight(1f)
                .clip(RoundedCornerShape(4.dp))
                .background(if (tradeMode == 1) GameOrange.copy(alpha = 0.3f) else Color.Transparent)
                .clickable { tradeMode = 1 }
                .padding(vertical = 6.dp),
              contentAlignment = Alignment.Center
            ) {
              Text(
                text = "Sell Order (Owned: $playerOwnedQty)",
                color = if (tradeMode == 1) GameOrange else GameTextMuted,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold
              )
            }
          }

          // Quantity Input
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
            verticalAlignment = Alignment.CenterVertically
          ) {
            OutlinedTextField(
              value = quantityText,
              onValueChange = { quantityText = it },
              label = { Text("Quantity", fontSize = 10.sp) },
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
              modifier = Modifier.weight(1f),
              colors = TextFieldDefaults.colors(
                focusedContainerColor = GameMediumStone,
                unfocusedContainerColor = GameMediumStone,
                focusedTextColor = Color.White,
                unfocusedTextColor = Color.White
              )
            )

            GameButton(text = "+1", onClick = { quantityText = ((quantityText.toIntOrNull() ?: 0) + 1).toString() })
            GameButton(text = "+5", onClick = { quantityText = ((quantityText.toIntOrNull() ?: 0) + 5).toString() })
            if (tradeMode == 1 && playerOwnedQty > 0) {
              GameButton(text = "All", onClick = { quantityText = playerOwnedQty.toString() })
            }
          }

          // Price Input
          OutlinedTextField(
            value = priceText,
            onValueChange = { priceText = it },
            label = { Text("Price per item (GP)", fontSize = 10.sp) },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
            modifier = Modifier.fillMaxWidth(),
            colors = TextFieldDefaults.colors(
              focusedContainerColor = GameMediumStone,
              unfocusedContainerColor = GameMediumStone,
              focusedTextColor = Color.White,
              unfocusedTextColor = Color.White
            )
          )

          // Summary
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .background(Color(0xFF14120E), RoundedCornerShape(4.dp))
              .padding(8.dp)
          ) {
            Column {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
              ) {
                Text(text = "Total Value:", color = GameTextMuted, fontSize = 11.sp)
                Text(text = formatGp(totalCost), color = GameYellow, fontSize = 11.sp, fontWeight = FontWeight.Bold)
              }
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
              ) {
                Text(text = "Your Gold:", color = GameTextMuted, fontSize = 11.sp)
                Text(text = formatGp(playerCoins), color = GameGreen, fontSize = 11.sp)
              }
            }
          }

          // Action Buttons
          if (tradeMode == 0) {
            // Buy Actions
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
              GameButton(
                text = "⚡ Instant Buy",
                onClick = {
                  onInstantBuy(marketItem.itemId, parsedQty)
                  tradeModalItem = null
                },
                modifier = Modifier.weight(1f),
                isPrimary = true
              )
              GameButton(
                text = "Limit Order",
                onClick = {
                  onPlaceBuyOrder(marketItem.itemId, parsedQty, parsedPrice)
                  tradeModalItem = null
                },
                modifier = Modifier.weight(1f)
              )
            }
          } else {
            // Sell Actions
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
              GameButton(
                text = "⚡ Instant Sell",
                onClick = {
                  onInstantSell(marketItem.itemId, parsedQty)
                  tradeModalItem = null
                },
                modifier = Modifier.weight(1f),
                enabled = playerOwnedQty >= parsedQty,
                isPrimary = true
              )
              GameButton(
                text = "List on GE",
                onClick = {
                  onPlaceSellOrder(marketItem.itemId, parsedQty, parsedPrice)
                  tradeModalItem = null
                },
                modifier = Modifier.weight(1f),
                enabled = playerOwnedQty >= parsedQty
              )
            }
          }
        }
      },
      confirmButton = {
        GameButton(text = "Close", onClick = { tradeModalItem = null })
      },
      containerColor = GameDarkStone
    )
  }
}
