package com.example.ui.screens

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
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.InventoryItemEntity
import com.example.data.model.GameCatalog
import com.example.data.model.MagicRangedConfig
import com.example.data.model.OverheadPrayer
import com.example.data.model.SpellDefinition
import com.example.data.model.SpellType
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GamePrayerCyan
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

data class GamePrayerDef(
  val id: String,
  val name: String,
  val level: Int,
  val iconEmoji: String,
  val drainRate: Int,
  val overhead: OverheadPrayer = OverheadPrayer.NONE,
  val description: String
)

@Composable
fun PrayerSpellbookScreen(
  currentPrayer: Int,
  maxPrayer: Int,
  magicLevel: Int = 1,
  activeOverhead: OverheadPrayer,
  inventory: List<InventoryItemEntity> = emptyList(),
  equippedWeaponId: String? = null,
  selectedSpellId: String? = null,
  isAutocastActive: Boolean = false,
  onToggleOverhead: (OverheadPrayer) -> Unit,
  onDrainPrayer: (Int) -> Unit,
  onSelectSpell: (SpellDefinition?) -> Unit,
  onToggleAutocast: () -> Unit,
  onCastUtilitySpell: (SpellDefinition) -> Unit,
  onBroadcast: (String) -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedTab by remember { mutableIntStateOf(0) } // 0 = Prayers, 1 = Spellbook
  val activePrayers = remember { mutableStateListOf<String>() }

  val prayers = remember {
    listOf(
      GamePrayerDef("thick_skin", "Thick Skin", 1, "🛡️", 3, description = "+5% Defence"),
      GamePrayerDef("burst_strength", "Burst of Strength", 4, "💪", 3, description = "+5% Strength"),
      GamePrayerDef("clarity_thought", "Clarity of Thought", 7, "🧠", 3, description = "+5% Attack"),
      GamePrayerDef("rock_skin", "Rock Skin", 10, "🪨", 6, description = "+10% Defence"),
      GamePrayerDef("superhuman_str", "Superhuman Strength", 13, "💥", 6, description = "+10% Strength"),
      GamePrayerDef("improved_refl", "Improved Reflexes", 16, "⚡", 6, description = "+10% Attack"),
      GamePrayerDef("rapid_restore", "Rapid Restore", 19, "⏳", 1, description = "2x stat restoration"),
      GamePrayerDef("rapid_heal", "Rapid Heal", 22, "❤️", 2, description = "2x HP restoration"),
      GamePrayerDef("protect_item", "Protect Item", 25, "👑", 2, description = "Keep 1 extra item upon death"),
      GamePrayerDef("steel_skin", "Steel Skin", 28, "⚙️", 12, description = "+15% Defence"),
      GamePrayerDef("ultimate_str", "Ultimate Strength", 31, "🔥", 12, description = "+15% Strength"),
      GamePrayerDef("incredible_refl", "Incredible Reflexes", 34, "🗡️", 12, description = "+15% Attack"),
      GamePrayerDef(
        id = "prot_magic",
        name = "Protect from Magic",
        level = 37,
        iconEmoji = "🧙",
        drainRate = 12,
        overhead = OverheadPrayer.PROTECT_MAGIC,
        description = "Blocks 100% PvM magic / 40% PvP magic"
      ),
      GamePrayerDef(
        id = "prot_missiles",
        name = "Protect from Missiles",
        level = 40,
        iconEmoji = "🏹",
        drainRate = 12,
        overhead = OverheadPrayer.PROTECT_MISSILES,
        description = "Blocks 100% PvM ranged / 40% PvP ranged"
      ),
      GamePrayerDef(
        id = "prot_melee",
        name = "Protect from Melee",
        level = 43,
        iconEmoji = "⚔️",
        drainRate = 12,
        overhead = OverheadPrayer.PROTECT_MELEE,
        description = "Blocks 100% PvM melee / 40% PvP melee"
      ),
      GamePrayerDef("smite", "Smite", 52, "💀", 18, overhead = OverheadPrayer.SMITE, description = "Drains enemy prayer by 25% of damage dealt"),
      GamePrayerDef("chivalry", "Chivalry", 60, "🏰", 24, description = "+15% Atk, +18% Str, +20% Def"),
      GamePrayerDef("piety", "Piety", 70, "✨", 24, overhead = OverheadPrayer.PIETY, description = "+20% Atk, +23% Str, +25% Def"),
      GamePrayerDef("rigour", "Rigour", 74, "🎯", 24, overhead = OverheadPrayer.RIGOUR, description = "+20% Range, +23% Range Str, +25% Def"),
      GamePrayerDef("augury", "Augury", 77, "🔮", 24, overhead = OverheadPrayer.AUGURY, description = "+25% Magic, +25% Def")
    )
  }

  val isStaffEquipped = equippedWeaponId != null && (equippedWeaponId.startsWith("staff") || equippedWeaponId.contains("staff"))

  val invRunePairs = remember(inventory) {
    inventory.map { it.itemId to it.amount }
  }

  val spellList = remember { MagicRangedConfig.SPELLS.values.toList() }

  Column(
    modifier = modifier
      .fillMaxSize()
      .background(GameDarkStone)
      .padding(6.dp)
  ) {
    // Top Tabs: Prayers vs Spellbook
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF221D17), RoundedCornerShape(4.dp))
        .border(1.dp, Color(0xFF382F24), RoundedCornerShape(4.dp))
        .padding(3.dp),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      listOf("✝️ Prayer Book" to 0, "🔮 Standard Spellbook" to 1).forEach { (label, idx) ->
        val isSelected = selectedTab == idx
        Box(
          modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(3.dp))
            .background(if (isSelected) Color(0xFF4A3920) else Color.Transparent)
            .border(1.dp, if (isSelected) GameBorderGold else Color.Transparent, RoundedCornerShape(3.dp))
            .clickable { selectedTab = idx }
            .padding(vertical = 6.dp),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = label,
            color = if (isSelected) GameYellow else GameTextParchment,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(6.dp))

    if (selectedTab == 0) {
      // PRAYER BOOK VIEW
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .background(Color(0xFF1B1713), RoundedCornerShape(3.dp))
          .border(1.dp, GameBorderStone, RoundedCornerShape(3.dp))
          .padding(horizontal = 8.dp, vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Text(
          text = "Prayer Points: $currentPrayer / $maxPrayer",
          color = GamePrayerCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )

        if (activeOverhead != OverheadPrayer.NONE) {
          Text(
            text = "Active: ${activeOverhead.title}",
            color = GameYellow,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }

      Spacer(modifier = Modifier.height(6.dp))

      LazyVerticalGrid(
        columns = GridCells.Fixed(4),
        modifier = Modifier.weight(1f),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp)
      ) {
        items(prayers) { pray ->
          val isOverheadActive = pray.overhead != OverheadPrayer.NONE && activeOverhead == pray.overhead
          val isRegularActive = activePrayers.contains(pray.id)
          val isActive = isOverheadActive || isRegularActive

          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(3.dp))
              .background(if (isActive) Color(0xFF382A15) else Color(0xFF1A1612))
              .border(
                1.5.dp,
                if (isActive) GameGold else Color(0xFF382F24),
                RoundedCornerShape(3.dp)
              )
              .clickable {
                if (currentPrayer <= 0) {
                  onBroadcast("You have run out of prayer points!")
                  return@clickable
                }

                if (pray.overhead != OverheadPrayer.NONE) {
                  if (activeOverhead == pray.overhead) {
                    onToggleOverhead(OverheadPrayer.NONE)
                    onBroadcast("Disabled ${pray.name}")
                  } else {
                    onToggleOverhead(pray.overhead)
                    onDrainPrayer(1)
                    onBroadcast("Activated ${pray.name}!")
                  }
                } else {
                  if (activePrayers.contains(pray.id)) {
                    activePrayers.remove(pray.id)
                    onBroadcast("Disabled ${pray.name}")
                  } else {
                    activePrayers.add(pray.id)
                    onDrainPrayer(1)
                    onBroadcast("Activated ${pray.name}!")
                  }
                }
              }
              .padding(4.dp)
              .testTag("prayer_${pray.id}"),
            contentAlignment = Alignment.Center
          ) {
            Column(
              horizontalAlignment = Alignment.CenterHorizontally,
              verticalArrangement = Arrangement.Center
            ) {
              Text(
                text = pray.iconEmoji,
                fontSize = 22.sp
              )
              Text(
                text = pray.name,
                color = if (isActive) GameYellow else GameTextParchment,
                fontSize = 9.sp,
                maxLines = 1,
                textAlign = TextAlign.Center,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
              Text(
                text = "Lvl ${pray.level}",
                color = GameCyan,
                fontSize = 8.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }
          }
        }
      }
    } else {
      // SPELLBOOK VIEW
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .background(Color(0xFF1B1713), RoundedCornerShape(3.dp))
          .border(1.dp, GameBorderStone, RoundedCornerShape(3.dp))
          .padding(horizontal = 8.dp, vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Column {
          Text(
            text = "Magic Level: $magicLevel",
            color = Color(0xFF80DEEA),
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
          if (selectedSpellId != null) {
            val sel = MagicRangedConfig.SPELLS[selectedSpellId]
            Text(
              text = "Selected: ${sel?.name ?: selectedSpellId}",
              color = GameYellow,
              fontSize = 9.5.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }
        }

        if (isStaffEquipped) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            Text(
              text = "Autocast",
              color = if (isAutocastActive) GameGreen else GameTextMuted,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
            Switch(
              checked = isAutocastActive,
              onCheckedChange = { onToggleAutocast() },
              colors = SwitchDefaults.colors(
                checkedThumbColor = GameGold,
                checkedTrackColor = Color(0xFF382A15),
                uncheckedThumbColor = GameTextMuted,
                uncheckedTrackColor = Color(0xFF1B1713)
              ),
              modifier = Modifier.size(32.dp, 20.dp)
            )
          }
        }
      }

      Spacer(modifier = Modifier.height(6.dp))

      LazyVerticalGrid(
        columns = GridCells.Fixed(2),
        modifier = Modifier.weight(1f),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        items(spellList) { spell ->
          val hasLevel = magicLevel >= spell.levelReq
          val hasRunes = MagicRangedConfig.hasRunesForSpell(spell, invRunePairs, equippedWeaponId)
          val canCast = hasLevel && hasRunes
          val isSelected = selectedSpellId == spell.id

          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(4.dp))
              .background(
                when {
                  isSelected -> Color(0xFF4A371F)
                  !canCast -> Color(0xFF1B1510)
                  else -> Color(0xFF1E1815)
                }
              )
              .border(
                1.5.dp,
                when {
                  isSelected -> GameGold
                  !canCast -> Color(0xFF2B2016)
                  spell.type == SpellType.UTILITY -> Color(0xFFFFD54F)
                  else -> Color(0xFF80DEEA)
                },
                RoundedCornerShape(4.dp)
              )
              .clickable {
                if (!hasLevel) {
                  onBroadcast("You need a Magic level of ${spell.levelReq} to cast ${spell.name}.")
                  return@clickable
                }
                if (!hasRunes) {
                  val runeText = spell.runesRequired.entries.joinToString(", ") { (rId, count) ->
                    "$count ${GameCatalog.getItem(rId).name}"
                  }
                  onBroadcast("You do not have enough runes to cast ${spell.name}. Required: $runeText.")
                  return@clickable
                }

                if (spell.type == SpellType.UTILITY) {
                  onCastUtilitySpell(spell)
                } else {
                  if (selectedSpellId == spell.id) {
                    onSelectSpell(null)
                    onBroadcast("Deselected ${spell.name}.")
                  } else {
                    onSelectSpell(spell)
                    onBroadcast("Selected ${spell.name}. Tap a target to cast!")
                  }
                }
              }
              .padding(6.dp)
              .testTag("spell_${spell.id}")
          ) {
            Column {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                Text(text = spell.iconEmoji, fontSize = 20.sp)
                Column(modifier = Modifier.weight(1f)) {
                  Text(
                    text = spell.name,
                    color = when {
                      !canCast -> Color(0xFF8D7B68)
                      isSelected -> GameYellow
                      spell.type == SpellType.UTILITY -> Color(0xFFFFD54F)
                      else -> Color(0xFF80DEEA)
                    },
                    fontSize = 10.5.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                  )
                  Text(
                    text = "Lvl ${spell.levelReq}" + (if (spell.maxHit > 0) " • Max ${spell.maxHit}" else ""),
                    color = if (!hasLevel) Color(0xFFFF5252) else GameTextMuted,
                    fontSize = 8.sp,
                    fontFamily = GameFontFamily
                  )
                }
              }

              Spacer(modifier = Modifier.height(4.dp))

              val runesText = spell.runesRequired.entries.joinToString(" ") { (rId, req) ->
                val available = invRunePairs.find { it.first == rId }?.second ?: 0L
                val runeEmoji = when (rId) {
                  "air_rune" -> "💨"
                  "water_rune" -> "💧"
                  "earth_rune" -> "🪨"
                  "fire_rune" -> "🔥"
                  "mind_rune" -> "🧠"
                  "nature_rune" -> "🍃"
                  "law_rune" -> "⚖️"
                  else -> "🔮"
                }
                "$runeEmoji$req"
              }

              Text(
                text = "Runes: $runesText",
                color = if (!hasRunes) Color(0xFFFF8A80) else GameGreen,
                fontSize = 8.sp,
                fontFamily = GameFontFamily
              )
            }
          }
        }
      }
    }
  }
}
