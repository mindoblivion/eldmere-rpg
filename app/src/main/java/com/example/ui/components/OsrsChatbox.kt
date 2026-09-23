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
import com.example.ui.theme.DefaultOsrsTextStyle
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsDropShadow
import com.example.ui.theme.OsrsFontFamily
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsSpecOrange
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsTextStyle
import com.example.ui.theme.OsrsYellow
import com.example.ui.theme.osrsStonePanel

data class OsrsChatMessage(
  val sender: String = "",
  val message: String,
  val category: String = "All", // All, Game, Public, Private, Clan, Trade
  val rankEmoji: String = "",
  val colorHex: Long = 0xFFFFFFFF
)

@Composable
fun OsrsChatbox(
  onExecuteCommand: (String) -> Unit,
  onBroadcastMessage: (String) -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedTab by remember { mutableStateOf("All") }
  var inputQuery by remember { mutableStateOf("") }

  val chatMessages = remember {
    mutableStateListOf(
      OsrsChatMessage(
        message = "Welcome to Impact.gg (OSRS Private Server).",
        category = "Game",
        colorHex = 0xFF00E5FF
      ),
      OsrsChatMessage(
        sender = "Mod Impact",
        message = "100M NH Pure Tournament begins soon! Type ::tourny to participate.",
        category = "Clan",
        rankEmoji = "👑",
        colorHex = 0xFFFFD700
      ),
      OsrsChatMessage(
        sender = "PkGod99",
        message = "Gf mate, that 73 ags to gmaul stack was clean!",
        category = "Public",
        rankEmoji = "💀",
        colorHex = 0xFFFFFFFF
      ),
      OsrsChatMessage(
        sender = "Server",
        message = "Loot Broadcast: Torva Full Helm received from Doom! (1/350)",
        category = "Game",
        rankEmoji = "🩸",
        colorHex = 0xFFFF1744
      ),
      OsrsChatMessage(
        message = "RuneLite True Tile Indicator: ACTIVE. Game tick: 0.6s.",
        category = "Game",
        colorHex = 0xFF81C784
      )
    )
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
        OsrsChatMessage(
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
        OsrsChatMessage(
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

  Column(
    modifier = modifier
      .fillMaxWidth()
      .osrsStonePanel(borderGold = false, backgroundColor = Color(0xFF161310))
      .padding(4.dp)
  ) {
    // 1. OSRS Authentic Chat Tabs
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
            .border(1.dp, if (isSelected) OsrsBorderGold else Color.Transparent, RoundedCornerShape(2.dp))
            .clickable { selectedTab = tab }
            .padding(horizontal = 6.dp, vertical = 2.dp),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = tab,
            color = if (isSelected) OsrsYellow else OsrsTextParchment,
            fontSize = 9.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily,
            maxLines = 1,
            softWrap = false,
            style = DefaultOsrsTextStyle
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
                color = if (msg.sender == "Mod Impact") OsrsGold else if (msg.sender == "Server") OsrsRed else OsrsYellow,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily,
                style = DefaultOsrsTextStyle
              )
            }
            Text(
              text = msg.message,
              color = Color(msg.colorHex),
              fontSize = 11.sp,
              fontFamily = OsrsFontFamily,
              lineHeight = 14.sp,
              style = DefaultOsrsTextStyle
            )
          }
        }
      }
    }

    Spacer(modifier = Modifier.height(3.dp))

    // 3. Quick OSRS RSPS Command Chips
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .horizontalScroll(rememberScrollState()),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      listOf(
        "::tourny" to OsrsGold,
        "::spec" to OsrsSpecOrange,
        "::heal" to OsrsGreen,
        "::home" to OsrsCyan,
        "::empty" to OsrsRed,
        "::drops" to OsrsYellow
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
            fontFamily = OsrsFontFamily,
            style = DefaultOsrsTextStyle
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
        .border(1.dp, OsrsBorderStone, RoundedCornerShape(3.dp))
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
            color = OsrsTextMuted,
            fontSize = 11.sp,
            fontFamily = OsrsFontFamily
          )
        }
        BasicTextField(
          value = inputQuery,
          onValueChange = { inputQuery = it },
          singleLine = true,
          cursorBrush = SolidColor(OsrsYellow),
          keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
          keyboardActions = KeyboardActions(onSend = { submitMessage(inputQuery) }),
          textStyle = androidx.compose.ui.text.TextStyle(
            color = OsrsYellow,
            fontSize = 11.sp,
            fontFamily = OsrsFontFamily,
            shadow = OsrsDropShadow
          ),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("osrs_chat_input")
        )
      }

      Box(
        modifier = Modifier
          .size(22.dp)
          .clip(RoundedCornerShape(2.dp))
          .background(Color(0xFF382D1B))
          .border(1.dp, OsrsBorderGold, RoundedCornerShape(2.dp))
          .clickable { submitMessage(inputQuery) },
        contentAlignment = Alignment.Center
      ) {
        Icon(
          imageVector = Icons.Default.Send,
          contentDescription = "Send",
          tint = OsrsYellow,
          modifier = Modifier.size(12.dp)
        )
      }
    }
  }
}
