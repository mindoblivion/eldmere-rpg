package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import com.example.data.model.PrayerConfig
import com.example.data.model.PrayerDefinition
import com.example.data.model.PrayerGroup
import com.example.ui.theme.getRelativeCombatLevelColor
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.combinedClickable
import androidx.compose.ui.graphics.drawscope.withTransform
import com.example.data.local.SkillEntity
import com.example.data.repository.WorldDataIndex
import com.example.data.model.SkillProgress
import com.example.data.model.SkillsConfig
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
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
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
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameDropShadow
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameHpGreen
import com.example.ui.theme.GameHpRed
import com.example.ui.theme.GameItemSlotBg
import com.example.ui.theme.GameItemSlotBorder
import com.example.ui.theme.GameLightStone
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GamePrayerCyan
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameRunEnergyGold
import com.example.ui.theme.GameSpecOrange
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

/**
 * Side tab selection replicating the classic Classic Mobile stone icon bar.
 * Sequence: Combat Stats, Skills, Quest Journal, Inventory, Worn Equipment,
 * Prayer, Magic Spellbook, Friends List, Clan Chat, Account Management,
 * Settings, Emotes, Music Player.
 */
enum class GameMobileSideTab(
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
enum class GameMobileFunctionMode(
  val label: String,
  val icon: String,
  val color: Color
) {
  NORMAL("1-TAP", "👆", GameYellow),
  DROP("DROP", "🗑️", Color(0xFFFF3333)),
  MENU("MENU", "📋", GameCyan)
}

/**
 * High-fidelity layout overlay component replicating the authentic Realm Quest
 * Mobile HUD with interactive top-right circular minimap radar + vertical status orbs cluster,
 * left and right vertical stone tab strips, mobile function toggle button,
 * bottom-left collapsible parchment chatbox, and side drawer with 28-slot inventory grid.
 */
@Composable
fun ClassicHudOverlay(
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
  xpDropEvents: List<com.example.data.model.XpDropEvent> = emptyList(),
  sessionTotalXp: Long = 0L,
  sessionStartTimeMillis: Long = System.currentTimeMillis(),
  lastTrainedSkillName: String = "Hitpoints",
  activeAction: String = "Walk here",
  onClearXpDrop: (Long) -> Unit = {},
  onItemClick: (Int) -> Unit = {},
  onItemLongClick: (Int) -> Unit = {},
  onUseItemAction: (Int) -> Unit = {},
  onEatItemAction: (Int) -> Unit = {},
  onQuickEat: () -> Unit = {},
  onDropItem: (Int) -> Unit = {},
  onEquipItem: (Int) -> Unit = {},
  onUnequipItem: (String) -> Unit = {},
  onBuryItem: (Int) -> Unit = {},
  // Minimap & World Actions
  compassAngle: Float = 0f,
  currentZoneId: String = "brindle_town",
  playerTileX: Int = 20,
  playerTileY: Int = 20,
  onResetCompass: () -> Unit = {},
  onToggleRun: () -> Unit = {},
  onToggleSpec: () -> Unit = {},
  onQuickPrayer: () -> Unit = {},
  onOpenWorldMap: () -> Unit = {},
  currentWorldNumber: Int = 302,
  activeOverheadPrayer: com.example.data.model.OverheadPrayer = com.example.data.model.OverheadPrayer.NONE,
  onTogglePrayer: (com.example.data.model.OverheadPrayer) -> Unit = {},
  onCastCombatSpell: (String) -> Unit = {},
  onCastUtilitySpell: (String) -> Unit = {},
  activeCombatStyle: String = "ACCURATE",
  onSelectCombatStyle: (String) -> Unit = {},
  isAutoRetaliate: Boolean = true,
  onToggleAutoRetaliate: () -> Unit = {},
  currentCombatTarget: WorldEntity? = null,
  onDisengageCombat: () -> Unit = {},
  onOpenWorldSwitcher: () -> Unit = {},
  onOpenBank: () -> Unit = {},
  onOpenGrandExchange: () -> Unit = {},
  // Chat actions
  onExecuteCommand: (String) -> Unit = {},
  onBroadcastChatMessage: (String) -> Unit = {},
  onPerformEmote: (String) -> Unit = {},
  // Navigation & External Tab overrides
  onSelectTab: ((GameMobileSideTab) -> Unit)? = null,
  onOpenSettingsModal: (() -> Unit)? = null,
  onTrainXp: (String, Long) -> Unit = { _, _ -> },
  slayerTask: com.example.data.model.SlayerTaskConfig? = null,
  slayerKillsRemaining: Int = 0,
  slayerTotalKills: Int = 0,
  slayerPoints: Int = 0,
  slayerStreak: Int = 0,
  slayerTasksCompleted: Int = 0,
  bossKillCounts: Map<String, Int> = emptyMap(),
  onOpenSlayerShop: () -> Unit = {},
  onCancelSlayerTask: () -> Unit = {},
  modifier: Modifier = Modifier,
  // Main viewport content (e.g. 3D/2.5D game canvas)
  gameViewport: @Composable () -> Unit
) {
  var activeSideTab by remember { mutableStateOf<GameMobileSideTab?>(GameMobileSideTab.INVENTORY) }
  var functionMode by remember { mutableStateOf(GameMobileFunctionMode.NORMAL) }
  var isChatExpanded by remember { mutableStateOf(false) }
  var isChatPinnedOpen by remember { mutableStateOf(false) }
  var isXpTrackerOpen by remember { mutableStateOf(false) }
  var selectedItemForAction by remember { mutableStateOf<Pair<Int, ItemDefinition>?>(null) }

  CompositionLocalProvider(
    LocalTextStyle provides DefaultGameTextStyle
  ) {
    Box(
      modifier = modifier
        .fillMaxSize()
        .testTag("game_classic_hud_container")
    ) {
    // 1. Center Game Viewport Canvas
    Box(
      modifier = Modifier
        .fillMaxSize()
        .testTag("game_game_viewport")
    ) {
      gameViewport()
    }

    // 1.5. Floating Classic Classic Yellow XP Drops Overlay (Rises from Top-Right XP Counter)
    GameXpDropsFloatingOverlay(
      xpDrops = xpDropEvents,
      onClearDrop = onClearXpDrop,
      modifier = Modifier
        .align(Alignment.TopEnd)
        .padding(top = 44.dp, end = 16.dp)
    )

    // 1.6. Authentic Classic Mobile Combat Target Info Bar (Top Center)
    currentCombatTarget?.let { target ->
      Box(
        modifier = Modifier
          .align(Alignment.TopCenter)
          .padding(top = 46.dp)
          .clip(RoundedCornerShape(4.dp))
          .background(Color(0xF018130E))
          .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
          .padding(horizontal = 8.dp, vertical = 4.dp)
          .testTag("target_hud_info_bar")
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          Text(
            text = "${target.name} (lvl-${target.combatLevel})",
            color = GameYellow,
            fontSize = 10.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          // Two-tone green/red health bar
          val hpRatio = if (target.maxHp > 0) (target.currentHp.toFloat() / target.maxHp).coerceIn(0f, 1f) else 0f
          Box(
            modifier = Modifier
              .width(96.dp)
              .height(9.dp)
              .clip(RoundedCornerShape(2.dp))
              .background(Color(0xFFB71C1C))
              .border(0.5.dp, Color.Black, RoundedCornerShape(2.dp))
          ) {
            Box(
              modifier = Modifier
                .fillMaxHeight()
                .fillMaxWidth(hpRatio)
                .background(Color(0xFF00E676))
            )
          }
          Text(
            text = "${target.currentHp}/${target.maxHp}",
            color = Color.White,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          // Disengage Button
          Box(
            modifier = Modifier
              .size(15.dp)
              .clip(CircleShape)
              .background(Color(0xFF3E2723))
              .clickable { onDisengageCombat() },
            contentAlignment = Alignment.Center
          ) {
            Text(text = "✕", color = Color(0xFFFF5252), fontSize = 9.sp, fontWeight = FontWeight.Bold)
          }
        }
      }
    }

    // 2. Top-Left Classic Mobile Status Bar & Context Action Tooltip
    Column(
      modifier = Modifier
        .align(Alignment.TopStart)
        .padding(start = 4.dp, top = 4.dp),
      verticalArrangement = Arrangement.spacedBy(2.dp)
    ) {
      // Classic Mobile Top Status Strip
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
            .border(0.8.dp, GameGold, RoundedCornerShape(3.dp))
            .clickable { onOpenWorldSwitcher() }
            .padding(horizontal = 4.dp, vertical = 1.5.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(2.dp)
        ) {
          Text(text = "🌐", fontSize = 9.sp)
          Text(
            text = "World $currentWorldNumber",
            color = GameYellow,
            fontSize = 8.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }

        // Ping & FPS
        Text(
          text = "24ms • 50 FPS",
          color = GameYellow,
          fontSize = 8.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )

        // Battery & Time
        Text(
          text = "🔋 85%",
          color = GameGreen,
          fontSize = 8.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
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
              fontFamily = GameFontFamily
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
              fontFamily = GameFontFamily
            )
          }
        }
      }

      // Context Action Tooltip below the status strip
      GameClassicContextActionTooltip(
        activeAction = activeAction,
        modifier = Modifier.padding(start = 2.dp)
      )
    }

    // Weapon special attack detection
    val equippedWeapon = equippedItems.find { it.slotName == "WEAPON" }
    val weaponDef = equippedWeapon?.let { GameCatalog.getItem(it.itemId) }
    val hasSpecialWeapon = weaponDef != null && (weaponDef.specialAttackCost > 0 || weaponDef.specialAttackName != null)

    // 3. Top-Right Cluster: Status Orbs + Minimap Radar + XP Orb Button (Classic Mobile Authentic Layout)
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
        GameMobileStoneCircularOrb(
          orbType = GameOrbType.HITPOINTS,
          currentVal = currentHp,
          maxVal = maxHp,
          fillPercent = (currentHp.toFloat() / maxHp.toFloat()).coerceIn(0f, 1f),
          isActive = currentHp < maxHp,
          onClick = onQuickEat,
          testTag = "game_orb_hp"
        )

        GameMobileStoneCircularOrb(
          orbType = GameOrbType.PRAYER,
          currentVal = currentPrayer,
          maxVal = maxPrayer,
          fillPercent = (currentPrayer.toFloat() / maxPrayer.toFloat()).coerceIn(0f, 1f),
          isActive = currentPrayer > 0,
          onClick = onQuickPrayer,
          testTag = "game_orb_prayer"
        )

        GameMobileStoneCircularOrb(
          orbType = GameOrbType.RUN_ENERGY,
          currentVal = runEnergy,
          maxVal = 100,
          fillPercent = (runEnergy.toFloat() / 100f).coerceIn(0f, 1f),
          isActive = isRunActive,
          onClick = onToggleRun,
          testTag = "game_orb_run"
        )

        if (hasSpecialWeapon) {
          GameMobileStoneCircularOrb(
            orbType = GameOrbType.SPECIAL_ATTACK,
            currentVal = specEnergy,
            maxVal = 100,
            fillPercent = (specEnergy.toFloat() / 100f).coerceIn(0f, 1f),
            isActive = isSpecActive,
            onClick = onToggleSpec,
            testTag = "game_orb_spec"
          )
        }
      }

      // Minimap Column
      Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(3.dp)
      ) {
        GameClassicMinimapOnlyWidget(
          wildernessLevel = wildernessLevel,
          compassAngle = compassAngle,
          currentZoneId = currentZoneId,
          playerTileX = playerTileX,
          playerTileY = playerTileY,
          onResetCompass = onResetCompass,
          onOpenWorldMap = onOpenWorldMap
        )

        GameXpOrbButton(
          sessionTotalXp = sessionTotalXp,
          isOpen = isXpTrackerOpen,
          onClick = { isXpTrackerOpen = !isXpTrackerOpen }
        )

        AnimatedVisibility(
          visible = isXpTrackerOpen,
          enter = fadeIn() + slideInVertically(),
          exit = fadeOut() + slideOutVertically()
        ) {
          GameXpTrackerOverlayPanel(
            sessionTotalXp = sessionTotalXp,
            sessionStartTimeMillis = sessionStartTimeMillis,
            lastTrainedSkillName = lastTrainedSkillName,
            skills = skills,
            onClose = { isXpTrackerOpen = false }
          )
        }
      }
    }

    // 4. Floating Left-Edge Classic Mobile Controls (Function Button + Secondary Side Stones)
    Column(
      modifier = Modifier
        .align(Alignment.CenterStart)
        .padding(start = 4.dp),
      verticalArrangement = Arrangement.spacedBy(3.dp),
      horizontalAlignment = Alignment.CenterHorizontally
    ) {
      GameMobileFunctionButton(
        currentMode = functionMode,
        onToggleMode = {
          functionMode = when (functionMode) {
            GameMobileFunctionMode.NORMAL -> GameMobileFunctionMode.DROP
            GameMobileFunctionMode.DROP -> GameMobileFunctionMode.MENU
            GameMobileFunctionMode.MENU -> GameMobileFunctionMode.NORMAL
          }
        }
      )

      val leftTabs = listOf(
        GameMobileSideTab.CLAN_CHAT,
        GameMobileSideTab.FRIENDS_LIST,
        GameMobileSideTab.SETTINGS,
        GameMobileSideTab.EMOTES,
        GameMobileSideTab.MUSIC_PLAYER,
        GameMobileSideTab.ACCOUNT_MANAGEMENT
      )
      leftTabs.forEach { tab ->
        GameMobileStoneButton(
          tab = tab,
          isSelected = activeSideTab == tab,
          onClick = {
            activeSideTab = if (activeSideTab == tab) null else tab
            if (activeSideTab != null) onSelectTab?.invoke(activeSideTab!!)
          }
        )
      }
    }

    // 5. Floating Right-Edge Classic Mobile Primary Side Stones (Combat, Skills, Quests, Inv, Equip, Prayer, Magic)
    Column(
      modifier = Modifier
        .align(Alignment.CenterEnd)
        .padding(end = 4.dp),
      verticalArrangement = Arrangement.spacedBy(3.dp),
      horizontalAlignment = Alignment.CenterHorizontally
    ) {
      val rightTabs = listOf(
        GameMobileSideTab.COMBAT_STATS,
        GameMobileSideTab.SKILLS,
        GameMobileSideTab.QUEST_JOURNAL,
        GameMobileSideTab.INVENTORY,
        GameMobileSideTab.WORN_EQUIPMENT,
        GameMobileSideTab.PRAYER,
        GameMobileSideTab.MAGIC_SPELLBOOK
      )
      rightTabs.forEach { tab ->
        GameMobileStoneButton(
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
      GameMobileSideTab.COMBAT_STATS,
      GameMobileSideTab.SKILLS,
      GameMobileSideTab.QUEST_JOURNAL,
      GameMobileSideTab.INVENTORY,
      GameMobileSideTab.WORN_EQUIPMENT,
      GameMobileSideTab.PRAYER,
      GameMobileSideTab.MAGIC_SPELLBOOK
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
          .width(228.dp)
          .height(295.dp)
          .clip(RoundedCornerShape(6.dp))
          .background(Color(0xEB1A1510))
          .border(1.5.dp, GameBorderGold, RoundedCornerShape(6.dp))
          .border(1.dp, GameBorderStone, RoundedCornerShape(5.dp))
          .padding(5.dp)
          .testTag("game_hud_tab_drawer")
      ) {
        when (activeSideTab) {
          GameMobileSideTab.COMBAT_STATS -> {
            GameHudClassicCombatTab(
              skills = skills,
              isSpecActive = isSpecActive,
              specEnergy = specEnergy,
              activeCombatStyle = activeCombatStyle,
              onSelectCombatStyle = onSelectCombatStyle,
              isAutoRetaliate = isAutoRetaliate,
              onToggleAutoRetaliate = onToggleAutoRetaliate,
              onToggleSpec = onToggleSpec,
              onClose = { activeSideTab = null }
            )
          }
          GameMobileSideTab.SKILLS -> {
            GameHudClassicSkillsTab(
              skills = skills,
              onTrainXp = onTrainXp,
              onClose = { activeSideTab = null }
            )
          }
          GameMobileSideTab.QUEST_JOURNAL -> {
            QuestTab(
              onClose = { activeSideTab = null },
              slayerTask = slayerTask,
              slayerKillsRemaining = slayerKillsRemaining,
              slayerTotalKills = slayerTotalKills,
              slayerPoints = slayerPoints,
              slayerStreak = slayerStreak,
              slayerTasksCompleted = slayerTasksCompleted,
              bossKillCounts = bossKillCounts,
              onOpenSlayerShop = onOpenSlayerShop,
              onCancelSlayerTask = onCancelSlayerTask,
              onOpenQuestGuide = { questName ->
                onBroadcastChatMessage("::guide $questName")
              }
            )
          }
          GameMobileSideTab.INVENTORY -> {
            GameHudClassic28InventoryGrid(
              inventory = inventory,
              functionMode = functionMode,
              onItemClick = onItemClick,
              onDropItem = onDropItem,
              onItemActionMenu = { slot, def ->
                selectedItemForAction = Pair(slot, def)
              }
            )
          }
          GameMobileSideTab.WORN_EQUIPMENT -> {
            GameHudClassicEquipmentTab(
              equippedItems = equippedItems,
              onUnequipItem = onUnequipItem,
              onClose = { activeSideTab = null }
            )
          }
          GameMobileSideTab.PRAYER -> {
            GameHudClassicPrayerTab(
              currentPrayer = currentPrayer,
              maxPrayer = maxPrayer,
              activeOverheadPrayer = activeOverheadPrayer,
              onTogglePrayer = onTogglePrayer,
              onClose = { activeSideTab = null }
            )
          }
          GameMobileSideTab.MAGIC_SPELLBOOK -> {
            GameHudClassicSpellbookTab(
              onCastCombatSpell = onCastCombatSpell,
              onExecuteTeleport = { cmd -> onExecuteCommand(cmd) },
              onCastUtilitySpell = onCastUtilitySpell,
              onClose = { activeSideTab = null }
            )
          }
          GameMobileSideTab.FRIENDS_LIST -> {
            GameHudClassicClanFriendsTab(
              tabType = "Friends List",
              onClose = { activeSideTab = null }
            )
          }
          GameMobileSideTab.CLAN_CHAT -> {
            GameHudClassicClanFriendsTab(
              tabType = "Clan Chat",
              onClose = { activeSideTab = null }
            )
          }
          GameMobileSideTab.ACCOUNT_MANAGEMENT -> {
            GameHudClassicAccountManagementTab(
              skills = skills,
              onClose = { activeSideTab = null }
            )
          }
          GameMobileSideTab.SETTINGS -> {
            GameHudClassicSettingsTab(
              onClose = { activeSideTab = null },
              onOpenFullSettings = onOpenSettingsModal
            )
          }
          GameMobileSideTab.EMOTES -> {
            GameHudClassicEmotesTab(
              onPerformEmote = { emote ->
                onPerformEmote(emote)
                onBroadcastChatMessage("* Performs emote: $emote *")
              },
              onClose = { activeSideTab = null }
            )
          }
          GameMobileSideTab.MUSIC_PLAYER -> {
            GameHudClassicMusicTab(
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
      GameClassicCollapsibleChatbox(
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
      GameClassicItemMenuDialog(
        slotIndex = slot,
        item = itemDef,
        onDismiss = { selectedItemForAction = null },
        onEquip = {
          onEquipItem(slot)
          selectedItemForAction = null
        },
        onBury = {
          onBuryItem(slot)
          selectedItemForAction = null
        },
        onUse = {
          onUseItemAction(slot)
          selectedItemForAction = null
        },
        onDrop = {
          onDropItem(slot)
          selectedItemForAction = null
        },
        onExamine = {
          onBroadcastChatMessage("Examine ${itemDef.name}: ${itemDef.examine}")
          selectedItemForAction = null
        },
        onEat = {
          onEatItemAction(slot)
          selectedItemForAction = null
        }
      )
    }
  }
  }
}

/**
 * Authentic Classic Mobile Top-Left Target Action Tooltip.
 * Displays the current hovered/focused interaction, e.g. "Walk here",
 * "Attack Guard (level: 21)", "Chop down Yew tree", "Mine Runite rock", "Take Coins".
 */
/**
 * Displays the current hovered/focused interaction with authentic multi-color styling:
 * White action verbs ("Walk here", "Attack", "Take", "Talk-to", "Chop down", "Mine"),
 * Yellow NPC names, Cyan scenery objects, Orange ground items, and relative combat level danger colors!
 */
@Composable
fun GameClassicContextActionTooltip(
  activeAction: String = "Walk here",
  modifier: Modifier = Modifier
) {
  val annotatedText = remember(activeAction) {
    buildAnnotatedString {
      if (activeAction.equals("Walk here", ignoreCase = true)) {
        withStyle(SpanStyle(color = Color.White)) {
          append("Walk here")
        }
      } else {
        val tokens = listOf(
          "Attack", "Take", "Talk-to", "Talk to", "Chop down", "Mine", "Fish", "Open", "Close",
          "Examine", "Use", "Cast", "Drink", "Eat", "Bury", "Pray-at", "Pickpocket", "Pick",
          "Enter", "Climb-up", "Climb-down", "Trade with", "Bank", "Pass", "Cross", "Jump over"
        )
        val matchedVerb = tokens.firstOrNull { activeAction.startsWith(it, ignoreCase = true) }
        
        if (matchedVerb != null) {
          withStyle(SpanStyle(color = Color.White)) {
            append(activeAction.substring(0, matchedVerb.length))
          }
          val remainder = activeAction.substring(matchedVerb.length)
          
          val levelMatch = Regex("""\((?:level[:\-\s]+)?(\d+)\)""").find(remainder)
          if (levelMatch != null) {
            val namePart = remainder.substring(0, levelMatch.range.first)
            val levelNum = levelMatch.groupValues[1].toIntOrNull() ?: 1
            val levelPart = levelMatch.value
            
            withStyle(SpanStyle(color = GameYellow)) {
              append(namePart)
            }
            val threatColor = getRelativeCombatLevelColor(levelNum, 126)
            withStyle(SpanStyle(color = threatColor)) {
              append(levelPart)
            }
          } else {
            val lower = remainder.lowercase()
            val targetColor = when {
              lower.contains("tree") || lower.contains("rock") || lower.contains("booth") ||
                  lower.contains("altar") || lower.contains("door") || lower.contains("portal") ||
                  lower.contains("anvil") || lower.contains("furnace") || lower.contains("ladder") ||
                  lower.contains("gate") -> GameCyan
              lower.contains("bones") || lower.contains("coins") || lower.contains("potion") ||
                  lower.contains("shark") || lower.contains("whip") || lower.contains("scythe") ||
                  lower.contains("bow") || lower.contains("ore") || lower.contains("bar") ||
                  lower.contains("log") || lower.contains("rune") || lower.contains("blood money") -> GameOrange
              else -> GameYellow
            }
            withStyle(SpanStyle(color = targetColor)) {
              append(remainder)
            }
          }
        } else {
          withStyle(SpanStyle(color = GameYellow)) {
            append(activeAction)
          }
        }
      }
    }
  }

  Box(
    modifier = modifier
      .clip(RoundedCornerShape(3.dp))
      .background(Color(0xD914100D))
      .border(1.2.dp, Color(0xFF42372A), RoundedCornerShape(3.dp))
      .border(0.5.dp, Color(0xFF231B13), RoundedCornerShape(2.dp))
      .padding(horizontal = 8.dp, vertical = 3.dp)
  ) {
    Text(
      text = annotatedText,
      fontSize = 11.sp,
      fontWeight = FontWeight.Bold,
      fontFamily = GameFontFamily,
      style = DefaultGameTextStyle
    )
  }
}

/**
 * Minimap radar and Status Orbs (Hitpoints, Prayer, Run Energy, Special Attack)
 * styled directly after the Classic Mobile top-right cluster.
 */
/**
 * Minimap radar and 4 vertically-stacked circular status orbs
 * (Hitpoints, Prayer, Run Energy, and Special Attack) positioned to the left of the minimap.
 * Strictly adheres to authentic Classic Mobile design with no coin/multiplier counters.
 */
@Composable
fun GameClassicMinimapOnlyWidget(
  wildernessLevel: Int,
  compassAngle: Float,
  currentZoneId: String = "brindle_town",
  playerTileX: Int = 20,
  playerTileY: Int = 20,
  onResetCompass: () -> Unit,
  onOpenWorldMap: () -> Unit,
  modifier: Modifier = Modifier
) {
  val spatialData = remember(currentZoneId, playerTileX, playerTileY) {
    WorldDataIndex.queryEntitiesInRadius(
      zoneId = currentZoneId,
      centerX = playerTileX,
      centerY = playerTileY,
      radius = 12
    )
  }

  Column(
    modifier = modifier,
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(4.dp)
  ) {
      // 1. Circular Minimap Widget (with rotating compass at top)
      Box(
        modifier = Modifier
          .size(118.dp)
          .testTag("game_classic_minimap_box"),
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

          // Rotate the inner radar terrain and spatial blips relative to camera orientation (compassAngle)
          withTransform({
            rotate(degrees = compassAngle, pivot = center)
          }) {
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

            // 2. Localized NPCs & Enemy Mobs (Yellow Dots) from WorldDataIndex
            spatialData.npcs.forEach { npc ->
              val dx = (npc.tileX - playerTileX) * 3.2f
              val dy = -(npc.tileY - playerTileY) * 3.2f
              if (dx * dx + dy * dy <= (innerRadius - 4f) * (innerRadius - 4f)) {
                val pos = Offset(center.x + dx, center.y + dy)
                drawCircle(color = Color(0xFFFFEE00), radius = 2.5f, center = pos)
                drawCircle(color = Color(0xFF333300), radius = 2.5f, center = pos, style = Stroke(0.5f))
              }
            }

            // 3. Localized Interactable Objects & Bank Chests (Cyan / Gold Dots) from WorldDataIndex
            spatialData.interactableObjects.forEach { obj ->
              val dx = (obj.tileX - playerTileX) * 3.2f
              val dy = -(obj.tileY - playerTileY) * 3.2f
              if (dx * dx + dy * dy <= (innerRadius - 4f) * (innerRadius - 4f)) {
                val pos = Offset(center.x + dx, center.y + dy)
                val dotColor = if (obj.entityType.contains("bank")) Color(0xFFFFD700) else Color(0xFF00E5FF)
                drawCircle(color = dotColor, radius = 2.2f, center = pos)
              }
            }

            // 4. Localized Resource Nodes (Trees / Rocks) (Green / Brown Dots) from WorldDataIndex
            spatialData.resources.forEach { res ->
              val dx = (res.tileX - playerTileX) * 3.2f
              val dy = -(res.tileY - playerTileY) * 3.2f
              if (dx * dx + dy * dy <= (innerRadius - 4f) * (innerRadius - 4f)) {
                val pos = Offset(center.x + dx, center.y + dy)
                val dotColor = if (res.entityType.contains("tree")) Color(0xFF2E7D32) else Color(0xFF8D6E63)
                drawCircle(color = dotColor, radius = 2.0f, center = pos)
              }
            }
          }

          // 1. Local Player (Center White Dot with dark border) - kept centered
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
        }

        // Rotating Compass Arrow at the Top of the minimap
        Box(
          modifier = Modifier
            .size(26.dp)
            .align(Alignment.TopCenter)
            .offset(y = (-4).dp)
            .clip(CircleShape)
            .background(Color(0xFF1B1713))
            .border(1.2.dp, GameBorderGold, CircleShape)
            .clickable { onResetCompass() }
            .testTag("game_minimap_compass"),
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
            .border(1.2.dp, GameBorderGold, RoundedCornerShape(4.dp))
            .clickable { onOpenWorldMap() }
            .testTag("game_square_world_map_button"),
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = Icons.Default.Map,
            contentDescription = "Open World Map",
            tint = GameGold,
            modifier = Modifier.size(15.dp)
          )
        }

        // Authentic Classic Wilderness Level Indicator (shows clean single label e.g. "Lvl 47")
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
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
          }
        }
      }
    }
}

