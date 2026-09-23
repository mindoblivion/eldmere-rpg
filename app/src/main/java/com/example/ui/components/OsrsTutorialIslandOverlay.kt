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
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Forward
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsHpGreen
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow

data class TutorialStepInfo(
  val stepNumber: Int,
  val title: String,
  val instructorName: String,
  val instructorIcon: String,
  val description: String,
  val actionHint: String,
  val requiredSkill: String? = null
)

val TutorialStepsList = listOf(
  TutorialStepInfo(
    stepNumber = 1,
    title = "Gielinor Guide & Character Setup",
    instructorName = "Gielinor Guide",
    instructorIcon = "🧔",
    description = "Welcome to Old School RuneScape! Design your character's appearance, choose your display name, and select your permanent Account Type.",
    actionHint = "Complete character setup in the creation panel."
  ),
  TutorialStepInfo(
    stepNumber = 2,
    title = "Survival Expert (Fishing & Woodcutting)",
    instructorName = "Survival Expert",
    instructorIcon = "🎣",
    description = "Head to the water's edge. Fish raw shrimp with your net, chop down a willow tree for logs, use your tinderbox to start a fire, and cook the shrimp!",
    actionHint = "Tap 'Fish & Cook Shrimp' to practice survival skills.",
    requiredSkill = "Fishing"
  ),
  TutorialStepInfo(
    stepNumber = 3,
    title = "Master Chef (Cooking Bread)",
    instructorName = "Master Chef",
    instructorIcon = "👨‍🍳",
    description = "Enter the bakery cottage. Combine a pot of flour with a bucket of water to make bread dough, then bake it in the cooking range oven.",
    actionHint = "Tap 'Mix & Bake Bread' to master cooking.",
    requiredSkill = "Cooking"
  ),
  TutorialStepInfo(
    stepNumber = 4,
    title = "Quest Guide & Journal",
    instructorName = "Quest Guide",
    instructorIcon = "📜",
    description = "Learn how to track quests, unlock quest points, and manage minigame journals using the Quest Tab in your side menu.",
    actionHint = "Tap 'Inspect Quest Tab' to proceed."
  ),
  TutorialStepInfo(
    stepNumber = 5,
    title = "Mining & Smelting Instructor",
    instructorName = "Mining Instructor",
    instructorIcon = "⛏️",
    description = "Mine Tin and Copper ore from the rocks. Smelt them into a Bronze Bar at the furnace, then forge a Bronze Dagger using an anvil and hammer.",
    actionHint = "Tap 'Smelt & Forge Bronze' to level Mining & Smithing.",
    requiredSkill = "Mining"
  ),
  TutorialStepInfo(
    stepNumber = 6,
    title = "Combat Instructor (Melee & Ranged)",
    instructorName = "Combat Instructor",
    instructorIcon = "⚔️",
    description = "Equip your Bronze Dagger and Bronze Sword. Enter the rat cage to slay a Giant Rat with melee! Then equip your Shortbow and Arrows to shoot over the fence.",
    actionHint = "Tap 'Slay Giant Rat' to master combat basics.",
    requiredSkill = "Attack"
  ),
  TutorialStepInfo(
    stepNumber = 7,
    title = "Brother Brace (Prayer & Community)",
    instructorName = "Brother Brace",
    instructorIcon = "✨",
    description = "Visit Brother Brace in the chapel. Open your Prayer Tab and activate the Thick Skin prayer to protect yourself from enemy damage.",
    actionHint = "Tap 'Activate Prayer' to learn divine protection.",
    requiredSkill = "Prayer"
  ),
  TutorialStepInfo(
    stepNumber = 8,
    title = "Magic Instructor & Mainland Teleport",
    instructorName = "Magic Instructor",
    instructorIcon = "🔮",
    description = "Open your Spellbook and cast Wind Strike on the Giant Rat. Once finished, speak to the Magic Instructor to teleport to the Mainland!",
    actionHint = "Tap 'Cast Spell & Finish Tutorial' to arrive at Edgeville!",
    requiredSkill = "Magic"
  )
)

