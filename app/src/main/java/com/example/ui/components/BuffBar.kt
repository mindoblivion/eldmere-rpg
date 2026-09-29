package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameYellow

data class PluginBuff(
  val iconEmoji: String,
  val title: String,
  val timerText: String,
  val badgeColor: Color = GameYellow
)

@Composable
fun BuffBar(
  isFrozen: Boolean = false,
  isPrayerActive: Boolean = false,
  modifier: Modifier = Modifier
) {
  val activeBuffs = mutableListOf<PluginBuff>()

  activeBuffs.add(
    PluginBuff(
      iconEmoji = "⚔️",
      title = "Super Combat",
      timerText = "04:32",
      badgeColor = Color(0xFFFF9800)
    )
  )

  if (isPrayerActive) {
    activeBuffs.add(
      PluginBuff(
        iconEmoji = "✨",
        title = "Protect Melee",
        timerText = "ACTIVE",
        badgeColor = GameCyan
      )
    )
  }

  if (isFrozen) {
    activeBuffs.add(
      PluginBuff(
        iconEmoji = "❄️",
        title = "Frozen",
        timerText = "18s",
        badgeColor = Color(0xFF00E5FF)
      )
    )
  }

  activeBuffs.add(
    PluginBuff(
      iconEmoji = "🏃",
      title = "Stamina Boost",
      timerText = "01:45",
      badgeColor = GameGreen
    )
  )

  Row(
    modifier = modifier.padding(6.dp),
    horizontalArrangement = Arrangement.spacedBy(4.dp)
  ) {
    activeBuffs.forEach { buff ->
      Box(
        modifier = Modifier
          .clip(RoundedCornerShape(4.dp))
          .background(Color(0xFF14100C).copy(alpha = 0.85f))
          .border(1.dp, buff.badgeColor, RoundedCornerShape(4.dp))
          .padding(horizontal = 6.dp, vertical = 3.dp),
        contentAlignment = Alignment.Center
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          Text(text = buff.iconEmoji, fontSize = 11.sp)
          Column {
            Text(
              text = buff.title,
              color = Color.White,
              fontSize = 8.5.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
            Text(
              text = buff.timerText,
              color = buff.badgeColor,
              fontSize = 8.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }
        }
      }
    }
  }
}
