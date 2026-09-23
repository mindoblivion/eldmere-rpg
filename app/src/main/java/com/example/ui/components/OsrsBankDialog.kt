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
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.text.style.TextOverflow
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
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsFontFamily
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsItemSlotBg
import com.example.ui.theme.OsrsItemSlotBorder
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow
import java.text.NumberFormat
import java.util.Locale

data class BankStoredItem(
  val itemId: String,
  var amount: Long,
  val category: String = "gear" // "gear", "supplies", "runes", "loot"
)

enum class BankWithdrawQuantity(val label: String, val amount: Int) {
  ONE("1", 1),
  FIVE("5", 5),
  TEN("10", 10),
  ALL("All", Int.MAX_VALUE)
}

/**
 * Authentic Old School RuneScape Bank of RuneScape Dialog Interface.
 * Features:
 * - Iconic Stone & Parchment Bank Header with Total Bank Value & capacity.
 * - Category Tabs (All, Gear, Supplies, Runes & Loot).
 * - Live Item Search.
 * - Withdraw quantity selectors (1, 5, 10, All).
 * - Deposit All Inventory & Deposit Gear quick buttons.
 * - Dual Grid: Upper Bank Storage Grid & Lower 28-Slot Player Inventory Grid.
 * - Interactive transfers between Bank and Inventory.
 */
