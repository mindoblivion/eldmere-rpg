package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.TabRowDefaults
import androidx.compose.material3.TabRowDefaults.tabIndicatorOffset
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.example.data.local.InventoryItemEntity
import com.example.data.model.AnvilSmithingRecipe
import com.example.data.model.CraftingConfig
import com.example.data.model.FletchingConfig
import com.example.data.model.FletchingLogRecipe
import com.example.data.model.GameCatalog
import com.example.data.model.LeatherCraftingRecipe
import com.example.data.model.SmeltingRecipe
import com.example.data.model.SmithingCategory
import com.example.data.model.SmithingConfig
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

/**
 * Quantity picker helper modal (for "X" amount selection).
 */
@Composable
fun QuantityCustomInputDialog(
  title: String,
  initialValue: Int = 10,
  onConfirm: (Int) -> Unit,
  onDismiss: () -> Unit
) {
  var textVal by remember { mutableStateOf(initialValue.toString()) }
  Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = Modifier
        .width(260.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(GameMediumStone)
        .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
        .padding(14.dp)
    ) {
      Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp)
      ) {
        Text(
          text = title,
          color = GameGold,
          fontSize = 13.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )
        OutlinedTextField(
          value = textVal,
          onValueChange = { textVal = it.filter { ch -> ch.isDigit() }.take(4) },
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
          singleLine = true,
          colors = OutlinedTextFieldDefaults.colors(
            focusedTextColor = GameYellow,
            unfocusedTextColor = Color.White,
            focusedBorderColor = GameGold,
            unfocusedBorderColor = Color(0xFF5D401F),
            focusedContainerColor = Color(0xFF19130C),
            unfocusedContainerColor = Color(0xFF19130C)
          ),
          modifier = Modifier.fillMaxWidth()
        )
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          Button(
            onClick = onDismiss,
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF3E3122)),
            modifier = Modifier.weight(1f)
          ) {
            Text("Cancel", color = GameTextMuted, fontSize = 10.sp, fontFamily = GameFontFamily)
          }
          Button(
            onClick = {
              val amt = textVal.toIntOrNull() ?: 1
              onConfirm(amt.coerceAtLeast(1))
            },
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF5D401F)),
            modifier = Modifier.weight(1f)
          ) {
            Text("Confirm", color = GameYellow, fontSize = 10.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
          }
        }
      }
    }
  }
}

/**
 * Smelting Menu (Furnace): Smelt Bronze, Iron, Steel bars (1 / 5 / X / All).
 */
