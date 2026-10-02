package com.example.ui.components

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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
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
import com.example.data.model.PlayerQuestProgress
import com.example.data.model.QuestCatalog
import com.example.data.model.QuestDefinition
import com.example.data.model.QuestState
import com.example.data.model.SlayerTaskConfig
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

data class GameSlayerTask(
  val monsterName: String,
  val remainingKills: Int,
  val totalKills: Int,
  val location: String,
  val masterName: String
)

/**
 * Authentic Classic Quest Journal, Slayer Task Tracker & Boss Kill Counts Side Stone Tab.
 */
@Composable
fun QuestTab(
  onClose: () -> Unit,
  questProgressMap: Map<String, PlayerQuestProgress> = emptyMap(),
  slayerTask: SlayerTaskConfig? = null,
  slayerKillsRemaining: Int = 0,
  slayerTotalKills: Int = 0,
  slayerPoints: Int = 0,
  slayerStreak: Int = 0,
  slayerTasksCompleted: Int = 0,
  bossKillCounts: Map<String, Int> = emptyMap(),
  onOpenSlayerShop: () -> Unit = {},
  onCancelSlayerTask: () -> Unit = {},
  onOpenQuestJournal: (QuestDefinition) -> Unit = {},
  onOpenQuestGuide: (String) -> Unit = {},
  modifier: Modifier = Modifier
) {
  var activeSubTab by remember { mutableIntStateOf(0) } // 0 = Quests, 1 = Slayer, 2 = Kill Counts
  var selectedQuestForJournal by remember { mutableStateOf<QuestDefinition?>(null) }

  val quests = QuestCatalog.QUESTS

  val completedQp = quests.filter { quest ->
    questProgressMap[quest.id]?.state == QuestState.COMPLETED
  }.sumOf { it.questPoints }

  val totalAvailableQp = quests.sumOf { it.questPoints }

  if (selectedQuestForJournal != null) {
    val q = selectedQuestForJournal!!
    val prog = questProgressMap[q.id] ?: PlayerQuestProgress(q.id)
    QuestJournalDialog(
      quest = q,
      progress = prog,
      onClose = { selectedQuestForJournal = null }
    )
  }

  Column(
    modifier = modifier
      .fillMaxSize()
      .testTag("game_quest_slayer_tab"),
    verticalArrangement = Arrangement.SpaceBetween
  ) {
    // HEADER ROW
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
          text = when (activeSubTab) {
            0 -> "📜 Quest Journal"
            1 -> "💀 Slayer Contract"
            else -> "🏆 Boss & Task Log"
          },
          color = GameGold,
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      }
      IconButton(onClick = onClose, modifier = Modifier.size(18.dp)) {
        Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
      }
    }

    Spacer(modifier = Modifier.height(4.dp))

    // SUB TAB SELECTOR (QUESTS vs SLAYER vs KILL COUNTS)
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.spacedBy(3.dp)
    ) {
      Box(
        modifier = Modifier
          .weight(1f)
          .height(24.dp)
          .clip(RoundedCornerShape(3.dp))
          .background(
            if (activeSubTab == 0) Brush.verticalGradient(listOf(Color(0xFF0D47A1), Color(0xFF1565C0)))
            else Brush.verticalGradient(listOf(Color(0xFF1E2B3C), Color(0xFF131C28)))
          )
          .border(1.dp, if (activeSubTab == 0) GameGold else GameBorderStone, RoundedCornerShape(3.dp))
          .clickable { activeSubTab = 0 },
        contentAlignment = Alignment.Center
      ) {
        val completedCount = quests.count { questProgressMap[it.id]?.state == QuestState.COMPLETED }
        Text(
          text = "📜 Quests ($completedCount)",
          color = if (activeSubTab == 0) GameYellow else GameTextMuted,
          fontSize = 8.5.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      }

      Box(
        modifier = Modifier
          .weight(1f)
          .height(24.dp)
          .clip(RoundedCornerShape(3.dp))
          .background(
            if (activeSubTab == 1) Brush.verticalGradient(listOf(Color(0xFF0D47A1), Color(0xFF1565C0)))
            else Brush.verticalGradient(listOf(Color(0xFF1E2B3C), Color(0xFF131C28)))
          )
          .border(1.dp, if (activeSubTab == 1) GameGold else GameBorderStone, RoundedCornerShape(3.dp))
          .clickable { activeSubTab = 1 },
        contentAlignment = Alignment.Center
      ) {
        Text(
          text = "💀 Slayer",
          color = if (activeSubTab == 1) GameYellow else GameTextMuted,
          fontSize = 8.5.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      }

      Box(
        modifier = Modifier
          .weight(1f)
          .height(24.dp)
          .clip(RoundedCornerShape(3.dp))
          .background(
            if (activeSubTab == 2) Brush.verticalGradient(listOf(Color(0xFF0D47A1), Color(0xFF1565C0)))
            else Brush.verticalGradient(listOf(Color(0xFF1E2B3C), Color(0xFF131C28)))
          )
          .border(1.dp, if (activeSubTab == 2) GameGold else GameBorderStone, RoundedCornerShape(3.dp))
          .clickable { activeSubTab = 2 },
        contentAlignment = Alignment.Center
      ) {
        Text(
          text = "🏆 Kills",
          color = if (activeSubTab == 2) GameYellow else GameTextMuted,
          fontSize = 8.5.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      }
    }

    Spacer(modifier = Modifier.height(4.dp))

    // CONTENT CONTAINER
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .weight(1f)
        .clip(RoundedCornerShape(4.dp))
        .background(GameDarkStone)
        .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
        .padding(4.dp)
    ) {
      if (activeSubTab == 0) {
        // QUESTS TAB
        Column(modifier = Modifier.fillMaxSize()) {
          // Quest Points Banner
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .clip(RoundedCornerShape(3.dp))
              .background(Color(0xFF1C1610))
              .border(1.dp, GameBorderGold, RoundedCornerShape(3.dp))
              .padding(horizontal = 6.dp, vertical = 4.dp)
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Text(
                text = "Quest Points:",
                color = GameTextParchment,
                fontSize = 10.sp,
                fontFamily = GameFontFamily,
                fontWeight = FontWeight.Bold
              )
              Text(
                text = "$completedQp / $totalAvailableQp",
                color = GameGold,
                fontSize = 11.sp,
                fontFamily = GameFontFamily,
                fontWeight = FontWeight.Bold
              )
            }
          }

          Spacer(modifier = Modifier.height(4.dp))

          LazyColumn(
            modifier = Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.spacedBy(3.dp)
          ) {
            items(quests) { quest ->
              val progress = questProgressMap[quest.id] ?: PlayerQuestProgress(quest.id)
              val questColor = when (progress.state) {
                QuestState.COMPLETED -> GameGreen
                QuestState.IN_PROGRESS -> GameYellow
                QuestState.NOT_STARTED -> GameRed
              }

              Box(
                modifier = Modifier
                  .fillMaxWidth()
                  .clip(RoundedCornerShape(3.dp))
                  .background(Color(0xFF18130E))
                  .border(1.dp, Color(0xFF2C2216), RoundedCornerShape(3.dp))
                  .clickable {
                    selectedQuestForJournal = quest
                    onOpenQuestJournal(quest)
                  }
                  .padding(horizontal = 6.dp, vertical = 5.dp)
                  .testTag("quest_item_${quest.id}")
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Text(
                      text = "•",
                      color = questColor,
                      fontSize = 12.sp,
                      fontWeight = FontWeight.Bold,
                      modifier = Modifier.padding(end = 4.dp)
                    )
                    Text(
                      text = quest.name,
                      color = questColor,
                      fontSize = 10.sp,
                      fontFamily = GameFontFamily,
                      fontWeight = FontWeight.Medium
                    )
                  }

                  Text(
                    text = "${quest.questPoints} QP",
                    color = GameTextMuted,
                    fontSize = 9.sp,
                    fontFamily = GameFontFamily
                  )
                }
              }
            }
          }
        }
      } else if (activeSubTab == 1) {
        // SLAYER TAB
        Column(
          modifier = Modifier.fillMaxSize(),
          verticalArrangement = Arrangement.SpaceBetween
        ) {
          Column {
            // Task Assignment Card
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(4.dp))
                .background(Color(0xFF18130E))
                .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
                .padding(6.dp)
            ) {
              if (slayerTask != null && slayerKillsRemaining > 0) {
                Column {
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                      Text(text = slayerTask.iconEmoji, fontSize = 14.sp, modifier = Modifier.padding(end = 4.dp))
                      Text(
                        text = slayerTask.displayName,
                        color = GameYellow,
                        fontSize = 12.sp,
                        fontFamily = GameFontFamily,
                        fontWeight = FontWeight.Bold
                      )
                    }
                    Text(
                      text = "$slayerKillsRemaining / $slayerTotalKills Left",
                      color = GameGreen,
                      fontSize = 10.sp,
                      fontWeight = FontWeight.Bold,
                      fontFamily = GameFontFamily
                    )
                  }

                  Spacer(modifier = Modifier.height(4.dp))

                  // Progress Bar
                  val progressFraction = if (slayerTotalKills > 0) (slayerTotalKills - slayerKillsRemaining).toFloat() / slayerTotalKills.toFloat() else 0f
                  LinearProgressIndicator(
                    progress = { progressFraction.coerceIn(0f, 1f) },
                    modifier = Modifier
                      .fillMaxWidth()
                      .height(6.dp)
                      .clip(RoundedCornerShape(3.dp)),
                    color = GameGreen,
                    trackColor = Color(0xFF2C2216)
                  )

                  Spacer(modifier = Modifier.height(6.dp))

                  Text(
                    text = "📍 Location: ${slayerTask.location}",
                    color = GameTextParchment,
                    fontSize = 9.sp,
                    fontFamily = GameFontFamily
                  )
                  Text(
                    text = "🧙 Master: Slayer Master Vanya (Brindle)",
                    color = GameTextMuted,
                    fontSize = 8.5.sp,
                    fontFamily = GameFontFamily
                  )
                }
              } else {
                Column(
                  modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 8.dp),
                  horizontalAlignment = Alignment.CenterHorizontally
                ) {
                  Text(
                    text = "No Active Slayer Assignment",
                    color = GameTextMuted,
                    fontSize = 11.sp,
                    fontFamily = GameFontFamily
                  )
                  Text(
                    text = "Speak with Slayer Master Vanya in Brindle to get a contract.",
                    color = GameTextParchment,
                    fontSize = 9.sp,
                    fontFamily = GameFontFamily
                  )
                }
              }
            }

            Spacer(modifier = Modifier.height(6.dp))

            // Points & Streak Card
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(4.dp))
                .background(Color(0xFF14100C))
                .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
                .padding(6.dp)
            ) {
              Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween
                ) {
                  Text(text = "Slayer Points:", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily)
                  Text(text = "$slayerPoints", color = GameGold, fontSize = 10.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
                }
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween
                ) {
                  Text(text = "Task Streak:", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily)
                  Text(text = "$slayerStreak", color = GameGreen, fontSize = 10.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
                }
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween
                ) {
                  Text(text = "Tasks Completed:", color = GameTextParchment, fontSize = 9.sp, fontFamily = GameFontFamily)
                  Text(text = "$slayerTasksCompleted", color = GameYellow, fontSize = 10.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
                }
              }
            }
          }

          // Action Buttons: Shop & Cancel
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            Box(
              modifier = Modifier
                .weight(1f)
                .height(28.dp)
                .clip(RoundedCornerShape(3.dp))
                .background(Brush.verticalGradient(listOf(Color(0xFF5C4725), Color(0xFF382A15))))
                .border(1.dp, GameGold, RoundedCornerShape(3.dp))
                .clickable { onOpenSlayerShop() },
              contentAlignment = Alignment.Center
            ) {
              Text(
                text = "🎁 Rewards Shop",
                color = GameYellow,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }

            if (slayerTask != null && slayerKillsRemaining > 0) {
              Box(
                modifier = Modifier
                  .weight(1f)
                  .height(28.dp)
                  .clip(RoundedCornerShape(3.dp))
                  .background(
                    if (slayerPoints >= 30) Brush.verticalGradient(listOf(Color(0xFF8B0000), Color(0xFF4A0000)))
                    else Brush.verticalGradient(listOf(Color(0xFF221A1A), Color(0xFF181313)))
                  )
                  .border(1.dp, if (slayerPoints >= 30) GameRed else GameBorderStone, RoundedCornerShape(3.dp))
                  .clickable(enabled = slayerPoints >= 30) { onCancelSlayerTask() },
                contentAlignment = Alignment.Center
              ) {
                Text(
                  text = "Cancel (30 Pts)",
                  color = if (slayerPoints >= 30) Color.White else GameTextMuted,
                  fontSize = 9.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
              }
            }
          }
        }
      } else {
        // KILL COUNTS & BOSS LOG
        Column(modifier = Modifier.fillMaxSize()) {
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .clip(RoundedCornerShape(3.dp))
              .background(Color(0xFF1C1610))
              .border(1.dp, GameBorderGold, RoundedCornerShape(3.dp))
              .padding(horizontal = 6.dp, vertical = 4.dp)
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Text(
                text = "🏆 Boss & Slayer Log",
                color = GameGold,
                fontSize = 10.sp,
                fontFamily = GameFontFamily,
                fontWeight = FontWeight.Bold
              )
              Text(
                text = "Tasks: $slayerTasksCompleted",
                color = GameYellow,
                fontSize = 9.sp,
                fontFamily = GameFontFamily
              )
            }
          }

          Spacer(modifier = Modifier.height(4.dp))

          val allBosses = listOf(
            Pair("Grimjaw, the Goblin Warlord", "boss_grimjaw"),
            Pair("Goblin Chief", "goblin_chief"),
            Pair("Valtoria Guard", "varrock_guard"),
            Pair("Kalphite Queen", "kalphite_queen"),
            Pair("Skeletal Wyvern", "wyvern_boss"),
            Pair("Vanguard Pure (PKer)", "pker_bot"),
            Pair("Doom: The Harbinger", "doom")
          )

          LazyColumn(
            modifier = Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.spacedBy(3.dp)
          ) {
            items(allBosses) { (bossName, bossId) ->
              val count = bossKillCounts[bossId] ?: bossKillCounts[bossName] ?: 0
              Box(
                modifier = Modifier
                  .fillMaxWidth()
                  .clip(RoundedCornerShape(3.dp))
                  .background(Color(0xFF18130E))
                  .border(1.dp, Color(0xFF2C2216), RoundedCornerShape(3.dp))
                  .padding(horizontal = 6.dp, vertical = 5.dp)
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Text(
                    text = bossName,
                    color = if (count > 0) GameYellow else GameTextParchment,
                    fontSize = 9.5.sp,
                    fontFamily = GameFontFamily,
                    fontWeight = if (count > 0) FontWeight.Bold else FontWeight.Normal
                  )
                  Text(
                    text = "$count kills",
                    color = if (count > 0) GameGreen else GameTextMuted,
                    fontSize = 9.sp,
                    fontFamily = GameFontFamily,
                    fontWeight = FontWeight.Bold
                  )
                }
              }
            }
          }
        }
      }
    }
  }
}
