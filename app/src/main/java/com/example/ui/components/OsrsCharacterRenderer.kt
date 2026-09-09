package com.example.ui.components

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import com.example.data.model.OverheadPrayer
import kotlin.math.cos
import kotlin.math.sin

/**
 * High-fidelity Old School RuneScape character, entity, tile, and click marker renderer.
 * Renders authentic low-poly / pixelated OSRS aesthetic directly onto Compose DrawScope.
 */
object OsrsCharacterRenderer {

  // OSRS Color Palette
  private val SkinTone = Color(0xFFD7A77D)
  private val TorvaDark = Color(0xFF2C243B)
  private val TorvaHighlight = Color(0xFF5A4D73)
  private val TorvaGold = Color(0xFFE2B755)
  private val BandosBrown = Color(0xFF4A3728)
  private val BandosSteel = Color(0xFF8A9A9E)
  private val DragonRed = Color(0xFF9E1B1B)
  private val DragonBright = Color(0xFFD32F2F)
  private val PrimsOrange = Color(0xFFE65100)
  private val FireCapeTop = Color(0xFFFF5722)
  private val FireCapeBottom = Color(0xFFBF360C)
  private val ElysianCyan = Color(0xFF00E5FF)
  private val HealthGreen = Color(0xFF00FF00)
  private val HealthRed = Color(0xFFFF0000)