@Composable
fun SmeltingMenuDialog(
  inventory: List<InventoryItemEntity>,
  smithingLevel: Int,
  onStartSmelting: (recipe: SmeltingRecipe, quantity: Int) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val recipes = SmithingConfig.SMELTING_RECIPES
  var selectedIndex by remember { mutableIntStateOf(0) }
  var showCustomQuantityDialog by remember { mutableStateOf(false) }

  if (showCustomQuantityDialog) {
    QuantityCustomInputDialog(
      title = "Smelt how many?",
      onConfirm = { customAmt ->
        showCustomQuantityDialog = false
        val r = recipes[selectedIndex]
        onStartSmelting(r, customAmt)
        onDismiss()
      },
      onDismiss = { showCustomQuantityDialog = false }
    )
  }

  Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(340.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(GameMediumStone)
        .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
        .padding(12.dp)
    ) {
      Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "🔥 Smelting Furnace",
            color = GameGold,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        Text(
          text = "Choose a metal bar to smelt (1 bar every 4 ticks):",
          color = GameTextParchment,
          fontSize = 9.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )

        LazyColumn(
          modifier = Modifier
            .fillMaxWidth()
            .height(170.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF19130C))
            .border(1.dp, Color(0xFF3E3122), RoundedCornerShape(4.dp))
            .padding(4.dp),
          verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          items(recipes.size) { idx ->
            val recipe = recipes[idx]
            val isSelected = selectedIndex == idx
            val hasLevel = smithingLevel >= recipe.levelRequired

            // Check ores count
            var maxCraftable = 999
            for ((oreId, reqCount) in recipe.requiredOres) {
              val available = inventory.filter { it.itemId == oreId }.sumOf { it.amount.toInt() }
              val craftableFromOre = available / reqCount
              if (craftableFromOre < maxCraftable) maxCraftable = craftableFromOre
            }

            val oresText = recipe.requiredOres.joinToString(" + ") { (id, count) ->
              val name = GameCatalog.getItem(id).name
              if (count > 1) "$count $name" else name
            }

            val isGreyedOut = !hasLevel || maxCraftable == 0

            Row(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(4.dp))
                .background(
                  when {
                    isSelected -> Color(0xFF4A371F)
                    isGreyedOut -> Color(0xFF1B1510)
                    else -> Color(0xFF241B13)
                  }
                )
                .border(
                  1.dp,
                  when {
                    isSelected -> GameGold
                    isGreyedOut -> Color(0xFF2B2016)
                    else -> Color(0xFF382A1B)
                  },
                  RoundedCornerShape(4.dp)
                )
                .clickable { selectedIndex = idx }
                .padding(horizontal = 8.dp, vertical = 6.dp),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
              ) {
                Text(text = recipe.iconEmoji, fontSize = 20.sp)
                Column {
                  Text(
                    text = recipe.barName,
                    color = if (isGreyedOut) Color(0xFF8D7B68) else if (isSelected) GameYellow else GameTextParchment,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                  Text(
                    text = "$oresText • Req Lvl ${recipe.levelRequired}",
                    color = if (!hasLevel) Color(0xFFFF5252) else GameTextMuted,
                    fontSize = 8.sp,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
              }

              Column(horizontalAlignment = Alignment.End) {
                Text(
                  text = "+${recipe.xpAwarded} XP",
                  color = if (isGreyedOut) Color(0xFF6B8088) else GameCyan,
                  fontSize = 9.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
                if (maxCraftable > 0) {
                  Text(
                    text = "Can make: $maxCraftable",
                    color = GameGreen,
                    fontSize = 8.sp,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
              }
            }
          }
        }

        val currentRecipe = recipes[selectedIndex]
        val canSmeltCurrent = smithingLevel >= currentRecipe.levelRequired

        // Quantity action buttons: 1, 5, X, All
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          listOf("1" to 1, "5" to 5, "X" to -1, "All" to 999).forEach { (label, amt) ->
            Button(
              onClick = {
                if (amt == -1) {
                  showCustomQuantityDialog = true
                } else {
                  onStartSmelting(currentRecipe, amt)
                  onDismiss()
                }
              },
              enabled = canSmeltCurrent,
              colors = ButtonDefaults.buttonColors(
                containerColor = Color(0xFF5D401F),
                disabledContainerColor = Color(0xFF261D15)
              ),
              shape = RoundedCornerShape(4.dp),
              modifier = Modifier
                .weight(1f)
                .border(
                  1.dp,
                  if (canSmeltCurrent) GameBorderGold else Color(0xFF382A1B),
                  RoundedCornerShape(4.dp)
                )
            ) {
              Text(
                text = if (label == "All") "Smelt All" else if (label == "X") "Smelt X" else "Smelt $label",
                color = if (canSmeltCurrent) GameYellow else GameTextMuted,
                fontSize = 8.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
              )
            }
          }
        }
      }
    }
  }
}

/**
 * Anvil Smithing Menu: Weapons, Armour, Tools, Other tabs; 1 / 5 / X / All.
 */
