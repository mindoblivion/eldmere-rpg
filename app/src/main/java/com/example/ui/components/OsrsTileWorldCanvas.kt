package com.example.ui.components

import androidx.compose.ui.text.withStyle
import com.example.ui.theme.getRelativeCombatLevelColor

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.CenterFocusStrong
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DirectionsRun
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.EquippedItemEntity
import com.example.data.model.OverheadPrayer
import com.example.ui.theme.DefaultOsrsTextStyle
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
import com.example.ui.theme.OsrsFontFamily
import com.example.ui.theme.OsrsDropShadow
import com.example.ui.theme.OsrsYellow
import com.example.ui.theme.OsrsCyan
import com.example.ui.theme.OsrsDarkStone
import com.example.ui.theme.OsrsGold
import com.example.ui.theme.OsrsGreen
import com.example.ui.theme.OsrsHpGreen
import com.example.ui.theme.OsrsHpRed
import com.example.ui.theme.OsrsMediumStone
import com.example.ui.theme.OsrsOrange
import com.example.ui.theme.OsrsPrayerCyan
import com.example.ui.theme.OsrsRed
import com.example.ui.theme.OsrsRunEnergyGold
import com.example.ui.theme.OsrsTextMuted
import com.example.ui.theme.OsrsTextParchment
import com.example.ui.theme.OsrsYellow
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.atan2
import kotlin.math.roundToInt
import kotlin.random.Random

enum class WorldTheme(val title: String) {
  EDGEVILLE_WILDERNESS("Edgeville & Wilderness Ditch"),
  GRAND_EXCHANGE("Grand Exchange Hub"),
  DOOM_LAIR("Doom's Inferno Pit")
}

data class WorldEntity(
  val id: String,
  val name: String,
  val tileX: Int,
  val tileY: Int,
  val size: Int = 1, // 1x1, 2x2, or 3x3
  val type: String, // "boss", "npc", "tree", "rock", "bank", "altar", "loot", "yew_tree", "runite_rock", "bank_chest", "loot_coins"
  val emoji: String = "⚔️",
  val combatLevel: Int = 0,
  var currentHp: Int = 100,
  val maxHp: Int = 100,
  val isFrozen: Boolean = false
)

data class ClickMarkerState(
  val screenPos: Offset,
  val isRed: Boolean,
  val startTime: Long = System.currentTimeMillis()
)

data class FloatingXpDrop(
  val text: String,
  val color: Color,
  val tileX: Int,
  val tileY: Int,
  val id: Long = System.nanoTime()
)

data class WorldHitsplat(
  val damage: Int,
  val isMiss: Boolean = false,
  val isPoison: Boolean = false,
  val isSpec: Boolean = false,
  val tileX: Float,
  val tileY: Float,
  val startTime: Long = System.currentTimeMillis(),
  val id: Long = System.nanoTime()
)

data class GroundLootItem(
  val id: String,
  val name: String,
  val tileX: Int,
  val tileY: Int,
  val isValuable: Boolean = false
)

enum class OsrsCameraPerspective(
  val label: String,
  val shortLabel: String,
  val tiltRatio: Float,
  val horizonFog: Float
) {
  CLASSIC_25D("Classic 2.5D", "2.5D", 0.50f, 0.35f),
  CINEMATIC_LOW("Low Horizon", "LOW", 0.42f, 0.50f),
  TACTICAL_HIGH("Tactical Top", "TOP", 0.62f, 0.20f)
}

fun getTileElevation(theme: WorldTheme, x: Int, y: Int): Float {
  return when (theme) {
    WorldTheme.EDGEVILLE_WILDERNESS -> {
      when {
        // River Lum sunken channel bed
        x in 17..18 && y in 8..18 && y != 12 -> -14f
        // River wooden bridge elevated crossing
        x in 16..18 && y == 12 -> 4f
        // Edgeville Bank raised foundation platform slab
        x in 6..12 && y in 13..18 -> 10f
        // Wilderness ditch raised stone barrier ridge
        y == 10 -> 14f
        // Wilderness ditch sunken ditch trench
        y == 9 -> -6f
        // Furnace stone foundation
        x in 2..4 && y in 14..16 -> 8f
        // Paved road slight rise
        (x == 9 && y in 10..13) || (y == 12 && x in 2..16) -> 2f
        else -> 0f
      }
    }
    WorldTheme.GRAND_EXCHANGE -> {
      val distFromCenter = kotlin.math.sqrt((x - 9f) * (x - 9f) + (y - 9f) * (y - 9f))
      when {
        // Grand fountain sunken water basin
        x in 14..15 && y in 4..5 -> -8f
        // Central exchange marble plinth
        distFromCenter <= 2.5f -> 12f
        // Middle ring step
        distFromCenter <= 4.2f -> 6f
        else -> 0f
      }
    }
    WorldTheme.DOOM_LAIR -> {
      when {
        // Molten lava sunken chasm
        y in 8..9 && x in 1..17 && x != 9 -> -16f
        // Obsidian bridge stepping stones
        y in 8..9 && x == 9 -> 6f
        // Demonic summoning dais
        x in 8..10 && y in 3..5 -> 14f
        // North volcanic ledge
        y < 8 -> 8f
        else -> 0f
      }
    }
  }
}

fun draw2d5Wall(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  tileW: Float,
  tileH: Float,
  wallHeight: Float,
  isDoorway: Boolean = false,
  isWindow: Boolean = false,
  theme: WorldTheme = WorldTheme.EDGEVILLE_WILDERNESS
) {
  scope.run {
    val topB = Offset(center.x, center.y - tileH / 2f)
    val rightB = Offset(center.x + tileW / 2f, center.y)
    val bottomB = Offset(center.x, center.y + tileH / 2f)
    val leftB = Offset(center.x - tileW / 2f, center.y)

    val topC = Offset(topB.x, topB.y - wallHeight)
    val rightC = Offset(rightB.x, rightB.y - wallHeight)
    val bottomC = Offset(bottomB.x, bottomB.y - wallHeight)
    val leftC = Offset(leftB.x, leftB.y - wallHeight)

    // Directional wall cast shadow to South-East
    val shadowPath = Path().apply {
      moveTo(bottomB.x, bottomB.y)
      lineTo(rightB.x, rightB.y)
      lineTo(rightB.x + wallHeight * 0.45f, rightB.y + wallHeight * 0.35f)
      lineTo(bottomB.x + wallHeight * 0.45f, bottomB.y + wallHeight * 0.35f)
      close()
    }
    drawPath(shadowPath, color = Color(0x40000000))

    // 1. South-West Wall Face (Shadowed)
    val swFace = Path().apply {
      moveTo(leftB.x, leftB.y)
      lineTo(bottomB.x, bottomB.y)
      lineTo(bottomC.x, bottomC.y)
      lineTo(leftC.x, leftC.y)
      close()
    }
    drawPath(swFace, color = Color(0xFF241C15))
    // Horizontal mortar course lines
    for (i in 1..4) {
      val t = i / 5f
      val start = Offset(leftB.x, leftB.y - wallHeight * t)
      val end = Offset(bottomB.x, bottomB.y - wallHeight * t)
      drawLine(color = Color(0xFF130E0A), start = start, end = end, strokeWidth = 1.2f)
    }

    // Window embrasure on South-West face if specified
    if (isWindow) {
      val winCenter = Offset((leftB.x + bottomB.x) / 2f, (leftB.y + bottomB.y) / 2f - wallHeight * 0.5f)
      drawOval(
        color = Color(0xFF0F151B),
        topLeft = Offset(winCenter.x - 4f, winCenter.y - 7f),
        size = Size(8f, 14f)
      )
      drawOval(
        color = Color(0x77FFD54F),
        topLeft = Offset(winCenter.x - 3f, winCenter.y - 6f),
        size = Size(6f, 12f)
      )
    }

    // 2. South-East Wall Face (Sunlit)
    val seFace = Path().apply {
      moveTo(bottomB.x, bottomB.y)
      lineTo(rightB.x, rightB.y)
      lineTo(rightC.x, rightC.y)
      lineTo(bottomC.x, bottomC.y)
      close()
    }
    drawPath(seFace, color = Color(0xFF45382B))
    // Sunlit mortar courses
    for (i in 1..4) {
      val t = i / 5f
      val start = Offset(bottomB.x, bottomB.y - wallHeight * t)
      val end = Offset(rightB.x, rightB.y - wallHeight * t)
      drawLine(color = Color(0x33FFFFFF), start = start, end = end, strokeWidth = 1.0f)
      drawLine(color = Color(0xFF221A12), start = Offset(start.x, start.y + 1f), end = Offset(end.x, end.y + 1f), strokeWidth = 1.0f)
    }

    // Doorway opening if specified
    if (isDoorway) {
      val doorW = tileW * 0.35f
      val doorH = wallHeight * 0.72f
      val doorPath = Path().apply {
        moveTo(bottomB.x - doorW * 0.5f, bottomB.y)
        lineTo(bottomB.x + doorW * 0.5f, bottomB.y)
        lineTo(bottomB.x + doorW * 0.5f, bottomB.y - doorH)
        lineTo(bottomB.x - doorW * 0.5f, bottomB.y - doorH)
        close()
      }
      drawPath(doorPath, color = Color(0xFF140D08))
      // Heavy timber lintel
      drawLine(
        color = Color(0xFF5D4037),
        start = Offset(bottomB.x - doorW * 0.6f, bottomB.y - doorH),
        end = Offset(bottomB.x + doorW * 0.6f, bottomB.y - doorH),
        strokeWidth = 3.5f
      )
      // Hanging iron lantern with warm amber radiance
      drawCircle(color = Color(0x55FFD54F), radius = 10f, center = Offset(bottomB.x, bottomB.y - doorH + 2f))
      drawCircle(color = Color(0xFFFFEE58), radius = 2.5f, center = Offset(bottomB.x, bottomB.y - doorH + 2f))
    }

    // 3. Top Coping Diamond (Roof capstones)
    val coping = Path().apply {
      moveTo(topC.x, topC.y)
      lineTo(rightC.x, rightC.y)
      lineTo(bottomC.x, bottomC.y)
      lineTo(leftC.x, leftC.y)
      close()
    }
    drawPath(coping, color = Color(0xFF5C4C3C))
    drawPath(coping, color = Color(0xFF75624E), style = Stroke(width = 1.4f))
  }
}