enum class GameOrbType(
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
 * Authentic Stone-Textured Circular Classic Mobile Status Orb.
 * Features 3D chiselled stone beveling, themed border, radial fluid level fill,
 * authentic Classic glyph/icon, and high-contrast numeric readout.
 */
@Composable
fun GameMobileStoneCircularOrb(
  orbType: GameOrbType,
  currentVal: Int,
  maxVal: Int,
  fillPercent: Float,
  isActive: Boolean,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  testTag: String = ""
) {
  val fluidColor = when (orbType) {
    GameOrbType.HITPOINTS -> if (fillPercent > 0.5f) Color(0xFF00D13B) else if (fillPercent > 0.2f) Color(0xFFFFB300) else Color(0xFFFF2222)
    GameOrbType.PRAYER -> Color(0xFF00E5FF)
    GameOrbType.RUN_ENERGY -> if (isActive) Color(0xFFFFD700) else Color(0xFF8D7344)
    GameOrbType.SPECIAL_ATTACK -> if (isActive) Color(0xFFFF9100) else Color(0xFF75502A)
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
        GameOrbType.HITPOINTS -> {
          Icon(
            imageVector = Icons.Default.Favorite,
            contentDescription = "Hitpoints",
            tint = Color(0xFFFF3B30),
            modifier = Modifier.size(13.dp)
          )
        }
        GameOrbType.PRAYER -> {
          Text(
            text = "✝️",
            fontSize = 12.sp,
            textAlign = TextAlign.Center
          )
        }
        GameOrbType.RUN_ENERGY -> {
          Icon(
            imageVector = Icons.Default.ElectricBolt,
            contentDescription = "Run Energy",
            tint = if (isActive) Color(0xFFFFEB3B) else Color(0xFFB0BEC5),
            modifier = Modifier.size(13.dp)
          )
        }
        GameOrbType.SPECIAL_ATTACK -> {
          Text(
            text = "⚔️",
            fontSize = 12.sp,
            textAlign = TextAlign.Center
          )
        }
      }
    }

    // Number text (Authentic Classic font & shadow)
    Text(
      text = "$currentVal",
      color = if (currentVal == 0) Color(0xFFFF4444) else if (isActive) Color(0xFFFFEE33) else Color(0xFFF2E6D0),
      fontSize = 11.sp,
      fontWeight = FontWeight.Bold,
      fontFamily = GameFontFamily,
      style = DefaultGameTextStyle
    )
  }
}

