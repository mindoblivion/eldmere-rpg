package com.example.ui.screens

import com.example.ui.theme.GameFontFamily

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
import com.example.ui.components.GameBevelBox
import com.example.ui.components.GameButton
import com.example.ui.components.formatGpAbbreviated
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameItemSlotBg
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow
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
    "Smithing" to "🔨",
    "Crafting" to "✂️",
    "Fletching" to "🏹",
    "Herblore" to "🌿",
    "Thieving" to "🗡️",
    "Slayer" to "💀",
    "Runecraft" to "🔮",
    "Firemaking" to "🔥"
  )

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
      .background(GameDarkStone)
      .padding(8.dp)
      .verticalScroll(rememberScrollState())
  ) {
    // Total Level & XP Header
    GameBevelBox(
      modifier = Modifier.fillMaxWidth(),
      backgroundColor = GameMediumStone
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Column {
          val maxTotal = if (skills.isNotEmpty()) skills.size * 99 else 2277
          Text(
            text = "Total Level: $totalLevel / $maxTotal",
            color = GameGold,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          Text(
            text = "Total XP: ${formatGpAbbreviated(totalXp)} • Rate: ${xpMultiplier}x",
            color = GameYellow,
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
                .border(1.dp, GameGreen, RoundedCornerShape(4.dp))
                .padding(horizontal = 8.dp, vertical = 4.dp)
            ) {
              Text(
                text = "+${formatGpAbbreviated(xp)} $skill XP",
                color = GameGreen,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold
              )
            }
          }
        }
      }
    }

    Spacer(modifier = Modifier.height(8.dp))

    // Real-Time Combat Level Calculator Card
    val combatLevel = remember(skills) { calculateCombatLevel(skills) }
    GameBevelBox(
      modifier = Modifier.fillMaxWidth(),
      backgroundColor = Color(0xFF1E2B3C)
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
          Text(text = "🛡️", fontSize = 22.sp)
          Spacer(modifier = Modifier.width(8.dp))
          Column {
            Text(
              text = "Combat Level: $combatLevel",
              color = GameYellow,
              fontSize = 13.5.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
            Text(
              text = "Calculated in real-time from Att, Str, Def, HP, Pray, Range & Magic",
              color = GameTextMuted,
              fontSize = 9.sp
            )
          }
        }
        Box(
          modifier = Modifier
            .background(Color(0xFF0D47A1), RoundedCornerShape(4.dp))
            .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
            .padding(horizontal = 8.dp, vertical = 4.dp)
        ) {
          Text(
            text = "MAX 126",
            color = GameGold,
            fontSize = 9.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(8.dp))

    // 3x4 Skills Grid
    GameBevelBox(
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
                  .background(if (isSelected) Color(0xFF3D3222) else GameItemSlotBg)
                  .border(
                    1.dp,
                    if (isSelected) GameBorderGold else GameBorderStone,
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
                      color = if (entity.level >= 99) GameGreen else GameYellow,
                      fontSize = 12.sp,
                      fontWeight = FontWeight.Bold,
                      fontFamily = GameFontFamily
                    )
                    Text(
                      text = name,
                      color = GameTextParchment,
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

    GameBevelBox(
      modifier = Modifier.fillMaxWidth(),
      backgroundColor = GameMediumStone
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
              color = GameGold,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold
            )
          }

          Text(
            text = "XP: ${formatGpAbbreviated(progress.currentXp)}",
            color = GameYellow,
            fontSize = 11.sp,
            fontFamily = GameFontFamily
          )
        }

        Spacer(modifier = Modifier.height(4.dp))

        LinearProgressIndicator(
          progress = { progress.progressPercent },
          modifier = Modifier
            .fillMaxWidth()
            .height(6.dp)
            .clip(RoundedCornerShape(3.dp)),
          color = GameGreen,
          trackColor = Color(0xFF14120E)
        )

        Spacer(modifier = Modifier.height(4.dp))

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Text(
            text = "Next: Level ${progress.level + 1}",
            color = GameTextMuted,
            fontSize = 10.sp
          )
          Text(
            text = "${formatGpAbbreviated(progress.xpForNextLevel - progress.currentXp)} XP remaining",
            color = GameTextParchment,
            fontSize = 10.sp
          )
        }
      }
    }

  }
}

fun calculateCombatLevel(skills: List<SkillEntity>): Int {
  val map = skills.associateBy { it.skillName }
  val def = map["Defence"]?.level ?: 1
  val hp = map["Hitpoints"]?.level ?: 10
  val pray = map["Prayer"]?.level ?: 1
  val att = map["Attack"]?.level ?: 1
  val str = map["Strength"]?.level ?: 1
  val ranged = map["Ranged"]?.level ?: 1
  val magic = map["Magic"]?.level ?: 1

  val base = (def + hp + (pray / 2)) * 0.25f
  val melee = (att + str) * 0.325f
  val range = (ranged * 1.5f) * 0.325f
  val mag = (magic * 1.5f) * 0.325f

  val combat = base + maxOf(melee, range, mag)
  return combat.toInt().coerceAtLeast(3)
}
