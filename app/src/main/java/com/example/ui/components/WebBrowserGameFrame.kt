package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import com.example.util.SoundManager
import kotlinx.coroutines.delay

@Composable
fun WebBrowserGameFrame(
  worldNumber: Int = 302,
  playerCount: Int = 1420,
  onOpenSettingsModal: () -> Unit = {},
  onOpenItemsDatabase: () -> Unit = {},
  onSelectSideTab: ((GameMobileSideTab) -> Unit)? = null,
  onCloseDialogs: () -> Unit = {},
  onContinueDialog: () -> Unit = {},
  onSelectDialogOption: ((Int) -> Unit)? = null,
  onTakeCanvasScreenshot: () -> Unit = {},
  modifier: Modifier = Modifier,
  content: @Composable () -> Unit
) {
  val focusRequester = remember { FocusRequester() }

  LaunchedEffect(Unit) {
    delay(300)
    try {
      focusRequester.requestFocus()
    } catch (_: Exception) {}
  }

  Box(
    modifier = modifier
      .fillMaxSize()
      .background(Color(0xFF0C0A08))
      .focusRequester(focusRequester)
      .onKeyEvent { keyEvent ->
        if (keyEvent.type == KeyEventType.KeyDown) {
          when (keyEvent.key) {
            Key.F1 -> {
              onSelectSideTab?.invoke(GameMobileSideTab.COMBAT_STATS)
              SoundManager.playSound(SoundManager.SoundEffect.CLICK)
              true
            }
            Key.F2 -> {
              onSelectSideTab?.invoke(GameMobileSideTab.SKILLS)
              SoundManager.playSound(SoundManager.SoundEffect.CLICK)
              true
            }
            Key.F3 -> {
              onSelectSideTab?.invoke(GameMobileSideTab.QUEST_JOURNAL)
              SoundManager.playSound(SoundManager.SoundEffect.CLICK)
              true
            }
            Key.F4 -> {
              onSelectSideTab?.invoke(GameMobileSideTab.INVENTORY)
              SoundManager.playSound(SoundManager.SoundEffect.CLICK)
              true
            }
            Key.F5 -> {
              onSelectSideTab?.invoke(GameMobileSideTab.WORN_EQUIPMENT)
              SoundManager.playSound(SoundManager.SoundEffect.CLICK)
              true
            }
            Key.F6 -> {
              onSelectSideTab?.invoke(GameMobileSideTab.PRAYER)
              SoundManager.playSound(SoundManager.SoundEffect.CLICK)
              true
            }
            Key.F7 -> {
              onSelectSideTab?.invoke(GameMobileSideTab.MAGIC_SPELLBOOK)
              SoundManager.playSound(SoundManager.SoundEffect.CLICK)
              true
            }
            Key.F8 -> {
              onSelectSideTab?.invoke(GameMobileSideTab.SETTINGS)
              SoundManager.playSound(SoundManager.SoundEffect.CLICK)
              true
            }
            Key.Escape -> {
              onCloseDialogs()
              SoundManager.playSound(SoundManager.SoundEffect.CLICK)
              true
            }
            Key.Spacebar -> {
              onContinueDialog()
              SoundManager.playSound(SoundManager.SoundEffect.CLICK)
              true
            }
            Key.One -> {
              onSelectDialogOption?.invoke(1)
              true
            }
            Key.Two -> {
              onSelectDialogOption?.invoke(2)
              true
            }
            Key.Three -> {
              onSelectDialogOption?.invoke(3)
              true
            }
            Key.Four -> {
              onSelectDialogOption?.invoke(4)
              true
            }
            Key.Five -> {
              onSelectDialogOption?.invoke(5)
              true
            }
            else -> false
          }
        } else false
      }
  ) {
    content()
  }
}
