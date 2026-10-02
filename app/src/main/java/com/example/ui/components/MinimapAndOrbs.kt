package com.example.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.infiniteRepeatable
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DirectionsRun
import androidx.compose.material.icons.filled.ElectricBolt
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FlashOn
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.filled.Nightlife
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.Icon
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
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameDropShadow
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameHpGreen
import com.example.ui.theme.GameHpRed
import com.example.ui.theme.GameItemSlotBg
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GamePrayerCyan
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameRunEnergyGold
import com.example.ui.theme.GameSpecOrange
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameTextStyle
import com.example.ui.theme.GameYellow
import com.example.ui.theme.gameStonePanel

@Composable
fun MinimapAndOrbs(
  currentHp: Int,
  maxHp: Int,
  currentPrayer: Int,
  maxPrayer: Int,
  runEnergy: Int,
  isRunActive: Boolean,
  specEnergy: Int,
  isSpecActive: Boolean,
  wildernessLevel: Int = 0,
  coins: Long,
  bloodMoney: Long,
  dropRateMultiplier: Float = 2.5f,
  onlineCount: Int = 524,
  onToggleRun: () -> Unit,
  onToggleSpec: () -> Unit,
  onQuickPrayer: () -> Unit,
  onOpenSettings: () -> Unit,
  modifier: Modifier = Modifier
) {
  var compassAngle by remember { mutableFloatStateOf(0f) }

  Column(
    modifier = modifier
      .fillMaxWidth()
      .gameStonePanel(borderGold = false)
      .padding(4.dp)
  ) {
    // 1. Top Classic Header
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
          text = "Dungeon Quest",
          style = GameTextStyle.GoldHeader.copy(fontSize = 12.sp)
        )
      }

      Row(verticalAlignment = Alignment.CenterVertically) {
        // Gold Coin Stack
        Row(verticalAlignment = Alignment.CenterVertically) {
          Text(text = "🪙", fontSize = 11.sp)
          Spacer(modifier = Modifier.width(2.dp))
          Text(
            text = formatGpAbbreviated(coins),
            color = if (coins >= 10_000_000L) GameGreen else GameYellow,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }

        Spacer(modifier = Modifier.width(6.dp))

        // Settings Button
        Box(
          modifier = Modifier
            .size(32.dp)
            .background(GameItemSlotBg, RoundedCornerShape(4.dp))
            .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
            .clickable { onOpenSettings() },
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = Icons.Default.Tune,
            contentDescription = "Server Settings",
            tint = GameGold,
            modifier = Modifier.size(18.dp)
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(4.dp))

    // 2. The Iconic Classic Minimap & Circular Status Orbs Bar
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF1E1A15), RoundedCornerShape(4.dp))
        .border(1.dp, Color(0xFF382F25), RoundedCornerShape(4.dp))
        .padding(horizontal = 6.dp, vertical = 4.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      // Status Orbs Row (HP, Prayer, Run, Spec)
      Row(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        // A. Hitpoints Orb
        GameCircularStatusOrb(
          icon = "❤️",
          currentVal = currentHp,
          maxVal = maxHp,
          fillColor = if (currentHp > maxHp * 0.5f) GameHpGreen else if (currentHp > maxHp * 0.2f) GameYellow else GameHpRed,
          meterPercent = (currentHp.toFloat() / maxHp.toFloat()).coerceIn(0f, 1f),
          onClick = {},
          testTag = "orb_hitpoints"
        )

        // B. Prayer Orb
        GameCircularStatusOrb(
          icon = "✝️",
          currentVal = currentPrayer,
          maxVal = maxPrayer,
          fillColor = GamePrayerCyan,
          meterPercent = (currentPrayer.toFloat() / maxPrayer.toFloat()).coerceIn(0f, 1f),
          onClick = onQuickPrayer,
          testTag = "orb_prayer"
        )

        // C. Run Energy Orb (Toggleable)
        GameCircularStatusOrb(
          icon = if (isRunActive) "🏃" else "🚶",
          currentVal = runEnergy,
          maxVal = 100,
          unit = "%",
          fillColor = if (isRunActive) GameRunEnergyGold else Color(0xFF7A6841),
          meterPercent = (runEnergy.toFloat() / 100f).coerceIn(0f, 1f),
          isGlowing = isRunActive,
          glowColor = GameYellow,
          onClick = onToggleRun,
          testTag = "orb_run"
        )

        // D. Special Attack Orb (Toggleable)
        GameCircularStatusOrb(
          icon = "⚔️",
          currentVal = specEnergy,
          maxVal = 100,
          unit = "%",
          fillColor = if (isSpecActive) GameSpecOrange else Color(0xFF5E4522),
          meterPercent = (specEnergy.toFloat() / 100f).coerceIn(0f, 1f),
          isGlowing = isSpecActive,
          glowColor = GameSpecOrange,
          onClick = onToggleSpec,
          testTag = "orb_spec"
        )
      }

      // 3. Mini Classic Radar Minimap with Compass
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp)
      ) {
        // Wilderness Hazard Tag / Safe Zone
        if (wildernessLevel > 0) {
          Box(
            modifier = Modifier
              .background(Color(0xFF381010), RoundedCornerShape(3.dp))
              .border(1.dp, GameRed, RoundedCornerShape(3.dp))
              .padding(horizontal = 4.dp, vertical = 2.dp)
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(text = "💀", fontSize = 10.sp)
              Spacer(modifier = Modifier.width(2.dp))
              Text(
                text = "Lvl $wildernessLevel",
                color = GameRed,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }
          }
        } else {
          Box(
            modifier = Modifier
              .background(Color(0xFF102814), RoundedCornerShape(3.dp))
              .border(1.dp, GameGreen, RoundedCornerShape(3.dp))
              .padding(horizontal = 4.dp, vertical = 2.dp)
          ) {
            Text(
              text = "🛡️ Safe",
              color = GameGreen,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
          }
        }

        // Circular Classic Minimap with Compass Rose
        Box(
          modifier = Modifier
            .size(46.dp)
            .clip(CircleShape)
            .background(Color(0xFF13110E))
            .border(2.dp, Color(0xFF6B583E), CircleShape)
            .clickable { compassAngle = 0f },
          contentAlignment = Alignment.Center
        ) {
          // Minimap radar surface with grid lines and blips
          Canvas(modifier = Modifier.fillMaxSize()) {
            val center = Offset(size.width / 2f, size.height / 2f)
            val radius = size.width / 2f - 2f

            // Radar background color
            drawCircle(
              brush = Brush.radialGradient(
                colors = listOf(Color(0xFF2E3A24), Color(0xFF161E12)),
                center = center,
                radius = radius
              )
            )

            // Subtle Wilderness Area Tint (~25-30% soft red gradient fading toward boundary)
            if (wildernessLevel > 0) {
              val wildyTopY = center.y - radius
              val wildyBoundaryY = center.y - radius * 0.18f
              drawCircle(
                brush = Brush.verticalGradient(
                  0.0f to Color(0x48FF2A2A), // ~28% soft red at northern wilderness depth
                  0.55f to Color(0x30FF2A2A), // ~19% soft red
                  0.85f to Color(0x12FF2A2A), // ~7% subtle fade
                  1.0f to Color.Transparent,  // 0% transparent at boundary
                  startY = wildyTopY,
                  endY = wildyBoundaryY
                ),
                radius = radius,
                center = center
              )
            }

            // Radar crosshair
            drawLine(
              color = Color(0x3300FF00),
              start = Offset(center.x, 2f),
              end = Offset(center.x, size.height - 2f),
              strokeWidth = 1f
            )
            drawLine(
              color = Color(0x3300FF00),
              start = Offset(2f, center.y),
              end = Offset(size.width - 2f, center.y),
              strokeWidth = 1f
            )

            // 1. Local Player (Center White Dot)
            drawCircle(color = Color.White, radius = 2.5f, center = center)

            // 2. Other Players (White Dots)
            drawCircle(color = Color.White, radius = 2f, center = Offset(center.x + 12f, center.y - 8f))

            // 3. NPC / Monster Dots (Yellow)
            drawCircle(color = Color(0xFFFFEE00), radius = 2f, center = Offset(center.x + 8f, center.y - 7f))
            drawCircle(color = Color(0xFFFFEE00), radius = 2f, center = Offset(center.x - 10f, center.y + 6f))

            // 4. Ground Item / Loot Drop Dots (Red)
            drawCircle(color = Color(0xFFFF0000), radius = 2f, center = Offset(center.x + 11f, center.y + 10f))
            drawCircle(color = Color(0xFFFF0000), radius = 2f, center = Offset(center.x - 6f, center.y + 12f))
          }

          // Top Compass North indicator ('N')
          Box(
            modifier = Modifier
              .align(Alignment.TopCenter)
              .rotate(compassAngle)
              .padding(top = 1.dp)
          ) {
            Text(
              text = "N",
              color = GameYellow,
              fontSize = 8.sp,
              fontWeight = FontWeight.Black,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
          }
        }
      }
    }
  }
}

