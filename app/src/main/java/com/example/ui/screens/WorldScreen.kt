package com.example.ui.screens

import com.example.ui.theme.getRelativeCombatLevelColor

import androidx.compose.runtime.collectAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.Brush
import com.example.ui.components.BuffBar
import com.example.ui.components.DpsOverlay
import com.example.ui.components.SettingsModal
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Casino
import androidx.compose.material.icons.filled.Fastfood
import androidx.compose.material.icons.filled.FlashOn
import androidx.compose.material.icons.filled.Healing
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Shield
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.IconButton
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameFontFamily
import com.example.ui.components.BankDialog
import com.example.ui.components.ShopDialog
import com.example.ui.components.GrandExchangeDialog
import com.example.ui.components.WorldSwitcherDialog
import com.example.ui.components.CharacterCreationDialog
import com.example.ui.components.TutorialIslandOverlay
import com.example.ui.components.MarkedWorldTile
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import kotlinx.coroutines.launch
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.EquippedItemEntity
import com.example.data.local.InventoryItemEntity
import com.example.data.local.PlayerProfileEntity
import com.example.data.local.SkillEntity
import com.example.data.model.GameCatalog
import com.example.data.model.GameConfig
import com.example.data.model.SkillsConfig
import com.example.data.model.ResourceNodeDefinition
import com.example.data.model.FishingCatch
import com.example.data.model.OverheadPrayer
import com.example.ui.components.ChooseOptionAction
import com.example.ui.components.GameBevelBox
import com.example.ui.components.GameButton
import com.example.ui.components.GameChooseOptionDialog
import com.example.ui.components.ClassicHudOverlay
import com.example.ui.components.GameMobileSideTab
import com.example.ui.components.TileWorldCanvas
import com.example.ui.components.WorldHitsplat
import com.example.ui.components.WorldEntity
import com.example.ui.components.WorldTheme
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameHpGreen
import com.example.ui.theme.GameHpRed
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GamePrayerCyan
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameSpecOrange
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow
import com.example.data.model.GameConstants
import com.example.data.model.DialogueConfig
import com.example.data.model.DialogueTree
import com.example.data.model.DialogueNode
import com.example.data.model.DialogueOption
import com.example.data.model.DialogueAction
import com.example.data.model.DialogueCondition
import com.example.data.model.QuestCatalog
import com.example.data.model.QuestDefinition
import com.example.data.model.QuestState
import com.example.data.model.PlayerQuestProgress
import com.example.data.model.TutorialConfig
import com.example.data.model.ZoneConfig
import com.example.data.model.ShopCatalog
import com.example.data.model.ShopDefinition
import com.example.data.model.SmithingConfig
import com.example.data.model.FletchingConfig
import com.example.data.model.CraftingConfig
import com.example.ui.components.DialogueBox
import com.example.ui.components.QuestJournalDialog
import com.example.ui.components.QuestCompleteDialog
import com.example.ui.components.SmeltingMenuDialog
import com.example.ui.components.AnvilSmithingMenuDialog
import com.example.ui.components.FletchingMenuDialog
import com.example.ui.components.LeatherCraftingMenuDialog
import com.example.ui.components.SpinningWheelMenuDialog
import com.example.ui.components.ItemsDatabaseDialog
import com.example.data.local.ItemCatalogEntity
import kotlin.random.Random

data class WorldChatLog(
  val message: String,
  val colorHex: Long = 0xFFFFFFFF
)

data class WorldMenuTarget(
  val tileX: Int,
  val tileY: Int,
  val entity: WorldEntity?
)

data class GameQuickCommand(
  val cmd: String,
  val label: String,
  val color: Color,
  val action: () -> Unit
)

