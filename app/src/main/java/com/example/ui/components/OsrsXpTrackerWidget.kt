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
import com.example.data.model.OsrsXpDropEvent
import com.example.ui.theme.DefaultOsrsTextStyle
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsFontFamily
import com.example.ui.theme.OsrsYellow
import java.text.NumberFormat
import java.util.Locale

/**
 * Animated Floating OSRS XP Drop item that floats upward and fades away.
 */
@Composable
fun OsrsSingleXpDropItem(
  drop: OsrsXpDropEvent,
  onDismiss: () -> Unit
) {
  val animY = remember { Animatable(0f) }
  val animAlpha = remember { Animatable(1f) }

  LaunchedEffect(drop.id) {
    animY.animateTo(
      targetValue = -50f,
      animationSpec = tween(durationMillis = 1300)
    )
    animAlpha.animateTo(
      targetValue = 0f,
      animationSpec = tween(durationMillis = 300)
    )
    onDismiss()
  }

  val (iconStr, badgeColor) = when (drop.skillName.lowercase()) {
    "hitpoints" -> Pair("🩸", Color(0xFFFF3333))
    "attack" -> Pair("⚔️", Color(0xFFFF9100))
    "strength" -> Pair("💪", Color(0xFFFF5252))
    "defence" -> Pair("🛡️", Color(0xFF448AFF))
    "ranged" -> Pair("🏹", Color(0xFF00E676))
    "magic" -> Pair("🪄", Color(0xFF00E5FF))
    "prayer" -> Pair("✨", Color(0xFFFFD700))
    "woodcutting" -> Pair("🪓", Color(0xFF66BB6A))
    "mining" -> Pair("⛏️", Color(0xFFB0BEC5))
    "slayer" -> Pair("💀", Color(0xFFE040FB))
    else -> Pair("⭐", OsrsYellow)
  }

  val formattedXp = NumberFormat.getNumberInstance(Locale.US).format(drop.xpAmount)

  Box(
    modifier = Modifier
      .offset { IntOffset(0, animY.value.toInt()) }
      .alpha(animAlpha.value)
      .clip(RoundedCornerShape(12.dp))
      .background(Color(0xCC14100C))
      .border(1.dp, badgeColor, RoundedCornerShape(12.dp))
      .padding(horizontal = 8.dp, vertical = 3.dp)
  ) {
    Row(
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      Text(
        text = iconStr,
        fontSize = 11.sp
      )
      Text(
        text = "${drop.skillName} +$formattedXp XP",
        color = badgeColor,
        fontFamily = OsrsFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 12.sp,
        style = DefaultOsrsTextStyle
      )
    }
  }
}

/**
 * Floating Top-Center XP Drops Overlay for game view.
 */
@Composable
fun OsrsXpDropsFloatingOverlay(
  xpDrops: List<OsrsXpDropEvent>,
  onClearDrop: (Long) -> Unit,
  modifier: Modifier = Modifier
) {
  Column(
    modifier = modifier.testTag("osrs_xp_drops_overlay"),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(3.dp)
  ) {
    xpDrops.takeLast(4).forEach { drop ->
      OsrsSingleXpDropItem(
        drop = drop,
        onDismiss = { onClearDrop(drop.id) }
      )
    }
  }
}

/**
 * Top-Right XP Orb Button to toggle XP Tracker window.
 */
@Composable
fun OsrsXpOrbButton(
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
      .border(1.2.dp, if (isOpen) OsrsYellow else OsrsBorderGold, RoundedCornerShape(16.dp))
      .clickable { onClick() }
      .padding(horizontal = 6.dp, vertical = 3.dp)
      .testTag("osrs_xp_orb_button"),
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(4.dp)
  ) {
    Box(
      modifier = Modifier
        .size(20.dp)
        .clip(CircleShape)
        .background(if (isOpen) OsrsYellow else Color(0xFF3E2723))
        .border(1.dp, OsrsBorderGold, CircleShape),
      contentAlignment = Alignment.Center
    ) {
      Text(
        text = "XP",
        color = if (isOpen) Color.Black else OsrsYellow,
        fontFamily = OsrsFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 9.sp
      )
    }

    Text(
      text = "$formattedXp XP",
      color = OsrsYellow,
      fontFamily = OsrsFontFamily,
      fontWeight = FontWeight.Bold,
      fontSize = 10.sp,
      style = DefaultOsrsTextStyle
    )
  }
}

/**
 * Interactive OSRS XP Tracker Panel Overlay.
 */
@Composable
fun OsrsXpTrackerOverlayPanel(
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
      .border(1.5.dp, OsrsBorderGold, RoundedCornerShape(8.dp))
      .border(0.8.dp, OsrsBorderStone, RoundedCornerShape(7.dp))
      .padding(8.dp)
      .testTag("osrs_xp_tracker_panel")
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
            color = OsrsYellow,
            fontFamily = OsrsFontFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 12.sp,
            style = DefaultOsrsTextStyle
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
            Text("Session Total:", color = Color(0xFFFFD700), fontSize = 10.sp, fontFamily = OsrsFontFamily)
            Text("$sessionXpFormatted XP", color = Color.White, fontSize = 10.sp, fontFamily = OsrsFontFamily, fontWeight = FontWeight.Bold)
          }
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Text("XP / Hour Rate:", color = Color(0xFF00E5FF), fontSize = 10.sp, fontFamily = OsrsFontFamily)
            Text("$xpHourFormatted/hr", color = Color(0xFF00E5FF), fontSize = 10.sp, fontFamily = OsrsFontFamily, fontWeight = FontWeight.Bold)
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
            color = OsrsYellow,
            fontFamily = OsrsFontFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 10.sp
          )
          Text(
            text = "$currentXpFormatted XP",
            color = Color.White,
            fontFamily = OsrsFontFamily,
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
            .border(0.8.dp, OsrsBorderStone, RoundedCornerShape(3.dp))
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
            .border(1.dp, OsrsBorderGold, RoundedCornerShape(4.dp))
            .padding(vertical = 3.dp),
          contentAlignment = Alignment.Center
        ) {
          Text("Goal: Lvl 99", color = OsrsYellow, fontSize = 9.sp, fontFamily = OsrsFontFamily)
        }

        Box(
          modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF2C1E14))
            .border(1.dp, OsrsBorderGold, RoundedCornerShape(4.dp))
            .padding(vertical = 3.dp),
          contentAlignment = Alignment.Center
        ) {
          Text("Goal: 200M XP", color = Color(0xFF00E5FF), fontSize = 9.sp, fontFamily = OsrsFontFamily)
        }
      }
    }
  }
}
