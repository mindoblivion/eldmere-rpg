package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.combinedClickable
import com.example.data.local.SkillEntity
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ElectricBolt
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.EquippedItemEntity
import com.example.data.local.InventoryItemEntity
import com.example.data.model.EquipmentSlot
import com.example.data.model.GameCatalog
import com.example.data.model.ItemDefinition
import com.example.data.model.ItemTier
import com.example.ui.theme.DefaultOsrsTextStyle
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsDropShadow
import com.example.ui.theme.OsrsFontFamily
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsHpGreen
import com.example.ui.theme.OsrsHpRed
import com.example.ui.theme.OsrsItemSlotBg
import com.example.ui.theme.OsrsItemSlotBorder
import com.example.ui.theme.OsrsLightStone
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsPrayerCyan
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsRunEnergyGold
import com.example.ui.theme.OsrsSpecOrange
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow

/**
 * Side tab selection replicating the classic OSRS Mobile stone icon bar.
 * Sequence: Combat Stats, Skills, Quest Journal, Inventory, Worn Equipment,
 * Prayer, Magic Spellbook, Friends List, Clan Chat, Account Management,
 * Settings, Emotes, Music Player.
 */
enum class OsrsMobileSideTab(
  val id: String,
  val icon: String,
  val label: String,
  val testTag: String
) {
  COMBAT_STATS("combat_stats", "⚔️", "Combat Stats", "tab_combat_stats"),
  SKILLS("skills", "📊", "Skills", "tab_skills"),
  QUEST_JOURNAL("quest_journal", "📜", "Quest Journal", "tab_quest_journal"),
  INVENTORY("inventory", "🎒", "Inventory", "tab_inventory"),
  WORN_EQUIPMENT("worn_equipment", "🛡️", "Worn Equipment", "tab_worn_equipment"),
  PRAYER("prayer", "✝️", "Prayer", "tab_prayer"),
  MAGIC_SPELLBOOK("magic_spellbook", "🧙", "Magic Spellbook", "tab_magic_spellbook"),
  FRIENDS_LIST("friends_list", "😊", "Friends List", "tab_friends_list"),
  CLAN_CHAT("clan_chat", "👥", "Clan Chat", "tab_clan_chat"),
  ACCOUNT_MANAGEMENT("account_management", "👤", "Account Management", "tab_account_management"),
  SETTINGS("settings", "⚙️", "Settings", "tab_settings"),
  EMOTES("emotes", "🕺", "Emotes", "tab_emotes"),
  MUSIC_PLAYER("music_player", "🎵", "Music Player", "tab_music_player")
}

/**
 * Mobile function toggle mode for single-tap, tap-to-drop, and right-click menu.
 */
enum class OsrsMobileFunctionMode(
  val label: String,
  val icon: String,
  val color: Color
) {
  NORMAL("1-TAP", "👆", OsrsYellow),
  DROP("DROP", "🗑️", Color(0xFFFF3333)),
  MENU("MENU", "📋", OsrsCyan)
}

/**
 * High-fidelity layout overlay component replicating the authentic Old School RuneScape
 * Mobile HUD with interactive top-right circular minimap radar + vertical status orbs cluster,
 * left and right vertical stone tab strips, mobile function toggle button,
 * bottom-left collapsible parchment chatbox, and side drawer with 28-slot inventory grid.
 */