@Composable
fun AnvilSmithingMenuDialog(
  inventory: List<InventoryItemEntity>,
  smithingLevel: Int,
  hasHammer: Boolean,
  onStartSmithing: (recipe: AnvilSmithingRecipe, quantity: Int) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedCategoryIndex by remember { mutableIntStateOf(0) }
  var selectedMetalFilter by remember { mutableStateOf("All") } // "All", "Bronze", "Iron", "Steel"
  val categories = listOf(
    SmithingCategory.WEAPONS,
    SmithingCategory.ARMOUR,
    SmithingCategory.TOOLS,
    SmithingCategory.OTHER
  )

  val allRecipes = SmithingConfig.ANVIL_RECIPES
  val categoryRecipes = allRecipes.filter { it.category == categories[selectedCategoryIndex] }
  val filteredRecipes = if (selectedMetalFilter == "All") {
    categoryRecipes
  } else {
    categoryRecipes.filter { it.barName.startsWith(selectedMetalFilter, ignoreCase = true) }
  }

  var selectedRecipeId by remember(selectedCategoryIndex, selectedMetalFilter) {
    mutableStateOf(filteredRecipes.firstOrNull()?.id ?: "")
  }
  var showCustomQuantityDialog by remember { mutableStateOf(false) }

  val activeRecipe = filteredRecipes.find { it.id == selectedRecipeId } ?: filteredRecipes.firstOrNull()

  if (showCustomQuantityDialog && activeRecipe != null) {
    QuantityCustomInputDialog(
      title = "Smith how many?",
      onConfirm = { customAmt ->
        showCustomQuantityDialog = false
        onStartSmithing(activeRecipe, customAmt)
        onDismiss()
      },
      onDismiss = { showCustomQuantityDialog = false }
    )
  }

  Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(350.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(GameMediumStone)
        .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
        .padding(12.dp)
    ) {
      Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "⚒️ Anvil Smithing",
            color = GameGold,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        if (!hasHammer) {
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF381014))
              .border(1.dp, Color(0xFFFF5252), RoundedCornerShape(4.dp))
              .padding(6.dp)
          ) {
            Text(
              text = "⚠️ You need a Hammer in your inventory to smith items on an anvil!",
              color = Color(0xFFFF8A80),
              fontSize = 8.5.sp,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle,
              textAlign = TextAlign.Center
            )
          }
        }

        // Category Tabs: Weapons, Armour, Tools, Other
        TabRow(
          selectedTabIndex = selectedCategoryIndex,
          containerColor = Color(0xFF19130C),
          contentColor = GameGold,
          indicator = { tabPositions ->
            TabRowDefaults.SecondaryIndicator(
              Modifier.tabIndicatorOffset(tabPositions[selectedCategoryIndex]),
              color = GameGold
            )
          },
          divider = {}
        ) {
          categories.forEachIndexed { index, cat ->
            Tab(
              selected = selectedCategoryIndex == index,
              onClick = { selectedCategoryIndex = index },
              text = {
                Text(
                  text = "${cat.iconEmoji} ${cat.displayName}",
                  fontSize = 8.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle,
                  maxLines = 1
                )
              }
            )
          }
        }

        // Metal filter pills: All, Bronze, Iron, Steel
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          listOf("All", "Bronze", "Iron", "Steel").forEach { metal ->
            val isSelected = selectedMetalFilter == metal
            Box(
              modifier = Modifier
                .weight(1f)
                .clip(RoundedCornerShape(3.dp))
                .background(if (isSelected) Color(0xFF4A371F) else Color(0xFF19130C))
                .border(1.dp, if (isSelected) GameGold else Color(0xFF3E3122), RoundedCornerShape(3.dp))
                .clickable { selectedMetalFilter = metal }
                .padding(vertical = 3.dp),
              contentAlignment = Alignment.Center
            ) {
              Text(
                text = metal,
                color = if (isSelected) GameYellow else GameTextMuted,
                fontSize = 8.5.sp,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }
          }
        }

        // Recipes list
        LazyColumn(
          modifier = Modifier
            .fillMaxWidth()
            .height(150.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF19130C))
            .border(1.dp, Color(0xFF3E3122), RoundedCornerShape(4.dp))
            .padding(4.dp),
          verticalArrangement = Arrangement.spacedBy(3.dp)
        ) {
          items(filteredRecipes.size) { idx ->
            val recipe = filteredRecipes[idx]
            val isSelected = selectedRecipeId == recipe.id
            val hasLevel = smithingLevel >= recipe.levelRequired
            val availableBars = inventory.filter { it.itemId == recipe.barId }.sumOf { it.amount.toInt() }
            val hasBars = availableBars >= recipe.barsRequired
            val isGreyedOut = !hasLevel || !hasBars

            Row(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(3.dp))
                .background(
                  when {
                    isSelected -> Color(0xFF4A371F)
                    isGreyedOut -> Color(0xFF1B1510)
                    else -> Color(0xFF241B13)
                  }
                )
                .border(
                  1.dp,
                  when {
                    isSelected -> GameGold
                    isGreyedOut -> Color(0xFF2B2016)
                    else -> Color(0xFF382A1B)
                  },
                  RoundedCornerShape(3.dp)
                )
                .clickable { selectedRecipeId = recipe.id }
                .padding(horizontal = 6.dp, vertical = 4.dp),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                Text(text = recipe.iconEmoji, fontSize = 16.sp)
                Column {
                  Text(
                    text = recipe.productName,
                    color = if (isGreyedOut) Color(0xFF8D7B68) else if (isSelected) GameYellow else GameTextParchment,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                  Text(
                    text = "Requires ${recipe.barsRequired} ${recipe.barName} • Level ${recipe.levelRequired}",
                    color = if (!hasLevel) Color(0xFFFF5252) else if (!hasBars) Color(0xFFFF9800) else GameTextMuted,
                    fontSize = 7.5.sp,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
              }

              Column(horizontalAlignment = Alignment.End) {
                Text(
                  text = "+${recipe.totalXp} XP",
                  color = if (isGreyedOut) Color(0xFF6B8088) else GameCyan,
                  fontSize = 8.5.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
                Text(
                  text = "Bars: $availableBars/${recipe.barsRequired}",
                  color = if (hasBars) GameGreen else Color(0xFFFF8A80),
                  fontSize = 7.5.sp,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              }
            }
          }
        }

        val canForge = hasHammer && activeRecipe != null && smithingLevel >= activeRecipe.levelRequired

        // Action Buttons: 1, 5, X, All
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          listOf("1" to 1, "5" to 5, "X" to -1, "All" to 999).forEach { (label, amt) ->
            Button(
              onClick = {
                if (activeRecipe != null) {
                  if (amt == -1) {
                    showCustomQuantityDialog = true
                  } else {
                    onStartSmithing(activeRecipe, amt)
                    onDismiss()
                  }
                }
              },
              enabled = canForge,
              colors = ButtonDefaults.buttonColors(
                containerColor = Color(0xFF5D401F),
                disabledContainerColor = Color(0xFF261D15)
              ),
              shape = RoundedCornerShape(4.dp),
              modifier = Modifier
                .weight(1f)
                .border(
                  1.dp,
                  if (canForge) GameBorderGold else Color(0xFF382A1B),
                  RoundedCornerShape(4.dp)
                )
            ) {
              Text(
                text = if (label == "All") "Make All" else if (label == "X") "Make X" else "Make $label",
                color = if (canForge) GameYellow else GameTextMuted,
                fontSize = 8.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
              )
            }
          }
        }
      }
    }
  }
}

