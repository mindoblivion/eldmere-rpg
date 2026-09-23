package com.example.ui.screens

import com.example.ui.theme.OsrsFontFamily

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
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Backpack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.EquippedItemEntity
import com.example.data.local.InventoryItemEntity
import com.example.data.model.EquipmentSlot
import com.example.data.model.GameCatalog
import com.example.data.model.ItemDefinition
import com.example.data.model.ItemTier
import com.example.ui.components.ChooseOptionAction
import com.example.ui.components.OsrsBevelBox
import com.example.ui.components.OsrsButton
import com.example.ui.components.OsrsChooseOptionDialog
import com.example.ui.components.OsrsClassicInventoryGrid
import com.example.ui.components.OsrsItemSlot
import com.example.ui.components.OsrsMobileFunctionMode
import com.example.ui.components.formatGp
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsItemSlotBg
import com.example.ui.theme.OsrsLightStone
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsPrayerCyan
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow

@Composable
fun InventoryEquipmentScreen(
  inventory: List<InventoryItemEntity>,
  equippedItems: List<EquippedItemEntity>,
  onEquipItem: (slotIndex: Int) -> Unit,
  onUnequipItem: (slotName: String) -> Unit,
  onConsumeItem: (slotIndex: Int) -> Unit,
  onDropItem: (slotIndex: Int) -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedTab by remember { mutableIntStateOf(0) } // 0 = Inventory, 1 = Equipment
  var selectedInventorySlot by remember { mutableStateOf<InventoryItemEntity?>(null) }
  var examineItem by remember { mutableStateOf<ItemDefinition?>(null) }

  // Map 28 slots
  val inventoryGrid = remember(inventory) {
    val map = inventory.associateBy { it.slotIndex }
    (0 until 28).map { slot -> map[slot] }
  }

  val equippedMap = remember(equippedItems) {
    equippedItems.associate { it.slotName to GameCatalog.getItem(it.itemId) }
  }

  // Calculate totals
  val totalSlash = equippedMap.values.sumOf { it.attackSlash }
  val totalCrush = equippedMap.values.sumOf { it.attackCrush }
  val totalStab = equippedMap.values.sumOf { it.attackStab }
  val totalRangedAtk = equippedMap.values.sumOf { it.attackRanged }
  val totalMagicAtk = equippedMap.values.sumOf { it.attackMagic }

  val totalMeleeDef = equippedMap.values.sumOf { it.defenceMelee }
  val totalRangedDef = equippedMap.values.sumOf { it.defenceRanged }
  val totalMagicDef = equippedMap.values.sumOf { it.defenceMagic }

  val totalMeleeStr = equippedMap.values.sumOf { it.strengthBonus }
  val totalRangedStr = equippedMap.values.sumOf { it.rangedStrengthBonus }
  val totalPrayer = equippedMap.values.sumOf { it.prayerBonus }

  Column(
    modifier = modifier
      .fillMaxSize()
      .background(OsrsDarkStone)
      .padding(8.dp)
  ) {
    // Mode Switcher Tabs
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(OsrsMediumStone, RoundedCornerShape(4.dp))
        .border(1.dp, OsrsBorderStone, RoundedCornerShape(4.dp))
        .padding(3.dp),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      Box(
        modifier = Modifier
          .weight(1f)
          .clip(RoundedCornerShape(4.dp))
          .background(if (selectedTab == 0) OsrsLightStone else Color.Transparent)
          .border(
            1.dp,
            if (selectedTab == 0) OsrsBorderGold else Color.Transparent,
            RoundedCornerShape(4.dp)
          )
          .clickable { selectedTab = 0 }
          .padding(vertical = 8.dp),
        contentAlignment = Alignment.Center
      ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
          Icon(
            Icons.Default.Backpack,
            contentDescription = null,
            tint = if (selectedTab == 0) OsrsYellow else OsrsTextMuted,
            modifier = Modifier.size(16.dp)
          )
          Spacer(modifier = Modifier.width(4.dp))
          val filledCount = inventory.count { it.amount > 0 }
          Text(
            text = "Inventory ($filledCount/28)",
            color = if (selectedTab == 0) OsrsYellow else OsrsTextMuted,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold
          )
        }
      }

      Box(
        modifier = Modifier
          .weight(1f)
          .clip(RoundedCornerShape(4.dp))
          .background(if (selectedTab == 1) OsrsLightStone else Color.Transparent)
          .border(
            1.dp,
            if (selectedTab == 1) OsrsBorderGold else Color.Transparent,
            RoundedCornerShape(4.dp)
          )
          .clickable { selectedTab = 1 }
          .padding(vertical = 8.dp),
        contentAlignment = Alignment.Center
      ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
          Icon(
            Icons.Default.Shield,
            contentDescription = null,
            tint = if (selectedTab == 1) OsrsYellow else OsrsTextMuted,
            modifier = Modifier.size(16.dp)
          )
          Spacer(modifier = Modifier.width(4.dp))
          Text(
            text = "Worn Equipment (${equippedItems.size})",
            color = if (selectedTab == 1) OsrsYellow else OsrsTextMuted,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(8.dp))

    if (selectedTab == 0) {
      // Authentic 28-slot Inventory Grid with item selecting, pulsating highlight & actions
      OsrsClassicInventoryGrid(
        inventory = inventory,
        selectedSlot = selectedInventorySlot?.slotIndex,
        onSlotSelected = { slot ->
          selectedInventorySlot = slot?.let { s -> inventory.find { it.slotIndex == s } }
        },
        onItemClick = { slot ->
          val item = inventory.find { it.slotIndex == slot }
          if (item != null) {
            val def = GameCatalog.getItem(item.itemId)
            if (def.isEquippable) onEquipItem(slot)
            else if (def.isConsumable) onConsumeItem(slot)
          }
        },
        onDropItem = onDropItem,
        onItemContextMenu = { slot, _ ->
          selectedInventorySlot = inventory.find { it.slotIndex == slot }
        },
        showDetailsPanel = true,
        allowItemSelection = true,
        modifier = Modifier
          .fillMaxWidth()
          .weight(1f)
      )
    } else {
      // Equipment Paperdoll & Stats Sheet
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .weight(1f)
          .verticalScroll(rememberScrollState()),
        horizontalAlignment = Alignment.CenterHorizontally
      ) {
        // Paperdoll Grid Layout
        OsrsBevelBox(
          modifier = Modifier.fillMaxWidth(),
          backgroundColor = Color(0xFF1E1A16)
        ) {
          Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            // Row 1: Head
            EquipSlotButton(
              slot = EquipmentSlot.HEAD,
              item = equippedMap["HEAD"],
              onUnequip = { onUnequipItem("HEAD") },
              onExamine = { examineItem = it }
            )

            // Row 2: Cape, Amulet, Ammo
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
              EquipSlotButton(
                slot = EquipmentSlot.CAPE,
                item = equippedMap["CAPE"],
                onUnequip = { onUnequipItem("CAPE") },
                onExamine = { examineItem = it }
              )
              EquipSlotButton(
                slot = EquipmentSlot.AMULET,
                item = equippedMap["AMULET"],
                onUnequip = { onUnequipItem("AMULET") },
                onExamine = { examineItem = it }
              )
              EquipSlotButton(
                slot = EquipmentSlot.AMMO,
                item = equippedMap["AMMO"],
                onUnequip = { onUnequipItem("AMMO") },
                onExamine = { examineItem = it }
              )
            }

            // Row 3: Weapon, Body, Shield
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
              EquipSlotButton(
                slot = EquipmentSlot.WEAPON,
                item = equippedMap["WEAPON"],
                onUnequip = { onUnequipItem("WEAPON") },
                onExamine = { examineItem = it }
              )
              EquipSlotButton(
                slot = EquipmentSlot.BODY,
                item = equippedMap["BODY"],
                onUnequip = { onUnequipItem("BODY") },
                onExamine = { examineItem = it }
              )
              EquipSlotButton(
                slot = EquipmentSlot.SHIELD,
                item = equippedMap["SHIELD"],
                onUnequip = { onUnequipItem("SHIELD") },
                onExamine = { examineItem = it }
              )
            }

            // Row 4: Legs
            EquipSlotButton(
              slot = EquipmentSlot.LEGS,
              item = equippedMap["LEGS"],
              onUnequip = { onUnequipItem("LEGS") },
              onExamine = { examineItem = it }
            )

            // Row 5: Gloves, Boots, Ring
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
              EquipSlotButton(
                slot = EquipmentSlot.GLOVES,
                item = equippedMap["GLOVES"],
                onUnequip = { onUnequipItem("GLOVES") },
                onExamine = { examineItem = it }
              )
              EquipSlotButton(
                slot = EquipmentSlot.BOOTS,
                item = equippedMap["BOOTS"],
                onUnequip = { onUnequipItem("BOOTS") },
                onExamine = { examineItem = it }
              )
              EquipSlotButton(
                slot = EquipmentSlot.RING,
                item = equippedMap["RING"],
                onUnequip = { onUnequipItem("RING") },
                onExamine = { examineItem = it }
              )
            }
          }
        }

        Spacer(modifier = Modifier.height(8.dp))

        // Stats Sheet Card
        OsrsBevelBox(
          modifier = Modifier.fillMaxWidth(),
          backgroundColor = OsrsMediumStone
        ) {
          Column(modifier = Modifier.fillMaxWidth()) {
            Text(
              text = "Combat Bonuses",
              color = OsrsGold,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily
            )

            Spacer(modifier = Modifier.height(4.dp))

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
              Column(modifier = Modifier.weight(1f)) {
                Text(text = "Attack Bonus", color = OsrsYellow, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                Text(text = "Stab: +$totalStab", color = OsrsTextParchment, fontSize = 10.sp)
                Text(text = "Slash: +$totalSlash", color = OsrsTextParchment, fontSize = 10.sp)
                Text(text = "Crush: +$totalCrush", color = OsrsTextParchment, fontSize = 10.sp)
                Text(text = "Magic: +$totalMagicAtk", color = OsrsTextParchment, fontSize = 10.sp)
                Text(text = "Range: +$totalRangedAtk", color = OsrsTextParchment, fontSize = 10.sp)
              }

              Column(modifier = Modifier.weight(1f)) {
                Text(text = "Defence Bonus", color = OsrsCyan, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                Text(text = "Melee Def: +$totalMeleeDef", color = OsrsTextParchment, fontSize = 10.sp)
                Text(text = "Magic Def: +$totalMagicDef", color = OsrsTextParchment, fontSize = 10.sp)
                Text(text = "Range Def: +$totalRangedDef", color = OsrsTextParchment, fontSize = 10.sp)
              }

              Column(modifier = Modifier.weight(1f)) {
                Text(text = "Other", color = OsrsOrange, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                Text(text = "Melee Str: +$totalMeleeStr", color = OsrsTextParchment, fontSize = 10.sp)
                Text(text = "Ranged Str: +$totalRangedStr", color = OsrsTextParchment, fontSize = 10.sp)
                Text(text = "Prayer: +$totalPrayer", color = OsrsPrayerCyan, fontSize = 10.sp)
              }
            }
          }
        }
      }
    }
  }

  // Authentic OSRS Right-Click / Tap "Choose Option" Menu
  selectedInventorySlot?.let { invItem ->
    val itemDef = GameCatalog.getItem(invItem.itemId)
    val actions = mutableListOf<ChooseOptionAction>()

    if (itemDef.isEquippable) {
      actions.add(
        ChooseOptionAction(
          actionName = "Wield",
          targetName = itemDef.name,
          targetColor = OsrsOrange,
          onSelect = {
            onEquipItem(invItem.slotIndex)
            selectedInventorySlot = null
          }
        )
      )
    }

    if (itemDef.isConsumable) {
      val verb = if (itemDef.isMysteryBox) "Open" else if (itemDef.healAmount > 0) "Eat" else "Drink"
      actions.add(
        ChooseOptionAction(
          actionName = verb,
          targetName = itemDef.name,
          targetColor = OsrsGreen,
          onSelect = {
            onConsumeItem(invItem.slotIndex)
            selectedInventorySlot = null
          }
        )
      )
    }

    actions.add(
      ChooseOptionAction(
        actionName = "Examine",
        targetName = itemDef.name,
        targetColor = OsrsCyan,
        onSelect = {
          examineItem = itemDef
          selectedInventorySlot = null
        }
      )
    )

    actions.add(
      ChooseOptionAction(
        actionName = "Drop",
        targetName = itemDef.name,
        targetColor = OsrsRed,
        onSelect = {
          onDropItem(invItem.slotIndex)
          selectedInventorySlot = null
        }
      )
    )

    OsrsChooseOptionDialog(
      title = "Choose Option",
      actions = actions,
      onDismiss = { selectedInventorySlot = null }
    )
  }

  // Examine Detailed Stats Dialog
  examineItem?.let { itemDef ->
    AlertDialog(
      onDismissRequest = { examineItem = null },
      title = {
        Text(
          text = itemDef.name,
          color = OsrsGold,
          fontSize = 15.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = OsrsFontFamily
        )
      },
      text = {
        Column(modifier = Modifier.fillMaxWidth()) {
          Text(text = itemDef.examine, color = OsrsTextParchment, fontSize = 12.sp)
          Spacer(modifier = Modifier.height(8.dp))
          Text(text = "Tier: ${itemDef.tier.label}", color = Color(itemDef.tier.colorHex), fontSize = 11.sp, fontWeight = FontWeight.Bold)
          Text(text = "Market Base Value: ${formatGp(itemDef.baseValue)}", color = OsrsYellow, fontSize = 11.sp)

          if (itemDef.isEquippable) {
            Spacer(modifier = Modifier.height(6.dp))
            Text(text = "Equipment Stats:", color = OsrsCyan, fontSize = 11.sp, fontWeight = FontWeight.Bold)
            if (itemDef.strengthBonus > 0) Text(text = "• Strength Bonus: +${itemDef.strengthBonus}", color = OsrsTextParchment, fontSize = 10.sp)
            if (itemDef.attackSlash > 0) Text(text = "• Slash Atk: +${itemDef.attackSlash}", color = OsrsTextParchment, fontSize = 10.sp)
            if (itemDef.attackRanged > 0) Text(text = "• Range Atk: +${itemDef.attackRanged}", color = OsrsTextParchment, fontSize = 10.sp)
            if (itemDef.defenceMelee > 0) Text(text = "• Melee Def: +${itemDef.defenceMelee}", color = OsrsTextParchment, fontSize = 10.sp)
            if (itemDef.prayerBonus > 0) Text(text = "• Prayer Bonus: +${itemDef.prayerBonus}", color = OsrsPrayerCyan, fontSize = 10.sp)
            if (itemDef.specialAttackName != null) {
              Spacer(modifier = Modifier.height(4.dp))
              Text(text = "Special Attack: ${itemDef.specialAttackName} (${itemDef.specialAttackCost}%)", color = OsrsOrange, fontSize = 10.sp, fontWeight = FontWeight.Bold)
              Text(text = itemDef.specialAttackDescription ?: "", color = Color.LightGray, fontSize = 9.sp)
            }
          }
        }
      },
      confirmButton = {
        OsrsButton(text = "OK", onClick = { examineItem = null })
      },
      containerColor = OsrsDarkStone
    )
  }
}