@Composable
fun OsrsClassicHudOverlay(
  // Vitals & Status
  currentHp: Int,
  maxHp: Int,
  currentPrayer: Int,
  maxPrayer: Int,
  runEnergy: Int = 100,
  isRunActive: Boolean = true,
  specEnergy: Int = 100,
  isSpecActive: Boolean = false,
  wildernessLevel: Int = 0,
  coins: Long = 0L,
  bloodMoney: Long = 0L,
  // Inventory & Equipment
  inventory: List<InventoryItemEntity> = emptyList(),
  equippedItems: List<EquippedItemEntity> = emptyList(),
  skills: List<SkillEntity> = emptyList(),
  xpDropEvents: List<com.example.data.model.OsrsXpDropEvent> = emptyList(),
  sessionTotalXp: Long = 0L,
  sessionStartTimeMillis: Long = System.currentTimeMillis(),
  lastTrainedSkillName: String = "Hitpoints",
  onClearXpDrop: (Long) -> Unit = {},
  onItemClick: (Int) -> Unit = {},
  onItemLongClick: (Int) -> Unit = {},
  onQuickEat: () -> Unit = {},
  onDropItem: (Int) -> Unit = {},
  // Minimap & World Actions
  compassAngle: Float = 0f,
  onResetCompass: () -> Unit = {},
  onToggleRun: () -> Unit = {},
  onToggleSpec: () -> Unit = {},
  onQuickPrayer: () -> Unit = {},
  onOpenWorldMap: () -> Unit = {},
  currentWorldNumber: Int = 302,
  activeOverheadPrayer: com.example.data.model.OverheadPrayer = com.example.data.model.OverheadPrayer.NONE,
  onTogglePrayer: (com.example.data.model.OverheadPrayer) -> Unit = {},
  onCastCombatSpell: (String) -> Unit = {},
  activeCombatStyle: String = "ACCURATE",
  onSelectCombatStyle: (String) -> Unit = {},
  onOpenWorldSwitcher: () -> Unit = {},
  onOpenBank: () -> Unit = {},
  onOpenGrandExchange: () -> Unit = {},
  // Chat actions
  onExecuteCommand: (String) -> Unit = {},
  onBroadcastChatMessage: (String) -> Unit = {},
  // Navigation & External Tab overrides
  onSelectTab: ((OsrsMobileSideTab) -> Unit)? = null,
  modifier: Modifier = Modifier,
  // Main viewport content (e.g. 3D/2.5D game canvas)
  gameViewport: @Composable () -> Unit
) {
  var activeSideTab by remember { mutableStateOf<OsrsMobileSideTab?>(OsrsMobileSideTab.INVENTORY) }
  var functionMode by remember { mutableStateOf(OsrsMobileFunctionMode.NORMAL) }
  var isChatExpanded by remember { mutableStateOf(false) }
  var isChatPinnedOpen by remember { mutableStateOf(false) }
  var isXpTrackerOpen by remember { mutableStateOf(false) }
  var selectedItemForAction by remember { mutableStateOf<Pair<Int, ItemDefinition>?>(null) }

  CompositionLocalProvider(
    LocalTextStyle provides DefaultOsrsTextStyle
  ) {
    Box(
      modifier = modifier
        .fillMaxSize()
        .testTag("osrs_classic_hud_container")
    ) {
    // 1. Center Game Viewport Canvas
    Box(
      modifier = Modifier
        .fillMaxSize()
        .testTag("osrs_game_viewport")
    ) {
      gameViewport()
    }

    // 1.5. Floating OSRS XP Drops Overlay (Top Center)
    OsrsXpDropsFloatingOverlay(
      xpDrops = xpDropEvents,
      onClearDrop = onClearXpDrop,
      modifier = Modifier
        .align(Alignment.TopCenter)
        .padding(top = 18.dp)
    )

    // 2. Top-Left OSRS Mobile Status Bar & Context Action Tooltip
    Column(
      modifier = Modifier
        .align(Alignment.TopStart)
        .padding(start = 4.dp, top = 4.dp),
      verticalArrangement = Arrangement.spacedBy(2.dp)
    ) {
      // OSRS Mobile Top Status Strip
      Row(
        modifier = Modifier
          .clip(RoundedCornerShape(4.dp))
          .background(Color(0xD91B1611))
          .border(1.dp, Color(0xFF423525), RoundedCornerShape(4.dp))
          .padding(horizontal = 5.dp, vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        // World Switcher Pill Button
        Row(
          modifier = Modifier
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF382C1E))
            .border(0.8.dp, OsrsGold, RoundedCornerShape(3.dp))
            .clickable { onOpenWorldSwitcher() }
            .padding(horizontal = 4.dp, vertical = 1.5.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(2.dp)
        ) {
          Text(text = "🌐", fontSize = 9.sp)
          Text(
            text = "World $currentWorldNumber",
            color = OsrsYellow,
            fontSize = 8.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
        }

        // Ping & FPS
        Text(
          text = "24ms • 50 FPS",
          color = OsrsYellow,
          fontSize = 8.sp,
          fontFamily = OsrsFontFamily,
          style = DefaultOsrsTextStyle
        )

        // Battery & Time
        Text(
          text = "🔋 85%",
          color = OsrsGreen,
          fontSize = 8.sp,
          fontFamily = OsrsFontFamily,
          style = DefaultOsrsTextStyle
        )

        // Danger Indicator (Wilderness skull or Safe Zone shield)
        if (wildernessLevel > 0) {
          Row(
            modifier = Modifier
              .clip(RoundedCornerShape(2.dp))
              .background(Color(0xFF5E1212))
              .border(0.8.dp, Color(0xFFFF4444), RoundedCornerShape(2.dp))
              .padding(horizontal = 3.dp, vertical = 1.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(2.dp)
          ) {
            Text(text = "💀", fontSize = 8.sp)
            Text(
              text = "Lvl $wildernessLevel",
              color = Color.White,
              fontSize = 8.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily
            )
          }
        } else {
          Row(
            modifier = Modifier
              .clip(RoundedCornerShape(2.dp))
              .background(Color(0xFF13381B))
              .border(0.8.dp, Color(0xFF00E676), RoundedCornerShape(2.dp))
              .padding(horizontal = 3.dp, vertical = 1.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(2.dp)
          ) {
            Text(text = "🛡️", fontSize = 8.sp)
            Text(
              text = "Safe",
              color = Color(0xFF00FF80),
              fontSize = 8.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily
            )
          }
        }
      }

      // Context Action Tooltip below the status strip
      OsrsClassicContextActionTooltip(
        activeAction = "Walk here",
        modifier = Modifier.padding(start = 2.dp)
      )
    }

    // Weapon special attack detection
    val equippedWeapon = equippedItems.find { it.slotName == "WEAPON" }
    val weaponDef = equippedWeapon?.let { GameCatalog.getItem(it.itemId) }
    val hasSpecialWeapon = weaponDef != null && (weaponDef.specialAttackCost > 0 || weaponDef.specialAttackName != null)

    // 3. Top-Right Cluster: Status Orbs + Minimap Radar + XP Orb Button (OSRS Mobile Authentic Layout)
    Row(
      modifier = Modifier
        .align(Alignment.TopEnd)
        .padding(end = 4.dp, top = 4.dp),
      horizontalArrangement = Arrangement.spacedBy(4.dp),
      verticalAlignment = Alignment.Top
    ) {
      // 4 Status Orbs stacked vertically to the left of the Minimap
      Column(
        verticalArrangement = Arrangement.spacedBy(2.dp),
        horizontalAlignment = Alignment.End
      ) {
        OsrsMobileStoneCircularOrb(
          orbType = OsrsOrbType.HITPOINTS,
          currentVal = currentHp,
          maxVal = maxHp,
          fillPercent = (currentHp.toFloat() / maxHp.toFloat()).coerceIn(0f, 1f),
          isActive = currentHp < maxHp,
          onClick = onQuickEat,
          testTag = "osrs_orb_hp"
        )

        OsrsMobileStoneCircularOrb(
          orbType = OsrsOrbType.PRAYER,
          currentVal = currentPrayer,
          maxVal = maxPrayer,
          fillPercent = (currentPrayer.toFloat() / maxPrayer.toFloat()).coerceIn(0f, 1f),
          isActive = currentPrayer > 0,
          onClick = onQuickPrayer,
          testTag = "osrs_orb_prayer"
        )

        OsrsMobileStoneCircularOrb(
          orbType = OsrsOrbType.RUN_ENERGY,
          currentVal = runEnergy,
          maxVal = 100,
          fillPercent = (runEnergy.toFloat() / 100f).coerceIn(0f, 1f),
          isActive = isRunActive,
          onClick = onToggleRun,
          testTag = "osrs_orb_run"
        )

        if (hasSpecialWeapon) {
          OsrsMobileStoneCircularOrb(
            orbType = OsrsOrbType.SPECIAL_ATTACK,
            currentVal = specEnergy,
            maxVal = 100,
            fillPercent = (specEnergy.toFloat() / 100f).coerceIn(0f, 1f),
            isActive = isSpecActive,
            onClick = onToggleSpec,
            testTag = "osrs_orb_spec"
          )
        }
      }

      // Minimap Column
      Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(3.dp)
      ) {
        OsrsClassicMinimapOnlyWidget(
          wildernessLevel = wildernessLevel,
          compassAngle = compassAngle,
          onResetCompass = onResetCompass,
          onOpenWorldMap = onOpenWorldMap
        )

        OsrsXpOrbButton(
          sessionTotalXp = sessionTotalXp,
          isOpen = isXpTrackerOpen,
          onClick = { isXpTrackerOpen = !isXpTrackerOpen }
        )

        AnimatedVisibility(
          visible = isXpTrackerOpen,
          enter = fadeIn() + slideInVertically(),
          exit = fadeOut() + slideOutVertically()
        ) {
          OsrsXpTrackerOverlayPanel(
            sessionTotalXp = sessionTotalXp,
            sessionStartTimeMillis = sessionStartTimeMillis,
            lastTrainedSkillName = lastTrainedSkillName,
            skills = skills,
            onClose = { isXpTrackerOpen = false }
          )
        }
      }
    }

    // 4. Floating Left-Edge OSRS Mobile Controls (Function Button + Secondary Side Stones)
    Column(
      modifier = Modifier
        .align(Alignment.CenterStart)
        .padding(start = 4.dp),
      verticalArrangement = Arrangement.spacedBy(3.dp),
      horizontalAlignment = Alignment.CenterHorizontally
    ) {
      OsrsMobileFunctionButton(
        currentMode = functionMode,
        onToggleMode = {
          functionMode = when (functionMode) {
            OsrsMobileFunctionMode.NORMAL -> OsrsMobileFunctionMode.DROP
            OsrsMobileFunctionMode.DROP -> OsrsMobileFunctionMode.MENU
            OsrsMobileFunctionMode.MENU -> OsrsMobileFunctionMode.NORMAL
          }
        }
      )

      val leftTabs = listOf(
        OsrsMobileSideTab.CLAN_CHAT,
        OsrsMobileSideTab.FRIENDS_LIST,
        OsrsMobileSideTab.SETTINGS,
        OsrsMobileSideTab.EMOTES,
        OsrsMobileSideTab.MUSIC_PLAYER,
        OsrsMobileSideTab.ACCOUNT_MANAGEMENT
      )
      leftTabs.forEach { tab ->
        OsrsMobileStoneButton(
          tab = tab,
          isSelected = activeSideTab == tab,
          onClick = {
            activeSideTab = if (activeSideTab == tab) null else tab
            if (activeSideTab != null) onSelectTab?.invoke(activeSideTab!!)
          }
        )
      }
    }

    // 5. Floating Right-Edge OSRS Mobile Primary Side Stones (Combat, Skills, Quests, Inv, Equip, Prayer, Magic)
    Column(
      modifier = Modifier
        .align(Alignment.CenterEnd)
        .padding(end = 4.dp),
      verticalArrangement = Arrangement.spacedBy(3.dp),
      horizontalAlignment = Alignment.CenterHorizontally
    ) {
      val rightTabs = listOf(
        OsrsMobileSideTab.COMBAT_STATS,
        OsrsMobileSideTab.SKILLS,
        OsrsMobileSideTab.QUEST_JOURNAL,
        OsrsMobileSideTab.INVENTORY,
        OsrsMobileSideTab.WORN_EQUIPMENT,
        OsrsMobileSideTab.PRAYER,
        OsrsMobileSideTab.MAGIC_SPELLBOOK
      )
      rightTabs.forEach { tab ->
        OsrsMobileStoneButton(
          tab = tab,
          isSelected = activeSideTab == tab,
          onClick = {
            activeSideTab = if (activeSideTab == tab) null else tab
            if (activeSideTab != null) onSelectTab?.invoke(activeSideTab!!)
          }
        )
      }
    }

    // 6. Floating Side Tab Drawer (Inventory, Equipment, Prayers, Spells, etc.)
    val isRightTab = activeSideTab in listOf(
      OsrsMobileSideTab.COMBAT_STATS,
      OsrsMobileSideTab.SKILLS,
      OsrsMobileSideTab.QUEST_JOURNAL,
      OsrsMobileSideTab.INVENTORY,
      OsrsMobileSideTab.WORN_EQUIPMENT,
      OsrsMobileSideTab.PRAYER,
      OsrsMobileSideTab.MAGIC_SPELLBOOK
    )

    AnimatedVisibility(
      visible = activeSideTab != null,
      enter = fadeIn() + expandVertically(),
      exit = fadeOut() + shrinkVertically(),
      modifier = Modifier
        .align(if (isRightTab) Alignment.BottomEnd else Alignment.BottomStart)
        .padding(
          start = if (isRightTab) 0.dp else 44.dp,
          end = if (isRightTab) 44.dp else 0.dp,
          bottom = 4.dp
        )
    ) {
      Box(
        modifier = Modifier
          .width(204.dp)
          .height(260.dp)
          .clip(RoundedCornerShape(6.dp))
          .background(Color(0xEB1A1510))
          .border(1.5.dp, OsrsBorderGold, RoundedCornerShape(6.dp))
          .border(1.dp, OsrsBorderStone, RoundedCornerShape(5.dp))
          .padding(5.dp)
          .testTag("osrs_hud_tab_drawer")
      ) {
        when (activeSideTab) {
          OsrsMobileSideTab.COMBAT_STATS -> {
            OsrsHudClassicCombatTab(
              isSpecActive = isSpecActive,
              specEnergy = specEnergy,
              activeCombatStyle = activeCombatStyle,
              onSelectCombatStyle = onSelectCombatStyle,
              onToggleSpec = onToggleSpec,
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.SKILLS -> {
            OsrsHudClassicSkillsTab(
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.QUEST_JOURNAL -> {
            OsrsHudClassicQuestsTab(
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.INVENTORY -> {
            OsrsHudClassic28InventoryGrid(
              inventory = inventory,
              functionMode = functionMode,
              onItemClick = onItemClick,
              onDropItem = onDropItem,
              onItemActionMenu = { slot, def ->
                selectedItemForAction = Pair(slot, def)
              }
            )
          }
          OsrsMobileSideTab.WORN_EQUIPMENT -> {
            OsrsHudClassicEquipmentTab(
              equippedItems = equippedItems,
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.PRAYER -> {
            OsrsHudClassicPrayerTab(
              currentPrayer = currentPrayer,
              maxPrayer = maxPrayer,
              activeOverheadPrayer = activeOverheadPrayer,
              onTogglePrayer = onTogglePrayer,
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.MAGIC_SPELLBOOK -> {
            OsrsHudClassicSpellbookTab(
              onCastCombatSpell = onCastCombatSpell,
              onExecuteTeleport = { cmd -> onExecuteCommand(cmd) },
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.FRIENDS_LIST -> {
            OsrsHudClassicClanFriendsTab(
              tabType = "Friends List",
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.CLAN_CHAT -> {
            OsrsHudClassicClanFriendsTab(
              tabType = "Clan Chat",
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.ACCOUNT_MANAGEMENT -> {
            OsrsHudClassicAccountManagementTab(
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.SETTINGS -> {
            OsrsHudClassicSettingsTab(
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.EMOTES -> {
            OsrsHudClassicEmotesTab(
              onPerformEmote = { emote ->
                onBroadcastChatMessage("* Performs emote: $emote *")
              },
              onClose = { activeSideTab = null }
            )
          }
          OsrsMobileSideTab.MUSIC_PLAYER -> {
            OsrsHudClassicMusicTab(
              onPlayTrack = { track ->
                onBroadcastChatMessage("Now playing: $track 🎵")
              },
              onClose = { activeSideTab = null }
            )
          }
          null -> {}
        }
      }
    }

    // 7. Floating Bottom-Left Collapsible Chatbox Overlay
    if (!(!isRightTab && activeSideTab != null)) {
      OsrsClassicCollapsibleChatbox(
        isExpanded = isChatExpanded || isChatPinnedOpen,
        onToggleExpand = { isChatExpanded = !isChatExpanded },
        onExecuteCommand = onExecuteCommand,
        onBroadcastMessage = onBroadcastChatMessage,
        modifier = Modifier
          .align(Alignment.BottomStart)
          .padding(bottom = 4.dp, start = 44.dp)
          .fillMaxWidth(if (activeSideTab != null) 0.42f else 0.55f)
      )
    }

    // 8. Context Action Pop-up dialog if player tapped an inventory slot in menu mode or long pressed
    selectedItemForAction?.let { (slot, itemDef) ->
      OsrsClassicItemMenuDialog(
        slotIndex = slot,
        item = itemDef,
        onDismiss = { selectedItemForAction = null },
        onUse = {
          onItemClick(slot)
          selectedItemForAction = null
        },
        onDrop = {
          onDropItem(slot)
          selectedItemForAction = null
        },
        onExamine = {
          onBroadcastChatMessage("Examine ${itemDef.name}: ${itemDef.examine}")
          selectedItemForAction = null
        }
      )
    }
  }
  }
}

/**
 * Authentic OSRS Mobile Top-Left Target Action Tooltip.
 * Displays the current hovered/focused interaction, e.g. "Walk here",
 * "Attack Guard (level: 21)", "Chop down Yew tree", "Mine Runite rock", "Take Coins".
 */
@Composable
fun OsrsClassicContextActionTooltip(
  activeAction: String = "Walk here",
  modifier: Modifier = Modifier
) {
  Box(
    modifier = modifier
      .clip(RoundedCornerShape(4.dp))
      .background(Color(0xD9120F0D))
      .border(1.dp, Color(0xFF42372A), RoundedCornerShape(4.dp))
      .padding(horizontal = 8.dp, vertical = 3.dp)
  ) {
    Text(
      text = activeAction,
      color = if (activeAction.startsWith("Attack")) OsrsYellow
              else if (activeAction.contains("tree") || activeAction.contains("rock")) OsrsCyan
              else OsrsTextParchment,
      fontSize = 11.sp,
      fontWeight = FontWeight.Bold,
      fontFamily = OsrsFontFamily,
      style = DefaultOsrsTextStyle
    )
  }
}

/**
 * Minimap radar and Status Orbs (Hitpoints, Prayer, Run Energy, Special Attack)
 * styled directly after the OSRS Mobile top-right cluster.
 */
/**
 * Minimap radar and 4 vertically-stacked circular status orbs
 * (Hitpoints, Prayer, Run Energy, and Special Attack) positioned to the left of the minimap.
 * Strictly adheres to authentic OSRS Mobile design with no coin/multiplier counters.
 */
@Composable
fun OsrsClassicMinimapOnlyWidget(
  wildernessLevel: Int,
  compassAngle: Float,
  onResetCompass: () -> Unit,
  onOpenWorldMap: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(
    modifier = modifier,
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(4.dp)
  ) {
      // 1. Circular Minimap Widget (with rotating compass at top)
      Box(
        modifier = Modifier
          .size(96.dp)
          .testTag("osrs_classic_minimap_box"),
        contentAlignment = Alignment.Center
      ) {
        // Minimap Radar Canvas
        Canvas(modifier = Modifier.fillMaxSize()) {
          val center = Offset(size.width / 2f, size.height / 2f)
          val outerRadius = size.width / 2f
          val innerRadius = outerRadius - 4f

          // Outer Dark Stone Bezel
          drawCircle(
            brush = Brush.radialGradient(
              colors = listOf(Color(0xFF4A3E31), Color(0xFF221C16), Color(0xFF0F0D0A)),
              center = center,
              radius = outerRadius
            ),
            radius = outerRadius
          )

          // Gold / Bronze Rim
          drawCircle(
            color = Color(0xFF8B6F3E),
            radius = innerRadius + 1f,
            style = Stroke(width = 2.5f)
          )

          // Radar Terrain Surface
          drawCircle(
            brush = Brush.radialGradient(
              colors = listOf(Color(0xFF2A381F), Color(0xFF162411), Color(0xFF0F170C)),
              center = center,
              radius = innerRadius
            ),
            radius = innerRadius
          )

          // Subtle Hazard / Wilderness Tile Tint (~25-30% opacity soft red gradient fading at boundary)
          if (wildernessLevel > 0) {
            val wildyTopY = center.y - innerRadius
            val wildyBoundaryY = center.y - innerRadius * 0.18f
            drawCircle(
              brush = Brush.verticalGradient(
                0.0f to Color(0x48FF2A2A), // ~28% soft red at northern wilderness depth
                0.55f to Color(0x30FF2A2A), // ~19% soft red
                0.85f to Color(0x12FF2A2A), // ~7% subtle fade
                1.0f to Color.Transparent,  // 0% transparent at boundary
                startY = wildyTopY,
                endY = wildyBoundaryY
              ),
              radius = innerRadius,
              center = center
            )
            // Soft Wilderness Ditch demarcation indicator
            val ditchY = center.y - innerRadius * 0.28f
            val chordHalfWidth = kotlin.math.sqrt(innerRadius * innerRadius - (innerRadius * 0.28f) * (innerRadius * 0.28f))
            drawLine(
              brush = Brush.horizontalGradient(
                listOf(Color.Transparent, Color(0x33FF4444), Color(0x55FF4444), Color(0x33FF4444), Color.Transparent),
                startX = center.x - chordHalfWidth,
                endX = center.x + chordHalfWidth
              ),
              start = Offset(center.x - chordHalfWidth, ditchY),
              end = Offset(center.x + chordHalfWidth, ditchY),
              strokeWidth = 1f
            )
          }

          // Subtle Radar Crosshairs
          drawLine(
            color = Color(0x1FFFFFFF),
            start = Offset(center.x, 8f),
            end = Offset(center.x, size.height - 8f),
            strokeWidth = 1f
          )
          drawLine(
            color = Color(0x1FFFFFFF),
            start = Offset(8f, center.y),
            end = Offset(size.width - 8f, center.y),
            strokeWidth = 1f
          )

          // OSRS Minimap Colored Blips (Standard Dot Conventions):
          // 1. Local Player (Center White Dot with dark border)
          drawCircle(
            color = Color.White,
            radius = 3.5f,
            center = center
          )
          drawCircle(
            color = Color.Black,
            radius = 3.5f,
            center = center,
            style = Stroke(width = 0.8f)
          )

          // 2. Other Players (White Dots)
          val otherPlayerBlips = listOf(
            Offset(center.x + 24f, center.y - 12f),
            Offset(center.x - 22f, center.y + 16f)
          )
          otherPlayerBlips.forEach { pos ->
            drawCircle(color = Color.White, radius = 2.5f, center = pos)
            drawCircle(color = Color(0xFF222222), radius = 2.5f, center = pos, style = Stroke(0.5f))
          }

          // 3. NPCs & Monsters (Yellow Dots)
          val npcBlips = listOf(
            Offset(center.x - 18f, center.y - 18f),
            Offset(center.x + 16f, center.y + 20f),
            Offset(center.x - 28f, center.y - 8f),
            Offset(center.x + 22f, center.y - 20f)
          )
          npcBlips.forEach { pos ->
            drawCircle(color = Color(0xFFFFEE00), radius = 2.5f, center = pos)
            drawCircle(color = Color(0xFF333300), radius = 2.5f, center = pos, style = Stroke(0.5f))
          }

          // 4. Ground Items & Loot Drops (Red Dots)
          val groundItemBlips = listOf(
            Offset(center.x + 6f, center.y + 26f),
            Offset(center.x - 12f, center.y + 24f),
            Offset(center.x + 18f, center.y - 26f)
          )
          groundItemBlips.forEach { pos ->
            drawCircle(color = Color(0xFFFF0000), radius = 2.2f, center = pos)
            drawCircle(color = Color(0xFF440000), radius = 2.2f, center = pos, style = Stroke(0.5f))
          }
        }

        // Rotating Compass Arrow at the Top of the minimap
        Box(
          modifier = Modifier
            .size(26.dp)
            .align(Alignment.TopCenter)
            .offset(y = (-4).dp)
            .clip(CircleShape)
            .background(Color(0xFF1B1713))
            .border(1.2.dp, OsrsBorderGold, CircleShape)
            .clickable { onResetCompass() }
            .testTag("osrs_minimap_compass"),
          contentAlignment = Alignment.Center
        ) {
          Canvas(
            modifier = Modifier
              .size(18.dp)
              .rotate(compassAngle)
          ) {
            val cx = size.width / 2f
            val cy = size.height / 2f

            // Dual-tone diamond needle (Red North / Silver South)
            val northPath = Path().apply {
              moveTo(cx, 1f)
              lineTo(cx + 4f, cy)
              lineTo(cx - 4f, cy)
              close()
            }
            drawPath(northPath, color = Color(0xFFFF2222))

            val southPath = Path().apply {
              moveTo(cx, size.height - 1f)
              lineTo(cx + 4f, cy)
              lineTo(cx - 4f, cy)
              close()
            }
            drawPath(southPath, color = Color(0xFFC0C0C0))

            // Center Brass Pivot Dot
            drawCircle(color = Color(0xFFFFD700), radius = 2f, center = Offset(cx, cy))
          }
        }
      }

      // 2. Square 'World Map' Button & Danger Zone Indicator below the minimap circle
      Row(
        horizontalArrangement = Arrangement.spacedBy(4.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        // Small Square World Map Button
        Box(
          modifier = Modifier
            .size(26.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF221C16))
            .border(1.2.dp, OsrsBorderGold, RoundedCornerShape(4.dp))
            .clickable { onOpenWorldMap() }
            .testTag("osrs_square_world_map_button"),
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = Icons.Default.Map,
            contentDescription = "Open World Map",
            tint = OsrsGold,
            modifier = Modifier.size(15.dp)
          )
        }

        // Authentic OSRS Wilderness Level Indicator (shows clean single label e.g. "Lvl 47")
        if (wildernessLevel > 0) {
          Box(
            modifier = Modifier
              .height(26.dp)
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xE62A0D0D))
              .border(1.2.dp, Color(0xFFFF4444), RoundedCornerShape(4.dp))
              .padding(horizontal = 6.dp),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = "Lvl $wildernessLevel",
              color = Color(0xFFFFD700),
              fontSize = 10.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily,
              style = DefaultOsrsTextStyle
            )
          }
        }
      }
    }
}

enum class OsrsOrbType(
  val borderColor: Color,
  val activeBorderColor: Color,
  val activeFluidColor: Color
) {
  HITPOINTS(
    borderColor = Color(0xFFD32F2F), // Red border
    activeBorderColor = Color(0xFFFF5252),
    activeFluidColor = Color(0xFF00C853)
  ),
  PRAYER(
    borderColor = Color(0xFF0288D1), // Blue border
    activeBorderColor = Color(0xFF00E5FF),
    activeFluidColor = Color(0xFF00E5FF)
  ),
  RUN_ENERGY(
    borderColor = Color(0xFF2E7D32), // Green border
    activeBorderColor = Color(0xFF00E676),
    activeFluidColor = Color(0xFFFFD700)
  ),
  SPECIAL_ATTACK(
    borderColor = Color(0xFFFF9100), // Orange border
    activeBorderColor = Color(0xFFFFB300),
    activeFluidColor = Color(0xFFFF9100)
  )
}

/**
 * Authentic Stone-Textured Circular OSRS Mobile Status Orb.
 * Features 3D chiselled stone beveling, themed border, radial fluid level fill,
 * authentic OSRS glyph/icon, and high-contrast numeric readout.
 */
@Composable
fun OsrsMobileStoneCircularOrb(
  orbType: OsrsOrbType,
  currentVal: Int,
  maxVal: Int,
  fillPercent: Float,
  isActive: Boolean,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  testTag: String = ""
) {
  val fluidColor = when (orbType) {
    OsrsOrbType.HITPOINTS -> if (fillPercent > 0.5f) Color(0xFF00D13B) else if (fillPercent > 0.2f) Color(0xFFFFB300) else Color(0xFFFF2222)
    OsrsOrbType.PRAYER -> Color(0xFF00E5FF)
    OsrsOrbType.RUN_ENERGY -> if (isActive) Color(0xFFFFD700) else Color(0xFF8D7344)
    OsrsOrbType.SPECIAL_ATTACK -> if (isActive) Color(0xFFFF9100) else Color(0xFF75502A)
  }

  val effectiveBorderColor = if (isActive) orbType.activeBorderColor else orbType.borderColor

  Row(
    modifier = modifier
      .clip(RoundedCornerShape(20.dp))
      .background(Color(0xE61A1612))
      .border(
        width = 1.4.dp,
        color = effectiveBorderColor,
        shape = RoundedCornerShape(20.dp)
      )
      .clickable { onClick() }
      .padding(start = 2.dp, end = 7.dp, top = 2.dp, bottom = 2.dp)
      .testTag(testTag),
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(4.dp)
  ) {
    // Stone Circular Orb Medallion
    Box(
      modifier = Modifier.size(28.dp),
      contentAlignment = Alignment.Center
    ) {
      Canvas(modifier = Modifier.fillMaxSize()) {
        val center = Offset(size.width / 2f, size.height / 2f)
        val outerRadius = size.width / 2f
        val innerRadius = outerRadius - 3.5f

        // 1. Chiselled Stone Outer Bezel (radial stone shading)
        drawCircle(
          brush = Brush.radialGradient(
            colors = listOf(
              Color(0xFF4E4133),
              Color(0xFF2C241B),
              Color(0xFF13100C)
            ),
            center = center,
            radius = outerRadius
          ),
          radius = outerRadius
        )

        // 2. Themed Border Rim
        drawCircle(
          color = effectiveBorderColor,
          radius = outerRadius - 1f,
          style = Stroke(width = 1.4f)
        )

        // 3. Inner Dark Well / Void
        drawCircle(
          color = Color(0xFF090705),
          radius = innerRadius
        )

        // 4. Fluid Level Sweep Arc (Bottom-up circular meter)
        val sweepAngle = fillPercent * 360f
        drawArc(
          brush = Brush.radialGradient(
            colors = listOf(fluidColor.copy(alpha = 0.95f), fluidColor.copy(alpha = 0.7f), Color(0xFF110D08)),
            center = center,
            radius = innerRadius
          ),
          startAngle = 90f - (sweepAngle / 2f),
          sweepAngle = sweepAngle,
          useCenter = true,
          size = Size(innerRadius * 2, innerRadius * 2),
          topLeft = Offset(center.x - innerRadius, center.y - innerRadius)
        )

        // 5. Specular highlight & stone bevel groove
        drawCircle(
          color = Color(0x33FFFFFF),
          radius = innerRadius,
          style = Stroke(width = 1f)
        )
      }

      // Center Icon:
      when (orbType) {
        OsrsOrbType.HITPOINTS -> {
          Icon(
            imageVector = Icons.Default.Favorite,
            contentDescription = "Hitpoints",
            tint = Color(0xFFFF3B30),
            modifier = Modifier.size(13.dp)
          )
        }
        OsrsOrbType.PRAYER -> {
          Text(
            text = "✝️",
            fontSize = 12.sp,
            textAlign = TextAlign.Center
          )
        }
        OsrsOrbType.RUN_ENERGY -> {
          Icon(
            imageVector = Icons.Default.ElectricBolt,
            contentDescription = "Run Energy",
            tint = if (isActive) Color(0xFFFFEB3B) else Color(0xFFB0BEC5),
            modifier = Modifier.size(13.dp)
          )
        }
        OsrsOrbType.SPECIAL_ATTACK -> {
          Text(
            text = "⚔️",
            fontSize = 12.sp,
            textAlign = TextAlign.Center
          )
        }
      }
    }

    // Number text (Authentic OSRS font & shadow)
    Text(
      text = "$currentVal",
      color = if (currentVal == 0) Color(0xFFFF4444) else if (isActive) Color(0xFFFFEE33) else Color(0xFFF2E6D0),
      fontSize = 11.sp,
      fontWeight = FontWeight.Bold,
      fontFamily = OsrsFontFamily,
      style = DefaultOsrsTextStyle
    )
  }
}

/**
 * Bottom-Left Collapsible Parchment Chatbox with yellow and white text only.
 */
@Composable
fun OsrsClassicCollapsibleChatbox(
  isExpanded: Boolean,
  onToggleExpand: () -> Unit,
  onExecuteCommand: (String) -> Unit,
  onBroadcastMessage: (String) -> Unit,
  modifier: Modifier = Modifier
) {
  var chatFilter by remember { mutableStateOf("All") }
  var inputText by remember { mutableStateOf("") }
  val filters = listOf("All", "Game", "Public", "Private", "Clan", "Trade")

  val chatMessages = remember {
    mutableStateListOf(
      Triple("Welcome to Old School RuneScape.", OsrsYellow, "Game"),
      Triple("Your total level is 2277.", Color.White, "Game"),
      Triple("All 23 skills are level 99.", Color.White, "Game"),
      Triple("Mod Ash: Welcome to Old School RuneScape Mobile!", OsrsYellow, "Public"),
      Triple("[Clan] [Woox]: Raids 3 Mass starting at 8 PM UTC in W365", OsrsCyan, "Clan"),
      Triple("[Trade] [MerchKing]: Buying all raw sharks 1.2k ea! W302 Varrock", OsrsGreen, "Trade"),
      Triple("[Private] [Zezima]: Nice 99 Slayer cape!", Color(0xFF00FFFF), "Private")
    )
  }

  val listState = rememberLazyListState()

  Box(
    modifier = modifier
      .clip(RoundedCornerShape(6.dp))
      .background(Color(0x8814100C))
      .border(1.5.dp, OsrsBorderGold, RoundedCornerShape(6.dp))
      .border(0.5.dp, OsrsBorderStone, RoundedCornerShape(5.dp))
      .padding(4.dp)
      .testTag("osrs_classic_chatbox")
  ) {
    Column {
      // Chatbox Header & Collapser Bar
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .background(Color(0xFF28221B), RoundedCornerShape(4.dp))
          .padding(horizontal = 6.dp, vertical = 2.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Row(
          horizontalArrangement = Arrangement.spacedBy(4.dp),
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "📜 Chatbox",
            color = OsrsYellow,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
        }

        // Expand / Collapse Chevron
        Box(
          modifier = Modifier
            .size(18.dp)
            .clip(RoundedCornerShape(2.dp))
            .background(Color(0xFF382F25))
            .clickable { onToggleExpand() },
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = if (isExpanded) Icons.Default.ExpandMore else Icons.Default.ExpandLess,
            contentDescription = "Toggle Chat Height",
            tint = OsrsYellow,
            modifier = Modifier.size(14.dp)
          )
        }
      }

      // Scrollable Message Window (Yellow, Cyan, Green and White Text)
      val filteredMessages = if (chatFilter == "All") chatMessages else chatMessages.filter { it.third == chatFilter }
      LazyColumn(
        state = listState,
        modifier = Modifier
          .fillMaxWidth()
          .height(if (isExpanded) 120.dp else 46.dp)
          .padding(horizontal = 4.dp, vertical = 2.dp),
        verticalArrangement = Arrangement.spacedBy(2.dp)
      ) {
        items(filteredMessages) { (msg, color, _) ->
          Text(
            text = msg,
            color = color,
            fontSize = 10.sp,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
        }
      }

      // Authentic OSRS Chat Tab Stone Strip (All, Game, Public, Private, Clan, Trade)
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .background(Color(0xFF181410), RoundedCornerShape(2.dp))
          .border(0.5.dp, Color(0xFF3B3227), RoundedCornerShape(2.dp))
          .horizontalScroll(rememberScrollState())
          .padding(horizontal = 2.dp, vertical = 1.dp),
        horizontalArrangement = Arrangement.spacedBy(2.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        filters.forEach { f ->
          val isSel = chatFilter == f
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(2.dp))
              .background(if (isSel) Color(0xFF4A3A22) else Color.Transparent)
              .border(
                width = if (isSel) 1.dp else 0.5.dp,
                color = if (isSel) OsrsBorderGold else Color.Transparent,
                shape = RoundedCornerShape(2.dp)
              )
              .clickable { chatFilter = f }
              .padding(horizontal = 5.dp, vertical = 2.dp)
              .testTag("chat_tab_${f.lowercase()}"),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = f,
              color = if (isSel) OsrsYellow else Color(0xFFB0A595),
              fontSize = 8.5.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily,
              maxLines = 1,
              softWrap = false,
              style = DefaultOsrsTextStyle
            )
          }
        }
      }

      Spacer(modifier = Modifier.height(2.dp))

      // Text Input Bar
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .background(Color(0xFF14120E), RoundedCornerShape(3.dp))
          .border(0.5.dp, OsrsBorderStone, RoundedCornerShape(3.dp))
          .padding(horizontal = 6.dp, vertical = 3.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        Text(
          text = when (chatFilter) {
            "Clan" -> "Clan Chat: "
            "Trade" -> "Trade Chat: "
            "Private" -> "Private Msg: "
            "Game" -> "Command :: "
            else -> "Press enter to chat..."
          },
          color = Color(0xFF8C8070),
          fontSize = 9.sp,
          fontFamily = OsrsFontFamily,
          style = DefaultOsrsTextStyle,
          modifier = Modifier.weight(1.2f)
        )

        BasicTextField(
          value = inputText,
          onValueChange = { inputText = it },
          singleLine = true,
          textStyle = androidx.compose.ui.text.TextStyle(
            color = Color.White,
            fontSize = 10.sp,
            fontFamily = OsrsFontFamily
          ),
          cursorBrush = SolidColor(OsrsYellow),
          keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
          keyboardActions = KeyboardActions(
            onSend = {
              if (inputText.isNotBlank()) {
                val clean = inputText.trim()
                if (clean.startsWith("::")) {
                  val cmd = clean.substring(2)
                  onExecuteCommand(cmd)
                  chatMessages.add(Triple("Executed: ::$cmd", Color.White, "Game"))
                } else {
                  when (chatFilter) {
                    "Clan" -> {
                      chatMessages.add(Triple("[Clan] [You]: $clean", OsrsCyan, "Clan"))
                      onBroadcastMessage("[Clan] $clean")
                    }
                    "Trade" -> {
                      chatMessages.add(Triple("[Trade] [You]: $clean", OsrsGreen, "Trade"))
                      onBroadcastMessage("[Trade] $clean")
                    }
                    "Private" -> {
                      chatMessages.add(Triple("[To Friend]: $clean", Color(0xFF00FFFF), "Private"))
                      onBroadcastMessage("[Private] $clean")
                    }
                    else -> {
                      chatMessages.add(Triple("[You]: $clean", OsrsYellow, "Public"))
                      onBroadcastMessage(clean)
                    }
                  }
                }
                inputText = ""
              }
            }
          ),
          modifier = Modifier
            .weight(2f)
            .padding(horizontal = 4.dp)
            .testTag("osrs_chat_input_field")
        )

        IconButton(
          onClick = {
            if (inputText.isNotBlank()) {
              val clean = inputText.trim()
              if (clean.startsWith("::")) {
                val cmd = clean.substring(2)
                onExecuteCommand(cmd)
                chatMessages.add(Triple("Executed: ::$cmd", Color.White, "Game"))
              } else {
                when (chatFilter) {
                  "Clan" -> {
                    chatMessages.add(Triple("[Clan] [You]: $clean", OsrsCyan, "Clan"))
                    onBroadcastMessage("[Clan] $clean")
                  }
                  "Trade" -> {
                    chatMessages.add(Triple("[Trade] [You]: $clean", OsrsGreen, "Trade"))
                    onBroadcastMessage("[Trade] $clean")
                  }
                  "Private" -> {
                    chatMessages.add(Triple("[To Friend]: $clean", Color(0xFF00FFFF), "Private"))
                    onBroadcastMessage("[Private] $clean")
                  }
                  else -> {
                    chatMessages.add(Triple("[You]: $clean", OsrsYellow, "Public"))
                    onBroadcastMessage(clean)
                  }
                }
              }
              inputText = ""
            }
          },
          modifier = Modifier.size(18.dp)
        ) {
          Icon(
            imageVector = Icons.Default.Send,
            contentDescription = "Send Chat",
            tint = OsrsYellow,
            modifier = Modifier.size(12.dp)
          )
        }
      }
    }
  }
}

/**
 * Authentic OSRS Mobile Function Toggle Button (Single-Tap, Tap-to-Drop, Right-Click Menu).
 */
@Composable
fun OsrsMobileFunctionButton(
  currentMode: OsrsMobileFunctionMode,
  onToggleMode: () -> Unit,
  modifier: Modifier = Modifier
) {
  Box(
    modifier = modifier
      .width(38.dp)
      .height(38.dp)
      .clip(RoundedCornerShape(4.dp))
      .background(
        when (currentMode) {
          OsrsMobileFunctionMode.DROP -> Color(0xFF5E1414)
          OsrsMobileFunctionMode.MENU -> Color(0xFF143E54)
          OsrsMobileFunctionMode.NORMAL -> Color(0xFF2C241B)
        }
      )
      .border(
        width = 1.5.dp,
        color = currentMode.color,
        shape = RoundedCornerShape(4.dp)
      )
      .clickable { onToggleMode() }
      .testTag("osrs_mobile_function_button"),
    contentAlignment = Alignment.Center
  ) {
    Column(
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.Center
    ) {
      Text(
        text = currentMode.icon,
        fontSize = 14.sp
      )
      Text(
        text = currentMode.label,
        color = currentMode.color,
        fontSize = 7.5.sp,
        fontWeight = FontWeight.Black,
        fontFamily = OsrsFontFamily,
        style = DefaultOsrsTextStyle
      )
    }
  }
}

/**
 * Authentic OSRS Mobile Vertical Stone Tab Button.
 */
@Composable
fun OsrsMobileStoneButton(
  tab: OsrsMobileSideTab,
  isSelected: Boolean,
  onClick: () -> Unit,
  modifier: Modifier = Modifier
) {
  Box(
    modifier = modifier
      .width(38.dp)
      .height(34.dp)
      .clip(RoundedCornerShape(4.dp))
      .background(
        if (isSelected) Color(0xFF5A4833) else Color(0xFF28211A)
      )
      .border(
        width = if (isSelected) 1.5.dp else 1.dp,
        color = if (isSelected) OsrsYellow else Color(0xFF42372A),
        shape = RoundedCornerShape(4.dp)
      )
      .clickable { onClick() }
      .testTag(tab.testTag),
    contentAlignment = Alignment.Center
  ) {
    Column(
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.Center
    ) {
      Text(
        text = tab.icon,
        fontSize = 13.sp,
        textAlign = TextAlign.Center
      )
      Text(
        text = when (tab) {
          OsrsMobileSideTab.COMBAT_STATS -> "Combat"
          OsrsMobileSideTab.SKILLS -> "Stats"
          OsrsMobileSideTab.QUEST_JOURNAL -> "Quest"
          OsrsMobileSideTab.INVENTORY -> "Inv"
          OsrsMobileSideTab.WORN_EQUIPMENT -> "Equip"
          OsrsMobileSideTab.PRAYER -> "Pray"
          OsrsMobileSideTab.MAGIC_SPELLBOOK -> "Mage"
          OsrsMobileSideTab.FRIENDS_LIST -> "Friends"
          OsrsMobileSideTab.CLAN_CHAT -> "Clan"
          OsrsMobileSideTab.ACCOUNT_MANAGEMENT -> "Account"
          OsrsMobileSideTab.SETTINGS -> "Options"
          OsrsMobileSideTab.EMOTES -> "Emotes"
          OsrsMobileSideTab.MUSIC_PLAYER -> "Music"
        },
        color = if (isSelected) OsrsYellow else Color(0xFFC0B29F),
        fontSize = 7.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily,
        style = DefaultOsrsTextStyle,
        maxLines = 1,
        softWrap = false,
        textAlign = TextAlign.Center
      )
    }
  }
}

/**
 * Authentic RuneScape Side Icon Stone Bar running horizontally at the bottom.
 */
@Composable
fun OsrsMobileStoneTabStrip(
  activeTab: OsrsMobileSideTab?,
  onTabClicked: (OsrsMobileSideTab) -> Unit,
  modifier: Modifier = Modifier
) {
  val tabs = OsrsMobileSideTab.values()

  Box(
    modifier = modifier
      .fillMaxWidth()
      .background(Color(0xFF1B1713))
      .border(1.dp, Color(0xFF4A3E31))
      .padding(horizontal = 4.dp, vertical = 3.dp)
      .testTag("osrs_bottom_stone_bar"),
    contentAlignment = Alignment.Center
  ) {
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .horizontalScroll(rememberScrollState()),
      horizontalArrangement = Arrangement.SpaceEvenly,
      verticalAlignment = Alignment.CenterVertically
    ) {
      tabs.forEach { tab ->
        val isSelected = activeTab == tab
        OsrsMobileStoneButton(
          tab = tab,
          isSelected = isSelected,
          onClick = { onTabClicked(tab) }
        )
      }
    }
  }
}

/**
 * Authentic 28-Slot OSRS Inventory Grid (4 columns x 7 rows) with tap-to-drop support,
 * item selection highlighting, and contextual actions.
 */
@Composable
fun OsrsHudClassic28InventoryGrid(
  inventory: List<InventoryItemEntity>,
  functionMode: OsrsMobileFunctionMode = OsrsMobileFunctionMode.NORMAL,
  onItemClick: (Int) -> Unit,
  onDropItem: (Int) -> Unit = {},
  onItemActionMenu: (Int, ItemDefinition) -> Unit,
  onUseItemOnItem: (sourceSlot: Int, targetSlot: Int) -> Unit = { _, _ -> },
  modifier: Modifier = Modifier
) {
  var selectedSlot by remember { mutableStateOf<Int?>(null) }

  OsrsClassicInventoryGrid(
    inventory = inventory,
    selectedSlot = selectedSlot,
    onSlotSelected = { selectedSlot = it },
    onItemClick = onItemClick,
    onDropItem = onDropItem,
    onUseItemOnItem = onUseItemOnItem,
    onItemContextMenu = onItemActionMenu,
    functionMode = functionMode,
    showDetailsPanel = true,
    allowItemSelection = true,
    modifier = modifier.fillMaxSize()
  )
}

/**
 * Equipment screen tab for classic HUD.
 */
@Composable
fun OsrsHudClassicEquipmentTab(
  equippedItems: List<EquippedItemEntity>,
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(
    modifier = modifier.fillMaxSize(),
    verticalArrangement = Arrangement.SpaceBetween
  ) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "🛡️ Equipment Stats",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    // Equipment Paperdoll layout (Helm, Cape, Amulet, Weapon, Body, Shield, Legs, Gloves, Boots, Ring)
    Column(
      modifier = Modifier
        .fillMaxWidth()
        .weight(1f)
        .padding(vertical = 4.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      val helm = equippedItems.find { it.slotName == EquipmentSlot.HEAD.name }
      val cape = equippedItems.find { it.slotName == EquipmentSlot.CAPE.name }
      val neck = equippedItems.find { it.slotName == EquipmentSlot.AMULET.name }
      val weapon = equippedItems.find { it.slotName == EquipmentSlot.WEAPON.name }
      val body = equippedItems.find { it.slotName == EquipmentSlot.BODY.name }
      val shield = equippedItems.find { it.slotName == EquipmentSlot.SHIELD.name }
      val legs = equippedItems.find { it.slotName == EquipmentSlot.LEGS.name }
      val boots = equippedItems.find { it.slotName == EquipmentSlot.BOOTS.name }

      // Head
      EquipmentSlotBox(helm, "🪖 Head")
      // Cape, Neck, Ammo
      Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        EquipmentSlotBox(cape, "🧣 Cape")
        EquipmentSlotBox(neck, "📿 Neck")
      }
      // Weapon, Body, Shield
      Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        EquipmentSlotBox(weapon, "⚔️ Main")
        EquipmentSlotBox(body, "🛡️ Body")
        EquipmentSlotBox(shield, "🛡️ Off")
      }
      // Legs & Boots
      Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        EquipmentSlotBox(legs, "👖 Legs")
        EquipmentSlotBox(boots, "👢 Feet")
      }
    }

    Text(
      text = "Equipped: ${equippedItems.size} items",
      color = OsrsTextMuted,
      fontSize = 9.sp,
      fontFamily = OsrsFontFamily,
      style = DefaultOsrsTextStyle,
      textAlign = TextAlign.Center,
      modifier = Modifier.fillMaxWidth()
    )
  }
}

@Composable
fun EquipmentSlotBox(
  equipped: EquippedItemEntity?,
  placeholder: String,
  modifier: Modifier = Modifier
) {
  val def = equipped?.let { GameCatalog.getItem(it.itemId) }
  Box(
    modifier = modifier
      .size(34.dp)
      .clip(RoundedCornerShape(3.dp))
      .background(Color(0xFF1E1A16))
      .border(1.dp, if (equipped != null) OsrsGold else Color(0xFF3B3329), RoundedCornerShape(3.dp)),
    contentAlignment = Alignment.Center
  ) {
    if (def != null) {
      Text(text = def.iconEmoji, fontSize = 16.sp)
    } else {
      Text(text = placeholder.take(2), fontSize = 10.sp, color = OsrsTextMuted, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
    }
  }
}

/**
 * Classic Prayer Tab for HUD Drawer.
 */
@Composable
fun OsrsHudClassicPrayerTab(
  currentPrayer: Int,
  maxPrayer: Int,
  activeOverheadPrayer: com.example.data.model.OverheadPrayer = com.example.data.model.OverheadPrayer.NONE,
  onTogglePrayer: (com.example.data.model.OverheadPrayer) -> Unit = {},
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  var activeBuffPrayers by remember { mutableStateOf(setOf("Burst of Str", "Rock Skin", "Clarity")) }

  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "✝️ Prayers ($currentPrayer/$maxPrayer)",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    LazyVerticalGrid(
      columns = GridCells.Fixed(3),
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(3.dp),
      horizontalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      val prayers = listOf(
        Pair("Thick Skin", "🛡️"),
        Pair("Burst of Str", "💪"),
        Pair("Clarity", "🎯"),
        Pair("Sharp Eye", "🏹"),
        Pair("Mystic Will", "🧙"),
        Pair("Rock Skin", "🪨"),
        Pair("Prot Magic", "🔮"),
        Pair("Prot Missiles", "🏹"),
        Pair("Prot Melee", "🗡️"),
        Pair("Retribution", "💥"),
        Pair("Redemption", "🕊️"),
        Pair("Smite", "💀"),
        Pair("Preserve", "⏳"),
        Pair("Chivalry", "👑"),
        Pair("Piety", "✨"),
        Pair("Rigour", "🦅"),
        Pair("Augury", "🦉")
      )

      items(prayers.size) { idx ->
        val (name, icon) = prayers[idx]
        val overheadType = when (name) {
          "Prot Magic" -> com.example.data.model.OverheadPrayer.PROTECT_MAGIC
          "Prot Missiles" -> com.example.data.model.OverheadPrayer.PROTECT_MISSILES
          "Prot Melee" -> com.example.data.model.OverheadPrayer.PROTECT_MELEE
          "Smite" -> com.example.data.model.OverheadPrayer.SMITE
          "Piety" -> com.example.data.model.OverheadPrayer.PIETY
          "Rigour" -> com.example.data.model.OverheadPrayer.RIGOUR
          "Augury" -> com.example.data.model.OverheadPrayer.AUGURY
          else -> null
        }

        val isActive = if (overheadType != null) {
          activeOverheadPrayer == overheadType
        } else {
          activeBuffPrayers.contains(name)
        }

        Box(
          modifier = Modifier
            .aspectRatio(1f)
            .clip(RoundedCornerShape(3.dp))
            .background(if (isActive) Color(0xFF0C384F) else Color(0xFF1E1A16))
            .border(
              width = if (isActive) 1.5.dp else 1.dp,
              color = if (isActive) Color(0xFF00E5FF) else Color(0xFF3F362D),
              shape = RoundedCornerShape(3.dp)
            )
            .clickable {
              if (overheadType != null) {
                if (activeOverheadPrayer == overheadType) {
                  onTogglePrayer(com.example.data.model.OverheadPrayer.NONE)
                } else {
                  onTogglePrayer(overheadType)
                }
              } else {
                activeBuffPrayers = if (activeBuffPrayers.contains(name)) {
                  activeBuffPrayers - name
                } else {
                  activeBuffPrayers + name
                }
              }
            },
          contentAlignment = Alignment.Center
        ) {
          Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
          ) {
            Text(text = icon, fontSize = 14.sp)
            Text(
              text = name.take(7),
              color = if (isActive) Color(0xFF00E5FF) else OsrsTextParchment,
              fontSize = 7.5.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily,
              style = DefaultOsrsTextStyle,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis
            )
          }
        }
      }
    }
  }
}

/**
 * Classic Spellbook Tab for HUD Drawer.
 */
@Composable
fun OsrsHudClassicSpellbookTab(
  onCastCombatSpell: (String) -> Unit = {},
  onExecuteTeleport: (String) -> Unit,
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "🧙 Ancient Spellbook",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    LazyVerticalGrid(
      columns = GridCells.Fixed(3),
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(3.dp),
      horizontalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      val spells = listOf(
        Triple("Smoke Rush", "💨", "combat"),
        Triple("Shadow Rush", "👤", "combat"),
        Triple("Blood Rush", "🩸", "combat"),
        Triple("Ice Rush", "🧊", "combat"),
        Triple("Ice Burst", "❄️", "combat"),
        Triple("Blood Burst", "🩸", "combat"),
        Triple("Ice Blitz", "⚡", "combat"),
        Triple("Ice Barrage", "❄️", "combat"),
        Triple("Blood Barrage", "🩸", "combat"),
        Triple("Edge Tele", "🏰", "home"),
        Triple("G.E. Tele", "🏛️", "ge"),
        Triple("Wildy Tele", "💀", "wildy")
      )

      items(spells.size) { idx ->
        val (name, icon, type) = spells[idx]
        val isTeleport = type != "combat"

        Box(
          modifier = Modifier
            .aspectRatio(1f)
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1E1A16))
            .border(1.dp, if (isTeleport) Color(0xFF4A3D2A) else Color(0xFF1E4861), RoundedCornerShape(3.dp))
            .clickable {
              if (isTeleport) {
                onExecuteTeleport(type)
              } else {
                onCastCombatSpell(name)
              }
            },
          contentAlignment = Alignment.Center
        ) {
          Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
          ) {
            Text(text = icon, fontSize = 14.sp)
            Text(
              text = name,
              color = if (isTeleport) OsrsGold else OsrsCyan,
              fontSize = 7.5.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily,
              style = DefaultOsrsTextStyle,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis
            )
          }
        }
      }
    }
  }
}

/**
 * Classic Combat Styles Tab.
 */
@Composable
fun OsrsHudClassicCombatTab(
  isSpecActive: Boolean,
  specEnergy: Int,
  activeCombatStyle: String = "ACCURATE",
  onSelectCombatStyle: (String) -> Unit = {},
  onToggleSpec: () -> Unit,
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(
    modifier = modifier.fillMaxSize(),
    verticalArrangement = Arrangement.SpaceBetween
  ) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "⚔️ Combat Options",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
      val styles = listOf(
        Pair("Chop (Accurate)", "ACCURATE"),
        Pair("Slash (Aggressive)", "AGGRESSIVE"),
        Pair("Lunge (Controlled)", "CONTROLLED"),
        Pair("Block (Defensive)", "DEFENSIVE")
      )

      styles.forEach { (label, key) ->
        val isSelected = activeCombatStyle.equals(key, ignoreCase = true)
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(3.dp))
            .background(if (isSelected) Color(0xFF473623) else Color(0xFF1C1814))
            .border(
              width = if (isSelected) 1.5.dp else 1.dp,
              color = if (isSelected) OsrsYellow else Color(0xFF3D3429),
              shape = RoundedCornerShape(3.dp)
            )
            .clickable { onSelectCombatStyle(key) }
            .padding(vertical = 4.dp, horizontal = 6.dp)
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Text(
              text = label,
              color = if (isSelected) OsrsYellow else OsrsTextParchment,
              fontSize = 9.5.sp,
              fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
              fontFamily = OsrsFontFamily,
              style = DefaultOsrsTextStyle
            )
            if (isSelected) {
              Text(text = "✓", color = OsrsYellow, fontSize = 9.sp, fontWeight = FontWeight.Bold)
            }
          }
        }
      }
    }

    // Special Attack Bar (OSRS Green / Gold bar)
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .height(28.dp)
        .clip(RoundedCornerShape(3.dp))
        .background(if (isSpecActive) OsrsHpGreen else Color(0xFF28221B))
        .border(1.dp, if (isSpecActive) OsrsGold else OsrsBorderStone, RoundedCornerShape(3.dp))
        .clickable { onToggleSpec() },
      contentAlignment = Alignment.Center
    ) {
      Text(
        text = "SPECIAL ATTACK $specEnergy%",
        color = if (isSpecActive) Color.White else OsrsYellow,
        fontSize = 10.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily,
        style = DefaultOsrsTextStyle
      )
    }
  }
}

