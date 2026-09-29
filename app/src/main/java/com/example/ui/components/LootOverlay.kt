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
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameYellow

data class GameGroundItemData(
  val id: String,
  val name: String,
  val valueGp: Long,
  val screenX: Float,
  val screenY: Float,
  val quantity: Int = 1
)

/**
 * Plugin Ground Items & High-Value Loot Beams Overlay.
 * Replicates the popular Plugin "Ground Items" & "Loot Beams" plugin:
 * - Color-coded item labels based on Grand Market value.
 * - Vertical animated light beams shooting to the sky for items > 1M GP value.
 * - Quick tap pickup interactions.
 */
@Composable
fun LootOverlay(
  groundItems: List<GameGroundItemData>,
  onLootItem: (GameGroundItemData) -> Unit,
  modifier: Modifier = Modifier
) {
  val beamPulse = remember { Animatable(0.4f) }

  LaunchedEffect(Unit) {
    beamPulse.animateTo(
      targetValue = 1.0f,
      animationSpec = infiniteRepeatable(
        animation = tween(durationMillis = 1200, easing = LinearEasing),
        repeatMode = RepeatMode.Reverse
      )
    )
  }

  Box(modifier = modifier.fillMaxSize()) {
    // 1. Render High-Value Loot Beams Canvas First (Behind text)
    Canvas(modifier = Modifier.fillMaxSize()) {
      groundItems.forEach { item ->
        if (item.valueGp >= 100_000L) {
          val beamX = item.screenX
          val beamY = item.screenY
          val beamColor = when {
            item.valueGp >= 1_000_000L -> Color(0xFFFF1744) // Crimson / Pink
            else -> Color(0xFFFFC107) // Gold / Amber
          }

          // Draw Vertical Beams
          drawRect(
            brush = Brush.horizontalGradient(
              colors = listOf(
                beamColor.copy(alpha = 0f),
                beamColor.copy(alpha = 0.5f * beamPulse.value),
                beamColor.copy(alpha = 0f)
              ),
              startX = beamX - 16f,
              endX = beamX + 16f
            ),
            topLeft = Offset(beamX - 16f, 0f),
            size = Size(32f, beamY)
          )

          // Glowing Ground Aura Ring
          drawOval(
            brush = Brush.radialGradient(
              colors = listOf(
                beamColor.copy(alpha = 0.6f * beamPulse.value),
                beamColor.copy(alpha = 0f)
              ),
              center = Offset(beamX, beamY),
              radius = 28f * beamPulse.value
            ),
            topLeft = Offset(beamX - 28f, beamY - 10f),
            size = Size(56f, 20f)
          )
        }
      }
    }

    // 2. Render Plugin Ground Item Label Badges
    groundItems.forEach { item ->
      val (labelColor, bgColor) = when {
        item.valueGp >= 1_000_000L -> Pair(Color(0xFFFF5252), Color(0xFF2E0808))
        item.valueGp >= 100_000L -> Pair(Color(0xFFFFD54F), Color(0xFF261D08))
        item.valueGp >= 10_000L -> Pair(Color(0xFF69F0AE), Color(0xFF09200D))
        item.valueGp >= 1_000L -> Pair(Color(0xFF80D8FF), Color(0xFF081C26))
        else -> Pair(Color.White, Color(0xFF191715))
      }

      val formattedText = if (item.quantity > 1) {
        "${item.name} x${item.quantity} (${formatLootGp(item.valueGp * item.quantity)})"
      } else {
        "${item.name} (${formatLootGp(item.valueGp)})"
      }

      Box(
        modifier = Modifier
          .offset { IntOffset((item.screenX - 60).toInt(), (item.screenY - 24).toInt()) }
          .clip(RoundedCornerShape(3.dp))
          .background(bgColor.copy(alpha = 0.90f))
          .border(1.dp, labelColor.copy(alpha = 0.8f), RoundedCornerShape(3.dp))
          .clickable { onLootItem(item) }
          .padding(horizontal = 6.dp, vertical = 2.dp)
      ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
          if (item.valueGp >= 1_000_000L) {
            Text(text = "✨ ", fontSize = 10.sp)
          }
          Text(
            text = formattedText,
            color = labelColor,
            fontSize = 10.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
        }
      }
    }
  }
}

private fun formatLootGp(gp: Long): String {
  return when {
    gp >= 1_000_000L -> "${gp / 1_000_000L}M GP"
    gp >= 1_000L -> "${gp / 1_000L}K GP"
    else -> "$gp GP"
  }
}
