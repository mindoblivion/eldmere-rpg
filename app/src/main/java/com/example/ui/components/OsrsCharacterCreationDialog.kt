package com.example.ui.components

import androidx.compose.animation.core.InfiniteRepeatableSpec
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBackIosNew
import androidx.compose.material.icons.filled.ArrowForwardIos
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow

data class HairColorOption(val name: String, val color: Color)
data class SkinToneOption(val name: String, val color: Color)

val SkinTonesList = listOf(
  SkinToneOption("Standard", Color(0xFFD7A77D)),
  SkinToneOption("Pale", Color(0xFFF3E0D2)),
  SkinToneOption("Olive", Color(0xFFBA9672)),
  SkinToneOption("Dark", Color(0xFF6B452B)),
  SkinToneOption("Goblin Green", Color(0xFF4E8A51)),
  SkinToneOption("Zamorak Blue", Color(0xFF3A698A)),
  SkinToneOption("Prifddinas Purple", Color(0xFF623B8A))
)

val HairColorsList = listOf(
  HairColorOption("Dark Brown", Color(0xFF3B2314)),
  HairColorOption("Blond", Color(0xFFE2C473)),
  HairColorOption("Red", Color(0xFFA63C1E)),
  HairColorOption("Raven Black", Color(0xFF1E1E1E)),
  HairColorOption("Auburn", Color(0xFF702D19)),
  HairColorOption("Grey", Color(0xFF8C8C8C)),
  HairColorOption("Mage Blue", Color(0xFF2962FF)),
  HairColorOption("Slayer Green", Color(0xFF00C853))
)

val TopColorsList = listOf(
  Pair("Brown", Color(0xFF5C3A21)),
  Pair("Blue", Color(0xFF1976D2)),
  Pair("Green", Color(0xFF388E3C)),
  Pair("Red", Color(0xFFD32F2F)),
  Pair("Purple", Color(0xFF7B1FA2)),
  Pair("Black", Color(0xFF212121)),
  Pair("White", Color(0xFFEEEEEE))
)