/**
 * Item Context Action Menu (Choose Option pop-up dialog).
 */
@Composable
fun OsrsClassicItemMenuDialog(
  slotIndex: Int,
  item: ItemDefinition,
  onDismiss: () -> Unit,
  onUse: () -> Unit,
  onDrop: () -> Unit,
  onExamine: () -> Unit
) {
  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(Color(0x66000000))
      .clickable { onDismiss() },
    contentAlignment = Alignment.Center
  ) {
    Column(
      modifier = Modifier
        .width(180.dp)
        .clip(RoundedCornerShape(4.dp))
        .background(Color(0xFF26211C))
        .border(1.5.dp, OsrsBorderGold, RoundedCornerShape(4.dp))
        .clickable(enabled = false) {}
    ) {
      // Header
      Box(
        modifier = Modifier
          .fillMaxWidth()
          .background(Color(0xFF382F26))
          .padding(horizontal = 8.dp, vertical = 4.dp)
      ) {
        Text(
          text = "Choose Option: ${item.name}",
          color = OsrsGold,
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = OsrsFontFamily
        )
      }

      // Actions
      listOf(
        Triple("Use / Equip", OsrsYellow, onUse),
        Triple("Drop", OsrsRed, onDrop),
        Triple("Examine", OsrsCyan, onExamine),
        Triple("Cancel", OsrsTextMuted, onDismiss)
      ).forEach { (label, col, act) ->
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clickable { act() }
            .padding(horizontal = 10.dp, vertical = 6.dp)
        ) {
          Text(
            text = label,
            color = col,
            fontSize = 11.sp,
            fontWeight = FontWeight.SemiBold,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
        }
      }
    }
  }
}