  /**
   * Draws an authentic OSRS player character model with equipment, idle/walk animation,
   * attack slash trails, and overhead prayer/health indicators.
   */
  fun drawPlayer(
    scope: DrawScope,
    center: Offset,
    scale: Float = 1.0f,
    facingAngleRad: Float = 0f,
    walkCycle: Float = 0f, // 0f to 1f
    attackProgress: Float = 0f, // 0f = idle, 0f..1f = attack swing
    weaponType: String = "scythe", // "scythe", "godsword", "whip", "bow", "claws"
    activePrayer: OverheadPrayer = OverheadPrayer.NONE,
    isSkulled: Boolean = false,
    hpPercent: Float = 1.0f,
    playerName: String = "Player",
    combatLevel: Int = 126
  ) {
    scope.run {
      val s = scale
      val bob = sin(walkCycle * Math.PI.toFloat() * 2f) * 3f * s
      val legSwing = sin(walkCycle * Math.PI.toFloat() * 2f) * 12f * s

      val base = Offset(center.x, center.y + bob)

      // 1. Player Ground Shadow (OSRS Oval)
      drawOval(
        color = Color(0x77000000),
        topLeft = Offset(base.x - 22f * s, base.y + 24f * s),
        size = Size(44f * s, 16f * s)
      )

      // 2. Flowing Fire Cape (behind character)
      val capePath = Path().apply {
        moveTo(base.x - 10f * s, base.y - 14f * s)
        lineTo(base.x + 10f * s, base.y - 14f * s)
        val wave = sin(walkCycle * Math.PI.toFloat() * 2f + 1f) * 4f * s
        lineTo(base.x + 14f * s + wave, base.y + 20f * s)
        lineTo(base.x - 14f * s + wave, base.y + 20f * s)
        close()
      }
      drawPath(
        path = capePath,
        brush = Brush.verticalGradient(
          listOf(FireCapeTop, FireCapeBottom, Color(0xFF3E2723)),
          startY = base.y - 14f * s,
          endY = base.y + 20f * s
        )
      )
      drawPath(path = capePath, color = Color(0x66000000), style = Stroke(1.5f * s))

      // 3. Legs & Platelegs (Torva / Bandos)
      // Left leg
      val leftLegPath = Path().apply {
        moveTo(base.x - 8f * s, base.y + 4f * s)
        lineTo(base.x - 2f * s, base.y + 4f * s)
        lineTo(base.x - 3f * s - legSwing * 0.5f, base.y + 22f * s)
        lineTo(base.x - 9f * s - legSwing * 0.5f, base.y + 22f * s)
        close()
      }
      drawPath(leftLegPath, color = TorvaDark)
      drawPath(leftLegPath, color = TorvaHighlight, style = Stroke(1f * s))

      // Right leg
      val rightLegPath = Path().apply {
        moveTo(base.x + 2f * s, base.y + 4f * s)
        lineTo(base.x + 8f * s, base.y + 4f * s)
        lineTo(base.x + 9f * s + legSwing * 0.5f, base.y + 22f * s)
        lineTo(base.x + 3f * s + legSwing * 0.5f, base.y + 22f * s)
        close()
      }
      drawPath(rightLegPath, color = TorvaDark)
      drawPath(rightLegPath, color = TorvaHighlight, style = Stroke(1f * s))

      // 4. Primordial / Dragon Boots (Red spiked boots)
      drawRect(
        color = PrimsOrange,
        topLeft = Offset(base.x - 11f * s - legSwing * 0.5f, base.y + 22f * s),
        size = Size(8f * s, 6f * s)
      )
      drawRect(
        color = DragonRed,
        topLeft = Offset(base.x + 3f * s + legSwing * 0.5f, base.y + 22f * s),
        size = Size(8f * s, 6f * s)
      )

      // 5. Torso (Torva Platebody with golden trim & pauldrons)
      val torsoPath = Path().apply {
        moveTo(base.x - 13f * s, base.y - 14f * s)
        lineTo(base.x + 13f * s, base.y - 14f * s)
        lineTo(base.x + 9f * s, base.y + 5f * s)
        lineTo(base.x - 9f * s, base.y + 5f * s)
        close()
      }
      drawPath(torsoPath, color = TorvaDark)
      drawPath(torsoPath, color = TorvaGold, style = Stroke(1.5f * s))

      // Torva Chestplate insignia
      drawCircle(
        color = Color(0xFF9C27B0),
        radius = 3.5f * s,
        center = Offset(base.x, base.y - 5f * s)
      )
      drawCircle(
        color = TorvaGold,
        radius = 4f * s,
        center = Offset(base.x, base.y - 5f * s),
        style = Stroke(1.2f * s)
      )

      // Shoulder Pauldrons (Spiked OSRS pads)
      drawOval(
        color = TorvaHighlight,
        topLeft = Offset(base.x - 17f * s, base.y - 16f * s),
        size = Size(8f * s, 7f * s)
      )
      drawOval(
        color = TorvaHighlight,
        topLeft = Offset(base.x + 9f * s, base.y - 16f * s),
        size = Size(8f * s, 7f * s)
      )

      // 6. Offhand Shield (Left side: Elysian Spirit Shield with Cyan Sigil)
      val shieldCenter = Offset(base.x - 14f * s, base.y - 2f * s)
      val shieldPath = Path().apply {
        moveTo(shieldCenter.x, shieldCenter.y - 10f * s)
        lineTo(shieldCenter.x + 8f * s, shieldCenter.y - 6f * s)
        lineTo(shieldCenter.x + 6f * s, shieldCenter.y + 8f * s)
        lineTo(shieldCenter.x, shieldCenter.y + 12f * s)
        lineTo(shieldCenter.x - 6f * s, shieldCenter.y + 8f * s)
        lineTo(shieldCenter.x - 8f * s, shieldCenter.y - 6f * s)
        close()
      }
      drawPath(shieldPath, color = Color(0xFF1A237E))
      drawPath(shieldPath, color = ElysianCyan, style = Stroke(2f * s))
      // Holy Elysian Sigil cross
      drawLine(
        color = ElysianCyan,
        start = Offset(shieldCenter.x, shieldCenter.y - 6f * s),
        end = Offset(shieldCenter.x, shieldCenter.y + 7f * s),
        strokeWidth = 2f * s
      )
      drawLine(
        color = ElysianCyan,
        start = Offset(shieldCenter.x - 4f * s, shieldCenter.y - 2f * s),
        end = Offset(shieldCenter.x + 4f * s, shieldCenter.y - 2f * s),
        strokeWidth = 2f * s
      )

      // 7. Mainhand Weapon (Right side)
      val weaponHand = Offset(base.x + 13f * s, base.y - 2f * s)
      drawWeapon(
        scope = this,
        handPos = weaponHand,
        scale = s,
        weaponType = weaponType,
        attackProgress = attackProgress
      )

      // 8. Head & Helmet (Torva Full Helm / Slayer Helm)
      val headCenter = Offset(base.x, base.y - 22f * s)

      // Helm shape
      val helmPath = Path().apply {
        moveTo(headCenter.x - 8f * s, headCenter.y + 6f * s)
        lineTo(headCenter.x - 9f * s, headCenter.y - 4f * s)
        lineTo(headCenter.x - 4f * s, headCenter.y - 11f * s)
        lineTo(headCenter.x + 4f * s, headCenter.y - 11f * s)
        lineTo(headCenter.x + 9f * s, headCenter.y - 4f * s)
        lineTo(headCenter.x + 8f * s, headCenter.y + 6f * s)
        close()
      }
      drawPath(helmPath, color = TorvaDark)
      drawPath(helmPath, color = TorvaGold, style = Stroke(1.5f * s))

      // Visor slit (Glowing purple/red interior)
      drawRect(
        color = Color(0xFFE040FB),
        topLeft = Offset(headCenter.x - 6f * s, headCenter.y - 2f * s),
        size = Size(12f * s, 3f * s)
      )

      // Horns on Torva Full Helm
      drawLine(
        color = TorvaGold,
        start = Offset(headCenter.x - 7f * s, headCenter.y - 7f * s),
        end = Offset(headCenter.x - 12f * s, headCenter.y - 13f * s),
        strokeWidth = 2.5f * s,
        cap = StrokeCap.Round
      )
      drawLine(
        color = TorvaGold,
        start = Offset(headCenter.x + 7f * s, headCenter.y - 7f * s),
        end = Offset(headCenter.x + 12f * s, headCenter.y - 13f * s),
        strokeWidth = 2.5f * s,
        cap = StrokeCap.Round
      )

      // 9. Overhead Prayer Icon
      if (activePrayer != OverheadPrayer.NONE) {
        val prayCenter = Offset(headCenter.x, headCenter.y - 24f * s)
        drawOverheadPrayer(this, prayCenter, activePrayer, s)
      }

      // 10. Overhead Wilderness Skull
      if (isSkulled) {
        val skullCenter = Offset(headCenter.x, headCenter.y - (if (activePrayer != OverheadPrayer.NONE) 36f else 22f) * s)
        drawSkull(this, skullCenter, s)
      }

      // 11. OSRS Health Bar (segment green / red)
      val hpBarWidth = 32f * s
      val hpBarHeight = 5f * s
      val hpBarTopLeft = Offset(base.x - hpBarWidth / 2f, headCenter.y - (if (activePrayer != OverheadPrayer.NONE) 42f else 30f) * s)

      // Background red
      drawRect(
        color = HealthRed,
        topLeft = hpBarTopLeft,
        size = Size(hpBarWidth, hpBarHeight)
      )
      // Foreground green
      drawRect(
        color = HealthGreen,
        topLeft = hpBarTopLeft,
        size = Size(hpBarWidth * hpPercent.coerceIn(0f, 1f), hpBarHeight)
      )
      // Dark border
      drawRect(
        color = Color.Black,
        topLeft = hpBarTopLeft,
        size = Size(hpBarWidth, hpBarHeight),
        style = Stroke(1f * s)
      )
    }
  }

