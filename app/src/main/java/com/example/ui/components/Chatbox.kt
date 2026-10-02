package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Fullscreen
import androidx.compose.material.icons.filled.FullscreenExit
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.Dp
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
import com.example.ui.theme.GameYellow
import com.example.ui.theme.gameStonePanel
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

/**
 * Chat channels with distinct canonical colors, tags, and icons.
 */
enum class ChatChannel(
  val id: String,
  val displayName: String,
  val colorHex: Long,
  val iconEmoji: String,
  val tagPrefix: String
) {
  ALL("All", "All", 0xFFFFFFFF, "🌐", ""),
  GAME("Game", "Game", 0xFF00E5FF, "⚙️", "[Game]"),
  PUBLIC("Public", "Public", 0xFFFFFF00, "💬", "[Public]"),
  PRIVATE("Private", "Private", 0xFF00FFFF, "🔒", "[Private]"),
  CLAN("Clan", "Clan", 0xFF80D8FF, "🛡️", "[Clan]"),
  TRADE("Trade", "Trade", 0xFF81C784, "💰", "[Trade]"),
  COMBAT("Combat", "Combat", 0xFFFF5252, "⚔️", "[Combat]"),
  LOOT("Loot", "Loot", 0xFFFFD700, "✨", "[Loot]");

  companion object {
    fun fromId(id: String): ChatChannel {
      return values().find { it.id.equals(id, ignoreCase = true) } ?: ALL
    }
  }
}

/**
 * Data model representing a single chat or notification line.
 */
data class GameChatMessage(
  val id: String = UUID.randomUUID().toString(),
  val timestamp: Long = System.currentTimeMillis(),
  val sender: String = "",
  val message: String,
  val channel: ChatChannel = ChatChannel.GAME,
  val rankEmoji: String = "",
  val customColorHex: Long? = null,
  val isSystem: Boolean = false,
  val tag: String? = null
) {
  // Backwards compatibility property for existing codebase
  val category: String
    get() = channel.id

  val colorHex: Long
    get() = customColorHex ?: channel.colorHex
}

/**
 * View height expansion states for the scrollable chatbox.
 */
enum class ChatboxHeightMode(val heightDp: Dp) {
  COMPACT(48.dp),
  STANDARD(100.dp),
  EXPANDED(180.dp),
  MAXIMIZED(280.dp);

  fun next(): ChatboxHeightMode {
    return when (this) {
      COMPACT -> STANDARD
      STANDARD -> EXPANDED
      EXPANDED -> MAXIMIZED
      MAXIMIZED -> STANDARD
    }
  }
}

/**
 * Modern, rich scrollable Chatbox component with game notification feed,
 * multi-channel colored tabs, smart scrolling, unread badges, and command console.
 */
