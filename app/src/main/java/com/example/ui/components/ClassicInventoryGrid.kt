package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColor
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.TouchApp
import androidx.compose.material3.Icon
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
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.InventoryItemEntity
import com.example.data.model.GameCatalog
import com.example.data.model.ItemDefinition
import com.example.data.model.ItemTier
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameItemSlotBg
import com.example.ui.theme.GameItemSlotBorder
import com.example.ui.theme.GameLightStone
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

/**
 * Authentic 28-Slot Realm Quest Inventory Grid UI Component.
 *
 * Simulates the classic 4x7 stone interface layout with:
 * - 28 distinct sunken-bevel item slots.
 * - Single item selection with pulsating Classic white/gold glowing highlight border.
 * - "Use [Item] ->" interaction mode simulating classic item-on-item combinations.
 * - Tap-to-drop and context menu support.
 * - Stack quantity indicators in authentic yellow, white (100k+), and green (10m+).
 * - Collapsible selected item details and action footer with examine, equip, eat, and drop.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun ClassicInventoryGrid(
  inventory: List<InventoryItemEntity>,
  selectedSlot: Int? = null,
  selectedSlots: Set<Int> = emptySet(),
  onSlotSelected: (Int?) -> Unit = {},
  onItemClick: (Int) -> Unit = {},
  onItemLongClick: (Int) -> Unit = {},
  onDropItem: (Int) -> Unit = {},
  onUseItemOnItem: (sourceSlot: Int, targetSlot: Int) -> Unit = { _, _ -> },
  onItemContextMenu: (Int, ItemDefinition) -> Unit = { _, _ -> },
  functionMode: GameMobileFunctionMode = GameMobileFunctionMode.NORMAL,
  onToggleFunctionMode: ((GameMobileFunctionMode) -> Unit)? = null,
  showDetailsPanel: Boolean = true,
  allowItemSelection: Boolean = true,
  modifier: Modifier = Modifier
) {
  // Local selection state if not driven exclusively from parent
  var internalSelectedSlot by remember { mutableStateOf(selectedSlot) }
  val activeSelectedSlot = selectedSlot ?: internalSelectedSlot

  val selectedEntity = activeSelectedSlot?.let { slot ->
    inventory.find { it.slotIndex == slot && it.amount > 0 }
  }
  val selectedItemDef = selectedEntity?.let { GameCatalog.getItem(it.itemId) }

  // Total inventory wealth estimation
  val totalInventoryValue = remember(inventory) {
    inventory.sumOf { item ->
      val def = GameCatalog.getItem(item.itemId)
      def.baseValue * item.amount
    }
  }
  val occupiedSlots = remember(inventory) {
    inventory.count { it.amount > 0 }
  }

  Column(
    modifier = modifier
      .clip(RoundedCornerShape(4.dp))
      .background(Color(0xFF1F1A14))
      .border(1.5.dp, GameBorderGold, RoundedCornerShape(4.dp))
      .border(1.dp, GameBorderStone, RoundedCornerShape(3.dp))
      .padding(4.dp)
      .testTag("game_classic_28_inventory")
  ) {
    // Top Inventory Header Bar
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(horizontal = 2.dp, vertical = 2.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
          text = "🎒 Inv ($occupiedSlots/28)",
          color = GameGold,
          fontSize = 11.5.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )
        Spacer(modifier = Modifier.width(6.dp))
        Text(
          text = "${formatGpAbbreviated(totalInventoryValue)} GP",
          color = GameYellow,
          fontSize = 9.sp,
          fontWeight = FontWeight.Normal,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )
      }

      // Quick Mode Indicator / Toggle Pills
      Row(
        horizontalArrangement = Arrangement.spacedBy(3.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        if (functionMode == GameMobileFunctionMode.DROP) {
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(3.dp))
              .background(Color(0xFFB71C1C))
              .border(1.dp, Color(0xFFFF8888), RoundedCornerShape(3.dp))
              .padding(horizontal = 4.dp, vertical = 1.dp)
          ) {
            Text(
              text = "TAP-TO-DROP",
              color = Color.White,
              fontSize = 7.5.sp,
              fontWeight = FontWeight.Black,
              fontFamily = GameFontFamily
            )
          }
        } else if (functionMode == GameMobileFunctionMode.MENU) {
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(3.dp))
              .background(Color(0xFF01579B))
              .border(1.dp, Color(0xFF80D8FF), RoundedCornerShape(3.dp))
              .padding(horizontal = 4.dp, vertical = 1.dp)
          ) {
            Text(
              text = "MENU-MODE",
              color = Color.White,
              fontSize = 7.5.sp,
              fontWeight = FontWeight.Black,
              fontFamily = GameFontFamily
            )
          }
        }

        if (activeSelectedSlot != null && allowItemSelection) {
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(3.dp))
              .background(Color(0xFF332A1F))
              .border(1.dp, GameGold, RoundedCornerShape(3.dp))
              .clickable {
                internalSelectedSlot = null
                onSlotSelected(null)
              }
              .padding(horizontal = 4.dp, vertical = 1.dp)
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(
                text = "✕ Clear",
                color = GameYellow,
                fontSize = 7.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }
          }
        }
      }
    }

    // Classic Classic "Use [Item] -> ..." Action Banner if an item is selected
    if (activeSelectedSlot != null && selectedItemDef != null && allowItemSelection) {
      Box(
        modifier = Modifier
          .fillMaxWidth()
          .padding(vertical = 2.dp)
          .clip(RoundedCornerShape(3.dp))
          .background(Color(0xFF2B2114))
          .border(1.dp, Color.White, RoundedCornerShape(3.dp))
          .padding(horizontal = 4.dp, vertical = 2.dp)
      ) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.weight(1f)
          ) {
            Text(
              text = "Use ",
              color = Color.White,
              fontSize = 9.sp,
              fontWeight = FontWeight.Normal,
              fontFamily = GameFontFamily
            )
            Text(
              text = selectedItemDef.name,
              color = GameYellow,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis
            )
            Text(
              text = " ->",
              color = Color.White,
              fontSize = 9.sp,
              fontWeight = FontWeight.Normal,
              fontFamily = GameFontFamily
            )
          }
          Text(
            text = "Tap target",
            color = Color(0xFFC0B29F),
            fontSize = 7.5.sp,
            fontFamily = GameFontFamily
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(2.dp))

    // The 28-slot Grid (4 columns x 7 rows)
    LazyVerticalGrid(
      columns = GridCells.Fixed(4),
      modifier = Modifier
        .fillMaxWidth()
        .weight(1f),
      verticalArrangement = Arrangement.spacedBy(2.dp),
      horizontalArrangement = Arrangement.spacedBy(2.dp)
    ) {
      items(28) { slotIndex ->
        val entity = inventory.find { it.slotIndex == slotIndex && it.amount > 0 }
        val itemDef = entity?.let { GameCatalog.getItem(it.itemId) }
        val isSelected = (activeSelectedSlot == slotIndex) || selectedSlots.contains(slotIndex)

        GameInventorySlotItem(
          slotIndex = slotIndex,
          entity = entity,
          itemDef = itemDef,
          isSelected = isSelected,
          isDropMode = functionMode == GameMobileFunctionMode.DROP,
          isMenuMode = functionMode == GameMobileFunctionMode.MENU,
          hasActiveUseTarget = activeSelectedSlot != null && activeSelectedSlot != slotIndex,
          onClick = {
            if (functionMode == GameMobileFunctionMode.DROP) {
              if (entity != null) onDropItem(slotIndex)
            } else if (functionMode == GameMobileFunctionMode.MENU) {
              if (itemDef != null) onItemContextMenu(slotIndex, itemDef)
            } else {
              if (activeSelectedSlot != null && activeSelectedSlot != slotIndex) {
                // Item on Item combination / interaction!
                onUseItemOnItem(activeSelectedSlot, slotIndex)
                internalSelectedSlot = null
                onSlotSelected(null)
              } else if (allowItemSelection) {
                // Toggle selection or select
                val newSelection = if (activeSelectedSlot == slotIndex) null else slotIndex
                internalSelectedSlot = newSelection
                onSlotSelected(newSelection)
                onItemClick(slotIndex)
              } else {
                onItemClick(slotIndex)
              }
            }
          },
          onLongClick = {
            if (itemDef != null) {
              onItemContextMenu(slotIndex, itemDef)
            } else {
              onItemLongClick(slotIndex)
            }
          }
        )
      }
    }

    // Selected Item Detail & Action Bar at Bottom
    AnimatedVisibility(
      visible = showDetailsPanel && activeSelectedSlot != null && selectedItemDef != null,
      enter = fadeIn() + expandVertically(),
      exit = fadeOut() + shrinkVertically()
    ) {
      if (selectedItemDef != null && selectedEntity != null) {
        GameInventorySelectedItemFooter(
          slotIndex = activeSelectedSlot!!,
          entity = selectedEntity,
          itemDef = selectedItemDef,
          onConsume = {
            onItemClick(activeSelectedSlot)
            internalSelectedSlot = null
            onSlotSelected(null)
          },
          onEquip = {
            onItemClick(activeSelectedSlot)
            internalSelectedSlot = null
            onSlotSelected(null)
          },
          onDrop = {
            onDropItem(activeSelectedSlot)
            internalSelectedSlot = null
            onSlotSelected(null)
          },
          onExamine = {
            onItemContextMenu(activeSelectedSlot, selectedItemDef)
          },
          onDeselect = {
            internalSelectedSlot = null
            onSlotSelected(null)
          }
        )
      }
    }
  }
}

/**
 * Individual 3D Sunken Inset Item Slot simulating authentic classic Classic.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun GameInventorySlotItem(
  slotIndex: Int,
  entity: InventoryItemEntity?,
  itemDef: ItemDefinition?,
  isSelected: Boolean,
  isDropMode: Boolean,
  isMenuMode: Boolean,
  hasActiveUseTarget: Boolean,
  onClick: () -> Unit,
  onLongClick: () -> Unit,
  modifier: Modifier = Modifier
) {
  // Pulsating glow transition for highlighted / selected item
  val infiniteTransition = rememberInfiniteTransition(label = "slot_selection_pulse")
  val pulseColor by infiniteTransition.animateColor(
    initialValue = Color.White,
    targetValue = GameYellow,
    animationSpec = infiniteRepeatable(
      animation = tween(durationMillis = 650, easing = LinearEasing),
      repeatMode = RepeatMode.Reverse
    ),
    label = "glow_color"
  )

  // Plugin Inventory Tag Color
  val inventoryTagColor: Color? = remember(itemDef?.id) {
    itemDef?.let { def ->
      val id = def.id.lowercase()
      when {
        id.contains("helm") || id.contains("claws") || id.contains("scythe") || id.contains("dagger") || id.contains("sword") || id.contains("shield") -> Color(0xFFFF5252)
        id.contains("bow") || id.contains("arrow") -> Color(0xFF4CAF50)
        id.contains("rune") || id.contains("staff") -> Color(0xFF2962FF)
        id.contains("shark") || id.contains("potion") || id.contains("bread") || id.contains("shrimp") -> Color(0xFFFFD54F)
        id.contains("clue") || id.contains("casket") -> Color(0xFFE040FB)
        id.contains("coins") || id.contains("money") -> Color(0xFFFFD700)
        else -> null
      }
    }
  }

  // 3D Sunken Bevel Colors
  val outerTopLeftBorder = Color(0xFF130F0B)
  val outerBottomRightBorder = Color(0xFF3F3528)

  Box(
    modifier = modifier
      .aspectRatio(1f)
      .clip(RoundedCornerShape(3.dp))
      .background(
        when {
          isSelected -> Color(0xFF3B2E1E)
          isDropMode && entity != null -> Color(0xFF381B1B)
          else -> GameItemSlotBg
        }
      )
      // Sunken bevel drawn around slot
      .drawBehind {
        val stroke = 1.2.dp.toPx()
        // Top edge shadow
        drawLine(
          color = outerTopLeftBorder,
          start = Offset(0f, 0f),
          end = Offset(size.width, 0f),
          strokeWidth = stroke
        )
        // Left edge shadow
        drawLine(
          color = outerTopLeftBorder,
          start = Offset(0f, 0f),
          end = Offset(0f, size.height),
          strokeWidth = stroke
        )
        // Bottom edge bevel highlight
        drawLine(
          color = outerBottomRightBorder,
          start = Offset(0f, size.height),
          end = Offset(size.width, size.height),
          strokeWidth = stroke
        )
        // Right edge bevel highlight
        drawLine(
          color = outerBottomRightBorder,
          start = Offset(size.width, 0f),
          end = Offset(size.width, size.height),
          strokeWidth = stroke
        )
      }
      // Highlight / Selection outline with Plugin Inventory Tag support
      .border(
        width = if (isSelected) 2.dp else if (inventoryTagColor != null) 1.5.dp else if (hasActiveUseTarget && entity != null) 1.dp else 0.8.dp,
        color = when {
          isSelected -> pulseColor
          inventoryTagColor != null -> inventoryTagColor
          hasActiveUseTarget && entity != null -> Color(0xFF7A684F)
          entity != null -> Color(0xFF4A3E30)
          else -> GameItemSlotBorder
        },
        shape = RoundedCornerShape(3.dp)
      )
      .combinedClickable(
        onClick = onClick,
        onLongClick = onLongClick
      )
      .testTag("game_inv_slot_$slotIndex"),
    contentAlignment = Alignment.Center
  ) {
    // Subtle overlay wash when selected
    if (isSelected) {
      Box(
        modifier = Modifier
          .fillMaxSize()
          .background(Color(0x35FFFFFF))
      )
    }

    if (itemDef != null && entity != null) {
      // Item Emoji / Icon with authentic dropshadow
      Box(contentAlignment = Alignment.Center) {
        // Shadow
        Text(
          text = itemDef.iconEmoji,
          fontSize = 17.5.sp,
          color = Color(0xAA000000),
          textAlign = TextAlign.Center,
          modifier = Modifier.padding(top = 1.dp, start = 1.dp)
        )
        // Foreground icon
        Text(
          text = itemDef.iconEmoji,
          fontSize = 17.5.sp,
          textAlign = TextAlign.Center
        )
      }

      // Stack quantity text in authentic Classic styling (top-left)
      if (entity.amount > 1) {
        val qtyColor = when {
          entity.amount >= 10_000_000L -> GameGreen
          entity.amount >= 100_000L -> Color.White
          else -> GameYellow
        }
        val formattedQty = formatGpAbbreviated(entity.amount)

        Text(
          text = formattedQty,
          color = qtyColor,
          fontSize = 8.5.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          modifier = Modifier
            .align(Alignment.TopStart)
            .padding(start = 1.5.dp, top = 0.5.dp),
          style = DefaultGameTextStyle
        )
      }

      // Tier indicator dot for high-end loot
      if (itemDef.tier == ItemTier.MYTHIC || itemDef.tier == ItemTier.LEGENDARY || itemDef.tier == ItemTier.RARE) {
        val tierColor = when (itemDef.tier) {
          ItemTier.MYTHIC -> Color(0xFFE040FB)
          ItemTier.LEGENDARY -> GameGold
          ItemTier.RARE -> GameCyan
          else -> Color.Transparent
        }
        Box(
          modifier = Modifier
            .size(5.dp)
            .align(Alignment.TopEnd)
            .padding(1.dp)
            .background(tierColor, CircleShape)
        )
      }

      // Drop icon overlay if tap-to-drop is enabled
      if (isDropMode) {
        Text(
          text = "✕",
          color = Color(0xFFFF4444),
          fontSize = 9.sp,
          fontWeight = FontWeight.Black,
          modifier = Modifier
            .align(Alignment.BottomEnd)
            .padding(1.dp)
        )
      }
    } else {
      // Empty slot subtle marker
      Text(
        text = "${slotIndex + 1}",
        color = Color(0x18FFFFFF),
        fontSize = 7.sp,
        fontFamily = GameFontFamily
      )
    }
  }
}

/**
 * Footer panel displayed when an item in the 28-slot grid is selected.
 * Provides examine details, GP value, and instant action buttons (Eat, Equip, Drop).
 */