/**
 * Fletching Menu Dialog (Knife on Logs / Oak Logs):
 * Arrow shafts x15, Shortbow (u), Longbow (u) / Oak shortbow (u), Oak longbow (u)
 */
@Composable
fun FletchingMenuDialog(
  logId: String,
  logName: String,
  fletchingLevel: Int,
  inventory: List<InventoryItemEntity>,
  onStartFletching: (recipe: FletchingLogRecipe, quantity: Int) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val availableLogs = inventory.filter { it.itemId == logId }.sumOf { it.amount.toInt() }
  val recipes = FletchingConfig.LOG_RECIPES.filter { it.logId == logId }
  var selectedIndex by remember { mutableIntStateOf(0) }
  var showCustomQuantityDialog by remember { mutableStateOf(false) }

  val activeRecipe = recipes.getOrNull(selectedIndex) ?: recipes.firstOrNull()

  if (showCustomQuantityDialog && activeRecipe != null) {
    QuantityCustomInputDialog(
      title = "Fletch how many?",
      onConfirm = { customAmt ->
        showCustomQuantityDialog = false
        onStartFletching(activeRecipe, customAmt)
        onDismiss()
      },
      onDismiss = { showCustomQuantityDialog = false }
    )
  }

  Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(330.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(GameMediumStone)
        .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
        .padding(12.dp)
    ) {
      Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "🏹 Fletch $logName",
            color = GameGold,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        Text(
          text = "Choose an item to carve with your knife (Available: $availableLogs logs):",
          color = GameTextParchment,
          fontSize = 9.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )

        LazyColumn(
          modifier = Modifier
            .fillMaxWidth()
            .height(140.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF19130C))
            .border(1.dp, Color(0xFF3E3122), RoundedCornerShape(4.dp))
            .padding(4.dp),
          verticalArrangement = Arrangement.spacedBy(3.dp)
        ) {
          items(recipes.size) { idx ->
            val recipe = recipes[idx]
            val isSelected = selectedIndex == idx
            val hasLevel = fletchingLevel >= recipe.levelRequired
            val isGreyedOut = !hasLevel || availableLogs == 0

            Row(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(3.dp))
                .background(if (isSelected) Color(0xFF4A371F) else Color(0xFF241B13))
                .border(1.dp, if (isSelected) GameGold else Color(0xFF382A1B), RoundedCornerShape(3.dp))
                .clickable { selectedIndex = idx }
                .padding(horizontal = 6.dp, vertical = 5.dp),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                Text(text = recipe.iconEmoji, fontSize = 18.sp)
                Column {
                  Text(
                    text = recipe.productName,
                    color = if (isGreyedOut) Color(0xFF8D7B68) else if (isSelected) GameYellow else GameTextParchment,
                    fontSize = 10.5.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                  Text(
                    text = "Requires Fletching Level ${recipe.levelRequired}",
                    color = if (!hasLevel) Color(0xFFFF5252) else GameTextMuted,
                    fontSize = 8.sp,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
              }

              Text(
                text = "+${recipe.xpAwarded} XP",
                color = if (isGreyedOut) Color(0xFF6B8088) else GameCyan,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }
          }
        }

        val canFletch = activeRecipe != null && fletchingLevel >= activeRecipe.levelRequired && availableLogs > 0

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          listOf("1" to 1, "5" to 5, "X" to -1, "All" to 999).forEach { (label, amt) ->
            Button(
              onClick = {
                if (activeRecipe != null) {
                  if (amt == -1) {
                    showCustomQuantityDialog = true
                  } else {
                    onStartFletching(activeRecipe, amt)
                    onDismiss()
                  }
                }
              },
              enabled = canFletch,
              colors = ButtonDefaults.buttonColors(
                containerColor = Color(0xFF5D401F),
                disabledContainerColor = Color(0xFF261D15)
              ),
              shape = RoundedCornerShape(4.dp),
              modifier = Modifier
                .weight(1f)
                .border(
                  1.dp,
                  if (canFletch) GameBorderGold else Color(0xFF382A1B),
                  RoundedCornerShape(4.dp)
                )
            ) {
              Text(
                text = if (label == "All") "Fletch All" else if (label == "X") "Fletch X" else "Fletch $label",
                color = if (canFletch) GameYellow else GameTextMuted,
                fontSize = 8.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
              )
            }
          }
        }
      }
    }
  }
}

