package com.example.ui.components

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
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.QuestDefinition
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold

@Composable
fun QuestCompleteDialog(
  quest: QuestDefinition,
  totalQuestPoints: Int,
  onDismiss: () -> Unit
) {
  AlertDialog(
    onDismissRequest = onDismiss,
    title = null,
    text = {
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(10.dp))
          .background(
            Brush.verticalGradient(
              listOf(Color(0xFFEDE4C8), Color(0xFFD4C8A0))
            )
          )
          .border(3.dp, GameBorderGold, RoundedCornerShape(10.dp))
          .padding(16.dp)
          .testTag("quest_complete_dialog"),
        horizontalAlignment = Alignment.CenterHorizontally
      ) {
        Text(
          text = "🎉 Quest Complete! 🎉",
          fontFamily = GameFontFamily,
          fontSize = 18.sp,
          fontWeight = FontWeight.Bold,
          color = Color(0xFF8B0000),
          textAlign = TextAlign.Center
        )

        Spacer(modifier = Modifier.height(4.dp))

        Text(
          text = quest.name,
          fontFamily = GameFontFamily,
          fontSize = 16.sp,
          fontWeight = FontWeight.Bold,
          color = Color(0xFF000080),
          textAlign = TextAlign.Center
        )

        Spacer(modifier = Modifier.height(10.dp))

        // Rewards parchment box
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(6.dp))
            .background(Color(0xFFE2D6B5))
            .border(1.dp, Color(0xFFB8A880), RoundedCornerShape(6.dp))
            .padding(10.dp)
        ) {
          Column {
            Text(
              text = "You are awarded:",
              fontFamily = GameFontFamily,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold,
              color = Color(0xFF3B2814)
            )

            Text(
              text = "• ${quest.reward.questPoints} Quest Point(s)",
              fontFamily = GameFontFamily,
              fontSize = 12.sp,
              color = Color(0xFF8B0000),
              fontWeight = FontWeight.Bold
            )

            if (quest.reward.coins > 0) {
              Text(
                text = "• ${formatGp(quest.reward.coins)} Coins",
                fontFamily = GameFontFamily,
                fontSize = 12.sp,
                color = Color(0xFF6B4E00),
                fontWeight = FontWeight.Medium
              )
            }

            quest.reward.xpRewards.forEach { (skill, xp) ->
              Text(
                text = "• $xp $skill XP",
                fontFamily = GameFontFamily,
                fontSize = 12.sp,
                color = Color(0xFF000080),
                fontWeight = FontWeight.Medium
              )
            }

            quest.reward.itemRewards.forEach { (itemId, qty) ->
              val itemDef = com.example.data.model.GameCatalog.getItem(itemId)
              Text(
                text = "• $qty x ${itemDef.name}",
                fontFamily = GameFontFamily,
                fontSize = 12.sp,
                color = Color(0xFF1E150B),
                fontWeight = FontWeight.Medium
              )
            }

            quest.reward.perks.forEach { perk ->
              Text(
                text = "• $perk",
                fontFamily = GameFontFamily,
                fontSize = 11.sp,
                color = Color(0xFF006400),
                fontWeight = FontWeight.Medium
              )
            }
          }
        }

        Spacer(modifier = Modifier.height(12.dp))

        Text(
          text = "Quest Points: $totalQuestPoints",
          fontFamily = GameFontFamily,
          fontSize = 14.sp,
          fontWeight = FontWeight.Bold,
          color = Color(0xFF8B0000)
        )

        Spacer(modifier = Modifier.height(10.dp))

        GameButton(
          text = "Close",
          onClick = onDismiss,
          modifier = Modifier.width(140.dp).testTag("quest_complete_close")
        )
      }
    },
    confirmButton = {},
    containerColor = Color.Transparent
  )
}