  /**
   * Draws equipped weapon with attack slash animation arc.
   */
  private fun drawWeapon(
    scope: DrawScope,
    handPos: Offset,
    scale: Float,
    weaponType: String,
    attackProgress: Float
  ) {
    scope.run {
      val s = scale
      val swingAngle = if (attackProgress > 0f) {
        (attackProgress * 120f - 40f) * (Math.PI / 180f).toFloat()
      } else {
        0f
      }

      when (weaponType.lowercase()) {
        "scythe", "scythe_of_vitur", "doom_flame_scythe" -> {
          // Scythe of Vitur / Doom Flame Scythe
          val staffLength = 38f * s
          val staffEnd = Offset(
            handPos.x + cos(swingAngle - 0.7f) * staffLength,
            handPos.y - sin(swingAngle - 0.7f) * staffLength
          )
          // Long staff
          drawLine(
            color = Color(0xFF212121),
            start = handPos,
            end = staffEnd,
            strokeWidth = 3.5f * s,
            cap = StrokeCap.Round
          )
          // Crimson Curved Blade
          val bladePath = Path().apply {
            moveTo(staffEnd.x, staffEnd.y)
            lineTo(staffEnd.x + 20f * s, staffEnd.y - 8f * s)
            lineTo(staffEnd.x + 14f * s, staffEnd.y - 18f * s)
            lineTo(staffEnd.x - 2f * s, staffEnd.y - 6f * s)
            close()
          }
          drawPath(bladePath, color = Color(0xFFFF1744))
          drawPath(bladePath, color = Color(0xFFFFD700), style = Stroke(1.5f * s))

          // Attack Slash Swoosh Arc
          if (attackProgress in 0.1f..0.85f) {
            drawArc(
              color = Color(0xCCFF1744),
              startAngle = -80f,
              sweepAngle = 100f,
              useCenter = false,
              topLeft = Offset(staffEnd.x - 30f * s, staffEnd.y - 30f * s),
              size = Size(60f * s, 60f * s),
              style = Stroke(width = 4f * s, cap = StrokeCap.Round)
            )
          }
        }

        "godsword", "ancient_godsword", "armadyl_godsword" -> {
          // Massive OSRS Godsword blade
          val bladeLength = 40f * s
          val tip = Offset(
            handPos.x + cos(swingAngle - 0.8f) * bladeLength,
            handPos.y - sin(swingAngle - 0.8f) * bladeLength
          )
          // Crossguard
          drawLine(
            color = Color(0xFFFFD700),
            start = Offset(handPos.x - 6f * s, handPos.y - 4f * s),
            end = Offset(handPos.x + 6f * s, handPos.y - 4f * s),
            strokeWidth = 3f * s
          )
          // Blade
          drawLine(
            color = Color(0xFFE0E0E0),
            start = handPos,
            end = tip,
            strokeWidth = 5f * s,
            cap = StrokeCap.Square
          )
          drawLine(
            color = Color(0xFF00E5FF),
            start = handPos,
            end = tip,
            strokeWidth = 1.5f * s
          )

          if (attackProgress in 0.1f..0.85f) {
            drawArc(
              color = Color(0xCCFFFFFF),
              startAngle = -90f,
              sweepAngle = 110f,
              useCenter = false,
              topLeft = Offset(tip.x - 32f * s, tip.y - 32f * s),
              size = Size(64f * s, 64f * s),
              style = Stroke(width = 4.5f * s, cap = StrokeCap.Round)
            )
          }
        }

        "twisted_bow", "twisted_bow_impact" -> {
          // Horned Curved Bow
          val bowTop = Offset(handPos.x + 4f * s, handPos.y - 22f * s)
          val bowBottom = Offset(handPos.x + 4f * s, handPos.y + 14f * s)
          val bowPath = Path().apply {
            moveTo(bowTop.x, bowTop.y)
            quadraticTo(handPos.x + 16f * s, handPos.y - 4f * s, bowBottom.x, bowBottom.y)
          }
          drawPath(bowPath, color = Color(0xFF4E342E), style = Stroke(width = 3.5f * s, cap = StrokeCap.Round))
          // Bowstring
          drawLine(color = Color(0xCCFFFFFF), start = bowTop, end = bowBottom, strokeWidth = 1f * s)

          // Arrow when attacking
          if (attackProgress in 0.05f..0.7f) {
            val arrowOffset = attackProgress * 30f * s
            drawLine(
              color = Color(0xFFFFD700),
              start = Offset(handPos.x + 6f * s + arrowOffset, handPos.y - 4f * s),
              end = Offset(handPos.x + 24f * s + arrowOffset, handPos.y - 4f * s),
              strokeWidth = 2f * s
            )
          }
        }

        else -> {
          // Default Dragon Dagger / Abyssal Whip / Claws
          val daggerEnd = Offset(
            handPos.x + 16f * s + cos(swingAngle) * 8f * s,
            handPos.y - 12f * s - sin(swingAngle) * 8f * s
          )
          drawLine(
            color = DragonBright,
            start = handPos,
            end = daggerEnd,
            strokeWidth = 4f * s,
            cap = StrokeCap.Round
          )
          // Green poison glow tip (DDS p++)
          drawCircle(color = Color(0xFF76FF03), radius = 2.5f * s, center = daggerEnd)
        }
      }
    }
  }

