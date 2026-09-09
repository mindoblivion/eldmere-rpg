package com.example.ui.components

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
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.OverheadPrayer
import com.example.ui.theme.OsrsBorderGold
import com.example.ui.theme.OsrsBorderStone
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
  entities: List<WorldEntity> = emptyList(),
  showTrueTile: Boolean = true,
  isCombatMode: Boolean = false,
  onTileClicked: (tileX: Int, tileY: Int) -> Unit = { _, _ -> },
  onEntityClicked: (WorldEntity) -> Unit = {},
  onRunToggle: (Boolean) -> Unit = {},
  onOpenContextMenu: ((tileX: Int, tileY: Int, entity: WorldEntity?) -> Unit)? = null
) {
  val scope = rememberCoroutineScope()

  // World grid dimensions (9x9 tiles: 0..8)
  val gridRows = 9
  val gridCols = 9

  // Player Logical (True Server Tile) vs Visual Interpolated Position
  var playerLogicalTile by remember { mutableStateOf(GridTile(4, 6)) }
  var playerVisualX by remember { mutableFloatStateOf(4f) }
  var playerVisualY by remember { mutableFloatStateOf(6f) }
  var facingAngleRad by remember { mutableFloatStateOf(0f) }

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

  // Calculate solid/blocked tiles for this theme
  val blockedTiles = remember(theme, entities) {
    val set = mutableSetOf<GridTile>()

    // Solid entities (bosses, trees, rocks, bank booths, altars)
    entities.forEach { entity ->
      if (entity.type in listOf("boss", "yew_tree", "tree", "runite_rock", "rock", "altar", "bank_chest", "bank")) {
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
        // Wilderness Ditch at row y=3. Passage gap / bridge at x=4
        for (x in 0 until gridCols) {
          if (x != 4) {
            set.add(GridTile(x, 3))
          }
        }
      }
      WorldTheme.GRAND_EXCHANGE -> {
        // Exchange counters and ornamental marble pillars
        set.add(GridTile(4, 3))
        set.add(GridTile(4, 4))
        set.add(GridTile(2, 5))
        set.add(GridTile(7, 2))
      }
      WorldTheme.DOOM_LAIR -> {
        // Doom boss 3x3 footprint at (3..5, 2..4)
        for (bx in 3..5) {
          for (by in 2..4) {
            set.add(GridTile(bx, by))
          }
        }
        // Lava fissures
        set.add(GridTile(2, 2))
        set.add(GridTile(6, 6))
        set.add(GridTile(1, 6))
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
    modifier = modifier
      .fillMaxWidth()
      .height(290.dp)
      .clip(RoundedCornerShape(8.dp))
      .background(OsrsDarkStone)
      .border(2.dp, OsrsBorderGold, RoundedCornerShape(8.dp))
  ) {
    // 2.5D Isometric World Canvas
    Canvas(
      modifier = Modifier
        .fillMaxSize()
        .pointerInput(theme) {
          detectTapGestures(
            onLongPress = { tapOffset ->
              val canvasW = size.width.toFloat()
              val canvasH = size.height.toFloat()
              val tileW = canvasW / 7.2f
              val tileH = tileW * 0.52f
              val originX = canvasW / 2f
              val originY = canvasH * 0.22f

              val dx = tapOffset.x - originX
              val dy = tapOffset.y - originY
              val halfW = tileW / 2f
              val halfH = tileH / 2f

              val rawTileX = ((dx / halfW) + (dy / halfH)) / 2f
              val rawTileY = ((dy / halfH) - (dx / halfW)) / 2f

              val clickedX = rawTileX.roundToInt().coerceIn(0, gridCols - 1)
              val clickedY = rawTileY.roundToInt().coerceIn(0, gridRows - 1)

              handleTileTap(GridTile(clickedX, clickedY), isLongPress = true, tapOffset = tapOffset)
            },
            onTap = { tapOffset ->
              val canvasW = size.width.toFloat()
              val canvasH = size.height.toFloat()
              val tileW = canvasW / 7.2f
              val tileH = tileW * 0.52f
              val originX = canvasW / 2f
              val originY = canvasH * 0.22f

              val dx = tapOffset.x - originX
              val dy = tapOffset.y - originY
              val halfW = tileW / 2f
              val halfH = tileH / 2f

              val rawTileX = ((dx / halfW) + (dy / halfH)) / 2f
              val rawTileY = ((dy / halfH) - (dx / halfW)) / 2f

              val clickedX = rawTileX.roundToInt().coerceIn(0, gridCols - 1)
              val clickedY = rawTileY.roundToInt().coerceIn(0, gridRows - 1)

              handleTileTap(GridTile(clickedX, clickedY), isLongPress = false, tapOffset = tapOffset)
            }
          )
        }
    ) {
      val canvasW = size.width
      val canvasH = size.height

      val tileW = canvasW / 7.2f
      val tileH = tileW * 0.52f
      val originX = canvasW / 2f
      val originY = canvasH * 0.22f

      // Function to convert Grid (x, y) to Isometric Screen Offset
      fun gridToScreen(gx: Float, gy: Float): Offset {
        val sx = originX + (gx - gy) * (tileW / 2f)
        val sy = originY + (gx + gy) * (tileH / 2f)
        return Offset(sx, sy)
      }

      // 1. Draw Checkered Isometric Terrain Tiles
      for (y in 0 until gridRows) {
        for (x in 0 until gridCols) {
          val tileCenter = gridToScreen(x.toFloat(), y.toFloat())
          val isAlternate = (x + y) % 2 == 0

          val tileColor = when (theme) {
            WorldTheme.EDGEVILLE_WILDERNESS -> {
              if (y <= 2) {
                // Wilderness barren dark cracked ground
                if (isAlternate) Color(0xFF2B221B) else Color(0xFF221A14)
              } else if (y == 3) {
                // Wilderness ditch boundary line (bridge passage at x=4)
                if (x == 4) Color(0xFF5D4037) else Color(0xFF1B1410)
              } else {
                // Edgeville classic OSRS checkered green grass
                if (isAlternate) Color(0xFF436B2B) else Color(0xFF3B5E26)
              }
            }

            WorldTheme.DOOM_LAIR -> {
              // Volcanic obsidian tiles with glowing cracks
              if (isAlternate) Color(0xFF1E1310) else Color(0xFF140D0A)
            }

            WorldTheme.GRAND_EXCHANGE -> {
              // Marble stone tiles
              if (isAlternate) Color(0xFF4A463F) else Color(0xFF3F3B34)
            }
          }

          // Isometric Diamond Path
          val diamond = Path().apply {
            moveTo(tileCenter.x, tileCenter.y - tileH / 2f)
            lineTo(tileCenter.x + tileW / 2f, tileCenter.y)
            lineTo(tileCenter.x, tileCenter.y + tileH / 2f)
            lineTo(tileCenter.x - tileW / 2f, tileCenter.y)
            close()
          }

          drawPath(path = diamond, color = tileColor)
          drawPath(path = diamond, color = Color(0x33000000), style = Stroke(1f))

          // Wilderness Ditch Red Warning Line (y == 3)
          if (theme == WorldTheme.EDGEVILLE_WILDERNESS && y == 3 && x != 4) {
            drawLine(
              color = Color(0xAAFF1744),
              start = Offset(tileCenter.x - tileW / 2f, tileCenter.y),
              end = Offset(tileCenter.x + tileW / 2f, tileCenter.y),
              strokeWidth = 2.5f
            )
          }

          // Doom Lair Lava cracks
          if (theme == WorldTheme.DOOM_LAIR && (x + y) % 3 == 0) {
            drawLine(
              color = Color(0xCCFF5722),
              start = Offset(tileCenter.x - tileW / 4f, tileCenter.y),
              end = Offset(tileCenter.x + tileW / 4f, tileCenter.y + tileH / 4f),
              strokeWidth = 1.8f
            )
          }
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
        val destPos = gridToScreen(dest.x.toFloat(), dest.y.toFloat())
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
        val trueServerPos = gridToScreen(playerLogicalTile.x.toFloat(), playerLogicalTile.y.toFloat())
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

      // 5. Draw Ground Items & Loot Beams
      groundItems.forEach { item ->
        val itemCenter = gridToScreen(item.tileX.toFloat(), item.tileY.toFloat())
        if (item.isValuable) {
          OsrsCharacterRenderer.drawLootRays(
            scope = this,
            center = itemCenter,
            beamColor = Color(0xFFE040FB),
            scale = 1.1f
          )
        }
        OsrsCharacterRenderer.drawWorldObject(
          scope = this,
          center = itemCenter,
          type = "loot_coins",
          scale = 0.9f
        )
      }

      // 6. Draw World Entities sorted by depth (Y coordinate)
      val allRenderable = mutableListOf<Pair<Float, () -> Unit>>()

      // Entities
      entities.forEach { entity ->
        val entityCenter = gridToScreen(
          entity.tileX + (entity.size - 1) / 2f,
          entity.tileY + (entity.size - 1) / 2f
        )
        val depthY = entity.tileY + entity.size.toFloat()

        allRenderable.add(
          Pair(depthY) {
            if (entity.type == "boss") {
              // Boss multi-tile red hull
              for (bx in 0 until entity.size) {
                for (by in 0 until entity.size) {
                  val bTilePos = gridToScreen(entity.tileX + bx.toFloat(), entity.tileY + by.toFloat())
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
          }
        )
      }

      // Player Model
      val playerScreenPos = gridToScreen(playerVisualX, playerVisualY)
      allRenderable.add(
        Pair(playerVisualY + 0.5f) {
          OsrsCharacterRenderer.drawPlayer(
            scope = this,
            center = playerScreenPos,
            scale = 1.0f,
            facingAngleRad = facingAngleRad,
            walkCycle = walkCycle,
            attackProgress = attackProgress,
            weaponType = weaponType,
            activePrayer = activePrayer,
            isSkulled = isSkulled,
            hpPercent = playerHpPercent,
            combatLevel = playerCombatLevel
          )
        }
      )

      // Render all elements sorted by depth
      allRenderable.sortBy { it.first }
      allRenderable.forEach { it.second.invoke() }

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

    // Top-Left Zone Title & Wilderness Level
    Box(
      modifier = Modifier
        .align(Alignment.TopStart)
        .padding(8.dp)
        .background(Color(0xDD1A1612), RoundedCornerShape(4.dp))
        .border(1.dp, OsrsBorderGold, RoundedCornerShape(4.dp))
        .padding(horizontal = 8.dp, vertical = 4.dp)
    ) {
      Column {
        Text(
          text = theme.title,
          color = OsrsYellow,
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = FontFamily.Serif
        )
        Text(
          text = if (theme == WorldTheme.EDGEVILLE_WILDERNESS && playerLogicalTile.y <= 3) "⚠️ WILDERNESS LEVEL 1" else "🛡️ SAFE AREA",
          color = if (theme == WorldTheme.EDGEVILLE_WILDERNESS && playerLogicalTile.y <= 3) OsrsRed else OsrsGreen,
          fontSize = 9.sp,
          fontWeight = FontWeight.Bold
        )
      }
    }

    // Top-Center 0.6s Game Tick Metronome & Server Telemetry
    Box(
      modifier = Modifier
        .align(Alignment.TopCenter)
        .padding(top = 8.dp)
        .background(Color(0xDD0D1117), RoundedCornerShape(12.dp))
        .border(1.dp, OsrsBorderStone, RoundedCornerShape(12.dp))
        .padding(horizontal = 8.dp, vertical = 3.dp)
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp)
      ) {
        // Metronome Beat Pulse Circle
        Box(
          modifier = Modifier
            .size(8.dp)
            .clip(CircleShape)
            .background(if (tickPulseAnim.value > 0.4f) OsrsGold else Color(0xFF424242))
        )
        Text(
          text = "Tick #${gameTickCount} (0.6s)",
          color = if (tickPulseAnim.value > 0.4f) OsrsYellow else OsrsTextParchment,
          fontSize = 9.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = FontFamily.Monospace
        )
      }
    }

    // Top-Right Minimap Controls (Compass & Run Energy Orb)
    Row(
      modifier = Modifier
        .align(Alignment.TopEnd)
        .padding(8.dp),
      horizontalArrangement = Arrangement.spacedBy(6.dp),
      verticalAlignment = Alignment.CenterVertically
    ) {
      // Compass (Reset facing north / home)
      Box(
        modifier = Modifier
          .size(28.dp)
          .clip(CircleShape)
          .background(Color(0xEE1E1A16))
          .border(1.5.dp, OsrsBorderGold, CircleShape)
          .clickable {
            facingAngleRad = 0f
          },
        contentAlignment = Alignment.Center
      ) {
        Text(text = "N", color = OsrsGold, fontSize = 11.sp, fontWeight = FontWeight.Black)
      }

      // Run Energy Orb
      Box(
        modifier = Modifier
          .clip(RoundedCornerShape(14.dp))
          .background(if (isRunning) Color(0xCC3E2A00) else Color(0xCC1E1A16))
          .border(1.2.dp, if (isRunning) OsrsRunEnergyGold else OsrsBorderStone, RoundedCornerShape(14.dp))
          .clickable {
            isRunning = !isRunning
            onRunToggle(isRunning)
          }
          .padding(horizontal = 6.dp, vertical = 3.dp),
        contentAlignment = Alignment.Center
      ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
          Icon(
            imageVector = Icons.Default.DirectionsRun,
            contentDescription = "Run",
            tint = if (isRunning) OsrsRunEnergyGold else OsrsTextMuted,
            modifier = Modifier.size(14.dp)
          )
          Spacer(modifier = Modifier.width(2.dp))
          Text(
            text = "$runEnergy%",
            color = if (isRunning) OsrsRunEnergyGold else OsrsTextMuted,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold
          )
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
            fontFamily = FontFamily.Monospace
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
          fontFamily = FontFamily.Monospace
        )
      }
    }

    // Bottom Tile Coordinate & Context Hint Bar
    Box(
      modifier = Modifier
        .align(Alignment.BottomCenter)
        .padding(bottom = 6.dp)
        .background(Color(0xCC000000), RoundedCornerShape(4.dp))
        .border(1.dp, OsrsBorderStone, RoundedCornerShape(4.dp))
        .padding(horizontal = 10.dp, vertical = 3.dp)
    ) {
      Text(
        text = "Tile (${playerLogicalTile.x}, ${playerLogicalTile.y}) • Tap to Walk • Long-press for Options",
        color = OsrsTextParchment,
        fontSize = 10.sp
      )
    }
  }
}