@Composable
fun ScrollableGameChatbox(
  messages: List<GameChatMessage>,
  onSendMessage: (String, ChatChannel) -> Unit,
  onExecuteCommand: (String) -> Unit,
  modifier: Modifier = Modifier,
  initialChannel: ChatChannel = ChatChannel.ALL,
  showTimestamps: Boolean = true,
  maxBufferCount: Int = 250,
  onClearChat: (() -> Unit)? = null
) {
  var selectedChannel by remember { mutableStateOf(initialChannel) }
  var inputQuery by remember { mutableStateOf("") }
  var heightMode by remember { mutableStateOf(ChatboxHeightMode.STANDARD) }
  var isAutoHidden by remember { mutableStateOf(false) }
  var showQuickCommands by remember { mutableStateOf(true) }

  val listState = rememberLazyListState()
  val coroutineScope = rememberCoroutineScope()

  // Track unread counts for non-active channels
  val unreadMap = remember { mutableStateMapOf<ChatChannel, Int>() }
  var lastSeenMessageId by remember { mutableStateOf<String?>(null) }

  // Detect when user is at bottom vs scrolled up
  val isAtBottom by remember {
    derivedStateOf {
      val layoutInfo = listState.layoutInfo
      val totalItems = layoutInfo.totalItemsCount
      if (totalItems == 0) true
      else {
        val lastVisibleItem = layoutInfo.visibleItemsInfo.lastOrNull()
        lastVisibleItem?.index == totalItems - 1
      }
    }
  }

  // Filter messages for active channel tab
  val filteredMessages = remember(selectedChannel, messages) {
    if (selectedChannel == ChatChannel.ALL) {
      messages
    } else {
      messages.filter { it.channel == selectedChannel }
    }
  }

  // Unread badge tracking on new incoming messages
  LaunchedEffect(messages.size) {
    val newest = messages.lastOrNull()
    if (newest != null && newest.id != lastSeenMessageId) {
      lastSeenMessageId = newest.id
      if (selectedChannel != ChatChannel.ALL && newest.channel != selectedChannel) {
        val currentCount = unreadMap[newest.channel] ?: 0
        unreadMap[newest.channel] = currentCount + 1
      }
    }
  }

  // Clear unread badge when switching channel tab
  LaunchedEffect(selectedChannel) {
    unreadMap[selectedChannel] = 0
  }

  // Auto-scroll to bottom on new messages ONLY if user was already near bottom
  LaunchedEffect(filteredMessages.size) {
    if (filteredMessages.isNotEmpty() && isAtBottom) {
      listState.animateScrollToItem(filteredMessages.size - 1)
    }
  }

  val timeFormatter = remember { SimpleDateFormat("HH:mm", Locale.getDefault()) }

  // Submit Handler with prefix parsing
  fun handleSubmit(raw: String) {
    val trimmed = raw.trim()
    if (trimmed.isEmpty()) return

    when {
      trimmed.startsWith("::") -> {
        // Server command
        val cmd = trimmed.substring(2).lowercase()
        onExecuteCommand(cmd)
      }
      trimmed.startsWith("/c ") || trimmed.startsWith("/clan ") -> {
        val body = trimmed.substringAfter(" ")
        onSendMessage(body, ChatChannel.CLAN)
      }
      trimmed.startsWith("/p ") || trimmed.startsWith("/pm ") || trimmed.startsWith("/w ") -> {
        val body = trimmed.substringAfter(" ")
        onSendMessage(body, ChatChannel.PRIVATE)
      }
      trimmed.startsWith("/t ") || trimmed.startsWith("/trade ") -> {
        val body = trimmed.substringAfter(" ")
        onSendMessage(body, ChatChannel.TRADE)
      }
      else -> {
        // Send under active tab (or PUBLIC if on ALL/GAME)
        val targetChannel = if (selectedChannel == ChatChannel.ALL || selectedChannel == ChatChannel.GAME) {
          ChatChannel.PUBLIC
        } else {
          selectedChannel
        }
        onSendMessage(trimmed, targetChannel)
      }
    }
    inputQuery = ""
  }

  // Collapsed Minimalist Bar Mode
  if (isAutoHidden) {
    Box(
      modifier = modifier
        .fillMaxWidth()
        .clip(RoundedCornerShape(6.dp))
        .background(Color(0xD914100C))
        .border(1.2.dp, GameBorderGold, RoundedCornerShape(6.dp))
        .clickable { isAutoHidden = false }
        .padding(horizontal = 10.dp, vertical = 6.dp),
      contentAlignment = Alignment.Center
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Row(
          horizontalArrangement = Arrangement.spacedBy(6.dp),
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text("📜", fontSize = 12.sp)
          Text(
            text = "Chat & Notifications (Tap to open)",
            color = GameYellow,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }

        // Show latest snippet
        filteredMessages.lastOrNull()?.let { last ->
          Text(
            text = last.message.take(30) + if (last.message.length > 30) "..." else "",
            color = Color(last.colorHex),
            fontSize = 10.sp,
            fontFamily = GameFontFamily,
            maxLines = 1,
            style = DefaultGameTextStyle
          )
        }
      }
    }
    return
  }

  // Full Rich Chatbox Window
  Column(
    modifier = modifier
      .fillMaxWidth()
      .clip(RoundedCornerShape(6.dp))
      .background(
        Brush.verticalGradient(
          listOf(Color(0xE61F1A14), Color(0xF2120F0C))
        )
      )
      .border(1.5.dp, GameBorderGold, RoundedCornerShape(6.dp))
      .border(0.5.dp, GameBorderStone, RoundedCornerShape(5.dp))
      .padding(4.dp)
      .testTag("scrollable_game_chatbox")
  ) {
    // 1. Top Bar: Header, Channel Pill Tabs & Size Controls
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF261F18), RoundedCornerShape(4.dp))
        .padding(horizontal = 4.dp, vertical = 2.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      // Channel Filter Tabs with Unread Counters
      Row(
        modifier = Modifier
          .weight(1f)
          .horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(2.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        ChatChannel.values().forEach { channel ->
          val isSelected = selectedChannel == channel
          val unread = unreadMap[channel] ?: 0

          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(3.dp))
              .background(
                if (isSelected) Brush.verticalGradient(
                  listOf(Color(0xFF5C4725), Color(0xFF382A15))
                ) else Brush.verticalGradient(
                  listOf(Color(0xFF1E1812), Color(0xFF14100C))
                )
              )
              .border(
                1.dp,
                if (isSelected) GameYellow else Color(channel.colorHex).copy(alpha = 0.35f),
                RoundedCornerShape(3.dp)
              )
              .clickable { selectedChannel = channel }
              .padding(horizontal = 6.dp, vertical = 3.dp),
            contentAlignment = Alignment.Center
          ) {
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(3.dp)
            ) {
              Text(
                text = channel.displayName,
                color = if (isSelected) GameYellow else Color(channel.colorHex),
                fontSize = 9.sp,
                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )

              // Unread Badge
              if (unread > 0 && !isSelected) {
                Box(
                  modifier = Modifier
                    .clip(CircleShape)
                    .background(GameRed)
                    .padding(horizontal = 3.dp, vertical = 0.5.dp),
                  contentAlignment = Alignment.Center
                ) {
                  Text(
                    text = if (unread > 99) "99+" else "$unread",
                    color = Color.White,
                    fontSize = 7.sp,
                    fontWeight = FontWeight.Bold
                  )
                }
              }
            }
          }
        }
      }

      Spacer(modifier = Modifier.width(4.dp))

      // Action & Sizing Controls
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(2.dp)
      ) {
        // Toggle Height Cycle
        Box(
          modifier = Modifier
            .size(20.dp)
            .clip(RoundedCornerShape(2.dp))
            .background(Color(0xFF382F25))
            .clickable { heightMode = heightMode.next() },
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = when (heightMode) {
              ChatboxHeightMode.COMPACT -> Icons.Default.ExpandMore
              ChatboxHeightMode.STANDARD -> Icons.Default.ExpandLess
              ChatboxHeightMode.EXPANDED -> Icons.Default.Fullscreen
              ChatboxHeightMode.MAXIMIZED -> Icons.Default.FullscreenExit
            },
            contentDescription = "Resize Chat Window",
            tint = GameYellow,
            modifier = Modifier.size(13.dp)
          )
        }

        // Minimize / Hide Button
        Box(
          modifier = Modifier
            .size(20.dp)
            .clip(RoundedCornerShape(2.dp))
            .background(Color(0xFF382F25))
            .clickable { isAutoHidden = true },
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = Icons.Default.Close,
            contentDescription = "Minimize Chat",
            tint = Color(0xFFFF8A80),
            modifier = Modifier.size(13.dp)
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(2.dp))

    // 2. Scrollable Messages Body with Auto-Scroll Control
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .height(heightMode.heightDp)
        .background(Color(0xFF0D0B08), RoundedCornerShape(3.dp))
        .border(1.dp, Color(0xFF282119), RoundedCornerShape(3.dp))
        .padding(horizontal = 6.dp, vertical = 4.dp)
    ) {
      if (filteredMessages.isEmpty()) {
        Box(
          modifier = Modifier.fillMaxSize(),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = "No messages in ${selectedChannel.displayName} channel.",
            color = GameTextMuted,
            fontSize = 10.sp,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      } else {
        LazyColumn(
          state = listState,
          modifier = Modifier
            .fillMaxSize()
            .testTag("chat_messages_lazy_column"),
          verticalArrangement = Arrangement.spacedBy(2.5.dp)
        ) {
          items(
            items = filteredMessages,
            key = { it.id }
          ) { msg ->
            ChatMessageRow(
              message = msg,
              showTimestamp = showTimestamps,
              timeFormatter = timeFormatter,
              onSenderClick = { sender ->
                inputQuery = "/p $sender "
              }
            )
          }
        }
      }

      // "Scroll to Bottom" Floating Pill when scrolled up
      androidx.compose.animation.AnimatedVisibility(
        visible = !isAtBottom && filteredMessages.isNotEmpty(),
        enter = fadeIn() + slideInVertically { it / 2 },
        exit = fadeOut() + slideOutVertically { it / 2 },
        modifier = Modifier
          .align(Alignment.BottomCenter)
          .padding(bottom = 2.dp)
      ) {
        Box(
          modifier = Modifier
            .clip(RoundedCornerShape(12.dp))
            .background(Brush.horizontalGradient(listOf(Color(0xFF5C4725), Color(0xFF382A15))))
            .border(1.dp, GameYellow, RoundedCornerShape(12.dp))
            .clickable {
              coroutineScope.launch {
                listState.animateScrollToItem(filteredMessages.size - 1)
              }
            }
            .padding(horizontal = 8.dp, vertical = 2.dp),
          contentAlignment = Alignment.Center
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(3.dp)
          ) {
            Icon(
              imageVector = Icons.Default.ArrowDownward,
              contentDescription = "Scroll down",
              tint = GameYellow,
              modifier = Modifier.size(11.dp)
            )
            Text(
              text = "New messages",
              color = GameYellow,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }
        }
      }
    }

    Spacer(modifier = Modifier.height(2.dp))

    // 3. Quick-Command Action Chips (Toggleable)
    if (showQuickCommands) {
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(3.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        val quickCommands = listOf(
          "::tourny" to GameGold,
          "::spec" to GameSpecOrange,
          "::heal" to GameGreen,
          "::home" to GameCyan,
          "::drops" to GameYellow,
          "::ge" to Color(0xFFFFD700),
          "::empty" to GameRed,
          "::wiki" to Color(0xFF80D8FF)
        )

        quickCommands.forEach { (cmd, col) ->
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(3.dp))
              .background(Color(0xFF1E1914))
              .border(0.8.dp, col.copy(alpha = 0.6f), RoundedCornerShape(3.dp))
              .clickable { handleSubmit(cmd) }
              .padding(horizontal = 5.dp, vertical = 1.5.dp)
          ) {
            Text(
              text = cmd,
              color = col,
              fontSize = 8.5.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
          }
        }
      }
      Spacer(modifier = Modifier.height(2.dp))
    }

    // 4. Command / Message Input Bar
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF17130F), RoundedCornerShape(3.dp))
        .border(1.dp, GameBorderStone, RoundedCornerShape(3.dp))
        .padding(horizontal = 6.dp, vertical = 3.dp),
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = selectedChannel.iconEmoji,
        fontSize = 11.sp,
        modifier = Modifier.padding(end = 4.dp)
      )

      Box(modifier = Modifier.weight(1f)) {
        if (inputQuery.isEmpty()) {
          Text(
            text = when (selectedChannel) {
              ChatChannel.CLAN -> "Send clan message (/c ...)"
              ChatChannel.PRIVATE -> "Send private message (/p [user] ...)"
              ChatChannel.TRADE -> "Send trade offer (/t ...)"
              else -> "Type message or ::command (e.g. ::spec / ::home)"
            },
            color = GameTextMuted,
            fontSize = 10.sp,
            fontFamily = GameFontFamily
          )
        }

        BasicTextField(
          value = inputQuery,
          onValueChange = { inputQuery = it },
          singleLine = true,
          cursorBrush = SolidColor(GameYellow),
          keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
          keyboardActions = KeyboardActions(onSend = { handleSubmit(inputQuery) }),
          textStyle = TextStyle(
            color = Color(selectedChannel.colorHex),
            fontSize = 10.5.sp,
            fontFamily = GameFontFamily,
            shadow = GameDropShadow
          ),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("chat_input_text_field")
        )
      }

      if (inputQuery.isNotEmpty()) {
        IconButton(
          onClick = { inputQuery = "" },
          modifier = Modifier.size(20.dp)
        ) {
          Icon(
            imageVector = Icons.Default.Clear,
            contentDescription = "Clear",
            tint = GameTextMuted,
            modifier = Modifier.size(12.dp)
          )
        }
      }

      Box(
        modifier = Modifier
          .size(22.dp)
          .clip(RoundedCornerShape(3.dp))
          .background(Color(0xFF382A15))
          .border(1.dp, GameBorderGold, RoundedCornerShape(3.dp))
          .clickable { handleSubmit(inputQuery) },
        contentAlignment = Alignment.Center
      ) {
        Icon(
          imageVector = Icons.AutoMirrored.Filled.Send,
          contentDescription = "Send Message",
          tint = GameYellow,
          modifier = Modifier.size(12.dp)
        )
      }
    }
  }
}

