package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDropShadow
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

import com.example.ui.theme.MyApplicationTheme

data class ChooseOptionAction(
  val actionName: String,
  val targetName: String = "",
  val targetColor: Color = GameOrange,
  val onSelect: () -> Unit
)

@Composable
fun GameChooseOptionDialog(
  title: String = "Choose Option",
  actions: List<ChooseOptionAction>,
  onDismiss: () -> Unit
) {
  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    MyApplicationTheme {
      Box(
        modifier = Modifier
          .padding(24.dp)
          .widthIn(min = 220.dp, max = 340.dp)
          .shadow(8.dp, RoundedCornerShape(2.dp))
          .background(Color(0xFF0C1626))
          .border(1.dp, Color(0xFF2C3E5B), RoundedCornerShape(2.dp))
          .clickable(enabled = false) {}
      ) {
      Column(modifier = Modifier.fillMaxWidth()) {
        // 1. Classic Classic Dark Navy Title Bar
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .background(
              Brush.verticalGradient(
                listOf(Color(0xFF1B2B44), Color(0xFF0F1A2A))
              )
            )
            .border(1.dp, Color(0xFF334A6E))
            .padding(horizontal = 8.dp, vertical = 4.dp)
        ) {
          Text(
            text = title,
            color = Color(0xFF86A7D9),
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }

        // 2. Action Items
        actions.forEachIndexed { index, action ->
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .clickable {
                action.onSelect()
                onDismiss()
              }
              .padding(horizontal = 10.dp, vertical = 6.dp)
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(
                text = action.actionName,
                color = Color.White,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
              if (action.targetName.isNotEmpty()) {
                Spacer(modifier = Modifier.width(5.dp))
                val openParenIdx = action.targetName.indexOf(" (")
                if (openParenIdx != -1) {
                  val entityNamePart = action.targetName.substring(0, openParenIdx)
                  val levelPart = action.targetName.substring(openParenIdx)
                  Text(
                    text = entityNamePart,
                    color = GameYellow,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                  Text(
                    text = levelPart,
                    color = action.targetColor,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                } else {
                  Text(
                    text = action.targetName,
                    color = action.targetColor,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
              }
            }
          }
        }

        // 3. Cancel Option
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clickable { onDismiss() }
            .padding(horizontal = 10.dp, vertical = 6.dp)
        ) {
          Text(
            text = "Cancel",
            color = Color.White,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }
    }
  }
}
}