  /**
   * Draws authentic OSRS overhead prayer icons (Protect from Melee, Missiles, Magic, Piety, etc.)
   */
  fun drawOverheadPrayer(scope: DrawScope, center: Offset, prayer: OverheadPrayer, scale: Float) {
    scope.run {
      val s = scale
      when (prayer) {
        OverheadPrayer.PROTECT_MELEE -> {
          // Curved brown shield with sword crossing
          drawCircle(color = Color(0xFF5D4037), radius = 8f * s, center = center)
          drawCircle(color = Color(0xFFFFD700), radius = 8f * s, center = center, style = Stroke(1.5f * s))
          // Sword slash in center
          drawLine(
            color = Color.White,
            start = Offset(center.x - 5f * s, center.y + 5f * s),
            end = Offset(center.x + 5f * s, center.y - 5f * s),
            strokeWidth = 2.5f * s,
            cap = StrokeCap.Round
          )
        }
        OverheadPrayer.PROTECT_MISSILES -> {
          // Green wooden shield with arrow
          drawCircle(color = Color(0xFF2E7D32), radius = 8f * s, center = center)
          drawCircle(color = Color(0xFFFFD700), radius = 8f * s, center = center, style = Stroke(1.5f * s))
          // Arrow pointing down
          drawLine(
            color = Color.White,
            start = Offset(center.x, center.y - 5f * s),
            end = Offset(center.x, center.y + 5f * s),
            strokeWidth = 2f * s
          )
          val arrowHead = Path().apply {
            moveTo(center.x, center.y + 6f * s)
            lineTo(center.x - 3f * s, center.y + 2f * s)
            lineTo(center.x + 3f * s, center.y + 2f * s)
            close()
          }
          drawPath(arrowHead, color = Color.White)
        }
        OverheadPrayer.PROTECT_MAGIC -> {
          // Cyan shield with glowing magic spell orb
          drawCircle(color = Color(0xFF00838F), radius = 8f * s, center = center)
          drawCircle(color = Color(0xFF00E5FF), radius = 8f * s, center = center, style = Stroke(1.5f * s))
          drawCircle(color = Color(0xFF80DEEA), radius = 3.5f * s, center = center)
        }
        OverheadPrayer.PIETY -> {
          // Silver radiant knight helmet
          drawCircle(color = Color(0xFFECEFF1), radius = 8f * s, center = center)
          drawCircle(color = Color(0xFFFFD700), radius = 8f * s, center = center, style = Stroke(1.5f * s))
          drawRect(
            color = Color(0xFF263238),
            topLeft = Offset(center.x - 4f * s, center.y - 1f * s),
            size = Size(8f * s, 2f * s)
          )
        }
        OverheadPrayer.RIGOUR -> {
          // Golden eagle icon
          drawCircle(color = Color(0xFFFF8F00), radius = 8f * s, center = center)
          drawCircle(color = Color(0xFFFFD700), radius = 8f * s, center = center, style = Stroke(1.5f * s))
        }
        OverheadPrayer.AUGURY -> {
          // Glowing mystic eye
          drawCircle(color = Color(0xFF4527A0), radius = 8f * s, center = center)
          drawCircle(color = Color(0xFF7C4DFF), radius = 8f * s, center = center, style = Stroke(1.5f * s))
          drawCircle(color = Color(0xFFE040FB), radius = 3f * s, center = center)
        }
        OverheadPrayer.SMITE -> {
          // Classic OSRS Smite prayer skull
          drawSkull(scope, center, scale * 1.2f)
        }
        OverheadPrayer.NONE -> {}
      }
    }
  }

