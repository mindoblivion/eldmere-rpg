package com.example.ui.screens

import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.getRelativeCombatLevelColor

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ElectricBolt
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Fastfood
import androidx.compose.material.icons.filled.FlashOn
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.SportsKabaddi
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.EquippedItemEntity
import com.example.data.local.InventoryItemEntity
import com.example.data.local.PlayerProfileEntity
import com.example.data.model.Hitsplat
import com.example.data.model.OverheadPrayer
import com.example.ui.components.AnimatedHitsplat
import com.example.ui.components.GameBevelBox
import com.example.ui.components.GameButton
import com.example.ui.components.formatGp
import com.example.ui.components.formatGpAbbreviated
import com.example.ui.theme.HitsplatBlue
import com.example.ui.theme.HitsplatGold
import com.example.ui.theme.HitsplatHeal
import com.example.ui.theme.HitsplatRed
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameHpGreen
import com.example.ui.theme.GameHpRed
import com.example.ui.theme.GameLightStone
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GamePrayerCyan
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameSpecOrange
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.random.Random

data class TournamentEvent(
  val id: String,
  val name: String,
  val time: String,
  val format: String,
  val prizePool: String,
  val status: String,
  val iconEmoji: String,
  val active: Boolean
)

data class PvpOpponent(
  val name: String,
  val combatLevel: Int,
  val style: String,
  val gear: String,
  val risk: String,
  val maxHp: Int = 99,
  val maxHit: Int = 45,
  val avatarEmoji: String = "⚔️"
)

data class LeaderboardEntry(
  val rank: Int,
  val name: String,
  val kills: Int,
  val deaths: Int,
  val ratio: String,
  val streak: Int,
  val bounty: String
)

data class PrayerButtonOption(
  val label: String,
  val prayer: OverheadPrayer,
  val color: Color
)

