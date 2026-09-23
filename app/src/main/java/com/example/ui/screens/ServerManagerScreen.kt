package com.example.ui.screens

import com.example.ui.theme.OsrsFontFamily

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.Casino
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.VolunteerActivism
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.CollectionLogEntity
import com.example.data.local.ServerSettingsEntity
import com.example.data.model.GameCatalog
import com.example.data.model.ItemDefinition
import com.example.data.model.ItemTier
import com.example.ui.components.OsrsBevelBox
import com.example.ui.components.OsrsButton
import com.example.ui.components.OsrsItemSlot
import com.example.ui.components.formatGp
import com.example.ui.components.formatGpAbbreviated
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsLightStone
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.random.Random

@Composable
fun ServerManagerScreen(
  settings: ServerSettingsEntity?,
  collectionLog: List<CollectionLogEntity>,
  playerCoins: Long,
  onUpdateSettings: (ServerSettingsEntity) -> Unit,
  onDonateWellOfGoodwill: (amount: Long) -> Unit,
  onSpawnItem: (itemId: String, qty: Long) -> Unit,
  onBroadcast: (String) -> Unit,
  modifier: Modifier = Modifier
) {
  val scope = rememberCoroutineScope()
  var currentSettings by remember(settings) {
    mutableStateOf(
      settings ?: ServerSettingsEntity(
        id = 1,
        xpMultiplier = 50,
        dropRateMultiplier = 2.5f,
        doubleDropsActive = false,
        wellOfGoodwillDonated = 420_000_000L,
        wellOfGoodwillGoal = 1_000_000_000L,
        serverMode = "REGULAR"
      )
    )
  }

  var selectedSubTab by remember { mutableIntStateOf(0) } // 0 = Config, 1 = Goodwill & Mystery Box, 2 = Spawner (::item), 3 = Collection Log
  var spawnerSearch by remember { mutableStateOf("") }
  var isSpinningMysteryBox by remember { mutableStateOf(false) }
  var mysteryBoxReward by remember { mutableStateOf<ItemDefinition?>(null) }
  var mysteryBoxRewardQty by remember { mutableStateOf(1L) }

  val collectionLogMap = remember(collectionLog) {
    collectionLog.associateBy { it.key }
  }

  Column(
    modifier = modifier
      .fillMaxSize()
      .background(OsrsDarkStone)
      .padding(8.dp)
  ) {
    // Manager Sub-Navigation Tabs
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(OsrsMediumStone, RoundedCornerShape(4.dp))
        .border(1.dp, OsrsBorderStone, RoundedCornerShape(4.dp))
        .padding(3.dp),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      listOf("⚙️ Rates", "🎁 Boxes & Well", "🪄 ::item Spawner", "⭐ Collection Log").forEachIndexed { index, title ->
        val isSelected = selectedSubTab == index
        Box(
          modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(4.dp))
            .background(if (isSelected) OsrsLightStone else Color.Transparent)
            .border(
              1.dp,
              if (isSelected) OsrsBorderGold else Color.Transparent,
              RoundedCornerShape(4.dp)
            )
            .clickable { selectedSubTab = index }
            .padding(vertical = 6.dp),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = title,
            color = if (isSelected) OsrsYellow else OsrsTextParchment,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(8.dp))

    when (selectedSubTab) {
      0 -> {
        // Server Rates & Game Mode Configuration
        Column(
          modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState()),
          verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          OsrsBevelBox(modifier = Modifier.fillMaxWidth()) {
            Column {
              Text(
                text = "Server XP Multiplier",
                color = OsrsGold,
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily
              )
              Text(
                text = "Adjust combat and skilling progression speed.",
                color = OsrsTextMuted,
                fontSize = 10.sp
              )
              Spacer(modifier = Modifier.height(6.dp))

              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                listOf(10, 50, 100, 250).forEach { rate ->
                  val isSelected = currentSettings.xpMultiplier == rate
                  OsrsButton(
                    text = "${rate}x Rate",
                    onClick = {
                      val updated = currentSettings.copy(xpMultiplier = rate)
                      currentSettings = updated
                      onUpdateSettings(updated)
                    },
                    modifier = Modifier.weight(1f),
                    isPrimary = isSelected
                  )
                }
              }
            }
          }

          OsrsBevelBox(modifier = Modifier.fillMaxWidth()) {
            Column {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
              ) {
                Text(
                  text = "Drop Rate Multiplier",
                  color = OsrsGold,
                  fontSize = 13.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = OsrsFontFamily
                )
                Text(
                  text = "${String.format(java.util.Locale.US, "%.1f", currentSettings.dropRateMultiplier)}x",
                  color = OsrsYellow,
                  fontSize = 13.sp,
                  fontWeight = FontWeight.Bold
                )
              }
              Text(
                text = "Increases chance of obtaining unique boss loot and rare drops.",
                color = OsrsTextMuted,
                fontSize = 10.sp
              )
              Spacer(modifier = Modifier.height(4.dp))

              Slider(
                value = currentSettings.dropRateMultiplier,
                onValueChange = { newRate ->
                  val updated = currentSettings.copy(dropRateMultiplier = (Math.round(newRate * 10) / 10.0).toFloat())
                  currentSettings = updated
                  onUpdateSettings(updated)
                },
                valueRange = 1.0f..5.0f,
                steps = 7,
                colors = SliderDefaults.colors(
                  thumbColor = OsrsGold,
                  activeTrackColor = OsrsBorderGold,
                  inactiveTrackColor = OsrsBorderStone
                )
              )
            }
          }

          OsrsBevelBox(modifier = Modifier.fillMaxWidth()) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Column(modifier = Modifier.weight(1f)) {
                Text(
                  text = "Double Drops Weekend",
                  color = OsrsYellow,
                  fontSize = 13.sp,
                  fontWeight = FontWeight.Bold
                )
                Text(
                  text = "Doubles the quantity of all boss drops and casket rewards.",
                  color = OsrsTextMuted,
                  fontSize = 10.sp
                )
              }

              Switch(
                checked = currentSettings.doubleDropsActive,
                onCheckedChange = { active ->
                  val updated = currentSettings.copy(doubleDropsActive = active)
                  currentSettings = updated
                  onUpdateSettings(updated)
                  if (active) {
                    onBroadcast("🏆 [SERVER] Double Drops Weekend has been activated by the server host!")
                  }
                },
                colors = SwitchDefaults.colors(
                  checkedThumbColor = OsrsGold,
                  checkedTrackColor = Color(0xFF4A3C20)
                )
              )
            }
          }

          OsrsBevelBox(modifier = Modifier.fillMaxWidth()) {
            Column {
              Text(
                text = "Server Mode",
                color = OsrsGold,
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily
              )
              Text(
                text = "Set account restrictions and private server ruleset.",
                color = OsrsTextMuted,
                fontSize = 10.sp
              )
              Spacer(modifier = Modifier.height(6.dp))

              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                listOf(
                  Triple("REGULAR", "Regular", "Full access to GE & trade"),
                  Triple("IRONMAN", "Ironman", "Self-sufficient (No GE)"),
                  Triple("HARDCORE", "Hardcore", "1 Life only")
                ).forEach { (mode, label, desc) ->
                  val isSelected = currentSettings.serverMode == mode
                  OsrsButton(
                    text = label,
                    onClick = {
                      val updated = currentSettings.copy(serverMode = mode)
                      currentSettings = updated
                      onUpdateSettings(updated)
                    },
                    modifier = Modifier.weight(1f),
                    isPrimary = isSelected
                  )
                }
              }
            }
          }
        }
      }

      1 -> {
        // Well of Goodwill & Mystery Box Opener
        Column(
          modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState()),
          verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          // Well of Goodwill Card
          val donated = currentSettings.wellOfGoodwillDonated
          val goal = currentSettings.wellOfGoodwillGoal
          val progress = (donated.toFloat() / goal.toFloat()).coerceIn(0f, 1f)

          OsrsBevelBox(modifier = Modifier.fillMaxWidth()) {
            Column {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
              ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                  Text(text = "⛲", fontSize = 24.sp)
                  Spacer(modifier = Modifier.width(6.dp))
                  Text(
                    text = "Well of Goodwill",
                    color = OsrsGold,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = OsrsFontFamily
                  )
                }
                Text(
                  text = "${(progress * 100).toInt()}%",
                  color = OsrsGreen,
                  fontSize = 12.sp,
                  fontWeight = FontWeight.Bold
                )
              }

              Text(
                text = "Donate GP to fill the well! Reaching 1B GP triggers server-wide +50% Drop Rate for 2 hours!",
                color = OsrsTextMuted,
                fontSize = 10.sp
              )

              Spacer(modifier = Modifier.height(6.dp))

              LinearProgressIndicator(
                progress = { progress },
                modifier = Modifier
                  .fillMaxWidth()
                  .height(10.dp)
                  .clip(RoundedCornerShape(5.dp)),
                color = OsrsGreen,
                trackColor = Color(0xFF14120E)
              )

              Spacer(modifier = Modifier.height(4.dp))

              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
              ) {
                Text(text = formatGp(donated), color = OsrsYellow, fontSize = 10.sp)
                Text(text = "Goal: ${formatGp(goal)}", color = OsrsTextParchment, fontSize = 10.sp)
              }

              Spacer(modifier = Modifier.height(8.dp))

              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                listOf(10_000_000L, 50_000_000L, 100_000_000L).forEach { donateAmount ->
                  OsrsButton(
                    text = "Donate ${formatGpAbbreviated(donateAmount)}",
                    onClick = {
                      if (playerCoins >= donateAmount) {
                        onDonateWellOfGoodwill(donateAmount)
                        val newDonated = donated + donateAmount
                        val updated = currentSettings.copy(wellOfGoodwillDonated = newDonated)
                        currentSettings = updated
                        onUpdateSettings(updated)
                        onBroadcast("⚡ [GOODWILL] A generous adventurer donated ${formatGpAbbreviated(donateAmount)} to the Well of Goodwill!")
                      }
                    },
                    modifier = Modifier.weight(1f),
                    enabled = playerCoins >= donateAmount,
                    isPrimary = donateAmount >= 50_000_000L
                  )
                }
              }
            }
          }

          // Mystery Box Roulette Opener Card
          OsrsBevelBox(modifier = Modifier.fillMaxWidth()) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
              Text(
                text = "🎰 Impact Mystery Box Machine",
                color = OsrsGold,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily
              )
              Text(
                text = "Spin the wheel for rare custom items, weapons, and 50M cash caskets!",
                color = OsrsTextMuted,
                fontSize = 10.sp,
                textAlign = TextAlign.Center
              )

              Spacer(modifier = Modifier.height(10.dp))

              // Animated Rolling Carousel preview
              Box(
                modifier = Modifier
                  .fillMaxWidth()
                  .height(80.dp)
                  .background(Color(0xFF16130F), RoundedCornerShape(6.dp))
                  .border(1.5.dp, OsrsBorderGold, RoundedCornerShape(6.dp)),
                contentAlignment = Alignment.Center
              ) {
                if (isSpinningMysteryBox) {
                  Text(
                    text = listOf("⚔️", "🏹", "🪓", "🛡️", "📦", "🔮", "🩸", "🪙").random(),
                    fontSize = 38.sp
                  )
                } else if (mysteryBoxReward != null) {
                  Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(text = mysteryBoxReward!!.iconEmoji, fontSize = 32.sp)
                    Text(
                      text = "${mysteryBoxRewardQty}x ${mysteryBoxReward!!.name}!",
                      color = when (mysteryBoxReward!!.tier) {
                        ItemTier.MYTHIC -> Color(0xFFE040FB)
                        ItemTier.LEGENDARY -> OsrsGold
                        else -> OsrsCyan
                      },
                      fontSize = 11.sp,
                      fontWeight = FontWeight.Bold
                    )
                  }
                } else {
                  Text(
                    text = "🎁 Tap below to Spin!",
                    color = OsrsYellow,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold
                  )
                }
              }

              Spacer(modifier = Modifier.height(8.dp))

              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
              ) {
                OsrsButton(
                  text = "Open Impact Box",
                  onClick = {
                    scope.launch {
                      isSpinningMysteryBox = true
                      delay(1500)
                      isSpinningMysteryBox = false
                      val possibleRewards = listOf(
                        Pair("twisted_bow_impact", 1L),
                        Pair("dragon_claws_or", 1L),
                        Pair("ancient_godsword", 1L),
                        Pair("casket_50m", 1L),
                        Pair("dark_relic", 1L),
                        Pair("torva_full_helm", 1L),
                        Pair("cooked_shark", 100L),
                        Pair("blood_money", 250L)
                      )
                      val (rewardId, qty) = possibleRewards.random()
                      val rewardDef = GameCatalog.getItem(rewardId)
                      mysteryBoxReward = rewardDef
                      mysteryBoxRewardQty = qty
                      onSpawnItem(rewardId, qty)
                      if (rewardDef.tier == ItemTier.MYTHIC || rewardDef.tier == ItemTier.LEGENDARY) {
                        onBroadcast("🎁 [MYSTERY BOX] Lucky player pulled ${rewardDef.name} from an Impact Mystery Box!")
                      }
                    }
                  },
                  modifier = Modifier.weight(1f),
                  enabled = !isSpinningMysteryBox,
                  isPrimary = true
                )

                OsrsButton(
                  text = "Open Ultra Box",
                  onClick = {
                    scope.launch {
                      isSpinningMysteryBox = true
                      delay(1500)
                      isSpinningMysteryBox = false
                      val possibleRewards = listOf(
                        Pair("void_scythe", 1L),
                        Pair("twisted_bow_impact", 1L),
                        Pair("torva_platebody", 1L),
                        Pair("divine_spirit_shield", 1L),
                        Pair("casket_50m", 2L),
                        Pair("infernal_max_cape", 1L)
                      )
                      val (rewardId, qty) = possibleRewards.random()
                      val rewardDef = GameCatalog.getItem(rewardId)
                      mysteryBoxReward = rewardDef
                      mysteryBoxRewardQty = qty
                      onSpawnItem(rewardId, qty)
                      onBroadcast("✨ [ULTRA BOX] Legendary loot! Player obtained ${rewardDef.name}!")
                    }
                  },
                  modifier = Modifier.weight(1f),
                  enabled = !isSpinningMysteryBox,
                  isPrimary = true
                )
              }
            }
          }
        }
      }

      2 -> {
        // Private Server Item Spawner (::item)
        Column(modifier = Modifier.fillMaxSize()) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Column {
              Text(
                text = "::item Command Spawner",
                color = OsrsGold,
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily
              )
              Text(
                text = "Private server admin test sandbox. Spawn any custom item!",
                color = OsrsTextMuted,
                fontSize = 10.sp
              )
            }
          }

          Spacer(modifier = Modifier.height(6.dp))

          OutlinedTextField(
            value = spawnerSearch,
            onValueChange = { spawnerSearch = it },
            placeholder = { Text("Filter items...", color = Color.Gray, fontSize = 11.sp) },
            singleLine = true,
            modifier = Modifier
              .fillMaxWidth()
              .height(44.dp),
            colors = TextFieldDefaults.colors(
              focusedContainerColor = OsrsMediumStone,
              unfocusedContainerColor = OsrsMediumStone,
              focusedTextColor = Color.White,
              unfocusedTextColor = Color.White,
              focusedIndicatorColor = OsrsBorderGold,
              unfocusedIndicatorColor = OsrsBorderStone
            )
          )

          Spacer(modifier = Modifier.height(6.dp))

          val filteredItems = GameCatalog.ITEMS.values.filter {
            spawnerSearch.isBlank() || it.name.contains(spawnerSearch, ignoreCase = true)
          }

          LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            items(filteredItems) { itemDef ->
              Card(
                colors = CardDefaults.cardColors(containerColor = OsrsMediumStone),
                modifier = Modifier
                  .fillMaxWidth()
                  .border(1.dp, OsrsBorderStone, RoundedCornerShape(6.dp))
              ) {
                Row(
                  modifier = Modifier
                    .fillMaxWidth()
                    .padding(8.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.SpaceBetween
                ) {
                  Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f)
                  ) {
                    OsrsItemSlot(item = itemDef)
                    Spacer(modifier = Modifier.width(8.dp))
                    Column {
                      Text(
                        text = itemDef.name,
                        color = when (itemDef.tier) {
                          ItemTier.MYTHIC -> Color(0xFFE040FB)
                          ItemTier.LEGENDARY -> OsrsGold
                          ItemTier.RARE -> OsrsCyan
                          else -> Color.White
                        },
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                      )
                      Text(
                        text = "ID: ::item ${itemDef.id} • ${itemDef.tier.label}",
                        color = OsrsTextMuted,
                        fontSize = 10.sp,
                        fontFamily = OsrsFontFamily
                      )
                    }
                  }

                  Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    OsrsButton(
                      text = "+1",
                      onClick = { onSpawnItem(itemDef.id, 1L) }
                    )
                    if (itemDef.id == "coins" || itemDef.id == "blood_money" || itemDef.isConsumable) {
                      OsrsButton(
                        text = "+100",
                        onClick = { onSpawnItem(itemDef.id, if (itemDef.id == "coins") 50_000_000L else 100L) },
                        isPrimary = true
                      )
                    }
                  }
                }
              }
            }
          }
        }
      }

      3 -> {
        // Collection Log Viewer
        Column(modifier = Modifier.fillMaxSize()) {
          Text(
            text = "Collection Log",
            color = OsrsGold,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = OsrsFontFamily
          )
          Text(
            text = "Track all unique boss drops obtained on your account.",
            color = OsrsTextMuted,
            fontSize = 10.sp
          )

          Spacer(modifier = Modifier.height(6.dp))

          LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            items(GameCatalog.BOSSES) { boss ->
              OsrsBevelBox(modifier = Modifier.fillMaxWidth()) {
                Column {
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                      Text(text = boss.bannerEmoji, fontSize = 20.sp)
                      Spacer(modifier = Modifier.width(6.dp))
                      Text(
                        text = boss.name,
                        color = OsrsYellow,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                      )
                    }

                    val totalUnique = boss.dropTable.filter { it.isRareBroadcast }.size
                    val unlockedUnique = boss.dropTable.filter { drop ->
                      val logKey = "${boss.id}_${drop.itemId}"
                      (collectionLogMap[logKey]?.count ?: 0) > 0
                    }.size

                    Text(
                      text = "$unlockedUnique / $totalUnique Completed",
                      color = if (unlockedUnique >= totalUnique) OsrsGreen else OsrsTextMuted,
                      fontSize = 10.sp,
                      fontWeight = FontWeight.Bold
                    )
                  }

                  Spacer(modifier = Modifier.height(6.dp))

                  LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(boss.dropTable.filter { it.isRareBroadcast }) { drop ->
                      val itemDef = GameCatalog.getItem(drop.itemId)
                      val logKey = "${boss.id}_${drop.itemId}"
                      val count = collectionLogMap[logKey]?.count ?: 0
                      val isUnlocked = count > 0

                      Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.width(64.dp)
                      ) {
                        Box(
                          modifier = Modifier
                            .size(44.dp)
                            .background(
                              if (isUnlocked) Color(0xFF2E2415) else Color(0xFF141210),
                              RoundedCornerShape(4.dp)
                            )
                            .border(
                              1.dp,
                              if (isUnlocked) OsrsBorderGold else Color(0xFF2C2620),
                              RoundedCornerShape(4.dp)
                            ),
                          contentAlignment = Alignment.Center
                        ) {
                          if (isUnlocked) {
                            Text(text = itemDef.iconEmoji, fontSize = 22.sp)
                          } else {
                            Icon(
                              Icons.Default.Lock,
                              contentDescription = "Locked",
                              tint = Color.DarkGray,
                              modifier = Modifier.size(18.dp)
                            )
                          }
                        }

                        Spacer(modifier = Modifier.height(2.dp))

                        Text(
                          text = itemDef.name,
                          color = if (isUnlocked) OsrsTextParchment else Color.DarkGray,
                          fontSize = 8.sp,
                          maxLines = 1,
                          textAlign = TextAlign.Center
                        )
                        Text(
                          text = if (isUnlocked) "Count: $count" else "1/${drop.rateDenominator}",
                          color = if (isUnlocked) OsrsGreen else Color.Gray,
                          fontSize = 8.sp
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