/**
 * Authentic 23-Skill OSRS Stats Grid Tab (3 columns).
 */
@Composable
fun OsrsHudClassicSkillsTab(
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(
    modifier = modifier.fillMaxSize(),
    verticalArrangement = Arrangement.SpaceBetween
  ) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "📊 Stats (Total: 2277)",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    // 23 Skills in authentic 3-column format
    val skillList = listOf(
      Pair("Attack", "⚔️"), Pair("Hitpoints", "❤️"), Pair("Mining", "⛏️"),
      Pair("Strength", "💪"), Pair("Agility", "🏃"), Pair("Smithing", "🔨"),
      Pair("Defence", "🛡️"), Pair("Herblore", "🌿"), Pair("Fishing", "🐟"),
      Pair("Ranged", "🏹"), Pair("Thieving", "💰"), Pair("Cooking", "🍖"),
      Pair("Prayer", "✝️"), Pair("Crafting", "🧵"), Pair("Firemaking", "🔥"),
      Pair("Magic", "🧙"), Pair("Fletching", "🔪"), Pair("Woodcutting", "🪓"),
      Pair("Runecraft", "✨"), Pair("Slayer", "💀"), Pair("Farming", "🌱"),
      Pair("Construction", "🏡"), Pair("Hunter", "🐾")
    )

    LazyVerticalGrid(
      columns = GridCells.Fixed(3),
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(2.dp),
      horizontalArrangement = Arrangement.spacedBy(2.dp)
    ) {
      items(skillList.size) { idx ->
        val (name, icon) = skillList[idx]
        Row(
          modifier = Modifier
            .clip(RoundedCornerShape(2.dp))
            .background(Color(0xFF1E1A16))
            .border(0.5.dp, Color(0xFF3F362D), RoundedCornerShape(2.dp))
            .padding(horizontal = 2.dp, vertical = 2.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Text(text = icon, fontSize = 11.sp)
          Text(
            text = "99/99",
            color = OsrsYellow,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
        }
      }
    }

    Box(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF28221B), RoundedCornerShape(2.dp))
        .padding(vertical = 2.dp),
      contentAlignment = Alignment.Center
    ) {
      Text(
        text = "Total Level: 2277 • Combat: 126",
        color = OsrsGold,
        fontSize = 9.5.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily,
        style = DefaultOsrsTextStyle
      )
    }
  }
}

