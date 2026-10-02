package com.example.multiplayer.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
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
import com.example.data.local.InventoryItemEntity
import com.example.data.model.GameCatalog
import com.example.multiplayer.RemotePlayer
import com.example.multiplayer.TradeItemSlot
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow
import com.example.ui.theme.gameInsetSlot
import com.example.ui.components.formatStackQty
import com.example.ui.components.getStackColor

@Composable
fun PlayerTradeDialog(
  otherPlayer: RemotePlayer,
  inventoryItems: List<InventoryItemEntity>,
  onCompleteTrade: (List<TradeItemSlot>, List<TradeItemSlot>) -> Unit,
  onDismiss: () -> Unit
) {
  val myOffers = remember { mutableStateListOf<TradeItemSlot>() }
  val otherOffers = remember {
    mutableStateListOf(
      TradeItemSlot("cooked_shark", 15L),
      TradeItemSlot("blood_money", 250_000L),
      TradeItemSlot("saradomin_brew", 4L)
    )
  }

  var isMyAccepted by remember { mutableStateOf(false) }
  var isOtherAccepted by remember { mutableStateOf(true) }

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Surface(
      modifier = Modifier
        .fillMaxWidth(0.96f)
        .fillMaxHeight(0.94f)
        .clip(RoundedCornerShape(8.dp))
        .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
        .border(1.dp, GameBorderStone, RoundedCornerShape(7.dp)),
      color = Color(0xFF131B26)
    ) {
      Column(
        modifier = Modifier
          .fillMaxSize()
          .padding(8.dp),
        verticalArrangement = Arrangement.SpaceBetween
      ) {
        // =========================================================================
        // 1. TRADE HEADER
        // =========================================================================
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .background(
              Brush.verticalGradient(
                listOf(Color(0xFF1F2E3D), Color(0xFF131C28))
              ),
              RoundedCornerShape(4.dp)
            )
            .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
            .padding(horizontal = 10.dp, vertical = 6.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            Text("🤝", fontSize = 16.sp)
            Text(
              text = "TRADING WITH: ${otherPlayer.name.uppercase()} (LEVEL ${otherPlayer.combatLevel})",
              color = GameYellow,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
          }

          IconButton(
            onClick = onDismiss,
            modifier = Modifier
              .size(22.dp)
              .background(Color(0xFF4A1010), RoundedCornerShape(3.dp))
              .border(1.dp, Color(0xFFFF5252), RoundedCornerShape(3.dp))
          ) {
            Icon(
              imageVector = Icons.Default.Close,
              contentDescription = "Close Trade",
              tint = Color.White,
              modifier = Modifier.size(12.dp)
            )
          }
        }

        Spacer(modifier = Modifier.height(4.dp))

        // =========================================================================
        // 2. CENTRAL DOUBLE 28-SLOT TRADING GRIDS WITH MIDDLE CONTROLS
        // =========================================================================
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .weight(1f),
          horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          // A) Your Offers Pane (28 slots)
          Column(
            modifier = Modifier
              .weight(1.1f)
              .fillMaxHeight()
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF0B1017))
              .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
              .padding(5.dp)
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Text("YOUR OFFER (${myOffers.size}/28)", color = GameGold, fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
              Text(
                text = if (isMyAccepted) "✅ ACCEPTED" else "WAITING...",
                color = if (isMyAccepted) GameGreen else GameYellow,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }

            Spacer(modifier = Modifier.height(4.dp))

            LazyVerticalGrid(
              columns = GridCells.Fixed(4),
              verticalArrangement = Arrangement.spacedBy(2.dp),
              horizontalArrangement = Arrangement.spacedBy(2.dp),
              modifier = Modifier.fillMaxSize()
            ) {
              items(28) { idx ->
                val offer = myOffers.getOrNull(idx)
                val def = offer?.let { GameCatalog.getItem(it.itemId) }

                Box(
                  modifier = Modifier
                    .aspectRatio(1f)
                    .gameInsetSlot(isSelected = false, borderColor = Color(0xFF223246))
                    .clickable(enabled = offer != null) {
                      if (offer != null) {
                        myOffers.remove(offer)
                        isMyAccepted = false
                      }
                    },
                  contentAlignment = Alignment.Center
                ) {
                  if (def != null && offer != null) {
                    Text(text = def.iconEmoji, fontSize = 16.sp)
                    if (offer.amount > 1) {
                      Text(
                        text = formatStackQty(offer.amount),
                        color = getStackColor(offer.amount),
                        fontSize = 7.5.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = GameFontFamily,
                        style = DefaultGameTextStyle,
                        modifier = Modifier.align(Alignment.TopStart).padding(2.dp)
                      )
                    }
                  }
                }
              }
            }
          }

          // B) Central Action Control Hub
          Column(
            modifier = Modifier
              .weight(0.8f)
              .fillMaxHeight()
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF0F1622))
              .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
              .padding(6.dp),
            verticalArrangement = Arrangement.SpaceBetween,
            horizontalAlignment = Alignment.CenterHorizontally
          ) {
            Column(
              horizontalAlignment = Alignment.CenterHorizontally,
              verticalArrangement = Arrangement.spacedBy(4.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Text(
                text = "STATUS",
                color = GameTextMuted,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )

              Box(
                modifier = Modifier
                  .fillMaxWidth()
                  .background(Color(0xFF0B1017), RoundedCornerShape(3.dp))
                  .border(0.8.dp, GameBorderStone, RoundedCornerShape(3.dp))
                  .padding(vertical = 4.dp),
                contentAlignment = Alignment.Center
              ) {
                Text(
                  text = if (isMyAccepted && isOtherAccepted) "CONFIRM" else "OFFERING",
                  color = if (isMyAccepted && isOtherAccepted) GameGreen else GameYellow,
                  fontSize = 10.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
              }

              Spacer(modifier = Modifier.height(10.dp))

              Text(
                text = "💡 Tap items in your inventory to offer them.\n\nTap items in your offer grid to remove them.",
                color = GameTextParchment,
                fontSize = 7.8.sp,
                fontFamily = GameFontFamily,
                textAlign = TextAlign.Center,
                lineHeight = 11.sp
              )
            }

            // Accept & Decline Buttons
            Column(
              modifier = Modifier.fillMaxWidth(),
              verticalArrangement = Arrangement.spacedBy(5.dp)
            ) {
              Button(
                onClick = {
                  if (isMyAccepted && isOtherAccepted) {
                    onCompleteTrade(myOffers, otherOffers)
                    onDismiss()
                  } else {
                    isMyAccepted = true
                  }
                },
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(
                  containerColor = if (isMyAccepted) Color(0xFF1B5E20) else Color(0xFF0D47A1)
                ),
                shape = RoundedCornerShape(4.dp),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(vertical = 6.dp)
              ) {
                Text(
                  text = if (isMyAccepted) "CONFIRM ✅" else "ACCEPT",
                  color = Color.White,
                  fontSize = 10.5.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
              }

              Button(
                onClick = onDismiss,
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFC62828)),
                shape = RoundedCornerShape(4.dp),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(vertical = 6.dp)
              ) {
                Text(
                  text = "DECLINE",
                  color = Color.White,
                  fontSize = 10.5.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
              }
            }
          }

          // C) Partner Offers Pane (28 slots)
          Column(
            modifier = Modifier
              .weight(1.1f)
              .fillMaxHeight()
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF0B1017))
              .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
              .padding(5.dp)
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Text("${otherPlayer.name.uppercase()}'S OFFER (${otherOffers.size}/28)", color = GameGold, fontSize = 9.5.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
              Text(
                text = if (isOtherAccepted) "✅ ACCEPTED" else "MODIFYING...",
                color = if (isOtherAccepted) GameGreen else GameYellow,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }

            Spacer(modifier = Modifier.height(4.dp))

            LazyVerticalGrid(
              columns = GridCells.Fixed(4),
              verticalArrangement = Arrangement.spacedBy(2.dp),
              horizontalArrangement = Arrangement.spacedBy(2.dp),
              modifier = Modifier.fillMaxSize()
            ) {
              items(28) { idx ->
                val offer = otherOffers.getOrNull(idx)
                val def = offer?.let { GameCatalog.getItem(it.itemId) }

                Box(
                  modifier = Modifier
                    .aspectRatio(1f)
                    .gameInsetSlot(isSelected = false, borderColor = Color(0xFF223246)),
                  contentAlignment = Alignment.Center
                ) {
                  if (def != null && offer != null) {
                    Text(text = def.iconEmoji, fontSize = 16.sp)
                    if (offer.amount > 1) {
                      Text(
                        text = formatStackQty(offer.amount),
                        color = getStackColor(offer.amount),
                        fontSize = 7.5.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = GameFontFamily,
                        style = DefaultGameTextStyle,
                        modifier = Modifier.align(Alignment.TopStart).padding(2.dp)
                      )
                    }
                  }
                }
              }
            }
          }
        }

        Spacer(modifier = Modifier.height(5.dp))

        // =========================================================================
        // 3. LOWER PLAYER INVENTORY: 28-SLOT INTERACTIVE GRID
        // =========================================================================
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xFF0F1622))
            .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
            .padding(4.dp)
        ) {
          Text(
            text = "🎒 YOUR INVENTORY (${inventoryItems.size}/28) - Tap item to offer",
            color = GameTextParchment,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            modifier = Modifier.padding(bottom = 3.dp)
          )

          LazyVerticalGrid(
            columns = GridCells.Fixed(14),
            verticalArrangement = Arrangement.spacedBy(2.dp),
            horizontalArrangement = Arrangement.spacedBy(2.dp),
            modifier = Modifier
              .fillMaxWidth()
              .height(52.dp)
          ) {
            items(28) { slotIdx ->
              val invItem = inventoryItems.find { it.slotIndex == slotIdx }
              val def = invItem?.let { GameCatalog.getItem(it.itemId) }
              val isOffered = invItem != null && myOffers.any { it.itemId == invItem.itemId }

              Box(
                modifier = Modifier
                  .aspectRatio(1f)
                  .clip(RoundedCornerShape(2.dp))
                  .background(if (invItem != null) Color(0xFF131B26) else Color(0xFF0F1622))
                  .border(0.8.dp, if (isOffered) GameYellow else if (invItem != null) Color(0xFF223246) else Color(0xFF1E2B3C), RoundedCornerShape(2.dp))
                  .clickable(enabled = invItem != null && !isOffered) {
                    if (invItem != null && myOffers.size < 28) {
                      myOffers.add(TradeItemSlot(invItem.itemId, invItem.amount))
                      isMyAccepted = false
                    }
                  },
                contentAlignment = Alignment.Center
              ) {
                if (def != null) {
                  Text(
                    text = def.iconEmoji,
                    fontSize = 11.sp,
                    modifier = Modifier.padding(if (isOffered) 2.dp else 0.dp)
                  )
                  if (invItem.amount > 1) {
                    Text(
                      text = formatStackQty(invItem.amount),
                      color = getStackColor(invItem.amount),
                      fontSize = 6.sp,
                      fontWeight = FontWeight.Bold,
                      fontFamily = GameFontFamily,
                      style = DefaultGameTextStyle,
                      modifier = Modifier.align(Alignment.TopStart)
                    )
                  }
                  if (isOffered) {
                    // Checkmark badge for offered items
                    Box(
                      modifier = Modifier
                        .size(8.dp)
                        .background(GameGreen, RoundedCornerShape(1.dp))
                        .align(Alignment.BottomEnd)
                    )
                  }
                }
              }
            }
          }
        }

      }
    }
  }
}