/**
 * Bottom-Left Collapsible Parchment Chatbox with yellow and white text only.
 */
@Composable
fun GameClassicCollapsibleChatbox(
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
      Triple("Welcome to Eldorath Legends.", GameYellow, "Game"),
      Triple("Your total level is 28.", Color.White, "Game"),
      Triple("Get ready to explore the realm!", Color.White, "Game"),
      Triple("Dev Ash: Welcome to Eldorath Legends!", GameYellow, "Public"),
      Triple("[Clan] [Woox]: Raids 3 Mass starting at 8 PM UTC in W365", GameCyan, "Clan"),
      Triple("[Trade] [MerchKing]: Buying all raw sharks 1.2k ea! W302 Varrock", GameGreen, "Trade"),
      Triple("[Private] [Zezima]: Nice 99 Slayer cape!", Color(0xFF00FFFF), "Private")
    )
  }

  val listState = rememberLazyListState()

  Box(
    modifier = modifier
      .clip(RoundedCornerShape(6.dp))
      .background(Color(0x8814100C))
      .border(1.5.dp, GameBorderGold, RoundedCornerShape(6.dp))
      .border(0.5.dp, GameBorderStone, RoundedCornerShape(5.dp))
      .padding(4.dp)
      .testTag("game_classic_chatbox")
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
            color = GameYellow,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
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
            tint = GameYellow,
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
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }

      // Authentic Classic Chat Tab Stone Strip (All, Game, Public, Private, Clan, Trade)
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
                color = if (isSel) GameBorderGold else Color.Transparent,
                shape = RoundedCornerShape(2.dp)
              )
              .clickable { chatFilter = f }
              .padding(horizontal = 5.dp, vertical = 2.dp)
              .testTag("chat_tab_${f.lowercase()}"),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = f,
              color = if (isSel) GameYellow else Color(0xFFB0A595),
              fontSize = 8.5.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              maxLines = 1,
              softWrap = false,
              style = DefaultGameTextStyle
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
          .border(0.5.dp, GameBorderStone, RoundedCornerShape(3.dp))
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
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle,
          modifier = Modifier.weight(1.2f)
        )

        BasicTextField(
          value = inputText,
          onValueChange = { inputText = it },
          singleLine = true,
          textStyle = androidx.compose.ui.text.TextStyle(
            color = Color.White,
            fontSize = 10.sp,
            fontFamily = GameFontFamily
          ),
          cursorBrush = SolidColor(GameYellow),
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
                      chatMessages.add(Triple("[Clan] [You]: $clean", GameCyan, "Clan"))
                      onBroadcastMessage("[Clan] $clean")
                    }
                    "Trade" -> {
                      chatMessages.add(Triple("[Trade] [You]: $clean", GameGreen, "Trade"))
                      onBroadcastMessage("[Trade] $clean")
                    }
                    "Private" -> {
                      chatMessages.add(Triple("[To Friend]: $clean", Color(0xFF00FFFF), "Private"))
                      onBroadcastMessage("[Private] $clean")
                    }
                    else -> {
                      chatMessages.add(Triple("[You]: $clean", GameYellow, "Public"))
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
            .testTag("game_chat_input_field")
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
                    chatMessages.add(Triple("[Clan] [You]: $clean", GameCyan, "Clan"))
                    onBroadcastMessage("[Clan] $clean")
                  }
                  "Trade" -> {
                    chatMessages.add(Triple("[Trade] [You]: $clean", GameGreen, "Trade"))
                    onBroadcastMessage("[Trade] $clean")
                  }
                  "Private" -> {
                    chatMessages.add(Triple("[To Friend]: $clean", Color(0xFF00FFFF), "Private"))
                    onBroadcastMessage("[Private] $clean")
                  }
                  else -> {
                    chatMessages.add(Triple("[You]: $clean", GameYellow, "Public"))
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
            tint = GameYellow,
            modifier = Modifier.size(12.dp)
          )
        }
      }
    }
  }
}