/**
 * Crafting Leather Menu Dialog (Needle & Thread on Leather):
 * Gloves lvl 1 (1 leather), Boots lvl 7 (1 leather), Cowl lvl 9 (1 leather), Body lvl 14 (3 leather), Chaps lvl 18 (2 leather)
 */
@Composable
fun LeatherCraftingMenuDialog(
  inventory: List<InventoryItemEntity>,
  craftingLevel: Int,
  onStartCrafting: (recipe: LeatherCraftingRecipe, quantity: Int) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val availableLeather = inventory.filter { it.itemId == "leather" }.sumOf { it.amount.toInt() }
  val availableThread = inventory.filter { it.itemId == "thread" }.sumOf { it.amount.toInt() }
  val recipes = CraftingConfig.LEATHER_RECIPES
  var selectedIndex by remember { mutableIntStateOf(0) }
  var showCustomQuantityDialog by remember { mutableStateOf(false) }

  val activeRecipe = recipes.getOrNull(selectedIndex) ?: recipes.firstOrNull()

  if (showCustomQuantityDialog && activeRecipe != null) {
    QuantityCustomInputDialog(
      title = "Craft how many?",
      onConfirm = { customAmt ->
        showCustomQuantityDialog = false
        onStartCrafting(activeRecipe, customAmt)
        onDismiss()
      },
      onDismiss = { showCustomQuantityDialog = false }
    )
  }

  Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(340.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(GameMediumStone)
        .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
        .padding(12.dp)
    ) {
      Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "🧵 Craft Leather Armour",
            color = GameGold,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        Text(
          text = "Leather: $availableLeather • Thread: $availableThread (1 thread consumed every 5 items)",
          color = GameTextParchment,
          fontSize = 8.5.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )

        LazyColumn(
          modifier = Modifier
            .fillMaxWidth()
            .height(150.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF19130C))
            .border(1.dp, Color(0xFF3E3122), RoundedCornerShape(4.dp))
            .padding(4.dp),
          verticalArrangement = Arrangement.spacedBy(3.dp)
        ) {
          items(recipes.size) { idx ->
            val recipe = recipes[idx]
            val isSelected = selectedIndex == idx
            val hasLevel = craftingLevel >= recipe.levelRequired
            val hasMaterials = availableLeather >= recipe.leatherRequired && availableThread > 0
            val isGreyedOut = !hasLevel || !hasMaterials

            Row(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(3.dp))
                .background(if (isSelected) Color(0xFF4A371F) else Color(0xFF241B13))
                .border(1.dp, if (isSelected) GameGold else Color(0xFF382A1B), RoundedCornerShape(3.dp))
                .clickable { selectedIndex = idx }
                .padding(horizontal = 6.dp, vertical = 4.dp),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                Text(text = recipe.iconEmoji, fontSize = 16.sp)
                Column {
                  Text(
                    text = recipe.productName,
                    color = if (isGreyedOut) Color(0xFF8D7B68) else if (isSelected) GameYellow else GameTextParchment,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                  Text(
                    text = "${recipe.leatherRequired} Leather • Req Level ${recipe.levelRequired}",
                    color = if (!hasLevel) Color(0xFFFF5252) else if (availableLeather < recipe.leatherRequired) Color(0xFFFF9800) else GameTextMuted,
                    fontSize = 7.5.sp,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
              }

              Text(
                text = "+${recipe.xpAwarded} XP",
                color = if (isGreyedOut) Color(0xFF6B8088) else GameCyan,
                fontSize = 8.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }
          }
        }

        val canCraft = activeRecipe != null && craftingLevel >= activeRecipe.levelRequired && availableLeather >= activeRecipe.leatherRequired && availableThread > 0

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          listOf("1" to 1, "5" to 5, "X" to -1, "All" to 999).forEach { (label, amt) ->
            Button(
              onClick = {
                if (activeRecipe != null) {
                  if (amt == -1) {
                    showCustomQuantityDialog = true
                  } else {
                    onStartCrafting(activeRecipe, amt)
                    onDismiss()
                  }
                }
              },
              enabled = canCraft,
              colors = ButtonDefaults.buttonColors(
                containerColor = Color(0xFF5D401F),
                disabledContainerColor = Color(0xFF261D15)
              ),
              shape = RoundedCornerShape(4.dp),
              modifier = Modifier
                .weight(1f)
                .border(
                  1.dp,
                  if (canCraft) GameBorderGold else Color(0xFF382A1B),
                  RoundedCornerShape(4.dp)
                )
            ) {
              Text(
                text = if (label == "All") "Craft All" else if (label == "X") "Craft X" else "Craft $label",
                color = if (canCraft) GameYellow else GameTextMuted,
                fontSize = 8.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
              )
            }
          }
        }
      }
    }
  }
}

