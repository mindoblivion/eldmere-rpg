package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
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
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.SkillEntity
import com.example.data.model.XpDropEvent
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameYellow
import java.text.NumberFormat
import java.util.Locale

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.foundation.Canvas
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily

/**
 * Animated Floating Classic Classic Yellow XP Drop item that floats upward from center screen and fades away.
 */
@Composable
fun GameSingleXpDropItem(
  drop: XpDropEvent,
  onDismiss: () -> Unit
) {
  val animY = remember { Animatable(0f) }
  val animScale = remember { Animatable(0.5f) }
  val animAlpha = remember { Animatable(1f) }

  LaunchedEffect(drop.id) {
    // Initial pop bounce
    animScale.animateTo(
      targetValue = 1.2f,
      animationSpec = tween(durationMillis = 140, easing = FastOutSlowInEasing)
    )
    animScale.animateTo(
      targetValue = 1.0f,
      animationSpec = tween(durationMillis = 90, easing = LinearEasing)
    )
  }

  LaunchedEffect(drop.id) {
    // Smooth upward floating motion
    animY.animateTo(
      targetValue = -110f,
      animationSpec = tween(durationMillis = 1600, easing = LinearEasing)
    )
  }

  LaunchedEffect(drop.id) {
    // Fade out near end of float
    kotlinx.coroutines.delay(1000)
    animAlpha.animateTo(
      targetValue = 0f,
      animationSpec = tween(durationMillis = 600, easing = LinearEasing)
    )
    onDismiss()
  }

  val (iconStr, skillColor) = when (drop.skillName.lowercase()) {
    "hitpoints" -> Pair("🩸", Color(0xFFFF3333))
    "attack" -> Pair("⚔️", Color(0xFFFF9100))
    "strength" -> Pair("💪", Color(0xFFFF5252))
    "defence" -> Pair("🛡️", Color(0xFF448AFF))
    "ranged" -> Pair("🏹", Color(0xFF00E676))
    "magic" -> Pair("🪄", Color(0xFF00E5FF))
    "prayer" -> Pair("✨", Color(0xFFFFD700))
    "woodcutting" -> Pair("🪓", Color(0xFF4CAF50))
    "mining" -> Pair("⛏️", Color(0xFF90A4AE))
    "fishing" -> Pair("🎣", Color(0xFF42A5F5))
    "cooking" -> Pair("🍳", Color(0xFFFF7043))
    "smithing" -> Pair("🔨", Color(0xFFFFB74D))
    "firemaking" -> Pair("🔥", Color(0xFFFF5722))
    "crafting" -> Pair("🧵", Color(0xFFBCAAA4))
    "fletching" -> Pair("🏹", Color(0xFF26A69A))
    "agility" -> Pair("🏃", Color(0xFF26C6DA))
    "herblore" -> Pair("🌿", Color(0xFF66BB6A))
    "thieving" -> Pair("🪙", Color(0xFFAB47BC))
    "slayer" -> Pair("💀", Color(0xFFBA68C8))
    "farming" -> Pair("🌾", Color(0xFF81C784))
    "runecraft" -> Pair("🔮", Color(0xFFCE93D8))
    "hunter" -> Pair("⛺", Color(0xFFFFB300))
    "construction" -> Pair("🏗️", Color(0xFF8D6E63))
    else -> Pair("⭐", Color(0xFFFFEB3B))
  }

  val formattedXp = NumberFormat.getNumberInstance(Locale.US).format(drop.xpAmount)
  val isBigDrop = drop.xpAmount >= 400

  Box(
    modifier = Modifier
      .offset { IntOffset(0, animY.value.toInt()) }
      .scale(animScale.value)
      .alpha(animAlpha.value)
      .padding(vertical = 2.dp)
  ) {
    // Subtle backdrop glow for big XP drops
    if (isBigDrop) {
      Box(
        modifier = Modifier
          .align(Alignment.Center)
          .size(width = 120.dp, height = 28.dp)
          .clip(RoundedCornerShape(14.dp))
          .background(Color(0x33FFEB3B))
      )
    }

    Row(
      modifier = Modifier
        .clip(RoundedCornerShape(14.dp))
        .background(Color(0xB3100C08))
        .border(1.2.dp, skillColor.copy(alpha = 0.85f), RoundedCornerShape(14.dp))
        .padding(horizontal = 8.dp, vertical = 3.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(5.dp)
    ) {
      // Skill Icon circular badge
      Box(
        modifier = Modifier
          .size(18.dp)
          .clip(CircleShape)
          .background(skillColor.copy(alpha = 0.3f))
          .border(0.8.dp, skillColor, CircleShape),
        contentAlignment = Alignment.Center
      ) {
        Text(
          text = iconStr,
          fontSize = 10.sp
        )
      }

      // Classic Classic Yellow XP Number with multi-directional black outline/shadow
      Box {
        // Black outline layers (8 directions for crisp retro bitmap look)
        val outlineOffsets = listOf(
          IntOffset(-1, -1), IntOffset(1, -1),
          IntOffset(-1, 1), IntOffset(1, 1),
          IntOffset(0, -1), IntOffset(0, 1),
          IntOffset(-1, 0), IntOffset(1, 0),
          IntOffset(0, 2)
        )
        for (offset in outlineOffsets) {
          Text(
            text = "+$formattedXp",
            color = Color.Black,
            fontFamily = GameFontFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 14.sp,
            modifier = Modifier.offset { offset }
          )
        }

        // Crisp Classic Classic Bright Yellow text foreground
        Text(
          text = "+$formattedXp",
          color = Color(0xFFFFFF00),
          fontFamily = GameFontFamily,
          fontWeight = FontWeight.Bold,
          fontSize = 14.sp
        )
      }

      if (isBigDrop) {
        Text(text = "✨", fontSize = 10.sp)
      }
    }
  }
}

/**
 * Floating Center Screen XP Drops Overlay for authentic Classic skill actions.
 */
@Composable
fun GameXpDropsFloatingOverlay(
  xpDrops: List<XpDropEvent>,
  onClearDrop: (Long) -> Unit,
  modifier: Modifier = Modifier
) {
  Box(
    modifier = modifier.testTag("game_xp_drops_overlay"),
    contentAlignment = Alignment.Center
  ) {
    Column(
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      xpDrops.takeLast(5).forEach { drop ->
        key(drop.id) {
          GameSingleXpDropItem(
            drop = drop,
            onDismiss = { onClearDrop(drop.id) }
          )
        }
      }
    }
  }
}

/**
 * Top-Right XP Orb Button to toggle XP Tracker window.
 */
@Composable
fun GameXpOrbButton(
  sessionTotalXp: Long,
  isOpen: Boolean,
  onClick: () -> Unit,
  modifier: Modifier = Modifier
) {
  val formattedXp = if (sessionTotalXp >= 1_000_000) {
    String.format(Locale.US, "%.1fM", sessionTotalXp / 1_000_000f)
  } else if (sessionTotalXp >= 1_000) {
    String.format(Locale.US, "%.1fk", sessionTotalXp / 1_000f)
  } else {
    "$sessionTotalXp"
  }

  Row(
    modifier = modifier
      .clip(RoundedCornerShape(16.dp))
      .background(Color(0xCC14100C))
      .border(1.2.dp, if (isOpen) GameYellow else GameBorderGold, RoundedCornerShape(16.dp))
      .clickable { onClick() }
      .padding(horizontal = 6.dp, vertical = 3.dp)
      .testTag("game_xp_orb_button"),
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(4.dp)
  ) {
    Box(
      modifier = Modifier
        .size(20.dp)
        .clip(CircleShape)
        .background(if (isOpen) GameYellow else Color(0xFF3E2723))
        .border(1.dp, GameBorderGold, CircleShape),
      contentAlignment = Alignment.Center
    ) {
      Text(
        text = "XP",
        color = if (isOpen) Color.Black else GameYellow,
        fontFamily = GameFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 9.sp
      )
    }

    Text(
      text = "$formattedXp XP",
      color = GameYellow,
      fontFamily = GameFontFamily,
      fontWeight = FontWeight.Bold,
      fontSize = 10.sp,
      style = DefaultGameTextStyle
    )
  }
}

/**
 * Interactive Classic XP Tracker Panel Overlay.
 */
@Composable
fun GameXpTrackerOverlayPanel(
  sessionTotalXp: Long,
  sessionStartTimeMillis: Long,
  lastTrainedSkillName: String,
  skills: List<SkillEntity>,
  onClose: () -> Unit,
  modifier: Modifier = Modifier
) {
  val activeSkill = skills.find { it.skillName.equals(lastTrainedSkillName, ignoreCase = true) }
    ?: SkillEntity(lastTrainedSkillName, 99, 13_034_431L)

  val sessionDurationHours = ((System.currentTimeMillis() - sessionStartTimeMillis) / 1000f / 3600f).coerceAtLeast(0.001f)
  val xpHourRate = (sessionTotalXp / sessionDurationHours).toLong()

  val currentXpFormatted = NumberFormat.getNumberInstance(Locale.US).format(activeSkill.currentXp)
  val sessionXpFormatted = NumberFormat.getNumberInstance(Locale.US).format(sessionTotalXp)
  val xpHourFormatted = NumberFormat.getNumberInstance(Locale.US).format(xpHourRate)

  Box(
    modifier = modifier
      .width(230.dp)
      .clip(RoundedCornerShape(8.dp))
      .background(Color(0xEA16120E))
      .border(1.5.dp, GameBorderGold, RoundedCornerShape(8.dp))
      .border(0.8.dp, GameBorderStone, RoundedCornerShape(7.dp))
      .padding(8.dp)
      .testTag("game_xp_tracker_panel")
  ) {
    Column(
      verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
      // Header Bar
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          Text(text = "⭐", fontSize = 12.sp)
          Text(
            text = "XP Tracker",
            color = GameYellow,
            fontFamily = GameFontFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 12.sp,
            style = DefaultGameTextStyle
          )
        }

        Box(
          modifier = Modifier
            .size(16.dp)
            .clip(CircleShape)
            .background(Color(0xFF3E2723))
            .clickable { onClose() },
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = "✕",
            color = Color.White,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold
          )
        }
      }

      // Stats Summary Box
      Box(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(4.dp))
          .background(Color(0x66000000))
          .padding(6.dp)
      ) {
        Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Text("Session Total:", color = Color(0xFFFFD700), fontSize = 10.sp, fontFamily = GameFontFamily)
            Text("$sessionXpFormatted XP", color = Color.White, fontSize = 10.sp, fontFamily = GameFontFamily, fontWeight = FontWeight.Bold)
          }
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Text("XP / Hour Rate:", color = Color(0xFF00E5FF), fontSize = 10.sp, fontFamily = GameFontFamily)
            Text("$xpHourFormatted/hr", color = Color(0xFF00E5FF), fontSize = 10.sp, fontFamily = GameFontFamily, fontWeight = FontWeight.Bold)
          }
        }
      }

      // Last Trained Skill Progress Box
      Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Text(
            text = "${activeSkill.skillName} (Lvl ${activeSkill.level})",
            color = GameYellow,
            fontFamily = GameFontFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 10.sp
          )
          Text(
            text = "$currentXpFormatted XP",
            color = Color.White,
            fontFamily = GameFontFamily,
            fontSize = 9.sp
          )
        }

        // Skill Progress Bar (99 / 200M XP)
        val progressFraction = if (activeSkill.level >= 99) 1.0f else ((activeSkill.currentXp % 13_034_431L) / 13_034_431f).coerceIn(0.05f, 1f)
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .height(10.dp)
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF201610))
            .border(0.8.dp, GameBorderStone, RoundedCornerShape(3.dp))
        ) {
          Box(
            modifier = Modifier
              .fillMaxWidth(progressFraction)
              .height(10.dp)
              .background(Color(0xFF00C853))
          )
        }
      }

      // Interactive Goal Target Tags
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(4.dp)
      ) {
        Box(
          modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF2C1E14))
            .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
            .padding(vertical = 3.dp),
          contentAlignment = Alignment.Center
        ) {
          Text("Goal: Lvl 99", color = GameYellow, fontSize = 9.sp, fontFamily = GameFontFamily)
        }

        Box(
          modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF2C1E14))
            .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
            .padding(vertical = 3.dp),
          contentAlignment = Alignment.Center
        ) {
          Text("Goal: 200M XP", color = Color(0xFF00E5FF), fontSize = 9.sp, fontFamily = GameFontFamily)
        }
      }
    }
  }
}
