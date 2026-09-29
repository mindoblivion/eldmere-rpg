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
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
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
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

data class GameColorSwatch(val name: String, val color: Color)

val GameSkinTones = listOf(
  GameColorSwatch("Standard", Color(0xFFD7A77D)),
  GameColorSwatch("Pale", Color(0xFFF3E0D2)),
  GameColorSwatch("Olive", Color(0xFFBA9672)),
  GameColorSwatch("Dark", Color(0xFF6B452B)),
  GameColorSwatch("Goblin Green", Color(0xFF4E8A51)),
  GameColorSwatch("Zamorak Blue", Color(0xFF3A698A)),
  GameColorSwatch("Prifddinas Purple", Color(0xFF623B8A)),
  GameColorSwatch("Ashen Grey", Color(0xFF757575))
)

val GameHairColors = listOf(
  GameColorSwatch("Dark Brown", Color(0xFF3B2314)),
  GameColorSwatch("Golden Blond", Color(0xFFE2C473)),
  GameColorSwatch("Red", Color(0xFFA63C1E)),
  GameColorSwatch("Black", Color(0xFF1E1E1E)),
  GameColorSwatch("Auburn", Color(0xFF702D19)),
  GameColorSwatch("White Grey", Color(0xFFB0BEC5)),
  GameColorSwatch("Mage Blue", Color(0xFF2962FF)),
  GameColorSwatch("Slayer Green", Color(0xFF00C853))
)

val GameClothingColors = listOf(
  GameColorSwatch("Brown", Color(0xFF5C3A21)),
  GameColorSwatch("Blue", Color(0xFF1976D2)),
  GameColorSwatch("Green", Color(0xFF388E3C)),
  GameColorSwatch("Red", Color(0xFFD32F2F)),
  GameColorSwatch("Purple", Color(0xFF7B1FA2)),
  GameColorSwatch("Black", Color(0xFF212121)),
  GameColorSwatch("Khaki", Color(0xFF8D6E63)),
  GameColorSwatch("White", Color(0xFFEEEEEE))
)

val GameHairStylesList = listOf("Mohawk", "Spiky", "Roman Crop", "Long Hair", "Bald", "Ponytail", "Dreadlocks")
val GameBeardStylesList = listOf("None", "Stubble", "Full Beard", "Mustache", "Goatee")
val GameTopStylesList = listOf("Default Shirt", "Leather Tunic", "Warrior Vest", "Platebody")
val GameLegsStylesList = listOf("Trousers", "Loincloth", "Platelegs", "Shorts")