/**
 * Authentic OSRS Quest Journal Tab.
 */
@Composable
fun OsrsHudClassicQuestsTab(
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "📜 Quest List (QP: 175)",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    val quests = listOf(
      Pair("Dragon Slayer II", true),
      Pair("Monkey Madness II", true),
      Pair("Desert Treasure II", true),
      Pair("Song of the Elves", true),
      Pair("Recipe for Disaster", true),
      Pair("The Inferno Trial", true),
      Pair("Secrets of the North", true),
      Pair("Night at the Theatre", false),
      Pair("While Guthix Sleeps", false)
    )

    LazyColumn(
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      items(quests) { (quest, isCompleted) ->
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(2.dp))
            .background(Color(0xFF1E1A16))
            .border(0.5.dp, Color(0xFF382F24), RoundedCornerShape(2.dp))
            .padding(horizontal = 6.dp, vertical = 3.dp)
        ) {
          Text(
            text = quest,
            color = if (isCompleted) OsrsGreen else OsrsYellow,
            fontSize = 10.sp,
            fontWeight = FontWeight.SemiBold,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
        }
      }
    }
  }
}

/**
 * Authentic OSRS Settings Tab.
 */
@Composable
fun OsrsHudClassicSettingsTab(
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(
    modifier = modifier.fillMaxSize(),
    verticalArrangement = Arrangement.SpaceBetween
  ) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "⚙️ Controls & Audio",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
      listOf("🔊 Sound Effects: 100%", "🎵 Music Volume: 80%", "🖐️ Single-Tap Mode: ON", "📦 Tap-to-Drop: Disabled", "🔍 Dynamic Zoom: 1.0x").forEach { opt ->
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1C1814))
            .border(1.dp, Color(0xFF3B3226), RoundedCornerShape(3.dp))
            .padding(horizontal = 6.dp, vertical = 4.dp)
        ) {
          Text(text = opt, color = OsrsTextParchment, fontSize = 9.5.sp, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
        }
      }
    }

    Text(
      text = "Old School RuneScape Mobile Client v223.1",
      color = OsrsTextMuted,
      fontSize = 8.sp,
      fontFamily = OsrsFontFamily,
      style = DefaultOsrsTextStyle,
      textAlign = TextAlign.Center,
      modifier = Modifier.fillMaxWidth()
    )
  }
}

