package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameDropShadow
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameSpecOrange
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameTextStyle
import com.example.ui.theme.GameYellow
import com.example.ui.theme.gameStonePanel

data class GameChatMessage(
  val sender: String = "",
  val message: String,
  val category: String = "All", // All, Game, Public, Private, Clan, Trade
  val rankEmoji: String = "",
  val colorHex: Long = 0xFFFFFFFF
)

@Composable
fun Chatbox(
  onExecuteCommand: (String) -> Unit,
  onBroadcastMessage: (String) -> Unit,
  isMoving: Boolean = false,
  modifier: Modifier = Modifier
) {
  var selectedTab by remember { mutableStateOf("All") }
  var inputQuery by remember { mutableStateOf("") }
  var isChatAutoHidden by remember { mutableStateOf(false) }

  val chatMessages = remember {
    mutableStateListOf(
      GameChatMessage(
        message = "Welcome to TileWorld RPG.",
        category = "Game",
        colorHex = 0xFF00E5FF
      ),
      GameChatMessage(
        sender = "Developer Ash",
        message = "100M Outlands Tournament begins soon! Type ::tourny to participate.",
        category = "Clan",
        rankEmoji = "👑",
        colorHex = 0xFFFFD700
      ),
      GameChatMessage(
        sender = "PkGod99",
        message = "Gf mate, that 73 ags to gmaul stack was clean!",
        category = "Public",
        rankEmoji = "💀",
        colorHex = 0xFFFFFF00
      )
    )
  }

  // Cap message buffer at 200 lines max
  LaunchedEffect(chatMessages.size) {
    while (chatMessages.size > 200) {
      chatMessages.removeAt(0)
    }
  }

  // Auto-hide chat after 10 seconds of continuous player movement
  LaunchedEffect(isMoving) {
    if (isMoving) {
      kotlinx.coroutines.delay(10_000L)
      if (isMoving) {
        isChatAutoHidden = true
      }
    }
  }

  val scrollState = rememberLazyListState()
  LaunchedEffect(chatMessages.size) {
    if (chatMessages.isNotEmpty()) {
      scrollState.animateScrollToItem(chatMessages.size - 1)
    }
  }

  fun submitMessage(rawText: String) {
    val trimmed = rawText.trim()
    if (trimmed.isEmpty()) return

    if (trimmed.startsWith("::")) {
      // Command execution
      val command = trimmed.substring(2).lowercase()
      onExecuteCommand(command)
      chatMessages.add(
        GameChatMessage(
          message = "Executed command: $trimmed",
          category = "Game",
          colorHex = 0xFF00E5FF
        )
      )
    } else {
      val (cat, col, rk) = when (selectedTab) {
        "Clan" -> Triple("Clan", 0xFF00E5FF, "🛡️")
        "Trade" -> Triple("Trade", 0xFF81C784, "💰")
        "Private" -> Triple("Private", 0xFF00FFFF, "🔒")
        else -> Triple("Public", 0xFFFFFF00, "⭐")
      }
      chatMessages.add(
        GameChatMessage(
          sender = "You",
          message = trimmed,
          category = cat,
          rankEmoji = rk,
          colorHex = col
        )
      )
      onBroadcastMessage("[$cat] $trimmed")
    }
    inputQuery = ""
  }

  if (isChatAutoHidden) {
    Box(
      modifier = modifier
        .fillMaxWidth()
        .background(Color(0xD9161310), RoundedCornerShape(4.dp))
        .border(1.dp, GameBorderGold, RoundedCornerShape(4.dp))
        .clickable { isChatAutoHidden = false }
        .padding(horizontal = 8.dp, vertical = 4.dp),
      contentAlignment = Alignment.Center
    ) {
      Text(
        text = "💬 Tap to show chat",
        color = GameYellow,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }
    return
  }

  Column(
    modifier = modifier
      .fillMaxWidth()
      .gameStonePanel(borderGold = false, backgroundColor = Color(0xFF161310))
      .padding(4.dp)
  ) {
    // 1. Classic Authentic Chat Tabs
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF241F19), RoundedCornerShape(3.dp))
        .border(1.dp, Color(0xFF3B3227), RoundedCornerShape(3.dp))
        .horizontalScroll(rememberScrollState())
        .padding(2.dp),
      horizontalArrangement = Arrangement.spacedBy(2.dp),
      verticalAlignment = Alignment.CenterVertically
    ) {
      listOf("All", "Game", "Public", "Private", "Clan", "Trade").forEach { tab ->
        val isSelected = selectedTab == tab
        Box(
          modifier = Modifier
            .clip(RoundedCornerShape(2.dp))
            .background(if (isSelected) Color(0xFF4A3A22) else Color.Transparent)
            .border(1.dp, if (isSelected) GameBorderGold else Color.Transparent, RoundedCornerShape(2.dp))
            .clickable { selectedTab = tab }
            .padding(horizontal = 6.dp, vertical = 2.dp),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = tab,
            color = if (isSelected) GameYellow else GameTextParchment,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            maxLines = 1,
            softWrap = false,
            style = DefaultGameTextStyle
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(3.dp))

    // 2. Chat Log Messages View
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .height(72.dp)
        .background(Color(0xFF0F0D0A), RoundedCornerShape(2.dp))
        .border(1.dp, Color(0xFF2E271F), RoundedCornerShape(2.dp))
        .padding(4.dp)
    ) {
      val filteredMessages = remember(selectedTab, chatMessages.size) {
        if (selectedTab == "All") chatMessages else chatMessages.filter { it.category == selectedTab }
      }

      LazyColumn(
        state = scrollState,
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(2.dp)
      ) {
        items(filteredMessages) { msg ->
          Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth()
          ) {
            if (msg.rankEmoji.isNotEmpty()) {
              Text(
                text = msg.rankEmoji,
                fontSize = 10.sp,
                modifier = Modifier.padding(end = 3.dp)
              )
            }
            if (msg.sender.isNotEmpty()) {
              Text(
                text = "${msg.sender}: ",
                color = if (msg.sender == "Mod Impact") GameGold else if (msg.sender == "Server") GameRed else GameYellow,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }
            Text(
              text = msg.message,
              color = Color(msg.colorHex),
              fontSize = 11.sp,
              fontFamily = GameFontFamily,
              lineHeight = 14.sp,
              style = DefaultGameTextStyle
            )
          }
        }
      }
    }

    Spacer(modifier = Modifier.height(3.dp))

    // 3. Quick Classic RSPS Command Chips
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .horizontalScroll(rememberScrollState()),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      listOf(
        "::tourny" to GameGold,
        "::spec" to GameSpecOrange,
        "::heal" to GameGreen,
        "::home" to GameCyan,
        "::empty" to GameRed,
        "::drops" to GameYellow
      ).forEach { (cmd, col) ->
        Box(
          modifier = Modifier
            .clip(RoundedCornerShape(3.dp))
            .background(Color(0xFF221C16))
            .border(1.dp, col.copy(alpha = 0.6f), RoundedCornerShape(3.dp))
            .clickable { submitMessage(cmd) }
            .padding(horizontal = 6.dp, vertical = 2.dp)
        ) {
          Text(
            text = cmd,
            color = col,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(3.dp))

    // 4. Command / Chat Input Field
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF1B1713), RoundedCornerShape(3.dp))
        .border(1.dp, GameBorderStone, RoundedCornerShape(3.dp))
        .padding(horizontal = 6.dp, vertical = 4.dp),
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "💬",
        fontSize = 11.sp,
        modifier = Modifier.padding(end = 4.dp)
      )

      Box(modifier = Modifier.weight(1f)) {
        if (inputQuery.isEmpty()) {
          Text(
            text = "Press enter to chat or type ::tourny / ::spec",
            color = GameTextMuted,
            fontSize = 11.sp,
            fontFamily = GameFontFamily
          )
        }
        BasicTextField(
          value = inputQuery,
          onValueChange = { inputQuery = it },
          singleLine = true,
          cursorBrush = SolidColor(GameYellow),
          keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
          keyboardActions = KeyboardActions(onSend = { submitMessage(inputQuery) }),
          textStyle = androidx.compose.ui.text.TextStyle(
            color = GameYellow,
            fontSize = 11.sp,
            fontFamily = GameFontFamily,
            shadow = GameDropShadow
          ),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("game_chat_input")
        )
      }

      Box(
        modifier = Modifier
          .size(22.dp)
          .clip(RoundedCornerShape(2.dp))
          .background(Color(0xFF382D1B))
          .border(1.dp, GameBorderGold, RoundedCornerShape(2.dp))
          .clickable { submitMessage(inputQuery) },
        contentAlignment = Alignment.Center
      ) {
        Icon(
          imageVector = Icons.Default.Send,
          contentDescription = "Send",
          tint = GameYellow,
          modifier = Modifier.size(12.dp)
        )
      }
    }
  }
}