@Composable
fun GameCircularStatusOrb(
  icon: String,
  currentVal: Int,
  maxVal: Int,
  unit: String = "",
  fillColor: Color,
  meterPercent: Float,
  isGlowing: Boolean = false,
  glowColor: Color = GameYellow,
  onClick: () -> Unit,
  testTag: String
) {
  Box(
    modifier = Modifier
      .size(46.dp)
      .clip(CircleShape)
      .background(Color(0xFF14110E))
      .border(
        width = if (isGlowing) 2.dp else 1.5.dp,
        color = if (isGlowing) glowColor else Color(0xFF4D4030),
        shape = CircleShape
      )
      .clickable { onClick() }
      .testTag(testTag),
    contentAlignment = Alignment.Center
  ) {
    // Outer Circular Meter Arc
    Canvas(modifier = Modifier.fillMaxSize()) {
      val strokeW = 3.dp.toPx()
      val arcSize = size.width - strokeW

      // Background Track
      drawArc(
        color = Color(0xFF241E17),
        startAngle = -90f,
        sweepAngle = 360f,
        useCenter = false,
        topLeft = Offset(strokeW / 2f, strokeW / 2f),
        size = Size(arcSize, arcSize),
        style = Stroke(width = strokeW, cap = StrokeCap.Round)
      )

      // Active Arc
      drawArc(
        color = fillColor,
        startAngle = -90f,
        sweepAngle = 360f * meterPercent,
        useCenter = false,
        topLeft = Offset(strokeW / 2f, strokeW / 2f),
        size = Size(arcSize, arcSize),
        style = Stroke(width = strokeW, cap = StrokeCap.Round)
      )
    }

    // Inner Content: Icon on top, Number on bottom
    Column(
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.Center
    ) {
      Text(
        text = icon,
        fontSize = 11.sp,
        lineHeight = 12.sp
      )
      Text(
        text = "$currentVal$unit",
        color = if (meterPercent < 0.25f) GameRed else if (isGlowing) glowColor else GameTextParchment,
        fontSize = 9.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }
  }
}
