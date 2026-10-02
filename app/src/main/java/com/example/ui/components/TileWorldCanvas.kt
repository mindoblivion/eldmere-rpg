package com.example.ui.components

import androidx.compose.ui.text.withStyle
import com.example.ui.theme.getRelativeCombatLevelColor
import kotlin.math.sin
import kotlin.math.cos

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
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.runtime.withFrameNanos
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
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.isSecondaryPressed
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
import com.example.data.model.HitsplatType
import com.example.data.model.OverheadPrayer
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameDropShadow
import com.example.ui.theme.GameYellow
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameHpGreen
import com.example.ui.theme.GameHpRed
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameOrange
import com.example.ui.theme.GamePrayerCyan
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameRunEnergyGold
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import com.example.ui.theme.GameYellow
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.atan2
import kotlin.math.roundToInt
import kotlin.random.Random

enum class WorldTheme(val title: String) {
  STARTER_ISLE("Starter Isle (Adventurer's Beginning)"),
  EDGEVILLE_WILDERNESS("Ravenspire Outpost & Abyssal Barrens"),
  GRAND_EXCHANGE("The Grand Bazaar of Eldorath"),
  DOOM_LAIR("The Infernal Caldera (Doom's Sanctum)"),
  LUMBRIDGE("Aethelgard Keep & Willowfen"),
  VARROCK("Valtoria Grand Plaza & West Treasury"),
  FALADOR("Sunwatch Citadel & Deepstone Guild"),
  AL_KHARID("Qasir Oasis & Sun-Gilded Sultanate"),
  CATHERBY("Mistport Shores & Stargazer Cloister"),
  DRAYNOR_VILLAGE("Blackmoss Glen & Darkwillow Grove"),
  KARAMJA("Isle of Zandur & Tropic Atoll"),
  ARDOUGNE("Silverglade Capital & Grand Piazza"),
  GRIMJAW_LAIR("Grimjaw's Cavern (Boss)")
}

data class WorldEntity(
  val id: String,
  val name: String,
  val tileX: Int,
  val tileY: Int,
  val size: Int = 1, // 1x1, 2x2, or 3x3
  val type: String, // "boss", "npc", "tree", "rock", "bank", "altar", "loot", "yew_tree", "runite_rock", "bank_chest", "loot_coins", "npc_combat"
  val emoji: String = "⚔️",
  val combatLevel: Int = 0,
  var currentHp: Int = 100,
  val maxHp: Int = 100,
  val isFrozen: Boolean = false,
  val npcId: String? = null,
  val attackSpeed: Int = 4,
  val maxHit: Int = 1,
  val attackLevel: Int = 1,
  val strengthLevel: Int = 1,
  val defenceLevel: Int = 1,
  val defBonus: Int = 0,
  val aggressive: Boolean = false,
  val aggroRange: Int = 0,
  val wanderRange: Int = 3,
  val respawnTicks: Int = 30,
  val spawnTileX: Int = tileX,
  val spawnTileY: Int = tileY,
  val examineText: String = "",
  var combatTargetId: String? = null,
  var lastAttackTick: Int = 0,
  var hpBarExpireTick: Int = 0,
  var respawnCountdown: Int = 0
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
  var damage: Int,
  var isMiss: Boolean = false,
  var isPoison: Boolean = false,
  var isSpec: Boolean = false,
  var isPrayerBlocked: Boolean = false,
  var isHeal: Boolean = false,
  var type: HitsplatType = HitsplatType.DAMAGE,
  var tileX: Float,
  var tileY: Float,
  var offsetX: Float = 0f,
  var startTime: Long = System.currentTimeMillis(),
  var id: Long = System.nanoTime(),
  var active: Boolean = false
)

data class WorldProjectile(
  var id: Long = 0L,
  var active: Boolean = false,
  var startX: Float = 0f,
  var startY: Float = 0f,
  var targetX: Float = 0f,
  var targetY: Float = 0f,
  var currentX: Float = 0f,
  var currentY: Float = 0f,
  var progress: Float = 0f,
  var emoji: String = "✨",
  var startTime: Long = 0L,
  var durationMs: Long = 500L
)

data class GroundLootItem(
  val id: String,
  val name: String,
  val tileX: Int,
  val tileY: Int,
  val isValuable: Boolean = false
)

