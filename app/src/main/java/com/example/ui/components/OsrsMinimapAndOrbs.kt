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
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsDropShadow
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsHpGreen
import com.example.ui.theme.OsrsHpRed
import com.example.ui.theme.OsrsItemSlotBg
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsPrayerCyan
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsRunEnergyGold
import com.example.ui.theme.OsrsSpecOrange
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsTextStyle
import com.example.ui.theme.OsrsYellow
import com.example.ui.theme.osrsStonePanel

@Composable
fun OsrsMinimapAndOrbs(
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
      .osrsStonePanel(borderGold = false)
      .padding(4.dp)
  ) {
    // 1. Top Impact.gg Server Bar & Currency Header
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
          text = "⚔️ IMPACT.GG",
          style = OsrsTextStyle.GoldHeader.copy(fontSize = 14.sp)
        )
        Spacer(modifier = Modifier.width(6.dp))
        Box(
          modifier = Modifier
            .background(Color(0xFF142416), RoundedCornerShape(8.dp))
            .border(1.dp, OsrsGreen, RoundedCornerShape(8.dp))
            .padding(horizontal = 5.dp, vertical = 1.dp)
        ) {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
              modifier = Modifier
                .size(5.dp)
                .background(OsrsGreen, CircleShape)
            )
            Spacer(modifier = Modifier.width(3.dp))
            Text(
              text = "$onlineCount Online",
              color = OsrsGreen,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = FontFamily.Serif
            )
          }
        }
      }

      Row(verticalAlignment = Alignment.CenterVertically) {
        // Gold Coin Stack
        Row(verticalAlignment = Alignment.CenterVertically) {
          Text(text = "🪙", fontSize = 11.sp)
          Spacer(modifier = Modifier.width(2.dp))
          Text(
            text = formatGpAbbreviated(coins),
            color = if (coins >= 10_000_000L) OsrsGreen else OsrsYellow,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = FontFamily.Monospace,
            style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
          )
        }

        Spacer(modifier = Modifier.width(8.dp))

        // Blood Money
        Row(verticalAlignment = Alignment.CenterVertically) {
          Text(text = "🩸", fontSize = 11.sp)
          Spacer(modifier = Modifier.width(2.dp))
          Text(
            text = "${formatGpAbbreviated(bloodMoney)} BM",
            color = OsrsRed,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = FontFamily.Monospace,
            style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
          )
        }

        Spacer(modifier = Modifier.width(6.dp))

        // Settings Button
        Box(
          modifier = Modifier
            .size(24.dp)
            .background(OsrsItemSlotBg, RoundedCornerShape(3.dp))
            .border(1.dp, OsrsBorderStone, RoundedCornerShape(3.dp))
            .clickable { onOpenSettings() },
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = Icons.Default.Tune,
            contentDescription = "Server Settings",
            tint = OsrsGold,
            modifier = Modifier.size(15.dp)
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(4.dp))

    // 2. The Iconic OSRS Minimap & Circular Status Orbs Bar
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
        OsrsCircularStatusOrb(
          icon = "❤️",
          currentVal = currentHp,
          maxVal = maxHp,
          fillColor = if (currentHp > maxHp * 0.5f) OsrsHpGreen else if (currentHp > maxHp * 0.2f) OsrsYellow else OsrsHpRed,
          meterPercent = (currentHp.toFloat() / maxHp.toFloat()).coerceIn(0f, 1f),
          onClick = {},
          testTag = "orb_hitpoints"
        )

        // B. Prayer Orb
        OsrsCircularStatusOrb(
          icon = "✝️",
          currentVal = currentPrayer,
          maxVal = maxPrayer,
          fillColor = OsrsPrayerCyan,
          meterPercent = (currentPrayer.toFloat() / maxPrayer.toFloat()).coerceIn(0f, 1f),
          onClick = onQuickPrayer,
          testTag = "orb_prayer"
        )

        // C. Run Energy Orb (Toggleable)
        OsrsCircularStatusOrb(
          icon = if (isRunActive) "🏃" else "🚶",
          currentVal = runEnergy,
          maxVal = 100,
          unit = "%",
          fillColor = if (isRunActive) OsrsRunEnergyGold else Color(0xFF7A6841),
          meterPercent = (runEnergy.toFloat() / 100f).coerceIn(0f, 1f),
          isGlowing = isRunActive,
          glowColor = OsrsYellow,
          onClick = onToggleRun,
          testTag = "orb_run"
        )

        // D. Special Attack Orb (Toggleable)
        OsrsCircularStatusOrb(
          icon = "⚔️",
          currentVal = specEnergy,
          maxVal = 100,
          unit = "%",
          fillColor = if (isSpecActive) OsrsSpecOrange else Color(0xFF5E4522),
          meterPercent = (specEnergy.toFloat() / 100f).coerceIn(0f, 1f),
          isGlowing = isSpecActive,
          glowColor = OsrsSpecOrange,
          onClick = onToggleSpec,
          testTag = "orb_spec"
        )
      }

      // 3. Mini OSRS Radar Minimap with Compass
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp)
      ) {
        // Wilderness Hazard Tag / Safe Zone
        if (wildernessLevel > 0) {
          Box(
            modifier = Modifier
              .background(Color(0xFF381010), RoundedCornerShape(3.dp))
              .border(1.dp, OsrsRed, RoundedCornerShape(3.dp))
              .padding(horizontal = 4.dp, vertical = 2.dp)
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(text = "💀", fontSize = 10.sp)
              Spacer(modifier = Modifier.width(2.dp))
              Text(
                text = "Lvl $wildernessLevel",
                color = OsrsRed,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
              )
            }
          }
        } else {
          Box(
            modifier = Modifier
              .background(Color(0xFF102814), RoundedCornerShape(3.dp))
              .border(1.dp, OsrsGreen, RoundedCornerShape(3.dp))
              .padding(horizontal = 4.dp, vertical = 2.dp)
          ) {
            Text(
              text = "🛡️ Safe",
              color = OsrsGreen,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
            )
          }
        }

        // Circular OSRS Minimap with Compass Rose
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

            // Player dot in center (White)
            drawCircle(color = Color.White, radius = 2.5f, center = center)

            // NPC dots (Yellow)
            drawCircle(color = Color(0xFFFFD700), radius = 2f, center = Offset(center.x + 8f, center.y - 7f))
            drawCircle(color = Color(0xFFFFD700), radius = 2f, center = Offset(center.x - 10f, center.y + 6f))

            // Loot dot (Red)
            drawCircle(color = Color(0xFFFF1744), radius = 2f, center = Offset(center.x + 11f, center.y + 10f))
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
              color = OsrsYellow,
              fontSize = 8.sp,
              fontWeight = FontWeight.Black,
              fontFamily = FontFamily.Serif,
              style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
            )
          }
        }
      }
    }
  }
}

@Composable
fun OsrsCircularStatusOrb(
  icon: String,
  currentVal: Int,
  maxVal: Int,
  unit: String = "",
  fillColor: Color,
  meterPercent: Float,
  isGlowing: Boolean = false,
  glowColor: Color = OsrsYellow,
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
        color = if (meterPercent < 0.25f) OsrsRed else if (isGlowing) glowColor else OsrsTextParchment,
        fontSize = 9.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = FontFamily.Serif,
        style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
      )
    }
  }
}
