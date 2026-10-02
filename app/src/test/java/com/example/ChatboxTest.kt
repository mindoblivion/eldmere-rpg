package com.example

import com.example.ui.components.ChatChannel
import com.example.ui.components.ChatboxHeightMode
import com.example.ui.components.GameChatMessage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ChatboxTest {

  @Test
  fun testChatChannelsEnumeration() {
    val channels = ChatChannel.values()
    assertTrue("Should define at least 8 chat channels", channels.size >= 8)

    val channelNames = channels.map { it.id }
    assertTrue(channelNames.contains("All"))
    assertTrue(channelNames.contains("Game"))
    assertTrue(channelNames.contains("Public"))
    assertTrue(channelNames.contains("Private"))
    assertTrue(channelNames.contains("Clan"))
    assertTrue(channelNames.contains("Trade"))
    assertTrue(channelNames.contains("Combat"))
    assertTrue(channelNames.contains("Loot"))
  }

  @Test
  fun testChatChannelFromIdResolution() {
    assertEquals(ChatChannel.CLAN, ChatChannel.fromId("clan"))
    assertEquals(ChatChannel.CLAN, ChatChannel.fromId("CLAN"))
    assertEquals(ChatChannel.TRADE, ChatChannel.fromId("Trade"))
    assertEquals(ChatChannel.COMBAT, ChatChannel.fromId("combat"))
    assertEquals(ChatChannel.LOOT, ChatChannel.fromId("LOOT"))
    assertEquals(ChatChannel.ALL, ChatChannel.fromId("non_existent_channel"))
  }

  @Test
  fun testChatMessageModelAndChannelColor() {
    val gameMsg = GameChatMessage(
      message = "You advance a Woodcutting level to 50.",
      channel = ChatChannel.GAME
    )
    assertEquals(0xFF00E5FF, gameMsg.colorHex)
    assertEquals("Game", gameMsg.category)

    val clanMsg = GameChatMessage(
      sender = "Mod Ash",
      message = "Clan citadel opened.",
      channel = ChatChannel.CLAN,
      rankEmoji = "👑"
    )
    assertEquals(0xFF80D8FF, clanMsg.colorHex)
    assertEquals("👑", clanMsg.rankEmoji)

    val customColorMsg = GameChatMessage(
      message = "Custom golden drop notification!",
      channel = ChatChannel.LOOT,
      customColorHex = 0xFFFFD700
    )
    assertEquals(0xFFFFD700, customColorMsg.colorHex)
  }

  @Test
  fun testChannelFiltering() {
    val messages = listOf(
      GameChatMessage(message = "Welcome to Eldorath.", channel = ChatChannel.GAME),
      GameChatMessage(sender = "Player1", message = "Hello world", channel = ChatChannel.PUBLIC),
      GameChatMessage(sender = "Player2", message = "Buying whips 2M", channel = ChatChannel.TRADE),
      GameChatMessage(sender = "Player3", message = "Clan event today", channel = ChatChannel.CLAN),
      GameChatMessage(message = "You hit Giant Rat for 8 damage!", channel = ChatChannel.COMBAT),
      GameChatMessage(message = "Rare drop: Dragon spear", channel = ChatChannel.LOOT)
    )

    // All channel shows all 6 messages
    val allChannel = messages
    assertEquals(6, allChannel.size)

    // Trade filter
    val tradeMessages = messages.filter { it.channel == ChatChannel.TRADE }
    assertEquals(1, tradeMessages.size)
    assertEquals("Player2", tradeMessages.first().sender)

    // Combat filter
    val combatMessages = messages.filter { it.channel == ChatChannel.COMBAT }
    assertEquals(1, combatMessages.size)
    assertTrue(combatMessages.first().message.contains("Giant Rat"))

    // Clan filter
    val clanMessages = messages.filter { it.channel == ChatChannel.CLAN }
    assertEquals(1, clanMessages.size)
  }

  @Test
  fun testChatboxHeightModeCycle() {
    assertEquals(ChatboxHeightMode.STANDARD, ChatboxHeightMode.COMPACT.next())
    assertEquals(ChatboxHeightMode.EXPANDED, ChatboxHeightMode.STANDARD.next())
    assertEquals(ChatboxHeightMode.MAXIMIZED, ChatboxHeightMode.EXPANDED.next())
    assertEquals(ChatboxHeightMode.STANDARD, ChatboxHeightMode.MAXIMIZED.next())
  }
}
