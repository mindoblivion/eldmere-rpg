package com.example.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke

data class GameMarkedTile(
  val gridX: Int,
  val gridY: Int,
  val label: String? = null,
  val color: Color = Color(0xFF00E5FF)
)

/**
 * Plugin Tile Indicators Plugin Overlay.
 * Renders:
 * - True Tile Indicator (White / Lime green box showing exact server tick position).
 * - Destination Tile Indicator (Yellow X / Cross and path line).
 * - Custom Marked Ground Tiles (Plugin Shift+Right Click Mark Tile feature).
 */
@Composable
fun TileIndicatorOverlay(
  playerTileX: Float,
  playerTileY: Float,
  destinationTileX: Int?,
  destinationTileY: Int?,
  markedTiles: List<GameMarkedTile>,
  worldToScreen: (Float, Float) -> Offset,
  modifier: Modifier = Modifier
) {
  val pulseAnim = remember { Animatable(0.4f) }

  LaunchedEffect(Unit) {
    pulseAnim.animateTo(
      targetValue = 1.0f,
      animationSpec = infiniteRepeatable(
        animation = tween(durationMillis = 1000, easing = LinearEasing),
        repeatMode = RepeatMode.Reverse
      )
    )
  }

  Canvas(modifier = modifier.fillMaxSize()) {
    // 1. Draw Destination Tile (Yellow X)
    if (destinationTileX != null && destinationTileY != null) {
      val destScreen = worldToScreen(destinationTileX.toFloat() + 0.5f, destinationTileY.toFloat() + 0.5f)
      val pScreen = worldToScreen(playerTileX, playerTileY)

      // Path Line
      drawLine(
        color = Color(0xFFFFD54F).copy(alpha = 0.6f),
        start = pScreen,
        end = destScreen,
        strokeWidth = 2f
      )

      // Target X
      val size = 10f * pulseAnim.value
      drawLine(
        color = Color(0xFFFFD54F),
        start = Offset(destScreen.x - size, destScreen.y - size),
        end = Offset(destScreen.x + size, destScreen.y + size),
        strokeWidth = 3f
      )
      drawLine(
        color = Color(0xFFFFD54F),
        start = Offset(destScreen.x - size, destScreen.y + size),
        end = Offset(destScreen.x + size, destScreen.y - size),
        strokeWidth = 3f
      )
    }

    // 2. Draw Marked Ground Tiles
    markedTiles.forEach { tile ->
      val topLeft = worldToScreen(tile.gridX.toFloat(), tile.gridY.toFloat())
      val topRight = worldToScreen(tile.gridX.toFloat() + 1f, tile.gridY.toFloat())
      val bottomRight = worldToScreen(tile.gridX.toFloat() + 1f, tile.gridY.toFloat() + 1f)
      val bottomLeft = worldToScreen(tile.gridX.toFloat(), tile.gridY.toFloat() + 1f)

      val path = Path().apply {
        moveTo(topLeft.x, topLeft.y)
        lineTo(topRight.x, topRight.y)
        lineTo(bottomRight.x, bottomRight.y)
        lineTo(bottomLeft.x, bottomLeft.y)
        close()
      }

      drawPath(
        path = path,
        color = tile.color.copy(alpha = 0.25f)
      )

      drawPath(
        path = path,
        color = tile.color,
        style = Stroke(width = 2.5f)
      )
    }

    // 3. Draw True Tile Box (White outline around player tile)
    val trueTopLeft = worldToScreen(playerTileX - 0.5f, playerTileY - 0.5f)
    val trueTopRight = worldToScreen(playerTileX + 0.5f, playerTileY - 0.5f)
    val trueBottomRight = worldToScreen(playerTileX + 0.5f, playerTileY + 0.5f)
    val trueBottomLeft = worldToScreen(playerTileX - 0.5f, playerTileY + 0.5f)

    val trueTilePath = Path().apply {
      moveTo(trueTopLeft.x, trueTopLeft.y)
      lineTo(trueTopRight.x, trueTopRight.y)
      lineTo(trueBottomRight.x, trueBottomRight.y)
      lineTo(trueBottomLeft.x, trueBottomLeft.y)
      close()
    }

    drawPath(
      path = trueTilePath,
      color = Color.White.copy(alpha = 0.8f),
      style = Stroke(width = 2f)
    )
  }
}