/**
 * 100% Authentic Classic Mobile Character Design Interface.
 * Built with mobile ergonomics in mind:
 * - Large 36dp+ stone arrow buttons (`◄` `►`) for effortless thumb control.
 * - Adaptive layout using BoxWithConstraints for landscape and portrait mobile screens.
 * - High-contrast Classic gold borders, stone bevel textures, and parchment yellow headers.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CharacterCreationDialog(
  initialName: String = "Adventurer",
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
  var isSettingsOpenInsideCreation by remember { mutableStateOf(false) }

  // Customization Selections
  var selectedHairStyleIndex by remember { mutableIntStateOf(1) }
  var selectedBeardIndex by remember { mutableIntStateOf(1) }
  var selectedHairColorIndex by remember { mutableIntStateOf(0) }

  var selectedTopStyleIndex by remember { mutableIntStateOf(0) }
  var selectedTopColorIndex by remember { mutableIntStateOf(0) }

  var selectedLegsStyleIndex by remember { mutableIntStateOf(0) }
  var selectedLegsColorIndex by remember { mutableIntStateOf(0) }

  var selectedSkinIndex by remember { mutableIntStateOf(0) }
  var selectedAccountType by remember { mutableStateOf("Main") }

  // Custom Character creation presets & stances
  var selectedArchetype by remember { mutableStateOf("Custom") }
  var selectedStance by remember { mutableStateOf("Idle") }

  // 3D Model Rotation
  var isAutoRotate by remember { mutableStateOf(true) }
  var manualYawRad by remember { mutableFloatStateOf(0f) }

  val transition = rememberInfiniteTransition(label = "game_char_rotation")
  val autoYawAngle by transition.animateFloat(
    initialValue = 0f,
    targetValue = (2f * Math.PI).toFloat(),
    animationSpec = InfiniteRepeatableSpec(
      animation = tween(durationMillis = 10000, easing = LinearEasing)
    ),
    label = "yaw"
  )

  // Animated Walk Cycle
  val walkTransition = rememberInfiniteTransition(label = "game_char_walk")
  val animatedWalkCycle by walkTransition.animateFloat(
    initialValue = 0f,
    targetValue = 1f,
    animationSpec = InfiniteRepeatableSpec(
      animation = tween(durationMillis = 1000, easing = LinearEasing)
    ),
    label = "walk"
  )
  val effectiveWalkCycle = if (selectedStance == "Walk") animatedWalkCycle else 0f

  val effectiveFacingAngle = if (isAutoRotate) autoYawAngle else manualYawRad

  Dialog(
    onDismissRequest = { },
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(Color.Black.copy(alpha = 0.92f))
        .padding(6.dp),
      contentAlignment = Alignment.Center
    ) {
      GameBevelBox(
        modifier = Modifier
          .fillMaxWidth(0.99f)
          .fillMaxHeight(0.99f)
          .testTag("game_character_creation_modal"),
        backgroundColor = GameDarkStone,
        borderColor = GameBorderGold
      ) {
        Column(
          modifier = Modifier
            .fillMaxSize()
            .padding(6.dp)
        ) {
          // Classic PARCHMENT HEADER BANNER
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .background(
                Brush.verticalGradient(
                  listOf(Color(0xFF4A3824), Color(0xFF231A10))
                ),
                shape = RoundedCornerShape(4.dp)
              )
              .border(1.5.dp, GameGold, RoundedCornerShape(4.dp))
              .padding(vertical = 8.dp, horizontal = 12.dp),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = "CHARACTER DESIGN",
              color = GameYellow,
              fontSize = 17.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              letterSpacing = 1.5.sp
            )

            // Clickable Startup Settings Cog button in Top-Right
            Box(
              modifier = Modifier
                .align(Alignment.CenterEnd)
                .size(36.dp)
                .background(
                  Brush.verticalGradient(
                    listOf(Color(0xFF5C421B), Color(0xFF2A1C0B))
                  ),
                  shape = RoundedCornerShape(4.dp)
                )
                .border(1.dp, GameGold, RoundedCornerShape(4.dp))
                .clickable { isSettingsOpenInsideCreation = true }
                .testTag("startup_settings_cog"),
              contentAlignment = Alignment.Center
            ) {
              Icon(
                imageVector = Icons.Default.Settings,
                contentDescription = "Startup Settings",
                tint = GameYellow,
                modifier = Modifier.size(20.dp)
              )
            }
          }

          Spacer(modifier = Modifier.height(6.dp))

          // HELPER FUNCTIONS FOR ARCHETYPES AND RANDOMIZE
          val onSelectArchetype: (String) -> Unit = { arch ->
            selectedArchetype = arch
            when (arch) {
              "Warrior Knight" -> {
                gender = "Male"
                selectedSkinIndex = 0
                selectedHairStyleIndex = 1
                selectedHairColorIndex = 3
                selectedTopColorIndex = 3
                selectedLegsColorIndex = 1
              }
              "High Mage" -> {
                gender = "Male"
                selectedSkinIndex = 1
                selectedHairStyleIndex = 3
                selectedHairColorIndex = 6
                selectedTopColorIndex = 4
                selectedLegsColorIndex = 4
              }
              "Elite Ranger" -> {
                gender = "Female"
                selectedSkinIndex = 2
                selectedHairStyleIndex = 5
                selectedHairColorIndex = 1
                selectedTopColorIndex = 2
                selectedLegsColorIndex = 6
              }
              "Master Slayer" -> {
                gender = "Male"
                selectedSkinIndex = 7
                selectedHairStyleIndex = 0
                selectedHairColorIndex = 7
                selectedTopColorIndex = 5
                selectedLegsColorIndex = 5
              }
              else -> {
                // Custom, do nothing
              }
            }
          }

          val randomizeAppearance = {
            selectedHairStyleIndex = (0 until GameHairStylesList.size).random()
            selectedBeardIndex = (0 until GameBeardStylesList.size).random()
            selectedHairColorIndex = (0 until GameHairColors.size).random()
            selectedTopStyleIndex = (0 until GameTopStylesList.size).random()
            selectedTopColorIndex = (0 until GameClothingColors.size).random()
            selectedLegsStyleIndex = (0 until GameLegsStylesList.size).random()
            selectedLegsColorIndex = (0 until GameClothingColors.size).random()
            selectedSkinIndex = (0 until GameSkinTones.size).random()
            gender = if (Math.random() < 0.5) "Male" else "Female"
            selectedArchetype = "Custom"
          }

          // MOBILE ADAPTIVE CONTENT
          BoxWithConstraints(
            modifier = Modifier
              .fillMaxWidth()
              .weight(1f)
          ) {
            val isLandscape = maxWidth > 520.dp

            if (isLandscape) {
              // 2-COLUMN LANDSCAPE LAYOUT (Ideal for Mobile Landscape / Tablet)
              Row(
                modifier = Modifier.fillMaxSize(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
              ) {
                // LEFT COLUMN: Character Pedestal & Name (Prominent 290dp width)
                Column(
                  modifier = Modifier
                    .width(290.dp)
                    .fillMaxHeight()
                ) {
                  GamePedestalPreviewSection(
                    name = name,
                    onNameChange = { if (it.length <= 12) name = it },
                    effectiveFacingAngle = effectiveFacingAngle,
                    gender = gender,
                    skinColor = GameSkinTones[selectedSkinIndex].color,
                    hairStyleIndex = selectedHairStyleIndex,
                    hairColor = GameHairColors[selectedHairColorIndex].color,
                    beardStyleIndex = selectedBeardIndex,
                    topColor = GameClothingColors[selectedTopColorIndex].color,
                    legsColor = GameClothingColors[selectedLegsColorIndex].color,
                    onRotateLeft = {
                      isAutoRotate = false
                      manualYawRad -= (Math.PI / 4f).toFloat()
                    },
                    onRotateRight = {
                      isAutoRotate = false
                      manualYawRad += (Math.PI / 4f).toFloat()
                    },
                    walkCycle = effectiveWalkCycle,
                    activeEmote = if (selectedStance == "Idle" || selectedStance == "Walk") null else selectedStance,
                    selectedArchetype = selectedArchetype,
                    modifier = Modifier.fillMaxSize()
                  )
                }

                // RIGHT COLUMN: Customization Selectors
                Column(
                  modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight()
                ) {
                  GameCustomizationControlsSection(
                    gender = gender,
                    onGenderSelect = { gender = it },
                    selectedHairStyleIndex = selectedHairStyleIndex,
                    onHairStyleChange = { selectedHairStyleIndex = it },
                    selectedHairColorIndex = selectedHairColorIndex,
                    onHairColorChange = { selectedHairColorIndex = it },
                    selectedBeardIndex = selectedBeardIndex,
                    onBeardChange = { selectedBeardIndex = it },
                    selectedTopStyleIndex = selectedTopStyleIndex,
                    onTopStyleChange = { selectedTopStyleIndex = it },
                    selectedTopColorIndex = selectedTopColorIndex,
                    onTopColorChange = { selectedTopColorIndex = it },
                    selectedLegsStyleIndex = selectedLegsStyleIndex,
                    onLegsStyleChange = { selectedLegsStyleIndex = it },
                    selectedLegsColorIndex = selectedLegsColorIndex,
                    onLegsColorChange = { selectedLegsColorIndex = it },
                    selectedSkinIndex = selectedSkinIndex,
                    onSkinChange = { selectedSkinIndex = it },
                    selectedAccountType = selectedAccountType,
                    onAccountTypeChange = { selectedAccountType = it },
                    selectedArchetype = selectedArchetype,
                    onArchetypeSelect = onSelectArchetype,
                    selectedStance = selectedStance,
                    onStanceSelect = { selectedStance = it },
                    onRandomize = randomizeAppearance,
                    modifier = Modifier.fillMaxSize()
                  )
                }
              }
            } else {
              // PORTRAIT MOBILE LAYOUT (Stacked vertical scroll)
              Column(
                modifier = Modifier
                  .fillMaxSize()
                  .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(8.dp)
              ) {
                // Large Prominent Character Preview Box (Top - 280dp height)
                Box(
                  modifier = Modifier
                    .fillMaxWidth()
                    .height(280.dp)
                ) {
                  GamePedestalPreviewSection(
                    name = name,
                    onNameChange = { if (it.length <= 12) name = it },
                    effectiveFacingAngle = effectiveFacingAngle,
                    gender = gender,
                    skinColor = GameSkinTones[selectedSkinIndex].color,
                    hairStyleIndex = selectedHairStyleIndex,
                    hairColor = GameHairColors[selectedHairColorIndex].color,
                    beardStyleIndex = selectedBeardIndex,
                    topColor = GameClothingColors[selectedTopColorIndex].color,
                    legsColor = GameClothingColors[selectedLegsColorIndex].color,
                    onRotateLeft = {
                      isAutoRotate = false
                      manualYawRad -= (Math.PI / 4f).toFloat()
                    },
                    onRotateRight = {
                      isAutoRotate = false
                      manualYawRad += (Math.PI / 4f).toFloat()
                    },
                    walkCycle = effectiveWalkCycle,
                    activeEmote = if (selectedStance == "Idle" || selectedStance == "Walk") null else selectedStance,
                    selectedArchetype = selectedArchetype,
                    modifier = Modifier.fillMaxSize()
                  )
                }

                // Customization Selectors Box (Bottom)
                Box(
                  modifier = Modifier
                    .fillMaxWidth()
                    .height(340.dp)
                ) {
                  GameCustomizationControlsSection(
                    gender = gender,
                    onGenderSelect = { gender = it },
                    selectedHairStyleIndex = selectedHairStyleIndex,
                    onHairStyleChange = { selectedHairStyleIndex = it },
                    selectedHairColorIndex = selectedHairColorIndex,
                    onHairColorChange = { selectedHairColorIndex = it },
                    selectedBeardIndex = selectedBeardIndex,
                    onBeardChange = { selectedBeardIndex = it },
                    selectedTopStyleIndex = selectedTopStyleIndex,
                    onTopStyleChange = { selectedTopStyleIndex = it },
                    selectedTopColorIndex = selectedTopColorIndex,
                    onTopColorChange = { selectedTopColorIndex = it },
                    selectedLegsStyleIndex = selectedLegsStyleIndex,
                    onLegsStyleChange = { selectedLegsStyleIndex = it },
                    selectedLegsColorIndex = selectedLegsColorIndex,
                    onLegsColorChange = { selectedLegsColorIndex = it },
                    selectedSkinIndex = selectedSkinIndex,
                    onSkinChange = { selectedSkinIndex = it },
                    selectedAccountType = selectedAccountType,
                    onAccountTypeChange = { selectedAccountType = it },
                    selectedArchetype = selectedArchetype,
                    onArchetypeSelect = onSelectArchetype,
                    selectedStance = selectedStance,
                    onStanceSelect = { selectedStance = it },
                    onRandomize = randomizeAppearance,
                    modifier = Modifier.fillMaxSize()
                  )
                }
              }
            }
          }

          Spacer(modifier = Modifier.height(6.dp))

          // FULL-WIDTH Classic ACCEPT BUTTON
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .height(46.dp)
              .clip(RoundedCornerShape(4.dp))
              .background(
                Brush.verticalGradient(
                  listOf(Color(0xFF5C421B), Color(0xFF2A1C0B))
                )
              )
              .border(1.5.dp, GameGold, RoundedCornerShape(4.dp))
              .clickable {
                val skinName = GameSkinTones[selectedSkinIndex].name
                val hairColorName = GameHairColors[selectedHairColorIndex].name
                val topColorName = GameClothingColors[selectedTopColorIndex].name
                val legsColorName = GameClothingColors[selectedLegsColorIndex].name

                onConfirmCustomization(
                  name.ifBlank { "Adventurer" },
                  gender,
                  skinName,
                  selectedHairStyleIndex,
                  hairColorName,
                  topColorName,
                  legsColorName,
                  selectedAccountType
                )
              }
              .testTag("confirm_game_character_creation"),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = "ACCEPT",
              color = GameYellow,
              fontSize = 18.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              letterSpacing = 2.sp
            )
          }
        }
      }

      if (isSettingsOpenInsideCreation) {
        SettingsModal(
          playerName = name.ifBlank { "Adventurer" },
          accountType = selectedAccountType,
          onOpenCharacterCustomization = {
            isSettingsOpenInsideCreation = false
          },
          onDismiss = { isSettingsOpenInsideCreation = false }
        )
      }
    }
  }
}

/**
 * Pedestal and 3D Character Preview Section.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun GamePedestalPreviewSection(
  name: String,
  onNameChange: (String) -> Unit,
  effectiveFacingAngle: Float,
  gender: String,
  skinColor: Color,
  hairStyleIndex: Int,
  hairColor: Color,
  beardStyleIndex: Int,
  topColor: Color,
  legsColor: Color,
  onRotateLeft: () -> Unit,
  onRotateRight: () -> Unit,
  walkCycle: Float,
  activeEmote: String?,
  selectedArchetype: String,
  modifier: Modifier = Modifier
) {
  GameBevelBox(
    modifier = modifier,
    backgroundColor = Color(0xFF14100C),
    borderColor = GameBorderGold
  ) {
    Column(
      modifier = Modifier
        .fillMaxSize()
        .padding(6.dp),
      horizontalAlignment = Alignment.CenterHorizontally
    ) {
      // Name Input
      OutlinedTextField(
        value = name,
        onValueChange = onNameChange,
        modifier = Modifier.fillMaxWidth(),
        label = { Text("Display Name", color = GameGold, fontSize = 10.sp) },
        singleLine = true,
        colors = OutlinedTextFieldDefaults.colors(
          focusedContainerColor = Color(0xFF120E0B),
          unfocusedContainerColor = Color(0xFF120E0B),
          focusedBorderColor = GameGold,
          unfocusedBorderColor = GameBorderStone,
          focusedTextColor = GameYellow,
          unfocusedTextColor = GameTextParchment
        )
      )

      Spacer(modifier = Modifier.height(4.dp))

      // 3D Pedestal Viewport
      Box(
        modifier = Modifier
          .fillMaxWidth()
          .weight(1f)
          .background(
            Brush.verticalGradient(
              listOf(Color(0xFF261E16), Color(0xFF0C0907))
            ),
            shape = RoundedCornerShape(4.dp)
          )
          .border(1.5.dp, GameBorderGold, RoundedCornerShape(4.dp))
          .pointerInput(Unit) {
            detectDragGestures { change, dragAmount ->
              change.consume()
              if (dragAmount.x < 0) onRotateLeft() else onRotateRight()
            }
          },
        contentAlignment = Alignment.Center
      ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
          val w = size.width
          val h = size.height
          val dynamicScale = (h / 70f).coerceIn(3.6f, 4.8f)
          val center = Offset(w / 2f, h * 0.88f)

          // Scaled Classic Stone Pedestal Platform
          val pedW = 190f * (dynamicScale / 3.8f)
          val pedH = 34f * (dynamicScale / 3.8f)
          drawOval(
            color = Color(0xFF2C241C),
            topLeft = Offset(center.x - pedW / 2f, center.y - pedH / 2f),
            size = Size(pedW, pedH)
          )
          drawOval(
            color = Color(0xFF4A3E31),
            topLeft = Offset(center.x - (pedW * 0.85f) / 2f, center.y - (pedH * 0.7f) / 2f),
            size = Size(pedW * 0.85f, pedH * 0.7f)
          )

          // Determine Archetype specific equipment
          val headId = when (selectedArchetype) {
            "Warrior Knight" -> "vanguard_full_helm"
            "Master Slayer" -> "vanguard_full_helm"
            else -> null
          }
          val bodyId = when (selectedArchetype) {
            "Warrior Knight" -> "vanguard_platebody"
            "Master Slayer" -> "vanguard_platebody"
            else -> null
          }
          val legsId = when (selectedArchetype) {
            "Warrior Knight" -> "vanguard_platelegs"
            "Master Slayer" -> "vanguard_platelegs"
            else -> null
          }
          val weaponId = when (selectedArchetype) {
            "Warrior Knight" -> "ancient_godsword"
            "High Mage" -> "korasi_sword"
            "Elite Ranger" -> "twisted_bow_impact"
            "Master Slayer" -> "scythe_of_vitur_overcharged"
            else -> null
          }
          val capeId = when (selectedArchetype) {
            "Master Slayer" -> "infernal_max_cape"
            "High Mage" -> "infernal_max_cape"
            "Elite Ranger" -> "infernal_max_cape"
            else -> null
          }
          val shieldId = when (selectedArchetype) {
            "Warrior Knight" -> "elysian_spirit_shield"
            else -> null
          }

          // Large Prominent Classic Character Model with Live Customizations
          CharacterRenderer.drawPlayer(
            scope = this,
            center = Offset(center.x, center.y - 22f * (dynamicScale / 3.8f)),
            scale = dynamicScale,
            facingAngleRad = effectiveFacingAngle,
            walkCycle = walkCycle,
            headItemId = headId,
            bodyItemId = bodyId,
            legsItemId = legsId,
            bootsItemId = "leather_boots",
            glovesItemId = null,
            capeItemId = capeId,
            weaponItemId = weaponId,
            shieldItemId = shieldId,
            playerName = name.ifBlank { "Adventurer" },
            cameraYaw = 0f,
            activeEmote = activeEmote,
            customSkinColor = skinColor,
            customHairColor = hairColor,
            customTopColor = topColor,
            customLegsColor = legsColor,
            customHairStyle = hairStyleIndex,
            customBeardStyle = beardStyleIndex,
            customGender = gender
          )
        }
      }

      Spacer(modifier = Modifier.height(4.dp))

      // Rotation Buttons (36dp Height for Mobile Touch Safety)
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(4.dp)
      ) {
        Box(
          modifier = Modifier
            .weight(1f)
            .height(34.dp)
            .clip(RoundedCornerShape(3.dp))
            .background(Brush.verticalGradient(listOf(Color(0xFF4A3816), Color(0xFF231E18))))
            .border(1.dp, GameGold, RoundedCornerShape(3.dp))
            .clickable { onRotateLeft() },
          contentAlignment = Alignment.Center
        ) {
          Text(text = "◄ ROTATE LEFT", color = GameYellow, fontSize = 10.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
        }

        Box(
          modifier = Modifier
            .weight(1f)
            .height(34.dp)
            .clip(RoundedCornerShape(3.dp))
            .background(Brush.verticalGradient(listOf(Color(0xFF4A3816), Color(0xFF231E18))))
            .border(1.dp, GameGold, RoundedCornerShape(3.dp))
            .clickable { onRotateRight() },
          contentAlignment = Alignment.Center
        ) {
          Text(text = "ROTATE RIGHT ►", color = GameYellow, fontSize = 10.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
        }
      }
    }
  }
}

/**
 * Body Customization Selectors Section.
 */
