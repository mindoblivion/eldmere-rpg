package com.example.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Badge
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.Hitsplat
import com.example.data.model.ItemDefinition
import com.example.data.model.ItemTier
import com.example.ui.theme.HitsplatBlue
import com.example.ui.theme.HitsplatGold
import com.example.ui.theme.HitsplatHeal
import com.example.ui.theme.HitsplatRed
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsBroadcastRare
import com.example.ui.theme.OsrsFontFamily
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsItemSlotBg
import com.example.ui.theme.OsrsItemSlotBorder
import com.example.ui.theme.OsrsLightStone
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow
import java.text.NumberFormat
import java.util.Locale

@Composable
fun OsrsBevelBox(
  modifier: Modifier = Modifier,
  borderColor: Color = OsrsBorderGold,
  backgroundColor: Color = OsrsMediumStone,
  content: @Composable () -> Unit
) {
  Box(
    modifier = modifier
      .background(backgroundColor, RoundedCornerShape(4.dp))
      .border(1.5.dp, borderColor, RoundedCornerShape(4.dp))
      .padding(1.dp)
      .border(1.dp, OsrsBorderStone, RoundedCornerShape(3.dp))
      .padding(6.dp)
  ) {
    content()
  }
}

@Composable
fun OsrsButton(
  text: String,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  enabled: Boolean = true,
  isPrimary: Boolean = false,
  leadingIcon: (@Composable () -> Unit)? = null
) {
  val bgColor = if (isPrimary) {
    Brush.verticalGradient(listOf(Color(0xFF5C4725), Color(0xFF382A15)))
  } else {
    Brush.verticalGradient(listOf(Color(0xFF4A443A), Color(0xFF2A2620)))
  }

  val border = if (isPrimary) OsrsBorderGold else OsrsBorderStone

  Box(
    modifier = modifier
      .clip(RoundedCornerShape(4.dp))
      .background(if (enabled) bgColor else Brush.verticalGradient(listOf(Color(0xFF252320), Color(0xFF1B1917))))
      .border(1.5.dp, if (enabled) border else Color.DarkGray, RoundedCornerShape(4.dp))
      .clickable(enabled = enabled, onClick = onClick)
      .padding(horizontal = 12.dp, vertical = 8.dp),
    contentAlignment = Alignment.Center
  ) {
    Row(
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.Center
    ) {
      if (leadingIcon != null) {
        leadingIcon()
        Spacer(modifier = Modifier.width(6.dp))
      }
      Text(
        text = text,
        color = if (enabled) (if (isPrimary) OsrsYellow else OsrsTextParchment) else Color.Gray,
        fontSize = 13.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily
      )
    }
  }
}

@Composable
fun OsrsItemSlot(
  item: ItemDefinition?,
  amount: Long = 1L,
  isSelected: Boolean = false,
  onClick: () -> Unit = {},
  modifier: Modifier = Modifier
) {
  val tierBorder = when (item?.tier) {
    ItemTier.MYTHIC -> Color(0xFFE040FB)
    ItemTier.LEGENDARY -> OsrsGold
    ItemTier.RARE -> OsrsCyan
    ItemTier.UNCOMMON -> OsrsGreen
    else -> if (isSelected) OsrsYellow else OsrsItemSlotBorder
  }

  Box(
    modifier = modifier
      .size(48.dp)
      .background(OsrsItemSlotBg, RoundedCornerShape(4.dp))
      .border(1.5.dp, tierBorder, RoundedCornerShape(4.dp))
      .clickable(onClick = onClick)
      .testTag("item_slot_${item?.id ?: "empty"}"),
    contentAlignment = Alignment.Center
  ) {
    if (item != null) {
      Text(
        text = item.iconEmoji,
        fontSize = 24.sp,
        textAlign = TextAlign.Center
      )

      if (amount > 1) {
        val qtyText = formatGpAbbreviated(amount)
        val qtyColor = when {
          amount >= 10_000_000L -> OsrsGreen
          amount >= 100_000L -> Color.White
          else -> OsrsYellow
        }
        Text(
          text = qtyText,
          color = qtyColor,
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = OsrsFontFamily,
          modifier = Modifier
            .align(Alignment.TopStart)
            .padding(1.dp)
        )
      }

      if (item.tier == ItemTier.MYTHIC || item.tier == ItemTier.LEGENDARY) {
        Box(
          modifier = Modifier
            .size(6.dp)
            .align(Alignment.TopEnd)
            .background(tierBorder, CircleShape)
        )
      }
    }
  }
}