@Composable
fun EquipSlotButton(
  slot: EquipmentSlot,
  item: ItemDefinition?,
  onUnequip: () -> Unit,
  onExamine: (ItemDefinition) -> Unit
) {
  Box(
    modifier = Modifier
      .size(46.dp)
      .background(OsrsItemSlotBg, RoundedCornerShape(4.dp))
      .border(
        1.dp,
        if (item != null) when (item.tier) {
          ItemTier.MYTHIC -> Color(0xFFE040FB)
          ItemTier.LEGENDARY -> OsrsGold
          ItemTier.RARE -> OsrsCyan
          else -> OsrsBorderStone
        } else OsrsBorderStone,
        RoundedCornerShape(4.dp)
      )
      .clickable {
        if (item != null) {
          onUnequip()
        }
      },
    contentAlignment = Alignment.Center
  ) {
    if (item != null) {
      Text(text = item.iconEmoji, fontSize = 22.sp)
    } else {
      Text(
        text = when (slot) {
          EquipmentSlot.HEAD -> "🪖"
          EquipmentSlot.CAPE -> "🧣"
          EquipmentSlot.AMULET -> "📿"
          EquipmentSlot.WEAPON -> "⚔️"
          EquipmentSlot.BODY -> "🛡️"
          EquipmentSlot.SHIELD -> "🔰"
          EquipmentSlot.LEGS -> "👖"
          EquipmentSlot.GLOVES -> "🧤"
          EquipmentSlot.BOOTS -> "👢"
          EquipmentSlot.RING -> "💍"
          EquipmentSlot.AMMO -> "🎯"
        },
        fontSize = 18.sp,
        color = Color(0x33FFFFFF)
      )
    }
  }
}
