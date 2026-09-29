package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.model.SlayerConfig
import com.example.data.model.SlayerRewardShopItem
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameLightStone
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

@Composable
fun SlayerShopDialog(
  slayerPoints: Int,
  taskStreak: Int,
  playerDefenceLevel: Int,
  playerSlayerLevel: Int,
  blockedTaskSlotsCount: Int, // Max 3
  blockedTasks: List<String>,
  currentTaskGroupId: String?,
  onBuyItem: (SlayerRewardShopItem) -> Unit,
  onUnlockBlockSlot: () -> Unit,
  onToggleBlockTask: (String) -> Unit,
  onClose: () -> Unit
) {
  var activeTab by remember { mutableIntStateOf(0) } // 0 = Rewards, 1 = Block Tasks

  Dialog(
    onDismissRequest = onClose,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(Color.Black.copy(alpha = 0.75f))
        .padding(16.dp),
      contentAlignment = Alignment.Center
    ) {
      Box(
        modifier = Modifier
          .fillMaxWidth(0.95f)
          .clip(RoundedCornerShape(8.dp))
          .background(
            Brush.verticalGradient(
              listOf(Color(0xFF2E241A), Color(0xFF1B150F))
            )
          )
          .border(2.dp, GameBorderGold, RoundedCornerShape(8.dp))
          .padding(12.dp)
          .testTag("slayer_shop_dialog")
      ) {
        Column(modifier = Modifier.fillMaxWidth()) {
          // HEADER ROW
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(
                text = "💀",
                fontSize = 18.sp,
                modifier = Modifier.padding(end = 6.dp)
              )
              Text(
                text = "Slayer Rewards & Mastery Shop",
                color = GameGold,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }

            IconButton(
              onClick = onClose,
              modifier = Modifier.size(24.dp)
            ) {
              Icon(Icons.Default.Close, contentDescription = "Close", tint = GameTextMuted)
            }
          }

          Spacer(modifier = Modifier.height(8.dp))

          // POINTS & STREAK BANNER
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF14100C))
              .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
              .padding(horizontal = 10.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(
                text = "Slayer Points: ",
                color = GameTextParchment,
                fontSize = 11.sp,
                fontFamily = GameFontFamily
              )
              Text(
                text = "$slayerPoints",
                color = GameGold,
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(
                text = "Task Streak: ",
                color = GameTextParchment,
                fontSize = 11.sp,
                fontFamily = GameFontFamily
              )
              Text(
                text = "$taskStreak",
                color = GameGreen,
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }
          }

          Spacer(modifier = Modifier.height(8.dp))

          // TAB BUTTONS
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            Box(
              modifier = Modifier
                .weight(1f)
                .height(30.dp)
                .clip(RoundedCornerShape(4.dp))
                .background(
                  if (activeTab == 0) Brush.verticalGradient(listOf(Color(0xFF5C4725), Color(0xFF382A15)))
                  else Brush.verticalGradient(listOf(Color(0xFF231E18), Color(0xFF14100C)))
                )
                .border(1.dp, if (activeTab == 0) GameGold else GameBorderStone, RoundedCornerShape(4.dp))
                .clickable { activeTab = 0 },
              contentAlignment = Alignment.Center
            ) {
              Text(
                text = "⚔️ Rewards & Gear",
                color = if (activeTab == 0) GameYellow else GameTextMuted,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }

            Box(
              modifier = Modifier
                .weight(1f)
                .height(30.dp)
                .clip(RoundedCornerShape(4.dp))
                .background(
                  if (activeTab == 1) Brush.verticalGradient(listOf(Color(0xFF5C4725), Color(0xFF382A15)))
                  else Brush.verticalGradient(listOf(Color(0xFF231E18), Color(0xFF14100C)))
                )
                .border(1.dp, if (activeTab == 1) GameGold else GameBorderStone, RoundedCornerShape(4.dp))
                .clickable { activeTab = 1 },
              contentAlignment = Alignment.Center
            ) {
              Text(
                text = "🚫 Block List ($blockedTaskSlotsCount/3 Slots)",
                color = if (activeTab == 1) GameYellow else GameTextMuted,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }
          }

          Spacer(modifier = Modifier.height(8.dp))

          // TAB CONTENT
          if (activeTab == 0) {
            // REWARDS TAB
            LazyColumn(
              modifier = Modifier
                .fillMaxWidth()
                .height(280.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
              items(SlayerConfig.REWARD_SHOP) { reward ->
                val canAfford = slayerPoints >= reward.pointsCost
                val meetsReqs = playerDefenceLevel >= reward.requiresDefence && playerSlayerLevel >= reward.requiresSlayer

                Box(
                  modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(6.dp))
                    .background(Color(0xFF18130E))
                    .border(1.dp, if (canAfford && meetsReqs) GameBorderGold else GameBorderStone, RoundedCornerShape(6.dp))
                    .padding(8.dp)
                ) {
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Row(
                      modifier = Modifier.weight(1f),
                      verticalAlignment = Alignment.CenterVertically
                    ) {
                      Box(
                        modifier = Modifier
                          .size(36.dp)
                          .clip(RoundedCornerShape(4.dp))
                          .background(Color(0xFF2A2016))
                          .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp)),
                        contentAlignment = Alignment.Center
                      ) {
                        Text(text = reward.iconEmoji, fontSize = 20.sp)
                      }

                      Spacer(modifier = Modifier.width(8.dp))

                      Column {
                        Text(
                          text = reward.name,
                          color = GameYellow,
                          fontSize = 12.sp,
                          fontWeight = FontWeight.Bold,
                          fontFamily = GameFontFamily
                        )
                        Text(
                          text = reward.description,
                          color = GameTextParchment,
                          fontSize = 9.sp,
                          fontFamily = GameFontFamily,
                          lineHeight = 11.sp
                        )
                        if (reward.requiresDefence > 1 || reward.requiresSlayer > 1) {
                          Text(
                            text = "Requires: Def ${reward.requiresDefence}, Slayer ${reward.requiresSlayer}",
                            color = if (meetsReqs) GameGreen else GameRed,
                            fontSize = 8.sp,
                            fontFamily = GameFontFamily
                          )
                        }
                      }
                    }

                    Spacer(modifier = Modifier.width(6.dp))

                    Box(
                      modifier = Modifier
                        .clip(RoundedCornerShape(4.dp))
                        .background(
                          if (canAfford && meetsReqs) Brush.verticalGradient(listOf(Color(0xFF2E7D32), Color(0xFF1B5E20)))
                          else Brush.verticalGradient(listOf(Color(0xFF424242), Color(0xFF212121)))
                        )
                        .border(1.dp, if (canAfford && meetsReqs) GameGreen else GameBorderStone, RoundedCornerShape(4.dp))
                        .clickable(enabled = canAfford && meetsReqs) {
                          if (reward.id == "block_task_slot") {
                            onUnlockBlockSlot()
                          } else {
                            onBuyItem(reward)
                          }
                        }
                        .padding(horizontal = 8.dp, vertical = 6.dp),
                      contentAlignment = Alignment.Center
                    ) {
                      Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                          text = "Unlock",
                          color = if (canAfford && meetsReqs) Color.White else GameTextMuted,
                          fontSize = 10.sp,
                          fontWeight = FontWeight.Bold,
                          fontFamily = GameFontFamily
                        )
                        Text(
                          text = "${reward.pointsCost} Pts",
                          color = GameGold,
                          fontSize = 9.sp,
                          fontFamily = GameFontFamily
                        )
                      }
                    }
                  }
                }
              }
            }
          } else {
            // BLOCK TASKS TAB
            Column(
              modifier = Modifier
                .fillMaxWidth()
                .height(280.dp)
            ) {
              // Block Slot Status Banner
              Row(
                modifier = Modifier
                  .fillMaxWidth()
                  .clip(RoundedCornerShape(4.dp))
                  .background(Color(0xFF18130E))
                  .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
                  .padding(6.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
              ) {
                Text(
                  text = "Unlocked Slots: $blockedTaskSlotsCount / 3",
                  color = GameTextParchment,
                  fontSize = 11.sp,
                  fontFamily = GameFontFamily
                )
                if (blockedTaskSlotsCount < 3) {
                  val canUnlock = slayerPoints >= 50
                  Box(
                    modifier = Modifier
                      .clip(RoundedCornerShape(3.dp))
                      .background(
                        if (canUnlock) Brush.verticalGradient(listOf(Color(0xFF5C4725), Color(0xFF382A15)))
                        else Brush.verticalGradient(listOf(Color(0xFF25201A), Color(0xFF1A1612)))
                      )
                      .border(1.dp, if (canUnlock) GameGold else GameBorderStone, RoundedCornerShape(3.dp))
                      .clickable(enabled = canUnlock) { onUnlockBlockSlot() }
                      .padding(horizontal = 6.dp, vertical = 3.dp)
                  ) {
                    Text(
                      text = "+ Unlock Slot (50 Pts)",
                      color = if (canUnlock) GameYellow else GameTextMuted,
                      fontSize = 9.sp,
                      fontWeight = FontWeight.Bold,
                      fontFamily = GameFontFamily
                    )
                  }
                }
              }

              Spacer(modifier = Modifier.height(6.dp))

              Text(
                text = "Blocked monster types cannot be assigned as Slayer tasks:",
                color = GameTextMuted,
                fontSize = 9.sp,
                fontFamily = GameFontFamily
              )

              Spacer(modifier = Modifier.height(4.dp))

              LazyColumn(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(4.dp)
              ) {
                items(SlayerConfig.TASKS) { task ->
                  val isBlocked = blockedTasks.contains(task.monsterGroupId)
                  val canBlockMore = blockedTasks.size < blockedTaskSlotsCount

                  Box(
                    modifier = Modifier
                      .fillMaxWidth()
                      .clip(RoundedCornerShape(4.dp))
                      .background(if (isBlocked) Color(0xFF2C1414) else Color(0xFF18130E))
                      .border(1.dp, if (isBlocked) GameRed else GameBorderStone, RoundedCornerShape(4.dp))
                      .padding(horizontal = 8.dp, vertical = 5.dp)
                  ) {
                    Row(
                      modifier = Modifier.fillMaxWidth(),
                      horizontalArrangement = Arrangement.SpaceBetween,
                      verticalAlignment = Alignment.CenterVertically
                    ) {
                      Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(text = task.iconEmoji, fontSize = 14.sp, modifier = Modifier.padding(end = 6.dp))
                        Column {
                          Text(
                            text = task.displayName,
                            color = if (isBlocked) GameRed else GameYellow,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            fontFamily = GameFontFamily
                          )
                          Text(
                            text = "Level Req: ${task.levelReq} • Combat: ${task.combatReq}",
                            color = GameTextMuted,
                            fontSize = 8.sp,
                            fontFamily = GameFontFamily
                          )
                        }
                      }

                      Box(
                        modifier = Modifier
                          .clip(RoundedCornerShape(3.dp))
                          .background(
                            if (isBlocked) Brush.verticalGradient(listOf(Color(0xFFB71C1C), Color(0xFF7F0000)))
                            else if (canBlockMore) Brush.verticalGradient(listOf(Color(0xFF37474F), Color(0xFF212121)))
                            else Brush.verticalGradient(listOf(Color(0xFF1E1E1E), Color(0xFF141414)))
                          )
                          .border(1.dp, if (isBlocked) GameRed else GameBorderStone, RoundedCornerShape(3.dp))
                          .clickable(enabled = isBlocked || canBlockMore) {
                            onToggleBlockTask(task.monsterGroupId)
                          }
                          .padding(horizontal = 6.dp, vertical = 4.dp)
                      ) {
                        Text(
                          text = if (isBlocked) "Unblock" else if (canBlockMore) "Block Task" else "Locked",
                          color = if (isBlocked) Color.White else if (canBlockMore) GameYellow else GameTextMuted,
                          fontSize = 9.sp,
                          fontWeight = FontWeight.Bold,
                          fontFamily = GameFontFamily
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
  }
}
