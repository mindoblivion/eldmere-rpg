package com.example.ui.screens

import com.example.ui.theme.GameFontFamily

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ElectricBolt
import androidx.compose.material.icons.filled.Fastfood
import androidx.compose.material.icons.filled.LocalPharmacy
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.SportsKabaddi
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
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
import com.example.data.model.BossDefinition
import com.example.data.model.CombatLogEntry
import com.example.data.model.CombatStyle
import com.example.data.model.GameCatalog
import com.example.data.model.Hitsplat
import com.example.data.model.ItemDefinition
import com.example.data.model.OverheadPrayer
import com.example.ui.components.AnimatedHitsplat
import com.example.ui.components.GameBevelBox
import com.example.ui.components.GameButton
import com.example.ui.components.GameItemSlot
import com.example.ui.components.TileWorldCanvas
import com.example.ui.components.WorldEntity
import com.example.ui.components.WorldTheme
import com.example.ui.components.formatGp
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

@Composable
fun CombatScreen(
  player: PlayerProfileEntity?,
  inventory: List<InventoryItemEntity>,
  equippedItems: List<EquippedItemEntity>,
  dropRateMultiplier: Float,
  onUpdateVitals: (hp: Int, prayer: Int, spec: Int) -> Unit,
  onConsumeItem: (slotIndex: Int) -> Unit,
  onRecordBossKill: (bossId: String, droppedItems: List<Pair<String, Long>>) -> Unit,
  onAddXp: (skill: String, xp: Long) -> Unit,
  onBroadcast: (String) -> Unit,
  modifier: Modifier = Modifier
) {
  val scope = rememberCoroutineScope()
  var currentBoss by remember { mutableStateOf(GameCatalog.BOSSES.first()) }
  var bossCurrentHp by remember { mutableIntStateOf(currentBoss.maxHp) }
  var isAutoAttacking by remember { mutableStateOf(false) }
  var showBossSelector by remember { mutableStateOf(false) }
  var bossCategory by remember { mutableIntStateOf(0) } // 0 = All, 1 = Raids & Flagship, 2 = Slayer & World
  var victoryLoot by remember { mutableStateOf<List<Pair<String, Long>>?>(null) }

  // Player local combat state
  var playerHp by remember(player?.currentHp) { mutableIntStateOf(player?.currentHp ?: 99) }
  val playerMaxHp = player?.maxHp ?: 99
  var playerPrayer by remember(player?.currentPrayer) { mutableIntStateOf(player?.currentPrayer ?: 99) }
  val playerMaxPrayer = player?.maxPrayer ?: 99
  var specEnergy by remember(player?.specialAttackEnergy) { mutableIntStateOf(player?.specialAttackEnergy ?: 100) }
  var isSpecEnabled by remember { mutableStateOf(false) }
  var activePrayer by remember { mutableStateOf(OverheadPrayer.NONE) }
  var activeCombatStyle by remember { mutableStateOf(CombatStyle.ACCURATE) }

  val bossHitsplats = remember { mutableStateListOf<Hitsplat>() }
  val playerHitsplats = remember { mutableStateListOf<Hitsplat>() }
  val combatLogs = remember { mutableStateListOf<CombatLogEntry>() }
  val logListState = rememberLazyListState()

  // Calculate equipment stats
  val equippedDefs = equippedItems.map { GameCatalog.getItem(it.itemId) }
  val weapon = equippedDefs.find { it.slot?.name == "WEAPON" } ?: GameCatalog.getItem("ancient_godsword")
  val totalMeleeStr = equippedDefs.sumOf { it.strengthBonus }
  val totalRangedStr = equippedDefs.sumOf { it.rangedStrengthBonus }
  val totalDefMelee = equippedDefs.sumOf { it.defenceMelee }
  val totalDefMagic = equippedDefs.sumOf { it.defenceMagic }
  val hasDivineShield = equippedDefs.any { it.id == "divine_spirit_shield" }
  val hasElysianShield = equippedDefs.any { it.id == "elysian_spirit_shield" }

  fun addLog(msg: String, color: Long = 0xFFFFFFFF) {
    combatLogs.add(CombatLogEntry(text = msg, colorHex = color))
    if (combatLogs.size > 40) combatLogs.removeAt(0)
    scope.launch {
      if (combatLogs.isNotEmpty()) {
        logListState.animateScrollToItem(combatLogs.size - 1)
      }
    }
  }

  // Handle Boss Death & Loot Drop
  fun onBossDefeated() {
    val drops = mutableListOf<Pair<String, Long>>()
    val effectiveDropRate = dropRateMultiplier

    // Roll drop table
    for (drop in currentBoss.dropTable) {
      val boostedRate = (drop.rateDenominator / effectiveDropRate).toInt().coerceAtLeast(1)
      val roll = Random.nextInt(boostedRate)
      if (roll == 0) {
        val qty = if (drop.maxQty > drop.minQty) {
          Random.nextLong(drop.minQty.toLong(), drop.maxQty.toLong() + 1)
        } else {
          drop.minQty.toLong()
        }
        drops.add(Pair(drop.itemId, qty))

        if (drop.isRareBroadcast) {
          val itemDef = GameCatalog.getItem(drop.itemId)
          val announcement = "👑 [RARE DROP] Player received ${itemDef.name} from ${currentBoss.name}!"
          onBroadcast(announcement)
          addLog("⭐ RARE DROP: ${itemDef.name}!", 0xFFFFD700)
        }
      }
    }

    // Always drop Bounty Tokens & Coins if not already rolled
    if (drops.none { it.first == "blood_money" }) {
      drops.add(Pair("blood_money", currentBoss.bloodMoneyReward.toLong()))
    }
    if (drops.none { it.first == "coins" }) {
      drops.add(Pair("coins", Random.nextLong(3_000_000, 15_000_000)))
    }

    victoryLoot = drops
    onRecordBossKill(currentBoss.id, drops)
    onAddXp("Slayer", currentBoss.slayerXpReward.toLong())
    addLog("🏆 Victory! ${currentBoss.name} has been vanquished!", 0xFF00E676)
  }

  // Combat Attack Logic
  fun executePlayerAttack() {
    if (bossCurrentHp <= 0) return

    val isSpec = isSpecEnabled && specEnergy >= weapon.specialAttackCost
    if (isSpec) {
      specEnergy -= weapon.specialAttackCost
      isSpecEnabled = false
    }

    var hits = 1
    var damageMultiplier = 1.0
    if (isSpec) {
      when (weapon.id) {
        "dragon_claws_or" -> {
          hits = 4
          addLog("⚔️ [SPEC] Slice and Dice! Unleashing 4 rapid claw strikes!", 0xFFFF9800)
        }
        "scythe_of_vitur_overcharged" -> {
          hits = 3
          addLog("🪓 [SPEC] Bloody Cleave! Tri-directional scythe cleave!", 0xFFFF1744)
        }
        "ancient_godsword" -> {
          damageMultiplier = 1.35
          // Blood sacrifice heals player
          playerHp = (playerHp + 25).coerceAtMost(playerMaxHp)
          addLog("🩸 [SPEC] Blood Sacrifice! Healed 25 HP and amplified damage!", 0xFFE040FB)
        }
        "korasi_sword" -> {
          damageMultiplier = 1.25
          addLog("⚡ [SPEC] Disrupt! Pure lightning magic burst!", 0xFF00E5FF)
        }
        "twisted_bow_eldorath", "twisted_bow_mystic" -> {
          damageMultiplier = 1.75
          addLog("🏹 [SPEC] Celestial Pierce! Piercing magic armor!", 0xFFFFD700)
        }
        else -> {
          damageMultiplier = 1.2
        }
      }
    }

    var totalDamageDealt = 0
    for (i in 0 until hits) {
      val maxHitBase = (totalMeleeStr / 3 + 28).coerceAtLeast(18)
      val calculatedMax = (maxHitBase * damageMultiplier).toInt()
      val damage = if (hits > 1 && i > 0) {
        (totalDamageDealt / (i + 1)).coerceAtLeast(Random.nextInt(0, 20))
      } else {
        Random.nextInt(0, calculatedMax + 1)
      }
      totalDamageDealt += damage

      val isMax = damage >= (calculatedMax * 0.9)
      bossHitsplats.add(
        Hitsplat(
          damage = damage,
          isTargetPlayer = false,
          isMaxHit = isMax,
          isSpecial = isSpec
        )
      )
    }

    bossCurrentHp = (bossCurrentHp - totalDamageDealt).coerceAtLeast(0)
    addLog("You hit ${currentBoss.name} for $totalDamageDealt damage.", if (isSpec) 0xFFFF9800 else 0xFFFFFFFF)

    // Grant combat XP
    val xpSkill = when (activeCombatStyle) {
      CombatStyle.ACCURATE -> "Attack"
      CombatStyle.AGGRESSIVE -> "Strength"
      CombatStyle.DEFENSIVE -> "Defence"
      CombatStyle.RAPID -> "Ranged"
      CombatStyle.AUTOCAST -> "Magic"
    }
    onAddXp(xpSkill, (totalDamageDealt * 4L).coerceAtLeast(12L))
    onAddXp("Hitpoints", (totalDamageDealt * 1.33).toLong().coerceAtLeast(4L))

    if (bossCurrentHp <= 0) {
      onBossDefeated()
    }
  }

  // Boss Attack Logic
  fun executeBossAttack() {
    if (bossCurrentHp <= 0 || playerHp <= 0) return

    val currentPhase = currentBoss.phases.find { (bossCurrentHp.toFloat() / currentBoss.maxHp.toFloat()) <= it.hpThresholdPercent }
      ?: currentBoss.phases.last()

    var rawDamage = Random.nextInt(0, currentBoss.maxHit + 1)

    // Check prayer reduction
    val isPrayerBlocked = when {
      currentPhase.attackStyle.contains("Magic") && activePrayer == OverheadPrayer.PROTECT_MAGIC -> true
      currentPhase.attackStyle.contains("Ranged") && activePrayer == OverheadPrayer.PROTECT_MISSILES -> true
      currentPhase.attackStyle.contains("Melee") && activePrayer == OverheadPrayer.PROTECT_MELEE -> true
      else -> false
    }

    if (isPrayerBlocked) {
      rawDamage = (rawDamage * 0.15f).toInt() // 85% damage reduction
      addLog("🛡️ Your prayer absorbed the brunt of ${currentBoss.name}'s attack!", 0xFF00E5FF)
    }

    // Shield effects
    if (hasDivineShield && playerPrayer >= 3) {
      rawDamage = (rawDamage * 0.70f).toInt()
      playerPrayer = (playerPrayer - 3).coerceAtLeast(0)
    } else if (hasElysianShield && Random.nextInt(100) < 70) {
      rawDamage = (rawDamage * 0.825f).toInt()
      addLog("🔰 Elysian spirit shield deflected damage!", 0xFF81C784)
    }

    playerHp = (playerHp - rawDamage).coerceAtLeast(0)
    playerHitsplats.add(Hitsplat(damage = rawDamage, isTargetPlayer = true))
    addLog("${currentBoss.name} hit you for $rawDamage damage.", 0xFFFF1744)

    // Drain small prayer
    if (playerPrayer > 0 && Random.nextInt(100) < 30) {
      playerPrayer = (playerPrayer - 1).coerceAtLeast(0)
    }

    onUpdateVitals(playerHp, playerPrayer, specEnergy)

    if (playerHp <= 0) {
      addLog("☠️ Oh dear, you are dead! Teleporting to safety...", 0xFFFF1744)
      isAutoAttacking = false
      playerHp = playerMaxHp
      playerPrayer = playerMaxPrayer
      bossCurrentHp = currentBoss.maxHp
    }
  }

  // Combat loop
  LaunchedEffect(isAutoAttacking, bossCurrentHp, playerHp) {
    if (isAutoAttacking && bossCurrentHp > 0 && playerHp > 0) {
      while (isAutoAttacking && bossCurrentHp > 0 && playerHp > 0) {
        delay(1200) // 2 tick attack cycle
        executePlayerAttack()
        if (bossCurrentHp > 0) {
          delay(1200)
          executeBossAttack()
        }
      }
    }
  }

  // Spec energy recovery tick
  LaunchedEffect(Unit) {
    while (true) {
      delay(10_000)
      if (specEnergy < 100) {
        specEnergy = (specEnergy + 10).coerceAtMost(100)
        onUpdateVitals(playerHp, playerPrayer, specEnergy)
      }
    }
  }

  val bossHpPercent = (bossCurrentHp.toFloat() / currentBoss.maxHp.toFloat()).coerceIn(0f, 1f)
  val currentPhase = currentBoss.phases.find { (bossCurrentHp.toFloat() / currentBoss.maxHp.toFloat()) <= it.hpThresholdPercent }
    ?: currentBoss.phases.last()

  Column(
    modifier = modifier
      .fillMaxSize()
      .background(GameDarkStone)
      .padding(8.dp)
  ) {
    // Top Boss Header with Change Boss Button
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        Text(text = currentBoss.bannerEmoji, fontSize = 28.sp)
        Spacer(modifier = Modifier.width(6.dp))
        Column {
          Text(
            text = currentBoss.name,
            color = GameYellow,
            fontSize = 15.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          Text(
            text = "Lvl ${currentBoss.combatLevel} • ${currentBoss.attackStyle}",
            color = GameTextMuted,
            fontSize = 11.sp
          )
        }
      }

      GameButton(
        text = "Change Boss",
        onClick = { showBossSelector = true },
        leadingIcon = {
          Icon(Icons.Default.SwapHoriz, contentDescription = null, tint = GameGold, modifier = Modifier.size(16.dp))
        }
      )
    }

    Spacer(modifier = Modifier.height(6.dp))

    // Boss Arena Display Box
    GameBevelBox(
      modifier = Modifier.fillMaxWidth(),
      borderColor = when (currentBoss.id) {
        "nex" -> Color(0xFF9C27B0)
        "void_wyrm" -> Color(0xFF673AB7)
        "corporeal_beast" -> Color(0xFF009688)
        else -> GameBorderGold
      },
      backgroundColor = Color(0xFF191410)
    ) {
      Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = Alignment.CenterHorizontally
      ) {
        // Boss HP Bar
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "Phase: ${currentPhase.name}",
            color = GameCyan,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold
          )
          Text(
            text = "$bossCurrentHp / ${currentBoss.maxHp} HP",
            color = if (bossHpPercent > 0.3f) GameGreen else GameRed,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
        }

        Spacer(modifier = Modifier.height(3.dp))

        Box(
          modifier = Modifier
            .fillMaxWidth()
            .height(14.dp)
            .background(Color.Black, RoundedCornerShape(3.dp))
            .border(1.dp, GameBorderStone, RoundedCornerShape(3.dp))
        ) {
          Box(
            modifier = Modifier
              .fillMaxWidth(bossHpPercent)
              .height(14.dp)
              .background(
                Brush.horizontalGradient(
                  if (bossHpPercent > 0.5f) listOf(GameGreen, Color(0xFF2E7D32))
                  else if (bossHpPercent > 0.2f) listOf(GameOrange, Color(0xFFD84315))
                  else listOf(GameRed, Color(0xFFB71C1C))
                ),
                RoundedCornerShape(3.dp)
              )
          )
        }

        Spacer(modifier = Modifier.height(6.dp))

        // Interactive Classic Point-and-Click Isometric Tile Arena
        TileWorldCanvas(
          modifier = Modifier
            .fillMaxWidth()
            .height(230.dp),
          theme = when {
            currentBoss.id == "doom" -> WorldTheme.DOOM_LAIR
            currentBoss.id in listOf("yama", "araxxor", "verzik_vitur", "great_olm") -> WorldTheme.DOOM_LAIR
            else -> WorldTheme.EDGEVILLE_WILDERNESS
          },
          characterClass = player?.characterClass ?: "Warrior",
          characterGender = player?.gender ?: "Male",
          weaponType = if (weapon.id.contains("bow")) "bow" else if (weapon.id.contains("godsword")) "godsword" else "scythe",
          activePrayer = activePrayer,
          isSkulled = false,
          playerHpPercent = playerHp.toFloat() / playerMaxHp.toFloat(),
          playerCombatLevel = 126,
          equippedItems = equippedItems,
          entities = listOf(
            WorldEntity(
              id = currentBoss.id,
              name = currentBoss.name,
              tileX = 3,
              tileY = 2,
              size = 3,
              type = "boss",
              emoji = currentBoss.bannerEmoji,
              combatLevel = currentBoss.combatLevel,
              currentHp = bossCurrentHp,
              maxHp = currentBoss.maxHp
            )
          ),
          showTrueTile = true,
          isCombatMode = true,
          onTileClicked = { tx, ty ->
            addLog("Stepped to tile ($tx, $ty) to dodge boss attack mechanic!", 0xFF81C784)
          },
          onEntityClicked = {
            executePlayerAttack()
          }
        )

        // Mechanic note under arena
        Text(
          text = "⚡ Mechanic: ${currentPhase.mechanicDescription}",
          color = GameTextParchment,
          fontSize = 10.sp,
          textAlign = TextAlign.Center,
          modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
        )
      }
    }

    Spacer(modifier = Modifier.height(6.dp))

    // Player Vitals (HP, Prayer, Spec)
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      // HP
      Box(
        modifier = Modifier
          .weight(1f)
          .background(Color(0xFF2B1414), RoundedCornerShape(4.dp))
          .border(1.dp, GameRed, RoundedCornerShape(4.dp))
          .padding(vertical = 4.dp, horizontal = 6.dp),
        contentAlignment = Alignment.Center
      ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
          Text(text = "❤️ $playerHp / $playerMaxHp", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
          LinearProgressIndicator(
            progress = { (playerHp.toFloat() / playerMaxHp.toFloat()).coerceIn(0f, 1f) },
            modifier = Modifier.fillMaxWidth().height(4.dp),
            color = GameHpGreen,
            trackColor = GameHpRed
          )
        }
      }

      // Prayer
      Box(
        modifier = Modifier
          .weight(1f)
          .background(Color(0xFF102830), RoundedCornerShape(4.dp))
          .border(1.dp, GamePrayerCyan, RoundedCornerShape(4.dp))
          .padding(vertical = 4.dp, horizontal = 6.dp),
        contentAlignment = Alignment.Center
      ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
          Text(text = "✨ $playerPrayer / $playerMaxPrayer", color = GamePrayerCyan, fontSize = 11.sp, fontWeight = FontWeight.Bold)
          LinearProgressIndicator(
            progress = { (playerPrayer.toFloat() / playerMaxPrayer.toFloat()).coerceIn(0f, 1f) },
            modifier = Modifier.fillMaxWidth().height(4.dp),
            color = GamePrayerCyan,
            trackColor = Color(0xFF071820)
          )
        }
      }

      // Spec
      Box(
        modifier = Modifier
          .weight(1f)
          .background(if (isSpecEnabled) Color(0xFF5A3A05) else Color(0xFF281E10), RoundedCornerShape(4.dp))
          .border(1.dp, if (isSpecEnabled) GameYellow else GameSpecOrange, RoundedCornerShape(4.dp))
          .clickable {
            if (specEnergy >= weapon.specialAttackCost) {
              isSpecEnabled = !isSpecEnabled
            }
          }
          .padding(vertical = 4.dp, horizontal = 6.dp),
        contentAlignment = Alignment.Center
      ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
          Text(
            text = if (isSpecEnabled) "⚡ SPEC [ON]" else "⚡ SPEC $specEnergy%",
            color = if (isSpecEnabled) GameYellow else GameSpecOrange,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold
          )
          LinearProgressIndicator(
            progress = { (specEnergy / 100f).coerceIn(0f, 1f) },
            modifier = Modifier.fillMaxWidth().height(4.dp),
            color = GameSpecOrange,
            trackColor = Color(0xFF1C1306)
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(6.dp))

    // Overhead Prayers Quick Bar
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(
        text = "Overhead Prayers:",
        color = GameTextMuted,
        fontSize = 10.sp,
        fontWeight = FontWeight.Bold
      )

      Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        listOf(
          Triple(OverheadPrayer.PROTECT_MELEE, "⚔️ Melee", 0xFFFF5722),
          Triple(OverheadPrayer.PROTECT_MISSILES, "🏹 Range", 0xFF4CAF50),
          Triple(OverheadPrayer.PROTECT_MAGIC, "🧙 Magic", 0xFF2196F3),
          Triple(OverheadPrayer.PIETY, "👑 Piety", 0xFFFFD700)
        ).forEach { (prayer, label, tintColor) ->
          val isActive = activePrayer == prayer
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(4.dp))
              .background(if (isActive) Color(tintColor).copy(alpha = 0.35f) else GameMediumStone)
              .border(1.dp, if (isActive) Color(tintColor) else GameBorderStone, RoundedCornerShape(4.dp))
              .clickable {
                activePrayer = if (isActive) OverheadPrayer.NONE else prayer
              }
              .padding(horizontal = 6.dp, vertical = 4.dp)
          ) {
            Text(
              text = label,
              color = if (isActive) Color(tintColor) else GameTextParchment,
              fontSize = 10.sp,
              fontWeight = if (isActive) FontWeight.Bold else FontWeight.Normal
            )
          }
        }
      }
    }

    Spacer(modifier = Modifier.height(6.dp))

    // Quick Consumables from Inventory
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.spacedBy(6.dp),
      verticalAlignment = Alignment.CenterVertically
    ) {
      Text(text = "Quick Eat:", color = GameTextMuted, fontSize = 10.sp)

      val consumables = inventory.filter {
        val def = GameCatalog.getItem(it.itemId)
        def.isConsumable
      }.take(4)

      if (consumables.isEmpty()) {
        Text(text = "(No food in inventory)", color = Color.Gray, fontSize = 10.sp)
      } else {
        consumables.forEach { invItem ->
          val def = GameCatalog.getItem(invItem.itemId)
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(4.dp))
              .background(GameMediumStone)
              .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
              .clickable {
                // Eat/Drink
                if (def.healAmount > 0) {
                  val newHp = if (def.boostStat == "OVERHEAL") {
                    (playerHp + def.healAmount).coerceAtMost(playerMaxHp + 22)
                  } else {
                    (playerHp + def.healAmount).coerceAtMost(playerMaxHp)
                  }
                  playerHp = newHp
                  playerHitsplats.add(Hitsplat(damage = def.healAmount, isTargetPlayer = true, isHeal = true))
                  addLog("Ate ${def.name}, restoring ${def.healAmount} HP.", 0xFF43A047)
                }
                if (def.prayerRestore > 0) {
                  playerPrayer = (playerPrayer + def.prayerRestore).coerceAtMost(playerMaxPrayer)
                  addLog("Drank ${def.name}, restoring prayer.", 0xFF00E5FF)
                }
                onConsumeItem(invItem.slotIndex)
                onUpdateVitals(playerHp, playerPrayer, specEnergy)
              }
              .padding(horizontal = 6.dp, vertical = 3.dp)
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(text = def.iconEmoji, fontSize = 14.sp)
              Spacer(modifier = Modifier.width(3.dp))
              Text(text = "${invItem.amount}x", color = GameYellow, fontSize = 10.sp, fontWeight = FontWeight.Bold)
            }
          }
        }
      }
    }

    Spacer(modifier = Modifier.height(6.dp))

    // Attack Action Controls
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
      GameButton(
        text = if (isAutoAttacking) "⏹️ Stop Combat" else "⚔️ Auto-Fight",
        onClick = {
          if (bossCurrentHp <= 0) {
            bossCurrentHp = currentBoss.maxHp
          }
          isAutoAttacking = !isAutoAttacking
        },
        modifier = Modifier.weight(1f),
        isPrimary = !isAutoAttacking
      )

      GameButton(
        text = "Single Hit",
        onClick = {
          if (bossCurrentHp <= 0) {
            bossCurrentHp = currentBoss.maxHp
          }
          executePlayerAttack()
          if (bossCurrentHp > 0) {
            scope.launch {
              delay(600)
              executeBossAttack()
            }
          }
        },
        modifier = Modifier.weight(1f)
      )

      GameButton(
        text = "Respawn",
        onClick = {
          bossCurrentHp = currentBoss.maxHp
          addLog("Respawned ${currentBoss.name} at full health.", 0xFFE0E0E0)
        }
      )
    }

    Spacer(modifier = Modifier.height(6.dp))

    // Combat Log Feed
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .weight(1f)
        .background(Color(0xFF0F0E0C), RoundedCornerShape(4.dp))
        .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
        .padding(6.dp)
    ) {
      LazyColumn(
        state = logListState,
        modifier = Modifier.fillMaxSize()
      ) {
        items(combatLogs) { log ->
          Text(
            text = log.text,
            color = Color(log.colorHex),
            fontSize = 10.sp,
            fontFamily = GameFontFamily,
            modifier = Modifier.padding(vertical = 1.dp)
          )
        }
      }
    }
  }

  // Boss Selection Dialog
  if (showBossSelector) {
    AlertDialog(
      onDismissRequest = { showBossSelector = false },
      title = {
        Text(
          text = "Choose Your Encounter",
          color = GameGold,
          fontFamily = GameFontFamily,
          fontWeight = FontWeight.Bold
        )
      },
      text = {
        val raidIds = setOf("doom", "yama", "araxxor", "verzik_vitur", "great_olm", "tumeken_warden")
        val filteredBosses = when (bossCategory) {
          1 -> GameCatalog.BOSSES.filter { it.id in raidIds }
          2 -> GameCatalog.BOSSES.filter { it.id !in raidIds }
          else -> GameCatalog.BOSSES
        }

        Column(modifier = Modifier.fillMaxWidth()) {
          // Category selector
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .background(GameDarkStone, RoundedCornerShape(4.dp))
              .padding(2.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            listOf("All (${GameCatalog.BOSSES.size})", "🔥 Raids (6)", "⚔️ World (6)").forEachIndexed { idx, title ->
              val isSel = bossCategory == idx
              Box(
                modifier = Modifier
                  .weight(1f)
                  .clip(RoundedCornerShape(4.dp))
                  .background(if (isSel) GameMediumStone else Color.Transparent)
                  .border(1.dp, if (isSel) GameBorderGold else Color.Transparent, RoundedCornerShape(4.dp))
                  .clickable { bossCategory = idx }
                  .padding(vertical = 4.dp),
                contentAlignment = Alignment.Center
              ) {
                Text(
                  text = title,
                  color = if (isSel) GameYellow else GameTextMuted,
                  fontSize = 10.sp,
                  fontWeight = FontWeight.Bold,
                  maxLines = 1
                )
              }
            }
          }

          Spacer(modifier = Modifier.height(8.dp))

          LazyColumn(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            items(filteredBosses) { boss ->
              val isSelected = boss.id == currentBoss.id
              val isRaid = boss.id in raidIds
              Card(
                colors = CardDefaults.cardColors(
                  containerColor = if (isSelected) Color(0xFF382A15) else GameMediumStone
                ),
                modifier = Modifier
                  .fillMaxWidth()
                  .border(
                    1.dp,
                    if (isSelected) GameBorderGold else (if (isRaid) GameCyan.copy(alpha = 0.5f) else GameBorderStone),
                    RoundedCornerShape(6.dp)
                  )
                  .clickable {
                    currentBoss = boss
                    bossCurrentHp = boss.maxHp
                    showBossSelector = false
                    addLog("Teleported to ${boss.name}'s lair!", 0xFFFFD700)
                  }
              ) {
                Row(
                  modifier = Modifier.padding(10.dp),
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Text(text = boss.bannerEmoji, fontSize = 28.sp)
                  Spacer(modifier = Modifier.width(8.dp))
                  Column {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                      Text(
                        text = boss.name,
                        color = if (isSelected) GameYellow else GameTextParchment,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold
                      )
                      if (isRaid) {
                        Spacer(modifier = Modifier.width(4.dp))
                        Box(
                          modifier = Modifier
                            .background(Color(0xFF00384D), RoundedCornerShape(3.dp))
                            .border(1.dp, GameCyan, RoundedCornerShape(3.dp))
                            .padding(horizontal = 4.dp, vertical = 1.dp)
                        ) {
                          Text(text = "RAID", color = GameCyan, fontSize = 8.sp, fontWeight = FontWeight.Black)
                        }
                      }
                    }
                    Text(
                      text = "Lvl ${boss.combatLevel} • ${boss.maxHp} HP",
                      color = GameTextMuted,
                      fontSize = 11.sp
                    )
                    Text(
                      text = boss.description,
                      color = Color.LightGray,
                      fontSize = 10.sp,
                      maxLines = 2
                    )
                  }
                }
              }
            }
          }
        }
      },
      confirmButton = {
        GameButton(text = "Close", onClick = { showBossSelector = false })
      },
      containerColor = GameDarkStone
    )
  }

  // Victory Loot Dialog
  victoryLoot?.let { lootList ->
    AlertDialog(
      onDismissRequest = { victoryLoot = null },
      title = {
        Row(verticalAlignment = Alignment.CenterVertically) {
          Text(text = "✨", fontSize = 22.sp)
          Spacer(modifier = Modifier.width(6.dp))
          Text(
            text = "Victory Loot Beam!",
            color = GameGold,
            fontFamily = GameFontFamily,
            fontWeight = FontWeight.Bold
          )
        }
      },
      text = {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
          Text(
            text = "You defeated ${currentBoss.name}!",
            color = GameTextParchment,
            fontSize = 12.sp
          )
          Spacer(modifier = Modifier.height(10.dp))
          LazyRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            items(lootList) { (itemId, qty) ->
              val itemDef = GameCatalog.getItem(itemId)
              Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier.width(70.dp)
              ) {
                GameItemSlot(item = itemDef, amount = qty)
                Spacer(modifier = Modifier.height(3.dp))
                Text(
                  text = itemDef.name,
                  color = when (itemDef.tier) {
                    com.example.data.model.ItemTier.MYTHIC -> Color(0xFFE040FB)
                    com.example.data.model.ItemTier.LEGENDARY -> GameGold
                    com.example.data.model.ItemTier.RARE -> GameCyan
                    else -> Color.White
                  },
                  fontSize = 9.sp,
                  maxLines = 2,
                  textAlign = TextAlign.Center
                )
              }
            }
          }
        }
      },
      confirmButton = {
        GameButton(
          text = "Collect Rewards",
          onClick = {
            victoryLoot = null
            bossCurrentHp = currentBoss.maxHp
          },
          isPrimary = true
        )
      },
      containerColor = GameDarkStone
    )
  }
}
