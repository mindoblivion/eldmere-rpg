package com.example.ui.screens

import com.example.ui.theme.getRelativeCombatLevelColor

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
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.text.style.TextOverflow
import com.example.ui.theme.DefaultOsrsTextStyle
import com.example.ui.theme.OsrsFontFamily
import com.example.ui.components.OsrsBankDialog
import com.example.ui.components.OsrsGrandExchangeDialog
import com.example.ui.components.OsrsWorldSwitcherDialog
import com.example.ui.components.OsrsCharacterCreationDialog
import com.example.ui.components.OsrsTutorialIslandOverlay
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
import com.example.data.model.OverheadPrayer
import com.example.ui.components.ChooseOptionAction
import com.example.ui.components.OsrsBevelBox
import com.example.ui.components.OsrsButton
import com.example.ui.components.OsrsChooseOptionDialog
import com.example.ui.components.OsrsClassicHudOverlay
import com.example.ui.components.OsrsMobileSideTab
import com.example.ui.components.OsrsTileWorldCanvas
import com.example.ui.components.WorldEntity
import com.example.ui.components.WorldTheme
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsHpGreen
import com.example.ui.theme.OsrsHpRed
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsPrayerCyan
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsSpecOrange
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow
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

data class RspsQuickCommand(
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
  xpDropEvents: List<com.example.data.model.OsrsXpDropEvent> = emptyList(),
  sessionTotalXp: Long = 0L,
  sessionStartTimeMillis: Long = System.currentTimeMillis(),
  lastTrainedSkill: String = "Hitpoints",
  onClearXpDrop: (Long) -> Unit = {},
  onAddXp: (String, Long) -> Unit,
  onRewardItem: (String, Long) -> Unit = { _, _ -> },
  onConsumeItem: (Int) -> Unit,
  onDropItem: (Int) -> Unit = {},
  onUpdateVitals: (hp: Int, prayer: Int, spec: Int) -> Unit,
  onBroadcast: (String) -> Unit,
  onSaveCustomization: (name: String, gender: String, skinColor: String, hairStyle: Int, hairColor: String, topColor: String, legsColor: String, accountType: String) -> Unit = { _, _, _, _, _, _, _, _ -> },
  onUpdateTutorialStep: (step: Int, isCompleted: Boolean) -> Unit = { _, _ -> },
  modifier: Modifier = Modifier
) {
  var selectedTheme by remember { mutableStateOf(WorldTheme.EDGEVILLE_WILDERNESS) }
  var showTrueTile by remember { mutableStateOf(true) }
  var isMobileHudMode by remember { mutableStateOf(true) }
  var currentMenuTarget by remember { mutableStateOf<WorldMenuTarget?>(null) }
  var frozenEntityId by remember { mutableStateOf<String?>(null) }
  var isCustomizationDialogOpen by remember { mutableStateOf(false) }

  val isTutorialCompleted = player?.isTutorialCompleted ?: false
  val currentTutorialStep = player?.tutorialStep ?: 0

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
  var isChaosAltarOpen by remember { mutableStateOf(false) }
  var activeNpcDialog by remember { mutableStateOf<OsrsNpcDialogData?>(null) }
  var currentWorldNumber by remember { mutableIntStateOf(302) }
  var activeCombatStyle by remember { mutableStateOf("ACCURATE") }

  // Player position tracking for dynamic Wilderness depth & minimap
  var playerCurrentTileX by remember(selectedTheme) {
    mutableIntStateOf(
      when (selectedTheme) {
        WorldTheme.EDGEVILLE_WILDERNESS -> 9
        WorldTheme.GRAND_EXCHANGE -> 9
        WorldTheme.DOOM_LAIR -> 9
      }
    )
  }
  var playerCurrentTileY by remember(selectedTheme) {
    mutableIntStateOf(
      when (selectedTheme) {
        WorldTheme.EDGEVILLE_WILDERNESS -> 13
        WorldTheme.GRAND_EXCHANGE -> 12
        WorldTheme.DOOM_LAIR -> 14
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
        WorldTheme.EDGEVILLE_WILDERNESS -> {
          add(com.example.data.model.WorldGroundItem(itemId = "torva_full_helm", name = "Torva Full Helm", qty = 1, tileX = 11, tileY = 5, valueCoins = 15_000_000L, isBeam = true, isValuable = true))
          add(com.example.data.model.WorldGroundItem(itemId = "blood_money", name = "Blood Money", qty = 1450, tileX = 7, tileY = 4, valueCoins = 145_000L, isBeam = false, isValuable = true))
          add(com.example.data.model.WorldGroundItem(itemId = "dragon_claws", name = "Dragon Claws", qty = 1, tileX = 10, tileY = 8, valueCoins = 8_500_000L, isBeam = true, isValuable = true))
        }
        WorldTheme.GRAND_EXCHANGE -> {
          add(com.example.data.model.WorldGroundItem(itemId = "super_combat_potion", name = "Super Combat Potion (4)", qty = 1, tileX = 11, tileY = 11, valueCoins = 24_000L, isBeam = false, isValuable = false))
          add(com.example.data.model.WorldGroundItem(itemId = "scythe_of_vitur", name = "Scythe of Vitur", qty = 1, tileX = 13, tileY = 3, valueCoins = 35_000_000L, isBeam = true, isValuable = true))
          add(com.example.data.model.WorldGroundItem(itemId = "coins", name = "Coins (150K)", qty = 150000, tileX = 8, tileY = 12, valueCoins = 150_000L, isBeam = false, isValuable = false))
        }
        WorldTheme.DOOM_LAIR -> {
          add(com.example.data.model.WorldGroundItem(itemId = "infernal_shard", name = "Infernal Shard", qty = 1, tileX = 9, tileY = 12, valueCoins = 25_000_000L, isBeam = true, isValuable = true))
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

  val chatLogs = remember {
    mutableStateListOf(
      WorldChatLog("Welcome to Old School RuneScape.", 0xFFFFD700),
      WorldChatLog("Your total level is 2277.", 0xFF00E5FF),
      WorldChatLog("Tap to walk • Hop ditch to enter Wilderness.", 0xFF81C784)
    )
  }

  fun addLog(msg: String, color: Long = 0xFFFFFFFF) {
    chatLogs.add(WorldChatLog(msg, color))
  }

  // Tutorial Island Step Actions Handler
  val handlePerformTutorialStep: (Int) -> Unit = { step ->
    when (step) {
      1 -> {
        onUpdateTutorialStep(2, false)
        onRewardItem("small_fishing_net", 1)
        onRewardItem("bronze_axe", 1)
        onRewardItem("tinderbox", 1)
        addLog("🎣 Survival Expert: Received Small Fishing Net, Bronze Axe & Tinderbox. Fish shrimp and light a fire!", 0xFFFFEE33)
      }
      2 -> {
        onAddXp("Fishing", 500)
        onAddXp("Woodcutting", 500)
        onAddXp("Firemaking", 500)
        onAddXp("Cooking", 500)
        onRewardItem("cooked_shrimp", 5)
        onRewardItem("pot_of_flour", 1)
        onRewardItem("bucket_of_water", 1)
        onUpdateTutorialStep(3, false)
        addLog("👨‍🍳 Master Chef: Received Pot of Flour & Bucket of Water. Combine to bake bread in the oven!", 0xFFFFEE33)
      }
      3 -> {
        onAddXp("Cooking", 750)
        onRewardItem("bread", 3)
        onUpdateTutorialStep(4, false)
        addLog("📜 Quest Guide: Inspect your Quest Tab in the side panel to view active quest logs.", 0xFFFFEE33)
      }
      4 -> {
        onUpdateTutorialStep(5, false)
        onRewardItem("bronze_pickaxe", 1)
        onRewardItem("hammer", 1)
        addLog("⛏️ Mining Instructor: Received Bronze Pickaxe & Hammer. Smelt copper/tin into a Bronze Bar and forge a dagger!", 0xFFFFEE33)
      }
      5 -> {
        onAddXp("Mining", 600)
        onAddXp("Smithing", 600)
        onRewardItem("bronze_dagger", 1)
        onRewardItem("bronze_sword", 1)
        onRewardItem("wooden_shield", 1)
        onRewardItem("shortbow", 1)
        onRewardItem("bronze_arrow", 50)
        onUpdateTutorialStep(6, false)
        addLog("⚔️ Combat Instructor: Equipped Bronze Dagger & Shortbow. Enter the rat cage to slay a Giant Rat!", 0xFFFFEE33)
      }
      6 -> {
        onAddXp("Attack", 1000)
        onAddXp("Strength", 1000)
        onAddXp("Ranged", 1000)
        onUpdateTutorialStep(7, false)
        addLog("✨ Brother Brace: Visit the chapel and activate your Thick Skin prayer in the Prayer Tab.", 0xFFFFEE33)
      }
      7 -> {
        onAddXp("Prayer", 800)
        onRewardItem("mind_rune", 100)
        onRewardItem("air_rune", 300)
        onUpdateTutorialStep(8, false)
        addLog("🔮 Magic Instructor: Received Mind & Air Runes. Cast Wind Strike on the Giant Rat!", 0xFFFFEE33)
      }
      8 -> {
        onAddXp("Magic", 1200)
        onRewardItem("coins", 250_000_000L)
        onRewardItem("super_combat_potion", 4)
        onRewardItem("cooked_shark", 20)
        onUpdateTutorialStep(8, true)
        onBroadcast("🎉 [TUTORIAL] ${player?.playerName ?: "Adventurer"} completed Tutorial Island and arrived at Edgeville Mainland!")
        addLog("✨ Teleported from Tutorial Island to Edgeville Mainland! Welcome to the main world!", 0xFF00FF00)
      }
    }
  }

  val handleSkipTutorial: () -> Unit = {
    onRewardItem("coins", 250_000_000L)
    onRewardItem("super_combat_potion", 4)
    onRewardItem("cooked_shark", 20)
    onUpdateTutorialStep(8, true)
    onBroadcast("⚡ [MAINLAND] ${player?.playerName ?: "Adventurer"} skipped Tutorial Island and arrived at Edgeville Mainland!")
    addLog("⚡ Tutorial skipped! Arrived safely at Edgeville Mainland with 250M GP starter pack.", 0xFF00E5FF)
  }

  // Active Entities positioned authentically across the 19x19 world grid
  val dynamicEntities = remember { mutableStateListOf<WorldEntity>() }
  LaunchedEffect(selectedTheme, frozenEntityId) {
    dynamicEntities.clear()
    when (selectedTheme) {
      WorldTheme.EDGEVILLE_WILDERNESS -> {
        dynamicEntities.addAll(
          listOf(
            // --- Inside Edgeville Bank (South, Y: 14..18) ---
            WorldEntity("bank_booth_1", "Bank Booth", tileX = 8, tileY = 16, type = "bank_booth"),
            WorldEntity("bank_booth_2", "Bank Booth", tileX = 10, tileY = 16, type = "bank_booth"),
            WorldEntity("banker", "Banker", tileX = 9, tileY = 17, type = "npc_banker", emoji = "🧑‍💼", combatLevel = 0),

            // --- Edgeville Town NPCs & Surroundings (South of Ditch, Y: 11..18) ---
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
            WorldEntity("runite_rock", "Runite Rock", tileX = 14, tileY = 3, type = "runite_rock"),
            WorldEntity("coal_rock", "Coal Rock", tileX = 15, tileY = 5, type = "coal_rock"),
            WorldEntity("teleport_obelisk", "Wilderness Obelisk", tileX = 9, tileY = 2, type = "teleport_obelisk"),
            WorldEntity("bones_loot", "Bones", tileX = 7, tileY = 7, type = "bones"),
            WorldEntity(
              id = "pker_bot",
              name = "Torva Pure",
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
    }
  }

  // Combat & Skilling state
  var gameTick by remember { mutableIntStateOf(0) }
  var currentCombatTarget by remember { mutableStateOf<WorldEntity?>(null) }
  var activeSkillingTarget by remember { mutableStateOf<WorldEntity?>(null) }
  var isAutoRetaliate by remember { mutableStateOf(true) }

  // Authentic 600ms OSRS Engine Tick Loop
  LaunchedEffect(selectedTheme) {
    while (true) {
      kotlinx.coroutines.delay(600L)
      gameTick++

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

      // 4. Continuous Combat Tick Engine (Player attacks every 4 ticks = 2.4s)
      currentCombatTarget?.let { target ->
        val entityInWorld = dynamicEntities.find { it.id == target.id }
        if (entityInWorld == null || entityInWorld.currentHp <= 0) {
          currentCombatTarget = null
        } else {
          // Player attack tick
          if (gameTick % 4 == 0) {
            val isSpec = isSpecActive && specEnergy >= 25
            var hit = 0
            if (isSpec) {
              val currentWeapon = (equippedItems.find { it.slotName.equals("WEAPON", ignoreCase = true) }?.itemId ?: "scythe_of_vitur").lowercase()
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
            } else {
              val rollMiss = kotlin.random.Random.nextFloat() < 0.10f
              hit = if (rollMiss) 0 else kotlin.random.Random.nextInt(18, 56)
              if (hit == 0) {
                addLog("You miss your strike against ${entityInWorld.name}.", 0xFF9E9E9E)
              } else {
                addLog("You strike ${entityInWorld.name} for $hit damage!", 0xFFFFEE33)
              }
            }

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
              onAddXp("Slayer", 1200L)
              currentCombatTarget = null

              // Drop ground loot
              val dropItem = if (entityInWorld.id == "pker_bot") "torva_full_helm" else "infernal_shard"
              val dropName = if (entityInWorld.id == "pker_bot") "Torva Full Helm" else "Infernal Shard"
              groundItemsState.add(
                com.example.data.model.WorldGroundItem(
                  itemId = dropItem,
                  name = dropName,
                  qty = 1L,
                  tileX = entityInWorld.tileX,
                  tileY = entityInWorld.tileY,
                  valueCoins = 35_000_000L,
                  isBeam = true,
                  isValuable = true
                )
              )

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

          // Enemy retaliation attack (every 4 ticks, offset by 2 ticks)
          if (entityInWorld.currentHp > 0 && (gameTick + 2) % 4 == 0) {
            if (entityInWorld.isFrozen) {
              addLog("${entityInWorld.name} is frozen and cannot retaliate.", 0xFF81D4FA)
            } else {
              val isBlocked = (activePrayer == OverheadPrayer.PROTECT_MELEE)
              val enemyHit = if (isBlocked) 0 else kotlin.random.Random.nextInt(6, 24)
              if (isBlocked) {
                addLog("Your Protect from Melee prayer absorbed ${entityInWorld.name}'s attack!", 0xFF00E5FF)
              } else {
                playerHp = (playerHp - enemyHit).coerceAtLeast(0)
                onUpdateVitals(playerHp, playerPrayer, specEnergy)
                addLog("${entityInWorld.name} hits you for $enemyHit damage!", 0xFFFF5252)

                if (playerHp == 0) {
                  addLog("☠️ Oh dear, you are dead!", 0xFFFF1744)
                  playerHp = playerMaxHp
                  onUpdateVitals(playerHp, playerPrayer, specEnergy)
                  currentCombatTarget = null
                  activeSkillingTarget = null
                  addLog("You respawn safely at Edgeville Bank.", 0xFFFFEE33)
                }
              }
            }
          }
        }
      }

      // 5. Continuous Skilling Tick Engine (Every 4 ticks = 2.4s)
      activeSkillingTarget?.let { skillingObj ->
        if (gameTick % 4 == 0) {
          when (skillingObj.type) {
            "yew_tree" -> {
              onAddXp("Woodcutting", 175L)
              onRewardItem("yew_logs", 1L)
              addLog("You get some yew logs. (+175 Woodcutting XP)", 0xFFFFEE33)

              if (kotlin.random.Random.nextFloat() < 0.35f) {
                val treeIdx = dynamicEntities.indexOfFirst { it.id == skillingObj.id }
                if (treeIdx != -1) {
                  dynamicEntities[treeIdx] = dynamicEntities[treeIdx].copy(type = "tree_stump", name = "Tree Stump")
                  addLog("The yew tree has been chopped down.", 0xFFBCAAA4)
                  activeSkillingTarget = null

                  coroutineScope.launch {
                    kotlinx.coroutines.delay(15_000L)
                    val regrowIdx = dynamicEntities.indexOfFirst { it.id == skillingObj.id }
                    if (regrowIdx != -1) {
                      dynamicEntities[regrowIdx] = dynamicEntities[regrowIdx].copy(type = "yew_tree", name = "Yew Tree")
                      addLog("The yew tree has regrown.", 0xFF81C784)
                    }
                  }
                }
              }
            }
            "dead_tree" -> {
              onAddXp("Woodcutting", 40L)
              onRewardItem("logs", 1L)
              addLog("You get some dry twigs and logs. (+40 Woodcutting XP)", 0xFFFFEE33)
            }
            "runite_rock" -> {
              onAddXp("Mining", 125L)
              onRewardItem("runite_ore", 1L)
              addLog("You manage to mine some runite ore! (+125 Mining XP)", 0xFFFFEE33)

              val rockIdx = dynamicEntities.indexOfFirst { it.id == skillingObj.id }
              if (rockIdx != -1) {
                dynamicEntities[rockIdx] = dynamicEntities[rockIdx].copy(type = "empty_rock", name = "Depleted Rock")
                addLog("There is currently no ore left in this rock.", 0xFFB0BEC5)
                activeSkillingTarget = null

                coroutineScope.launch {
                  kotlinx.coroutines.delay(15_000L)
                  val respawnIdx = dynamicEntities.indexOfFirst { it.id == skillingObj.id }
                  if (respawnIdx != -1) {
                    dynamicEntities[respawnIdx] = dynamicEntities[respawnIdx].copy(type = "runite_rock", name = "Runite Rock")
                    addLog("The runite ore vein has replenished.", 0xFF00E5FF)
                  }
                }
              }
            }
            "coal_rock" -> {
              onAddXp("Mining", 50L)
              onRewardItem("coal", 1L)
              addLog("You mine a lump of coal. (+50 Mining XP)", 0xFFFFEE33)
            }
            "fishing_spot" -> {
              onAddXp("Fishing", 150L)
              onRewardItem("raw_shark", 1L)
              addLog("You catch a raw shark from the river! (+150 Fishing XP)", 0xFF00E5FF)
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

  // Weapon detection
  val weaponId = equippedItems.find { it.slotName == "WEAPON" }?.itemId ?: "scythe_of_vitur_overcharged"

  val rspsScrollState = rememberScrollState()

  // Authentically wrap the 2.5D Isometric World Canvas inside the OSRS Mobile HUD Overlay
  Box(modifier = modifier.fillMaxSize()) {
    OsrsClassicHudOverlay(
      currentHp = playerHp,
      maxHp = playerMaxHp,
      currentPrayer = playerPrayer,
      maxPrayer = playerMaxPrayer,
      runEnergy = runEnergy,
      isRunActive = isRunActive,
      specEnergy = specEnergy,
      isSpecActive = isSpecActive,
      wildernessLevel = dynamicWildernessLevel,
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
          addLog("You drop the ${itemDef.name.lowercase()}.", 0xFFFFEE33)
        }
      },
      onItemClick = { slotIndex ->
        val item = inventory.getOrNull(slotIndex)
        if (item != null) {
          val itemDef = GameCatalog.getItem(item.itemId)
          when {
            itemDef.healAmount > 0 || itemDef.name.contains("Shark", ignoreCase = true) || itemDef.name.contains("Karambwan", ignoreCase = true) || itemDef.name.contains("Manta", ignoreCase = true) -> {
              onConsumeItem(slotIndex)
              val healAmt = if (itemDef.healAmount > 0) itemDef.healAmount else 20
              playerHp = (playerHp + healAmt).coerceAtMost(playerMaxHp)
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              addLog("You eat the ${itemDef.name.lowercase()}. It heals some health.", 0xFFFFEE33)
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
              addLog("You bury the ${itemDef.name.lowercase()}. The gods are pleased. (+72 Prayer XP)", 0xFF00E5FF)
            }
            itemDef.name.contains("Casket", ignoreCase = true) || itemDef.name.contains("Clue", ignoreCase = true) || itemDef.id.contains("casket", ignoreCase = true) -> {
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
      },
      onResetCompass = {
        addLog("Compass reset to face North.", 0xFFFFFFFF)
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
              onRewardItem("runite_bar", 1L)
              onAddXp("Magic", 53L * 4)
              onAddXp("Smithing", 50L * 4)
              addLog("🔥 Superheat: You smelt ${def.name} into a Runite Bar! (+53 Magic XP, +50 Smithing XP)", 0xFFFF9100)
            } else {
              onRewardItem("runite_bar", 1L)
              onAddXp("Magic", 53L * 4)
              onAddXp("Smithing", 50L * 4)
              addLog("🔥 Superheat: You smelt pure ore into a Runite Bar! (+53 Magic XP, +50 Smithing XP)", 0xFFFF9100)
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
          "Lumbridge Tele" -> {
            selectedTheme = WorldTheme.GRAND_EXCHANGE
            onAddXp("Magic", 55L * 4)
            addLog("🏰 Teleported to Lumbridge Plaza! (+55 Magic XP)", 0xFF00E5FF)
          }
          "Varrock Tele" -> {
            selectedTheme = WorldTheme.GRAND_EXCHANGE
            onAddXp("Magic", 55L * 4)
            addLog("🏛️ Teleported to Varrock Grand Exchange! (+55 Magic XP)", 0xFF00E5FF)
          }
          "Falador Tele" -> {
            selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
            onAddXp("Magic", 55L * 4)
            addLog("🛡️ Teleported to Falador Outskirts! (+55 Magic XP)", 0xFF00E5FF)
          }
          "Camelot Tele" -> {
            selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
            onAddXp("Magic", 55L * 4)
            addLog("⚔️ Teleported to Camelot Castle! (+55 Magic XP)", 0xFF00E5FF)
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
        addLog("Combat style set to: $style.", 0xFFFFEE33)
      },
      isAutoRetaliate = isAutoRetaliate,
      onToggleAutoRetaliate = {
        isAutoRetaliate = !isAutoRetaliate
        addLog("Auto Retaliate is now ${if (isAutoRetaliate) "ON" else "OFF"}.", 0xFFFFEE33)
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
        selectedTheme = when (selectedTheme) {
          WorldTheme.EDGEVILLE_WILDERNESS -> WorldTheme.GRAND_EXCHANGE
          WorldTheme.GRAND_EXCHANGE -> WorldTheme.DOOM_LAIR
          WorldTheme.DOOM_LAIR -> WorldTheme.EDGEVILLE_WILDERNESS
        }
        addLog("Teleported to ${selectedTheme.title}.", 0xFFFFEE33)
      },
      onExecuteCommand = { cmd ->
        when (cmd.lowercase().trim()) {
          "::home" -> {
            selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
            addLog("Teleported to Edgeville.", 0xFFFFEE33)
          }
          "::wildy" -> {
            selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
            addLog("Warning: Teleported into deep Wilderness!", 0xFFFFEE33)
          }
          "::ge" -> {
            selectedTheme = WorldTheme.GRAND_EXCHANGE
            addLog("Teleported to Grand Exchange.", 0xFFFFEE33)
          }
          "::spec" -> {
            specEnergy = 100
            isSpecActive = false
            onUpdateVitals(playerHp, playerPrayer, specEnergy)
            addLog("Special Attack energy restored to 100%.", 0xFFFFEE33)
          }
          "::heal" -> {
            playerHp = playerMaxHp
            playerPrayer = playerMaxPrayer
            runEnergy = 100
            onUpdateVitals(playerHp, playerPrayer, specEnergy)
            addLog("Hitpoints, Prayer, and Run Energy restored.", 0xFFFFEE33)
          }
          "::customize", "::char", "::design" -> {
            isCustomizationDialogOpen = true
            addLog("Opening Character Design & Account Setup panel...", 0xFFFFEE33)
          }
          "::tutorial" -> {
            onUpdateTutorialStep(1, false)
            addLog("Resetting tutorial to Step 1: Tutorial Island!", 0xFFFFEE33)
          }
          else -> {
            addLog("Unknown command: $cmd", 0xFFFFFFFF)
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
      gameViewport = {
        // Center 2.5D Isometric World Canvas
        OsrsTileWorldCanvas(
          modifier = Modifier.fillMaxSize(),
          theme = selectedTheme,
          weaponType = if (weaponId.contains("bow")) "bow" else if (weaponId.contains("godsword")) "godsword" else "scythe",
          activePrayer = activePrayer,
          isSkulled = selectedTheme == WorldTheme.EDGEVILLE_WILDERNESS,
          playerHpPercent = playerHp.toFloat() / playerMaxHp.toFloat(),
          playerCombatLevel = 126,
          equippedItems = equippedItems,
          entities = dynamicEntities,
          worldGroundItems = groundItemsState,
          markedTiles = markedTilesState,
          showTrueTile = showTrueTile,
          activeEmote = activeEmote,
          onPlayerTileChanged = { tx, ty ->
            if (selectedTheme == WorldTheme.EDGEVILLE_WILDERNESS) {
              if (ty < 10 && playerCurrentTileY >= 10) {
                addLog("You jump north over the Wilderness Ditch. Danger! You have entered Wilderness Level ${10 - ty}.", 0xFFFF1744)
              } else if (ty >= 10 && playerCurrentTileY < 10) {
                addLog("You jump south over the Wilderness Ditch into safe territory.", 0xFF81C784)
              }
            }
            playerCurrentTileX = tx
            playerCurrentTileY = ty
          },
          onTileClicked = { tx, ty ->
            currentCombatTarget = null
            activeSkillingTarget = null
            if (isRunActive) {
              runEnergy = (runEnergy - 2).coerceAtLeast(0)
              if (runEnergy == 0) {
                isRunActive = false
                addLog("You ran out of run energy!", 0xFFFFFFFF)
              }
              addLog("Ran to tile ($tx, $ty)", 0xFFFFFFFF)
            } else {
              addLog("Walked to tile ($tx, $ty)", 0xFFFFFFFF)
            }
          },
          onOpenContextMenu = { tx, ty, entity ->
            currentMenuTarget = WorldMenuTarget(tx, ty, entity)
          },
          onEntityClicked = { entity ->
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
              "runite_rock", "coal_rock" -> {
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
                activeNpcDialog = OsrsNpcDialogData(
                  npcName = "Duradel",
                  portraitEmoji = "💀",
                  subtitle = "Greetings, warrior! I am Duradel, the master of Slayer. Are you seeking a deadly task in the depths of the Wilderness or Boss Lairs?",
                  options = listOf(
                    "Assign me a Boss Slayer task" to {
                      onAddXp("Slayer", 500L)
                      addLog("🗡️ Duradel: Assigned task to slay 5 Wilderness Bosses! (+500 Slayer XP)", 0xFFFFD700)
                      activeNpcDialog = null
                    },
                    "Check Slayer Streak (240 Completed)" to {
                      addLog("🗡️ Duradel: You have completed 240 tasks in a row! You hold 1,450 Slayer points.", 0xFF00E5FF)
                      activeNpcDialog = null
                    },
                    "Claim Slayer Rewards (+250 Pts)" to {
                      addLog("✨ Duradel: Granted 250 bonus Slayer reward points!", 0xFF00E676)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "npc_wise_old_man" -> {
                activeNpcDialog = OsrsNpcDialogData(
                  npcName = "Wise Old Man",
                  portraitEmoji = "🧙",
                  subtitle = "Ah, young adventurer! I have travelled every corner of Gielinor and looted the Draynor bank in my youth. What wisdom do you seek?",
                  options = listOf(
                    "Tell me about the Wilderness Ditch" to {
                      addLog("🧙 Wise Old Man: Crossing north past the ditch enters full PvP territory. Keep your Protect Item prayer ready!", 0xFFFFEE33)
                      activeNpcDialog = null
                    },
                    "Receive Ancient Blessing (+Max Prayer)" to {
                      playerPrayer = playerMaxPrayer
                      onUpdateVitals(playerHp, playerPrayer, specEnergy)
                      addLog("✨ Wise Old Man: Chanted an ancient prayer! Your prayer points are fully restored!", 0xFF00E5FF)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "npc_town_crier" -> {
                activeNpcDialog = OsrsNpcDialogData(
                  npcName = "Town Crier",
                  portraitEmoji = "📢",
                  subtitle = "Hear ye, hear ye! Grand Exchange prices are soaring, and dangerous beasts lurk north of Edgeville!",
                  options = listOf(
                    "Open Grand Exchange" to {
                      isGrandExchangeOpen = true
                      activeNpcDialog = null
                    },
                    "Wilderness Rules" to {
                      addLog("📢 Town Crier: Beware of skulled players in the deep Wilderness!", 0xFFFF5252)
                      activeNpcDialog = null
                    },
                    "Goodbye" to { activeNpcDialog = null }
                  )
                )
              }
              "npc_banker", "bank_chest", "bank_booth" -> {
                if (entity.id == "ge_clerk") {
                  isGrandExchangeOpen = true
                  addLog("Grand Exchange opened. Welcome to the Exchange!", 0xFFFFEE33)
                } else {
                  activeNpcDialog = OsrsNpcDialogData(
                    npcName = "Banker",
                    portraitEmoji = "🧑‍💼",
                    subtitle = "Welcome to the Bank of RuneScape! How may I assist with your vault today?",
                    options = listOf(
                      "Open Bank Vault" to {
                        isBankOpen = true
                        activeNpcDialog = null
                      },
                      "Deposit All Items" to {
                        addLog("Banker: Deposited all items into your secure bank vault.", 0xFF81C784)
                        activeNpcDialog = null
                      },
                      "Goodbye" to { activeNpcDialog = null }
                    )
                  )
                }
              }
              "loot_coins" -> {
                addLog("You pick up the coins.", 0xFFFFEE33)
              }
              "wooden_fence" -> {
                addLog("A sturdy wooden fence borders the perimeter.", 0xFF8D6E63)
              }
            }
          }
        )
      }
    )

    // Tutorial Island Progress & Guidance Overlay
    if (!isTutorialCompleted && currentTutorialStep > 0) {
      OsrsTutorialIslandOverlay(
        currentStep = currentTutorialStep,
        isTutorialCompleted = isTutorialCompleted,
        onPerformTutorialStep = handlePerformTutorialStep,
        onSkipTutorial = handleSkipTutorial,
        modifier = Modifier.align(Alignment.TopCenter)
      )
    }

  // 6. Authentic OSRS "Choose Option" Context Menu Dialog
  currentMenuTarget?.let { target ->
    val menuActions = mutableListOf<ChooseOptionAction>()

    // Ground items on targeted tile
    val itemsOnTile = groundItemsState.filter { it.tileX == target.tileX && it.tileY == target.tileY }
    itemsOnTile.forEach { gItem ->
      val itemColor = when {
        gItem.isBeam || gItem.valueCoins >= 5_000_000L -> Color(0xFFE040FB)
        gItem.valueCoins >= 100_000L -> Color(0xFFFF9100)
        gItem.valueCoins >= 10_000L -> Color(0xFFFFD700)
        else -> OsrsGreen
      }
      menuActions.add(
        ChooseOptionAction(
          actionName = "Take",
          targetName = if (gItem.qty > 1) "${gItem.name} (${gItem.qty})" else gItem.name,
          targetColor = itemColor
        ) {
          currentMenuTarget = null
          onRewardItem(gItem.itemId, gItem.qty)
          groundItemsState.remove(gItem)
          val formattedCoins = java.text.NumberFormat.getNumberInstance(java.util.Locale.US).format(gItem.valueCoins)
          if (gItem.isValuable || gItem.valueCoins >= 100_000L) {
            addLog("Valuable drop: ${gItem.name} ($formattedCoins coins)!", 0xFF00E676)
          } else {
            addLog("You picked up: ${gItem.name}.", 0xFFFFFFFF)
          }
        }
      )
    }

    target.entity?.let { entity ->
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
              addLog("Attacking ${entity.name}...", 0xFFFF9800)
            }
          )
          menuActions.add(
            ChooseOptionAction(
              actionName = "Cast Ice Barrage",
              targetName = entity.name,
              targetColor = OsrsCyan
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
              targetColor = OsrsGreen
            ) {
              currentMenuTarget = null
              onAddXp("Woodcutting", 175L)
              addLog("You cut some yew logs! (+175 Woodcutting XP)", 0xFF00E676)
            }
          )
        }
        "runite_rock" -> {
          menuActions.add(
            ChooseOptionAction(
              actionName = "Mine",
              targetName = entity.name,
              targetColor = OsrsCyan
            ) {
              currentMenuTarget = null
              onAddXp("Mining", 125L)
              addLog("You mine some runite ore! (+125 Mining XP)", 0xFF00E5FF)
            }
          )
        }
        "altar" -> {
          menuActions.add(
            ChooseOptionAction(
              actionName = "Pray-at",
              targetName = entity.name,
              targetColor = OsrsPrayerCyan
            ) {
              currentMenuTarget = null
              playerPrayer = playerMaxPrayer
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              addLog("Your prayer points have been restored to $playerMaxPrayer!", 0xFF00ACC1)
            }
          )
        }
        "bank_chest" -> {
          menuActions.add(
            ChooseOptionAction(
              actionName = "Open",
              targetName = entity.name,
              targetColor = OsrsYellow
            ) {
              currentMenuTarget = null
              addLog("Bank chest opened. Welcome to ImpactPS bank!", 0xFFFFD700)
            }
          )
        }
        "loot_coins" -> {
          menuActions.add(
            ChooseOptionAction(
              actionName = "Take",
              targetName = entity.name,
              targetColor = OsrsOrange
            ) {
              currentMenuTarget = null
              addLog("You pick up the loot from the ground! (+150,000 GP)", 0xFFFFD700)
            }
          )
        }
      }

      menuActions.add(
        ChooseOptionAction(
          actionName = "Examine",
          targetName = entity.name,
          targetColor = OsrsCyan
        ) {
          currentMenuTarget = null
          addLog("It's a ${entity.name} located at (${entity.tileX}, ${entity.tileY}).", 0xFFB0BEC5)
        }
      )
    }

    menuActions.add(
      ChooseOptionAction(
        actionName = "Walk here",
        targetName = "(${target.tileX}, ${target.tileY})",
        targetColor = OsrsYellow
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
          addLog("📍 Marked tile (${target.tileX}, ${target.tileY}) with RuneLite Ground Marker.", 0xFF00E5FF)
        }
      }
    )

    menuActions.add(
      ChooseOptionAction(
        actionName = "Examine",
        targetName = "Tile (${target.tileX}, ${target.tileY})",
        targetColor = OsrsTextParchment
      ) {
        currentMenuTarget = null
        addLog("A standard terrain tile at coordinates (${target.tileX}, ${target.tileY}).", 0xFFB0BEC5)
      }
    )

    menuActions.add(
      ChooseOptionAction(
        actionName = "Cancel",
        targetName = "",
        targetColor = OsrsTextMuted
      ) {
        currentMenuTarget = null
      }
    )

    OsrsChooseOptionDialog(
      title = "Choose Option",
      actions = menuActions,
      onDismiss = { currentMenuTarget = null }
    )
  }

  // --- Authentic OSRS Clue Scroll Reward Casket Dialog ---
  activeClueRewards?.let { rewards ->
    OsrsClueRewardDialog(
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

  // --- Character Customization Screen ---
  val shouldShowCreationDialog = isCustomizationDialogOpen || (!isTutorialCompleted && currentTutorialStep == 0)
  if (shouldShowCreationDialog) {
    OsrsCharacterCreationDialog(
      initialName = player?.playerName ?: "ImpactLegend",
      onConfirmCustomization = { name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType ->
        onSaveCustomization(name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType)
        onUpdateTutorialStep(1, false)
        isCustomizationDialogOpen = false
        addLog("👤 Character customization saved for $name ($accountType Mode). Arrived on Tutorial Island!", 0xFFFFEE33)
      },
      onDismiss = { isCustomizationDialogOpen = false }
    )
  }

  // --- Authentic OSRS Bank Dialog ---
  if (isBankOpen) {
    if (player?.accountType == "Ultimate Ironman") {
      LaunchedEffect(Unit) {
        addLog("🚫 Ultimate Ironmen cannot use banks! You must rely solely on your 28 inventory slots.", 0xFFFF3333)
        isBankOpen = false
      }
    } else {
      OsrsBankDialog(
        inventory = inventory,
        playerCoins = player?.coins ?: 250_000_000L,
        onDepositItem = { slotIndex, amt ->
          onDropItem(slotIndex)
          addLog("Deposited item into the Bank of RuneScape.", 0xFFFFEE33)
        },
        onWithdrawItem = { itemId, amt ->
          onRewardItem(itemId, amt)
          val itemDef = GameCatalog.getItem(itemId)
          addLog("Withdrew ${itemDef.name} from bank.", 0xFFFFEE33)
        },
        onDepositAllInventory = {
          inventory.forEach { onDropItem(it.slotIndex) }
          addLog("Deposited all inventory items into bank.", 0xFFFFEE33)
        },
        onDismiss = { isBankOpen = false }
      )
    }
  }

  // --- Authentic OSRS Grand Exchange Dialog ---
  if (isGrandExchangeOpen) {
    OsrsGrandExchangeDialog(
      inventory = inventory,
      playerCoins = player?.coins ?: 250_000_000L,
      onBuyItem = { itemId, qty, priceEach ->
        val itemDef = GameCatalog.getItem(itemId)
        onRewardItem(itemId, qty.toLong())
        addLog("Bought $qty x ${itemDef.name} on the Grand Exchange!", 0xFF00E676)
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
        addLog("Grand Exchange offer collected from slot ${slotId + 1}.", 0xFF00E676)
      },
      onDismiss = { isGrandExchangeOpen = false }
    )
  }

  // --- Authentic OSRS Smelting Furnace Dialog ---
  if (isFurnaceOpen) {
    OsrsSmeltingDialog(
      onSmelt = { barName, qty, xpEach ->
        onAddXp("Smithing", xpEach * qty)
        onRewardItem(barName.lowercase().replace(" ", "_"), qty.toLong())
        addLog("🔥 Smelted $qty x $barName in the furnace! (+${xpEach * qty} Smithing XP)", 0xFFFF9800)
      },
      onCook = { foodName, qty, xpEach ->
        onAddXp("Cooking", xpEach * qty)
        onRewardItem(foodName.lowercase().replace(" ", "_"), qty.toLong())
        addLog("🍳 Cooked $qty x $foodName on the furnace range! (+${xpEach * qty} Cooking XP)", 0xFF00E676)
      },
      onDismiss = { isFurnaceOpen = false }
    )
  }

  // --- Authentic OSRS Anvil Smithing Dialog ---
  if (isAnvilOpen) {
    OsrsAnvilSmithingDialog(
      onSmith = { itemName, qty, xpEach ->
        onAddXp("Smithing", xpEach * qty)
        onRewardItem(itemName.lowercase().replace(" ", "_"), qty.toLong())
        addLog("🔨 Hammered $qty x $itemName on the anvil! (+${xpEach * qty} Smithing XP)", 0xFF00E5FF)
      },
      onDismiss = { isAnvilOpen = false }
    )
  }

  // --- Authentic OSRS Chaos Altar Dialog ---
  if (isChaosAltarOpen) {
    OsrsChaosAltarDialog(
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

  // --- Authentic OSRS World Switcher Dialog ---
  if (isWorldSwitcherOpen) {
    OsrsWorldSwitcherDialog(
      currentWorld = currentWorldNumber,
      onSelectWorld = { worldInfo ->
        currentWorldNumber = worldInfo.worldNumber
        selectedTheme = worldInfo.targetTheme
        addLog("Switched to World ${worldInfo.worldNumber} (${worldInfo.activity}).", 0xFFFFEE33)
      },
      onDismiss = { isWorldSwitcherOpen = false }
    )
  }

  // --- Authentic OSRS NPC Talking Head Dialog Box ---
  activeNpcDialog?.let { dialogData ->
    OsrsNpcDialogModal(
      dialogData = dialogData,
      onDismiss = { activeNpcDialog = null }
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
 * Authentic OSRS Clue Scroll Reward Casket Parchment Dialog.
 */
@Composable
fun OsrsClueRewardDialog(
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
        .border(2.5.dp, OsrsBorderGold, RoundedCornerShape(8.dp))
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
            color = OsrsGold,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
          }
        }

        Text(
          text = "You open the Master Casket and find:",
          color = OsrsTextParchment,
          fontSize = 11.sp,
          fontFamily = OsrsFontFamily,
          style = DefaultOsrsTextStyle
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
                  color = if (item.isRare) Color(0xFFFF80AB) else OsrsYellow,
                  fontSize = 8.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = OsrsFontFamily,
                  style = DefaultOsrsTextStyle,
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis
                )
                Text(
                  text = if (item.quantity > 1) "x${item.quantity}" else "${item.valueCoins / 1000}K GP",
                  color = OsrsGold,
                  fontSize = 7.5.sp,
                  fontFamily = OsrsFontFamily,
                  style = DefaultOsrsTextStyle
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
            .border(1.dp, OsrsBorderGold, RoundedCornerShape(4.dp))
            .padding(horizontal = 8.dp, vertical = 6.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "Total Casket Value:",
            color = OsrsTextParchment,
            fontSize = 10.sp,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
          Text(
            text = "${String.format("%,d", totalVal)} GP",
            color = OsrsGold,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
        }

        // Claim Button
        Button(
          onClick = onClaimAll,
          colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF6A4E23)),
          shape = RoundedCornerShape(4.dp),
          modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, OsrsBorderGold, RoundedCornerShape(4.dp))
        ) {
          Text(
            text = "Claim & Bank All Loot",
            color = OsrsYellow,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
        }
      }
    }
  }
}

/**
 * Authentic OSRS Smelting Furnace & Cooking Range Dialog.
 */
@Composable
fun OsrsSmeltingDialog(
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
    Triple("Runite Bar", "1 Runite + 8 Coal", Pair(50L, "🟦")),
    Triple("Cooked Shark", "1 Raw Shark (Cooking)", Pair(210L, "🦈"))
  )

  var selectedIndex by remember { mutableIntStateOf(3) } // Steel bar default

  androidx.compose.ui.window.Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(340.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(Color(0xFF261D13))
        .border(2.dp, OsrsBorderGold, RoundedCornerShape(8.dp))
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
            color = OsrsGold,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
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
                .border(1.dp, if (isSelected) OsrsGold else Color(0xFF382A1B), RoundedCornerShape(3.dp))
                .clickable { selectedIndex = idx }
                .padding(horizontal = 6.dp, vertical = 4.dp),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(text = extra.second, fontSize = 14.sp)
                Column {
                  Text(text = name, color = if (isSelected) OsrsYellow else OsrsTextParchment, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
                  Text(text = req, color = OsrsTextMuted, fontSize = 7.5.sp, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
                }
              }
              Text(text = "+${extra.first} XP", color = OsrsCyan, fontSize = 8.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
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
                .border(1.dp, OsrsBorderGold, RoundedCornerShape(4.dp))
            ) {
              Text(
                text = if (qty == 28) "Smelt All" else "Smelt $qty",
                color = OsrsYellow,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily,
                style = DefaultOsrsTextStyle
              )
            }
          }
        }
      }
    }
  }
}

/**
 * Authentic OSRS Anvil Smithing Dialog.
 */
@Composable
fun OsrsAnvilSmithingDialog(
  onSmith: (itemName: String, qty: Int, xpEach: Long) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val smithingItems = listOf(
    Triple("Rune Dagger", "1 Rune Bar • Req 85 Smithing", Pair(75L, "🗡️")),
    Triple("Rune Scimitar", "2 Rune Bars • Req 90 Smithing", Pair(150L, "⚔️")),
    Triple("Rune Warhammer", "3 Rune Bars • Req 89 Smithing", Pair(225L, "🔨")),
    Triple("Rune Platelegs", "3 Rune Bars • Req 99 Smithing", Pair(225L, "👖")),
    Triple("Rune Platebody", "5 Rune Bars • Req 99 Smithing", Pair(375L, "🛡️")),
    Triple("Godsword Blade", "3 Godsword Shards (Smelt Blade)", Pair(500L, "✨"))
  )

  var selectedIndex by remember { mutableIntStateOf(1) } // Rune Scimitar default

  androidx.compose.ui.window.Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = modifier
        .width(340.dp)
        .clip(RoundedCornerShape(8.dp))
        .background(Color(0xFF261D13))
        .border(2.dp, OsrsBorderGold, RoundedCornerShape(8.dp))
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
            color = OsrsGold,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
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
                .border(1.dp, if (isSelected) OsrsGold else Color(0xFF382A1B), RoundedCornerShape(3.dp))
                .clickable { selectedIndex = idx }
                .padding(horizontal = 6.dp, vertical = 4.dp),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(text = extra.second, fontSize = 14.sp)
                Column {
                  Text(text = name, color = if (isSelected) OsrsYellow else OsrsTextParchment, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
                  Text(text = req, color = OsrsTextMuted, fontSize = 7.5.sp, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
                }
              }
              Text(text = "+${extra.first} XP", color = OsrsCyan, fontSize = 8.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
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
                .border(1.dp, OsrsBorderGold, RoundedCornerShape(4.dp))
            ) {
              Text(
                text = if (qty == 20) "Forge All" else "Forge $qty",
                color = OsrsYellow,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily,
                style = DefaultOsrsTextStyle
              )
            }
          }
        }
      }
    }
  }
}

/**
 * Authentic OSRS Chaos Altar Offering Dialog (350% 3.5x Prayer XP).
 */
@Composable
fun OsrsChaosAltarDialog(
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
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
          }
        }

        Text(
          text = "The chaotic energies grant 350% (3.5x) Prayer experience for bone sacrifices, with a 50% chance to preserve the bones!",
          color = OsrsTextParchment,
          fontSize = 8.5.sp,
          fontFamily = OsrsFontFamily,
          style = DefaultOsrsTextStyle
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
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
          )
        }

        Text(
          text = "Offer Bones for 350% XP:",
          color = OsrsGold,
          fontSize = 9.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = OsrsFontFamily,
          style = DefaultOsrsTextStyle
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
            Text(text = "🦴 $name", color = OsrsTextParchment, fontSize = 9.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
            Text(text = "+$xp Prayer XP (3.5x)", color = Color(0xFFFFD700), fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, style = DefaultOsrsTextStyle)
          }
        }
      }
    }
  }
}

/**
 * NPC Dialogue Data definition.
 */
data class OsrsNpcDialogData(
  val npcName: String,
  val portraitEmoji: String,
  val subtitle: String,
  val options: List<Pair<String, () -> Unit>>
)

/**
 * Authentic Old School RuneScape NPC Talking Head Dialogue Box.
 * Positioned in the classic chatbox location with animated character head,
 * classic typography, and branching dialogue choices.
 */
@Composable
fun OsrsNpcDialogModal(
  dialogData: OsrsNpcDialogData,
  onDismiss: () -> Unit
) {
  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(Color(0x73000000))
      .clickable { onDismiss() }
      .testTag("osrs_npc_dialog_modal"),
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
          .border(2.dp, OsrsBorderGold, RoundedCornerShape(6.dp))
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
              color = OsrsYellow,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily,
              style = DefaultOsrsTextStyle
            )
          }
          IconButton(onClick = onDismiss, modifier = Modifier.size(20.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = OsrsTextMuted)
          }
        }

        Spacer(modifier = Modifier.height(4.dp))

        // Main NPC Box: Portrait on Left + Spoken Text & Choices on Right
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalAlignment = Alignment.Top
        ) {
          // NPC Portrait Frame (Classic OSRS Inset Box)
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
                color = OsrsTextMuted,
                fontSize = 7.sp,
                fontFamily = OsrsFontFamily,
                style = DefaultOsrsTextStyle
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
                color = OsrsTextParchment,
                fontSize = 10.5.sp,
                lineHeight = 14.sp,
                fontFamily = OsrsFontFamily,
                style = DefaultOsrsTextStyle
              )
            }

            // Choice Options / "Click here to continue"
            if (dialogData.options.isNotEmpty()) {
              Text(
                text = "Select an Option:",
                color = OsrsGold,
                fontSize = 8.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily,
                style = DefaultOsrsTextStyle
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
                      color = OsrsYellow,
                      fontSize = 8.5.sp,
                      fontWeight = FontWeight.Bold
                    )
                    Text(
                      text = label,
                      color = if (label == "Goodbye") Color(0xFFFF8A80) else OsrsYellow,
                      fontSize = 9.5.sp,
                      fontWeight = FontWeight.SemiBold,
                      fontFamily = OsrsFontFamily,
                      style = DefaultOsrsTextStyle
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