  /**
   * Draws classic OSRS white skull with crossed bones.
   */
  private fun drawSkull(scope: DrawScope, center: Offset, scale: Float) {
    scope.run {
      val s = scale
      // Skull head
      drawCircle(color = Color.White, radius = 5f * s, center = Offset(center.x, center.y - 2f * s))
      // Jaw
      drawRect(
        color = Color.White,
        topLeft = Offset(center.x - 3f * s, center.y + 1f * s),
        size = Size(6f * s, 3.5f * s)
      )
      // Eye sockets
      drawCircle(color = Color.Black, radius = 1.2f * s, center = Offset(center.x - 2f * s, center.y - 2f * s))
      drawCircle(color = Color.Black, radius = 1.2f * s, center = Offset(center.x + 2f * s, center.y - 2f * s))
    }
  }

  /**
   * Draws the iconic OSRS Click Markers:
   * - Yellow 'X' for walking to a tile
   * - Red 'X' for attacking an entity or interacting with an object
   */
  fun drawClickMarker(
    scope: DrawScope,
    center: Offset,
    progress: Float, // 0.0f (start) to 1.0f (fade out)
    isRedInteract: Boolean,
    scale: Float = 1.0f
  ) {
    scope.run {
      val s = scale
      val alpha = (1f - progress).coerceIn(0f, 1f)
      val currentSize = (10f + progress * 8f) * s

      val markerColor = if (isRedInteract) {
        Color(0xFFFF1744).copy(alpha = alpha)
      } else {
        Color(0xFFFFFF00).copy(alpha = alpha)
      }

      val strokeWidth = (2.5f - progress * 1.0f).coerceAtLeast(1.2f) * s

      // 4 arrows converging to a center 'X'
      drawLine(
        color = markerColor,
        start = Offset(center.x - currentSize, center.y - currentSize),
        end = Offset(center.x + currentSize, center.y + currentSize),
        strokeWidth = strokeWidth,
        cap = StrokeCap.Round
      )
      drawLine(
        color = markerColor,
        start = Offset(center.x - currentSize, center.y + currentSize),
        end = Offset(center.x + currentSize, center.y - currentSize),
        strokeWidth = strokeWidth,
        cap = StrokeCap.Round
      )

      // Center diamond/box
      drawRect(
        color = markerColor,
        topLeft = Offset(center.x - 2f * s, center.y - 2f * s),
        size = Size(4f * s, 4f * s)
      )

      if (isRedInteract) {
        // Additional red pulse ring
        drawCircle(
          color = Color(0xFFFF5252).copy(alpha = alpha * 0.6f),
          radius = (currentSize * 1.3f),
          center = center,
          style = Stroke(1.5f * s)
        )
      }
    }
  }

