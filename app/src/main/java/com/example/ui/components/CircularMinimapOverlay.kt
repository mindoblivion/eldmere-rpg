package com.example.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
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
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.repository.WorldDataIndex
import com.example.multiplayer.RemotePlayer
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameBorderGold
import com.example.ui.theme.GameBorderStone
import com.example.ui.theme.GameCyan
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameGold
import com.example.ui.theme.GameGreen
import com.example.ui.theme.GameRed
import com.example.ui.theme.GameYellow
import kotlinx.coroutines.launch
import kotlin.math.cos
import kotlin.math.sin

/**
 * Authentic Circular Minimap Overlay with Rotation-Capable Compass Needle.
 *
 * Features:
 * - Circular Radar Viewport with stone bevel, gold rim, crosshairs, distance rings, and real-time blips.
 * - Rotation-Capable 3D Compass Needle:
 *   - Crimson Red North pointer ('N') & Silver South pointer ('S').
 *   - Drag gesture to orbit camera yaw / player orientation in real time.
 *   - Tap to smoothly snap orientation back to True North (0°).
 * - Real-time spatial radar blips for Player, Monsters, Bosses, Loot, Banks, and Quests.
 * - Wilderness level indicator and World Map shortcut.
 */
@Composable
fun CircularMinimapOverlay(
  modifier: Modifier = Modifier,
  minimapSize: Dp = 124.dp,
  playerTileX: Int = 10,
  playerTileY: Int = 10,
  facingAngleRad: Float = 0f,    // Player facing angle in radians
  cameraYawRad: Float = 0f,      // Camera yaw angle in radians
  wildernessLevel: Int = 0,
  currentZoneId: String = "starter_isle",
  spatialEntities: List<WorldEntity> = emptyList(),
  groundLootItems: List<com.example.data.model.WorldGroundItem> = emptyList(),
  remotePlayers: List<RemotePlayer> = emptyList(),
  destinationTile: Pair<Int, Int>? = null,
  onResetCompassToNorth: () -> Unit = {},
  onRotateCamera: (deltaDegrees: Float) -> Unit = {},
  onOpenWorldMap: () -> Unit = {}
) {
  val scope = rememberCoroutineScope()

  // Effective compass angle in degrees (pointing to True North)
  val compassAngleDegrees = Math.toDegrees((-cameraYawRad).toDouble()).toFloat()

  // Query nearby spatial entities from WorldDataIndex
  val spatialData = remember(currentZoneId, playerTileX, playerTileY) {
    WorldDataIndex.queryEntitiesInRadius(
      zoneId = currentZoneId,
      centerX = playerTileX,
      centerY = playerTileY,
      radius = 12
    )
  }

  Column(
    modifier = modifier.testTag("circular_minimap_overlay_container"),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(4.dp)
  ) {
    // CIRCULAR MINIMAP CONTAINER BOX
    Box(
      modifier = Modifier
        .size(minimapSize)
        .testTag("circular_minimap_canvas_box"),
      contentAlignment = Alignment.Center
    ) {
      // 1. Radar Surface & Spatial Blips Canvas
      Canvas(modifier = Modifier.fillMaxSize()) {
        val center = Offset(size.width / 2f, size.height / 2f)
        val outerRadius = size.width / 2f
        val innerRadius = outerRadius - 4.5f

        // Outer Beveled Dark Stone Rim
        drawCircle(
          brush = Brush.radialGradient(
            colors = listOf(Color(0xFF4E4033), Color(0xFF231C16), Color(0xFF0F0C09)),
            center = center,
            radius = outerRadius
          ),
          radius = outerRadius
        )

        // Metallic Gold/Bronze Border Rim
        drawCircle(
          color = Color(0xFF8C7143),
          radius = innerRadius + 1f,
          style = Stroke(width = 2.5f)
        )
        drawCircle(
          color = Color(0xFFE2B755),
          radius = innerRadius + 2f,
          style = Stroke(width = 0.8f)
        )

        // Rotate terrain and spatial blips based on camera yaw angle
        withTransform({
          rotate(degrees = compassAngleDegrees, pivot = center)
        }) {
          // Terrain Radar Surface (Adaptive zone tint)
          val bgColors = when {
            currentZoneId.contains("desert") || currentZoneId.contains("oasis") || currentZoneId.contains("kharid") ->
              listOf(Color(0xFF4A3E23), Color(0xFF2C2413), Color(0xFF1B160A))
            currentZoneId.contains("wild") || currentZoneId.contains("doom") || currentZoneId.contains("abyssal") ->
              listOf(Color(0xFF2E2424), Color(0xFF1B1212), Color(0xFF0F0909))
            else -> // Standard Lush Green Ground
              listOf(Color(0xFF293B20), Color(0xFF162510), Color(0xFF0E1A0A))
          }

          drawCircle(
            brush = Brush.radialGradient(
              colors = bgColors,
              center = center,
              radius = innerRadius
            ),
            radius = innerRadius
          )

          // Soft Red Hazard Overlay for Wilderness
          if (wildernessLevel > 0) {
            drawCircle(
              brush = Brush.verticalGradient(
                0.0f to Color(0x45FF2A2A),
                0.6f to Color(0x20FF2A2A),
                1.0f to Color.Transparent,
                startY = center.y - innerRadius,
                endY = center.y
              ),
              radius = innerRadius,
              center = center
            )
          }

          // Concentric Radar Grid Circles & Crosshairs
          drawCircle(
            color = Color(0x2200FF00),
            radius = innerRadius * 0.4f,
            style = Stroke(width = 1f)
          )
          drawCircle(
            color = Color(0x2200FF00),
            radius = innerRadius * 0.75f,
            style = Stroke(width = 1f)
          )

          drawLine(
            color = Color(0x2800FF00),
            start = Offset(center.x, center.y - innerRadius),
            end = Offset(center.x, center.y + innerRadius),
            strokeWidth = 1f
          )
          drawLine(
            color = Color(0x2800FF00),
            start = Offset(center.x - innerRadius, center.y),
            end = Offset(center.x + innerRadius, center.y),
            strokeWidth = 1f
          )

          // SPATIAL BLIP RENDERING (1 tile = pxPerTile)
          val pxPerTile = innerRadius / 11f

          // A) Ground Loot Items (Red Dots)
          groundLootItems.forEach { item ->
            val dx = (item.tileX - playerTileX) * pxPerTile
            val dy = -(item.tileY - playerTileY) * pxPerTile // Invert Y
            if (dx * dx + dy * dy <= innerRadius * innerRadius) {
              drawCircle(
                color = Color(0xFFFF2222),
                radius = 2.2f,
                center = Offset(center.x + dx, center.y + dy)
              )
            }
          }

          // B) Spatial NPCs & Monsters (Yellow / Crimson Dots)
          spatialData.npcs.forEach { npc ->
            val dx = (npc.tileX - playerTileX) * pxPerTile
            val dy = -(npc.tileY - playerTileY) * pxPerTile
            if (dx * dx + dy * dy <= innerRadius * innerRadius) {
              val blipColor = if (npc.combatLevel > 0) Color(0xFFFF3333) else Color(0xFFFFEE00)
              drawCircle(
                color = blipColor,
                radius = 2.2f,
                center = Offset(center.x + dx, center.y + dy)
              )
            }
          }

          // C) Spatial Interactable Objects & Resources (Cyan Squares / Green Dots)
          spatialData.interactableObjects.forEach { obj ->
            val dx = (obj.tileX - playerTileX) * pxPerTile
            val dy = -(obj.tileY - playerTileY) * pxPerTile
            if (dx * dx + dy * dy <= innerRadius * innerRadius) {
              val isBank = obj.entityType.contains("bank") || obj.entityType.contains("altar")
              if (isBank) {
                drawRect(
                  color = Color(0xFF00E5FF),
                  topLeft = Offset(center.x + dx - 2.5f, center.y + dy - 2.5f),
                  size = Size(5f, 5f)
                )
              } else {
                drawCircle(
                  color = Color(0xFFFFD700),
                  radius = 2.0f,
                  center = Offset(center.x + dx, center.y + dy)
                )
              }
            }
          }

          // Dynamic World Entities passed in
          spatialEntities.forEach { entity ->
            val dx = (entity.tileX - playerTileX) * pxPerTile
            val dy = -(entity.tileY - playerTileY) * pxPerTile
            if (dx * dx + dy * dy <= innerRadius * innerRadius) {
              val blipColor = when {
                entity.type.contains("boss") || entity.combatLevel > 0 -> Color(0xFFFF3333)
                entity.type.contains("bank") || entity.type == "altar" -> Color(0xFF00E5FF)
                else -> Color(0xFFFFEE00)
              }
              drawCircle(
                color = blipColor,
                radius = if (entity.type.contains("boss")) 3.2f else 2.2f,
                center = Offset(center.x + dx, center.y + dy)
              )
            }
          }

          // C) Remote Players (White Dots)
          remotePlayers.forEach { rp ->
            val dx = (rp.tileX - playerTileX) * pxPerTile
            val dy = -(rp.tileY - playerTileY) * pxPerTile
            if (dx * dx + dy * dy <= innerRadius * innerRadius) {
              drawCircle(
                color = Color.White,
                radius = 2.2f,
                center = Offset(center.x + dx, center.y + dy)
              )
            }
          }

          // D) Destination / Tutorial Target (Pulsating Gold Star)
          destinationTile?.let { (destX, destY) ->
            val dx = (destX - playerTileX) * pxPerTile
            val dy = -(destY - playerTileY) * pxPerTile
            val distSq = dx * dx + dy * dy
            if (distSq <= innerRadius * innerRadius) {
              val destPos = Offset(center.x + dx, center.y + dy)
              drawCircle(color = Color(0xFFFFD700), radius = 4f, center = destPos)
              drawCircle(color = Color(0xFFFFFFFF), radius = 2f, center = destPos)
            }
          }

          // E) Local Player (Center Dot + Directional Sight Cone)
          val sightLen = 14f
          val sightAngle = facingAngleRad - Math.PI.toFloat() / 2f
          val sightX = center.x + cos(sightAngle) * sightLen
          val sightY = center.y + sin(sightAngle) * sightLen

          // Sight cone line
          drawLine(
            color = Color(0xAAFFFFFF),
            start = center,
            end = Offset(sightX, sightY),
            strokeWidth = 1.8f
          )

          // Center Player Dot
          drawCircle(color = Color(0xFF000000), radius = 3.5f, center = center)
          drawCircle(color = Color(0xFFFFFFFF), radius = 2.2f, center = center)
        }
      }

      // 2. ROTATION-CAPABLE COMPASS NEEDLE DIAL (Top Positioned)
      Box(
        modifier = Modifier
          .align(Alignment.TopCenter)
          .offset(y = (-2).dp)
          .size(30.dp)
          .clip(CircleShape)
          .background(
            Brush.radialGradient(
              colors = listOf(Color(0xFF2C241B), Color(0xFF14100C))
            )
          )
          .border(1.5.dp, GameBorderGold, CircleShape)
          .pointerInput(Unit) {
            detectDragGestures { change, dragAmount ->
              change.consume()
              // Horizontal drag orbits camera yaw
              onRotateCamera(dragAmount.x * 0.8f)
            }
          }
          .clickable { onResetCompassToNorth() }
          .testTag("circular_minimap_compass_dial"),
        contentAlignment = Alignment.Center
      ) {
        Canvas(
          modifier = Modifier
            .size(22.dp)
            .rotate(compassAngleDegrees)
        ) {
          val cx = size.width / 2f
          val cy = size.height / 2f
          val needleLen = size.width / 2f - 2f
          val needleW = 4.5f

          // A) NORTH NEEDLE (Crimson Red Facet)
          val northLeft = Path().apply {
            moveTo(cx, cy - needleLen)
            lineTo(cx - needleW, cy)
            lineTo(cx, cy)
            close()
          }
          drawPath(northLeft, color = Color(0xFFD50000))

          val northRight = Path().apply {
            moveTo(cx, cy - needleLen)
            lineTo(cx + needleW, cy)
            lineTo(cx, cy)
            close()
          }
          drawPath(northRight, color = Color(0xFFFF5252))

          // B) SOUTH NEEDLE (Silver / Slate Facet)
          val southLeft = Path().apply {
            moveTo(cx, cy + needleLen)
            lineTo(cx - needleW, cy)
            lineTo(cx, cy)
            close()
          }
          drawPath(southLeft, color = Color(0xFF78909C))

          val southRight = Path().apply {
            moveTo(cx, cy + needleLen)
            lineTo(cx + needleW, cy)
            lineTo(cx, cy)
            close()
          }
          drawPath(southRight, color = Color(0xFFCFD8DC))

          // C) CENTER BRASS PIVOT RIVET
          drawCircle(color = Color(0xFFFFD700), radius = 2.5f, center = Offset(cx, cy))
          drawCircle(color = Color(0xFF5D4037), radius = 1.2f, center = Offset(cx, cy))
        }

        // 'N' Badge on North housing rim
        Text(
          text = "N",
          color = GameYellow,
          fontSize = 7.5.sp,
          fontWeight = FontWeight.Black,
          fontFamily = GameFontFamily,
          modifier = Modifier
            .align(Alignment.TopCenter)
            .padding(top = 0.5.dp),
          style = DefaultGameTextStyle
        )
      }
    }

    // 3. MINIMAP FOOTER CONTROLS: World Map Button & Wilderness Badge
    Row(
      horizontalArrangement = Arrangement.spacedBy(4.dp),
      verticalAlignment = Alignment.CenterVertically
    ) {
      if (wildernessLevel > 0) {
        Box(
          modifier = Modifier
            .background(Color(0xFF381010), RoundedCornerShape(3.dp))
            .border(1.dp, GameRed, RoundedCornerShape(3.dp))
            .padding(horizontal = 5.dp, vertical = 1.5.dp)
        ) {
          Text(
            text = "💀 Lvl $wildernessLevel",
            color = GameRed,
            fontSize = 8.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      } else {
        Box(
          modifier = Modifier
            .background(Color(0xFF102814), RoundedCornerShape(3.dp))
            .border(1.dp, GameGreen, RoundedCornerShape(3.dp))
            .padding(horizontal = 5.dp, vertical = 1.5.dp)
        ) {
          Text(
            text = "🛡️ Safe Zone",
            color = GameGreen,
            fontSize = 8.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }
      }

      // World Map Button
      Box(
        modifier = Modifier
          .size(22.dp)
          .clip(RoundedCornerShape(3.dp))
          .background(Brush.verticalGradient(listOf(Color(0xFF0D47A1), Color(0xFF1565C0))))
          .border(1.dp, GameBorderGold, RoundedCornerShape(3.dp))
          .clickable { onOpenWorldMap() }
          .testTag("circular_minimap_world_map_button"),
        contentAlignment = Alignment.Center
      ) {
        Icon(
          imageVector = Icons.Default.Map,
          contentDescription = "World Map",
          tint = GameYellow,
          modifier = Modifier.size(13.dp)
        )
      }
    }
  }
}