/**
 * Authentic OSRS Emotes Tab.
 */
@Composable
fun OsrsHudClassicEmotesTab(
  onPerformEmote: (String) -> Unit,
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "🕺 Emotes",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    val emotes = listOf(
      Pair("Yes", "👍"), Pair("No", "👎"), Pair("Bow", "🙇"),
      Pair("Angry", "😠"), Pair("Think", "🤔"), Pair("Wave", "👋"),
      Pair("Shrug", "🤷"), Pair("Cheer", "🎉"), Pair("Dance", "💃"),
      Pair("Cry", "😭"), Pair("Laugh", "😂"), Pair("Blow Kiss", "😘")
    )

    LazyVerticalGrid(
      columns = GridCells.Fixed(3),
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(3.dp),
      horizontalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      items(emotes.size) { idx ->
        val (name, icon) = emotes[idx]
        Box(
          modifier = Modifier
            .aspectRatio(1f)
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1E1A16))
            .border(1.dp, Color(0xFF3F362D), RoundedCornerShape(3.dp))
            .clickable { onPerformEmote(name) },
          contentAlignment = Alignment.Center
        ) {
          Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
          ) {
            Text(text = icon, fontSize = 14.sp)
            Text(text = name, color = OsrsTextParchment, fontSize = 8.sp, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
          }
        }
      }
    }
  }
}

