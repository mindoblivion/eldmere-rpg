package com.example.ui.components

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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.HelpOutline
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

@Composable
fun HowToPlayDialog(
  onDismiss: () -> Unit
) {
  val hints = listOf(
    Pair("👆 Tapping to Move", "Tap any ground tile in the 3D viewport or on the minimap to move your character tile-by-tile."),
    Pair("👆 Long-Press for Menus", "Hold press on any NPC, player, object, or tile to open the classic context action menu (Talk-to, Trade, Examine, Attack, Mark Tile)."),
    Pair("🎒 Inventory Management", "Tap the Inventory side tab (backpack icon) to view items. Tap food to eat, potions to drink, or weapons to equip."),
    Pair("⚔️ Equipment & Stats", "Tap the Armour side tab to view your active attack slash, stab, crush, and strength bonuses."),
    Pair("📊 Skills & Leveling", "Tap the Skills tab (bar chart icon) to monitor XP in Attack, Strength, Woodcutting, Mining, Fishing, Smithing, and Slayer."),
    Pair("✨ Prayer & Protection", "Bury bones to gain Prayer XP. Activate overhead protection prayers to reduce damage from bosses and monsters."),
    Pair("🍗 Eating & Healing", "Catch fish or cook meat on campfires to heal hitpoints during combat encounters."),
    Pair("🏦 Banking & Vaults", "Visit any Banker or Bank Booth to deposit items, manage gold coins, and organize your secure vault.")
  )

  Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = Modifier
        .fillMaxWidth(0.95f)
        .clip(RoundedCornerShape(6.dp))
        .background(GameDarkStone)
        .border(2.dp, GameBorderGold, RoundedCornerShape(6.dp))
        .padding(12.dp)
    ) {
      Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(8.dp)
      ) {
        // Title Header
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(
              imageVector = Icons.Default.HelpOutline,
              contentDescription = "How To Play",
              tint = GameGold,
              modifier = Modifier.size(20.dp)
            )
            Spacer(modifier = Modifier.width(6.dp))
            Text(
              text = "HOW TO PLAY - GAME GUIDE",
              color = GameGold,
              fontSize = 14.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }
          IconButton(onClick = onDismiss, modifier = Modifier.size(24.dp)) {
            Icon(imageVector = Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
          }
        }

        Spacer(modifier = Modifier.height(2.dp))

        // Scrollable List of Onboarding Guides
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .height(300.dp)
            .verticalScroll(rememberScrollState()),
          verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          hints.forEach { (title, desc) ->
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .background(GameMediumStone, RoundedCornerShape(4.dp))
                .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
                .padding(8.dp)
            ) {
              Column {
                Text(
                  text = title,
                  color = GameYellow,
                  fontSize = 12.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                  text = desc,
                  color = GameTextParchment,
                  fontSize = 11.sp,
                  fontFamily = GameFontFamily
                )
              }
            }
          }
        }

        Box(
          modifier = Modifier
            .fillMaxWidth()
            .height(38.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(GameGold)
            .clickable { onDismiss() },
          contentAlignment = Alignment.Center
        ) {
          Text("GOT IT, LET'S PLAY!", color = Color.Black, fontSize = 12.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
        }
      }
    }
  }
}