  /**
   * Draws a RuneLite-style True Tile or Destination Tile outline on the ground grid.
   */
  fun drawTileHighlight(
    scope: DrawScope,
    tileCenter: Offset,
    tileWidth: Float,
    tileHeight: Float,
    color: Color,
    fillAlpha: Float = 0.15f,
    strokeWidth: Float = 2.0f
  ) {
    scope.run {
      val halfW = tileWidth / 2f
      val halfH = tileHeight / 2f

      val path = Path().apply {
        moveTo(tileCenter.x, tileCenter.y - halfH)
        lineTo(tileCenter.x + halfW, tileCenter.y)
        lineTo(tileCenter.x, tileCenter.y + halfH)
        lineTo(tileCenter.x - halfW, tileCenter.y)
        close()
      }

      if (fillAlpha > 0f) {
        drawPath(path = path, color = color.copy(alpha = fillAlpha))
      }
      drawPath(path = path, color = color, style = Stroke(width = strokeWidth, join = StrokeJoin.Miter))
    }
  }

  /**
   * Draws a large multi-tile boss entity on the ground (e.g. Doom, Olm, Graardor, Yama).
   */
  fun drawBossEntity(
    scope: DrawScope,
    center: Offset,
    scale: Float = 1.0f,
    bossId: String,
    bossName: String,
    emoji: String,
    hpPercent: Float,
    isAttacking: Boolean = false
  ) {
    scope.run {
      val s = scale
      val attackPulse = if (isAttacking) 4f * s else 0f

      // Boss base shadow
      drawOval(
        color = Color(0x88000000),
        topLeft = Offset(center.x - 34f * s, center.y + 18f * s),
        size = Size(68f * s, 26f * s)
      )

      // Boss Body Aura / Fire Base
      when (bossId) {
        "doom" -> {
          drawCircle(
            brush = Brush.radialGradient(
              listOf(Color(0xFFFF1744), Color(0xFFFF9100), Color.Transparent),
              center = center,
              radius = 50f * s
            ),
            radius = 50f * s,
            center = center
          )
        }
        "yama" -> {
          drawCircle(
            brush = Brush.radialGradient(
              listOf(Color(0xFF673AB7), Color(0xFF311B92), Color.Transparent),
              center = center,
              radius = 50f * s
            ),
            radius = 50f * s,
            center = center
          )
        }
        "great_olm" -> {
          drawCircle(
            brush = Brush.radialGradient(
              listOf(Color(0xFFE0F7FA), Color(0xFF006064), Color.Transparent),
              center = center,
              radius = 55f * s
            ),
            radius = 55f * s,
            center = center
          )
        }
      }

      // Main Boss Structure / Horns & Spikes
      val headCenter = Offset(center.x, center.y - 20f * s - attackPulse)

      // Armor plates
      val chestPath = Path().apply {
        moveTo(center.x - 22f * s, center.y - 12f * s - attackPulse)
        lineTo(center.x + 22f * s, center.y - 12f * s - attackPulse)
        lineTo(center.x + 14f * s, center.y + 16f * s)
        lineTo(center.x - 14f * s, center.y + 16f * s)
        close()
      }
      drawPath(chestPath, color = Color(0xFF261914))
      drawPath(chestPath, color = Color(0xFFFF5722), style = Stroke(2.5f * s))

      // Glowing core
      drawCircle(
        color = Color(0xFFFF1744),
        radius = 8f * s,
        center = Offset(center.x, center.y - 2f * s - attackPulse)
      )

      // Overhead HP Bar
      val barW = 46f * s
      val barH = 6f * s
      val barTopLeft = Offset(center.x - barW / 2f, headCenter.y - 36f * s)

      drawRect(color = HealthRed, topLeft = barTopLeft, size = Size(barW, barH))
      drawRect(color = HealthGreen, topLeft = barTopLeft, size = Size(barW * hpPercent.coerceIn(0f, 1f), barH))
      drawRect(color = Color.Black, topLeft = barTopLeft, size = Size(barW, barH), style = Stroke(1.2f * s))
    }
  }

