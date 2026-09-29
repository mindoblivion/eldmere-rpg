package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.local.InventoryItemEntity
import com.example.data.model.GameCatalog
import com.example.data.model.ItemDefinition
import com.example.ui.theme.*
import java.text.NumberFormat
import java.util.Locale

data class ShopItemInfo(
  val itemId: String,
  val costGp: Long,
  val initialStock: Int = 100
)

@Composable
fun ShopDialog(
  shopName: String,
  shopItems: List<ShopItemInfo>,
  playerInventory: List<InventoryItemEntity>,
  onBuyItem: (itemId: String, costGp: Long, amount: Long) -> Unit,
  onSellItem: (itemId: String, rewardGp: Long, amount: Long) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedShopItem by remember { mutableStateOf<ShopItemInfo?>(shopItems.firstOrNull()) }
  var selectedInventoryItem by remember { mutableStateOf<InventoryItemEntity?>(null) }
  var activeTab by remember { mutableStateOf("Buy") } // "Buy" or "Sell"

  val playerCoins = remember(playerInventory) {
    playerInventory.find { it.itemId == "coins" }?.amount ?: 0L
  }

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Box(
      modifier = modifier
        .fillMaxWidth(0.92f)
        .fillMaxHeight(0.88f)
        .clip(RoundedCornerShape(8.dp))
        .background(Color(0xFF1B1713))
        .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
        .border(1.dp, GameBorderStone, RoundedCornerShape(7.dp))
        .padding(8.dp)
        .testTag("game_shop_dialog")
    ) {
      Column(
        modifier = Modifier.fillMaxSize()
      ) {
        // --- Header Banner ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF241D17), RoundedCornerShape(4.dp))
            .border(1.dp, Color(0xFF4A3E31), RoundedCornerShape(4.dp))
            .padding(horizontal = 8.dp, vertical = 6.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Column {
            Text(
              text = "🛒 $shopName",
              color = GameGold,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
            Text(
              text = "Your Gold: ${formatGp(playerCoins)}",
              color = GameYellow,
              fontSize = 10.sp,
              fontFamily = GameFontFamily
            )
          }

          Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
          ) {
            // Tab switchers
            Box(
              modifier = Modifier
                .background(if (activeTab == "Buy") Color(0xFF433221) else Color(0xFF2A1F13), RoundedCornerShape(3.dp))
                .border(1.dp, if (activeTab == "Buy") GameGold else Color(0xFF4A3E31), RoundedCornerShape(3.dp))
                .clickable { activeTab = "Buy"; selectedInventoryItem = null }
                .padding(horizontal = 8.dp, vertical = 3.dp)
            ) {
              Text("Shop Stock", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily)
            }
            Box(
              modifier = Modifier
                .background(if (activeTab == "Sell") Color(0xFF433221) else Color(0xFF2A1F13), RoundedCornerShape(3.dp))
                .border(1.dp, if (activeTab == "Sell") GameGold else Color(0xFF4A3E31), RoundedCornerShape(3.dp))
                .clickable { activeTab = "Sell"; selectedShopItem = null }
                .padding(horizontal = 8.dp, vertical = 3.dp)
            ) {
              Text("Sell Items", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily)
            }

            IconButton(
              onClick = onDismiss,
              modifier = Modifier
                .size(24.dp)
                .background(Color(0xFF4A1010), RoundedCornerShape(4.dp))
                .border(1.dp, Color(0xFFFF5252), RoundedCornerShape(4.dp))
            ) {
              Icon(Icons.Default.Close, contentDescription = "Close Shop", tint = Color.White, modifier = Modifier.size(14.dp))
            }
          }
        }

        Spacer(modifier = Modifier.height(6.dp))

        // --- Main Shop Area Split ---
        Row(
          modifier = Modifier
            .weight(1f)
            .fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          // LEFT PANEL: Selection Grid
          Box(
            modifier = Modifier
              .weight(1.3f)
              .fillMaxHeight()
              .background(Color(0xFF0D0B0A), RoundedCornerShape(4.dp))
              .border(1.dp, Color(0xFF332A22), RoundedCornerShape(4.dp))
              .padding(6.dp)
          ) {
            if (activeTab == "Buy") {
              LazyVerticalGrid(
                columns = GridCells.Adaptive(minSize = 64.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                items(shopItems) { sItem ->
                  val def = GameCatalog.getItem(sItem.itemId)
                  val isSelected = selectedShopItem?.itemId == sItem.itemId
                  Box(
                    modifier = Modifier
                      .aspectRatio(1f)
                      .background(if (isSelected) Color(0xFF44331B) else GameItemSlotBg, RoundedCornerShape(4.dp))
                      .border(1.dp, if (isSelected) GameGold else GameItemSlotBorder, RoundedCornerShape(4.dp))
                      .clickable { selectedShopItem = sItem }
                      .padding(4.dp),
                    contentAlignment = Alignment.Center
                  ) {
                    Column(
                      horizontalAlignment = Alignment.CenterHorizontally,
                      verticalArrangement = Arrangement.SpaceBetween,
                      modifier = Modifier.fillMaxSize()
                    ) {
                      Text(
                        text = def.iconEmoji,
                        fontSize = 20.sp
                      )
                      Text(
                        text = def.name,
                        color = GameTextParchment,
                        fontSize = 7.5.sp,
                        textAlign = TextAlign.Center,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        fontFamily = GameFontFamily
                      )
                      Text(
                        text = "${formatGp(sItem.costGp)}",
                        color = GameYellow,
                        fontSize = 7.sp,
                        fontFamily = GameFontFamily
                      )
                    }
                  }
                }
              }
            } else {
              // Sell Screen: Grid of Player Inventory Items (excluding coins)
              val sellableInventory = playerInventory.filter { it.itemId != "coins" }
              if (sellableInventory.isEmpty()) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                  Text(
                    "You have no items to sell.",
                    color = GameTextMuted,
                    fontSize = 11.sp,
                    fontFamily = GameFontFamily
                  )
                }
              } else {
                LazyVerticalGrid(
                  columns = GridCells.Adaptive(minSize = 64.dp),
                  horizontalArrangement = Arrangement.spacedBy(6.dp),
                  verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                  items(sellableInventory) { pItem ->
                    val def = GameCatalog.getItem(pItem.itemId)
                    val isSelected = selectedInventoryItem?.slotIndex == pItem.slotIndex
                    val sellValue = (def.baseValue * 0.4f).coerceAtLeast(5f).toLong()
                    Box(
                      modifier = Modifier
                        .aspectRatio(1f)
                        .background(if (isSelected) Color(0xFF44331B) else GameItemSlotBg, RoundedCornerShape(4.dp))
                        .border(1.dp, if (isSelected) GameGold else GameItemSlotBorder, RoundedCornerShape(4.dp))
                        .clickable { selectedInventoryItem = pItem }
                        .padding(4.dp),
                      contentAlignment = Alignment.Center
                    ) {
                      Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxSize()
                      ) {
                        Text(
                          text = def.iconEmoji,
                          fontSize = 20.sp
                        )
                        Text(
                          text = "${pItem.amount}x ${def.name}",
                          color = GameTextParchment,
                          fontSize = 7.5.sp,
                          textAlign = TextAlign.Center,
                          maxLines = 1,
                          overflow = TextOverflow.Ellipsis,
                          fontFamily = GameFontFamily
                        )
                        Text(
                          text = "Value: ${formatGp(sellValue)}",
                          color = GameGreen,
                          fontSize = 7.sp,
                          fontFamily = GameFontFamily
                        )
                      }
                    }
                  }
                }
              }
            }
          }

          // RIGHT PANEL: Actions and Details
          Box(
            modifier = Modifier
              .weight(0.7f)
              .fillMaxHeight()
              .background(Color(0xFF221A15), RoundedCornerShape(4.dp))
              .border(1.dp, Color(0xFF4A3C2F), RoundedCornerShape(4.dp))
              .padding(8.dp)
          ) {
            Column(
              modifier = Modifier.fillMaxSize(),
              verticalArrangement = Arrangement.SpaceBetween,
              horizontalAlignment = Alignment.CenterHorizontally
            ) {
              if (activeTab == "Buy" && selectedShopItem != null) {
                val sItem = selectedShopItem!!
                val def = GameCatalog.getItem(sItem.itemId)
                Column(
                  horizontalAlignment = Alignment.CenterHorizontally,
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Box(
                    modifier = Modifier
                      .size(56.dp)
                      .background(Color(0xFF140E0B), CircleShape)
                      .border(1.dp, GameGold, CircleShape),
                    contentAlignment = Alignment.Center
                  ) {
                    Text(def.iconEmoji, fontSize = 28.sp)
                  }
                  Spacer(modifier = Modifier.height(4.dp))
                  Text(
                    text = def.name,
                    color = GameGold,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    textAlign = TextAlign.Center
                  )
                  Text(
                    text = def.examine,
                    color = GameTextParchment,
                    fontSize = 8.sp,
                    fontFamily = GameFontFamily,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(horizontal = 4.dp)
                  )
                  Spacer(modifier = Modifier.height(6.dp))
                  Text(
                    text = "Price: ${formatGp(sItem.costGp)} GP",
                    color = GameYellow,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily
                  )
                }

                Column(
                  modifier = Modifier.fillMaxWidth(),
                  verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                  Text(
                    text = "Transaction Quantity",
                    color = GameTextMuted,
                    fontSize = 8.sp,
                    fontFamily = GameFontFamily,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth()
                  )
                  listOf(1L, 5L, 10L, 50L).forEach { qty ->
                    val totalCost = sItem.costGp * qty
                    val canAfford = playerCoins >= totalCost
                    Box(
                      modifier = Modifier
                        .fillMaxWidth()
                        .background(if (canAfford) Color(0xFF38691A) else Color(0xFF4A1E14), RoundedCornerShape(3.dp))
                        .border(1.dp, if (canAfford) GameGreen else GameRed, RoundedCornerShape(3.dp))
                        .clickable(enabled = canAfford) {
                          onBuyItem(sItem.itemId, totalCost, qty)
                        }
                        .padding(vertical = 4.dp),
                      contentAlignment = Alignment.Center
                    ) {
                      Text(
                        text = "Buy $qty for ${formatGp(totalCost)} GP",
                        color = Color.White,
                        fontSize = 8.5.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = GameFontFamily
                      )
                    }
                  }
                }
              } else if (activeTab == "Sell" && selectedInventoryItem != null) {
                val pItem = selectedInventoryItem!!
                val def = GameCatalog.getItem(pItem.itemId)
                val sellValuePerItem = (def.baseValue * 0.4f).coerceAtLeast(5f).toLong()
                Column(
                  horizontalAlignment = Alignment.CenterHorizontally,
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Box(
                    modifier = Modifier
                      .size(56.dp)
                      .background(Color(0xFF140E0B), CircleShape)
                      .border(1.dp, GameGold, CircleShape),
                    contentAlignment = Alignment.Center
                  ) {
                    Text(def.iconEmoji, fontSize = 28.sp)
                  }
                  Spacer(modifier = Modifier.height(4.dp))
                  Text(
                    text = def.name,
                    color = GameGold,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    textAlign = TextAlign.Center
                  )
                  Text(
                    text = "Inventory Count: ${pItem.amount}",
                    color = GameTextParchment,
                    fontSize = 8.5.sp,
                    fontFamily = GameFontFamily
                  )
                  Spacer(modifier = Modifier.height(6.dp))
                  Text(
                    text = "Sell Price: ${formatGp(sellValuePerItem)} GP each",
                    color = GameGreen,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily
                  )
                }

                Column(
                  modifier = Modifier.fillMaxWidth(),
                  verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                  Text(
                    text = "Sell Quantity",
                    color = GameTextMuted,
                    fontSize = 8.sp,
                    fontFamily = GameFontFamily,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth()
                  )
                  listOf(1L, 5L, 10L, pItem.amount).forEach { qty ->
                    if (qty <= pItem.amount && qty > 0) {
                      val totalPayout = sellValuePerItem * qty
                      Box(
                        modifier = Modifier
                          .fillMaxWidth()
                          .background(Color(0xFF2C4A70), RoundedCornerShape(3.dp))
                          .border(1.dp, GameCyan, RoundedCornerShape(3.dp))
                          .clickable {
                            onSellItem(pItem.itemId, totalPayout, qty)
                          }
                          .padding(vertical = 4.dp),
                        contentAlignment = Alignment.Center
                      ) {
                        Text(
                          text = "Sell $qty for +${formatGp(totalPayout)} GP",
                          color = Color.White,
                          fontSize = 8.5.sp,
                          fontWeight = FontWeight.Bold,
                          fontFamily = GameFontFamily
                        )
                      }
                    }
                  }
                }
              } else {
                Box(
                  modifier = Modifier.fillMaxSize(),
                  contentAlignment = Alignment.Center
                ) {
                  Text(
                    text = "Select an item to view transaction options.",
                    color = GameTextMuted,
                    fontSize = 9.sp,
                    fontFamily = GameFontFamily,
                    textAlign = TextAlign.Center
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