/**
 * Authentic Classic Mobile Function Toggle Button (Single-Tap, Tap-to-Drop, Right-Click Menu).
 */
@Composable
fun GameMobileFunctionButton(
  currentMode: GameMobileFunctionMode,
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
          GameMobileFunctionMode.DROP -> Color(0xFF5E1414)
          GameMobileFunctionMode.MENU -> Color(0xFF143E54)
          GameMobileFunctionMode.NORMAL -> Color(0xFF2C241B)
        }
      )
      .border(
        width = 1.5.dp,
        color = currentMode.color,
        shape = RoundedCornerShape(4.dp)
      )
      .clickable { onToggleMode() }
      .testTag("game_mobile_function_button"),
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
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }
  }
}

/**
 * Authentic Classic Mobile Vertical Stone Tab Button.
 */
@Composable
fun GameMobileStoneButton(
  tab: GameMobileSideTab,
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
        color = if (isSelected) GameYellow else Color(0xFF42372A),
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
          GameMobileSideTab.COMBAT_STATS -> "Combat"
          GameMobileSideTab.SKILLS -> "Stats"
          GameMobileSideTab.QUEST_JOURNAL -> "Quest"
          GameMobileSideTab.INVENTORY -> "Inv"
          GameMobileSideTab.WORN_EQUIPMENT -> "Equip"
          GameMobileSideTab.PRAYER -> "Pray"
          GameMobileSideTab.MAGIC_SPELLBOOK -> "Mage"
          GameMobileSideTab.FRIENDS_LIST -> "Friends"
          GameMobileSideTab.CLAN_CHAT -> "Clan"
          GameMobileSideTab.ACCOUNT_MANAGEMENT -> "Account"
          GameMobileSideTab.SETTINGS -> "Options"
          GameMobileSideTab.EMOTES -> "Emotes"
          GameMobileSideTab.MUSIC_PLAYER -> "Music"
        },
        color = if (isSelected) GameYellow else Color(0xFFC0B29F),
        fontSize = 7.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle,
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
fun GameMobileStoneTabStrip(
  activeTab: GameMobileSideTab?,
  onTabClicked: (GameMobileSideTab) -> Unit,
  modifier: Modifier = Modifier
) {
  val tabs = GameMobileSideTab.values()

  Box(
    modifier = modifier
      .fillMaxWidth()
      .background(Color(0xFF1B1713))
      .border(1.dp, Color(0xFF4A3E31))
      .padding(horizontal = 4.dp, vertical = 3.dp)
      .testTag("game_bottom_stone_bar"),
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
        GameMobileStoneButton(
          tab = tab,
          isSelected = isSelected,
          onClick = { onTabClicked(tab) }
        )
      }
    }
  }
}

/**
 * Authentic 28-Slot Classic Inventory Grid (4 columns x 7 rows) with tap-to-drop support,
 * item selection highlighting, and contextual actions.
 */