@Composable
fun TournamentsPvpScreen(
  player: PlayerProfileEntity?,
  inventory: List<InventoryItemEntity>,
  equippedItems: List<EquippedItemEntity>,
  onEquipPreset: (String) -> Unit,
  onRecordPvpKill: (opponentName: String, bountyGp: Long, bmReward: Long) -> Unit,
  onSetMaxCombat: () -> Unit,
  onSetPureCombat: () -> Unit,
  onClearInventory: () -> Unit,
  onBroadcast: (String) -> Unit,
  modifier: Modifier = Modifier
) {
  val scope = rememberCoroutineScope()
  var selectedTab by remember { mutableIntStateOf(0) } // 0: 100M Tournaments, 1: Outpost PvP, 2: Loadout Presets, 3: 4H Leaderboard

  // Hotspot rotation
  val hotspots = listOf(
    "Revenant Caves [3.0x Bounty Tokens & 2.5x Drops]",
    "Mage Arena II [2.5x Bounty Tokens Hotspot]",
    "Lava Maze [Double Outlands Keys]",
    "Deep Outlands Volcano [50M High-Risk Zone]"
  )
  var currentHotspotIndex by remember { mutableIntStateOf(0) }

  // Tournament Simulation state
  var inTournamentMatch by remember { mutableStateOf(false) }
  var tournamentRound by remember { mutableIntStateOf(1) } // 1: Quarters, 2: Semis, 3: Finals, 4: Champion
  var tournamentOpponentName by remember { mutableStateOf("1013 (Seed 4)") }
  var tournamentOpponentHp by remember { mutableIntStateOf(99) }
  var playerCombatHp by remember(player?.currentHp) { mutableIntStateOf(player?.currentHp ?: 99) }
  var playerSpecEnergy by remember { mutableIntStateOf(100) }
  var isVengeanceActive by remember { mutableStateOf(false) }
  var playerPrayer by remember { mutableStateOf(OverheadPrayer.NONE) }
  var tournamentVictoryDialog by remember { mutableStateOf(false) }

  // Outpost PvP Match state
  val pvpOpponents = remember {
    listOf(
      PvpOpponent("xX_TitanPker_Xx", 126, "Melee/Claws", "Full Titan & Relic Claws", "75M GP Risk", 99, 48, "💀"),
      PvpOpponent("VengGod_69", 126, "Dharok Bomb", "Dharoks 1HP Vengeance", "40M GP Risk", 99, 58, "🩸"),
      PvpOpponent("Hybr1d_King", 126, "Tribrid NH", "Ancestral & Toxic Staff", "90M GP Risk", 99, 44, "🧙"),
      PvpOpponent("PureRange99", 88, "Pure AGS/Gmaul", "1-Def Ghostly & Gmaul", "25M GP Risk", 85, 42, "🏹")
    )
  }
  var selectedOpponent by remember { mutableStateOf(pvpOpponents.first()) }
  var inPvpFight by remember { mutableStateOf(false) }
  var pvpOpponentHp by remember { mutableIntStateOf(99) }
  var pvpVictoryReward by remember { mutableStateOf<Pair<Long, Long>?>(null) }

  val pvpCombatHitsplats = remember { mutableStateListOf<Hitsplat>() }

  // Timer simulation for next tournament
  var secondsUntilNextTourny by remember { mutableIntStateOf(5040) } // ~1h 24m
  LaunchedEffect(Unit) {
    while (true) {
      delay(1000)
      if (secondsUntilNextTourny > 0) secondsUntilNextTourny--
      else secondsUntilNextTourny = 14400
    }
  }

  val formatCountdown = remember(secondsUntilNextTourny) {
    val hrs = secondsUntilNextTourny / 3600
    val mins = (secondsUntilNextTourny % 3600) / 60
    val secs = secondsUntilNextTourny % 60
    String.format(java.util.Locale.US, "%02d:%02d:%02d", hrs, mins, secs)
  }

  Column(
    modifier = modifier
      .fillMaxSize()
      .background(GameDarkStone)
      .padding(8.dp)
  ) {
    // Eldorath Arena Header Banner
    GameBevelBox(
      modifier = Modifier.fillMaxWidth(),
      borderColor = GameCyan
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Column {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
              text = "🏆 ELDORATH ARENA",
              color = GameGold,
              fontSize = 15.sp,
              fontWeight = FontWeight.Black,
              fontFamily = GameFontFamily
            )
            Spacer(modifier = Modifier.width(6.dp))
            Box(
              modifier = Modifier
                .background(Color(0xFF00384D), RoundedCornerShape(4.dp))
                .border(1.dp, GameCyan, RoundedCornerShape(4.dp))
                .padding(horizontal = 6.dp, vertical = 2.dp)
            ) {
              Text(
                text = "100M Classic GP TOURNAMENTS",
                color = GameCyan,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold
              )
            }
          }
          Text(
            text = "Next 100M Tournament in $formatCountdown",
            color = GameYellow,
            fontSize = 11.sp,
            fontWeight = FontWeight.SemiBold
          )
        }

        Box(
          modifier = Modifier
            .background(Color(0xFF2B1A00), RoundedCornerShape(4.dp))
            .border(1.dp, GameGold, RoundedCornerShape(4.dp))
            .padding(horizontal = 8.dp, vertical = 4.dp)
        ) {
          Text(
            text = "3x Daily",
            color = GameGold,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(6.dp))

    // Wilderness Hotspot Ticker
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF280B0B), RoundedCornerShape(4.dp))
        .border(1.dp, GameRed, RoundedCornerShape(4.dp))
        .clickable {
          currentHotspotIndex = (currentHotspotIndex + 1) % hotspots.size
        }
        .padding(horizontal = 8.dp, vertical = 4.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.SpaceBetween
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        Icon(
          imageVector = Icons.Default.LocalFireDepartment,
          contentDescription = "Hotspot",
          tint = GameRed,
          modifier = Modifier.size(16.dp)
        )
        Spacer(modifier = Modifier.width(6.dp))
        Text(
          text = "HOTSPOT: ${hotspots[currentHotspotIndex]}",
          color = GameRed,
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      }
      Text(
        text = "Switch ↻",
        color = GameYellow,
        fontSize = 9.sp
      )
    }

    Spacer(modifier = Modifier.height(6.dp))

    // Sub-Navigation Tabs
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(GameMediumStone, RoundedCornerShape(4.dp))
        .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
        .padding(3.dp),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      listOf("🏆 100M Tourny", "⚔️ Edge PvP", "⚡ Presets", "📊 4H Leaderboard").forEachIndexed { index, title ->
        val isSelected = selectedTab == index
        Box(
          modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(4.dp))
            .background(if (isSelected) Color(0xFF382C10) else Color.Transparent)
            .border(
              1.dp,
              if (isSelected) GameBorderGold else Color.Transparent,
              RoundedCornerShape(4.dp)
            )
            .clickable { selectedTab = index }
            .padding(vertical = 6.dp)
            .testTag("tourny_tab_$index"),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = title,
            color = if (isSelected) GameYellow else GameTextParchment,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(8.dp))

    // Tab Contents
    when (selectedTab) {
      0 -> {
        // 100M Daily Tournaments
        TournamentsTabContent(
          countdownText = formatCountdown,
          inMatch = inTournamentMatch,
          round = tournamentRound,
          opponentName = tournamentOpponentName,
          opponentHp = tournamentOpponentHp,
          playerHp = playerCombatHp,
          specEnergy = playerSpecEnergy,
          prayer = playerPrayer,
          onStartTournament = {
            inTournamentMatch = true
            tournamentRound = 1
            tournamentOpponentName = "1013 (Seed 4)"
            tournamentOpponentHp = 99
            playerCombatHp = 99
            playerSpecEnergy = 100
          },
          onAttack = {
            val dmg = Random.nextInt(15, 45)
            tournamentOpponentHp = (tournamentOpponentHp - dmg).coerceAtLeast(0)

            // Opponent counter attack
            val oppDmg = if (playerPrayer == OverheadPrayer.PROTECT_MELEE) Random.nextInt(0, 18) else Random.nextInt(12, 36)
            playerCombatHp = (playerCombatHp - oppDmg).coerceAtLeast(1)

            if (tournamentOpponentHp <= 0) {
              if (tournamentRound < 3) {
                tournamentRound++
                tournamentOpponentHp = 99
                tournamentOpponentName = if (tournamentRound == 2) "Manked (Seed 2)" else "Amenity (Seed 1)"
                onBroadcast("🏆 [TOURNAMENT] Player advanced to Round $tournamentRound!")
              } else {
                inTournamentMatch = false
                tournamentVictoryDialog = true
                onRecordPvpKill("Amenity (Tournament Final)", 100_000_000L, 1_000L)
                onBroadcast("👑 [TOURNAMENT CHAMPION] Player won the 100M Classic GP Daily Tournament!")
              }
            }
          },
          onSpecialAttack = {
            if (playerSpecEnergy >= 50) {
              playerSpecEnergy -= 50
              val dmg = Random.nextInt(38, 72)
              tournamentOpponentHp = (tournamentOpponentHp - dmg).coerceAtLeast(0)
              if (tournamentOpponentHp <= 0) {
                if (tournamentRound < 3) {
                  tournamentRound++
                  tournamentOpponentHp = 99
                  tournamentOpponentName = if (tournamentRound == 2) "Manked (Seed 2)" else "Amenity (Seed 1)"
                } else {
                  inTournamentMatch = false
                  tournamentVictoryDialog = true
                  onRecordPvpKill("Amenity (Tournament Final)", 100_000_000L, 1_000L)
                }
              }
            }
          },
          onEat = {
            playerCombatHp = (playerCombatHp + 22).coerceAtMost(115)
          },
          onSetPrayer = { prayer ->
            playerPrayer = if (playerPrayer == prayer) OverheadPrayer.NONE else prayer
          }
        )
      }

      1 -> {
        // Ravenspire PvP Arena & Opponents
        RavenspirePvpContent(
          opponents = pvpOpponents,
          selectedOpponent = selectedOpponent,
          onSelectOpponent = { selectedOpponent = it },
          inFight = inPvpFight,
          opponentHp = pvpOpponentHp,
          playerHp = playerCombatHp,
          specEnergy = playerSpecEnergy,
          prayer = playerPrayer,
          isVeng = isVengeanceActive,
          onStartFight = {
            inPvpFight = true
            pvpOpponentHp = selectedOpponent.maxHp
            playerCombatHp = 99
            playerSpecEnergy = 100
          },
          onAttack = {
            val dmg = Random.nextInt(10, 42)
            pvpOpponentHp = (pvpOpponentHp - dmg).coerceAtLeast(0)

            // Counter attack
            var oppHit = Random.nextInt(8, selectedOpponent.maxHit)
            if (playerPrayer == OverheadPrayer.PROTECT_MELEE) {
              oppHit = (oppHit * 0.6f).toInt()
            }
            if (isVengeanceActive) {
              val recoil = (oppHit * 0.75f).toInt()
              pvpOpponentHp = (pvpOpponentHp - recoil).coerceAtLeast(0)
              isVengeanceActive = false
            }
            playerCombatHp = (playerCombatHp - oppHit).coerceAtLeast(1)

            if (pvpOpponentHp <= 0) {
              inPvpFight = false
              val bounty = Random.nextLong(20_000_000L, 45_000_000L)
              val bm = Random.nextLong(150L, 400L)
              pvpVictoryReward = Pair(bounty, bm)
              onRecordPvpKill(selectedOpponent.name, bounty, bm)
            }
          },
          onSpec = {
            if (playerSpecEnergy >= 50) {
              playerSpecEnergy -= 50
              val dmg = Random.nextInt(40, 78)
              pvpOpponentHp = (pvpOpponentHp - dmg).coerceAtLeast(0)
              if (pvpOpponentHp <= 0) {
                inPvpFight = false
                val bounty = Random.nextLong(25_000_000L, 50_000_000L)
                val bm = Random.nextLong(200L, 500L)
                pvpVictoryReward = Pair(bounty, bm)
                onRecordPvpKill(selectedOpponent.name, bounty, bm)
              }
            }
          },
          onCastVeng = {
            isVengeanceActive = true
          },
          onEatFood = {
            playerCombatHp = (playerCombatHp + 22).coerceAtMost(115)
          },
          onSetPrayer = { prayer ->
            playerPrayer = if (playerPrayer == prayer) OverheadPrayer.NONE else prayer
          }
        )
      }

      2 -> {
        // Instant 1-Click Loadout Presets (Signature Eldorath Feature)
        LoadoutPresetsContent(
          onEquipPreset = onEquipPreset,
          onSetMaxCombat = onSetMaxCombat,
          onSetPureCombat = onSetPureCombat,
          onClearInventory = onClearInventory
        )
      }

      3 -> {
        // 4-Hour Edge PvP Leaderboard
        LeaderboardContent()
      }
    }
  }

  // Tournament Victory Dialog
  if (tournamentVictoryDialog) {
    AlertDialog(
      onDismissRequest = { tournamentVictoryDialog = false },
      confirmButton = {
        GameButton(
          text = "Claim 100M GP & Trophy",
          onClick = { tournamentVictoryDialog = false },
          isPrimary = true
        )
      },
      title = {
        Text(
          text = "🏆 TOURNAMENT CHAMPION!",
          color = GameGold,
          fontSize = 18.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      },
      text = {
        Column {
          Text(
            text = "Congratulations! You fought through the bracket and claimed the 100M Classic GP Eldorath Prize Pool!",
            color = GameTextParchment,
            fontSize = 13.sp
          )
          Spacer(modifier = Modifier.height(10.dp))
          Row(verticalAlignment = Alignment.CenterVertically) {
            Text(text = "🪙 Reward: ", color = GameTextMuted, fontSize = 12.sp)
            Text(text = "100,000,000 GP", color = GameGreen, fontWeight = FontWeight.Bold, fontSize = 13.sp)
          }
          Row(verticalAlignment = Alignment.CenterVertically) {
            Text(text = "🪙 Bounty Tokens: ", color = GameTextMuted, fontSize = 12.sp)
            Text(text = "+1,000 BM", color = GameRed, fontWeight = FontWeight.Bold, fontSize = 13.sp)
          }
        }
      },
      containerColor = GameMediumStone
    )
  }

  // PvP Victory Dialog
  pvpVictoryReward?.let { reward ->
    AlertDialog(
      onDismissRequest = { pvpVictoryReward = null },
      confirmButton = {
        GameButton(
          text = "Bank Loot",
          onClick = { pvpVictoryReward = null },
          isPrimary = true
        )
      },
      title = {
        Text(
          text = "💀 FOE VANQUISHED!",
          color = GameGold,
          fontSize = 16.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      },
      text = {
        Column {
          Text(
            text = "You cleared the wilderness foe! Their bounty has been credited to your purse:",
            color = GameTextParchment,
            fontSize = 12.sp
          )
          Spacer(modifier = Modifier.height(8.dp))
          Text(text = "🪙 +${formatGp(reward.first)} GP", color = GameGreen, fontWeight = FontWeight.Bold)
          Text(text = "🪙 +${reward.second} Bounty Tokens", color = GameRed, fontWeight = FontWeight.Bold)
          Text(text = "🗝️ Outlands Bounty Key (Chance)", color = GameYellow, fontSize = 11.sp)
        }
      },
      containerColor = GameMediumStone
    )
  }
}

@Composable
fun TournamentsTabContent(
  countdownText: String,
  inMatch: Boolean,
  round: Int,
  opponentName: String,
  opponentHp: Int,
  playerHp: Int,
  specEnergy: Int,
  prayer: OverheadPrayer,
  onStartTournament: () -> Unit,
  onAttack: () -> Unit,
  onSpecialAttack: () -> Unit,
  onEat: () -> Unit,
  onSetPrayer: (OverheadPrayer) -> Unit
) {
  Column(
    modifier = Modifier
      .fillMaxSize()
      .verticalScroll(rememberScrollState()),
    verticalArrangement = Arrangement.spacedBy(8.dp)
  ) {
    if (!inMatch) {
      // Tournament Schedule Cards
      val tournaments = listOf(
        TournamentEvent("1", "100M Classic GP Tribrid Cup", "14:00 UTC", "NH Tribrid • Max Gear", "100,000,000 GP", "REGISTERED", "🗡️", true),
        TournamentEvent("2", "100M Classic GP Pure 1-Def NH", "18:00 UTC", "60 Att • 1 Def • 52 Pray", "100,000,000 GP", "Starting in 01h 42m", "🏹", false),
        TournamentEvent("3", "100M Classic GP PvM Raid Speedrun", "22:00 UTC", "Theatre of Blood Speed", "100,000,000 GP", "Starting in 05h 42m", "👑", false)
      )

      tournaments.forEach { tourny ->
        GameBevelBox(modifier = Modifier.fillMaxWidth()) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(text = tourny.iconEmoji, fontSize = 24.sp)
              Spacer(modifier = Modifier.width(10.dp))
              Column {
                Text(
                  text = tourny.name,
                  color = GameGold,
                  fontSize = 13.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
                Text(
                  text = "${tourny.time} • ${tourny.format}",
                  color = GameTextMuted,
                  fontSize = 10.sp
                )
                Text(
                  text = "Prize: ${tourny.prizePool}",
                  color = GameGreen,
                  fontSize = 11.sp,
                  fontWeight = FontWeight.Bold
                )
              }
            }

            if (tourny.active) {
              GameButton(
                text = "Enter Arena ⚔️",
                onClick = onStartTournament,
                isPrimary = true,
                modifier = Modifier.testTag("enter_tournament_btn")
              )
            } else {
              Box(
                modifier = Modifier
                  .background(Color(0xFF221F1B), RoundedCornerShape(4.dp))
                  .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
                  .padding(horizontal = 8.dp, vertical = 4.dp)
              ) {
                Text(
                  text = tourny.status,
                  color = GameTextMuted,
                  fontSize = 10.sp
                )
              }
            }
          }
        }
      }

      Spacer(modifier = Modifier.height(6.dp))

      // Tournament Rules Box
      GameBevelBox(modifier = Modifier.fillMaxWidth()) {
        Column {
          Text(
            text = "📜 Tournament Rules & Structure",
            color = GameYellow,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold
          )
          Spacer(modifier = Modifier.height(4.dp))
          Text(
            text = "• 3 Daily official tournaments paying 100M Classic GP directly.\n" +
                "• 8-Player single elimination bracket (Quarterfinals -> Semis -> Grand Finals).\n" +
                "• Instant tournament supplies provided inside the arena.\n" +
                "• All prayers, 1-tick weapon switches, and spec combos active.",
            color = GameTextParchment,
            fontSize = 10.sp,
            lineHeight = 15.sp
          )
        }
      }
    } else {
      // Active Tournament Match Arena
      GameBevelBox(
        modifier = Modifier.fillMaxWidth(),
        borderColor = GameGold
      ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
          Text(
            text = "🏆 ROUND $round OF 3 • ${if (round == 1) "QUARTERFINALS" else if (round == 2) "SEMIFINALS" else "GRAND FINALS"}",
            color = GameGold,
            fontSize = 13.sp,
            fontWeight = FontWeight.Black,
            fontFamily = GameFontFamily
          )
          Text(
            text = "Fighting for the 100,000,000 Classic GP Trophy",
            color = GameTextMuted,
            fontSize = 10.sp
          )

          Spacer(modifier = Modifier.height(12.dp))

          // Opponent Card
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Column {
              Text(
                text = opponentName,
                color = GameRed,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold
              )
              Text(
                text = "Tribrid NH Master",
                color = GameTextMuted,
                fontSize = 10.sp
              )
            }
            Text(
              text = "$opponentHp / 99 HP",
              color = if (opponentHp < 35) GameRed else GameHpGreen,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold
            )
          }

          LinearProgressIndicator(
            progress = { opponentHp / 99f },
            modifier = Modifier
              .fillMaxWidth()
              .height(8.dp)
              .clip(RoundedCornerShape(4.dp)),
            color = if (opponentHp < 35) GameRed else GameHpGreen,
            trackColor = Color(0xFF332020)
          )

          Spacer(modifier = Modifier.height(16.dp))

          // Player Status
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Text(
              text = "You (Eldorath Contender)",
              color = GameCyan,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold
            )
            Text(
              text = "$playerHp / 99 HP",
              color = if (playerHp < 35) GameRed else GameHpGreen,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold
            )
          }

          LinearProgressIndicator(
            progress = { (playerHp / 115f).coerceIn(0f, 1f) },
            modifier = Modifier
              .fillMaxWidth()
              .height(8.dp)
              .clip(RoundedCornerShape(4.dp)),
            color = GameHpGreen,
            trackColor = Color(0xFF203320)
          )

          Spacer(modifier = Modifier.height(12.dp))

          // Overhead Prayer Selectors
          Text(text = "Active Overhead Prayer:", color = GameTextMuted, fontSize = 10.sp)
          Spacer(modifier = Modifier.height(4.dp))
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            listOf(
              PrayerButtonOption("🗡️ Melee", OverheadPrayer.PROTECT_MELEE, GameOrange),
              PrayerButtonOption("🏹 Range", OverheadPrayer.PROTECT_MISSILES, GameGreen),
              PrayerButtonOption("🧙 Mage", OverheadPrayer.PROTECT_MAGIC, GameCyan)
            ).forEach { opt ->
              val isPrayActive = prayer == opt.prayer
              Box(
                modifier = Modifier
                  .weight(1f)
                  .clip(RoundedCornerShape(4.dp))
                  .background(if (isPrayActive) opt.color.copy(alpha = 0.3f) else GameMediumStone)
                  .border(1.dp, if (isPrayActive) opt.color else GameBorderStone, RoundedCornerShape(4.dp))
                  .clickable { onSetPrayer(opt.prayer) }
                  .padding(vertical = 6.dp),
                contentAlignment = Alignment.Center
              ) {
                Text(
                  text = opt.label,
                  color = if (isPrayActive) opt.color else GameTextParchment,
                  fontSize = 11.sp,
                  fontWeight = FontWeight.Bold
                )
              }
            }
          }

          Spacer(modifier = Modifier.height(12.dp))

          // Action Combat Buttons
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            GameButton(
              text = "Attack ⚔️",
              onClick = onAttack,
              modifier = Modifier.weight(1f)
            )

            GameButton(
              text = "Special ($specEnergy%) 🔥",
              onClick = onSpecialAttack,
              isPrimary = specEnergy >= 50,
              modifier = Modifier.weight(1f)
            )

            GameButton(
              text = "Eat Shark 🦈",
              onClick = onEat,
              isPrimary = false,
              modifier = Modifier.weight(1f)
            )
          }
        }
      }
    }
  }
}

