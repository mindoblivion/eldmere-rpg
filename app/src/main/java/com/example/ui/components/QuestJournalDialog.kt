package com.example.ui.components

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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.PlayerQuestProgress
import com.example.data.model.QuestDefinition
import com.example.data.model.QuestState
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameYellow

@Composable
fun QuestJournalDialog(
  quest: QuestDefinition,
  progress: PlayerQuestProgress,
  onClose: () -> Unit
) {
  val statusColor = when (progress.state) {
    QuestState.COMPLETED -> GameGreen
    QuestState.IN_PROGRESS -> GameYellow
    QuestState.NOT_STARTED -> GameRed
  }

  val statusText = when (progress.state) {
    QuestState.COMPLETED -> "COMPLETED"
    QuestState.IN_PROGRESS -> "IN PROGRESS"
    QuestState.NOT_STARTED -> "NOT STARTED"
  }

  AlertDialog(
    onDismissRequest = onClose,
    title = null,
    text = {
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(8.dp))
          .background(
            Brush.verticalGradient(
              listOf(Color(0xFFEDE4C8), Color(0xFFD8CCA8))
            )
          )
          .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
          .padding(14.dp)
          .testTag("quest_journal_dialog")
      ) {
        // Header Row
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Column(modifier = Modifier.weight(1f)) {
            Text(
              text = quest.name,
              fontFamily = GameFontFamily,
              fontSize = 18.sp,
              fontWeight = FontWeight.Bold,
              color = Color(0xFF5A1E00)
            )
            Text(
              text = "Status: $statusText • ${quest.questPoints} Quest Point(s)",
              fontFamily = GameFontFamily,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              color = statusColor
            )
          }

          IconButton(
            onClick = onClose,
            modifier = Modifier.size(28.dp).testTag("quest_journal_close")
          ) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = Color(0xFF5A1E00))
          }
        }

        Spacer(modifier = Modifier.height(10.dp))

        // Description
        Text(
          text = quest.description,
          fontFamily = GameFontFamily,
          fontSize = 13.sp,
          color = Color(0xFF2C2216),
          modifier = Modifier.padding(bottom = 8.dp)
        )

        // Steps List
        Text(
          text = "Quest Log:",
          fontFamily = GameFontFamily,
          fontSize = 14.sp,
          fontWeight = FontWeight.Bold,
          color = Color(0xFF5A1E00),
          modifier = Modifier.padding(bottom = 4.dp)
        )

        LazyColumn(
          modifier = Modifier
            .fillMaxWidth()
            .height(180.dp)
        ) {
          itemsIndexed(quest.steps) { index, step ->
            val isStepDone = when (progress.state) {
              QuestState.COMPLETED -> true
              QuestState.IN_PROGRESS -> index < progress.currentStep
              QuestState.NOT_STARTED -> false
            }
            val isCurrentStep = progress.state == QuestState.IN_PROGRESS && index == progress.currentStep

            Column(
              modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 4.dp)
            ) {
              Text(
                text = "${index + 1}. ${step.journalDescription}",
                fontFamily = GameFontFamily,
                fontSize = 12.sp,
                textDecoration = if (isStepDone) TextDecoration.LineThrough else TextDecoration.None,
                color = if (isStepDone) Color(0xFF7A7060) else if (isCurrentStep) Color(0xFF000080) else Color(0xFF555555),
                fontWeight = if (isCurrentStep) FontWeight.Bold else FontWeight.Normal
              )

              if (isCurrentStep) {
                Text(
                  text = "💡 Hint: ${step.hint}",
                  fontFamily = GameFontFamily,
                  fontSize = 11.sp,
                  color = Color(0xFF7A1500),
                  modifier = Modifier.padding(start = 12.dp, top = 2.dp)
                )
              }
            }
          }
        }

        Spacer(modifier = Modifier.height(8.dp))

        // Rewards info
        Text(
          text = "Rewards: ${quest.reward.questPoints} QP, ${formatGp(quest.reward.coins)} GP",
          fontFamily = GameFontFamily,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          color = Color(0xFF5A1E00)
        )
      }
    },
    confirmButton = {},
    containerColor = Color.Transparent
  )
}