@Composable
fun WorldScreen(
  player: PlayerProfileEntity?,
  inventory: List<InventoryItemEntity>,
  equippedItems: List<EquippedItemEntity>,
  skills: List<SkillEntity> = emptyList(),
  xpDropEvents: List<com.example.data.model.XpDropEvent> = emptyList(),
  levelUpEvent: Pair<String, Int>? = null,
  sessionTotalXp: Long = 0L,
  sessionStartTimeMillis: Long = System.currentTimeMillis(),
  lastTrainedSkill: String = "Hitpoints",
  onClearXpDrop: (Long) -> Unit = {},
  onClearLevelUp: () -> Unit = {},
  onAddXp: (String, Long) -> Unit,
  onSetSkillLevel: (String, Int) -> Unit = { _, _ -> },
  onRewardItem: (String, Long) -> Unit = { _, _ -> },
  onTakeItem: (String, Long) -> Unit = { _, _ -> },
  onConsumeItem: (Int) -> Unit,
  onDropItem: (Int) -> Unit = {},
  onUpdateVitals: (hp: Int, prayer: Int, spec: Int) -> Unit,
  onBroadcast: (String) -> Unit,
  onSaveCustomization: (name: String, gender: String, skinColor: String, hairStyle: Int, hairColor: String, topColor: String, legsColor: String, accountType: String, characterClass: String, characterTrait: String) -> Unit = { _, _, _, _, _, _, _, _, _, _ -> },
  onUpdateTutorialStep: (step: Int, isCompleted: Boolean) -> Unit = { _, _ -> },
  onBuyShopItem: (itemId: String, costGp: Long, amount: Long) -> Unit = { _, _, _ -> },
  onSellShopItem: (itemId: String, rewardGp: Long, amount: Long) -> Unit = { _, _, _ -> },
  onEquipItem: (Int) -> Unit = {},
  onUnequipItem: (String) -> Unit = {},
  onLogout: () -> Unit = {},
  modifier: Modifier = Modifier
) {
  val context = androidx.compose.ui.platform.LocalContext.current
  val activity = context as? android.app.Activity
  var showExitConfirmation by remember { mutableStateOf(false) }

  val sharedPrefs = remember(context) {
    context.getSharedPreferences("game_game_prefs", android.content.Context.MODE_PRIVATE)
  }



  val isTutorialCompleted = player?.isTutorialCompleted ?: false
  val currentTutorialStep = player?.tutorialStep ?: 0

  var selectedTheme by remember(isTutorialCompleted) {
    mutableStateOf(
      if (!isTutorialCompleted) {
        WorldTheme.STARTER_ISLE
      } else {
        sharedPrefs.getString("saved_theme", null)?.let {
          try { WorldTheme.valueOf(it) } catch (e: Exception) { null }
        } ?: WorldTheme.LUMBRIDGE
      }
    )
  }
  var showTrueTile by remember { mutableStateOf(true) }
  var isMobileHudMode by remember { mutableStateOf(true) }
  var currentMenuTarget by remember { mutableStateOf<WorldMenuTarget?>(null) }
  var frozenEntityId by remember { mutableStateOf<String?>(null) }
  var isCustomizationDialogOpen by remember { mutableStateOf(false) }

  // Player Vitals Local State
  var playerHp by remember(player?.currentHp) { mutableIntStateOf(player?.currentHp ?: 99) }
  val playerMaxHp = player?.maxHp ?: 99
  var playerPrayer by remember(player?.currentPrayer) { mutableIntStateOf(player?.currentPrayer ?: 99) }
  val playerMaxPrayer = player?.maxPrayer ?: 99
  var specEnergy by remember(player?.specialAttackEnergy) { mutableIntStateOf(player?.specialAttackEnergy ?: 100) }
  var isSpecActive by remember { mutableStateOf(false) }
  var runEnergy by remember { mutableIntStateOf(100) }
  var isRunActive by remember { mutableStateOf(true) }
  var activePrayer by remember { mutableStateOf(OverheadPrayer.NONE) }
  var isBankOpen by remember { mutableStateOf(false) }
  var isGrandExchangeOpen by remember { mutableStateOf(false) }
  var isWorldSwitcherOpen by remember { mutableStateOf(false) }
  var isFurnaceOpen by remember { mutableStateOf(false) }
  var isAnvilOpen by remember { mutableStateOf(false) }
  var fletchingLogId by remember { mutableStateOf<String?>(null) }
  var isLeatherCraftingOpen by remember { mutableStateOf(false) }
  var isSpinningWheelOpen by remember { mutableStateOf(false) }
  var isChaosAltarOpen by remember { mutableStateOf(false) }
  var activeNpcDialog by remember { mutableStateOf<GameNpcDialogData?>(null) }
  var currentWorldNumber by remember { mutableIntStateOf(302) }
  var activeCombatStyle by remember { mutableStateOf(sharedPrefs.getString("saved_combat_style", "ACCURATE") ?: "ACCURATE") }
  var isSettingsModalOpen by remember { mutableStateOf(false) }
  var isItemsDatabaseOpen by remember { mutableStateOf(false) }
  var isWorldMapOpen by remember { mutableStateOf(false) }
  var isShopOpen by remember { mutableStateOf(false) }
  var shopNameState by remember { mutableStateOf("Elrik's Arcane Runes") }
  var shopItemsState by remember { mutableStateOf<List<com.example.ui.components.ShopItemInfo>>(emptyList()) }
  val externalHitsplats = remember { mutableStateListOf<WorldHitsplat>() }

  // Slayer & Boss State
  var isSlayerShopOpen by remember { mutableStateOf(false) }
  var activeSlayerTaskConfig by remember { mutableStateOf<com.example.data.model.SlayerTaskConfig?>(com.example.data.model.SlayerConfig.TASKS[0]) }
  var slayerKillsRemaining by remember { mutableIntStateOf(20) }
  var slayerTotalKills by remember { mutableIntStateOf(20) }
  var slayerPoints by remember { mutableIntStateOf(150) }
  var slayerStreak by remember { mutableIntStateOf(5) }
  var slayerTasksCompleted by remember { mutableIntStateOf(12) }
  var blockedTaskSlotsCount by remember { mutableIntStateOf(1) }
  val blockedTasks = remember { mutableStateListOf<String>() }
  val bossKillCounts = remember { mutableStateMapOf<String, Int>("boss_grimjaw" to 3, "goblin_chief" to 14) }

  // Player position tracking for dynamic Wilderness depth & minimap
  val initialXFromPref = sharedPrefs.getInt("saved_x", -1)
  val initialYFromPref = sharedPrefs.getInt("saved_y", -1)
  val savedThemeStr = sharedPrefs.getString("saved_theme", null)
  val isMatchingThemeSaved = savedThemeStr == selectedTheme.name

  var playerCurrentTileX by remember(selectedTheme) {
    mutableIntStateOf(
      if (isMatchingThemeSaved && initialXFromPref >= 0) {
        initialXFromPref
      } else {
        when (selectedTheme) {
          WorldTheme.STARTER_ISLE -> 9
          WorldTheme.EDGEVILLE_WILDERNESS -> 9
          WorldTheme.GRAND_EXCHANGE -> 9
          WorldTheme.DOOM_LAIR -> 9
          WorldTheme.LUMBRIDGE -> 9
          WorldTheme.VARROCK -> 9
          WorldTheme.FALADOR -> 9
          WorldTheme.AL_KHARID -> 9
          WorldTheme.CATHERBY -> 9
          WorldTheme.DRAYNOR_VILLAGE -> 9
          WorldTheme.KARAMJA -> 9
          WorldTheme.ARDOUGNE -> 9
          WorldTheme.GRIMJAW_LAIR -> 12
        }
      }
    )
  }
  var playerCurrentTileY by remember(selectedTheme) {
    mutableIntStateOf(
      if (isMatchingThemeSaved && initialYFromPref >= 0) {
        initialYFromPref
      } else {
        when (selectedTheme) {
          WorldTheme.STARTER_ISLE -> 12
          WorldTheme.EDGEVILLE_WILDERNESS -> 13
          WorldTheme.GRAND_EXCHANGE -> 12
          WorldTheme.DOOM_LAIR -> 14
          WorldTheme.LUMBRIDGE -> 10
          WorldTheme.VARROCK -> 10
          WorldTheme.FALADOR -> 10
          WorldTheme.AL_KHARID -> 10
          WorldTheme.CATHERBY -> 11
          WorldTheme.DRAYNOR_VILLAGE -> 12
          WorldTheme.KARAMJA -> 11
          WorldTheme.ARDOUGNE -> 12
          WorldTheme.GRIMJAW_LAIR -> 21
        }
      }
    )
  }

  // Dynamic Wilderness Level based on distance past the ditch (row 10)
  val dynamicWildernessLevel = remember(selectedTheme, playerCurrentTileY) {
    if (selectedTheme == WorldTheme.EDGEVILLE_WILDERNESS) {
      if (playerCurrentTileY < 10) (10 - playerCurrentTileY) else 0
    } else 0
  }

  // Dynamic Ground Loot Items on the 19x19 Map Layout
  val groundItemsState = remember(selectedTheme) {
    mutableStateListOf<com.example.data.model.WorldGroundItem>().apply {
      when (selectedTheme) {
        WorldTheme.STARTER_ISLE -> {
          add(com.example.data.model.WorldGroundItem(itemId = "coins", name = "Coins (25 GP)", qty = 25, tileX = 9, tileY = 13, valueCoins = 25L, isBeam = false, isValuable = false))
          add(com.example.data.model.WorldGroundItem(itemId = "bronze_dagger", name = "Bronze Dagger", qty = 1, tileX = 4, tileY = 8, valueCoins = 10L, isBeam = false, isValuable = false))
          add(com.example.data.model.WorldGroundItem(itemId = "raw_shrimp", name = "Raw Shrimps", qty = 2, tileX = 15, tileY = 14, valueCoins = 10L, isBeam = false, isValuable = false))
        }
        WorldTheme.EDGEVILLE_WILDERNESS -> {
          add(com.example.data.model.WorldGroundItem(itemId = "bones", name = "Bones", qty = 1, tileX = 11, tileY = 5, valueCoins = 1L, isBeam = false, isValuable = false))
          add(com.example.data.model.WorldGroundItem(itemId = "bronze_dagger", name = "Bronze Dagger", qty = 1, tileX = 10, tileY = 8, valueCoins = 10L, isBeam = false, isValuable = false))
        }
        WorldTheme.GRAND_EXCHANGE -> {
          add(com.example.data.model.WorldGroundItem(itemId = "feathers", name = "Feathers", qty = 5, tileX = 11, tileY = 11, valueCoins = 10L, isBeam = false, isValuable = false))
          add(com.example.data.model.WorldGroundItem(itemId = "coins", name = "Coins", qty = 10, tileX = 8, tileY = 12, valueCoins = 10L, isBeam = false, isValuable = false))
        }
        WorldTheme.DOOM_LAIR -> {}
        WorldTheme.LUMBRIDGE -> {
          add(com.example.data.model.WorldGroundItem(itemId = "bronze_arrow", name = "Bronze Arrow", qty = 15, tileX = 10, tileY = 12, valueCoins = 30L, isBeam = false, isValuable = false))
          add(com.example.data.model.WorldGroundItem(itemId = "tinderbox", name = "Tinderbox", qty = 1, tileX = 12, tileY = 11, valueCoins = 1L, isBeam = false, isValuable = false))
        }
        WorldTheme.VARROCK -> {
          add(com.example.data.model.WorldGroundItem(itemId = "coal_rock", name = "Coal Ore", qty = 1, tileX = 14, tileY = 13, valueCoins = 150L, isBeam = false, isValuable = false))
        }
        WorldTheme.FALADOR -> {
          add(com.example.data.model.WorldGroundItem(itemId = "white_knight_sword", name = "White Sword", qty = 1, tileX = 10, tileY = 12, valueCoins = 2000L, isBeam = false, isValuable = false))
        }
        WorldTheme.AL_KHARID -> {
          add(com.example.data.model.WorldGroundItem(itemId = "coins", name = "Coins (500 GP)", qty = 500, tileX = 8, tileY = 8, valueCoins = 500L, isBeam = false, isValuable = false))
        }
        WorldTheme.CATHERBY -> {
          add(com.example.data.model.WorldGroundItem(itemId = "lobster", name = "Raw Lobster", qty = 1, tileX = 13, tileY = 15, valueCoins = 180L, isBeam = false, isValuable = false))
          add(com.example.data.model.WorldGroundItem(itemId = "coins", name = "Coins (800 GP)", qty = 800, tileX = 8, tileY = 12, valueCoins = 800L, isBeam = false, isValuable = false))
        }
        WorldTheme.DRAYNOR_VILLAGE -> {
          add(com.example.data.model.WorldGroundItem(itemId = "willow_logs", name = "Willow Logs", qty = 1, tileX = 14, tileY = 11, valueCoins = 50L, isBeam = false, isValuable = false))
          add(com.example.data.model.WorldGroundItem(itemId = "coins", name = "Coins (600 GP)", qty = 600, tileX = 10, tileY = 14, valueCoins = 600L, isBeam = false, isValuable = false))
        }
        WorldTheme.KARAMJA -> {
          add(com.example.data.model.WorldGroundItem(itemId = "banana", name = "Banana", qty = 3, tileX = 5, tileY = 12, valueCoins = 60L, isBeam = false, isValuable = false))
          add(com.example.data.model.WorldGroundItem(itemId = "coins", name = "Coins (1500 GP)", qty = 1500, tileX = 9, tileY = 10, valueCoins = 1500L, isBeam = false, isValuable = false))
        }
        WorldTheme.ARDOUGNE -> {
          add(com.example.data.model.WorldGroundItem(itemId = "silk", name = "Silk Bolt", qty = 1, tileX = 12, tileY = 11, valueCoins = 120L, isBeam = false, isValuable = false))
          add(com.example.data.model.WorldGroundItem(itemId = "cake", name = "Slice of Cake", qty = 1, tileX = 14, tileY = 12, valueCoins = 80L, isBeam = false, isValuable = false))
        }
        WorldTheme.GRIMJAW_LAIR -> {
          add(com.example.data.model.WorldGroundItem(itemId = "big_bones", name = "Big Bones", qty = 1, tileX = 12, tileY = 10, valueCoins = 1500L, isBeam = false, isValuable = false))
        }
      }
    }
  }

  val coroutineScope = rememberCoroutineScope()
  var activeEmote by remember { mutableStateOf<String?>(null) }
  val markedTilesState = remember {
    mutableStateListOf<MarkedWorldTile>(
      MarkedWorldTile(9, 13, Color(0xFF00E5FF), "Bank Safe"),
      MarkedWorldTile(10, 6, Color(0xFFFF1744), "PKer Spawn")
    )
  }
  var activeClueRewards by remember { mutableStateOf<List<ClueRewardItem>?>(null) }
  var activeClueRiddle by remember { mutableStateOf<String?>(null) }
  var activeClueTargetNpcType by remember { mutableStateOf<String?>(null) }
  var isClueScrollOpen by remember { mutableStateOf(false) }

  var activeDialogueTree by remember { mutableStateOf<DialogueTree?>(null) }
  var activeDialogueNodeId by remember { mutableStateOf<String?>(null) }
  var activeCompletedQuest by remember { mutableStateOf<QuestDefinition?>(null) }
  val questProgressMap = remember {
    mutableStateMapOf<String, PlayerQuestProgress>().apply {
      put("cooks_larder", PlayerQuestProgress("cooks_larder", QuestState.NOT_STARTED, 0))
      put("goblin_trouble", PlayerQuestProgress("goblin_trouble", QuestState.NOT_STARTED, 0, 0))
      put("blacksmiths_order", PlayerQuestProgress("blacksmiths_order", QuestState.NOT_STARTED, 0))
    }
  }

  val allTownShops = remember { ShopCatalog.createDefaultShops() }

  val chatLogs = remember {
    mutableStateListOf(
      WorldChatLog("Welcome to ${GameConstants.GAME_NAME} in the realm of ${GameConstants.WORLD_NAME}.", 0xFFFFD700),
      WorldChatLog("Your adventure begins now. Follow the guide to master your skills!", 0xFF00E5FF),
      WorldChatLog("Tap to walk • Long press on NPCs, objects, or items for context menu.", 0xFF81C784)
    )
  }

  fun addLog(msg: String, color: Long = 0xFFFFFFFF) {
    chatLogs.add(WorldChatLog(msg, color))
  }

  var levelUpDialogData by remember { mutableStateOf<Pair<String, Int>?>(null) }

  LaunchedEffect(levelUpEvent) {
    if (levelUpEvent != null) {
      val (skill, level) = levelUpEvent
      levelUpDialogData = levelUpEvent
      addLog("Congratulations, you just advanced a $skill level. You are now level $level.", 0xFFFFEE33)
      try {
        val toneGen = android.media.ToneGenerator(android.media.AudioManager.STREAM_NOTIFICATION, 80)
        toneGen.startTone(android.media.ToneGenerator.TONE_PROP_ACK, 300)
      } catch (_: Exception) {}
      externalHitsplats.add(
        WorldHitsplat(
          damage = level,
          isHeal = true,
          tileX = playerCurrentTileX.toFloat(),
          tileY = playerCurrentTileY.toFloat()
        )
      )
      onClearLevelUp()
    }
  }

  if (levelUpDialogData != null) {
    val (skill, level) = levelUpDialogData!!
    val def = SkillsConfig.SKILLS.find { it.name.equals(skill, ignoreCase = true) }
    val icon = def?.iconEmoji ?: "⭐"
    AlertDialog(
      onDismissRequest = { levelUpDialogData = null },
      title = {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          Text("🎆", fontSize = 20.sp)
          Text("Level Up!", color = GameGold, fontFamily = GameFontFamily, fontWeight = FontWeight.Bold)
          Text("✨", fontSize = 20.sp)
        }
      },
      text = {
        Column(
          horizontalAlignment = Alignment.CenterHorizontally,
          verticalArrangement = Arrangement.spacedBy(8.dp),
          modifier = Modifier.fillMaxWidth()
        ) {
          Text("✨ 🎆 🎉 💥 🎆 ✨", fontSize = 22.sp)
          Text(
            text = "$icon $skill",
            color = GameYellow,
            fontSize = 16.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          Text(
            text = "Congratulations, you just advanced a $skill level. You are now level $level.",
            color = GameTextParchment,
            fontFamily = GameFontFamily,
            fontSize = 13.sp,
            textAlign = TextAlign.Center
          )
        }
      },
      confirmButton = {
        Button(
          onClick = { levelUpDialogData = null },
          colors = androidx.compose.material3.ButtonDefaults.buttonColors(containerColor = GameGold)
        ) {
          Text("Click here to continue", color = Color.Black, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
        }
      },
      containerColor = Color(0xFF251E17),
      textContentColor = GameTextParchment
    )
  }

  // Back Button Interceptor
  androidx.activity.compose.BackHandler {
    when {
      isCustomizationDialogOpen -> isCustomizationDialogOpen = false
      isBankOpen -> isBankOpen = false
      isGrandExchangeOpen -> isGrandExchangeOpen = false
      isWorldSwitcherOpen -> isWorldSwitcherOpen = false
      isFurnaceOpen -> isFurnaceOpen = false
      isAnvilOpen -> isAnvilOpen = false
      isLeatherCraftingOpen -> isLeatherCraftingOpen = false
      isSpinningWheelOpen -> isSpinningWheelOpen = false
      isChaosAltarOpen -> isChaosAltarOpen = false
      isSettingsModalOpen -> isSettingsModalOpen = false
      isWorldMapOpen -> isWorldMapOpen = false
      isShopOpen -> isShopOpen = false
      isSlayerShopOpen -> isSlayerShopOpen = false
      isClueScrollOpen -> isClueScrollOpen = false
      activeNpcDialog != null -> activeNpcDialog = null
      fletchingLogId != null -> fletchingLogId = null
      showExitConfirmation -> showExitConfirmation = false
      else -> showExitConfirmation = true
    }
  }

  // System Exit App Confirmation Dialog
  if (showExitConfirmation) {
    AlertDialog(
      onDismissRequest = { showExitConfirmation = false },
      title = {
        Text("Exit Game", color = GameGold, fontFamily = GameFontFamily, fontWeight = FontWeight.Bold)
      },
      text = {
        Text("Are you sure you want to close Eldorath Legends and exit to the home screen?", color = GameTextParchment, fontFamily = GameFontFamily, fontSize = 13.sp)
      },
      confirmButton = {
        Button(
          onClick = { activity?.finish() },
          colors = androidx.compose.material3.ButtonDefaults.buttonColors(containerColor = GameRed)
        ) {
          Text("Exit", color = Color.White, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
        }
      },
      dismissButton = {
        Button(
          onClick = { showExitConfirmation = false },
          colors = androidx.compose.material3.ButtonDefaults.buttonColors(containerColor = GameGold)
        ) {
          Text("Cancel", color = Color.Black, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
        }
      },
      containerColor = Color(0xFF251E17),
      textContentColor = GameTextParchment
    )
  }
  // Active Entities positioned authentically across the 19x19 world grid
  val dynamicEntities = remember { mutableStateListOf<WorldEntity>() }
  var lastGuideSpeech by remember { mutableStateOf<String?>(null) }

  // MMO Shared World Multiplayer State
  val allRemotePlayers by com.example.multiplayer.MultiplayerWorldEngine.remotePlayers.collectAsState()
  var inspectingPlayer by remember { mutableStateOf<com.example.multiplayer.RemotePlayer?>(null) }
  var tradingPlayer by remember { mutableStateOf<com.example.multiplayer.RemotePlayer?>(null) }

  val activePlayerName = remember(sharedPrefs) { sharedPrefs.getString("setting_player_name", "Adventurer") ?: "Adventurer" }
  val currentMmoZoneId = if (!isTutorialCompleted && selectedTheme == WorldTheme.STARTER_ISLE) "starter_isle" else "mainland"
  val activeZoneRemotePlayers = remember(allRemotePlayers, currentMmoZoneId) {
    allRemotePlayers.filter { it.zoneId == currentMmoZoneId }
  }

  LaunchedEffect(playerCurrentTileX, playerCurrentTileY, currentMmoZoneId, activePlayerName) {
    com.example.multiplayer.MultiplayerWorldEngine.updateLocalPlayerPosition(
      playerCurrentTileX.toFloat(),
      playerCurrentTileY.toFloat(),
      currentMmoZoneId,
      activePlayerName
    )
  }

  LaunchedEffect(activePlayerName) {
    com.example.multiplayer.MultiplayerWorldEngine.chatBroadcastEvents.collect { chatEvent ->
      if (chatEvent.sender != activePlayerName) {
        addLog("[${chatEvent.channel.displayName}] ${if (chatEvent.sender.isNotEmpty()) chatEvent.sender + ": " else ""}${chatEvent.message}", chatEvent.colorHex)
      }
    }
  }

  val handlePerformTutorialStep: (Int) -> Unit = { stepIndex ->
    val nextStep = (stepIndex + 1).coerceAtMost(TutorialConfig.STEPS.size - 1)
    val def = TutorialConfig.getStep(nextStep)
    def.requiredTools.forEach { (toolId, qty) ->
      if (inventory.none { it.itemId == toolId } && equippedItems.none { it.itemId == toolId }) {
        onRewardItem(toolId, qty)
        addLog("🎒 You received a ${GameCatalog.getItem(toolId).name} from the Guide.", 0xFF81C784)
      }
    }
    onUpdateTutorialStep(nextStep, false)
    addLog("✨ Step completed: ${TutorialConfig.getStep(stepIndex).title}!", 0xFFFFEE33)
    addLog("👉 Next objective: ${def.instruction}", 0xFF00E5FF)
    com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.LEVEL_UP)

    // Unlock combat training gate when reaching Step 5 (Melee Combat)
    if (nextStep >= 5) {
      val gateIdx = dynamicEntities.indexOfFirst { it.id == "training_gate" }
      if (gateIdx != -1) {
        dynamicEntities[gateIdx] = dynamicEntities[gateIdx].copy(name = "Training Gate (Open)", type = "gate_open")
      }
    }

    // Move Guide to next station point-to-point
    val gIdx = dynamicEntities.indexOfFirst { it.id == "lumbridge_guide" }
    if (gIdx != -1) {
      val nextTile = TutorialConfig.getGuideTile(nextStep)
      dynamicEntities[gIdx] = dynamicEntities[gIdx].copy(tileX = nextTile.first, tileY = nextTile.second)
    }
  }

  // Zone music synchronization
  LaunchedEffect(selectedTheme) {
    val zoneKey = when (selectedTheme) {
      WorldTheme.STARTER_ISLE -> "starter_isle"
      WorldTheme.LUMBRIDGE -> "aethelgard"
      WorldTheme.EDGEVILLE_WILDERNESS -> "outlands"
      WorldTheme.DOOM_LAIR, WorldTheme.GRIMJAW_LAIR -> "boss"
      else -> "town"
    }
    com.example.util.SoundManager.onZoneChanged(zoneKey)
  }

  // Automatic tool check & re-grant on Starter Isle if player drops or loses tools
  LaunchedEffect(currentTutorialStep, selectedTheme, inventory.size) {
    if (!isTutorialCompleted && selectedTheme == WorldTheme.STARTER_ISLE) {
      val def = TutorialConfig.getStep(currentTutorialStep)
      def.requiredTools.forEach { (toolId, qty) ->
        if (inventory.none { it.itemId == toolId } && equippedItems.none { it.itemId == toolId }) {
          onRewardItem(toolId, qty)
          addLog("🎒 The Guide noticed you were missing your ${GameCatalog.getItem(toolId).name} and handed you a replacement.", 0xFF81C784)
        }
      }
    }
  }

  val handleCompleteTutorial: () -> Unit = {
    TutorialConfig.STARTER_KIT.forEach { (itemId, qty) ->
      if (inventory.none { it.itemId == itemId } && equippedItems.none { it.itemId == itemId }) {
        onRewardItem(itemId, qty)
      }
    }
    onUpdateTutorialStep(8, true)
    selectedTheme = WorldTheme.LUMBRIDGE
    playerCurrentTileX = 9
    playerCurrentTileY = 10
    com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.QUEST_COMPLETE)
    onBroadcast("🎉 [GRADUATE] ${player?.playerName ?: "Adventurer"} graduated from Starter Isle and arrived in Aethelgard Keep!")
    addLog("🎉 Congratulations! You have completed all Starter Isle training trials and arrived in the historic mainland castle of Aethelgard Keep!", 0xFFFFD700)
  }

  val handleSkipTutorial: () -> Unit = {
    TutorialConfig.STARTER_KIT.forEach { (itemId, qty) ->
      if (inventory.none { it.itemId == itemId } && equippedItems.none { it.itemId == itemId }) {
        onRewardItem(itemId, qty)
      }
    }
    onUpdateTutorialStep(8, true)
    selectedTheme = WorldTheme.LUMBRIDGE
    playerCurrentTileX = 9
    playerCurrentTileY = 10
    onBroadcast("⚡ [MAINLAND] ${player?.playerName ?: "Adventurer"} skipped Starter Isle and arrived in Aethelgard Keep with a starter kit!")
    addLog("⚡ Tutorial skipped! Arrived in Aethelgard Keep with a Starter Kit (Axe, Pickaxe, Net, Tinderbox, Hammer, Dagger, 25 GP).", 0xFF00E5FF)
  }

  LaunchedEffect(selectedTheme, frozenEntityId) {
    dynamicEntities.clear()
    when (selectedTheme) {
      WorldTheme.EDGEVILLE_WILDERNESS -> {
        dynamicEntities.addAll(
          listOf(
            // --- Inside Ravenspire Outpost Bank (South, Y: 14..18) ---
            WorldEntity("bank_booth_1", "Bank Booth", tileX = 8, tileY = 16, type = "bank_booth"),
            WorldEntity("bank_booth_2", "Bank Booth", tileX = 10, tileY = 16, type = "bank_booth"),
            WorldEntity("banker", "Banker", tileX = 9, tileY = 17, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0),

            // --- Ravenspire Town NPCs & Surroundings (South of Ditch, Y: 11..18) ---
            WorldEntity("duradel", "Duradel (Slayer Master)", tileX = 7, tileY = 14, type = "npc_duradel", emoji = "💀", combatLevel = 0),
            WorldEntity("wise_old_man", "Wise Old Man", tileX = 11, tileY = 14, type = "npc_wise_old_man", emoji = "🧙", combatLevel = 0),
            WorldEntity("furnace", "Furnace", tileX = 3, tileY = 15, type = "furnace"),
            WorldEntity("anvil", "Anvil", tileX = 4, tileY = 16, type = "anvil"),
            WorldEntity("fence_1", "Fence", tileX = 13, tileY = 13, type = "wooden_fence"),
            WorldEntity("fence_2", "Fence", tileX = 13, tileY = 15, type = "wooden_fence"),
            WorldEntity("yew_tree_1", "Yew Tree", tileX = 14, tileY = 14, type = "yew_tree"),
            WorldEntity("yew_tree_2", "Yew Tree", tileX = 15, tileY = 16, type = "yew_tree"),
            WorldEntity("fishing_spot", "Fishing Spot", tileX = 16, tileY = 11, type = "fishing_spot"),

            // --- Deep Wilderness (North of Ditch, Y: 0..9) ---
            WorldEntity("altar", "Chaos Altar", tileX = 5, tileY = 4, type = "altar"),
            WorldEntity("dead_tree_1", "Dead Tree", tileX = 3, tileY = 7, type = "dead_tree"),
            WorldEntity("dead_tree_2", "Dead Tree", tileX = 12, tileY = 8, type = "dead_tree"),
            WorldEntity("manite_rock", "Manite Rock", tileX = 14, tileY = 3, type = "manite_rock"),
            WorldEntity("coal_rock", "Coal Rock", tileX = 15, tileY = 5, type = "coal_rock"),
            WorldEntity("teleport_obelisk", "Wilderness Obelisk", tileX = 9, tileY = 2, type = "teleport_obelisk"),
            WorldEntity("bones_loot", "Bones", tileX = 7, tileY = 7, type = "bones"),
            WorldEntity(
              id = "pker_bot",
              name = "Vanguard Pure",
              tileX = 10,
              tileY = 6,
              type = "boss",
              emoji = "💀",
              combatLevel = 118,
              currentHp = 99,
              maxHp = 99,
              isFrozen = (frozenEntityId == "pker_bot")
            )
          )
        )
      }
      WorldTheme.GRAND_EXCHANGE -> {
        dynamicEntities.addAll(
          listOf(
            // --- Central Exchange Trading Counter ---
            WorldEntity("ge_clerk", "Exchange Clerk", tileX = 9, tileY = 8, type = "bank_booth"),
            WorldEntity("bank_booth_1", "Bank Booth", tileX = 8, tileY = 9, type = "bank_booth"),
            WorldEntity("bank_booth_2", "Bank Booth", tileX = 10, tileY = 9, type = "bank_booth"),
            WorldEntity("bank_chest", "Bank Chest", tileX = 9, tileY = 10, type = "bank_chest"),

            // --- Northwest Garden ---
            WorldEntity("spirit_tree", "Spirit Tree", tileX = 4, tileY = 4, type = "spirit_tree"),

            // --- Northeast Plaza ---
            WorldEntity("water_fountain", "Grand Fountain", tileX = 14, tileY = 4, type = "water_fountain"),
            WorldEntity("flowerbed_1", "Flowerbed", tileX = 13, tileY = 5, type = "flowerbed"),
            WorldEntity("flowerbed_2", "Flowerbed", tileX = 15, tileY = 5, type = "flowerbed"),

            // --- South-East Park ---
            WorldEntity("town_crier", "Town Crier", tileX = 11, tileY = 12, type = "npc_town_crier", emoji = "📢", combatLevel = 0),
            WorldEntity("yew_tree", "Grand Oak", tileX = 14, tileY = 14, type = "yew_tree"),
            WorldEntity("loot", "Coins (150K)", tileX = 8, tileY = 12, type = "loot_coins")
          )
        )
      }
      WorldTheme.DOOM_LAIR -> {
        dynamicEntities.addAll(
          listOf(
            // --- Central Volcanic Platform ---
            WorldEntity(
              id = "doom",
              name = "Doom",
              tileX = 8,
              tileY = 3,
              size = 3,
              type = "boss",
              emoji = "👹",
              combatLevel = 850,
              currentHp = 2000,
              maxHp = 2000,
              isFrozen = (frozenEntityId == "doom")
            ),
            WorldEntity(
              id = "tzhaar_guard",
              name = "TzHaar-Ket",
              tileX = 5,
              tileY = 5,
              type = "boss",
              emoji = "🛡️",
              combatLevel = 149,
              currentHp = 140,
              maxHp = 140
            ),
            WorldEntity("rock", "Obsidian Vein", tileX = 3, tileY = 13, type = "runite_rock"),
            WorldEntity("altar", "Infernal Altar", tileX = 15, tileY = 13, type = "altar"),
            WorldEntity("teleport_obelisk", "Lair Obelisk", tileX = 9, tileY = 16, type = "teleport_obelisk")
          )
        )
      }
      WorldTheme.STARTER_ISLE -> {
        val guideTile = TutorialConfig.getGuideTile(currentTutorialStep)
        dynamicEntities.addAll(
          listOf(
            WorldEntity("lumbridge_guide", "Starter Isle Guide", tileX = guideTile.first, tileY = guideTile.second, type = "npc_guide", emoji = "🧙", combatLevel = 0),
            WorldEntity("fishing_tutor", "Fishing & Cooking Tutor", tileX = 14, tileY = 14, type = "npc_fishing_tutor", emoji = "🎣", combatLevel = 0),
            WorldEntity("combat_tutor", "Combat Instructor", tileX = 6, tileY = 8, type = "npc_combat_tutor", emoji = "⚔️", combatLevel = 0),
            WorldEntity("mining_tutor", "Mining & Smithing Tutor", tileX = 5, tileY = 12, type = "npc_mining_tutor", emoji = "⛏️", combatLevel = 0),
            WorldEntity("bank_booth_lumbridge", "Bank Booth", tileX = 10, tileY = 7, type = "bank_booth"),
            WorldEntity("banker_lumbridge", "Island Banker", tileX = 10, tileY = 6, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0),
            WorldEntity("holy_altar", "Altar", tileX = 13, tileY = 5, type = "holy_altar", emoji = "✨"),
            WorldEntity("brother_cedric", "Brother Cedric (Prayer Monk)", tileX = 12, tileY = 5, type = "npc_monk", emoji = "🙏", combatLevel = 0),
            WorldEntity("cooking_range", "Cooking Range", tileX = 12, tileY = 10, type = "cooking_range", emoji = "🍳"),
            WorldEntity("furnace", "Furnace", tileX = 6, tileY = 11, type = "furnace", emoji = "🔥"),
            WorldEntity("anvil", "Anvil", tileX = 5, tileY = 11, type = "anvil", emoji = "⚒️"),
            // Giant Rat in training enclosure (Step 5)
            WorldEntity("giant_rat_1", "Giant Rat", tileX = 4, tileY = 8, type = "npc_combat", npcId = "giant_rat", emoji = "🐀", combatLevel = 3, currentHp = 5, maxHp = 5, attackSpeed = 4, maxHit = 1, attackLevel = 3, strengthLevel = 3, defenceLevel = 3, aggressive = true, aggroRange = 3, wanderRange = 2, respawnTicks = 15, spawnTileX = 4, spawnTileY = 8, examineText = "A large training rodent."),
            // Training Dummy
            WorldEntity("training_dummy_1", "Combat Training Dummy", tileX = 4, tileY = 7, type = "training_dummy", emoji = "🎯", combatLevel = 1, currentHp = 999, maxHp = 999, examineText = "A padded combat training dummy for testing weapon attack styles."),
            // Fencing gate blocking combat pit until Step 5
            WorldEntity("training_gate", if (currentTutorialStep >= 5) "Training Gate (Open)" else "Training Gate (Locked)", tileX = 5, tileY = 9, type = if (currentTutorialStep >= 5) "gate_open" else "training_gate", emoji = "🚪"),
            // Normal Trees (Step 1)
            WorldEntity("normal_tree_1", "Tree", tileX = 13, tileY = 12, type = "tree"),
            WorldEntity("normal_tree_2", "Tree", tileX = 14, tileY = 11, type = "tree"),
            // Oak Tree
            WorldEntity("oak_tree_1", "Oak Tree", tileX = 15, tileY = 12, type = "oak_tree"),
            // Mining Rocks (Step 3)
            WorldEntity("copper_rock_1", "Copper Ore Rock", tileX = 4, tileY = 14, type = "copper_rock", emoji = "🪨"),
            WorldEntity("copper_rock_2", "Copper Ore Rock", tileX = 4, tileY = 15, type = "copper_rock", emoji = "🪨"),
            WorldEntity("tin_rock_1", "Tin Ore Rock", tileX = 5, tileY = 15, type = "tin_rock", emoji = "🪨"),
            WorldEntity("tin_rock_2", "Tin Ore Rock", tileX = 6, tileY = 15, type = "tin_rock", emoji = "🪨"),
            // Net Fishing Spots (Step 2)
            WorldEntity("net_spot_1", "Net Fishing Spot", tileX = 15, tileY = 15, type = "net_spot", emoji = "🐟"),
            WorldEntity("net_spot_2", "Net Fishing Spot", tileX = 16, tileY = 16, type = "net_spot", emoji = "🐟"),
            // Departure Dock Landmark (Step 8)
            WorldEntity("departure_dock", "Departure Dock & Ferry", tileX = 9, tileY = 17, type = "dock_landmark", emoji = "⛵")
          )
        )
      }
      WorldTheme.LUMBRIDGE -> {
        dynamicEntities.addAll(
          listOf(
            WorldEntity("aethelgard_guard_1", "Aethelgard Castle Guard", tileX = 9, tileY = 8, type = "npc_guard", emoji = "🛡️", combatLevel = 21, currentHp = 25, maxHp = 25),
            WorldEntity("aethelgard_guard_2", "Aethelgard Castle Guard", tileX = 7, tileY = 10, type = "npc_guard", emoji = "🛡️", combatLevel = 21, currentHp = 25, maxHp = 25),
            WorldEntity("kings_advisor", "King's High Advisor", tileX = 9, tileY = 5, type = "npc_advisor", emoji = "👑", combatLevel = 0),
            WorldEntity("aethelgard_banker", "Aethelgard Vault Banker", tileX = 11, tileY = 6, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0),
            WorldEntity("aethelgard_bank_booth", "Bank Booth", tileX = 11, tileY = 7, type = "bank_booth"),
            WorldEntity("aethelgard_altar", "Sanctuary Altar", tileX = 6, tileY = 5, type = "holy_altar", emoji = "✨"),
            WorldEntity("bob_merchant", "Bob (Axes & Supplies)", tileX = 12, tileY = 12, type = "npc_merchant", emoji = "🪓", combatLevel = 0),
            WorldEntity("courtyard_fountain", "Castle Courtyard Fountain", tileX = 9, tileY = 11, type = "water_fountain", emoji = "⛲"),
            WorldEntity("willow_tree_1", "Willow Tree", tileX = 4, tileY = 14, type = "willow_tree", emoji = "🌳"),
            WorldEntity("willow_tree_2", "Willow Tree", tileX = 5, tileY = 15, type = "willow_tree", emoji = "🌳"),
            WorldEntity("oak_tree_lumb", "Oak Tree", tileX = 13, tileY = 11, type = "oak_tree"),
            WorldEntity("goblin_1", "Forest Goblin", tileX = 14, tileY = 14, type = "npc_combat", npcId = "goblin", emoji = "👺", combatLevel = 2, currentHp = 5, maxHp = 5, attackSpeed = 4, maxHit = 1, attackLevel = 2, strengthLevel = 2, defenceLevel = 2, wanderRange = 2, respawnTicks = 15, spawnTileX = 14, spawnTileY = 14),
            WorldEntity("goblin_2", "Forest Goblin", tileX = 15, tileY = 15, type = "npc_combat", npcId = "goblin", emoji = "👺", combatLevel = 2, currentHp = 5, maxHp = 5, attackSpeed = 4, maxHit = 1, attackLevel = 2, strengthLevel = 2, defenceLevel = 2, wanderRange = 2, respawnTicks = 15, spawnTileX = 15, spawnTileY = 15),
            WorldEntity("giant_spider_1", "Giant Spider", tileX = 3, tileY = 15, type = "npc_combat", npcId = "giant_spider", emoji = "🕷️", combatLevel = 2, currentHp = 5, maxHp = 5, wanderRange = 2, respawnTicks = 15, spawnTileX = 3, spawnTileY = 15)
          )
        )
      }
      WorldTheme.VARROCK -> {
        dynamicEntities.addAll(
          listOf(
            WorldEntity("varr_banker", "Valtoria Banker", tileX = 6, tileY = 11, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0),
            WorldEntity("varr_booth_1", "Bank Booth", tileX = 6, tileY = 12, type = "bank_booth"),
            WorldEntity("varr_booth_2", "Bank Booth", tileX = 7, tileY = 12, type = "bank_booth"),
            WorldEntity("aubury", "Aubury (Rune Seller)", tileX = 11, tileY = 11, type = "npc_shop_aubury", emoji = "🧙", combatLevel = 0),
            WorldEntity(
              id = "varrock_guard",
              name = "Valtoria Guard",
              tileX = 7,
              tileY = 9,
              type = "boss",
              emoji = "💂",
              combatLevel = 21,
              currentHp = 35,
              maxHp = 35
            ),
            WorldEntity("varr_furnace", "Furnace", tileX = 4, tileY = 14, type = "furnace"),
            WorldEntity("anvil", "Valtoria Smithy Anvil", tileX = 5, tileY = 14, type = "anvil"),
            WorldEntity("varr_tea_stall", "Tea Stall", tileX = 13, tileY = 11, type = "seed_stall", emoji = "🫖"),
            WorldEntity("iron_rock", "Iron Ore Rock", tileX = 15, tileY = 15, type = "iron_rock", emoji = "🪨"),
            WorldEntity("silver_rock", "Silver Ore Rock", tileX = 16, tileY = 15, type = "silver_rock", emoji = "⚪"),
            WorldEntity("clay_rock", "Clay Ore Rock", tileX = 14, tileY = 16, type = "clay_rock", emoji = "🧱"),
            WorldEntity("spirit_tree", "Valtoria Spirit Tree", tileX = 3, tileY = 4, type = "spirit_tree"),
            WorldEntity("yew_tree_varrock", "Valtoria Yew Tree", tileX = 3, tileY = 6, type = "yew_tree", emoji = "🌳")
          )
        )
      }
      WorldTheme.FALADOR -> {
        dynamicEntities.addAll(
          listOf(
            WorldEntity("fal_banker", "Sunwatch Banker", tileX = 12, tileY = 9, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0),
            WorldEntity("fal_booth_1", "Bank Booth", tileX = 11, tileY = 10, type = "bank_booth"),
            WorldEntity("fal_booth_2", "Bank Booth", tileX = 13, tileY = 10, type = "bank_booth"),
            WorldEntity("sir_tiffy", "Sir Tiffy Cashien", tileX = 9, tileY = 11, type = "npc_sir_tiffy", emoji = "👴", combatLevel = 0),
            WorldEntity(
              id = "wyvern_boss",
              name = "Skeletal Wyvern",
              tileX = 8,
              tileY = 4,
              type = "boss",
              emoji = "🐲",
              combatLevel = 140,
              currentHp = 250,
              maxHp = 250
            ),
            WorldEntity("coal_rock", "Coal Rock", tileX = 3, tileY = 14, type = "coal_rock", emoji = "🪨"),
            WorldEntity("mithril_rock", "Mithril Rock", tileX = 4, tileY = 15, type = "mithril_rock", emoji = "🔷"),
            WorldEntity("adamant_rock", "Adamantite Rock", tileX = 5, tileY = 15, type = "adamantite_rock", emoji = "🟩"),
            WorldEntity("gem_rock_fal", "Gem Rock", tileX = 2, tileY = 15, type = "gem_rock", emoji = "💎"),
            WorldEntity("yew_tree", "Sunwatch Park Yew", tileX = 13, tileY = 13, type = "yew_tree")
          )
        )
      }
      WorldTheme.AL_KHARID -> {
        dynamicEntities.addAll(
          listOf(
            WorldEntity("alkh_banker", "Qasir Banker", tileX = 8, tileY = 9, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0),
            WorldEntity("alkh_booth_1", "Bank Booth", tileX = 7, tileY = 10, type = "bank_booth"),
            WorldEntity("alkh_booth_2", "Bank Booth", tileX = 9, tileY = 10, type = "bank_booth"),
            WorldEntity("shantay", "Shantay (Desert Store)", tileX = 8, tileY = 13, type = "npc_shop_shantay", emoji = "👳", combatLevel = 0),
            WorldEntity("alkh_tanner", "Desert Tanner", tileX = 5, tileY = 12, type = "npc_tanner", emoji = "📜", combatLevel = 0),
            WorldEntity("alkh_furnace", "Desert Furnace", tileX = 6, tileY = 7, type = "furnace", emoji = "🔥"),
            WorldEntity(
              id = "al_kharid_warrior",
              name = "Qasir Warrior",
              tileX = 7,
              tileY = 8,
              type = "boss",
              emoji = "⚔️",
              combatLevel = 9,
              currentHp = 22,
              maxHp = 22
            ),
            WorldEntity(
              id = "kalphite_queen",
              name = "Kalphite Queen",
              tileX = 9,
              tileY = 4,
              type = "boss",
              emoji = "🦂",
              combatLevel = 333,
              currentHp = 500,
              maxHp = 500
            ),
            WorldEntity("gold_rock", "Gold Ore Rock", tileX = 15, tileY = 14, type = "gold_rock", emoji = "🪙"),
            WorldEntity("iron_rock_alkh", "Iron Rock", tileX = 14, tileY = 15, type = "iron_rock", emoji = "🪨"),
            WorldEntity("silver_rock_alkh", "Silver Rock", tileX = 16, tileY = 14, type = "silver_rock", emoji = "⚪"),
            WorldEntity("fire_altar", "Qasir Fire Altar", tileX = 3, tileY = 3, type = "altar")
          )
        )
      }
      WorldTheme.CATHERBY -> {
        dynamicEntities.addAll(
          listOf(
            WorldEntity("cath_banker", "Mistport Banker", tileX = 9, tileY = 9, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0),
            WorldEntity("cath_booth_1", "Bank Booth", tileX = 8, tileY = 10, type = "bank_booth"),
            WorldEntity("cath_booth_2", "Bank Booth", tileX = 10, tileY = 10, type = "bank_booth"),
            WorldEntity("cath_range", "Seaside Cooking Range", tileX = 6, tileY = 11, type = "cooking_range", emoji = "🍳"),
            WorldEntity("cath_lobster", "Lobster Cage Spot", tileX = 13, tileY = 16, type = "lobster_spot", emoji = "🦞"),
            WorldEntity("cath_harpoon", "Harpoon Fishing Spot", tileX = 14, tileY = 16, type = "harpoon_spot", emoji = "🦈"),
            WorldEntity("cath_maple_1", "Maple Tree", tileX = 4, tileY = 6, type = "maple_tree", emoji = "🍁"),
            WorldEntity("cath_maple_2", "Maple Tree", tileX = 6, tileY = 5, type = "maple_tree", emoji = "🍁"),
            WorldEntity("cath_flax", "Flax Field", tileX = 14, tileY = 6, type = "flax_plant", emoji = "🌾"),
            WorldEntity("cath_wheel", "Spinning Wheel", tileX = 15, tileY = 7, type = "spinning_wheel", emoji = "🧶")
          )
        )
      }
      WorldTheme.DRAYNOR_VILLAGE -> {
        dynamicEntities.addAll(
          listOf(
            WorldEntity("dray_banker", "Blackmoss Banker", tileX = 8, tileY = 9, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0),
            WorldEntity("dray_booth_1", "Bank Booth", tileX = 7, tileY = 10, type = "bank_booth"),
            WorldEntity("dray_booth_2", "Bank Booth", tileX = 9, tileY = 10, type = "bank_booth"),
            WorldEntity("dray_wom", "Wise Old Man", tileX = 6, tileY = 11, type = "npc_wise_old_man", emoji = "🧙", combatLevel = 0),
            WorldEntity("dray_master_farmer", "Master Farmer", tileX = 9, tileY = 14, type = "npc_master_farmer", emoji = "👨‍🌾", combatLevel = 15),
            WorldEntity("dray_seed_stall", "Seed Stall", tileX = 11, tileY = 14, type = "seed_stall", emoji = "🌱"),
            WorldEntity("dray_willow_1", "Willow Tree", tileX = 12, tileY = 8, type = "willow_tree", emoji = "🌳"),
            WorldEntity("dray_willow_2", "Willow Tree", tileX = 16, tileY = 9, type = "willow_tree", emoji = "🌳"),
            WorldEntity("dray_willow_3", "Willow Tree", tileX = 14, tileY = 14, type = "willow_tree", emoji = "🌳"),
            WorldEntity("dray_clay", "Clay Rock", tileX = 4, tileY = 14, type = "clay_rock", emoji = "🧱"),
            WorldEntity(
              id = "dray_wizard",
              name = "Dark Wizard",
              tileX = 16,
              tileY = 15,
              type = "boss",
              emoji = "🧙",
              combatLevel = 20,
              currentHp = 24,
              maxHp = 24
            )
          )
        )
      }
      WorldTheme.KARAMJA -> {
        dynamicEntities.addAll(
          listOf(
            WorldEntity("kar_customs", "Customs Officer", tileX = 9, tileY = 13, type = "npc_customs_officer", emoji = "👮", combatLevel = 0),
            WorldEntity("kar_bank_chest", "Jungle Bank Chest", tileX = 9, tileY = 10, type = "bank_chest", emoji = "🏦"),
            WorldEntity("kar_banana_1", "Banana Tree", tileX = 4, tileY = 11, type = "banana_tree", emoji = "🍌"),
            WorldEntity("kar_banana_2", "Banana Tree", tileX = 5, tileY = 12, type = "banana_tree", emoji = "🍌"),
            WorldEntity("kar_harpoon", "Harpoon Fishing Spot", tileX = 8, tileY = 16, type = "harpoon_spot", emoji = "🦈"),
            WorldEntity("kar_karambwan", "Karambwan Spot", tileX = 10, tileY = 16, type = "karambwan_spot", emoji = "🐙"),
            WorldEntity("kar_gold", "Gold Rock", tileX = 3, tileY = 4, type = "gold_rock", emoji = "🪙"),
            WorldEntity("kar_gem", "Gem Rock", tileX = 5, tileY = 4, type = "gem_rock", emoji = "💎"),
            WorldEntity(
              id = "kar_spider",
              name = "Jungle Spider",
              tileX = 14,
              tileY = 8,
              type = "boss",
              emoji = "🕷️",
              combatLevel = 44,
              currentHp = 60,
              maxHp = 60
            )
          )
        )
      }
      WorldTheme.ARDOUGNE -> {
        dynamicEntities.addAll(
          listOf(
            WorldEntity("ard_banker", "Silverglade Banker", tileX = 13, tileY = 5, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0),
            WorldEntity("ard_booth_1", "Bank Booth", tileX = 12, tileY = 6, type = "bank_booth"),
            WorldEntity("ard_booth_2", "Bank Booth", tileX = 14, tileY = 6, type = "bank_booth"),
            WorldEntity("ard_baker_stall", "Baker's Stall", tileX = 11, tileY = 10, type = "baker_stall", emoji = "🥖"),
            WorldEntity("ard_silk_stall", "Silk Stall", tileX = 13, tileY = 10, type = "silk_stall", emoji = "🧣"),
            WorldEntity("ard_silver_stall", "Silver Stall", tileX = 14, tileY = 11, type = "silver_stall", emoji = "🪙"),
            WorldEntity("ard_gem_stall", "Gem Stall", tileX = 12, tileY = 13, type = "gem_stall", emoji = "💎"),
            WorldEntity("ard_knight", "Knight of Silverglade", tileX = 12, tileY = 11, type = "npc_knight_ardougne", emoji = "⚔️", combatLevel = 46),
            WorldEntity("ard_altar", "Monastery Altar", tileX = 4, tileY = 6, type = "church_altar", emoji = "✨"),
            WorldEntity("ard_magic_tree", "Magic Tree", tileX = 4, tileY = 14, type = "magic_tree", emoji = "✨")
          )
        )
      }
      WorldTheme.GRIMJAW_LAIR -> {
        dynamicEntities.addAll(
          listOf(
            WorldEntity(
              id = "boss_grimjaw_1",
              name = "Grimjaw, the Goblin Warlord",
              tileX = 12,
              tileY = 10,
              type = "boss",
              emoji = "👺",
              combatLevel = 45,
              currentHp = 150,
              maxHp = 150
            ),
            WorldEntity("grimjaw_exit_ladder", "Cave Exit", tileX = 12, tileY = 22, type = "cave_exit", emoji = "🪜")
          )
        )
      }
    }
  }

  // Combat & Skilling state
  var gameTick by remember { mutableIntStateOf(0) }
  var currentCombatTarget by remember { mutableStateOf<WorldEntity?>(null) }
  var activeSkillingTarget by remember { mutableStateOf<WorldEntity?>(null) }
  var gatherTicksCount by remember { mutableIntStateOf(0) }
  var isAutoRetaliate by remember { mutableStateOf(sharedPrefs.getBoolean("saved_auto_retaliate", true)) }

  // Use Item & Firemaking & Cooking & Eating & Regen state
  var activeUsedItemSlot by remember { mutableStateOf<Int?>(null) }
  var firemakingTicksCount by remember { mutableIntStateOf(0) }
  var cookingTicksCount by remember { mutableIntStateOf(0) }
  var activeCookingRawSlot by remember { mutableStateOf<Int?>(null) }
  var activeCookingRawId by remember { mutableStateOf<String?>(null) }
  var activeCookingTargetObj by remember { mutableStateOf<WorldEntity?>(null) }
  var eatingTicksDelay by remember { mutableIntStateOf(0) }
  var regenTicksCount by remember { mutableIntStateOf(0) }
  var activeFiremakingLogsId by remember { mutableStateOf<String?>(null) }
  var activeFiremakingLogsSlot by remember { mutableStateOf<Int?>(null) }
  val fireRemainingTicks = remember { mutableStateMapOf<String, Int>() }

  LaunchedEffect(activeSkillingTarget) {
    gatherTicksCount = 0
  }

  // Authentic 600ms Classic Engine Tick Loop
  LaunchedEffect(selectedTheme) {
    fun hasTool(toolType: String): String? {
      val equippedWeapon = equippedItems.find { it.slotName.equals("WEAPON", ignoreCase = true) }?.itemId
      if (equippedWeapon != null && equippedWeapon.contains(toolType)) {
        return equippedWeapon
      }
      return inventory.find { it.itemId.contains(toolType) }?.itemId
    }

    fun hasFishingTool(spotId: String): Boolean {
      val equippedWeapon = equippedItems.find { it.slotName.equals("WEAPON", ignoreCase = true) }?.itemId
      val hasInInvOrWorn: (String) -> Boolean = { toolId ->
        (equippedWeapon == toolId) || inventory.any { it.itemId == toolId }
      }

      if (spotId == "net_spot") {
        return hasInInvOrWorn("small_fishing_net")
      }
      if (spotId == "fly_fishing_spot") {
        return hasInInvOrWorn("fly_fishing_rod") && hasInInvOrWorn("feathers")
      }
      if (spotId == "lobster_spot") {
        return hasInInvOrWorn("lobster_pot") || hasInInvOrWorn("small_fishing_net")
      }
      if (spotId == "harpoon_spot") {
        return hasInInvOrWorn("harpoon") || hasInInvOrWorn("small_fishing_net")
      }
      if (spotId == "karambwan_spot") {
        return hasInInvOrWorn("karambwan_vessel") || hasInInvOrWorn("small_fishing_net")
      }
      return true
    }

    while (true) {
      kotlinx.coroutines.delay(600L)
      gameTick++

      // Fire countdowns and transitions
      val fireIdsToUpdate = fireRemainingTicks.keys.toList()
      fireIdsToUpdate.forEach { fireId ->
        val currentTicks = fireRemainingTicks[fireId] ?: 0
        val nextTicks = currentTicks - 1
        if (nextTicks <= 0) {
          val entityIdx = dynamicEntities.indexOfFirst { it.id == fireId }
          if (entityIdx != -1) {
            val ent = dynamicEntities[entityIdx]
            if (ent.type == "fire") {
              dynamicEntities[entityIdx] = ent.copy(
                type = "ashes",
                name = "Ashes",
                emoji = "💨"
              )
              fireRemainingTicks[fireId] = 30
            } else {
              dynamicEntities.removeAt(entityIdx)
              fireRemainingTicks.remove(fireId)
            }
          } else {
            fireRemainingTicks.remove(fireId)
          }
        } else {
          fireRemainingTicks[fireId] = nextTicks
        }
      }

      // Active Firemaking light loop
      activeFiremakingLogsId?.let { logsId ->
        val logsSlot = activeFiremakingLogsSlot
        if (logsSlot != null) {
          val currentItem = inventory.find { it.slotIndex == logsSlot && it.itemId == logsId }
          if (currentItem == null) {
            activeFiremakingLogsId = null
            activeFiremakingLogsSlot = null
          } else {
            firemakingTicksCount++
            if (firemakingTicksCount >= 4) {
              firemakingTicksCount = 0
              
              val currentLevel = skills.find { it.skillName == "Firemaking" }?.level ?: 1
              val logConfig = GameConfig.FIREMAKING_LOGS[logsId]
              if (logConfig != null) {
                val lerpFactor = if (currentLevel >= 99) 1.0f else (currentLevel - 1).toFloat() / 98.0f
                val successChance = (0.3f + (0.95f - 0.3f) * lerpFactor).coerceIn(0f, 1f)
                
                if (kotlin.random.Random.nextFloat() <= successChance) {
                  onConsumeItem(logsSlot)
                  
                  val fireId = "fire_${System.nanoTime()}"
                  val fireEntity = WorldEntity(
                    id = fireId,
                    name = "Fire",
                    tileX = playerCurrentTileX,
                    tileY = playerCurrentTileY,
                    type = "fire",
                    emoji = "🔥"
                  )
                  dynamicEntities.add(fireEntity)
                  fireRemainingTicks[fireId] = kotlin.random.Random.nextInt(100, 201)
                  
                  // Move Player 1 tile west (or nearest free tile)
                  val westX = playerCurrentTileX - 1
                  val westY = playerCurrentTileY
                  val isWestBlocked = dynamicEntities.any { it.tileX == westX && it.tileY == westY && it.type in listOf("boss", "tree", "yew_tree", "dead_tree", "cooking_range", "bank_chest", "runite_rock") }
                  if (!isWestBlocked && westX >= 0) {
                    playerCurrentTileX = westX
                  } else {
                    val offsets = listOf(Pair(0, 1), Pair(0, -1), Pair(1, 0), Pair(-1, 0))
                    for ((dx, dy) in offsets) {
                      val tx = playerCurrentTileX + dx
                      val ty = playerCurrentTileY + dy
                      val isBlocked = dynamicEntities.any { it.tileX == tx && it.tileY == ty && it.type in listOf("boss", "tree", "yew_tree", "dead_tree", "cooking_range", "bank_chest") }
                      if (!isBlocked && tx >= 0 && ty >= 0) {
                        playerCurrentTileX = tx
                        playerCurrentTileY = ty
                        break
                      }
                    }
                  }
                  
                  onAddXp("Firemaking", logConfig.xpAwarded.toLong())
                  addLog("The fire catches and the logs begin to burn.", 0xFF81C784)
                  com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.FIRE_CRACKLE)
                  if (!isTutorialCompleted && currentTutorialStep == 1) {
                    handlePerformTutorialStep(1)
                  }
                } else {
                  addLog("You fail to light the logs. You attempt to light the logs again...", 0xFFB0BEC5)
                }
              }
              activeFiremakingLogsId = null
              activeFiremakingLogsSlot = null
            }
          }
        } else {
          activeFiremakingLogsId = null
          activeFiremakingLogsSlot = null
        }
      }

      // Active Cooking loop
      activeCookingRawId?.let { rawId ->
        val targetObjInWorld = dynamicEntities.find { it.id == activeCookingTargetObj?.id }
        if (targetObjInWorld == null) {
          addLog("Your cooking source has gone out.", 0xFFFF1744)
          activeCookingRawId = null
          activeCookingRawSlot = null
          activeCookingTargetObj = null
        } else {
          val rawItem = inventory.find { it.itemId == rawId }
          if (rawItem == null) {
            addLog("You have run out of raw fish to cook.", 0xFFB0BEC5)
            activeCookingRawId = null
            activeCookingRawSlot = null
            activeCookingTargetObj = null
          } else {
            cookingTicksCount++
            if (cookingTicksCount >= 4) {
              cookingTicksCount = 0
              
              val fishConfig = GameConfig.COOKING_FISH[rawId]
              if (fishConfig != null) {
                val currentLevel = skills.find { it.skillName == "Cooking" }?.level ?: 1
                val levelDiff = currentLevel - fishConfig.requiredLevel
                val maxDiff = fishConfig.stopBurnLevel - fishConfig.requiredLevel
                var burnChance = if (currentLevel >= fishConfig.stopBurnLevel) {
                  0f
                } else {
                  val fraction = levelDiff.toFloat() / maxDiff.toFloat()
                  (fishConfig.burnLow * (1f - fraction)).coerceIn(0f, 1f)
                }
                
                if (targetObjInWorld.type == "cooking_range") {
                  burnChance *= 0.7f
                }
                
                onConsumeItem(rawItem.slotIndex)
                val isBurnt = kotlin.random.Random.nextFloat() < burnChance
                if (isBurnt) {
                  onRewardItem("burnt_fish", 1L)
                  addLog("You accidentally burn the ${fishConfig.displayName}.", 0xFFFF1744)
                } else {
                  onRewardItem(fishConfig.cookedItemId, 1L)
                  onAddXp("Cooking", fishConfig.xpAwarded.toLong())
                  addLog("You successfully cook the ${fishConfig.displayName}.", 0xFF81C784)
                  com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.COOK)
                  if (!isTutorialCompleted && currentTutorialStep == 2) {
                    handlePerformTutorialStep(2)
                  }
                }
              }
            }
          }
        }
      }

      // Eating delay countdown
      if (eatingTicksDelay > 0) {
        eatingTicksDelay--
      }

      // Slow natural HP regeneration: +1 HP every 100 ticks
      regenTicksCount++
      if (regenTicksCount >= 100) {
        regenTicksCount = 0
        if (playerHp < playerMaxHp) {
          playerHp = (playerHp + 1).coerceAtMost(playerMaxHp)
          onUpdateVitals(playerHp, playerPrayer, specEnergy)
        }
      }

      // Auto-save player state every 10 ticks
      if (gameTick % 10 == 0) {
        sharedPrefs.edit().apply {
          putString("saved_theme", selectedTheme.name)
          putInt("saved_x", playerCurrentTileX)
          putInt("saved_y", playerCurrentTileY)
          // Serialize inventory as simple string list: "slot,itemId,amount;..."
          val invString = inventory.joinToString(";") { "${it.slotIndex},${it.itemId},${it.amount}" }
          putString("saved_inventory", invString)
          // Serialize skills as simple string list: "skillName,level,currentXp;..."
          val skillsString = skills.joinToString(";") { "${it.skillName},${it.level},${it.currentXp}" }
          putString("saved_skills", skillsString)
          putString("saved_combat_style", activeCombatStyle)
          putBoolean("saved_auto_retaliate", isAutoRetaliate)
          apply()
        }
        addLog("💾 Auto-saved character position & state to localStorage.", 0xFF81C784)
      }

      // 1. Run energy regeneration when walking/stationary
      if (!isRunActive && runEnergy < 100 && gameTick % 3 == 0) {
        runEnergy = (runEnergy + 1).coerceAtMost(100)
      }

      // 2. Prayer point drain when prayers are active
      if (activePrayer != OverheadPrayer.NONE && gameTick % 5 == 0) {
        if (playerPrayer > 0) {
          playerPrayer = (playerPrayer - 1).coerceAtLeast(0)
          onUpdateVitals(playerHp, playerPrayer, specEnergy)
          if (playerPrayer == 0) {
            activePrayer = OverheadPrayer.NONE
            addLog("You have run out of prayer points; prayers dropped!", 0xFFFF1744)
          }
        }
      }

      // 3. Special attack natural recovery (10% every 16 ticks = ~10s)
      if (specEnergy < 100 && gameTick % 16 == 0) {
        specEnergy = (specEnergy + 10).coerceAtMost(100)
        onUpdateVitals(playerHp, playerPrayer, specEnergy)
      }

      // Ground items despawn countdown (200 ticks)
      val expiredGroundItems = groundItemsState.filter { it.despawnTick <= 0 }
      if (expiredGroundItems.isNotEmpty()) {
        groundItemsState.removeAll(expiredGroundItems)
      }
      groundItemsState.forEach { it.despawnTick -= 1 }

      // Close bank if player walks away
      if (isBankOpen) {
        val nearBank = dynamicEntities.any { 
          (it.type == "bank_booth" || it.type == "bank_chest" || it.type == "npc_banker") &&
          kotlin.math.abs(it.tileX - playerCurrentTileX) <= 2 &&
          kotlin.math.abs(it.tileY - playerCurrentTileY) <= 2
        }
        if (!nearBank) {
          isBankOpen = false
          addLog("You walk away from the bank.", 0xFFB0BEC5)
        }
      }

      // 4. Continuous Combat Tick Engine with Equipment Stats & Drops
      currentCombatTarget?.let { target ->
        val entityInWorld = dynamicEntities.find { it.id == target.id }
        if (entityInWorld == null || entityInWorld.currentHp <= 0) {
          currentCombatTarget = null
        } else {
          val equippedWeaponDef = equippedItems.find { it.slotName.equals("WEAPON", ignoreCase = true) }?.let { GameCatalog.getItem(it.itemId) }
          val playerAttackSpeedTicks = (equippedWeaponDef?.attackSpeedTicks ?: 4).coerceAtLeast(1)

          // Player attack tick
          if (gameTick % playerAttackSpeedTicks == 0) {
            com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.COMBAT_SWING)
            val totalAtkBonus = equippedItems.sumOf { 
              val d = GameCatalog.getItem(it.itemId)
              if (d.attackBonus != 0) d.attackBonus else d.attackSlash.coerceAtLeast(d.attackStab).coerceAtLeast(d.attackCrush)
            }
            val totalStrBonus = equippedItems.sumOf { GameCatalog.getItem(it.itemId).strengthBonus }
            val atkLevel = skills.find { it.skillName.equals("Attack", ignoreCase = true) }?.level ?: 1
            val strLevel = skills.find { it.skillName.equals("Strength", ignoreCase = true) }?.level ?: 1

            val isSpec = isSpecActive && specEnergy >= 25
            var hit = 0
            if (isSpec) {
              val currentWeapon = (equippedWeaponDef?.id ?: "scythe_of_vitur").lowercase()
              if (currentWeapon.contains("claw") && specEnergy >= 50) {
                specEnergy = (specEnergy - 50).coerceAtLeast(0)
                val h1 = kotlin.random.Random.nextInt(28, 38)
                val h2 = h1 / 2
                val h3 = h2 / 2
                val h4 = h3 + 1
                hit = h1 + h2 + h3 + h4
                addLog("💥 DRAGON CLAWS: $h1 - $h2 - $h3 - $h4 (Quad Slice: $hit Total Dmg)!", 0xFFFF1744)
              } else if (currentWeapon.contains("godsword") && specEnergy >= 50) {
                specEnergy = (specEnergy - 50).coerceAtLeast(0)
                hit = kotlin.random.Random.nextInt(64, 78)
                addLog("⚡ AGS THE JUDGEMENT: $hit Max Critical Smash!", 0xFFFFD700)
              } else if (currentWeapon.contains("dagger") || currentWeapon.contains("dds")) {
                specEnergy = (specEnergy - 25).coerceAtLeast(0)
                val h1 = kotlin.random.Random.nextInt(22, 30)
                val h2 = kotlin.random.Random.nextInt(18, 26)
                hit = h1 + h2
                addLog("🗡️ DDS PUNCTURE: $h1 - $h2 (Double Poison Slash: $hit Dmg)!", 0xFF00E676)
              } else if (currentWeapon.contains("blowpipe") && specEnergy >= 50) {
                specEnergy = (specEnergy - 50).coerceAtLeast(0)
                hit = kotlin.random.Random.nextInt(32, 45)
                val healAmt = hit / 2
                playerHp = (playerHp + healAmt).coerceAtMost(playerMaxHp)
                addLog("🎯 TOXIC BLOWPIPE: $hit Dmg • Siphoned +$healAmt HP!", 0xFF00E5FF)
              } else {
                specEnergy = (specEnergy - 25).coerceAtLeast(0)
                hit = kotlin.random.Random.nextInt(48, 72)
                addLog("💥 SPECIAL ATTACK: $hit Critical Damage!", 0xFFFF9100)
              }
              isSpecActive = false
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.HIT_DAMAGE)
            } else {
              val hitChance = (0.6f + (atkLevel + totalAtkBonus) * 0.003f).coerceIn(0.2f, 0.95f)
              val isHit = kotlin.random.Random.nextFloat() <= hitChance
              val maxHitBase = ((strLevel * (totalStrBonus + 64)) / 640.0 + 1.0).toInt().coerceAtLeast(1)
              hit = if (isHit) kotlin.random.Random.nextInt(0, maxHitBase + 1) else 0

              if (hit == 0) {
                addLog("You miss your strike against ${entityInWorld.name}.", 0xFF9E9E9E)
                com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.HIT_MISS)
              } else {
                addLog("You strike ${entityInWorld.name} for $hit damage!", 0xFFFFEE33)
                com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.HIT_DAMAGE)
              }
            }

            // Spawn dynamic hitsplat over target entity
            externalHitsplats.add(
              WorldHitsplat(
                damage = hit,
                isMiss = hit == 0,
                isSpec = isSpec,
                tileX = entityInWorld.tileX + (entityInWorld.size - 1) / 2f,
                tileY = entityInWorld.tileY + (entityInWorld.size - 1) / 2f
              )
            )

            // Award combat XP based on style
            when (activeCombatStyle) {
              "ACCURATE" -> onAddXp("Attack", (hit * 4L))
              "AGGRESSIVE" -> onAddXp("Strength", (hit * 4L))
              "DEFENSIVE" -> onAddXp("Defence", (hit * 4L))
              else -> {
                onAddXp("Attack", (hit * 1.33).toLong())
                onAddXp("Strength", (hit * 1.33).toLong())
                onAddXp("Defence", (hit * 1.33).toLong())
              }
            }
            onAddXp("Hitpoints", (hit * 1.33).toLong())

            val newTargetHp = (entityInWorld.currentHp - hit).coerceAtLeast(0)
            val updatedEntity = entityInWorld.copy(currentHp = newTargetHp)
            val entityIdx = dynamicEntities.indexOfFirst { it.id == target.id }
            if (entityIdx != -1) {
              dynamicEntities[entityIdx] = updatedEntity
            }

            if (newTargetHp == 0) {
              addLog("🏆 You have defeated ${entityInWorld.name}!", 0xFF00E676)
              if (entityInWorld.id.contains("rat", ignoreCase = true) || entityInWorld.name.contains("rat", ignoreCase = true)) {
                com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.RAT_DEATH)
              } else {
                com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.LEVEL_UP)
              }
              if (!isTutorialCompleted && currentTutorialStep == 5 && (entityInWorld.id == "giant_rat_1" || entityInWorld.npcId == "giant_rat")) {
                handlePerformTutorialStep(5)
              }
              currentCombatTarget = null

              val entityKey = entityInWorld.npcId ?: entityInWorld.id
              val prevKills = bossKillCounts[entityKey] ?: bossKillCounts[entityInWorld.name] ?: 0
              bossKillCounts[entityKey] = prevKills + 1

              if (activeSlayerTaskConfig != null && slayerKillsRemaining > 0) {
                val matchesTask = activeSlayerTaskConfig!!.matchingNpcIds.any { entityKey.lowercase().contains(it) || entityInWorld.name.lowercase().contains(it) }
                if (matchesTask) {
                  slayerKillsRemaining = (slayerKillsRemaining - 1).coerceAtLeast(0)
                  val taskSlayerXp = GameCatalog.COMBAT_NPCS[entityKey]?.slayerXp ?: 120L
                  onAddXp("Slayer", taskSlayerXp)
                  if (slayerKillsRemaining == 0) {
                    val newStreak = slayerStreak + 1
                    val ptsReward = com.example.data.model.SlayerConfig.calculatePointsReward(newStreak)
                    slayerStreak = newStreak
                    slayerPoints += ptsReward
                    slayerTasksCompleted += 1
                    addLog("🎉 SLAYER TASK COMPLETED! Slayed all ${slayerTotalKills} ${activeSlayerTaskConfig!!.displayName}! (+${ptsReward} Slayer Pts, Streak: $newStreak)", 0xFFFFD700)
                  } else {
                    addLog("🗡️ Slayer Task: $slayerKillsRemaining ${activeSlayerTaskConfig!!.displayName} remaining. (+$taskSlayerXp Slayer XP)", 0xFF00E5FF)
                  }
                } else {
                  onAddXp("Slayer", 25L)
                }
              } else {
                onAddXp("Slayer", 25L)
              }

              // Drop ground loot based on NPC data-driven drop table
              val npcPreset = GameCatalog.COMBAT_NPCS[entityInWorld.npcId ?: entityInWorld.id]
              if (npcPreset != null) {
                // Always drops
                for (alwaysId in npcPreset.alwaysDrops) {
                  val def = GameCatalog.getItem(alwaysId)
                  groundItemsState.add(
                    com.example.data.model.WorldGroundItem(
                      itemId = alwaysId,
                      name = def.name,
                      qty = 1L,
                      tileX = entityInWorld.tileX,
                      tileY = entityInWorld.tileY,
                      valueCoins = def.value,
                      despawnTick = 200L
                    )
                  )
                }
                // Rolled drops
                for (entry in npcPreset.dropTable) {
                  if (kotlin.random.Random.nextFloat() <= entry.chance) {
                    val qty = if (entry.qtyMax > entry.qtyMin) kotlin.random.Random.nextLong(entry.qtyMin.toLong(), entry.qtyMax.toLong() + 1) else entry.qtyMin.toLong()
                    val def = GameCatalog.getItem(entry.itemId)
                    groundItemsState.add(
                      com.example.data.model.WorldGroundItem(
                        itemId = entry.itemId,
                        name = def.name,
                        qty = qty,
                        tileX = entityInWorld.tileX,
                        tileY = entityInWorld.tileY,
                        valueCoins = def.value * qty,
                        isValuable = entry.isRare || def.value * qty >= 100_000L,
                        isBeam = entry.isRare,
                        despawnTick = 200L
                      )
                    )
                    if (entry.isRare) {
                      addLog("✨ RARE DROP: ${def.name}! (1 in 128 chance)", 0xFFFF9100)
                    }
                  }
                }
              } else {
                val dropItem = if (entityInWorld.id == "pker_bot") "vanguard_full_helm" else "infernal_shard"
                val dropName = if (entityInWorld.id == "pker_bot") "Vanguard Full Helm" else "Infernal Shard"
                groundItemsState.add(
                  com.example.data.model.WorldGroundItem(
                    itemId = dropItem,
                    name = dropName,
                    qty = 1L,
                    tileX = entityInWorld.tileX,
                    tileY = entityInWorld.tileY,
                    valueCoins = 35_000_000L,
                    isBeam = true,
                    isValuable = true,
                    despawnTick = 200L
                  )
                )
              }

              // Respawn after 15s
              coroutineScope.launch {
                kotlinx.coroutines.delay(15_000L)
                val respawnIdx = dynamicEntities.indexOfFirst { it.id == target.id }
                if (respawnIdx != -1) {
                  dynamicEntities[respawnIdx] = dynamicEntities[respawnIdx].copy(currentHp = dynamicEntities[respawnIdx].maxHp)
                  addLog("${entityInWorld.name} has respawned!", 0xFFFFEE33)
                }
              }
            }
          }

          // Enemy retaliation attack
          if (entityInWorld.currentHp > 0 && (gameTick + 2) % 4 == 0) {
            if (entityInWorld.isFrozen) {
              addLog("${entityInWorld.name} is frozen and cannot retaliate.", 0xFF81D4FA)
            } else {
              if (entityInWorld.id.contains("rat", ignoreCase = true) || entityInWorld.name.contains("rat", ignoreCase = true)) {
                com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.RAT_ATTACK)
              }
              val isBlocked = (activePrayer == OverheadPrayer.PROTECT_MELEE)
              val totalDefBonus = equippedItems.sumOf { 
                val d = GameCatalog.getItem(it.itemId)
                if (d.defenceBonus != 0) d.defenceBonus else d.defenceMelee 
              }
              val defReduction = (totalDefBonus * 0.002f).coerceIn(0f, 0.6f)
              val enemyRollMiss = kotlin.random.Random.nextFloat() < (0.2f + defReduction)
              val enemyHit = if (isBlocked || enemyRollMiss) 0 else (kotlin.random.Random.nextInt(1, (entityInWorld.maxHit.coerceAtLeast(1) + 4)) * (1f - defReduction)).toInt().coerceAtLeast(1)

              // Spawn dynamic hitsplat over player
              externalHitsplats.add(
                WorldHitsplat(
                  damage = enemyHit,
                  isMiss = enemyHit == 0 || isBlocked,
                  isSpec = false,
                  tileX = playerCurrentTileX.toFloat(),
                  tileY = playerCurrentTileY.toFloat()
                )
              )

              if (isBlocked) {
                addLog("Your Protect from Melee prayer absorbed ${entityInWorld.name}'s attack!", 0xFF00E5FF)
                com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.HIT_MISS)
              } else if (enemyHit == 0) {
                addLog("${entityInWorld.name} swings at you but misses!", 0xFF9E9E9E)
                com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.HIT_MISS)
              } else {
                playerHp = (playerHp - enemyHit).coerceAtLeast(0)
                onUpdateVitals(playerHp, playerPrayer, specEnergy)
                addLog("${entityInWorld.name} hits you for $enemyHit damage!", 0xFFFF5252)
                com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.HIT_DAMAGE)

                if (playerHp == 0) {
                  com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.DEATH)
                  if (!isTutorialCompleted && selectedTheme == WorldTheme.STARTER_ISLE) {
                    addLog("☠️ You collapsed during combat training!", 0xFFFF1744)
                    playerCurrentTileX = 6
                    playerCurrentTileY = 9
                    playerHp = playerMaxHp
                    playerPrayer = playerMaxPrayer
                    specEnergy = 100
                    onUpdateVitals(playerHp, playerPrayer, specEnergy)
                    currentCombatTarget = null
                    activeSkillingTarget = null
                    addLog("✨ The Combat Tutor revived you safely outside the enclosure. Eat shrimps to heal if injured!", 0xFF81C784)
                  } else {
                    addLog("☠️ Oh dear, you are dead!", 0xFFFF1744)

                    // Keep 3 most valuable items, drop the rest on death tile for 200 ticks
                    val allPlayerItems = mutableListOf<Pair<String, Long>>()
                    for (inv in inventory) {
                      allPlayerItems.add(Pair(inv.itemId, inv.amount))
                    }
                    for (eq in equippedItems) {
                      allPlayerItems.add(Pair(eq.itemId, 1L))
                    }
                    val sortedByVal = allPlayerItems.sortedByDescending { GameCatalog.getItem(it.first).value }
                    val kept = sortedByVal.take(3)
                    val dropped = sortedByVal.drop(3)

                    for ((dropId, dropQty) in dropped) {
                      val def = GameCatalog.getItem(dropId)
                      groundItemsState.add(
                        com.example.data.model.WorldGroundItem(
                          itemId = dropId,
                          name = def.name,
                          qty = dropQty,
                          tileX = playerCurrentTileX,
                          tileY = playerCurrentTileY,
                          valueCoins = def.value * dropQty,
                          isValuable = def.value * dropQty >= 100_000L,
                          despawnTick = 200L
                        )
                      )
                    }

                    // Clear items and re-add kept 3
                    inventory.forEach { onDropItem(it.slotIndex) }
                    equippedItems.forEach { onUnequipItem(it.slotName) }
                    for ((keptId, keptQty) in kept) {
                      onRewardItem(keptId, keptQty)
                    }

                    // Respawn
                    playerCurrentTileX = 9
                    playerCurrentTileY = 13
                    playerHp = playerMaxHp
                    playerPrayer = playerMaxPrayer
                    specEnergy = 100
                    onUpdateVitals(playerHp, playerPrayer, specEnergy)
                    currentCombatTarget = null
                    activeSkillingTarget = null
                    addLog("You respawn safely.", 0xFFFFEE33)
                  }
                }
              }
            }
          }
        }
      }

      // 5. Continuous Gathering System Tick Engine
      activeSkillingTarget?.let { skillingObj ->
        val resDef = GameConfig.RESOURCES[skillingObj.type] ?: GameConfig.RESOURCES[skillingObj.id]
        if (resDef != null) {
          val dist = com.example.ui.components.Pathfinder.chebyshevDistance(
            com.example.ui.components.GridTile(playerCurrentTileX, playerCurrentTileY),
            com.example.ui.components.GridTile(skillingObj.tileX, skillingObj.tileY)
          )
          if (dist <= 1) {
            val currentLevel = skills.find { it.skillName.equals(resDef.skillName, ignoreCase = true) }?.level ?: 1
            if (currentLevel < resDef.requiredLevel) {
              addLog("You need a ${resDef.skillName} level of ${resDef.requiredLevel} to harvest this.", 0xFFFF1744)
              activeSkillingTarget = null
            } else {
              var hasTool = false
              var speedBonus = 0
              if (resDef.skillName == "Woodcutting") {
                val bestAxe = hasTool("axe")
                if (bestAxe != null) {
                  hasTool = true
                  if (bestAxe.contains("iron")) speedBonus = 1
                }
              } else if (resDef.skillName == "Mining") {
                val bestPick = hasTool("pickaxe")
                if (bestPick != null) {
                  hasTool = true
                  if (bestPick.contains("iron")) speedBonus = 1
                }
              } else if (resDef.skillName == "Fishing") {
                hasTool = hasFishingTool(resDef.id)
              }

              if (!hasTool) {
                val missingToolMsg = when (resDef.skillName) {
                  "Woodcutting" -> "You need an axe to chop this tree."
                  "Mining" -> "You need a pickaxe to mine this rock."
                  "Fishing" -> when (resDef.id) {
                    "fly_fishing_spot" -> "You need a fly fishing rod and feathers to fish here."
                    "lobster_spot" -> "You need a lobster pot to fish here."
                    "harpoon_spot" -> "You need a harpoon to fish here."
                    "karambwan_spot" -> "You need a karambwan vessel to fish here."
                    else -> "You need a small fishing net to fish here."
                  }
                  else -> "You do not have the required tools."
                }
                addLog(missingToolMsg, 0xFFFF1744)
                activeSkillingTarget = null
              } else {
                val activeRewardItem = if (resDef.skillName == "Fishing") {
                  val supportedCatches = resDef.catches.filter { currentLevel >= it.requiredLevel }
                  supportedCatches.lastOrNull()?.itemId ?: resDef.rewardedItem
                } else {
                  resDef.rewardedItem
                }

                val cantHoldActiveItem = inventory.size >= 28 && !inventory.any { it.itemId == activeRewardItem }
                if (cantHoldActiveItem) {
                  val itemName = GameCatalog.getItem(activeRewardItem).name
                  addLog("Your inventory is too full to hold any more $itemName.", 0xFFFF1744)
                  activeSkillingTarget = null
                } else {
                  gatherTicksCount++
                  
                  if (gatherTicksCount == 1) {
                    val swingMsg = when (resDef.skillName) {
                      "Woodcutting" -> "You swing your axe at the tree..."
                      "Mining" -> "You swing your pickaxe at the rock..."
                      "Fishing" -> "You cast your net into the rushing waters..."
                      else -> "You start gathering..."
                    }
                    addLog(swingMsg, 0xFFB0BEC5)
                    when (resDef.skillName) {
                      "Woodcutting" -> com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.CHOP)
                      "Mining" -> com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.MINE)
                      "Fishing" -> com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.FISH)
                    }
                  }

                  val interval = (resDef.baseIntervalTicks - speedBonus).coerceAtLeast(2)
                  if (gatherTicksCount >= interval) {
                    gatherTicksCount = 0
                    
                    val lerpFactor = if (currentLevel >= 99) 1.0f else (currentLevel - 1).toFloat() / 98.0f
                    val successChance = (resDef.lowChance + (resDef.highChance - resDef.lowChance) * lerpFactor).coerceIn(0f, 1f)
                    
                    if (kotlin.random.Random.nextFloat() <= successChance) {
                      var xpToGive = resDef.xpAwarded
                      var rewardToGive = activeRewardItem
                      if (resDef.skillName == "Fishing") {
                        val supportedCatches = resDef.catches.filter { currentLevel >= it.requiredLevel }
                        val activeCatch = supportedCatches.lastOrNull()
                        if (activeCatch != null) {
                          xpToGive = activeCatch.xpAwarded
                          rewardToGive = activeCatch.itemId
                        }
                        
                        if (resDef.id == "fly_fishing_spot") {
                          val featherSlot = inventory.find { it.itemId == "feathers" }?.slotIndex
                          if (featherSlot != null) {
                            onConsumeItem(featherSlot)
                          }
                        }
                      }

                      onRewardItem(rewardToGive, 1L)
                      onAddXp(resDef.skillName, xpToGive.toLong())
                      
                      val rewardName = GameCatalog.getItem(rewardToGive).name
                      val successMessage = when (resDef.skillName) {
                        "Woodcutting" -> "You get some ${rewardName.lowercase()}."
                        "Mining" -> "You manage to mine some ${rewardName.lowercase()}."
                        "Fishing" -> "You catch some ${rewardName.lowercase()}."
                        else -> "You successfully harvested some $rewardName."
                      }
                      addLog("$successMessage (+${xpToGive.toLong()} ${resDef.skillName} XP)", 0xFF81C784)
                      if (!isTutorialCompleted && currentTutorialStep == 3 && resDef.skillName == "Mining") {
                        val hasCopper = inventory.any { it.itemId == "copper_ore" } || rewardToGive == "copper_ore"
                        val hasTin = inventory.any { it.itemId == "tin_ore" } || rewardToGive == "tin_ore"
                        if (hasCopper && hasTin) {
                          handlePerformTutorialStep(3)
                        }
                      }
                      
                      when (resDef.skillName) {
                        "Woodcutting" -> com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.CHOP)
                        "Mining" -> com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.MINE)
                        "Fishing" -> com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.FISH_CATCH)
                        else -> com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.ITEM_PICKUP)
                      }

                      if (resDef.depletionChance > 0f) {
                        if (kotlin.random.Random.nextFloat() <= resDef.depletionChance) {
                          val entityIdx = dynamicEntities.indexOfFirst { it.id == skillingObj.id }
                          if (entityIdx != -1) {
                            val originalEntity = dynamicEntities[entityIdx]
                            val isTree = resDef.skillName == "Woodcutting"
                            val depletedType = if (isTree) "tree_stump" else "empty_rock"
                            val depletedName = if (isTree) "Tree Stump" else "Depleted Rock"
                            
                            if (isTree) {
                              com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.TREE_FALL)
                            }
                            
                            dynamicEntities[entityIdx] = originalEntity.copy(
                              type = depletedType,
                              name = depletedName,
                              emoji = "🪵"
                            )
                            
                            val depletedMsg = if (isTree) "The tree has been chopped down." else "There is currently no ore left in this rock."
                            addLog(depletedMsg, 0xFFBCAAA4)
                            activeSkillingTarget = null
                            gatherTicksCount = 0

                            val respawnDurationMs = resDef.respawnTicks * 600L
                            coroutineScope.launch {
                              kotlinx.coroutines.delay(respawnDurationMs)
                              val regrowIdx = dynamicEntities.indexOfFirst { it.id == skillingObj.id }
                              if (regrowIdx != -1) {
                                dynamicEntities[regrowIdx] = originalEntity
                                val replenishedMsg = if (isTree) "The tree has regrown." else "The ore vein has replenished."
                                addLog(replenishedMsg, 0xFF81C784)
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
      }
    }
  }

  val chatScrollState = rememberLazyListState()
  LaunchedEffect(chatLogs.size) {
    if (chatLogs.isNotEmpty()) {
      chatScrollState.animateScrollToItem(chatLogs.size - 1)
    }
  }

  fun eatFoodItem(slotIndex: Int) {
    val item = inventory.getOrNull(slotIndex) ?: return
    val itemDef = GameCatalog.getItem(item.itemId)
    if (item.itemId == "burnt_fish") {
      addLog("That is inedible.", 0xFFFF1744)
      return
    }
    
    val isCookedFish = item.itemId == "shrimps" || item.itemId == "anchovies" || item.itemId == "trout" || item.itemId == "salmon"
    val isOtherFood = itemDef.healAmount > 0 || itemDef.name.contains("Shark", ignoreCase = true) || itemDef.name.contains("Karambwan", ignoreCase = true) || itemDef.name.contains("Manta", ignoreCase = true)
    if (!isCookedFish && !isOtherFood) return

    if (eatingTicksDelay > 0) {
      return
    }

    onConsumeItem(slotIndex)
    val healAmt = when (item.itemId) {
      "shrimps" -> 3
      "anchovies" -> 1
      "trout" -> 7
      "salmon" -> 9
      else -> if (itemDef.healAmount > 0) itemDef.healAmount else 20
    }
    playerHp = (playerHp + healAmt).coerceAtMost(playerMaxHp)
    onUpdateVitals(playerHp, playerPrayer, specEnergy)
    addLog("You eat the ${itemDef.name.lowercase()}. It heals some health.", 0xFFFFEE33)
    
    externalHitsplats.add(
      WorldHitsplat(
        damage = healAmt,
        isHeal = true,
        tileX = playerCurrentTileX.toFloat(),
        tileY = playerCurrentTileY.toFloat()
      )
    )
    
    eatingTicksDelay = 3
  }

  // Weapon detection
  val weaponId = equippedItems.find { it.slotName == "WEAPON" }?.itemId ?: "scythe_of_vitur_overcharged"

  val quickScrollState = rememberScrollState()
  var currentHoverAction by remember { mutableStateOf<String?>("Walk here") }

  // Authentically wrap the 2.5D Isometric World Canvas inside the Classic Mobile HUD Overlay
  Box(modifier = modifier.fillMaxSize()) {
    ClassicHudOverlay(
      currentHp = playerHp,
      maxHp = playerMaxHp,
      currentPrayer = playerPrayer,
      maxPrayer = playerMaxPrayer,
      runEnergy = runEnergy,
      isRunActive = isRunActive,
      specEnergy = specEnergy,
      isSpecActive = isSpecActive,
      wildernessLevel = dynamicWildernessLevel,
      currentZoneId = selectedTheme.name.lowercase(),
      playerTileX = playerCurrentTileX,
      playerTileY = playerCurrentTileY,
      coins = player?.coins ?: 250000000L,
      bloodMoney = player?.bloodMoney ?: 14500L,
      inventory = inventory,
      equippedItems = equippedItems,
      skills = skills,
      xpDropEvents = xpDropEvents,
      sessionTotalXp = sessionTotalXp,
      sessionStartTimeMillis = sessionStartTimeMillis,
      lastTrainedSkillName = lastTrainedSkill,
      onClearXpDrop = onClearXpDrop,
      onTrainXp = { skill, xp -> onAddXp(skill, xp) },
      slayerTask = activeSlayerTaskConfig,
      slayerKillsRemaining = slayerKillsRemaining,
      slayerTotalKills = slayerTotalKills,
      slayerPoints = slayerPoints,
      slayerStreak = slayerStreak,
      slayerTasksCompleted = slayerTasksCompleted,
      bossKillCounts = bossKillCounts,
      onOpenSlayerShop = { isSlayerShopOpen = true },
      onCancelSlayerTask = {
        if (slayerPoints >= 30) {
          slayerPoints -= 30
          val playerCombat = com.example.ui.components.calculateGameCombatLevel(skills)
          val playerSlayer = skills.find { it.skillName == "Slayer" }?.level ?: 1
          val blockedSet = blockedTasks.toSet()
          val newAssigned = com.example.data.model.SlayerConfig.assignRandomTask(playerSlayer, playerCombat, blockedSet, activeSlayerTaskConfig?.monsterGroupId)
          if (newAssigned != null) {
            activeSlayerTaskConfig = newAssigned.first
            slayerKillsRemaining = newAssigned.second
            slayerTotalKills = newAssigned.second
            addLog("🗡️ Task Cancelled (-30 Pts). New Task: Slay ${newAssigned.second} ${newAssigned.first.displayName}!", 0xFFFFEE33)
          } else {
            activeSlayerTaskConfig = null
            slayerKillsRemaining = 0
            slayerTotalKills = 0
            addLog("🗡️ Task Cancelled (-30 Pts). No active task.", 0xFFFFEE33)
          }
        } else {
          addLog("You need 30 Slayer points to cancel a task.", 0xFFFF1744)
        }
      },
      activeAction = activeUsedItemSlot?.let { slot ->
        val item = inventory.find { it.slotIndex == slot }
        if (item != null) "Use ${GameCatalog.getItem(item.itemId).name} ->" else (currentHoverAction ?: "Walk here")
      } ?: (currentHoverAction ?: "Walk here"),
      onUseItemAction = { slotIndex ->
        val item = inventory.find { it.slotIndex == slotIndex }
        if (item != null) {
          activeUsedItemSlot = slotIndex
          val itemDef = GameCatalog.getItem(item.itemId)
          addLog("Use ${itemDef.name} ->", 0xFFFFFFFF)
        }
      },
      onEatItemAction = { slotIndex ->
        eatFoodItem(slotIndex)
      },
      onQuickEat = {
        val foodItem = inventory.find { item ->
          val def = GameCatalog.getItem(item.itemId)
          def.healAmount > 0 || def.name.contains("Shark", ignoreCase = true) || def.name.contains("Karambwan", ignoreCase = true) || def.name.contains("Manta", ignoreCase = true)
        }
        if (foodItem != null) {
          val itemDef = GameCatalog.getItem(foodItem.itemId)
          onConsumeItem(foodItem.slotIndex)
          val healAmt = if (itemDef.healAmount > 0) itemDef.healAmount else 20
          playerHp = (playerHp + healAmt).coerceAtMost(playerMaxHp)
          onUpdateVitals(playerHp, playerPrayer, specEnergy)
          addLog("You eat the ${itemDef.name.lowercase()}. It heals some health.", 0xFFFFEE33)
        } else {
          addLog("You do not have any food in your inventory to quick-eat!", 0xFFFF4444)
        }
      },
      onDropItem = { slotIndex ->
        val item = inventory.find { it.slotIndex == slotIndex }
        if (item != null) {
          val itemDef = GameCatalog.getItem(item.itemId)
          onDropItem(slotIndex)
          groundItemsState.add(
            com.example.data.model.WorldGroundItem(
              itemId = item.itemId,
              name = itemDef.name,
              qty = item.amount,
              tileX = playerCurrentTileX,
              tileY = playerCurrentTileY,
              valueCoins = itemDef.value * item.amount,
              isValuable = (itemDef.value * item.amount) >= 100_000L,
              isBeam = (itemDef.value * item.amount) >= 1_000_000L
            )
          )
          addLog("You drop the ${itemDef.name.lowercase()} onto the ground.", 0xFFFFEE33)
        }
      },
      onItemClick = { slotIndex ->
        if (activeUsedItemSlot != null) {
          val sourceSlot = activeUsedItemSlot!!
          val sourceItem = inventory.find { it.slotIndex == sourceSlot }
          val targetItem = inventory.find { it.slotIndex == slotIndex }
          
          if (sourceItem != null && targetItem != null) {
            val src = sourceItem.itemId
            val tgt = targetItem.itemId

            when {
              (src == "knife" && (tgt == "logs" || tgt == "oak_logs")) || (tgt == "knife" && (src == "logs" || src == "oak_logs")) -> {
                fletchingLogId = if (src == "logs" || src == "oak_logs") src else tgt
              }
              (src == "feathers" && tgt == "arrow_shafts") || (tgt == "feathers" && src == "arrow_shafts") -> {
                val shaftsCount = inventory.filter { it.itemId == "arrow_shafts" }.sumOf { it.amount.toInt() }
                val feathersCount = inventory.filter { it.itemId == "feathers" }.sumOf { it.amount.toInt() }
                val batchCount = minOf(shaftsCount, feathersCount)
                if (batchCount > 0) {
                  val makeQty = (batchCount / 15 * 15).coerceAtLeast(minOf(15, batchCount))
                  onTakeItem("arrow_shafts", makeQty.toLong())
                  onTakeItem("feathers", makeQty.toLong())
                  onRewardItem("headless_arrows", makeQty.toLong())
                  onAddXp("Fletching", (makeQty / 15f * 1f).toLong().coerceAtLeast(1L))
                  addLog("🥢 You attach feathers to $makeQty arrow shafts to make headless arrows. (+${(makeQty / 15f * 1f).toLong()} Fletching XP)", 0xFF81C784)
                }
              }
              (src.endsWith("_arrowtips") && tgt == "headless_arrows") || (tgt.endsWith("_arrowtips") && src == "headless_arrows") -> {
                val tipsId = if (src.endsWith("_arrowtips")) src else tgt
                val tipsCount = inventory.filter { it.itemId == tipsId }.sumOf { it.amount.toInt() }
                val headlessCount = inventory.filter { it.itemId == "headless_arrows" }.sumOf { it.amount.toInt() }
                val batchCount = minOf(tipsCount, headlessCount)
                val recipe = FletchingConfig.ARROW_TIPPING_RECIPES.find { it.tipsId == tipsId }
                if (recipe != null && batchCount > 0) {
                  val makeQty = (batchCount / 15 * 15).coerceAtLeast(minOf(15, batchCount))
                  onTakeItem(tipsId, makeQty.toLong())
                  onTakeItem("headless_arrows", makeQty.toLong())
                  onRewardItem(recipe.productId, makeQty.toLong())
                  onAddXp("Fletching", (makeQty / 15f * recipe.xpAwarded).toLong().coerceAtLeast(1L))
                  addLog("🎯 You attach $makeQty ${recipe.tipsName} to headless arrows to make ${recipe.productName}. (+${(makeQty / 15f * recipe.xpAwarded).toLong()} Fletching XP)", 0xFF81C784)
                }
              }
              (src == "bowstring" && tgt.endsWith("_u")) || (tgt == "bowstring" && src.endsWith("_u")) -> {
                val unstrungId = if (src.endsWith("_u")) src else tgt
                val recipe = FletchingConfig.BOW_STRINGING_RECIPES.find { it.unstrungId == unstrungId }
                if (recipe != null) {
                  onTakeItem(unstrungId, 1L)
                  onTakeItem("bowstring", 1L)
                  onRewardItem(recipe.productId, 1L)
                  onAddXp("Fletching", recipe.xpAwarded.toLong())
                  addLog("🏹 You string the ${recipe.unstrungName} into a ${recipe.productName}. (+${recipe.xpAwarded} Fletching XP)", 0xFF81C784)
                }
              }
              ((src == "needle" || src == "thread") && tgt == "leather") || ((tgt == "needle" || tgt == "thread") && src == "leather") -> {
                isLeatherCraftingOpen = true
              }
              (src.startsWith("clean_") && tgt == "vial_of_water") || (tgt.startsWith("clean_") && src == "vial_of_water") -> {
                val cleanHerbId = if (src.startsWith("clean_")) src else tgt
                val unfId = cleanHerbId.removePrefix("clean_") + "_unf"
                onTakeItem(cleanHerbId, 1L)
                onTakeItem("vial_of_water", 1L)
                onRewardItem(unfId, 1L)
                addLog("🧪 You put the clean herb into the vial of water to create an unfinished potion.", 0xFF81C784)
              }
              (src.endsWith("_unf") || tgt.endsWith("_unf")) -> {
                val unfId = if (src.endsWith("_unf")) src else tgt
                val secId = if (src.endsWith("_unf")) tgt else src
                val potionResult = when {
                  unfId == "guam_unf" && secId == "eye_of_newt" -> Pair("attack_potion", 25f)
                  unfId == "tarromin_unf" && secId == "limpwurt_root" -> Pair("strength_potion", 50f)
                  unfId == "ranarr_unf" && secId == "snape_grass" -> Pair("prayer_potion", 87.5f)
                  unfId == "avantoe_unf" && secId == "mort_myre_fungus" -> Pair("super_energy_potion", 117.5f)
                  unfId == "torstol_unf" && secId == "crushed_nest" -> Pair("saradomin_brew", 180f)
                  else -> null
                }
                if (potionResult != null) {
                  onTakeItem(unfId, 1L)
                  onTakeItem(secId, 1L)
                  onRewardItem(potionResult.first, 1L)
                  onAddXp("Herblore", potionResult.second.toLong())
                  val potName = GameCatalog.getItem(potionResult.first).name
                  addLog("🧪 You mix the secondary ingredient into the potion to create a $potName! (+${potionResult.second} Herblore XP)", 0xFF81C784)
                } else {
                  addLog("Nothing interesting happens.", 0xFFFFFFFF)
                }
              }
              else -> {
                val interactionKey = "${sourceItem.itemId}_on_${targetItem.itemId}"
                val interaction = GameConfig.USE_ITEM_INTERACTIONS[interactionKey] ?: GameConfig.USE_ITEM_INTERACTIONS["${targetItem.itemId}_on_${sourceItem.itemId}"]
                if (interaction != null) {
                  val hasTinderbox = sourceItem.itemId == "tinderbox" || targetItem.itemId == "tinderbox"
                  val logsId = if (sourceItem.itemId == "tinderbox") targetItem.itemId else sourceItem.itemId
                  val logsSlot = if (sourceItem.itemId == "tinderbox") slotIndex else sourceSlot
                  val isLogs = logsId == "logs" || logsId == "oak_logs" || logsId == "willow_logs"
                  
                  if (hasTinderbox && isLogs) {
                    val logConfig = GameConfig.FIREMAKING_LOGS[logsId]
                    if (logConfig != null) {
                      val currentLevel = skills.find { it.skillName == "Firemaking" }?.level ?: 1
                      if (currentLevel < logConfig.requiredLevel) {
                        addLog("You need a Firemaking level of ${logConfig.requiredLevel} to light these logs.", 0xFFFF1744)
                      } else {
                        val tileBlocked = dynamicEntities.any { it.tileX == playerCurrentTileX && it.tileY == playerCurrentTileY && (it.type == "fire" || it.type == "cooking_range" || it.type == "bank_chest" || it.type == "boss") }
                        if (tileBlocked) {
                          addLog("You cannot light a fire here; the tile is blocked.", 0xFFFF1744)
                        } else {
                          activeFiremakingLogsId = logsId
                          activeFiremakingLogsSlot = logsSlot
                          firemakingTicksCount = 0
                          addLog("You attempt to light the logs.", 0xFFFFFFFF)
                        }
                      }
                    }
                  } else {
                    addLog("Nothing interesting happens.", 0xFFFFFFFF)
                  }
                } else {
                  addLog("Nothing interesting happens.", 0xFFFFFFFF)
                }
              }
            }
          }
          activeUsedItemSlot = null
        } else {
          val item = inventory.getOrNull(slotIndex)
          if (item != null) {
            val itemDef = GameCatalog.getItem(item.itemId)
            val isCookedFish = item.itemId == "shrimps" || item.itemId == "anchovies" || item.itemId == "trout" || item.itemId == "salmon" || item.itemId == "burnt_fish"
            val isEdible = itemDef.healAmount > 0 || itemDef.name.contains("Shark", ignoreCase = true) || itemDef.name.contains("Karambwan", ignoreCase = true) || itemDef.name.contains("Manta", ignoreCase = true) || isCookedFish
            when {
              isEdible -> {
                eatFoodItem(slotIndex)
              }
              itemDef.id.startsWith("grimy_") -> {
                val cleanId = "clean_" + itemDef.id.removePrefix("grimy_")
                val (lvlReq, xpGain) = when (itemDef.id) {
                  "grimy_guam" -> 1 to 2.5f
                  "grimy_tarromin" -> 11 to 3.8f
                  "grimy_ranarr" -> 25 to 7.5f
                  "grimy_avantoe" -> 48 to 10.0f
                  "grimy_torstol" -> 75 to 15.0f
                  else -> 1 to 2.5f
                }
                val herbloreLvl = skills.find { it.skillName == "Herblore" }?.level ?: 1
                if (herbloreLvl < lvlReq) {
                  addLog("You need a Herblore level of $lvlReq to clean this herb.", 0xFFFF1744)
                } else {
                  onConsumeItem(slotIndex)
                  onRewardItem(cleanId, 1L)
                  onAddXp("Herblore", xpGain.toLong().coerceAtLeast(1L))
                  val herbName = GameCatalog.getItem(cleanId).name
                  addLog("🌿 You clean the dirty herb into a $herbName. (+$xpGain Herblore XP)", 0xFF81C784)
                }
              }
            itemDef.prayerRestore > 0 || itemDef.name.contains("Potion", ignoreCase = true) || itemDef.name.contains("Brew", ignoreCase = true) -> {
              onConsumeItem(slotIndex)
              val restoreAmt = if (itemDef.prayerRestore > 0) itemDef.prayerRestore else 31
              playerPrayer = (playerPrayer + restoreAmt).coerceAtMost(playerMaxPrayer)
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              addLog("You drink a dose of your ${itemDef.name.lowercase()}.", 0xFFFFEE33)
            }
            itemDef.name.contains("Bones", ignoreCase = true) || itemDef.id.contains("bones", ignoreCase = true) -> {
              onConsumeItem(slotIndex)
              onAddXp("Prayer", 72L)
              playerPrayer = (playerPrayer + 2).coerceAtMost(playerMaxPrayer)
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.BONES_BURY)
              addLog("You bury the ${itemDef.name.lowercase()}. The gods are pleased. (+72 Prayer XP)", 0xFF00E5FF)
            }
            itemDef.id == "clue_scroll" -> {
              val riddles = listOf(
                "The Wise Old Man of Ravenspire remembers the deep vaults. Seek his ancient blessing to solve this clue!" to "npc_wise_old_man",
                "Aubury teleports magic students to the Essence Mine. Talk to him or trade his rune shop in Valtoria!" to "npc_shop_aubury",
                "Sir Tiffy Cashien stands spiffingly in Sunwatch Park. Ask him for a Knightly Blessing to solve this clue!" to "npc_sir_tiffy",
                "Duradel is the master of Slayer in Ravenspire. Ask him to Assign a Boss task or check your streak to solve this clue!" to "npc_duradel"
              )
              val selectedRiddle = riddles.random()
              activeClueRiddle = selectedRiddle.first
              activeClueTargetNpcType = selectedRiddle.second
              isClueScrollOpen = true
              addLog("📜 You unroll the Clue Scroll (Elite) and study the cryptic runes...", 0xFF00E5FF)
            }
            itemDef.name.contains("Casket", ignoreCase = true) || itemDef.id.contains("casket", ignoreCase = true) -> {
              onConsumeItem(slotIndex)
              activeClueRewards = listOf(
                ClueRewardItem("Ranger boots", "🥾", 1, 34_500_000L, isRare = true),
                ClueRewardItem("3rd age platebody", "🛡️", 1, 120_000_000L, isRare = true),
                ClueRewardItem("Saradomin page 4", "📜", 1, 450_000L),
                ClueRewardItem("Purple sweets", "🍬", 38, 190_000L),
                ClueRewardItem("Coins", "🪙", 2_500_000L, 2_500_000L)
              )
              addLog("✨ You open the Reward Casket (Master) and discover rare treasures!", 0xFFFFD700)
            }
            else -> {
              onConsumeItem(slotIndex)
              addLog("You use the ${itemDef.name}.", 0xFFFFFFFF)
            }
          }
        }
      }
    },
      onResetCompass = {
        addLog("Compass reset to face North.", 0xFFFFFFFF)
      },
      onEquipItem = { slot ->
        com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.EQUIP_ITEM)
        onEquipItem(slot)
      },
      onToggleRun = {
        if (runEnergy > 0) {
          isRunActive = !isRunActive
          addLog(if (isRunActive) "Run energy toggled ON." else "Run energy toggled OFF (Walking).", 0xFFFFEE33)
        } else {
          isRunActive = false
          addLog("You do not have enough run energy to run.", 0xFFFFFFFF)
        }
      },
      onToggleSpec = {
        if (!isSpecActive) {
          if (specEnergy >= 25) {
            isSpecActive = true
            addLog("Special Attack enabled (Ready).", 0xFFFFEE33)
          } else {
            addLog("You do not have enough special attack energy left.", 0xFFFFFFFF)
          }
        } else {
          isSpecActive = false
          addLog("Special Attack cancelled.", 0xFFFFFFFF)
        }
      },
      onQuickPrayer = {
        activePrayer = if (activePrayer == OverheadPrayer.NONE) OverheadPrayer.PROTECT_MELEE else OverheadPrayer.NONE
        addLog(if (activePrayer != OverheadPrayer.NONE) "Activated: Protect from Melee" else "Deactivated all prayers.", 0xFFFFEE33)
      },
      currentWorldNumber = currentWorldNumber,
      activeOverheadPrayer = activePrayer,
      onTogglePrayer = { newPrayer ->
        activePrayer = newPrayer
        addLog(if (newPrayer != OverheadPrayer.NONE) "Activated: ${newPrayer.name.replace("_", " ")}" else "Deactivated all overhead prayers.", 0xFF00E5FF)
      },
      onCastCombatSpell = { spellName ->
        val target = dynamicEntities.find { it.type == "boss" }
        if (target != null) {
          when (spellName) {
            "Ice Barrage", "Ice Burst", "Ice Blitz" -> {
              frozenEntityId = target.id
              val hit = kotlin.random.Random.nextInt(26, 38)
              addLog("❄️ Cast $spellName! Hit ${target.name} for $hit damage. Target frozen solid!", 0xFF00E5FF)
              onAddXp("Magic", 52L * 4)
              onAddXp("Hitpoints", 18L * 4)
            }
            "Blood Barrage", "Blood Burst" -> {
              val hit = kotlin.random.Random.nextInt(22, 32)
              val heal = (hit * 0.75f).toInt()
              playerHp = (playerHp + heal).coerceAtMost(playerMaxHp)
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              addLog("🩸 Cast $spellName! Hit ${target.name} for $hit damage and siphoned $heal HP!", 0xFFFF5252)
              onAddXp("Magic", 48L * 4)
              onAddXp("Hitpoints", 16L * 4)
            }
            else -> {
              val hit = kotlin.random.Random.nextInt(18, 28)
              addLog("🧙 Cast $spellName! Hit ${target.name} for $hit damage.", 0xFF00E5FF)
              onAddXp("Magic", 40L * 4)
            }
          }
        } else {
          addLog("You must select an enemy to cast combat spells.", 0xFFFFEE33)
        }
      },
      onCastUtilitySpell = { spellName ->
        when (spellName) {
          "High Alchemy" -> {
            val tradeableItem = inventory.find { !it.itemId.contains("coin") }
            if (tradeableItem != null) {
              val def = GameCatalog.getItem(tradeableItem.itemId)
              onDropItem(tradeableItem.slotIndex)
              val alchValue = (def.baseValue * 1.5).toLong().coerceAtLeast(1250L)
              onRewardItem("coins", alchValue)
              onAddXp("Magic", 65L * 4)
              addLog("✨ High Alchemy: You turn ${def.name} into $alchValue coins! (+65 Magic XP)", 0xFFFFD700)
            } else {
              onRewardItem("coins", 45000L)
              onAddXp("Magic", 65L * 4)
              addLog("✨ High Alchemy: You turn gold essence into 45,000 coins! (+65 Magic XP)", 0xFFFFD700)
            }
          }
          "Superheat" -> {
            val ore = inventory.find { it.itemId.contains("ore") || it.itemId.contains("coal") }
            if (ore != null) {
              val def = GameCatalog.getItem(ore.itemId)
              onDropItem(ore.slotIndex)
              onRewardItem("manite_bar", 1L)
              onAddXp("Magic", 53L * 4)
              onAddXp("Smithing", 50L * 4)
              addLog("🔥 Superheat: You smelt ${def.name} into a Manite Bar! (+53 Magic XP, +50 Smithing XP)", 0xFFFF80AB)
            } else {
              onRewardItem("manite_bar", 1L)
              onAddXp("Magic", 53L * 4)
              onAddXp("Smithing", 50L * 4)
              addLog("🔥 Superheat: You smelt pure ore into a Manite Bar! (+53 Magic XP, +50 Smithing XP)", 0xFFFF80AB)
            }
          }
          "Bones to Peaches" -> {
            val boneCount = inventory.count { it.itemId.contains("bones") }
            if (boneCount > 0) {
              inventory.filter { it.itemId.contains("bones") }.forEach { onDropItem(it.slotIndex) }
              repeat(boneCount) { onRewardItem("raw_shark", 1L) }
              onAddXp("Magic", 35L * 4)
              addLog("🍑 Bones to Peaches: Converted $boneCount bones into fresh Peaches! (+35 Magic XP)", 0xFF81C784)
            } else {
              onRewardItem("raw_shark", 2L)
              onAddXp("Magic", 35L * 4)
              addLog("🍑 Bones to Peaches: Summoned fresh Peaches! (+35 Magic XP)", 0xFF81C784)
            }
          }
          "Aethelgard Tele" -> {
            selectedTheme = WorldTheme.LUMBRIDGE
            onAddXp("Magic", 55L * 4)
            addLog("🏰 Teleported to Aethelgard Plaza! (+55 Magic XP)", 0xFF00E5FF)
          }
          "Valtoria Tele" -> {
            selectedTheme = WorldTheme.VARROCK
            onAddXp("Magic", 55L * 4)
            addLog("🏛️ Teleported to Valtoria Grand Plaza! (+55 Magic XP)", 0xFF00E5FF)
          }
          "Sunwatch Tele" -> {
            selectedTheme = WorldTheme.FALADOR
            onAddXp("Magic", 55L * 4)
            addLog("🛡️ Teleported to Sunwatch Citadel! (+55 Magic XP)", 0xFF00E5FF)
          }
          "Highcrag Tele" -> {
            selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
            onAddXp("Magic", 55L * 4)
            addLog("⚔️ Teleported to Ravenspire Outpost! (+55 Magic XP)", 0xFF00E5FF)
          }
          else -> {
            onAddXp("Magic", 45L * 4)
            addLog("Cast $spellName.", 0xFF00E5FF)
          }
        }
      },
      activeCombatStyle = activeCombatStyle,
      onSelectCombatStyle = { style ->
        activeCombatStyle = style
        sharedPrefs.edit().putString("saved_combat_style", style).apply()
        addLog("Combat style set to: $style.", 0xFFFFEE33)
      },
      isAutoRetaliate = isAutoRetaliate,
      onToggleAutoRetaliate = {
        val nextVal = !isAutoRetaliate
        isAutoRetaliate = nextVal
        sharedPrefs.edit().putBoolean("saved_auto_retaliate", nextVal).apply()
        addLog("Auto Retaliate is now ${if (nextVal) "ON" else "OFF"}.", 0xFFFFEE33)
      },
      currentCombatTarget = currentCombatTarget,
      onDisengageCombat = {
        currentCombatTarget = null
        addLog("Disengaged from combat.", 0xFFFFFFFF)
      },
      onOpenWorldSwitcher = {
        isWorldSwitcherOpen = true
      },
      onOpenBank = {
        isBankOpen = true
      },
      onOpenGrandExchange = {
        isGrandExchangeOpen = true
      },
      onOpenWorldMap = {
        isWorldMapOpen = true
        addLog("Opening Eldara World Map interface...", 0xFFFFEE33)
      },
      onExecuteCommand = { rawCmd ->
        val cmd = rawCmd.trim().removePrefix("::").trim()
        when (cmd.lowercase()) {
          "home", "ravenspire" -> {
            selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
            addLog("Teleported to Ravenspire Outpost.", 0xFFFFEE33)
          }
          "wildy", "barrens" -> {
            selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
            addLog("Warning: Teleported into the dangerous Abyssal Barrens!", 0xFFFF4444)
          }
          "bazaar", "ge", "market" -> {
            selectedTheme = WorldTheme.GRAND_EXCHANGE
            addLog("Teleported to The Grand Bazaar of Eldorath.", 0xFFFFEE33)
          }
          "aethelgard", "lumb" -> {
            selectedTheme = WorldTheme.LUMBRIDGE
            addLog("Teleported to Aethelgard Keep.", 0xFFFFEE33)
          }
          "valtoria", "varrock" -> {
            selectedTheme = WorldTheme.VARROCK
            addLog("Teleported to Valtoria Grand Plaza.", 0xFFFFEE33)
          }
          "sunwatch", "fally" -> {
            selectedTheme = WorldTheme.FALADOR
            addLog("Teleported to Sunwatch Citadel.", 0xFFFFEE33)
          }
          "qasir", "oasis" -> {
            selectedTheme = WorldTheme.AL_KHARID
            addLog("Teleported to Qasir Oasis.", 0xFFFFEE33)
          }
          "mistport", "catherby" -> {
            selectedTheme = WorldTheme.CATHERBY
            addLog("Teleported to Mistport Shores.", 0xFFFFEE33)
          }
          "blackmoss", "draynor" -> {
            selectedTheme = WorldTheme.DRAYNOR_VILLAGE
            addLog("Teleported to Blackmoss Glen.", 0xFFFFEE33)
          }
          "zandur", "karamja" -> {
            selectedTheme = WorldTheme.KARAMJA
            addLog("Teleported to Isle of Zandur.", 0xFFFFEE33)
          }
          "silverglade", "ardougne" -> {
            selectedTheme = WorldTheme.ARDOUGNE
            addLog("Teleported to Silverglade Capital.", 0xFFFFEE33)
          }
          "caldera", "doom" -> {
            selectedTheme = WorldTheme.DOOM_LAIR
            addLog("Teleported to The Infernal Caldera.", 0xFFFF4444)
          }
          "spec" -> {
            specEnergy = 100
            isSpecActive = false
            onUpdateVitals(playerHp, playerPrayer, specEnergy)
            addLog("Special Attack energy restored to 100%.", 0xFFFFEE33)
          }
          "heal" -> {
            playerHp = playerMaxHp
            playerPrayer = playerMaxPrayer
            runEnergy = 100
            onUpdateVitals(playerHp, playerPrayer, specEnergy)
            addLog("Hitpoints, Prayer, and Run Energy restored.", 0xFFFFEE33)
          }
          "customize", "char", "design" -> {
            isCustomizationDialogOpen = true
            addLog("Opening Character Design & Account Setup panel...", 0xFFFFEE33)
          }
          "settings", "graphics", "plugin", "config" -> {
            isSettingsModalOpen = true
            addLog("Opening Plugin & Display Settings Modal...", 0xFFFFEE33)
          }
          "items", "itemdb", "database", "compendium" -> {
            isItemsDatabaseOpen = true
            addLog("Opening In-Game Items Database & Compendium...", 0xFFFFEE33)
          }
          "tutorial" -> {
            onUpdateTutorialStep(1, false)
            addLog("Resetting tutorial to Step 1: Starter Isle!", 0xFFFFEE33)
          }
          else -> {
            val parts = cmd.split("\\s+".toRegex())
            if (parts.size >= 3 && (parts[0].equals("setlevel", ignoreCase = true) || parts[0].equals("lvl", ignoreCase = true))) {
              val skillQuery = parts[1]
              val targetLevel = (parts[2].toIntOrNull() ?: 1).coerceIn(1, 99)
              val matchedDef = SkillsConfig.SKILLS.find { it.name.equals(skillQuery, ignoreCase = true) || it.id.equals(skillQuery, ignoreCase = true) }
              if (matchedDef != null) {
                onSetSkillLevel(matchedDef.name, targetLevel)
                addLog("Debug: Set ${matchedDef.name} level to $targetLevel.", 0xFFFFEE33)
              } else {
                addLog("Unknown skill: $skillQuery", 0xFFFF4444)
              }
            } else {
              addLog("Unknown command: $rawCmd", 0xFFFF4444)
            }
          }
        }
      },
      onBroadcastChatMessage = { msg ->
        onBroadcast(msg)
        addLog("[You]: $msg", 0xFFFFEE33)
      },
      onPerformEmote = { emote ->
        activeEmote = emote
        coroutineScope.launch {
          kotlinx.coroutines.delay(4000L)
          if (activeEmote == emote) {
            activeEmote = null
          }
        }
      },
      onOpenSettingsModal = { isSettingsModalOpen = true },
      gameViewport = {
        // Center 2.5D Isometric World Canvas
        TileWorldCanvas(
          modifier = Modifier.fillMaxSize(),
          theme = selectedTheme,
          characterClass = player?.characterClass ?: "Warrior",
          characterGender = player?.gender ?: "Male",
          tutorialTargetTile = if (!isTutorialCompleted && selectedTheme == WorldTheme.STARTER_ISLE) {
            val s = TutorialConfig.getStep(currentTutorialStep)
            if (s.targetTileX != null && s.targetTileY != null) Pair(s.targetTileX, s.targetTileY) else null
          } else null,
          weaponType = if (weaponId.contains("bow")) "bow" else if (weaponId.contains("godsword")) "godsword" else "scythe",
          activePrayer = activePrayer,
          isSkulled = selectedTheme == WorldTheme.EDGEVILLE_WILDERNESS,
          playerHpPercent = playerHp.toFloat() / playerMaxHp.toFloat(),
          playerCombatLevel = com.example.ui.components.calculateGameCombatLevel(skills),
          equippedItems = equippedItems,
          entities = dynamicEntities,
          worldGroundItems = groundItemsState,
          markedTiles = markedTilesState,
          showTrueTile = showTrueTile,
          remotePlayers = activeZoneRemotePlayers,
          onInspectRemotePlayer = { inspectingPlayer = it },
          activeEmote = activeEmote,
          gameTick = gameTick,
          isRunning = isRunActive,
          runEnergy = runEnergy,
          externalHitsplats = externalHitsplats,
          initialPlayerX = if (isMatchingThemeSaved && initialXFromPref >= 0) initialXFromPref else null,
          initialPlayerY = if (isMatchingThemeSaved && initialYFromPref >= 0) initialYFromPref else null,
          onRunEnergyChanged = { runEnergy = it },
          onRunToggle = { isRunActive = it },
          isGathering = activeSkillingTarget != null,
          gatheringType = activeSkillingTarget?.type ?: activeSkillingTarget?.id ?: "",
          onPlayerTileChanged = { tx, ty ->
            if (selectedTheme == WorldTheme.EDGEVILLE_WILDERNESS) {
              if (ty < 10 && playerCurrentTileY >= 10) {
                addLog("You jump north over the Outlands Ditch. Danger! You have entered Outlands Level ${10 - ty}.", 0xFFFF1744)
              } else if (ty >= 10 && playerCurrentTileY < 10) {
                addLog("You jump south over the Outlands Ditch into safe territory.", 0xFF81C784)
              }
            }
            playerCurrentTileX = tx
            playerCurrentTileY = ty
          },
          onTileClicked = { tx, ty ->
            currentCombatTarget = null
            activeSkillingTarget = null
            addLog(if (isRunActive && runEnergy > 0) "Ran to tile ($tx, $ty)" else "Walked to tile ($tx, $ty)", 0xFFFFFFFF)
          },
          onOpenContextMenu = { tx, ty, entity ->
            currentMenuTarget = WorldMenuTarget(tx, ty, entity)
          },
          onHoverAction = { currentHoverAction = it },
          onPickupGroundItem = { gItem ->
            val isStackable = gItem.itemId == "coins" || gItem.itemId == "blood_money" ||
                gItem.itemId == "dragon_arrows" || gItem.itemId == "feathers" || gItem.itemId.contains("rune")
            val isAlreadyInInv = inventory.any { it.itemId == gItem.itemId }
            val occupiedSlots = inventory.map { it.slotIndex }.toSet()
            val hasEmptySlot = (0 until 28).any { it !in occupiedSlots }

            if (!isStackable && !hasEmptySlot && !isAlreadyInInv) {
              addLog("Your inventory is too full to hold any more items.", 0xFFFF4444)
            } else {
              onRewardItem(gItem.itemId, gItem.qty)
              groundItemsState.remove(gItem)
              val formattedCoins = java.text.NumberFormat.getNumberInstance(java.util.Locale.US).format(gItem.valueCoins)
              if (gItem.isValuable || gItem.valueCoins >= 100_000L) {
                addLog("Valuable drop: ${gItem.name} ($formattedCoins GP) added to inventory!", 0xFF00E676)
              } else {
                val qtySuffix = if (gItem.qty > 1) " x${gItem.qty}" else ""
                addLog("You picked up: ${gItem.name}$qtySuffix.", 0xFFFFFFFF)
              }
            }
          },
          onEntityClicked = onEntityClickedLabel@ { entity ->
            val resDef = GameConfig.RESOURCES[entity.type] ?: GameConfig.RESOURCES[entity.id]
            if (resDef != null) {
              activeSkillingTarget = entity
              currentCombatTarget = null
              val msg = when (resDef.skillName) {
                "Woodcutting" -> "You swing your axe at the tree..."
                "Mining" -> "You swing your pickaxe at the rock..."
                "Fishing" -> "You cast your net/rod into the water..."
                else -> "You start gathering..."
              }
              addLog(msg, 0xFFFFFFFF)
              return@onEntityClickedLabel
            }

            when (entity.type) {
              "boss" -> {
                if (entity.currentHp > 0) {
                  currentCombatTarget = entity
                  activeSkillingTarget = null
                  addLog("Engaging in combat with ${entity.name} (level-${entity.combatLevel})!", 0xFFFFEE33)
                } else {
                  addLog("${entity.name} is already defeated. It will respawn shortly.", 0xFF9E9E9E)
                }
              }
              "yew_tree", "dead_tree" -> {
                activeSkillingTarget = entity
                currentCombatTarget = null
                addLog("You swing your axe at the ${entity.name.lowercase()}...", 0xFFFFFFFF)
              }
              "tree_stump", "stump" -> {
                addLog("The tree has been chopped down. Wait for it to regrow.", 0xFFBCAAA4)
              }
              "manite_rock", "runite_rock", "coal_rock" -> {
                activeSkillingTarget = entity
                currentCombatTarget = null
                addLog("You swing your pickaxe at the ${entity.name.lowercase()}...", 0xFFFFFFFF)
              }
              "empty_rock" -> {
                addLog("There is currently no ore left in this rock.", 0xFFB0BEC5)
              }
              "fishing_spot" -> {
                activeSkillingTarget = entity
                currentCombatTarget = null
                addLog("You cast your net into the rushing waters...", 0xFF00E5FF)
              }
              "spirit_tree" -> {
                addLog("The Spirit Tree whispers ancient secrets of the gnome realm.", 0xFF81C784)
              }
              "water_fountain" -> {
                playerHp = (playerHp + 5).coerceAtMost(playerMaxHp)
                onUpdateVitals(playerHp, playerPrayer, specEnergy)
                addLog("You drink from the Grand Fountain. Refreshed! (+5 HP)", 0xFF00E5FF)
              }
              "flowerbed" -> {
                addLog("The vibrant flowers give off a wonderful sweet fragrance.", 0xFFFF80AB)
              }
              "teleport_obelisk" -> {
                addLog("You activate the ancient obelisk! Arcane runes flare to life.", 0xFFE040FB)
              }
              "furnace" -> {
                isFurnaceOpen = true
                addLog("Furnace accessed. Ready to smelt ores or cook food.", 0xFFFF9100)
              }
              "anvil" -> {
                isAnvilOpen = true
                addLog("Smithing Anvil accessed. Ready to hammer bars into armor.", 0xFFB0BEC5)
              }
              "spinning_wheel" -> {
                isSpinningWheelOpen = true
                addLog("Spinning wheel accessed. Spin flax into bowstrings.", 0xFFFF9100)
              }
              "flax_plant", "flax" -> {
                onRewardItem("flax", 1L)
                addLog("You pick some flax from the northern fields.", 0xFF81C784)
              }
              "npc_shopkeeper_smithing" -> {
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Haf (Blacksmith)",
                  portraitEmoji = "⚒️",
                  subtitle = "Greetings! I am Haf, the master smith of Brindle. Need smithing supplies or looking for work?",
                  options = listOf(
                    "Open Smithing Shop" to {
                      shopNameState = "Haf's Smithing Emporium"
                      shopItemsState = listOf(
                        com.example.ui.components.ShopItemInfo("copper_ore", costGp = 12L),
                        com.example.ui.components.ShopItemInfo("tin_ore", costGp = 12L),
                        com.example.ui.components.ShopItemInfo("iron_ore", costGp = 35L),
                        com.example.ui.components.ShopItemInfo("coal_ore", costGp = 60L),
                        com.example.ui.components.ShopItemInfo("bronze_bar", costGp = 35L),
                        com.example.ui.components.ShopItemInfo("iron_bar", costGp = 80L),
                        com.example.ui.components.ShopItemInfo("steel_bar", costGp = 180L),
                        com.example.ui.components.ShopItemInfo("hammer", costGp = 10L)
                      )
                      isShopOpen = true
                      activeNpcDialog = null
                    },
                    "Complete 'The Blacksmith's Order' Quest" to {
                      val bronzeBarsCount = inventory.filter { it.itemId == "bronze_bar" }.sumOf { it.amount.toInt() }
                      val hasPlatebody = inventory.any { it.itemId == "bronze_platebody" }
                      val arrowShaftsCount = inventory.filter { it.itemId == "arrow_shafts" }.sumOf { it.amount.toInt() }

                      if (bronzeBarsCount >= 5 && hasPlatebody && arrowShaftsCount >= 15) {
                        onTakeItem("bronze_bar", 5L)
                        onTakeItem("bronze_platebody", 1L)
                        onTakeItem("arrow_shafts", 15L)
                        onRewardItem("coins", 1000L)
                        onAddXp("Smithing", 500L)
                        onAddXp("Fletching", 200L)
                        questProgressMap["blacksmiths_order"] = PlayerQuestProgress("blacksmiths_order", QuestState.COMPLETED, 2)
                        activeCompletedQuest = QuestCatalog.BLACKSMITHS_ORDER
                        addLog("🎉 You completed 'The Blacksmith's Order'! (+500 Smithing XP, +200 Fletching XP, 1,000 Coins, +1 QP)", 0xFF00FF00)
                      } else {
                        addLog("⚒️ Haf: You still need 5x Bronze Bars, 1x Bronze Platebody, and 15x Arrow Shafts to complete the order!", 0xFFFF5252)
                      }
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "npc_tanner" -> {
                val hidesCount = inventory.filter { it.itemId == "cowhide" }.sumOf { it.amount.toInt() }
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Ellis (Tanner)",
                  portraitEmoji = "📜",
                  subtitle = "Greetings! I can tan your raw cowhides into soft crafting leather for 1 coin each. You currently have $hidesCount cowhide(s).",
                  options = listOf(
                    "Tan all cowhides (1 GP each)" to {
                      val coinsCount = inventory.filter { it.itemId == "coins" }.sumOf { it.amount }
                      val toTan = minOf(hidesCount, coinsCount.toInt())
                      if (toTan > 0) {
                        onTakeItem("cowhide", toTan.toLong())
                        onTakeItem("coins", toTan.toLong())
                        onRewardItem("leather", toTan.toLong())
                        addLog("📜 Ellis tans $toTan cowhide(s) into soft crafting leather!", 0xFF81C784)
                      } else {
                        addLog("📜 You need cowhides and coins (1 GP per hide) to tan leather!", 0xFFFF5252)
                      }
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "bones" -> {
                onAddXp("Prayer", 72L)
                playerPrayer = (playerPrayer + 2).coerceAtMost(playerMaxPrayer)
                onUpdateVitals(playerHp, playerPrayer, specEnergy)
                addLog("You bury the bones. The gods are pleased. (+72 Prayer XP)", 0xFF00E5FF)
              }
              "altar" -> {
                isChaosAltarOpen = true
                addLog("Chaos Altar accessed. Ready to recharge or offer bones.", 0xFFFFEE33)
              }
              "npc_duradel" -> {
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Master Vanya",
                  portraitEmoji = "💀",
                  subtitle = "Greetings, warrior! I am Master Vanya, the master of Slayer. Are you seeking a deadly task in the depths of the Outlands or Boss Lairs?",
                  options = listOf(
                    "Assign me a Boss Slayer task" to {
                      onAddXp("Slayer", 500L)
                      addLog("🗡️ Master Vanya: Assigned task to slay 5 Outlands Bosses! (+500 Slayer XP)", 0xFFFFD700)
                      activeNpcDialog = null
                    },
                    "Check Slayer Streak (240 Completed)" to {
                      addLog("🗡️ Master Vanya: You have completed 240 tasks in a row! You hold 1,450 Slayer points.", 0xFF00E5FF)
                      activeNpcDialog = null
                    },
                    "Claim Slayer Rewards (+250 Pts)" to {
                      addLog("✨ Master Vanya: Granted 250 bonus Slayer reward points!", 0xFF00E676)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "npc_wise_old_man" -> {
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Eldritch Sage",
                  portraitEmoji = "🧙",
                  subtitle = "Ah, young adventurer! I have travelled every corner of Eldara in my youth. What wisdom do you seek?",
                  options = listOf(
                    "Tell me about the Outlands Ditch" to {
                      addLog("🧙 Eldritch Sage: Crossing north past the ditch enters full PvP territory. Keep your Protect Item prayer ready!", 0xFFFFEE33)
                      activeNpcDialog = null
                    },
                    "Receive Ancient Blessing (+Max Prayer)" to {
                      playerPrayer = playerMaxPrayer
                      onUpdateVitals(playerHp, playerPrayer, specEnergy)
                      addLog("✨ Eldritch Sage: Chanted an ancient prayer! Your prayer points are fully restored!", 0xFF00E5FF)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "npc_town_crier" -> {
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Herald",
                  portraitEmoji = "📢",
                  subtitle = "Hear ye, hear ye! Market prices are soaring, and dangerous beasts lurk north of Border Outpost!",
                  options = listOf(
                    "Open Market" to {
                      isGrandExchangeOpen = true
                      activeNpcDialog = null
                    },
                    "Outlands Rules" to {
                      addLog("📢 Herald: Beware of skulled players in the deep Outlands!", 0xFFFF5252)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "npc_banker", "bank_chest", "bank_booth", "npc_banker_catherby", "npc_banker_draynor", "npc_banker_karamja", "npc_banker_ardougne" -> {
                if (entity.id == "ge_clerk") {
                  isGrandExchangeOpen = true
                  addLog("Market opened. Welcome to the Central Market!", 0xFFFFEE33)
                } else {
                  activeNpcDialog = GameNpcDialogData(
                    npcName = entity.name,
                    portraitEmoji = "🧑‍💼",
                    subtitle = "Welcome to the Bank! How may I assist with your vault today?",
                    options = listOf(
                      "Open Bank Vault" to {
                        isBankOpen = true
                        activeNpcDialog = null
                      },
                      "Deposit All Items" to {
                        addLog("${entity.name}: Deposited all items into your secure bank vault.", 0xFF81C784)
                        activeNpcDialog = null
                      },
                      "Goodbye" to { activeNpcDialog = null }
                    )
                  )
                }
              }
              "baker_stall" -> {
                onRewardItem("cake", 1L)
                onAddXp("Thieving", 24L)
                addLog("🥖 You steal a freshly baked cake from the Baker's Stall! (+24 Thieving XP)", 0xFF81C784)
              }
              "silk_stall" -> {
                onRewardItem("silk", 1L)
                onAddXp("Thieving", 48L)
                addLog("🧣 You steal a bolt of fine silk from the Silk Stall! (+48 Thieving XP)", 0xFF81C784)
              }
              "silver_stall" -> {
                onRewardItem("silver_ore", 1L)
                onAddXp("Thieving", 80L)
                addLog("🪙 You steal a chunk of silver from the Silver Stall! (+80 Thieving XP)", 0xFF81C784)
              }
              "gem_stall" -> {
                onRewardItem("uncut_ruby", 1L)
                onAddXp("Thieving", 160L)
                addLog("💎 You swiftly steal an uncut ruby from the Gem Stall! (+160 Thieving XP)", 0xFF81C784)
              }
              "seed_stall" -> {
                onRewardItem("ranarr_seed", 1L)
                onAddXp("Thieving", 35L)
                addLog("🌱 You steal valuable seeds from the Market Stall! (+35 Thieving XP)", 0xFF81C784)
              }
              "banana_tree" -> {
                onRewardItem("banana", 1L)
                addLog("🍌 You pick a ripe banana from the plantation tree.", 0xFF81C784)
              }
              "church_altar", "holy_altar" -> {
                playerPrayer = playerMaxPrayer
                onUpdateVitals(playerHp, playerPrayer, specEnergy)
                addLog("✨ You pray at the sacred altar. Your Prayer points are fully recharged!", 0xFF00E5FF)
                com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.ALTAR_PRAY)
                if (!isTutorialCompleted && currentTutorialStep == 7) {
                  handlePerformTutorialStep(7)
                }
              }
              "npc_master_farmer" -> {
                onRewardItem("ranarr_seed", 1L)
                onAddXp("Thieving", 43L)
                addLog("👨‍🌾 You pickpocket the Master Farmer! (+43 Thieving XP, +1 Ranarr seed)", 0xFF81C784)
              }
              "npc_knight_ardougne" -> {
                onRewardItem("coins", 50L)
                onAddXp("Thieving", 84L)
                addLog("⚔️ You pickpocket the Knight of Silverglade! (+84 Thieving XP, +50 Coins)", 0xFF81C784)
              }
              "npc_customs_officer" -> {
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Customs Officer",
                  portraitEmoji = "👮",
                  subtitle = "Boarding the ferry between Port Solaria and Isle of Zandur? Make sure you have no contraband bananas or rum!",
                  options = listOf(
                    "Board ferry to Port Solaria (-30 GP)" to {
                      selectedTheme = WorldTheme.LUMBRIDGE
                      addLog("👮 Sailing back to mainland Port Solaria & Aethelgard.", 0xFF00E5FF)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "loot_coins" -> {
                addLog("You pick up the coins.", 0xFFFFEE33)
              }
              "wooden_fence" -> {
                addLog("A sturdy wooden fence borders the perimeter.", 0xFF8D6E63)
              }
              "npc_guide" -> {
                if (!isTutorialCompleted && selectedTheme == WorldTheme.STARTER_ISLE) {
                  val line = TutorialConfig.getGuideDialogue(currentTutorialStep, isMidStep = true, lastLine = lastGuideSpeech)
                  lastGuideSpeech = line
                  val currentStepDef = TutorialConfig.getStep(currentTutorialStep)

                  // Automatically grant any missing tool for current step
                  currentStepDef.requiredTools.forEach { (toolId, qty) ->
                    if (inventory.none { it.itemId == toolId } && equippedItems.none { it.itemId == toolId }) {
                      onRewardItem(toolId, qty)
                      addLog("🎒 The Guide hands you a replacement ${GameCatalog.getItem(toolId).name}.", 0xFF81C784)
                    }
                  }

                  val opts = mutableListOf<Pair<String, () -> Unit>>()
                  if (currentTutorialStep == 0) {
                    opts.add("Customize Appearance & Mode" to {
                      activeNpcDialog = null
                      isCustomizationDialogOpen = true
                    })
                  }
                  if (currentTutorialStep == 8) {
                    opts.add("Set sail for Mainland (Aethelgard Keep)" to {
                      activeNpcDialog = null
                      handleCompleteTutorial()
                    })
                  }
                  opts.add("Remind me of my objective" to {
                    addLog("👉 Objective (${currentStepDef.title}): ${currentStepDef.instruction}", 0xFF00E5FF)
                    activeNpcDialog = null
                  })
                  opts.add("Goodbye" to { activeNpcDialog = null })

                  activeNpcDialog = GameNpcDialogData(
                    npcName = "Starter Isle Guide",
                    portraitEmoji = "🧙",
                    subtitle = line,
                    options = opts
                  )
                } else {
                  activeNpcDialog = GameNpcDialogData(
                    npcName = "Aethelgard Guide",
                    portraitEmoji = "🧙",
                    subtitle = "Greetings, traveler! Welcome to Eldorath. I can give you a starter gift, teleport you, or heal you up!",
                    options = listOf(
                      "Receive Starter Gift (+5K GP)" to {
                        onRewardItem("coins", 5000L)
                        addLog("🧙 Aethelgard Guide: Enjoy this starter coin purse!", 0xFF00E5FF)
                        activeNpcDialog = null
                      },
                      "Teleport to Ravenspire" to {
                        selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
                        addLog("🧙 Aethelgard Guide: Safe travels, young hero!", 0xFF00E5FF)
                        activeNpcDialog = null
                      },
                      "Goodbye" to { activeNpcDialog = null }
                    )
                  )
                }
              }
              "npc_fishing_tutor" -> {
                val tip = TutorialConfig.FISHING_TUTOR_TIPS.random()
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Fishing Tutor",
                  portraitEmoji = "🎣",
                  subtitle = tip,
                  options = listOf(
                    "Ask for another tip" to {
                      addLog(TutorialConfig.FISHING_TUTOR_TIPS.random(), 0xFF81C784)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "npc_combat_tutor" -> {
                val tip = TutorialConfig.COMBAT_TUTOR_TIPS.random()
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Combat Tutor",
                  portraitEmoji = "⚔️",
                  subtitle = tip,
                  options = listOf(
                    "Explain Auto-Retaliate" to {
                      addLog("⚔️ Combat Tutor: Turn on Auto-Retaliate to strike back automatically when attacked!", 0xFF81C784)
                      activeNpcDialog = null
                    },
                    "Explain Attack Styles" to {
                      addLog("⚔️ Combat Tutor: Accurate trains Attack, Aggressive trains Strength, and Defensive trains Defence!", 0xFF81C784)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "dock_landmark" -> {
                if (!isTutorialCompleted && currentTutorialStep == 8) {
                  activeNpcDialog = GameNpcDialogData(
                    npcName = "Ferry Captain",
                    portraitEmoji = "⚓",
                    subtitle = "All aboard! The ferry is prepared to embark for the mainland town of Brindle. Are you ready to depart?",
                    options = listOf(
                      "Set sail to Brindle" to {
                        activeNpcDialog = null
                        handleCompleteTutorial()
                      },
                      "Stay here a bit longer" to { activeNpcDialog = null }
                    )
                  )
                } else if (!isTutorialCompleted) {
                  addLog("⚓ Departure Dock: Complete your training with the Guide before boarding the ferry to Brindle.", 0xFFFFEE33)
                } else {
                  addLog("⚓ Departure Dock: The sea breeze blows gently against the moored ferry.", 0xFF00E5FF)
                }
              }
              "npc_shop_aubury" -> {
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Aubury",
                  portraitEmoji = "🧙",
                  subtitle = "Do you want to buy some runes or teleport to the Essence Mine?",
                  options = listOf(
                    "Trade Aubury's Rune Shop" to {
                      shopNameState = "Aubury's Rune Shop"
                      shopItemsState = listOf(
                        com.example.ui.components.ShopItemInfo("air_mana", costGp = 4L),
                        com.example.ui.components.ShopItemInfo("water_mana", costGp = 4L),
                        com.example.ui.components.ShopItemInfo("earth_mana", costGp = 4L),
                        com.example.ui.components.ShopItemInfo("fire_mana", costGp = 4L),
                        com.example.ui.components.ShopItemInfo("mind_mana", costGp = 3L),
                        com.example.ui.components.ShopItemInfo("death_mana", costGp = 180L),
                        com.example.ui.components.ShopItemInfo("blood_mana", costGp = 250L)
                      )
                      isShopOpen = true
                      activeNpcDialog = null
                    },
                    "Teleport to Essence Mine (+250 Runecraft XP)" to {
                      onAddXp("Runecraft", 250L)
                      addLog("🧙 Aubury teleports you to the Essence Mine! (+250 Runecraft XP)", 0xFFE040FB)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "npc_sir_tiffy" -> {
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Sir Tiffy Cashien",
                  portraitEmoji = "👴",
                  subtitle = "Spiffing afternoon, old chap! We White Knights stand ready to defend Sunwatch Citadel. Seeking a chivalrous assignment?",
                  options = listOf(
                    "Receive Knightly Blessing (+Attack/Strength XP)" to {
                      onAddXp("Attack", 1000L)
                      onAddXp("Strength", 1000L)
                      addLog("👴 Sir Tiffy: Splendid! Train hard, old sport! (+1,000 Attack & Strength XP)", 0xFF81C784)
                      activeNpcDialog = null
                    },
                    "Claim White Knight Sword" to {
                      onRewardItem("white_knight_sword", 1L)
                      addLog("👴 Sir Tiffy hands you a commemorative White Sword!", 0xFF00E5FF)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "npc_shop_shantay" -> {
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Shantay",
                  portraitEmoji = "👳",
                  subtitle = "You must buy a Shantay Pass to enter the desert sands. Very dangerous! Water skins are highly recommended.",
                  options = listOf(
                    "Trade Shantay's Desert Store" to {
                      shopNameState = "Shantay Desert Store"
                      shopItemsState = listOf(
                        com.example.ui.components.ShopItemInfo("shantay_pass", costGp = 5L),
                        com.example.ui.components.ShopItemInfo("waterskin_4", costGp = 25L),
                        com.example.ui.components.ShopItemInfo("bronze_dagger", costGp = 10L),
                        com.example.ui.components.ShopItemInfo("shortbow", costGp = 150L),
                        com.example.ui.components.ShopItemInfo("bronze_arrow", costGp = 2L),
                        com.example.ui.components.ShopItemInfo("lobster", costGp = 150L)
                      )
                      isShopOpen = true
                      activeNpcDialog = null
                    },
                    "Buy Desert Shantay Pass (-5 GP)" to {
                      onRewardItem("coins", -5L)
                      onRewardItem("shantay_pass", 1L)
                      addLog("👳 Shantay sells you a Shantay Pass.", 0xFF81C784)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
            }
          }
        )
      }
    )

    // Starter Isle Progress & Guidance Overlay
    if (!isTutorialCompleted) {
      TutorialIslandOverlay(
        currentStep = currentTutorialStep,
        isTutorialCompleted = isTutorialCompleted,
        onOpenCharacterDesign = { isCustomizationDialogOpen = true },
        onPerformTutorialStep = handlePerformTutorialStep,
        onSkipTutorial = handleSkipTutorial,
        modifier = Modifier.align(Alignment.TopCenter)
      )
    }

    // Plugin Active Buffs Bar Overlay (Top Left)
    BuffBar(
      isFrozen = (frozenEntityId != null),
      isPrayerActive = (activePrayer != OverheadPrayer.NONE),
      modifier = Modifier
        .align(Alignment.TopStart)
        .padding(top = 42.dp, start = 8.dp)
    )

    // Plugin Clue Scroll Helper Overlay (Top-Left under Buff Bar)
    if (activeClueRiddle != null) {
      val destinationText = when (activeClueTargetNpcType) {
        "npc_wise_old_man" -> "Elder Sage (Border Town)"
        "npc_shop_aubury" -> "Arcane Elrik (Ironspire)"
        "npc_sir_tiffy" -> "Sir Alistair (Whitefall Park)"
        "npc_duradel" -> "Master Vanya (Border Town)"
        else -> "Unknown Destination"
      }
      val solutionText = when (activeClueTargetNpcType) {
        "npc_wise_old_man" -> "Right-click Elder Sage and select 'Blessing' or Speak to Elder Sage!"
        "npc_shop_aubury" -> "Right-click Arcane Elrik and select 'Trade' or Speak to Arcane Elrik!"
        "npc_sir_tiffy" -> "Right-click Sir Alistair and select 'Receive Blessing' or Speak to Sir Alistair!"
        "npc_duradel" -> "Right-click Master Vanya and select 'Get-task' or Speak to Master Vanya!"
        else -> "Speak to the target NPC"
      }

      Box(
        modifier = Modifier
          .align(Alignment.TopStart)
          .padding(top = 100.dp, start = 8.dp)
          .width(260.dp)
          .clip(RoundedCornerShape(6.dp))
          .background(Color(0xE01E293B)) // Semitransparent Plugin deep slate blue/black
          .border(1.5.dp, Color(0xFF00E5FF), RoundedCornerShape(6.dp)) // Plugin active cyan glow
          .padding(8.dp)
      ) {
        Column(
          verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Text(
              text = "🛡️ System • Clue Helper",
              color = Color(0xFF00E5FF),
              fontSize = 11.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
            IconButton(
              onClick = {
                activeClueRiddle = null
                activeClueTargetNpcType = null
                addLog("Clue Helper dismissed.", 0xFF9E9E9E)
              },
              modifier = Modifier.size(16.dp)
            ) {
              Icon(Icons.Default.Close, contentDescription = "Dismiss Helper", tint = Color(0xFFFF5252), modifier = Modifier.size(12.dp))
            }
          }

          Box(modifier = Modifier.fillMaxWidth().height(1.dp).background(Color(0xFF334155)))

          Text(
            text = activeClueRiddle ?: "",
            color = GameTextParchment,
            fontSize = 9.5.sp,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis
          )

          Box(modifier = Modifier.fillMaxWidth().height(1.dp).background(Color(0xFF334155)))

          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            Text(
              text = "📍 Target:",
              color = GameYellow,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
            Text(
              text = destinationText,
              color = Color.White,
              fontSize = 9.sp,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
          }

          Row(
            verticalAlignment = Alignment.Top,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            Text(
              text = "💡 Solution:",
              color = GameYellow,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
            Text(
              text = solutionText,
              color = Color(0xFFE0E0E0),
              fontSize = 8.5.sp,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle,
              lineHeight = 11.sp
            )
          }
        }
      }
    }

    // Plugin Boss / Monster Health Bar & Real-Time DPS Overlay (Top Center / Left) - Combat Targets Only!
    val activeCombatEntity = currentCombatTarget
    if (activeCombatEntity != null && (activeCombatEntity.type == "boss" || activeCombatEntity.type == "npc_combat" || activeCombatEntity.combatLevel > 0) && !activeCombatEntity.name.contains("tree", ignoreCase = true) && !activeCombatEntity.name.contains("rock", ignoreCase = true) && !activeCombatEntity.name.contains("ore", ignoreCase = true)) {
      DpsOverlay(
        targetName = activeCombatEntity.name,
        targetLevel = if (activeCombatEntity.type == "boss") 725 else 126,
        currentHp = activeCombatEntity.currentHp,
        maxHp = activeCombatEntity.maxHp,
        dps = 18.6f,
        maxHit = 48,
        accuracyPercent = 84.5f,
        sessionDamage = 1850L,
        killCount = 14,
        onCloseTarget = { currentCombatTarget = null },
        modifier = Modifier
          .align(Alignment.TopCenter)
          .padding(top = 8.dp)
      )
    }

    // Floating Top-Right Display Settings Cog Button (⚙️)
    Box(
      modifier = Modifier
        .align(Alignment.TopEnd)
        .padding(top = 8.dp, end = 8.dp)
        .size(34.dp)
        .clip(CircleShape)
        .background(Brush.verticalGradient(listOf(Color(0xFF1E2B3C), Color(0xFF131C28))))
        .border(1.5.dp, GameBorderGold, CircleShape)
        .clickable { isSettingsModalOpen = true }
        .testTag("display_settings_cog_button"),
      contentAlignment = Alignment.Center
    ) {
      Text(text = "⚙️", fontSize = 17.sp)
    }

  // 6. Authentic Classic "Choose Option" Context Menu Dialog
  currentMenuTarget?.let { target ->
    val menuActions = mutableListOf<ChooseOptionAction>()

    // Ground items on targeted tile
    val itemsOnTile = groundItemsState.filter { it.tileX == target.tileX && it.tileY == target.tileY }
    itemsOnTile.forEach { gItem ->
      val itemColor = when {
        gItem.isBeam || gItem.valueCoins >= 5_000_000L -> Color(0xFFE040FB)
        gItem.valueCoins >= 100_000L -> Color(0xFFFF9100)
        gItem.valueCoins >= 10_000L -> Color(0xFFFFD700)
        else -> GameGreen
      }
      menuActions.add(
        ChooseOptionAction(
          actionName = "Take",
          targetName = if (gItem.qty > 1) "${gItem.name} (${gItem.qty})" else gItem.name,
          targetColor = itemColor
        ) {
          currentMenuTarget = null
          val isStackable = gItem.itemId == "coins" || gItem.itemId == "blood_money" ||
              gItem.itemId == "dragon_arrows" || gItem.itemId == "feathers" || gItem.itemId.contains("rune")
          val isAlreadyInInv = inventory.any { it.itemId == gItem.itemId }
          val occupiedSlots = inventory.map { it.slotIndex }.toSet()
          val hasEmptySlot = (0 until 28).any { it !in occupiedSlots }

          if (!isStackable && !hasEmptySlot && !isAlreadyInInv) {
            addLog("Your inventory is too full to hold any more items.", 0xFFFF4444)
          } else {
            onRewardItem(gItem.itemId, gItem.qty)
            groundItemsState.remove(gItem)
            val formattedCoins = java.text.NumberFormat.getNumberInstance(java.util.Locale.US).format(gItem.valueCoins)
            if (gItem.isValuable || gItem.valueCoins >= 100_000L) {
              addLog("Valuable drop: ${gItem.name} ($formattedCoins GP) added to inventory!", 0xFF00E676)
            } else {
              val qtySuffix = if (gItem.qty > 1) " x${gItem.qty}" else ""
              addLog("You picked up: ${gItem.name}$qtySuffix.", 0xFFFFFFFF)
            }
          }
        }
      )
      menuActions.add(
        ChooseOptionAction(
          actionName = "Examine",
          targetName = gItem.name,
          targetColor = GameCyan
        ) {
          currentMenuTarget = null
          val itemDef = GameCatalog.getItem(gItem.itemId)
          val examineText = itemDef.examine.ifBlank { "It's a ${gItem.name}." }
          val formattedCoins = java.text.NumberFormat.getNumberInstance(java.util.Locale.US).format(gItem.valueCoins)
          addLog("$examineText (Value: $formattedCoins GP)", 0xFFB0BEC5)
        }
      )
    }

    target.entity?.let { entity ->
      val resDef = GameConfig.RESOURCES[entity.type] ?: GameConfig.RESOURCES[entity.id]
      if (resDef != null) {
        menuActions.add(
          ChooseOptionAction(
            actionName = resDef.actionName,
            targetName = entity.name,
            targetColor = when (resDef.skillName) {
              "Woodcutting" -> GameGreen
              "Mining" -> GameCyan
              "Fishing" -> Color(0xFF00E5FF)
              else -> GameCyan
            }
          ) {
            currentMenuTarget = null
            activeSkillingTarget = entity
            currentCombatTarget = null
          }
        )
      }

      when (entity.type) {
        "boss" -> {
          val relativeLevelColor = getRelativeCombatLevelColor(entity.combatLevel, 126)
          menuActions.add(
            ChooseOptionAction(
              actionName = "Attack",
              targetName = "${entity.name} (level-${entity.combatLevel})",
              targetColor = relativeLevelColor
            ) {
              currentMenuTarget = null
              if (entity.currentHp > 0) {
                currentCombatTarget = entity
                activeSkillingTarget = null
                addLog("Engaging in combat with ${entity.name} (level-${entity.combatLevel})!", 0xFFFFEE33)
              } else {
                addLog("${entity.name} is already defeated. It will respawn shortly.", 0xFF9E9E9E)
              }
            }
          )
          menuActions.add(
            ChooseOptionAction(
              actionName = "Cast Ice Barrage",
              targetName = entity.name,
              targetColor = GameCyan
            ) {
              currentMenuTarget = null
              frozenEntityId = entity.id
              addLog("❄️ Cast Ice Barrage! ${entity.name} is frozen solid for 20 seconds!", 0xFF00E5FF)
            }
          )
        }
        "yew_tree" -> {
          menuActions.add(
            ChooseOptionAction(
              actionName = "Chop down",
              targetName = entity.name,
              targetColor = GameGreen
            ) {
              currentMenuTarget = null
              onAddXp("Woodcutting", 175L)
              addLog("You cut some yew logs! (+175 Woodcutting XP)", 0xFF00E676)
            }
          )
        }
        "manite_rock", "runite_rock" -> {
          menuActions.add(
            ChooseOptionAction(
              actionName = "Mine",
              targetName = entity.name,
              targetColor = Color(0xFFFF80AB)
            ) {
              currentMenuTarget = null
              onAddXp("Mining", 125L)
              addLog("You mine some manite ore! (+125 Mining XP)", 0xFFFF4081)
            }
          )
        }
        "altar", "holy_altar", "church_altar" -> {
          menuActions.add(
            ChooseOptionAction(
              actionName = "Pray-at",
              targetName = entity.name,
              targetColor = GamePrayerCyan
            ) {
              currentMenuTarget = null
              playerPrayer = playerMaxPrayer
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              addLog("Your prayer points have been restored to $playerMaxPrayer!", 0xFF00ACC1)
              com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.ALTAR_PRAY)
              if (!isTutorialCompleted && currentTutorialStep == 7) {
                handlePerformTutorialStep(7)
              }
            }
          )
        }
        "bank_chest" -> {
          menuActions.add(
            ChooseOptionAction(
              actionName = "Open",
              targetName = entity.name,
              targetColor = GameYellow
            ) {
              currentMenuTarget = null
              isBankOpen = true
              addLog("Bank chest opened. Welcome to Eldorath Vault!", 0xFFFFD700)
            }
          )
        }
        "loot_coins" -> {
          menuActions.add(
            ChooseOptionAction(
              actionName = "Take",
              targetName = entity.name,
              targetColor = GameOrange
            ) {
              currentMenuTarget = null
              addLog("You pick up the loot from the ground! (+150,000 GP)", 0xFFFFD700)
            }
          )
        }
        "npc_duradel" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Talk-to", targetName = "Master Vanya", targetColor = GameYellow) {
              currentMenuTarget = null
              activeNpcDialog = GameNpcDialogData(
                npcName = "Master Vanya",
                portraitEmoji = "💀",
                subtitle = "Greetings, warrior! I am Master Vanya, the master of Slayer. Are you seeking a deadly assignment?",
                options = listOf(
                  "Assign me a Boss Slayer task" to {
                    val playerSlayerLvl = skills.find { it.skillName == "Slayer" }?.level ?: 1
                    val playerCombatLvl = com.example.ui.components.calculateGameCombatLevel(skills)
                    val newAssigned = com.example.data.model.SlayerConfig.assignRandomTask(playerSlayerLvl, playerCombatLvl, blockedTasks.toSet(), activeSlayerTaskConfig?.monsterGroupId)
                    if (newAssigned != null) {
                      activeSlayerTaskConfig = newAssigned.first
                      slayerKillsRemaining = newAssigned.second
                      slayerTotalKills = newAssigned.second
                      addLog("🗡️ Master Vanya: Assigned task to slay ${newAssigned.second} ${newAssigned.first.displayName}!", 0xFFFFD700)
                    } else {
                      addLog("🗡️ Master Vanya: No active unblocked tasks available for your level.", 0xFFFF1744)
                    }
                    activeNpcDialog = null
                  },
                  "Open Slayer Shop" to {
                    activeNpcDialog = null
                    isSlayerShopOpen = true
                  },
                  "Goodbye" to { activeNpcDialog = null }
                )
              )
            }
          )
          menuActions.add(
            ChooseOptionAction(actionName = "Get-task", targetName = "Master Vanya", targetColor = GameOrange) {
              currentMenuTarget = null
              val playerSlayerLvl = skills.find { it.skillName == "Slayer" }?.level ?: 1
              val playerCombatLvl = com.example.ui.components.calculateGameCombatLevel(skills)
              val newAssigned = com.example.data.model.SlayerConfig.assignRandomTask(playerSlayerLvl, playerCombatLvl, blockedTasks.toSet(), activeSlayerTaskConfig?.monsterGroupId)
              if (newAssigned != null) {
                activeSlayerTaskConfig = newAssigned.first
                slayerKillsRemaining = newAssigned.second
                slayerTotalKills = newAssigned.second
                addLog("🗡️ Master Vanya: Assigned task to slay ${newAssigned.second} ${newAssigned.first.displayName}!", 0xFFFFD700)
              }
              if (activeClueTargetNpcType == "npc_duradel") {
                activeClueRiddle = null
                activeClueTargetNpcType = null
                activeClueRewards = listOf(
                  ClueRewardItem("Ranger boots", "🥾", 1, 34_500_000L, isRare = true),
                  ClueRewardItem("Solaris page 4", "📜", 1, 450_000L),
                  ClueRewardItem("Coins", "🪙", 2_500_000L, 2_500_000L)
                )
                addLog("🎉 Clue Helper: Clue solved! Master Vanya rewarded you with a Master casket!", 0xFF00FF00)
              }
            }
          )
        }
        "npc_slayer_vanya" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Talk-to", targetName = "Slayer Master Vanya", targetColor = GameYellow) {
              currentMenuTarget = null
              val playerSlayerLvl = skills.find { it.skillName == "Slayer" }?.level ?: 1
              val playerCombatLvl = com.example.ui.components.calculateGameCombatLevel(skills)
              activeNpcDialog = GameNpcDialogData(
                npcName = "Slayer Master Vanya",
                portraitEmoji = "💀",
                subtitle = if (activeSlayerTaskConfig != null && slayerKillsRemaining > 0)
                  "Your active contract is to slay $slayerKillsRemaining ${activeSlayerTaskConfig!!.displayName} in ${activeSlayerTaskConfig!!.location}. How can I assist?"
                else
                  "Greetings! I am Slayer Master Vanya of Brindle. Ready for a new contract?",
                options = listOf(
                  "Assign me a Slayer task" to {
                    val newAssigned = com.example.data.model.SlayerConfig.assignRandomTask(playerSlayerLvl, playerCombatLvl, blockedTasks.toSet(), activeSlayerTaskConfig?.monsterGroupId)
                    if (newAssigned != null) {
                      activeSlayerTaskConfig = newAssigned.first
                      slayerKillsRemaining = newAssigned.second
                      slayerTotalKills = newAssigned.second
                      addLog("💀 Vanya assigned task: Slay ${newAssigned.second} ${newAssigned.first.displayName} in ${newAssigned.first.location}!", 0xFFFFD700)
                    }
                    activeNpcDialog = null
                  },
                  "Open Slayer Rewards Shop" to {
                    activeNpcDialog = null
                    isSlayerShopOpen = true
                  },
                  "Cancel Current Task (30 Pts)" to {
                    activeNpcDialog = null
                    if (slayerPoints >= 30) {
                      slayerPoints -= 30
                      val newAssigned = com.example.data.model.SlayerConfig.assignRandomTask(playerSlayerLvl, playerCombatLvl, blockedTasks.toSet(), activeSlayerTaskConfig?.monsterGroupId)
                      if (newAssigned != null) {
                        activeSlayerTaskConfig = newAssigned.first
                        slayerKillsRemaining = newAssigned.second
                        slayerTotalKills = newAssigned.second
                        addLog("💀 Task Cancelled (-30 Pts). New Task: Slay ${newAssigned.second} ${newAssigned.first.displayName}!", 0xFFFFEE33)
                      }
                    } else {
                      addLog("You need 30 Slayer points to cancel a task.", 0xFFFF1744)
                    }
                  },
                  "Goodbye" to { activeNpcDialog = null }
                )
              )
            }
          )
          menuActions.add(
            ChooseOptionAction(actionName = "Assignment", targetName = "Slayer Master Vanya", targetColor = GameOrange) {
              currentMenuTarget = null
              val playerSlayerLvl = skills.find { it.skillName == "Slayer" }?.level ?: 1
              val playerCombatLvl = com.example.ui.components.calculateGameCombatLevel(skills)
              val newAssigned = com.example.data.model.SlayerConfig.assignRandomTask(playerSlayerLvl, playerCombatLvl, blockedTasks.toSet(), activeSlayerTaskConfig?.monsterGroupId)
              if (newAssigned != null) {
                activeSlayerTaskConfig = newAssigned.first
                slayerKillsRemaining = newAssigned.second
                slayerTotalKills = newAssigned.second
                addLog("💀 Vanya assigned task: Slay ${newAssigned.second} ${newAssigned.first.displayName} in ${newAssigned.first.location}!", 0xFFFFD700)
              }
            }
          )
          menuActions.add(
            ChooseOptionAction(actionName = "Rewards Shop", targetName = "Slayer Master Vanya", targetColor = GameGold) {
              currentMenuTarget = null
              isSlayerShopOpen = true
            }
          )
        }
        "grimjaw_cave_entrance" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Enter Lair", targetName = "Grimjaw's Lair", targetColor = GameRed) {
              currentMenuTarget = null
              val playerCombatLvl = com.example.ui.components.calculateGameCombatLevel(skills)
              if (playerCombatLvl < 20) {
                addLog("⚠️ You need Combat Level 20+ to enter Grimjaw's Lair! (Your Combat: $playerCombatLvl)", 0xFFFF1744)
              } else {
                selectedTheme = WorldTheme.GRIMJAW_LAIR
                playerCurrentTileX = 12
                playerCurrentTileY = 21
                addLog("🕳️ You step into Grimjaw's Lair! Grimjaw the Goblin Warlord awaits in his arena floor...", 0xFFFF1744)
              }
            }
          )
        }
        "cave_exit", "grimjaw_exit_ladder" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Climb Ladder", targetName = "Cave Exit", targetColor = GameGreen) {
              currentMenuTarget = null
              selectedTheme = WorldTheme.LUMBRIDGE
              playerCurrentTileX = 21
              playerCurrentTileY = 38
              addLog("🪜 You climbed the rope ladder out of Grimjaw's Lair back to the mainland.", 0xFF81C784)
            }
          )
        }
        "npc_wise_old_man" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Talk-to", targetName = "Elder Sage", targetColor = GameYellow) {
              currentMenuTarget = null
              activeNpcDialog = GameNpcDialogData(
                npcName = "Elder Sage",
                portraitEmoji = "🧙",
                subtitle = "Ah, young adventurer! I have travelled every corner of Eldara. What wisdom do you seek?",
                options = listOf(
                  "Tell me about the Outlands Ditch" to {
                    addLog("🧙 Elder Sage: Crossing north past the ditch enters full PvP territory. Keep your Protect Item prayer ready!", 0xFFFFEE33)
                    activeNpcDialog = null
                  },
                  "Receive Ancient Blessing (+Max Prayer)" to {
                    playerPrayer = playerMaxPrayer
                    onUpdateVitals(playerHp, playerPrayer, specEnergy)
                    addLog("✨ Elder Sage: Chanted an ancient prayer! Your prayer points are fully restored!", 0xFF00E5FF)
                    activeNpcDialog = null
                  },
                  "Goodbye" to { activeNpcDialog = null }
                )
              )
            }
          )
          menuActions.add(
            ChooseOptionAction(actionName = "Blessing", targetName = "Elder Sage", targetColor = GameCyan) {
              currentMenuTarget = null
              playerPrayer = playerMaxPrayer
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              addLog("✨ Elder Sage: Chanted an ancient prayer! Your prayer points are fully restored!", 0xFF00E5FF)
              // Check if Clue active and matches WOM
              if (activeClueTargetNpcType == "npc_wise_old_man") {
                activeClueRiddle = null
                activeClueTargetNpcType = null
                activeClueRewards = listOf(
                  ClueRewardItem("3rd age platebody", "🛡️", 1, 120_000_000L, isRare = true),
                  ClueRewardItem("Purple sweets", "🍬", 38, 190_000L),
                  ClueRewardItem("Coins", "🪙", 1_500_000L, 1_500_000L)
                )
                addLog("🎉 Clue Helper: Clue solved! Elder Sage rewarded you with a Master casket!", 0xFF00FF00)
              }
            }
          )
        }
        "npc_town_crier" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Talk-to", targetName = "Town Crier", targetColor = GameYellow) {
              currentMenuTarget = null
              activeNpcDialog = GameNpcDialogData(
                npcName = "Town Crier",
                portraitEmoji = "📢",
                subtitle = "Hear ye, hear ye! Market prices are soaring!",
                options = listOf(
                  "Open Market" to {
                    isGrandExchangeOpen = true
                    activeNpcDialog = null
                  },
                  "Goodbye" to { activeNpcDialog = null }
                )
              )
            }
          )
          menuActions.add(
            ChooseOptionAction(actionName = "Trade", targetName = "Town Crier", targetColor = GameOrange) {
              currentMenuTarget = null
              isGrandExchangeOpen = true
            }
          )
        }
        "npc_banker" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Talk-to", targetName = "Banker", targetColor = GameYellow) {
              currentMenuTarget = null
              activeNpcDialog = GameNpcDialogData(
                npcName = "Banker",
                portraitEmoji = "🧑‍💼",
                subtitle = "Welcome to the bank of Border Town. Would you like to access your bank vault or convert some tokens?",
                options = listOf(
                  "Open Bank Vault" to {
                    isBankOpen = true
                    activeNpcDialog = null
                  },
                  "Check Account Pin" to {
                    addLog("🧑‍💼 Banker: Your bank pin is securely set up with 256-bit encryption.", 0xFF00E5FF)
                    activeNpcDialog = null
                  },
                  "Goodbye" to { activeNpcDialog = null }
                )
              )
            }
          )
          menuActions.add(
            ChooseOptionAction(actionName = "Bank", targetName = "Banker", targetColor = GameYellow) {
              currentMenuTarget = null
              isBankOpen = true
            }
          )
        }
        "npc_guide" -> {
          if (!isTutorialCompleted && selectedTheme == WorldTheme.STARTER_ISLE) {
            menuActions.add(
              ChooseOptionAction(actionName = "Talk-to", targetName = "Starter Isle Guide", targetColor = GameYellow) {
                currentMenuTarget = null
                val line = TutorialConfig.getGuideDialogue(currentTutorialStep, isMidStep = true, lastLine = lastGuideSpeech)
                lastGuideSpeech = line
                val currentStepDef = TutorialConfig.getStep(currentTutorialStep)

                currentStepDef.requiredTools.forEach { (toolId, qty) ->
                  if (inventory.none { it.itemId == toolId } && equippedItems.none { it.itemId == toolId }) {
                    onRewardItem(toolId, qty)
                    addLog("🎒 The Guide hands you a replacement ${GameCatalog.getItem(toolId).name}.", 0xFF81C784)
                  }
                }

                val opts = mutableListOf<Pair<String, () -> Unit>>()
                if (currentTutorialStep == 0) {
                  opts.add("Customize Appearance & Mode" to {
                    activeNpcDialog = null
                    isCustomizationDialogOpen = true
                  })
                }
                if (currentTutorialStep == 8) {
                  opts.add("Set sail for Mainland (Aethelgard Keep)" to {
                    activeNpcDialog = null
                    handleCompleteTutorial()
                  })
                }
                opts.add("Remind me of my objective" to {
                  addLog("👉 Objective (${currentStepDef.title}): ${currentStepDef.instruction}", 0xFF00E5FF)
                  activeNpcDialog = null
                })
                opts.add("Goodbye" to { activeNpcDialog = null })

                activeNpcDialog = GameNpcDialogData(
                  npcName = "Starter Isle Guide",
                  portraitEmoji = "🧙",
                  subtitle = line,
                  options = opts
                )
              }
            )
            if (currentTutorialStep == 8) {
              menuActions.add(
                ChooseOptionAction(actionName = "Depart", targetName = "Starter Isle Guide", targetColor = GameCyan) {
                  currentMenuTarget = null
                  handleCompleteTutorial()
                }
              )
            }
          } else {
            menuActions.add(
              ChooseOptionAction(actionName = "Talk-to", targetName = "Oakhaven Guide", targetColor = GameYellow) {
                currentMenuTarget = null
                activeNpcDialog = GameNpcDialogData(
                  npcName = "Oakhaven Guide",
                  portraitEmoji = "🧙",
                  subtitle = "Greetings, traveler! Welcome to Eldara. I can give you a starter gift, teleport you, or heal you up!",
                  options = listOf(
                    "Receive Starter Gift (+5K GP)" to {
                      onRewardItem("coins", 5000L)
                      addLog("🧙 Oakhaven Guide: Enjoy this starter coin purse!", 0xFF00E5FF)
                      activeNpcDialog = null
                    },
                    "Teleport to Border Town" to {
                      selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
                      addLog("🧙 Oakhaven Guide: Safe travels, young hero!", 0xFF00E5FF)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
            )
            menuActions.add(
              ChooseOptionAction(actionName = "Teleport", targetName = "Oakhaven Guide", targetColor = GameCyan) {
                currentMenuTarget = null
                selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
                addLog("🧙 Oakhaven Guide: Safe travels, young hero! Teleporting to Border Town...", 0xFF00E5FF)
              }
            )
          }
        }
        "npc_fishing_tutor" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Talk-to", targetName = "Fishing Tutor", targetColor = GameYellow) {
              currentMenuTarget = null
              val tip = TutorialConfig.FISHING_TUTOR_TIPS.random()
              activeNpcDialog = GameNpcDialogData(
                npcName = "Fishing Tutor",
                portraitEmoji = "🎣",
                subtitle = tip,
                options = listOf(
                  "Ask for another tip" to {
                    addLog(TutorialConfig.FISHING_TUTOR_TIPS.random(), 0xFF81C784)
                    activeNpcDialog = null
                  },
                  "Goodbye" to { activeNpcDialog = null }
                )
              )
            }
          )
        }
        "npc_combat_tutor" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Talk-to", targetName = "Combat Tutor", targetColor = GameYellow) {
              currentMenuTarget = null
              val tip = TutorialConfig.COMBAT_TUTOR_TIPS.random()
              activeNpcDialog = GameNpcDialogData(
                npcName = "Combat Tutor",
                portraitEmoji = "⚔️",
                subtitle = tip,
                options = listOf(
                  "Explain Auto-Retaliate" to {
                    addLog("⚔️ Combat Tutor: Turn on Auto-Retaliate to strike back automatically when attacked!", 0xFF81C784)
                    activeNpcDialog = null
                  },
                  "Explain Attack Styles" to {
                    addLog("⚔️ Combat Tutor: Accurate trains Attack, Aggressive trains Strength, and Defensive trains Defence!", 0xFF81C784)
                    activeNpcDialog = null
                  },
                  "Goodbye" to { activeNpcDialog = null }
                )
              )
            }
          )
        }
        "dock_landmark" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Board", targetName = "Departure Ferry", targetColor = GameCyan) {
              currentMenuTarget = null
              if (!isTutorialCompleted && currentTutorialStep == 8) {
                handleCompleteTutorial()
              } else if (!isTutorialCompleted) {
                addLog("⚓ Departure Dock: Complete your training with the Guide before boarding the ferry to Brindle.", 0xFFFFEE33)
              } else {
                addLog("⚓ Departure Dock: The sea breeze blows gently against the moored ferry.", 0xFF00E5FF)
              }
            }
          )
        }
        "npc_shop_aubury" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Talk-to", targetName = "Arcane Elrik", targetColor = GameYellow) {
              currentMenuTarget = null
              activeNpcDialog = GameNpcDialogData(
                npcName = "Arcane Elrik",
                portraitEmoji = "🧙",
                subtitle = "Do you want to buy some runes or teleport to the Essence Mine?",
                options = listOf(
                  "Trade Arcane Elrik's Rune Shop" to {
                    shopNameState = "Arcane Elrik's Mana Shop"
                    shopItemsState = listOf(
                      com.example.ui.components.ShopItemInfo("air_mana", costGp = 4L),
                      com.example.ui.components.ShopItemInfo("water_mana", costGp = 4L),
                      com.example.ui.components.ShopItemInfo("earth_mana", costGp = 4L),
                      com.example.ui.components.ShopItemInfo("fire_mana", costGp = 4L),
                      com.example.ui.components.ShopItemInfo("mind_mana", costGp = 3L),
                      com.example.ui.components.ShopItemInfo("death_mana", costGp = 180L),
                      com.example.ui.components.ShopItemInfo("blood_mana", costGp = 250L)
                    )
                    isShopOpen = true
                    activeNpcDialog = null
                  },
                  "Teleport to Essence Mine (+250 Runecraft XP)" to {
                    onAddXp("Runecraft", 250L)
                    addLog("🧙 Arcane Elrik teleports you to the Essence Mine! (+250 Runecraft XP)", 0xFFE040FB)
                    activeNpcDialog = null
                  },
                  "Goodbye" to { activeNpcDialog = null }
                )
              )
            }
          )
          menuActions.add(
            ChooseOptionAction(actionName = "Trade", targetName = "Arcane Elrik", targetColor = GameOrange) {
              currentMenuTarget = null
              shopNameState = "Arcane Elrik's Mana Shop"
              shopItemsState = listOf(
                com.example.ui.components.ShopItemInfo("air_mana", costGp = 4L),
                com.example.ui.components.ShopItemInfo("water_mana", costGp = 4L),
                com.example.ui.components.ShopItemInfo("earth_mana", costGp = 4L),
                com.example.ui.components.ShopItemInfo("fire_mana", costGp = 4L),
                com.example.ui.components.ShopItemInfo("mind_mana", costGp = 3L),
                com.example.ui.components.ShopItemInfo("death_mana", costGp = 180L),
                com.example.ui.components.ShopItemInfo("blood_mana", costGp = 250L)
              )
              isShopOpen = true
              // Check if Clue active and matches Aubury
              if (activeClueTargetNpcType == "npc_shop_aubury") {
                activeClueRiddle = null
                activeClueTargetNpcType = null
                activeClueRewards = listOf(
                  ClueRewardItem("Ranger boots", "🥾", 1, 34_500_000L, isRare = true),
                  ClueRewardItem("Coins", "🪙", 3_500_000L, 3_500_000L)
                )
                addLog("🎉 Clue Helper: Clue solved! Arcane Elrik rewarded you with a Master casket!", 0xFF00FF00)
              }
            }
          )
        }
        "npc_sir_tiffy" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Talk-to", targetName = "Sir Alistair", targetColor = GameYellow) {
              currentMenuTarget = null
              activeNpcDialog = GameNpcDialogData(
                npcName = "Sir Alistair",
                portraitEmoji = "👴",
                subtitle = "Spiffing afternoon, old chap! We White Knights stand ready to defend Whitefall.",
                options = listOf(
                  "Receive Knightly Blessing (+Attack/Strength XP)" to {
                    onAddXp("Attack", 1000L)
                    onAddXp("Strength", 1000L)
                    addLog("👴 Sir Alistair: Splendid! Train hard, old sport! (+1,000 Attack & Strength XP)", 0xFF81C784)
                    activeNpcDialog = null
                  },
                  "Claim White Knight Sword" to {
                    onRewardItem("white_knight_sword", 1L)
                    addLog("👴 Sir Alistair hands you a commemorative White Sword!", 0xFF00E5FF)
                    activeNpcDialog = null
                  },
                  "Goodbye" to { activeNpcDialog = null }
                )
              )
            }
          )
          menuActions.add(
            ChooseOptionAction(actionName = "Receive Blessing", targetName = "Sir Alistair", targetColor = GameGreen) {
              currentMenuTarget = null
              onAddXp("Attack", 1000L)
              onAddXp("Strength", 1000L)
              addLog("👴 Sir Alistair: Splendid! Train hard, old sport! (+1,000 Attack & Strength XP)", 0xFF81C784)
              // Check if Clue active and matches Tiffy
              if (activeClueTargetNpcType == "npc_sir_tiffy") {
                activeClueRiddle = null
                activeClueTargetNpcType = null
                activeClueRewards = listOf(
                  ClueRewardItem("Ranger boots", "🥾", 1, 34_500_000L, isRare = true),
                  ClueRewardItem("3rd age platebody", "🛡️", 1, 120_000_000L, isRare = true),
                  ClueRewardItem("Coins", "🪙", 1_000_000L, 1_000_000L)
                )
                addLog("🎉 Clue Helper: Clue solved! Sir Alistair rewarded you with a Master casket!", 0xFF00FF00)
              }
            }
          )
        }
        "npc_shop_shantay" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Talk-to", targetName = "Desert Guard Rahal", targetColor = GameYellow) {
              currentMenuTarget = null
              activeNpcDialog = GameNpcDialogData(
                npcName = "Desert Guard Rahal",
                portraitEmoji = "👳",
                subtitle = "You must buy a Guard Pass to enter the desert sands.",
                options = listOf(
                  "Trade Desert Guard Store" to {
                    shopNameState = "Desert Guard Store"
                    shopItemsState = listOf(
                      com.example.ui.components.ShopItemInfo("shantay_pass", costGp = 5L),
                      com.example.ui.components.ShopItemInfo("waterskin_4", costGp = 25L),
                      com.example.ui.components.ShopItemInfo("cooked_shark", costGp = 120L)
                    )
                    isShopOpen = true
                    activeNpcDialog = null
                  },
                  "Goodbye" to { activeNpcDialog = null }
                )
              )
            }
          )
          menuActions.add(
            ChooseOptionAction(actionName = "Trade", targetName = "Desert Guard Rahal", targetColor = GameOrange) {
              currentMenuTarget = null
              shopNameState = "Desert Guard Store"
              shopItemsState = listOf(
                com.example.ui.components.ShopItemInfo("shantay_pass", costGp = 5L),
                com.example.ui.components.ShopItemInfo("waterskin_4", costGp = 25L),
                com.example.ui.components.ShopItemInfo("cooked_shark", costGp = 120L)
              )
              isShopOpen = true
            }
          )
        }
        "furnace" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Smelt", targetName = "Furnace", targetColor = GameOrange) {
              currentMenuTarget = null
              isFurnaceOpen = true
            }
          )
        }
        "anvil" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Smith", targetName = "Anvil", targetColor = GameCyan) {
              currentMenuTarget = null
              isAnvilOpen = true
            }
          )
        }
        "fishing_spot" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Net-fish", targetName = "Fishing Spot", targetColor = GameCyan) {
              currentMenuTarget = null
              activeSkillingTarget = entity
              currentCombatTarget = null
              addLog("You cast your net into the rushing waters...", 0xFF00E5FF)
            }
          )
        }
        "water_fountain" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Drink-from", targetName = "Grand Fountain", targetColor = GameCyan) {
              currentMenuTarget = null
              playerHp = (playerHp + 5).coerceAtMost(playerMaxHp)
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              addLog("You drink from the Grand Fountain. Refreshed! (+5 HP)", 0xFF00E5FF)
            }
          )
        }
        "teleport_obelisk" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Teleport", targetName = "Wilderness Obelisk", targetColor = Color(0xFFE040FB)) {
              currentMenuTarget = null
              addLog("You activate the ancient obelisk! Arcane runes flare to life.", 0xFFE040FB)
            }
          )
        }
        "bones" -> {
          menuActions.add(
            ChooseOptionAction(actionName = "Bury", targetName = "Bones", targetColor = GameCyan) {
              currentMenuTarget = null
              onAddXp("Prayer", 72L)
              playerPrayer = (playerPrayer + 2).coerceAtMost(playerMaxPrayer)
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              addLog("You bury the bones. The gods are pleased. (+72 Prayer XP)", 0xFF00E5FF)
            }
          )
        }
      }

      val npcConf = GameConfig.NPCS[entity.type] ?: GameConfig.NPCS[entity.id]
      val objConf = GameConfig.OBJECTS[entity.type] ?: GameConfig.OBJECTS[entity.id]
      val resConf = GameConfig.RESOURCES[entity.type] ?: GameConfig.RESOURCES[entity.id]
      val examineText = npcConf?.examine ?: objConf?.examine ?: resConf?.let { "A harvestable ${it.id.replace("_", " ")}." } ?: "It's a ${entity.name} located at (${entity.tileX}, ${entity.tileY})."

      menuActions.add(
        ChooseOptionAction(
          actionName = "Examine",
          targetName = entity.name,
          targetColor = GameCyan
        ) {
          currentMenuTarget = null
          addLog(examineText, 0xFFB0BEC5)
        }
      )
    }

    menuActions.add(
      ChooseOptionAction(
        actionName = "Walk here",
        targetName = "(${target.tileX}, ${target.tileY})",
        targetColor = GameYellow
      ) {
        currentMenuTarget = null
        addLog("Walking to tile (${target.tileX}, ${target.tileY}).", 0xFF81C784)
      }
    )

    val isTileCurrentlyMarked = markedTilesState.any { it.x == target.tileX && it.y == target.tileY }
    menuActions.add(
      ChooseOptionAction(
        actionName = if (isTileCurrentlyMarked) "Unmark Tile" else "Mark Tile",
        targetName = "(${target.tileX}, ${target.tileY})",
        targetColor = Color(0xFF00E5FF)
      ) {
        currentMenuTarget = null
        val existing = markedTilesState.find { it.x == target.tileX && it.y == target.tileY }
        if (existing != null) {
          markedTilesState.remove(existing)
          addLog("📍 Unmarked tile (${target.tileX}, ${target.tileY}).", 0xFF81D4FA)
        } else {
          markedTilesState.add(MarkedWorldTile(target.tileX, target.tileY, Color(0xFF00E5FF), "Marked"))
          addLog("📍 Marked tile (${target.tileX}, ${target.tileY}) with Plugin Ground Marker.", 0xFF00E5FF)
        }
      }
    )

    menuActions.add(
      ChooseOptionAction(
        actionName = "Examine",
        targetName = "Tile (${target.tileX}, ${target.tileY})",
        targetColor = GameTextParchment
      ) {
        currentMenuTarget = null
        addLog("A standard terrain tile at coordinates (${target.tileX}, ${target.tileY}).", 0xFFB0BEC5)
      }
    )

    menuActions.add(
      ChooseOptionAction(
        actionName = "Cancel",
        targetName = "",
        targetColor = GameTextMuted
      ) {
        currentMenuTarget = null
      }
    )

    GameChooseOptionDialog(
      title = "Choose Option",
      actions = menuActions,
      onDismiss = { currentMenuTarget = null }
    )
  }

  // --- Authentic Classic Clue Scroll Reward Casket Dialog ---
  activeClueRewards?.let { rewards ->
    GameClueRewardDialog(
      rewards = rewards,
      onClaimAll = {
        var totalCoinsClaimed = 0L
        rewards.forEach { item ->
          if (item.name.equals("Coins", ignoreCase = true)) {
            totalCoinsClaimed += item.valueCoins
          } else {
            onRewardItem("cooked_shark", 1L)
          }
        }
        if (totalCoinsClaimed > 0) {
          onRewardItem("coins", totalCoinsClaimed)
        }
        val totalVal = rewards.sumOf { it.valueCoins }
        addLog("🏆 Claimed Treasure Trail rewards! Total Casket Value: ${String.format("%,d", totalVal)} GP", 0xFFFFD700)
        activeClueRewards = null
      },
      onDismiss = { activeClueRewards = null }
    )
  }

  // --- Clue Scroll Riddle Dialog ---
  if (isClueScrollOpen) {
    activeClueRiddle?.let { riddle ->
      GameClueScrollDialog(
        riddleText = riddle,
        onDismiss = { isClueScrollOpen = false }
      )
    }
  }

  // --- Plugin & Display Settings Modal ---
  if (isSettingsModalOpen) {
    SettingsModal(
      playerName = player?.playerName ?: "EldorathHero",
      accountType = player?.accountType ?: "Main",
      onOpenCharacterCustomization = {
        isCustomizationDialogOpen = true
      },
      onOpenItemsDatabase = {
        isItemsDatabaseOpen = true
      },
      onLogout = onLogout,
      onDismiss = { isSettingsModalOpen = false }
    )
  }

  // --- In-Game Items Database Dialog ---
  if (isItemsDatabaseOpen) {
    val allCatalogEntities = remember {
      GameCatalog.ITEMS.values.map { def ->
        ItemCatalogEntity(
          id = def.id,
          name = def.name,
          examine = def.examine,
          tierName = def.tier.name,
          baseValue = def.baseValue,
          isEquippable = def.isEquippable,
          slotName = def.slot?.name,
          attackBonus = def.attackBonus + def.attackSlash + def.attackStab,
          defenceBonus = def.defenceBonus + def.defenceMelee,
          strengthBonus = def.strengthBonus,
          iconEmoji = def.iconEmoji,
          isConsumable = def.isConsumable,
          healAmount = def.healAmount,
          prayerRestore = def.prayerRestore,
          boostStat = def.boostStat,
          isMysteryBox = def.isMysteryBox,
          isStackable = def.isStackable,
          prayerXp = def.prayerXp,
          levelRequirement = def.levelRequirement,
          skillRequirement = def.skillRequirement,
          attackSlash = def.attackSlash,
          attackCrush = def.attackCrush,
          attackStab = def.attackStab,
          attackRanged = def.attackRanged,
          attackMagic = def.attackMagic,
          defenceMelee = def.defenceMelee,
          defenceRanged = def.defenceRanged,
          defenceMagic = def.defenceMagic,
          rangedStrengthBonus = def.rangedStrengthBonus,
          magicDamageBonusPercent = def.magicDamageBonusPercent,
          prayerBonus = def.prayerBonus,
          attackSpeedTicks = def.attackSpeedTicks,
          specialAttackCost = def.specialAttackCost,
          specialAttackName = def.specialAttackName,
          specialAttackDescription = def.specialAttackDescription,
          taskBonus = def.taskBonus
        )
      }
    }
    ItemsDatabaseDialog(
      items = allCatalogEntities,
      onSpawnItem = { itemId, qty ->
        onRewardItem(itemId, qty)
        addLog("📦 Spawned ${qty}x ${GameCatalog.getItem(itemId).name} to inventory from Items Database!", 0xFF00E5FF)
      },
      onDismiss = { isItemsDatabaseOpen = false }
    )
  }

  // --- Full-Screen Eldara World Map Dialog ---
  if (isWorldMapOpen) {
    com.example.ui.components.WorldMapDialog(
      currentZoneId = selectedTheme.name.lowercase(),
      playerTileX = playerCurrentTileX,
      playerTileY = playerCurrentTileY,
      onTeleportToZone = { targetZone ->
        when (targetZone.lowercase()) {
          "starter_isle", "tutorial_island", "genesis" -> selectedTheme = WorldTheme.STARTER_ISLE
          "lumbridge", "aethelgard", "brindle_town" -> selectedTheme = WorldTheme.LUMBRIDGE
          "grand_exchange", "grand_bazaar", "bazaar" -> selectedTheme = WorldTheme.GRAND_EXCHANGE
          "varrock", "valtoria" -> selectedTheme = WorldTheme.VARROCK
          "falador", "sunwatch" -> selectedTheme = WorldTheme.FALADOR
          "edgeville_wilderness", "ravenspire", "barrens" -> selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
          "al_kharid", "qasir" -> selectedTheme = WorldTheme.AL_KHARID
          "catherby", "mistport" -> selectedTheme = WorldTheme.CATHERBY
          "draynor_village", "draynor", "blackmoss" -> selectedTheme = WorldTheme.DRAYNOR_VILLAGE
          "karamja", "musa_point", "zandur" -> selectedTheme = WorldTheme.KARAMJA
          "ardougne", "east_ardougne", "silverglade" -> selectedTheme = WorldTheme.ARDOUGNE
          "doom_lair", "caldera" -> selectedTheme = WorldTheme.DOOM_LAIR
        }
        val targetName = when (selectedTheme) {
          WorldTheme.STARTER_ISLE -> "Starter Isle (Training Grounds)"
          WorldTheme.LUMBRIDGE -> "Aethelgard Keep"
          WorldTheme.GRAND_EXCHANGE -> "The Grand Bazaar of Eldorath"
          WorldTheme.VARROCK -> "Valtoria Grand Plaza"
          WorldTheme.FALADOR -> "Sunwatch Citadel"
          WorldTheme.EDGEVILLE_WILDERNESS -> "Ravenspire & Abyssal Barrens"
          WorldTheme.AL_KHARID -> "Qasir Oasis"
          WorldTheme.CATHERBY -> "Mistport Shores"
          WorldTheme.DRAYNOR_VILLAGE -> "Blackmoss Glen"
          WorldTheme.KARAMJA -> "Isle of Zandur"
          WorldTheme.ARDOUGNE -> "Silverglade Capital"
          WorldTheme.DOOM_LAIR -> "The Infernal Caldera"
          WorldTheme.GRIMJAW_LAIR -> "Grimjaw's Cavern"
        }
        addLog("Teleported to $targetName.", 0xFFFFEE33)
      },
      onDismiss = { isWorldMapOpen = false }
    )
  }

  // --- Character Customization Screen ---
  val shouldShowCreationDialog = isCustomizationDialogOpen || (!isTutorialCompleted && currentTutorialStep == 0)
  if (shouldShowCreationDialog) {
    CharacterCreationDialog(
      initialName = player?.playerName ?: "EldorathHero",
      onConfirmCustomization = { name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType, charClass, charTrait ->
        onSaveCustomization(name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType, charClass, charTrait)
        isCustomizationDialogOpen = false
        addLog("👤 Character customization saved for $name ($charClass - $charTrait). Arrived on Starter Isle!", 0xFFFFEE33)
        if (!isTutorialCompleted && currentTutorialStep == 0) {
          handlePerformTutorialStep(0)
        }
      },
      onDismiss = { isCustomizationDialogOpen = false }
    )
  }

  // --- Authentic Classic Bank Dialog ---
  if (isBankOpen) {
    if (player?.accountType == "Ultimate Ironman") {
      LaunchedEffect(Unit) {
        addLog("🚫 Ultimate Ironmen cannot use banks! You must rely solely on your 28 inventory slots.", 0xFFFF3333)
        isBankOpen = false
      }
    } else {
      BankDialog(
        inventory = inventory,
        playerCoins = player?.coins ?: 250_000_000L,
        onDepositItem = { slotIndex, amt ->
          onDropItem(slotIndex)
          addLog("Deposited item into the Bank.", 0xFFFFEE33)
          if (!isTutorialCompleted && currentTutorialStep == 6) {
            handlePerformTutorialStep(6)
          }
        },
        onWithdrawItem = { itemId, amt ->
          onRewardItem(itemId, amt)
          val itemDef = GameCatalog.getItem(itemId)
          addLog("Withdrew ${itemDef.name} from bank.", 0xFFFFEE33)
        },
        onDepositAllInventory = {
          inventory.forEach { onDropItem(it.slotIndex) }
          addLog("Deposited all inventory items into bank.", 0xFFFFEE33)
          if (!isTutorialCompleted && currentTutorialStep == 6) {
            handlePerformTutorialStep(6)
          }
        },
        onDismiss = { isBankOpen = false }
      )
    }
  }

  // --- Interactive Classic Shop Dialog ---
  if (isShopOpen) {
    ShopDialog(
      shopName = shopNameState,
      shopItems = shopItemsState,
      playerInventory = inventory,
      onBuyItem = { itemId, costGp, amount ->
        onBuyShopItem(itemId, costGp, amount)
        val name = GameCatalog.getItem(itemId).name
        addLog("Purchased $amount x $name for ${com.example.ui.components.formatGp(costGp)} GP.", 0xFF81C784)
      },
      onSellItem = { itemId, rewardGp, amount ->
        onSellShopItem(itemId, rewardGp, amount)
        val name = GameCatalog.getItem(itemId).name
        addLog("Sold $amount x $name for +${com.example.ui.components.formatGp(rewardGp)} GP.", 0xFF81C784)
      },
      onDismiss = { isShopOpen = false }
    )
  }

  // --- Authentic Classic Grand Market Dialog ---
  if (isGrandExchangeOpen) {
    GrandExchangeDialog(
      inventory = inventory,
      playerCoins = player?.coins ?: 250_000_000L,
      onBuyItem = { itemId, qty, priceEach ->
        val itemDef = GameCatalog.getItem(itemId)
        onRewardItem(itemId, qty.toLong())
        addLog("Bought $qty x ${itemDef.name} on the Grand Market!", 0xFF00E676)
      },
      onSellItem = { slotIndex, qty, priceEach ->
        val invItem = inventory.find { it.slotIndex == slotIndex }
        if (invItem != null) {
          val itemDef = GameCatalog.getItem(invItem.itemId)
          onDropItem(slotIndex)
          val totalCoins = (qty.toLong() * priceEach)
          onRewardItem("coins", totalCoins)
          addLog("Sold $qty x ${itemDef.name} for $totalCoins coins!", 0xFF00E676)
        }
      },
      onCollectOffer = { slotId ->
        addLog("Grand Market offer collected from slot ${slotId + 1}.", 0xFF00E676)
      },
      onDismiss = { isGrandExchangeOpen = false }
    )
  }

  // --- Smelting Furnace Dialog ---
  if (isFurnaceOpen) {
    SmeltingMenuDialog(
      inventory = inventory,
      smithingLevel = skills.find { it.skillName == "Smithing" }?.level ?: 1,
      onStartSmelting = { recipe, qty ->
        var smeltedCount = 0
        var successCount = 0
        var failCount = 0

        val loopQty = minOf(qty, 28)
        for (i in 0 until loopQty) {
          var canMake = true
          for ((oreId, reqAmt) in recipe.requiredOres) {
            val avail = inventory.filter { it.itemId == oreId }.sumOf { it.amount.toInt() }
            if (avail < reqAmt) { canMake = false; break }
          }
          if (!canMake) break

          for ((oreId, reqAmt) in recipe.requiredOres) {
            onTakeItem(oreId, reqAmt.toLong())
          }
          smeltedCount++

          val rollSuccess = Random.nextFloat() <= recipe.successRate
          if (rollSuccess) {
            successCount++
            onRewardItem(recipe.barId, 1L)
            onAddXp("Smithing", recipe.xpAwarded.toLong())
          } else {
            failCount++
          }
        }

        if (successCount > 0 || failCount > 0) {
          if (successCount > 0) {
            com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.SMELT)
          }
          if (recipe.requiredOres.size == 2) {
            val ore1Name = GameCatalog.getItem(recipe.requiredOres[0].first).name.lowercase()
            val ore2Name = GameCatalog.getItem(recipe.requiredOres[1].first).name.lowercase()
            addLog("🔥 You smelt the $ore1Name and $ore2Name together in the furnace. You retrieve $successCount x ${recipe.barName}.", 0xFFFF9800)
          } else {
            val oreName = GameCatalog.getItem(recipe.requiredOres[0].first).name.lowercase()
            if (failCount > 0) {
              addLog("🔥 ${recipe.failureMessage} Smelted $successCount x ${recipe.barName} ($failCount failed).", 0xFFFF9800)
            } else {
              addLog("🔥 You smelt the $oreName in the furnace. You retrieve $successCount x ${recipe.barName}.", 0xFFFF9800)
            }
          }
        }
      },
      onDismiss = { isFurnaceOpen = false }
    )
  }

  // --- Anvil Smithing Dialog ---
  if (isAnvilOpen) {
    val hasHammer = inventory.any { it.itemId == "hammer" }
    AnvilSmithingMenuDialog(
      inventory = inventory,
      smithingLevel = skills.find { it.skillName == "Smithing" }?.level ?: 1,
      hasHammer = hasHammer,
      onStartSmithing = { recipe, qty ->
        if (!hasHammer) {
          addLog("🔨 You need a hammer in your inventory to smith on an anvil!", 0xFFFF5252)
          return@AnvilSmithingMenuDialog
        }

        var madeCount = 0
        val loopQty = minOf(qty, 28)
        for (i in 0 until loopQty) {
          val availBars = inventory.filter { it.itemId == recipe.barId }.sumOf { it.amount.toInt() }
          if (availBars < recipe.barsRequired) break

          onTakeItem(recipe.barId, recipe.barsRequired.toLong())
          onRewardItem(recipe.productId, recipe.productQty.toLong())
          onAddXp("Smithing", recipe.totalXp.toLong())
          madeCount++
        }

        if (madeCount > 0) {
          com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.ANVIL_HIT)
          addLog("🔨 You hammer the ${recipe.barName} on the anvil into $madeCount x ${recipe.productName}. (+${(recipe.totalXp * madeCount).toLong()} Smithing XP)", 0xFF00E5FF)
          if (!isTutorialCompleted && currentTutorialStep == 4) {
            handlePerformTutorialStep(4)
          }
        }
      },
      onDismiss = { isAnvilOpen = false }
    )
  }

  // --- Fletching Log Dialog ---
  fletchingLogId?.let { logId ->
    val logDef = GameCatalog.getItem(logId)
    FletchingMenuDialog(
      logId = logId,
      logName = logDef.name,
      fletchingLevel = skills.find { it.skillName == "Fletching" }?.level ?: 1,
      inventory = inventory,
      onStartFletching = { recipe, qty ->
        var fletchedCount = 0
        val loopQty = minOf(qty, 28)
        for (i in 0 until loopQty) {
          val availLogs = inventory.filter { it.itemId == recipe.logId }.sumOf { it.amount.toInt() }
          if (availLogs < 1) break

          onTakeItem(recipe.logId, 1L)
          onRewardItem(recipe.productId, recipe.productQty.toLong())
          onAddXp("Fletching", recipe.xpAwarded.toLong())
          fletchedCount++
        }

        if (fletchedCount > 0) {
          addLog("🏹 You carefully carve the ${recipe.logName} into $fletchedCount x ${recipe.productName}. (+${(recipe.xpAwarded * fletchedCount).toLong()} Fletching XP)", 0xFF81C784)
        }
      },
      onDismiss = { fletchingLogId = null }
    )
  }

  // --- Leather Crafting Dialog ---
  if (isLeatherCraftingOpen) {
    LeatherCraftingMenuDialog(
      inventory = inventory,
      craftingLevel = skills.find { it.skillName == "Crafting" }?.level ?: 1,
      onStartCrafting = { recipe, qty ->
        val hasNeedle = inventory.any { it.itemId == "needle" }
        val threadCount = inventory.filter { it.itemId == "thread" }.sumOf { it.amount.toInt() }

        if (!hasNeedle) {
          addLog("🧵 You need a needle in your inventory to craft leather armour!", 0xFFFF5252)
          return@LeatherCraftingMenuDialog
        }
        if (threadCount <= 0) {
          addLog("🧵 You need thread in your inventory to craft leather armour!", 0xFFFF5252)
          return@LeatherCraftingMenuDialog
        }

        var craftedCount = 0
        val loopQty = minOf(qty, 28)
        for (i in 0 until loopQty) {
          val availLeather = inventory.filter { it.itemId == "leather" }.sumOf { it.amount.toInt() }
          val currentThread = inventory.filter { it.itemId == "thread" }.sumOf { it.amount.toInt() }
          if (availLeather < recipe.leatherRequired || currentThread <= 0) break

          onTakeItem("leather", recipe.leatherRequired.toLong())
          if (craftedCount % 5 == 0) {
            onTakeItem("thread", 1L)
          }
          onRewardItem(recipe.productId, 1L)
          onAddXp("Crafting", recipe.xpAwarded.toLong())
          craftedCount++
        }

        if (craftedCount > 0) {
          addLog("🧵 You stitch the leather into $craftedCount x ${recipe.productName}. (+${(recipe.xpAwarded * craftedCount).toLong()} Crafting XP)", 0xFF81C784)
        }
      },
      onDismiss = { isLeatherCraftingOpen = false }
    )
  }

  // --- Spinning Wheel Dialog ---
  if (isSpinningWheelOpen) {
    SpinningWheelMenuDialog(
      inventory = inventory,
      craftingLevel = skills.find { it.skillName == "Crafting" }?.level ?: 1,
      onStartSpinning = { qty ->
        var spunCount = 0
        val loopQty = minOf(qty, 28)
        for (i in 0 until loopQty) {
          val availFlax = inventory.filter { it.itemId == "flax" }.sumOf { it.amount.toInt() }
          if (availFlax < 1) break

          onTakeItem("flax", 1L)
          onRewardItem("bowstring", 1L)
          onAddXp("Crafting", 15L)
          spunCount++
        }

        if (spunCount > 0) {
          addLog("🧶 You spin $spunCount flax into bowstring(s). (+${spunCount * 15L} Crafting XP)", 0xFF81C784)
        }
      },
      onDismiss = { isSpinningWheelOpen = false }
    )
  }

  // --- Authentic Classic Chaos Altar Dialog ---
  if (isChaosAltarOpen) {
    GameChaosAltarDialog(
      playerPrayer = playerPrayer,
      onRechargeAndOvercharge = {
        playerPrayer = (playerMaxPrayer + 11)
        onUpdateVitals(playerHp, playerPrayer, specEnergy)
        addLog("⚡ You pray at the Chaos Altar. Prayer restored & overcharged to $playerPrayer/$playerMaxPrayer!", 0xFFFFEE33)
      },
      onOfferBones = { boneName, xpGranted ->
        onAddXp("Prayer", xpGranted)
        playerPrayer = (playerPrayer + 5).coerceAtMost(playerMaxPrayer + 11)
        onUpdateVitals(playerHp, playerPrayer, specEnergy)
        addLog("✨ You offer $boneName on the Chaos Altar! Divine surge: +$xpGranted Prayer XP (350% Bonus)!", 0xFFFFD700)
      },
      onDismiss = { isChaosAltarOpen = false }
    )
  }

  // --- Authentic Classic World Switcher Dialog ---
  if (isWorldSwitcherOpen) {
    WorldSwitcherDialog(
      currentWorld = currentWorldNumber,
      onSelectWorld = { worldInfo ->
        currentWorldNumber = worldInfo.worldNumber
        selectedTheme = worldInfo.targetTheme
        addLog("Switched to World ${worldInfo.worldNumber} (${worldInfo.activity}).", 0xFFFFEE33)
      },
      onDismiss = { isWorldSwitcherOpen = false }
    )
  }

  // --- Slayer Rewards & Mastery Shop Dialog ---
  if (isSlayerShopOpen) {
    val playerDefenceLvl = skills.find { it.skillName == "Defence" }?.level ?: 1
    val playerSlayerLvl = skills.find { it.skillName == "Slayer" }?.level ?: 1
    com.example.ui.components.SlayerShopDialog(
      slayerPoints = slayerPoints,
      taskStreak = slayerStreak,
      playerDefenceLevel = playerDefenceLvl,
      playerSlayerLevel = playerSlayerLvl,
      blockedTaskSlotsCount = blockedTaskSlotsCount,
      blockedTasks = blockedTasks,
      currentTaskGroupId = activeSlayerTaskConfig?.monsterGroupId,
      onBuyItem = { shopItem ->
        if (slayerPoints >= shopItem.pointsCost) {
          slayerPoints -= shopItem.pointsCost
          if (shopItem.itemId != null) {
            onRewardItem(shopItem.itemId, 1L)
            addLog("🎁 Purchased ${shopItem.name}! Item deposited to inventory.", 0xFFFFD700)
          } else {
            addLog("✨ Unlocked ${shopItem.name}!", 0xFFFFD700)
          }
        } else {
          addLog("You need ${shopItem.pointsCost} Slayer points to buy this.", 0xFFFF1744)
        }
      },
      onUnlockBlockSlot = {
        if (blockedTaskSlotsCount < 3 && slayerPoints >= 50) {
          slayerPoints -= 50
          blockedTaskSlotsCount += 1
          addLog("🚫 Unlocked additional Slayer task block slot (${blockedTaskSlotsCount}/3)! (-50 Pts)", 0xFFFFD700)
        }
      },
      onToggleBlockTask = { group ->
        if (blockedTasks.contains(group)) {
          blockedTasks.remove(group)
          addLog("Unblocked task group $group.", 0xFFFFEE33)
        } else if (blockedTasks.size < blockedTaskSlotsCount) {
          blockedTasks.add(group)
          addLog("Blocked task group $group from future Slayer assignments.", 0xFFFF1744)
        }
      },
      onClose = { isSlayerShopOpen = false }
    )
  }

  // --- Authentic Classic NPC Talking Head Dialog Box ---
  activeNpcDialog?.let { dialogData ->
    GameNpcDialogModal(
      dialogData = dialogData,
      onDismiss = { activeNpcDialog = null }
    )
  }

  // --- MMO Shared World Multiplayer Dialogs ---
  if (isWorldSwitcherOpen) {
    com.example.multiplayer.ui.WorldSwitcherDialog(
      onDismiss = { isWorldSwitcherOpen = false }
    )
  }

  inspectingPlayer?.let { p ->
    com.example.multiplayer.ui.PlayerInspectDialog(
      player = p,
      onTrade = { target ->
        inspectingPlayer = null
        tradingPlayer = target
      },
      onFollow = { target ->
        inspectingPlayer = null
        addLog("Following ${target.name}...", 0xFF00E5FF)
      },
      onWhisper = { target ->
        inspectingPlayer = null
        addLog("Started direct whisper with ${target.name}. Type /p ${target.name} [message]", 0xFF00FFFF)
      },
      onDuel = { target ->
        inspectingPlayer = null
        addLog("Sent duel challenge to ${target.name}!", 0xFFFF5252)
      },
      onDismiss = { inspectingPlayer = null }
    )
  }

  tradingPlayer?.let { p ->
    com.example.multiplayer.ui.PlayerTradeDialog(
      otherPlayer = p,
      inventoryItems = inventory,
      onCompleteTrade = { _, _ ->
        addLog("🤝 Trade with ${p.name} completed successfully!", 0xFF00E676)
        com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.LEVEL_UP)
      },
      onDismiss = { tradingPlayer = null }
    )
  }
}
}

