package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import com.example.ui.components.CharacterCreationDialog
import com.example.ui.components.ItemsDatabaseDialog
import com.example.ui.components.SettingsModal
import com.example.ui.components.StartupScreen
import com.example.ui.components.WebBrowserGameFrame
import com.example.ui.screens.WorldScreen
import com.example.ui.theme.MyApplicationTheme
import com.example.ui.theme.GameDarkStone
import com.example.ui.viewmodel.GameViewModel

import androidx.compose.material3.LocalTextStyle
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.text.TextStyle
import com.example.ui.theme.GameDropShadow
import com.example.ui.theme.GameFontFamily

class MainActivity : ComponentActivity() {

  private val viewModel: GameViewModel by viewModels()

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    com.example.util.SoundManager.init(this)
    enableEdgeToEdge()
    setContent {
      MyApplicationTheme {
        CompositionLocalProvider(
          LocalTextStyle provides TextStyle(
            fontFamily = GameFontFamily,
            shadow = GameDropShadow
          )
        ) {
          RealmQuestApp(viewModel = viewModel)
        }
      }
    }
  }

  override fun onPause() {
    super.onPause()
    com.example.util.SoundManager.pauseMusic()
  }

  override fun onResume() {
    super.onResume()
    com.example.util.SoundManager.resumeMusic()
  }
}

/**
 * Authentic Realm Quest Mobile Client App Entry.
 * Delivers full-screen 2007 isometric gameplay wrapped in the authentic
 * Classic Mobile stone HUD (circular minimap, orbs, stone side-tabs, classic chatbox).
 */
@Composable
fun RealmQuestApp(viewModel: GameViewModel) {
  val player by viewModel.playerProfile.collectAsState()
  val inventory by viewModel.inventory.collectAsState()
  val equippedItems by viewModel.equippedItems.collectAsState()
  val skills by viewModel.skills.collectAsState()
  val xpDropEvents by viewModel.xpDropEvents.collectAsState()
  val levelUpEvent by viewModel.levelUpEvents.collectAsState()
  val sessionTotalXp by viewModel.sessionTotalXp.collectAsState()
  val lastTrainedSkill by viewModel.lastTrainedSkill.collectAsState()
  val allItemsDatabase by viewModel.allItemsDatabase.collectAsState()

  var isAtStartupScreen by remember { mutableStateOf(true) }
  var isStartupSettingsOpen by remember { mutableStateOf(false) }
  var isStartupCustomizationOpen by remember { mutableStateOf(false) }
  var isItemsDatabaseOpen by remember { mutableStateOf(false) }

  WebBrowserGameFrame(
    worldNumber = 302,
    playerCount = 1420,
    onOpenSettingsModal = { isStartupSettingsOpen = true },
    onOpenItemsDatabase = { isItemsDatabaseOpen = true }
  ) {
    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(GameDarkStone)
        .statusBarsPadding()
        .navigationBarsPadding()
    ) {
      if (isAtStartupScreen) {
        StartupScreen(
          onEnterWorld = { isAtStartupScreen = false },
          onOpenSettings = { isStartupSettingsOpen = true }
        )

        if (isStartupSettingsOpen) {
          SettingsModal(
            playerName = player?.playerName ?: "Adventurer",
            accountType = player?.accountType ?: "Main",
            onOpenCharacterCustomization = {
              isStartupSettingsOpen = false
              isStartupCustomizationOpen = true
            },
            onOpenItemsDatabase = {
              isStartupSettingsOpen = false
              isItemsDatabaseOpen = true
            },
            onDismiss = { isStartupSettingsOpen = false }
          )
        }

        if (isStartupCustomizationOpen) {
          CharacterCreationDialog(
            initialName = player?.playerName ?: "Adventurer",
            onConfirmCustomization = { name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType, charClass, charTrait ->
              viewModel.saveCharacterCustomization(name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType, charClass, charTrait)
              isStartupCustomizationOpen = false
            },
            onDismiss = { isStartupCustomizationOpen = false }
          )
        }
      } else {
        WorldScreen(
          player = player,
          inventory = inventory,
          equippedItems = equippedItems,
          skills = skills,
          xpDropEvents = xpDropEvents,
          levelUpEvent = levelUpEvent,
          sessionTotalXp = sessionTotalXp,
          sessionStartTimeMillis = viewModel.sessionStartTimeMillis,
          lastTrainedSkill = lastTrainedSkill,
          onClearXpDrop = { id -> viewModel.clearXpDrop(id) },
          onClearLevelUp = { viewModel.clearLevelUpEvent() },
          onAddXp = { skill, xp -> viewModel.addXp(skill, xp) },
          onSetSkillLevel = { skill, lvl -> viewModel.setSkillLevel(skill, lvl) },
          onRewardItem = { itemId, qty -> viewModel.rewardItem(itemId, qty) },
          onTakeItem = { itemId, qty -> viewModel.takeItem(itemId, qty) },
          onConsumeItem = { slotIndex -> viewModel.consumeItem(slotIndex) },
          onDropItem = { slotIndex -> viewModel.dropItem(slotIndex) },
          onUpdateVitals = { hp, prayer, spec -> viewModel.updateVitals(hp, prayer, spec) },
          onBroadcast = { msg -> viewModel.broadcastAnnouncement(msg) },
          onSaveCustomization = { name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType, charClass, charTrait ->
            viewModel.saveCharacterCustomization(name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType, charClass, charTrait)
          },
          onUpdateTutorialStep = { step, isCompleted ->
            viewModel.updateTutorialStep(step, isCompleted)
          },
          onBuyShopItem = { itemId, costGp, amount ->
            viewModel.buyShopItem(itemId, costGp, amount)
          },
          onSellShopItem = { itemId, rewardGp, amount ->
            viewModel.sellShopItem(itemId, rewardGp, amount)
          },
          onEquipItem = { slotIndex -> viewModel.equipItem(slotIndex) },
          onUnequipItem = { slotName -> viewModel.unequipItem(slotName) },
          onLogout = { isAtStartupScreen = true }
        )
      }

      if (isItemsDatabaseOpen) {
        ItemsDatabaseDialog(
          items = allItemsDatabase,
          onSpawnItem = { itemId, qty ->
            viewModel.rewardItem(itemId, qty)
          },
          onDismiss = { isItemsDatabaseOpen = false }
        )
      }
    }
  }
}
