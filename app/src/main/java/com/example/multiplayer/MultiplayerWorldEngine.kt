package com.example.multiplayer

import com.example.data.model.UnifiedWorld
import com.example.ui.components.ChatChannel
import com.example.ui.components.GameChatMessage
import com.example.data.model.OverheadPrayer
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

object MultiplayerWorldEngine {
  private val scope = CoroutineScope(Dispatchers.Default + SupervisorJob())
  private var tickJob: Job? = null

  // Worlds Catalogue
  val WORLDS = listOf(
    OnlineWorld(301, "World 301", "United States", "🇺🇸", 1642, 2000, 24, "Free-to-play Central Hub"),
    OnlineWorld(302, "World 302", "United Kingdom", "🇬🇧", 1998, 2000, 38, "Grand Market Trade Hub (High Pop)"),
    OnlineWorld(365, "World 365", "Germany", "🇩🇪", 940, 2000, 42, "High Risk PvP & Outlands Raids", isPvpWorld = true, isHighRisk = true),
    OnlineWorld(420, "World 420", "Australia", "🇦🇺", 1210, 2000, 75, "Total 1500+ Skilling & Slayer", isTotalLevelReq = 1500),
    OnlineWorld(492, "World 492", "United States", "🇺🇸", 1450, 2000, 18, "Starter Isle & Novice Training")
  )

  private val _activeWorld = MutableStateFlow(WORLDS[1]) // Default W302
  val activeWorld: StateFlow<OnlineWorld> = _activeWorld.asStateFlow()

  private val _isConnected = MutableStateFlow(true)
  val isConnected: StateFlow<Boolean> = _isConnected.asStateFlow()

  private val _pingMs = MutableStateFlow(32)
  val pingMs: StateFlow<Int> = _pingMs.asStateFlow()

  private val _remotePlayers = MutableStateFlow<List<RemotePlayer>>(emptyList())
  val remotePlayers: StateFlow<List<RemotePlayer>> = _remotePlayers.asStateFlow()

  private val _chatBroadcastEvents = MutableSharedFlow<GameChatMessage>(extraBufferCapacity = 64)
  val chatBroadcastEvents: SharedFlow<GameChatMessage> = _chatBroadcastEvents.asSharedFlow()

  // Local player presence snapshot
  private var localPlayerTileX = 50f
  private var localPlayerTileY = 22f
  private var localPlayerZone = "mainland"
  private var localPlayerName = "You"

  init {
    seedInitialWorldPopulation()
    startNetworkTickLoop()
  }

  fun switchWorld(worldNumber: Int) {
    val target = WORLDS.find { it.worldNumber == worldNumber } ?: return
    scope.launch {
      _isConnected.value = false
      _activeWorld.value = target
      delay(400) // Brief hop transition
      _pingMs.value = target.pingMs + Random.nextInt(-3, 4)
      _isConnected.value = true
      seedInitialWorldPopulation()
    }
  }

  fun updateLocalPlayerPosition(tileX: Float, tileY: Float, zoneId: String, name: String) {
    localPlayerTileX = tileX
    localPlayerTileY = tileY
    localPlayerZone = zoneId
    localPlayerName = name
  }

  fun broadcastLocalSpeech(text: String, channel: ChatChannel) {
    scope.launch {
      _chatBroadcastEvents.emit(
        GameChatMessage(
          sender = localPlayerName,
          message = text,
          channel = channel,
          rankEmoji = "⭐"
        )
      )
    }
  }