@Composable
private fun GameCustomizationControlsSection(
  gender: String,
  onGenderSelect: (String) -> Unit,
  selectedHairStyleIndex: Int,
  onHairStyleChange: (Int) -> Unit,
  selectedHairColorIndex: Int,
  onHairColorChange: (Int) -> Unit,
  selectedBeardIndex: Int,
  onBeardChange: (Int) -> Unit,
  selectedTopStyleIndex: Int,
  onTopStyleChange: (Int) -> Unit,
  selectedTopColorIndex: Int,
  onTopColorChange: (Int) -> Unit,
  selectedLegsStyleIndex: Int,
  onLegsStyleChange: (Int) -> Unit,
  selectedLegsColorIndex: Int,
  onLegsColorChange: (Int) -> Unit,
  selectedSkinIndex: Int,
  onSkinChange: (Int) -> Unit,
  selectedAccountType: String,
  onAccountTypeChange: (String) -> Unit,
  selectedArchetype: String,
  onArchetypeSelect: (String) -> Unit,
  selectedStance: String,
  onStanceSelect: (String) -> Unit,
  onRandomize: () -> Unit,
  modifier: Modifier = Modifier
) {
  GameBevelBox(
    modifier = modifier,
    backgroundColor = GameMediumStone,
    borderColor = GameBorderGold
  ) {
    Column(
      modifier = Modifier
        .fillMaxSize()
        .padding(8.dp)
        .verticalScroll(rememberScrollState()),
      verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
      // 1. Interactive Presets / Starter Classes
      Text(
        text = "CLASS PRESETS",
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        letterSpacing = 1.sp
      )
      Row(
        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        listOf("Custom", "Warrior Knight", "High Mage", "Elite Ranger", "Master Slayer").forEach { arch ->
          val isSel = selectedArchetype == arch
          val icon = when (arch) {
            "Warrior Knight" -> "⚔️"
            "High Mage" -> "🧙"
            "Elite Ranger" -> "🏹"
            "Master Slayer" -> "🪓"
            else -> "⚙️"
          }
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(4.dp))
              .background(
                if (isSel) Brush.verticalGradient(listOf(Color(0xFF5C421B), Color(0xFF2A1C0B)))
                else Brush.verticalGradient(listOf(Color(0xFF231E18), Color(0xFF120E0B)))
              )
              .border(1.5.dp, if (isSel) GameYellow else GameBorderStone, RoundedCornerShape(4.dp))
              .clickable { onArchetypeSelect(arch) }
              .padding(horizontal = 10.dp, vertical = 8.dp),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = "$icon $arch",
              color = if (isSel) GameYellow else GameTextParchment,
              fontSize = 11.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }
        }
      }

      // 2. Character Animating Stance
      Text(
        text = "PREVIEW STANCE",
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        letterSpacing = 1.sp
      )
      Row(
        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        listOf("Idle", "Walk", "Cheer", "Dance", "Wave", "Bow").forEach { stance ->
          val isSel = selectedStance == stance
          val icon = when (stance) {
            "Walk" -> "🏃"
            "Cheer" -> "🙌"
            "Dance" -> "💃"
            "Wave" -> "👋"
            "Bow" -> "🙇"
            else -> "🧍"
          }
          Box(
            modifier = Modifier
              .clip(RoundedCornerShape(4.dp))
              .background(
                if (isSel) Brush.verticalGradient(listOf(Color(0xFF5C421B), Color(0xFF2A1C0B)))
                else Brush.verticalGradient(listOf(Color(0xFF231E18), Color(0xFF120E0B)))
              )
              .border(1.5.dp, if (isSel) GameYellow else GameBorderStone, RoundedCornerShape(4.dp))
              .clickable { onStanceSelect(stance) }
              .padding(horizontal = 10.dp, vertical = 8.dp),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = "$icon $stance",
              color = if (isSel) GameYellow else GameTextParchment,
              fontSize = 11.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }
        }
      }

      // 3. Gender Selection & Randomize Button
      Text(
        text = "GENDER & RANDOM APPEARANCE",
        color = GameGold,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        letterSpacing = 1.sp
      )
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        listOf("Male", "Female").forEach { g ->
          val isSel = gender == g
          Box(
            modifier = Modifier
              .weight(1f)
              .height(38.dp)
              .clip(RoundedCornerShape(4.dp))
              .background(
                if (isSel) Brush.verticalGradient(listOf(Color(0xFF5C421B), Color(0xFF2A1C0B)))
                else Brush.verticalGradient(listOf(Color(0xFF231E18), Color(0xFF120E0B)))
              )
              .border(1.5.dp, if (isSel) GameYellow else GameBorderStone, RoundedCornerShape(4.dp))
              .clickable { onGenderSelect(g) },
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = if (g == "Male") "👨 Male" else "👩 Female",
              color = if (isSel) GameYellow else GameTextMuted,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily
            )
          }
        }
      }

      Box(
        modifier = Modifier
          .fillMaxWidth()
          .height(38.dp)
          .clip(RoundedCornerShape(4.dp))
          .background(Brush.verticalGradient(listOf(Color(0xFF52402C), Color(0xFF342618))))
          .border(1.2.dp, GameGold, RoundedCornerShape(4.dp))
          .clickable { onRandomize() },
        contentAlignment = Alignment.Center
      ) {
        Text(
          text = "🎲 RANDOMIZE APPEARANCE",
          color = GameYellow,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          letterSpacing = 1.sp
        )
      }

      // 4. Hair Style & Colour
      GameArrowBoxRow(
        label = "Hair style",
        value = GameHairStylesList[selectedHairStyleIndex],
        onPrev = { onHairStyleChange((selectedHairStyleIndex - 1 + GameHairStylesList.size) % GameHairStylesList.size) },
        onNext = { onHairStyleChange((selectedHairStyleIndex + 1) % GameHairStylesList.size) }
      )

      Text(text = "Hair colour", color = GameTextParchment, fontSize = 11.sp, fontFamily = GameFontFamily)
      GameColorSwatchGrid(
        swatches = GameHairColors,
        selectedIndex = selectedHairColorIndex,
        onSelect = onHairColorChange
      )

      // 5. Facial Hair (Male only)
      if (gender == "Male") {
        GameArrowBoxRow(
          label = "Facial hair style",
          value = GameBeardStylesList[selectedBeardIndex],
          onPrev = { onBeardChange((selectedBeardIndex - 1 + GameBeardStylesList.size) % GameBeardStylesList.size) },
          onNext = { onBeardChange((selectedBeardIndex + 1) % GameBeardStylesList.size) }
        )
      }

      // 6. Torso / Top
      GameArrowBoxRow(
        label = "Torso style",
        value = GameTopStylesList[selectedTopStyleIndex],
        onPrev = { onTopStyleChange((selectedTopStyleIndex - 1 + GameTopStylesList.size) % GameTopStylesList.size) },
        onNext = { onTopStyleChange((selectedTopStyleIndex + 1) % GameTopStylesList.size) }
      )

      Text(text = "Torso colour", color = GameTextParchment, fontSize = 11.sp, fontFamily = GameFontFamily)
      GameColorSwatchGrid(
        swatches = GameClothingColors,
        selectedIndex = selectedTopColorIndex,
        onSelect = onTopColorChange
      )

      // 7. Legs
      GameArrowBoxRow(
        label = "Legs style",
        value = GameLegsStylesList[selectedLegsStyleIndex],
        onPrev = { onLegsStyleChange((selectedLegsStyleIndex - 1 + GameLegsStylesList.size) % GameLegsStylesList.size) },
        onNext = { onLegsStyleChange((selectedLegsStyleIndex + 1) % GameLegsStylesList.size) }
      )

      Text(text = "Legs colour", color = GameTextParchment, fontSize = 11.sp, fontFamily = GameFontFamily)
      GameColorSwatchGrid(
        swatches = GameClothingColors,
        selectedIndex = selectedLegsColorIndex,
        onSelect = onLegsColorChange
      )

      // 8. Skin Tone
      Text(
        text = "Skin colour: ${GameSkinTones[selectedSkinIndex].name}",
        color = GameTextParchment,
        fontSize = 11.sp,
        fontFamily = GameFontFamily
      )
      GameColorSwatchGrid(
        swatches = GameSkinTones,
        selectedIndex = selectedSkinIndex,
        onSelect = onSkinChange
      )

      // 9. Account Ruleset Mode
      Text(
        text = "ACCOUNT RULESET MODE",
        color = GameYellow,
        fontSize = 12.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        letterSpacing = 1.sp
      )
      val modes = listOf("Main", "Ironman", "Hardcore Ironman")
      modes.forEach { mode ->
        val isSel = selectedAccountType == mode
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(4.dp))
            .background(if (isSel) Color(0xFF382A18) else Color(0xFF14100C))
            .border(1.dp, if (isSel) GameYellow else GameBorderStone, RoundedCornerShape(4.dp))
            .clickable { onAccountTypeChange(mode) }
            .padding(vertical = 8.dp, horizontal = 10.dp)
        ) {
          Text(
            text = "🛡️ $mode Account",
            color = if (isSel) GameYellow else GameTextParchment,
            fontSize = 11.5.sp,
            fontFamily = GameFontFamily
          )
        }
      }

      // 10. Ruleset Detailed Description Box
      val descriptionText = when (selectedAccountType) {
        "Ironman" -> "🔒 Self-Sufficient Mode:\n• You cannot trade with other players.\n• You cannot pick up items dropped by others.\n• You must obtain all gear, resources, and food entirely by yourself."
        "Hardcore Ironman" -> "💀 One Life Left Mode:\n• All Ironman restrictions apply.\n• If you die even once, you permanently lose Hardcore status and are demoted to a regular Ironman."
        else -> "🌐 Standard Account Mode:\n• Full player-to-player trading and Market access.\n• Cooperative group play, bossing, and sharing loot allowed."
      }
      Box(
        modifier = Modifier
          .fillMaxWidth()
          .background(Color(0xFF1A1510), RoundedCornerShape(4.dp))
          .border(1.dp, GameGold.copy(alpha = 0.5f), RoundedCornerShape(4.dp))
          .padding(10.dp)
      ) {
        Text(
          text = descriptionText,
          color = GameTextParchment,
          fontSize = 11.sp,
          fontFamily = GameFontFamily,
          lineHeight = 15.sp
        )
      }
    }
  }
}