@Composable
fun OsrsTutorialIslandOverlay(
  currentStep: Int,
  isTutorialCompleted: Boolean,
  onPerformTutorialStep: (Int) -> Unit,
  onSkipTutorial: () -> Unit,
  modifier: Modifier = Modifier
) {
  if (isTutorialCompleted) return

  val activeStepIndex = (currentStep - 1).coerceIn(0, TutorialStepsList.size - 1)
  val stepInfo = TutorialStepsList[activeStepIndex]
  val progressPercent = currentStep / TutorialStepsList.size.toFloat()

  val transition = rememberInfiniteTransition(label = "arrow_bounce")
  val arrowBounce by transition.animateFloat(
    initialValue = 0.9f,
    targetValue = 1.15f,
    animationSpec = InfiniteRepeatableSpec(
      animation = tween(600, easing = LinearEasing)
    ),
    label = "bounce"
  )

  Column(
    modifier = modifier
      .fillMaxWidth()
      .padding(horizontal = 8.dp, vertical = 4.dp),
    horizontalAlignment = Alignment.CenterHorizontally
  ) {
    // TOP TUTORIAL PROGRESS BAR
    OsrsBevelBox(
      modifier = Modifier
        .fillMaxWidth()
        .testTag("tutorial_progress_bar"),
      backgroundColor = OsrsDarkStone,
      borderColor = OsrsBorderGold
    ) {
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .padding(horizontal = 10.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
      ) {
        Column(modifier = Modifier.weight(1f)) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            Text(
              text = "🏝️ TUTORIAL ISLAND PROGRESS:",
              color = OsrsYellow,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold
            )
            Text(
              text = "${(progressPercent * 100).toInt()}% ($currentStep/8)",
              color = OsrsHpGreen,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold
            )
          }

          Spacer(modifier = Modifier.height(4.dp))

          Box(
            modifier = Modifier
              .fillMaxWidth()
              .height(10.dp)
              .background(Color(0xFF14100C), RoundedCornerShape(3.dp))
              .border(1.dp, OsrsBorderStone, RoundedCornerShape(3.dp))
          ) {
            Box(
              modifier = Modifier
                .fillMaxWidth(progressPercent)
                .height(10.dp)
                .background(
                  Brush.horizontalGradient(
                    listOf(Color(0xFF2E7D32), Color(0xFF4CAF50))
                  ),
                  shape = RoundedCornerShape(3.dp)
                )
            )
          }
        }

        Spacer(modifier = Modifier.width(12.dp))

        // SKIP TUTORIAL BUTTON
        Box(
          modifier = Modifier
            .background(Color(0xFF4A1A1A), RoundedCornerShape(4.dp))
            .border(1.dp, Color(0xFFFF5252), RoundedCornerShape(4.dp))
            .clickable { onSkipTutorial() }
            .padding(horizontal = 8.dp, vertical = 6.dp)
            .testTag("skip_tutorial_button")
        ) {
          Text(
            text = "⚡ Skip to Mainland",
            color = Color.White,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(6.dp))

    // BOTTOM INSTRUCTIONAL PARCHMENT BOX
    OsrsBevelBox(
      modifier = Modifier.fillMaxWidth(),
      backgroundColor = Color(0xFF2B2117),
      borderColor = OsrsBorderGold
    ) {
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .padding(10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)
      ) {
        // Instructor Avatar Box
        Box(
          modifier = Modifier
            .size(48.dp)
            .background(Color(0xFF18120C), CircleShape)
            .border(2.dp, OsrsGold, CircleShape),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = stepInfo.instructorIcon,
            fontSize = 24.sp,
            modifier = Modifier.scale(arrowBounce)
          )
        }

        // Description Details
        Column(modifier = Modifier.weight(1f)) {
          Text(
            text = "${stepInfo.instructorName} - Step $currentStep: ${stepInfo.title}",
            color = OsrsYellow,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold
          )
          Spacer(modifier = Modifier.height(2.dp))
          Text(
            text = stepInfo.description,
            color = OsrsTextParchment,
            fontSize = 11.sp,
            lineHeight = 14.sp
          )
        }

        // Action Trigger Button
        Box(
          modifier = Modifier
            .background(
              Brush.verticalGradient(
                listOf(Color(0xFF388E3C), Color(0xFF1B5E20))
              ),
              shape = RoundedCornerShape(4.dp)
            )
            .border(1.5.dp, OsrsGreen, RoundedCornerShape(4.dp))
            .clickable { onPerformTutorialStep(currentStep) }
            .padding(horizontal = 10.dp, vertical = 10.dp)
            .testTag("tutorial_step_action_button"),
          contentAlignment = Alignment.Center
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            Text(
              text = if (currentStep == 8) "Teleport to Mainland! 🔮" else "Next Step ➔",
              color = Color.White,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold
            )
          }
        }
      }
    }
  }
}