@Composable
fun MiniPriceChart(
  prices: List<Long>,
  isPositive: Boolean,
  modifier: Modifier = Modifier
) {
  if (prices.size < 2) return

  val lineColor = if (isPositive) OsrsGreen else OsrsRed
  val fillColor = if (isPositive) Color(0x3300E676) else Color(0x33FF1744)

  Canvas(modifier = modifier) {
    val min = prices.minOrNull() ?: 0L
    val max = prices.maxOrNull() ?: 1L
    val range = (max - min).coerceAtLeast(1L).toFloat()

    val width = size.width
    val height = size.height
    val step = width / (prices.size - 1).coerceAtLeast(1)

    val path = Path()
    val fillPath = Path()

    prices.forEachIndexed { index, price ->
      val x = index * step
      val y = height - ((price - min).toFloat() / range * (height * 0.8f) + height * 0.1f)
      if (index == 0) {
        path.moveTo(x, y)
        fillPath.moveTo(x, height)
        fillPath.lineTo(x, y)
      } else {
        path.lineTo(x, y)
        fillPath.lineTo(x, y)
      }
      if (index == prices.lastIndex) {
        fillPath.lineTo(x, height)
        fillPath.close()
      }
    }

    drawPath(fillPath, fillColor)
    drawPath(path, lineColor, style = Stroke(width = 2.dp.toPx()))
  }
}

@Composable
fun AnimatedHitsplat(
  hitsplat: Hitsplat,
  onDismiss: () -> Unit
) {
  val offsetY = remember { Animatable(0f) }
  val alpha = remember { Animatable(1f) }

  LaunchedEffect(hitsplat.id) {
    offsetY.animateTo(
      targetValue = -35f,
      animationSpec = tween(700, easing = LinearEasing)
    )
    alpha.animateTo(
      targetValue = 0f,
      animationSpec = tween(300)
    )
    onDismiss()
  }

  val (bgColor, textColor, label) = when {
    hitsplat.isHeal -> Triple(HitsplatHeal, Color.White, "+${hitsplat.damage}")
    hitsplat.damage == 0 -> Triple(HitsplatBlue, Color.White, "0")
    hitsplat.isMaxHit -> Triple(HitsplatGold, Color.Black, "${hitsplat.damage}!")
    hitsplat.isSpecial -> Triple(OsrsOrange, Color.Black, "⚡${hitsplat.damage}")
    else -> Triple(HitsplatRed, Color.White, "${hitsplat.damage}")
  }

  Box(
    modifier = Modifier
      .offset { IntOffset(0, offsetY.value.dp.roundToPx()) }
      .shadow(4.dp, RoundedCornerShape(4.dp))
      .background(bgColor, RoundedCornerShape(4.dp))
      .border(1.dp, Color.Black, RoundedCornerShape(4.dp))
      .padding(horizontal = 6.dp, vertical = 2.dp),
    contentAlignment = Alignment.Center
  ) {
    Text(
      text = label,
      color = textColor,
      fontSize = if (hitsplat.isMaxHit || hitsplat.isSpecial) 16.sp else 13.sp,
      fontWeight = FontWeight.Black,
      fontFamily = OsrsFontFamily
    )
  }
}

fun formatGp(amount: Long): String {
  return NumberFormat.getNumberInstance(Locale.US).format(amount) + " gp"
}

fun formatGpAbbreviated(amount: Long): String {
  return when {
    amount >= 1_000_000_000L -> String.format(Locale.US, "%.1fB", amount / 1_000_000_000.0)
    amount >= 1_000_000L -> String.format(Locale.US, "%.1fM", amount / 1_000_000.0)
    amount >= 1_000L -> String.format(Locale.US, "%dK", amount / 1_000L)
    else -> amount.toString()
  }
}
