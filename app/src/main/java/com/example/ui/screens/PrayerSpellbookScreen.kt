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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.OverheadPrayer
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsDropShadow
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsPrayerCyan
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsTextStyle
import com.example.ui.theme.OsrsYellow
import com.example.ui.theme.osrsStonePanel

data class OsrsPrayerDef(
  val id: String,
  val name: String,
  val level: Int,
  val iconEmoji: String,
  val drainRate: Int,
  val overhead: OverheadPrayer = OverheadPrayer.NONE,
  val description: String
)

data class OsrsSpellDef(
  val id: String,
  val name: String,
  val level: Int,
  val iconEmoji: String,
  val spellType: String, // Combat, Teleport, Utility
  val description: String
)

@Composable
fun PrayerSpellbookScreen(
  currentPrayer: Int,
  maxPrayer: Int,
  activeOverhead: OverheadPrayer,
  onToggleOverhead: (OverheadPrayer) -> Unit,
  onDrainPrayer: (Int) -> Unit,
  onCastSpell: (OsrsSpellDef) -> Unit,
  onBroadcast: (String) -> Unit,
  modifier: Modifier = Modifier
) {
  var selectedTab by remember { mutableIntStateOf(0) } // 0 = Prayers, 1 = Magic (Ancient Magicks)
  val activePrayers = remember { mutableStateListOf<String>() }

  val prayers = remember {
    listOf(
      OsrsPrayerDef("thick_skin", "Thick Skin", 1, "🛡️", 3, description = "+5% Defence"),
      OsrsPrayerDef("burst_strength", "Burst of Strength", 4, "💪", 3, description = "+5% Strength"),
      OsrsPrayerDef("clarity_thought", "Clarity of Thought", 7, "🧠", 3, description = "+5% Attack"),
      OsrsPrayerDef("rock_skin", "Rock Skin", 10, "🪨", 6, description = "+10% Defence"),
      OsrsPrayerDef("superhuman_str", "Superhuman Strength", 13, "💥", 6, description = "+10% Strength"),
      OsrsPrayerDef("improved_refl", "Improved Reflexes", 16, "⚡", 6, description = "+10% Attack"),
      OsrsPrayerDef("rapid_restore", "Rapid Restore", 19, "⏳", 1, description = "2x stat restoration"),
      OsrsPrayerDef("rapid_heal", "Rapid Heal", 22, "❤️", 2, description = "2x HP restoration"),
      OsrsPrayerDef("protect_item", "Protect Item", 25, "👑", 2, description = "Keep 1 extra item upon death"),
      OsrsPrayerDef("steel_skin", "Steel Skin", 28, "⚙️", 12, description = "+15% Defence"),
      OsrsPrayerDef("ultimate_str", "Ultimate Strength", 31, "🔥", 12, description = "+15% Strength"),
      OsrsPrayerDef("incredible_refl", "Incredible Reflexes", 34, "🗡️", 12, description = "+15% Attack"),
      OsrsPrayerDef(
        id = "prot_magic",
        name = "Protect from Magic",
        level = 37,
        iconEmoji = "🧙",
        drainRate = 12,
        overhead = OverheadPrayer.PROTECT_MAGIC,
        description = "Blocks 100% PvM magic / 40% PvP magic"
      ),
      OsrsPrayerDef(
        id = "prot_missiles",
        name = "Protect from Missiles",
        level = 40,
        iconEmoji = "🏹",
        drainRate = 12,
        overhead = OverheadPrayer.PROTECT_MISSILES,
        description = "Blocks 100% PvM ranged / 40% PvP ranged"
      ),
      OsrsPrayerDef(
        id = "prot_melee",
        name = "Protect from Melee",
        level = 43,
        iconEmoji = "⚔️",
        drainRate = 12,
        overhead = OverheadPrayer.PROTECT_MELEE,
        description = "Blocks 100% PvM melee / 40% PvP melee"
      ),
      OsrsPrayerDef("smite", "Smite", 52, "💀", 18, overhead = OverheadPrayer.SMITE, description = "Drains enemy prayer by 25% of damage dealt"),
      OsrsPrayerDef("chivalry", "Chivalry", 60, "🏰", 24, description = "+15% Atk, +18% Str, +20% Def"),
      OsrsPrayerDef("piety", "Piety", 70, "✨", 24, overhead = OverheadPrayer.PIETY, description = "+20% Atk, +23% Str, +25% Def"),
      OsrsPrayerDef("rigour", "Rigour", 74, "🎯", 24, overhead = OverheadPrayer.RIGOUR, description = "+20% Range, +23% Range Str, +25% Def"),
      OsrsPrayerDef("augury", "Augury", 77, "🔮", 24, overhead = OverheadPrayer.AUGURY, description = "+25% Magic, +25% Def")
    )
  }

  val spells = remember {
    listOf(
      OsrsSpellDef("ice_barrage", "Ice Barrage", 94, "❄️", "Combat", "Freezes target for 20 seconds. Hits up to 30!"),
      OsrsSpellDef("blood_barrage", "Blood Barrage", 92, "🩸", "Combat", "Deals damage and restores 25% of damage as HP."),
      OsrsSpellDef("shadow_barrage", "Shadow Barrage", 88, "🌑", "Combat", "Lowers opponent's Attack level by 15%."),
      OsrsSpellDef("smoke_barrage", "Smoke Barrage", 86, "💨", "Combat", "Poisons target starting at 4 damage."),
      OsrsSpellDef("vengeance", "Vengeance", 94, "💀", "Utility", "Rebounds 75% of next damage taken back to enemy."),
      OsrsSpellDef("edge_tele", "Edgeville Teleport", 1, "🏛️", "Teleport", "Teleport to Edgeville bank / Wilderness ditch."),
      OsrsSpellDef("doom_tele", "Doom's Lair Teleport", 75, "👹", "Teleport", "Direct teleport to the Doom raid boss chamber."),
      OsrsSpellDef("ge_tele", "Grand Exchange Teleport", 25, "🪙", "Teleport", "Teleport directly to Varrock Grand Exchange.")
    )
  }

  Column(
    modifier = modifier
      .fillMaxSize()
      .background(OsrsDarkStone)
      .padding(6.dp)
  ) {
    // Top Tabs: Prayers vs Magic
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFF221D17), RoundedCornerShape(4.dp))
        .border(1.dp, Color(0xFF382F24), RoundedCornerShape(4.dp))
        .padding(3.dp),
      horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
      listOf("✝️ Prayer Book" to 0, "🔮 Ancient Magicks" to 1).forEach { (label, idx) ->
        val isSelected = selectedTab == idx
        Box(
          modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(3.dp))
            .background(if (isSelected) Color(0xFF4A3920) else Color.Transparent)
            .border(1.dp, if (isSelected) OsrsBorderGold else Color.Transparent, RoundedCornerShape(3.dp))
            .clickable { selectedTab = idx }
            .padding(vertical = 6.dp),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = label,
            color = if (isSelected) OsrsYellow else OsrsTextParchment,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = FontFamily.Serif,
            style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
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
          .border(1.dp, OsrsBorderStone, RoundedCornerShape(3.dp))
          .padding(horizontal = 8.dp, vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Text(
          text = "Prayer Points: $currentPrayer / $maxPrayer",
          color = OsrsPrayerCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = FontFamily.Serif,
          style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
        )

        if (activeOverhead != OverheadPrayer.NONE) {
          Text(
            text = "Active: ${activeOverhead.title}",
            color = OsrsYellow,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = FontFamily.Serif,
            style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
          )
        }
      }

      Spacer(modifier = Modifier.height(6.dp))

      // 4-Column OSRS Prayer Grid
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
                if (isActive) OsrsGold else Color(0xFF382F24),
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
                color = if (isActive) OsrsYellow else OsrsTextParchment,
                fontSize = 9.sp,
                maxLines = 1,
                textAlign = TextAlign.Center,
                fontFamily = FontFamily.Serif,
                style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
              )
              Text(
                text = "Lvl ${pray.level}",
                color = OsrsCyan,
                fontSize = 8.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = FontFamily.Serif
              )
            }
          }
        }
      }
    } else {
      // ANCIENT MAGICKS SPELLBOOK VIEW
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .background(Color(0xFF1B1713), RoundedCornerShape(3.dp))
          .border(1.dp, OsrsBorderStone, RoundedCornerShape(3.dp))
          .padding(horizontal = 8.dp, vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Text(
          text = "Spellbook: Ancient Magicks",
          color = Color(0xFFC77DFF),
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = FontFamily.Serif,
          style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
        )
        Text(
          text = "Runes: Unlimited (ImpactPS)",
          color = OsrsGreen,
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = FontFamily.Monospace
        )
      }

      Spacer(modifier = Modifier.height(6.dp))

      LazyVerticalGrid(
        columns = GridCells.Fixed(2),
        modifier = Modifier.weight(1f),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        items(spells) { spell ->
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF1E1815))
              .border(1.5.dp, if (spell.name.contains("Ice")) OsrsCyan else if (spell.name.contains("Blood")) OsrsRed else OsrsBorderGold, RoundedCornerShape(4.dp))
              .clickable {
                onCastSpell(spell)
              }
              .padding(8.dp)
              .testTag("spell_${spell.id}")
          ) {
            Column {
              Row(verticalAlignment = Alignment.CenterVertically) {
                Text(text = spell.iconEmoji, fontSize = 24.sp)
                Spacer(modifier = Modifier.width(6.dp))
                Column {
                  Text(
                    text = spell.name,
                    color = if (spell.name.contains("Ice")) OsrsCyan else if (spell.name.contains("Blood")) OsrsRed else OsrsYellow,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = FontFamily.Serif,
                    style = androidx.compose.ui.text.TextStyle(shadow = OsrsDropShadow)
                  )
                  Text(
                    text = "Lvl ${spell.level} • ${spell.spellType}",
                    color = OsrsTextMuted,
                    fontSize = 9.sp
                  )
                }
              }
              Spacer(modifier = Modifier.height(4.dp))
              Text(
                text = spell.description,
                color = OsrsTextParchment,
                fontSize = 10.sp,
                fontFamily = FontFamily.Serif,
                lineHeight = 13.sp
              )
            }
          }
        }
      }
    }
  }
}