data class ClueRewardItem(
  val name: String,
  val iconEmoji: String,
  val quantity: Long,
  val valueCoins: Long,
  val isRare: Boolean = false
)

/**
 * Authentic Classic Clue Scroll Reward Casket Parchment Dialog.
 */
@Composable
fun GameClueRewardDialog(
  rewards: List<ClueRewardItem>,
  onClaimAll: () -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val totalVal = remember(rewards) { rewards.sumOf { it.valueCoins } }

  androidx.compose.ui.window.Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(340.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(Color(0xFF2B2014))
        .border(2.5.dp, GameBorderGold, RoundedCornerShape(8.dp))
        .padding(12.dp)
    ) {
      Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp)
      ) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "🏆 Treasure Trails Reward!",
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
          text = "You open the Master Casket and find:",
          color = GameTextParchment,
          fontSize = 11.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )

        // Parchment reward grid
        LazyVerticalGrid(
          columns = GridCells.Fixed(3),
          modifier = Modifier
            .fillMaxWidth()
            .height(150.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF1B140E))
            .border(1.dp, Color(0xFF4A3D2A), RoundedCornerShape(4.dp))
            .padding(6.dp),
          verticalArrangement = Arrangement.spacedBy(6.dp),
          horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          items(rewards.size) { idx ->
            val item = rewards[idx]
            Box(
              modifier = Modifier
                .aspectRatio(1f)
                .clip(RoundedCornerShape(4.dp))
                .background(if (item.isRare) Color(0xFF38102A) else Color(0xFF241B13))
                .border(
                  1.dp,
                  if (item.isRare) Color(0xFFFF4081) else Color(0xFF5D4037),
                  RoundedCornerShape(4.dp)
                )
                .padding(4.dp),
              contentAlignment = Alignment.Center
            ) {
              Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center
              ) {
                Text(text = item.iconEmoji, fontSize = 20.sp)
                Text(
                  text = item.name,
                  color = if (item.isRare) Color(0xFFFF80AB) else GameYellow,
                  fontSize = 8.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle,
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis
                )
                Text(
                  text = if (item.quantity > 1) "x${item.quantity}" else "${item.valueCoins / 1000}K GP",
                  color = GameGold,
                  fontSize = 7.5.sp,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              }
            }
          }
        }

        // Total Casket Value Bar
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF14100C))
            .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
            .padding(horizontal = 8.dp, vertical = 6.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "Total Casket Value:",
            color = GameTextParchment,
            fontSize = 10.sp,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          Text(
            text = "${String.format("%,d", totalVal)} GP",
            color = GameGold,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }

        // Claim Button
        Button(
          onClick = onClaimAll,
          colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF6A4E23)),
          shape = RoundedCornerShape(4.dp),
          modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
        ) {
          Text(
            text = "Claim & Bank All Loot",
            color = GameYellow,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }
    }
  }
}