/**
 * Authentic OSRS Music Tab.
 */
@Composable
fun OsrsHudClassicMusicTab(
  onPlayTrack: (String) -> Unit,
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "🎵 Music Player",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    val tracks = listOf(
      "Harmony", "Sea Shanty 2", "Autumn Voyage", "Flute Salad",
      "Newbie Melody", "Book of Spells", "Scape Main", "Barbarianism", "Al Kharid"
    )

    LazyColumn(
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      items(tracks) { track ->
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(2.dp))
            .background(Color(0xFF1E1A16))
            .border(0.5.dp, Color(0xFF3A3125), RoundedCornerShape(2.dp))
            .clickable { onPlayTrack(track) }
            .padding(horizontal = 6.dp, vertical = 4.dp)
        ) {
          Text(text = "🎵 $track", color = OsrsGreen, fontSize = 9.5.sp, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
        }
      }
    }
  }
}

/**
 * Authentic OSRS Clan / Friends Tab.
 */
@Composable
fun OsrsHudClassicClanFriendsTab(
  tabType: String,
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "👥 $tabType",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    val members = listOf(
      Pair("Mod Ash", "World 301"),
      Pair("Zezima", "World 302"),
      Pair("Woox", "World 365"),
      Pair("B0aty", "World 318"),
      Pair("Torvesta", "World 325")
    )

    LazyColumn(
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      items(members) { (name, world) ->
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(2.dp))
            .background(Color(0xFF1E1A16))
            .border(0.5.dp, Color(0xFF3A3125), RoundedCornerShape(2.dp))
            .padding(horizontal = 6.dp, vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Text(text = name, color = OsrsGreen, fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
          Text(text = world, color = OsrsYellow, fontSize = 8.5.sp, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
        }
      }
    }
  }
}

