package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.ui.theme.DefaultOsrsTextStyle
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsFontFamily
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow

data class OsrsWorldInfo(
  val worldNumber: Int,
  val location: String, // "US", "UK", "DE", "AUS"
  val flagEmoji: String,
  val players: Int,
  val activity: String,
  val type: String, // "Free", "Members", "PvP High Risk", "Total 2200"
  val isCurrent: Boolean = false,
  val targetTheme: WorldTheme
)

/**
 * Authentic Old School RuneScape World Switcher Dialog.
 */
@Composable
fun OsrsWorldSwitcherDialog(
  currentWorld: Int = 302,
  onSelectWorld: (OsrsWorldInfo) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val worlds = listOf(
    OsrsWorldInfo(301, "US East", "🇺🇸", 1450, "Edgeville & Wilderness Ditch", "Free to Play", currentWorld == 301, WorldTheme.EDGEVILLE_WILDERNESS),
    OsrsWorldInfo(302, "UK", "🇬🇧", 1980, "Grand Exchange Hub & Economy", "Trade - High Pop", currentWorld == 302, WorldTheme.GRAND_EXCHANGE),
    OsrsWorldInfo(318, "US West", "🇺🇸", 780, "Edgeville Ditch (High Risk)", "Bounty Hunter & PK", currentWorld == 318, WorldTheme.EDGEVILLE_WILDERNESS),
    OsrsWorldInfo(329, "DE", "🇩🇪", 1120, "Doom's Inferno Bossing Lair", "Endgame PvM & Raids", currentWorld == 329, WorldTheme.DOOM_LAIR),
    OsrsWorldInfo(392, "AUS", "🇦🇺", 450, "Grand Exchange (Total 2200)", "Total Level 2200+", currentWorld == 392, WorldTheme.GRAND_EXCHANGE)
  )

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Box(
      modifier = modifier
        .fillMaxWidth(0.90f)
        .fillMaxHeight(0.85f)
        .clip(RoundedCornerShape(8.dp))
        .background(Color(0xFF1B1713))
        .border(2.dp, OsrsBorderGold, RoundedCornerShape(8.dp))
        .border(1.dp, OsrsBorderStone, RoundedCornerShape(7.dp))
        .padding(6.dp)
        .testTag("osrs_world_switcher_dialog")
    ) {
      Column(
        modifier = Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.SpaceBetween
      ) {
        // --- 1. Header ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF241D17), RoundedCornerShape(4.dp))
            .border(1.dp, Color(0xFF4A3E31), RoundedCornerShape(4.dp))
            .padding(horizontal = 8.dp, vertical = 5.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            Text(
              text = "🌐 RuneScape World Select",
              color = OsrsGold,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = OsrsFontFamily,
              style = DefaultOsrsTextStyle
            )
            Text(
              text = "(Current: World $currentWorld)",
              color = OsrsTextMuted,
              fontSize = 9.sp,
              fontFamily = OsrsFontFamily
            )
          }

          IconButton(
            onClick = onDismiss,
            modifier = Modifier
              .size(20.dp)
              .background(Color(0xFF4A1010), RoundedCornerShape(3.dp))
              .border(1.dp, Color(0xFFFF5252), RoundedCornerShape(3.dp))
          ) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White, modifier = Modifier.size(13.dp))
          }
        }

        // --- 2. Table Column Titles ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 8.dp, vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Text(text = "World", color = OsrsTextParchment, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, modifier = Modifier.width(60.dp))
          Text(text = "Players", color = OsrsTextParchment, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, modifier = Modifier.width(60.dp))
          Text(text = "Activity", color = OsrsTextParchment, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, modifier = Modifier.weight(1f))
          Text(text = "Type", color = OsrsTextParchment, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = OsrsFontFamily, modifier = Modifier.width(75.dp))
        }

        // --- 3. World List ---
        LazyColumn(
          modifier = Modifier
            .fillMaxWidth()
            .weight(1f)
            .padding(vertical = 2.dp),
          verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          items(worlds) { world ->
            Row(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(4.dp))
                .background(if (world.isCurrent) Color(0xFF423524) else Color(0xFF1F1A15))
                .border(
                  width = if (world.isCurrent) 1.5.dp else 1.dp,
                  color = if (world.isCurrent) OsrsYellow else Color(0xFF382F24),
                  shape = RoundedCornerShape(4.dp)
                )
                .clickable {
                  onSelectWorld(world)
                  onDismiss()
                }
                .padding(horizontal = 8.dp, vertical = 7.dp),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              // World & Flag
              Row(
                modifier = Modifier.width(60.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp)
              ) {
                Text(text = world.flagEmoji, fontSize = 11.sp)
                Text(
                  text = "${world.worldNumber}",
                  color = if (world.isCurrent) OsrsYellow else Color.White,
                  fontSize = 10.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = OsrsFontFamily,
                  style = DefaultOsrsTextStyle
                )
              }

              // Player Count
              Text(
                text = "${world.players}",
                color = if (world.players >= 1800) OsrsRed else if (world.players >= 1000) OsrsYellow else OsrsGreen,
                fontSize = 9.5.sp,
                fontFamily = OsrsFontFamily,
                style = DefaultOsrsTextStyle,
                modifier = Modifier.width(60.dp)
              )

              // Activity / Location description
              Text(
                text = world.activity,
                color = if (world.isCurrent) OsrsYellow else OsrsTextParchment,
                fontSize = 9.sp,
                fontFamily = OsrsFontFamily,
                maxLines = 1,
                modifier = Modifier.weight(1f)
              )

              // Type (Members / Free / High Risk)
              Text(
                text = world.type,
                color = when {
                  world.type.contains("PvP") || world.type.contains("Risk") -> OsrsOrange
                  world.type.contains("2200") -> OsrsCyan
                  world.type.contains("Trade") -> OsrsGreen
                  else -> OsrsGold
                },
                fontSize = 8.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily,
                modifier = Modifier.width(75.dp)
              )
            }
          }
        }

        // --- 4. Footer ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF16120F), RoundedCornerShape(4.dp))
            .border(1.dp, Color(0xFF33291F), RoundedCornerShape(4.dp))
            .padding(horizontal = 8.dp, vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "Tap a world to jump servers and teleport instantly.",
            color = OsrsTextMuted,
            fontSize = 8.sp,
            fontFamily = OsrsFontFamily
          )

          Text(
            text = "Ping: 24 ms",
            color = OsrsGreen,
            fontSize = 8.sp,
            fontFamily = OsrsFontFamily
          )
        }
      }
    }
  }
}