fun draw2d5WildyDitch(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  tileW: Float,
  tileH: Float,
  isHopPoint: Boolean = false
) {
  scope.run {
    val wallHeight = if (isHopPoint) 8f else 16f
    val topB = Offset(center.x, center.y - tileH / 2f)
    val rightB = Offset(center.x + tileW / 2f, center.y)
    val bottomB = Offset(center.x, center.y + tileH / 2f)
    val leftB = Offset(center.x - tileW / 2f, center.y)

    val topC = Offset(topB.x, topB.y - wallHeight)
    val rightC = Offset(rightB.x, rightB.y - wallHeight)
    val bottomC = Offset(bottomB.x, bottomB.y - wallHeight)
    val leftC = Offset(leftB.x, leftB.y - wallHeight)

    // South wall face
    val swFace = Path().apply {
      moveTo(leftB.x, leftB.y)
      lineTo(bottomB.x, bottomB.y)
      lineTo(bottomC.x, bottomC.y)
      lineTo(leftC.x, leftC.y)
      close()
    }
    drawPath(swFace, color = Color(0xFF1E1712))

    val seFace = Path().apply {
      moveTo(bottomB.x, bottomB.y)
      lineTo(rightB.x, rightB.y)
      lineTo(rightC.x, rightC.y)
      lineTo(bottomC.x, bottomC.y)
      close()
    }
    drawPath(seFace, color = Color(0xFF33271E))

    // Top coping
    val topCoping = Path().apply {
      moveTo(topC.x, topC.y)
      lineTo(rightC.x, rightC.y)
      lineTo(bottomC.x, bottomC.y)
      lineTo(leftC.x, leftC.y)
      close()
    }
    drawPath(topCoping, color = Color(0xFF45362A))
    drawPath(topCoping, color = Color(0x66000000), style = Stroke(1.2f))

    if (isHopPoint) {
      // Stepping stone hop marker arrows
      drawLine(
        color = Color(0xFF00E676),
        start = Offset(center.x - 6f, center.y - wallHeight),
        end = Offset(center.x + 6f, center.y - wallHeight),
        strokeWidth = 2.5f
      )
    } else {
      // Red danger skull warning stripe on south side
      drawLine(
        color = Color(0xD9FF1744),
        start = Offset(leftC.x + tileW * 0.1f, leftC.y + 4f),
        end = Offset(bottomC.x, bottomC.y + 4f),
        strokeWidth = 1.6f
      )
    }
  }
}

fun draw2d5Bridge(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  tileW: Float,
  tileH: Float
) {
  scope.run {
    val deckHeight = 16f
    val topB = Offset(center.x, center.y - tileH / 2f)
    val rightB = Offset(center.x + tileW / 2f, center.y)
    val bottomB = Offset(center.x, center.y + tileH / 2f)
    val leftB = Offset(center.x - tileW / 2f, center.y)

    val topC = Offset(topB.x, topB.y - deckHeight)
    val rightC = Offset(rightB.x, rightB.y - deckHeight)
    val bottomC = Offset(bottomB.x, bottomB.y - deckHeight)
    val leftC = Offset(leftB.x, leftB.y - deckHeight)

    // Wooden bridge pilings extending into water
    drawLine(color = Color(0xFF27150C), start = Offset(leftB.x + 4f, leftB.y), end = Offset(leftC.x + 4f, leftC.y), strokeWidth = 4f)
    drawLine(color = Color(0xFF27150C), start = Offset(rightB.x - 4f, rightB.y), end = Offset(rightC.x - 4f, rightC.y), strokeWidth = 4f)

    // Wooden plank deck
    val deck = Path().apply {
      moveTo(topC.x, topC.y)
      lineTo(rightC.x, rightC.y)
      lineTo(bottomC.x, bottomC.y)
      lineTo(leftC.x, leftC.y)
      close()
    }
    drawPath(deck, color = Color(0xFF5D4037))
    // Cross planks
    for (i in 1..4) {
      val t = i / 5f
      val s1 = Offset(leftC.x + (topC.x - leftC.x) * t, leftC.y + (topC.y - leftC.y) * t)
      val s2 = Offset(bottomC.x + (rightC.x - bottomC.x) * t, bottomC.y + (rightC.y - bottomC.y) * t)
      drawLine(color = Color(0xFF3E2723), start = s1, end = s2, strokeWidth = 1.5f)
    }
    // Bridge rope/wood railings
    drawLine(color = Color(0xFF795548), start = Offset(topC.x, topC.y - 8f), end = Offset(rightC.x, rightC.y - 8f), strokeWidth = 2.5f)
    drawLine(color = Color(0xFF795548), start = Offset(leftC.x, leftC.y - 8f), end = Offset(bottomC.x, bottomC.y - 8f), strokeWidth = 2.5f)
  }
}

fun draw2d5GrandExchangePillar(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  scale: Float = 1.0f
) {
  scope.run {
    val h = 46f * scale
    // Base plinth
    drawOval(color = Color(0xFF2B2824), topLeft = Offset(center.x - 12f * scale, center.y - 4f * scale), size = Size(24f * scale, 8f * scale))
    // Fluted marble column shaft
    drawRect(
      brush = Brush.horizontalGradient(
        listOf(Color(0xFF33302B), Color(0xFF787166), Color(0xFF47423B))
      ),
      topLeft = Offset(center.x - 8f * scale, center.y - h),
      size = Size(16f * scale, h)
    )
    // Golden Corinthian capital
    drawOval(color = Color(0xFFFFD700), topLeft = Offset(center.x - 11f * scale, center.y - h - 3f * scale), size = Size(22f * scale, 6f * scale))
    drawCircle(color = Color(0xFFFFEE55), radius = 2.5f * scale, center = Offset(center.x, center.y - h))
  }
}

fun draw2d5BasaltSpire(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  scale: Float = 1.0f
) {
  scope.run {
    val h = 48f * scale
    // Jagged volcanic rock spire
    val spire = Path().apply {
      moveTo(center.x - 12f * scale, center.y + 4f * scale)
      lineTo(center.x - 4f * scale, center.y - h)
      lineTo(center.x + 2f * scale, center.y - h * 1.05f)
      lineTo(center.x + 10f * scale, center.y + 4f * scale)
      close()
    }
    drawPath(spire, color = Color(0xFF190C08))
    drawPath(spire, color = Color(0xFF0F0704), style = Stroke(1.5f))
    // Glowing molten lava crack running up the spire
    val crack = Path().apply {
      moveTo(center.x - 2f * scale, center.y)
      lineTo(center.x + 1f * scale, center.y - h * 0.35f)
      lineTo(center.x - 2f * scale, center.y - h * 0.7f)
      lineTo(center.x, center.y - h * 0.95f)
    }
    drawPath(crack, color = Color(0xFFFF3D00), style = Stroke(2.2f * scale))
    drawPath(crack, color = Color(0xFFFFEA00), style = Stroke(1.0f * scale))
  }
}

/**
 * Interactive 2.5D Isometric OSRS Tile-Grid World Canvas.
 * Features:
 * - Real 8-directional BFS tile pathfinding with diagonal corner-clipping rules.
 * - Smooth step-by-step character walking & running animations with True Tile synchronization.
 * - RuneLite Path Markers (dots connecting the remaining steps) and Destination Box.
 * - 0.6s Game Tick Metronome (authentic OSRS tick tracking).
 * - Animated Hitsplats (red damage splat, blue shield miss, yellow spec).
 * - "Choose Option" context menu on long-press/tap.
 * - Ground loot items with RuneLite vertical loot beams.
 * - Translucent Ice Barrage freeze cubes.
 */