/**
 * Spinning Wheel Menu Dialog (Spin Flax into Bowstrings):
 * Flax -> Bowstring, lvl 10, 15 XP, 3 ticks
 */
@Composable
fun SpinningWheelMenuDialog(
  inventory: List<InventoryItemEntity>,
  craftingLevel: Int,
  onStartSpinning: (quantity: Int) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val availableFlax = inventory.filter { it.itemId == "flax" }.sumOf { it.amount.toInt() }
  val hasLevel = craftingLevel >= 10
  var showCustomQuantityDialog by remember { mutableStateOf(false) }

  if (showCustomQuantityDialog) {
    QuantityCustomInputDialog(
      title = "Spin how much flax?",
      onConfirm = { customAmt ->
        showCustomQuantityDialog = false
        onStartSpinning(customAmt)
        onDismiss()
      },
      onDismiss = { showCustomQuantityDialog = false }
    )
  }

  Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(320.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(GameMediumStone)
        .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
        .padding(12.dp)
    ) {
      Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "🧶 Spinning Wheel",
            color = GameGold,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF19130C))
            .border(1.dp, Color(0xFF3E3122), RoundedCornerShape(4.dp))
            .padding(10.dp)
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
          ) {
            Text(text = "🧶", fontSize = 28.sp)
            Column {
              Text(
                text = "Bowstring",
                color = GameYellow,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
              Text(
                text = "Spin 1 Flax into 1 Bowstring",
                color = GameTextParchment,
                fontSize = 9.sp,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
              Text(
                text = "Requires Crafting Level 10 • +15 XP",
                color = if (!hasLevel) Color(0xFFFF5252) else GameCyan,
                fontSize = 8.5.sp,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
              Text(
                text = "Available Flax: $availableFlax",
                color = if (availableFlax > 0) GameGreen else Color(0xFFFF9800),
                fontSize = 8.5.sp,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }
          }
        }

        val canSpin = hasLevel && availableFlax > 0

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          listOf("1" to 1, "5" to 5, "X" to -1, "All" to 999).forEach { (label, amt) ->
            Button(
              onClick = {
                if (amt == -1) {
                  showCustomQuantityDialog = true
                } else {
                  onStartSpinning(amt)
                  onDismiss()
                }
              },
              enabled = canSpin,
              colors = ButtonDefaults.buttonColors(
                containerColor = Color(0xFF5D401F),
                disabledContainerColor = Color(0xFF261D15)
              ),
              shape = RoundedCornerShape(4.dp),
              modifier = Modifier
                .weight(1f)
                .border(
                  1.dp,
                  if (canSpin) GameBorderGold else Color(0xFF382A1B),
                  RoundedCornerShape(4.dp)
                )
            ) {
              Text(
                text = if (label == "All") "Spin All" else if (label == "X") "Spin X" else "Spin $label",
                color = if (canSpin) GameYellow else GameTextMuted,
                fontSize = 8.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
              )
            }
          }
        }
      }
    }
  }
}
