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
import com.example.ui.components.OsrsBankDialog
import com.example.ui.components.OsrsGrandExchangeDialog
import com.example.ui.components.OsrsWorldSwitcherDialog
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
import androidx.compose.runtime.setValue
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
  modifier: Modifier = Modifier
) {
  var selectedTheme by remember { mutableStateOf(WorldTheme.EDGEVILLE_WILDERNESS) }
  var showTrueTile by remember { mutableStateOf(true) }
  var isMobileHudMode by remember { mutableStateOf(true) }
  var currentMenuTarget by remember { mutableStateOf<WorldMenuTarget?>(null) }
  var frozenEntityId by remember { mutableStateOf<String?>(null) }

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

  // Passive Run Energy Regeneration
  LaunchedEffect(Unit) {
    while (true) {
      kotlinx.coroutines.delay(1500L)
      if (!isRunActive && runEnergy < 100) {
        runEnergy = (runEnergy + 2).coerceAtMost(100)
      }
    }
  }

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

  // Active Entities positioned authentically across the 19x19 world grid
  val entities = remember(selectedTheme, frozenEntityId) {
    when (selectedTheme) {
      WorldTheme.EDGEVILLE_WILDERNESS -> {
        listOf(
          // --- Inside Edgeville Bank (South, Y: 14..18) ---
          WorldEntity("bank_booth_1", "Bank Booth", tileX = 8, tileY = 16, type = "bank_booth"),
          WorldEntity("bank_booth_2", "Bank Booth", tileX = 10, tileY = 16, type = "bank_booth"),
          WorldEntity("banker", "Banker", tileX = 9, tileY = 17, type = "bank_chest", emoji = "🧑‍💼", combatLevel = 0),

          // --- Edgeville Town & Surroundings (South of Ditch, Y: 11..18) ---
          WorldEntity("furnace", "Furnace", tileX = 3, tileY = 15, type = "furnace"),
          WorldEntity("anvil", "Anvil", tileX = 4, tileY = 16, type = "anvil"),
          WorldEntity("fence_1", "Fence", tileX = 13, tileY = 13, type = "wooden_fence"),
          WorldEntity("fence_2", "Fence", tileX = 13, tileY = 15, type = "wooden_fence"),
          WorldEntity("yew_tree_1", "Yew Tree", tileX = 14, tileY = 14, type = "yew_tree"),
          WorldEntity("yew_tree_2", "Yew Tree", tileX = 15, tileY = 16, type = "yew_tree"),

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
      }

      WorldTheme.GRAND_EXCHANGE -> {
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
          WorldEntity("yew_tree", "Grand Oak", tileX = 14, tileY = 14, type = "yew_tree"),
          WorldEntity("loot", "Coins (150K)", tileX = 8, tileY = 12, type = "loot_coins")
        )
      }

      WorldTheme.DOOM_LAIR -> {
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
        val target = entities.find { it.type == "boss" }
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
      activeCombatStyle = activeCombatStyle,
      onSelectCombatStyle = { style ->
        activeCombatStyle = style
        addLog("Combat style set to: $style.", 0xFFFFEE33)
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
          else -> {
            addLog("Unknown command: $cmd", 0xFFFFFFFF)
          }
        }
      },
      onBroadcastChatMessage = { msg ->
        onBroadcast(msg)
        addLog("[You]: $msg", 0xFFFFEE33)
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
          entities = entities,
          worldGroundItems = groundItemsState,
          showTrueTile = showTrueTile,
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
            if (isRunActive) {
              runEnergy = (runEnergy - 3).coerceAtLeast(0)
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
              "yew_tree" -> {
                addLog("You swing your axe at the yew tree...", 0xFFFFFFFF)
                onAddXp("Woodcutting", 175L)
                addLog("You get some yew logs. (+175 Woodcutting XP)", 0xFFFFEE33)
              }
              "dead_tree" -> {
                addLog("You swing your axe at the dead tree...", 0xFFFFFFFF)
                onAddXp("Woodcutting", 35L)
                addLog("You get some dry twigs. (+35 Woodcutting XP)", 0xFFFFEE33)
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
                addLog("You smell the scorching heat of the furnace. Ready to smelt ore.", 0xFFFF9100)
              }
              "anvil" -> {
                addLog("You inspect the sturdy anvil. Ready to hammer bars into armor.", 0xFFB0BEC5)
              }
              "runite_rock" -> {
                addLog("You swing your pickaxe at the rock...", 0xFFFFFFFF)
                onAddXp("Mining", 125L)
                addLog("You manage to mine some runite ore. (+125 Mining XP)", 0xFFFFEE33)
              }
              "coal_rock" -> {
                addLog("You swing your pickaxe at the coal vein...", 0xFFFFFFFF)
                onAddXp("Mining", 50L)
                addLog("You mine a lump of coal. (+50 Mining XP)", 0xFFFFEE33)
              }
              "bones" -> {
                onAddXp("Prayer", 72L)
                addLog("You bury the bones. The gods are pleased. (+72 Prayer XP)", 0xFF00E5FF)
              }
              "altar" -> {
                playerPrayer = playerMaxPrayer
                onUpdateVitals(playerHp, playerPrayer, specEnergy)
                addLog("You recharge your Prayer points.", 0xFFFFEE33)
              }
              "bank_chest", "bank_booth" -> {
                if (entity.id == "ge_clerk") {
                  isGrandExchangeOpen = true
                  addLog("Grand Exchange opened. Welcome to the Exchange!", 0xFFFFEE33)
                } else {
                  isBankOpen = true
                  addLog("Bank opened. Banker says: 'Welcome to the Bank of RuneScape!'", 0xFFFFEE33)
                }
              }
              "loot_coins" -> {
                addLog("You pick up the coins.", 0xFFFFEE33)
              }
              "wooden_fence" -> {
                addLog("A sturdy wooden fence borders the perimeter.", 0xFF8D6E63)
              }
              "boss" -> {
                val isSpec = isSpecActive && specEnergy >= 25
                if (isSpec) {
                  specEnergy = (specEnergy - 25).coerceAtLeast(0)
                  isSpecActive = false
                  onUpdateVitals(playerHp, playerPrayer, specEnergy)
                }
                val hit = if (isSpec) Random.nextInt(48, 82) else Random.nextInt(22, 58)
                if (isSpec) {
                  addLog("💥 SPECIAL ATTACK! You hit ${entity.name} for $hit critical damage!", 0xFFFF9100)
                } else {
                  addLog("You strike ${entity.name} for $hit damage!", 0xFFFFEE33)
                }
                onAddXp("Attack", (hit * 4L))
                onAddXp("Hitpoints", (hit * 1.33).toLong())

                if (hit >= 55) {
                  val dropName = if (entity.id == "pker_bot") "Torva Full Helm" else "Infernal Shard"
                  val dropItemId = if (entity.id == "pker_bot") "torva_full_helm" else "infernal_shard"
                  val newLoot = com.example.data.model.WorldGroundItem(
                    itemId = dropItemId,
                    name = dropName,
                    qty = 1L,
                    tileX = entity.tileX,
                    tileY = entity.tileY,
                    valueCoins = 25_000_000L,
                    isBeam = true,
                    isValuable = true
                  )
                  groundItemsState.add(newLoot)
                  addLog("Valuable drop: $dropName (25,000,000 coins)!", 0xFF00E676)
                }

                if (entity.isFrozen) {
                  addLog("${entity.name} is frozen and cannot retaliate.", 0xFFFFFFFF)
                } else {
                  val bossHit = if (activePrayer == OverheadPrayer.PROTECT_MELEE) 0 else Random.nextInt(6, 24)
                  playerHp = (playerHp - bossHit).coerceAtLeast(1)
                  onUpdateVitals(playerHp, playerPrayer, specEnergy)
                  if (bossHit > 0) {
                    addLog("${entity.name} hits you for $bossHit damage.", 0xFFFFFFFF)
                  } else {
                    addLog("Your Protect from Melee prayer absorbed the attack.", 0xFFFFEE33)
                  }
                }
              }
            }
          }
        )
      }
    )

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

  // --- Authentic OSRS Bank Dialog ---
  if (isBankOpen) {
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
}
}