  /**
   * Draws interactive OSRS world objects (Trees, Rocks, Bank Chest, Wilderness Ditch, Altar, Loot).
   */
  fun drawWorldObject(
    scope: DrawScope,
    center: Offset,
    type: String, // "yew_tree", "runite_rock", "bank_chest", "ditch", "prayer_altar", "loot_coins"
    scale: Float = 1.0f
  ) {
    scope.run {
      val s = scale
      when (type) {
        "yew_tree" -> {
          // Tree trunk
          drawRect(
            color = Color(0xFF3E2723),
            topLeft = Offset(center.x - 6f * s, center.y - 10f * s),
            size = Size(12f * s, 26f * s)
          )
          // Foliage
          drawCircle(color = Color(0xFF1B5E20), radius = 22f * s, center = Offset(center.x, center.y - 24f * s))
          drawCircle(color = Color(0xFF2E7D32), radius = 16f * s, center = Offset(center.x - 4f * s, center.y - 28f * s))
          drawCircle(color = Color(0xFF4CAF50), radius = 10f * s, center = Offset(center.x + 4f * s, center.y - 20f * s))
        }

        "runite_rock" -> {
          // Rocky boulder
          val rockPath = Path().apply {
            moveTo(center.x - 14f * s, center.y + 10f * s)
            lineTo(center.x - 18f * s, center.y - 6f * s)
            lineTo(center.x - 4f * s, center.y - 18f * s)
            lineTo(center.x + 14f * s, center.y - 14f * s)
            lineTo(center.x + 18f * s, center.y + 8f * s)
            close()
          }
          drawPath(rockPath, color = Color(0xFF424242))
          drawPath(rockPath, color = Color(0xFF212121), style = Stroke(2f * s))
          // Glowing Blue Runite Veins
          drawCircle(color = Color(0xFF00E5FF), radius = 3.5f * s, center = Offset(center.x - 4f * s, center.y - 6f * s))
          drawCircle(color = Color(0xFF00E5FF), radius = 2.5f * s, center = Offset(center.x + 6f * s, center.y - 2f * s))
        }

        "bank_chest" -> {
          // Oak Bank Chest with Golden Lock
          drawRect(
            color = Color(0xFF4E342E),
            topLeft = Offset(center.x - 14f * s, center.y - 10f * s),
            size = Size(28f * s, 20f * s)
          )
          drawRect(
            color = Color(0xFF271A16),
            topLeft = Offset(center.x - 14f * s, center.y - 10f * s),
            size = Size(28f * s, 20f * s),
            style = Stroke(2f * s)
          )
          // Golden lock clasp
          drawRect(
            color = Color(0xFFFFD700),
            topLeft = Offset(center.x - 3f * s, center.y - 2f * s),
            size = Size(6f * s, 7f * s)
          )
        }

        "prayer_altar" -> {
          // White marble altar with glowing holy flame
          drawRect(
            color = Color(0xFFEEEEEE),
            topLeft = Offset(center.x - 16f * s, center.y - 6f * s),
            size = Size(32f * s, 16f * s)
          )
          drawRect(
            color = Color(0xFFBDBDBD),
            topLeft = Offset(center.x - 16f * s, center.y - 6f * s),
            size = Size(32f * s, 16f * s),
            style = Stroke(2f * s)
          )
          // Golden holy symbol
          drawCircle(color = Color(0xFFFFD700), radius = 4f * s, center = Offset(center.x, center.y + 2f * s))
          // Holy flame beacon
          drawCircle(color = Color(0xFF00E5FF), radius = 6f * s, center = Offset(center.x, center.y - 12f * s))
        }

        "loot_coins" -> {
          // Pile of OSRS gold coins
          drawCircle(color = Color(0xFFFFD700), radius = 5f * s, center = Offset(center.x - 3f * s, center.y + 2f * s))
          drawCircle(color = Color(0xFFFFEA00), radius = 4.5f * s, center = Offset(center.x + 3f * s, center.y))
          drawCircle(color = Color(0xFFFFC107), radius = 4f * s, center = Offset(center.x, center.y - 3f * s))
          // Loot beam of light (Vertical purple/gold ray)
          drawLine(
            brush = Brush.verticalGradient(
              listOf(Color(0xAAFFD700), Color.Transparent),
              startY = center.y,
              endY = center.y - 35f * s
            ),
            start = center,
            end = Offset(center.x, center.y - 35f * s),
            strokeWidth = 3f * s
          )
        }
      }
    }
  }