@Composable
fun OsrsTileWorldCanvas(
  modifier: Modifier = Modifier,
  theme: WorldTheme = WorldTheme.EDGEVILLE_WILDERNESS,
  weaponType: String = "scythe",
  activePrayer: OverheadPrayer = OverheadPrayer.NONE,
  isSkulled: Boolean = false,
  playerHpPercent: Float = 1.0f,
  playerCombatLevel: Int = 126,
  equippedItems: List<EquippedItemEntity> = emptyList(),
  headItemId: String? = null,
  bodyItemId: String? = null,
  legsItemId: String? = null,
  bootsItemId: String? = null,
  glovesItemId: String? = null,
  capeItemId: String? = null,
  weaponItemId: String? = null,
  shieldItemId: String? = null,
  entities: List<WorldEntity> = emptyList(),
  worldGroundItems: List<com.example.data.model.WorldGroundItem> = emptyList(),
  showTrueTile: Boolean = true,
  isCombatMode: Boolean = false,
  showOverheadCombatLevel: Boolean = true,
  onTileClicked: (tileX: Int, tileY: Int) -> Unit = { _, _ -> },
  onEntityClicked: (WorldEntity) -> Unit = {},
  onRunToggle: (Boolean) -> Unit = {},
  onPlayerTileChanged: (tileX: Int, tileY: Int) -> Unit = { _, _ -> },
  onOpenContextMenu: ((tileX: Int, tileY: Int, entity: WorldEntity?) -> Unit)? = null
) {
  val scope = rememberCoroutineScope()

  // Authentic Old School RuneScape Map Grid Dimensions (19x19 tiles: 0..18)
  val gridRows = 19
  val gridCols = 19

  // Theme-specific initial spawn coordinates
  val spawnTile = remember(theme) {
    when (theme) {
      WorldTheme.EDGEVILLE_WILDERNESS -> GridTile(9, 13) // Outside Edgeville Bank on the cobblestone road
      WorldTheme.GRAND_EXCHANGE -> GridTile(9, 12)       // In front of the Central Grand Exchange trading counter
      WorldTheme.DOOM_LAIR -> GridTile(9, 14)            // Entrance south of the molten lava crossing
    }
  }

  // Player Logical (True Server Tile) vs Visual Interpolated Position
  var playerLogicalTile by remember(theme) { mutableStateOf(spawnTile) }
  var playerVisualX by remember(theme) { mutableFloatStateOf(spawnTile.x.toFloat()) }
  var playerVisualY by remember(theme) { mutableFloatStateOf(spawnTile.y.toFloat()) }
  var facingAngleRad by remember(theme) { mutableFloatStateOf(-1.57f) } // Default facing North towards Wilderness

  // Notify parent of player tile coordinates for dynamic Wilderness Level & Minimap tracking
  LaunchedEffect(playerLogicalTile) {
    onPlayerTileChanged(playerLogicalTile.x, playerLogicalTile.y)
  }

  // Target Destination Tile
  var destinationTile by remember { mutableStateOf<GridTile?>(null) }
  val plannedPath = remember { mutableStateListOf<GridTile>() }
  var pendingInteraction by remember { mutableStateOf<WorldEntity?>(null) }

  // Movement & Animation States
  var isRunning by remember { mutableStateOf(true) }
  var runEnergy by remember { mutableIntStateOf(100) }
  var isAttacking by remember { mutableStateOf(false) }
  var attackProgress by remember { mutableFloatStateOf(0f) }
  var walkCycle by remember { mutableFloatStateOf(0f) }
  var isMoving by remember { mutableStateOf(false) }

  // Visual Markers & Hitsplats
  val clickMarkers = remember { mutableStateListOf<ClickMarkerState>() }
  val floatingXps = remember { mutableStateListOf<FloatingXpDrop>() }
  val hitsplats = remember { mutableStateListOf<WorldHitsplat>() }
  val textMeasurer = rememberTextMeasurer()
  var showOverheadCombatText by remember { mutableStateOf(true) }
  var isOverheadCombatLevelEnabled by remember { mutableStateOf(showOverheadCombatLevel) }

  // Camera Pan, Zoom, Tilt & 360-Degree Orbital Controls (OSRS Mobile Style)
  var cameraPanX by remember { mutableFloatStateOf(0f) }
  var cameraPanY by remember { mutableFloatStateOf(0f) }
  var cameraZoomScale by remember { mutableFloatStateOf(1.0f) } // 0.55f to 2.2f
  var cameraPerspective by remember { mutableStateOf(OsrsCameraPerspective.CLASSIC_25D) }
  var cameraTiltRatio by remember { mutableFloatStateOf(OsrsCameraPerspective.CLASSIC_25D.tiltRatio) }
  var cameraYaw by remember { mutableFloatStateOf(0f) } // Orbital azimuth angle in radians (0 = Facing North)
  var canvasWidthPx by remember { mutableFloatStateOf(1080f) }
  var canvasHeightPx by remember { mutableFloatStateOf(1920f) }

  fun getTileDimensions(): Triple<Float, Float, Offset> {
    val baseTileW = (canvasWidthPx / 8.0f).coerceIn(52f, 96f)
    val tileW = baseTileW * cameraZoomScale
    val tileH = tileW * cameraTiltRatio
    val origin = Offset(canvasWidthPx / 2f + cameraPanX, canvasHeightPx / 2f + cameraPanY)
    return Triple(tileW, tileH, origin)
  }

  fun gridToScreen(gx: Float, gy: Float, elevation: Float = 0f): Offset {
    val (tileW, tileH, origin) = getTileDimensions()
    val dx = gx - playerVisualX
    val dy = gy - playerVisualY
    val cosYaw = kotlin.math.cos(cameraYaw)
    val sinYaw = kotlin.math.sin(cameraYaw)
    val rotX = dx * cosYaw - dy * sinYaw
    val rotY = dx * sinYaw + dy * cosYaw
    val sx = origin.x + (rotX - rotY) * (tileW / 2f)
    val sy = origin.y + (rotX + rotY) * (tileH / 2f) - elevation * cameraZoomScale
    return Offset(sx, sy)
  }

  fun screenToGrid(screenPos: Offset): GridTile {
    val (tileW, tileH, origin) = getTileDimensions()
    val dx = screenPos.x - origin.x
    val dy = screenPos.y - origin.y
    val halfW = tileW / 2f
    val halfH = tileH / 2f

    val rotX = ((dx / halfW) + (dy / halfH)) / 2f
    val rotY = ((dy / halfH) - (dx / halfW)) / 2f

    val cosYaw = kotlin.math.cos(-cameraYaw)
    val sinYaw = kotlin.math.sin(-cameraYaw)
    val relTileX = rotX * cosYaw - rotY * sinYaw
    val relTileY = rotX * sinYaw + rotY * cosYaw

    val clickedX = (playerVisualX + relTileX).roundToInt().coerceIn(0, gridCols - 1)
    val clickedY = (playerVisualY + relTileY).roundToInt().coerceIn(0, gridRows - 1)
    return GridTile(clickedX, clickedY)
  }

  // Ground loot items
  val groundItems = remember(theme) {
    mutableStateListOf<GroundLootItem>().apply {
      when (theme) {
        WorldTheme.EDGEVILLE_WILDERNESS -> {
          add(GroundLootItem("coins", "Coins (150K)", tileX = 3, tileY = 5, isValuable = false))
          add(GroundLootItem("bones", "Dragon Bones", tileX = 6, tileY = 4, isValuable = false))
        }
        WorldTheme.GRAND_EXCHANGE -> {
          add(GroundLootItem("coins", "Coins (250K)", tileX = 5, tileY = 5, isValuable = false))
          add(GroundLootItem("scythe_drop", "Torva Helm", tileX = 6, tileY = 3, isValuable = true))
        }
        WorldTheme.DOOM_LAIR -> {
          add(GroundLootItem("doom_loot", "Infernal Shard", tileX = 7, tileY = 6, isValuable = true))
        }
      }
    }
  }

  // 0.6s Game Tick Metronome (600ms OSRS Engine Pulse)
  var gameTickCount by remember { mutableIntStateOf(1) }
  val tickPulseAnim = remember { Animatable(0f) }

  LaunchedEffect(Unit) {
    while (true) {
      tickPulseAnim.snapTo(1f)
      gameTickCount++
      // Recharge 1% run energy every 3 ticks when resting/walking
      if (!isMoving && runEnergy < 100 && gameTickCount % 3 == 0) {
        runEnergy = (runEnergy + 1).coerceAtMost(100)
      }
      tickPulseAnim.animateTo(0f, animationSpec = tween(580, easing = LinearEasing))
      delay(20)
    }
  }

  // Idle Animation Ticker (Cape sway and idle breathing)
  val idleAnim = remember { Animatable(0f) }
  LaunchedEffect(Unit) {
    idleAnim.animateTo(
      targetValue = 1f,
      animationSpec = infiniteRepeatable(
        animation = tween(1200, easing = LinearEasing),
        repeatMode = RepeatMode.Restart
      )
    )
  }

  // Fluid Animation Ticker (River Lum water ripples and molten lava bubbling)
  val fluidAnim = remember { Animatable(0f) }
  LaunchedEffect(Unit) {
    fluidAnim.animateTo(
      targetValue = 1f,
      animationSpec = infiniteRepeatable(
        animation = tween(2200, easing = LinearEasing),
        repeatMode = RepeatMode.Restart
      )
    )
  }

  // Calculate solid/blocked tiles for this theme on the 19x19 grid
  val blockedTiles = remember(theme, entities) {
    val set = mutableSetOf<GridTile>()

    // Solid entities (bosses, trees, rocks, bank booths, altars, fountains)
    entities.forEach { entity ->
      if (entity.type in listOf("boss", "yew_tree", "dead_tree", "spirit_tree", "tree", "runite_rock", "coal_rock", "rock", "altar", "prayer_altar", "bank_chest", "bank_booth", "bank", "furnace", "anvil", "water_fountain", "teleport_obelisk")) {
        for (bx in 0 until entity.size) {
          for (by in 0 until entity.size) {
            set.add(GridTile(entity.tileX + bx, entity.tileY + by))
          }
        }
      }
    }

    // Zone environmental obstacles
    when (theme) {
      WorldTheme.EDGEVILLE_WILDERNESS -> {
        // Bank perimeter walls (West, East, North, South) with doorway at (9, 13)
        for (y in 14..18) {
          set.add(GridTile(6, y))  // West wall
          set.add(GridTile(12, y)) // East wall
        }
        for (x in 6..12) {
          if (x != 9) set.add(GridTile(x, 13)) // North wall with open doorway at x=9
          set.add(GridTile(x, 18)) // South wall
        }
        // River Lum stream on the east side (x in 17..18, y in 8..18) except bridge at y=12
        for (y in 8..18) {
          if (y != 12) {
            set.add(GridTile(17, y))
            set.add(GridTile(18, y))
          }
        }
        // Edgeville perimeter fenceposts
        set.add(GridTile(13, 13))
        set.add(GridTile(13, 15))
      }
      WorldTheme.GRAND_EXCHANGE -> {
        // Exchange counter desks
        set.add(GridTile(9, 8))
        set.add(GridTile(8, 9))
        set.add(GridTile(10, 9))
        set.add(GridTile(9, 10))
        // Grand Fountain basin footprint
        set.add(GridTile(14, 4))
        set.add(GridTile(14, 5))
      }
      WorldTheme.DOOM_LAIR -> {
        // Doom boss 3x3 footprint at (8..10, 3..5)
        for (bx in 8..10) {
          for (by in 3..5) {
            set.add(GridTile(bx, by))
          }
        }
        // Molten Lava River cutting across at y in 8..9 (except stepping bridge at x=9)
        for (x in 1..17) {
          if (x != 9) {
            set.add(GridTile(x, 8))
            set.add(GridTile(x, 9))
          }
        }
        // Corner obsidian pillars
        set.add(GridTile(3, 3))
        set.add(GridTile(15, 3))
        set.add(GridTile(3, 15))
        set.add(GridTile(15, 15))
      }
    }
    set
  }

  // Attack Animation Trigger
  fun triggerAttackAnimation(targetEntity: WorldEntity?) {
    scope.launch {
      isAttacking = true
      val anim = Animatable(0f)
      anim.animateTo(1f, animationSpec = tween(400, easing = LinearEasing))
      attackProgress = anim.value

      // Spawn authentic hitsplat on the target
      if (targetEntity != null) {
        val hitDamage = if (Random.nextFloat() < 0.15f) 0 else Random.nextInt(18, 56)
        val isMiss = hitDamage == 0
        val isSpec = hitDamage > 45

        hitsplats.add(
          WorldHitsplat(
            damage = hitDamage,
            isMiss = isMiss,
            isSpec = isSpec,
            tileX = targetEntity.tileX + (targetEntity.size - 1) / 2f,
            tileY = targetEntity.tileY + (targetEntity.size - 1) / 2f
          )
        )
      }

      delay(120)
      isAttacking = false
      attackProgress = 0f
    }
  }

  // Tile-Based Animated Movement Loop
  // Executes steps along plannedPath with OSRS walk/run speed & True Tile sync
  LaunchedEffect(destinationTile, plannedPath.size, isRunning) {
    if (plannedPath.isNotEmpty()) {
      isMoving = true

      while (plannedPath.isNotEmpty()) {
        val nextTile = plannedPath.removeAt(0)

        // Calculate step vector and facing direction
        val startX = playerVisualX
        val startY = playerVisualY
        val targetX = nextTile.x.toFloat()
        val targetY = nextTile.y.toFloat()

        val dx = targetX - startX
        val dy = targetY - startY
        if (dx != 0f || dy != 0f) {
          facingAngleRad = atan2(dy, dx)
        }

        // Advance True Tile immediately (RuneLite true tile behavior)
        playerLogicalTile = nextTile

        // Step duration: Run is ~130ms, Walk is ~220ms per tile
        val stepDurationMs = if (isRunning) 130L else 220L
        val frames = (stepDurationMs / 16L).coerceAtLeast(1)

        for (frame in 1..frames) {
          val t = frame.toFloat() / frames.toFloat()
          playerVisualX = startX + dx * t
          playerVisualY = startY + dy * t
          walkCycle = (walkCycle + if (isRunning) 0.18f else 0.12f) % 1.0f
          delay(16)
        }

        playerVisualX = targetX
        playerVisualY = targetY

        // Drain run energy during running
        if (isRunning && runEnergy > 0) {
          if (Random.nextFloat() < 0.35f) {
            runEnergy = (runEnergy - 1).coerceAtLeast(0)
            if (runEnergy == 0) {
              isRunning = false
              onRunToggle(false)
            }
          }
        }

        // If running, we can double-step: take another tile if available
        if (isRunning && plannedPath.isNotEmpty()) {
          val runSecondTile = plannedPath.removeAt(0)
          val rStartX = playerVisualX
          val rStartY = playerVisualY
          val rTargetX = runSecondTile.x.toFloat()
          val rTargetY = runSecondTile.y.toFloat()

          val rdx = rTargetX - rStartX
          val rdy = rTargetY - rStartY
          if (rdx != 0f || rdy != 0f) {
            facingAngleRad = atan2(rdy, rdx)
          }

          playerLogicalTile = runSecondTile

          for (frame in 1..frames) {
            val t = frame.toFloat() / frames.toFloat()
            playerVisualX = rStartX + rdx * t
            playerVisualY = rStartY + rdy * t
            walkCycle = (walkCycle + 0.20f) % 1.0f
            delay(16)
          }
          playerVisualX = rTargetX
          playerVisualY = rTargetY
        }
      }

      isMoving = false
      walkCycle = idleAnim.value

      // Path complete: execute pending interaction if any
      pendingInteraction?.let { entity ->
        triggerAttackAnimation(entity)
        onEntityClicked(entity)

        // Floating XP drop
        floatingXps.add(
          FloatingXpDrop(
            text = when (entity.type) {
              "yew_tree", "tree" -> "+175 Woodcutting XP"
              "runite_rock", "rock" -> "+125 Mining XP"
              "altar" -> "+250 Prayer Recharged"
              "bank_chest", "bank" -> "Bank Accessed"
              "loot_coins" -> "+150,000 Coins Picked Up"
              else -> "+240 Combat XP"
            },
            color = when (entity.type) {
              "yew_tree", "tree" -> OsrsGreen
              "runite_rock", "rock" -> OsrsCyan
              "altar" -> OsrsPrayerCyan
              else -> OsrsGold
            },
            tileX = entity.tileX,
            tileY = entity.tileY
          )
        )
        pendingInteraction = null
      }
    }
  }

  // Handle tile tap with OSRS pathfinding
  fun handleTileTap(clickedTile: GridTile, isLongPress: Boolean, tapOffset: Offset) {
    // Check if clicked an entity
    val clickedEntity = entities.find { entity ->
      clickedTile.x in entity.tileX until (entity.tileX + entity.size) &&
          clickedTile.y in entity.tileY until (entity.tileY + entity.size)
    }

    if (isLongPress) {
      onOpenContextMenu?.invoke(clickedTile.x, clickedTile.y, clickedEntity)
      return
    }

    val isRed = clickedEntity != null
    clickMarkers.add(ClickMarkerState(screenPos = tapOffset, isRed = isRed))

    val currentStart = GridTile(playerVisualX.roundToInt(), playerVisualY.roundToInt())

    // Authentic Wilderness Ditch Hop (Row 10):
    // Tapping the ditch or crossing it hops the stone barrier
    if (theme == WorldTheme.EDGEVILLE_WILDERNESS && clickedTile.y == 10) {
      val hopTargetY = if (playerLogicalTile.y >= 10) 9 else 11
      val hopTarget = GridTile(clickedTile.x.coerceIn(1, gridCols - 2), hopTargetY)
      val path = OsrsPathfinder.findPath(
        start = currentStart,
        target = hopTarget,
        blockedTiles = blockedTiles,
        gridCols = gridCols,
        gridRows = gridRows
      )
      plannedPath.clear()
      plannedPath.addAll(path)
      destinationTile = hopTarget
      pendingInteraction = null
      onTileClicked(hopTarget.x, hopTarget.y)
      return
    }

    if (clickedEntity != null) {
      // Find path to adjacent interaction tile
      val path = OsrsPathfinder.findPath(
        start = currentStart,
        target = clickedTile,
        blockedTiles = blockedTiles,
        gridCols = gridCols,
        gridRows = gridRows
      )

      plannedPath.clear()
      plannedPath.addAll(path)
      destinationTile = path.lastOrNull() ?: currentStart
      pendingInteraction = clickedEntity

      // If already adjacent, trigger immediately
      if (path.isEmpty() && OsrsPathfinder.chebyshevDistance(currentStart, clickedTile) <= 1) {
        triggerAttackAnimation(clickedEntity)
        onEntityClicked(clickedEntity)
      }
    } else {
      // Walk to open ground tile
      val path = OsrsPathfinder.findPath(
        start = currentStart,
        target = clickedTile,
        blockedTiles = blockedTiles,
        gridCols = gridCols,
        gridRows = gridRows
      )

      plannedPath.clear()
      plannedPath.addAll(path)
      destinationTile = if (path.isNotEmpty()) path.last() else clickedTile
      pendingInteraction = null
      onTileClicked(clickedTile.x, clickedTile.y)
    }
  }

  Box(
    modifier = modifier.fillMaxSize()
  ) {
    // 2.5D Isometric World Canvas
    Canvas(
      modifier = Modifier
        .fillMaxSize()
        .onSizeChanged { size ->
          canvasWidthPx = size.width.toFloat()
          canvasHeightPx = size.height.toFloat()
        }
        .pointerInput(theme, playerVisualX, playerVisualY, cameraPanX, cameraPanY, cameraZoomScale, cameraYaw, cameraTiltRatio) {
          detectTapGestures(
            onLongPress = { tapOffset ->
              val clickedTile = screenToGrid(tapOffset)
              handleTileTap(clickedTile, isLongPress = true, tapOffset = tapOffset)
            },
            onTap = { tapOffset ->
              val clickedTile = screenToGrid(tapOffset)
              handleTileTap(clickedTile, isLongPress = false, tapOffset = tapOffset)
            }
          )
        }
        .pointerInput(Unit) {
          detectTransformGestures { _, pan, zoom, _ ->
            if (zoom != 1.0f) {
              cameraZoomScale = (cameraZoomScale * zoom).coerceIn(0.55f, 2.2f)
            }
            if (pan != Offset.Zero) {
              // OSRS Mobile camera drag: horizontal swipe orbits camera yaw around player
              cameraYaw += pan.x * 0.006f
              // Vertical swipe adjusts camera tilt ratio (pitch)
              cameraTiltRatio = (cameraTiltRatio - pan.y * 0.0008f).coerceIn(0.36f, 0.68f)
            }
          }
        }
    ) {
      val canvasW = size.width
      val canvasH = size.height

      // Atmospheric environmental skybox / void background
      val bgGradient = when (theme) {
        WorldTheme.EDGEVILLE_WILDERNESS -> Brush.verticalGradient(
          listOf(Color(0xFF070E05), Color(0xFF111A0E), Color(0xFF090E07))
        )
        WorldTheme.GRAND_EXCHANGE -> Brush.verticalGradient(
          listOf(Color(0xFF101417), Color(0xFF1A2126), Color(0xFF0F1215))
        )
        WorldTheme.DOOM_LAIR -> Brush.verticalGradient(
          listOf(Color(0xFF180703), Color(0xFF2B0C05), Color(0xFF100401))
        )
      }
      drawRect(brush = bgGradient)

      val baseTileW = (canvasW / 8.0f).coerceIn(52f, 96f)
      val tileW = baseTileW * cameraZoomScale
      val tileH = tileW * cameraTiltRatio
      val originX = canvasW / 2f + cameraPanX
      val originY = canvasH / 2f + cameraPanY

      val cosYaw = kotlin.math.cos(cameraYaw)
      val sinYaw = kotlin.math.sin(cameraYaw)

      // Function to convert Grid (x, y) to 2.5D Screen Offset centered around player with camera orbit rotation
      fun gridToScreen(gx: Float, gy: Float, elevation: Float = 0f): Offset {
        val dx = gx - playerVisualX
        val dy = gy - playerVisualY
        val rotX = dx * cosYaw - dy * sinYaw
        val rotY = dx * sinYaw + dy * cosYaw
        val sx = originX + (rotX - rotY) * (tileW / 2f)
        val sy = originY + (rotX + rotY) * (tileH / 2f) - elevation * cameraZoomScale
        return Offset(sx, sy)
      }

      // Camera true depth projection for accurate depth sorting from any camera yaw
      fun getCameraDepth(gx: Float, gy: Float, elevation: Float = 0f): Float {
        val dx = gx - playerVisualX
        val dy = gy - playerVisualY
        val rotX = dx * cosYaw - dy * sinYaw
        val rotY = dx * sinYaw + dy * cosYaw
        return (rotX + rotY) + (elevation * 0.005f)
      }

      // 1. Draw Checkered & Multi-Shade Isometric Terrain Tiles with Ambient Occlusion
      val grassShadePalette = listOf(
        Color(0xFF1E3A0E), // Deep shadow woodland loam
        Color(0xFF335B19), // Rich forest moss green
        Color(0xFF4D7E24), // Classic OSRS field green
        Color(0xFF68A331), // Sunlit meadow green
        Color(0xFF82BD3E), // Highlighted bright blade green
        Color(0xFF567220)  // Golden olive dry grass
      )

      val wildyShadePalette = listOf(
        Color(0xFF18120C),
        Color(0xFF241B13),
        Color(0xFF30251B),
        Color(0xFF3E3023),
        Color(0xFF4C3B2C)
      )

      val geStoneShadePalette = listOf(
        Color(0xFF2B2824),
        Color(0xFF38342E),
        Color(0xFF47423B),
        Color(0xFF565047),
        Color(0xFF666055)
      )

      val doomShadePalette = listOf(
        Color(0xFF0F0806),
        Color(0xFF1A0E0A),
        Color(0xFF271610),
        Color(0xFF361F17),
        Color(0xFF472A1F)
      )

      for (y in 0 until gridRows) {
        for (x in 0 until gridCols) {
          // Distance culling: Skip tiles far outside the camera viewport for maximum 60FPS performance
          if (kotlin.math.abs(x - playerVisualX) > 13f || kotlin.math.abs(y - playerVisualY) > 13f) continue

          val elev = getTileElevation(theme, x, y)
          val tileCenter = gridToScreen(x.toFloat(), y.toFloat(), elev)
          // Deterministic noise hashes for consistent procedural variation
          val h1 = Math.abs((x * 73856093 xor y * 19349663 xor 0x5bd1e995))
          val h2 = Math.abs((x * 83492791 xor y * 49287611 xor 0x3a4b5c6d))
          val h3 = Math.abs((x * 297121507 xor y * 65537 xor 0x1f2e3d4c))

          val topPt = Offset(tileCenter.x, tileCenter.y - tileH / 2f)
          val rightPt = Offset(tileCenter.x + tileW / 2f, tileCenter.y)
          val bottomPt = Offset(tileCenter.x, tileCenter.y + tileH / 2f)
          val leftPt = Offset(tileCenter.x - tileW / 2f, tileCenter.y)

          // Checkerboard tile step for iconic OSRS tile definition
          val isCheckerEven = (x + y) % 2 == 0

          // Topography classification for the 19x19 map
          val isDitchTile = theme == WorldTheme.EDGEVILLE_WILDERNESS && y == 10
          val isWildyTile = theme == WorldTheme.EDGEVILLE_WILDERNESS && y < 10
          val isWaterTile = theme == WorldTheme.EDGEVILLE_WILDERNESS && x in 17..18 && y in 8..18 && y != 12
          val isBridgeTile = theme == WorldTheme.EDGEVILLE_WILDERNESS && x in 16..18 && y == 12
          val isBankFloor = theme == WorldTheme.EDGEVILLE_WILDERNESS && x in 6..12 && y in 14..18
          val isCobbleRoad = theme == WorldTheme.EDGEVILLE_WILDERNESS && ((x == 9 && y in 10..13) || (y == 12 && x in 2..16))
          val isFurnaceFloor = theme == WorldTheme.EDGEVILLE_WILDERNESS && x in 2..4 && y in 14..16
          val isGrassTile = theme == WorldTheme.EDGEVILLE_WILDERNESS && !isDitchTile && !isWildyTile && !isWaterTile && !isBridgeTile && !isBankFloor && !isCobbleRoad && !isFurnaceFloor

          // 2.5D Extruded Slab Sides (Depth Prism)
          val baseSlabThickness = 7f * cameraZoomScale
          val southElev = if (y < gridRows - 1) getTileElevation(theme, x, y + 1) else 0f
          val eastElev = if (x < gridCols - 1) getTileElevation(theme, x + 1, y) else 0f

          val southDrop = baseSlabThickness + (elev - southElev).coerceAtLeast(0f) * cameraZoomScale
          val eastDrop = baseSlabThickness + (elev - eastElev).coerceAtLeast(0f) * cameraZoomScale

          // South-West Slab Face (Shadow Flank)
          val swSlab = Path().apply {
            moveTo(leftPt.x, leftPt.y)
            lineTo(bottomPt.x, bottomPt.y)
            lineTo(bottomPt.x, bottomPt.y + southDrop)
            lineTo(leftPt.x, leftPt.y + southDrop)
            close()
          }
          val swColor = when {
            isWaterTile -> Color(0xFF0C1B24)
            isBankFloor -> Color(0xFF1C150F)
            isDitchTile -> Color(0xFF1E1813)
            theme == WorldTheme.DOOM_LAIR -> Color(0xFF160905)
            else -> Color(0xFF221A12)
          }
          drawPath(swSlab, color = swColor)

          // South-East Slab Face (Directional Sunlight Flank)
          val seSlab = Path().apply {
            moveTo(bottomPt.x, bottomPt.y)
            lineTo(rightPt.x, rightPt.y)
            lineTo(rightPt.x, rightPt.y + eastDrop)
            lineTo(bottomPt.x, bottomPt.y + eastDrop)
            close()
          }
          val seColor = when {
            isWaterTile -> Color(0xFF132B36)
            isBankFloor -> Color(0xFF2C2218)
            isDitchTile -> Color(0xFF2E241D)
            theme == WorldTheme.DOOM_LAIR -> Color(0xFF26120B)
            else -> Color(0xFF33271B)
          }
          drawPath(seSlab, color = seColor)

          // Bottom slab base contact shadow seam
          drawLine(
            color = Color(0x55000000),
            start = Offset(leftPt.x, leftPt.y + southDrop),
            end = Offset(bottomPt.x, bottomPt.y + southDrop),
            strokeWidth = 1.6f
          )
          drawLine(
            color = Color(0x55000000),
            start = Offset(bottomPt.x, bottomPt.y + southDrop),
            end = Offset(rightPt.x, rightPt.y + eastDrop),
            strokeWidth = 1.6f
          )

          // Isometric Diamond Path
          val diamond = Path().apply {
            moveTo(topPt.x, topPt.y)
            lineTo(rightPt.x, rightPt.y)
            lineTo(bottomPt.x, bottomPt.y)
            lineTo(leftPt.x, leftPt.y)
            close()
          }

          if (isGrassTile) {
            // Pick distinct grass shades for this specific tile
            val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % grassShadePalette.size
            val topIdx = (h2 + 2) % grassShadePalette.size
            val botIdx = (h3 + 4) % grassShadePalette.size

            val cTop = grassShadePalette[topIdx]
            val cMid = grassShadePalette[baseIdx]
            val cBot = grassShadePalette[botIdx]

            // 1. Primary multi-shade directional gradient (sunlit north, shadowed south)
            drawPath(
              path = diamond,
              brush = Brush.linearGradient(
                colors = listOf(cTop, cMid, cBot),
                start = topPt,
                end = bottomPt
              )
            )

            // 2. Dual-triangle quad split (classic OSRS low-poly mesh polygon shading)
            val westTriangle = Path().apply {
              moveTo(topPt.x, topPt.y)
              lineTo(leftPt.x, leftPt.y)
              lineTo(bottomPt.x, bottomPt.y)
              close()
            }
            val eastTriangle = Path().apply {
              moveTo(topPt.x, topPt.y)
              lineTo(rightPt.x, rightPt.y)
              lineTo(bottomPt.x, bottomPt.y)
              close()
            }
            drawPath(path = westTriangle, color = Color(0x1AFFFFFF))
            drawPath(path = eastTriangle, color = Color(0x24000000))

            // 3. Random organic multi-shade grass patches and blade tufts
            val patchCount = 2 + (h1 % 3)
            for (p in 0 until patchCount) {
              val pHash = Math.abs((h1 * (p + 3) xor h2 * (p + 7)))
              val relX = ((pHash % 100) / 100f - 0.5f) * 0.62f
              val relY = (((pHash / 100) % 100) / 100f - 0.5f) * 0.62f
              val patchCenter = Offset(
                tileCenter.x + relX * (tileW / 2f),
                tileCenter.y + relY * (tileH / 2f)
              )
              val patchRadius = 2.4f + (pHash % 4) * 0.8f
              val patchShade = grassShadePalette[(baseIdx + p + 2) % grassShadePalette.size]

              drawCircle(
                color = patchShade.copy(alpha = 0.55f),
                radius = patchRadius,
                center = patchCenter
              )

              if (p % 2 == 0) {
                drawLine(
                  color = Color(0x999CCC65),
                  start = patchCenter,
                  end = Offset(patchCenter.x - 2f, patchCenter.y - 4.5f),
                  strokeWidth = 1.3f
                )
                drawLine(
                  color = Color(0x9933691E),
                  start = patchCenter,
                  end = Offset(patchCenter.x + 2f, patchCenter.y - 4.0f),
                  strokeWidth = 1.3f
                )
              }
            }

          } else if (isWildyTile) {
            // Authentic Deep Wilderness Terrain (darker craggy soil deeper north)
            val wildyDepthFactor = ((10 - y).toFloat() / 10f).coerceIn(0.1f, 1f)
            val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % wildyShadePalette.size
            val topIdx = (h2 + 1) % wildyShadePalette.size
            val botIdx = (h3 + 2) % wildyShadePalette.size

            val cTop = wildyShadePalette[topIdx]
            val cMid = wildyShadePalette[baseIdx]
            val cBot = wildyShadePalette[botIdx]

            drawPath(
              path = diamond,
              brush = Brush.linearGradient(
                colors = listOf(cTop, cMid, cBot),
                start = topPt,
                end = bottomPt
              )
            )

            // Deep wilderness scorched ash darkening
            if (y <= 5) {
              drawPath(path = diamond, color = Color(0x44000000))
            }

            // Craggy ground cracks & ash stippling
            if (h1 % 3 == 0) {
              val crackEnd = Offset(
                tileCenter.x + ((h1 % 11) - 5) * (tileW / 24f),
                tileCenter.y + ((h2 % 9) - 4) * (tileH / 20f)
              )
              drawLine(color = Color(0x550A0705), start = tileCenter, end = crackEnd, strokeWidth = 1.4f)
            }

          } else if (isDitchTile) {
            // Authentic Wilderness Ditch: Stone block trench with recessed shadow
            drawPath(path = diamond, color = Color(0xFF2E261F))
            // Recessed trench shadow
            val trenchPath = Path().apply {
              moveTo(leftPt.x + tileW * 0.15f, tileCenter.y)
              lineTo(tileCenter.x, topPt.y + tileH * 0.25f)
              lineTo(rightPt.x - tileW * 0.15f, tileCenter.y)
              lineTo(tileCenter.x, bottomPt.y - tileH * 0.25f)
              close()
            }
            drawPath(path = trenchPath, color = Color(0xFF120C08))
            // Red warning skull marker line along the north ditch curb
            drawLine(
              color = Color(0xCCFF1744),
              start = Offset(leftPt.x + tileW * 0.1f, tileCenter.y - 2f),
              end = Offset(rightPt.x - tileW * 0.1f, tileCenter.y - 2f),
              strokeWidth = 1.8f
            )
            // Wooden warning post with skull every 3 tiles
            if (x % 3 == 0) {
              drawCircle(color = Color(0xFFEEEEEE), radius = 2.5f, center = Offset(tileCenter.x, tileCenter.y - 8f))
              drawLine(color = Color(0xFF4E342E), start = Offset(tileCenter.x, tileCenter.y - 8f), end = tileCenter, strokeWidth = 1.5f)
            }

          } else if (isWaterTile) {
            // River Lum: Flowing animated water with sine wave ripples
            val wavePhase = (fluidAnim.value * 6.283f + x * 0.9f + y * 0.6f).toFloat()
            val waveOffset = kotlin.math.sin(wavePhase) * (tileH * 0.12f)
            drawPath(
              path = diamond,
              brush = Brush.verticalGradient(
                listOf(Color(0xFF0D47A1), Color(0xFF1565C0), Color(0xFF1976D2)),
                startY = topPt.y,
                endY = bottomPt.y
              )
            )
            // Shimmering specular wave line
            drawLine(
              color = Color(0x8880D8FF),
              start = Offset(leftPt.x + tileW * 0.2f, tileCenter.y + waveOffset),
              end = Offset(rightPt.x - tileW * 0.2f, tileCenter.y + waveOffset),
              strokeWidth = 1.6f
            )

          } else if (isBridgeTile) {
            // Wooden bridge crossing River Lum
            drawPath(path = diamond, color = Color(0xFF4E342E))
            drawLine(color = Color(0xFF2E1C14), start = topPt, end = bottomPt, strokeWidth = 2f)
            drawLine(color = Color(0xFF2E1C14), start = leftPt, end = rightPt, strokeWidth = 1.5f)

          } else if (isBankFloor) {
            // Edgeville Bank: Polished oak wood parquet floorboards
            val woodBase = if (isCheckerEven) Color(0xFF5D4037) else Color(0xFF4E342E)
            drawPath(path = diamond, color = woodBase)
            // Wood plank grain lines
            drawLine(
              color = Color(0xFF3E2723),
              start = Offset(leftPt.x + tileW * 0.25f, topPt.y + tileH * 0.25f),
              end = Offset(leftPt.x + tileW * 0.75f, bottomPt.y - tileH * 0.25f),
              strokeWidth = 1f
            )

          } else if (isCobbleRoad) {
            // Cobblestone Road: Textured stone pavers with mortar seams
            val roadBase = if (isCheckerEven) Color(0xFF5C5449) else Color(0xFF4E473D)
            drawPath(path = diamond, color = roadBase)
            // Cobblestone highlights
            drawCircle(color = Color(0x33FFFFFF), radius = 2.2f, center = Offset(tileCenter.x - 3f, tileCenter.y - 2f))
            drawCircle(color = Color(0x33000000), radius = 2.0f, center = Offset(tileCenter.x + 3f, tileCenter.y + 2f))

          } else if (isFurnaceFloor) {
            // Furnace & Smithy floor flagstones
            drawPath(path = diamond, color = Color(0xFF38322B))

          } else if (theme == WorldTheme.GRAND_EXCHANGE) {
            val distFromCenter = kotlin.math.sqrt(((x - 9) * (x - 9) + (y - 9) * (y - 9)).toFloat())
            val isCenterHub = distFromCenter <= 3.8f
            val isGardenGrass = (x in 2..6 && y in 2..6) || (x in 12..16 && y in 12..16)

            if (isGardenGrass) {
              drawPath(path = diamond, color = Color(0xFF335B19))
              drawCircle(color = Color(0xFF4D7E24), radius = 2f, center = tileCenter)
            } else if (isCenterHub) {
              // Concentric marble hub ring
              val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % geStoneShadePalette.size
              drawPath(path = diamond, color = geStoneShadePalette[baseIdx])
              // Golden brass inlay rim on perimeter ring
              if (distFromCenter in 3.0f..3.8f) {
                drawPath(path = diamond, color = Color(0xAAFFD700), style = Stroke(width = 1.5f))
              }
            } else {
              val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % geStoneShadePalette.size
              drawPath(path = diamond, color = geStoneShadePalette[baseIdx])
              drawPath(path = diamond, color = Color(0x22FFFFFF), style = Stroke(width = 1.0f))
            }

          } else {
            // DOOM_LAIR
            val isLavaRiver = y in 8..9 && x in 1..17 && x != 9
            val isLavaBridge = y in 8..9 && x == 9
            val isBossGlyph = x in 8..10 && y in 3..5

            if (isLavaRiver) {
              // Molten bubbling lava river
              val lavaPhase = (fluidAnim.value * 6.283f + x * 0.7f + y * 0.9f).toFloat()
              val lavaPulse = (kotlin.math.sin(lavaPhase) * 0.5f + 0.5f).toFloat()
              drawPath(
                path = diamond,
                brush = Brush.verticalGradient(
                  listOf(Color(0xFFFF3D00), Color(0xFFFF6D00), Color(0xFFFFAB00)),
                  startY = topPt.y,
                  endY = bottomPt.y
                )
              )
              // Bubbling magma flare
              drawCircle(color = Color(0xFFFFEE33), radius = 2.5f + lavaPulse * 3f, center = tileCenter)
            } else if (isLavaBridge) {
              // Obsidian stepping stone bridge
              drawPath(path = diamond, color = Color(0xFF1E100B))
              drawPath(path = diamond, color = Color(0xFFFF5722), style = Stroke(1.2f))
            } else if (isBossGlyph) {
              // Demonic boss summoning glyph
              drawPath(path = diamond, color = Color(0xFF120805))
              drawCircle(color = Color(0x99FF1744), radius = tileW * 0.35f, center = tileCenter, style = Stroke(1.5f))
            } else {
              val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % doomShadePalette.size
              drawPath(path = diamond, color = doomShadePalette[baseIdx])
              if ((x + y) % 3 == 0) {
                drawLine(
                  color = Color(0xAAFF5722),
                  start = Offset(tileCenter.x - tileW / 4f, tileCenter.y),
                  end = Offset(tileCenter.x + tileW / 4f, tileCenter.y + tileH / 4f),
                  strokeWidth = 1.5f
                )
              }
            }
          }

          // === PROMINENT AMBIENT OCCLUSION & EDGE DARKENING ===

          // 1. Radial Ambient Occlusion (Pronounced dark vignette around diamond perimeter)
          drawPath(
            path = diamond,
            brush = Brush.radialGradient(
              colors = listOf(Color.Transparent, Color(0x22000000), Color(0x66000000)),
              center = tileCenter,
              radius = tileW * 0.48f
            )
          )

          // 2. Tile Seam Outline (Crisp dark grid definition between tiles)
          drawPath(
            path = diamond,
            color = Color(0x66000000),
            style = Stroke(width = 1.8f, join = StrokeJoin.Miter)
          )

          // 3. South-facing crevice contact shadow (Deep shadow along bottom seams)
          val southCrevicePath = Path().apply {
            moveTo(leftPt.x, leftPt.y)
            lineTo(bottomPt.x, bottomPt.y)
            lineTo(rightPt.x, rightPt.y)
          }
          drawPath(
            path = southCrevicePath,
            color = Color(0x7A000000),
            style = Stroke(width = 2.4f, join = StrokeJoin.Miter)
          )

          // 4. Subtle North-facing directional light edge highlight
          val northBevelPath = Path().apply {
            moveTo(leftPt.x, leftPt.y)
            lineTo(topPt.x, topPt.y)
            lineTo(rightPt.x, rightPt.y)
          }
          drawPath(
            path = northBevelPath,
            color = Color(0x26FFFFFF),
            style = Stroke(width = 1.2f)
          )

          // 5. Ambient Occlusion vertex corner contact dots where 4 tiles intersect
          drawCircle(color = Color(0x88000000), radius = 2.4f, center = topPt)
          drawCircle(color = Color(0x88000000), radius = 2.4f, center = bottomPt)
          drawCircle(color = Color(0x88000000), radius = 2.4f, center = leftPt)
          drawCircle(color = Color(0x88000000), radius = 2.4f, center = rightPt)
        }
      }

      // 2. RuneLite Path Markers: Draw connected path dots along the planned steps
      if (plannedPath.isNotEmpty()) {
        val pathPoints = mutableListOf<Offset>()
        pathPoints.add(gridToScreen(playerVisualX, playerVisualY))
        for (step in plannedPath) {
          pathPoints.add(gridToScreen(step.x.toFloat(), step.y.toFloat()))
        }
        OsrsCharacterRenderer.drawPathMarkers(
          scope = this,
          points = pathPoints,
          color = if (pendingInteraction != null) Color(0xFFFF5252) else Color(0xFF00E676),
          scale = 1.0f
        )
      }

      // 3. Destination Tile Highlight (Pulsing Green OSRS Box)
      destinationTile?.let { dest ->
        val destElev = getTileElevation(theme, dest.x, dest.y)
        val destPos = gridToScreen(dest.x.toFloat(), dest.y.toFloat(), destElev)
        OsrsCharacterRenderer.drawTileHighlight(
          scope = this,
          tileCenter = destPos,
          tileWidth = tileW,
          tileHeight = tileH,
          color = if (pendingInteraction != null) Color(0xFFFF1744) else Color(0xFF00E676),
          fillAlpha = 0.28f,
          strokeWidth = 2.5f
        )
      }

      // 4. True Tile Highlight (RuneLite Cyan Outline)
      if (showTrueTile) {
        val trueElev = getTileElevation(theme, playerLogicalTile.x, playerLogicalTile.y)
        val trueServerPos = gridToScreen(playerLogicalTile.x.toFloat(), playerLogicalTile.y.toFloat(), trueElev)
        OsrsCharacterRenderer.drawTileHighlight(
          scope = this,
          tileCenter = trueServerPos,
          tileWidth = tileW,
          tileHeight = tileH,
          color = Color(0xFF00E5FF),
          fillAlpha = 0.15f,
          strokeWidth = 2.0f
        )
      }

      // 5. Draw Ground Items & Loot Beams with Value-Based Text Overlay Labels
      val activeGroundLoot = if (worldGroundItems.isNotEmpty()) worldGroundItems else groundItems.map {
        com.example.data.model.WorldGroundItem(
          id = it.id,
          itemId = it.id,
          name = it.name,
          tileX = it.tileX,
          tileY = it.tileY,
          valueCoins = if (it.isValuable) 15_000_000L else 150_000L,
          isValuable = it.isValuable,
          isBeam = it.isValuable
        )
      }

      activeGroundLoot.forEach { item ->
        val itemElev = getTileElevation(theme, item.tileX, item.tileY)
        val itemCenter = gridToScreen(item.tileX.toFloat(), item.tileY.toFloat(), itemElev)
        if (item.isBeam || item.isValuable || item.valueCoins >= 1_000_000L) {
          OsrsCharacterRenderer.drawLootRays(
            scope = this,
            center = itemCenter,
            beamColor = if (item.valueCoins >= 10_000_000L) Color(0xFFE040FB) else Color(0xFFFFD700),
            scale = 1.15f
          )
        }
        OsrsCharacterRenderer.drawWorldObject(
          scope = this,
          center = itemCenter,
          type = if (item.itemId.contains("coin") || item.name.lowercase().contains("money")) "loot_coins" else "scythe_drop",
          scale = 0.9f
        )

        // RuneLite Value-Based Ground Item Text Overlay Label
        val labelTextColor = when {
          item.isBeam || item.valueCoins >= 5_000_000L -> Color(0xFFE040FB) // Legendary Purple
          item.valueCoins >= 100_000L -> Color(0xFFFF9100) // High Value Orange
          item.valueCoins >= 10_000L -> Color(0xFFFFD700) // Mid Value Gold
          else -> Color(0xFFFFFFFF) // White
        }

        val labelText = if (item.qty > 1) "${item.name} x${item.qty}" else item.name
        val groundItemAnnotated = androidx.compose.ui.text.buildAnnotatedString {
          withStyle(
            androidx.compose.ui.text.SpanStyle(
              color = labelTextColor,
              fontFamily = OsrsFontFamily,
              fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
              fontSize = 10.sp,
              shadow = OsrsDropShadow
            )
          ) {
            append(labelText)
          }
        }

        val labelLayout = textMeasurer.measure(
          text = groundItemAnnotated,
          style = androidx.compose.ui.text.TextStyle(
            fontSize = 10.sp,
            fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
            fontFamily = OsrsFontFamily,
            shadow = OsrsDropShadow
          )
        )

        drawText(
          textLayoutResult = labelLayout,
          topLeft = Offset(itemCenter.x - labelLayout.size.width / 2f, itemCenter.y - 32f)
        )
      }

      // 6. Draw World Entities & 2.5D Architecture sorted by camera depth
      val allRenderable = mutableListOf<Pair<Float, () -> Unit>>()

      // 2.5D Architectural Structures & Walls
      when (theme) {
        WorldTheme.EDGEVILLE_WILDERNESS -> {
          // Bank West Wall: x=6, y in 13..18
          for (wy in 13..18) {
            val wElev = getTileElevation(theme, 6, wy)
            val wDepth = getCameraDepth(6f, wy.toFloat(), wElev) + 0.1f
            allRenderable.add(Pair(wDepth) {
              val wCenter = gridToScreen(6f, wy.toFloat(), wElev)
              draw2d5Wall(this, wCenter, tileW, tileH, wallHeight = 36f * cameraZoomScale, isWindow = (wy in 15..17), theme = theme)
            })
          }
          // Bank East Wall: x=12, y in 13..18
          for (wy in 13..18) {
            val wElev = getTileElevation(theme, 12, wy)
            val wDepth = getCameraDepth(12f, wy.toFloat(), wElev) + 0.1f
            allRenderable.add(Pair(wDepth) {
              val wCenter = gridToScreen(12f, wy.toFloat(), wElev)
              draw2d5Wall(this, wCenter, tileW, tileH, wallHeight = 36f * cameraZoomScale, isWindow = (wy in 15..17), theme = theme)
            })
          }
          // Bank North Wall: x in 6..12, y=13
          for (wx in 6..12) {
            if (wx != 6 && wx != 12) {
              val wElev = getTileElevation(theme, wx, 13)
              val wDepth = getCameraDepth(wx.toFloat(), 13f, wElev) + 0.1f
              allRenderable.add(Pair(wDepth) {
                val wCenter = gridToScreen(wx.toFloat(), 13f, wElev)
                draw2d5Wall(this, wCenter, tileW, tileH, wallHeight = 36f * cameraZoomScale, isDoorway = (wx == 9), theme = theme)
              })
            }
          }
          // Bank South Wall: x in 7..11, y=18
          for (wx in 7..11) {
            val wElev = getTileElevation(theme, wx, 18)
            val wDepth = getCameraDepth(wx.toFloat(), 18f, wElev) + 0.1f
            allRenderable.add(Pair(wDepth) {
              val wCenter = gridToScreen(wx.toFloat(), 18f, wElev)
              draw2d5Wall(this, wCenter, tileW, tileH, wallHeight = 36f * cameraZoomScale, isDoorway = false, theme = theme)
            })
          }
          // Wilderness Ditch Wall along row 10
          for (wx in 1..17) {
            val dElev = getTileElevation(theme, wx, 10)
            val dDepth = getCameraDepth(wx.toFloat(), 10f, dElev)
            allRenderable.add(Pair(dDepth) {
              val dCenter = gridToScreen(wx.toFloat(), 10f, dElev)
              draw2d5WildyDitch(this, dCenter, tileW, tileH, isHopPoint = (wx == 9))
            })
          }
          // River Lum Wooden Bridge at y=12
          for (wx in 16..18) {
            val bElev = getTileElevation(theme, wx, 12)
            val bDepth = getCameraDepth(wx.toFloat(), 12f, bElev)
            allRenderable.add(Pair(bDepth) {
              val bCenter = gridToScreen(wx.toFloat(), 12f, bElev)
              draw2d5Bridge(this, bCenter, tileW, tileH)
            })
          }
        }
        WorldTheme.GRAND_EXCHANGE -> {
          val pillarCoords = listOf(Pair(7, 7), Pair(11, 7), Pair(7, 11), Pair(11, 11))
          pillarCoords.forEach { (px, py) ->
            val pElev = getTileElevation(theme, px, py)
            val pDepth = getCameraDepth(px.toFloat(), py.toFloat(), pElev) + 0.1f
            allRenderable.add(Pair(pDepth) {
              val pCenter = gridToScreen(px.toFloat(), py.toFloat(), pElev)
              draw2d5GrandExchangePillar(this, pCenter, scale = cameraZoomScale)
            })
          }
        }
        WorldTheme.DOOM_LAIR -> {
          val spireCoords = listOf(Pair(5, 4), Pair(13, 4), Pair(5, 12), Pair(13, 12))
          spireCoords.forEach { (sx, sy) ->
            val sElev = getTileElevation(theme, sx, sy)
            val sDepth = getCameraDepth(sx.toFloat(), sy.toFloat(), sElev) + 0.1f
            allRenderable.add(Pair(sDepth) {
              val sCenter = gridToScreen(sx.toFloat(), sy.toFloat(), sElev)
              draw2d5BasaltSpire(this, sCenter, scale = cameraZoomScale)
            })
          }
        }
      }

      // Entities
      entities.forEach { entity ->
        val entityElev = getTileElevation(theme, entity.tileX, entity.tileY)
        val entityCenter = gridToScreen(
          entity.tileX + (entity.size - 1) / 2f,
          entity.tileY + (entity.size - 1) / 2f,
          entityElev
        )
        val depthY = getCameraDepth(
          entity.tileX + (entity.size - 1) / 2f,
          entity.tileY + (entity.size - 1) / 2f,
          entityElev
        ) + (entity.size * 0.05f)

        allRenderable.add(
          Pair(depthY) {
            // 2.5D Directional Ground Contact Shadow
            val shadowScale = entity.size.toFloat()
            drawOval(
              color = Color(0x50000000),
              topLeft = Offset(entityCenter.x - 18f * shadowScale * cameraZoomScale + 4f, entityCenter.y - 4f * shadowScale * cameraZoomScale + 6f),
              size = Size(36f * shadowScale * cameraZoomScale, 14f * shadowScale * cameraZoomScale)
            )

            if (entity.type == "boss") {
              // Boss multi-tile red hull
              for (bx in 0 until entity.size) {
                for (by in 0 until entity.size) {
                  val bTileElev = getTileElevation(theme, entity.tileX + bx, entity.tileY + by)
                  val bTilePos = gridToScreen(entity.tileX + bx.toFloat(), entity.tileY + by.toFloat(), bTileElev)
                  OsrsCharacterRenderer.drawTileHighlight(
                    scope = this,
                    tileCenter = bTilePos,
                    tileWidth = tileW,
                    tileHeight = tileH,
                    color = Color(0xFFFF1744),
                    fillAlpha = 0.15f,
                    strokeWidth = 1.5f
                  )
                }
              }
              OsrsCharacterRenderer.drawBossEntity(
                scope = this,
                center = entityCenter,
                scale = 1.15f,
                bossId = entity.id,
                bossName = entity.name,
                emoji = entity.emoji,
                hpPercent = entity.currentHp.toFloat() / entity.maxHp.toFloat(),
                isAttacking = isAttacking
              )

              // Frozen ice cube overlay if frozen
              if (entity.isFrozen) {
                OsrsCharacterRenderer.drawFrozenIceBlock(
                  scope = this,
                  center = entityCenter,
                  width = 60f,
                  height = 70f,
                  scale = 1.0f
                )
              }
            } else {
              OsrsCharacterRenderer.drawWorldObject(
                scope = this,
                center = entityCenter,
                type = entity.type,
                scale = 1.0f
              )
            }

            // Authentic OSRS overhead monster combat level: name + combat level in red/yellow depending on relative strength
            if (showOverheadCombatText && entity.combatLevel > 0) {
              val relativeColor = getRelativeCombatLevelColor(entity.combatLevel, playerCombatLevel)

              val monsterAnnotated = buildAnnotatedString {
                withStyle(
                  SpanStyle(
                    color = Color(0xFFFFEE33),
                    fontFamily = OsrsFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 11.sp,
                    shadow = OsrsDropShadow
                  )
                ) {
                  append(entity.name)
                  append(" ")
                }
                withStyle(
                  SpanStyle(
                    color = relativeColor,
                    fontFamily = OsrsFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 11.sp,
                    shadow = OsrsDropShadow
                  )
                ) {
                  append("(level-${entity.combatLevel})")
                }
              }

              val textLayout = textMeasurer.measure(
                text = monsterAnnotated,
                style = TextStyle(
                  fontSize = 11.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = OsrsFontFamily,
                  shadow = OsrsDropShadow
                )
              )
              val overheadY = entityCenter.y - (if (entity.size > 1) 68f else 50f)
              drawText(
                textLayoutResult = textLayout,
                topLeft = Offset(entityCenter.x - textLayout.size.width / 2f, overheadY)
              )
            }
          }
        )
      }

      // Player Model
      val playerElev = getTileElevation(
        theme,
        playerVisualX.roundToInt().coerceIn(0, gridCols - 1),
        playerVisualY.roundToInt().coerceIn(0, gridRows - 1)
      )
      val playerScreenPos = gridToScreen(playerVisualX, playerVisualY, playerElev)
      val effectiveHead = headItemId ?: equippedItems.find { it.slotName.equals("HEAD", ignoreCase = true) }?.itemId ?: "torva_full_helm"
      val effectiveBody = bodyItemId ?: equippedItems.find { it.slotName.equals("BODY", ignoreCase = true) }?.itemId ?: "torva_platebody"
      val effectiveLegs = legsItemId ?: equippedItems.find { it.slotName.equals("LEGS", ignoreCase = true) }?.itemId ?: "torva_platelegs"
      val effectiveBoots = bootsItemId ?: equippedItems.find { it.slotName.equals("BOOTS", ignoreCase = true) }?.itemId ?: "primordial_boots"
      val effectiveGloves = glovesItemId ?: equippedItems.find { it.slotName.equals("GLOVES", ignoreCase = true) }?.itemId ?: "ferocious_gloves"
      val effectiveCape = capeItemId ?: equippedItems.find { it.slotName.equals("CAPE", ignoreCase = true) }?.itemId ?: "infernal_max_cape"
      val effectiveWeapon = weaponItemId ?: equippedItems.find { it.slotName.equals("WEAPON", ignoreCase = true) }?.itemId ?: weaponType
      val effectiveShield = shieldItemId ?: equippedItems.find { it.slotName.equals("SHIELD", ignoreCase = true) }?.itemId ?: "elysian_spirit_shield"
      val playerDepthY = getCameraDepth(playerVisualX, playerVisualY, playerElev)

      allRenderable.add(
        Pair(playerDepthY) {
          // 2.5D Directional Ground Contact Shadow
          drawOval(
            color = Color(0x55000000),
            topLeft = Offset(playerScreenPos.x - 16f * cameraZoomScale + 4f, playerScreenPos.y + 4f),
            size = Size(32f * cameraZoomScale, 12f * cameraZoomScale)
          )

          OsrsCharacterRenderer.drawPlayer(
            scope = this,
            center = playerScreenPos,
            scale = 1.0f,
            facingAngleRad = facingAngleRad,
            walkCycle = walkCycle,
            attackProgress = attackProgress,
            weaponType = effectiveWeapon,
            activePrayer = activePrayer,
            isSkulled = isSkulled,
            hpPercent = playerHpPercent,
            combatLevel = playerCombatLevel,
            headItemId = effectiveHead,
            bodyItemId = effectiveBody,
            legsItemId = effectiveLegs,
            bootsItemId = effectiveBoots,
            glovesItemId = effectiveGloves,
            capeItemId = effectiveCape,
            weaponItemId = effectiveWeapon,
            shieldItemId = effectiveShield,
            cameraYaw = cameraYaw
          )

          // Authentic OSRS overhead player text: only combat level when in combat (toggleable, no player name by default)
          val isPlayerInCombat = isCombatMode || isAttacking || pendingInteraction?.combatLevel?.let { it > 0 } == true || hitsplats.isNotEmpty()
          if (isOverheadCombatLevelEnabled && isPlayerInCombat) {
            val playerLabel = "Lvl $playerCombatLevel"
            val textLayout = textMeasurer.measure(
              text = playerLabel,
              style = TextStyle(
                color = Color(0xFF00FF44),
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = OsrsFontFamily,
                shadow = OsrsDropShadow
              )
            )
            val headY = playerScreenPos.y - (if (activePrayer != OverheadPrayer.NONE) 60f else 46f)
            drawText(
              textLayoutResult = textLayout,
              topLeft = Offset(playerScreenPos.x - textLayout.size.width / 2f, headY)
            )
          }
        }
      )

      // Render all elements sorted by depth
      allRenderable.sortBy { it.first }
      allRenderable.forEach { it.second.invoke() }

      // 7. Atmospheric 2.5D Horizon Depth Fog & Directional Sun Sheen
      val fogGradient = Brush.verticalGradient(
        colors = listOf(
          when (theme) {
            WorldTheme.EDGEVILLE_WILDERNESS -> Color(0xD9060B04)
            WorldTheme.GRAND_EXCHANGE -> Color(0xD90D1114)
            WorldTheme.DOOM_LAIR -> Color(0xD9160502)
          },
          Color.Transparent
        ),
        startY = 0f,
        endY = canvasH * cameraPerspective.horizonFog
      )
      drawRect(brush = fogGradient)

      // Ambient Directional Sunlight (Streaming from North-West)
      drawCircle(
        brush = Brush.radialGradient(
          colors = listOf(Color(0x18FFE082), Color(0x06FFD54F), Color.Transparent),
          center = Offset(0f, 0f),
          radius = canvasW * 0.95f
        ),
        radius = canvasW * 0.95f,
        center = Offset(0f, 0f)
      )

      // 7. Draw Click Markers (Yellow / Red X)
      val now = System.currentTimeMillis()
      val markerIter = clickMarkers.iterator()
      while (markerIter.hasNext()) {
        val marker = markerIter.next()
        val elapsed = (now - marker.startTime).toFloat()
        val progress = (elapsed / 450f).coerceIn(0f, 1f)

        OsrsCharacterRenderer.drawClickMarker(
          scope = this,
          center = marker.screenPos,
          progress = progress,
          isRedInteract = marker.isRed,
          scale = 1.1f
        )

        if (progress >= 1f) {
          markerIter.remove()
        }
      }
    }

    // Animated Hitsplats Floating Overlay
    val currentNow = System.currentTimeMillis()
    val hitsplatIter = hitsplats.iterator()
    while (hitsplatIter.hasNext()) {
      val splat = hitsplatIter.next()
      val elapsed = (currentNow - splat.startTime).toFloat()
      val duration = 850f
      if (elapsed >= duration) {
        hitsplatIter.remove()
      } else {
        val floatUpY = -35f - (elapsed / duration) * 25f
        Box(
          modifier = Modifier
            .align(Alignment.Center)
            .offset { IntOffset(0, floatUpY.toInt()) }
            .clip(RoundedCornerShape(4.dp))
            .background(
              if (splat.isMiss) Color(0xFF1E88E5)
              else if (splat.isSpec) Color(0xFFFFD600)
              else Color(0xFFD32F2F)
            )
            .border(1.dp, Color.Black, RoundedCornerShape(4.dp))
            .padding(horizontal = 6.dp, vertical = 2.dp)
        ) {
          Text(
            text = if (splat.isMiss) "0" else "${splat.damage}",
            color = if (splat.isSpec) Color.Black else Color.White,
            fontSize = 12.sp,
            fontWeight = FontWeight.Black,
            fontFamily = OsrsFontFamily
          )
        }
      }
    }

    // Floating XP Drops
    floatingXps.takeLast(2).forEach { xp ->
      Box(
        modifier = Modifier
          .align(Alignment.Center)
          .offset { IntOffset(0, -65) }
          .background(Color(0xDD000000), RoundedCornerShape(4.dp))
          .border(1.dp, xp.color, RoundedCornerShape(4.dp))
          .padding(horizontal = 8.dp, vertical = 2.dp)
      ) {
        Text(
          text = xp.text,
          color = xp.color,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = OsrsFontFamily
        )
      }
    }

    // Toggleable overhead combat level badge button (OSRS Nameplate Polish)
    Box(
      modifier = Modifier
        .align(Alignment.BottomStart)
        .padding(6.dp)
        .clip(RoundedCornerShape(3.dp))
        .background(Color(0xCC1A1612))
        .border(1.dp, if (isOverheadCombatLevelEnabled) OsrsBorderGold else Color(0xFF4A3E31), RoundedCornerShape(3.dp))
        .clickable { isOverheadCombatLevelEnabled = !isOverheadCombatLevelEnabled }
        .padding(horizontal = 6.dp, vertical = 3.dp)
        .testTag("toggle_overhead_combat_level")
    ) {
      Text(
        text = if (isOverheadCombatLevelEnabled) "⚔️ Overhead Lvl: ON" else "⚔️ Overhead Lvl: OFF",
        color = if (isOverheadCombatLevelEnabled) Color(0xFFFFEE33) else Color(0xFF9E9E9E),
        fontSize = 8.5.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = OsrsFontFamily,
        style = DefaultOsrsTextStyle
      )
    }

    // Floating OSRS Mobile Camera Drag, Orbit & Compass Quick Controls
    Column(
      modifier = Modifier
        .align(Alignment.TopEnd)
        .padding(top = 16.dp, end = 12.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
      horizontalAlignment = Alignment.CenterHorizontally
    ) {
      // Authentic OSRS Mobile Compass Widget
      Box(
        modifier = Modifier
          .size(46.dp)
          .clip(CircleShape)
          .background(Color(0xEE1E1915))
          .border(2.dp, Color(0xFF5D4A3A), CircleShape)
          .clickable {
            // Authentic OSRS tap compass: smoothly resets camera yaw to North & recenters pan
            scope.launch {
              val startYaw = cameraYaw
              // Shortest path to 0 rotation
              var targetYaw = startYaw % (2f * Math.PI.toFloat())
              if (targetYaw > Math.PI) targetYaw -= (2f * Math.PI.toFloat())
              if (targetYaw < -Math.PI) targetYaw += (2f * Math.PI.toFloat())
              val steps = 14
              for (i in 1..steps) {
                val t = i / steps.toFloat()
                cameraYaw = targetYaw * (1f - t)
                cameraPanX *= (1f - 0.15f)
                cameraPanY *= (1f - 0.15f)
                delay(16)
              }
              cameraYaw = 0f
              cameraPanX = 0f
              cameraPanY = 0f
              cameraTiltRatio = cameraPerspective.tiltRatio
            }
          }
          .testTag("osrs_compass_widget"),
        contentAlignment = Alignment.Center
      ) {
        // Rotating compass needle canvas
        Canvas(modifier = Modifier.size(42.dp)) {
          val cW = size.width
          val cH = size.height
          val center = Offset(cW / 2f, cH / 2f)
          val r = cW / 2f

          // Outer bronze ring
          drawCircle(color = Color(0xFF382C22), radius = r - 1f, style = Stroke(2.5f))

          // 4 Cardinal Gold Notches
          val notchDist = r - 4f
          drawCircle(color = Color(0xFFFFD700), radius = 1.5f, center = Offset(center.x, center.y - notchDist)) // North
          drawCircle(color = Color(0xFFB0BEC5), radius = 1.2f, center = Offset(center.x, center.y + notchDist)) // South
          drawCircle(color = Color(0xFF795548), radius = 1.2f, center = Offset(center.x - notchDist, center.y)) // West
          drawCircle(color = Color(0xFF795548), radius = 1.2f, center = Offset(center.x + notchDist, center.y)) // East

          // Rotate needle opposite of camera yaw to point to True North
          val compassAngleRad = -cameraYaw
          val cosA = kotlin.math.cos(compassAngleRad)
          val sinA = kotlin.math.sin(compassAngleRad)

          fun rotateOffset(ox: Float, oy: Float): Offset {
            val rx = ox * cosA - oy * sinA
            val ry = ox * sinA + oy * cosA
            return Offset(center.x + rx, center.y + ry)
          }

          val needleLen = r - 6f
          val needleW = 4.5f

          // North Needle (Red facet)
          val northNeedlePath = Path().apply {
            moveTo(rotateOffset(0f, -needleLen).x, rotateOffset(0f, -needleLen).y)
            lineTo(rotateOffset(-needleW, 0f).x, rotateOffset(-needleW, 0f).y)
            lineTo(rotateOffset(0f, 0f).x, rotateOffset(0f, 0f).y)
            close()
          }
          drawPath(northNeedlePath, color = Color(0xFFD50000))

          // North Needle (Bright Red highlight facet)
          val northNeedleRightPath = Path().apply {
            moveTo(rotateOffset(0f, -needleLen).x, rotateOffset(0f, -needleLen).y)
            lineTo(rotateOffset(needleW, 0f).x, rotateOffset(needleW, 0f).y)
            lineTo(rotateOffset(0f, 0f).x, rotateOffset(0f, 0f).y)
            close()
          }
          drawPath(northNeedleRightPath, color = Color(0xFFFF5252))

          // South Needle (Silver/Dark facet)
          val southNeedleLeft = Path().apply {
            moveTo(rotateOffset(0f, needleLen).x, rotateOffset(0f, needleLen).y)
            lineTo(rotateOffset(-needleW, 0f).x, rotateOffset(-needleW, 0f).y)
            lineTo(rotateOffset(0f, 0f).x, rotateOffset(0f, 0f).y)
            close()
          }
          drawPath(southNeedleLeft, color = Color(0xFF78909C))

          // South Needle (Silver highlight facet)
          val southNeedleRight = Path().apply {
            moveTo(rotateOffset(0f, needleLen).x, rotateOffset(0f, needleLen).y)
            lineTo(rotateOffset(needleW, 0f).x, rotateOffset(needleW, 0f).y)
            lineTo(rotateOffset(0f, 0f).x, rotateOffset(0f, 0f).y)
            close()
          }
          drawPath(southNeedleRight, color = Color(0xFFECEFF1))

          // Center brass pivot
          drawCircle(color = Color(0xFF212121), radius = 3.5f, center = center)
          drawCircle(color = Color(0xFFFFD700), radius = 2.5f, center = center)
        }
      }

      // Quick Orbit 45-Degree Camera Step Buttons (Left ⟲ / Right ⟳)
      Row(
        horizontalArrangement = Arrangement.spacedBy(4.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        // Orbit Left 45°
        Box(
          modifier = Modifier
            .size(24.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xEE1E1915))
            .border(1.dp, Color(0xFF4A3E31), RoundedCornerShape(4.dp))
            .clickable {
              scope.launch {
                val start = cameraYaw
                val target = start - (Math.PI / 4f).toFloat()
                for (i in 1..8) {
                  cameraYaw = start + (target - start) * (i / 8f)
                  delay(16)
                }
                cameraYaw = target
              }
            }
            .testTag("orbit_left_45"),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = "⟲",
            color = Color(0xFFFFD700),
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold
          )
        }

        // Orbit Right 45°
        Box(
          modifier = Modifier
            .size(24.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(Color(0xEE1E1915))
            .border(1.dp, Color(0xFF4A3E31), RoundedCornerShape(4.dp))
            .clickable {
              scope.launch {
                val start = cameraYaw
                val target = start + (Math.PI / 4f).toFloat()
                for (i in 1..8) {
                  cameraYaw = start + (target - start) * (i / 8f)
                  delay(16)
                }
                cameraYaw = target
              }
            }
            .testTag("orbit_right_45"),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = "⟳",
            color = Color(0xFFFFD700),
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold
          )
        }
      }

      // 2.5D Perspective Mode Switcher Button
      Box(
        modifier = Modifier
          .size(36.dp)
          .clip(RoundedCornerShape(6.dp))
          .background(Color(0xEE1A1612))
          .border(1.2.dp, Color(0xFFFFEE33), RoundedCornerShape(6.dp))
          .clickable {
            cameraPerspective = when (cameraPerspective) {
              OsrsCameraPerspective.CLASSIC_25D -> OsrsCameraPerspective.CINEMATIC_LOW
              OsrsCameraPerspective.CINEMATIC_LOW -> OsrsCameraPerspective.TACTICAL_HIGH
              OsrsCameraPerspective.TACTICAL_HIGH -> OsrsCameraPerspective.CLASSIC_25D
            }
            cameraTiltRatio = cameraPerspective.tiltRatio
          }
          .padding(2.dp)
          .testTag("toggle_camera_25d_perspective"),
        contentAlignment = Alignment.Center
      ) {
        Column(
          horizontalAlignment = Alignment.CenterHorizontally,
          verticalArrangement = Arrangement.Center
        ) {
          Icon(
            imageVector = Icons.Default.Layers,
            contentDescription = "2.5D Camera Tilt Angle",
            tint = Color(0xFFFFEE33),
            modifier = Modifier.size(14.dp)
          )
          Text(
            text = cameraPerspective.shortLabel,
            color = Color.White,
            fontSize = 7.5.sp,
            fontWeight = FontWeight.Black,
            fontFamily = OsrsFontFamily
          )
        }
      }

      // Recenter / Focus Button
      Box(
        modifier = Modifier
          .size(32.dp)
          .clip(CircleShape)
          .background(Color(0xEE1A1612))
          .border(
            1.5.dp,
            if (cameraPanX != 0f || cameraPanY != 0f || cameraZoomScale != 1.0f) Color(0xFFFFEE33) else Color(0xFF4A3E31),
            CircleShape
          )
          .clickable {
            cameraPanX = 0f
            cameraPanY = 0f
            cameraZoomScale = 1.0f
          }
          .padding(5.dp),
        contentAlignment = Alignment.Center
      ) {
        Icon(
          imageVector = Icons.Default.CenterFocusStrong,
          contentDescription = "Recenter Camera",
          tint = if (cameraPanX != 0f || cameraPanY != 0f || cameraZoomScale != 1.0f) Color(0xFFFFEE33) else Color.White,
          modifier = Modifier.size(18.dp)
        )
      }

      // Zoom In (+)
      Box(
        modifier = Modifier
          .size(32.dp)
          .clip(RoundedCornerShape(4.dp))
          .background(Color(0xEE1A1612))
          .border(1.dp, Color(0xFF4A3E31), RoundedCornerShape(4.dp))
          .clickable { cameraZoomScale = (cameraZoomScale + 0.2f).coerceAtMost(2.2f) },
        contentAlignment = Alignment.Center
      ) {
        Icon(
          imageVector = Icons.Default.Add,
          contentDescription = "Zoom In",
          tint = Color.White,
          modifier = Modifier.size(18.dp)
        )
      }

      // Zoom Out (-)
      Box(
        modifier = Modifier
          .size(32.dp)
          .clip(RoundedCornerShape(4.dp))
          .background(Color(0xEE1A1612))
          .border(1.dp, Color(0xFF4A3E31), RoundedCornerShape(4.dp))
          .clickable { cameraZoomScale = (cameraZoomScale - 0.2f).coerceAtLeast(0.55f) },
        contentAlignment = Alignment.Center
      ) {
        Icon(
          imageVector = Icons.Default.Remove,
          contentDescription = "Zoom Out",
          tint = Color.White,
          modifier = Modifier.size(18.dp)
        )
      }
    }
  }
}
