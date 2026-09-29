package com.example.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.GameConstants.GAME_NAME
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow
import kotlinx.coroutines.delay

/**
 * Authentic Realm Quest Startup & Loading Screen.
 * Displays the iconic stone logo, animated flickering flame torches,
 * an authentic loading bar ("Connecting to update server...", "Loading 3D engine..."),
 * and the prominent, clickable Settings Cog button in the top-right corner
 * where players can configure video quality settings, audio, and social accounts
 * while the game is starting up.
 */
@Composable
fun StartupScreen(
  onEnterWorld: () -> Unit,
  onOpenSettings: () -> Unit,
  modifier: Modifier = Modifier
) {
  var loadingProgress by remember { mutableFloatStateOf(0f) }
  var loadingStatusText by remember { mutableStateOf("Connecting to update server...") }
  var isReadyToPlay by remember { mutableStateOf(false) }

  // Animated progress increment simulation representing Classic client bootstrap
  LaunchedEffect(Unit) {
    delay(200)
    loadingProgress = 0.25f
    loadingStatusText = "Loading 3D graphics & shaders... (25%)"
    delay(350)
    loadingProgress = 0.55f
    loadingStatusText = "Verifying account & social links... (55%)"
    delay(350)
    loadingProgress = 0.85f
    loadingStatusText = "Loading world map & game engine... (85%)"
    delay(350)
    loadingProgress = 1.0f
    loadingStatusText = "Client ready! Tap anywhere to enter world."
    isReadyToPlay = true
  }

  Box(
    modifier = modifier
      .fillMaxSize()
      .background(Color(0xFF0F0B08))
      .clickable {
        if (isReadyToPlay) onEnterWorld()
      }
      .testTag("game_startup_screen")
  ) {
    // Subtle background stone texture grid
    Canvas(modifier = Modifier.fillMaxSize()) {
      val w = size.width
      val h = size.height
      // Vertical stone pillar shadows
      drawRect(
        brush = Brush.horizontalGradient(
          listOf(Color(0x33000000), Color.Transparent, Color(0x33000000))
        ),
        topLeft = Offset(0f, 0f),
        size = size
      )
    }

    // TOP BAR: Client Version & Prominent Clickable Settings Cog Button
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(horizontal = 14.dp, vertical = 12.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Column {
        Text(
          text = GAME_NAME.uppercase(),
          color = GameGold,
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )
        Text(
          text = "Mobile Client v223.1 • World 302",
          color = GameTextMuted,
          fontSize = 9.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )
      }

      // DISPLAY SETTINGS COG BUTTON (Clickable once game is starting up)
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
      ) {
        Column(horizontalAlignment = Alignment.End) {
          Text(
            text = "Video & Audio",
            color = GameYellow,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          Text(
            text = "Social Links",
            color = GameTextParchment,
            fontSize = 8.sp,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }

        Box(
          modifier = Modifier
            .size(44.dp)
            .shadow(6.dp, CircleShape)
            .clip(CircleShape)
            .background(
              Brush.verticalGradient(
                listOf(Color(0xFF6B4E1B), Color(0xFF33230C), Color(0xFF1E1407))
              )
            )
            .border(1.8.dp, GameBorderGold, CircleShape)
            .clickable { onOpenSettings() }
            .testTag("display_settings_cog_button")
            .testTag("startup_settings_cog"),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = "⚙️",
            fontSize = 22.sp
          )
        }
      }
    }

    // CENTER LOGO & BURNING TORCHES
    Column(
      modifier = Modifier
        .align(Alignment.Center)
        .padding(horizontal = 20.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.Center
    ) {
      // Iconic Swords & Stone Banner with animated torch flames
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center
      ) {
        // Left Torch Flame
        TorchFlameWidget()

        Spacer(modifier = Modifier.width(12.dp))

        // Classic Stone Logo Plaque
        Box(
          modifier = Modifier
            .clip(RoundedCornerShape(8.dp))
            .background(
              Brush.verticalGradient(
                listOf(Color(0xFF3A2D1C), Color(0xFF221A10), Color(0xFF130E08))
              )
            )
            .border(2.dp, GameGold, RoundedCornerShape(8.dp))
            .padding(horizontal = 24.dp, vertical = 12.dp),
          contentAlignment = Alignment.Center
        ) {
          Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
              text = "⚔️ ${com.example.data.model.GameConstants.WORLD_NAME.uppercase()} ⚔️",
              color = GameGold,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              letterSpacing = 2.sp,
              style = DefaultGameTextStyle
            )
            Text(
              text = com.example.data.model.GameConstants.GAME_NAME.uppercase(),
              color = GameYellow,
              fontSize = 26.sp,
              fontWeight = FontWeight.ExtraBold,
              fontFamily = GameFontFamily,
              letterSpacing = 3.sp,
              style = DefaultGameTextStyle
            )
            Text(
              text = "${com.example.data.model.GameConstants.GAME_NAME} • PC & MOBILE CROSS-PLAY",
              color = GameOrange,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              letterSpacing = 1.sp,
              style = DefaultGameTextStyle
            )
          }
        }

        Spacer(modifier = Modifier.width(12.dp))

        // Right Torch Flame
        TorchFlameWidget()
      }

      Spacer(modifier = Modifier.height(28.dp))

      // AUTHENTIC Classic LOADING PROGRESS BAR
      Column(
        modifier = Modifier.fillMaxWidth(0.85f),
        horizontalAlignment = Alignment.CenterHorizontally
      ) {
        Text(
          text = loadingStatusText,
          color = if (isReadyToPlay) GameGreen else GameTextParchment,
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle,
          textAlign = TextAlign.Center,
          modifier = Modifier.padding(bottom = 6.dp)
        )

        // Progress bar container
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .height(22.dp)
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF15100B))
            .border(1.2.dp, GameBorderGold, RoundedCornerShape(3.dp))
            .padding(2.dp)
        ) {
          // Filled bar
          Box(
            modifier = Modifier
              .fillMaxWidth(loadingProgress)
              .fillMaxSize()
              .clip(RoundedCornerShape(2.dp))
              .background(
                Brush.horizontalGradient(
                  listOf(Color(0xFFB8860B), Color(0xFFFFD700), Color(0xFFFFE066))
                )
              )
          )
        }
      }

      Spacer(modifier = Modifier.height(24.dp))

      // ENTER WORLD / PLAY NOW BUTTON
      Box(
        modifier = Modifier
          .fillMaxWidth(0.65f)
          .height(46.dp)
          .clip(RoundedCornerShape(6.dp))
          .background(
            if (isReadyToPlay) {
              Brush.verticalGradient(
                listOf(Color(0xFF6B4E1B), Color(0xFF3E2D0E), Color(0xFF241A08))
              )
            } else {
              Brush.verticalGradient(
                listOf(Color(0xFF33291D), Color(0xFF1E170F))
              )
            }
          )
          .border(
            2.dp,
            if (isReadyToPlay) GameYellow else GameBorderGold.copy(alpha = 0.5f),
            RoundedCornerShape(6.dp)
          )
          .clickable(enabled = isReadyToPlay) {
            onEnterWorld()
          }
          .padding(horizontal = 16.dp, vertical = 6.dp),
        contentAlignment = Alignment.Center
      ) {
        Text(
          text = if (isReadyToPlay) "⚔️ TAP HERE TO PLAY ⚔️" else "LOADING GAME RESOURCES...",
          color = if (isReadyToPlay) GameYellow else GameTextMuted,
          fontSize = 13.5.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          letterSpacing = 1.sp,
          style = DefaultGameTextStyle
        )
      }

      Spacer(modifier = Modifier.height(10.dp))

      // Settings hint button
      Text(
        text = "💡 Tap ⚙️ in top-right to adjust Video Quality, Audio, or Link Social Accounts",
        color = GameTextMuted,
        fontSize = 8.5.sp,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle,
        textAlign = TextAlign.Center
      )
    }

    // BOTTOM FOOTER
    Row(
      modifier = Modifier
        .align(Alignment.BottomCenter)
        .fillMaxWidth()
        .padding(horizontal = 16.dp, vertical = 10.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "Linked Providers: Google • Apple • Facebook • X • Steam",
        color = GameTextMuted,
        fontSize = 8.sp,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
      Text(
        text = "Plugin Plugins Integrated ✅",
        color = GameGreen,
        fontSize = 8.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }
  }
}

/**
 * Animated Classic Torch Flame indicator.
 */
@Composable
private fun TorchFlameWidget() {
  val infiniteTransition = rememberInfiniteTransition(label = "torch_flame")
  val scale by infiniteTransition.animateFloat(
    initialValue = 0.8f,
    targetValue = 1.25f,
    animationSpec = infiniteRepeatable(
      animation = tween(250, easing = LinearEasing),
      repeatMode = RepeatMode.Reverse
    ),
    label = "flame_flicker"
  )

  Canvas(modifier = Modifier.size(24.dp)) {
    val cx = size.width / 2f
    val cy = size.height * 0.7f
    val r = (size.width * 0.35f) * scale

    // Outer Red Glow
    drawCircle(
      color = Color(0x66FF3300),
      radius = r * 1.5f,
      center = Offset(cx, cy)
    )

    // Middle Orange Flame
    drawCircle(
      color = Color(0xFFFF9100),
      radius = r * 1.0f,
      center = Offset(cx, cy - 2f)
    )

    // Inner Yellow Core
    drawCircle(
      color = Color(0xFFFFEE55),
      radius = r * 0.6f,
      center = Offset(cx, cy - 4f)
    )
  }
}