@Composable
fun GameHudClassic28InventoryGrid(
  inventory: List<InventoryItemEntity>,
  functionMode: GameMobileFunctionMode = GameMobileFunctionMode.NORMAL,
  onItemClick: (Int) -> Unit,
  onDropItem: (Int) -> Unit = {},
  onItemActionMenu: (Int, ItemDefinition) -> Unit,
  onUseItemOnItem: (sourceSlot: Int, targetSlot: Int) -> Unit = { _, _ -> },
  modifier: Modifier = Modifier
) {
  var selectedSlot by remember { mutableStateOf<Int?>(null) }

  ClassicInventoryGrid(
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
fun GameHudClassicEquipmentTab(
  equippedItems: List<EquippedItemEntity>,
  onClose: () -> Unit,
  onUnequipItem: ((String) -> Unit)? = null,
  modifier: Modifier = Modifier
) {
  var showEquipmentBonusesDialog by remember { mutableStateOf(false) }

  val totalAtk = remember(equippedItems) {
    equippedItems.sumOf {
      val d = GameCatalog.getItem(it.itemId)
      if (d.attackBonus != 0) d.attackBonus else d.attackSlash.coerceAtLeast(d.attackStab).coerceAtLeast(d.attackCrush)
    }
  }
  val totalStr = remember(equippedItems) {
    equippedItems.sumOf { GameCatalog.getItem(it.itemId).strengthBonus }
  }
  val totalDef = remember(equippedItems) {
    equippedItems.sumOf {
      val d = GameCatalog.getItem(it.itemId)
      if (d.defenceBonus != 0) d.defenceBonus else d.defenceMelee
    }
  }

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
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    // Equipment Paperdoll layout (Head, Cape, Neck, Ammo, Weapon, Body, Shield, Legs, Hands, Feet, Ring)
    Column(
      modifier = Modifier
        .fillMaxWidth()
        .weight(1f)
        .padding(vertical = 2.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      val helm = equippedItems.find { it.slotName.equals(EquipmentSlot.HEAD.name, ignoreCase = true) }
      val cape = equippedItems.find { it.slotName.equals(EquipmentSlot.CAPE.name, ignoreCase = true) }
      val neck = equippedItems.find { it.slotName.equals(EquipmentSlot.AMULET.name, ignoreCase = true) }
      val ammo = equippedItems.find { it.slotName.equals(EquipmentSlot.AMMO.name, ignoreCase = true) }
      val weapon = equippedItems.find { it.slotName.equals(EquipmentSlot.WEAPON.name, ignoreCase = true) }
      val body = equippedItems.find { it.slotName.equals(EquipmentSlot.BODY.name, ignoreCase = true) }
      val shield = equippedItems.find { it.slotName.equals(EquipmentSlot.SHIELD.name, ignoreCase = true) }
      val legs = equippedItems.find { it.slotName.equals(EquipmentSlot.LEGS.name, ignoreCase = true) }
      val hands = equippedItems.find { it.slotName.equals(EquipmentSlot.GLOVES.name, ignoreCase = true) }
      val boots = equippedItems.find { it.slotName.equals(EquipmentSlot.BOOTS.name, ignoreCase = true) }
      val ring = equippedItems.find { it.slotName.equals(EquipmentSlot.RING.name, ignoreCase = true) }

      // Row 1: Head
      EquipmentSlotBox(helm, "🪖 Head", { onUnequipItem?.invoke(EquipmentSlot.HEAD.name) })

      // Row 2: Cape, Neck, Ammo
      Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        EquipmentSlotBox(cape, "🧣 Cape", { onUnequipItem?.invoke(EquipmentSlot.CAPE.name) })
        EquipmentSlotBox(neck, "📿 Neck", { onUnequipItem?.invoke(EquipmentSlot.AMULET.name) })
        EquipmentSlotBox(ammo, "🏹 Ammo", { onUnequipItem?.invoke(EquipmentSlot.AMMO.name) })
      }

      // Row 3: Weapon, Body, Shield
      Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        EquipmentSlotBox(weapon, "⚔️ Main", { onUnequipItem?.invoke(EquipmentSlot.WEAPON.name) })
        EquipmentSlotBox(body, "🛡️ Body", { onUnequipItem?.invoke(EquipmentSlot.BODY.name) })
        EquipmentSlotBox(shield, "🛡️ Off", { onUnequipItem?.invoke(EquipmentSlot.SHIELD.name) })
      }

      // Row 4: Legs
      EquipmentSlotBox(legs, "👖 Legs", { onUnequipItem?.invoke(EquipmentSlot.LEGS.name) })

      // Row 5: Hands, Feet, Ring
      Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        EquipmentSlotBox(hands, "🧤 Hands", { onUnequipItem?.invoke(EquipmentSlot.GLOVES.name) })
        EquipmentSlotBox(boots, "👢 Feet", { onUnequipItem?.invoke(EquipmentSlot.BOOTS.name) })
        EquipmentSlotBox(ring, "💍 Ring", { onUnequipItem?.invoke(EquipmentSlot.RING.name) })
      }
    }

    // Live Stats Panel (Attack, Strength, Defence totals)
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .clip(RoundedCornerShape(3.dp))
        .background(Color(0xFF1E1A16))
        .border(1.dp, GameBorderGold, RoundedCornerShape(3.dp))
        .padding(horizontal = 4.dp, vertical = 3.dp),
      horizontalArrangement = Arrangement.SpaceEvenly,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "Atk: +$totalAtk",
        color = GameOrange,
        fontSize = 8.5.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
      Text(
        text = "Str: +$totalStr",
        color = GameGreen,
        fontSize = 8.5.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
      Text(
        text = "Def: +$totalDef",
        color = GameCyan,
        fontSize = 8.5.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }

    // Equipment Stats Modal Trigger Button
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .clip(RoundedCornerShape(3.dp))
        .background(Color(0xFF382F26))
        .border(1.dp, GameBorderGold, RoundedCornerShape(3.dp))
        .clickable { showEquipmentBonusesDialog = true }
        .padding(vertical = 2.5.dp),
      contentAlignment = Alignment.Center
    ) {
      Text(
        text = "📊 View Detailed Bonuses",
        color = GameYellow,
        fontSize = 8.5.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }
  }

  // Equipment Bonuses Dialog
  if (showEquipmentBonusesDialog) {
    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(Color(0x88000000))
        .clickable { showEquipmentBonusesDialog = false },
      contentAlignment = Alignment.Center
    ) {
      Column(
        modifier = Modifier
          .fillMaxWidth(0.95f)
          .clip(RoundedCornerShape(4.dp))
          .background(Color(0xFF231C16))
          .border(1.5.dp, GameBorderGold, RoundedCornerShape(4.dp))
          .padding(8.dp)
          .clickable(enabled = false) {}
      ) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "🛡️ Equipment Stats Breakdown",
            color = GameGold,
            fontSize = 10.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          IconButton(onClick = { showEquipmentBonusesDialog = false }, modifier = Modifier.size(16.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        Spacer(modifier = Modifier.height(4.dp))

        Text(text = "Attack Bonuses:", color = GameOrange, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
        Text(text = "Total Attack Bonus: +$totalAtk", color = GameTextParchment, fontSize = 8.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)

        Spacer(modifier = Modifier.height(3.dp))
        Text(text = "Defence Bonuses:", color = GameOrange, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
        Text(text = "Total Defence Bonus: +$totalDef", color = GameTextParchment, fontSize = 8.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)

        Spacer(modifier = Modifier.height(3.dp))
        Text(text = "Other Bonuses:", color = GameOrange, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
        Text(text = "Strength Bonus: +$totalStr", color = GameGreen, fontSize = 8.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
      }
    }
  }
}

@Composable
fun EquipmentSlotBox(
  equipped: EquippedItemEntity?,
  placeholder: String,
  onUnequip: (() -> Unit)? = null,
  modifier: Modifier = Modifier
) {
  val def = equipped?.let { GameCatalog.getItem(it.itemId) }
  Box(
    modifier = modifier
      .size(32.dp)
      .clip(RoundedCornerShape(3.dp))
      .background(Color(0xFF1E1A16))
      .border(1.dp, if (equipped != null) GameGold else Color(0xFF3B3329), RoundedCornerShape(3.dp))
      .clickable(enabled = equipped != null) {
        onUnequip?.invoke()
      },
    contentAlignment = Alignment.Center
  ) {
    if (def != null) {
      Text(text = def.iconEmoji, fontSize = 15.sp)
    } else {
      Text(text = placeholder.take(2), fontSize = 9.sp, color = GameTextMuted, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
    }
  }
}

/**
 * Classic Prayer Tab for HUD Drawer.
 */
@Composable
fun GameHudClassicPrayerTab(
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
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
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
              color = if (isActive) Color(0xFF00E5FF) else GameTextParchment,
              fontSize = 7.5.sp,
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

/**
 * Classic Spellbook Tab for HUD Drawer supporting Standard & Ancient Magicks.
 */
@Composable
fun GameHudClassicSpellbookTab(
  onCastCombatSpell: (String) -> Unit = {},
  onExecuteTeleport: (String) -> Unit,
  onCastUtilitySpell: (String) -> Unit = {},
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  var spellbookType by remember { mutableStateOf("ANCIENTS") } // "STANDARD" or "ANCIENTS"

  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = if (spellbookType == "ANCIENTS") "🧙 Ancient Magicks" else "📖 Standard Spellbook",
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    // Spellbook switcher pill
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(vertical = 3.dp)
        .clip(RoundedCornerShape(3.dp))
        .background(Color(0xFF14100C))
        .border(0.8.dp, GameBorderGold, RoundedCornerShape(3.dp))
    ) {
      Box(
        modifier = Modifier
          .weight(1f)
          .background(if (spellbookType == "STANDARD") Color(0xFF3E2F1E) else Color.Transparent)
          .clickable { spellbookType = "STANDARD" }
          .padding(vertical = 2.dp),
        contentAlignment = Alignment.Center
      ) {
        Text(
          text = "Standard",
          color = if (spellbookType == "STANDARD") GameYellow else GameTextMuted,
          fontSize = 8.5.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )
      }
      Box(
        modifier = Modifier
          .weight(1f)
          .background(if (spellbookType == "ANCIENTS") Color(0xFF38184C) else Color.Transparent)
          .clickable { spellbookType = "ANCIENTS" }
          .padding(vertical = 2.dp),
        contentAlignment = Alignment.Center
      ) {
        Text(
          text = "Ancient Magicks",
          color = if (spellbookType == "ANCIENTS") Color(0xFFE040FB) else GameTextMuted,
          fontSize = 8.5.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )
      }
    }

    val standardSpells = listOf(
      Triple("High Alchemy", "✨", "utility"),
      Triple("Superheat", "🔥", "utility"),
      Triple("Bones to Peaches", "🍑", "utility"),
      Triple("Lumbridge Tele", "🏰", "lumbridge"),
      Triple("Varrock Tele", "🏛️", "varrock"),
      Triple("Falador Tele", "🛡️", "falador"),
      Triple("Camelot Tele", "⚔️", "camelot"),
      Triple("Wind Wave", "💨", "combat"),
      Triple("Fire Surge", "🔥", "combat")
    )

    val ancientSpells = listOf(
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

    val activeList = if (spellbookType == "ANCIENTS") ancientSpells else standardSpells

    LazyVerticalGrid(
      columns = GridCells.Fixed(3),
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(3.dp),
      horizontalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      items(activeList.size) { idx ->
        val (name, icon, type) = activeList[idx]
        val isTeleport = type in listOf("home", "ge", "wildy", "lumbridge", "varrock", "falador", "camelot")
        val isUtility = type == "utility"

        Box(
          modifier = Modifier
            .aspectRatio(1f)
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1E1A16))
            .border(
              1.dp,
              if (isTeleport) Color(0xFF4A3D2A) else if (isUtility) Color(0xFF8D6E63) else Color(0xFF1E4861),
              RoundedCornerShape(3.dp)
            )
            .clickable {
              if (isTeleport) {
                onExecuteTeleport(type)
              } else if (isUtility) {
                onCastUtilitySpell(name)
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
              color = if (isTeleport) GameGold else if (isUtility) GameOrange else GameCyan,
              fontSize = 7.2.sp,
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

fun calculateGameCombatLevel(skills: List<SkillEntity>): Int {
  val map = skills.associateBy { it.skillName.lowercase() }
  val attack = map["attack"]?.level ?: 1
  val strength = map["strength"]?.level ?: 1
  val defence = map["defence"]?.level ?: 1
  val hitpoints = map["hitpoints"]?.level ?: 10
  val ranged = map["ranged"]?.level ?: 1
  val prayer = map["prayer"]?.level ?: 1
  val magic = map["magic"]?.level ?: 1

  val base = 0.25 * (defence + hitpoints + Math.floor(prayer / 2.0))
  val melee = 0.325 * (attack + strength)
  val rangedComp = 0.325 * Math.floor(ranged * 1.5)
  val magicComp = 0.325 * Math.floor(magic * 1.5)

  val combat = Math.floor(base + Math.max(melee, Math.max(rangedComp, magicComp))).toInt()
  return combat.coerceAtLeast(3)
}

/**
 * Classic Combat Styles Tab.
 */
@Composable
fun GameHudClassicCombatTab(
  skills: List<SkillEntity> = emptyList(),
  equippedWeaponId: String? = null,
  isSpecActive: Boolean,
  specEnergy: Int,
  activeCombatStyle: String = "ACCURATE",
  onSelectCombatStyle: (String) -> Unit = {},
  isAutoRetaliate: Boolean = true,
  onToggleAutoRetaliate: () -> Unit = {},
  onToggleSpec: () -> Unit,
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  val combatLevel = calculateGameCombatLevel(skills)
  val isBow = equippedWeaponId != null && equippedWeaponId.contains("bow")
  val isStaff = equippedWeaponId != null && (equippedWeaponId.startsWith("staff") || equippedWeaponId.contains("staff"))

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
        text = "⚔️ Combat Options (Lvl $combatLevel)",
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
      val styles = when {
        isBow -> listOf(
          Pair("Accurate (+3 Ranged)", "ACCURATE"),
          Pair("Rapid (-1 Tick Speed)", "RAPID"),
          Pair("Longrange (+2 Range, Split XP)", "LONGRANGE")
        )
        isStaff -> listOf(
          Pair("Accurate (+3 Magic)", "ACCURATE"),
          Pair("Defensive (+3 Defence)", "DEFENSIVE"),
          Pair("Autocast Spell", "AUTOCAST")
        )
        else -> listOf(
          Pair("Chop (Accurate)", "ACCURATE"),
          Pair("Slash (Aggressive)", "AGGRESSIVE"),
          Pair("Lunge (Controlled)", "CONTROLLED"),
          Pair("Block (Defensive)", "DEFENSIVE")
        )
      }

      styles.forEach { (label, key) ->
        val isSelected = activeCombatStyle.equals(key, ignoreCase = true)
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(3.dp))
            .background(if (isSelected) Color(0xFF473623) else Color(0xFF1C1814))
            .border(
              width = if (isSelected) 1.5.dp else 1.dp,
              color = if (isSelected) GameYellow else Color(0xFF3D3429),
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
              color = if (isSelected) GameYellow else GameTextParchment,
              fontSize = 9.5.sp,
              fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
            if (isSelected) {
              Text(text = "✓", color = GameYellow, fontSize = 9.sp, fontWeight = FontWeight.Bold)
            }
          }
        }
      }

      // Auto Retaliate Button
      Box(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(3.dp))
          .background(if (isAutoRetaliate) Color(0xFF1B5E20) else Color(0xFF3E2723))
          .border(1.dp, if (isAutoRetaliate) Color(0xFF4CAF50) else Color(0xFF795548), RoundedCornerShape(3.dp))
          .clickable { onToggleAutoRetaliate() }
          .padding(vertical = 4.dp, horizontal = 6.dp)
          .testTag("button_auto_retaliate"),
        contentAlignment = Alignment.Center
      ) {
        Row(
          horizontalArrangement = Arrangement.spacedBy(6.dp),
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "Auto Retaliate:",
            color = GameTextParchment,
            fontSize = 9.sp,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          Text(
            text = if (isAutoRetaliate) "ON" else "OFF",
            color = if (isAutoRetaliate) Color(0xFF00E676) else Color(0xFFFF5252),
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }
    }

    // Special Attack Bar (Classic Green / Gold bar)
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .height(28.dp)
        .clip(RoundedCornerShape(3.dp))
        .background(if (isSpecActive) GameHpGreen else Color(0xFF28221B))
        .border(1.dp, if (isSpecActive) GameGold else GameBorderStone, RoundedCornerShape(3.dp))
        .clickable { onToggleSpec() },
      contentAlignment = Alignment.Center
    ) {
      Text(
        text = "SPECIAL ATTACK $specEnergy%",
        color = if (isSpecActive) Color.White else GameYellow,
        fontSize = 10.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }
  }
}

/**
 * Item Context Action Menu (Choose Option pop-up dialog).
 */
@Composable
fun GameClassicItemMenuDialog(
  slotIndex: Int,
  item: ItemDefinition,
  onDismiss: () -> Unit,
  onUse: () -> Unit,
  onDrop: () -> Unit,
  onExamine: () -> Unit,
  onEat: (() -> Unit)? = null,
  onEquip: (() -> Unit)? = null,
  onBury: (() -> Unit)? = null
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
        .border(1.5.dp, GameBorderGold, RoundedCornerShape(4.dp))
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
          color = GameGold,
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      }

      // Actions
      val actions = remember(item) {
        val list = mutableListOf<Triple<String, Color, () -> Unit>>()
        // 1. Wield / Wear
        if (item.slot != null || item.isEquippable) {
          val equipLabel = if (item.slot == EquipmentSlot.WEAPON || item.slot == EquipmentSlot.SHIELD) "Wield" else "Wear"
          list.add(Triple(equipLabel, GameYellow, { onEquip?.invoke() }))
        }
        // 2. Bury (Bones)
        if (item.prayerXp > 0f || item.id.contains("bones")) {
          list.add(Triple("Bury", GameGreen, { onBury?.invoke() }))
        }
        // 3. Eat / Drink
        val isEdible = item.healAmount > 0 || 
                       item.id == "shrimps" || 
                       item.id == "anchovies" || 
                       item.id == "trout" || 
                       item.id == "salmon" || 
                       item.id == "cooked_chicken" ||
                       item.id == "cooked_beef" ||
                       item.id == "cooked_rat_meat" ||
                       item.id == "burnt_fish" ||
                       item.id == "burnt_meat"
        if (isEdible) {
          val eatLabel = if (item.id.contains("burnt")) "Eat ${item.name}" else if (item.name.lowercase().contains("potion") || item.name.lowercase().contains("brew")) "Drink ${item.name}" else "Eat ${item.name}"
          list.add(Triple(eatLabel, GameGreen, { onEat?.invoke() }))
        }
        list.add(Triple("Use ${item.name}", GameYellow, onUse))
        list.add(Triple("Drop", GameRed, onDrop))
        list.add(Triple("Examine", GameCyan, onExamine))
        list.add(Triple("Cancel", GameTextMuted, onDismiss))
        list
      }

      actions.forEach { (label, col, act) ->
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
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }
    }
  }
}

/**
 * Authentic 23-Skill Classic Stats Grid Tab (3 columns) with interactive Skill Guide Inspector.
 */
@Composable
fun GameHudClassicSkillsTab(
  skills: List<SkillEntity> = emptyList(),
  onTrainXp: (String, Long) -> Unit = { _, _ -> },
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedSkillName by remember { mutableStateOf<String?>(null) }
  val skillMap = skills.associateBy { it.skillName }
  val totalLevel = SkillsConfig.SKILLS.sumOf { def -> skillMap[def.name]?.level ?: def.defaultLevel }
  val combatLevel = calculateGameCombatLevel(skills)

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
        text = "📊 Stats (Total: $totalLevel)",
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    LazyVerticalGrid(
      columns = GridCells.Fixed(3),
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(2.dp),
      horizontalArrangement = Arrangement.spacedBy(2.dp)
    ) {
      items(SkillsConfig.SKILLS.size) { idx ->
        val def = SkillsConfig.SKILLS[idx]
        val entity = skillMap[def.name] ?: SkillEntity(def.name, def.defaultLevel, def.defaultXp)
        Row(
          modifier = Modifier
            .clip(RoundedCornerShape(2.dp))
            .background(Color(0xFF1E1A16))
            .border(0.5.dp, Color(0xFF3F362D), RoundedCornerShape(2.dp))
            .clickable { selectedSkillName = def.name }
            .padding(horizontal = 4.dp, vertical = 3.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Text(text = def.iconEmoji, fontSize = 11.sp)
          Text(
            text = "${entity.level}/${entity.level}",
            color = GameYellow,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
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
        text = "Total Level: $totalLevel • Combat: $combatLevel",
        color = GameGold,
        fontSize = 9.5.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }
  }

  // Skill Popup / Guide Modal
  selectedSkillName?.let { name ->
    val def = SkillsConfig.SKILLS.find { it.name == name }
    val entity = skillMap[name] ?: SkillEntity(name, def?.defaultLevel ?: 1, def?.defaultXp ?: 0L)
    val currentXp = entity.currentXp
    val currentLevel = entity.level
    val nextLevel = (currentLevel + 1).coerceAtMost(99)
    val xpForNext = SkillProgress.getXpForLevel(nextLevel)
    val xpNeeded = if (currentLevel >= 99) 0L else (xpForNext - currentXp).coerceAtLeast(0L)

    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(Color(0x88000000))
        .clickable { selectedSkillName = null },
      contentAlignment = Alignment.Center
    ) {
      Column(
        modifier = Modifier
          .fillMaxWidth(0.92f)
          .clip(RoundedCornerShape(4.dp))
          .background(Color(0xFF251E17))
          .border(1.5.dp, GameBorderGold, RoundedCornerShape(4.dp))
          .padding(8.dp)
          .clickable(enabled = false) {}
      ) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "${def?.iconEmoji ?: "⭐"} $name (Level $currentLevel)",
            color = GameGold,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          IconButton(onClick = { selectedSkillName = null }, modifier = Modifier.size(16.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        Spacer(modifier = Modifier.height(4.dp))

        Column(
          modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF19140F), RoundedCornerShape(3.dp))
            .border(0.8.dp, Color(0xFF3E3125), RoundedCornerShape(3.dp))
            .padding(6.dp),
          verticalArrangement = Arrangement.spacedBy(3.dp)
        ) {
          Text(text = "Current XP: ${formatGpAbbreviated(currentXp)}", color = GameYellow, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          Text(text = "XP to Level $nextLevel: ${formatGpAbbreviated(xpNeeded)}", color = GameCyan, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          Text(text = "Next Level XP: ${formatGpAbbreviated(xpForNext)}", color = GameTextMuted, fontSize = 8.5.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
        }

        Spacer(modifier = Modifier.height(6.dp))

        // Temporary Train Button for Testing
        Button(
          onClick = {
            onTrainXp(name, 50L)
          },
          colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF388E3C)),
          modifier = Modifier
            .fillMaxWidth()
            .height(32.dp)
            .testTag("train_skill_button_${name.lowercase()}")
        ) {
          Text(
            text = "Train $name (+50 XP)",
            color = Color.White,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
        }
      }
    }
  }
}


/**
 * Authentic Classic Quest Journal Tab with interactive Quest Details Parchment.
 */
@Composable
fun GameHudClassicQuestsTab(
  onClose: () -> Unit,
  questProgressMap: Map<String, com.example.data.model.PlayerQuestProgress> = emptyMap(),
  modifier: Modifier = Modifier
) {
  var selectedQuestForDetails by remember { mutableStateOf<com.example.data.model.QuestDefinition?>(null) }

  val quests = com.example.data.model.QuestCatalog.QUESTS
  val totalQp = quests.filter { questProgressMap[it.id]?.state == com.example.data.model.QuestState.COMPLETED }.sumOf { it.questPoints }
  val maxQp = quests.sumOf { it.questPoints }

  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "📜 Quest List (QP: $totalQp/$maxQp)",
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    LazyColumn(
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      items(quests) { quest ->
        val progress = questProgressMap[quest.id] ?: com.example.data.model.PlayerQuestProgress(quest.id)
        val statusColor = when (progress.state) {
          com.example.data.model.QuestState.COMPLETED -> GameGreen
          com.example.data.model.QuestState.IN_PROGRESS -> GameYellow
          com.example.data.model.QuestState.NOT_STARTED -> GameRed
        }
        val statusLabel = when (progress.state) {
          com.example.data.model.QuestState.COMPLETED -> "DONE"
          com.example.data.model.QuestState.IN_PROGRESS -> "IN PROGRESS"
          com.example.data.model.QuestState.NOT_STARTED -> "NOT STARTED"
        }

        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(2.dp))
            .background(Color(0xFF1E1A16))
            .border(0.5.dp, Color(0xFF382F24), RoundedCornerShape(2.dp))
            .clickable { selectedQuestForDetails = quest }
            .padding(horizontal = 6.dp, vertical = 3.dp)
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Text(
              text = quest.name,
              color = statusColor,
              fontSize = 10.sp,
              fontWeight = FontWeight.SemiBold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
            Text(
              text = statusLabel,
              color = statusColor,
              fontSize = 7.5.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
          }
        }
      }
    }
  }

  // Quest Journal Dialog
  selectedQuestForDetails?.let { quest ->
    val prog = questProgressMap[quest.id] ?: com.example.data.model.PlayerQuestProgress(quest.id)
    QuestJournalDialog(
      quest = quest,
      progress = prog,
      onClose = { selectedQuestForDetails = null }
    )
  }
}

/**
 * Authentic Classic Settings Tab with interactive toggles and sliders.
 */
@Composable
fun GameHudClassicSettingsTab(
  onClose: () -> Unit,
  onOpenFullSettings: (() -> Unit)? = null,
  modifier: Modifier = Modifier
) {
  var sfxVolume by remember { mutableStateOf(100f) }
  var musicVolume by remember { mutableStateOf(80f) }
  var isTapToDropEnabled by remember { mutableStateOf(false) }
  var isTrueTileEnabled by remember { mutableStateOf(true) }
  var isLootBeamEnabled by remember { mutableStateOf(true) }
  var isEntityHiderEnabled by remember { mutableStateOf(false) }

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
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    if (onOpenFullSettings != null) {
      Box(
        modifier = Modifier
          .fillMaxWidth()
          .height(30.dp)
          .clip(RoundedCornerShape(3.dp))
          .background(
            Brush.verticalGradient(
              listOf(Color(0xFF5C4725), Color(0xFF382A15))
            )
          )
          .border(1.dp, GameGold, RoundedCornerShape(3.dp))
          .clickable {
            onClose()
            onOpenFullSettings()
          }
          .padding(horizontal = 6.dp, vertical = 2.dp),
        contentAlignment = Alignment.Center
      ) {
        Text(
          text = "⚙️ OPEN ALL PLUGIN & DISPLAY SETTINGS",
          color = GameYellow,
          fontSize = 8.5.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      }
    }

    LazyColumn(
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      item {
        // SFX Audio Slider Box
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1C1814))
            .border(1.dp, Color(0xFF3B3226), RoundedCornerShape(3.dp))
            .padding(horizontal = 6.dp, vertical = 3.dp)
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Text(text = "🔊 Sound Effects", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
            Text(text = "${sfxVolume.toInt()}%", color = GameYellow, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          }
          androidx.compose.material3.Slider(
            value = sfxVolume,
            onValueChange = { sfxVolume = it },
            valueRange = 0f..100f,
            modifier = Modifier.height(20.dp),
            colors = androidx.compose.material3.SliderDefaults.colors(
              thumbColor = GameGold,
              activeTrackColor = GameGold,
              inactiveTrackColor = Color(0xFF3E3125)
            )
          )
        }
      }

      item {
        // Music Audio Slider Box
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1C1814))
            .border(1.dp, Color(0xFF3B3226), RoundedCornerShape(3.dp))
            .padding(horizontal = 6.dp, vertical = 3.dp)
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Text(text = "🎵 Music Volume", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
            Text(text = "${musicVolume.toInt()}%", color = GameYellow, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          }
          androidx.compose.material3.Slider(
            value = musicVolume,
            onValueChange = { musicVolume = it },
            valueRange = 0f..100f,
            modifier = Modifier.height(20.dp),
            colors = androidx.compose.material3.SliderDefaults.colors(
              thumbColor = GameGold,
              activeTrackColor = GameGold,
              inactiveTrackColor = Color(0xFF3E3125)
            )
          )
        }
      }

      item {
        // Tap to drop toggle
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1C1814))
            .border(1.dp, Color(0xFF3B3226), RoundedCornerShape(3.dp))
            .clickable { isTapToDropEnabled = !isTapToDropEnabled }
            .padding(horizontal = 6.dp, vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(text = "📦 Tap-to-Drop Mode", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          Text(
            text = if (isTapToDropEnabled) "ON ✅" else "OFF ❌",
            color = if (isTapToDropEnabled) GameGreen else GameTextMuted,
            fontSize = 8.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }

      item {
        // True Tile Indicator toggle
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1C1814))
            .border(1.dp, Color(0xFF3B3226), RoundedCornerShape(3.dp))
            .clickable { isTrueTileEnabled = !isTrueTileEnabled }
            .padding(horizontal = 6.dp, vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(text = "📍 Plugin True Tile", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          Text(
            text = if (isTrueTileEnabled) "ENABLED" else "DISABLED",
            color = if (isTrueTileEnabled) GameCyan else GameTextMuted,
            fontSize = 8.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }

      item {
        // Ground Loot Beams toggle
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1C1814))
            .border(1.dp, Color(0xFF3B3226), RoundedCornerShape(3.dp))
            .clickable { isLootBeamEnabled = !isLootBeamEnabled }
            .padding(horizontal = 6.dp, vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(text = "✨ Valued Loot Beams", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          Text(
            text = if (isLootBeamEnabled) "ENABLED" else "DISABLED",
            color = if (isLootBeamEnabled) GameGold else GameTextMuted,
            fontSize = 8.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }

      item {
        // Entity Hider toggle
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1C1814))
            .border(1.dp, Color(0xFF3B3226), RoundedCornerShape(3.dp))
            .clickable { isEntityHiderEnabled = !isEntityHiderEnabled }
            .padding(horizontal = 6.dp, vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(text = "👥 Entity Hider Plugin", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          Text(
            text = if (isEntityHiderEnabled) "ACTIVE" else "OFF",
            color = if (isEntityHiderEnabled) GameOrange else GameTextMuted,
            fontSize = 8.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }
    }

    Text(
      text = "Realm Quest Mobile Client v223.1",
      color = GameTextMuted,
      fontSize = 8.sp,
      fontFamily = GameFontFamily,
      style = DefaultGameTextStyle,
      textAlign = TextAlign.Center,
      modifier = Modifier.fillMaxWidth()
    )
  }
}

/**
 * Authentic Classic Emotes Tab.
 */
@Composable
fun GameHudClassicEmotesTab(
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
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    val emotes = listOf(
      Pair("Dance", "💃"), Pair("Wave", "👋"), Pair("Bow", "🙇"),
      Pair("Cheer", "🎉"), Pair("Skill Cape", "✨"), Pair("Blow Kiss", "😘"),
      Pair("Yes", "👍"), Pair("No", "👎"), Pair("Angry", "😠"),
      Pair("Think", "🤔"), Pair("Cry", "😭"), Pair("Laugh", "😂")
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
            Text(text = name, color = GameTextParchment, fontSize = 8.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          }
        }
      }
    }
  }
}

/**
 * Authentic Classic Music Tab with animated Equalizer visualizer and track playback.
 */
@Composable
fun GameHudClassicMusicTab(
  onPlayTrack: (String) -> Unit,
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  var activePlayingTrack by remember { mutableStateOf("Harmony") }

  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "🎵 Music Player",
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    // Now Playing Banner
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .clip(RoundedCornerShape(2.dp))
        .background(Color(0xFF142410))
        .border(0.8.dp, GameGreen, RoundedCornerShape(2.dp))
        .padding(horizontal = 6.dp, vertical = 3.dp)
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Text(
          text = "▶ Playing: $activePlayingTrack",
          color = GameGreen,
          fontSize = 9.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )
        // 4 Animated Equalizer visualizer bars
        Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
          for (i in 0..3) {
            val barH = (4 + ((System.currentTimeMillis() / 150L + i * 3) % 10)).toInt().dp
            Box(
              modifier = Modifier
                .width(2.5.dp)
                .height(barH)
                .background(GameGreen, RoundedCornerShape(1.dp))
            )
          }
        }
      }
    }

    Spacer(modifier = Modifier.height(4.dp))

    val tracks = listOf(
      "Harmony", "Sea Shanty 2", "Autumn Voyage", "Flute Salad",
      "Newbie Melody", "Book of Spells", "Scape Main", "Barbarianism", "Al Kharid"
    )

    LazyColumn(
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      items(tracks) { track ->
        val isPlaying = track == activePlayingTrack
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(2.dp))
            .background(if (isPlaying) Color(0xFF1B381A) else Color(0xFF1E1A16))
            .border(0.5.dp, if (isPlaying) GameGreen else Color(0xFF3A3125), RoundedCornerShape(2.dp))
            .clickable {
              activePlayingTrack = track
              onPlayTrack(track)
            }
            .padding(horizontal = 6.dp, vertical = 4.dp)
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Text(
              text = if (isPlaying) "🔊 $track" else "🎵 $track",
              color = if (isPlaying) GameGreen else GameTextParchment,
              fontSize = 9.5.sp,
              fontWeight = if (isPlaying) FontWeight.Bold else FontWeight.Normal,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
            Text(
              text = "UNLOCKED",
              color = GameGreen,
              fontSize = 7.5.sp,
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

/**
 * Authentic Classic Clan / Friends Tab.
 */
@Composable
fun GameHudClassicClanFriendsTab(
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
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    val members = listOf(
      Pair("Dev Ash", "World 301"),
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
          Text(text = name, color = GameGreen, fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          Text(text = world, color = GameYellow, fontSize = 8.5.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
        }
      }
    }
  }
}

@Composable
fun AccountInfoRow(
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
    Text(text = label, color = GameTextMuted, fontSize = 8.5.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
    Text(text = value, color = valueColor, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
  }
}

/**
 * Authentic Classic Account Management Tab with Collection Log & Slayer Tracker.
 */
@Composable
fun GameHudClassicAccountManagementTab(
  skills: List<SkillEntity> = emptyList(),
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  var subTab by remember { mutableStateOf("ACCOUNT") } // "ACCOUNT", "COLLECTION", "SLAYER"
  val combatLevel = calculateGameCombatLevel(skills)
  val skillMap = skills.associateBy { it.skillName }
  val totalLevel = SkillsConfig.SKILLS.sumOf { def -> skillMap[def.name]?.level ?: def.defaultLevel }

  Column(modifier = modifier.fillMaxSize()) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = when (subTab) {
          "COLLECTION" -> "🏆 Collection Log"
          "SLAYER" -> "💀 Slayer Master"
          else -> "👤 Account & Character"
        },
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    // Sub-tab switcher pills
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(vertical = 3.dp)
        .clip(RoundedCornerShape(3.dp))
        .background(Color(0xFF14100C))
        .border(0.8.dp, GameBorderGold, RoundedCornerShape(3.dp))
    ) {
      listOf(
        Triple("ACCOUNT", "Account", GameYellow),
        Triple("COLLECTION", "Log (34/75)", Color(0xFFFFD700)),
        Triple("SLAYER", "Slayer", Color(0xFFFF5252))
      ).forEach { (key, label, activeColor) ->
        Box(
          modifier = Modifier
            .weight(1f)
            .background(if (subTab == key) Color(0xFF3E2F1E) else Color.Transparent)
            .clickable { subTab = key }
            .padding(vertical = 2.5.dp),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = label,
            color = if (subTab == key) activeColor else GameTextMuted,
            fontSize = 7.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle,
            maxLines = 1
          )
        }
      }
    }

    when (subTab) {
      "ACCOUNT" -> {
        // Membership Card
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF2A2015))
            .border(1.dp, GameGold, RoundedCornerShape(3.dp))
            .padding(6.dp)
        ) {
          Column {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween
            ) {
              Text(text = "👑 Membership", color = GameGold, fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
              Text(text = "Active", color = GameGreen, fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
            }
            Text(text = "28 Days Remaining", color = GameTextParchment, fontSize = 8.5.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          }
        }

        Spacer(modifier = Modifier.height(4.dp))

        // Account Details List
        LazyColumn(
          modifier = Modifier.weight(1f),
          verticalArrangement = Arrangement.spacedBy(3.dp)
        ) {
          item { AccountInfoRow(label = "Display Name", value = "ImpactLegend", valueColor = GameYellow) }
          item { AccountInfoRow(label = "Account Type", value = "Impact Account 🛡️", valueColor = GameCyan) }
          item { AccountInfoRow(label = "Combat Level", value = "$combatLevel", valueColor = GameGold) }
          item { AccountInfoRow(label = "Total Level", value = "$totalLevel", valueColor = GameGreen) }
          item { AccountInfoRow(label = "Authenticator", value = "Enabled ✅", valueColor = GameGreen) }
          item { AccountInfoRow(label = "Bank PIN", value = "Active (3-Day) ✅", valueColor = GameGreen) }
          item { AccountInfoRow(label = "Linked Provider", value = "Google Play", valueColor = GameOrange) }
        }
      }

      "COLLECTION" -> {
        val logCategories = listOf(
          Triple("Warlord Graardor", "Titan Chestplate, Tassets, Hilt", "3/4 Unlocked"),
          Triple("Commander Zilyana", "Gryphon Crossbow, Solaris Hilt", "2/4 Unlocked"),
          Triple("K'ril Tsutsaroth", "Abyssal Spear, Staff of the Dead", "2/4 Unlocked"),
          Triple("Venom Serpent", "Venom Fang, Magic Fang, Serpentine Visage", "3/4 Unlocked"),
          Triple("Frost Wyrm", "Wyrm Head, Skeletal Visage, Draconic Visage", "2/3 Unlocked"),
          Triple("Chambers of Xeric", "Twisted Bow, Ancestral Robes, Kodai", "3/12 Unlocked"),
          Triple("Theatre of Blood", "Scythe of Vitur, Ghrazi Rapier, Sang Staff", "4/7 Unlocked"),
          Triple("Master Clues", "3rd Age Platebody, Bloodhound Pet, Fancy Boots", "5/20 Unlocked")
        )

        LazyColumn(
          modifier = Modifier.weight(1f),
          verticalArrangement = Arrangement.spacedBy(3.dp)
        ) {
          items(logCategories.size) { idx ->
            val (boss, itemsSummary, progress) = logCategories[idx]
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(3.dp))
                .background(Color(0xFF1E1A16))
                .border(0.8.dp, Color(0xFF3F3425), RoundedCornerShape(3.dp))
                .padding(5.dp)
            ) {
              Column {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween
                ) {
                  Text(text = "⚔️ $boss", color = GameGold, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
                  Text(text = progress, color = GameGreen, fontSize = 8.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
                }
                Text(text = itemsSummary, color = GameTextParchment, fontSize = 7.5.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
              }
            }
          }
        }
      }

      "SLAYER" -> {
        Column(
          modifier = Modifier.weight(1f),
          verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .clip(RoundedCornerShape(3.dp))
              .background(Color(0xFF2B1214))
              .border(1.dp, Color(0xFFFF5252), RoundedCornerShape(3.dp))
              .padding(6.dp)
          ) {
            Column {
              Text(text = "Current Slayer Task: Duradel", color = GameGold, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
              Spacer(modifier = Modifier.height(2.dp))
              Text(text = "Defeat 35 Wilderness Green Dragons", color = Color(0xFFFF8A80), fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
              Text(text = "Remaining: 18 / 35 • Streak: 24 Tasks", color = GameTextParchment, fontSize = 8.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
            }
          }

          Text(text = "Slayer Perks & Rewards:", color = GameYellow, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)

          listOf(
            Pair("Slayer Helmet (i)", "15% Melee/Ranged/Magic bonus against task ✅"),
            Pair("Bigger and Badder", "Superior Slayer Monsters encounter unlocked ✅"),
            Pair("Super Slaying", "Double Slayer XP awarded on task completion")
          ).forEach { (perk, desc) ->
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(2.dp))
                .background(Color(0xFF1A1410))
                .border(0.5.dp, Color(0xFF382A1C), RoundedCornerShape(2.dp))
                .padding(4.dp)
            ) {
              Column {
                Text(text = perk, color = GameCyan, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
                Text(text = desc, color = GameTextParchment, fontSize = 7.5.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
              }
            }
          }
        }
      }
    }
  }
}
