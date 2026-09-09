package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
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
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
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
import com.example.data.model.OverheadPrayer
import com.example.ui.components.OsrsChatbox
import com.example.ui.components.OsrsMinimapAndOrbs
import com.example.ui.components.OsrsTopHeader
import com.example.ui.screens.CombatScreen
import com.example.ui.screens.GrandExchangeScreen
import com.example.ui.screens.InventoryEquipmentScreen
import com.example.ui.screens.PrayerSpellbookScreen
import com.example.ui.screens.ServerManagerScreen
import com.example.ui.screens.SkillsScreen
import com.example.ui.screens.TournamentsPvpScreen
import com.example.ui.screens.WorldScreen
import com.example.ui.theme.MyApplicationTheme
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsDropShadow
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsItemSlotBg
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsTextStyle
import com.example.ui.theme.OsrsYellow
import com.example.ui.theme.osrsStonePanel
import com.example.ui.viewmodel.GameViewModel

class MainActivity : ComponentActivity() {

  private val viewModel: GameViewModel by viewModels()

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    setContent {
      MyApplicationTheme {
        ImpactPsApp(viewModel = viewModel)
      }
    }
  }
}

enum class NavigationTab(val label: String, val icon: String, val testTag: String) {
  WORLD("World", "🗺️", "nav_world"),
  COMBAT("Bosses", "⚔️", "nav_combat"),
  TOURNAMENTS("100M PvP", "🏆", "nav_tournaments"),
  INVENTORY("Gear", "🎒", "nav_inventory"),
  PRAYERS("Prayers", "✝️", "nav_prayers"),
  MARKET("Market", "🏛️", "nav_market"),
  SKILLS("Skills", "📊", "nav_skills"),
  SERVER("Server", "👑", "nav_server")
}

