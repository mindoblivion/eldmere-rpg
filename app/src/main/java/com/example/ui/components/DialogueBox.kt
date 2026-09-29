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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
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
import com.example.data.model.DialogueNode
import com.example.data.model.DialogueOption
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameMediumStone

@Composable
fun DialogueBox(
  node: DialogueNode,
  onOptionSelected: (DialogueOption) -> Unit,
  onContinue: () -> Unit,
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  Box(
    modifier = modifier
      .fillMaxWidth()
      .clip(RoundedCornerShape(8.dp))
      .background(
        Brush.verticalGradient(
          listOf(
            Color(0xFFEDE4C8), // classic Classic parchment top
            Color(0xFFD8CCA8)  // parchment bottom
          )
        )
      )
      .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
      .padding(10.dp)
      .testTag("dialogue_box")
  ) {
    if (node.options != null && node.options.isNotEmpty()) {
      // Options Selection View
      Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = Alignment.CenterHorizontally
      ) {
        Text(
          text = "Select an Option",
          fontFamily = GameFontFamily,
          fontSize = 15.sp,
          fontWeight = FontWeight.Bold,
          color = Color(0xFF6B1D00),
          modifier = Modifier.padding(bottom = 6.dp)
        )

        node.options.forEachIndexed { index, option ->
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .padding(vertical = 3.dp)
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFFE2D6B5))
              .border(1.dp, Color(0xFF9E8B62), RoundedCornerShape(4.dp))
              .clickable { onOptionSelected(option) }
              .padding(horizontal = 12.dp, vertical = 7.dp)
              .testTag("dialogue_option_${index + 1}")
          ) {
            Row(
              verticalAlignment = Alignment.CenterVertically
            ) {
              Text(
                text = "${index + 1}.",
                fontFamily = GameFontFamily,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF000080),
                modifier = Modifier.width(22.dp)
              )
              Text(
                text = option.text,
                fontFamily = GameFontFamily,
                fontSize = 14.sp,
                fontWeight = FontWeight.Medium,
                color = Color(0xFF000080)
              )
            }
          }
        }
      }
    } else {
      // NPC / Speaker Narrative View
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .clickable { onContinue() },
        verticalAlignment = Alignment.CenterVertically
      ) {
        // Speaker Avatar / Head
        Box(
          modifier = Modifier
            .size(54.dp)
            .clip(CircleShape)
            .background(Color(0xFF2C2416))
            .border(2.dp, GameBorderGold, CircleShape),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = node.speakerEmoji,
            fontSize = 28.sp
          )
        }

        Spacer(modifier = Modifier.width(12.dp))

        Column(
          modifier = Modifier.weight(1f)
        ) {
          Text(
            text = node.speaker,
            fontFamily = GameFontFamily,
            fontSize = 15.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFF000080),
            modifier = Modifier.padding(bottom = 2.dp)
          )

          Text(
            text = node.text,
            fontFamily = GameFontFamily,
            fontSize = 13.sp,
            color = Color(0xFF1E150B),
            lineHeight = 17.sp
          )

          Spacer(modifier = Modifier.height(4.dp))

          Text(
            text = "Click here to continue",
            fontFamily = GameFontFamily,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFF7A1500),
            textAlign = TextAlign.End,
            modifier = Modifier.fillMaxWidth()
          )
        }
      }
    }
  }
}
