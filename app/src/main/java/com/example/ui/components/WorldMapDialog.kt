package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTransformGestures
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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow

data class MapPoi(
  val id: String,
  val name: String,
  val category: String, // "Banks", "Shops", "Skilling", "Combat"
  val iconEmoji: String,
  val description: String,
  val zoneId: String,
  val mapX: Float, // Normalized 0.0 .. 1.0 on world map canvas
  val mapY: Float,
  val color: Color
)

/**
 * Authentic Full-Screen Eldara World Map Interface.
 * Renders the complete Eldara mainland geography with rivers, towns,
 * interactive POI map pins, zoom/pan controls, and an animated player position marker.
 */
@Composable
fun WorldMapDialog(
  currentZoneId: String = "brindle_town",
  playerTileX: Int = 20,
  playerTileY: Int = 20,
  onTeleportToZone: (String) -> Unit = {},
  onDismiss: () -> Unit
) {
  var selectedCategory by remember { mutableStateOf("All") }
  var selectedPoi by remember { mutableStateOf<MapPoi?>(null) }
  var zoomScale by remember { mutableFloatStateOf(1.0f) }
  var panOffset by remember { mutableStateOf(Offset.Zero) }

  // Animated pulse for player location crosshair
  val infiniteTransition = rememberInfiniteTransition(label = "map_marker_pulse")
  val pulseAlpha by infiniteTransition.animateFloat(
    initialValue = 0.4f,
    targetValue = 1.0f,
    animationSpec = infiniteRepeatable(
      animation = tween(600, easing = LinearEasing),
      repeatMode = RepeatMode.Reverse
    ),
    label = "marker_pulse"
  )

  val allPois = remember {
    listOf(
      MapPoi("genesis_dock", "Starter Isle (Tutorial Grounds)", "Skilling", "⛵", "Peaceful arrival island where adventurers learn essential skills and combat fundamentals before departing to the mainland.", "starter_isle", 0.18f, 0.72f, GameGreen),
      MapPoi("brindle_plaza", "Brindle Town Square", "Banks", "🏦", "Trading square with Bank, Haf's Smithy, and Ellis Tanner.", "brindle_town", 0.28f, 0.65f, GameGold),
      MapPoi("brindle_furnace", "Brindle Furnace & Anvil", "Skilling", "⚒️", "Smelt bronze, iron, and steel bars.", "brindle_town", 0.25f, 0.60f, GameOrange),
      MapPoi("aethelgard_castle", "Aethelgard Keep & Vault", "Banks", "🏰", "The historic seat of Aethelgard. Contains Vault Booths, Range & Sanctuary Altar.", "lumbridge", 0.48f, 0.75f, GameGold),
      MapPoi("aethelgard_swamp", "Willowfen Marsh", "Skilling", "🐸", "Rich in mining rocks, willow trees, and fishing spots.", "lumbridge", 0.52f, 0.85f, GameGreen),
      MapPoi("blackmoss_bank", "Blackmoss Glen & Vault", "Banks", "🏦", "Hamlet square with Bank, Elder Sage Gregory, and Market Stalls.", "draynor_village", 0.44f, 0.68f, GameGold),
      MapPoi("blackmoss_willows", "Darkwillow Pond", "Skilling", "🌳", "Famous waterside darkwillow trees, seed stalls, and clay rocks.", "draynor_village", 0.46f, 0.70f, GameGreen),
      MapPoi("grand_bazaar", "The Grand Bazaar of Eldorath", "Banks", "💹", "The central commerce market of the realm. Live order books and player trade.", "grand_exchange", 0.55f, 0.38f, GameCyan),
      MapPoi("valtoria_citadel", "Valtoria Grand Plaza", "Cities", "👑", "Imperial capital of Eldorath. Guarded by Valtoria Sentinels.", "varrock", 0.58f, 0.30f, GameGold),
      MapPoi("valtoria_west_bank", "Valtoria West Treasury", "Banks", "🏦", "Busiest trade treasury with smithing forge, anvil, and yew grove.", "varrock", 0.56f, 0.32f, GameGold),
      MapPoi("valtoria_elrik", "Archmage Elrik's Arcane Runes", "Shops", "🔮", "Purchase elemental, chaos, death, and mind runes.", "varrock", 0.62f, 0.42f, GameCyan),
      MapPoi("sunwatch_citadel", "Sunwatch Citadel & Vault", "Banks", "🛡️", "Fortress of the Sunwatch Knights with East Vault, Sir Alistair, and park yews.", "falador", 0.35f, 0.45f, Color.White),
      MapPoi("sunwatch_mining", "Deepstone Mining Guild", "Skilling", "⛏️", "Underground guild rich in Coal, Mithril, Adamantite, and Gem veins.", "falador", 0.34f, 0.48f, GameOrange),
      MapPoi("mistport_harbor", "Mistport Harbor & Bank", "Banks", "🏦", "Premier coastal fishing harbor with Vault, Cooking range, and Harpoon spots.", "catherby", 0.32f, 0.40f, GameCyan),
      MapPoi("stargazer_cloister", "Stargazer Cloister Flax & Maples", "Skilling", "🍁", "Stargazer maple woodcutting, spinning wheel, and blue flax fields.", "catherby", 0.28f, 0.38f, GameGreen),
      MapPoi("silverglade_market", "Silverglade Grand Piazza", "Cities", "🦁", "Capital city with North & South Vaults, Thieving stalls, and Cloister Altar.", "ardougne", 0.18f, 0.46f, GameGold),
      MapPoi("silverglade_bank", "Royal Treasury of Silverglade", "Banks", "🏦", "High security vaults in the capital.", "ardougne", 0.20f, 0.44f, GameGold),
      MapPoi("qasir_palace", "Qasir Oasis & Sultanate", "Banks", "🕌", "Desert trading capital with Vault, Tariq Pass Guard, and Sunfire Furnace.", "al_kharid", 0.66f, 0.72f, GameOrange),
      MapPoi("zandur_pier", "Isle of Zandur & Pearl Pier", "Cities", "🏝️", "Tropical island with Customs Officer, Pearl Cove Vault, and Banana Plantation.", "karamja", 0.38f, 0.88f, GameGreen),
      MapPoi("zandur_fishing", "Zandur Harpoon & Karambwan Reef", "Skilling", "🐙", "Exotic deep sea fishing and tropical gold/gem rocks.", "karamja", 0.40f, 0.90f, GameCyan),
      MapPoi("ravenspire_outpost", "Ravenspire Outpost Vault", "Banks", "🏦", "Border fortress adjacent to the dangerous Abyssal Barrens Trench.", "edgeville_wilderness", 0.45f, 0.28f, GameRed),
      MapPoi("barrens_pvp", "Abyssal Barrens (PvP Zone)", "Combat", "💀", "Full PvP danger barrens! Blood money bounties, Abyssal Altar & rare bosses.", "edgeville_wilderness", 0.48f, 0.15f, GameRed),
      MapPoi("caldera_inferno", "The Infernal Caldera", "Combat", "🔥", "Volcanic cavern where TzKal-Zuk and Vorath await.", "doom_lair", 0.78f, 0.22f, GameRed)
    )
  }

  val filteredPois = remember(selectedCategory) {
    if (selectedCategory == "All") allPois
    else allPois.filter { it.category == selectedCategory }
  }

  // Calculate player map position based on active zone
  val playerMapCoords = remember(currentZoneId) {
    when (currentZoneId) {
      "starter_isle", "tutorial_island" -> Offset(0.18f, 0.72f)
      "brindle_town" -> Offset(0.28f, 0.65f)
      "lumbridge" -> Offset(0.48f, 0.75f)
      "grand_exchange" -> Offset(0.55f, 0.38f)
      "varrock" -> Offset(0.58f, 0.30f)
      "falador" -> Offset(0.35f, 0.45f)
      "edgeville_wilderness" -> Offset(0.46f, 0.22f)
      "al_kharid" -> Offset(0.66f, 0.72f)
      "catherby" -> Offset(0.32f, 0.40f)
      "draynor_village", "draynor" -> Offset(0.44f, 0.68f)
      "karamja", "musa_point" -> Offset(0.38f, 0.88f)
      "ardougne", "east_ardougne" -> Offset(0.18f, 0.46f)
      "doom_lair" -> Offset(0.78f, 0.22f)
      else -> Offset(0.28f, 0.65f)
    }
  }

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(Color.Black.copy(alpha = 0.92f))
        .padding(8.dp),
      contentAlignment = Alignment.Center
    ) {
      GameBevelBox(
        modifier = Modifier
          .fillMaxWidth(0.98f)
          .fillMaxHeight(0.96f)
          .testTag("game_world_map_dialog"),
        backgroundColor = GameDarkStone,
        borderColor = GameBorderGold
      ) {
        Column(
          modifier = Modifier
            .fillMaxSize()
            .padding(6.dp)
        ) {
          // TOP TITLE BAR
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .background(
                Brush.verticalGradient(
                  listOf(Color(0xFF1E2B3C), Color(0xFF131C28))
                ),
                shape = RoundedCornerShape(4.dp)
              )
              .border(1.5.dp, GameGold, RoundedCornerShape(4.dp))
              .padding(horizontal = 10.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Text(
                text = "🗺️ ELDARA MAINLAND WORLD MAP",
                color = GameGold,
                fontSize = 12.sp,
                fontWeight = FontWeight.ExtraBold,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
              Spacer(modifier = Modifier.width(10.dp))
              Box(
                modifier = Modifier
                  .background(GameGreen.copy(alpha = 0.2f), RoundedCornerShape(3.dp))
                  .border(0.8.dp, GameGreen, RoundedCornerShape(3.dp))
                  .padding(horizontal = 6.dp, vertical = 2.dp)
              ) {
                Text(
                  text = "Explored: 100% • 12 POIs",
                  color = GameGreen,
                  fontSize = 8.5.sp,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              }
            }

            IconButton(
              onClick = onDismiss,
              modifier = Modifier
                .size(24.dp)
                .testTag("close_world_map_button")
            ) {
              Icon(Icons.Default.Close, contentDescription = "Close World Map", tint = GameYellow)
            }
          }

          Spacer(modifier = Modifier.height(4.dp))

          // CATEGORY FILTER BAR
          LazyRow(
            modifier = Modifier
              .fillMaxWidth()
              .padding(vertical = 2.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            val categories = listOf("All", "Cities", "Banks", "Shops", "Skilling", "Combat")
            items(categories) { cat ->
              val isSelected = cat == selectedCategory
              Box(
                modifier = Modifier
                  .clip(RoundedCornerShape(3.dp))
                  .background(if (isSelected) GameGold else GameMediumStone)
                  .border(1.dp, if (isSelected) Color.White else GameBorderGold, RoundedCornerShape(3.dp))
                  .clickable { selectedCategory = cat }
                  .padding(horizontal = 8.dp, vertical = 4.dp)
              ) {
                Text(
                  text = cat,
                  color = if (isSelected) Color.Black else GameTextParchment,
                  fontSize = 9.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              }
            }
          }

          Spacer(modifier = Modifier.height(4.dp))

          // MAIN CANVAS & MAP VIEWPORT
          Box(
            modifier = Modifier
              .weight(1f)
              .fillMaxWidth()
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF231A10))
              .border(1.5.dp, GameBorderGold, RoundedCornerShape(4.dp))
              .pointerInput(Unit) {
                detectTransformGestures { _, pan, zoom, _ ->
                  zoomScale = (zoomScale * zoom).coerceIn(0.8f, 3.5f)
                  panOffset += pan
                }
              }
          ) {
            // Scalable & Pannable Map Layer Container
            Box(
              modifier = Modifier
                .fillMaxSize()
                .graphicsLayer {
                  scaleX = zoomScale
                  scaleY = zoomScale
                  translationX = panOffset.x
                  translationY = panOffset.y
                }
            ) {
              // Interactive Parchment Canvas
              Canvas(
                modifier = Modifier.fillMaxSize()
              ) {
                val w = size.width
                val h = size.height

                // 1. Classic Parchment Paper Background
                drawRect(
                  brush = Brush.radialGradient(
                    colors = listOf(Color(0xFFDFCA9D), Color(0xFFC4AD80), Color(0xFF9E8A5A)),
                    center = Offset(w * 0.5f, h * 0.5f),
                    radius = w.coerceAtLeast(h) * 0.8f
                  )
                )

                // 2. Eldara Ocean & River Water Network
                val riverPath = Path().apply {
                  moveTo(w * 0.48f, 0f)
                  cubicTo(w * 0.50f, h * 0.3f, w * 0.45f, h * 0.5f, w * 0.52f, h * 0.75f)
                  lineTo(w * 0.55f, h)
                  lineTo(w * 0.20f, h)
                  lineTo(0f, h * 0.8f)
                  lineTo(0f, 0f)
                  close()
                }
                drawPath(
                  path = riverPath,
                  color = Color(0xFF3B6B92).copy(alpha = 0.55f)
                )

                // 3. Wilderness Ditch Boundary Line
                drawLine(
                  color = Color(0xFF8B0000),
                  start = Offset(0f, h * 0.22f),
                  end = Offset(w, h * 0.22f),
                  strokeWidth = 3f
                )

                // 4. Region Boundary Outlines & Labels
                drawRect(
                  color = Color(0xFF5D4037).copy(alpha = 0.3f),
                  topLeft = Offset(w * 0.05f, h * 0.02f),
                  size = Size(w * 0.90f, h * 0.20f),
                  style = Stroke(width = 2f)
                )
              }

              // OVERLAY: Render Interactive POI Markers
              filteredPois.forEach { poi ->
                val poiX = poi.mapX
                val poiY = poi.mapY

                Box(
                  modifier = Modifier
                    .align(Alignment.TopStart)
                    .padding(
                      start = (poiX * 280).dp,
                      top = (poiY * 340).dp
                    )
                    .shadow(4.dp, CircleShape)
                    .clip(CircleShape)
                    .background(poi.color.copy(alpha = 0.9f))
                    .border(1.2.dp, Color.White, CircleShape)
                    .clickable { selectedPoi = poi }
                    .size(26.dp),
                  contentAlignment = Alignment.Center
                ) {
                  Text(
                    text = poi.iconEmoji,
                    fontSize = 12.sp
                  )
                }
              }

              // OVERLAY: Animated Flashing Player Location Marker
              Box(
                modifier = Modifier
                  .align(Alignment.TopStart)
                  .padding(
                    start = (playerMapCoords.x * 280).dp,
                    top = (playerMapCoords.y * 340).dp
                  )
                  .size(32.dp),
                contentAlignment = Alignment.Center
              ) {
                Box(
                  modifier = Modifier
                    .fillMaxSize()
                    .clip(CircleShape)
                    .background(GameRed.copy(alpha = pulseAlpha * 0.6f))
                    .border(2.dp, GameYellow, CircleShape)
                )
                Text(
                  text = "📍",
                  fontSize = 18.sp
                )
              }
            }

            // MAP CONTROLS: Zoom & Center
            Column(
              modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(8.dp),
              verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
              Box(
                modifier = Modifier
                  .size(28.dp)
                  .clip(RoundedCornerShape(3.dp))
                  .background(GameMediumStone)
                  .border(1.dp, GameBorderGold, RoundedCornerShape(3.dp))
                  .clickable { zoomScale = (zoomScale + 0.2f).coerceAtMost(2.5f) },
                contentAlignment = Alignment.Center
              ) {
                Icon(Icons.Default.Add, contentDescription = "Zoom In", tint = GameGold, modifier = Modifier.size(16.dp))
              }

              Box(
                modifier = Modifier
                  .size(28.dp)
                  .clip(RoundedCornerShape(3.dp))
                  .background(GameMediumStone)
                  .border(1.dp, GameBorderGold, RoundedCornerShape(3.dp))
                  .clickable { zoomScale = (zoomScale - 0.2f).coerceAtLeast(0.8f) },
                contentAlignment = Alignment.Center
              ) {
                Icon(Icons.Default.Remove, contentDescription = "Zoom Out", tint = GameGold, modifier = Modifier.size(16.dp))
              }

              Box(
                modifier = Modifier
                  .size(28.dp)
                  .clip(RoundedCornerShape(3.dp))
                  .background(GameMediumStone)
                  .border(1.dp, GameBorderGold, RoundedCornerShape(3.dp))
                  .clickable {
                    panOffset = Offset.Zero
                    zoomScale = 1.0f
                  },
                contentAlignment = Alignment.Center
              ) {
                Icon(Icons.Default.MyLocation, contentDescription = "Center Player", tint = GameCyan, modifier = Modifier.size(16.dp))
              }
            }

            // PLAYER LOCATION BAR (BOTTOM OVERLAY)
            Row(
              modifier = Modifier
                .align(Alignment.BottomStart)
                .fillMaxWidth()
                .background(Color.Black.copy(alpha = 0.75f))
                .padding(horizontal = 8.dp, vertical = 4.dp),
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.SpaceBetween
            ) {
              Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.LocationOn, contentDescription = "Location", tint = GameRed, modifier = Modifier.size(14.dp))
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                  text = "Current Zone: ${currentZoneId.replace("_", " ").uppercase()} ($playerTileX, $playerTileY)",
                  color = GameYellow,
                  fontSize = 9.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              }

              Text(
                text = "Drag/Pinch to Pan Map",
                color = GameTextMuted,
                fontSize = 8.sp,
                fontFamily = GameFontFamily,
                style = DefaultGameTextStyle
              )
            }
          }

          // SELECTED POI DETAIL BANNER
          selectedPoi?.let { poi ->
            Spacer(modifier = Modifier.height(4.dp))
            Row(
              modifier = Modifier
                .fillMaxWidth()
                .background(
                  Brush.horizontalGradient(
                    listOf(Color(0xFF33261C), Color(0xFF211812))
                  ),
                  shape = RoundedCornerShape(4.dp)
                )
                .border(1.dp, poi.color, RoundedCornerShape(4.dp))
                .padding(horizontal = 8.dp, vertical = 6.dp),
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.SpaceBetween
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
              ) {
                Text(text = poi.iconEmoji, fontSize = 20.sp)
                Spacer(modifier = Modifier.width(8.dp))
                Column {
                  Text(
                    text = poi.name,
                    color = GameGold,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                  Text(
                    text = poi.description,
                    color = GameTextParchment,
                    fontSize = 8.5.sp,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
              }

              Box(
                modifier = Modifier
                  .clip(RoundedCornerShape(3.dp))
                  .background(GameGreen)
                  .border(1.dp, Color.White, RoundedCornerShape(3.dp))
                  .clickable {
                    onTeleportToZone(poi.zoneId)
                    onDismiss()
                  }
                  .padding(horizontal = 8.dp, vertical = 4.dp)
              ) {
                Text(
                  text = "Travel Here",
                  color = Color.Black,
                  fontSize = 8.5.sp,
                  fontWeight = FontWeight.ExtraBold,
                  fontFamily = GameFontFamily,
                  style = DefaultGameTextStyle
                )
              }
            }
          }
        }
      }
    }
  }
}
