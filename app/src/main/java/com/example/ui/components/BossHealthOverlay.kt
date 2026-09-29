package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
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
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameHpGreen
import com.example.ui.theme.GameHpRed
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

@Composable
fun BossHealthOverlay(
  bossName: String,
  combatLevel: Int,
  currentHp: Int,
  maxHp: Int,
  currentPhase: Int, // 1, 2, or 3
  phaseName: String,
  attackStyle: String, // "MELEE" or "RANGED"
  modifier: Modifier = Modifier
) {
  val hpFraction = if (maxHp > 0) currentHp.toFloat() / maxHp.toFloat() else 0f
  val hpColor = when {
    hpFraction > 0.6f -> GameHpGreen
    hpFraction > 0.3f -> GameYellow
    else -> GameHpRed
  }

  Box(
    modifier = modifier
      .fillMaxWidth()
      .padding(horizontal = 24.dp, vertical = 6.dp)
      .testTag("boss_health_overlay"),
    contentAlignment = Alignment.TopCenter
  ) {
    Box(
      modifier = Modifier
        .width(340.dp)
        .clip(RoundedCornerShape(6.dp))
        .background(
          Brush.verticalGradient(
            listOf(Color(0xE62A1F16), Color(0xE6140F0B))
          )
        )
        .border(1.5.dp, GameBorderGold, RoundedCornerShape(6.dp))
        .padding(horizontal = 8.dp, vertical = 5.dp)
    ) {
      Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = Alignment.CenterHorizontally
      ) {
        // BOSS HEADER & COMBAT LEVEL
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
              text = "👹",
              fontSize = 13.sp,
              modifier = Modifier.padding(end = 4.dp)
            )
            Text(
              text = bossName,
              color = GameYellow,
              fontSize = 11.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }

          Text(
            text = "Lvl $combatLevel",
            color = GameGold,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
        }

        Spacer(modifier = Modifier.height(3.dp))

        // HEALTH BAR WITH PHASE MARKERS
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .height(14.dp)
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF1E140C))
            .border(1.dp, GameBorderStone, RoundedCornerShape(3.dp))
        ) {
          // Progress fill
          Box(
            modifier = Modifier
              .fillMaxWidth(hpFraction.coerceIn(0f, 1f))
              .clip(RoundedCornerShape(2.dp))
              .background(
                Brush.horizontalGradient(
                  listOf(hpColor.copy(alpha = 0.8f), hpColor)
                )
              )
          )

          // Phase divider notches at 60% and 30%
          Box(
            modifier = Modifier
              .fillMaxWidth(0.6f)
              .height(14.dp),
            contentAlignment = Alignment.CenterEnd
          ) {
            Box(
              modifier = Modifier
                .width(2.dp)
                .height(14.dp)
                .background(Color.White.copy(alpha = 0.8f))
            )
          }

          Box(
            modifier = Modifier
              .fillMaxWidth(0.3f)
              .height(14.dp),
            contentAlignment = Alignment.CenterEnd
          ) {
            Box(
              modifier = Modifier
                .width(2.dp)
                .height(14.dp)
                .background(Color.White.copy(alpha = 0.8f))
            )
          }

          // HP Numbers text overlay
          Box(
            modifier = Modifier.fillMaxWidth(),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = "$currentHp / $maxHp HP",
              color = Color.White,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }
        }

        Spacer(modifier = Modifier.height(3.dp))

        // PHASE STATUS & CURRENT ATTACK STYLE
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "Phase $currentPhase: $phaseName",
            color = if (currentPhase == 3) GameRed else GameTextParchment,
            fontSize = 8.5.sp,
            fontWeight = if (currentPhase == 3) FontWeight.Bold else FontWeight.Normal,
            fontFamily = GameFontFamily
          )

          Text(
            text = "Style: $attackStyle",
            color = if (attackStyle == "RANGED") GameGreen else GameYellow,
            fontSize = 8.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
        }
      }
    }
  }
}
