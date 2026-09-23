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
import androidx.compose.ui.Modifier
import com.example.ui.screens.WorldScreen
import com.example.ui.theme.MyApplicationTheme
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.viewmodel.GameViewModel

import androidx.compose.material3.LocalTextStyle
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.text.TextStyle
import com.example.ui.theme.OsrsDropShadow
import com.example.ui.theme.OsrsFontFamily

class MainActivity : ComponentActivity() {

  private val viewModel: GameViewModel by viewModels()

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    setContent {
      MyApplicationTheme {
        CompositionLocalProvider(
          LocalTextStyle provides TextStyle(
            fontFamily = OsrsFontFamily,
            shadow = OsrsDropShadow
          )
        ) {
          OsrsMobileApp(viewModel = viewModel)
        }
      }
    }
  }
}

/**
 * Authentic Old School RuneScape Mobile Client App Entry.
 * Delivers full-screen 2007 isometric gameplay wrapped in the authentic
 * OSRS Mobile stone HUD (circular minimap, orbs, stone side-tabs, classic chatbox).
 */
@Composable
fun OsrsMobileApp(viewModel: GameViewModel) {
  val player by viewModel.playerProfile.collectAsState()
  val inventory by viewModel.inventory.collectAsState()
  val equippedItems by viewModel.equippedItems.collectAsState()
  val skills by viewModel.skills.collectAsState()
  val xpDropEvents by viewModel.xpDropEvents.collectAsState()
  val sessionTotalXp by viewModel.sessionTotalXp.collectAsState()
  val lastTrainedSkill by viewModel.lastTrainedSkill.collectAsState()

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(OsrsDarkStone)
      .statusBarsPadding()
      .navigationBarsPadding()
  ) {
    WorldScreen(
      player = player,
      inventory = inventory,
      equippedItems = equippedItems,
      skills = skills,
      xpDropEvents = xpDropEvents,
      sessionTotalXp = sessionTotalXp,
      sessionStartTimeMillis = viewModel.sessionStartTimeMillis,
      lastTrainedSkill = lastTrainedSkill,
      onClearXpDrop = { id -> viewModel.clearXpDrop(id) },
      onAddXp = { skill, xp -> viewModel.addXp(skill, xp) },
      onRewardItem = { itemId, qty -> viewModel.rewardItem(itemId, qty) },
      onConsumeItem = { slotIndex -> viewModel.consumeItem(slotIndex) },
      onDropItem = { slotIndex -> viewModel.dropItem(slotIndex) },
      onUpdateVitals = { hp, prayer, spec -> viewModel.updateVitals(hp, prayer, spec) },
      onBroadcast = { msg -> viewModel.broadcastAnnouncement(msg) },
      onSaveCustomization = { name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType ->
        viewModel.saveCharacterCustomization(name, gender, skinColor, hairStyle, hairColor, topColor, legsColor, accountType)
      },
      onUpdateTutorialStep = { step, isCompleted ->
        viewModel.updateTutorialStep(step, isCompleted)
      }
    )
  }
}