/**
 * Authentic OSRS Account Management Tab.
 * Displays membership status, security status, and account settings.
 */
@Composable
fun OsrsHudClassicAccountManagementTab(
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "👤 Account Management",
        color = OsrsGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
      }
    }

    Spacer(modifier = Modifier.height(4.dp))

    // Membership Card
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .clip(RoundedCornerShape(3.dp))
        .background(Color(0xFF2A2015))
        .border(1.dp, OsrsGold, RoundedCornerShape(3.dp))
        .padding(6.dp)
    ) {
      Column {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Text(text = "👑 Membership", color = OsrsGold, fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
          Text(text = "Active", color = OsrsGreen, fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
        }
        Text(text = "28 Days Remaining", color = OsrsTextParchment, fontSize = 8.5.sp, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
      }
    }

    Spacer(modifier = Modifier.height(4.dp))

    // Account Details List
    LazyColumn(
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      item {
        AccountInfoRow(label = "Display Name", value = "IronLegend", valueColor = OsrsYellow)
      }
      item {
        AccountInfoRow(label = "Account Type", value = "Jagex Account 🛡️", valueColor = OsrsCyan)
      }
      item {
        AccountInfoRow(label = "Authenticator", value = "Enabled ✅", valueColor = OsrsGreen)
      }
      item {
        AccountInfoRow(label = "Bank PIN", value = "Active (3-Day) ✅", valueColor = OsrsGreen)
      }
      item {
        AccountInfoRow(label = "Message Inbox", value = "0 Unread", valueColor = OsrsTextParchment)
      }
      item {
        AccountInfoRow(label = "Linked Provider", value = "Google Play", valueColor = OsrsOrange)
      }
    }
  }
}

@Composable
private fun AccountInfoRow(
  label: String,
  value: String,
  valueColor: Color
) {
  Row(
    modifier = Modifier
      .fillMaxWidth()
      .clip(RoundedCornerShape(2.dp))
      .background(Color(0xFF1E1A16))
      .border(0.5.dp, Color(0xFF3A3125), RoundedCornerShape(2.dp))
      .padding(horizontal = 6.dp, vertical = 3.dp),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically
  ) {
    Text(text = label, color = OsrsTextMuted, fontSize = 8.5.sp, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
    Text(text = value, color = valueColor, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
  }
}
