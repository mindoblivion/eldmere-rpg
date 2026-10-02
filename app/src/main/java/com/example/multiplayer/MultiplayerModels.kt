package com.example.multiplayer

import com.example.data.model.OverheadPrayer
import java.util.UUID

data class OnlineWorld(
  val worldNumber: Int,
  val name: String,
  val location: String,
  val flagEmoji: String,
  val playersOnline: Int,
  val maxCapacity: Int = 2000,
  val pingMs: Int,
  val activityDescription: String,
  val isPvpWorld: Boolean = false,
  val isHighRisk: Boolean = false,
  val isTotalLevelReq: Int = 0
) {
  val populationPercent: Float
    get() = (playersOnline.toFloat() / maxCapacity.toFloat()).coerceIn(0f, 1f)
}

enum class PlayerActionState(val displayName: String, val isSkilling: Boolean = false) {
  IDLE("Idle"),
  WALKING("Walking"),
  RUNNING("Running"),
  WOODCUTTING("Chapping wood", true),
  MINING("Mining rock", true),
  FISHING("Catching fish", true),
  COOKING("Cooking food", true),
  SMELTING("Smelting bars", true),
  SMITHING("Smithing metal", true),
  COMBAT("In Combat"),
  DANCING("Dancing"),
  PRAYING("Recharging Prayer")
}

data class RemotePlayer(
  val id: String = UUID.randomUUID().toString(),
  val name: String,
  val combatLevel: Int = 126,
  val totalLevel: Int = 1850,
  val title: String = "Adventurer",
  val gender: String = "Male",
  val tileX: Float,
  val tileY: Float,
  val targetTileX: Int = tileX.toInt(),
  val targetTileY: Int = tileY.toInt(),
  val facingAngleRad: Float = 0f,
  val walkCycle: Float = 0f,
  val currentHp: Int = 99,
  val maxHp: Int = 99,
  val activePrayer: OverheadPrayer = OverheadPrayer.NONE,
  val isSkulled: Boolean = false,
  val isIronman: Boolean = false,
  val actionState: PlayerActionState = PlayerActionState.IDLE,
  // Layered gear
  val equippedWeapon: String? = "abyssal_whip_blood",
  val equippedShield: String? = "elysian_spirit_shield",
  val equippedHead: String? = "vanguard_full_helm",
  val equippedBody: String? = "vanguard_platebody",
  val equippedLegs: String? = "vanguard_platelegs",
  val equippedBoots: String? = "primordial_boots",
  val equippedGloves: String? = "ferocious_gloves",
  val equippedCape: String? = "infernal_max_cape",
  // Appearance overrides
  val skinColorHex: Long = 0xFFD7A77D,
  val hairColorHex: Long = 0xFF4A3728,
  // Overhead speech
  val lastChatText: String? = null,
  val lastChatTime: Long = 0L,
  val pingMs: Int = 32,
  val zoneId: String = "mainland"
)

enum class PlayerInteractionType(val label: String, val iconEmoji: String) {
  WALK_HERE("Walk here", "👣"),
  FOLLOW("Follow", "🏃"),
  TRADE("Trade with", "🤝"),
  EXAMINE("Inspect Gear & Stats", "🔍"),
  MESSAGE("Send Message", "💬"),
  ATTACK("Attack (PvP)", "⚔️")
}

data class TradeItemSlot(
  val itemId: String,
  val amount: Long
)

data class TradeSession(
  val otherPlayer: RemotePlayer,
  val playerOffers: List<TradeItemSlot> = emptyList(),
  val otherOffers: List<TradeItemSlot> = emptyList(),
  val isPlayerAccepted: Boolean = false,
  val isOtherAccepted: Boolean = false,
  val isFinalConfirmStage: Boolean = false
)
