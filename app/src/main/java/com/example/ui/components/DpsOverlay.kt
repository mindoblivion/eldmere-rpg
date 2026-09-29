package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.FlashOn
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameYellow

/**
 * Plugin Boss Health Bar & Real-Time DPS Meter Overlay Widget.
 * Replicates the authentic Plugin InfoBox & Boss Health plugin.
 */
@Composable
fun DpsOverlay(
  targetName: String?,
  targetLevel: Int,
  currentHp: Int,
  maxHp: Int,
  dps: Float = 14.8f,
  maxHit: Int = 48,
  accuracyPercent: Float = 82.5f,
  sessionDamage: Long = 1240L,
  killCount: Int = 12,
  onCloseTarget: () -> Unit = {},
  modifier: Modifier = Modifier
) {
  var isExpanded by remember { mutableStateOf(true) }

  if (targetName == null) return

  val hpPercent = if (maxHp > 0) (currentHp.toFloat() / maxHp.toFloat()).coerceIn(0f, 1f) else 0f
  val hpBarColor = when {
    hpPercent > 0.5f -> GameGreen
    hpPercent > 0.2f -> Color(0xFFFF9100)
    else -> Color(0xFFFF3333)
  }

  Column(
    modifier = modifier
      .width(260.dp)
      .clip(RoundedCornerShape(6.dp))
      .background(Color(0xF2120E0B))
      .border(1.5.dp, GameBorderGold, RoundedCornerShape(6.dp))
      .padding(6.dp)
      .testTag("plugin_dps_overlay")
  ) {
    // 1. BOSS / TARGET HEADER & HP BAR
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp)
      ) {
        Box(
          modifier = Modifier
            .size(10.dp)
            .clip(CircleShape)
            .background(GameGreen)
        )
        Text(
          text = "$targetName (Lvl $targetLevel)",
          color = GameYellow,
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      }

      Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
          modifier = Modifier
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF2E2417))
            .clickable { isExpanded = !isExpanded }
            .padding(horizontal = 4.dp, vertical = 1.dp)
        ) {
          Text(
            text = if (isExpanded) "▲" else "▼",
            color = GameGold,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold
          )
        }
        Spacer(modifier = Modifier.width(4.dp))
        IconButton(
          onClick = onCloseTarget,
          modifier = Modifier.size(18.dp)
        ) {
          Icon(
            imageVector = Icons.Default.Close,
            contentDescription = "Close Target",
            tint = GameTextMuted
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(4.dp))

    // Animated Health Bar
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .height(14.dp)
        .clip(RoundedCornerShape(3.dp))
        .background(Color(0xFF261919))
        .border(1.dp, Color(0xFF422828), RoundedCornerShape(3.dp)),
      contentAlignment = Alignment.Center
    ) {
      LinearProgressIndicator(
        progress = { hpPercent },
        modifier = Modifier
          .fillMaxWidth()
          .height(14.dp),
        color = hpBarColor,
        trackColor = Color.Transparent
      )
      Text(
        text = "$currentHp / $maxHp (${(hpPercent * 100).toInt()}%)",
        color = Color.White,
        fontSize = 9.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily
      )
    }

    // 2. REAL-TIME DPS & COMBAT STATS PANEL
    AnimatedVisibility(visible = isExpanded) {
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .padding(top = 6.dp)
      ) {
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .height(1.dp)
            .background(GameBorderStone)
        )
        Spacer(modifier = Modifier.height(4.dp))

        Text(
          text = "📊 COMBAT DPS CALCULATOR",
          color = GameGold,
          fontSize = 9.5.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )

        Spacer(modifier = Modifier.height(4.dp))

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          // DPS Badge
          Box(
            modifier = Modifier
              .weight(1f)
              .padding(end = 2.dp)
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF1E1812))
              .border(1.dp, Color(0xFF382A1A), RoundedCornerShape(4.dp))
              .padding(4.dp),
            contentAlignment = Alignment.Center
          ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
              Text(
                text = "DPS",
                color = GameTextMuted,
                fontSize = 8.sp,
                fontFamily = GameFontFamily
              )
              Text(
                text = String.format("%.1f", dps),
                color = GameGreen,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }
          }

          // Max Hit Badge
          Box(
            modifier = Modifier
              .weight(1f)
              .padding(horizontal = 2.dp)
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF1E1812))
              .border(1.dp, Color(0xFF382A1A), RoundedCornerShape(4.dp))
              .padding(4.dp),
            contentAlignment = Alignment.Center
          ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
              Text(
                text = "Max Hit",
                color = GameTextMuted,
                fontSize = 8.sp,
                fontFamily = GameFontFamily
              )
              Text(
                text = "$maxHit",
                color = Color(0xFFFF5252),
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }
          }

          // Accuracy Badge
          Box(
            modifier = Modifier
              .weight(1f)
              .padding(start = 2.dp)
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF1E1812))
              .border(1.dp, Color(0xFF382A1A), RoundedCornerShape(4.dp))
              .padding(4.dp),
            contentAlignment = Alignment.Center
          ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
              Text(
                text = "Accuracy",
                color = GameTextMuted,
                fontSize = 8.sp,
                fontFamily = GameFontFamily
              )
              Text(
                text = "${accuracyPercent.toInt()}%",
                color = Color(0xFF40C4FF),
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }
          }
        }

        Spacer(modifier = Modifier.height(4.dp))

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "Total Dmg: $sessionDamage",
            color = Color.White,
            fontSize = 9.sp,
            fontFamily = GameFontFamily
          )
          Text(
            text = "Kill Count: $killCount",
            color = GameYellow,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
        }
      }
    }
  }
}