@Composable
fun RavenspirePvpContent(
  opponents: List<PvpOpponent>,
  selectedOpponent: PvpOpponent,
  onSelectOpponent: (PvpOpponent) -> Unit,
  inFight: Boolean,
  opponentHp: Int,
  playerHp: Int,
  specEnergy: Int,
  prayer: OverheadPrayer,
  isVeng: Boolean,
  onStartFight: () -> Unit,
  onAttack: () -> Unit,
  onSpec: () -> Unit,
  onCastVeng: () -> Unit,
  onEatFood: () -> Unit,
  onSetPrayer: (OverheadPrayer) -> Unit
) {
  Column(
    modifier = Modifier
      .fillMaxSize()
      .verticalScroll(rememberScrollState()),
    verticalArrangement = Arrangement.spacedBy(8.dp)
  ) {
    if (!inFight) {
      Text(
        text = "Select a Border Town PvP Match:",
        color = GameGold,
        fontSize = 12.sp,
        fontWeight = FontWeight.Bold
      )

      opponents.forEach { opp ->
        val isSelected = selectedOpponent == opp
        GameBevelBox(
          modifier = Modifier
            .fillMaxWidth()
            .clickable { onSelectOpponent(opp) },
          borderColor = if (isSelected) GameRed else GameBorderStone
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(text = opp.avatarEmoji, fontSize = 24.sp)
              Spacer(modifier = Modifier.width(8.dp))
              Column {
                Row {
                  Text(
                    text = opp.name,
                    color = if (isSelected) GameYellow else GameTextParchment,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                  Spacer(modifier = Modifier.width(4.dp))
                  Text(
                    text = "(lvl ${opp.combatLevel})",
                    color = getRelativeCombatLevelColor(opp.combatLevel, 126),
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
                Text(
                  text = "Build: ${opp.style} • Gear: ${opp.gear}",
                  color = GameTextMuted,
                  fontSize = 10.sp
                )
                Text(
                  text = "Carrying: ${opp.risk}",
                  color = GameRed,
                  fontSize = 10.sp,
                  fontWeight = FontWeight.Bold
                )
              }
            }

            if (isSelected) {
              GameButton(
                text = "Fight! ⚔️",
                onClick = onStartFight,
                isPrimary = true
              )
            }
          }
        }
      }
    } else {
      // Live Ravenspire PvP Fight Box
      GameBevelBox(
        modifier = Modifier.fillMaxWidth(),
        borderColor = GameRed
      ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
          Text(
            text = "⚔️ BORDER TOWN OUTLANDS DITCH (LEVEL 1)",
            color = GameRed,
            fontSize = 13.sp,
            fontWeight = FontWeight.Black,
            fontFamily = GameFontFamily
          )

          Spacer(modifier = Modifier.height(8.dp))

          // Opponent
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Row {
              Text(
                text = selectedOpponent.name,
                color = GameYellow,
                fontWeight = FontWeight.Bold,
                fontSize = 13.sp,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
              Spacer(modifier = Modifier.width(4.dp))
              Text(
                text = "(lvl ${selectedOpponent.combatLevel})",
                color = getRelativeCombatLevelColor(selectedOpponent.combatLevel, 126),
                fontWeight = FontWeight.Bold,
                fontSize = 13.sp,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }
            Text(
              text = "$opponentHp / ${selectedOpponent.maxHp} HP",
              color = GameHpGreen,
              fontWeight = FontWeight.Bold,
              fontSize = 13.sp
            )
          }
          LinearProgressIndicator(
            progress = { (opponentHp.toFloat() / selectedOpponent.maxHp).coerceIn(0f, 1f) },
            modifier = Modifier
              .fillMaxWidth()
              .height(8.dp)
              .clip(RoundedCornerShape(4.dp)),
            color = GameRed,
            trackColor = Color(0xFF331818)
          )

          Spacer(modifier = Modifier.height(14.dp))

          // Player
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(text = "You", color = GameCyan, fontWeight = FontWeight.Bold, fontSize = 13.sp)
              if (isVeng) {
                Spacer(modifier = Modifier.width(6.dp))
                Text(text = "🩸 VENG ACTIVE", color = GameRed, fontSize = 10.sp, fontWeight = FontWeight.Bold)
              }
            }
            Text(
              text = "$playerHp / 99 HP",
              color = GameHpGreen,
              fontWeight = FontWeight.Bold,
              fontSize = 13.sp
            )
          }
          LinearProgressIndicator(
            progress = { (playerHp / 115f).coerceIn(0f, 1f) },
            modifier = Modifier
              .fillMaxWidth()
              .height(8.dp)
              .clip(RoundedCornerShape(4.dp)),
            color = GameHpGreen,
            trackColor = Color(0xFF183318)
          )

          Spacer(modifier = Modifier.height(10.dp))

          // Overhead Prayers
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            listOf(
              PrayerButtonOption("Prot Melee", OverheadPrayer.PROTECT_MELEE, GameOrange),
              PrayerButtonOption("Prot Range", OverheadPrayer.PROTECT_MISSILES, GameGreen),
              PrayerButtonOption("Prot Mage", OverheadPrayer.PROTECT_MAGIC, GameCyan)
            ).forEach { opt ->
              val isPrayActive = prayer == opt.prayer
              Box(
                modifier = Modifier
                  .weight(1f)
                  .clip(RoundedCornerShape(4.dp))
                  .background(if (isPrayActive) opt.color.copy(alpha = 0.3f) else GameMediumStone)
                  .border(1.dp, if (isPrayActive) opt.color else GameBorderStone, RoundedCornerShape(4.dp))
                  .clickable { onSetPrayer(opt.prayer) }
                  .padding(vertical = 5.dp),
                contentAlignment = Alignment.Center
              ) {
                Text(
                  text = opt.label,
                  color = if (isPrayActive) opt.color else GameTextParchment,
                  fontSize = 10.sp,
                  fontWeight = FontWeight.Bold
                )
              }
            }
          }

          Spacer(modifier = Modifier.height(10.dp))

          // Action Combat Grid
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            GameButton(
              text = "Attack ⚔️",
              onClick = onAttack,
              modifier = Modifier.weight(1f)
            )
            GameButton(
              text = "Spec ($specEnergy%) 🔥",
              onClick = onSpec,
              isPrimary = specEnergy >= 50,
              modifier = Modifier.weight(1f)
            )
          }

          Spacer(modifier = Modifier.height(6.dp))

          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            GameButton(
              text = "Vengeance 🩸",
              onClick = onCastVeng,
              isPrimary = !isVeng,
              modifier = Modifier.weight(1f)
            )
            GameButton(
              text = "Shark + Brew 🦈",
              onClick = onEatFood,
              isPrimary = false,
              modifier = Modifier.weight(1f)
            )
          }
        }
      }
    }
  }
}