  private fun startNetworkTickLoop() {
    tickJob?.cancel()
    tickJob = scope.launch {
      var tickCount = 0L
      while (isActive) {
        delay(600L) // 600ms game tick rate
        tickCount++

        val currentList = _remotePlayers.value.toMutableList()

        // 1. Move and update players
        for (i in currentList.indices) {
          val p = currentList[i]

          // Random roaming movement or skilling state transitions
          val isMoving = p.tileX.toInt() != p.targetTileX || p.tileY.toInt() != p.targetTileY
          var newX = p.tileX
          var newY = p.tileY
          var newWalkCycle = p.walkCycle
          var newAction = p.actionState
          var newTargetX = p.targetTileX
          var newTargetY = p.targetTileY
          var newFacing = p.facingAngleRad

          if (isMoving) {
            val dx = p.targetTileX - p.tileX
            val dy = p.targetTileY - p.tileY
            val dist = sqrt(dx * dx + dy * dy)

            if (dist > 0.1f) {
              val speed = 0.5f // Tiles per tick
              newX += (dx / dist) * speed.coerceAtMost(dist)
              newY += (dy / dist) * speed.coerceAtMost(dist)
              newFacing = atan2(dy.toDouble(), dx.toDouble()).toFloat()
              newWalkCycle = (p.walkCycle + 0.25f) % 1.0f
              newAction = PlayerActionState.WALKING
            } else {
              newX = p.targetTileX.toFloat()
              newY = p.targetTileY.toFloat()
              newWalkCycle = 0f
              newAction = PlayerActionState.IDLE
            }
          } else {
            // Idle behavior: randomly wander within local cluster or skill
            if (Random.nextFloat() < 0.15f) {
              val wanderRadius = 3
              val anchorX = getAnchorX(p.name)
              val anchorY = getAnchorY(p.name)
              newTargetX = (anchorX + Random.nextInt(-wanderRadius, wanderRadius + 1)).coerceIn(1, 98)
              newTargetY = (anchorY + Random.nextInt(-wanderRadius, wanderRadius + 1)).coerceIn(1, 98)
            } else if (Random.nextFloat() < 0.08f) {
              // Perform skilling / social animation
              newAction = when (Random.nextInt(5)) {
                0 -> PlayerActionState.WOODCUTTING
                1 -> PlayerActionState.FISHING
                2 -> PlayerActionState.MINING
                3 -> PlayerActionState.DANCING
                else -> PlayerActionState.IDLE
              }
            }
          }

          // Random ambient chat broadcast from nearby players
          var newChatText = p.lastChatText
          var newChatTime = p.lastChatTime
          if (Random.nextFloat() < 0.035f && isNearLocalPlayer(p.tileX, p.tileY, p.zoneId)) {
            val chatLine = getRandomPlayerChat(p.name, p.zoneId)
            newChatText = chatLine
            newChatTime = System.currentTimeMillis()

            val channel = if (chatLine.startsWith("[Clan]")) ChatChannel.CLAN
            else if (chatLine.startsWith("[Trade]")) ChatChannel.TRADE
            else ChatChannel.PUBLIC

            _chatBroadcastEvents.emit(
              GameChatMessage(
                sender = p.name,
                message = chatLine.replace(Regex("^\\[(Clan|Trade)\\]\\s*"), ""),
                channel = channel,
                rankEmoji = getRankEmoji(p.title)
              )
            )
          }

          // Expire overhead chat bubble after 5 seconds
          if (newChatText != null && System.currentTimeMillis() - newChatTime > 5000L) {
            newChatText = null
          }

          currentList[i] = p.copy(
            tileX = newX,
            tileY = newY,
            targetTileX = newTargetX,
            targetTileY = newTargetY,
            facingAngleRad = newFacing,
            walkCycle = newWalkCycle,
            actionState = newAction,
            lastChatText = newChatText,
            lastChatTime = newChatTime
          )
        }

        _remotePlayers.value = currentList
      }
    }
  }

  private fun isNearLocalPlayer(x: Float, y: Float, zone: String): Boolean {
    if (zone != localPlayerZone) return false
    val dx = abs(x - localPlayerTileX)
    val dy = abs(y - localPlayerTileY)
    return dx <= 20 && dy <= 20
  }

  private fun abs(f: Float): Float = kotlin.math.abs(f)

