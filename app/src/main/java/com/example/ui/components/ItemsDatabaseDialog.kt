package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddShoppingCart
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Sort
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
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
import com.example.data.local.ItemCatalogEntity
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameDropShadow
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameHpRed
import com.example.ui.theme.GameLightStone
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameSpecOrange
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow
import com.example.util.SoundManager

enum class ItemDbCategory(val label: String, val icon: String) {
  ALL("All Items", "📦"),
  WEAPONS("Weapons", "⚔️"),
  ARMOR("Armor", "🛡️"),
  CONSUMABLES("Food & Pots", "🧪"),
  RUNES("Runes & Magic", "🔮"),
  RESOURCES("Resources", "⛏️"),
  SPECIALS("Mythic & Boss", "👑")
}

enum class ItemDbSort(val label: String) {
  VALUE_HIGH("Value: High → Low"),
  VALUE_LOW("Value: Low → High"),
  NAME_AZ("Name: A → Z"),
  ATTACK_BONUS("Combat Attack")
}

/**
 * Items Database & Encyclopedia Dialog.
 * Displays every single item stored in the local Room database (item_catalog).
 * Provides category filters, tier filters, live keyword search, combat stat comparisons,
 * examine text inspection, and test item spawning directly to the player's inventory.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ItemsDatabaseDialog(
  items: List<ItemCatalogEntity>,
  onSpawnItem: (itemId: String, quantity: Long) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  var searchQuery by remember { mutableStateOf("") }
  var selectedCategory by remember { mutableStateOf(ItemDbCategory.ALL) }
  var selectedTier by remember { mutableStateOf<String?>(null) }
  var selectedSort by remember { mutableStateOf(ItemDbSort.VALUE_HIGH) }
  var selectedItem by remember(items) { mutableStateOf<ItemCatalogEntity?>(items.firstOrNull()) }
  var spawnFeedbackMessage by remember { mutableStateOf<String?>(null) }

  // Filter items
  val filteredItems = remember(items, searchQuery, selectedCategory, selectedTier, selectedSort) {
    items.filter { item ->
      val matchesSearch = searchQuery.isBlank() ||
        item.name.contains(searchQuery, ignoreCase = true) ||
        item.id.contains(searchQuery, ignoreCase = true) ||
        item.examine.contains(searchQuery, ignoreCase = true)

      val matchesCategory = when (selectedCategory) {
        ItemDbCategory.ALL -> true
        ItemDbCategory.WEAPONS -> item.slotName == "WEAPON"
        ItemDbCategory.ARMOR -> item.isEquippable && item.slotName != "WEAPON" && item.slotName != "AMMO"
        ItemDbCategory.CONSUMABLES -> item.isConsumable || item.healAmount > 0 || item.prayerRestore > 0
        ItemDbCategory.RUNES -> item.id.endsWith("_mana") || item.slotName == "AMMO" || item.id.contains("spell")
        ItemDbCategory.RESOURCES -> item.id.endsWith("_ore") || item.id.endsWith("_bar") ||
          item.id.endsWith("_logs") || item.id.startsWith("raw_") || item.id.contains("pickaxe") ||
          item.id.contains("axe") || item.id == "tinderbox" || item.id == "hammer" || item.id == "chisel"
        ItemDbCategory.SPECIALS -> item.tierName.contains("MYTHIC", ignoreCase = true) ||
          item.tierName.contains("LEGENDARY", ignoreCase = true) || item.isMysteryBox
      }

      val matchesTier = selectedTier == null || item.tierName.equals(selectedTier, ignoreCase = true)

      matchesSearch && matchesCategory && matchesTier
    }.sortedWith { a, b ->
      when (selectedSort) {
        ItemDbSort.VALUE_HIGH -> b.baseValue.compareTo(a.baseValue)
        ItemDbSort.VALUE_LOW -> a.baseValue.compareTo(b.baseValue)
        ItemDbSort.NAME_AZ -> a.name.compareTo(b.name, ignoreCase = true)
        ItemDbSort.ATTACK_BONUS -> b.attackBonus.compareTo(a.attackBonus)
      }
    }
  }

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Box(
      modifier = modifier
        .fillMaxSize()
        .background(Color(0xD90C0A08))
        .padding(horizontal = 12.dp, vertical = 8.dp),
      contentAlignment = Alignment.Center
    ) {
      Box(
        modifier = Modifier
          .fillMaxWidth(0.96f)
          .fillMaxHeight(0.94f)
          .clip(RoundedCornerShape(8.dp))
          .background(GameDarkStone)
          .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
          .padding(8.dp)
      ) {
        Column(modifier = Modifier.fillMaxSize()) {
          // --- HEADER BAR ---
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .clip(RoundedCornerShape(4.dp))
              .background(GameMediumStone)
              .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
              .padding(horizontal = 10.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
              Text(
                text = "📜 In-Game Items Database",
                color = GameGold,
                fontSize = 13.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
              // Total items count & Room DB sync badge
              Row(
                modifier = Modifier
                  .clip(RoundedCornerShape(4.dp))
                  .background(Color(0xFF1B2A1E))
                  .border(0.8.dp, GameGreen, RoundedCornerShape(4.dp))
                  .padding(horizontal = 6.dp, vertical = 2.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp)
              ) {
                Box(
                  modifier = Modifier
                    .size(6.dp)
                    .clip(CircleShape)
                    .background(GameGreen)
                )
                Text(
                  text = "${items.size} Items Room Database Populated",
                  color = GameGreen,
                  fontSize = 8.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              }
            }

            IconButton(
              onClick = {
                SoundManager.playSound(SoundManager.SoundEffect.CLICK)
                onDismiss()
              },
              modifier = Modifier.size(24.dp)
            ) {
              Icon(
                imageVector = Icons.Default.Close,
                contentDescription = "Close Database",
                tint = GameTextMuted,
                modifier = Modifier.size(16.dp)
              )
            }
          }

          Spacer(modifier = Modifier.height(6.dp))

          // --- SEARCH & CONTROLS ROW ---
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
          ) {
            // Search field
            OutlinedTextField(
              value = searchQuery,
              onValueChange = { searchQuery = it },
              placeholder = {
                Text(
                  text = "Search by item name, id, or examine text...",
                  color = GameTextMuted,
                  fontSize = 9.sp,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              },
              leadingIcon = {
                Icon(
                  imageVector = Icons.Default.Search,
                  contentDescription = "Search",
                  tint = GameGold,
                  modifier = Modifier.size(14.dp)
                )
              },
              trailingIcon = {
                if (searchQuery.isNotEmpty()) {
                  IconButton(
                    onClick = { searchQuery = "" },
                    modifier = Modifier.size(18.dp)
                  ) {
                    Icon(
                      imageVector = Icons.Default.Close,
                      contentDescription = "Clear Search",
                      tint = GameTextMuted,
                      modifier = Modifier.size(12.dp)
                    )
                  }
                }
              },
              singleLine = true,
              colors = OutlinedTextFieldDefaults.colors(
                focusedTextColor = GameYellow,
                unfocusedTextColor = GameTextParchment,
                focusedBorderColor = GameGold,
                unfocusedBorderColor = GameBorderStone,
                focusedContainerColor = Color(0xFF14120E),
                unfocusedContainerColor = Color(0xFF14120E)
              ),
              modifier = Modifier
                .weight(1f)
                .height(38.dp)
                .testTag("item_db_search_input")
            )

            // Sort Toggle Button
            Row(
              modifier = Modifier
                .height(38.dp)
                .clip(RoundedCornerShape(4.dp))
                .background(Color(0xFF221A12))
                .border(0.8.dp, GameBorderGold, RoundedCornerShape(4.dp))
                .clickable {
                  val values = ItemDbSort.values()
                  val nextIdx = (values.indexOf(selectedSort) + 1) % values.size
                  selectedSort = values[nextIdx]
                  SoundManager.playSound(SoundManager.SoundEffect.CLICK)
                }
                .padding(horizontal = 8.dp),
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
              Icon(
                imageVector = Icons.Default.Sort,
                contentDescription = "Sort",
                tint = GameYellow,
                modifier = Modifier.size(13.dp)
              )
              Text(
                text = selectedSort.label,
                color = GameYellow,
                fontSize = 8.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }
          }

          Spacer(modifier = Modifier.height(4.dp))

          // --- CATEGORY & TIER FILTER CHIPS ---
          FlowRow(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            ItemDbCategory.values().forEach { cat ->
              val isSelected = selectedCategory == cat
              Box(
                modifier = Modifier
                  .clip(RoundedCornerShape(3.dp))
                  .background(if (isSelected) Color(0xFF382916) else Color(0xFF1A1612))
                  .border(0.8.dp, if (isSelected) GameGold else Color(0xFF322A1E), RoundedCornerShape(3.dp))
                  .clickable {
                    selectedCategory = cat
                    SoundManager.playSound(SoundManager.SoundEffect.CLICK)
                  }
                  .padding(horizontal = 6.dp, vertical = 3.dp)
              ) {
                Text(
                  text = "${cat.icon} ${cat.label}",
                  color = if (isSelected) GameYellow else GameTextParchment,
                  fontSize = 8.sp,
                  fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              }
            }

            // Tier filters
            listOf(null to "All Tiers", "COMMON" to "Common", "UNCOMMON" to "Uncommon", "RARE" to "Rare", "LEGENDARY" to "Legendary", "MYTHIC" to "Mythic").forEach { (tierKey, label) ->
              val isSelected = selectedTier == tierKey
              val tierColor = when (tierKey) {
                "MYTHIC" -> Color(0xFFE040FB)
                "LEGENDARY" -> GameOrange
                "RARE" -> GameCyan
                "UNCOMMON" -> GameGreen
                else -> GameTextParchment
              }
              Box(
                modifier = Modifier
                  .clip(RoundedCornerShape(3.dp))
                  .background(if (isSelected) Color(0xFF28201A) else Color(0xFF14120E))
                  .border(0.8.dp, if (isSelected) tierColor else Color(0xFF2D241A), RoundedCornerShape(3.dp))
                  .clickable {
                    selectedTier = tierKey
                    SoundManager.playSound(SoundManager.SoundEffect.CLICK)
                  }
                  .padding(horizontal = 6.dp, vertical = 3.dp)
              ) {
                Text(
                  text = label,
                  color = if (isSelected) tierColor else GameTextMuted,
                  fontSize = 7.5.sp,
                  fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              }
            }
          }

          Spacer(modifier = Modifier.height(6.dp))

          // --- MAIN SPLIT PANE: ITEMS LIST (LEFT) & ITEM DETAIL (RIGHT) ---
          Row(
            modifier = Modifier
              .weight(1f)
              .fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            // LEFT COLUMN: LazyColumn of Items
            Box(
              modifier = Modifier
                .weight(1.35f)
                .fillMaxHeight()
                .clip(RoundedCornerShape(4.dp))
                .background(Color(0xFF12100D))
                .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
            ) {
              if (filteredItems.isEmpty()) {
                Box(
                  modifier = Modifier.fillMaxSize(),
                  contentAlignment = Alignment.Center
                ) {
                  Text(
                    text = "No items match your filter criteria.",
                    color = GameTextMuted,
                    fontSize = 10.sp,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
              } else {
                LazyColumn(
                  modifier = Modifier
                    .fillMaxSize()
                    .padding(4.dp),
                  verticalArrangement = Arrangement.spacedBy(3.dp)
                ) {
                  items(filteredItems, key = { it.id }) { item ->
                    val isSelected = selectedItem?.id == item.id
                    val tierColor = when (item.tierName.uppercase()) {
                      "MYTHIC" -> Color(0xFFE040FB)
                      "LEGENDARY" -> GameOrange
                      "RARE" -> GameCyan
                      "UNCOMMON" -> GameGreen
                      else -> GameYellow
                    }

                    Row(
                      modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(3.dp))
                        .background(if (isSelected) Color(0xFF332415) else Color(0xFF191511))
                        .border(
                          0.8.dp,
                          if (isSelected) GameGold else Color(0xFF2E241A),
                          RoundedCornerShape(3.dp)
                        )
                        .clickable {
                          selectedItem = item
                          spawnFeedbackMessage = null
                          SoundManager.playSound(SoundManager.SoundEffect.CLICK)
                        }
                        .padding(horizontal = 6.dp, vertical = 4.dp),
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                      // Item emoji
                      Text(text = item.iconEmoji, fontSize = 14.sp)

                      // Name & Details
                      Column(modifier = Modifier.weight(1f)) {
                        Row(
                          verticalAlignment = Alignment.CenterVertically,
                          horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                          Text(
                            text = item.name,
                            color = if (isSelected) GameYellow else GameTextParchment,
                            fontSize = 8.5.sp,
                            fontWeight = FontWeight.Bold,
                            fontFamily = GameFontFamily,
                            style = DefaultGameTextStyle,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                          )
                          // Tier tag
                          Box(
                            modifier = Modifier
                              .clip(RoundedCornerShape(2.dp))
                              .background(Color(0xFF0F0E0B))
                              .border(0.5.dp, tierColor, RoundedCornerShape(2.dp))
                              .padding(horizontal = 3.dp, vertical = 0.5.dp)
                          ) {
                            Text(
                              text = item.tierName.take(3),
                              color = tierColor,
                              fontSize = 6.sp,
                              fontWeight = FontWeight.Bold
                            )
                          }
                        }

                        Row(
                          verticalAlignment = Alignment.CenterVertically,
                          horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                          Text(
                            text = if (item.slotName != null) "[${item.slotName}]" else if (item.isConsumable) "[CONSUMABLE]" else "[ITEM]",
                            color = GameTextMuted,
                            fontSize = 6.5.sp,
                            fontFamily = GameFontFamily,
                            style = DefaultGameTextStyle
                          )
                          Text(
                            text = "${formatGp(item.baseValue)} GP",
                            color = GameGold,
                            fontSize = 6.5.sp,
                            fontWeight = FontWeight.Bold,
                            fontFamily = GameFontFamily,
                            style = DefaultGameTextStyle
                          )
                        }
                      }

                      // Combat bonus if available
                      if (item.attackBonus > 0 || item.strengthBonus > 0) {
                        Text(
                          text = "+${item.attackBonus + item.strengthBonus}",
                          color = GameSpecOrange,
                          fontSize = 8.sp,
                          fontWeight = FontWeight.Bold,
                          fontFamily = GameFontFamily,
                          style = DefaultGameTextStyle
                        )
                      }
                    }
                  }
                }
              }
            }

            // RIGHT COLUMN: Selected Item Full Details & Stats Panel
            Box(
              modifier = Modifier
                .weight(1f)
                .fillMaxHeight()
                .clip(RoundedCornerShape(4.dp))
                .background(Color(0xFF16120E))
                .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
                .padding(8.dp)
            ) {
              if (selectedItem == null) {
                Box(
                  modifier = Modifier.fillMaxSize(),
                  contentAlignment = Alignment.Center
                ) {
                  Text(
                    text = "Select an item to view full database statistics.",
                    color = GameTextMuted,
                    fontSize = 9.sp,
                    textAlign = TextAlign.Center,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
              } else {
                val item = selectedItem!!
                val tierColor = when (item.tierName.uppercase()) {
                  "MYTHIC" -> Color(0xFFE040FB)
                  "LEGENDARY" -> GameOrange
                  "RARE" -> GameCyan
                  "UNCOMMON" -> GameGreen
                  else -> GameYellow
                }

                Column(
                  modifier = Modifier.fillMaxSize(),
                  verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                  // Hero preview header
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                  ) {
                    Box(
                      modifier = Modifier
                        .size(40.dp)
                        .clip(RoundedCornerShape(6.dp))
                        .background(Color(0xFF0F0D0A))
                        .border(1.5.dp, tierColor, RoundedCornerShape(6.dp)),
                      contentAlignment = Alignment.Center
                    ) {
                      Text(text = item.iconEmoji, fontSize = 22.sp)
                    }

                    Column(modifier = Modifier.weight(1f)) {
                      Text(
                        text = item.name,
                        color = tierColor,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = GameFontFamily,
                        style = DefaultGameTextStyle,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                      )
                      Text(
                        text = "ID: ${item.id}",
                        color = GameTextMuted,
                        fontSize = 7.sp,
                        fontFamily = GameFontFamily,
                        style = DefaultGameTextStyle
                      )
                      Text(
                        text = "Value: ${formatGp(item.baseValue)} GP",
                        color = GameGold,
                        fontSize = 8.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = GameFontFamily,
                        style = DefaultGameTextStyle
                      )
                    }
                  }

                  // Examine quote box
                  Box(
                    modifier = Modifier
                      .fillMaxWidth()
                      .clip(RoundedCornerShape(3.dp))
                      .background(Color(0xFF0C0A08))
                      .border(0.5.dp, Color(0xFF2C241B), RoundedCornerShape(3.dp))
                      .padding(6.dp)
                  ) {
                    Text(
                      text = "\"${item.examine}\"",
                      color = GameTextParchment,
                      fontSize = 7.5.sp,
                      fontFamily = GameFontFamily,
                      style = DefaultGameTextStyle
                    )
                  }

                  // Stats & Information table
                  Column(
                    modifier = Modifier
                      .fillMaxWidth()
                      .weight(1f),
                    verticalArrangement = Arrangement.spacedBy(3.dp)
                  ) {
                    ItemStatRow("Category / Slot", item.slotName ?: if (item.isConsumable) "Consumable" else "Inventory Item", GameCyan)
                    ItemStatRow("Tier Rarity", item.tierName, tierColor)

                    if (item.levelRequirement > 1) {
                      ItemStatRow("Requirement", "Level ${item.levelRequirement} ${item.skillRequirement ?: "Combat"}", GameYellow)
                    }

                    if (item.attackBonus > 0 || item.attackSlash > 0 || item.attackStab > 0 || item.attackCrush > 0) {
                      ItemStatRow("Melee Attack", "+${item.attackBonus} (Slash +${item.attackSlash}, Stab +${item.attackStab})", GameGold)
                    }

                    if (item.strengthBonus > 0) {
                      ItemStatRow("Melee Strength", "+${item.strengthBonus}", GameOrange)
                    }

                    if (item.attackRanged > 0 || item.rangedStrengthBonus > 0) {
                      ItemStatRow("Ranged Stats", "Atk +${item.attackRanged}, Str +${item.rangedStrengthBonus}", GameGreen)
                    }

                    if (item.attackMagic > 0 || item.magicDamageBonusPercent > 0) {
                      ItemStatRow("Magic Stats", "Atk +${item.attackMagic}, Dmg +${item.magicDamageBonusPercent}%", Color(0xFF00E5FF))
                    }

                    if (item.defenceMelee > 0 || item.defenceBonus > 0) {
                      ItemStatRow("Melee Defence", "+${item.defenceBonus + item.defenceMelee}", GameYellow)
                    }

                    if (item.prayerBonus > 0) {
                      ItemStatRow("Prayer Bonus", "+${item.prayerBonus}", GameCyan)
                    }

                    if (item.healAmount > 0) {
                      ItemStatRow("Hitpoints Heal", "+${item.healAmount} HP", GameGreen)
                    }

                    if (item.specialAttackName != null) {
                      ItemStatRow("Special Attack", "${item.specialAttackName} (${item.specialAttackCost}%)", GameGold)
                    }
                  }

                  // Spawn Feedback Message
                  if (spawnFeedbackMessage != null) {
                    Text(
                      text = spawnFeedbackMessage!!,
                      color = GameGreen,
                      fontSize = 7.5.sp,
                      fontWeight = FontWeight.Bold,
                      fontFamily = GameFontFamily,
                      style = DefaultGameTextStyle
                    )
                  }

                  // Action Buttons: Spawn to Inventory
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                  ) {
                    Box(
                      modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(3.dp))
                        .background(Color(0xFF263820))
                        .border(1.dp, GameGreen, RoundedCornerShape(3.dp))
                        .clickable {
                          onSpawnItem(item.id, 1L)
                          spawnFeedbackMessage = "✅ Added 1x ${item.name} to inventory!"
                          SoundManager.playSound(SoundManager.SoundEffect.ITEM_PICKUP)
                        }
                        .padding(vertical = 5.dp),
                      contentAlignment = Alignment.Center
                    ) {
                      Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(3.dp)
                      ) {
                        Icon(
                          imageVector = Icons.Default.AddShoppingCart,
                          contentDescription = "Spawn x1",
                          tint = GameGreen,
                          modifier = Modifier.size(11.dp)
                        )
                        Text(
                          text = "Spawn x1",
                          color = GameGreen,
                          fontSize = 8.sp,
                          fontWeight = FontWeight.Bold,
                          fontFamily = GameFontFamily,
                          style = DefaultGameTextStyle
                        )
                      }
                    }

                    if (item.isStackable) {
                      Box(
                        modifier = Modifier
                          .weight(1f)
                          .clip(RoundedCornerShape(3.dp))
                          .background(Color(0xFF382A1B))
                          .border(1.dp, GameGold, RoundedCornerShape(3.dp))
                          .clickable {
                            onSpawnItem(item.id, 1000L)
                            spawnFeedbackMessage = "✅ Added 1,000x ${item.name}!"
                            SoundManager.playSound(SoundManager.SoundEffect.ITEM_PICKUP)
                          }
                          .padding(vertical = 5.dp),
                        contentAlignment = Alignment.Center
                      ) {
                        Text(
                          text = "Spawn x1k",
                          color = GameYellow,
                          fontSize = 8.sp,
                          fontWeight = FontWeight.Bold,
                          fontFamily = GameFontFamily,
                          style = DefaultGameTextStyle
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
  }
}

@Composable
private fun ItemStatRow(
  label: String,
  value: String,
  color: Color,
  modifier: Modifier = Modifier
) {
  Row(
    modifier = modifier
      .fillMaxWidth()
      .clip(RoundedCornerShape(2.dp))
      .background(Color(0xFF0F0D0A))
      .padding(horizontal = 6.dp, vertical = 2.dp),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically
  ) {
    Text(
      text = label,
      color = GameTextMuted,
      fontSize = 7.sp,
      fontFamily = GameFontFamily,
      style = DefaultGameTextStyle
    )
    Text(
      text = value,
      color = color,
      fontSize = 7.5.sp,
      fontWeight = FontWeight.Bold,
      fontFamily = GameFontFamily,
      style = DefaultGameTextStyle
    )
  }
}