enum class CameraPerspective(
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
    WorldTheme.STARTER_ISLE -> {
      when {
        // Departure dock pier extending south into ocean
        x == 9 && y in 16..18 -> 2f
        // Mini lighthouse mound
        x == 8 && y == 17 -> 5f
        // Sunken fishing cove waters
        x in 15..18 && y in 14..18 -> -10f
        // Mining pit excavation
        x in 2..6 && y in 13..17 -> -4f
        // Blacksmithing yard
        x in 3..7 && y in 10..12 -> 3f
        // Combat training enclosure
        x in 3..7 && y in 5..9 -> 1f
        // Chapel & Bank foundation
        y in 3..8 && x in 8..14 -> 6f
        // Ocean border
        x == 0 || x == 18 || y == 0 || y == 18 -> -10f
        else -> 0f
      }
    }
    WorldTheme.EDGEVILLE_WILDERNESS -> {
      when {
        // Sunken channel bed
        x in 17..18 && y in 8..18 && y != 12 -> -14f
        // River wooden bridge elevated crossing
        x in 16..18 && y == 12 -> 4f
        // Ravenspire Bank raised foundation platform slab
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
    WorldTheme.LUMBRIDGE -> {
      when {
        // Castle foundation (North)
        y in 2..7 && x in 5..13 -> 12f
        // Swamp sunken areas (South)
        y >= 14 -> -6f
        else -> 0f
      }
    }
    WorldTheme.VARROCK -> {
      when {
        // Central fountain raised basin
        x in 8..10 && y in 8..10 -> 8f
        // South-east mine shaft excavation
        x >= 14 && y >= 14 -> -8f
        else -> 0f
      }
    }
    WorldTheme.FALADOR -> {
      when {
        // White Knight Castle foundation (North-West)
        x in 2..8 && y in 2..8 -> 12f
        else -> 0f
      }
    }
    WorldTheme.AL_KHARID -> {
      when {
        // Sand dunes natural rise
        y in 3..7 -> 4f
        // Palace gates foundation (East)
        x >= 13 && y in 8..12 -> 10f
        else -> 0f
      }
    }
    WorldTheme.CATHERBY -> {
      when {
        // Mountain slope to North
        y <= 3 -> 14f
        // Mistport Bank foundation
        x in 7..11 && y in 8..12 -> 8f
        // Ocean water sunken basin to South
        y >= 15 -> -12f
        // Wooden fishing pier
        x in 12..14 && y in 14..17 -> 2f
        else -> 0f
      }
    }
    WorldTheme.DRAYNOR_VILLAGE -> {
      when {
        // Willow pond sunken water bed
        x in 12..16 && y in 9..13 -> -10f
        // Blackmoss Bank raised stone floor
        x in 6..10 && y in 8..12 -> 8f
        // Market cobblestone square
        x in 8..12 && y in 13..16 -> 2f
        else -> 0f
      }
    }
    WorldTheme.KARAMJA -> {
      when {
        // Volcanic crags on North
        y in 2..5 && x in 2..8 -> 12f
        // Zandur Point pier extending south into tropical ocean
        x in 8..10 && y in 12..17 -> 3f
        // Tropical ocean water
        y >= 14 && (x < 8 || x > 10) -> -12f
        else -> 0f
      }
    }
    WorldTheme.ARDOUGNE -> {
      when {
        // Silverglade canal river cut
        x in 7..8 -> -12f
        // Grand stone canal bridge
        x in 6..9 && y in 11..13 -> 4f
        // Silverglade Market raised plaza
        x in 10..15 && y in 9..14 -> 6f
        // Royal Bank of Silverglade platform
        x in 11..15 && y in 4..8 -> 8f
        else -> 0f
      }
    }
    WorldTheme.GRIMJAW_LAIR -> 0f
  }
}

/**
 * Computes smooth continuous corner elevation with quintic smoothstep curve for realistic rolling 3D terrain meshes.
 */
fun getSmoothCornerElevation(theme: WorldTheme, cx: Float, cy: Float): Float {
  val ix = kotlin.math.floor(cx).toInt()
  val iy = kotlin.math.floor(cy).toInt()
  val fx = (cx - ix).coerceIn(0f, 1f)
  val fy = (cy - iy).coerceIn(0f, 1f)

  val x0 = ix.coerceIn(0, 18)
  val x1 = (ix + 1).coerceIn(0, 18)
  val y0 = iy.coerceIn(0, 18)
  val y1 = (iy + 1).coerceIn(0, 18)

  val e00 = getTileElevation(theme, x0, y0)
  val e10 = getTileElevation(theme, x1, y0)
  val e01 = getTileElevation(theme, x0, y1)
  val e11 = getTileElevation(theme, x1, y1)

  // Quintic smoothstep for smooth C2-continuous curvature across tile boundaries
  val sx = fx * fx * fx * (fx * (fx * 6f - 15f) + 10f)
  val sy = fy * fy * fy * (fy * (fy * 6f - 15f) + 10f)

  val topE = e00 * (1f - sx) + e10 * sx
  val botE = e01 * (1f - sx) + e11 * sx
  return topE * (1f - sy) + botE * sy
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

fun draw2d5BankBooth(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  scale: Float = 1.0f
) {
  scope.run {
    val s = scale
    val boothHeight = 28f * s
    // Mahogany base
    drawRect(
      color = Color(0xFF3E2723),
      topLeft = Offset(center.x - 14f * s, center.y - boothHeight),
      size = Size(28f * s, boothHeight)
    )
    drawRect(
      color = Color(0xFF1E100B),
      topLeft = Offset(center.x - 14f * s, center.y - boothHeight),
      size = Size(28f * s, boothHeight),
      style = Stroke(1.2f * s)
    )
    // Polished Oak Counter Top
    drawRect(
      color = Color(0xFF5D4037),
      topLeft = Offset(center.x - 16f * s, center.y - boothHeight - 4f * s),
      size = Size(32f * s, 6f * s)
    )
    // Brass Teller Security Grille / Bars
    for (i in -2..2) {
      drawLine(
        color = Color(0xFFFFD700),
        start = Offset(center.x + i * 5f * s, center.y - boothHeight - 4f * s),
        end = Offset(center.x + i * 5f * s, center.y - boothHeight - 20f * s),
        strokeWidth = 1.5f * s
      )
    }
    // Brass Top Rail
    drawLine(
      color = Color(0xFFFFD700),
      start = Offset(center.x - 13f * s, center.y - boothHeight - 20f * s),
      end = Offset(center.x + 13f * s, center.y - boothHeight - 20f * s),
      strokeWidth = 2f * s
    )
    // Banker ledger / gold coins on counter
    drawRect(color = Color(0xFFFFF9C4), topLeft = Offset(center.x - 6f * s, center.y - boothHeight - 3f * s), size = Size(6f * s, 4f * s))
    drawCircle(color = Color(0xFFFFD700), radius = 2f * s, center = Offset(center.x + 5f * s, center.y - boothHeight - 1f * s))
  }
}

fun draw2d5Furnace(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  scale: Float = 1.0f
) {
  scope.run {
    val s = scale
    val fHeight = 36f * s
    // Heavy Clay / Brick Kiln Body
    val kiln = Path().apply {
      moveTo(center.x - 16f * s, center.y + 4f * s)
      lineTo(center.x + 16f * s, center.y + 4f * s)
      lineTo(center.x + 12f * s, center.y - fHeight)
      lineTo(center.x - 12f * s, center.y - fHeight)
      close()
    }
    drawPath(kiln, color = Color(0xFF4E342E))
    drawPath(kiln, color = Color(0xFF2E1C14), style = Stroke(1.5f * s))

    // Chimney Stack
    drawRect(
      color = Color(0xFF3E2723),
      topLeft = Offset(center.x - 6f * s, center.y - fHeight - 14f * s),
      size = Size(12f * s, 14f * s)
    )

    // Glowing Molten Fire Hearth / Coals
    val hearth = Path().apply {
      moveTo(center.x - 8f * s, center.y)
      lineTo(center.x + 8f * s, center.y)
      lineTo(center.x + 6f * s, center.y - 14f * s)
      lineTo(center.x - 6f * s, center.y - 14f * s)
      close()
    }
    drawPath(hearth, color = Color(0xFFFF3D00))
    drawCircle(color = Color(0xFFFFEB3B), radius = 4f * s, center = Offset(center.x, center.y - 7f * s))

    // Smoke Particles rising from chimney
    val time = System.currentTimeMillis() * 0.003f
    for (i in 0..2) {
      val sy = (center.y - fHeight - 16f * s) - ((time * 15f + i * 8f) % 24f) * s
      val sx = center.x + sin(time + i) * 4f * s
      drawCircle(color = Color(0x66B0BEC5), radius = (3f + i * 1.5f) * s, center = Offset(sx, sy))
    }
  }
}

fun draw2d5Anvil(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  scale: Float = 1.0f
) {
  scope.run {
    val s = scale
    // Granite Block Base
    drawRect(
      color = Color(0xFF37474F),
      topLeft = Offset(center.x - 10f * s, center.y - 10f * s),
      size = Size(20f * s, 12f * s)
    )
    // Cast Iron Anvil
    val anvil = Path().apply {
      moveTo(center.x - 14f * s, center.y - 18f * s) // Horn
      lineTo(center.x + 12f * s, center.y - 18f * s) // Heel
      lineTo(center.x + 12f * s, center.y - 12f * s)
      lineTo(center.x + 6f * s, center.y - 10f * s)
      lineTo(center.x - 6f * s, center.y - 10f * s)
      lineTo(center.x - 14f * s, center.y - 14f * s)
      close()
    }
    drawPath(anvil, color = Color(0xFF212121))
    drawPath(anvil, color = Color(0xFF78909C), style = Stroke(1.2f * s))

    // Smithing Hammer resting on anvil
    drawLine(
      color = Color(0xFF8D6E63),
      start = Offset(center.x - 2f * s, center.y - 17f * s),
      end = Offset(center.x + 8f * s, center.y - 23f * s),
      strokeWidth = 2f * s
    )
    drawRect(
      color = Color(0xFFB0BEC5),
      topLeft = Offset(center.x + 6f * s, center.y - 26f * s),
      size = Size(5f * s, 6f * s)
    )
  }
}

fun draw2d5WaterFountain(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  scale: Float = 1.0f
) {
  scope.run {
    val s = scale
    // Stone Basin Outer Ring
    drawOval(
      color = Color(0xFF455A64),
      topLeft = Offset(center.x - 22f * s, center.y - 10f * s),
      size = Size(44f * s, 20f * s)
    )
    drawOval(
      color = Color(0xFFCFD8DC),
      topLeft = Offset(center.x - 22f * s, center.y - 10f * s),
      size = Size(44f * s, 20f * s),
      style = Stroke(2f * s)
    )
    // Water Pool
    drawOval(
      color = Color(0xFF0288D1),
      topLeft = Offset(center.x - 18f * s, center.y - 8f * s),
      size = Size(36f * s, 16f * s)
    )

    // Center Spire Pillar
    drawRect(
      color = Color(0xFF78909C),
      topLeft = Offset(center.x - 4f * s, center.y - 28f * s),
      size = Size(8f * s, 24f * s)
    )
    // Upper Tier Bowl
    drawOval(
      color = Color(0xFFB0BEC5),
      topLeft = Offset(center.x - 10f * s, center.y - 32f * s),
      size = Size(20f * s, 8f * s)
    )

    // Animated Water Jet Sprays
    val time = System.currentTimeMillis() * 0.005f
    for (i in 0..3) {
      val angle = time + i * 1.57f
      val jetX = center.x + cos(angle) * 12f * s
      val jetY = center.y - 2f * s + sin(angle) * 5f * s
      drawLine(
        color = Color(0xCCB3E5FC),
        start = Offset(center.x, center.y - 30f * s),
        end = Offset(jetX, jetY),
        strokeWidth = 1.5f * s
      )
    }
  }
}

fun draw2d5Altar(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  scale: Float = 1.0f
) {
  scope.run {
    val s = scale
    // Obsidian Pedestal
    drawRect(
      color = Color(0xFF1A120B),
      topLeft = Offset(center.x - 16f * s, center.y - 18f * s),
      size = Size(32f * s, 20f * s)
    )
    drawRect(
      color = Color(0xFF7B1FA2),
      topLeft = Offset(center.x - 16f * s, center.y - 18f * s),
      size = Size(32f * s, 20f * s),
      style = Stroke(1.5f * s)
    )
    // Chaos Rune Cloth Tabletop
    drawRect(
      color = Color(0xFF4A148C),
      topLeft = Offset(center.x - 18f * s, center.y - 22f * s),
      size = Size(36f * s, 6f * s)
    )
    // Glowing Demonic Rune Sigil
    drawCircle(color = Color(0xFFE040FB), radius = 4f * s, center = Offset(center.x, center.y - 10f * s))
    drawCircle(color = Color(0xFFFF80AB), radius = 2f * s, center = Offset(center.x, center.y - 10f * s))

    // Flanking Braziers
    for (dir in listOf(-1, 1)) {
      val bx = center.x + dir * 18f * s
      val by = center.y - 8f * s
      drawRect(color = Color(0xFF212121), topLeft = Offset(bx - 3f * s, by - 10f * s), size = Size(6f * s, 12f * s))
      drawCircle(color = Color(0xFFBA68C8), radius = 3.5f * s, center = Offset(bx, by - 12f * s))
    }
  }
}

fun draw2d5TeleportObelisk(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  scale: Float = 1.0f
) {
  scope.run {
    val s = scale
    // Obelisk Floor Platform
    drawOval(
      color = Color(0xFF263238),
      topLeft = Offset(center.x - 22f * s, center.y - 10f * s),
      size = Size(44f * s, 20f * s)
    )
    drawOval(
      color = Color(0xFF00E5FF),
      topLeft = Offset(center.x - 22f * s, center.y - 10f * s),
      size = Size(44f * s, 20f * s),
      style = Stroke(1.5f * s)
    )

    // 4 Arcane Pillar Pylons
    val pillarOffsets = listOf(
      Offset(-14f * s, -6f * s),
      Offset(14f * s, -6f * s),
      Offset(-10f * s, 4f * s),
      Offset(10f * s, 4f * s)
    )

    pillarOffsets.forEach { off ->
      val px = center.x + off.x
      val py = center.y + off.y
      val pH = 32f * s
      drawRect(
        color = Color(0xFF37474F),
        topLeft = Offset(px - 3f * s, py - pH),
        size = Size(6f * s, pH)
      )
      // Glowing Cyan Gem on top
      drawCircle(color = Color(0xFF00E5FF), radius = 3f * s, center = Offset(px, py - pH - 2f * s))
    }

    // Swirling Teleport Energy Vortex in center
    val time = System.currentTimeMillis() * 0.004f
    for (i in 0..2) {
      val r = (8f + sin(time + i * 2f) * 4f) * s
      drawCircle(
        color = Color(0x8800E5FF),
        radius = r,
        center = Offset(center.x, center.y - 2f * s),
        style = Stroke(1.2f * s)
      )
    }
  }
}

fun draw2d5SpiritTree(
  scope: androidx.compose.ui.graphics.drawscope.DrawScope,
  center: Offset,
  scale: Float = 1.0f
) {
  scope.run {
    val s = scale
    // Giant Ancient Trunk
    val trunk = Path().apply {
      moveTo(center.x - 16f * s, center.y + 12f * s)
      lineTo(center.x + 16f * s, center.y + 12f * s)
      lineTo(center.x + 10f * s, center.y - 30f * s)
      lineTo(center.x - 10f * s, center.y - 30f * s)
      close()
    }
    drawPath(trunk, color = Color(0xFF3E2723))
    drawPath(trunk, color = Color(0xFF1B0000), style = Stroke(2f * s))

    // Carved Ancient Wisdom Face on Trunk
    drawCircle(color = Color(0xFF1B0000), radius = 2f * s, center = Offset(center.x - 4f * s, center.y - 12f * s)) // Left eye
    drawCircle(color = Color(0xFF1B0000), radius = 2f * s, center = Offset(center.x + 4f * s, center.y - 12f * s)) // Right eye
    drawLine(color = Color(0xFF1B0000), start = Offset(center.x - 5f * s, center.y - 4f * s), end = Offset(center.x + 5f * s, center.y - 4f * s), strokeWidth = 2f * s)

    // Huge Emerald Canopy Spheres with swaying breeze
    val time = System.currentTimeMillis() * 0.002f
    val swayX = sin(time) * 3f * s
    drawCircle(color = Color(0xFF1B5E20), radius = 28f * s, center = Offset(center.x + swayX, center.y - 48f * s))
    drawCircle(color = Color(0xFF2E7D32), radius = 22f * s, center = Offset(center.x - 12f * s + swayX, center.y - 54f * s))
    drawCircle(color = Color(0xFF388E3C), radius = 20f * s, center = Offset(center.x + 12f * s + swayX, center.y - 52f * s))
    drawCircle(color = Color(0xFF4CAF50), radius = 14f * s, center = Offset(center.x + swayX, center.y - 64f * s))
  }
}

data class MarkedWorldTile(
  val x: Int,
  val y: Int,
  val color: Color = Color(0xFF00E5FF),
  val label: String? = null
)

/**
 * Interactive 2.5D Isometric Classic Tile-Grid World Canvas.
 * Features:
 * - Real 8-directional BFS tile pathfinding with diagonal corner-clipping rules.
 * - Smooth step-by-step character walking & running animations with True Tile synchronization.
 * - Plugin Path Markers (dots connecting the remaining steps) and Destination Box.
 * - 0.6s Game Tick Metronome (authentic Classic tick tracking).
 * - Animated Hitsplats (red damage splat, blue shield miss, yellow spec).
 * - "Choose Option" context menu on long-press/tap.
 * - Ground loot items with Plugin vertical loot beams.
 * - Translucent Ice Barrage freeze cubes.
 */
@Composable
fun TileWorldCanvas(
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
  markedTiles: List<MarkedWorldTile> = emptyList(),
  showTrueTile: Boolean = true,
  isCombatMode: Boolean = false,
  showOverheadCombatLevel: Boolean = true,
  activeEmote: String? = null,
  externalHitsplats: List<WorldHitsplat> = emptyList(),
  gameTick: Int = 0,
  isRunning: Boolean = true,
  runEnergy: Int = 100,
  initialPlayerX: Int? = null,
  initialPlayerY: Int? = null,
  onRunEnergyChanged: (Int) -> Unit = {},
  onTileClicked: (tileX: Int, tileY: Int) -> Unit = { _, _ -> },
  onEntityClicked: (WorldEntity) -> Unit = {},
  onRunToggle: (Boolean) -> Unit = {},
  onPlayerTileChanged: (tileX: Int, tileY: Int) -> Unit = { _, _ -> },
  onOpenContextMenu: ((tileX: Int, tileY: Int, entity: WorldEntity?) -> Unit)? = null,
  onPickupGroundItem: ((com.example.data.model.WorldGroundItem) -> Unit)? = null,
  onHoverAction: ((String) -> Unit)? = null,
  isGathering: Boolean = false,
  gatheringType: String = "",
  dangerTelegraphs: List<com.example.data.model.ActiveDangerTelegraph> = emptyList(),
  activePetId: String? = null,
  tutorialTargetTile: Pair<Int, Int>? = null,
  remotePlayers: List<com.example.multiplayer.RemotePlayer> = emptyList(),
  onInspectRemotePlayer: ((com.example.multiplayer.RemotePlayer) -> Unit)? = null,
  characterClass: String = "Warrior",
  characterGender: String = "Male"
) {
  val scope = rememberCoroutineScope()
  val context = androidx.compose.ui.platform.LocalContext.current

  val playerGlbMesh = remember(characterClass, characterGender) {
    val (primaryPath, fallbacks) = when {
      characterClass.equals("mage", ignoreCase = true) -> {
        if (characterGender.equals("male", ignoreCase = true)) {
          Pair("models/male_mage.glb", listOf("models/exportedmodel(5).glb", "models/mage.glb"))
        } else {
          Pair("models/female_mage.glb", listOf("models/exportedmodel(6).glb", "models/mage.glb"))
        }
      }
      characterClass.equals("ranger", ignoreCase = true) -> {
        if (characterGender.equals("male", ignoreCase = true)) {
          Pair("models/male_ranger.glb", listOf("models/exportedmodel(3).glb", "models/ranger.glb"))
        } else {
          Pair("models/female_ranger.glb", listOf("models/exportedmodel(4).glb", "models/ranger.glb"))
        }
      }
      characterGender.equals("female", ignoreCase = true) -> {
        Pair("models/female_warrior.glb", listOf("models/exportedmodel(2).glb", "models/female_knight.glb"))
      }
      else -> {
        Pair("models/warrior.glb", listOf("models/exportedmodel(1).glb", "models/herorigd.glb"))
      }
    }
    GlbMeshLoader.loadGlbFromAssetWithFallback(
      context = context,
      primaryPath = primaryPath,
      fallbackPaths = fallbacks,
      characterClass = characterClass,
      gender = characterGender
    )
  }

  // Authentic Realm Quest Map Grid Dimensions (19x19 tiles: 0..18)
  val gridRows = 19
  val gridCols = 19

  // Theme-specific initial spawn coordinates
  val spawnTile = remember(theme) {
    if (initialPlayerX != null && initialPlayerY != null && initialPlayerX >= 0 && initialPlayerY >= 0) {
      GridTile(initialPlayerX, initialPlayerY)
    } else {
      when (theme) {
        WorldTheme.STARTER_ISLE -> GridTile(9, 12)         // Starter Isle arrival crossroads
        WorldTheme.EDGEVILLE_WILDERNESS -> GridTile(9, 13) // Outside Ravenspire Bank on the cobblestone road
        WorldTheme.GRAND_EXCHANGE -> GridTile(9, 12)       // In front of the Central Grand Market trading counter
        WorldTheme.DOOM_LAIR -> GridTile(9, 14)            // Entrance south of the molten lava crossing
        WorldTheme.LUMBRIDGE -> GridTile(9, 10)            // Aethelgard courtyard
        WorldTheme.VARROCK -> GridTile(9, 12)              // Valtoria square in front of fountain
        WorldTheme.FALADOR -> GridTile(9, 11)              // Sunwatch garden path
        WorldTheme.AL_KHARID -> GridTile(8, 12)            // Qasir palace gates
        WorldTheme.CATHERBY -> GridTile(9, 11)             // Mistport seaside road in front of bank
        WorldTheme.DRAYNOR_VILLAGE -> GridTile(9, 12)      // Blackmoss Village square near market & bank
        WorldTheme.KARAMJA -> GridTile(9, 11)              // Zandur Point pier near customs officer
        WorldTheme.ARDOUGNE -> GridTile(9, 12)             // Silverglade market square near stalls & bank
        WorldTheme.GRIMJAW_LAIR -> GridTile(12, 21)        // Grimjaw's Lair entry floor
      }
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
  var pendingPickupItem by remember { mutableStateOf<com.example.data.model.WorldGroundItem?>(null) }

  // Movement & Animation States
  var isAttacking by remember { mutableStateOf(false) }
  var attackProgress by remember { mutableFloatStateOf(0f) }
  var walkCycle by remember { mutableFloatStateOf(0f) }
  var isMoving by remember { mutableStateOf(false) }

  // Visual Markers & Hitsplats
  val clickMarkers = remember { mutableStateListOf<ClickMarkerState>() }
  val floatingXps = remember { mutableStateListOf<FloatingXpDrop>() }
  // Pre-allocated object pools to eliminate dynamic garbage collection overhead
  val hitsplatPool = remember { List(40) { WorldHitsplat(damage = 0, tileX = 0f, tileY = 0f) } }
  val projectilePool = remember { List(20) { WorldProjectile() } }

  fun spawnPooledHitsplat(
    damage: Int,
    isMiss: Boolean,
    isSpec: Boolean,
    tileX: Float,
    tileY: Float,
    isPoison: Boolean = false,
    isHeal: Boolean = false,
    isPrayerBlocked: Boolean = false
  ) {
    val splat = hitsplatPool.find { !it.active } ?: hitsplatPool.random()
    splat.damage = damage
    splat.isMiss = isMiss
    splat.isSpec = isSpec
    splat.isPoison = isPoison
    splat.isHeal = isHeal
    splat.isPrayerBlocked = isPrayerBlocked
    splat.type = when {
      isPrayerBlocked -> HitsplatType.PRAYER_BLOCKED
      isHeal -> HitsplatType.HEAL
      isSpec -> HitsplatType.SPECIAL_CRIT
      isPoison -> HitsplatType.POISON
      damage == 0 || isMiss -> HitsplatType.MISS
      else -> HitsplatType.DAMAGE
    }
    splat.tileX = tileX
    splat.tileY = tileY
    splat.offsetX = Random.nextFloat() * 12f - 6f
    splat.startTime = System.currentTimeMillis()
    splat.id = System.nanoTime()
    splat.active = true
  }

  fun spawnPooledProjectile(
    startX: Float,
    startY: Float,
    targetX: Float,
    targetY: Float,
    emoji: String = "✨",
    durationMs: Long = 450L
  ) {
    val proj = projectilePool.find { !it.active } ?: projectilePool.random()
    proj.id = System.nanoTime()
    proj.startX = startX
    proj.startY = startY
    proj.targetX = targetX
    proj.targetY = targetY
    proj.currentX = startX
    proj.currentY = startY
    proj.progress = 0f
    proj.emoji = emoji
    proj.startTime = System.currentTimeMillis()
    proj.durationMs = durationMs
    proj.active = true
  }

  val textMeasurer = rememberTextMeasurer()
  var showOverheadCombatText by remember { mutableStateOf(true) }
  var isOverheadCombatLevelEnabled by remember { mutableStateOf(showOverheadCombatLevel) }

  // Sync external hitsplats passed from WorldScreen / Combat Engine
  LaunchedEffect(externalHitsplats.size) {
    if (externalHitsplats.isNotEmpty()) {
      externalHitsplats.forEach { extSplat ->
        // Check if already active in our pool to avoid double-spawning
        val alreadyActive = hitsplatPool.any { it.active && it.id == extSplat.id }
        if (!alreadyActive) {
          spawnPooledHitsplat(
            damage = extSplat.damage,
            isMiss = extSplat.isMiss,
            isSpec = extSplat.isSpec,
            tileX = extSplat.tileX,
            tileY = extSplat.tileY,
            isPoison = extSplat.isPoison,
            isHeal = extSplat.isHeal,
            isPrayerBlocked = extSplat.isPrayerBlocked
          )
        }
      }
    }
  }

  // Camera Pan, Zoom, Tilt & 360-Degree Orbital Controls (Classic Mobile Style)
  var cameraPanX by remember { mutableFloatStateOf(0f) }
  var cameraPanY by remember { mutableFloatStateOf(0f) }
  var cameraZoomScale by remember { mutableFloatStateOf(1.5f) } // 0.55f to 2.2f
  var cameraPerspective by remember { mutableStateOf(CameraPerspective.CLASSIC_25D) }
  var cameraTiltRatio by remember { mutableFloatStateOf(CameraPerspective.CLASSIC_25D.tiltRatio) }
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
        WorldTheme.STARTER_ISLE -> {
          add(GroundLootItem("coins", "Coins (25 GP)", tileX = 9, tileY = 13, isValuable = false))
          add(GroundLootItem("bronze_dagger", "Bronze Dagger", tileX = 4, tileY = 8, isValuable = false))
          add(GroundLootItem("raw_shrimp", "Raw Shrimp", tileX = 15, tileY = 14, isValuable = false))
        }
        WorldTheme.EDGEVILLE_WILDERNESS -> {
          add(GroundLootItem("coins", "Coins (150K)", tileX = 3, tileY = 5, isValuable = false))
          add(GroundLootItem("bones", "Dragon Bones", tileX = 6, tileY = 4, isValuable = false))
        }
        WorldTheme.GRAND_EXCHANGE -> {
          add(GroundLootItem("coins", "Coins (250K)", tileX = 5, tileY = 5, isValuable = false))
          add(GroundLootItem("scythe_drop", "Vanguard Helm", tileX = 6, tileY = 3, isValuable = true))
        }
        WorldTheme.DOOM_LAIR -> {
          add(GroundLootItem("doom_loot", "Infernal Shard", tileX = 7, tileY = 6, isValuable = true))
        }
        WorldTheme.LUMBRIDGE -> {
          add(GroundLootItem("coins", "Coins (500 GP)", tileX = 8, tileY = 12, isValuable = false))
          add(GroundLootItem("shrimp", "Raw Shrimp", tileX = 14, tileY = 14, isValuable = false))
        }
        WorldTheme.VARROCK -> {
          add(GroundLootItem("coins", "Coins (1000 GP)", tileX = 10, tileY = 10, isValuable = false))
          add(GroundLootItem("clay_ore", "Clay Ore", tileX = 15, tileY = 15, isValuable = false))
        }
        WorldTheme.FALADOR -> {
          add(GroundLootItem("coins", "Coins (2500 GP)", tileX = 4, tileY = 12, isValuable = false))
        }
        WorldTheme.AL_KHARID -> {
          add(GroundLootItem("coins", "Coins (1200 GP)", tileX = 11, tileY = 7, isValuable = false))
        }
        WorldTheme.CATHERBY -> {
          add(GroundLootItem("lobster", "Raw Lobster", tileX = 13, tileY = 15, isValuable = false))
          add(GroundLootItem("coins", "Coins (800 GP)", tileX = 8, tileY = 12, isValuable = false))
        }
        WorldTheme.DRAYNOR_VILLAGE -> {
          add(GroundLootItem("willow_logs", "Willow Logs", tileX = 14, tileY = 11, isValuable = false))
          add(GroundLootItem("coins", "Coins (600 GP)", tileX = 10, tileY = 14, isValuable = false))
        }
        WorldTheme.KARAMJA -> {
          add(GroundLootItem("banana", "Banana", tileX = 5, tileY = 12, isValuable = false))
          add(GroundLootItem("coins", "Coins (1500 GP)", tileX = 9, tileY = 10, isValuable = false))
        }
        WorldTheme.ARDOUGNE -> {
          add(GroundLootItem("silk", "Silk Bolt", tileX = 12, tileY = 11, isValuable = false))
          add(GroundLootItem("cake", "Slice of Cake", tileX = 14, tileY = 12, isValuable = false))
        }
        WorldTheme.GRIMJAW_LAIR -> {
          add(GroundLootItem("coins", "Coins (1,000 GP)", tileX = 12, tileY = 12, isValuable = false))
        }
      }
    }
  }



  // Smooth 60FPS Frame Ticker for immediate animation of walking, click markers & hitsplats
  val frameTicker = remember { mutableLongStateOf(0L) }
  LaunchedEffect(Unit) {
    while (true) {
      withFrameNanos { time ->
        frameTicker.longValue = time
      }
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
      if (entity.type in listOf("boss", "yew_tree", "dead_tree", "spirit_tree", "tree", "oak_tree", "manite_rock", "runite_rock", "coal_rock", "copper_rock", "tin_rock", "rock", "altar", "prayer_altar", "holy_altar", "bank_chest", "bank_booth", "bank", "furnace", "anvil", "water_fountain", "teleport_obelisk", "cooking_range", "training_gate")) {
        for (bx in 0 until entity.size) {
          for (by in 0 until entity.size) {
            set.add(GridTile(entity.tileX + bx, entity.tileY + by))
          }
        }
      }
    }

    // Zone environmental obstacles
    when (theme) {
      WorldTheme.STARTER_ISLE -> {
        // Wooden training fence surrounding Combat Training Pen (x in 3..7, y in 5..9)
        for (x in 3..7) {
          set.add(GridTile(x, 5)) // North fence
          if (x != 5) set.add(GridTile(x, 9)) // South fence except gate at (5, 9)
        }
        for (y in 6..8) {
          set.add(GridTile(3, y)) // West fence
          set.add(GridTile(7, y)) // East fence
        }
        // Island Ocean Water Border (all around the island except the departure pier at (9, 18))
        for (x in 0..18) {
          set.add(GridTile(x, 0))
          if (x != 9) set.add(GridTile(x, 18))
          set.add(GridTile(0, x))
          set.add(GridTile(18, x))
        }
        // Sunken deep fishing cove water
        for (x in 16..18) {
          for (y in 14..18) {
            set.add(GridTile(x, y))
          }
        }
      }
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
        // River stream on the east side (x in 17..18, y in 8..18) except bridge at y=12
        for (y in 8..18) {
          if (y != 12) {
            set.add(GridTile(17, y))
            set.add(GridTile(18, y))
          }
        }
        // Ravenspire perimeter fenceposts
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
      WorldTheme.CATHERBY -> {
        // Deep ocean water south of shore (y in 16..18 except pier at x in 12..14)
        for (y in 16..18) {
          for (x in 0..18) {
            if (!(x in 12..14 && y <= 17)) {
              set.add(GridTile(x, y))
            }
          }
        }
        // Northern mountain cliffs on north (y <= 2)
        for (y in 0..2) {
          for (x in 0..18) {
            set.add(GridTile(x, y))
          }
        }
      }
      WorldTheme.DRAYNOR_VILLAGE -> {
        // Willow pond deep water at x in 12..16, y in 9..12
        for (px in 12..16) {
          for (py in 9..12) {
            set.add(GridTile(px, py))
          }
        }
      }
      WorldTheme.KARAMJA -> {
        // Tropical ocean water at y >= 15 (except Zandur Point pier at x in 8..10)
        for (y in 15..18) {
          for (x in 0..18) {
            if (!(x in 8..10 && y <= 17)) {
              set.add(GridTile(x, y))
            }
          }
        }
      }
      WorldTheme.ARDOUGNE -> {
        // Silverglade canal river cut at x in 7..8 (except stone bridge at y in 11..13)
        for (y in 0..18) {
          if (y !in 11..13) {
            set.add(GridTile(7, y))
            set.add(GridTile(8, y))
          }
        }
      }
      WorldTheme.LUMBRIDGE -> {
        // Aethelgard Castle south perimeter walls (x in 5..13 at y=7 except open gate at x=9)
        for (x in 5..13) {
          if (x != 9) set.add(GridTile(x, 7))
        }
        // River Lumbedge along east side (x in 17..18, y in 8..18)
        for (y in 8..18) {
          set.add(GridTile(17, y))
          set.add(GridTile(18, y))
        }
      }
      WorldTheme.VARROCK, WorldTheme.FALADOR, WorldTheme.AL_KHARID, WorldTheme.GRIMJAW_LAIR -> {
        // Handled dynamically by entities block above
      }
    }
    set
  }

  // Attack Animation Trigger
  fun triggerAttackAnimation(targetEntity: WorldEntity?) {
    scope.launch {
      isAttacking = true
      com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.COMBAT_SWING)
      
      // Determine authentic combat spell/projectile emoji depending on theme
      val projEmoji = when (theme) {
        WorldTheme.GRAND_EXCHANGE -> "✨"
        WorldTheme.DOOM_LAIR -> "🔥"
        else -> "🏹"
      }

      if (targetEntity != null) {
        val startX = playerVisualX
        val startY = playerVisualY
        val targetX = targetEntity.tileX + (targetEntity.size - 1) / 2f
        val targetY = targetEntity.tileY + (targetEntity.size - 1) / 2f
        
        // Spawn pooled projectile asynchronously
        spawnPooledProjectile(startX, startY, targetX, targetY, emoji = projEmoji, durationMs = 380L)
      }

      val anim = Animatable(0f)
      anim.animateTo(1f, animationSpec = tween(400, easing = LinearEasing))
      attackProgress = anim.value

      // Trigger hitsplat precisely upon projectile impact
      if (targetEntity != null) {
        val hitDamage = if (Random.nextFloat() < 0.15f) 0 else Random.nextInt(18, 56)
        val isMiss = hitDamage == 0
        val isSpec = hitDamage > 45

        spawnPooledHitsplat(
          damage = hitDamage,
          isMiss = isMiss,
          isSpec = isSpec,
          tileX = targetEntity.tileX + (targetEntity.size - 1) / 2f,
          tileY = targetEntity.tileY + (targetEntity.size - 1) / 2f
        )
        if (isMiss) {
          com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.HIT_MISS)
        } else {
          com.example.util.SoundManager.playSound(com.example.util.SoundManager.SoundEffect.HIT_DAMAGE)
        }
      }

      delay(120)
      isAttacking = false
      attackProgress = 0f
    }
  }

  // Authentic Click-to-Navigate Movement Engine
  var movementTrigger by remember { mutableIntStateOf(0) }

  // Idle run energy regeneration: +1% every 3 ticks
  LaunchedEffect(gameTick) {
    if (runEnergy < 100 && gameTick % 3 == 0) {
      onRunEnergyChanged((runEnergy + 1).coerceAtMost(100))
    }
  }

  // Active step-by-step path navigation loop
  LaunchedEffect(movementTrigger) {
    while (plannedPath.isNotEmpty()) {
      isMoving = true

      // Speed resolution: 2 tiles when running, 1 when walking
      val maxSteps = if (isRunning && runEnergy > 0) 2 else 1
      val stepsToTake = plannedPath.take(maxSteps)

      if (stepsToTake.isNotEmpty()) {
        repeat(stepsToTake.size) {
          if (plannedPath.isNotEmpty()) plannedPath.removeAt(0)
        }

        val startX = playerVisualX
        val startY = playerVisualY
        val finalTile = stepsToTake.last()
        val targetX = finalTile.x.toFloat()
        val targetY = finalTile.y.toFloat()

        val dx = targetX - startX
        val dy = targetY - startY
        if (dx != 0f || dy != 0f) {
          facingAngleRad = atan2(dy, dx)
        }

        // Logical tile updates immediately on the tick (standard True Tile behavior)
        playerLogicalTile = finalTile

        // Smoothly interpolate visual presentation over the step duration
        val stepDurationMs = if (stepsToTake.size == 2) 200L else 320L
        val steps = 18
        val delayMs = stepDurationMs / steps
        for (step in 1..steps) {
          val t = step.toFloat() / steps.toFloat()
          playerVisualX = startX + dx * t
          playerVisualY = startY + dy * t
          walkCycle = (walkCycle + if (stepsToTake.size == 2) 0.24f else 0.16f) % 1.0f
          delay(delayMs)
        }
        playerVisualX = targetX
        playerVisualY = targetY

        // Drain run energy on tick (1 per tick spent running)
        if (stepsToTake.size == 2) {
          val newEnergy = (runEnergy - 1).coerceAtLeast(0)
          onRunEnergyChanged(newEnergy)
          if (newEnergy == 0) {
            onRunToggle(false)
          }
        }

        // Check if adjacent to pending interaction entity
        pendingInteraction?.let { entity ->
          val dist = Pathfinder.chebyshevDistance(finalTile, GridTile(entity.tileX, entity.tileY))
          if (dist <= 1) {
            plannedPath.clear()
            destinationTile = null
            triggerAttackAnimation(entity)
            onEntityClicked(entity)
            pendingInteraction = null
          }
        }

        // Check if stepped onto pending floor item tile
        pendingPickupItem?.let { gItem ->
          if (finalTile.x == gItem.tileX && finalTile.y == gItem.tileY) {
            plannedPath.clear()
            destinationTile = null
            onPickupGroundItem?.invoke(gItem)
            pendingPickupItem = null
          }
        }
      }
    }

    isMoving = false
    walkCycle = idleAnim.value
    destinationTile = null // Clear destination highlight once destination is reached!

    // If reached destination and still have pending interaction within range
    pendingInteraction?.let { entity ->
      val currentTile = GridTile(playerVisualX.roundToInt(), playerVisualY.roundToInt())
      val dist = Pathfinder.chebyshevDistance(currentTile, GridTile(entity.tileX, entity.tileY))
      if (dist <= 1) {
        triggerAttackAnimation(entity)
        onEntityClicked(entity)
        pendingInteraction = null
      }
    }

    // If reached destination on floor item tile, pick it up
    pendingPickupItem?.let { gItem ->
      val currentTile = GridTile(playerVisualX.roundToInt(), playerVisualY.roundToInt())
      if (currentTile.x == gItem.tileX && currentTile.y == gItem.tileY) {
        onPickupGroundItem?.invoke(gItem)
        pendingPickupItem = null
      }
    }
  }

  // Handle tile tap with Classic pathfinding
  fun handleTileTap(clickedTile: GridTile, isLongPress: Boolean, tapOffset: Offset) {
    // 0. Floor ground items resolution (check if clicked near a floor item or on its tile)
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

    var clickedGroundItem = activeGroundLoot.minByOrNull { gItem ->
      val gElev = getTileElevation(theme, gItem.tileX, gItem.tileY)
      val gPos = gridToScreen(gItem.tileX.toFloat(), gItem.tileY.toFloat(), gElev)
      val visualCenter = Offset(gPos.x, gPos.y - 20f * cameraZoomScale)
      (tapOffset - visualCenter).getDistance()
    }?.takeIf { gItem ->
      val gElev = getTileElevation(theme, gItem.tileX, gItem.tileY)
      val gPos = gridToScreen(gItem.tileX.toFloat(), gItem.tileY.toFloat(), gElev)
      val visualCenter = Offset(gPos.x, gPos.y - 20f * cameraZoomScale)
      (tapOffset - visualCenter).getDistance() <= (48f * cameraZoomScale)
    }

    if (clickedGroundItem == null) {
      clickedGroundItem = activeGroundLoot.filter { it.tileX == clickedTile.x && it.tileY == clickedTile.y }
        .maxByOrNull { it.valueCoins }
    }

    // Check if a remote player was clicked
    val clickedRemotePlayer = remotePlayers.minByOrNull { rp ->
      val rpElev = getTileElevation(theme, rp.tileX.toInt().coerceIn(0, 18), rp.tileY.toInt().coerceIn(0, 18))
      val rpCenter = gridToScreen(rp.tileX, rp.tileY, rpElev)
      val visualCenter = Offset(rpCenter.x, rpCenter.y - 18f * cameraZoomScale)
      (tapOffset - visualCenter).getDistance()
    }?.takeIf { rp ->
      val rpElev = getTileElevation(theme, rp.tileX.toInt().coerceIn(0, 18), rp.tileY.toInt().coerceIn(0, 18))
      val rpCenter = gridToScreen(rp.tileX, rp.tileY, rpElev)
      val visualCenter = Offset(rpCenter.x, rpCenter.y - 18f * cameraZoomScale)
      (tapOffset - visualCenter).getDistance() <= (32f * cameraZoomScale)
    }

    if (clickedRemotePlayer != null) {
      clickMarkers.add(ClickMarkerState(screenPos = tapOffset, isRed = true))
      onHoverAction?.invoke("Inspect ${clickedRemotePlayer.name} (Lvl ${clickedRemotePlayer.combatLevel})")
      onInspectRemotePlayer?.invoke(clickedRemotePlayer)
      return
    }

    // 1. Entity resolution: check by tile grid or 2.5D screen bounding box
    var clickedEntity = entities.find { entity ->
      clickedTile.x in entity.tileX until (entity.tileX + entity.size) &&
          clickedTile.y in entity.tileY until (entity.tileY + entity.size)
    }

    if (clickedEntity == null) {
      clickedEntity = entities.minByOrNull { entity ->
        val entityElev = getTileElevation(theme, entity.tileX, entity.tileY)
        val entityCenter = gridToScreen(
          entity.tileX + (entity.size - 1) / 2f,
          entity.tileY + (entity.size - 1) / 2f,
          entityElev
        )
        val visualCenter = Offset(entityCenter.x, entityCenter.y - 18f * cameraZoomScale)
        (tapOffset - visualCenter).getDistance()
      }?.takeIf { entity ->
        val entityElev = getTileElevation(theme, entity.tileX, entity.tileY)
        val entityCenter = gridToScreen(
          entity.tileX + (entity.size - 1) / 2f,
          entity.tileY + (entity.size - 1) / 2f,
          entityElev
        )
        val visualCenter = Offset(entityCenter.x, entityCenter.y - 18f * cameraZoomScale)
        (tapOffset - visualCenter).getDistance() <= (36f * cameraZoomScale * entity.size)
      }
    }

    if (isLongPress) {
      val targetTileX = clickedGroundItem?.tileX ?: clickedTile.x
      val targetTileY = clickedGroundItem?.tileY ?: clickedTile.y
      onOpenContextMenu?.invoke(targetTileX, targetTileY, clickedEntity)
      return
    }

    // 2. Handle Floor Item Pickup on Click
    val isGroundItemPriority = clickedGroundItem != null && (
      clickedEntity == null || run {
        val itemElev = getTileElevation(theme, clickedGroundItem.tileX, clickedGroundItem.tileY)
        val itemPos = gridToScreen(clickedGroundItem.tileX.toFloat(), clickedGroundItem.tileY.toFloat(), itemElev)
        val itemDist = (tapOffset - Offset(itemPos.x, itemPos.y - 20f * cameraZoomScale)).getDistance()
        
        val entElev = getTileElevation(theme, clickedEntity.tileX, clickedEntity.tileY)
        val entPos = gridToScreen(clickedEntity.tileX + (clickedEntity.size - 1) / 2f, clickedEntity.tileY + (clickedEntity.size - 1) / 2f, entElev)
        val entDist = (tapOffset - Offset(entPos.x, entPos.y - 18f * cameraZoomScale)).getDistance()
        itemDist <= entDist
      }
    )

    if (isGroundItemPriority && clickedGroundItem != null) {
      val currentStart = GridTile(playerVisualX.roundToInt(), playerVisualY.roundToInt())
      val isRed = true
      clickMarkers.add(ClickMarkerState(screenPos = tapOffset, isRed = isRed))
      onHoverAction?.invoke("Take ${clickedGroundItem.name}")

      if (currentStart.x == clickedGroundItem.tileX && currentStart.y == clickedGroundItem.tileY) {
        onPickupGroundItem?.invoke(clickedGroundItem)
        onTileClicked(clickedGroundItem.tileX, clickedGroundItem.tileY)
        pendingPickupItem = null
        pendingInteraction = null
        return
      }

      val path = Pathfinder.findPath(
        start = currentStart,
        target = GridTile(clickedGroundItem.tileX, clickedGroundItem.tileY),
        blockedTiles = blockedTiles,
        gridCols = gridCols,
        gridRows = gridRows
      )

      plannedPath.clear()
      plannedPath.addAll(path)
      destinationTile = GridTile(clickedGroundItem.tileX, clickedGroundItem.tileY)
      pendingPickupItem = clickedGroundItem
      pendingInteraction = null
      onTileClicked(clickedGroundItem.tileX, clickedGroundItem.tileY)
      movementTrigger++
      return
    }

    val isRed = clickedEntity != null
    clickMarkers.add(ClickMarkerState(screenPos = tapOffset, isRed = isRed))

    val currentStart = GridTile(playerVisualX.roundToInt(), playerVisualY.roundToInt())

    // Authentic Wilderness Ditch Hop (Row 10):
    // Tapping the ditch or crossing it hops the stone barrier
    if (theme == WorldTheme.EDGEVILLE_WILDERNESS && (clickedTile.y == 10 || (clickedEntity != null && clickedEntity.tileY == 10))) {
      onHoverAction?.invoke("Cross Wilderness ditch")
      val hopTargetY = if (playerLogicalTile.y >= 10) 9 else 11
      val hopTarget = GridTile(clickedTile.x.coerceIn(1, gridCols - 2), hopTargetY)
      val path = Pathfinder.findPath(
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
      pendingPickupItem = null
      onTileClicked(hopTarget.x, hopTarget.y)
      movementTrigger++
      return
    }

    if (clickedEntity != null) {
      if (clickedEntity.combatLevel > 0 || clickedEntity.type == "boss" || clickedEntity.type == "npc_combat") {
        onHoverAction?.invoke("Attack ${clickedEntity.name} (level: ${clickedEntity.combatLevel})")
      } else if (clickedEntity.name.contains("tree", ignoreCase = true)) {
        onHoverAction?.invoke("Chop down ${clickedEntity.name}")
      } else if (clickedEntity.name.contains("rock", ignoreCase = true) || clickedEntity.name.contains("ore", ignoreCase = true)) {
        onHoverAction?.invoke("Mine ${clickedEntity.name}")
      } else if (clickedEntity.name.contains("fish", ignoreCase = true) || clickedEntity.name.contains("spot", ignoreCase = true)) {
        onHoverAction?.invoke("Fish ${clickedEntity.name}")
      } else {
        onHoverAction?.invoke("Talk-to ${clickedEntity.name}")
      }

      // Find path to adjacent interaction tile
      val path = Pathfinder.findPath(
        start = currentStart,
        target = GridTile(clickedEntity.tileX, clickedEntity.tileY),
        blockedTiles = blockedTiles,
        gridCols = gridCols,
        gridRows = gridRows
      )

      plannedPath.clear()
      plannedPath.addAll(path)
      destinationTile = path.lastOrNull() ?: currentStart
      pendingInteraction = clickedEntity
      pendingPickupItem = null

      // If already adjacent, trigger immediately
      if (path.isEmpty() && Pathfinder.chebyshevDistance(currentStart, GridTile(clickedEntity.tileX, clickedEntity.tileY)) <= 1) {
        triggerAttackAnimation(clickedEntity)
        onEntityClicked(clickedEntity)
        pendingInteraction = null
      } else {
        movementTrigger++
      }
    } else {
      onHoverAction?.invoke("Walk here")
      // Walk to open ground tile
      val path = Pathfinder.findPath(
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
      pendingPickupItem = null
      onTileClicked(clickedTile.x, clickedTile.y)
      movementTrigger++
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
          awaitEachGesture {
            val down = awaitFirstDown(requireUnconsumed = false)
            val downPos = down.position
            val downTime = System.currentTimeMillis()
            var isDrag = false
            var totalPan = Offset.Zero
            val isSecondary = currentEvent.buttons.isSecondaryPressed

            do {
              val event = awaitPointerEvent()
              val pressedCount = event.changes.count { it.pressed }

              if (pressedCount >= 2) {
                // Multi-finger pinch-to-zoom and camera orbit
                isDrag = true
                val zoom = event.calculateZoom()
                if (zoom != 1f) {
                  cameraZoomScale = (cameraZoomScale * zoom).coerceIn(0.55f, 2.2f)
                }
                val pan = event.calculatePan()
                cameraYaw += pan.x * 0.006f
                cameraTiltRatio = (cameraTiltRatio - pan.y * 0.0008f).coerceIn(0.36f, 0.68f)
                event.changes.forEach { it.consume() }
              } else if (pressedCount == 1) {
                val pan = event.calculatePan()
                totalPan += pan
                if (totalPan.getDistance() > 16f) {
                  isDrag = true
                  cameraYaw += pan.x * 0.006f
                  cameraTiltRatio = (cameraTiltRatio - pan.y * 0.0008f).coerceIn(0.36f, 0.68f)
                  event.changes.forEach { it.consume() }
                }
              }
            } while (event.changes.any { it.pressed })

            val duration = System.currentTimeMillis() - downTime
            if (!isDrag && totalPan.getDistance() <= 16f) {
              if (duration >= 500 || isSecondary) {
                // Long press on mobile or Right click on PC
                val clickedTile = screenToGrid(downPos)
                handleTileTap(clickedTile, isLongPress = true, tapOffset = downPos)
              } else {
                // Single tap: Click to navigate!
                val clickedTile = screenToGrid(downPos)
                handleTileTap(clickedTile, isLongPress = false, tapOffset = downPos)
              }
            }
          }
        }
    ) {
      val canvasW = size.width
      val canvasH = size.height
      val currentFrame = frameTicker.longValue

      // Atmospheric environmental skybox / void background
      val bgGradient = when (theme) {
        WorldTheme.STARTER_ISLE -> Brush.verticalGradient(
          listOf(Color(0xFF0D253A), Color(0xFF1B4965), Color(0xFF0F3248))
        )
        WorldTheme.EDGEVILLE_WILDERNESS -> Brush.verticalGradient(
          listOf(Color(0xFF070E05), Color(0xFF111A0E), Color(0xFF090E07))
        )
        WorldTheme.GRAND_EXCHANGE -> Brush.verticalGradient(
          listOf(Color(0xFF101417), Color(0xFF1A2126), Color(0xFF0F1215))
        )
        WorldTheme.DOOM_LAIR -> Brush.verticalGradient(
          listOf(Color(0xFF180703), Color(0xFF2B0C05), Color(0xFF100401))
        )
        WorldTheme.LUMBRIDGE -> Brush.verticalGradient(
          listOf(Color(0xFF07120B), Color(0xFF10281A), Color(0xFF07120B))
        )
        WorldTheme.VARROCK -> Brush.verticalGradient(
          listOf(Color(0xFF171717), Color(0xFF292929), Color(0xFF171717))
        )
        WorldTheme.FALADOR -> Brush.verticalGradient(
          listOf(Color(0xFF0C191D), Color(0xFF1E3940), Color(0xFF0C191D))
        )
        WorldTheme.AL_KHARID -> Brush.verticalGradient(
          listOf(Color(0xFF261D0F), Color(0xFF4A3416), Color(0xFF261D0F))
        )
        WorldTheme.CATHERBY -> Brush.verticalGradient(
          listOf(Color(0xFF071F36), Color(0xFF0F3B66), Color(0xFF071F36))
        )
        WorldTheme.DRAYNOR_VILLAGE -> Brush.verticalGradient(
          listOf(Color(0xFF140E0A), Color(0xFF261912), Color(0xFF140E0A))
        )
        WorldTheme.KARAMJA -> Brush.verticalGradient(
          listOf(Color(0xFF061A14), Color(0xFF0E382B), Color(0xFF061A14))
        )
        WorldTheme.ARDOUGNE -> Brush.verticalGradient(
          listOf(Color(0xFF0C141C), Color(0xFF192533), Color(0xFF0C141C))
        )
        WorldTheme.GRIMJAW_LAIR -> Brush.verticalGradient(
          listOf(Color(0xFF140808), Color(0xFF281010), Color(0xFF140808))
        )
      }
      drawRect(brush = bgGradient)

      // Camera Frustum Visualization
      if (GlbDevShaderOverrides.showCameraFrustum) {
        drawRect(
          color = Color.Cyan,
          topLeft = Offset(20f, 20f),
          size = Size(canvasW - 40f, canvasH - 40f),
          style = Stroke(width = 5f)
        )
      }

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

      // 1. Draw Checkered & Multi-Shade Isometric Terrain Tiles with Medieval Fantasy Textures
      val grassShadePalette = listOf(
        Color(0xFF244816), // Deep mossy loam
        Color(0xFF35631E), // Rich medieval forest turf
        Color(0xFF4C8227), // Classic Eldara field green
        Color(0xFF65A132), // Sunlit meadow green
        Color(0xFF7EBF3F), // Bright blade green highlight
        Color(0xFF536E1D)  // Golden olive clover turf
      )

      val wildyShadePalette = listOf(
        Color(0xFF19130D),
        Color(0xFF261D15),
        Color(0xFF33271D),
        Color(0xFF423326),
        Color(0xFF524030)
      )

      val geStoneShadePalette = listOf(
        Color(0xFF2E2A25),
        Color(0xFF3B362F),
        Color(0xFF4B453D),
        Color(0xFF5B544B),
        Color(0xFF6D655A)
      )

      val doomShadePalette = listOf(
        Color(0xFF100705),
        Color(0xFF1D0E09),
        Color(0xFF2B160F),
        Color(0xFF3B1F16),
        Color(0xFF4E2A1E)
      )

      for (y in 0 until gridRows) {
        for (x in 0 until gridCols) {
          // Distance culling: Skip tiles far outside the camera viewport for maximum 60FPS performance
          if (kotlin.math.abs(x - playerVisualX) > 13f || kotlin.math.abs(y - playerVisualY) > 13f) continue

          // Smooth 3D corner elevations for seamless, continuous rolling terrain
          val elevN = getSmoothCornerElevation(theme, x - 0.5f, y - 0.5f)
          val elevE = getSmoothCornerElevation(theme, x + 0.5f, y - 0.5f)
          val elevS = getSmoothCornerElevation(theme, x + 0.5f, y + 0.5f)
          val elevW = getSmoothCornerElevation(theme, x - 0.5f, y + 0.5f)
          val elev = (elevN + elevE + elevS + elevW) / 4f

          val topPt = gridToScreen(x - 0.5f, y - 0.5f, elevN)
          val rightPt = gridToScreen(x + 0.5f, y - 0.5f, elevE)
          val bottomPt = gridToScreen(x + 0.5f, y + 0.5f, elevS)
          val leftPt = gridToScreen(x - 0.5f, y + 0.5f, elevW)
          val tileCenter = Offset(
            (topPt.x + rightPt.x + bottomPt.x + leftPt.x) / 4f,
            (topPt.y + rightPt.y + bottomPt.y + leftPt.y) / 4f
          )

          // 3D Directional Slope & Sunlight Factor
          val slopeX = (elevE + elevS) - (elevW + elevN)
          val slopeY = (elevS + elevW) - (elevN + elevE)
          val sunLightFactor = (1.0f - (slopeX * 0.024f + slopeY * 0.034f)).coerceIn(0.72f, 1.35f)

          // Deterministic noise hashes for consistent procedural variation
          val h1 = Math.abs((x * 73856093 xor y * 19349663 xor 0x5bd1e995))
          val h2 = Math.abs((x * 83492791 xor y * 49287611 xor 0x3a4b5c6d))
          val h3 = Math.abs((x * 297121507 xor y * 65537 xor 0x1f2e3d4c))

          // Checkerboard tile step for iconic Classic tile definition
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
          val southElev = if (y < gridRows - 1) (getSmoothCornerElevation(theme, x - 0.5f, y + 1.5f) + getSmoothCornerElevation(theme, x + 0.5f, y + 1.5f)) / 2f else 0f
          val eastElev = if (x < gridCols - 1) (getSmoothCornerElevation(theme, x + 1.5f, y - 0.5f) + getSmoothCornerElevation(theme, x + 1.5f, y + 0.5f)) / 2f else 0f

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
            // Pick smooth medieval grass shades
            val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % grassShadePalette.size
            val topIdx = (h2 + 2) % grassShadePalette.size
            val botIdx = (h3 + 4) % grassShadePalette.size

            val rawTop = grassShadePalette[topIdx]
            val rawMid = grassShadePalette[baseIdx]
            val rawBot = grassShadePalette[botIdx]

            val cTop = Color(
              red = (rawTop.red * sunLightFactor * 1.06f).coerceIn(0f, 1f),
              green = (rawTop.green * sunLightFactor * 1.06f).coerceIn(0f, 1f),
              blue = (rawTop.blue * sunLightFactor * 1.06f).coerceIn(0f, 1f),
              alpha = rawTop.alpha
            )
            val cMid = Color(
              red = (rawMid.red * sunLightFactor).coerceIn(0f, 1f),
              green = (rawMid.green * sunLightFactor).coerceIn(0f, 1f),
              blue = (rawMid.blue * sunLightFactor).coerceIn(0f, 1f),
              alpha = rawMid.alpha
            )
            val cBot = Color(
              red = (rawBot.red * sunLightFactor * 0.92f).coerceIn(0f, 1f),
              green = (rawBot.green * sunLightFactor * 0.92f).coerceIn(0f, 1f),
              blue = (rawBot.blue * sunLightFactor * 0.92f).coerceIn(0f, 1f),
              alpha = rawBot.alpha
            )

            // 1. Smooth multi-stop directional illumination gradient
            drawPath(
              path = diamond,
              brush = Brush.linearGradient(
                colors = listOf(cTop, cMid, cBot),
                start = topPt,
                end = bottomPt
              )
            )

            // 2. Soft polygon facets (smooth low-poly lighting)
            val westTriangle = Path().apply {
              moveTo(topPt.x, topPt.y)
              lineTo(leftPt.x, leftPt.y)
              lineTo(bottomPt.x, bottomPt.y)
              close()
            }
            drawPath(path = westTriangle, color = Color(0x12FFFFFF))

            // 3. Smooth organic meadow patches, blade tufts & medieval wildflowers
            val patchCount = 2 + (h1 % 3)
            for (p in 0 until patchCount) {
              val pHash = Math.abs((h1 * (p + 3) xor h2 * (p + 7)))
              val relX = ((pHash % 100) / 100f - 0.5f) * 0.58f
              val relY = (((pHash / 100) % 100) / 100f - 0.5f) * 0.58f
              val patchCenter = Offset(
                tileCenter.x + relX * (tileW / 2f),
                tileCenter.y + relY * (tileH / 2f)
              )
              val patchRadius = 2.6f + (pHash % 4) * 0.9f
              val patchShade = grassShadePalette[(baseIdx + p + 2) % grassShadePalette.size]

              // Smooth moss / turf patch
              drawCircle(
                color = patchShade.copy(alpha = 0.45f),
                radius = patchRadius,
                center = patchCenter
              )

              // Delicate medieval grass blade tufts
              if (p % 2 == 0) {
                drawLine(
                  color = Color(0x88A5D6A7),
                  start = patchCenter,
                  end = Offset(patchCenter.x - 2f, patchCenter.y - 4.5f),
                  strokeWidth = 1.2f,
                  cap = StrokeCap.Round
                )
                drawLine(
                  color = Color(0x882E7D32),
                  start = patchCenter,
                  end = Offset(patchCenter.x + 2.2f, patchCenter.y - 4.2f),
                  strokeWidth = 1.2f,
                  cap = StrokeCap.Round
                )
              }
            }

            // 4. Medieval Wildflowers & Clovers (Poppies, Buttercups, Heather, Daisies)
            if (h3 % 4 == 0) {
              val flowerX = tileCenter.x + (((h1 % 100) / 100f - 0.5f) * tileW * 0.4f)
              val flowerY = tileCenter.y + (((h2 % 100) / 100f - 0.5f) * tileH * 0.4f)
              val fCenter = Offset(flowerX, flowerY)
              val flowerType = h2 % 4

              when (flowerType) {
                0 -> {
                  // Crimson Poppy (Classic medieval meadow blossom)
                  drawCircle(color = Color(0xDDFF1744), radius = 2.2f, center = fCenter)
                  drawCircle(color = Color(0xFFFF8A80), radius = 1.1f, center = Offset(fCenter.x - 0.5f, fCenter.y - 0.5f))
                  drawCircle(color = Color(0xFF212121), radius = 0.7f, center = fCenter)
                }
                1 -> {
                  // Golden Buttercup
                  drawCircle(color = Color(0xEEFFD600), radius = 2.0f, center = fCenter)
                  drawCircle(color = Color(0xFFFFEA00), radius = 1.0f, center = fCenter)
                }
                2 -> {
                  // White Meadow Daisy
                  drawCircle(color = Color(0xEEFAFAFA), radius = 2.2f, center = fCenter)
                  drawCircle(color = Color(0xFFFFD600), radius = 1.0f, center = fCenter)
                }
                3 -> {
                  // Purple Heather / Bellflower
                  drawCircle(color = Color(0xDDAB47BC), radius = 1.9f, center = fCenter)
                  drawCircle(color = Color(0xFFCE93D8), radius = 0.9f, center = fCenter)
                }
              }
            }

          } else if (isWildyTile) {
            // Authentic Deep Wilderness Terrain (Craggy volcanic ash & scorched loam)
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
              drawPath(path = diamond, color = Color(0x40000000))
            }

            // Craggy ground cracks & ash stippling
            if (h1 % 3 == 0) {
              val crackEnd = Offset(
                tileCenter.x + ((h1 % 11) - 5) * (tileW / 24f),
                tileCenter.y + ((h2 % 9) - 4) * (tileH / 20f)
              )
              drawLine(color = Color(0x660A0705), start = tileCenter, end = crackEnd, strokeWidth = 1.3f)
              if (y <= 4 && h2 % 2 == 0) {
                // Faint glowing magma fissure in deep wildy
                drawLine(color = Color(0x99FF5722), start = tileCenter, end = crackEnd, strokeWidth = 0.8f)
              }
            }

          } else if (isDitchTile) {
            // Authentic Wilderness Ditch: Medieval carved stone trench
            drawPath(path = diamond, color = Color(0xFF332B23))
            // Recessed trench shadow
            val trenchPath = Path().apply {
              moveTo(leftPt.x + tileW * 0.15f, tileCenter.y)
              lineTo(tileCenter.x, topPt.y + tileH * 0.25f)
              lineTo(rightPt.x - tileW * 0.15f, tileCenter.y)
              lineTo(tileCenter.x, bottomPt.y - tileH * 0.25f)
              close()
            }
            drawPath(path = trenchPath, color = Color(0xFF140E0A))
            // Stone curb lip highlight
            drawLine(
              color = Color(0x44FFFFFF),
              start = Offset(leftPt.x + tileW * 0.15f, tileCenter.y - 1f),
              end = Offset(rightPt.x - tileW * 0.15f, tileCenter.y - 1f),
              strokeWidth = 1.2f
            )
            // Red warning skull marker line along the north ditch curb
            drawLine(
              color = Color(0xCCFF1744),
              start = Offset(leftPt.x + tileW * 0.1f, tileCenter.y - 2f),
              end = Offset(rightPt.x - tileW * 0.1f, tileCenter.y - 2f),
              strokeWidth = 1.6f
            )
            // Wooden warning post with skull every 3 tiles
            if (x % 3 == 0) {
              drawCircle(color = Color(0xFFEEEEEE), radius = 2.5f, center = Offset(tileCenter.x, tileCenter.y - 8f))
              drawLine(color = Color(0xFF4E342E), start = Offset(tileCenter.x, tileCenter.y - 8f), end = tileCenter, strokeWidth = 1.5f)
            }

          } else if (isWaterTile) {
            // River Lum: Smooth crystalline water with animated waves and specular ripples
            val wavePhase = (fluidAnim.value * 6.283f + x * 0.9f + y * 0.6f).toFloat()
            val waveOffset = kotlin.math.sin(wavePhase) * (tileH * 0.11f)
            drawPath(
              path = diamond,
              brush = Brush.verticalGradient(
                listOf(Color(0xFF0A3C72), Color(0xFF1565C0), Color(0xFF1E88E5), Color(0xFF29B6F6)),
                startY = topPt.y,
                endY = bottomPt.y
              )
            )
            // Shimmering specular wave highlights
            drawLine(
              color = Color(0x99B3E5FC),
              start = Offset(leftPt.x + tileW * 0.2f, tileCenter.y + waveOffset),
              end = Offset(rightPt.x - tileW * 0.2f, tileCenter.y + waveOffset),
              strokeWidth = 1.4f,
              cap = StrokeCap.Round
            )
            drawLine(
              color = Color(0x55E1F5FE),
              start = Offset(leftPt.x + tileW * 0.35f, tileCenter.y + waveOffset - 2f),
              end = Offset(rightPt.x - tileW * 0.35f, tileCenter.y + waveOffset - 2f),
              strokeWidth = 1.0f,
              cap = StrokeCap.Round
            )

          } else if (isBridgeTile) {
            // Medieval timber bridge crossing River Lum
            drawPath(path = diamond, color = Color(0xFF4E342E))
            drawLine(color = Color(0xFF2E1C14), start = topPt, end = bottomPt, strokeWidth = 2f)
            drawLine(color = Color(0xFF2E1C14), start = leftPt, end = rightPt, strokeWidth = 1.5f)
            // Wood plank grain
            drawLine(color = Color(0x33FFFFFF), start = Offset(topPt.x, topPt.y + 2f), end = Offset(bottomPt.x, bottomPt.y + 2f), strokeWidth = 1f)

          } else if (isBankFloor) {
            // Ravenspire Bank: Polished medieval oak parquet timber floor
            val woodBase = if (isCheckerEven) Color(0xFF5D4037) else Color(0xFF4E342E)
            drawPath(
              path = diamond,
              brush = Brush.linearGradient(
                colors = listOf(woodBase.copy(alpha = 0.95f), woodBase, woodBase.copy(red = woodBase.red * 0.85f)),
                start = topPt,
                end = bottomPt
              )
            )
            // Tongue & groove plank seams
            val p1Start = Offset(leftPt.x + tileW * 0.25f, topPt.y + tileH * 0.25f)
            val p1End = Offset(leftPt.x + tileW * 0.75f, bottomPt.y - tileH * 0.25f)
            drawLine(color = Color(0xFF2A170F), start = p1Start, end = p1End, strokeWidth = 1.1f)
            drawLine(color = Color(0x22FFFFFF), start = Offset(p1Start.x, p1Start.y - 1f), end = Offset(p1End.x, p1End.y - 1f), strokeWidth = 0.8f)
            // Brass corner nail heads
            drawCircle(color = Color(0xFFFFD54F), radius = 1.2f, center = Offset(tileCenter.x - 4f, tileCenter.y - 2f))
            drawCircle(color = Color(0xFFFFD54F), radius = 1.2f, center = Offset(tileCenter.x + 4f, tileCenter.y + 2f))

          } else if (isCobbleRoad) {
            // Hand-hewn medieval cobblestone road: Interlocking rounded stone pavers with mossy joints
            val roadBase = if (isCheckerEven) Color(0xFF5A5247) else Color(0xFF4C453C)
            drawPath(path = diamond, color = roadBase)

            // Distinct rounded cobblestone pavers
            val cobbleOffsets = listOf(
              Triple(-tileW * 0.20f, -tileH * 0.12f, 4.2f),
              Triple(tileW * 0.18f, -tileH * 0.16f, 3.8f),
              Triple(-tileW * 0.05f, tileH * 0.05f, 4.5f),
              Triple(-tileW * 0.22f, tileH * 0.18f, 3.6f),
              Triple(tileW * 0.20f, tileH * 0.15f, 4.0f)
            )

            for ((ox, oy, rad) in cobbleOffsets) {
              val stonePos = Offset(tileCenter.x + ox, tileCenter.y + oy)
              // Stone body
              drawCircle(
                brush = Brush.radialGradient(
                  colors = listOf(Color(0xFF7A7062), Color(0xFF524A3F), Color(0xFF38322A)),
                  center = Offset(stonePos.x - 1f, stonePos.y - 1f),
                  radius = rad * 1.3f
                ),
                radius = rad,
                center = stonePos
              )
              // Top sunlit specular highlight
              drawCircle(
                color = Color(0x33FFFFFF),
                radius = rad * 0.45f,
                center = Offset(stonePos.x - rad * 0.25f, stonePos.y - rad * 0.25f)
              )
            }
            // Mossy joints in mortar
            if (h1 % 2 == 0) {
              drawCircle(color = Color(0x444CAF50), radius = 2.0f, center = Offset(tileCenter.x + 2f, tileCenter.y - 3f))
            }

          } else if (isFurnaceFloor) {
            // Furnace & Smithy floor flagstones
            drawPath(path = diamond, color = Color(0xFF38322B))
            // Soot and ember stippling
            drawCircle(color = Color(0x33000000), radius = 3.5f, center = tileCenter)
            if (h1 % 2 == 0) {
              drawCircle(color = Color(0x55FF5722), radius = 1.5f, center = Offset(tileCenter.x - 2f, tileCenter.y + 1f))
            }

          } else if (theme == WorldTheme.STARTER_ISLE) {
            val isWaterBorder = x == 0 || x == 18 || y == 0 || y == 18 || (x in 15..18 && y in 14..18)
            val isBeachSand = (x == 1 || x == 17 || y == 1 || y == 17) && !isWaterBorder
            val isCobbleRoad = (x == 9 && y in 8..17) || (y == 12 && x in 5..14)
            val isChapelBankFloor = y in 3..8 && x in 8..14
            val isMiningPit = x in 2..6 && y in 13..17
            val isSmithingYard = x in 3..7 && y in 10..12
            val isCombatEnclosure = x in 3..7 && y in 5..9
            val isWoodcuttingClearing = x in 12..16 && y in 10..13

            when {
              isWaterBorder -> {
                val waterBase = if (isCheckerEven) Color(0xFF1E5D88) else Color(0xFF16476B)
                drawPath(path = diamond, color = waterBase)
                val waveOffset = (kotlin.math.sin(System.currentTimeMillis() / 320.0 + x * 1.5 + y) * 3f).toFloat()
                drawCircle(color = Color(0x3380DEEA), radius = 3.5f + (waveOffset * 0.5f), center = Offset(tileCenter.x + waveOffset, tileCenter.y))
              }
              isCobbleRoad -> {
                val pathBase = if (isCheckerEven) Color(0xFF8D8374) else Color(0xFF7A7163)
                drawPath(path = diamond, color = pathBase)
                drawPath(path = diamond, color = Color(0x22FFFFFF), style = Stroke(width = 0.8f))
              }
              isBeachSand -> {
                val sandBase = if (isCheckerEven) Color(0xFFD4C28D) else Color(0xFFC5B481)
                drawPath(path = diamond, color = sandBase)
                drawCircle(color = Color(0x18000000), radius = 2f, center = tileCenter)
              }
              isChapelBankFloor -> {
                val stoneBase = if (isCheckerEven) Color(0xFF6B645A) else Color(0xFF5A544C)
                drawPath(path = diamond, color = stoneBase)
                drawPath(path = diamond, color = Color(0x1EFFFFFF), style = Stroke(width = 1.0f))
              }
              isMiningPit -> {
                val mineBase = if (isCheckerEven) Color(0xFF38322B) else Color(0xFF2C2721)
                drawPath(path = diamond, color = mineBase)
                drawCircle(color = Color(0x335D4037), radius = 2.5f, center = tileCenter)
              }
              isSmithingYard -> {
                val smithBase = if (isCheckerEven) Color(0xFF48413B) else Color(0xFF3C3631)
                drawPath(path = diamond, color = smithBase)
                drawCircle(color = Color(0x22FF7043), radius = 2f, center = tileCenter)
              }
              isCombatEnclosure -> {
                val dirtBase = if (isCheckerEven) Color(0xFF6B543D) else Color(0xFF5E4934)
                drawPath(path = diamond, color = dirtBase)
                drawCircle(color = Color(0x18000000), radius = 3f, center = tileCenter)
              }
              isWoodcuttingClearing -> {
                val lushBase = if (isCheckerEven) Color(0xFF2E6325) else Color(0xFF25521E)
                drawPath(path = diamond, color = lushBase)
                val sway = (kotlin.math.sin(System.currentTimeMillis() / 400.0 + x) * 1.5f).toFloat()
                drawCircle(color = Color(0x3381C784), radius = 2f, center = Offset(tileCenter.x + sway, tileCenter.y - 1f))
              }
              else -> {
                val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % grassShadePalette.size
                drawPath(path = diamond, color = grassShadePalette[baseIdx])
              }
            }

          } else if (theme == WorldTheme.LUMBRIDGE) {
            val isCastleFloor = y in 2..8 && x in 5..13
            val isCourtyardCobble = (x == 9 && y in 8..16) || (y == 11 && x in 4..15)
            val isRiverLum = x in 17..18 && y in 8..18
            val isWillowSwamp = y >= 14 && x <= 8

            when {
              isCastleFloor -> {
                val stoneBase = if (isCheckerEven) Color(0xFF5A544C) else Color(0xFF4C4740)
                drawPath(path = diamond, color = stoneBase)
                drawPath(path = diamond, color = Color(0x1EFFFFFF), style = Stroke(width = 1.0f))
              }
              isRiverLum -> {
                val waterBase = if (isCheckerEven) Color(0xFF1E465D) else Color(0xFF16374A)
                drawPath(path = diamond, color = waterBase)
                val waveOffset = (kotlin.math.sin(System.currentTimeMillis() / 320.0 + x * 1.5 + y) * 3f).toFloat()
                drawCircle(color = Color(0x3380DEEA), radius = 3.5f + (waveOffset * 0.5f), center = Offset(tileCenter.x + waveOffset, tileCenter.y))
              }
              isCourtyardCobble -> {
                val pathBase = if (isCheckerEven) Color(0xFF756C60) else Color(0xFF665E53)
                drawPath(path = diamond, color = pathBase)
                drawPath(path = diamond, color = Color(0x22FFFFFF), style = Stroke(width = 0.8f))
              }
              isWillowSwamp -> {
                val swampBase = if (isCheckerEven) Color(0xFF2C3E20) else Color(0xFF233319)
                drawPath(path = diamond, color = swampBase)
                drawCircle(color = Color(0x332E7D32), radius = 2.5f, center = tileCenter)
              }
              else -> {
                val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % grassShadePalette.size
                drawPath(path = diamond, color = grassShadePalette[baseIdx])
              }
            }

          } else if (theme == WorldTheme.VARROCK) {
            val isFountainHub = x in 8..10 && y in 8..10
            val isMineShaft = x >= 14 && y >= 14
            if (isFountainHub) {
              val hubBase = if (isCheckerEven) Color(0xFF3B362F) else Color(0xFF2E2A25)
              drawPath(path = diamond, color = hubBase)
              drawPath(path = diamond, color = Color(0x33FFD700), style = Stroke(width = 1.2f))
            } else if (isMineShaft) {
              val mineBase = if (isCheckerEven) Color(0xFF28231E) else Color(0xFF1C1814)
              drawPath(path = diamond, color = mineBase)
              drawCircle(color = Color(0x44000000), radius = 3.5f, center = tileCenter)
            } else {
              val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % geStoneShadePalette.size
              drawPath(path = diamond, color = geStoneShadePalette[baseIdx])
            }

          } else if (theme == WorldTheme.FALADOR) {
            val isCastleFoundation = x in 2..8 && y in 2..8
            if (isCastleFoundation) {
              val whiteBase = if (isCheckerEven) Color(0xFFEFEFEF) else Color(0xFFE2E2E2)
              drawPath(path = diamond, color = whiteBase)
              drawPath(path = diamond, color = Color(0x1F000000), style = Stroke(width = 1.0f))
            } else {
              val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % grassShadePalette.size
              drawPath(path = diamond, color = grassShadePalette[baseIdx])
            }

          } else if (theme == WorldTheme.AL_KHARID) {
            val isPalaceGate = x >= 13 && y in 8..12
            if (isPalaceGate) {
              val gateBase = if (isCheckerEven) Color(0xFF7A6146) else Color(0xFF6B533A)
              drawPath(path = diamond, color = gateBase)
            } else {
              val sandColor = if (isCheckerEven) Color(0xFFD3A261) else Color(0xFFC59251)
              drawPath(path = diamond, color = sandColor)
              if (h1 % 4 == 0) {
                drawLine(
                  color = Color(0x22000000),
                  start = Offset(tileCenter.x - 4f, tileCenter.y - 2f),
                  end = Offset(tileCenter.x + 4f, tileCenter.y + 2f),
                  strokeWidth = 1f
                )
              }
            }

          } else if (theme == WorldTheme.GRAND_EXCHANGE) {
            val distFromCenter = kotlin.math.sqrt(((x - 9) * (x - 9) + (y - 9) * (y - 9)).toFloat())
            val isCenterHub = distFromCenter <= 3.8f
            val isGardenGrass = (x in 2..6 && y in 2..6) || (x in 12..16 && y in 12..16)

            if (isGardenGrass) {
              drawPath(path = diamond, color = Color(0xFF335B19))
              drawCircle(color = Color(0xFF4D7E24), radius = 2f, center = tileCenter)
            } else if (isCenterHub) {
              // Concentric polished marble hub ring with gilded filigree
              val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % geStoneShadePalette.size
              drawPath(
                path = diamond,
                brush = Brush.radialGradient(
                  colors = listOf(geStoneShadePalette[baseIdx], geStoneShadePalette[baseIdx].copy(red = geStoneShadePalette[baseIdx].red * 0.88f)),
                  center = tileCenter,
                  radius = tileW * 0.5f
                )
              )
              // Golden brass inlay rim on perimeter ring
              if (distFromCenter in 3.0f..3.8f) {
                drawPath(path = diamond, color = Color(0xDDFFD700), style = Stroke(width = 1.6f))
              }
            } else {
              val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % geStoneShadePalette.size
              drawPath(path = diamond, color = geStoneShadePalette[baseIdx])
              drawPath(path = diamond, color = Color(0x22FFFFFF), style = Stroke(width = 1.0f))
            }

          } else if (theme == WorldTheme.CATHERBY) {
            val isOceanWater = y >= 15 && !(x in 12..14 && y <= 17)
            val isPier = x in 12..14 && y in 14..17
            val isSandBeach = y in 12..14
            val isBankFloor = x in 7..11 && y in 8..11
            val isMountainWall = y <= 3

            if (isOceanWater) {
              val wavePhase = (fluidAnim.value * 6.283f + x * 0.8f + y * 0.6f).toFloat()
              val waveOffset = kotlin.math.sin(wavePhase) * (tileH * 0.12f)
              drawPath(
                path = diamond,
                brush = Brush.verticalGradient(
                  listOf(Color(0xFF0D47A1), Color(0xFF1976D2), Color(0xFF0288D1), Color(0xFF26C6DA)),
                  startY = topPt.y,
                  endY = bottomPt.y
                )
              )
              // White sea foam & wave crests
              drawLine(
                color = Color(0xDDFFFFFF),
                start = Offset(leftPt.x + tileW * 0.2f, tileCenter.y + waveOffset),
                end = Offset(rightPt.x - tileW * 0.2f, tileCenter.y + waveOffset),
                strokeWidth = 1.6f,
                cap = StrokeCap.Round
              )
            } else if (isPier) {
              drawPath(path = diamond, color = Color(0xFF5D4037))
              drawLine(color = Color(0xFF3E2723), start = topPt, end = bottomPt, strokeWidth = 2f)
              drawLine(color = Color(0x33FFFFFF), start = leftPt, end = rightPt, strokeWidth = 1f)
            } else if (isSandBeach) {
              val sandColor = if (isCheckerEven) Color(0xFFE8C382) else Color(0xFFDBB572)
              drawPath(path = diamond, color = sandColor)
              // Driftwood & sea shells
              if (h1 % 3 == 0) {
                drawCircle(color = Color(0xFFFFFFFF), radius = 1.8f, center = Offset(tileCenter.x + 2f, tileCenter.y - 1f))
              }
            } else if (isBankFloor) {
              val bankBase = if (isCheckerEven) Color(0xFF6D4C41) else Color(0xFF5D4037)
              drawPath(path = diamond, color = bankBase)
              drawPath(path = diamond, color = Color(0x22FFD54F), style = Stroke(1.0f))
            } else if (isMountainWall) {
              val mtnBase = if (isCheckerEven) Color(0xFF546E7A) else Color(0xFF455A64)
              drawPath(path = diamond, color = mtnBase)
              drawLine(color = Color(0xFF263238), start = leftPt, end = rightPt, strokeWidth = 1.5f)
            } else {
              val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % grassShadePalette.size
              drawPath(path = diamond, color = grassShadePalette[baseIdx])
            }

          } else if (theme == WorldTheme.DRAYNOR_VILLAGE) {
            val isWillowPond = x in 12..16 && y in 9..13
            val isBankFloor = x in 6..10 && y in 8..12
            val isMarketSquare = x in 8..12 && y in 13..16

            if (isWillowPond) {
              // Murky pond with floating green lily pads
              drawPath(
                path = diamond,
                brush = Brush.verticalGradient(
                  listOf(Color(0xFF1B3B2B), Color(0xFF0F2B1D), Color(0xFF0A1F14)),
                  startY = topPt.y,
                  endY = bottomPt.y
                )
              )
              // Floating lily pads
              drawCircle(color = Color(0xFF4CAF50), radius = 3.2f, center = Offset(tileCenter.x - 2f, tileCenter.y - 1f))
              drawCircle(color = Color(0xFFFF80AB), radius = 1.2f, center = Offset(tileCenter.x - 2f, tileCenter.y - 1f))
            } else if (isBankFloor) {
              val bankBase = if (isCheckerEven) Color(0xFF3E2723) else Color(0xFF2E1C14)
              drawPath(path = diamond, color = bankBase)
              drawCircle(color = Color(0xFFFFD54F), radius = 1.0f, center = tileCenter)
            } else if (isMarketSquare) {
              val cobbleBase = if (isCheckerEven) Color(0xFF423B32) else Color(0xFF352F27)
              drawPath(path = diamond, color = cobbleBase)
              drawPath(path = diamond, color = Color(0x1F000000), style = Stroke(1.0f))
            } else {
              // Autumnal dark soil with scattered fallen leaves
              val autumnLoam = if (isCheckerEven) Color(0xFF3E3123) else Color(0xFF33271A)
              drawPath(path = diamond, color = autumnLoam)
              // Fallen autumn leaves (Orange, Gold, Crimson)
              if (h1 % 2 == 0) {
                val leafColor = when (h2 % 3) {
                  0 -> Color(0xFFE65100) // Deep Orange
                  1 -> Color(0xFFFFB300) // Amber Gold
                  else -> Color(0xFFC62828) // Crimson Red
                }
                drawOval(
                  color = leafColor,
                  topLeft = Offset(tileCenter.x + (h1 % 6 - 3), tileCenter.y + (h2 % 4 - 2)),
                  size = Size(3.5f, 2.0f)
                )
              }
            }

          } else if (theme == WorldTheme.KARAMJA) {
            val isTropicalOcean = y >= 14 && (x < 8 || x > 10)
            val isMusaPier = x in 8..10 && y in 12..17
            val isVolcanicRock = y in 2..5 && x in 2..8
            val isBeachShore = y in 12..13

            if (isTropicalOcean) {
              drawPath(
                path = diamond,
                brush = Brush.verticalGradient(
                  listOf(Color(0xFF00695C), Color(0xFF00897B), Color(0xFF26A69A), Color(0xFF80CBC4)),
                  startY = topPt.y,
                  endY = bottomPt.y
                )
              )
              drawLine(
                color = Color(0xAAFFFFFF),
                start = Offset(leftPt.x + tileW * 0.25f, tileCenter.y),
                end = Offset(rightPt.x - tileW * 0.25f, tileCenter.y),
                strokeWidth = 1.2f
              )
            } else if (isMusaPier) {
              drawPath(path = diamond, color = Color(0xFF4E342E))
              drawLine(color = Color(0xFF2E1C14), start = topPt, end = bottomPt, strokeWidth = 2f)
            } else if (isBeachShore) {
              val sandColor = if (isCheckerEven) Color(0xFFE0BB6B) else Color(0xFFD4AC55)
              drawPath(path = diamond, color = sandColor)
            } else if (isVolcanicRock) {
              val basaltColor = if (isCheckerEven) Color(0xFF262626) else Color(0xFF1E1E1E)
              drawPath(path = diamond, color = basaltColor)
              if (h1 % 3 == 0) {
                drawLine(color = Color(0xFF757575), start = leftPt, end = rightPt, strokeWidth = 1f)
              }
            } else {
              // Deep tropical jungle turf with broad palm frond motifs
              val jungleGreen = if (isCheckerEven) Color(0xFF1B4D1F) else Color(0xFF143D17)
              drawPath(path = diamond, color = jungleGreen)
              // Broad jungle palm leaf fronds
              if (h1 % 2 == 0) {
                val fX = tileCenter.x + (h1 % 7 - 3)
                val fY = tileCenter.y + (h2 % 5 - 2)
                drawOval(
                  color = Color(0xFF2E7D32),
                  topLeft = Offset(fX - 4f, fY - 2f),
                  size = Size(8f, 4f)
                )
              }
              // Tropical Hibiscus flower
              if (h3 % 4 == 0) {
                drawCircle(color = Color(0xFFFF1744), radius = 2.0f, center = tileCenter)
                drawCircle(color = Color(0xFFFFEE55), radius = 0.8f, center = tileCenter)
              }
            }

          } else if (theme == WorldTheme.ARDOUGNE) {
            val isCanalWater = x in 7..8 && y !in 11..13
            val isStoneBridge = x in 6..9 && y in 11..13
            val isMarketSquare = x in 10..15 && y in 9..14
            val isRoyalBank = x in 11..15 && y in 4..8

            if (isCanalWater) {
              drawPath(
                path = diamond,
                brush = Brush.verticalGradient(
                  listOf(Color(0xFF0F3057), Color(0xFF00587A), Color(0xFF008891)),
                  startY = topPt.y,
                  endY = bottomPt.y
                )
              )
              // Stone canal embankment lip
              drawLine(color = Color(0xFF9E9E9E), start = leftPt, end = bottomPt, strokeWidth = 1.5f)
            } else if (isStoneBridge) {
              drawPath(path = diamond, color = Color(0xFFB0BEC5))
              drawPath(path = diamond, color = Color(0xFF455A64), style = Stroke(1.5f))
            } else if (isRoyalBank) {
              val marbleFloor = if (isCheckerEven) Color(0xFFECEFF1) else Color(0xFFCFD8DC)
              drawPath(path = diamond, color = marbleFloor)
              drawPath(path = diamond, color = Color(0x66FFD700), style = Stroke(1.2f))
            } else if (isMarketSquare) {
              val marketStone = if (isCheckerEven) Color(0xFF5D5447) else Color(0xFF4E463A)
              drawPath(path = diamond, color = marketStone)
              drawPath(path = diamond, color = Color(0x22FFFFFF), style = Stroke(1.0f))
            } else {
              val baseIdx = (h1 + if (isCheckerEven) 1 else 0) % geStoneShadePalette.size
              drawPath(path = diamond, color = geStoneShadePalette[baseIdx])
              drawPath(path = diamond, color = Color(0x1F000000), style = Stroke(1.0f))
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

          // === SMOOTH AMBIENT OCCLUSION & MEDIEVAL BEVEL SHADING ===

          // 1. Soft Radial Ambient Occlusion (Smooth vignette gradient towards tile edges)
          drawPath(
            path = diamond,
            brush = Brush.radialGradient(
              colors = listOf(Color.Transparent, Color(0x15000000), Color(0x40000000)),
              center = tileCenter,
              radius = tileW * 0.48f
            )
          )

          // 2. Tile Seam Outline (Subtle blended grid definition between tiles)
          drawPath(
            path = diamond,
            color = Color(0x3B000000),
            style = Stroke(width = 1.2f, join = StrokeJoin.Round)
          )

          // 3. South-facing crevice contact shadow (Smooth shadow along bottom seams)
          val southCrevicePath = Path().apply {
            moveTo(leftPt.x, leftPt.y)
            lineTo(bottomPt.x, bottomPt.y)
            lineTo(rightPt.x, rightPt.y)
          }
          drawPath(
            path = southCrevicePath,
            color = Color(0x4D000000),
            style = Stroke(width = 1.6f, join = StrokeJoin.Round)
          )

          // 4. Subtle North-facing directional light edge highlight
          val northBevelPath = Path().apply {
            moveTo(leftPt.x, leftPt.y)
            lineTo(topPt.x, topPt.y)
            lineTo(rightPt.x, rightPt.y)
          }
          drawPath(
            path = northBevelPath,
            color = Color(0x22FFFFFF),
            style = Stroke(width = 1.0f)
          )

          // 5. Ambient Occlusion vertex corner contact dots where 4 tiles intersect
          drawCircle(color = Color(0x55000000), radius = 1.8f, center = topPt)
          drawCircle(color = Color(0x55000000), radius = 1.8f, center = bottomPt)
          drawCircle(color = Color(0x55000000), radius = 1.8f, center = leftPt)
          drawCircle(color = Color(0x55000000), radius = 1.8f, center = rightPt)
        }
      }

      // 2. Plugin Path Markers: Draw connected glowing path line and waypoint dots along the planned steps
      if (plannedPath.isNotEmpty()) {
        val pathPoints = mutableListOf<Offset>()
        pathPoints.add(gridToScreen(playerVisualX, playerVisualY, getTileElevation(theme, playerLogicalTile.x, playerLogicalTile.y)))
        for (step in plannedPath) {
          pathPoints.add(gridToScreen(step.x.toFloat(), step.y.toFloat(), getTileElevation(theme, step.x, step.y)))
        }

        // Draw connecting glowing path line
        for (i in 0 until pathPoints.size - 1) {
          val p1 = pathPoints[i]
          val p2 = pathPoints[i + 1]
          drawLine(
            color = if (pendingInteraction != null) Color(0x66FF1744) else Color(0x6600E676),
            start = p1,
            end = p2,
            strokeWidth = 3.5f,
            cap = StrokeCap.Round
          )
          drawLine(
            color = if (pendingInteraction != null) Color(0xCCFF5252) else Color(0xCCB9F6CA),
            start = p1,
            end = p2,
            strokeWidth = 1.8f,
            cap = StrokeCap.Round
          )
          drawCircle(
            color = if (pendingInteraction != null) Color(0xFFFF5252) else Color(0xFF69F0AE),
            radius = 2.5f,
            center = p2
          )
        }

        CharacterRenderer.drawPathMarkers(
          scope = this,
          points = pathPoints,
          color = if (pendingInteraction != null) Color(0xFFFF5252) else Color(0xFF00E676),
          scale = 1.0f
        )
      }

      // 3. Destination Tile Highlight (Pulsing Green / Red Box with Destination Flag)
      destinationTile?.let { dest ->
        val destElev = getTileElevation(theme, dest.x, dest.y)
        val destPos = gridToScreen(dest.x.toFloat(), dest.y.toFloat(), destElev)
        val isInteract = pendingInteraction != null
        val markerColor = if (isInteract) Color(0xFFFF1744) else Color(0xFF00E676)

        CharacterRenderer.drawTileHighlight(
          scope = this,
          tileCenter = destPos,
          tileWidth = tileW,
          tileHeight = tileH,
          color = markerColor,
          fillAlpha = 0.28f,
          strokeWidth = 2.5f
        )

        // Draw mini-flag marker pole at center of destination tile
        val flagTop = Offset(destPos.x, destPos.y - 14f * cameraZoomScale)
        drawLine(
          color = Color(0xFF1B1B1B),
          start = destPos,
          end = flagTop,
          strokeWidth = 2.0f
        )
        val flagPath = Path().apply {
          moveTo(flagTop.x, flagTop.y)
          lineTo(flagTop.x + 8f * cameraZoomScale, flagTop.y + 4f * cameraZoomScale)
          lineTo(flagTop.x, flagTop.y + 8f * cameraZoomScale)
          close()
        }
        drawPath(path = flagPath, color = markerColor)
      }

      // 4. True Tile Highlight (Plugin Cyan Outline)
      if (showTrueTile) {
        val trueElev = getTileElevation(theme, playerLogicalTile.x, playerLogicalTile.y)
        val trueServerPos = gridToScreen(playerLogicalTile.x.toFloat(), playerLogicalTile.y.toFloat(), trueElev)
        CharacterRenderer.drawTileHighlight(
          scope = this,
          tileCenter = trueServerPos,
          tileWidth = tileW,
          tileHeight = tileH,
          color = Color(0xFF00E5FF),
          fillAlpha = 0.15f,
          strokeWidth = 2.0f
        )
      }

      // 4b. Plugin Ground Markers (Custom User Marked World Tiles)
      markedTiles.forEach { mt ->
        val mtElev = getTileElevation(theme, mt.x, mt.y)
        val mtPos = gridToScreen(mt.x.toFloat(), mt.y.toFloat(), mtElev)
        CharacterRenderer.drawTileHighlight(
          scope = this,
          tileCenter = mtPos,
          tileWidth = tileW,
          tileHeight = tileH,
          color = mt.color,
          fillAlpha = 0.22f,
          strokeWidth = 2.2f
        )
      }

      // 4c. Boss Danger Tile Telegraphs (Red pulsing warning zones)
      dangerTelegraphs.forEach { dt ->
        dt.tiles.forEach { (tx, ty) ->
          val dtElev = getTileElevation(theme, tx, ty)
          val dtPos = gridToScreen(tx.toFloat(), ty.toFloat(), dtElev)
          val pulseFraction = (System.currentTimeMillis() % 600L) / 600f
          CharacterRenderer.drawDangerTelegraphTile(
            scope = this,
            tileCenter = dtPos,
            tileWidth = tileW,
            tileHeight = tileH,
            pulseAlpha = pulseFraction
          )
        }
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

      val itemsByTile = activeGroundLoot.groupBy { Pair(it.tileX, it.tileY) }
      itemsByTile.forEach { (tile, items) ->
        val itemElev = getTileElevation(theme, tile.first, tile.second)
        val tileCenter = gridToScreen(tile.first.toFloat(), tile.second.toFloat(), itemElev)

        items.forEachIndexed { index, item ->
          val itemCenter = Offset(tileCenter.x + (index * 4f), tileCenter.y - (index * 3f))
          if (item.isBeam || item.isValuable || item.valueCoins >= 1_000_000L) {
            CharacterRenderer.drawLootRays(
              scope = this,
              center = itemCenter,
              beamColor = if (item.valueCoins >= 10_000_000L) Color(0xFFE040FB) else Color(0xFFFFD700),
              scale = 1.15f
            )
          }

          // Render distinct floor item graphic model
          CharacterRenderer.drawGroundItemVisual(
            scope = this,
            center = itemCenter,
            itemId = item.itemId,
            itemName = item.name,
            scale = 0.95f * cameraZoomScale
          )

          // EldoLite Value-Based Ground Item Text Overlay Label
          val (labelTextColor, pillBgColor) = when {
            item.isBeam || item.valueCoins >= 5_000_000L -> Pair(Color(0xFFE040FB), Color(0xDD2A083B)) // Legendary Purple
            item.valueCoins >= 100_000L -> Pair(Color(0xFFFF9100), Color(0xDD331D08)) // High Value Orange
            item.valueCoins >= 10_000L -> Pair(Color(0xFFFFD700), Color(0xDD292408)) // Mid Value Gold
            item.valueCoins >= 1_000L -> Pair(Color(0xFF80D8FF), Color(0xDD081E2B)) // Low Value Cyan
            else -> Pair(Color(0xFFFFFFFF), Color(0xDD15171C)) // White
          }

          val labelText = if (item.qty > 1) "${item.name} x${item.qty}" else item.name
          val groundItemAnnotated = androidx.compose.ui.text.buildAnnotatedString {
            withStyle(
              androidx.compose.ui.text.SpanStyle(
                color = labelTextColor,
                fontFamily = GameFontFamily,
                fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
                fontSize = 10.sp,
                shadow = GameDropShadow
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
              fontFamily = GameFontFamily,
              shadow = GameDropShadow
            )
          )

          val badgeW = (labelLayout.size.width + 12f)
          val badgeH = (labelLayout.size.height + 6f)
          val badgeTopLeft = Offset(tileCenter.x - badgeW / 2f, tileCenter.y - 34f * cameraZoomScale - (index * 16f))

          // EldoLite Ground Item Pill Badge Background & Border
          drawRoundRect(
            color = pillBgColor,
            topLeft = badgeTopLeft,
            size = Size(badgeW, badgeH),
            cornerRadius = androidx.compose.ui.geometry.CornerRadius(3.5f, 3.5f)
          )
          drawRoundRect(
            color = labelTextColor.copy(alpha = 0.8f),
            topLeft = badgeTopLeft,
            size = Size(badgeW, badgeH),
            cornerRadius = androidx.compose.ui.geometry.CornerRadius(3.5f, 3.5f),
            style = Stroke(1.0f)
          )

          drawText(
            textLayoutResult = labelLayout,
            topLeft = Offset(badgeTopLeft.x + 6f, badgeTopLeft.y + 3f)
          )
        }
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
        WorldTheme.STARTER_ISLE -> {
          // Departure Dock Pier along column 9, y in 16..18
          for (dy in 16..18) {
            val dElev = getTileElevation(theme, 9, dy)
            val dDepth = getCameraDepth(9f, dy.toFloat(), dElev)
            allRenderable.add(Pair(dDepth) {
              val dCenter = gridToScreen(9f, dy.toFloat(), dElev)
              draw2d5Bridge(this, dCenter, tileW, tileH)
            })
          }

          // Coastal Mini Lighthouse Landmark at (8, 17)
          val lhElev = getTileElevation(theme, 8, 17)
          val lhDepth = getCameraDepth(8f, 17f, lhElev) + 0.15f
          allRenderable.add(Pair(lhDepth) {
            val lhCenter = gridToScreen(8f, 17f, lhElev)
            // Lighthouse base cylinder and glowing beacon
            drawRoundRect(
              color = Color(0xFFD7CCC8),
              topLeft = Offset(lhCenter.x - 14f * cameraZoomScale, lhCenter.y - 48f * cameraZoomScale),
              size = Size(28f * cameraZoomScale, 48f * cameraZoomScale),
              cornerRadius = androidx.compose.ui.geometry.CornerRadius(4f, 4f)
            )
            drawRoundRect(
              color = Color(0xFF8D6E63),
              topLeft = Offset(lhCenter.x - 14f * cameraZoomScale, lhCenter.y - 48f * cameraZoomScale),
              size = Size(28f * cameraZoomScale, 48f * cameraZoomScale),
              cornerRadius = androidx.compose.ui.geometry.CornerRadius(4f, 4f),
              style = Stroke(1.5f)
            )
            // Golden revolving beacon light
            val beaconPulse = (kotlin.math.sin(System.currentTimeMillis() / 200.0) * 0.3f + 0.7f).toFloat()
            drawCircle(
              color = Color(0xFFFFD54F).copy(alpha = beaconPulse),
              radius = 8f * cameraZoomScale,
              center = Offset(lhCenter.x, lhCenter.y - 44f * cameraZoomScale)
            )
          })

          // Wooden fence surrounding the Combat Training Pen (y = 9, x in 3..7)
          for (fx in 3..7) {
            if (fx != 5) {
              val fElev = getTileElevation(theme, fx, 9)
              val fDepth = getCameraDepth(fx.toFloat(), 9f, fElev)
              allRenderable.add(Pair(fDepth) {
                val fCenter = gridToScreen(fx.toFloat(), 9f, fElev)
                // Draw wooden fence post
                drawRect(
                  color = Color(0xFF5D4037),
                  topLeft = Offset(fCenter.x - 4f * cameraZoomScale, fCenter.y - 20f * cameraZoomScale),
                  size = Size(8f * cameraZoomScale, 20f * cameraZoomScale)
                )
                drawRect(
                  color = Color(0xFF795548),
                  topLeft = Offset(fCenter.x - 14f * cameraZoomScale, fCenter.y - 14f * cameraZoomScale),
                  size = Size(28f * cameraZoomScale, 5f * cameraZoomScale)
                )
              })
            }
          }
        }
        WorldTheme.LUMBRIDGE -> {
          // Aethelgard Castle Battlements along row 7
          for (cx in 5..13) {
            if (cx != 9) {
              val cElev = getTileElevation(theme, cx, 7)
              val cDepth = getCameraDepth(cx.toFloat(), 7f, cElev) + 0.1f
              allRenderable.add(Pair(cDepth) {
                val cCenter = gridToScreen(cx.toFloat(), 7f, cElev)
                draw2d5Wall(this, cCenter, tileW, tileH, wallHeight = 40f * cameraZoomScale, isDoorway = false, theme = theme)
              })
            }
          }
        }
        WorldTheme.VARROCK, WorldTheme.FALADOR, WorldTheme.AL_KHARID,
        WorldTheme.CATHERBY, WorldTheme.DRAYNOR_VILLAGE, WorldTheme.KARAMJA, WorldTheme.ARDOUGNE, WorldTheme.GRIMJAW_LAIR -> {
          // Simple decorative pillars or empty blocks (drawn via entities)
        }
      }

      // Entities Viewport Frustum Culling Logic to maintain stable 30+ FPS
      entities.forEach { entity ->
        val entityElev = getTileElevation(theme, entity.tileX, entity.tileY)
        val entityCenter = gridToScreen(
          entity.tileX + (entity.size - 1) / 2f,
          entity.tileY + (entity.size - 1) / 2f,
          entityElev
        )

        // Only process and render if the entity projection is within the visible viewport (+180px safe edge padding)
        val cullPadding = 180f * cameraZoomScale
        val isVisible = entityCenter.x >= -cullPadding && entityCenter.x <= canvasWidthPx + cullPadding &&
                        entityCenter.y >= -cullPadding && entityCenter.y <= canvasHeightPx + cullPadding

        if (isVisible) {
          val depthY = getCameraDepth(
            entity.tileX + (entity.size - 1) / 2f,
            entity.tileY + (entity.size - 1) / 2f,
            entityElev
          ) + (entity.size * 0.05f)

          allRenderable.add(
            Pair(depthY) {
            // 2.5D Directional Ground Contact Shadow (skip on water fishing spots)
            val isWaterSpot = entity.type.contains("fish", ignoreCase = true) || entity.type.contains("spot", ignoreCase = true)
            if (!isWaterSpot) {
              val shadowScale = entity.size.toFloat()
              drawOval(
                color = Color(0x50000000),
                topLeft = Offset(entityCenter.x - 18f * shadowScale * cameraZoomScale + 4f, entityCenter.y - 4f * shadowScale * cameraZoomScale + 6f),
                size = Size(36f * shadowScale * cameraZoomScale, 14f * shadowScale * cameraZoomScale)
              )
            }

            if (entity.type == "boss") {
              // Boss multi-tile red hull
              for (bx in 0 until entity.size) {
                for (by in 0 until entity.size) {
                  val bTileElev = getTileElevation(theme, entity.tileX + bx, entity.tileY + by)
                  val bTilePos = gridToScreen(entity.tileX + bx.toFloat(), entity.tileY + by.toFloat(), bTileElev)
                  CharacterRenderer.drawTileHighlight(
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
              CharacterRenderer.drawBossEntity(
                scope = this,
                center = entityCenter,
                scale = 1.15f * cameraZoomScale,
                bossId = entity.id,
                bossName = entity.name,
                emoji = entity.emoji,
                hpPercent = entity.currentHp.toFloat() / entity.maxHp.toFloat(),
                isAttacking = isAttacking
              )

              // Frozen ice cube overlay if frozen
              if (entity.isFrozen) {
                CharacterRenderer.drawFrozenIceBlock(
                  scope = this,
                  center = entityCenter,
                  width = 60f,
                  height = 70f,
                  scale = 1.0f
                )
              }
            } else {
              when (entity.type) {
                "bank_booth", "bank_chest", "bank" -> {
                  draw2d5BankBooth(this, entityCenter, scale = cameraZoomScale)
                }
                "furnace" -> {
                  draw2d5Furnace(this, entityCenter, scale = cameraZoomScale)
                }
                "anvil" -> {
                  draw2d5Anvil(this, entityCenter, scale = cameraZoomScale)
                }
                "water_fountain", "fountain" -> {
                  draw2d5WaterFountain(this, entityCenter, scale = cameraZoomScale)
                }
                "altar", "prayer_altar" -> {
                  draw2d5Altar(this, entityCenter, scale = cameraZoomScale)
                }
                "teleport_obelisk" -> {
                  draw2d5TeleportObelisk(this, entityCenter, scale = cameraZoomScale)
                }
                "spirit_tree" -> {
                  draw2d5SpiritTree(this, entityCenter, scale = cameraZoomScale)
                }
                else -> {
                  val isNpcOrCombatEntity = entity.type.startsWith("npc_") || entity.type in listOf("chicken", "giant_rat", "goblin", "cow", "combat_npc")
                  if (isNpcOrCombatEntity && entity.emoji.isNotEmpty()) {
                    drawContext.canvas.nativeCanvas.save()
                    drawContext.canvas.nativeCanvas.translate(entityCenter.x, entityCenter.y - 12f * cameraZoomScale)
                    val paint = android.graphics.Paint().apply {
                      textSize = 24f * cameraZoomScale
                      textAlign = android.graphics.Paint.Align.CENTER
                    }
                    drawContext.canvas.nativeCanvas.drawText(entity.emoji, 0f, 0f, paint)
                    drawContext.canvas.nativeCanvas.restore()
                  } else {
                    CharacterRenderer.drawWorldObject(
                      scope = this,
                      center = entityCenter,
                      type = entity.type,
                      scale = 1.0f * cameraZoomScale
                    )
                  }
                }
              }
            }

            // Authentic Classic overhead monster combat level: name + combat level in red/yellow depending on relative strength (combat monsters only, NEVER skilling plots!)
            val isSkillingPlot = entity.type.contains("tree") || entity.type.contains("rock") || entity.type.contains("ore") || entity.type.contains("spot") || entity.type.contains("fish") || entity.type.contains("stump") || entity.type.contains("bank") || entity.type.contains("altar") || entity.type.contains("furnace") || entity.type.contains("anvil") || entity.name.contains("tree", ignoreCase = true) || entity.name.contains("rock", ignoreCase = true) || entity.name.contains("ore", ignoreCase = true) || entity.name.contains("spot", ignoreCase = true)
            if (showOverheadCombatText && entity.combatLevel > 0 && !isSkillingPlot) {
              val relativeColor = getRelativeCombatLevelColor(entity.combatLevel, playerCombatLevel)

              val monsterAnnotated = buildAnnotatedString {
                withStyle(
                  SpanStyle(
                    color = Color(0xFFFFEE33),
                    fontFamily = GameFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 11.sp,
                    shadow = GameDropShadow
                  )
                ) {
                  append(entity.name)
                  append(" ")
                }
                withStyle(
                  SpanStyle(
                    color = relativeColor,
                    fontFamily = GameFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 11.sp,
                    shadow = GameDropShadow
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
                  fontFamily = GameFontFamily,
                  shadow = GameDropShadow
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
        } // end of if (isVisible)
      } // end of entities.forEach

      // Player Model
      val playerElev = getTileElevation(
        theme,
        playerVisualX.roundToInt().coerceIn(0, gridCols - 1),
        playerVisualY.roundToInt().coerceIn(0, gridRows - 1)
      )
      val playerScreenPos = gridToScreen(playerVisualX, playerVisualY, playerElev)
      val effectiveHead = headItemId ?: equippedItems.find { it.slotName.equals("HEAD", ignoreCase = true) }?.itemId ?: "vanguard_full_helm"
      val effectiveBody = bodyItemId ?: equippedItems.find { it.slotName.equals("BODY", ignoreCase = true) }?.itemId ?: "vanguard_platebody"
      val effectiveLegs = legsItemId ?: equippedItems.find { it.slotName.equals("LEGS", ignoreCase = true) }?.itemId ?: "vanguard_platelegs"
      val effectiveBoots = bootsItemId ?: equippedItems.find { it.slotName.equals("BOOTS", ignoreCase = true) }?.itemId ?: "primordial_boots"
      val effectiveGloves = glovesItemId ?: equippedItems.find { it.slotName.equals("GLOVES", ignoreCase = true) }?.itemId ?: "ferocious_gloves"
      val effectiveCape = capeItemId ?: equippedItems.find { it.slotName.equals("CAPE", ignoreCase = true) }?.itemId ?: "infernal_max_cape"
      val effectiveWeapon = weaponItemId ?: equippedItems.find { it.slotName.equals("WEAPON", ignoreCase = true) }?.itemId ?: weaponType
      val effectiveShield = shieldItemId ?: equippedItems.find { it.slotName.equals("SHIELD", ignoreCase = true) }?.itemId ?: "elysian_spirit_shield"
      val playerDepthY = getCameraDepth(playerVisualX, playerVisualY, playerElev)

      val dynamicGatherWeapon = if (isGathering) {
        when {
          gatheringType.contains("tree") || gatheringType.contains("oak") || gatheringType.contains("willow") || gatheringType.contains("yew") -> "bronze_axe"
          gatheringType.contains("rock") || gatheringType.contains("tin") || gatheringType.contains("copper") || gatheringType.contains("iron") || gatheringType.contains("coal") || gatheringType.contains("ore") -> "bronze_pickaxe"
          gatheringType.contains("fish") || gatheringType.contains("spot") || gatheringType.contains("net") -> "fishing_rod"
          else -> effectiveWeapon
        }
      } else effectiveWeapon

      val gatherSwingProgress = if (isGathering) {
        val cycle = (System.currentTimeMillis() % 650L) / 650f
        if (cycle < 0.6f) cycle / 0.6f else (1f - (cycle - 0.6f) / 0.4f)
      } else 0f

      val effectiveAttackProgress = if (isAttacking) attackProgress else if (isGathering) gatherSwingProgress else 0f

      allRenderable.add(
        Pair(playerDepthY) {
          // 2.5D Directional Ground Contact Shadow
          drawOval(
            color = Color(0x55000000),
            topLeft = Offset(playerScreenPos.x - 16f * cameraZoomScale + 4f, playerScreenPos.y + 4f),
            size = Size(32f * cameraZoomScale, 12f * cameraZoomScale)
          )

          CharacterRenderer.drawPlayer(
            scope = this,
            center = playerScreenPos,
            scale = 1.0f * cameraZoomScale,
            facingAngleRad = facingAngleRad,
            walkCycle = walkCycle,
            attackProgress = effectiveAttackProgress,
            weaponType = dynamicGatherWeapon,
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
            weaponItemId = dynamicGatherWeapon,
            shieldItemId = if (isGathering) null else effectiveShield,
            cameraYaw = cameraYaw,
            activeEmote = activeEmote,
            customGender = characterGender,
            glbMesh = playerGlbMesh
          )

          if (activePetId != null) {
            val petAngle = facingAngleRad + Math.PI.toFloat()
            val petDist = 28f * cameraZoomScale
            val petPos = Offset(
              playerScreenPos.x + kotlin.math.cos(petAngle) * petDist,
              playerScreenPos.y + kotlin.math.sin(petAngle) * (petDist * 0.5f)
            )
            CharacterRenderer.drawPetEntity(
              scope = this,
              center = petPos,
              petEmoji = if (activePetId.contains("goblin")) "👺" else "🐾",
              scale = 1.0f * cameraZoomScale
            )
            val petPaint = android.graphics.Paint().apply {
              textSize = 20f * cameraZoomScale
              textAlign = android.graphics.Paint.Align.CENTER
            }
            drawContext.canvas.nativeCanvas.drawText(
              if (activePetId.contains("goblin")) "👺" else "🐾",
              petPos.x,
              petPos.y - 6f * cameraZoomScale,
              petPaint
            )
          }

          if (isGathering) {
            val emoji = when {
              gatheringType.contains("tree") || gatheringType.contains("yew") || gatheringType.contains("oak") || gatheringType.contains("willow") -> "🪓"
              gatheringType.contains("rock") || gatheringType.contains("stone") || gatheringType.contains("ore") || gatheringType.contains("copper") || gatheringType.contains("tin") || gatheringType.contains("iron") || gatheringType.contains("coal") -> "⛏️"
              gatheringType.contains("spot") || gatheringType.contains("fish") || gatheringType.contains("net") -> "🎣"
              else -> "🪵"
            }
            
            val hoverOffset = (kotlin.math.sin(System.currentTimeMillis() / 200.0) * 8f).toFloat() - 110f
            val rotationAngle = (System.currentTimeMillis() / 150.0 % 360.0).toFloat()
            
            drawContext.canvas.nativeCanvas.save()
            drawContext.canvas.nativeCanvas.translate(playerScreenPos.x, playerScreenPos.y + hoverOffset)
            drawContext.canvas.nativeCanvas.rotate(if (emoji == "🎣") 0f else rotationAngle)
            
            val paint = android.graphics.Paint().apply {
              textSize = 28f * cameraZoomScale
              textAlign = android.graphics.Paint.Align.CENTER
            }
            drawContext.canvas.nativeCanvas.drawText(emoji, 0f, 0f, paint)
            drawContext.canvas.nativeCanvas.restore()

            // Dynamic Action Visual Particles around Player
            val pTime = System.currentTimeMillis()
            val isTreeGather = gatheringType.contains("tree") || gatheringType.contains("oak") || gatheringType.contains("willow") || gatheringType.contains("yew")
            val isRockGather = gatheringType.contains("rock") || gatheringType.contains("tin") || gatheringType.contains("copper") || gatheringType.contains("iron") || gatheringType.contains("coal") || gatheringType.contains("ore")
            val isFishGather = gatheringType.contains("spot") || gatheringType.contains("fish") || gatheringType.contains("net")

            if (isTreeGather) {
              for (i in 0..3) {
                val chipSeed = ((pTime / 180L + i * 37) % 100) / 100f
                val chipX = playerScreenPos.x + (cos(chipSeed * 6.28f) * 20f * chipSeed) * cameraZoomScale
                val chipY = playerScreenPos.y - 20f * cameraZoomScale + (sin(chipSeed * 3.14f) * 15f - chipSeed * 25f) * cameraZoomScale
                drawRect(
                  color = if (i % 2 == 0) Color(0xFF8D6E63) else Color(0xFF5D4037),
                  topLeft = Offset(chipX, chipY),
                  size = Size(3.5f * cameraZoomScale, 2.5f * cameraZoomScale)
                )
              }
            } else if (isRockGather) {
              for (i in 0..3) {
                val sparkSeed = ((pTime / 150L + i * 43) % 100) / 100f
                val sparkX = playerScreenPos.x + (cos(sparkSeed * 6.28f) * 18f * sparkSeed) * cameraZoomScale
                val sparkY = playerScreenPos.y - 18f * cameraZoomScale - (sparkSeed * 22f) * cameraZoomScale
                drawCircle(
                  color = if (i % 2 == 0) Color(0xFFFFD54F) else Color(0xFFFF9800),
                  radius = 1.8f * cameraZoomScale * (1f - sparkSeed),
                  center = Offset(sparkX, sparkY)
                )
              }
            } else if (isFishGather) {
              val rippleRadius = ((pTime % 1200L) / 1200f) * 22f * cameraZoomScale
              val rippleAlpha = (1f - ((pTime % 1200L) / 1200f)).coerceIn(0f, 1f)
              drawOval(
                color = Color(0x6680DEEA).copy(alpha = rippleAlpha * 0.45f),
                topLeft = Offset(playerScreenPos.x + 12f * cameraZoomScale - rippleRadius, playerScreenPos.y - 4f - rippleRadius * 0.5f),
                size = Size(rippleRadius * 2f, rippleRadius),
                style = Stroke(width = 1.5f * cameraZoomScale)
              )
            }
          }

          // Authentic Classic overhead player text: only combat level when in combat (toggleable, no player name by default)
          val isPlayerInCombat = isCombatMode || isAttacking || pendingInteraction?.combatLevel?.let { it > 0 } == true || hitsplatPool.any { it.active }
          if (isOverheadCombatLevelEnabled && isPlayerInCombat) {
            val playerLabel = "Lvl $playerCombatLevel"
            val textLayout = textMeasurer.measure(
              text = playerLabel,
              style = TextStyle(
                color = Color(0xFF00FF44),
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                shadow = GameDropShadow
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

      // MMO Shared World: Render all remote players
      remotePlayers.forEach { rp ->
        val rpElev = getTileElevation(theme, rp.tileX.toInt().coerceIn(0, 18), rp.tileY.toInt().coerceIn(0, 18))
        val rpScreenPos = gridToScreen(rp.tileX, rp.tileY, rpElev)
        val cullPadding = 180f * cameraZoomScale
        val isRpVisible = rpScreenPos.x >= -cullPadding && rpScreenPos.x <= canvasWidthPx + cullPadding &&
                          rpScreenPos.y >= -cullPadding && rpScreenPos.y <= canvasHeightPx + cullPadding

        if (isRpVisible) {
          val depthY = getCameraDepth(rp.tileX, rp.tileY, rpElev)
          allRenderable.add(
            Pair(depthY) {
              // Shadow
              drawOval(
                color = Color(0x50000000),
                topLeft = Offset(rpScreenPos.x - 14f * cameraZoomScale, rpScreenPos.y - 4f * cameraZoomScale),
                size = Size(28f * cameraZoomScale, 10f * cameraZoomScale)
              )

              // Remote Player Model
              CharacterRenderer.drawPlayer(
                scope = this,
                center = rpScreenPos,
                scale = cameraZoomScale,
                facingAngleRad = rp.facingAngleRad,
                walkCycle = rp.walkCycle,
                attackProgress = if (rp.actionState == com.example.multiplayer.PlayerActionState.COMBAT) 0.5f else 0f,
                weaponType = if (rp.equippedWeapon?.contains("godsword") == true) "godsword" else "whip",
                activePrayer = rp.activePrayer,
                isSkulled = rp.isSkulled,
                hpPercent = rp.currentHp.toFloat() / rp.maxHp.toFloat(),
                playerName = rp.name,
                combatLevel = rp.combatLevel,
                headItemId = rp.equippedHead,
                bodyItemId = rp.equippedBody,
                legsItemId = rp.equippedLegs,
                bootsItemId = rp.equippedBoots,
                glovesItemId = rp.equippedGloves,
                capeItemId = rp.equippedCape,
                weaponItemId = rp.equippedWeapon,
                shieldItemId = rp.equippedShield,
                cameraYaw = cameraYaw,
                activeEmote = if (rp.actionState == com.example.multiplayer.PlayerActionState.DANCING) "Dance" else null
              )

              // Overhead Player Name & Level Badge
              val nameLabel = "${rp.name} (Lvl ${rp.combatLevel})"
              val nameLayout = textMeasurer.measure(
                text = nameLabel,
                style = TextStyle(
                  color = if (rp.isIronman) Color(0xFF80D8FF) else Color(0xFFFFEB3B),
                  fontSize = 9.5.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily,
                  shadow = GameDropShadow
                )
              )
              val headY = rpScreenPos.y - (if (rp.activePrayer != OverheadPrayer.NONE) 58f else 44f) * cameraZoomScale
              drawText(
                textLayoutResult = nameLayout,
                topLeft = Offset(rpScreenPos.x - nameLayout.size.width / 2f, headY)
              )

              // Overhead Speech Bubble
              if (rp.lastChatText != null && System.currentTimeMillis() - rp.lastChatTime < 5000L) {
                val speechText = rp.lastChatText
                val speechLayout = textMeasurer.measure(
                  text = speechText,
                  style = TextStyle(
                    color = Color.Yellow,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = GameFontFamily,
                    shadow = GameDropShadow
                  )
                )
                val bubbleY = headY - 18f * cameraZoomScale
                drawText(
                  textLayoutResult = speechLayout,
                  topLeft = Offset(rpScreenPos.x - speechLayout.size.width / 2f, bubbleY)
                )
              }
            }
          )
        }
      }

      // Render all elements sorted by depth
      allRenderable.sortBy { it.first }
      allRenderable.forEach { it.second.invoke() }

      // 7. Atmospheric 2.5D Horizon Depth Fog & Directional Sun Sheen
      val fogGradient = Brush.verticalGradient(
        colors = listOf(
          when (theme) {
            WorldTheme.STARTER_ISLE -> Color(0xD90A1E30)
            WorldTheme.EDGEVILLE_WILDERNESS -> Color(0xD9060B04)
            WorldTheme.GRAND_EXCHANGE -> Color(0xD90D1114)
            WorldTheme.DOOM_LAIR -> Color(0xD9160502)
            WorldTheme.LUMBRIDGE -> Color(0xD9060C08)
            WorldTheme.VARROCK -> Color(0xD9121212)
            WorldTheme.FALADOR -> Color(0xD9081418)
            WorldTheme.AL_KHARID -> Color(0xD91F180E)
            WorldTheme.CATHERBY -> Color(0xD9061626)
            WorldTheme.DRAYNOR_VILLAGE -> Color(0xD9100C09)
            WorldTheme.KARAMJA -> Color(0xD9051410)
            WorldTheme.ARDOUGNE -> Color(0xD90A1118)
            WorldTheme.GRIMJAW_LAIR -> Color(0xD9180808)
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

        CharacterRenderer.drawClickMarker(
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

      // Tutorial Target Hint Arrow & Glowing Floor Ring
      tutorialTargetTile?.let { target ->
        val tElev = getTileElevation(theme, target.first, target.second)
        val tCenter = gridToScreen(target.first.toFloat(), target.second.toFloat(), tElev)

        // Pulsing glowing golden base ring
        val pulse = (kotlin.math.sin(System.currentTimeMillis() / 220.0) * 0.15f + 0.35f).toFloat()
        CharacterRenderer.drawTileHighlight(
          scope = this,
          tileCenter = tCenter,
          tileWidth = tileW,
          tileHeight = tileH,
          color = Color(0xFFFFD700),
          fillAlpha = pulse,
          strokeWidth = 2.0f
        )

        // Bouncing 3D golden arrow hovering above
        val bounceY = (kotlin.math.sin(System.currentTimeMillis() / 180.0) * 8f).toFloat() - 48f * cameraZoomScale
        val arrowTip = Offset(tCenter.x, tCenter.y + bounceY)
        val arrowColor = Color(0xFFFFD700)
        val arrowBorder = Color(0xFF5A1E00)

        val arrowPath = androidx.compose.ui.graphics.Path().apply {
          moveTo(arrowTip.x, arrowTip.y)
          lineTo(arrowTip.x - 10f * cameraZoomScale, arrowTip.y - 18f * cameraZoomScale)
          lineTo(arrowTip.x - 4f * cameraZoomScale, arrowTip.y - 18f * cameraZoomScale)
          lineTo(arrowTip.x - 4f * cameraZoomScale, arrowTip.y - 32f * cameraZoomScale)
          lineTo(arrowTip.x + 4f * cameraZoomScale, arrowTip.y - 32f * cameraZoomScale)
          lineTo(arrowTip.x + 4f * cameraZoomScale, arrowTip.y - 18f * cameraZoomScale)
          lineTo(arrowTip.x + 10f * cameraZoomScale, arrowTip.y - 18f * cameraZoomScale)
          close()
        }
        drawPath(path = arrowPath, color = arrowColor)
        drawPath(path = arrowPath, color = arrowBorder, style = Stroke(width = 1.5f))
      }

      // Ambient overhead flying birds for Starter Isle & Aethelgard
      if (theme == WorldTheme.STARTER_ISLE || theme == WorldTheme.LUMBRIDGE) {
        val birdTime = System.currentTimeMillis() / 100.0
        val bird1X = ((birdTime * 2.5) % (canvasWidthPx + 100)).toFloat() - 50f
        val bird1Y = 70f + (kotlin.math.sin(birdTime * 0.05) * 15f).toFloat()
        drawContext.canvas.nativeCanvas.drawText("🕊️", bird1X, bird1Y, android.graphics.Paint().apply { textSize = 16f; alpha = 160 })
        
        val bird2X = (((birdTime + 300) * 2.0) % (canvasWidthPx + 120)).toFloat() - 60f
        val bird2Y = 110f + (kotlin.math.cos(birdTime * 0.04) * 20f).toFloat()
        drawContext.canvas.nativeCanvas.drawText("🕊️", bird2X, bird2Y, android.graphics.Paint().apply { textSize = 14f; alpha = 130 })
      }
    }

    // Animated Hitsplats Floating Overlay (Classic upward pop & fade-out via pre-allocated Object Pool)
    val currentNow = System.currentTimeMillis()
    hitsplatPool.forEach { splat ->
      if (splat.active) {
        val elapsed = (currentNow - splat.startTime).toFloat()
        val duration = 900f
        if (elapsed >= duration) {
          splat.active = false
        } else {
          val splatElev = getTileElevation(theme, splat.tileX.toInt().coerceIn(0, gridCols - 1), splat.tileY.toInt().coerceIn(0, gridRows - 1))
          val splatScreen = gridToScreen(splat.tileX, splat.tileY, splatElev)

          // 1. Pop bounce: 0.5 -> 1.22 -> 1.0
          val scaleVal = when {
            elapsed < 110f -> 0.5f + (elapsed / 110f) * 0.72f
            elapsed < 200f -> 1.22f - ((elapsed - 110f) / 90f) * 0.22f
            else -> 1.0f
          }
          // 2. Smooth upward float: -46dp to -82dp
          val floatUpY = -46f - (elapsed / duration) * 36f
          // 3. Smooth alpha fade out near end
          val alphaVal = if (elapsed > 600f) {
            (1f - (elapsed - 600f) / 300f).coerceIn(0f, 1f)
          } else {
            1f
          }

          Box(
            modifier = Modifier
              .offset {
                IntOffset(
                  (splatScreen.x - 14f + splat.offsetX).toInt(),
                  (splatScreen.y + floatUpY).toInt()
                )
              }
              .scale(scaleVal)
              .alpha(alphaVal)
          ) {
            GameClassicHitsplatBadge(
              damage = splat.damage,
              type = splat.type
            )
          }
        }
      }
    }

    // Animated Projectiles Flying Overlay (Slick 2.5D arching projectile via pre-allocated Object Pool)
    projectilePool.forEach { proj ->
      if (proj.active) {
        val elapsed = currentNow - proj.startTime
        proj.progress = (elapsed.toFloat() / proj.durationMs.toFloat()).coerceIn(0f, 1f)
        
        // Linear path interpolation
        proj.currentX = proj.startX + (proj.targetX - proj.startX) * proj.progress
        proj.currentY = proj.startY + (proj.targetY - proj.startY) * proj.progress

        if (proj.progress >= 1f) {
          proj.active = false
        } else {
          val projElev = getTileElevation(theme, proj.currentX.toInt().coerceIn(0, gridCols - 1), proj.currentY.toInt().coerceIn(0, gridRows - 1))
          val projScreen = gridToScreen(proj.currentX, proj.currentY, projElev + 10f) // float in midair
          
          // Parabolic arch (peak height is 24dp)
          val arcHeight = kotlin.math.sin(proj.progress * Math.PI).toFloat() * -24f * cameraZoomScale

          Box(
            modifier = Modifier
              .offset {
                IntOffset(
                  (projScreen.x - 10f).toInt(),
                  (projScreen.y + arcHeight).toInt()
                )
              }
              .size(24.dp)
          ) {
            Text(
              text = proj.emoji,
              fontSize = 18.sp,
              textAlign = androidx.compose.ui.text.style.TextAlign.Center
            )
          }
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
          fontFamily = GameFontFamily
        )
      }
    }

    // Toggleable overhead combat level badge button (Classic Nameplate Polish)
    Box(
      modifier = Modifier
        .align(Alignment.BottomStart)
        .padding(6.dp)
        .clip(RoundedCornerShape(3.dp))
        .background(Color(0xCC1A1612))
        .border(1.dp, if (isOverheadCombatLevelEnabled) GameBorderGold else Color(0xFF4A3E31), RoundedCornerShape(3.dp))
        .clickable { isOverheadCombatLevelEnabled = !isOverheadCombatLevelEnabled }
        .padding(horizontal = 6.dp, vertical = 3.dp)
        .testTag("toggle_overhead_combat_level")
    ) {
      Text(
        text = if (isOverheadCombatLevelEnabled) "⚔️ Overhead Lvl: ON" else "⚔️ Overhead Lvl: OFF",
        color = if (isOverheadCombatLevelEnabled) Color(0xFFFFEE33) else Color(0xFF9E9E9E),
        fontSize = 8.5.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = GameFontFamily,
        style = DefaultGameTextStyle
      )
    }

    // Floating Classic Mobile Camera Drag, Orbit & Compass Quick Controls
    Column(
      modifier = Modifier
        .align(Alignment.TopEnd)
        .padding(top = 16.dp, end = 12.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
      horizontalAlignment = Alignment.CenterHorizontally
    ) {
      // Authentic Classic Mobile Compass Widget
      Box(
        modifier = Modifier
          .size(46.dp)
          .clip(CircleShape)
          .background(Color(0xEE1E1915))
          .border(2.dp, Color(0xFF5D4A3A), CircleShape)
          .clickable {
            // Authentic Classic tap compass: smoothly resets camera yaw to North & recenters pan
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
          .testTag("game_compass_widget"),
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
              CameraPerspective.CLASSIC_25D -> CameraPerspective.CINEMATIC_LOW
              CameraPerspective.CINEMATIC_LOW -> CameraPerspective.TACTICAL_HIGH
              CameraPerspective.TACTICAL_HIGH -> CameraPerspective.CLASSIC_25D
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
            fontFamily = GameFontFamily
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