/**
 * Authentic Classic Clue Scroll Riddle Parchment Dialog.
 */
@Composable
fun GameClueScrollDialog(
  riddleText: String,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  androidx.compose.ui.window.Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(320.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(Color(0xFFE8D4B4)) // Classic scroll light parchment tan
        .border(4.dp, Color(0xFF5D4037), RoundedCornerShape(8.dp))
        .padding(16.dp)
    ) {
      Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(14.dp)
      ) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "📜 Elite Clue Scroll",
            color = Color(0xFF3E2723),
            fontSize = 15.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(24.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = Color(0xFF5D4037))
          }
        }

        Box(modifier = Modifier.fillMaxWidth().height(1.dp).background(Color(0xFF8D6E63)))

        Text(
          text = riddleText,
          color = Color(0xFF4E342E),
          fontSize = 12.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle,
          lineHeight = 18.sp,
          modifier = Modifier.padding(vertical = 10.dp)
        )

        Box(modifier = Modifier.fillMaxWidth().height(1.dp).background(Color(0xFF8D6E63)))

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.Center
        ) {
          Button(
            onClick = onDismiss,
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF5D4037)),
            shape = RoundedCornerShape(4.dp),
            modifier = Modifier
              .width(140.dp)
              .border(1.dp, Color(0xFF3E2723), RoundedCornerShape(4.dp))
          ) {
            Text(
              text = "Close Scroll",
              color = Color(0xFFFFECB3),
              fontSize = 11.sp,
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
 * Authentic Classic Smelting Furnace & Cooking Range Dialog.
 */
@Composable
fun GameSmeltingDialog(
  onSmelt: (barName: String, qty: Int, xpEach: Long) -> Unit,
  onCook: (foodName: String, qty: Int, xpEach: Long) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val smeltingOptions = listOf(
    Triple("Bronze Bar", "1 Copper + 1 Tin", Pair(6L, "🥉")),
    Triple("Iron Bar", "1 Iron Ore (50% or 100%)", Pair(12L, "⚪")),
    Triple("Silver Bar", "1 Silver Ore", Pair(14L, "🥈")),
    Triple("Steel Bar", "1 Iron + 2 Coal", Pair(18L, "🔩")),
    Triple("Gold Bar", "1 Gold Ore", Pair(23L, "🪙")),
    Triple("Mithril Bar", "1 Mithril + 4 Coal", Pair(30L, "🔷")),
    Triple("Adamantite Bar", "1 Adamant + 6 Coal", Pair(38L, "🟩")),
    Triple("Manite Bar", "1 Manite + 8 Coal", Pair(50L, "🌸")),
    Triple("Cooked Shark", "1 Raw Shark (Cooking)", Pair(210L, "🦈"))
  )

  var selectedIndex by remember { mutableIntStateOf(3) } // Steel bar default

  androidx.compose.ui.window.Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(340.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(Color(0xFF131B26))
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
            text = "🔥 What would you like to smelt?",
            color = GameGold,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        LazyColumn(
          modifier = Modifier
            .fillMaxWidth()
            .height(160.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF19130C))
            .border(1.dp, Color(0xFF3E3122), RoundedCornerShape(4.dp))
            .padding(4.dp),
          verticalArrangement = Arrangement.spacedBy(3.dp)
        ) {
          items(smeltingOptions.size) { idx ->
            val (name, req, extra) = smeltingOptions[idx]
            val isSelected = selectedIndex == idx
            Row(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(3.dp))
                .background(if (isSelected) Color(0xFF4A371F) else Color(0xFF211810))
                .border(1.dp, if (isSelected) GameGold else Color(0xFF382A1B), RoundedCornerShape(3.dp))
                .clickable { selectedIndex = idx }
                .padding(horizontal = 6.dp, vertical = 4.dp),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(text = extra.second, fontSize = 14.sp)
                Column {
                  Text(text = name, color = if (isSelected) GameYellow else GameTextParchment, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
                  Text(text = req, color = GameTextMuted, fontSize = 7.5.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
                }
              }
              Text(text = "+${extra.first} XP", color = GameCyan, fontSize = 8.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
            }
          }
        }

        val currentOpt = smeltingOptions[selectedIndex]

        // Smelt action buttons
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          listOf(1, 5, 28).forEach { qty ->
            Button(
              onClick = {
                if (currentOpt.first.contains("Shark")) {
                  onCook("Cooked Shark", qty, currentOpt.third.first)
                } else {
                  onSmelt(currentOpt.first, qty, currentOpt.third.first)
                }
                onDismiss()
              },
              colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF5D401F)),
              shape = RoundedCornerShape(4.dp),
              modifier = Modifier
                .weight(1f)
                .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
            ) {
              Text(
                text = if (qty == 28) "Smelt All" else "Smelt $qty",
                color = GameYellow,
                fontSize = 9.sp,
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

/**
 * Authentic Classic Anvil Smithing Dialog.
 */
@Composable
fun GameAnvilSmithingDialog(
  onSmith: (itemName: String, qty: Int, xpEach: Long) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val smithingItems = listOf(
    Triple("Manite Dagger", "1 Manite Bar • Req 85 Smithing", Pair(75L, "🗡️")),
    Triple("Manite Scimitar", "2 Manite Bars • Req 90 Smithing", Pair(150L, "⚔️")),
    Triple("Manite Warhammer", "3 Manite Bars • Req 89 Smithing", Pair(225L, "🔨")),
    Triple("Manite Platelegs", "3 Manite Bars • Req 99 Smithing", Pair(225L, "👖")),
    Triple("Manite Platebody", "5 Manite Bars • Req 99 Smithing", Pair(375L, "🛡️")),
    Triple("Godsword Blade", "3 Godsword Shards (Smelt Blade)", Pair(500L, "✨"))
  )

  var selectedIndex by remember { mutableIntStateOf(1) } // Rune Scimitar default

  androidx.compose.ui.window.Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(340.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(Color(0xFF131B26))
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
            text = "🔨 What would you like to forge?",
            color = GameGold,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        LazyColumn(
          modifier = Modifier
            .fillMaxWidth()
            .height(160.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF19130C))
            .border(1.dp, Color(0xFF3E3122), RoundedCornerShape(4.dp))
            .padding(4.dp),
          verticalArrangement = Arrangement.spacedBy(3.dp)
        ) {
          items(smithingItems.size) { idx ->
            val (name, req, extra) = smithingItems[idx]
            val isSelected = selectedIndex == idx
            Row(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(3.dp))
                .background(if (isSelected) Color(0xFF4A371F) else Color(0xFF211810))
                .border(1.dp, if (isSelected) GameGold else Color(0xFF382A1B), RoundedCornerShape(3.dp))
                .clickable { selectedIndex = idx }
                .padding(horizontal = 6.dp, vertical = 4.dp),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(text = extra.second, fontSize = 14.sp)
                Column {
                  Text(text = name, color = if (isSelected) GameYellow else GameTextParchment, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
                  Text(text = req, color = GameTextMuted, fontSize = 7.5.sp, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
                }
              }
              Text(text = "+${extra.first} XP", color = GameCyan, fontSize = 8.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
            }
          }
        }

        val currentOpt = smithingItems[selectedIndex]

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          listOf(1, 5, 20).forEach { qty ->
            Button(
              onClick = {
                onSmith(currentOpt.first, qty, currentOpt.third.first)
                onDismiss()
              },
              colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF5D401F)),
              shape = RoundedCornerShape(4.dp),
              modifier = Modifier
                .weight(1f)
                .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
            ) {
              Text(
                text = if (qty == 20) "Forge All" else "Forge $qty",
                color = GameYellow,
                fontSize = 9.sp,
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

/**
 * Authentic Classic Chaos Altar Offering Dialog (350% 3.5x Prayer XP).
 */
@Composable
fun GameChaosAltarDialog(
  playerPrayer: Int,
  onRechargeAndOvercharge: () -> Unit,
  onOfferBones: (boneName: String, xp: Long) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val boneOfferings = listOf(
    Pair("Big Bones", 252L),
    Pair("Dragon Bones", 504L),
    Pair("Dagannoth Bones", 875L),
    Pair("Superior Dragon Bones", 1050L)
  )

  androidx.compose.ui.window.Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(340.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(Color(0xFF211317))
        .border(2.dp, Color(0xFFFF5252), RoundedCornerShape(8.dp))
        .padding(12.dp)
    ) {
      Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "⛪ Wilderness Chaos Altar",
            color = Color(0xFFFF8A80),
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        Text(
          text = "The chaotic energies grant 350% (3.5x) Prayer experience for bone sacrifices, with a 50% chance to preserve the bones!",
          color = GameTextParchment,
          fontSize = 8.5.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )

        // Recharge & Overcharge Button
        Button(
          onClick = {
            onRechargeAndOvercharge()
            onDismiss()
          },
          colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF4A148C)),
          shape = RoundedCornerShape(4.dp),
          modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, Color(0xFFBA68C8), RoundedCornerShape(4.dp))
        ) {
          Text(
            text = "⚡ Recharge & Overcharge Prayer (110/99)",
            color = Color(0xFFF3E5F5),
            fontSize = 9.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }

        Text(
          text = "Offer Bones for 350% XP:",
          color = GameGold,
          fontSize = 9.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )

        boneOfferings.forEach { (name, xp) ->
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .clip(RoundedCornerShape(3.dp))
              .background(Color(0xFF2C181C))
              .border(0.8.dp, Color(0xFF5D242E), RoundedCornerShape(3.dp))
              .clickable {
                onOfferBones(name, xp)
                onDismiss()
              }
              .padding(horizontal = 8.dp, vertical = 5.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Text(text = "🦴 $name", color = GameTextParchment, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
            Text(text = "+$xp Prayer XP (3.5x)", color = Color(0xFFFFD700), fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, style = DefaultGameTextStyle)
          }
        }
      }
    }
  }
}

/**
 * NPC Dialogue Data definition.
 */
data class GameNpcDialogData(
  val npcName: String,
  val portraitEmoji: String,
  val subtitle: String,
  val options: List<Pair<String, () -> Unit>>
)

/**
 * Authentic Realm Quest NPC Talking Head Dialogue Box.
 * Positioned in the classic chatbox location with animated character head,
 * classic typography, and branching dialogue choices.
 */
@Composable
fun GameNpcDialogModal(
  dialogData: GameNpcDialogData,
  onDismiss: () -> Unit
) {
  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(Color(0x73000000))
      .clickable { onDismiss() }
      .testTag("game_npc_dialog_modal"),
    contentAlignment = Alignment.BottomCenter
  ) {
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .padding(horizontal = 8.dp, vertical = 12.dp)
        .clickable(enabled = false) {}
    ) {
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(6.dp))
          .background(Color(0xFF1F1A15))
          .border(2.dp, GameBorderGold, RoundedCornerShape(6.dp))
          .padding(8.dp)
      ) {
        // Dialogue Header with Close button
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            Text(
              text = "🗣️",
              fontSize = 13.sp
            )
            Text(
              text = dialogData.npcName,
              color = GameYellow,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
          }
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        Spacer(modifier = Modifier.height(4.dp))

        // Main NPC Box: Portrait on Left + Spoken Text & Choices on Right
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalAlignment = Alignment.Top
        ) {
          // NPC Portrait Frame (Classic Classic Inset Box)
          Box(
            modifier = Modifier
              .size(68.dp)
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF120F0C))
              .border(1.5.dp, Color(0xFF4A3B2A), RoundedCornerShape(4.dp)),
            contentAlignment = Alignment.Center
          ) {
            Column(
              horizontalAlignment = Alignment.CenterHorizontally,
              verticalArrangement = Arrangement.Center
            ) {
              Text(
                text = dialogData.portraitEmoji,
                fontSize = 32.sp
              )
              Text(
                text = dialogData.npcName.take(8),
                color = GameTextMuted,
                fontSize = 7.sp,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }
          }

          // Dialogue Transcript and Response Choices
          Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            // NPC Speech Text
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(4.dp))
                .background(Color(0xFF282119))
                .border(0.8.dp, Color(0xFF3F3427), RoundedCornerShape(4.dp))
                .padding(6.dp)
            ) {
              Text(
                text = dialogData.subtitle,
                color = GameTextParchment,
                fontSize = 10.5.sp,
                lineHeight = 14.sp,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }

            // Choice Options / "Click here to continue"
            if (dialogData.options.isNotEmpty()) {
              Text(
                text = "Select an Option:",
                color = GameGold,
                fontSize = 8.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )

              dialogData.options.forEach { (label, action) ->
                Box(
                  modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(3.dp))
                    .background(Color(0xFF17130F))
                    .border(0.8.dp, Color(0xFF5D4A32), RoundedCornerShape(3.dp))
                    .clickable { action() }
                    .padding(horizontal = 8.dp, vertical = 5.dp)
                ) {
                  Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                  ) {
                    Text(
                      text = "►",
                      color = GameYellow,
                      fontSize = 8.5.sp,
                      fontWeight = FontWeight.Bold
                    )
                    Text(
                      text = label,
                      color = if (label == "Goodbye") Color(0xFFFF8A80) else GameYellow,
                      fontSize = 9.5.sp,
                      fontWeight = FontWeight.SemiBold,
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
