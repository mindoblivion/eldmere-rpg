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
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

data class GameWorldInfo(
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
 * Authentic Realm Quest World Switcher Dialog.
 */
@Composable
fun WorldSwitcherDialog(
  currentWorld: Int = 302,
  onSelectWorld: (GameWorldInfo) -> Unit,
  onDismiss: () -> Unit,
  modifier: Modifier = Modifier
) {
  val worlds = listOf(
    GameWorldInfo(301, "US East", "🇺🇸", 1450, "Border Outpost & Outlands Ditch", "Free to Play", currentWorld == 301, WorldTheme.EDGEVILLE_WILDERNESS),
    GameWorldInfo(302, "UK", "🇬🇧", 1980, "Central Market Hub & Economy", "Trade - High Pop", currentWorld == 302, WorldTheme.GRAND_EXCHANGE),
    GameWorldInfo(310, "US East", "🇺🇸", 1205, "Oakvale Castle & Swamp", "Skill & Social", currentWorld == 310, WorldTheme.LUMBRIDGE),
    GameWorldInfo(318, "US West", "🇺🇸", 780, "Outpost Ditch (High Risk)", "Bounty Hunter & PK", currentWorld == 318, WorldTheme.EDGEVILLE_WILDERNESS),
    GameWorldInfo(325, "DE", "🇩🇪", 950, "Brindle Square & Mines", "Trade & Mining", currentWorld == 325, WorldTheme.VARROCK),
    GameWorldInfo(329, "DE", "🇩🇪", 1120, "Doom's Inferno Bossing Lair", "Endgame PvM & Raids", currentWorld == 329, WorldTheme.DOOM_LAIR),
    GameWorldInfo(346, "UK", "🇬🇧", 1310, "Whitegate Castle & Park", "Clan Headquarters", currentWorld == 346, WorldTheme.FALADOR),
    GameWorldInfo(361, "AUS", "🇦🇺", 680, "Sunridge Desert Palace", "Desert Training", currentWorld == 361, WorldTheme.AL_KHARID),
    GameWorldInfo(392, "AUS", "🇦🇺", 450, "Central Market (Total 2200)", "Total Level 2200+", currentWorld == 392, WorldTheme.GRAND_EXCHANGE)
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
        .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
        .border(1.dp, GameBorderStone, RoundedCornerShape(7.dp))
        .padding(6.dp)
        .testTag("game_world_switcher_dialog")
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
              color = GameGold,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
            Text(
              text = "(Current: World $currentWorld)",
              color = GameTextMuted,
              fontSize = 9.sp,
              fontFamily = GameFontFamily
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
          Text(text = "World", color = GameTextParchment, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, modifier = Modifier.width(60.dp))
          Text(text = "Players", color = GameTextParchment, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, modifier = Modifier.width(60.dp))
          Text(text = "Activity", color = GameTextParchment, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, modifier = Modifier.weight(1f))
          Text(text = "Type", color = GameTextParchment, fontSize = 8.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, modifier = Modifier.width(75.dp))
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
                  color = if (world.isCurrent) GameYellow else Color(0xFF382F24),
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
                  color = if (world.isCurrent) GameYellow else Color.White,
                  fontSize = 10.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              }

              // Player Count
              Text(
                text = "${world.players}",
                color = if (world.players >= 1800) GameRed else if (world.players >= 1000) GameYellow else GameGreen,
                fontSize = 9.5.sp,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle,
                modifier = Modifier.width(60.dp)
              )

              // Activity / Location description
              Text(
                text = world.activity,
                color = if (world.isCurrent) GameYellow else GameTextParchment,
                fontSize = 9.sp,
                fontFamily = GameFontFamily,
                maxLines = 1,
                modifier = Modifier.weight(1f)
              )

              // Type (Members / Free / High Risk)
              Text(
                text = world.type,
                color = when {
                  world.type.contains("PvP") || world.type.contains("Risk") -> GameOrange
                  world.type.contains("2200") -> GameCyan
                  world.type.contains("Trade") -> GameGreen
                  else -> GameGold
                },
                fontSize = 8.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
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
            color = GameTextMuted,
            fontSize = 8.sp,
            fontFamily = GameFontFamily
          )

          Text(
            text = "Ping: 24 ms",
            color = GameGreen,
            fontSize = 8.sp,
            fontFamily = GameFontFamily
          )
        }
      }
    }
  }
}
