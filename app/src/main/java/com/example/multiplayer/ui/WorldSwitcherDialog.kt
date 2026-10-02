package com.example.multiplayer.ui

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
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Wifi
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.multiplayer.MultiplayerWorldEngine
import com.example.multiplayer.OnlineWorld
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

@Composable
fun WorldSwitcherDialog(
  onDismiss: () -> Unit
) {
  val activeWorld by MultiplayerWorldEngine.activeWorld.collectAsState()
  val isConnected by MultiplayerWorldEngine.isConnected.collectAsState()

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Surface(
      modifier = Modifier
        .fillMaxWidth(0.92f)
        .fillMaxHeight(0.85f)
        .clip(RoundedCornerShape(10.dp))
        .border(2.dp, GameBorderGold, RoundedCornerShape(10.dp)),
      color = Color(0xFF14100C)
    ) {
      Column(
        modifier = Modifier
          .fillMaxSize()
          .padding(12.dp)
      ) {
        // --- Header ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .background(
              Brush.verticalGradient(
                listOf(Color(0xFF382A15), Color(0xFF1F170C))
              ),
              RoundedCornerShape(6.dp)
            )
            .border(1.dp, GameGold, RoundedCornerShape(6.dp))
            .padding(horizontal = 12.dp, vertical = 8.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Icon(
              imageVector = Icons.Default.Public,
              contentDescription = "World Switcher",
              tint = GameYellow,
              modifier = Modifier.size(22.dp)
            )
            Column {
              Text(
                text = "WORLD SELECTOR & REAL-TIME MMO LOBBY",
                color = GameYellow,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
              Text(
                text = "Select a realm to hop servers and play with adventurers worldwide",
                color = GameTextParchment,
                fontSize = 10.sp,
                fontFamily = GameFontFamily
              )
            }
          }

          IconButton(
            onClick = onDismiss,
            modifier = Modifier.size(28.dp)
          ) {
            Icon(
              imageVector = Icons.Default.Close,
              contentDescription = "Close",
              tint = Color(0xFFFF5252)
            )
          }
        }

        Spacer(modifier = Modifier.height(10.dp))

        // --- Current Connected Status Bar ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF221C16), RoundedCornerShape(6.dp))
            .border(1.dp, GameBorderStone, RoundedCornerShape(6.dp))
            .padding(horizontal = 12.dp, vertical = 6.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            Box(
              modifier = Modifier
                .size(10.dp)
                .clip(RoundedCornerShape(5.dp))
                .background(if (isConnected) Color(0xFF00E676) else GameRed)
            )
            Text(
              text = if (isConnected) "Connected to ${activeWorld.name}" else "Switching worlds...",
              color = Color.White,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }

          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            Icon(
              imageVector = Icons.Default.Wifi,
              contentDescription = "Ping",
              tint = if (activeWorld.pingMs < 50) Color(0xFF00E676) else GameYellow,
              modifier = Modifier.size(14.dp)
            )
            Text(
              text = "${activeWorld.pingMs}ms",
              color = if (activeWorld.pingMs < 50) Color(0xFF00E676) else GameYellow,
              fontSize = 11.sp,
              fontWeight = FontWeight.Bold
            )
          }
        }

        Spacer(modifier = Modifier.height(10.dp))

        // --- Column Headers ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 10.dp, vertical = 4.dp),
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Text("WORLD / REGION", color = GameGold, fontSize = 10.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, modifier = Modifier.weight(1.8f))
          Text("PLAYERS", color = GameGold, fontSize = 10.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, modifier = Modifier.weight(1f))
          Text("ACTIVITY / TYPE", color = GameGold, fontSize = 10.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, modifier = Modifier.weight(2f))
          Text("PING", color = GameGold, fontSize = 10.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily, modifier = Modifier.weight(0.7f))
        }

        // --- Worlds List ---
        LazyColumn(
          modifier = Modifier
            .weight(1f)
            .fillMaxWidth(),
          verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          items(MultiplayerWorldEngine.WORLDS) { world ->
            val isCurrent = world.worldNumber == activeWorld.worldNumber

            Row(
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(6.dp))
                .background(
                  if (isCurrent) Brush.horizontalGradient(
                    listOf(Color(0xFF382A15), Color(0xFF261D10))
                  ) else Brush.horizontalGradient(
                    listOf(Color(0xFF1E1812), Color(0xFF14100C))
                  )
                )
                .border(
                  1.2.dp,
                  if (isCurrent) GameYellow else GameBorderStone,
                  RoundedCornerShape(6.dp)
                )
                .clickable {
                  if (!isCurrent) {
                    MultiplayerWorldEngine.switchWorld(world.worldNumber)
                  }
                }
                .padding(horizontal = 10.dp, vertical = 10.dp),
              verticalAlignment = Alignment.CenterVertically
            ) {
              // World & Flag
              Row(
                modifier = Modifier.weight(1.8f),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                Text(world.flagEmoji, fontSize = 16.sp)
                Column {
                  Text(
                    text = world.name,
                    color = if (isCurrent) GameYellow else Color.White,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                  Text(
                    text = world.location,
                    color = GameTextMuted,
                    fontSize = 9.5.sp,
                    fontFamily = GameFontFamily
                  )
                }
              }

              // Players Count & Load Bar
              Column(modifier = Modifier.weight(1f)) {
                Text(
                  text = "${world.playersOnline}/${world.maxCapacity}",
                  color = when {
                    world.populationPercent > 0.9f -> GameRed
                    world.populationPercent > 0.6f -> GameYellow
                    else -> Color(0xFF00E676)
                  },
                  fontSize = 11.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
                // Bar
                Box(
                  modifier = Modifier
                    .fillMaxWidth(0.85f)
                    .height(3.5.dp)
                    .clip(RoundedCornerShape(2.dp))
                    .background(Color(0xFF37474F))
                ) {
                  Box(
                    modifier = Modifier
                      .fillMaxWidth(world.populationPercent)
                      .height(3.5.dp)
                      .background(
                        when {
                          world.populationPercent > 0.9f -> GameRed
                          world.populationPercent > 0.6f -> GameYellow
                          else -> Color(0xFF00E676)
                        }
                      )
                  )
                }
              }

              // Activity & Tags
              Column(modifier = Modifier.weight(2f)) {
                Text(
                  text = world.activityDescription,
                  color = if (world.isPvpWorld) Color(0xFFFF5252) else GameTextParchment,
                  fontSize = 10.5.sp,
                  fontFamily = GameFontFamily,
                  fontWeight = if (world.isPvpWorld) FontWeight.Bold else FontWeight.Normal
                )
                if (world.isHighRisk) {
                  Text("⚠️ High Risk PvP Allowed", color = Color(0xFFFF5252), fontSize = 9.sp, fontWeight = FontWeight.Bold)
                }
              }

              // Ping & Action
              Row(
                modifier = Modifier.weight(0.7f),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp)
              ) {
                Text(
                  text = "${world.pingMs}ms",
                  color = if (world.pingMs < 40) Color(0xFF00E676) else GameYellow,
                  fontSize = 10.5.sp,
                  fontWeight = FontWeight.Bold
                )
              }
            }
          }
        }
      }
    }
  }
}