/**
 * Mobile-Friendly Classic Arrow Control Box (`◄ Label: Value ►`).
 * Feature 34dp height and touch targets for mobile thumbs.
 */
@Composable
private fun GameArrowBoxRow(
  label: String,
  value: String,
  onPrev: () -> Unit,
  onNext: () -> Unit
) {
  Box(
    modifier = Modifier
      .fillMaxWidth()
      .clip(RoundedCornerShape(4.dp))
      .background(Color(0xFF1B1612))
      .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
      .padding(horizontal = 8.dp, vertical = 6.dp)
  ) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.SpaceBetween
    ) {
      Text(text = label, color = GameTextParchment, fontSize = 12.sp, fontFamily = GameFontFamily)

      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
      ) {
        Box(
          modifier = Modifier
            .size(32.dp)
            .clip(RoundedCornerShape(3.dp))
            .background(Brush.verticalGradient(listOf(Color(0xFF4A3816), Color(0xFF231E18))))
            .border(1.dp, GameGold, RoundedCornerShape(3.dp))
            .clickable(onClick = onPrev),
          contentAlignment = Alignment.Center
        ) {
          Text(text = "◄", color = GameYellow, fontSize = 12.sp, fontWeight = FontWeight.Bold)
        }

        Text(
          text = value,
          color = GameYellow,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis
        )

        Box(
          modifier = Modifier
            .size(32.dp)
            .clip(RoundedCornerShape(3.dp))
            .background(Brush.verticalGradient(listOf(Color(0xFF4A3816), Color(0xFF231E18))))
            .border(1.dp, GameGold, RoundedCornerShape(3.dp))
            .clickable(onClick = onNext),
          contentAlignment = Alignment.Center
        ) {
          Text(text = "►", color = GameYellow, fontSize = 12.sp, fontWeight = FontWeight.Bold)
        }
      }
    }
  }
}

/**
 * Mobile-Friendly Square Color Swatches.
 */
@Composable
private fun GameColorSwatchGrid(
  swatches: List<GameColorSwatch>,
  selectedIndex: Int,
  onSelect: (Int) -> Unit
) {
  Row(
    modifier = Modifier
      .fillMaxWidth()
      .horizontalScroll(rememberScrollState())
      .padding(vertical = 3.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp)
  ) {
    swatches.forEachIndexed { idx, swatch ->
      val isSel = selectedIndex == idx
      Box(
        modifier = Modifier
          .size(32.dp)
          .clip(RoundedCornerShape(4.dp))
          .background(swatch.color)
          .border(if (isSel) 2.dp else 1.dp, if (isSel) GameYellow else Color(0xFF333333), RoundedCornerShape(4.dp))
          .clickable { onSelect(idx) },
        contentAlignment = Alignment.Center
      ) {
        if (isSel) {
          Icon(Icons.Default.Check, contentDescription = "Selected", tint = Color.White, modifier = Modifier.size(14.dp))
        }
      }
    }
  }
}
