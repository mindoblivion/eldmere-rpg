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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.model.GameCatalog
import com.example.multiplayer.RemotePlayer
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

@Composable
fun PlayerInspectDialog(
  player: RemotePlayer,
  onTrade: (RemotePlayer) -> Unit,
  onFollow: (RemotePlayer) -> Unit,
  onWhisper: (RemotePlayer) -> Unit,
  onDuel: (RemotePlayer) -> Unit,
  onDismiss: () -> Unit
) {
  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Surface(
      modifier = Modifier
        .fillMaxWidth(0.90f)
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
                listOf(Color(0xFF1E2B3C), Color(0xFF131C28))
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
            Text(if (player.isIronman) "🛡️" else "👑", fontSize = 20.sp)
            Column {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                  text = player.name,
                  color = GameYellow,
                  fontSize = 15.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
                Text(
                  text = "(Level ${player.combatLevel})",
                  color = GameGold,
                  fontSize = 12.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
              }
              Text(
                text = "${player.title} • Total Level: ${player.totalLevel}",
                color = GameTextParchment,
                fontSize = 10.5.sp,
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

        // --- Gear Loadout Grid Display ---
        Text(
          text = "EQUIPPED GEAR & ARTIFACTS",
          color = GameGold,
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          modifier = Modifier.padding(bottom = 4.dp)
        )

        Box(
          modifier = Modifier
            .fillMaxWidth()
            .weight(1f)
            .background(Color(0xFF0F1622), RoundedCornerShape(6.dp))
            .border(1.dp, GameBorderStone, RoundedCornerShape(6.dp))
            .padding(10.dp),
          contentAlignment = Alignment.Center
        ) {
          Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            // Row 1: Head, Cape
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              EquipmentSlotCard("Head", player.equippedHead, "👑")
              EquipmentSlotCard("Cape", player.equippedCape, "🧣")
            }

            // Row 2: Weapon, Body, Shield
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              EquipmentSlotCard("Weapon", player.equippedWeapon, "⚔️")
              EquipmentSlotCard("Body", player.equippedBody, "🛡️")
              EquipmentSlotCard("Shield", player.equippedShield, "🔰")
            }

            // Row 3: Legs, Gloves, Boots
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              EquipmentSlotCard("Legs", player.equippedLegs, "👖")
              EquipmentSlotCard("Gloves", player.equippedGloves, "🧤")
              EquipmentSlotCard("Boots", player.equippedBoots, "👢")
            }
          }
        }

        Spacer(modifier = Modifier.height(10.dp))

        // --- Interaction Action Buttons ---
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          // Trade Button
          Button(
            onClick = { onTrade(player) },
            modifier = Modifier.weight(1f),
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2E7D32)),
            shape = RoundedCornerShape(6.dp)
          ) {
            Text("🤝 Trade", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
          }

          // Follow Button
          Button(
            onClick = { onFollow(player) },
            modifier = Modifier.weight(1f),
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF00838F)),
            shape = RoundedCornerShape(6.dp)
          ) {
            Text("🏃 Follow", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
          }

          // Whisper (PM) Button
          Button(
            onClick = { onWhisper(player) },
            modifier = Modifier.weight(1f),
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF5C4725)),
            shape = RoundedCornerShape(6.dp)
          ) {
            Text("💬 Whisper", color = GameYellow, fontSize = 11.sp, fontWeight = FontWeight.Bold)
          }
        }
      }
    }
  }
}

@Composable
private fun EquipmentSlotCard(
  slotName: String,
  itemId: String?,
  defaultEmoji: String
) {
  val itemDef = itemId?.let { GameCatalog.getItem(it) }

  Box(
    modifier = Modifier
      .size(68.dp)
      .clip(RoundedCornerShape(6.dp))
      .background(Color(0xFF241E18))
      .border(1.2.dp, if (itemDef != null) GameGold else GameBorderStone, RoundedCornerShape(6.dp))
      .padding(4.dp),
    contentAlignment = Alignment.Center
  ) {
    Column(
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.Center
    ) {
      Text(
        text = itemDef?.iconEmoji ?: defaultEmoji,
        fontSize = 20.sp
      )
      Text(
        text = itemDef?.name?.take(10) ?: slotName,
        color = if (itemDef != null) GameYellow else GameTextMuted,
        fontSize = 8.5.sp,
        fontWeight = if (itemDef != null) FontWeight.Bold else FontWeight.Normal,
        fontFamily = GameFontFamily,
        textAlign = TextAlign.Center,
        maxLines = 1
      )
    }
  }
}
