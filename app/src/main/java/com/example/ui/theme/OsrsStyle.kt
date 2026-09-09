package com.example.ui.theme

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Authentic OSRS Font Drop Shadow (Crisp 1.5px Black Outline Shadow)
val OsrsDropShadow = Shadow(
  color = Color(0xFF000000),
  offset = Offset(1.5f, 1.5f),
  blurRadius = 0f
)

// Authentic OSRS Typography Styles
object OsrsTextStyle {
  val YellowTitle = TextStyle(
    color = OsrsYellow,
    fontFamily = FontFamily.Serif,
    fontWeight = FontWeight.Bold,
    fontSize = 15.sp,
    shadow = OsrsDropShadow
  )

  val WhiteBody = TextStyle(
    color = Color.White,
    fontFamily = FontFamily.Serif,
    fontWeight = FontWeight.Normal,
    fontSize = 13.sp,
    shadow = OsrsDropShadow
  )

  val CyanGame = TextStyle(
    color = OsrsCyan,
    fontFamily = FontFamily.Serif,
    fontWeight = FontWeight.Bold,
    fontSize = 12.sp,
    shadow = OsrsDropShadow
  )

  val OrangeAction = TextStyle(
    color = OsrsOrange,
    fontFamily = FontFamily.Serif,
    fontWeight = FontWeight.Bold,
    fontSize = 13.sp,
    shadow = OsrsDropShadow
  )

  val GoldHeader = TextStyle(
    color = OsrsGold,
    fontFamily = FontFamily.Serif,
    fontWeight = FontWeight.Black,
    fontSize = 16.sp,
    shadow = OsrsDropShadow
  )

  val GreenChat = TextStyle(
    color = OsrsGreen,
    fontFamily = FontFamily.Serif,
    fontWeight = FontWeight.Normal,
    fontSize = 12.sp,
    shadow = OsrsDropShadow
  )

  val RedDanger = TextStyle(
    color = OsrsRed,
    fontFamily = FontFamily.Serif,
    fontWeight = FontWeight.Bold,
    fontSize = 13.sp,
    shadow = OsrsDropShadow
  )

  val ParchmentSub = TextStyle(
    color = OsrsTextParchment,
    fontFamily = FontFamily.Serif,
    fontWeight = FontWeight.Normal,
    fontSize = 11.sp,
    shadow = OsrsDropShadow
  )
}

// Authentic OSRS Beveled Stone Background Modifier
fun Modifier.osrsStonePanel(
  borderGold: Boolean = false,
  backgroundColor: Color = Color(0xFF26211B)
): Modifier = this
  .clip(RoundedCornerShape(3.dp))
  .background(backgroundColor)
  .border(1.5.dp, if (borderGold) Color(0xFF9E7822) else Color(0xFF524536), RoundedCornerShape(3.dp))
  .drawBehind {
    // 3D Bevel highlight on top and left, shadow on bottom and right
    val strokeW = 1.5.dp.toPx()
    // Light top highlight
    drawLine(
      color = Color(0xFF5F5140),
      start = Offset(0f, 0f),
      end = Offset(size.width, 0f),
      strokeWidth = strokeW
    )
    // Light left highlight
    drawLine(
      color = Color(0xFF5F5140),
      start = Offset(0f, 0f),
      end = Offset(0f, size.height),
      strokeWidth = strokeW
    )
    // Dark bottom shadow
    drawLine(
      color = Color(0xFF14110E),
      start = Offset(0f, size.height),
      end = Offset(size.width, size.height),
      strokeWidth = strokeW
    )
    // Dark right shadow
    drawLine(
      color = Color(0xFF14110E),
      start = Offset(size.width, 0f),
      end = Offset(size.width, size.height),
      strokeWidth = strokeW
    )
  }
  .padding(3.dp)

// Inset Item Slot Modifier (Sunken Recessed Stone Slot)
fun Modifier.osrsInsetSlot(
  isSelected: Boolean = false,
  borderColor: Color = Color(0xFF382F26)
): Modifier = this
  .clip(RoundedCornerShape(2.dp))
  .background(Color(0xFF1E1A15))
  .border(1.dp, if (isSelected) Color(0xFFFFD700) else borderColor, RoundedCornerShape(2.dp))
  .drawBehind {
    val strokeW = 1.dp.toPx()
    // Inner shadow on top and left (sunken appearance)
    drawLine(
      color = Color(0xFF0F0C0A),
      start = Offset(0f, 0f),
      end = Offset(size.width, 0f),
      strokeWidth = strokeW
    )
    drawLine(
      color = Color(0xFF0F0C0A),
      start = Offset(0f, 0f),
      end = Offset(0f, size.height),
      strokeWidth = strokeW
    )
    // Subtle bottom-right inner reflection
    drawLine(
      color = Color(0xFF3A3228),
      start = Offset(0f, size.height),
      end = Offset(size.width, size.height),
      strokeWidth = strokeW
    )
    drawLine(
      color = Color(0xFF3A3228),
      start = Offset(size.width, 0f),
      end = Offset(size.width, size.height),
      strokeWidth = strokeW
    )
  }