  private fun seedInitialWorldPopulation() {
    val list = mutableListOf<RemotePlayer>()

    // 1. Grand Exchange Hub Crowd (50, 22)
    val geAdventurers = listOf(
      Triple("MerchKing99", "Grandmaster Merchant", 126),
      Triple("FlipGod_Eldorath", "High Roller", 118),
      Triple("WhipMaster_PvP", "Gladiator", 122),
      Triple("DragonClawGuy", "Wilderness Legend", 120),
      Triple("ElysianTank", "Boss Hunter", 126),
      Triple("BankStanderPro", "Fashionista", 99),
      Triple("ManiteScimmyBro", "Ironman Champion", 104),
      Triple("GoldBuyer302", "Trader", 88),
      Triple("ZamorakMage", "Battlemage", 115),
      Triple("SlayerAddict", "Slayer Master", 124)
    )

    geAdventurers.forEachIndexed { idx, (name, title, cb) ->
      list.add(
        RemotePlayer(
          name = name,
          combatLevel = cb,
          totalLevel = 1700 + idx * 25,
          title = title,
          tileX = (48 + (idx % 4) * 2 + Random.nextFloat()).toFloat(),
          tileY = (20 + (idx / 4) * 2 + Random.nextFloat()).toFloat(),
          equippedWeapon = if (idx % 2 == 0) "abyssal_whip_blood" else "armadyl_godsword",
          equippedShield = if (idx % 3 == 0) "elysian_spirit_shield" else "dragon_defender",
          equippedHead = if (idx % 2 == 0) "vanguard_full_helm" else "serpentine_helm",
          equippedBody = "bandos_chestplate",
          equippedLegs = "bandos_tassets",
          equippedCape = if (idx % 2 == 0) "infernal_max_cape" else "fire_cape",
          equippedBoots = "primordial_boots",
          activePrayer = if (idx == 0) OverheadPrayer.PROTECT_MELEE else OverheadPrayer.NONE,
          zoneId = "mainland"
        )
      )
    }

    // 2. Aethelgard / Oakhaven Woodcutters & Adventurers (55, 58)
    val lumbPlayers = listOf(
      Triple("WoodcutLegend", "Master Lumberjack", 85),
      Triple("AxeSlinger", "Woodcutter", 62),
      Triple("Firemaker99", "Pyromancer", 94),
      Triple("IronmanChad", "Hardcore Ironman", 108),
      Triple("CowKiller2007", "Novice Brawler", 45)
    )

    lumbPlayers.forEachIndexed { idx, (name, title, cb) ->
      list.add(
        RemotePlayer(
          name = name,
          combatLevel = cb,
          totalLevel = 1200 + idx * 40,
          title = title,
          tileX = (53 + idx * 2).toFloat(),
          tileY = (57 + (idx % 2) * 2).toFloat(),
          actionState = PlayerActionState.WOODCUTTING,
          equippedWeapon = "dragon_axe",
          equippedHead = "robin_hood_hat",
          equippedBody = "ranger_tunic",
          equippedLegs = "black_dhide_chaps",
          equippedCape = "woodcutting_skillcape",
          isIronman = name.contains("Ironman"),
          zoneId = "mainland"
        )
      )
    }

    // 3. Mistport & Stargazer Fishermen (14, 40)
    val cathPlayers = listOf(
      Triple("SharkHarvester", "Master Angler", 102),
      Triple("FishLover99", "Deep Sea Fisher", 91),
      Triple("FlaxFarmer_x", "Craftsman", 77),
      Triple("BaitMaster", "Fisherman", 83)
    )

    cathPlayers.forEachIndexed { idx, (name, title, cb) ->
      list.add(
        RemotePlayer(
          name = name,
          combatLevel = cb,
          totalLevel = 1400 + idx * 50,
          title = title,
          tileX = (12 + idx * 2).toFloat(),
          tileY = (39 + (idx % 2)).toFloat(),
          actionState = PlayerActionState.FISHING,
          equippedWeapon = "small_fishing_net",
          equippedCape = "fishing_skillcape",
          zoneId = "mainland"
        )
      )
    }

    // 4. Ravenspire / Outlands PKers (45, 12 to 48, 5)
    val pkers = listOf(
      Triple("Elvemage_Pk", "Wilderness Slayer", 126),
      Triple("PkGod73_Dds", "Pure PKer", 88),
      Triple("IceBarrageMax", "Ancient Mage", 115),
      Triple("SpecAndRun", "Bounty Hunter", 105),
      Triple("TorvaWrecker", "High Risk Fighter", 126)
    )

    pkers.forEachIndexed { idx, (name, title, cb) ->
      list.add(
        RemotePlayer(
          name = name,
          combatLevel = cb,
          totalLevel = 1600 + idx * 30,
          title = title,
          tileX = (43 + idx * 2).toFloat(),
          tileY = (11 + (idx % 3)).toFloat(),
          equippedWeapon = "armadyl_godsword",
          equippedShield = "dragon_defender",
          equippedHead = "torva_full_helm",
          equippedBody = "torva_platebody",
          equippedLegs = "torva_platelegs",
          equippedCape = "infernal_max_cape",
          isSkulled = true,
          activePrayer = OverheadPrayer.SMITE,
          actionState = PlayerActionState.COMBAT,
          zoneId = "mainland"
        )
      )
    }

    // 5. Starter Isle Novices (9, 12)
    val starterIsleNovices = listOf(
      Triple("TutorialBuddy", "Recruit", 3),
      Triple("NoviceExile", "Apprentice", 5),
      Triple("ManiteRookie", "Novice", 4)
    )

    starterIsleNovices.forEachIndexed { idx, (name, title, cb) ->
      list.add(
        RemotePlayer(
          name = name,
          combatLevel = cb,
          totalLevel = 45 + idx * 5,
          title = title,
          tileX = (8 + idx * 2).toFloat(),
          tileY = (11 + idx).toFloat(),
          equippedWeapon = "bronze_sword",
          equippedShield = "wooden_shield",
          equippedHead = null,
          equippedBody = null,
          equippedLegs = null,
          equippedCape = null,
          zoneId = "starter_isle"
        )
      )
    }

    _remotePlayers.value = list
  }