/**
 * Individual chat message line with channel badges, timestamps, rank emojis, and colors.
 */
@Composable
private fun ChatMessageRow(
  message: GameChatMessage,
  showTimestamp: Boolean,
  timeFormatter: SimpleDateFormat,
  onSenderClick: (String) -> Unit
) {
  Row(
    verticalAlignment = Alignment.CenterVertically,
    modifier = Modifier.fillMaxWidth()
  ) {
    // Optional Timestamp
    if (showTimestamp) {
      Text(
        text = "[${timeFormatter.format(Date(message.timestamp))}] ",
        color = Color(0xFF78909C),
        fontSize = 9.sp,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }

    // Rank / Channel Badge
    if (message.rankEmoji.isNotEmpty()) {
      Text(
        text = message.rankEmoji,
        fontSize = 9.5.sp,
        modifier = Modifier.padding(end = 2.5.dp)
      )
    } else if (message.channel != ChatChannel.ALL && message.channel != ChatChannel.PUBLIC) {
      Text(
        text = message.channel.tagPrefix + " ",
        color = Color(message.channel.colorHex).copy(alpha = 0.85f),
        fontSize = 9.5.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }

    // Sender Label (Clickable for quick whisper)
    if (message.sender.isNotEmpty()) {
      Text(
        text = "${message.sender}: ",
        color = when {
          message.sender == "Server" -> GameRed
          message.sender == "Mod Eldorath" || message.sender.startsWith("Mod ") -> GameGold
          message.sender == "You" -> GameCyan
          else -> GameYellow
        },
        fontSize = 10.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle,
        modifier = Modifier.clickable { onSenderClick(message.sender) }
      )
    }

    // Message Body with Channel Color
    Text(
      text = message.message,
      color = Color(message.colorHex),
      fontSize = 10.sp,
      fontFamily = GameFontFamily,
      lineHeight = 13.sp,
      style = DefaultGameTextStyle
    )
  }
}

/**
 * Standalone Drop-in Chatbox wrapper maintaining full backwards compatibility.
 */
@Composable
fun Chatbox(
  onExecuteCommand: (String) -> Unit,
  onBroadcastMessage: (String) -> Unit,
  isMoving: Boolean = false,
  modifier: Modifier = Modifier
) {
  val chatMessages = remember {
    mutableStateListOf(
      GameChatMessage(
        message = "Welcome to TileWorld RPG in the realm of Eldorath.",
        channel = ChatChannel.GAME,
        customColorHex = 0xFF00E5FF
      ),
      GameChatMessage(
        sender = "Developer Ash",
        message = "100M Outlands Tournament begins soon! Type ::tourny to participate.",
        channel = ChatChannel.CLAN,
        rankEmoji = "👑",
        customColorHex = 0xFFFFD700
      ),
      GameChatMessage(
        sender = "PkGod99",
        message = "Gf mate, that 73 ags to gmaul stack was clean!",
        channel = ChatChannel.PUBLIC,
        rankEmoji = "💀",
        customColorHex = 0xFFFFFF00
      ),
      GameChatMessage(
        sender = "MerchKing",
        message = "Buying all raw sharks 1.2k ea! W302 Valtoria Square",
        channel = ChatChannel.TRADE,
        rankEmoji = "💰",
        customColorHex = 0xFF81C784
      )
    )
  }

  // Cap message buffer
  LaunchedEffect(chatMessages.size) {
    while (chatMessages.size > 250) {
      chatMessages.removeAt(0)
    }
  }

  ScrollableGameChatbox(
    messages = chatMessages,
    onSendMessage = { text, channel ->
      val (sender, rank) = when (channel) {
        ChatChannel.CLAN -> "You" to "🛡️"
        ChatChannel.TRADE -> "You" to "💰"
        ChatChannel.PRIVATE -> "You" to "🔒"
        else -> "You" to "⭐"
      }
      chatMessages.add(
        GameChatMessage(
          sender = sender,
          message = text,
          channel = channel,
          rankEmoji = rank
        )
      )
      onBroadcastMessage("[${channel.displayName}] $text")
    },
    onExecuteCommand = { cmd ->
      onExecuteCommand(cmd)
      chatMessages.add(
        GameChatMessage(
          message = "Executed command: ::$cmd",
          channel = ChatChannel.GAME,
          customColorHex = 0xFF00E5FF
        )
      )
    },
    modifier = modifier
  )
}
