package com.example.ui.screens

import com.example.ui.theme.OsrsFontFamily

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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ElectricBolt
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.SkillEntity
import com.example.data.model.SkillProgress
import com.example.ui.components.OsrsBevelBox
import com.example.ui.components.OsrsButton
import com.example.ui.components.formatGpAbbreviated
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsItemSlotBg
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow
import kotlinx.coroutines.delay

data class TrainingSpot(
  val id: String,
  val name: String,
  val skill: String,
  val iconEmoji: String,
  val description: String,
  val baseXpPerTick: Long,
  val rewardItemId: String? = null,
  val rewardQty: Long = 1
)

@Composable
fun SkillsScreen(
  skills: List<SkillEntity>,
  xpMultiplier: Int,
  onTrainXp: (skillName: String, xp: Long) -> Unit,
  onRewardItem: (itemId: String, qty: Long) -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedSkillName by remember { mutableStateOf("Attack") }
  var activeTrainingSpot by remember { mutableStateOf<TrainingSpot?>(null) }
  var recentXpDrop by remember { mutableStateOf<Pair<String, Long>?>(null) }

  val skillEmojiMap = mapOf(
    "Attack" to "⚔️",
    "Strength" to "💪",
    "Defence" to "🛡️",
    "Hitpoints" to "❤️",
    "Ranged" to "🏹",
    "Prayer" to "✨",
    "Magic" to "🧙‍♂️",
    "Cooking" to "🍳",
    "Woodcutting" to "🪓",
    "Fishing" to "🎣",
    "Mining" to "⛏️",
    "Slayer" to "💀"
  )

  val trainingSpots = listOf(
    TrainingSpot("sand_crabs", "Sand Crabs", "Strength", "🦀", "AFK Melee training spot. High HP & zero defence.", 350L),
    TrainingSpot("slayer_cave", "Abyssal Slayer Cave", "Slayer", "💀", "Slay Abyssal Demons for Slayer XP and Blood Money.", 550L, "blood_money", 15),
    TrainingSpot("magic_trees", "Magic Trees Grove", "Woodcutting", "🌲", "Chop shimmering magical logs for great XP and profit.", 400L, "coins", 45_000),
    TrainingSpot("gem_mine", "Shilo Gem Mine", "Mining", "💎", "Mine precious uncut gemstones from ancient meteorites.", 420L, "coins", 60_000),
    TrainingSpot("cooking_range", "Rogues' Den Fire", "Cooking", "🍳", "Cook batches of fresh sharks with zero burn rate.", 380L, "cooked_shark", 2)
  )

  // Skilling loop
  LaunchedEffect(activeTrainingSpot) {
    while (activeTrainingSpot != null) {
      delay(1500)
      activeTrainingSpot?.let { spot ->
        val gainedXp = spot.baseXpPerTick * xpMultiplier
        onTrainXp(spot.skill, spot.baseXpPerTick)
        recentXpDrop = Pair(spot.skill, gainedXp)

        spot.rewardItemId?.let { itemId ->
          onRewardItem(itemId, spot.rewardQty)
        }
      }
    }
  }

  // Fade out recent XP drop
  LaunchedEffect(recentXpDrop) {
    if (recentXpDrop != null) {
      delay(1200)
      recentXpDrop = null
    }
  }

  val totalLevel = skills.sumOf { it.level }
  val totalXp = skills.sumOf { it.currentXp }

  val skillEntities = skills.associateBy { it.skillName }

  Column(
    modifier = modifier
      .fillMaxSize()
      .background(OsrsDarkStone)
      .padding(8.dp)
      .verticalScroll(rememberScrollState())
  ) {
    // Total Level & XP Header
    OsrsBevelBox(
      modifier = Modifier.fillMaxWidth(),
      backgroundColor = OsrsMediumStone
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Column {
          Text(
            text = "Total Level: $totalLevel / 1188",
            color = OsrsGold,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily
          )
          Text(
            text = "Total XP: ${formatGpAbbreviated(totalXp)} • Rate: ${xpMultiplier}x",
            color = OsrsYellow,
            fontSize = 11.sp
          )
        }

        // Animated XP Drop popup
        AnimatedVisibility(
          visible = recentXpDrop != null,
          enter = fadeIn(),
          exit = fadeOut()
        ) {
          recentXpDrop?.let { (skill, xp) ->
            Box(
              modifier = Modifier
                .background(Color(0xFF1E3A20), RoundedCornerShape(4.dp))
                .border(1.dp, OsrsGreen, RoundedCornerShape(4.dp))
                .padding(horizontal = 8.dp, vertical = 4.dp)
            ) {
              Text(
                text = "+${formatGpAbbreviated(xp)} $skill XP",
                color = OsrsGreen,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold
              )
            }
          }
        }
      }
    }

    Spacer(modifier = Modifier.height(8.dp))

    // 3x4 Skills Grid
    OsrsBevelBox(
      modifier = Modifier.fillMaxWidth(),
      backgroundColor = Color(0xFF1B1814)
    ) {
      Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        val skillRows = skillEmojiMap.keys.chunked(3)
        skillRows.forEach { rowSkills ->
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            rowSkills.forEach { name ->
              val entity = skillEntities[name] ?: SkillEntity(name, 1, 0L)
              val emoji = skillEmojiMap[name] ?: "⚔️"
              val isSelected = selectedSkillName == name

              Box(
                modifier = Modifier
                  .weight(1f)
                  .clip(RoundedCornerShape(4.dp))
                  .background(if (isSelected) Color(0xFF3D3222) else OsrsItemSlotBg)
                  .border(
                    1.dp,
                    if (isSelected) OsrsBorderGold else OsrsBorderStone,
                    RoundedCornerShape(4.dp)
                  )
                  .clickable { selectedSkillName = name }
                  .padding(6.dp),
                contentAlignment = Alignment.Center
              ) {
                Row(
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.Center
                ) {
                  Text(text = emoji, fontSize = 16.sp)
                  Spacer(modifier = Modifier.width(4.dp))
                  Column {
                    Text(
                      text = "${entity.level}/99",
                      color = if (entity.level >= 99) OsrsGreen else OsrsYellow,
                      fontSize = 12.sp,
                      fontWeight = FontWeight.Bold,
                      fontFamily = OsrsFontFamily
                    )
                    Text(
                      text = name,
                      color = OsrsTextParchment,
                      fontSize = 9.sp,
                      maxLines = 1
                    )
                  }
                }
              }
            }
          }
        }
      }
    }

    Spacer(modifier = Modifier.height(8.dp))

    // Selected Skill Detail Card
    val selectedSkillEntity = skillEntities[selectedSkillName] ?: SkillEntity(selectedSkillName, 1, 0L)
    val progress = SkillProgress(
      skillName = selectedSkillName,
      iconEmoji = skillEmojiMap[selectedSkillName] ?: "⚔️",
      level = selectedSkillEntity.level,
      currentXp = selectedSkillEntity.currentXp
    )

    OsrsBevelBox(
      modifier = Modifier.fillMaxWidth(),
      backgroundColor = OsrsMediumStone
    ) {
      Column(modifier = Modifier.fillMaxWidth()) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Text(text = progress.iconEmoji, fontSize = 22.sp)
            Spacer(modifier = Modifier.width(6.dp))
            Text(
              text = "$selectedSkillName (Level ${progress.level})",
              color = OsrsGold,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold
            )
          }

          Text(
            text = "XP: ${formatGpAbbreviated(progress.currentXp)}",
            color = OsrsYellow,
            fontSize = 11.sp,
            fontFamily = OsrsFontFamily
          )
        }

        Spacer(modifier = Modifier.height(4.dp))

        LinearProgressIndicator(
          progress = { progress.progressPercent },
          modifier = Modifier
            .fillMaxWidth()
            .height(6.dp)
            .clip(RoundedCornerShape(3.dp)),
          color = OsrsGreen,
          trackColor = Color(0xFF14120E)
        )

        Spacer(modifier = Modifier.height(4.dp))

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Text(
            text = "Next: Level ${progress.level + 1}",
            color = OsrsTextMuted,
            fontSize = 10.sp
          )
          Text(
            text = "${formatGpAbbreviated(progress.xpForNextLevel - progress.currentXp)} XP remaining",
            color = OsrsTextParchment,
            fontSize = 10.sp
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(8.dp))

    // Interactive Skilling & Training Arenas
    Text(
      text = "Skilling & Training Arenas",
      color = OsrsGold,
      fontSize = 13.sp,
      fontWeight = FontWeight.Bold,
      fontFamily = OsrsFontFamily
    )

    Spacer(modifier = Modifier.height(6.dp))

    trainingSpots.forEach { spot ->
      val isTraining = activeTrainingSpot?.id == spot.id

      Card(
        colors = CardDefaults.cardColors(
          containerColor = if (isTraining) Color(0xFF2E2412) else OsrsMediumStone
        ),
        modifier = Modifier
          .fillMaxWidth()
          .padding(vertical = 3.dp)
          .border(
            1.dp,
            if (isTraining) OsrsBorderGold else OsrsBorderStone,
            RoundedCornerShape(6.dp)
          )
      ) {
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .padding(8.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.weight(1f)
          ) {
            Text(text = spot.iconEmoji, fontSize = 24.sp)
            Spacer(modifier = Modifier.width(8.dp))
            Column {
              Text(
                text = spot.name,
                color = if (isTraining) OsrsYellow else Color.White,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold
              )
              Text(
                text = "${spot.description} (+${spot.baseXpPerTick * xpMultiplier} XP/tick)",
                color = OsrsTextMuted,
                fontSize = 10.sp
              )
            }
          }

          OsrsButton(
            text = if (isTraining) "Stop" else "Train",
            onClick = {
              activeTrainingSpot = if (isTraining) null else spot
            },
            isPrimary = !isTraining
          )
        }
      }
    }
  }
}
