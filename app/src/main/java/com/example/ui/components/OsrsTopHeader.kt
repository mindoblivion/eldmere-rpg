package com.example.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsFontFamily
import com.example.ui.theme.OsrsBroadcastInfo
import com.example.ui.theme.OsrsBroadcastRare
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow
import kotlinx.coroutines.delay

@Composable
fun OsrsTopHeader(
  coins: Long,
  bloodMoney: Long,
  dropRateMultiplier: Float,
  combatLevel: Int,
  broadcasts: List<String>,
  onOpenSettings: () -> Unit,
  modifier: Modifier = Modifier
) {
  var currentBroadcastIndex by remember { mutableIntStateOf(0) }

  LaunchedEffect(broadcasts.size) {
    while (true) {
      delay(4500)
      if (broadcasts.isNotEmpty()) {
        currentBroadcastIndex = (currentBroadcastIndex + 1) % broadcasts.size
      }
    }
  }

  Column(
    modifier = modifier
      .fillMaxWidth()
      .background(OsrsDarkStone)
      .border(1.dp, OsrsBorderStone)
      .padding(horizontal = 8.dp, vertical = 6.dp)
  ) {
    // Top Bar: Server Brand & Quick Actions
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
          text = "⚔️ IMPACT.GG",
          color = OsrsGold,
          fontSize = 15.sp,
          fontWeight = FontWeight.Black,
          fontFamily = OsrsFontFamily
        )
        Spacer(modifier = Modifier.width(6.dp))
        Box(
          modifier = Modifier
            .background(Color(0xFF1E3A20), RoundedCornerShape(10.dp))
            .border(1.dp, OsrsGreen, RoundedCornerShape(10.dp))
            .padding(horizontal = 5.dp, vertical = 2.dp)
        ) {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
              modifier = Modifier
                .size(6.dp)
                .background(OsrsGreen, CircleShape)
            )
            Spacer(modifier = Modifier.width(4.dp))
            Text(
              text = "524 Online",
              color = OsrsGreen,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold
            )
          }
        }
      }

      Row(verticalAlignment = Alignment.CenterVertically) {
        // Drop Rate Badge
        Box(
          modifier = Modifier
            .background(Color(0xFF382C10), RoundedCornerShape(4.dp))
            .border(1.dp, OsrsBorderGold, RoundedCornerShape(4.dp))
            .padding(horizontal = 6.dp, vertical = 2.dp)
        ) {
          Text(
            text = "⚡ ${String.format(java.util.Locale.US, "%.1f", dropRateMultiplier)}x Drops",
            color = OsrsYellow,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold
          )
        }

        Spacer(modifier = Modifier.width(6.dp))

        Box(
          modifier = Modifier
            .size(32.dp)
            .background(OsrsMediumStone, RoundedCornerShape(4.dp))
            .border(1.dp, OsrsBorderStone, RoundedCornerShape(4.dp))
            .clickable { onOpenSettings() },
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = Icons.Default.Tune,
            contentDescription = "Server Settings",
            tint = OsrsGold,
            modifier = Modifier.size(18.dp)
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(4.dp))

    // Middle Bar: Player Currency & Level Summary
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(OsrsMediumStone, RoundedCornerShape(4.dp))
        .border(1.dp, OsrsBorderStone, RoundedCornerShape(4.dp))
        .padding(horizontal = 8.dp, vertical = 4.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text(text = "🪙", fontSize = 12.sp)
        Spacer(modifier = Modifier.width(2.dp))
        Text(
          text = formatGpAbbreviated(coins),
          color = OsrsGreen,
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = OsrsFontFamily
        )

        Spacer(modifier = Modifier.width(10.dp))

        Text(text = "🩸", fontSize = 12.sp)
        Spacer(modifier = Modifier.width(2.dp))
        Text(
          text = "${formatGpAbbreviated(bloodMoney)} BM",
          color = OsrsRed,
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = OsrsFontFamily
        )
      }

      Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
          text = "Combat: ",
          color = OsrsTextMuted,
          fontSize = 10.sp,
          fontFamily = OsrsFontFamily
        )
        Text(
          text = "$combatLevel",
          color = OsrsYellow,
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = OsrsFontFamily
        )
      }
    }

    Spacer(modifier = Modifier.height(3.dp))

    // Bottom Ticker: Server Announcements / Rare Drops
    val currentBroadcast = if (broadcasts.isNotEmpty()) {
      broadcasts[currentBroadcastIndex % broadcasts.size]
    } else {
      "Welcome to ImpactPS!"
    }

    val broadcastColor = if (currentBroadcast.contains("RARE", ignoreCase = true) || currentBroadcast.contains("DROP", ignoreCase = true)) {
      OsrsBroadcastRare
    } else {
      OsrsBroadcastInfo
    }

    Box(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF0F0E0C), RoundedCornerShape(3.dp))
        .padding(horizontal = 6.dp, vertical = 2.dp)
    ) {
      AnimatedContent(
        targetState = currentBroadcast,
        transitionSpec = { fadeIn(tween(400)) togetherWith fadeOut(tween(400)) },
        label = "broadcast_ticker"
      ) { text ->
        Text(
          text = text,
          color = broadcastColor,
          fontSize = 10.sp,
          fontFamily = OsrsFontFamily,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis
        )
      }
    }
  }
}