@Composable
fun GameInventorySelectedItemFooter(
  slotIndex: Int,
  entity: InventoryItemEntity,
  itemDef: ItemDefinition,
  onConsume: () -> Unit,
  onEquip: () -> Unit,
  onDrop: () -> Unit,
  onExamine: () -> Unit,
  onDeselect: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(
    modifier = modifier
      .fillMaxWidth()
      .padding(top = 3.dp)
      .clip(RoundedCornerShape(3.dp))
      .background(Color(0xFF18140F))
      .border(1.dp, GameBorderStone, RoundedCornerShape(3.dp))
      .padding(4.dp)
  ) {
    // Header Row: Item Name, Tier badge, Value
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
          text = itemDef.iconEmoji,
          fontSize = 12.sp
        )
        Spacer(modifier = Modifier.width(4.dp))
        Text(
          text = itemDef.name,
          color = GameYellow,
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis
        )
      }

      Text(
        text = "${formatGpAbbreviated(itemDef.baseValue)} GP ea",
        color = GameTextMuted,
        fontSize = 8.5.sp,
        fontFamily = GameFontFamily
      )
    }

    // Examine text
    Text(
      text = "\"${itemDef.examine}\"",
      color = GameTextParchment,
      fontSize = 8.sp,
      fontFamily = GameFontFamily,
      maxLines = 2,
      overflow = TextOverflow.Ellipsis,
      modifier = Modifier.padding(vertical = 1.5.dp)
    )

    // Action Buttons Row
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(top = 2.dp),
      horizontalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      if (itemDef.isConsumable || itemDef.healAmount > 0 || itemDef.prayerRestore > 0) {
        GameMiniActionButton(
          label = if (itemDef.healAmount > 0) "Eat" else "Drink",
          color = GameGreen,
          onClick = onConsume,
          modifier = Modifier.weight(1f)
        )
      }

      if (itemDef.isEquippable || itemDef.slot != null) {
        GameMiniActionButton(
          label = "Wield",
          color = GameCyan,
          onClick = onEquip,
          modifier = Modifier.weight(1f)
        )
      }

      GameMiniActionButton(
        label = "Drop",
        color = Color(0xFFFF5252),
        onClick = onDrop,
        modifier = Modifier.weight(1f)
      )

      GameMiniActionButton(
        label = "Examine",
        color = GameGold,
        onClick = onExamine,
        modifier = Modifier.weight(1f)
      )
    }
  }
}

/**
 * Compact stone action button for the inventory item drawer.
 */
@Composable
fun GameMiniActionButton(
  label: String,
  color: Color,
  onClick: () -> Unit,
  modifier: Modifier = Modifier
) {
  Box(
    modifier = modifier
      .height(20.dp)
      .clip(RoundedCornerShape(3.dp))
      .background(Color(0xFF2E251C))
      .border(0.8.dp, color, RoundedCornerShape(3.dp))
      .clickable { onClick() },
    contentAlignment = Alignment.Center
  ) {
    Text(
      text = label,
      color = color,
      fontSize = 8.sp,
      fontWeight = FontWeight.Bold,
      fontFamily = GameFontFamily,
      style = DefaultGameTextStyle
    )
  }
}