@Composable
fun LoadoutPresetsContent(
  onEquipPreset: (String) -> Unit,
  onSetMaxCombat: () -> Unit,
  onSetPureCombat: () -> Unit,
  onClearInventory: () -> Unit
) {
  var lastEquippedPreset by remember { mutableStateOf<String?>(null) }

  Column(
    modifier = Modifier
      .fillMaxSize()
      .verticalScroll(rememberScrollState()),
    verticalArrangement = Arrangement.spacedBy(8.dp)
  ) {
    Text(
      text = "⚡ Instant PvP & PvM Presets (Signature Eldorath)",
      color = GameGold,
      fontSize = 13.sp,
      fontWeight = FontWeight.Bold,
      fontFamily = GameFontFamily
    )
    Text(
      text = "Single-tap to equip official competitive tournament gear and full inventory loadouts:",
      color = GameTextMuted,
      fontSize = 10.sp
    )

    val presets = listOf(
      Triple(
        "TRIBRID_NH",
        "⚔️ Max Tribrid NH",
        "Ancestral Hat/Top/Bottom, Toxic Blowpipe, Avernic Defender, Infernal Max Cape, D-Claws, AGS, Anglers, Super Restores, Sanfews"
      ),
      Triple(
        "DHAROK_RISK",
        "🗡️ Dharok 1HP Risk Fight",
        "Full Dharok Set, Primordial Boots, Fire Cape, Berserker Ring (i), Relic Claws, Vengeance pots & Sharks"
      ),
      Triple(
        "PURE_60_ATT",
        "🏹 Pure 1-Def 60 Attack",
        "Dragon Dagger (p++), Granite Maul (or), Gryphon Godsword, Mithril Gloves, Climbing Boots, Shark combo food"
      ),
      Triple(
        "MAX_PVM",
        "🛡️ Max PvM (Titan & T-Bow)",
        "Full Titan Set, Scythe of Vitur, Custom Twisted Bow, Tumeken's Shadow, Avernic Defender, Vitality Brews"
      )
    )

    presets.forEach { (id, title, desc) ->
      GameBevelBox(modifier = Modifier.fillMaxWidth()) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Column(modifier = Modifier.weight(1f)) {
            Text(
              text = title,
              color = GameYellow,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold
            )
            Text(
              text = desc,
              color = GameTextParchment,
              fontSize = 10.sp,
              lineHeight = 14.sp
            )
          }

          Spacer(modifier = Modifier.width(8.dp))

          GameButton(
            text = "⚡ Equip",
            onClick = {
              onEquipPreset(id)
              lastEquippedPreset = title
            },
            isPrimary = true
          )
        }
      }
    }

    lastEquippedPreset?.let {
      Text(
        text = "✓ Successfully loaded $it into your gear and inventory!",
        color = GameGreen,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold
      )
    }

    Spacer(modifier = Modifier.height(8.dp))

    // Quick Account Stat Toggles (::max and ::pure)
    GameBevelBox(modifier = Modifier.fillMaxWidth()) {
      Column {
        Text(
          text = "⚡ Instant Account Builds (Legend Fast-Commands)",
          color = GameCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold
        )
        Spacer(modifier = Modifier.height(6.dp))

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          GameButton(
            text = "::max (All 99s) 👑",
            onClick = onSetMaxCombat,
            isPrimary = true,
            modifier = Modifier.weight(1f)
          )

          GameButton(
            text = "::pure (60 Att/1 Def) 🏹",
            onClick = onSetPureCombat,
            isPrimary = false,
            modifier = Modifier.weight(1f)
          )
        }

        Spacer(modifier = Modifier.height(6.dp))

        GameButton(
          text = "::empty (Clear Inventory) 🗑️",
          onClick = onClearInventory,
          isPrimary = false,
          modifier = Modifier.fillMaxWidth()
        )
      }
    }
  }
}

