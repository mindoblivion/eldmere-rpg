package com.example.ui.screens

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
import com.example.data.model.OverheadPrayer
import com.example.ui.components.ChooseOptionAction
import com.example.ui.components.OsrsBevelBox
import com.example.ui.components.OsrsButton
import com.example.ui.components.OsrsChooseOptionDialog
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
  onAddXp: (String, Long) -> Unit,
  onConsumeItem: (Int) -> Unit,
  onUpdateVitals: (hp: Int, prayer: Int, spec: Int) -> Unit,
  onBroadcast: (String) -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedTheme by remember { mutableStateOf(WorldTheme.EDGEVILLE_WILDERNESS) }
  var showTrueTile by remember { mutableStateOf(true) }
  var currentMenuTarget by remember { mutableStateOf<WorldMenuTarget?>(null) }
  var frozenEntityId by remember { mutableStateOf<String?>(null) }

  // Player Vitals Local State
  var playerHp by remember(player?.currentHp) { mutableIntStateOf(player?.currentHp ?: 99) }
  val playerMaxHp = player?.maxHp ?: 99
  var playerPrayer by remember(player?.currentPrayer) { mutableIntStateOf(player?.currentPrayer ?: 99) }
  val playerMaxPrayer = player?.maxPrayer ?: 99
  var specEnergy by remember(player?.specialAttackEnergy) { mutableIntStateOf(player?.specialAttackEnergy ?: 100) }
  var activePrayer by remember { mutableStateOf(OverheadPrayer.NONE) }

  val chatLogs = remember {
    mutableStateListOf(
      WorldChatLog("Welcome to ImpactPS (Old School RuneScape Simulation).", 0xFFFFD700),
      WorldChatLog("RuneLite client initialized: 8-way Tile Pathfinding & True Tile active.", 0xFF00E5FF),
      WorldChatLog("0.6s Game Tick engine running. Tap to walk • Long-press for Options.", 0xFF81C784),
      WorldChatLog("[Server] Donator perks active: 2.5x Drop Multiplier enabled.", 0xFFFF9800)
    )
  }

  fun addLog(msg: String, color: Long = 0xFFFFFFFF) {
    chatLogs.add(WorldChatLog(msg, color))
  }

  // Active Entities for the selected theme
  val entities = remember(selectedTheme, frozenEntityId) {
    when (selectedTheme) {
      WorldTheme.EDGEVILLE_WILDERNESS -> {
        listOf(
          WorldEntity("altar", "Chaos Altar", tileX = 2, tileY = 6, type = "altar"),
          WorldEntity("tree", "Yew Tree", tileX = 7, tileY = 7, type = "yew_tree"),
          WorldEntity("rock", "Runite Rock", tileX = 1, tileY = 4, type = "runite_rock"),
          WorldEntity("bank", "Bank Chest", tileX = 4, tileY = 7, type = "bank_chest"),
          WorldEntity(
            id = "pker_bot",
            name = "Torva Pure",
            tileX = 5,
            tileY = 1,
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
          WorldEntity("ge_clerk", "G.E. Exchange Desk", tileX = 4, tileY = 3, type = "bank_chest"),
          WorldEntity("bank", "Bank Booth", tileX = 2, tileY = 5, type = "bank_chest"),
          WorldEntity("spirit_tree", "Grand Tree", tileX = 7, tileY = 2, type = "yew_tree"),
          WorldEntity("loot", "Coins (150K)", tileX = 5, tileY = 5, type = "loot_coins")
        )
      }

      WorldTheme.DOOM_LAIR -> {
        listOf(
          WorldEntity(
            id = "doom",
            name = "Doom (Lvl 850)",
            tileX = 3,
            tileY = 2,
            size = 3,
            type = "boss",
            emoji = "👹",
            combatLevel = 850,
            currentHp = 1200,
            maxHp = 1200,
            isFrozen = (frozenEntityId == "doom")
          ),
          WorldEntity("rock", "Obsidian Vein", tileX = 1, tileY = 6, type = "runite_rock"),
          WorldEntity("loot", "Doom Chest", tileX = 7, tileY = 6, type = "loot_coins")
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

  Column(
    modifier = modifier
      .fillMaxSize()
      .background(OsrsDarkStone)
      .padding(8.dp),
    verticalArrangement = Arrangement.spacedBy(5.dp)
  ) {
    // 0. RSPS Server Telemetry & Status Bar
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF0F141C), RoundedCornerShape(4.dp))
        .border(1.dp, OsrsBorderGold.copy(alpha = 0.6f), RoundedCornerShape(4.dp))
        .padding(horizontal = 8.dp, vertical = 3.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        Text(
          text = "[ImpactPS v4.2]",
          color = OsrsGold,
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = FontFamily.Serif
        )
        Text(
          text = "🟢 524 Online",
          color = OsrsGreen,
          fontSize = 9.sp,
          fontWeight = FontWeight.Bold
        )
      }
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        Text(
          text = "⚡ 2.5x Drops",
          color = OsrsYellow,
          fontSize = 9.sp,
          fontWeight = FontWeight.Bold
        )
        Text(
          text = "👑 Extreme Donator",
          color = OsrsOrange,
          fontSize = 9.sp,
          fontWeight = FontWeight.Bold
        )
      }
    }

    // 1. Zone & Environment Selector
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(OsrsMediumStone, RoundedCornerShape(6.dp))
        .border(1.dp, OsrsBorderStone, RoundedCornerShape(6.dp))
        .padding(3.dp),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      listOf(
        WorldTheme.EDGEVILLE_WILDERNESS to "⚔️ Edgeville",
        WorldTheme.GRAND_EXCHANGE to "🏛️ Grand Exchange",
        WorldTheme.DOOM_LAIR to "🔥 Doom's Lair"
      ).forEach { (theme, label) ->
        val isSelected = selectedTheme == theme
        Box(
          modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(4.dp))
            .background(if (isSelected) Color(0xFF4A3A25) else Color.Transparent)
            .border(1.dp, if (isSelected) OsrsBorderGold else Color.Transparent, RoundedCornerShape(4.dp))
            .clickable {
              selectedTheme = theme
              addLog("Teleported to ${theme.title}.", 0xFFFFD700)
            }
            .padding(vertical = 5.dp),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = label,
            color = if (isSelected) OsrsYellow else OsrsTextParchment,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1
          )
        }
      }
    }

    // 2. The 2.5D Isometric OSRS Point-and-Click Tile-Grid World Canvas
    OsrsTileWorldCanvas(
      modifier = Modifier.weight(1f),
      theme = selectedTheme,
      weaponType = if (weaponId.contains("bow")) "bow" else if (weaponId.contains("godsword")) "godsword" else "scythe",
      activePrayer = activePrayer,
      isSkulled = selectedTheme == WorldTheme.EDGEVILLE_WILDERNESS,
      playerHpPercent = playerHp.toFloat() / playerMaxHp.toFloat(),
      playerCombatLevel = 126,
      entities = entities,
      showTrueTile = showTrueTile,
      onTileClicked = { tx, ty ->
        addLog("Walked to tile ($tx, $ty).", 0xFF81C784)
      },
      onOpenContextMenu = { tx, ty, entity ->
        currentMenuTarget = WorldMenuTarget(tx, ty, entity)
      },
      onEntityClicked = { entity ->
        when (entity.type) {
          "yew_tree" -> {
            addLog("You swing your hatchet at the ${entity.name}...", 0xFFEEEEEE)
            onAddXp("Woodcutting", 175L)
            addLog("You cut some yew logs! (+175 Woodcutting XP)", 0xFF00E676)
          }

          "runite_rock" -> {
            addLog("You swing your pickaxe at the ${entity.name}...", 0xFFEEEEEE)
            onAddXp("Mining", 125L)
            addLog("You manage to mine some runite ore! (+125 Mining XP)", 0xFF00E5FF)
          }

          "altar" -> {
            playerPrayer = playerMaxPrayer
            onUpdateVitals(playerHp, playerPrayer, specEnergy)
            addLog("You pray at the altar. Your prayer points have been restored to $playerMaxPrayer!", 0xFF00ACC1)
          }

          "bank_chest" -> {
            addLog("Bank chest accessed. Items safely deposited.", 0xFFFFD700)
          }

          "loot_coins" -> {
            addLog("You pick up a shiny coin stack from the ground! (+150,000 GP)", 0xFFFFD700)
          }

          "boss" -> {
            val hit = Random.nextInt(18, 56)
            addLog("You strike ${entity.name} with your weapon for $hit damage!", 0xFFFF9800)
            onAddXp("Attack", (hit * 4L))
            onAddXp("Hitpoints", (hit * 1.33).toLong())

            // Boss counter-attack (blocked if frozen!)
            if (entity.isFrozen) {
              addLog("❄️ ${entity.name} is frozen and cannot retaliate!", 0xFF00E5FF)
            } else {
              val bossHit = if (activePrayer == OverheadPrayer.PROTECT_MELEE) 0 else Random.nextInt(8, 28)
              playerHp = (playerHp - bossHit).coerceAtLeast(1)
              onUpdateVitals(playerHp, playerPrayer, specEnergy)
              if (bossHit > 0) {
                addLog("${entity.name} strikes you for $bossHit damage!", 0xFFFF1744)
              } else {
                addLog("🛡️ Your Protect from Melee absorbed ${entity.name}'s attack!", 0xFF00E5FF)
              }
            }
          }
        }
      }
    )

    // 3. RSPS Quick-Commands Scrollable Action Bar
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .horizontalScroll(rspsScrollState)
        .padding(vertical = 2.dp),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      listOf(
        RspsQuickCommand("::home", "Home", Color(0xFF4CAF50)) {
          selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
          addLog("[Command] Teleported to Edgeville Bank.", 0xFF4CAF50)
        },
        RspsQuickCommand("::wildy", "Wildy", Color(0xFFFF5252)) {
          selectedTheme = WorldTheme.EDGEVILLE_WILDERNESS
          addLog("[Command] Warning: Teleported into deep Wilderness!", 0xFFFF5252)
        },
        RspsQuickCommand("::ge", "G.E.", Color(0xFFFFB300)) {
          selectedTheme = WorldTheme.GRAND_EXCHANGE
          addLog("[Command] Teleported to Grand Exchange Trading Hub.", 0xFFFFB300)
        },
        RspsQuickCommand("::spec", "Spec 100%", Color(0xFFFF9800)) {
          specEnergy = 100
          onUpdateVitals(playerHp, playerPrayer, specEnergy)
          addLog("✨ Special Attack energy restored to 100%!", 0xFFFF9800)
        },
        RspsQuickCommand("::heal", "Heal Full", Color(0xFF00E676)) {
          playerHp = playerMaxHp
          playerPrayer = playerMaxPrayer
          onUpdateVitals(playerHp, playerPrayer, specEnergy)
          addLog("💚 All Hitpoints ($playerMaxHp) and Prayer points restored.", 0xFF00E676)
        },
        RspsQuickCommand("::pots", "Overload", Color(0xFFAB47BC)) {
          addLog("🧪 You sip an Overload potion: +15 Boost to all Combat stats!", 0xFFAB47BC)
        },
        RspsQuickCommand("::barrage", "Ice Barrage", Color(0xFF00E5FF)) {
          val targetBoss = entities.find { it.type == "boss" }
          if (targetBoss != null) {
            frozenEntityId = targetBoss.id
            addLog("❄️ Cast Ice Barrage! ${targetBoss.name} is frozen solid for 20 seconds!", 0xFF00E5FF)
          } else {
            addLog("❄️ No target in range for Ice Barrage.", 0xFF00E5FF)
          }
        },
        RspsQuickCommand("::drops", "2.5x Rates", Color(0xFFFFD700)) {
          addLog("[RSPS Table] Rare drop multiplier active: 2.5x boost for Extreme Donators.", 0xFFFFD700)
        },
        RspsQuickCommand("::yell", "Yell Chat", Color(0xFF40C4FF)) {
          addLog("[Yell] [Extreme Donator] You: WTS Scythe of Vitur / Torva set PM me!", 0xFF40C4FF)
        }
      ).forEach { item ->
        Box(
          modifier = Modifier
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF161B22))
            .border(1.dp, item.color.copy(alpha = 0.7f), RoundedCornerShape(4.dp))
            .clickable { item.action() }
            .padding(horizontal = 7.dp, vertical = 3.dp)
        ) {
          Text(
            text = item.cmd,
            color = item.color,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = FontFamily.Monospace
          )
        }
      }
    }

    // 4. Quick Action Bar (Overhead Prayers & Vitals)
    OsrsBevelBox(modifier = Modifier.fillMaxWidth()) {
      Column {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          // Prayer shortcuts
          Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            listOf(
              Triple("🗡️ Melee", OverheadPrayer.PROTECT_MELEE, OsrsOrange),
              Triple("🏹 Range", OverheadPrayer.PROTECT_MISSILES, OsrsGreen),
              Triple("🧙 Mage", OverheadPrayer.PROTECT_MAGIC, OsrsCyan)
            ).forEach { (label, pray, col) ->
              val isActive = activePrayer == pray
              Box(
                modifier = Modifier
                  .clip(RoundedCornerShape(4.dp))
                  .background(if (isActive) col.copy(alpha = 0.3f) else OsrsDarkStone)
                  .border(1.dp, if (isActive) col else OsrsBorderStone, RoundedCornerShape(4.dp))
                .clickable {
                  activePrayer = if (activePrayer == pray) OverheadPrayer.NONE else pray
                  addLog("Overhead prayer: ${activePrayer.title}", 0xFF00E5FF)
                }
                .padding(horizontal = 8.dp, vertical = 4.dp)
            ) {
              Text(
                text = label,
                color = if (isActive) col else OsrsTextParchment,
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold
              )
            }
          }
        }

        // RuneLite True Tile Toggle
        Row(verticalAlignment = Alignment.CenterVertically) {
          Text(text = "True Tile", color = OsrsCyan, fontSize = 10.sp, fontWeight = FontWeight.Bold)
          Spacer(modifier = Modifier.width(4.dp))
          Switch(
            checked = showTrueTile,
            onCheckedChange = { showTrueTile = it },
            modifier = Modifier.size(36.dp, 20.dp),
            colors = SwitchDefaults.colors(
              checkedThumbColor = OsrsCyan,
              checkedTrackColor = Color(0xFF00384D)
            )
          )
        }
      }

      Spacer(modifier = Modifier.height(4.dp))

      // Quick Eat / Quick Restore
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        OsrsButton(
          text = "Eat Shark (+20 HP) 🦈",
          onClick = {
            playerHp = (playerHp + 20).coerceAtMost(playerMaxHp)
            onUpdateVitals(playerHp, playerPrayer, specEnergy)
            addLog("You eat a cooked shark. It heals 20 Hitpoints.", 0xFF81C784)
          },
          isPrimary = false,
          modifier = Modifier.weight(1f)
        )

        OsrsButton(
          text = "Prayer Potion (+30) 🧪",
          onClick = {
            playerPrayer = (playerPrayer + 30).coerceAtMost(playerMaxPrayer)
            onUpdateVitals(playerHp, playerPrayer, specEnergy)
            addLog("You drink a dose of prayer potion.", 0xFF00E5FF)
          },
          isPrimary = true,
          modifier = Modifier.weight(1f)
        )
      }
    }
  }

  // 5. Authentic OSRS Chatbox & Action Log
  Box(
    modifier = Modifier
      .fillMaxWidth()
      .height(78.dp)
      .background(Color(0xFF1B1815), RoundedCornerShape(4.dp))
      .border(1.dp, OsrsBorderStone, RoundedCornerShape(4.dp))
      .padding(6.dp)
  ) {
    LazyColumn(
      state = chatScrollState,
      modifier = Modifier.fillMaxSize(),
      verticalArrangement = Arrangement.spacedBy(2.dp)
    ) {
      items(chatLogs) { log ->
        Text(
          text = log.message,
          color = Color(log.colorHex),
          fontSize = 11.sp,
          fontFamily = FontFamily.Monospace,
          lineHeight = 14.sp
        )
      }
    }
  }

  // 6. Authentic OSRS "Choose Option" Context Menu Dialog
  currentMenuTarget?.let { target ->
    val menuActions = mutableListOf<ChooseOptionAction>()

    target.entity?.let { entity ->
      when (entity.type) {
        "boss" -> {
          menuActions.add(
            ChooseOptionAction(
              actionName = "Attack",
              targetName = "${entity.name} (level ${entity.combatLevel})",
              targetColor = OsrsRed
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
}
}
