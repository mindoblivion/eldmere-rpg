package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.local.InventoryItemEntity
import com.example.data.model.GameCatalog
import com.example.data.model.ItemDefinition
import com.example.ui.theme.DefaultOsrsTextStyle
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsFontFamily
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsHpGreen
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow
import java.text.NumberFormat
import java.util.Locale

data class GeSlotOffer(
  val slotId: Int,
  var isBuy: Boolean = true,
  var itemId: String? = null,
  var quantity: Int = 0,
  var pricePerItem: Long = 0L,
  var completedAmount: Int = 0,
  var isComplete: Boolean = false
)

/**
 * Authentic Old School RuneScape Grand Exchange Dialog.
 * Replicates the classic 8-slot Grand Exchange interface:
 * - 8 Trading Slots (Empty, Buying, Selling, Completed)
 * - Quick Buy / Sell modal
 * - Popular OSRS items catalog (Sharks, Brews, Super Combats, Dragon Darts, Bandos, Armadyl, Torva)
 * - Collect Coins / Collect Items buttons
 */
@Composable
fun OsrsGrandExchangeDialog(
  inventory: List<InventoryItemEntity>,
  playerCoins: Long,
  onBuyItem: (itemId: String, qty: Int, priceEach: Long) -> Unit,
  onSellItem: (slotIndex: Int, qty: Int, priceEach: Long) -> Unit,
  onCollectOffer: (slotId: Int) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val geSlots = remember {
    mutableStateListOf(
      GeSlotOffer(0, isBuy = true, itemId = "cooked_shark", quantity = 100, pricePerItem = 1250L, completedAmount = 100, isComplete = true),
      GeSlotOffer(1, isBuy = false, itemId = "saradomin_brew", quantity = 25, pricePerItem = 8400L, completedAmount = 25, isComplete = true),
      GeSlotOffer(2, isBuy = true, itemId = "super_combat_potion", quantity = 10, pricePerItem = 24000L, completedAmount = 6, isComplete = false),
      GeSlotOffer(3),
      GeSlotOffer(4),
      GeSlotOffer(5),
      GeSlotOffer(6),
      GeSlotOffer(7)
    )
  }

  var selectedSlotForOffer by remember { mutableStateOf<GeSlotOffer?>(null) }
  var isCreatingBuyOffer by remember { mutableStateOf(true) }
  var searchQuery by remember { mutableStateOf("") }

  val popularItems = listOf(
    "cooked_shark", "anglerfish", "super_combat_potion", "saradomin_brew",
    "prayer_potion", "dragon_claws_or", "twisted_bow_impact", "scythe_of_vitur_overcharged",
    "torva_full_helm", "torva_platebody", "torva_platelegs", "elysian_spirit_shield",
    "dragon_arrows", "armadyl_godsword"
  )

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Box(
      modifier = modifier
        .fillMaxWidth(0.92f)
        .fillMaxHeight(0.90f)
        .clip(RoundedCornerShape(8.dp))
        .background(Color(0xFF1B1713))
        .border(2.dp, OsrsBorderGold, RoundedCornerShape(8.dp))
        .border(1.dp, OsrsBorderStone, RoundedCornerShape(7.dp))
        .padding(6.dp)
        .testTag("osrs_grand_exchange_dialog")
    ) {
      Column(
        modifier = Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.SpaceBetween
      ) {
        // --- 1. Header ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF241D17), RoundedCornerShape(4.dp))
            .border(1.dp, Color(0xFF4A3E31), RoundedCornerShape(4.dp))
            .padding(horizontal = 8.dp, vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Text(
              text = "🏛️ Grand Exchange",
              color = OsrsGold,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily,
              style = DefaultOsrsTextStyle
            )
            Text(
              text = "Coins: ${NumberFormat.getNumberInstance(Locale.US).format(playerCoins)} gp",
              color = OsrsGreen,
              fontSize = 10.sp,
              fontFamily = OsrsFontFamily,
              style = DefaultOsrsTextStyle
            )
          }

          IconButton(
            onClick = onDismiss,
            modifier = Modifier
              .size(22.dp)
              .background(Color(0xFF4A1010), RoundedCornerShape(3.dp))
              .border(1.dp, Color(0xFFFF5252), RoundedCornerShape(3.dp))
          ) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White, modifier = Modifier.size(14.dp))
          }
        }

        // --- 2. Main Content: 8 Offer Slots or Buy/Sell Creation Screen ---
        if (selectedSlotForOffer == null) {
          // 8 GE Offer Slots Grid (4x2)
          LazyVerticalGrid(
            columns = GridCells.Fixed(4),
            verticalArrangement = Arrangement.spacedBy(6.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            modifier = Modifier
              .fillMaxWidth()
              .weight(1f)
              .padding(vertical = 6.dp)
          ) {
            items(geSlots) { slot ->
              val def = slot.itemId?.let { GameCatalog.getItem(it) }

              Box(
                modifier = Modifier
                  .height(105.dp)
                  .clip(RoundedCornerShape(4.dp))
                  .background(Color(0xFF14100D))
                  .border(
                    1.dp,
                    if (slot.isComplete) OsrsGreen else if (slot.itemId != null) OsrsOrange else Color(0xFF382F24),
                    RoundedCornerShape(4.dp)
                  )
                  .clickable {
                    if (slot.itemId == null) {
                      selectedSlotForOffer = slot
                    } else if (slot.isComplete) {
                      onCollectOffer(slot.slotId)
                      slot.itemId = null
                      slot.quantity = 0
                      slot.completedAmount = 0
                      slot.isComplete = false
                    }
                  }
                  .padding(4.dp)
              ) {
                if (slot.itemId == null) {
                  // Empty Slot: Buy / Sell buttons
                  Column(
                    modifier = Modifier.fillMaxSize(),
                    verticalArrangement = Arrangement.Center,
                    horizontalAlignment = Alignment.CenterHorizontally
                  ) {
                    Text(text = "Slot ${slot.slotId + 1}", color = OsrsTextMuted, fontSize = 8.5.sp, fontFamily = OsrsFontFamily)
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                      Box(
                        modifier = Modifier
                          .clip(RoundedCornerShape(3.dp))
                          .background(Color(0xFF1A472A))
                          .border(1.dp, OsrsGreen, RoundedCornerShape(3.dp))
                          .clickable {
                            isCreatingBuyOffer = true
                            selectedSlotForOffer = slot
                          }
                          .padding(horizontal = 6.dp, vertical = 3.dp)
                      ) {
                        Text(text = "BUY", color = Color.White, fontSize = 8.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily)
                      }

                      Box(
                        modifier = Modifier
                          .clip(RoundedCornerShape(3.dp))
                          .background(Color(0xFF5E2A14))
                          .border(1.dp, OsrsOrange, RoundedCornerShape(3.dp))
                          .clickable {
                            isCreatingBuyOffer = false
                            selectedSlotForOffer = slot
                          }
                          .padding(horizontal = 6.dp, vertical = 3.dp)
                      ) {
                        Text(text = "SELL", color = Color.White, fontSize = 8.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily)
                      }
                    }
                  }
                } else {
                  // Active / Completed Slot
                  Column(
                    modifier = Modifier.fillMaxSize(),
                    verticalArrangement = Arrangement.SpaceBetween,
                    horizontalAlignment = Alignment.CenterHorizontally
                  ) {
                    Row(
                      modifier = Modifier.fillMaxWidth(),
                      horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                      Text(
                        text = if (slot.isBuy) "BUY" else "SELL",
                        color = if (slot.isBuy) OsrsGreen else OsrsOrange,
                        fontSize = 8.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = OsrsFontFamily
                      )
                      Text(
                        text = if (slot.isComplete) "DONE" else "${(slot.completedAmount * 100) / slot.quantity}%",
                        color = if (slot.isComplete) OsrsGreen else OsrsYellow,
                        fontSize = 8.sp,
                        fontFamily = OsrsFontFamily
                      )
                    }

                    Text(text = def?.iconEmoji ?: "📦", fontSize = 20.sp)

                    Text(
                      text = def?.name ?: "",
                      color = OsrsTextParchment,
                      fontSize = 8.sp,
                      fontWeight = FontWeight.Bold,
                      fontFamily = OsrsFontFamily,
                      maxLines = 1,
                      textAlign = TextAlign.Center
                    )

                    // Progress Bar
                    LinearProgressIndicator(
                      progress = { if (slot.quantity > 0) slot.completedAmount.toFloat() / slot.quantity.toFloat() else 0f },
                      modifier = Modifier
                        .fillMaxWidth()
                        .height(4.dp)
                        .clip(RoundedCornerShape(2.dp)),
                      color = if (slot.isComplete) OsrsGreen else OsrsOrange,
                      trackColor = Color(0xFF261F18)
                    )

                    Text(
                      text = if (slot.isComplete) "Tap to Collect" else "${slot.completedAmount} / ${slot.quantity}",
                      color = if (slot.isComplete) OsrsYellow else OsrsTextMuted,
                      fontSize = 7.5.sp,
                      fontFamily = OsrsFontFamily
                    )
                  }
                }
              }
            }
          }
        } else {
          // --- Buy / Sell Item Selection View ---
          Column(
            modifier = Modifier
              .fillMaxWidth()
              .weight(1f)
              .padding(vertical = 4.dp)
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Text(
                text = if (isCreatingBuyOffer) "🛒 Select Item to Buy" else "📦 Select Inventory Item to Sell",
                color = OsrsGold,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily
              )

              IconButton(onClick = { selectedSlotForOffer = null }, modifier = Modifier.size(18.dp)) {
                Icon(Icons.Default.Close, contentDescription = "Back", tint = OsrsTextMuted)
              }
            }

            if (isCreatingBuyOffer) {
              // Search input
              Row(
                modifier = Modifier
                  .fillMaxWidth()
                  .clip(RoundedCornerShape(4.dp))
                  .background(Color(0xFF130F0C))
                  .border(1.dp, Color(0xFF3F3428), RoundedCornerShape(4.dp))
                  .padding(horizontal = 6.dp, vertical = 3.dp),
                verticalAlignment = Alignment.CenterVertically
              ) {
                Icon(Icons.Default.Search, contentDescription = "Search", tint = OsrsTextMuted, modifier = Modifier.size(12.dp))
                Spacer(modifier = Modifier.width(4.dp))
                BasicTextField(
                  value = searchQuery,
                  onValueChange = { searchQuery = it },
                  singleLine = true,
                  textStyle = TextStyle(color = Color.White, fontSize = 10.sp, fontFamily = OsrsFontFamily),
                  cursorBrush = SolidColor(OsrsYellow),
                  modifier = Modifier.fillMaxWidth()
                )
              }

              Spacer(modifier = Modifier.height(4.dp))

              // Catalog list
              val displayItems = popularItems.filter {
                val d = GameCatalog.getItem(it)
                searchQuery.isBlank() || d.name.contains(searchQuery, ignoreCase = true)
              }

              LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(3.dp)
              ) {
                items(displayItems) { itemId ->
                  val itemDef = GameCatalog.getItem(itemId)
                  Row(
                    modifier = Modifier
                      .fillMaxWidth()
                      .clip(RoundedCornerShape(4.dp))
                      .background(Color(0xFF1F1A15))
                      .border(1.dp, Color(0xFF382E23), RoundedCornerShape(4.dp))
                      .clickable {
                        // Instant purchase of 10 qty
                        val buyQty = 10
                        val cost = itemDef.baseValue * buyQty
                        if (playerCoins >= cost) {
                          selectedSlotForOffer?.let { slot ->
                            slot.isBuy = true
                            slot.itemId = itemId
                            slot.quantity = buyQty
                            slot.pricePerItem = itemDef.baseValue
                            slot.completedAmount = buyQty
                            slot.isComplete = true
                          }
                          onBuyItem(itemId, buyQty, itemDef.baseValue)
                          selectedSlotForOffer = null
                        }
                      }
                      .padding(6.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Row(
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                      Text(text = itemDef.iconEmoji, fontSize = 16.sp)
                      Column {
                        Text(text = itemDef.name, color = OsrsTextParchment, fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily)
                        Text(text = itemDef.tier.label, color = OsrsTextMuted, fontSize = 7.5.sp, fontFamily = OsrsFontFamily)
                      }
                    }

                    Text(
                      text = "${NumberFormat.getNumberInstance(Locale.US).format(itemDef.baseValue)} gp",
                      color = OsrsGold,
                      fontSize = 9.5.sp,
                      fontWeight = FontWeight.Bold,
                      fontFamily = OsrsFontFamily
                    )
                  }
                }
              }
            } else {
              // Sell from inventory
              if (inventory.isEmpty()) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                  Text(text = "You have no items in your inventory to sell.", color = OsrsTextMuted, fontSize = 10.sp, fontFamily = OsrsFontFamily)
                }
              } else {
                LazyColumn(
                  modifier = Modifier.weight(1f),
                  verticalArrangement = Arrangement.spacedBy(3.dp)
                ) {
                  items(inventory) { invItem ->
                    val itemDef = GameCatalog.getItem(invItem.itemId)
                    Row(
                      modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(4.dp))
                        .background(Color(0xFF1F1A15))
                        .border(1.dp, Color(0xFF382E23), RoundedCornerShape(4.dp))
                        .clickable {
                          selectedSlotForOffer?.let { slot ->
                            slot.isBuy = false
                            slot.itemId = invItem.itemId
                            slot.quantity = invItem.amount.toInt()
                            slot.pricePerItem = itemDef.baseValue
                            slot.completedAmount = invItem.amount.toInt()
                            slot.isComplete = true
                          }
                          onSellItem(invItem.slotIndex, invItem.amount.toInt(), itemDef.baseValue)
                          selectedSlotForOffer = null
                        }
                        .padding(6.dp),
                      horizontalArrangement = Arrangement.SpaceBetween,
                      verticalAlignment = Alignment.CenterVertically
                    ) {
                      Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                      ) {
                        Text(text = itemDef.iconEmoji, fontSize = 16.sp)
                        Column {
                          Text(text = "${itemDef.name} (${invItem.amount})", color = OsrsTextParchment, fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily)
                          Text(text = "Guide: ${NumberFormat.getNumberInstance(Locale.US).format(itemDef.baseValue)} gp", color = OsrsTextMuted, fontSize = 7.5.sp, fontFamily = OsrsFontFamily)
                        }
                      }

                      Text(
                        text = "Sell for ${NumberFormat.getNumberInstance(Locale.US).format(itemDef.baseValue * invItem.amount)} gp",
                        color = OsrsGreen,
                        fontSize = 9.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = OsrsFontFamily
                      )
                    }
                  }
                }
              }
            }
          }
        }

        // --- 3. Footer / Help text ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF16120F), RoundedCornerShape(4.dp))
            .border(1.dp, Color(0xFF33291F), RoundedCornerShape(4.dp))
            .padding(horizontal = 8.dp, vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "Grand Exchange guide prices update in real-time.",
            color = OsrsTextMuted,
            fontSize = 8.sp,
            fontFamily = OsrsFontFamily
          )

          Text(
            text = "Collection Box: Available",
            color = OsrsCyan,
            fontSize = 8.sp,
            fontFamily = OsrsFontFamily
          )
        }
      }
    }
  }
}