@Composable
fun ImpactPsApp(viewModel: GameViewModel) {
  var currentTab by remember { mutableIntStateOf(0) }
  var isRunActive by remember { mutableStateOf(true) }
  var isSpecActive by remember { mutableStateOf(false) }
  var activeOverheadPrayer by remember { mutableStateOf(OverheadPrayer.NONE) }

  val player by viewModel.playerProfile.collectAsState()
  val inventory by viewModel.inventory.collectAsState()
  val equippedItems by viewModel.equippedItems.collectAsState()
  val skills by viewModel.skills.collectAsState()
  val serverSettings by viewModel.serverSettings.collectAsState()
  val collectionLog by viewModel.collectionLog.collectAsState()

  val marketItems by viewModel.marketItems.collectAsState()
  val playerOrders by viewModel.playerOrders.collectAsState()
  val marketNews by viewModel.marketNews.collectAsState()
  val serverBroadcasts by viewModel.serverBroadcasts.collectAsState()

  val coins = player?.coins ?: 250_000_000L
  val bloodMoney = player?.bloodMoney ?: 1_500L
  val dropRate = serverSettings?.dropRateMultiplier ?: 2.5f
  val combatLevel = 126
  val xpMultiplier = serverSettings?.xpMultiplier ?: 50

  val currentHp = player?.currentHp ?: 99
  val maxHp = player?.maxHp ?: 99
  val currentPrayer = player?.currentPrayer ?: 99
  val maxPrayer = player?.maxPrayer ?: 99
  val specEnergy = player?.specialAttackEnergy ?: 100

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(OsrsDarkStone)
      .statusBarsPadding()
      .navigationBarsPadding()
  ) {
    Column(modifier = Modifier.fillMaxSize()) {
      // 1. Authentic OSRS Minimap & Status Orbs Header (HP, Prayer, Run, Spec, Wilderness Skull)
      OsrsMinimapAndOrbs(
        currentHp = currentHp,
        maxHp = maxHp,
        currentPrayer = currentPrayer,
        maxPrayer = maxPrayer,
        runEnergy = 100,
        isRunActive = isRunActive,
        specEnergy = specEnergy,
        isSpecActive = isSpecActive,
        wildernessLevel = if (currentTab == NavigationTab.WORLD.ordinal || currentTab == NavigationTab.TOURNAMENTS.ordinal) 51 else 0,
        coins = coins,
        bloodMoney = bloodMoney,
        dropRateMultiplier = dropRate,
        onlineCount = 524,
        onToggleRun = {
          isRunActive = !isRunActive
          viewModel.broadcastAnnouncement(if (isRunActive) "Run energy enabled (Double speed)." else "Walk mode enabled.")
        },
        onToggleSpec = {
          isSpecActive = !isSpecActive
          viewModel.broadcastAnnouncement(if (isSpecActive) "⚔️ Special Attack PRIMED!" else "Special Attack deactivated.")
        },
        onQuickPrayer = {
          currentTab = NavigationTab.PRAYERS.ordinal
        },
        onOpenSettings = {
          currentTab = NavigationTab.SERVER.ordinal
        }
      )

      // 2. Main Content Screen Area
      Box(
        modifier = Modifier
          .fillMaxWidth()
          .weight(1f)
      ) {
        when (currentTab) {
          NavigationTab.WORLD.ordinal -> {
            WorldScreen(
              player = player,
              inventory = inventory,
              equippedItems = equippedItems,
              onAddXp = { skill, xp -> viewModel.addXp(skill, xp) },
              onConsumeItem = { slotIndex -> viewModel.consumeItem(slotIndex) },
              onUpdateVitals = { hp, prayer, spec -> viewModel.updateVitals(hp, prayer, spec) },
              onBroadcast = { msg -> viewModel.broadcastAnnouncement(msg) }
            )
          }

          NavigationTab.COMBAT.ordinal -> {
            CombatScreen(
              player = player,
              inventory = inventory,
              equippedItems = equippedItems,
              dropRateMultiplier = dropRate,
              onUpdateVitals = { hp, prayer, spec -> viewModel.updateVitals(hp, prayer, spec) },
              onConsumeItem = { slotIndex -> viewModel.consumeItem(slotIndex) },
              onRecordBossKill = { bossId, loot -> viewModel.recordBossKill(bossId, loot) },
              onAddXp = { skill, xp -> viewModel.addXp(skill, xp) },
              onBroadcast = { msg -> viewModel.broadcastAnnouncement(msg) }
            )
          }

          NavigationTab.TOURNAMENTS.ordinal -> {
            TournamentsPvpScreen(
              player = player,
              inventory = inventory,
              equippedItems = equippedItems,
              onEquipPreset = { presetId -> viewModel.equipPreset(presetId) },
              onRecordPvpKill = { opp, bounty, bm -> viewModel.recordPvpKill(opp, bounty, bm) },
              onSetMaxCombat = { viewModel.setMaxCombat() },
              onSetPureCombat = { viewModel.setPureCombat() },
              onClearInventory = { viewModel.clearInventory() },
              onBroadcast = { msg -> viewModel.broadcastAnnouncement(msg) }
            )
          }

          NavigationTab.INVENTORY.ordinal -> {
            InventoryEquipmentScreen(
              inventory = inventory,
              equippedItems = equippedItems,
              onEquipItem = { slotIndex -> viewModel.equipItem(slotIndex) },
              onUnequipItem = { slotName -> viewModel.unequipItem(slotName) },
              onConsumeItem = { slotIndex -> viewModel.consumeItem(slotIndex) },
              onDropItem = { slotIndex -> viewModel.dropItem(slotIndex) }
            )
          }

          NavigationTab.PRAYERS.ordinal -> {
            PrayerSpellbookScreen(
              currentPrayer = currentPrayer,
              maxPrayer = maxPrayer,
              activeOverhead = activeOverheadPrayer,
              onToggleOverhead = { newOverhead ->
                activeOverheadPrayer = newOverhead
              },
              onDrainPrayer = { amount ->
                viewModel.updateVitals(currentHp, (currentPrayer - amount).coerceAtLeast(0), specEnergy)
              },
              onCastSpell = { spell ->
                when (spell.id) {
                  "ice_barrage" -> viewModel.broadcastAnnouncement("❄️ Ice Barrage cast! Target is frozen solid for 20 seconds.")
                  "blood_barrage" -> {
                    viewModel.updateVitals((currentHp + 18).coerceAtMost(maxHp), currentPrayer, specEnergy)
                    viewModel.broadcastAnnouncement("🩸 Blood Barrage cast! Siphoned 18 Hitpoints.")
                  }
                  "vengeance" -> viewModel.broadcastAnnouncement("💀 Taste vengeance! 75% damage rebound active.")
                  "edge_tele" -> {
                    currentTab = NavigationTab.WORLD.ordinal
                    viewModel.broadcastAnnouncement("Teleported to Edgeville bank!")
                  }
                  "doom_tele" -> {
                    currentTab = NavigationTab.COMBAT.ordinal
                    viewModel.broadcastAnnouncement("Teleported to Doom's Lair!")
                  }
                  "ge_tele" -> {
                    currentTab = NavigationTab.MARKET.ordinal
                    viewModel.broadcastAnnouncement("Teleported to Grand Exchange!")
                  }
                  else -> viewModel.broadcastAnnouncement("Cast ${spell.name} successfully.")
                }
              },
              onBroadcast = { msg -> viewModel.broadcastAnnouncement(msg) }
            )
          }

          NavigationTab.MARKET.ordinal -> {
            GrandExchangeScreen(
              marketItems = marketItems,
              playerOrders = playerOrders,
              marketNews = marketNews,
              playerCoins = coins,
              inventory = inventory,
              onPlaceBuyOrder = { id, qty, price -> viewModel.placeBuyOrder(id, qty, price) },
              onPlaceSellOrder = { id, qty, price -> viewModel.placeSellOrder(id, qty, price) },
              onInstantBuy = { id, qty -> viewModel.instantBuy(id, qty) },
              onInstantSell = { id, qty -> viewModel.instantSell(id, qty) },
              onCancelOrder = { id -> viewModel.cancelOrder(id) }
            )
          }

          NavigationTab.SKILLS.ordinal -> {
            SkillsScreen(
              skills = skills,
              xpMultiplier = xpMultiplier,
              onTrainXp = { skill, xp -> viewModel.addXp(skill, xp) },
              onRewardItem = { id, qty -> viewModel.rewardItem(id, qty) }
            )
          }

          NavigationTab.SERVER.ordinal -> {
            ServerManagerScreen(
              settings = serverSettings,
              collectionLog = collectionLog,
              playerCoins = coins,
              onUpdateSettings = { settings -> viewModel.updateServerSettings(settings) },
              onDonateWellOfGoodwill = { amount -> viewModel.donateWellOfGoodwill(amount) },
              onSpawnItem = { id, qty -> viewModel.spawnItem(id, qty) },
              onBroadcast = { msg -> viewModel.broadcastAnnouncement(msg) }
            )
          }
        }
      }

      // 3. Authentic OSRS Chatbox (with category tabs & ::commands)
      OsrsChatbox(
        onExecuteCommand = { cmd ->
          when (cmd) {
            "tourny", "tournament" -> {
              currentTab = NavigationTab.TOURNAMENTS.ordinal
              viewModel.broadcastAnnouncement("Teleported to 100M Tournament Arena!")
            }
            "spec" -> {
              viewModel.updateVitals(currentHp, currentPrayer, 100)
              viewModel.broadcastAnnouncement("Special attack energy restored to 100%!")
            }
            "heal", "cure" -> {
              viewModel.updateVitals(maxHp, maxPrayer, 100)
              viewModel.broadcastAnnouncement("Hitpoints and Prayer restored to 99!")
            }
            "home", "edge" -> {
              currentTab = NavigationTab.WORLD.ordinal
              viewModel.broadcastAnnouncement("Teleported to Edgeville!")
            }
            "empty" -> {
              viewModel.clearInventory()
              viewModel.broadcastAnnouncement("Emptied inventory.")
            }
            "drops" -> {
              viewModel.broadcastAnnouncement("Drop rate is boosted: ${dropRate}x!")
            }
            else -> {
              viewModel.broadcastAnnouncement("Unknown command ::$cmd. Try ::tourny, ::spec, ::heal, ::home, ::empty, ::drops")
            }
          }
        },
        onBroadcastMessage = { msg ->
          viewModel.broadcastAnnouncement("[You]: $msg")
        }
      )

      // 4. Authentic OSRS Stone Tab Navigation Bar
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .osrsStonePanel(borderGold = false, backgroundColor = Color(0xFF28221B))
          .padding(horizontal = 2.dp, vertical = 2.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        NavigationTab.values().forEachIndexed { index, tab ->
          val isSelected = currentTab == index
          Box(
            modifier = Modifier
              .weight(1f)
              .clip(RoundedCornerShape(3.dp))
              .background(if (isSelected) Color(0xFF4A3A22) else Color.Transparent)
              .border(
                1.dp,
                if (isSelected) OsrsBorderGold else Color.Transparent,
                RoundedCornerShape(3.dp)
              )
              .clickable { currentTab = index }
              .padding(vertical = 4.dp)
              .testTag(tab.testTag),
            contentAlignment = Alignment.Center
          ) {
            Column(
              horizontalAlignment = Alignment.CenterHorizontally,
              verticalArrangement = Arrangement.Center
            ) {
              Text(
                text = tab.icon,
                fontSize = 16.sp
              )
              Text(
                text = tab.label,
                color = if (isSelected) OsrsYellow else OsrsTextParchment,
                fontSize = 9.sp,
                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                fontFamily = FontFamily.Serif,
                style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
              )
            }
          }
        }
      }
    }
  }
}