  /**
   * Draws RuneLite-style path indicator dots/lines connecting future tiles along the path.
   */
  fun drawPathMarkers(
    scope: DrawScope,
    points: List<Offset>,
    color: Color = Color(0xFF00E676),
    scale: Float = 1.0f
  ) {
    if (points.size < 2) return
    scope.run {
      val s = scale
      for (i in 0 until points.size - 1) {
        val p1 = points[i]
        val p2 = points[i + 1]
        // Dashed path line
        drawLine(
          color = color.copy(alpha = 0.6f),
          start = p1,
          end = p2,
          strokeWidth = 2f * s,
          cap = StrokeCap.Round
        )
      }
      // Small diamond dot on each step
      for (p in points) {
        drawCircle(
          color = color,
          radius = 3.5f * s,
          center = p
        )
        drawCircle(
          color = Color.Black,
          radius = 3.5f * s,
          center = p,
          style = Stroke(1f * s)
        )
      }
    }
  }

  /**
   * Draws an authentic Ice Barrage freeze cube encasing an entity.
   */
  fun drawFrozenIceBlock(
    scope: DrawScope,
    center: Offset,
    width: Float,
    height: Float,
    scale: Float = 1.0f
  ) {
    scope.run {
      val s = scale
      val w = width * s
      val h = height * s
      val topLeft = Offset(center.x - w / 2f, center.y - h / 2f)

      // Translucent cyan ice cube
      drawRect(
        color = Color(0x6680DEEA),
        topLeft = topLeft,
        size = Size(w, h)
      )
      drawRect(
        color = Color(0xFF00E5FF),
        topLeft = topLeft,
        size = Size(w, h),
        style = Stroke(2f * s)
      )

      // Ice glint highlights
      drawLine(
        color = Color.White.copy(alpha = 0.8f),
        start = Offset(topLeft.x + 4f * s, topLeft.y + 4f * s),
        end = Offset(topLeft.x + w - 4f * s, topLeft.y + 4f * s),
        strokeWidth = 1.5f * s
      )
      drawLine(
        color = Color.White.copy(alpha = 0.8f),
        start = Offset(topLeft.x + 4f * s, topLeft.y + 4f * s),
        end = Offset(topLeft.x + 4f * s, topLeft.y + h - 4f * s),
        strokeWidth = 1.5f * s
      )
    }
  }

  /**
   * Draws authentic vertical RuneLite Loot Beam for high-value items.
   */
  fun drawLootRays(
    scope: DrawScope,
    center: Offset,
    beamColor: Color,
    scale: Float = 1.0f
  ) {
    scope.run {
      val s = scale
      val height = 65f * s
      // Outer glow
      drawLine(
        brush = Brush.verticalGradient(
          listOf(beamColor.copy(alpha = 0.7f), Color.Transparent),
          startY = center.y,
          endY = center.y - height
        ),
        start = center,
        end = Offset(center.x, center.y - height),
        strokeWidth = 6f * s
      )
      // Core bright ray
      drawLine(
        brush = Brush.verticalGradient(
          listOf(Color.White.copy(alpha = 0.9f), Color.Transparent),
          startY = center.y,
          endY = center.y - height
        ),
        start = center,
        end = Offset(center.x, center.y - height),
        strokeWidth = 2f * s
      )
    }
  }
}