@Composable
fun OsrsBankDialog(
  inventory: List<InventoryItemEntity>,
  playerCoins: Long,
  onDepositItem: (slotIndex: Int, amount: Long) -> Unit,
  onWithdrawItem: (itemId: String, amount: Long) -> Unit,
  onDepositAllInventory: () -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedTab by remember { mutableIntStateOf(0) } // 0: All, 1: Combat, 2: Food/Potions, 3: Runes/Loot
  var withdrawQuantity by remember { mutableStateOf(BankWithdrawQuantity.ONE) }
  var searchQuery by remember { mutableStateOf("") }

  // Initial Bank Storage
  val bankItems = remember {
    mutableStateListOf(
      BankStoredItem("armadyl_godsword", 2, "gear"),
      BankStoredItem("twisted_bow_impact", 1, "gear"),
      BankStoredItem("scythe_of_vitur_overcharged", 1, "gear"),
      BankStoredItem("torva_full_helm", 2, "gear"),
      BankStoredItem("torva_platebody", 1, "gear"),
      BankStoredItem("torva_platelegs", 1, "gear"),
      BankStoredItem("elysian_spirit_shield", 1, "gear"),
      BankStoredItem("dragon_claws_or", 3, "gear"),
      BankStoredItem("infernal_max_cape", 5, "gear"),
      BankStoredItem("super_combat_potion", 45, "supplies"),
      BankStoredItem("saradomin_brew", 120, "supplies"),
      BankStoredItem("prayer_potion", 80, "supplies"),
      BankStoredItem("anglerfish", 250, "supplies"),
      BankStoredItem("cooked_shark", 500, "supplies"),
      BankStoredItem("blood_money", 45000, "loot"),
      BankStoredItem("casket_50m", 8, "loot"),
      BankStoredItem("infernal_shard", 4, "loot"),
      BankStoredItem("dragon_arrows", 5000, "supplies")
    )
  }

  // Filtered Bank Items based on Tab & Search Query
  val filteredBankItems = remember(bankItems.size, selectedTab, searchQuery) {
    bankItems.filter { item ->
      val def = GameCatalog.getItem(item.itemId)
      val matchesTab = when (selectedTab) {
        1 -> item.category == "gear"
        2 -> item.category == "supplies"
        3 -> item.category == "loot"
        else -> true
      }
      val matchesSearch = searchQuery.isBlank() || def.name.contains(searchQuery, ignoreCase = true)
      matchesTab && matchesSearch
    }
  }

  // Calculate Bank Total Value
  val totalBankValue = remember(bankItems.size, playerCoins) {
    var total = playerCoins
    for (b in bankItems) {
      val def = GameCatalog.getItem(b.itemId)
      total += (def.baseValue * b.amount)
    }
    total
  }

  val formattedTotalValue = remember(totalBankValue) {
    NumberFormat.getNumberInstance(Locale.US).format(totalBankValue)
  }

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
        .testTag("osrs_bank_dialog")
    ) {
      Column(
        modifier = Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.SpaceBetween
      ) {
        // --- 1. Bank Header ---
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
              text = "🏦 The Bank of RuneScape",
              color = OsrsGold,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily,
              style = DefaultOsrsTextStyle
            )
            Text(
              text = "(${bankItems.size} / 800 items)",
              color = OsrsTextMuted,
              fontSize = 9.sp,
              fontFamily = OsrsFontFamily
            )
          }

          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Text(
              text = "Value: $formattedTotalValue gp",
              color = OsrsGreen,
              fontSize = 10.5.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily,
              style = DefaultOsrsTextStyle
            )

            IconButton(
              onClick = onDismiss,
              modifier = Modifier
                .size(22.dp)
                .background(Color(0xFF4A1010), RoundedCornerShape(3.dp))
                .border(1.dp, Color(0xFFFF5252), RoundedCornerShape(3.dp))
            ) {
              Icon(
                imageVector = Icons.Default.Close,
                contentDescription = "Close Bank",
                tint = Color.White,
                modifier = Modifier.size(14.dp)
              )
            }
          }
        }

        // --- 2. Bank Category Tabs & Live Search Bar ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 3.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          // Tab Buttons
          Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            val tabs = listOf("All (∞)", "Gear ⚔️", "Supplies 🍲", "Loot 💎")
            tabs.forEachIndexed { idx, label ->
              val isSelected = selectedTab == idx
              Box(
                modifier = Modifier
                  .clip(RoundedCornerShape(4.dp))
                  .background(if (isSelected) Color(0xFF5A4833) else Color(0xFF28211A))
                  .border(1.dp, if (isSelected) OsrsYellow else Color(0xFF42372A), RoundedCornerShape(4.dp))
                  .clickable { selectedTab = idx }
                  .padding(horizontal = 7.dp, vertical = 3.dp)
              ) {
                Text(
                  text = label,
                  color = if (isSelected) OsrsYellow else OsrsTextParchment,
                  fontSize = 9.5.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = OsrsFontFamily
                )
              }
            }
          }

          // Search Field
          Row(
            modifier = Modifier
              .width(130.dp)
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF130F0C))
              .border(1.dp, Color(0xFF3F3428), RoundedCornerShape(4.dp))
              .padding(horizontal = 4.dp, vertical = 2.dp),
            verticalAlignment = Alignment.CenterVertically
          ) {
            Icon(Icons.Default.Search, contentDescription = "Search", tint = OsrsTextMuted, modifier = Modifier.size(12.dp))
            Spacer(modifier = Modifier.width(3.dp))
            BasicTextField(
              value = searchQuery,
              onValueChange = { searchQuery = it },
              singleLine = true,
              textStyle = TextStyle(color = Color.White, fontSize = 9.5.sp, fontFamily = OsrsFontFamily),
              cursorBrush = SolidColor(OsrsYellow),
              modifier = Modifier.fillMaxWidth()
            )
          }
        }

        // --- 3. Upper Bank Storage Vault Grid ---
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .weight(1f)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF120E0B))
            .border(1.dp, Color(0xFF33291F), RoundedCornerShape(4.dp))
            .padding(4.dp)
        ) {
          if (filteredBankItems.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
              Text(
                text = if (searchQuery.isNotBlank()) "No items matching '$searchQuery'" else "No items in this tab",
                color = OsrsTextMuted,
                fontSize = 11.sp,
                fontFamily = OsrsFontFamily
              )
            }
          } else {
            LazyVerticalGrid(
              columns = GridCells.Adaptive(minSize = 44.dp),
              verticalArrangement = Arrangement.spacedBy(3.dp),
              horizontalArrangement = Arrangement.spacedBy(3.dp),
              modifier = Modifier.fillMaxSize()
            ) {
              items(filteredBankItems) { item ->
                val def = GameCatalog.getItem(item.itemId)
                val withdrawAmt = when (withdrawQuantity) {
                  BankWithdrawQuantity.ONE -> 1L
                  BankWithdrawQuantity.FIVE -> 5L.coerceAtMost(item.amount)
                  BankWithdrawQuantity.TEN -> 10L.coerceAtMost(item.amount)
                  BankWithdrawQuantity.ALL -> item.amount
                }

                Box(
                  modifier = Modifier
                    .aspectRatio(1f)
                    .clip(RoundedCornerShape(3.dp))
                    .background(Color(0xFF1F1A15))
                    .border(1.dp, Color(0xFF3B3126), RoundedCornerShape(3.dp))
                    .clickable {
                      // Withdraw to inventory
                      onWithdrawItem(item.itemId, withdrawAmt)
                      if (item.amount <= withdrawAmt) {
                        bankItems.remove(item)
                      } else {
                        item.amount -= withdrawAmt
                      }
                    }
                    .padding(2.dp),
                  contentAlignment = Alignment.Center
                ) {
                  Text(text = def.iconEmoji, fontSize = 18.sp)

                  // Stack Quantity
                  Text(
                    text = formatStackQty(item.amount),
                    color = getStackColor(item.amount),
                    fontSize = 8.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = OsrsFontFamily,
                    style = DefaultOsrsTextStyle,
                    modifier = Modifier.align(Alignment.TopStart)
                  )
                }
              }
            }
          }
        }

        // --- 4. Controls Strip: Quantity (1, 5, 10, All) & Quick Deposit ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          // Quantity Selectors
          Row(
            horizontalArrangement = Arrangement.spacedBy(3.dp),
            verticalAlignment = Alignment.CenterVertically
          ) {
            Text(text = "Qty:", color = OsrsTextParchment, fontSize = 9.sp, fontFamily = OsrsFontFamily)
            BankWithdrawQuantity.values().forEach { qty ->
              val isSelected = withdrawQuantity == qty
              Box(
                modifier = Modifier
                  .clip(RoundedCornerShape(3.dp))
                  .background(if (isSelected) Color(0xFF5A4833) else Color(0xFF261F18))
                  .border(1.dp, if (isSelected) OsrsYellow else Color(0xFF3F3427), RoundedCornerShape(3.dp))
                  .clickable { withdrawQuantity = qty }
                  .padding(horizontal = 6.dp, vertical = 2.dp)
              ) {
                Text(
                  text = qty.label,
                  color = if (isSelected) OsrsYellow else OsrsTextParchment,
                  fontSize = 8.5.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = OsrsFontFamily
                )
              }
            }
          }

          // Deposit All Inventory Button
          Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            Box(
              modifier = Modifier
                .clip(RoundedCornerShape(3.dp))
                .background(Color(0xFF3D2E1F))
                .border(1.dp, OsrsGold, RoundedCornerShape(3.dp))
                .clickable {
                  // Deposit all items into bank
                  inventory.forEach { invItem ->
                    val existing = bankItems.find { it.itemId == invItem.itemId }
                    if (existing != null) {
                      existing.amount += invItem.amount
                    } else {
                      bankItems.add(BankStoredItem(invItem.itemId, invItem.amount))
                    }
                  }
                  onDepositAllInventory()
                }
                .padding(horizontal = 7.dp, vertical = 3.dp)
                .testTag("bank_deposit_all_inventory")
            ) {
              Text(
                text = "🎒 Deposit All",
                color = OsrsYellow,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily
              )
            }
          }
        }

        // --- 5. Lower Player Inventory (28 Slots) Strip for Instant Deposit ---
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF16120F))
            .border(1.dp, Color(0xFF3B3125), RoundedCornerShape(4.dp))
            .padding(4.dp)
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Text(
              text = "🎒 Inventory (${inventory.size}/28) - Tap item to deposit",
              color = OsrsTextParchment,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily
            )
            Text(
              text = "Coins: ${NumberFormat.getNumberInstance(Locale.US).format(playerCoins)} gp",
              color = OsrsGold,
              fontSize = 9.sp,
              fontFamily = OsrsFontFamily
            )
          }

          Spacer(modifier = Modifier.height(3.dp))

          LazyVerticalGrid(
            columns = GridCells.Fixed(14),
            verticalArrangement = Arrangement.spacedBy(2.dp),
            horizontalArrangement = Arrangement.spacedBy(2.dp),
            modifier = Modifier
              .fillMaxWidth()
              .height(56.dp)
          ) {
            items(28) { slotIdx ->
              val invItem = inventory.find { it.slotIndex == slotIdx }
              val def = invItem?.let { GameCatalog.getItem(it.itemId) }

              Box(
                modifier = Modifier
                  .aspectRatio(1f)
                  .clip(RoundedCornerShape(2.dp))
                  .background(if (invItem != null) Color(0xFF221C16) else Color(0xFF14100D))
                  .border(0.8.dp, if (invItem != null) Color(0xFF4A3D2E) else Color(0xFF261F18), RoundedCornerShape(2.dp))
                  .clickable(enabled = invItem != null) {
                    if (invItem != null) {
                      // Deposit into bank
                      val existing = bankItems.find { it.itemId == invItem.itemId }
                      if (existing != null) {
                        existing.amount += invItem.amount
                      } else {
                        bankItems.add(BankStoredItem(invItem.itemId, invItem.amount))
                      }
                      onDepositItem(invItem.slotIndex, invItem.amount)
                    }
                  },
                contentAlignment = Alignment.Center
              ) {
                if (def != null) {
                  Text(text = def.iconEmoji, fontSize = 11.sp)
                  if (invItem.amount > 1) {
                    Text(
                      text = formatStackQty(invItem.amount),
                      color = getStackColor(invItem.amount),
                      fontSize = 6.sp,
                      fontWeight = FontWeight.Bold,
                      fontFamily = OsrsFontFamily,
                      style = DefaultOsrsTextStyle,
                      modifier = Modifier.align(Alignment.TopStart)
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
}

fun formatStackQty(amount: Long): String {
  return when {
    amount >= 10_000_000L -> "${amount / 1_000_000L}M"
    amount >= 100_000L -> "${amount / 1_000L}K"
    amount > 1L -> "$amount"
    else -> ""
  }
}

fun getStackColor(amount: Long): Color {
  return when {
    amount >= 10_000_000L -> Color(0xFF00FF80) // Green
    amount >= 100_000L -> Color.White
    else -> OsrsYellow
  }
}
