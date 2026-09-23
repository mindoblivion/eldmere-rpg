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
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R

// Authentic OSRS Pixel / Bitmap Font Family
val OsrsFontFamily = FontFamily(
  Font(R.font.osrs_pixel, FontWeight.Thin),
  Font(R.font.osrs_pixel, FontWeight.ExtraLight),
  Font(R.font.osrs_pixel, FontWeight.Light),
  Font(R.font.osrs_pixel, FontWeight.Normal),
  Font(R.font.osrs_pixel, FontWeight.Medium),
  Font(R.font.osrs_pixel_bold, FontWeight.SemiBold),
  Font(R.font.osrs_pixel_bold, FontWeight.Bold),
  Font(R.font.osrs_pixel_bold, FontWeight.ExtraBold),
  Font(R.font.osrs_pixel_bold, FontWeight.Black)
)

val OsrsSmallFontFamily = FontFamily(
  Font(R.font.osrs_pixel_small, FontWeight.Thin),
  Font(R.font.osrs_pixel_small, FontWeight.ExtraLight),
  Font(R.font.osrs_pixel_small, FontWeight.Light),
  Font(R.font.osrs_pixel_small, FontWeight.Normal),
  Font(R.font.osrs_pixel_small, FontWeight.Medium),
  Font(R.font.osrs_pixel_small, FontWeight.SemiBold),
  Font(R.font.osrs_pixel_small, FontWeight.Bold),
  Font(R.font.osrs_pixel_small, FontWeight.ExtraBold),
  Font(R.font.osrs_pixel_small, FontWeight.Black)
)

// Authentic OSRS Font Drop Shadow (Crisp 1.5px Black Outline Shadow)
val OsrsDropShadow = Shadow(
  color = Color(0xFF000000),
  offset = Offset(1.5f, 1.5f),
  blurRadius = 0f
)

val DefaultOsrsTextStyle = TextStyle(
  fontFamily = OsrsFontFamily,
  shadow = OsrsDropShadow
)

// Authentic OSRS Typography Styles
object OsrsTextStyle {
  val YellowTitle = TextStyle(
    color = OsrsYellow,
    fontFamily = OsrsFontFamily,
    fontWeight = FontWeight.Bold,
    fontSize = 14.sp,
    shadow = OsrsDropShadow
  )

  val WhiteBody = TextStyle(
    color = Color.White,
    fontFamily = OsrsFontFamily,
    fontWeight = FontWeight.Normal,
    fontSize = 12.sp,
    shadow = OsrsDropShadow
  )

  val CyanGame = TextStyle(
    color = OsrsCyan,
    fontFamily = OsrsFontFamily,
    fontWeight = FontWeight.Bold,
    fontSize = 12.sp,
    shadow = OsrsDropShadow
  )

  val OrangeAction = TextStyle(
    color = OsrsOrange,
    fontFamily = OsrsFontFamily,
    fontWeight = FontWeight.Bold,
    fontSize = 12.sp,
    shadow = OsrsDropShadow
  )

  val GoldHeader = TextStyle(
    color = OsrsGold,
    fontFamily = OsrsFontFamily,
    fontWeight = FontWeight.Bold,
    fontSize = 15.sp,
    shadow = OsrsDropShadow
  )

  val GreenChat = TextStyle(
    color = OsrsGreen,
    fontFamily = OsrsFontFamily,
    fontWeight = FontWeight.Normal,
    fontSize = 11.sp,
    shadow = OsrsDropShadow
  )

  val RedDanger = TextStyle(
    color = OsrsRed,
    fontFamily = OsrsFontFamily,
    fontWeight = FontWeight.Bold,
    fontSize = 12.sp,
    shadow = OsrsDropShadow
  )

  val ParchmentSub = TextStyle(
    color = OsrsTextParchment,
    fontFamily = OsrsFontFamily,
    fontWeight = FontWeight.Normal,
    fontSize = 10.sp,
    shadow = OsrsDropShadow
  )
}

/**
 * Authentic OSRS Relative Combat Level Threat Color
 * Colors target combat level text based on relative difference to player:
 * - Deep Red (0xFFFF3333) if target is +10 or higher level (extreme danger)
 * - Red-Orange (0xFFFF6600) if target is +4 to +9 levels higher
 * - Orange (0xFFFFAA00) if target is +1 to +3 levels higher
 * - Yellow (0xFFFFEE33) if target is exact same level (0 diff)
 * - Yellow-Green (0xFFB4FF33) if target is -1 to -3 levels lower
 * - Light Green (0xFF66FF44) if target is -4 to -9 levels lower
 * - Deep Green (0xFF00FF44) if target is -10 or more levels lower
 */
fun getRelativeCombatLevelColor(targetLevel: Int, playerLevel: Int = 126): Color {
  val diff = targetLevel - playerLevel
  return when {
    diff >= 10 -> Color(0xFFFF3333)    // Deep Red
    diff in 4..9 -> Color(0xFFFF6600)  // Red-Orange
    diff in 1..3 -> Color(0xFFFFAA00)  // Orange
    diff == 0 -> Color(0xFFFFEE33)     // Yellow
    diff in -3..-1 -> Color(0xFFB4FF33)// Yellow-Green
    diff in -9..-4 -> Color(0xFF66FF44)// Light Green
    else -> Color(0xFF00FF44)          // Deep Green
  }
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