  private fun getAnchorX(name: String): Int {
    return when {
      name.contains("Merch") || name.contains("Flip") || name.contains("Whip") || name.contains("Bank") || name.contains("Trade") || name.contains("Slayer") -> 50
      name.contains("Woodcut") || name.contains("Axe") || name.contains("Cow") || name.contains("Fire") -> 55
      name.contains("Fish") || name.contains("Shark") || name.contains("Flax") -> 14
      name.contains("Pk") || name.contains("Barrage") || name.contains("Torva") -> 45
      name.contains("Tutorial") || name.contains("Novice") || name.contains("Rookie") -> 9
      else -> 50
    }
  }

  private fun getAnchorY(name: String): Int {
    return when {
      name.contains("Merch") || name.contains("Flip") || name.contains("Whip") || name.contains("Bank") || name.contains("Trade") || name.contains("Slayer") -> 22
      name.contains("Woodcut") || name.contains("Axe") || name.contains("Cow") || name.contains("Fire") -> 58
      name.contains("Fish") || name.contains("Shark") || name.contains("Flax") -> 40
      name.contains("Pk") || name.contains("Barrage") || name.contains("Torva") -> 12
      name.contains("Tutorial") || name.contains("Novice") || name.contains("Rookie") -> 12
      else -> 22
    }
  }

  private fun getRandomPlayerChat(name: String, zone: String): String {
    return when {
      name.contains("Merch") || name.contains("Trade") || name.contains("Flip") -> {
        listOf(
          "[Trade] Buying all raw sharks 1.2k ea! Trade me",
          "[Trade] Selling Abyssal Whip 2.4M! Flash2:wave: W302 GE",
          "Selling Elder Maul & Torva Set ::ge",
          "[Trade] Buying blood money 500k ea!"
        ).random()
      }
      name.contains("Woodcut") || name.contains("Axe") -> {
        listOf(
          "Gz on 99 Woodcutting mate!",
          "Chopping these willows all day for WC XP",
          "wc lvl?",
          "92 is half of 99 boys haha"
        ).random()
      }
      name.contains("Fish") || name.contains("Shark") -> {
        listOf(
          "Fishing lvl 87 here, catching raw sharks!",
          "Anyone got extra feathers for fly fishing?",
          "Sea Shanty 2 is such a banger 🎶",
          "Best spot for cooking is right here at Mistport range"
        ).random()
      }
      name.contains("Pk") || name.contains("Barrage") || name.contains("Torva") -> {
        listOf(
          "Gf mate! Nice spec",
          "Risk fighting 50M Outlands gate! DM me",
          "[Clan] Raids 3 Mass starting in 15 mins! Join 'PvP Elite' clan chat",
          "That 73 ags to gmaul stack was nasty 💀"
        ).random()
      }
      zone == "starter_isle" -> {
        listOf(
          "Loving the Starter Isle tutorial!",
          "Just caught my first raw shrimp 🦐",
          "How do I smelt bronze bars? Ah, copper + tin at furnace!",
          "Time to slay the Giant Rat!"
        ).random()
      }
      else -> {
        listOf(
          "Hey everyone! Welcome to Eldorath Legends.",
          "Check out the Grand Exchange at tile (50, 22)!",
          "Type ::tourny to enter the 100M tournament",
          "::spec restores 100% special energy!"
        ).random()
      }
    }
  }

  private fun getRankEmoji(title: String): String {
    return when {
      title.contains("Grandmaster") || title.contains("Legend") -> "👑"
      title.contains("High Risk") || title.contains("Wilderness") -> "💀"
      title.contains("Master") -> "⚔️"
      title.contains("Merchant") || title.contains("Trader") -> "💰"
      title.contains("Ironman") -> "🛡️"
      else -> "⭐"
    }
  }
}
