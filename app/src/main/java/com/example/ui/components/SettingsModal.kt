package com.example.ui.components

import android.content.Context
import androidx.compose.ui.platform.LocalContext
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.Link
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Videocam
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

data class SocialAccountLink(
  val platformId: String,
  val name: String,
  val iconEmoji: String,
  val brandColor: Color,
  var isConnected: Boolean = false,
  var connectedUsername: String? = null
)

@Composable
fun SettingsModal(
  playerName: String = "Adventurer",
  accountType: String = "Main",
  onOpenCharacterCustomization: () -> Unit,
  onOpenItemsDatabase: (() -> Unit)? = null,
  onLogout: (() -> Unit)? = null,
  onDismiss: () -> Unit
) {
  val context = LocalContext.current
  val sharedPrefs = remember(context) { context.getSharedPreferences("game_game_prefs", Context.MODE_PRIVATE) }

  var activeTab by remember { mutableStateOf("VIDEO") } // VIDEO, AUDIO, PLUGINS, SOCIAL, ACCOUNT

  // Video Settings State (persisted to SharedPreferences)
  var videoQualityPreset by remember { mutableStateOf(sharedPrefs.getString("setting_video_quality_preset", "High (60 FPS, HD Shaders)") ?: "High (60 FPS, HD Shaders)") }
  var fpsMode by remember { mutableStateOf(sharedPrefs.getString("setting_fps_mode", "60 FPS (Unlocked)") ?: "60 FPS (Unlocked)") }
  var isHdShadersEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("setting_hd_shaders", true)) }
  var isLowDetailMode by remember { mutableStateOf(sharedPrefs.getBoolean("setting_low_detail", false)) }
  var isHideRoofsEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("setting_hide_roofs", true)) }
  var renderDistance by remember { mutableFloatStateOf(sharedPrefs.getFloat("setting_render_distance", 100f)) }
  var antiAliasing by remember { mutableStateOf(sharedPrefs.getString("setting_anti_aliasing", "MSAA 2x") ?: "MSAA 2x") }

  // Audio Settings State (persisted to SharedPreferences)
  var masterVolume by remember { mutableFloatStateOf(sharedPrefs.getFloat("setting_master_volume", 80f)) }
  var musicVolume by remember { mutableFloatStateOf(sharedPrefs.getFloat("setting_music_volume", 70f)) }
  var sfxVolume by remember { mutableFloatStateOf(sharedPrefs.getFloat("setting_sfx_volume", 90f)) }
  var isMuted by remember { mutableStateOf(sharedPrefs.getBoolean("setting_is_muted", false)) }
  var isMusicMuted by remember { mutableStateOf(sharedPrefs.getBoolean("setting_is_music_muted", false)) }
  var isSfxMuted by remember { mutableStateOf(sharedPrefs.getBoolean("setting_is_sfx_muted", false)) }

  // Display Settings State
  var uiScale by remember { mutableFloatStateOf(sharedPrefs.getFloat("setting_ui_scale", 100f)) }
  var textSizeMode by remember { mutableStateOf(sharedPrefs.getString("setting_text_size", "Normal") ?: "Normal") }
  var showXpDrops by remember { mutableStateOf(sharedPrefs.getBoolean("setting_show_xp_drops", true)) }
  var showHitsplats by remember { mutableStateOf(sharedPrefs.getBoolean("setting_show_hitsplats", true)) }
  var showHitChanceTiles by remember { mutableStateOf(sharedPrefs.getBoolean("setting_show_hit_chance", true)) }
  var showFpsCounter by remember { mutableStateOf(sharedPrefs.getBoolean("setting_show_fps", true)) }

  // Gameplay Settings State
  var autoRetaliateDefault by remember { mutableStateOf(sharedPrefs.getBoolean("setting_auto_retaliate", true)) }
  var rightClickTiming by remember { mutableStateOf(sharedPrefs.getString("setting_right_click_timing", "250ms (Normal)") ?: "250ms (Normal)") }
  var confirmDropValuables by remember { mutableStateOf(sharedPrefs.getBoolean("setting_confirm_drop_valuables", true)) }
  var screenShakeEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("setting_screen_shake", true)) }

  // Accessibility Settings State
  var highContrastText by remember { mutableStateOf(sharedPrefs.getBoolean("setting_high_contrast", false)) }
  var colorBlindHitsplats by remember { mutableStateOf(sharedPrefs.getBoolean("setting_colorblind_hitsplats", true)) }

  // Account State
  var newCharacterNameInput by remember { mutableStateOf(playerName) }
  var showDeleteSaveConfirm by remember { mutableStateOf(false) }
  var showTestingAgentOverlay by remember { mutableStateOf(false) }
  var showGlbDevInspector by remember { mutableStateOf(false) }

  // Plugin Plugin Toggles (persisted)
  var isTrueTileEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("rl_true_tile", true)) }
  var isGroundMarkersEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("rl_ground_markers", true)) }
  var isInventoryTagsEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("rl_inventory_tags", true)) }
  var isLootBeamEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("rl_loot_beam", true)) }
  var isNpcIndicatorsEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("rl_npc_indicators", true)) }
  var isDpsCalculatorEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("rl_dps_calc", true)) }
  var isBuffBarEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("rl_buff_bar", true)) }
  var isClueHelperEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("rl_clue_helper", true)) }
  var isEntityHiderEnabled by remember { mutableStateOf(sharedPrefs.getBoolean("rl_entity_hider", false)) }

  // Social Account Linking State (persisted)
  val socialAccounts = remember {
    mutableStateListOf(
      SocialAccountLink(
        "google", "Google / Gmail", "📧", Color(0xFFEA4335),
        sharedPrefs.getBoolean("social_google_linked", true),
        sharedPrefs.getString("social_google_user", "mindoblivion101@gmail.com")
      ),
      SocialAccountLink(
        "apple", "Apple ID", "🍎", Color(0xFFA2AAAD),
        sharedPrefs.getBoolean("social_apple_linked", false),
        sharedPrefs.getString("social_apple_user", null)
      ),
      SocialAccountLink(
        "facebook", "Facebook", "📘", Color(0xFF1877F2),
        sharedPrefs.getBoolean("social_facebook_linked", false),
        sharedPrefs.getString("social_facebook_user", null)
      ),
      SocialAccountLink(
        "x", "X / Twitter", "🐦", Color(0xFF1DA1F2),
        sharedPrefs.getBoolean("social_x_linked", true),
        sharedPrefs.getString("social_x_user", "@MindOblivion")
      ),
      SocialAccountLink(
        "steam", "Steam", "🎮", Color(0xFF171A21),
        sharedPrefs.getBoolean("social_steam_linked", false),
        sharedPrefs.getString("social_steam_user", null)
      )
    )
  }

  // Interactive Linking Dialog state
  var linkingTargetAccount by remember { mutableStateOf<Pair<Int, SocialAccountLink>?>(null) }
  var linkingInputUsername by remember { mutableStateOf("") }

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(Color.Black.copy(alpha = 0.88f))
        .padding(12.dp),
      contentAlignment = Alignment.Center
    ) {
      GameBevelBox(
        modifier = Modifier
          .fillMaxWidth(0.95f)
          .fillMaxHeight(0.92f)
          .testTag("game_settings_modal"),
        backgroundColor = GameDarkStone,
        borderColor = GameBorderGold
      ) {
        Column(
          modifier = Modifier
            .fillMaxSize()
            .padding(8.dp)
        ) {
          // TOP TITLE BAR
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .background(
                Brush.verticalGradient(
                  listOf(Color(0xFF1E2B3C), Color(0xFF131C28))
                ),
                shape = RoundedCornerShape(4.dp)
              )
              .border(1.5.dp, GameGold, RoundedCornerShape(4.dp))
              .padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
              Icon(
                imageVector = Icons.Default.Settings,
                contentDescription = "Settings",
                tint = GameYellow,
                modifier = Modifier.size(20.dp)
              )
              Text(
                text = "GRAPHICS & GAME SETTINGS",
                color = GameYellow,
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }

            IconButton(
              onClick = onDismiss,
              modifier = Modifier
                .size(24.dp)
                .testTag("close_settings_button")
            ) {
              Icon(
                imageVector = Icons.Default.Close,
                contentDescription = "Close",
                tint = GameTextParchment
              )
            }
          }

          Spacer(modifier = Modifier.height(8.dp))

          // CATEGORY TABS (VIDEO, AUDIO, PLUGINS, SOCIAL, ACCOUNT, TESTING)
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            val tabs = listOf(
              Triple("AUDIO", "🔊 Audio", Icons.Default.VolumeUp),
              Triple("DISPLAY", "🖥️ Display", Icons.Default.Videocam),
              Triple("GAMEPLAY", "⚔️ Gameplay", Icons.Default.Settings),
              Triple("DATABASE", "📜 Items DB", Icons.Default.Settings),
              Triple("TESTING", "🤖 QA Bots", Icons.Default.Settings),
              Triple("ACCESSIBILITY", "♿ Access", Icons.Default.Person),
              Triple("ACCOUNT", "👤 Account", Icons.Default.Person),
              Triple("CREDITS", "📜 Credits", Icons.Default.Link)
            )

            tabs.forEach { (tabKey, title, icon) ->
              val isSelected = activeTab == tabKey
              Box(
                modifier = Modifier
                  .clip(RoundedCornerShape(4.dp))
                  .background(
                    if (isSelected) Brush.verticalGradient(
                      listOf(Color(0xFF0D47A1), Color(0xFF1565C0))
                    ) else Brush.verticalGradient(
                      listOf(Color(0xFF1A2636), Color(0xFF101924))
                    )
                  )
                  .border(
                    1.5.dp,
                    if (isSelected) GameYellow else GameBorderStone,
                    RoundedCornerShape(4.dp)
                  )
                  .clickable { activeTab = tabKey }
                  .padding(horizontal = 10.dp, vertical = 8.dp),
                contentAlignment = Alignment.Center
              ) {
                Text(
                  text = title,
                  color = if (isSelected) GameYellow else GameTextParchment,
                  fontSize = 11.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  textAlign = TextAlign.Center
                )
              }
            }
          }

          Spacer(modifier = Modifier.height(8.dp))

          // TAB CONTENT BODY
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .weight(1f)
              .background(GameMediumStone, RoundedCornerShape(4.dp))
              .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
              .padding(12.dp)
          ) {
            Column(
              modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
              verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
              when (activeTab) {
                "AUDIO" -> {
                  Text(
                    text = "🔊 AUDIO & SOUND CONTROLS",
                    color = GameGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily
                  )

                  SettingToggleRow(
                    label = "🔇 Mute All Audio",
                    subtitle = "Mutes master sound output completely.",
                    isChecked = isMuted,
                    onToggle = {
                      isMuted = !isMuted
                      com.example.util.SoundManager.updateSettings(masterVolume / 100f, musicVolume / 100f, sfxVolume / 100f, isMuted, isMusicMuted, isSfxMuted)
                    }
                  )

                  SettingToggleRow(
                    label = "🔇 Mute Zone Music Only",
                    subtitle = "Mutes ambient procedural music.",
                    isChecked = isMusicMuted,
                    onToggle = {
                      isMusicMuted = !isMusicMuted
                      com.example.util.SoundManager.updateSettings(masterVolume / 100f, musicVolume / 100f, sfxVolume / 100f, isMuted, isMusicMuted, isSfxMuted)
                    }
                  )

                  SettingToggleRow(
                    label = "🔇 Mute Sound Effects Only",
                    subtitle = "Mutes dynamic gameplay and combat effects.",
                    isChecked = isSfxMuted,
                    onToggle = {
                      isSfxMuted = !isSfxMuted
                      com.example.util.SoundManager.updateSettings(masterVolume / 100f, musicVolume / 100f, sfxVolume / 100f, isMuted, isMusicMuted, isSfxMuted)
                    }
                  )

                  AudioSliderControl("Master Volume 🔊", masterVolume) {
                    masterVolume = it
                    com.example.util.SoundManager.updateSettings(masterVolume / 100f, musicVolume / 100f, sfxVolume / 100f, isMuted, isMusicMuted, isSfxMuted)
                  }
                  AudioSliderControl("🎵 Zone Music Volume", musicVolume) {
                    musicVolume = it
                    com.example.util.SoundManager.updateSettings(masterVolume / 100f, musicVolume / 100f, sfxVolume / 100f, isMuted, isMusicMuted, isSfxMuted)
                  }
                  AudioSliderControl("⚔️ Sound Effects Volume", sfxVolume) {
                    sfxVolume = it
                    com.example.util.SoundManager.updateSettings(masterVolume / 100f, musicVolume / 100f, sfxVolume / 100f, isMuted, isMusicMuted, isSfxMuted)
                  }
                }

                "DISPLAY" -> {
                  Text(
                    text = "🖥️ DISPLAY & HUD PREFERENCES",
                    color = GameGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily
                  )

                  SettingRow(
                    label = "Text Size Mode",
                    valueText = textSizeMode,
                    onClick = {
                      textSizeMode = if (textSizeMode == "Normal") "Large" else "Normal"
                      sharedPrefs.edit().putString("setting_text_size", textSizeMode).apply()
                    }
                  )

                  SettingToggleRow(
                    label = "✨ Show XP Drops",
                    subtitle = "Displays floating XP gains on skill training.",
                    isChecked = showXpDrops,
                    onToggle = {
                      showXpDrops = !showXpDrops
                      sharedPrefs.edit().putBoolean("setting_show_xp_drops", showXpDrops).apply()
                    }
                  )

                  SettingToggleRow(
                    label = "💥 Show Hitsplats",
                    subtitle = "Displays combat damage numbers on target.",
                    isChecked = showHitsplats,
                    onToggle = {
                      showHitsplats = !showHitsplats
                      sharedPrefs.edit().putBoolean("setting_show_hitsplats", showHitsplats).apply()
                    }
                  )

                  SettingToggleRow(
                    label = "🎯 Show Hit-Chance Tiles",
                    subtitle = "Highlights attack accuracy indicators on ground.",
                    isChecked = showHitChanceTiles,
                    onToggle = {
                      showHitChanceTiles = !showHitChanceTiles
                      sharedPrefs.edit().putBoolean("setting_show_hit_chance", showHitChanceTiles).apply()
                    }
                  )

                  SettingToggleRow(
                    label = "📊 Show FPS Counter",
                    subtitle = "Displays frames-per-second performance overlay.",
                    isChecked = showFpsCounter,
                    onToggle = {
                      showFpsCounter = !showFpsCounter
                      sharedPrefs.edit().putBoolean("setting_show_fps", showFpsCounter).apply()
                    }
                  )

                  Spacer(modifier = Modifier.height(12.dp))
                  Button(
                    onClick = { showGlbDevInspector = true },
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E3A8A))
                  ) {
                    Text(text = "🛠️ Open GLB Shader & Material Dev Panel", color = Color.White, fontSize = 12.sp, fontFamily = GameFontFamily)
                  }
                }

                "GAMEPLAY" -> {
                  Text(
                    text = "⚔️ GAMEPLAY & CONTROLS",
                    color = GameGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily
                  )

                  SettingToggleRow(
                    label = "🛡️ Auto-Retaliate Default",
                    subtitle = "Automatically attacks back when struck in combat.",
                    isChecked = autoRetaliateDefault,
                    onToggle = {
                      autoRetaliateDefault = !autoRetaliateDefault
                      sharedPrefs.edit().putBoolean("setting_auto_retaliate", autoRetaliateDefault).apply()
                    }
                  )

                  SettingRow(
                    label = "Long-Press Menu Timing",
                    valueText = rightClickTiming,
                    onClick = {
                      rightClickTiming = when (rightClickTiming) {
                        "150ms (Fast)" -> "250ms (Normal)"
                        "250ms (Normal)" -> "400ms (Slow)"
                        else -> "150ms (Fast)"
                      }
                      sharedPrefs.edit().putString("setting_right_click_timing", rightClickTiming).apply()
                    }
                  )

                  SettingToggleRow(
                    label = "⚠️ Confirm Before Dropping Valuables",
                    subtitle = "Asks confirmation before dropping items over 10,000 GP value.",
                    isChecked = confirmDropValuables,
                    onToggle = {
                      confirmDropValuables = !confirmDropValuables
                      sharedPrefs.edit().putBoolean("setting_confirm_drop_valuables", confirmDropValuables).apply()
                    }
                  )

                  SettingToggleRow(
                    label = "📳 Screen Shake Effects",
                    subtitle = "Toggles camera shaking during boss slams.",
                    isChecked = screenShakeEnabled,
                    onToggle = {
                      screenShakeEnabled = !screenShakeEnabled
                      sharedPrefs.edit().putBoolean("setting_screen_shake", screenShakeEnabled).apply()
                    }
                  )
                }

                "ACCESSIBILITY" -> {
                  Text(
                    text = "♿ ACCESSIBILITY & VISUAL CLARITY",
                    color = GameGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily
                  )

                  SettingToggleRow(
                    label = "🔤 High Contrast Text",
                    subtitle = "Adds solid dark text outlines for maximum readability.",
                    isChecked = highContrastText,
                    onToggle = {
                      highContrastText = !highContrastText
                      sharedPrefs.edit().putBoolean("setting_high_contrast", highContrastText).apply()
                    }
                  )

                  SettingToggleRow(
                    label = "👁️ Color-Blind Friendly Hitsplats",
                    subtitle = "Uses unique geometric shapes (Shield/Sword/Cross) alongside colors.",
                    isChecked = colorBlindHitsplats,
                    onToggle = {
                      colorBlindHitsplats = !colorBlindHitsplats
                      sharedPrefs.edit().putBoolean("setting_colorblind_hitsplats", colorBlindHitsplats).apply()
                    }
                  )
                }

                "DATABASE" -> {
                  Text(
                    text = "📜 IN-GAME ITEMS DATABASE COMPENDIUM",
                    color = GameGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily
                  )

                  Text(
                    text = "The items database contains every weapon, piece of armor, potion, food, rune, resource, and mythic drop in the game, fully synchronized with Room persistence.",
                    color = GameTextParchment,
                    fontSize = 10.5.sp,
                    fontFamily = GameFontFamily
                  )

                  Box(
                    modifier = Modifier
                      .fillMaxWidth()
                      .clip(RoundedCornerShape(4.dp))
                      .background(Brush.verticalGradient(listOf(Color(0xFF0D47A1), Color(0xFF1565C0))))
                      .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
                      .clickable {
                        onDismiss()
                        onOpenItemsDatabase?.invoke()
                      }
                      .padding(vertical = 12.dp),
                    contentAlignment = Alignment.Center
                  ) {
                    Text(
                      text = "🔍 OPEN FULL ITEMS DATABASE & INSPECTOR",
                      color = GameYellow,
                      fontSize = 12.sp,
                      fontWeight = FontWeight.Bold,
                      fontFamily = GameFontFamily
                    )
                  }
                }

                "TESTING" -> {
                  Text(
                    text = "🤖 QA TESTING BOTS & AUTOMATED DIAGNOSTICS",
                    color = GameGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily
                  )

                  Text(
                    text = "Run automated in-game test agents to verify all Starter Isle tutorials, skilling actions, audio engine, combat math, and object pooling stability.",
                    color = Color(0xFFB0BEC5),
                    fontSize = 11.sp
                  )

                  // Launch Full Dashboard Button
                  Box(
                    modifier = Modifier
                      .fillMaxWidth()
                      .height(44.dp)
                      .clip(RoundedCornerShape(6.dp))
                      .background(Brush.verticalGradient(listOf(Color(0xFF2E7D32), Color(0xFF1B5E20))))
                      .border(1.5.dp, GameYellow, RoundedCornerShape(6.dp))
                      .clickable { showTestingAgentOverlay = true },
                    contentAlignment = Alignment.Center
                  ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                      Text("🚀 OPEN FULL QA AGENT DASHBOARD", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
                    }
                  }

                  Spacer(modifier = Modifier.height(4.dp))
                  Text(
                    text = "QUICK-TRIGGER DIAGNOSTIC AGENTS:",
                    color = GameYellow,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                  )

                  val quickAgents = listOf(
                    com.example.testing.TestAgentType.TUTORIAL to "🏝️ Run Starter Isle Tutorial QA Agent",
                    com.example.testing.TestAgentType.AUDIO to "🔊 Run Sound System & SFX QA Agent",
                    com.example.testing.TestAgentType.COMBAT to "⚔️ Run Combat Mechanics QA Agent",
                    com.example.testing.TestAgentType.SKILLING to "🪓 Run Skilling & Gathering QA Agent",
                    com.example.testing.TestAgentType.STRESS_POOL to "⚡ Run Object Pool Stress Test Agent",
                    com.example.testing.TestAgentType.INVENTORY to "🎒 Run Inventory & Item Catalog QA Agent"
                  )

                  quickAgents.forEach { (agentType, label) ->
                    Box(
                      modifier = Modifier
                        .fillMaxWidth()
                        .height(38.dp)
                        .clip(RoundedCornerShape(4.dp))
                        .background(Color(0xFF263238))
                        .border(1.dp, Color(0xFF37474F), RoundedCornerShape(4.dp))
                        .clickable {
                          com.example.testing.TestAgentManager.runAgent(agentType)
                          showTestingAgentOverlay = true
                        }
                        .padding(horizontal = 12.dp),
                      contentAlignment = Alignment.CenterStart
                    ) {
                      Text(label, color = Color.White, fontSize = 11.sp)
                    }
                  }
                }

                "ACCOUNT" -> {
                  Text(
                    text = "👤 ACCOUNT & CHARACTER MANAGEMENT",
                    color = GameGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily
                  )

                  Box(
                    modifier = Modifier
                      .fillMaxWidth()
                      .background(Color(0xFF0F1722), RoundedCornerShape(4.dp))
                      .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
                      .padding(12.dp)
                  ) {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                      Text(
                        text = "Current Name: $playerName",
                        color = GameYellow,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = GameFontFamily
                      )
                      Text(
                        text = "Account Mode: $accountType",
                        color = GameTextParchment,
                        fontSize = 12.sp,
                        fontFamily = GameFontFamily
                      )
                    }
                  }

                  // Rename Character
                  OutlinedTextField(
                    value = newCharacterNameInput,
                    onValueChange = { newCharacterNameInput = it },
                    label = { Text("Rename Character", color = GameGold) },
                    modifier = Modifier.fillMaxWidth(),
                    colors = OutlinedTextFieldDefaults.colors(
                      focusedBorderColor = GameGold,
                      unfocusedBorderColor = GameBorderStone,
                      focusedTextColor = GameTextParchment
                    )
                  )

                  Box(
                    modifier = Modifier
                      .fillMaxWidth()
                      .height(40.dp)
                      .clip(RoundedCornerShape(4.dp))
                      .background(Brush.verticalGradient(listOf(Color(0xFF0D47A1), Color(0xFF1565C0))))
                      .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
                      .clickable {
                        val trimmed = newCharacterNameInput.trim()
                        if (trimmed.isNotEmpty()) {
                          sharedPrefs.edit().putString("setting_player_name", trimmed).apply()
                        }
                      },
                    contentAlignment = Alignment.Center
                  ) {
                    Text("SAVE RENAME", color = GameYellow, fontSize = 12.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
                  }

                  // Customize Character Button
                  Box(
                    modifier = Modifier
                      .fillMaxWidth()
                      .height(40.dp)
                      .clip(RoundedCornerShape(4.dp))
                      .background(Brush.verticalGradient(listOf(Color(0xFF1A2636), Color(0xFF101924))))
                      .border(1.dp, GameGold, RoundedCornerShape(4.dp))
                      .clickable {
                        onDismiss()
                        onOpenCharacterCustomization()
                      },
                    contentAlignment = Alignment.Center
                  ) {
                    Text("🎨 CUSTOMIZE CHARACTER APPEARANCE", color = GameYellow, fontSize = 12.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
                  }

                  // Open Items Database Button
                  Box(
                    modifier = Modifier
                      .fillMaxWidth()
                      .height(40.dp)
                      .clip(RoundedCornerShape(4.dp))
                      .background(Brush.verticalGradient(listOf(Color(0xFF1E2D3B), Color(0xFF131D26))))
                      .border(1.dp, GameCyan, RoundedCornerShape(4.dp))
                      .clickable {
                        onDismiss()
                        onOpenItemsDatabase?.invoke()
                      },
                    contentAlignment = Alignment.Center
                  ) {
                    Text("📜 BROWSE ALL IN-GAME ITEMS DATABASE", color = GameCyan, fontSize = 12.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
                  }

                  // Reset Tutorial Button
                  Box(
                    modifier = Modifier
                      .fillMaxWidth()
                      .height(40.dp)
                      .clip(RoundedCornerShape(4.dp))
                      .background(Brush.verticalGradient(listOf(Color(0xFF37474F), Color(0xFF212121))))
                      .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
                      .clickable {
                        sharedPrefs.edit().putInt("setting_tutorial_step", 1).apply()
                      },
                    contentAlignment = Alignment.Center
                  ) {
                    Text("🔄 RESET TUTORIAL TO STEP 1", color = GameCyan, fontSize = 12.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
                  }

                  // Delete Save Button with Confirmation
                  if (!showDeleteSaveConfirm) {
                    Box(
                      modifier = Modifier
                        .fillMaxWidth()
                        .height(40.dp)
                        .clip(RoundedCornerShape(4.dp))
                        .background(Brush.verticalGradient(listOf(Color(0xFF8B0000), Color(0xFF4A0000))))
                        .border(1.dp, GameRed, RoundedCornerShape(4.dp))
                        .clickable { showDeleteSaveConfirm = true },
                      contentAlignment = Alignment.Center
                    ) {
                      Text("⚠️ DELETE SAVE DATA", color = GameRed, fontSize = 12.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
                    }
                  } else {
                    Column(
                      modifier = Modifier
                        .fillMaxWidth()
                        .background(Color(0xFF3A1010), RoundedCornerShape(4.dp))
                        .border(1.dp, GameRed, RoundedCornerShape(4.dp))
                        .padding(10.dp),
                      horizontalAlignment = Alignment.CenterHorizontally,
                      verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                      Text("ARE YOU SURE? THIS WILL PERMANENTLY ERASE YOUR CHARACTER SAVE DATA!", color = GameRed, fontSize = 11.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                      Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Box(
                          modifier = Modifier
                            .weight(1f)
                            .height(36.dp)
                            .background(GameRed, RoundedCornerShape(3.dp))
                            .clickable {
                              sharedPrefs.edit().clear().apply()
                              showDeleteSaveConfirm = false
                              onDismiss()
                            },
                          contentAlignment = Alignment.Center
                        ) {
                          Text("YES, DELETE", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                        Box(
                          modifier = Modifier
                            .weight(1f)
                            .height(36.dp)
                            .background(GameDarkStone, RoundedCornerShape(3.dp))
                            .clickable { showDeleteSaveConfirm = false },
                          contentAlignment = Alignment.Center
                        ) {
                          Text("CANCEL", color = GameTextParchment, fontSize = 11.sp)
                        }
                      }
                    }
                  }
                }

                "CREDITS" -> {
                  Text(
                    text = "📜 CREDITS AND LICENSES (ASSETS.md)",
                    color = GameGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily
                  )

                  Box(
                    modifier = Modifier
                      .fillMaxWidth()
                      .background(Color(0xFF0C1118), RoundedCornerShape(4.dp))
                      .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
                      .padding(10.dp)
                  ) {
                    Text(
                      text = """
                        === TILEWORLD RPG CREDITS ===
                        • Game Engine: Jetpack Compose + Kotlin Coroutines
                        • Typography: SIL Open Font License / Public Domain Pixel Fonts
                        • Sound & Audio: PCM Synthesized Audio Engine (CC0 Original Code)
                        • Visual Assets: AI Studio Generated Assets & Procedural Compose Graphics
                        • Maps & Zones: Original Tile Maps (Starter Isle, Brindle, Outlands, Grimjaw's Lair)
                        
                        Licensed under CC0 / Open Source. All rights reserved.
                      """.trimIndent(),
                      color = GameTextParchment,
                      fontSize = 11.sp,
                      fontFamily = GameFontFamily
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

  // INTERACTIVE SOCIAL ACCOUNT LINKING DIALOG
  linkingTargetAccount?.let { (idx, account) ->
    Dialog(onDismissRequest = { linkingTargetAccount = null }) {
      Box(
        modifier = Modifier
          .fillMaxWidth(0.92f)
          .clip(RoundedCornerShape(6.dp))
          .background(Color(0xFF141C28))
          .border(2.dp, GameBorderGold, RoundedCornerShape(6.dp))
          .padding(16.dp)
      ) {
        Column(
          horizontalAlignment = Alignment.CenterHorizontally,
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          Text(
            text = "${account.iconEmoji} Link ${account.name}",
            color = GameGold,
            fontSize = 15.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          Text(
            text = "Enter your ${account.name} account handle or email to sync your cloud saves and enable cross-play across Android, iOS, and PC.",
            color = GameTextParchment,
            fontSize = 11.sp,
            fontFamily = GameFontFamily,
            textAlign = TextAlign.Center
          )

          OutlinedTextField(
            value = linkingInputUsername,
            onValueChange = { linkingInputUsername = it },
            label = { Text("Account Identifier / Email", color = GameTextMuted) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
            colors = OutlinedTextFieldDefaults.colors(
              focusedTextColor = GameYellow,
              unfocusedTextColor = GameTextParchment,
              focusedBorderColor = GameGold,
              unfocusedBorderColor = GameBorderStone,
              focusedContainerColor = Color(0xFF0C1118),
              unfocusedContainerColor = Color(0xFF0C1118)
            )
          )

          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Box(
              modifier = Modifier
                .weight(1f)
                .height(38.dp)
                .clip(RoundedCornerShape(4.dp))
                .background(Color(0xFF1C2B3E))
                .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
                .clickable { linkingTargetAccount = null },
              contentAlignment = Alignment.Center
            ) {
              Text("Cancel", color = GameTextMuted, fontSize = 12.sp, fontFamily = GameFontFamily)
            }

            Box(
              modifier = Modifier
                .weight(1.5f)
                .height(38.dp)
                .clip(RoundedCornerShape(4.dp))
                .background(Color(0xFF2E7D32))
                .border(1.2.dp, GameGreen, RoundedCornerShape(4.dp))
                .clickable {
                  val finalUser = linkingInputUsername.trim().ifEmpty { "${playerName.lowercase()}@${account.platformId}.com" }
                  socialAccounts[idx] = account.copy(isConnected = true, connectedUsername = finalUser)
                  sharedPrefs.edit()
                    .putBoolean("social_${account.platformId}_linked", true)
                    .putString("social_${account.platformId}_user", finalUser)
                    .apply()
                  linkingTargetAccount = null
                },
              contentAlignment = Alignment.Center
            ) {
              Text("Confirm Link ✅", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
            }
          }
        }
      }
    }
  }

  if (showTestingAgentOverlay) {
    com.example.testing.TestAgentOverlayDialog(
      onDismiss = { showTestingAgentOverlay = false }
    )
  }

  if (showGlbDevInspector) {
    GlbDevInspectorDialog(
      onDismiss = { showGlbDevInspector = false }
    )
  }
}

@Composable
private fun SettingRow(
  label: String,
  valueText: String,
  onClick: () -> Unit
) {
  Box(
    modifier = Modifier
      .fillMaxWidth()
      .background(Color(0xFF0F1722), RoundedCornerShape(4.dp))
      .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
      .clickable(onClick = onClick)
      .padding(10.dp)
  ) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = label,
        color = GameTextParchment,
        fontSize = 12.sp,
        fontFamily = GameFontFamily
      )
      Text(
        text = valueText,
        color = GameYellow,
        fontSize = 12.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
    }
  }
}

@Composable
private fun SettingToggleRow(
  label: String,
  subtitle: String,
  isChecked: Boolean,
  onToggle: () -> Unit
) {
  Box(
    modifier = Modifier
      .fillMaxWidth()
      .background(Color(0xFF0F1722), RoundedCornerShape(4.dp))
      .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
      .clickable(onClick = onToggle)
      .padding(10.dp)
  ) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.SpaceBetween
    ) {
      Column(modifier = Modifier.weight(1f)) {
        Text(
          text = label,
          color = GameTextParchment,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
        Text(
          text = subtitle,
          color = GameTextMuted,
          fontSize = 10.sp,
          fontFamily = GameFontFamily
        )
      }

      Box(
        modifier = Modifier
          .clip(RoundedCornerShape(3.dp))
          .background(if (isChecked) Color(0xFF2E7D32) else Color(0xFF1C2B3E))
          .border(1.dp, if (isChecked) GameGreen else GameBorderStone, RoundedCornerShape(3.dp))
          .padding(horizontal = 8.dp, vertical = 4.dp)
      ) {
        Text(
          text = if (isChecked) "ENABLED ✅" else "DISABLED ❌",
          color = if (isChecked) GameYellow else GameTextMuted,
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      }
    }
  }
}

@Composable
private fun AudioSliderControl(
  label: String,
  value: Float,
  onValueChange: (Float) -> Unit
) {
  Column(
    modifier = Modifier
      .fillMaxWidth()
      .background(Color(0xFF0F1722), RoundedCornerShape(4.dp))
      .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
      .padding(10.dp)
  ) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween
    ) {
      Text(
        text = label,
        color = GameTextParchment,
        fontSize = 12.sp,
        fontFamily = GameFontFamily
      )
      Text(
        text = "${value.toInt()}%",
        color = GameYellow,
        fontSize = 12.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
    }
    Slider(
      value = value,
      onValueChange = onValueChange,
      valueRange = 0f..100f,
      colors = SliderDefaults.colors(
        thumbColor = GameGold,
        activeTrackColor = GameGold,
        inactiveTrackColor = Color(0xFF1C2B3E)
      )
    )
  }
}