@Composable
fun LeaderboardContent() {
  val topKillers = remember {
    listOf(
      LeaderboardEntry(1, "xX_TitanPker_Xx", 412, 38, "10.84", 24, "50,000,000 GP"),
      LeaderboardEntry(2, "Amenity", 389, 44, "8.84", 18, "35,000,000 GP"),
      LeaderboardEntry(3, "Hybr1d_King", 340, 52, "6.53", 12, "25,000,000 GP"),
      LeaderboardEntry(4, "1013", 298, 41, "7.26", 15, "15,000,000 GP"),
      LeaderboardEntry(5, "Manked", 280, 55, "5.09", 8, "10,000,000 GP"),
      LeaderboardEntry(6, "VengGod_69", 245, 60, "4.08", 6, "10,000,000 GP"),
      LeaderboardEntry(7, "PureRisk99", 210, 48, "4.37", 5, "5,000,000 GP"),
      LeaderboardEntry(8, "Pan1c", 195, 50, "3.90", 4, "5,000,000 GP")
    )
  }

  Column(
    modifier = Modifier
      .fillMaxSize()
      .verticalScroll(rememberScrollState()),
    verticalArrangement = Arrangement.spacedBy(6.dp)
  ) {
    GameBevelBox(
      modifier = Modifier.fillMaxWidth(),
      borderColor = GameCyan
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Column {
          Text(
            text = "🏆 Outpost 4-Hour PvP Leaderboard",
            color = GameGold,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          Text(
            text = "Top killers receive automatic Classic GP bounties every 4 hours.",
            color = GameTextMuted,
            fontSize = 10.sp
          )
        }
        Text(
          text = "01h 18m",
          color = GameCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold
        )
      }
    }

    Spacer(modifier = Modifier.height(4.dp))

    // Table Header
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(GameMediumStone, RoundedCornerShape(4.dp))
        .padding(horizontal = 8.dp, vertical = 4.dp),
      horizontalArrangement = Arrangement.SpaceBetween
    ) {
      Text(text = "# Player", color = GameTextMuted, fontSize = 10.sp, modifier = Modifier.weight(2f))
      Text(text = "K / D", color = GameTextMuted, fontSize = 10.sp, modifier = Modifier.weight(1f))
      Text(text = "Streak", color = GameTextMuted, fontSize = 10.sp, modifier = Modifier.weight(1f))
      Text(text = "Bounty", color = GameTextMuted, fontSize = 10.sp, modifier = Modifier.weight(1.5f), textAlign = TextAlign.End)
    }

    topKillers.forEach { entry ->
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .background(if (entry.rank <= 3) Color(0xFF282319) else GameDarkStone, RoundedCornerShape(4.dp))
          .border(1.dp, if (entry.rank == 1) GameBorderGold else GameBorderStone, RoundedCornerShape(4.dp))
          .padding(horizontal = 8.dp, vertical = 6.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Row(modifier = Modifier.weight(2f), verticalAlignment = Alignment.CenterVertically) {
          Text(
            text = when (entry.rank) {
              1 -> "🥇"
              2 -> "🥈"
              3 -> "🥉"
              else -> "${entry.rank}."
            },
            fontSize = 11.sp
          )
          Spacer(modifier = Modifier.width(4.dp))
          Text(
            text = entry.name,
            color = if (entry.rank <= 3) GameYellow else GameTextParchment,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold
          )
        }

        Text(
          text = "${entry.kills}/${entry.deaths}",
          color = GameTextParchment,
          fontSize = 11.sp,
          modifier = Modifier.weight(1f)
        )

        Text(
          text = "🔥 ${entry.streak}",
          color = GameOrange,
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          modifier = Modifier.weight(1f)
        )

        Text(
          text = entry.bounty,
          color = GameGreen,
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold,
          modifier = Modifier.weight(1.5f),
          textAlign = TextAlign.End
        )
      }
    }
  }
}
