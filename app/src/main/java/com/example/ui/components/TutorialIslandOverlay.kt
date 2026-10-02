package com.example.ui.components

import androidx.compose.animation.core.InfiniteRepeatableSpec
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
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
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Forward
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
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
import com.example.data.model.TutorialConfig
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameHpGreen
import com.example.ui.theme.GameYellow

@Composable
fun TutorialIslandOverlay(
  currentStep: Int,
  isTutorialCompleted: Boolean,
  onOpenCharacterDesign: () -> Unit = {},
  onPerformTutorialStep: (Int) -> Unit = {},
  onSkipTutorial: () -> Unit,
  modifier: Modifier = Modifier
) {
  if (isTutorialCompleted) return

  var showSkipConfirmation by remember { mutableStateOf(false) }

  val stepDef = TutorialConfig.getStep(currentStep)
  val progressPercent = ((currentStep + 1).toFloat() / TutorialConfig.STEPS.size.toFloat()).coerceIn(0f, 1f)

  if (showSkipConfirmation) {
    AlertDialog(
      onDismissRequest = { showSkipConfirmation = false },
      title = {
        Text(
          text = "Skip to Mainland Town?",
          fontFamily = GameFontFamily,
          fontSize = 15.sp,
          fontWeight = FontWeight.Bold,
          color = Color(0xFF5A1E00)
        )
      },
      text = {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
          Text(
            text = "Are you sure you want to skip Starter Isle and teleport directly to Aethelgard Keep?",
            fontFamily = GameFontFamily,
            fontSize = 12.sp,
            color = Color(0xFF2C2216),
            lineHeight = 15.sp
          )
          
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFFE2D6B5))
              .padding(6.dp)
          ) {
            Column {
              Text(
                text = "🎁 Starter Kit You'll Receive:",
                fontFamily = GameFontFamily,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF1B5E20)
              )
              Text(
                text = "• Bronze Axe, Pickaxe, Net, Tinderbox\n• Hammer, Bronze Dagger, 25 Gold Coins",
                fontFamily = GameFontFamily,
                fontSize = 10.sp,
                color = Color(0xFF2E7D32)
              )
              Spacer(modifier = Modifier.height(4.dp))
              Text(
                text = "⚠️ Training XP You Will Miss:",
                fontFamily = GameFontFamily,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFFB71C1C)
              )
              Text(
                text = TutorialConfig.TUTORIAL_XP_BREAKDOWN.joinToString("\n") { "• $it" },
                fontFamily = GameFontFamily,
                fontSize = 10.sp,
                color = Color(0xFFC62828)
              )
            }
          }
        }
      },
      confirmButton = {
        GameButton(
          text = "Skip & Teleport",
          onClick = {
            showSkipConfirmation = false
            onSkipTutorial()
          },
          modifier = Modifier.width(125.dp)
        )
      },
      dismissButton = {
        GameButton(
          text = "Stay on Island",
          onClick = { showSkipConfirmation = false },
          modifier = Modifier.width(125.dp)
        )
      },
      containerColor = Color(0xFFEDE4C8)
    )
  }

  Column(
    modifier = modifier
      .fillMaxWidth()
      .padding(start = 6.dp, end = 46.dp, top = 2.dp, bottom = 2.dp)
      .testTag("game_tutorial_overlay"),
    horizontalAlignment = Alignment.CenterHorizontally
  ) {
    // Top Progress Bar Card
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .clip(RoundedCornerShape(5.dp))
        .background(GameDarkStone)
        .border(1.2.dp, GameBorderGold, RoundedCornerShape(5.dp))
        .padding(horizontal = 8.dp, vertical = 4.dp)
    ) {
      Column {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(
              imageVector = Icons.Default.AutoAwesome,
              contentDescription = "Starter Isle",
              tint = GameGold,
              modifier = Modifier.size(14.dp)
            )
            Spacer(modifier = Modifier.width(4.dp))
            Text(
              text = "Starter Isle (${currentStep + 1}/${TutorialConfig.STEPS.size})",
              color = GameGold,
              fontSize = 11.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }

          // Skip to Mainland Button
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(4.dp))
              .background(Brush.horizontalGradient(listOf(Color(0xFF5A1E00), Color(0xFF381400))))
              .border(1.dp, GameGold, RoundedCornerShape(4.dp))
              .clickable { showSkipConfirmation = true }
              .padding(horizontal = 6.dp, vertical = 2.dp)
              .testTag("skip_to_mainland_btn")
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(
                text = "Skip to Mainland",
                color = GameYellow,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
              Spacer(modifier = Modifier.width(2.dp))
              Icon(
                imageVector = Icons.Default.Forward,
                contentDescription = "Skip",
                tint = GameYellow,
                modifier = Modifier.size(10.dp)
              )
            }
          }
        }

        Spacer(modifier = Modifier.height(3.dp))

        // Progress indicator
        LinearProgressIndicator(
          progress = { progressPercent },
          modifier = Modifier
            .fillMaxWidth()
            .height(5.dp)
            .clip(RoundedCornerShape(2.5.dp)),
          color = GameHpGreen,
          trackColor = Color(0xFF1E1A16)
        )
      }
    }

    Spacer(modifier = Modifier.height(3.dp))

    // Guide Instruction & Hint Card
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .clip(RoundedCornerShape(5.dp))
        .background(
          Brush.verticalGradient(
            listOf(Color(0xFFEDE4C8), Color(0xFFD8CCA8))
          )
        )
        .border(1.2.dp, Color(0xFF8B734B), RoundedCornerShape(5.dp))
        .padding(6.dp)
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically
      ) {
        Box(
          modifier = Modifier
            .size(32.dp)
            .clip(CircleShape)
            .background(Color(0xFF2C2416))
            .border(1.2.dp, GameBorderGold, CircleShape),
          contentAlignment = Alignment.Center
        ) {
          Text(text = "🧙", fontSize = 16.sp)
        }

        Spacer(modifier = Modifier.width(6.dp))

        Column(modifier = Modifier.weight(1f)) {
          Text(
            text = "Step ${currentStep + 1}: ${stepDef.title}",
            fontFamily = GameFontFamily,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFF000080)
          )
          Text(
            text = stepDef.instruction,
            fontFamily = GameFontFamily,
            fontSize = 10.sp,
            color = Color(0xFF2C2216),
            lineHeight = 13.sp
          )
        }

        if (currentStep == 0) {
          Spacer(modifier = Modifier.width(4.dp))
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF2B5B2B))
              .border(1.dp, Color(0xFF81C784), RoundedCornerShape(4.dp))
              .clickable { onOpenCharacterDesign() }
              .padding(horizontal = 6.dp, vertical = 3.dp)
          ) {
            Text(
              text = "Design",
              fontFamily = GameFontFamily,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              color = Color.White
            )
          }
        }
      }
    }
  }
}