val LegsColorsList = listOf(
  Pair("Khaki", Color(0xFF8D6E63)),
  Pair("Navy", Color(0xFF1A237E)),
  Pair("Dark", Color(0xFF37474F)),
  Pair("Forest", Color(0xFF1B5E20)),
  Pair("Crimson", Color(0xFFB71C1C)),
  Pair("Grey", Color(0xFF616161))
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OsrsCharacterCreationDialog(
  initialName: String = "ImpactLegend",
  onConfirmCustomization: (
    name: String,
    gender: String,
    skinColor: String,
    hairStyle: Int,
    hairColor: String,
    topColor: String,
    legsColor: String,
    accountType: String
  ) -> Unit,
  onDismiss: () -> Unit = {}
) {
  var name by remember { mutableStateOf(initialName) }
  var gender by remember { mutableStateOf("Male") }
  var selectedSkinIndex by remember { mutableIntStateOf(0) }
  var hairStyleIndex by remember { mutableIntStateOf(1) }
  var selectedHairColorIndex by remember { mutableIntStateOf(0) }
  var selectedTopColorIndex by remember { mutableIntStateOf(0) }
  var selectedLegsColorIndex by remember { mutableIntStateOf(0) }
  var selectedAccountType by remember { mutableStateOf("Main") }

  val transition = rememberInfiniteTransition(label = "char_preview_rotation")
  val autoYawAngle by transition.animateFloat(
    initialValue = 0f,
    targetValue = (2f * Math.PI).toFloat(),
    animationSpec = InfiniteRepeatableSpec(
      animation = tween(durationMillis = 10000, easing = LinearEasing)
    ),
    label = "yaw"
  )

  Dialog(
    onDismissRequest = { /* Force explicit completion */ },
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(Color.Black.copy(alpha = 0.88f))
        .padding(12.dp),
      contentAlignment = Alignment.Center
    ) {
      OsrsBevelBox(
        modifier = Modifier
          .fillMaxWidth(0.96f)
          .fillMaxHeight(0.92f)
          .testTag("character_creation_modal"),
        backgroundColor = OsrsDarkStone,
        borderColor = OsrsBorderGold
      ) {
        Column(
          modifier = Modifier
            .fillMaxSize()
            .padding(12.dp)
        ) {
          // Parchment Header Banner
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .background(
                Brush.verticalGradient(
                  listOf(Color(0xFF3E3123), Color(0xFF261D13))
                ),
                shape = RoundedCornerShape(4.dp)
              )
              .border(2.dp, OsrsGold, RoundedCornerShape(4.dp))
              .padding(vertical = 10.dp, horizontal = 16.dp),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = "CHARACTER DESIGN & ACCOUNT TYPE",
              color = OsrsYellow,
              fontSize = 20.sp,
              fontWeight = FontWeight.Bold,
              letterSpacing = 1.sp
            )
          }

          Spacer(modifier = Modifier.height(12.dp))

          Row(
            modifier = Modifier
              .fillMaxWidth()
              .weight(1f),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
          ) {
            // LEFT COLUMN: Live 360-Degree Rotating Character Avatar Preview
            OsrsBevelBox(
              modifier = Modifier
                .width(220.dp)
                .fillMaxHeight(),
              backgroundColor = Color(0xFF14100C),
              borderColor = OsrsBorderStone
            ) {
              Column(
                modifier = Modifier
                  .fillMaxSize()
                  .padding(8.dp),
                horizontalAlignment = Alignment.CenterHorizontally
              ) {
                Text(
                  text = "AVATAR PREVIEW",
                  color = OsrsGold,
                  fontSize = 13.sp,
                  fontWeight = FontWeight.Bold
                )

                Spacer(modifier = Modifier.height(8.dp))

                Box(
                  modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .background(
                      Brush.verticalGradient(
                        listOf(Color(0xFF1B232A), Color(0xFF0C1014))
                      ),
                      shape = RoundedCornerShape(6.dp)
                    )
                    .border(1.dp, OsrsBorderGold, RoundedCornerShape(6.dp)),
                  contentAlignment = Alignment.Center
                ) {
                  Canvas(modifier = Modifier.fillMaxSize()) {
                    val w = size.width
                    val h = size.height
                    val center = Offset(w / 2f, h * 0.72f)

                    // Draw stone pedestal
                    drawOval(
                      color = Color(0xFF2A231C),
                      topLeft = Offset(center.x - 55f, center.y - 12f),
                      size = Size(110f, 26f)
                    )
                    drawOval(
                      color = Color(0xFF4A3E31),
                      topLeft = Offset(center.x - 50f, center.y - 10f),
                      size = Size(100f, 20f)
                    )

                    // Render custom player avatar
                    OsrsCharacterRenderer.drawPlayer(
                      scope = this,
                      center = Offset(center.x, center.y - 16f),
                      scale = 1.35f,
                      facingAngleRad = autoYawAngle,
                      walkCycle = 0f,
                      headItemId = null,
                      bodyItemId = null,
                      legsItemId = null,
                      bootsItemId = "leather_boots",
                      glovesItemId = null,
                      capeItemId = null,
                      weaponItemId = null,
                      shieldItemId = null,
                      playerName = name.ifBlank { "Adventurer" },
                      cameraYaw = 0f
                    )
                  }
                }

                Spacer(modifier = Modifier.height(8.dp))

                Text(
                  text = "🔄 360° Rotating Preview",
                  color = OsrsTextMuted,
                  fontSize = 11.sp
                )
              }
            }

            // RIGHT COLUMN: Customization Controls & Account Selection
            Column(
              modifier = Modifier
                .weight(1f)
                .fillMaxHeight()
                .verticalScroll(rememberScrollState()),
              verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
              // 1. DISPLAY NAME INPUT
              OsrsBevelBox(
                modifier = Modifier.fillMaxWidth(),
                backgroundColor = OsrsMediumStone,
                borderColor = OsrsBorderStone
              ) {
                Column(modifier = Modifier.padding(10.dp)) {
                  Text(
                    text = "1. CHOOSE YOUR DISPLAY NAME",
                    color = OsrsGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold
                  )
                  Spacer(modifier = Modifier.height(6.dp))
                  OutlinedTextField(
                    value = name,
                    onValueChange = { if (it.length <= 12) name = it },
                    modifier = Modifier
                      .fillMaxWidth()
                      .testTag("character_name_input"),
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                      focusedContainerColor = Color(0xFF120E0B),
                      unfocusedContainerColor = Color(0xFF120E0B),
                      focusedBorderColor = OsrsGold,
                      unfocusedBorderColor = OsrsBorderStone,
                      focusedTextColor = OsrsYellow,
                      unfocusedTextColor = OsrsTextParchment
                    )
                  )
                }
              }

              // 2. GENDER SELECTOR
              OsrsBevelBox(
                modifier = Modifier.fillMaxWidth(),
                backgroundColor = OsrsMediumStone,
                borderColor = OsrsBorderStone
              ) {
                Column(modifier = Modifier.padding(10.dp)) {
                  Text(
                    text = "2. GENDER / BODY STYLE",
                    color = OsrsGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold
                  )
                  Spacer(modifier = Modifier.height(6.dp))
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                  ) {
                    listOf("Male 👨", "Female 👩").forEach { option ->
                      val isSelected = (gender.startsWith("Male") && option.startsWith("Male")) ||
                          (gender.startsWith("Female") && option.startsWith("Female"))
                      Box(
                        modifier = Modifier
                          .weight(1f)
                          .clip(RoundedCornerShape(4.dp))
                          .background(if (isSelected) Color(0xFF4A3816) else OsrsDarkStone)
                          .border(1.5.dp, if (isSelected) OsrsYellow else OsrsBorderStone, RoundedCornerShape(4.dp))
                          .clickable { gender = if (option.startsWith("Male")) "Male" else "Female" }
                          .padding(vertical = 10.dp),
                        contentAlignment = Alignment.Center
                      ) {
                        Text(
                          text = option,
                          color = if (isSelected) OsrsYellow else OsrsTextParchment,
                          fontSize = 13.sp,
                          fontWeight = FontWeight.Bold
                        )
                      }
                    }
                  }
                }
              }

              // 3. SKIN TONE SELECTOR
              OsrsBevelBox(
                modifier = Modifier.fillMaxWidth(),
                backgroundColor = OsrsMediumStone,
                borderColor = OsrsBorderStone
              ) {
                Column(modifier = Modifier.padding(10.dp)) {
                  Text(
                    text = "3. SKIN TONE (${SkinTonesList[selectedSkinIndex].name})",
                    color = OsrsGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold
                  )
                  Spacer(modifier = Modifier.height(6.dp))
                  Row(
                    modifier = Modifier
                      .fillMaxWidth()
                      .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                  ) {
                    SkinTonesList.forEachIndexed { index, skin ->
                      val isSelected = selectedSkinIndex == index
                      Box(
                        modifier = Modifier
                          .size(36.dp)
                          .clip(CircleShape)
                          .background(skin.color)
                          .border(
                            if (isSelected) 3.dp else 1.dp,
                            if (isSelected) OsrsYellow else Color.DarkGray,
                            CircleShape
                          )
                          .clickable { selectedSkinIndex = index },
                        contentAlignment = Alignment.Center
                      ) {
                        if (isSelected) {
                          Icon(
                            imageVector = Icons.Default.Check,
                            contentDescription = "Selected",
                            tint = Color.White,
                            modifier = Modifier.size(18.dp)
                          )
                        }
                      }
                    }
                  }
                }
              }

              // 4. HAIR STYLE & HAIR COLOR
              OsrsBevelBox(
                modifier = Modifier.fillMaxWidth(),
                backgroundColor = OsrsMediumStone,
                borderColor = OsrsBorderStone
              ) {
                Column(modifier = Modifier.padding(10.dp)) {
                  Text(
                    text = "4. HAIR STYLE & COLOR",
                    color = OsrsGold,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold
                  )
                  Spacer(modifier = Modifier.height(6.dp))
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                  ) {
                    IconButton(
                      onClick = { hairStyleIndex = (hairStyleIndex - 1 + 8) % 8 },
                      modifier = Modifier
                        .size(32.dp)
                        .background(OsrsDarkStone)
                    ) {
                      Icon(Icons.Default.ArrowBackIosNew, contentDescription = "Prev", tint = OsrsGold)
                    }

                    Text(
                      text = "Hair Style #$hairStyleIndex",
                      color = OsrsYellow,
                      fontSize = 14.sp,
                      fontWeight = FontWeight.Bold
                    )

                    IconButton(
                      onClick = { hairStyleIndex = (hairStyleIndex + 1) % 8 },
                      modifier = Modifier
                        .size(32.dp)
                        .background(OsrsDarkStone)
                    ) {
                      Icon(Icons.Default.ArrowForwardIos, contentDescription = "Next", tint = OsrsGold)
                    }
                  }

                  Spacer(modifier = Modifier.height(8.dp))
                  Row(
                    modifier = Modifier
                      .fillMaxWidth()
                      .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                  ) {
                    HairColorsList.forEachIndexed { idx, hairColor ->
                      val isSel = selectedHairColorIndex == idx
                      Box(
                        modifier = Modifier
                          .size(32.dp)
                          .clip(CircleShape)
                          .background(hairColor.color)
                          .border(
                            if (isSel) 3.dp else 1.dp,
                            if (isSel) OsrsYellow else Color.DarkGray,
                            CircleShape
                          )
                          .clickable { selectedHairColorIndex = idx },
                        contentAlignment = Alignment.Center
                      ) {
                        if (isSel) {
                          Icon(Icons.Default.Check, contentDescription = "Selected", tint = Color.White, modifier = Modifier.size(16.dp))
                        }
                      }
                    }
                  }
                }
              }

              // 5. ACCOUNT TYPE SELECTION (Main, Ironman, HCIM, UIM)
              OsrsBevelBox(
                modifier = Modifier.fillMaxWidth(),
                backgroundColor = OsrsMediumStone,
                borderColor = OsrsBorderGold
              ) {
                Column(modifier = Modifier.padding(10.dp)) {
                  Text(
                    text = "5. ACCOUNT TYPE (PERMANENT RULESET)",
                    color = OsrsYellow,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold
                  )
                  Spacer(modifier = Modifier.height(6.dp))

                  val modes = listOf(
                    Triple("Main", "⚔️ Main Account", "Standard gameplay with full player trading & banking."),
                    Triple("Ironman", "🛡️ Ironman", "Self-sufficient! Cannot trade or use player markets."),
                    Triple("Hardcore Ironman", "💀 Hardcore Ironman", "Single life! Death converts account to normal Ironman."),
                    Triple("Ultimate Ironman", "🎒 Ultimate Ironman", "No banking! Must rely strictly on 28 inventory slots.")
                  )

                  modes.forEach { (typeId, label, desc) ->
                    val isSelected = selectedAccountType == typeId
                    Box(
                      modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 3.dp)
                        .background(
                          if (isSelected) Color(0xFF382A18) else Color(0xFF14100C),
                          shape = RoundedCornerShape(4.dp)
                        )
                        .border(
                          if (isSelected) 2.dp else 1.dp,
                          if (isSelected) OsrsYellow else OsrsBorderStone,
                          shape = RoundedCornerShape(4.dp)
                        )
                        .clickable { selectedAccountType = typeId }
                        .padding(8.dp)
                    ) {
                      Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                      ) {
                        Box(
                          modifier = Modifier
                            .size(18.dp)
                            .clip(CircleShape)
                            .background(if (isSelected) OsrsYellow else Color.Transparent)
                            .border(2.dp, OsrsGold, CircleShape)
                        )
                        Column(modifier = Modifier.weight(1f)) {
                          Text(
                            text = label,
                            color = if (isSelected) OsrsYellow else OsrsTextParchment,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold
                          )
                          Text(
                            text = desc,
                            color = OsrsTextMuted,
                            fontSize = 11.sp
                          )
                        }
                      }
                    }
                  }
                }
              }
            }
          }

          Spacer(modifier = Modifier.height(12.dp))

          // BOTTOM ACCEPT BUTTON
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .height(48.dp)
              .clip(RoundedCornerShape(6.dp))
              .background(
                Brush.verticalGradient(
                  listOf(Color(0xFF4CAF50), Color(0xFF2E7D32))
                )
              )
              .border(2.dp, OsrsGreen, RoundedCornerShape(6.dp))
              .clickable {
                val skinName = SkinTonesList[selectedSkinIndex].name
                val hairColorName = HairColorsList[selectedHairColorIndex].name
                val topColorName = TopColorsList[selectedTopColorIndex].first
                val legsColorName = LegsColorsList[selectedLegsColorIndex].first

                onConfirmCustomization(
                  name.ifBlank { "Adventurer" },
                  gender,
                  skinName,
                  hairStyleIndex,
                  hairColorName,
                  topColorName,
                  legsColorName,
                  selectedAccountType
                )
              }
              .testTag("confirm_character_customization_button"),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = "ACCEPT & ARRIVE AT TUTORIAL ISLAND 🏝️",
              color = Color.White,
              fontSize = 15.sp,
              fontWeight = FontWeight.Bold,
              letterSpacing = 0.5.sp
            )
          }
        }
      }
    }
  }
}
