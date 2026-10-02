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
import androidx.compose.ui.graphics.nativeCanvas
import com.example.data.model.OverheadPrayer
import kotlin.math.cos
import kotlin.math.sin

/**
 * High-fidelity Realm Quest character, entity, tile, and click marker renderer.
 * Renders authentic low-poly / pixelated Classic aesthetic directly onto Compose DrawScope.
 */
object CharacterRenderer {

  // Classic Color Palette
  private val SkinTone = Color(0xFFD7A77D)
  private val VanguardDark = Color(0xFF2C243B)
  private val VanguardHighlight = Color(0xFF5A4D73)
  private val VanguardGold = Color(0xFFE2B755)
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
   * Draws an authentic Classic player character model rendered strictly in separate modular layers:
   * Layer 0: Ground Shadow & Floor Reflection
   * Layer 1: Cape Layer (behind character)
   * Layer 2: Base Body Layer (Naked/under-mesh anatomy: skin tone head, neck, torso, arms, hands, legs, feet)
   * Layer 3: Leg Armor / Platelegs Layer (Mesh over base legs)
   * Layer 4: Boots Layer (Mesh over feet)
   * Layer 5: Torso / Body Armor Layer (Mesh over base torso)
   * Layer 6: Head / Helmet Layer (Mesh over base head)
   * Layer 7: Gloves / Hand Guards Layer (Mesh over hands)
   * Layer 8: Main-hand Weapon Layer (Right hand / weapon hand)
   * Layer 9: Off-hand Shield Layer (Left hand / shield hand - if equipped and not 2H weapon)
   * Layer 10: Overhead Prayer / Skull / Health Bar Indicators
   */
  fun drawPlayer(
    scope: DrawScope,
    center: Offset,
    scale: Float = 1.0f,
    facingAngleRad: Float = 0f,
    walkCycle: Float = 0f, // 0f to 1f
    attackProgress: Float = 0f, // 0f = idle, 0f..1f = attack swing
    weaponType: String = "scythe", // "scythe", "godsword", "whip", "bow", "claws", etc.
    activePrayer: OverheadPrayer = OverheadPrayer.NONE,
    isSkulled: Boolean = false,
    hpPercent: Float = 1.0f,
    playerName: String = "Player",
    combatLevel: Int = 126,
    // Layered Equipment Slot IDs (allows dynamic mesh reflection)
    headItemId: String? = "vanguard_full_helm",
    bodyItemId: String? = "vanguard_platebody",
    legsItemId: String? = "vanguard_platelegs",
    bootsItemId: String? = "primordial_boots",
    glovesItemId: String? = "ferocious_gloves",
    capeItemId: String? = "infernal_max_cape",
    weaponItemId: String? = null,
    shieldItemId: String? = "elysian_spirit_shield",
    cameraYaw: Float = 0f,
    activeEmote: String? = null,
    // Customization Overrides (Character Creation / Live Customization)
    customSkinColor: Color? = null,
    customHairColor: Color? = null,
    customTopColor: Color? = null,
    customLegsColor: Color? = null,
    customHairStyle: Int = 1,
    customBeardStyle: Int = 1,
    customGender: String = "Male",
    glbMesh: GlbModelMesh? = null
  ) {
    scope.run {
      val s = scale

      // Camera-relative view angle
      val viewAngleRad = facingAngleRad + cameraYaw
      var normAngle = viewAngleRad % (2f * Math.PI.toFloat())
      if (normAngle > Math.PI) normAngle -= (2f * Math.PI.toFloat())
      if (normAngle < -Math.PI) normAngle += (2f * Math.PI.toFloat())

      val facingCos = cos(normAngle)
      val facingSin = sin(normAngle)
      val isFacingAway = facingSin < -0.25f // Heading North / facing away from camera

      // Authentic Classic bouncy vertical stride
      val emotePhase = (System.currentTimeMillis() % 1000L) / 1000f
      val emoteTime = System.currentTimeMillis() * 0.008f
      val isDancing = activeEmote.equals("Dance", ignoreCase = true)
      val isWaving = activeEmote.equals("Wave", ignoreCase = true)
      val isCheering = activeEmote.equals("Cheer", ignoreCase = true)
      val isBowing = activeEmote.equals("Bow", ignoreCase = true)
      val isSkillcape = activeEmote.equals("Skill Cape", ignoreCase = true)

      val bob = if (isSkillcape) {
        -12f * s + sin(emoteTime * 0.8f) * 3f * s
      } else if (isDancing) {
        -kotlin.math.abs(sin(emoteTime * 2f)) * 4f * s
      } else if (walkCycle > 0f) {
        -kotlin.math.abs(sin(walkCycle * Math.PI.toFloat())) * 3.5f * s
      } else {
        // Subtle breathing sway while idling
        sin(System.currentTimeMillis() * 0.003f) * 0.8f * s
      }

      val danceShiftX = if (isDancing) sin(emoteTime * 2f) * 5f * s else 0f
      val legSwing = if (isDancing) sin(emoteTime * 2f) * 8f * s else sin(walkCycle * Math.PI.toFloat() * 2f) * 13f * s

      val base = Offset(center.x + danceShiftX, center.y + bob)
      val effectiveWeaponId = (weaponItemId ?: weaponType).lowercase()

      // LAYER 0: Ground Shadow (Classic Oval)
      drawGroundShadowLayer(this, base, s)

      // DEBUG OVERLAY: 3D Bounding Box
      if (GlbDevShaderOverrides.showBoundingBoxOverlay) {
        val boxLeft = base.x - 24f * s
        val boxRight = base.x + 24f * s
        val boxTop = base.y - 72f * s
        val boxBottom = base.y + 12f * s
        drawRect(
          color = Color(0xFFFFD700), // Gold Bounding Box
          topLeft = Offset(boxLeft, boxTop),
          size = androidx.compose.ui.geometry.Size(boxRight - boxLeft, boxBottom - boxTop),
          style = androidx.compose.ui.graphics.drawscope.Stroke(width = 1.5f * s)
        )
      }

      if (glbMesh != null) {
        // Render 3D GLB Class Mesh Model aligned with ground contact and character scale
        glbMesh.render(
          scope = this,
          center = Offset(base.x, base.y + 12f * s),
          scale = s * 0.70f * GlbDevShaderOverrides.modelScale,
          facingYawRad = normAngle,
          pitchRad = 0.15f,
          walkCycle = walkCycle,
          attackProgress = attackProgress,
          activeEmote = activeEmote
        )
      } else {
        // Fallback wireframe mesh indicator when glbMesh is null
        drawWireframeFallbackMesh(this, Offset(base.x, base.y - 6f * s), s, walkCycle)

        // When facing forwards, Cape is BEHIND body
        if (!isFacingAway) {
          drawCapeLayer(this, base, capeItemId, walkCycle, s)
        }

      // LAYER 2: Base Body Layer (Naked human mesh with custom skin, hair, beard)
      drawBaseBodyLayer(
        scope = this,
        base = base,
        legSwing = legSwing,
        s = s,
        isFacingAway = isFacingAway,
        facingCos = facingCos,
        customSkinColor = customSkinColor,
        customHairColor = customHairColor,
        customHairStyle = customHairStyle,
        customBeardStyle = customBeardStyle,
        customGender = customGender
      )

      // LAYER 3: Leg Armor / Platelegs Layer (Mesh fitted over base legs)
      drawLegsLayer(
        scope = this,
        base = base,
        legsId = legsItemId,
        legSwing = legSwing,
        s = s,
        customLegsColor = customLegsColor
      )

      // LAYER 4: Boots Layer (Mesh fitted over base feet)
      drawBootsLayer(this, base, bootsItemId, legSwing, s)

      // LAYER 5: Torso / Body Armor Layer (Mesh fitted over base torso & chest)
      drawTorsoArmorLayer(
        scope = this,
        base = base,
        bodyId = bodyItemId,
        s = s,
        customTopColor = customTopColor
      )

      // When facing AWAY (North), Cape is in FRONT of torso (seen proudly flowing down player's back)
      if (isFacingAway) {
        drawCapeLayer(this, base, capeItemId, walkCycle, s)
      }

      // LAYER 6: Head / Helmet Layer (Mesh fitted over base head)
      val bowHeadY = if (isBowing) 6f * s else 0f
      val headCenter = Offset(base.x, base.y - 22f * s + bowHeadY)
      drawHelmetLayer(this, headCenter, headItemId, s, isFacingAway = isFacingAway, facingCos = facingCos)

      // LAYER 7: Gloves / Hand Guards Layer
      val handShiftX = facingCos * 2.5f * s
      var weaponHand = Offset(base.x + (13f + handShiftX) * s, base.y - 2f * s)
      var shieldHand = Offset(base.x - (14f - handShiftX) * s, base.y - 2f * s)

      if (isWaving) {
        weaponHand = Offset(base.x + 14f * s + sin(emoteTime * 3f) * 4f * s, base.y - 24f * s)
      } else if (isCheering) {
        weaponHand = Offset(base.x + 14f * s, base.y - 22f * s)
        shieldHand = Offset(base.x - 14f * s, base.y - 22f * s)
      } else if (isSkillcape) {
        weaponHand = Offset(base.x + 16f * s, base.y - 18f * s)
        shieldHand = Offset(base.x - 16f * s, base.y - 18f * s)
      }

      drawGlovesLayer(this, weaponHand, shieldHand, glovesItemId, s)

      // Dynamic Main-hand Weapon & Shield depth ordering based on lateral facing
      if (facingCos >= 0f) {
        // Facing East / Right: Shield hand tucked behind, weapon in foreground
        drawShieldLayer(
          scope = this,
          shieldPos = shieldHand,
          scale = s,
          shieldId = shieldItemId,
          weaponId = effectiveWeaponId
        )
        drawWeaponLayer(
          scope = this,
          handPos = weaponHand,
          scale = s,
          weaponId = effectiveWeaponId,
          attackProgress = attackProgress
        )
      } else {
        // Facing West / Left: Weapon hand tucked behind, shield in foreground
        drawWeaponLayer(
          scope = this,
          handPos = weaponHand,
          scale = s,
          weaponId = effectiveWeaponId,
          attackProgress = attackProgress
        )
        drawShieldLayer(
          scope = this,
          shieldPos = shieldHand,
          scale = s,
          shieldId = shieldItemId,
          weaponId = effectiveWeaponId
        )
      }

      // Emote visual flair overlays
      if (isSkillcape) {
        // Radiant golden particles swirling around player
        for (i in 0..5) {
          val pAngle = emoteTime * 2f + (i * 1.047f)
          val pRad = 24f * s
          val px = base.x + cos(pAngle) * pRad
          val py = base.y + sin(pAngle) * (pRad * 0.45f)
          drawCircle(color = Color(0xFFFFD700), radius = 2.5f * s, center = Offset(px, py))
          drawCircle(color = Color(0xFFFFFFFF), radius = 1.2f * s, center = Offset(px, py))
        }
      } else if (isCheering) {
        // Confetti stars
        drawCircle(color = Color(0xFFFF4081), radius = 2f * s, center = Offset(weaponHand.x + 4f * s, weaponHand.y - 8f * s))
        drawCircle(color = Color(0xFF00E5FF), radius = 2f * s, center = Offset(shieldHand.x - 4f * s, shieldHand.y - 8f * s))
      }

      }

      val bowHeadY = if (isBowing) 6f * s else 0f
      val headCenter = Offset(base.x, base.y - 22f * s + bowHeadY)

      // LAYER 10: Overhead Prayer, Wilderness Skull & Health Bar
      drawOverheadAndStatusLayer(
        scope = this,
        base = base,
        headCenter = headCenter,
        activePrayer = activePrayer,
        isSkulled = isSkulled,
        hpPercent = hpPercent,
        scale = s
      )
    }
  }

  /**
   * Layer 0: Dynamic Ground Shadow
   */
  private fun drawGroundShadowLayer(scope: DrawScope, base: Offset, s: Float) {
    scope.drawOval(
      color = Color(0x77000000),
      topLeft = Offset(base.x - 22f * s, base.y + 24f * s),
      size = Size(44f * s, 16f * s)
    )
  }

  /**
   * Layer 1: Cape Mesh (Behind Body)
   */
  private fun drawCapeLayer(scope: DrawScope, base: Offset, capeId: String?, walkCycle: Float, s: Float) {
    if (capeId.isNullOrEmpty() || capeId.equals("none", ignoreCase = true)) return

    scope.run {
      val wave = sin(walkCycle * Math.PI.toFloat() * 2f + 1f) * 4f * s
      val capePath = Path().apply {
        moveTo(base.x - 10f * s, base.y - 14f * s)
        lineTo(base.x + 10f * s, base.y - 14f * s)
        lineTo(base.x + 14f * s + wave, base.y + 20f * s)
        lineTo(base.x - 14f * s + wave, base.y + 20f * s)
        close()
      }

      when {
        capeId.contains("infernal", ignoreCase = true) -> {
          // Infernal Cape: Flowing molten obsidian lava with bright magma gradient
          drawPath(
            path = capePath,
            brush = Brush.verticalGradient(
              listOf(Color(0xFFFF3D00), Color(0xFFFF9100), Color(0xFFD50000), Color(0xFF21140E)),
              startY = base.y - 14f * s,
              endY = base.y + 20f * s
            )
          )
          drawPath(path = capePath, color = Color(0xFFFFD700), style = Stroke(1.5f * s))
        }
        capeId.contains("fire", ignoreCase = true) -> {
          // Fire Cape: Classic animated orange-red flowing magma
          drawPath(
            path = capePath,
            brush = Brush.verticalGradient(
              listOf(FireCapeTop, FireCapeBottom, Color(0xFF3E2723)),
              startY = base.y - 14f * s,
              endY = base.y + 20f * s
            )
          )
          drawPath(path = capePath, color = Color(0x66000000), style = Stroke(1.5f * s))
        }
        capeId.contains("max", ignoreCase = true) || capeId.contains("saradomin", ignoreCase = true) -> {
          // Max / God Cape: Royal blue and white trim
          drawPath(capePath, color = Color(0xFF0D47A1))
          drawPath(capePath, color = Color(0xFFECEFF1), style = Stroke(1.5f * s))
        }
        capeId.contains("ava", ignoreCase = true) || capeId.contains("accumulator", ignoreCase = true) -> {
          // Ava's Accumulator: Dark leather pack with metal brackets
          drawPath(capePath, color = Color(0xFF3E2723))
          drawPath(capePath, color = Color(0xFF00E676), style = Stroke(1.5f * s))
        }
        else -> {
          // Standard Obsidian / Team Cape
          drawPath(capePath, color = Color(0xFF212121))
          drawPath(capePath, color = Color(0xFF757575), style = Stroke(1.5f * s))
        }
      }
    }
  }

  /**
   * Layer 2: Base Body Mesh (Naked human body: skin tone head, neck, torso, arms, hands, legs, feet)
   */
  private fun drawBaseBodyLayer(
    scope: DrawScope,
    base: Offset,
    legSwing: Float,
    s: Float,
    isFacingAway: Boolean = false,
    facingCos: Float = 0f,
    customSkinColor: Color? = null,
    customHairColor: Color? = null,
    customHairStyle: Int = 1,
    customBeardStyle: Int = 1,
    customGender: String = "Male"
  ) {
    scope.run {
      val effectiveSkinColor = customSkinColor ?: SkinTone
      val effectiveHairColor = customHairColor ?: Color(0xFF4A3728)

      // 1. Bare Legs & Thighs (Skin tone base)
      // Left leg
      val baseLeftLeg = Path().apply {
        moveTo(base.x - 7f * s, base.y + 4f * s)
        lineTo(base.x - 2f * s, base.y + 4f * s)
        lineTo(base.x - 3f * s - legSwing * 0.5f, base.y + 20f * s)
        lineTo(base.x - 8f * s - legSwing * 0.5f, base.y + 20f * s)
        close()
      }
      drawPath(baseLeftLeg, color = effectiveSkinColor)
      drawPath(baseLeftLeg, color = Color(0x33000000), style = Stroke(1f * s))

      // Right leg
      val baseRightLeg = Path().apply {
        moveTo(base.x + 2f * s, base.y + 4f * s)
        lineTo(base.x + 7f * s, base.y + 4f * s)
        lineTo(base.x + 8f * s + legSwing * 0.5f, base.y + 20f * s)
        lineTo(base.x + 3f * s + legSwing * 0.5f, base.y + 20f * s)
        close()
      }
      drawPath(baseRightLeg, color = effectiveSkinColor)
      drawPath(baseRightLeg, color = Color(0x33000000), style = Stroke(1f * s))

      // 2. Base Bare Torso / Undergarment
      val baseTorso = Path().apply {
        moveTo(base.x - 11f * s, base.y - 13f * s)
        lineTo(base.x + 11f * s, base.y - 13f * s)
        lineTo(base.x + 8f * s, base.y + 4f * s)
        lineTo(base.x - 8f * s, base.y + 4f * s)
        close()
      }
      drawPath(baseTorso, color = effectiveSkinColor)
      drawPath(baseTorso, color = Color(0x22000000), style = Stroke(1f * s))

      // 3. Base Arms (Skin tone)
      val armShiftX = facingCos * 2.5f * s
      // Left arm (Shield arm)
      val leftArmPath = Path().apply {
        moveTo(base.x - 11f * s + armShiftX, base.y - 13f * s)
        lineTo(base.x - 16f * s + armShiftX, base.y - 3f * s)
        lineTo(base.x - 13f * s + armShiftX, base.y - 1f * s)
        lineTo(base.x - 8f * s + armShiftX, base.y - 10f * s)
        close()
      }
      drawPath(leftArmPath, color = effectiveSkinColor)
      drawPath(leftArmPath, color = Color(0x22000000), style = Stroke(1f * s))

      // Right arm (Weapon arm)
      val rightArmPath = Path().apply {
        moveTo(base.x + 11f * s + armShiftX, base.y - 13f * s)
        lineTo(base.x + 16f * s + armShiftX, base.y - 3f * s)
        lineTo(base.x + 13f * s + armShiftX, base.y - 1f * s)
        lineTo(base.x + 8f * s + armShiftX, base.y - 10f * s)
        close()
      }
      drawPath(rightArmPath, color = effectiveSkinColor)
      drawPath(rightArmPath, color = Color(0x22000000), style = Stroke(1f * s))

      // 4. Base Neck & Head
      val headCenter = Offset(base.x, base.y - 22f * s)
      // Neck
      drawRect(
        color = effectiveSkinColor,
        topLeft = Offset(base.x - 4f * s, base.y - 16f * s),
        size = Size(8f * s, 4f * s)
      )
      // Head base
      drawCircle(color = effectiveSkinColor, radius = 7.5f * s, center = headCenter)

      // Facial Features (Classic Low-Poly Eyes & Mouth) - only rendered when facing viewer
      if (!isFacingAway) {
        val faceShiftX = (facingCos * 3.5f * s).coerceIn(-4f * s, 4f * s)
        drawRect(
          color = Color(0xFF3E2723),
          topLeft = Offset(headCenter.x - 4.5f * s + faceShiftX, headCenter.y - 2f * s),
          size = Size(2.5f * s, 2f * s)
        )
        drawRect(
          color = Color(0xFF3E2723),
          topLeft = Offset(headCenter.x + 2f * s + faceShiftX, headCenter.y - 2f * s),
          size = Size(2.5f * s, 2f * s)
        )
        // Mouth
        drawRect(
          color = Color(0xFF8D6E63),
          topLeft = Offset(headCenter.x - 2.5f * s + faceShiftX, headCenter.y + 3f * s),
          size = Size(5f * s, 1.5f * s)
        )

        // Facial Hair (Beard / Mustache) for Male
        if (customGender == "Male") {
          when (customBeardStyle) {
            1 -> { // Stubble
              drawRect(
                color = effectiveHairColor.copy(alpha = 0.6f),
                topLeft = Offset(headCenter.x - 5f * s + faceShiftX, headCenter.y + 2f * s),
                size = Size(10f * s, 4f * s)
              )
            }
            2 -> { // Full Beard
              val beardPath = Path().apply {
                moveTo(headCenter.x - 6f * s + faceShiftX, headCenter.y + 1f * s)
                lineTo(headCenter.x + 6f * s + faceShiftX, headCenter.y + 1f * s)
                lineTo(headCenter.x + 5f * s + faceShiftX, headCenter.y + 8f * s)
                lineTo(headCenter.x - 5f * s + faceShiftX, headCenter.y + 8f * s)
                close()
              }
              drawPath(beardPath, color = effectiveHairColor)
            }
            3 -> { // Mustache
              drawRect(
                color = effectiveHairColor,
                topLeft = Offset(headCenter.x - 4f * s + faceShiftX, headCenter.y + 1.5f * s),
                size = Size(8f * s, 2f * s)
              )
            }
            4 -> { // Goatee
              drawRect(
                color = effectiveHairColor,
                topLeft = Offset(headCenter.x - 2f * s + faceShiftX, headCenter.y + 3f * s),
                size = Size(4f * s, 4.5f * s)
              )
            }
          }
        }
      }

      // Natural Hair Mesh Styles
      when (customHairStyle) {
        0 -> { // Mohawk
          val mohawkPath = Path().apply {
            moveTo(headCenter.x - 2f * s, headCenter.y - 6f * s)
            lineTo(headCenter.x, headCenter.y - 13f * s)
            lineTo(headCenter.x + 2f * s, headCenter.y - 6f * s)
            close()
          }
          drawPath(mohawkPath, color = effectiveHairColor)
        }
        1 -> { // Spiky (3 Sharp Spikes)
          val spikyPath = Path().apply {
            moveTo(headCenter.x - 7f * s, headCenter.y - 4f * s)
            lineTo(headCenter.x - 5f * s, headCenter.y - 11f * s)
            lineTo(headCenter.x - 2f * s, headCenter.y - 6f * s)
            lineTo(headCenter.x, headCenter.y - 12f * s)
            lineTo(headCenter.x + 2f * s, headCenter.y - 6f * s)
            lineTo(headCenter.x + 5f * s, headCenter.y - 11f * s)
            lineTo(headCenter.x + 7f * s, headCenter.y - 4f * s)
            lineTo(headCenter.x + 5f * s, headCenter.y - 4f * s)
            lineTo(headCenter.x - 5f * s, headCenter.y - 4f * s)
            close()
          }
          drawPath(spikyPath, color = effectiveHairColor)
        }
        2 -> { // Roman Crop
          val cropPath = Path().apply {
            moveTo(headCenter.x - 8f * s, headCenter.y - 2f * s)
            lineTo(headCenter.x - 8f * s, headCenter.y - 8f * s)
            lineTo(headCenter.x + 8f * s, headCenter.y - 8f * s)
            lineTo(headCenter.x + 8f * s, headCenter.y - 2f * s)
            lineTo(headCenter.x + 6f * s, headCenter.y - 4f * s)
            lineTo(headCenter.x - 6f * s, headCenter.y - 4f * s)
            close()
          }
          drawPath(cropPath, color = effectiveHairColor)
        }
        3 -> { // Long Hair (Flowing past shoulders)
          val longHairPath = Path().apply {
            moveTo(headCenter.x - 8.5f * s, headCenter.y - 8f * s)
            lineTo(headCenter.x + 8.5f * s, headCenter.y - 8f * s)
            lineTo(headCenter.x + 9.5f * s, headCenter.y + 12f * s)
            lineTo(headCenter.x + 6f * s, headCenter.y + 12f * s)
            lineTo(headCenter.x + 5f * s, headCenter.y - 2f * s)
            lineTo(headCenter.x - 5f * s, headCenter.y - 2f * s)
            lineTo(headCenter.x - 6f * s, headCenter.y + 12f * s)
            lineTo(headCenter.x - 9.5f * s, headCenter.y + 12f * s)
            close()
          }
          drawPath(longHairPath, color = effectiveHairColor)
        }
        4 -> { // Bald (No hair)
          // Intentionally empty
        }
        5 -> { // Ponytail
          val topPath = Path().apply {
            moveTo(headCenter.x - 7f * s, headCenter.y - 3f * s)
            lineTo(headCenter.x - 7f * s, headCenter.y - 8f * s)
            lineTo(headCenter.x + 7f * s, headCenter.y - 8f * s)
            lineTo(headCenter.x + 7f * s, headCenter.y - 3f * s)
            close()
          }
          drawPath(topPath, color = effectiveHairColor)
          // Tail knot
          drawCircle(color = effectiveHairColor, radius = 3.5f * s, center = Offset(headCenter.x, headCenter.y - 9.5f * s))
        }
        6 -> { // Dreadlocks
          for (d in -3..3) {
            val dx = headCenter.x + (d * 2.2f) * s
            drawLine(
              color = effectiveHairColor,
              start = Offset(dx, headCenter.y - 6f * s),
              end = Offset(dx + (d * 0.5f) * s, headCenter.y + 8f * s),
              strokeWidth = 2f * s
            )
          }
        }
        else -> { // Default hair cap
          val hairPath = Path().apply {
            moveTo(headCenter.x - 8f * s, headCenter.y - 2f * s)
            lineTo(headCenter.x - 8f * s, headCenter.y - 8f * s)
            lineTo(headCenter.x + 8f * s, headCenter.y - 8f * s)
            lineTo(headCenter.x + 8f * s, headCenter.y - 2f * s)
            lineTo(headCenter.x + 5f * s, headCenter.y - 5f * s)
            lineTo(headCenter.x - 5f * s, headCenter.y - 5f * s)
            close()
          }
          drawPath(hairPath, color = effectiveHairColor)
        }
      }
    }
  }

  /**
   * Layer 3: Leg Armor / Platelegs Mesh
   */
  private fun drawLegsLayer(
    scope: DrawScope,
    base: Offset,
    legsId: String?,
    legSwing: Float,
    s: Float,
    customLegsColor: Color? = null
  ) {
    scope.run {
      val leftLegPath = Path().apply {
        moveTo(base.x - 8f * s, base.y + 3f * s)
        lineTo(base.x - 1f * s, base.y + 3f * s)
        lineTo(base.x - 2f * s - legSwing * 0.5f, base.y + 22f * s)
        lineTo(base.x - 9f * s - legSwing * 0.5f, base.y + 22f * s)
        close()
      }

      val rightLegPath = Path().apply {
        moveTo(base.x + 1f * s, base.y + 3f * s)
        lineTo(base.x + 8f * s, base.y + 3f * s)
        lineTo(base.x + 9f * s + legSwing * 0.5f, base.y + 22f * s)
        lineTo(base.x + 2f * s + legSwing * 0.5f, base.y + 22f * s)
        close()
      }

      when {
        legsId == null || legsId.isEmpty() || legsId.equals("none", ignoreCase = true) -> {
          // Custom / Default Character Trousers
          val legsColor = customLegsColor ?: Color(0xFF6D4C41)
          drawPath(leftLegPath, color = legsColor)
          drawPath(leftLegPath, color = Color(0x33000000), style = Stroke(1.2f * s))
          drawPath(rightLegPath, color = legsColor)
          drawPath(rightLegPath, color = Color(0x33000000), style = Stroke(1.2f * s))
        }
        legsId.contains("vanguard", ignoreCase = true) -> {
          // Vanguard Platelegs: Dark purple-black heavy armor with gold studs
          drawPath(leftLegPath, color = VanguardDark)
          drawPath(leftLegPath, color = VanguardGold, style = Stroke(1.2f * s))
          drawPath(rightLegPath, color = VanguardDark)
          drawPath(rightLegPath, color = VanguardGold, style = Stroke(1.2f * s))
          // Knee Guards
          drawCircle(color = VanguardHighlight, radius = 3.5f * s, center = Offset(base.x - 5f * s - legSwing * 0.25f, base.y + 12f * s))
          drawCircle(color = VanguardHighlight, radius = 3.5f * s, center = Offset(base.x + 5f * s + legSwing * 0.25f, base.y + 12f * s))
        }
        legsId.contains("dharok", ignoreCase = true) -> {
          // Dharok's Platelegs: Weathered barrows rusted brown/iron
          drawPath(leftLegPath, color = Color(0xFF3E2723))
          drawPath(leftLegPath, color = Color(0xFF5D4037), style = Stroke(1.5f * s))
          drawPath(rightLegPath, color = Color(0xFF3E2723))
          drawPath(rightLegPath, color = Color(0xFF5D4037), style = Stroke(1.5f * s))
        }
        legsId.contains("ancestral", ignoreCase = true) -> {
          // Ancestral Robe Bottom: Flowing celestial blue with gold astral runes
          val robePath = Path().apply {
            moveTo(base.x - 9f * s, base.y + 2f * s)
            lineTo(base.x + 9f * s, base.y + 2f * s)
            lineTo(base.x + 11f * s, base.y + 22f * s)
            lineTo(base.x - 11f * s, base.y + 22f * s)
            close()
          }
          drawPath(robePath, color = Color(0xFF0D47A1))
          drawPath(robePath, color = Color(0xFFFFD700), style = Stroke(1.5f * s))
          // White rune stripes
          drawLine(
            color = Color.White,
            start = Offset(base.x - 5f * s, base.y + 6f * s),
            end = Offset(base.x - 5f * s, base.y + 18f * s),
            strokeWidth = 1.5f * s
          )
          drawLine(
            color = Color.White,
            start = Offset(base.x + 5f * s, base.y + 6f * s),
            end = Offset(base.x + 5f * s, base.y + 18f * s),
            strokeWidth = 1.5f * s
          )
        }
        legsId.contains("bandos", ignoreCase = true) -> {
          // Bandos Tassets: Spiked waistband with leather plates
          drawPath(leftLegPath, color = BandosBrown)
          drawPath(leftLegPath, color = BandosSteel, style = Stroke(1.5f * s))
          drawPath(rightLegPath, color = BandosBrown)
          drawPath(rightLegPath, color = BandosSteel, style = Stroke(1.5f * s))
          // Spiked belt
          drawRect(
            color = Color(0xFF8A9A9E),
            topLeft = Offset(base.x - 10f * s, base.y + 2f * s),
            size = Size(20f * s, 5f * s)
          )
        }
        legsId.contains("dragon", ignoreCase = true) -> {
          // Dragon Platelegs: Crimson red
          drawPath(leftLegPath, color = DragonRed)
          drawPath(leftLegPath, color = DragonBright, style = Stroke(1.2f * s))
          drawPath(rightLegPath, color = DragonRed)
          drawPath(rightLegPath, color = DragonBright, style = Stroke(1.2f * s))
        }
        legsId.contains("armadyl", ignoreCase = true) -> {
          // Armadyl Chainskirt: Avian gold & feather trim
          drawPath(leftLegPath, color = Color(0xFFB0BEC5))
          drawPath(leftLegPath, color = Color(0xFFFFD700), style = Stroke(1.5f * s))
          drawPath(rightLegPath, color = Color(0xFFB0BEC5))
          drawPath(rightLegPath, color = Color(0xFFFFD700), style = Stroke(1.5f * s))
        }
        legsId.contains("masori", ignoreCase = true) -> {
          // Masori Chaps: Desert gold & dark leather
          drawPath(leftLegPath, color = Color(0xFF37474F))
          drawPath(leftLegPath, color = Color(0xFFFFC107), style = Stroke(1.5f * s))
          drawPath(rightLegPath, color = Color(0xFF37474F))
          drawPath(rightLegPath, color = Color(0xFFFFC107), style = Stroke(1.5f * s))
        }
        legsId.contains("dhide", ignoreCase = true) || legsId.contains("chaps", ignoreCase = true) -> {
          // Black Dragonhide Chaps: Deep dark reptile leather
          drawPath(leftLegPath, color = Color(0xFF212121))
          drawPath(leftLegPath, color = Color(0xFF424242), style = Stroke(1.2f * s))
          drawPath(rightLegPath, color = Color(0xFF212121))
          drawPath(rightLegPath, color = Color(0xFF424242), style = Stroke(1.2f * s))
        }
        legsId.contains("manite", ignoreCase = true) || legsId.contains("runite", ignoreCase = true) || legsId.contains("rune", ignoreCase = true) -> {
          // Manite Platelegs: Radiant pink armor
          drawPath(leftLegPath, color = Color(0xFFFF4081))
          drawPath(leftLegPath, color = Color(0xFFFF80AB), style = Stroke(1.2f * s))
          drawPath(rightLegPath, color = Color(0xFFFF4081))
          drawPath(rightLegPath, color = Color(0xFFFF80AB), style = Stroke(1.2f * s))
        }
        else -> {
          // Steel/Iron platelegs
          drawPath(leftLegPath, color = Color(0xFF455A64))
          drawPath(leftLegPath, color = Color(0xFF90A4AE), style = Stroke(1.2f * s))
          drawPath(rightLegPath, color = Color(0xFF455A64))
          drawPath(rightLegPath, color = Color(0xFF90A4AE), style = Stroke(1.2f * s))
        }
      }
    }
  }

  /**
   * Layer 4: Boots Mesh
   */
  private fun drawBootsLayer(scope: DrawScope, base: Offset, bootsId: String?, legSwing: Float, s: Float) {
    scope.run {
      val leftBootPos = Offset(base.x - 11f * s - legSwing * 0.5f, base.y + 22f * s)
      val rightBootPos = Offset(base.x + 3f * s + legSwing * 0.5f, base.y + 22f * s)

      when {
        bootsId == null || bootsId.isEmpty() || bootsId.equals("none", ignoreCase = true) -> {
          // Default Brown Leather Boots
          drawRect(color = Color(0xFF4E342E), topLeft = leftBootPos, size = Size(8f * s, 6f * s))
          drawRect(color = Color(0xFF4E342E), topLeft = rightBootPos, size = Size(8f * s, 6f * s))
        }
        bootsId.contains("primordial", ignoreCase = true) -> {
          // Primordial Boots: Fiery spiked orange & dragon red crystal boots
          drawRect(color = PrimsOrange, topLeft = leftBootPos, size = Size(8f * s, 6f * s))
          drawRect(color = DragonRed, topLeft = rightBootPos, size = Size(8f * s, 6f * s))
          // Golden studs
          drawCircle(color = Color(0xFFFFD700), radius = 1.5f * s, center = Offset(leftBootPos.x + 4f * s, leftBootPos.y + 3f * s))
          drawCircle(color = Color(0xFFFFD700), radius = 1.5f * s, center = Offset(rightBootPos.x + 4f * s, rightBootPos.y + 3f * s))
        }
        bootsId.contains("dragon", ignoreCase = true) -> {
          // Dragon Boots: Full Dragon red
          drawRect(color = DragonRed, topLeft = leftBootPos, size = Size(8f * s, 6f * s))
          drawRect(color = DragonRed, topLeft = rightBootPos, size = Size(8f * s, 6f * s))
          drawRect(color = DragonBright, topLeft = leftBootPos, size = Size(8f * s, 6f * s), style = Stroke(1f * s))
          drawRect(color = DragonBright, topLeft = rightBootPos, size = Size(8f * s, 6f * s), style = Stroke(1f * s))
        }
        bootsId.contains("pegasian", ignoreCase = true) -> {
          // Pegasian Boots: Vibrant Ranger green & gold wings
          drawRect(color = Color(0xFF00E676), topLeft = leftBootPos, size = Size(8f * s, 6f * s))
          drawRect(color = Color(0xFF00E676), topLeft = rightBootPos, size = Size(8f * s, 6f * s))
        }
        bootsId.contains("eternal", ignoreCase = true) -> {
          // Eternal Boots: Deep blue sapphire
          drawRect(color = Color(0xFF1565C0), topLeft = leftBootPos, size = Size(8f * s, 6f * s))
          drawRect(color = Color(0xFF1565C0), topLeft = rightBootPos, size = Size(8f * s, 6f * s))
        }
        else -> {
          // Generic Boots
          drawRect(color = Color(0xFF37474F), topLeft = leftBootPos, size = Size(8f * s, 6f * s))
          drawRect(color = Color(0xFF37474F), topLeft = rightBootPos, size = Size(8f * s, 6f * s))
        }
      }
    }
  }

  /**
   * Layer 5: Torso / Body Armor Mesh
   */
  private fun drawTorsoArmorLayer(
    scope: DrawScope,
    base: Offset,
    bodyId: String?,
    s: Float,
    customTopColor: Color? = null
  ) {
    scope.run {
      val torsoPath = Path().apply {
        moveTo(base.x - 13f * s, base.y - 14f * s)
        lineTo(base.x + 13f * s, base.y - 14f * s)
        lineTo(base.x + 9f * s, base.y + 5f * s)
        lineTo(base.x - 9f * s, base.y + 5f * s)
        close()
      }

      when {
        bodyId == null || bodyId.isEmpty() || bodyId.equals("none", ignoreCase = true) -> {
          // Custom / Default Adventurer Tunic
          val topColor = customTopColor ?: Color(0xFF2E7D32)
          val tunicPath = Path().apply {
            moveTo(base.x - 11f * s, base.y - 13f * s)
            lineTo(base.x + 11f * s, base.y - 13f * s)
            lineTo(base.x + 8f * s, base.y + 4f * s)
            lineTo(base.x - 8f * s, base.y + 4f * s)
            close()
          }
          drawPath(tunicPath, color = topColor)
          drawPath(tunicPath, color = Color(0x33000000), style = Stroke(1.2f * s))
        }
        bodyId.contains("vanguard", ignoreCase = true) -> {
          // Vanguard Platebody: Zarosian dark purple armor with gold trim & pauldrons
          drawPath(torsoPath, color = VanguardDark)
          drawPath(torsoPath, color = VanguardGold, style = Stroke(1.5f * s))
          // Zarosian insignia emblem
          drawCircle(color = Color(0xFF9C27B0), radius = 3.5f * s, center = Offset(base.x, base.y - 5f * s))
          drawCircle(color = VanguardGold, radius = 4f * s, center = Offset(base.x, base.y - 5f * s), style = Stroke(1.2f * s))
          // Shoulder Pauldrons (Spiked Classic pads)
          drawOval(color = VanguardHighlight, topLeft = Offset(base.x - 17f * s, base.y - 16f * s), size = Size(8f * s, 7f * s))
          drawOval(color = VanguardHighlight, topLeft = Offset(base.x + 9f * s, base.y - 16f * s), size = Size(8f * s, 7f * s))
          drawOval(color = VanguardGold, topLeft = Offset(base.x - 17f * s, base.y - 16f * s), size = Size(8f * s, 7f * s), style = Stroke(1f * s))
          drawOval(color = VanguardGold, topLeft = Offset(base.x + 9f * s, base.y - 16f * s), size = Size(8f * s, 7f * s), style = Stroke(1f * s))
        }
        bodyId.contains("dharok", ignoreCase = true) -> {
          // Dharok's Platebody: Heavy rusted barrows breastplate with steel ribbing
          drawPath(torsoPath, color = Color(0xFF3E2723))
          drawPath(torsoPath, color = Color(0xFF795548), style = Stroke(1.8f * s))
          // Rusted cross ribbing
          drawLine(
            color = Color(0xFF2E1C14),
            start = Offset(base.x - 10f * s, base.y - 10f * s),
            end = Offset(base.x + 10f * s, base.y),
            strokeWidth = 2f * s
          )
          drawLine(
            color = Color(0xFF2E1C14),
            start = Offset(base.x + 10f * s, base.y - 10f * s),
            end = Offset(base.x - 10f * s, base.y),
            strokeWidth = 2f * s
          )
          // Heavy rounded barrows pauldrons
          drawCircle(color = Color(0xFF4E342E), radius = 4.5f * s, center = Offset(base.x - 13f * s, base.y - 12f * s))
          drawCircle(color = Color(0xFF4E342E), radius = 4.5f * s, center = Offset(base.x + 13f * s, base.y - 12f * s))
        }
        bodyId.contains("ancestral", ignoreCase = true) -> {
          // Ancestral Robe Top: Raids celestial blue wizard top with gold astral trim
          drawPath(torsoPath, color = Color(0xFF0D47A1))
          drawPath(torsoPath, color = Color(0xFFFFD700), style = Stroke(1.8f * s))
          // White & gold collar
          drawCircle(color = Color.White, radius = 3f * s, center = Offset(base.x, base.y - 8f * s))
          drawCircle(color = Color(0xFFFFD700), radius = 3.5f * s, center = Offset(base.x, base.y - 8f * s), style = Stroke(1f * s))
        }
        bodyId.contains("bandos", ignoreCase = true) -> {
          // Bandos Chestplate: Heavy steel breastplate with large spiked left-shoulder pauldron
          drawPath(torsoPath, color = BandosBrown)
          drawPath(torsoPath, color = BandosSteel, style = Stroke(1.5f * s))
          // Spiked left pauldron
          drawOval(color = BandosSteel, topLeft = Offset(base.x - 18f * s, base.y - 17f * s), size = Size(9f * s, 8f * s))
          drawLine(
            color = Color(0xFFFFD700),
            start = Offset(base.x - 17f * s, base.y - 14f * s),
            end = Offset(base.x - 22f * s, base.y - 18f * s),
            strokeWidth = 2.5f * s,
            cap = StrokeCap.Round
          )
        }
        bodyId.contains("dragon", ignoreCase = true) -> {
          // Dragon Platebody: Vibrant crimson red with gold dragon crest
          drawPath(torsoPath, color = DragonRed)
          drawPath(torsoPath, color = DragonBright, style = Stroke(1.5f * s))
          drawCircle(color = Color(0xFFFFD700), radius = 3.5f * s, center = Offset(base.x, base.y - 5f * s))
        }
        bodyId.contains("armadyl", ignoreCase = true) -> {
          // Armadyl Chestplate: Avian gold breastplate with feather pauldrons
          drawPath(torsoPath, color = Color(0xFFB0BEC5))
          drawPath(torsoPath, color = Color(0xFFFFD700), style = Stroke(1.8f * s))
          drawOval(color = Color(0xFFFFD700), topLeft = Offset(base.x - 17f * s, base.y - 15f * s), size = Size(8f * s, 6f * s))
          drawOval(color = Color(0xFFFFD700), topLeft = Offset(base.x + 9f * s, base.y - 15f * s), size = Size(8f * s, 6f * s))
        }
        bodyId.contains("masori", ignoreCase = true) -> {
          // Masori Body: Dark desert leather with golden heiroglyph runes
          drawPath(torsoPath, color = Color(0xFF37474F))
          drawPath(torsoPath, color = Color(0xFFFFC107), style = Stroke(1.5f * s))
        }
        bodyId.contains("dhide", ignoreCase = true) || bodyId.contains("leather", ignoreCase = true) -> {
          // Black Dragonhide Body / Leather
          drawPath(torsoPath, color = Color(0xFF212121))
          drawPath(torsoPath, color = Color(0xFF424242), style = Stroke(1.2f * s))
        }
        bodyId.contains("fighter", ignoreCase = true) -> {
          // Fighter Torso: Barbarian spiked rib plate
          drawPath(torsoPath, color = Color(0xFF616161))
          drawPath(torsoPath, color = Color(0xFFD32F2F), style = Stroke(1.5f * s))
          // Red six-pack rib lines
          drawLine(color = Color(0xFFD32F2F), start = Offset(base.x, base.y - 10f * s), end = Offset(base.x, base.y + 3f * s), strokeWidth = 2f * s)
        }
        bodyId.contains("void", ignoreCase = true) -> {
          // Void Knight Top: Sleek white/black armor with blue knight crest
          drawPath(torsoPath, color = Color(0xFFECEFF1))
          drawPath(torsoPath, color = Color(0xFF263238), style = Stroke(1.5f * s))
          drawCircle(color = Color(0xFF00E5FF), radius = 3f * s, center = Offset(base.x, base.y - 5f * s))
        }
        bodyId.contains("manite", ignoreCase = true) || bodyId.contains("runite", ignoreCase = true) || bodyId.contains("rune", ignoreCase = true) -> {
          // Manite Platebody: Radiant pink plate with soft pink crest and pauldrons
          drawPath(torsoPath, color = Color(0xFFFF4081))
          drawPath(torsoPath, color = Color(0xFFFF80AB), style = Stroke(1.5f * s))
          drawCircle(color = Color(0xFFFFD1DC), radius = 3.5f * s, center = Offset(base.x, base.y - 5f * s))
          drawOval(color = Color(0xFFF50057), topLeft = Offset(base.x - 17f * s, base.y - 15f * s), size = Size(8f * s, 6f * s))
          drawOval(color = Color(0xFFF50057), topLeft = Offset(base.x + 9f * s, base.y - 15f * s), size = Size(8f * s, 6f * s))
          drawOval(color = Color(0xFFFFD1DC), topLeft = Offset(base.x - 17f * s, base.y - 15f * s), size = Size(8f * s, 6f * s), style = Stroke(1f * s))
          drawOval(color = Color(0xFFFFD1DC), topLeft = Offset(base.x + 9f * s, base.y - 15f * s), size = Size(8f * s, 6f * s), style = Stroke(1f * s))
        }
        else -> {
          // Steel / Iron Platebody
          drawPath(torsoPath, color = Color(0xFF455A64))
          drawPath(torsoPath, color = Color(0xFF90A4AE), style = Stroke(1.5f * s))
        }
      }
    }
  }

  /**
   * Layer 6: Head / Helmet Mesh
   */
  private fun drawHelmetLayer(
    scope: DrawScope,
    headCenter: Offset,
    headId: String?,
    s: Float,
    isFacingAway: Boolean = false,
    facingCos: Float = 0f
  ) {
    if (headId == null || headId.isEmpty() || headId.equals("none", ignoreCase = true)) return

    scope.run {
      val helmPath = Path().apply {
        moveTo(headCenter.x - 8f * s, headCenter.y + 6f * s)
        lineTo(headCenter.x - 9f * s, headCenter.y - 4f * s)
        lineTo(headCenter.x - 4f * s, headCenter.y - 11f * s)
        lineTo(headCenter.x + 4f * s, headCenter.y - 11f * s)
        lineTo(headCenter.x + 9f * s, headCenter.y - 4f * s)
        lineTo(headCenter.x + 8f * s, headCenter.y + 6f * s)
        close()
      }

      val visorShiftX = (facingCos * 3f * s).coerceIn(-3.5f * s, 3.5f * s)

      when {
        headId.contains("vanguard", ignoreCase = true) -> {
          // Vanguard Full Helm: Zarosian dark full helm with curved gold horns & purple visor
          drawPath(helmPath, color = VanguardDark)
          drawPath(helmPath, color = VanguardGold, style = Stroke(1.5f * s))
          if (!isFacingAway) {
            // Visor slit (Glowing purple) shifted laterally
            drawRect(color = Color(0xFFE040FB), topLeft = Offset(headCenter.x - 6f * s + visorShiftX, headCenter.y - 2f * s), size = Size(12f * s, 3f * s))
          } else {
            // Rear Zarosian occipital spine ridge
            drawLine(color = VanguardGold, start = Offset(headCenter.x, headCenter.y - 10f * s), end = Offset(headCenter.x, headCenter.y + 4f * s), strokeWidth = 2f * s)
          }
          // Horns
          drawLine(color = VanguardGold, start = Offset(headCenter.x - 7f * s, headCenter.y - 7f * s), end = Offset(headCenter.x - 12f * s, headCenter.y - 13f * s), strokeWidth = 2.5f * s, cap = StrokeCap.Round)
          drawLine(color = VanguardGold, start = Offset(headCenter.x + 7f * s, headCenter.y - 7f * s), end = Offset(headCenter.x + 12f * s, headCenter.y - 13f * s), strokeWidth = 2.5f * s, cap = StrokeCap.Round)
        }
        headId.contains("serpentine", ignoreCase = true) -> {
          // Serpentine Helm: Toxic teal scale helmet
          drawPath(helmPath, color = Color(0xFF004D40))
          drawPath(helmPath, color = Color(0xFF00E676), style = Stroke(1.5f * s))
          if (!isFacingAway) {
            drawRect(color = Color(0xFF76FF03), topLeft = Offset(headCenter.x - 5f * s + visorShiftX, headCenter.y - 1f * s), size = Size(10f * s, 2f * s))
          } else {
            drawLine(color = Color(0xFF00E676), start = Offset(headCenter.x, headCenter.y - 9f * s), end = Offset(headCenter.x, headCenter.y + 3f * s), strokeWidth = 2f * s)
          }
        }
        headId.contains("armadyl", ignoreCase = true) -> {
          // Armadyl Helmet: Avian gold mask with beak visor
          drawPath(helmPath, color = Color(0xFFB0BEC5))
          drawPath(helmPath, color = Color(0xFFFFD700), style = Stroke(1.8f * s))
          if (!isFacingAway) {
            drawLine(color = Color(0xFFFFD700), start = Offset(headCenter.x + visorShiftX, headCenter.y - 4f * s), end = Offset(headCenter.x + visorShiftX, headCenter.y + 4f * s), strokeWidth = 2.5f * s)
          }
        }
        headId.contains("dharok", ignoreCase = true) -> {
          // Dharok's Helm: Heavy rusted horned barrows helm
          drawPath(helmPath, color = Color(0xFF3E2723))
          drawPath(helmPath, color = Color(0xFF795548), style = Stroke(1.8f * s))
          if (!isFacingAway) {
            drawRect(color = Color(0xFFFF1744), topLeft = Offset(headCenter.x - 5f * s + visorShiftX, headCenter.y - 1f * s), size = Size(10f * s, 2.5f * s))
          }
          // Heavy barrows horns
          drawLine(color = Color(0xFF5D4037), start = Offset(headCenter.x - 8f * s, headCenter.y - 6f * s), end = Offset(headCenter.x - 13f * s, headCenter.y - 14f * s), strokeWidth = 3f * s, cap = StrokeCap.Round)
          drawLine(color = Color(0xFF5D4037), start = Offset(headCenter.x + 8f * s, headCenter.y - 6f * s), end = Offset(headCenter.x + 13f * s, headCenter.y - 14f * s), strokeWidth = 3f * s, cap = StrokeCap.Round)
        }
        headId.contains("ancestral", ignoreCase = true) -> {
          // Ancestral Hat: Tall conical mystic blue wizard hat with Raids brim
          val hatPath = Path().apply {
            moveTo(headCenter.x - 11f * s, headCenter.y - 2f * s)
            lineTo(headCenter.x + 11f * s, headCenter.y - 2f * s)
            lineTo(headCenter.x + 2f * s, headCenter.y - 20f * s)
            lineTo(headCenter.x - 2f * s, headCenter.y - 20f * s)
            close()
          }
          drawPath(hatPath, color = Color(0xFF0D47A1))
          drawPath(hatPath, color = Color(0xFFFFD700), style = Stroke(1.5f * s))
          drawCircle(color = Color(0xFFFFD700), radius = 3f * s, center = Offset(headCenter.x, headCenter.y - 12f * s))
        }
        headId.contains("slayer", ignoreCase = true) -> {
          // Slayer Helm: Spiked black skull mask with red spikes
          drawPath(helmPath, color = Color(0xFF212121))
          drawPath(helmPath, color = Color(0xFFFF1744), style = Stroke(1.5f * s))
          if (!isFacingAway) {
            drawRect(color = Color(0xFFFFD700), topLeft = Offset(headCenter.x - 5f * s + visorShiftX, headCenter.y - 2f * s), size = Size(10f * s, 3f * s))
          }
        }
        headId.contains("neitiznot", ignoreCase = true) || headId.contains("faceguard", ignoreCase = true) -> {
          // Neitiznot Faceguard: Winged warrior helm with gold trim
          drawPath(helmPath, color = Color(0xFF455A64))
          drawPath(helmPath, color = Color(0xFFFFD700), style = Stroke(1.5f * s))
        }
        headId.contains("manite", ignoreCase = true) || headId.contains("runite", ignoreCase = true) || headId.contains("rune", ignoreCase = true) -> {
          // Manite Full Helm: Radiant tempered pink manite with glowing pink visor slit
          drawPath(helmPath, color = Color(0xFFFF4081))
          drawPath(helmPath, color = Color(0xFFFF80AB), style = Stroke(1.5f * s))
          if (!isFacingAway) {
            drawRect(color = Color(0xFFFFD1DC), topLeft = Offset(headCenter.x - 5f * s + visorShiftX, headCenter.y - 2f * s), size = Size(10f * s, 2.5f * s))
          }
        }
        else -> {
          // Standard full helm
          drawPath(helmPath, color = Color(0xFF37474F))
          drawPath(helmPath, color = Color(0xFF78909C), style = Stroke(1.5f * s))
          if (!isFacingAway) {
            drawRect(color = Color.Black, topLeft = Offset(headCenter.x - 5f * s + visorShiftX, headCenter.y - 2f * s), size = Size(10f * s, 2.5f * s))
          }
        }
      }
    }
  }

  /**
   * Layer 7: Gloves / Hand Guards Mesh
   */
  private fun drawGlovesLayer(scope: DrawScope, weaponHand: Offset, shieldHand: Offset, glovesId: String?, s: Float) {
    scope.run {
      when {
        glovesId == null || glovesId.isEmpty() || glovesId.equals("none", ignoreCase = true) -> {
          // Bare skin hands
          drawCircle(color = SkinTone, radius = 3.5f * s, center = weaponHand)
          drawCircle(color = SkinTone, radius = 3.5f * s, center = shieldHand)
        }
        glovesId.contains("ferocious", ignoreCase = true) -> {
          // Ferocious Gloves: Spiked hydra leather with gold knuckles
          drawCircle(color = Color(0xFF3E2723), radius = 4f * s, center = weaponHand)
          drawCircle(color = Color(0xFF3E2723), radius = 4f * s, center = shieldHand)
          drawCircle(color = Color(0xFFFFD700), radius = 2f * s, center = weaponHand)
          drawCircle(color = Color(0xFFFFD700), radius = 2f * s, center = shieldHand)
        }
        glovesId.contains("barrows", ignoreCase = true) -> {
          // Barrows Gloves: Dark teal dragonhide with rivets
          drawCircle(color = Color(0xFF004D40), radius = 4f * s, center = weaponHand)
          drawCircle(color = Color(0xFF004D40), radius = 4f * s, center = shieldHand)
          drawCircle(color = Color(0xFFB0BEC5), radius = 1.5f * s, center = weaponHand)
          drawCircle(color = Color(0xFFB0BEC5), radius = 1.5f * s, center = shieldHand)
        }
        glovesId.contains("torment", ignoreCase = true) -> {
          // Torment Bracelet: Glowing cyan zenyte bracelet
          drawCircle(color = Color(0xFF00E5FF), radius = 4f * s, center = weaponHand)
          drawCircle(color = Color(0xFF00E5FF), radius = 4f * s, center = shieldHand)
        }
        else -> {
          // Generic Gloves
          drawCircle(color = Color(0xFF424242), radius = 3.8f * s, center = weaponHand)
          drawCircle(color = Color(0xFF424242), radius = 3.8f * s, center = shieldHand)
        }
      }
    }
  }

  /**
   * Layer 8: Main-hand Weapon Mesh (Right hand with dynamic attack swing)
   */
  private fun drawWeaponLayer(
    scope: DrawScope,
    handPos: Offset,
    scale: Float,
    weaponId: String,
    attackProgress: Float
  ) {
    scope.run {
      val s = scale
      val swingAngle = if (attackProgress > 0f) {
        (attackProgress * 120f - 40f) * (Math.PI / 180f).toFloat()
      } else {
        0f
      }

      val wId = weaponId.lowercase()

      when {
        wId.contains("scythe") || wId.contains("vitur") || wId.contains("doom_flame") -> {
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
          val bladeColor = if (wId.contains("doom")) Color(0xFFFF5722) else Color(0xFFFF1744)
          drawPath(bladePath, color = bladeColor)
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

        wId.contains("godsword") || wId.contains("ags") -> {
          // Massive Classic Godsword blade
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
            color = if (wId.contains("ancient")) Color(0xFFE040FB) else Color(0xFF00E5FF),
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

        wId.contains("bow") || wId.contains("twisted") -> {
          // Twisted Bow / Recurve Bow
          val bowTop = Offset(handPos.x + 4f * s, handPos.y - 22f * s)
          val bowBottom = Offset(handPos.x + 4f * s, handPos.y + 14f * s)
          val bowPath = Path().apply {
            moveTo(bowTop.x, bowTop.y)
            quadraticTo(handPos.x + 16f * s, handPos.y - 4f * s, bowBottom.x, bowBottom.y)
          }
          drawPath(bowPath, color = Color(0xFF4E342E), style = Stroke(width = 3.5f * s, cap = StrokeCap.Round))
          drawPath(bowPath, color = Color(0xFFFFD700), style = Stroke(width = 1f * s))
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

        wId.contains("claws") -> {
          // Dragon Claws (or): Quad golden dragon talons
          for (i in 0..3) {
            val clawY = handPos.y - 6f * s + (i * 3.5f * s)
            drawLine(
              color = Color(0xFFFFD700),
              start = Offset(handPos.x, clawY),
              end = Offset(handPos.x + 16f * s + cos(swingAngle) * 6f * s, clawY - 4f * s),
              strokeWidth = 2.2f * s,
              cap = StrokeCap.Round
            )
          }
        }

        wId.contains("whip") -> {
          // Abyssal Whip (Blood): Barbed curved spine whip
          val whipPath = Path().apply {
            moveTo(handPos.x, handPos.y)
            quadraticTo(
              handPos.x + 14f * s + cos(swingAngle) * 8f * s,
              handPos.y - 14f * s,
              handPos.x + 24f * s,
              handPos.y + 4f * s
            )
          }
          drawPath(whipPath, color = Color(0xFFD50000), style = Stroke(width = 2.5f * s, cap = StrokeCap.Round))
        }

        wId.contains("shadow") || wId.contains("tumeken") -> {
          // Tumeken's Shadow: Solar staff with radiant sun crest
          val staffEnd = Offset(handPos.x + 4f * s, handPos.y - 28f * s)
          drawLine(color = Color(0xFF2E1C14), start = handPos, end = staffEnd, strokeWidth = 3f * s)
          drawCircle(color = Color(0xFFFFD700), radius = 6f * s, center = staffEnd)
          drawCircle(color = Color(0xFFFF9100), radius = 3.5f * s, center = staffEnd)
        }

        wId.contains("korasi") -> {
          // Korasi's Sword: Cyan psionic energy saber
          val tip = Offset(handPos.x + 20f * s, handPos.y - 18f * s)
          drawLine(color = Color(0xFF00E5FF), start = handPos, end = tip, strokeWidth = 3.5f * s, cap = StrokeCap.Round)
          drawLine(color = Color.White, start = handPos, end = tip, strokeWidth = 1.5f * s)
        }

        wId.contains("greataxe") || wId.contains("dharok") -> {
          // Dharok's Greataxe: Heavy double-bladed rusted axe
          val axeShaftEnd = Offset(handPos.x + 12f * s, handPos.y - 24f * s)
          drawLine(color = Color(0xFF4E342E), start = handPos, end = axeShaftEnd, strokeWidth = 3.5f * s)
          // Heavy axe head
          val headPath = Path().apply {
            moveTo(axeShaftEnd.x - 8f * s, axeShaftEnd.y - 6f * s)
            lineTo(axeShaftEnd.x + 14f * s, axeShaftEnd.y - 8f * s)
            lineTo(axeShaftEnd.x + 10f * s, axeShaftEnd.y + 6f * s)
            lineTo(axeShaftEnd.x - 8f * s, axeShaftEnd.y + 4f * s)
            close()
          }
          drawPath(headPath, color = Color(0xFF3E2723))
          drawPath(headPath, color = Color(0xFF795548), style = Stroke(1.5f * s))
        }

        wId.contains("blowpipe") -> {
          // Toxic Blowpipe
          drawLine(
            color = Color(0xFF00E676),
            start = Offset(handPos.x - 2f * s, handPos.y - 6f * s),
            end = Offset(handPos.x + 16f * s, handPos.y - 14f * s),
            strokeWidth = 3.5f * s,
            cap = StrokeCap.Round
          )
        }

        wId.contains("scimitar") -> {
          // Curved Scimitar (Bronze / Iron / Steel / Mithril / Adamant / Manite / Dragon)
          val metalColor = when {
            wId.contains("bronze") -> Color(0xFF8C6239)
            wId.contains("iron") -> Color(0xFF6B7280)
            wId.contains("steel") -> Color(0xFF9CA3AF)
            wId.contains("mithril") -> Color(0xFF3F51B5)
            wId.contains("adamant") -> Color(0xFF2E7D32)
            wId.contains("manite") || wId.contains("runite") || wId.contains("rune") -> Color(0xFFFF4081)
            wId.contains("dragon") -> DragonBright
            else -> Color(0xFFD1D5DB)
          }
          val scimEnd = Offset(
            handPos.x + 22f * s + cos(swingAngle) * 8f * s,
            handPos.y - 18f * s - sin(swingAngle) * 8f * s
          )
          val scimPath = Path().apply {
            moveTo(handPos.x, handPos.y)
            quadraticTo(handPos.x + 12f * s, handPos.y - 12f * s, scimEnd.x, scimEnd.y)
            lineTo(scimEnd.x - 4f * s, scimEnd.y + 4f * s)
            quadraticTo(handPos.x + 6f * s, handPos.y - 8f * s, handPos.x, handPos.y)
            close()
          }
          drawPath(scimPath, color = metalColor)
          drawPath(scimPath, color = if (wId.contains("manite") || wId.contains("runite") || wId.contains("rune")) Color(0xFFFF80AB) else Color(0xFF1E1A16), style = Stroke(1f * s))
        }

        wId.contains("dagger") || wId.contains("dds") -> {
          // Dagger (Bronze / Iron / Steel / Manite / Dragon p++)
          val bladeColor = when {
            wId.contains("bronze") -> Color(0xFF8C6239)
            wId.contains("iron") -> Color(0xFF6B7280)
            wId.contains("steel") -> Color(0xFF9CA3AF)
            wId.contains("mithril") -> Color(0xFF3F51B5)
            wId.contains("adamant") -> Color(0xFF2E7D32)
            wId.contains("manite") || wId.contains("runite") || wId.contains("rune") -> Color(0xFFFF4081)
            else -> DragonBright
          }
          val daggerEnd = Offset(
            handPos.x + 16f * s + cos(swingAngle) * 8f * s,
            handPos.y - 12f * s - sin(swingAngle) * 8f * s
          )
          drawLine(color = bladeColor, start = handPos, end = daggerEnd, strokeWidth = 3.5f * s, cap = StrokeCap.Round)
          if (wId.contains("dds") || wId.contains("poison")) {
            drawCircle(color = Color(0xFF76FF03), radius = 2.5f * s, center = daggerEnd)
          }
        }

        wId.contains("axe") && !wId.contains("greataxe") -> {
          // Woodcutting / Battleaxe (Bronze / Iron / Steel / Mithril / Adamant / Manite / Dragon)
          val handleEnd = Offset(
            handPos.x + 18f * s + cos(swingAngle) * 10f * s,
            handPos.y - 18f * s - sin(swingAngle) * 10f * s
          )
          // Wooden shaft
          drawLine(color = Color(0xFF5D4037), start = handPos, end = handleEnd, strokeWidth = 3f * s, cap = StrokeCap.Round)
          // Axe head
          val axeHeadColor = when {
            wId.contains("bronze") -> Color(0xFF8C6239)
            wId.contains("iron") -> Color(0xFF6B7280)
            wId.contains("steel") -> Color(0xFF9CA3AF)
            wId.contains("mithril") -> Color(0xFF3F51B5)
            wId.contains("adamant") -> Color(0xFF2E7D32)
            wId.contains("manite") || wId.contains("runite") || wId.contains("rune") -> Color(0xFFFF4081)
            wId.contains("dragon") -> DragonBright
            else -> Color(0xFF8C6239)
          }
          val bladePath = Path().apply {
            moveTo(handleEnd.x, handleEnd.y)
            lineTo(handleEnd.x + 8f * s, handleEnd.y - 8f * s)
            lineTo(handleEnd.x + 12f * s, handleEnd.y + 4f * s)
            lineTo(handleEnd.x, handleEnd.y + 2f * s)
            close()
          }
          drawPath(bladePath, color = axeHeadColor)
          if (wId.contains("manite") || wId.contains("runite") || wId.contains("rune")) {
            drawPath(bladePath, color = Color(0xFFFFD1DC), style = Stroke(1f * s))
          }
        }

        wId.contains("pickaxe") || wId.contains("pick") -> {
          // Mining Pickaxe
          val handleEnd = Offset(
            handPos.x + 20f * s + cos(swingAngle) * 8f * s,
            handPos.y - 20f * s - sin(swingAngle) * 8f * s
          )
          drawLine(color = Color(0xFF4E342E), start = handPos, end = handleEnd, strokeWidth = 3f * s, cap = StrokeCap.Round)
          val pickColor = when {
            wId.contains("bronze") -> Color(0xFF8C6239)
            wId.contains("iron") -> Color(0xFF6B7280)
            wId.contains("steel") -> Color(0xFF9CA3AF)
            wId.contains("mithril") -> Color(0xFF3F51B5)
            wId.contains("adamant") -> Color(0xFF2E7D32)
            wId.contains("manite") || wId.contains("runite") || wId.contains("rune") -> Color(0xFFFF4081)
            wId.contains("dragon") -> DragonBright
            else -> Color(0xFF8C6239)
          }
          // Dual pointed pick head
          drawLine(
            color = pickColor,
            start = Offset(handleEnd.x - 7f * s, handleEnd.y - 4f * s),
            end = Offset(handleEnd.x + 9f * s, handleEnd.y + 4f * s),
            strokeWidth = 3.5f * s,
            cap = StrokeCap.Square
          )
        }

        wId.contains("rod") || wId.contains("fish") || wId.contains("net") -> {
          // Fishing Rod / Net
          val rodTip = Offset(
            handPos.x + 22f * s + cos(swingAngle) * 6f * s,
            handPos.y - 24f * s - sin(swingAngle) * 6f * s
          )
          drawLine(color = Color(0xFF8D6E63), start = handPos, end = rodTip, strokeWidth = 2.5f * s, cap = StrokeCap.Round)
          // Dangling fishing line
          val lineEnd = Offset(rodTip.x + 4f * s, rodTip.y + 16f * s)
          drawLine(color = Color(0xCCFFFFFF), start = rodTip, end = lineEnd, strokeWidth = 1f * s)
          drawCircle(color = Color(0xFFFF1744), radius = 2f * s, center = lineEnd)
        }

        wId.contains("hammer") -> {
          // Smithing Hammer
          val handleEnd = Offset(
            handPos.x + 14f * s + cos(swingAngle) * 6f * s,
            handPos.y - 14f * s - sin(swingAngle) * 6f * s
          )
          drawLine(color = Color(0xFF4E342E), start = handPos, end = handleEnd, strokeWidth = 3f * s, cap = StrokeCap.Round)
          drawRect(
            color = Color(0xFF616161),
            topLeft = Offset(handleEnd.x - 5f * s, handleEnd.y - 5f * s),
            size = Size(10f * s, 8f * s)
          )
        }

        wId.contains("maul") -> {
          // Granite Maul: Heavy stone hammer
          val maulEnd = Offset(handPos.x + 8f * s, handPos.y - 20f * s)
          drawLine(color = Color(0xFF4E342E), start = handPos, end = maulEnd, strokeWidth = 3.5f * s)
          drawRect(color = Color(0xFF616161), topLeft = Offset(maulEnd.x - 6f * s, maulEnd.y - 6f * s), size = Size(12f * s, 10f * s))
        }

        wId.equals("none", ignoreCase = true) || wId.equals("fist", ignoreCase = true) || wId.isEmpty() -> {
          // Unarmed Fist
          if (attackProgress in 0.1f..0.8f) {
            val punchOffset = attackProgress * 12f * s
            drawCircle(color = SkinTone, radius = 4f * s, center = Offset(handPos.x + punchOffset, handPos.y))
          }
        }

        else -> {
          // Default One-Handed Sword
          val swordTip = Offset(handPos.x + 18f * s, handPos.y - 16f * s)
          drawLine(color = Color(0xFFB0BEC5), start = handPos, end = swordTip, strokeWidth = 3f * s, cap = StrokeCap.Round)
          drawLine(color = Color(0xFFFFD700), start = Offset(handPos.x - 3f * s, handPos.y - 2f * s), end = Offset(handPos.x + 3f * s, handPos.y - 2f * s), strokeWidth = 2.5f * s)
        }
      }
    }
  }

  /**
   * Layer 9: Off-hand Shield Mesh (Left hand - only rendered if not using 2-handed weapon)
   */
  private fun drawShieldLayer(
    scope: DrawScope,
    shieldPos: Offset,
    scale: Float,
    shieldId: String?,
    weaponId: String
  ) {
    val wId = weaponId.lowercase()
    // Classic 2-Handed Weapons do NOT render shields
    val isTwoHanded = wId.contains("scythe") || wId.contains("godsword") || wId.contains("ags") ||
      wId.contains("bow") || wId.contains("twisted") || wId.contains("claws") ||
      wId.contains("greataxe") || wId.contains("shadow") || wId.contains("blowpipe") || wId.contains("maul")

    if (isTwoHanded) return
    if (shieldId == null || shieldId.isEmpty() || shieldId.equals("none", ignoreCase = true)) return

    scope.run {
      val s = scale
      val sId = shieldId.lowercase()

      val shieldPath = Path().apply {
        moveTo(shieldPos.x, shieldPos.y - 10f * s)
        lineTo(shieldPos.x + 8f * s, shieldPos.y - 6f * s)
        lineTo(shieldPos.x + 6f * s, shieldPos.y + 8f * s)
        lineTo(shieldPos.x, shieldPos.y + 12f * s)
        lineTo(shieldPos.x - 6f * s, shieldPos.y + 8f * s)
        lineTo(shieldPos.x - 8f * s, shieldPos.y - 6f * s)
        close()
      }

      when {
        sId.contains("elysian") -> {
          // Elysian Spirit Shield: Royal blue with glowing cyan holy sigil
          drawPath(shieldPath, color = Color(0xFF1A237E))
          drawPath(shieldPath, color = ElysianCyan, style = Stroke(2f * s))
          drawLine(color = ElysianCyan, start = Offset(shieldPos.x, shieldPos.y - 6f * s), end = Offset(shieldPos.x, shieldPos.y + 7f * s), strokeWidth = 2f * s)
          drawLine(color = ElysianCyan, start = Offset(shieldPos.x - 4f * s, shieldPos.y - 2f * s), end = Offset(shieldPos.x + 4f * s, shieldPos.y - 2f * s), strokeWidth = 2f * s)
        }
        sId.contains("divine") -> {
          // Divine Spirit Shield: Emerald green with glowing holy Divine sigil
          drawPath(shieldPath, color = Color(0xFF1B5E20))
          drawPath(shieldPath, color = Color(0xFF00E676), style = Stroke(2f * s))
          drawLine(color = Color(0xFFFFEB3B), start = Offset(shieldPos.x, shieldPos.y - 6f * s), end = Offset(shieldPos.x, shieldPos.y + 7f * s), strokeWidth = 2f * s)
          drawLine(color = Color(0xFFFFEB3B), start = Offset(shieldPos.x - 4f * s, shieldPos.y - 2f * s), end = Offset(shieldPos.x + 4f * s, shieldPos.y - 2f * s), strokeWidth = 2f * s)
        }
        sId.contains("spectral") -> {
          // Spectral Spirit Shield: Violet/magenta
          drawPath(shieldPath, color = Color(0xFF4A148C))
          drawPath(shieldPath, color = Color(0xFFE040FB), style = Stroke(2f * s))
        }
        sId.contains("avernic") || sId.contains("defender") -> {
          // Avernic Defender: Demonic crimson parrying dagger/buckler with horned blade
          val defPath = Path().apply {
            moveTo(shieldPos.x - 2f * s, shieldPos.y - 12f * s)
            lineTo(shieldPos.x + 4f * s, shieldPos.y - 10f * s)
            lineTo(shieldPos.x + 3f * s, shieldPos.y + 8f * s)
            lineTo(shieldPos.x - 3f * s, shieldPos.y + 8f * s)
            close()
          }
          drawPath(defPath, color = Color(0xFFB71C1C))
          drawPath(defPath, color = Color(0xFFFFD700), style = Stroke(1.5f * s))
        }
        sId.contains("dragonfire") || sId.contains("dfs") -> {
          // Dragonfire Shield: Dark dragon scales with glowing orange dragon maw
          drawPath(shieldPath, color = Color(0xFF212121))
          drawPath(shieldPath, color = Color(0xFFFF5722), style = Stroke(2f * s))
          drawCircle(color = Color(0xFFFF9100), radius = 3.5f * s, center = shieldPos)
        }
        sId.contains("manite") || sId.contains("runite") || sId.contains("rune") -> {
          // Manite Kiteshield: Radiant pink shield with glowing pink boss and rim
          drawPath(shieldPath, color = Color(0xFFFF4081))
          drawPath(shieldPath, color = Color(0xFFFF80AB), style = Stroke(1.8f * s))
          drawCircle(color = Color(0xFFFFD1DC), radius = 3f * s, center = shieldPos)
        }
        else -> {
          // Standard Shield
          drawPath(shieldPath, color = Color(0xFF37474F))
          drawPath(shieldPath, color = Color(0xFFFFD700), style = Stroke(1.5f * s))
        }
      }
    }
  }

  /**
   * Layer 10: Overhead Prayer, Wilderness Skull & Status Health Bar
   */
  private fun drawOverheadAndStatusLayer(
    scope: DrawScope,
    base: Offset,
    headCenter: Offset,
    activePrayer: OverheadPrayer,
    isSkulled: Boolean,
    hpPercent: Float,
    scale: Float
  ) {
    scope.run {
      val s = scale

      // 1. Overhead Prayer Icon
      if (activePrayer != OverheadPrayer.NONE) {
        val prayCenter = Offset(headCenter.x, headCenter.y - 24f * s)
        drawOverheadPrayer(this, prayCenter, activePrayer, s)
      }

      // 2. Overhead Wilderness Skull
      if (isSkulled) {
        val skullCenter = Offset(headCenter.x, headCenter.y - (if (activePrayer != OverheadPrayer.NONE) 36f else 22f) * s)
        drawSkull(this, skullCenter, s)
      }

      // 3. Classic Health Bar (segment green / red) - Only visible when damaged
      if (hpPercent < 0.999f) {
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
  }

  /**
   * Draws authentic overhead prayer icons (Protect from Melee, Missiles, Magic, Piety, Rigour, Augury, Smite, Redemption, Retribution).
   */
  fun drawOverheadPrayer(scope: DrawScope, center: Offset, prayer: OverheadPrayer, scale: Float) {
    scope.run {
      val s = scale
      when (prayer) {
        OverheadPrayer.PROTECT_MELEE -> {
          // Protect from Melee: Round wooden shield with gold rim + 2 crossed silver swords
          drawCircle(color = Color(0xFF4E342E), radius = 8.5f * s, center = center)
          drawCircle(color = Color(0xFFFFD700), radius = 8.5f * s, center = center, style = Stroke(1.5f * s))
          drawCircle(color = Color(0xFF2E1B10), radius = 4f * s, center = center)
          // Sword 1 (top-left to bottom-right)
          drawLine(
            color = Color(0xFFE0E0E0),
            start = Offset(center.x - 5.5f * s, center.y - 5.5f * s),
            end = Offset(center.x + 5.5f * s, center.y + 5.5f * s),
            strokeWidth = 2.2f * s,
            cap = StrokeCap.Round
          )
          // Sword 2 (top-right to bottom-left)
          drawLine(
            color = Color(0xFFE0E0E0),
            start = Offset(center.x + 5.5f * s, center.y - 5.5f * s),
            end = Offset(center.x - 5.5f * s, center.y + 5.5f * s),
            strokeWidth = 2.2f * s,
            cap = StrokeCap.Round
          )
          // Gold hilts
          drawCircle(color = Color(0xFFFFD700), radius = 1.6f * s, center = Offset(center.x - 5.5f * s, center.y - 5.5f * s))
          drawCircle(color = Color(0xFFFFD700), radius = 1.6f * s, center = Offset(center.x + 5.5f * s, center.y - 5.5f * s))
        }
        OverheadPrayer.PROTECT_MISSILES -> {
          // Protect from Missiles: Green hunter shield with downward arrow
          drawCircle(color = Color(0xFF1B5E20), radius = 8.5f * s, center = center)
          drawCircle(color = Color(0xFFFFD700), radius = 8.5f * s, center = center, style = Stroke(1.5f * s))
          // Arrow shaft
          drawLine(
            color = Color(0xFFFFF9C4),
            start = Offset(center.x, center.y - 6f * s),
            end = Offset(center.x, center.y + 3f * s),
            strokeWidth = 2.2f * s
          )
          // Arrow fletching (top)
          drawLine(color = Color(0xFF81C784), start = Offset(center.x - 3f * s, center.y - 5f * s), end = Offset(center.x, center.y - 3f * s), strokeWidth = 1.5f * s)
          drawLine(color = Color(0xFF81C784), start = Offset(center.x + 3f * s, center.y - 5f * s), end = Offset(center.x, center.y - 3f * s), strokeWidth = 1.5f * s)
          // Arrow point (downward)
          val arrowHead = Path().apply {
            moveTo(center.x, center.y + 6.5f * s)
            lineTo(center.x - 3.5f * s, center.y + 2f * s)
            lineTo(center.x + 3.5f * s, center.y + 2f * s)
            close()
          }
          drawPath(arrowHead, color = Color(0xFFFFF59D))
        }
        OverheadPrayer.PROTECT_MAGIC -> {
          // Protect from Magic: Arcane blue ring with glowing magic spark
          drawCircle(color = Color(0xFF006064), radius = 8.5f * s, center = center)
          drawCircle(color = Color(0xFF00E5FF), radius = 8.5f * s, center = center, style = Stroke(1.5f * s))
          drawCircle(color = Color(0xFF80DEEA), radius = 4f * s, center = center)
          // 4-pointed glowing magic star
          drawLine(color = Color.White, start = Offset(center.x - 5f * s, center.y), end = Offset(center.x + 5f * s, center.y), strokeWidth = 1.8f * s)
          drawLine(color = Color.White, start = Offset(center.x, center.y - 5f * s), end = Offset(center.x, center.y + 5f * s), strokeWidth = 1.8f * s)
          drawCircle(color = Color.White, radius = 1.8f * s, center = center)
        }
        OverheadPrayer.PIETY -> {
          // Radiant knight helm with gold crest
          drawCircle(color = Color(0xFF37474F), radius = 8.5f * s, center = center)
          drawCircle(color = Color(0xFFFFD700), radius = 8.5f * s, center = center, style = Stroke(1.5f * s))
          drawRect(
            color = Color(0xFFECEFF1),
            topLeft = Offset(center.x - 4f * s, center.y - 3f * s),
            size = Size(8f * s, 6f * s)
          )
          drawRect(
            color = Color(0xFF263238),
            topLeft = Offset(center.x - 3f * s, center.y - 1f * s),
            size = Size(6f * s, 1.5f * s)
          )
          drawCircle(color = Color(0xFFFFD700), radius = 2f * s, center = Offset(center.x, center.y - 4f * s))
        }
        OverheadPrayer.RIGOUR -> {
          // Golden eagle silhouette with crosshair
          drawCircle(color = Color(0xFFE65100), radius = 8.5f * s, center = center)
          drawCircle(color = Color(0xFFFFD700), radius = 8.5f * s, center = center, style = Stroke(1.5f * s))
          val eaglePath = Path().apply {
            moveTo(center.x, center.y - 4f * s)
            lineTo(center.x - 4.5f * s, center.y + 3f * s)
            lineTo(center.x, center.y + 1f * s)
            lineTo(center.x + 4.5f * s, center.y + 3f * s)
            close()
          }
          drawPath(eaglePath, color = Color(0xFFFFD54F))
        }
        OverheadPrayer.AUGURY -> {
          // Mystic ancient eye
          drawCircle(color = Color(0xFF311B92), radius = 8.5f * s, center = center)
          drawCircle(color = Color(0xFFB388FF), radius = 8.5f * s, center = center, style = Stroke(1.5f * s))
          drawCircle(color = Color(0xFFE040FB), radius = 4f * s, center = center)
          drawCircle(color = Color.White, radius = 1.8f * s, center = center)
        }
        OverheadPrayer.SMITE -> {
          // Smite prayer skull
          drawSkull(scope, center, scale * 1.2f)
        }
        OverheadPrayer.NONE -> {}
      }
    }
  }

  /**
   * Draws classic Classic white skull with crossed bones.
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
   * Draws the iconic Classic Click Markers:
   * - Yellow 'X' for walking to a tile
   * - Red 'X' for attacking an entity or interacting with an object
   */
  /**
   * Draws authentic Realm Quest 4-chevron expanding cross click marker (Yellow for ground walk, Red for object/NPC interact).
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
      val expand = progress * 6f * s
      val outer = (13f * s) + expand
      val mid = (7f * s) + expand * 0.7f
      val inner = (3.5f * s) + expand * 0.4f

      val strokeW = (2.6f - progress * 0.8f).coerceAtLeast(1.4f) * s

      val primaryColor = if (isRedInteract) {
        Color(0xFFFF0000).copy(alpha = alpha)
      } else {
        Color(0xFFFFFF00).copy(alpha = alpha)
      }
      val shadowColor = Color.Black.copy(alpha = alpha * 0.75f)

      fun drawCrossLayer(offset: Offset, color: Color) {
        val cx = center.x + offset.x
        val cy = center.y + offset.y

        // Top-Left Chevron pointing inward
        drawLine(color = color, start = Offset(cx - outer, cy - mid), end = Offset(cx - inner, cy - inner), strokeWidth = strokeW, cap = StrokeCap.Square)
        drawLine(color = color, start = Offset(cx - mid, cy - outer), end = Offset(cx - inner, cy - inner), strokeWidth = strokeW, cap = StrokeCap.Square)

        // Top-Right Chevron pointing inward
        drawLine(color = color, start = Offset(cx + outer, cy - mid), end = Offset(cx + inner, cy - inner), strokeWidth = strokeW, cap = StrokeCap.Square)
        drawLine(color = color, start = Offset(cx + mid, cy - outer), end = Offset(cx + inner, cy - inner), strokeWidth = strokeW, cap = StrokeCap.Square)

        // Bottom-Left Chevron pointing inward
        drawLine(color = color, start = Offset(cx - outer, cy + mid), end = Offset(cx - inner, cy + inner), strokeWidth = strokeW, cap = StrokeCap.Square)
        drawLine(color = color, start = Offset(cx - mid, cy + outer), end = Offset(cx - inner, cy + inner), strokeWidth = strokeW, cap = StrokeCap.Square)

        // Bottom-Right Chevron pointing inward
        drawLine(color = color, start = Offset(cx + outer, cy + mid), end = Offset(cx + inner, cy + inner), strokeWidth = strokeW, cap = StrokeCap.Square)
        drawLine(color = color, start = Offset(cx + mid, cy + outer), end = Offset(cx + inner, cy + inner), strokeWidth = strokeW, cap = StrokeCap.Square)

        // Center crosshair diamond
        val centerSize = 2f * s
        drawRect(
          color = color,
          topLeft = Offset(cx - centerSize / 2f, cy - centerSize / 2f),
          size = Size(centerSize, centerSize)
        )
      }

      // Draw shadow layer first (offset by 1.5px)
      drawCrossLayer(Offset(1.5f * s, 1.5f * s), shadowColor)
      // Draw foreground bright cross
      drawCrossLayer(Offset.Zero, primaryColor)

      if (isRedInteract) {
        // Red interaction combat flare dot
        drawCircle(
          color = Color(0xFFFF5252).copy(alpha = alpha * 0.45f),
          radius = (outer * 1.15f),
          center = center,
          style = Stroke(1.2f * s)
        )
      }
    }
  }

  /**
   * Draws a Plugin-style True Tile or Destination Tile outline on the ground grid.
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
   * Draws a Danger Tile Telegraph (red pulsing warning zone with countdown outline).
   */
  fun drawDangerTelegraphTile(
    scope: DrawScope,
    tileCenter: Offset,
    tileWidth: Float,
    tileHeight: Float,
    pulseAlpha: Float = 0.4f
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

      // Red translucent danger fill
      drawPath(path = path, color = Color(0xFFFF1744).copy(alpha = (0.35f + 0.35f * pulseAlpha).coerceIn(0.1f, 0.8f)))
      // Bold Crimson border
      drawPath(path = path, color = Color(0xFFFF1744), style = Stroke(width = 3.0f, join = StrokeJoin.Miter))

      // Warning circle in the center
      drawCircle(
        color = Color(0xFFFF1744).copy(alpha = 0.8f),
        radius = (tileHeight * 0.25f),
        center = tileCenter,
        style = Stroke(width = 2.0f)
      )
    }
  }

  /**
   * Draws a small cute pet follower (e.g. miniature Goblin Warlord).
   */
  fun drawPetEntity(
    scope: DrawScope,
    center: Offset,
    petEmoji: String = "👺",
    scale: Float = 1.0f
  ) {
    scope.run {
      val s = scale * 0.65f // cute smaller size
      // Subtle shadow under pet
      drawOval(
        color = Color(0x66000000),
        topLeft = Offset(center.x - 10f * s, center.y - 4f * s),
        size = androidx.compose.ui.geometry.Size(20f * s, 8f * s)
      )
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
   * Draws interactive Classic world objects (Trees, Rocks, Bank Chest, Wilderness Ditch, Altar, Loot).
   */
  fun drawWorldObject(
    scope: DrawScope,
    center: Offset,
    type: String, // "yew_tree", "runite_rock", "bank_chest", "ditch", "prayer_altar", "loot_coins"
    scale: Float = 1.0f
  ) {
    scope.run {
      val s = scale
      val normType = type.lowercase()
      when {
        normType in listOf("fishing_spot", "fly_fishing_spot", "net_spot", "lobster_spot", "harpoon_spot") || normType.contains("fish") -> {
          drawFishingSpot(this, center, s, normType)
        }

        normType in listOf("tree_stump", "stump") || normType.contains("stump") -> {
          drawTreeStump(this, center, s)
        }

        normType in listOf("tree", "normal_tree", "oak_tree", "willow_tree", "maple_tree", "yew_tree", "magic_tree", "banana_tree", "dead_tree") || normType.contains("tree") -> {
          if (normType == "spirit_tree") {
            // Grand Tree / Spirit Tree with massive ancient face
            drawCircle(color = Color(0xFF264015), radius = 34f * s, center = Offset(center.x, center.y - 38f * s))
            drawCircle(color = Color(0xFF385E1E), radius = 26f * s, center = Offset(center.x - 10f * s, center.y - 44f * s))
            drawCircle(color = Color(0xFF4C7D29), radius = 24f * s, center = Offset(center.x + 12f * s, center.y - 42f * s))

            // Massive hollow trunk with bark ridges
            drawRect(color = Color(0xFF3B2314), topLeft = Offset(center.x - 16f * s, center.y - 16f * s), size = Size(32f * s, 34f * s))
            drawRect(color = Color(0xFF24140A), topLeft = Offset(center.x - 16f * s, center.y - 16f * s), size = Size(32f * s, 34f * s), style = Stroke(2f * s))

            // Carved ancient wooden face
            drawOval(color = Color(0xFF150A05), topLeft = Offset(center.x - 10f * s, center.y - 4f * s), size = Size(6f * s, 8f * s))
            drawOval(color = Color(0xFF150A05), topLeft = Offset(center.x + 4f * s, center.y - 4f * s), size = Size(6f * s, 8f * s))
            drawCircle(color = Color(0xFFFFEE33), radius = 1.5f * s, center = Offset(center.x - 7f * s, center.y))
            drawCircle(color = Color(0xFFFFEE33), radius = 1.5f * s, center = Offset(center.x + 7f * s, center.y))
            drawArc(color = Color(0xFF150A05), startAngle = 20f, sweepAngle = 140f, useCenter = false, topLeft = Offset(center.x - 8f * s, center.y + 4f * s), size = Size(16f * s, 8f * s), style = Stroke(2f * s, cap = StrokeCap.Round))
          } else {
            drawTree(this, center, s, normType)
          }
        }

        normType in listOf("copper_rock", "tin_rock", "iron_rock", "coal_rock", "mithril_rock", "adamant_rock", "runite_rock", "empty_rock", "rock") || normType.contains("rock") || normType.contains("ore") -> {
          drawMiningRock(this, center, s, normType)
        }

        normType == "bank_booth" -> {
          // Classic Classic Wooden Bank Counter with Brass Vertical Bars Grille
          drawRect(color = Color(0xFF4E342E), topLeft = Offset(center.x - 18f * s, center.y - 6f * s), size = Size(36f * s, 22f * s))
          drawRect(color = Color(0xFF2E1C14), topLeft = Offset(center.x - 18f * s, center.y - 6f * s), size = Size(36f * s, 22f * s), style = Stroke(2f * s))
          drawLine(color = Color(0xFFFFD700), start = Offset(center.x - 18f * s, center.y - 6f * s), end = Offset(center.x + 18f * s, center.y - 6f * s), strokeWidth = 2.5f * s)

          for (i in -4..4) {
            val barX = center.x + i * 4f * s
            drawLine(color = Color(0xFFC5A059), start = Offset(barX, center.y - 6f * s), end = Offset(barX, center.y - 24f * s), strokeWidth = 1.8f * s)
          }
          drawLine(color = Color(0xFFFFD700), start = Offset(center.x - 18f * s, center.y - 24f * s), end = Offset(center.x + 18f * s, center.y - 24f * s), strokeWidth = 2.5f * s)
        }

        normType == "bank_chest" -> {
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
          drawRect(
            color = Color(0xFFFFD700),
            topLeft = Offset(center.x - 3f * s, center.y - 2f * s),
            size = Size(6f * s, 7f * s)
          )
        }

        normType == "water_fountain" -> {
          // Grand Market Multi-Tier Stone Fountain with spraying water
          drawOval(color = Color(0xFF424242), topLeft = Offset(center.x - 22f * s, center.y - 4f * s), size = Size(44f * s, 20f * s))
          drawOval(color = Color(0xFF0288D1), topLeft = Offset(center.x - 19f * s, center.y - 2f * s), size = Size(38f * s, 16f * s))
          drawOval(color = Color(0xFF4FC3F7), topLeft = Offset(center.x - 15f * s, center.y + 1f * s), size = Size(30f * s, 10f * s))

          drawRect(color = Color(0xFF616161), topLeft = Offset(center.x - 5f * s, center.y - 16f * s), size = Size(10f * s, 16f * s))
          drawOval(color = Color(0xFF424242), topLeft = Offset(center.x - 12f * s, center.y - 20f * s), size = Size(24f * s, 8f * s))
          drawOval(color = Color(0xFF4FC3F7), topLeft = Offset(center.x - 10f * s, center.y - 19f * s), size = Size(20f * s, 6f * s))

          drawLine(color = Color(0xDDFFFFFF), start = Offset(center.x, center.y - 20f * s), end = Offset(center.x, center.y - 30f * s), strokeWidth = 2f * s)
          drawLine(color = Color(0xBB81D4FA), start = Offset(center.x, center.y - 26f * s), end = Offset(center.x - 8f * s, center.y - 14f * s), strokeWidth = 1.5f * s)
          drawLine(color = Color(0xBB81D4FA), start = Offset(center.x, center.y - 26f * s), end = Offset(center.x + 8f * s, center.y - 14f * s), strokeWidth = 1.5f * s)
        }

        normType in listOf("prayer_altar", "altar") -> {
          // Chaos / Prayer Altar with red unholy flames
          drawRect(color = Color(0xFF212121), topLeft = Offset(center.x - 18f * s, center.y - 8f * s), size = Size(36f * s, 18f * s))
          drawRect(color = Color(0xFF000000), topLeft = Offset(center.x - 18f * s, center.y - 8f * s), size = Size(36f * s, 18f * s), style = Stroke(2f * s))
          drawRect(color = Color(0xFFB71C1C), topLeft = Offset(center.x - 12f * s, center.y - 6f * s), size = Size(24f * s, 14f * s))
          drawCircle(color = Color(0xFFFFD700), radius = 4f * s, center = Offset(center.x, center.y))
          drawCircle(color = Color(0xFFFF1744), radius = 5f * s, center = Offset(center.x - 14f * s, center.y - 14f * s))
          drawCircle(color = Color(0xFFFF9100), radius = 2.5f * s, center = Offset(center.x - 14f * s, center.y - 14f * s))
          drawCircle(color = Color(0xFFFF1744), radius = 5f * s, center = Offset(center.x + 14f * s, center.y - 14f * s))
          drawCircle(color = Color(0xFFFF9100), radius = 2.5f * s, center = Offset(center.x + 14f * s, center.y - 14f * s))
        }

        normType == "teleport_obelisk" -> {
          // Ancient Wilderness Teleport Obelisk (Pillars + Swirling Purple Vortex)
          drawCircle(color = Color(0xAA9C27B0), radius = 16f * s, center = center)
          drawCircle(color = Color(0xEEBA68C8), radius = 8f * s, center = center)
          val cornerOffsets = listOf(
            Offset(center.x - 16f * s, center.y - 10f * s),
            Offset(center.x + 16f * s, center.y - 10f * s),
            Offset(center.x - 14f * s, center.y + 10f * s),
            Offset(center.x + 14f * s, center.y + 10f * s)
          )
          for (c in cornerOffsets) {
            drawRect(color = Color(0xFF424242), topLeft = Offset(c.x - 3f * s, c.y - 18f * s), size = Size(6f * s, 20f * s))
            drawRect(color = Color(0xFF212121), topLeft = Offset(c.x - 3f * s, c.y - 18f * s), size = Size(6f * s, 20f * s), style = Stroke(1f * s))
            drawCircle(color = Color(0xFFE040FB), radius = 2f * s, center = Offset(c.x, c.y - 20f * s))
          }
        }

        normType == "furnace" -> {
          // Clay brick furnace with glowing fire
          drawRect(color = Color(0xFF5D4037), topLeft = Offset(center.x - 16f * s, center.y - 14f * s), size = Size(32f * s, 26f * s))
          drawRect(color = Color(0xFF3E2723), topLeft = Offset(center.x - 16f * s, center.y - 14f * s), size = Size(32f * s, 26f * s), style = Stroke(2f * s))
          drawArc(color = Color(0xFFFF5722), startAngle = 180f, sweepAngle = 180f, useCenter = true, topLeft = Offset(center.x - 10f * s, center.y - 6f * s), size = Size(20f * s, 16f * s))
          drawCircle(color = Color(0xFFFFEE33), radius = 5f * s, center = Offset(center.x, center.y + 1f * s))
        }

        normType == "anvil" -> {
          // Blacksmith Iron Anvil on wooden stump
          drawRect(color = Color(0xFF4E342E), topLeft = Offset(center.x - 8f * s, center.y - 2f * s), size = Size(16f * s, 12f * s))
          val anvilPath = Path().apply {
            moveTo(center.x - 12f * s, center.y - 6f * s)
            lineTo(center.x + 12f * s, center.y - 6f * s)
            lineTo(center.x + 8f * s, center.y - 1f * s)
            lineTo(center.x - 8f * s, center.y - 1f * s)
            close()
          }
          drawPath(anvilPath, color = Color(0xFF616161))
          drawPath(anvilPath, color = Color(0xFF212121), style = Stroke(1.5f * s))
        }

        normType == "wooden_fence" -> {
          // Outpost Wooden Fence Post & Rails
          drawRect(color = Color(0xFF5D4037), topLeft = Offset(center.x - 3f * s, center.y - 14f * s), size = Size(6f * s, 22f * s))
          drawRect(color = Color(0xFF3E2723), topLeft = Offset(center.x - 3f * s, center.y - 14f * s), size = Size(6f * s, 22f * s), style = Stroke(1f * s))
          drawLine(color = Color(0xFF6D4C41), start = Offset(center.x - 16f * s, center.y - 8f * s), end = Offset(center.x + 16f * s, center.y - 8f * s), strokeWidth = 2.5f * s)
          drawLine(color = Color(0xFF6D4C41), start = Offset(center.x - 16f * s, center.y + 2f * s), end = Offset(center.x + 16f * s, center.y + 2f * s), strokeWidth = 2.5f * s)
        }

        normType == "flowerbed" -> {
          drawOval(color = Color(0xFF33691E), topLeft = Offset(center.x - 14f * s, center.y - 6f * s), size = Size(28f * s, 14f * s))
          drawCircle(color = Color(0xFFFF1744), radius = 2.5f * s, center = Offset(center.x - 6f * s, center.y - 2f * s))
          drawCircle(color = Color(0xFFFFEE33), radius = 2.5f * s, center = Offset(center.x + 4f * s, center.y - 1f * s))
          drawCircle(color = Color(0xFFFF1744), radius = 2.5f * s, center = Offset(center.x, center.y + 2f * s))
        }

        normType == "bones" -> {
          drawCircle(color = Color(0xFFEEEEEE), radius = 3.5f * s, center = Offset(center.x, center.y - 2f * s))
          drawLine(color = Color(0xFFEEEEEE), start = Offset(center.x - 7f * s, center.y + 4f * s), end = Offset(center.x + 7f * s, center.y + 4f * s), strokeWidth = 2f * s, cap = StrokeCap.Round)
        }

        normType == "loot_coins" -> {
          drawCircle(color = Color(0xFFFFD700), radius = 5f * s, center = Offset(center.x - 3f * s, center.y + 2f * s))
          drawCircle(color = Color(0xFFFFEA00), radius = 4.5f * s, center = Offset(center.x + 3f * s, center.y))
          drawCircle(color = Color(0xFFFFC107), radius = 4f * s, center = Offset(center.x, center.y - 3f * s))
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

        else -> {
          // Generic natural feature fallback
          drawRect(color = Color(0xFF5D4037), topLeft = Offset(center.x - 10f * s, center.y - 10f * s), size = Size(20f * s, 20f * s))
        }
      }
    }
  }

  /**
   * Draws dynamic fishing spots with real-time swirling water whirlpools, expanding ripple rings,
   * and jumping silver/salmon fish leaping gracefully out of the water!
   */
  private fun drawFishingSpot(scope: DrawScope, center: Offset, s: Float, type: String) {
    with(scope) {
      val time = System.currentTimeMillis()
      val seed = ((center.x * 37.1f + center.y * 19.3f).toLong()) and 0xFFFFL

      // 1. Water Whirlpool / Swirling Ripples
      val ring1 = ((time + seed) % 1800L) / 1800f
      val ring2 = ((time + seed + 900L) % 1800L) / 1800f

      // Water surface shadow/depth
      drawOval(
        color = Color(0x33004D40),
        topLeft = Offset(center.x - 18f * s, center.y - 7f * s),
        size = Size(36f * s, 14f * s)
      )

      // Cyan whirlpool core
      drawOval(
        brush = Brush.radialGradient(
          colors = listOf(Color(0x8800E5FF), Color(0x440097A7), Color.Transparent),
          center = center,
          radius = 20f * s
        ),
        topLeft = Offset(center.x - 18f * s, center.y - 8f * s),
        size = Size(36f * s, 16f * s)
      )

      // Animated Expanding Ripple Wave 1
      val r1Width = 14f * s + ring1 * 18f * s
      val r1Height = 6f * s + ring1 * 8f * s
      val r1Alpha = ((1f - ring1) * 0.7f).coerceIn(0f, 1f)
      drawOval(
        color = Color(0xFF80DEEA).copy(alpha = r1Alpha),
        topLeft = Offset(center.x - r1Width / 2f, center.y - r1Height / 2f),
        size = Size(r1Width, r1Height),
        style = Stroke(width = (1.5f - ring1 * 0.5f) * s)
      )

      // Animated Expanding Ripple Wave 2
      val r2Width = 14f * s + ring2 * 18f * s
      val r2Height = 6f * s + ring2 * 8f * s
      val r2Alpha = ((1f - ring2) * 0.7f).coerceIn(0f, 1f)
      drawOval(
        color = Color(0xFFB2EBF2).copy(alpha = r2Alpha),
        topLeft = Offset(center.x - r2Width / 2f, center.y - r2Height / 2f),
        size = Size(r2Width, r2Height),
        style = Stroke(width = (1.5f - ring2 * 0.5f) * s)
      )

      // Swirling water foam streaks
      val swirlAngle = ((time + seed) * 0.002f) % (2f * Math.PI.toFloat())
      val foam1X = center.x + cos(swirlAngle) * 8f * s
      val foam1Y = center.y + sin(swirlAngle) * 3.5f * s
      drawCircle(color = Color(0xCCFFFFFF), radius = 1.2f * s, center = Offset(foam1X, foam1Y))
      val foam2X = center.x + cos(swirlAngle + Math.PI.toFloat()) * 6f * s
      val foam2Y = center.y + sin(swirlAngle + Math.PI.toFloat()) * 2.5f * s
      drawCircle(color = Color(0xAA80DEEA), radius = 1.0f * s, center = Offset(foam2X, foam2Y))

      // 2. ACTUAL HOPPING FISH ANIMATION!
      val hopPeriod = 2400L
      val hopTime = (time + seed) % hopPeriod
      val hopProgress = hopTime / hopPeriod.toFloat()

      // Fish leaps during 0.18f .. 0.82f of the cycle
      if (hopProgress in 0.18f..0.82f) {
        val leapProg = (hopProgress - 0.18f) / 0.64f // 0.0 to 1.0
        val maxJumpHeight = 24f * s
        val jumpY = -sin(leapProg * Math.PI.toFloat()) * maxJumpHeight
        val jumpX = (leapProg - 0.5f) * 22f * s
        val fishPos = Offset(center.x + jumpX, center.y - 2f * s + jumpY)

        val tiltDeg = (0.5f - leapProg) * 75f
        val tiltRad = Math.toRadians(tiltDeg.toDouble()).toFloat()
        val cosT = cos(tiltRad)
        val sinT = sin(tiltRad)

        val fishLen = 13f * s
        val fishThick = 4.5f * s
        val tailSwing = sin(leapProg * 35f) * 2.5f * s

        fun rotatePt(localX: Float, localY: Float): Offset {
          val rx = localX * cosT - localY * sinT
          val ry = localX * sinT + localY * cosT
          return Offset(fishPos.x + rx, fishPos.y + ry)
        }

        val nose = rotatePt(fishLen * 0.55f, 0f)
        val dorsalTop = rotatePt(fishLen * 0.1f, -fishThick * 0.85f)
        val tailBase = rotatePt(-fishLen * 0.45f, 0f)
        val belly = rotatePt(0f, fishThick * 0.65f)
        val tailTop = rotatePt(-fishLen * 0.75f, -fishThick * 0.75f + tailSwing)
        val tailBottom = rotatePt(-fishLen * 0.75f, fishThick * 0.75f - tailSwing)

        // Shadow under leaping fish
        val shadowWidth = (12f - leapProg * 3f) * s
        val shadowAlpha = (0.4f * (1f - (-jumpY / (maxJumpHeight * 1.5f)))).coerceIn(0.1f, 0.4f)
        drawOval(
          color = Color(0x000000).copy(alpha = shadowAlpha),
          topLeft = Offset(center.x + jumpX - shadowWidth / 2f, center.y - 2f * s),
          size = Size(shadowWidth, 4f * s)
        )

        // Fish body path
        val fishBody = Path().apply {
          moveTo(nose.x, nose.y)
          quadraticTo(dorsalTop.x, dorsalTop.y, tailBase.x, tailBase.y)
          lineTo(tailTop.x, tailTop.y)
          lineTo(tailBase.x - 2f * s * cosT, tailBase.y - 2f * s * sinT)
          lineTo(tailBottom.x, tailBottom.y)
          lineTo(tailBase.x, tailBase.y)
          quadraticTo(belly.x, belly.y, nose.x, nose.y)
          close()
        }

        val isSalmon = type.contains("fly", ignoreCase = true)
        val bodyColors = if (isSalmon) {
          listOf(Color(0xFFFF8A80), Color(0xFFFF5252), Color(0xFFC2185B))
        } else {
          listOf(Color(0xFFE0F7FA), Color(0xFF00E5FF), Color(0xFF0097A7))
        }

        drawPath(
          path = fishBody,
          brush = Brush.linearGradient(
            colors = bodyColors,
            start = tailBase,
            end = nose
          )
        )
        drawPath(path = fishBody, color = Color(0xFFFFFFFF), style = Stroke(0.8f * s))

        val bellyShine = Path().apply {
          moveTo(nose.x, nose.y)
          quadraticTo(belly.x, belly.y, tailBase.x, tailBase.y)
        }
        drawPath(path = bellyShine, color = Color(0xCCFFFFFF), style = Stroke(1.2f * s))

        val eyePos = rotatePt(fishLen * 0.35f, -fishThick * 0.25f)
        drawCircle(color = Color(0xFF000000), radius = 1.2f * s, center = eyePos)
        drawCircle(color = Color(0xFFFFFFFF), radius = 0.5f * s, center = Offset(eyePos.x + 0.3f * s, eyePos.y - 0.3f * s))

        // Water spray droplets
        val drop1 = Offset(fishPos.x - 4f * s, fishPos.y + 3f * s)
        val drop2 = Offset(fishPos.x - 8f * s, fishPos.y + 7f * s)
        val drop3 = Offset(fishPos.x + 5f * s, fishPos.y + 2f * s)
        drawCircle(color = Color(0xEEFFFFFF), radius = 1.0f * s, center = drop1)
        drawCircle(color = Color(0xBB80DEEA), radius = 0.8f * s, center = drop2)
        drawCircle(color = Color(0xCCFFFFFF), radius = 0.7f * s, center = drop3)
      }

      // Splash rings at takeoff and landing (Fish 1)
      if (hopProgress in 0.15f..0.22f || hopProgress in 0.78f..0.85f) {
        val splashProg = if (hopProgress < 0.3f) (hopProgress - 0.15f) / 0.07f else (hopProgress - 0.78f) / 0.07f
        val splashX = if (hopProgress < 0.3f) center.x - 10f * s else center.x + 10f * s
        val splashW = 10f * s * (1f + splashProg)
        val splashH = 4f * s * (1f + splashProg)
        val splashAlpha = (1f - splashProg).coerceIn(0f, 1f)
        drawOval(
          color = Color(0xFFFFFFFF).copy(alpha = splashAlpha),
          topLeft = Offset(splashX - splashW / 2f, center.y - splashH / 2f),
          size = Size(splashW, splashH),
          style = Stroke(1.5f * s)
        )
        drawLine(
          color = Color(0xCCFFFFFF).copy(alpha = splashAlpha),
          start = Offset(splashX, center.y),
          end = Offset(splashX - 3f * s, center.y - 6f * s * (1f - splashProg * 0.5f)),
          strokeWidth = 1.2f * s,
          cap = StrokeCap.Round
        )
      }

      // 3. SECOND ALTERNATING HOPPING FISH (Opposite arc, right-to-left leap!)
      val hopTime2 = (time + seed + 1200L) % hopPeriod
      val hopProgress2 = hopTime2 / hopPeriod.toFloat()
      if (hopProgress2 in 0.18f..0.82f) {
        val leapProg2 = (hopProgress2 - 0.18f) / 0.64f
        val maxJumpHeight2 = 20f * s
        val jumpY2 = -sin(leapProg2 * Math.PI.toFloat()) * maxJumpHeight2
        val jumpX2 = (0.5f - leapProg2) * 20f * s
        val fishPos2 = Offset(center.x + jumpX2, center.y - 1f * s + jumpY2)

        val tiltDeg2 = (leapProg2 - 0.5f) * 70f
        val tiltRad2 = Math.toRadians(tiltDeg2.toDouble()).toFloat()
        val cosT2 = cos(tiltRad2)
        val sinT2 = sin(tiltRad2)

        val fishLen2 = 11f * s
        val fishThick2 = 3.8f * s
        val tailSwing2 = sin(leapProg2 * 30f) * 2f * s

        fun rotatePt2(localX: Float, localY: Float): Offset {
          val rx = localX * cosT2 - localY * sinT2
          val ry = localX * sinT2 + localY * cosT2
          return Offset(fishPos2.x + rx, fishPos2.y + ry)
        }

        val nose2 = rotatePt2(-fishLen2 * 0.55f, 0f)
        val dorsalTop2 = rotatePt2(-fishLen2 * 0.1f, -fishThick2 * 0.85f)
        val tailBase2 = rotatePt2(fishLen2 * 0.45f, 0f)
        val belly2 = rotatePt2(0f, fishThick2 * 0.65f)
        val tailTop2 = rotatePt2(fishLen2 * 0.75f, -fishThick2 * 0.75f + tailSwing2)
        val tailBottom2 = rotatePt2(fishLen2 * 0.75f, fishThick2 * 0.75f - tailSwing2)

        val fishBody2 = Path().apply {
          moveTo(nose2.x, nose2.y)
          quadraticTo(dorsalTop2.x, dorsalTop2.y, tailBase2.x, tailBase2.y)
          lineTo(tailTop2.x, tailTop2.y)
          lineTo(tailBase2.x + 2f * s * cosT2, tailBase2.y + 2f * s * sinT2)
          lineTo(tailBottom2.x, tailBottom2.y)
          lineTo(tailBase2.x, tailBase2.y)
          quadraticTo(belly2.x, belly2.y, nose2.x, nose2.y)
          close()
        }

        drawPath(
          path = fishBody2,
          brush = Brush.linearGradient(
            colors = listOf(Color(0xFF80DEEA), Color(0xFF00E5FF), Color(0xFF00838F)),
            start = tailBase2,
            end = nose2
          )
        )
        drawPath(path = fishBody2, color = Color(0xFFFFFFFF), style = Stroke(0.7f * s))

        val eyePos2 = rotatePt2(-fishLen2 * 0.35f, -fishThick2 * 0.25f)
        drawCircle(color = Color(0xFF000000), radius = 1.0f * s, center = eyePos2)
        drawCircle(color = Color(0xFFFFFFFF), radius = 0.4f * s, center = Offset(eyePos2.x - 0.2f * s, eyePos2.y - 0.2f * s))
      }

      // 4. DISTINCTIVE SKILLING PLOT AURA & FLOATING BADGE
      val pulse = sin(time * 0.003f) * 0.15f + 0.85f
      drawOval(
        color = Color(0x4000E5FF),
        topLeft = Offset(center.x - 22f * s * pulse, center.y - 10f * s * pulse),
        size = Size(44f * s * pulse, 20f * s * pulse),
        style = Stroke(1.2f * s)
      )

      // Floating Skilling Badge: "🐟 Fishing Spot"
      val badgeY = center.y - 28f * s
      val badgeW = 34f * s
      val badgeH = 14f * s
      drawRoundRect(
        color = Color(0xD9061626),
        topLeft = Offset(center.x - badgeW / 2f, badgeY - badgeH / 2f),
        size = Size(badgeW, badgeH),
        cornerRadius = androidx.compose.ui.geometry.CornerRadius(3f * s),
        style = androidx.compose.ui.graphics.drawscope.Fill
      )
      drawRoundRect(
        color = Color(0xFF00E5FF),
        topLeft = Offset(center.x - badgeW / 2f, badgeY - badgeH / 2f),
        size = Size(badgeW, badgeH),
        cornerRadius = androidx.compose.ui.geometry.CornerRadius(3f * s),
        style = Stroke(1f * s)
      )
      val fishBadgePaint = android.graphics.Paint().apply {
        textSize = 9f * s
        textAlign = android.graphics.Paint.Align.CENTER
        color = android.graphics.Color.WHITE
        isFakeBoldText = true
      }
      drawContext.canvas.nativeCanvas.drawText("🐟 Fish", center.x, badgeY + 3.2f * s, fishBadgePaint)
    }
  }

  /**
   * Draws a distinctly detailed chopped tree stump with annual growth rings, wood chips on the ground,
   * root spurs, axe notch, and a fresh regrowth sapling sprout.
   */
  private fun drawTreeStump(scope: DrawScope, center: Offset, s: Float) {
    with(scope) {
      // 1. Ground shadow under the stump
      drawOval(
        color = Color(0x66000000),
        topLeft = Offset(center.x - 16f * s, center.y + 6f * s),
        size = Size(32f * s, 14f * s)
      )

      // 2. Scattered fresh wood chips & sawdust on the grass
      val chipOffsets = listOf(
        Offset(center.x - 14f * s, center.y + 8f * s),
        Offset(center.x - 10f * s, center.y + 12f * s),
        Offset(center.x + 11f * s, center.y + 9f * s),
        Offset(center.x + 15f * s, center.y + 5f * s),
        Offset(center.x + 8f * s, center.y + 13f * s),
        Offset(center.x - 4f * s, center.y + 14f * s)
      )
      for (i in chipOffsets.indices) {
        val chip = chipOffsets[i]
        val chipCol = if (i % 2 == 0) Color(0xFFD7CCC8) else Color(0xFFBCAAA4)
        drawRect(
          color = chipCol,
          topLeft = chip,
          size = Size(2.5f * s, 1.8f * s)
        )
      }

      // 3. Flared root spurs anchoring into the soil
      val leftRoot = Path().apply {
        moveTo(center.x - 6f * s, center.y + 6f * s)
        lineTo(center.x - 14f * s, center.y + 12f * s)
        lineTo(center.x - 10f * s, center.y + 14f * s)
        lineTo(center.x - 4f * s, center.y + 10f * s)
        close()
      }
      drawPath(leftRoot, color = Color(0xFF3E2723))
      drawPath(leftRoot, color = Color(0xFF1B0C06), style = Stroke(1.2f * s))

      val rightRoot = Path().apply {
        moveTo(center.x + 6f * s, center.y + 6f * s)
        lineTo(center.x + 14f * s, center.y + 12f * s)
        lineTo(center.x + 10f * s, center.y + 14f * s)
        lineTo(center.x + 4f * s, center.y + 10f * s)
        close()
      }
      drawPath(rightRoot, color = Color(0xFF3E2723))
      drawPath(rightRoot, color = Color(0xFF1B0C06), style = Stroke(1.2f * s))

      // 4. Solid Stump Trunk with weathered bark furrows
      val trunkPath = Path().apply {
        moveTo(center.x - 9f * s, center.y - 2f * s)
        lineTo(center.x + 9f * s, center.y - 2f * s)
        lineTo(center.x + 11f * s, center.y + 10f * s)
        lineTo(center.x - 11f * s, center.y + 10f * s)
        close()
      }
      drawPath(
        trunkPath,
        brush = Brush.horizontalGradient(
          colors = listOf(Color(0xFF271406), Color(0xFF4E342E), Color(0xFF5D4037), Color(0xFF3E2723), Color(0xFF1B0C06)),
          startX = center.x - 12f * s,
          endX = center.x + 12f * s
        )
      )
      drawPath(trunkPath, color = Color(0xFF1B0C06), style = Stroke(1.5f * s))

      drawLine(color = Color(0xFF271406), start = Offset(center.x - 4f * s, center.y), end = Offset(center.x - 5f * s, center.y + 9f * s), strokeWidth = 1.2f * s)
      drawLine(color = Color(0xFF271406), start = Offset(center.x + 3f * s, center.y - 1f * s), end = Offset(center.x + 4f * s, center.y + 9f * s), strokeWidth = 1.2f * s)

      drawOval(color = Color(0xFF2E7D32), topLeft = Offset(center.x - 9f * s, center.y + 5f * s), size = Size(5f * s, 4f * s))

      // 5. Freshly Cut Flat Saw/Axe Top Surface with Concentric Tree Rings
      val cutTopCenter = Offset(center.x, center.y - 2f * s)
      val cutWidth = 18f * s
      val cutHeight = 9f * s

      drawOval(
        color = Color(0xFFA1887F),
        topLeft = Offset(cutTopCenter.x - cutWidth / 2f, cutTopCenter.y - cutHeight / 2f),
        size = Size(cutWidth, cutHeight)
      )
      drawOval(
        color = Color(0xFF8D6E63),
        topLeft = Offset(cutTopCenter.x - cutWidth * 0.42f, cutTopCenter.y - cutHeight * 0.42f),
        size = Size(cutWidth * 0.84f, cutHeight * 0.84f)
      )
      drawOval(
        color = Color(0xFF6D4C41),
        topLeft = Offset(cutTopCenter.x - cutWidth * 0.32f, cutTopCenter.y - cutHeight * 0.32f),
        size = Size(cutWidth * 0.64f, cutHeight * 0.64f),
        style = Stroke(1.0f * s)
      )
      drawOval(
        color = Color(0xFF5D4037),
        topLeft = Offset(cutTopCenter.x - cutWidth * 0.20f, cutTopCenter.y - cutHeight * 0.20f),
        size = Size(cutWidth * 0.40f, cutHeight * 0.40f),
        style = Stroke(0.9f * s)
      )
      drawCircle(color = Color(0xFF3E2723), radius = 1.2f * s, center = cutTopCenter)

      drawOval(
        color = Color(0xFF1B0C06),
        topLeft = Offset(cutTopCenter.x - cutWidth / 2f, cutTopCenter.y - cutHeight / 2f),
        size = Size(cutWidth, cutHeight),
        style = Stroke(1.5f * s)
      )

      // V-shaped axe chop wedge cut
      val axeNotch = Path().apply {
        moveTo(center.x - 7f * s, cutTopCenter.y - 1f * s)
        lineTo(center.x - 3f * s, cutTopCenter.y)
        lineTo(center.x - 6f * s, cutTopCenter.y + 4f * s)
        close()
      }
      drawPath(axeNotch, color = Color(0xFFD7CCC8))
      drawPath(axeNotch, color = Color(0xFF4E342E), style = Stroke(0.8f * s))

      // 6. Tiny Green Sapling Sprout beside the stump (nature regrowing!)
      val sproutX = center.x + 13f * s
      val sproutY = center.y + 8f * s
      drawLine(color = Color(0xFF4CAF50), start = Offset(sproutX, sproutY), end = Offset(sproutX, sproutY - 7f * s), strokeWidth = 1.3f * s, cap = StrokeCap.Round)
      drawOval(color = Color(0xFF66BB6A), topLeft = Offset(sproutX - 3.5f * s, sproutY - 9f * s), size = Size(4f * s, 2.5f * s))
      drawOval(color = Color(0xFF81C784), topLeft = Offset(sproutX, sproutY - 8f * s), size = Size(3.5f * s, 2.2f * s))

      // 7. Distinctive Floating Depleted Status Badge
      val badgeY = center.y - 14f * s
      val badgeW = 38f * s
      val badgeH = 12f * s
      drawRoundRect(
        color = Color(0xCC1F140E),
        topLeft = Offset(center.x - badgeW / 2f, badgeY - badgeH / 2f),
        size = Size(badgeW, badgeH),
        cornerRadius = androidx.compose.ui.geometry.CornerRadius(3f * s),
        style = androidx.compose.ui.graphics.drawscope.Fill
      )
      drawRoundRect(
        color = Color(0xFF8D6E63),
        topLeft = Offset(center.x - badgeW / 2f, badgeY - badgeH / 2f),
        size = Size(badgeW, badgeH),
        cornerRadius = androidx.compose.ui.geometry.CornerRadius(3f * s),
        style = Stroke(0.8f * s)
      )
      val stumpBadgePaint = android.graphics.Paint().apply {
        textSize = 8.5f * s
        textAlign = android.graphics.Paint.Align.CENTER
        color = android.graphics.Color.WHITE
        isFakeBoldText = true
      }
      drawContext.canvas.nativeCanvas.drawText("🪵 Stump", center.x, badgeY + 2.8f * s, stumpBadgePaint)
    }
  }

  /**
   * Draws distinct trees for all Woodcutting resource types (Normal, Oak, Willow, Maple, Yew, Magic, Banana, Dead).
   */
  private fun drawTree(scope: DrawScope, center: Offset, s: Float, type: String) {
    scope.run {
      val time = System.currentTimeMillis()
      val sway = sin(time * 0.002f) * 1.5f * s

      // Ground contact shadow under tree
      drawOval(
        color = Color(0x55000000),
        topLeft = Offset(center.x - 18f * s, center.y + 8f * s),
        size = Size(36f * s, 14f * s)
      )

      when (type.lowercase()) {
        "oak_tree" -> {
          // Broad sprawling ancient oak tree
          val trunkPath = Path().apply {
            moveTo(center.x - 11f * s, center.y - 10f * s)
            lineTo(center.x + 11f * s, center.y - 10f * s)
            lineTo(center.x + 14f * s, center.y + 16f * s)
            lineTo(center.x - 14f * s, center.y + 16f * s)
            close()
          }
          drawPath(
            trunkPath,
            brush = Brush.horizontalGradient(
              colors = listOf(Color(0xFF271406), Color(0xFF4E342E), Color(0xFF6D4C41), Color(0xFF3E2723)),
              startX = center.x - 14f * s,
              endX = center.x + 14f * s
            )
          )
          drawPath(trunkPath, color = Color(0xFF1B0C06), style = Stroke(1.5f * s))

          drawLine(color = Color(0xFF3E2723), start = Offset(center.x - 4f * s, center.y - 10f * s), end = Offset(center.x - 18f * s, center.y - 24f * s), strokeWidth = 5f * s, cap = StrokeCap.Round)
          drawLine(color = Color(0xFF3E2723), start = Offset(center.x + 4f * s, center.y - 10f * s), end = Offset(center.x + 18f * s, center.y - 24f * s), strokeWidth = 5f * s, cap = StrokeCap.Round)

          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF43A047), Color(0xFF2E7D32), Color(0xFF1B5E20)), center = Offset(center.x - 18f * s, center.y - 32f * s), radius = 24f * s),
            radius = 22f * s,
            center = Offset(center.x - 18f * s + sway * 0.5f, center.y - 30f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF4CAF50), Color(0xFF388E3C), Color(0xFF1B5E20)), center = Offset(center.x + 18f * s, center.y - 32f * s), radius = 24f * s),
            radius = 22f * s,
            center = Offset(center.x + 18f * s + sway * 0.7f, center.y - 30f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF66BB6A), Color(0xFF43A047), Color(0xFF2E7D32)), center = Offset(center.x, center.y - 40f * s), radius = 22f * s),
            radius = 20f * s,
            center = Offset(center.x + sway, center.y - 38f * s)
          )
        }

        "willow_tree" -> {
          // Weeping Willow with pale trunk and drooping hanging vines
          val trunkPath = Path().apply {
            moveTo(center.x - 7f * s, center.y - 10f * s)
            lineTo(center.x + 7f * s, center.y - 10f * s)
            lineTo(center.x + 10f * s, center.y + 16f * s)
            lineTo(center.x - 10f * s, center.y + 16f * s)
            close()
          }
          drawPath(
            trunkPath,
            brush = Brush.horizontalGradient(
              colors = listOf(Color(0xFF37474F), Color(0xFF546E7A), Color(0xFF78909C), Color(0xFF455A64)),
              startX = center.x - 10f * s,
              endX = center.x + 10f * s
            )
          )
          drawPath(trunkPath, color = Color(0xFF263238), style = Stroke(1.4f * s))

          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF689F38), Color(0xFF558B2F), Color(0xFF33691E)), center = Offset(center.x, center.y - 32f * s), radius = 24f * s),
            radius = 22f * s,
            center = Offset(center.x, center.y - 28f * s)
          )

          val vineOffsets = listOf(-16f, -11f, -6f, 0f, 6f, 11f, 16f)
          for (i in vineOffsets.indices) {
            val vx = vineOffsets[i] * s
            val vineSway = sin(time * 0.0025f + i * 0.8f) * 3f * s
            val vineLength = (20f + (i % 3) * 6f) * s
            val vinePath = Path().apply {
              moveTo(center.x + vx, center.y - 26f * s)
              cubicTo(
                center.x + vx + vineSway * 0.5f, center.y - 14f * s,
                center.x + vx + vineSway, center.y + 2f * s,
                center.x + vx + vineSway, center.y - 26f * s + vineLength
              )
            }
            drawPath(vinePath, color = Color(0xFF7CB342), style = Stroke(2.0f * s, cap = StrokeCap.Round))
            drawCircle(color = Color(0xFF9CCC65), radius = 1.8f * s, center = Offset(center.x + vx + vineSway, center.y - 26f * s + vineLength))
          }
        }

        "maple_tree" -> {
          // Fiery Autumn Red & Gold Maple Tree
          val trunkPath = Path().apply {
            moveTo(center.x - 7f * s, center.y - 12f * s)
            lineTo(center.x + 7f * s, center.y - 12f * s)
            lineTo(center.x + 9f * s, center.y + 16f * s)
            lineTo(center.x - 9f * s, center.y + 16f * s)
            close()
          }
          drawPath(
            trunkPath,
            brush = Brush.horizontalGradient(
              colors = listOf(Color(0xFF3E2723), Color(0xFF5D4037), Color(0xFF4E342E)),
              startX = center.x - 9f * s,
              endX = center.x + 9f * s
            )
          )
          drawPath(trunkPath, color = Color(0xFF1B0C06), style = Stroke(1.4f * s))

          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFFFF5722), Color(0xFFD84315), Color(0xFFBF360C)), center = Offset(center.x - 6f * s, center.y - 30f * s), radius = 22f * s),
            radius = 20f * s,
            center = Offset(center.x - 6f * s + sway, center.y - 28f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFFFF9800), Color(0xFFF57C00), Color(0xFFE65100)), center = Offset(center.x + 7f * s, center.y - 29f * s), radius = 20f * s),
            radius = 18f * s,
            center = Offset(center.x + 7f * s - sway * 0.7f, center.y - 27f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFFFFCA28), Color(0xFFFFB300), Color(0xFFFF8F00)), center = Offset(center.x, center.y - 38f * s), radius = 18f * s),
            radius = 16f * s,
            center = Offset(center.x + sway * 0.5f, center.y - 36f * s)
          )

          val leafPhase = ((time + (center.x * 20f).toLong()) % 2800L) / 2800f
          val leafX = center.x + 10f * s + sin(leafPhase * 12f) * 8f * s
          val leafY = center.y - 30f * s + leafPhase * 40f * s
          drawCircle(color = Color(0xFFFF5722), radius = 1.5f * s, center = Offset(leafX, leafY))
        }

        "magic_tree" -> {
          // Mystical Arcane Cyan/Violet Magic Tree with floating sparkles
          val trunkPath = Path().apply {
            moveTo(center.x - 7f * s, center.y - 12f * s)
            lineTo(center.x + 7f * s, center.y - 12f * s)
            lineTo(center.x + 10f * s, center.y + 16f * s)
            lineTo(center.x - 10f * s, center.y + 16f * s)
            close()
          }
          drawPath(
            trunkPath,
            brush = Brush.horizontalGradient(
              colors = listOf(Color(0xFF0D47A1), Color(0xFF1E88E5), Color(0xFF00E5FF), Color(0xFF0D47A1)),
              startX = center.x - 10f * s,
              endX = center.x + 10f * s
            )
          )
          drawPath(trunkPath, color = Color(0xFF00E5FF), style = Stroke(1.2f * s))

          drawLine(color = Color(0xFF80D8FF), start = Offset(center.x - 5f * s, center.y + 10f * s), end = Offset(center.x + 4f * s, center.y + 2f * s), strokeWidth = 1.5f * s)
          drawLine(color = Color(0xFF80D8FF), start = Offset(center.x + 4f * s, center.y + 2f * s), end = Offset(center.x - 3f * s, center.y - 6f * s), strokeWidth = 1.5f * s)

          val glowPulse = sin(time * 0.003f) * 0.15f + 0.85f
          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFFB388FF), Color(0xFF7C4DFF), Color(0xFF311B92)), center = Offset(center.x, center.y - 30f * s), radius = 26f * s),
            radius = 22f * s * glowPulse,
            center = Offset(center.x, center.y - 28f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF84FFFF), Color(0xFF00E5FF), Color(0xFF0091EA)), center = Offset(center.x, center.y - 36f * s), radius = 18f * s),
            radius = 16f * s,
            center = Offset(center.x, center.y - 34f * s)
          )

          for (i in 0..3) {
            val sparklePhase = ((time + i * 700L) % 2000L) / 2000f
            val spAngle = (i * 1.57f) + (time * 0.0015f)
            val spDist = 18f * s + sin(sparklePhase * Math.PI.toFloat()) * 8f * s
            val spX = center.x + cos(spAngle) * spDist
            val spY = center.y - 32f * s + sin(spAngle) * (spDist * 0.6f)
            drawCircle(color = Color(0xFFFFFFFF), radius = 1.5f * s, center = Offset(spX, spY))
            drawCircle(color = Color(0xFF00E5FF), radius = 2.5f * s, center = Offset(spX, spY), style = Stroke(0.8f * s))
          }
        }

        "banana_tree" -> {
          // Tropical Banana Palm Tree
          val trunkPath = Path().apply {
            moveTo(center.x - 4f * s, center.y + 16f * s)
            lineTo(center.x + 4f * s, center.y + 16f * s)
            lineTo(center.x + 2f * s, center.y - 16f * s)
            lineTo(center.x - 2f * s, center.y - 16f * s)
            close()
          }
          drawPath(trunkPath, color = Color(0xFF6D4C41))
          drawPath(trunkPath, color = Color(0xFF3E2723), style = Stroke(1.2f * s))

          val frondAngles = listOf(-60f, -25f, 15f, 60f, 110f, 150f, 195f, 240f)
          for (ang in frondAngles) {
            val rad = Math.toRadians((ang + sin(time * 0.002f + ang) * 5f).toDouble()).toFloat()
            val tipX = center.x + cos(rad) * 22f * s
            val tipY = center.y - 16f * s + sin(rad) * 14f * s
            drawLine(color = Color(0xFF2E7D32), start = Offset(center.x, center.y - 16f * s), end = Offset(tipX, tipY), strokeWidth = 3f * s, cap = StrokeCap.Round)
            drawLine(color = Color(0xFF4CAF50), start = Offset(center.x, center.y - 16f * s), end = Offset(tipX, tipY), strokeWidth = 1.5f * s, cap = StrokeCap.Round)
          }

          val bunchCenter = Offset(center.x - 2f * s, center.y - 11f * s)
          drawCircle(color = Color(0xFFFFEB3B), radius = 2f * s, center = bunchCenter)
          drawCircle(color = Color(0xFFFFD600), radius = 2f * s, center = Offset(bunchCenter.x + 3f * s, bunchCenter.y + 1f * s))
          drawCircle(color = Color(0xFFFFEB3B), radius = 1.8f * s, center = Offset(bunchCenter.x - 2f * s, bunchCenter.y + 2f * s))
        }

        "dead_tree" -> {
          // Skeletal charred wilderness dead tree
          val trunkPath = Path().apply {
            moveTo(center.x - 5f * s, center.y + 14f * s)
            lineTo(center.x + 5f * s, center.y + 14f * s)
            lineTo(center.x + 3f * s, center.y - 8f * s)
            lineTo(center.x - 3f * s, center.y - 8f * s)
            close()
          }
          drawPath(
            trunkPath,
            brush = Brush.horizontalGradient(
              listOf(Color(0xFF150F0B), Color(0xFF2B211A), Color(0xFF1C140E)),
              startX = center.x - 6f * s,
              endX = center.x + 6f * s
            )
          )
          drawPath(trunkPath, color = Color(0xFF0A0705), style = Stroke(1.3f * s))

          drawLine(color = Color(0xFF2D231C), start = Offset(center.x, center.y - 8f * s), end = Offset(center.x - 18f * s, center.y - 24f * s), strokeWidth = 3f * s, cap = StrokeCap.Round)
          drawLine(color = Color(0xFF2D231C), start = Offset(center.x - 12f * s, center.y - 18f * s), end = Offset(center.x - 24f * s, center.y - 14f * s), strokeWidth = 2f * s, cap = StrokeCap.Round)
          drawLine(color = Color(0xFF2D231C), start = Offset(center.x, center.y - 8f * s), end = Offset(center.x + 16f * s, center.y - 26f * s), strokeWidth = 3f * s, cap = StrokeCap.Round)
          drawLine(color = Color(0xFF2D231C), start = Offset(center.x + 10f * s, center.y - 18f * s), end = Offset(center.x + 22f * s, center.y - 12f * s), strokeWidth = 2f * s, cap = StrokeCap.Round)
          drawLine(color = Color(0xFF2D231C), start = Offset(center.x, center.y - 8f * s), end = Offset(center.x + 2f * s, center.y - 34f * s), strokeWidth = 2.5f * s, cap = StrokeCap.Round)
        }

        "yew_tree" -> {
          // Stately evergreen Yew Tree with layered pine foliage
          val trunkPath = Path().apply {
            moveTo(center.x - 7f * s, center.y - 12f * s)
            lineTo(center.x + 7f * s, center.y - 12f * s)
            lineTo(center.x + 9.5f * s, center.y + 16f * s)
            lineTo(center.x - 9.5f * s, center.y + 16f * s)
            close()
          }
          drawPath(
            trunkPath,
            brush = Brush.horizontalGradient(
              listOf(Color(0xFF2D1810), Color(0xFF4A2E1B), Color(0xFF6B4428), Color(0xFF3B2014)),
              startX = center.x - 10f * s,
              endX = center.x + 10f * s
            )
          )
          drawPath(trunkPath, color = Color(0xFF1B0C06), style = Stroke(1.4f * s))

          drawCircle(
            brush = Brush.radialGradient(
              colors = listOf(Color(0xFF2A5E1E), Color(0xFF1B4212), Color(0xFF0D2808)),
              center = Offset(center.x - 4f * s, center.y - 32f * s),
              radius = 26f * s
            ),
            radius = 24f * s,
            center = Offset(center.x, center.y - 28f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(
              colors = listOf(Color(0xFF3D7A28), Color(0xFF255716), Color(0xFF13340A)),
              center = Offset(center.x - 9f * s, center.y - 35f * s),
              radius = 20f * s
            ),
            radius = 19f * s,
            center = Offset(center.x - 6f * s + sway, center.y - 32f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(
              colors = listOf(Color(0xFF4E8E34), Color(0xFF336C20), Color(0xFF1B4210)),
              center = Offset(center.x + 4f * s, center.y - 33f * s),
              radius = 19f * s
            ),
            radius = 18f * s,
            center = Offset(center.x + 7f * s - sway * 0.7f, center.y - 30f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(
              colors = listOf(Color(0xFF6BB247), Color(0xFF438A29), Color(0xFF265B15)),
              center = Offset(center.x - 2f * s, center.y - 41f * s),
              radius = 14f * s
            ),
            radius = 13f * s,
            center = Offset(center.x + sway * 0.5f, center.y - 38f * s)
          )
        }

        else -> {
          // Standard Classic Tree ("tree", "normal_tree", fallback)
          val trunkPath = Path().apply {
            moveTo(center.x - 6f * s, center.y - 10f * s)
            lineTo(center.x + 6f * s, center.y - 10f * s)
            lineTo(center.x + 8.5f * s, center.y + 15f * s)
            lineTo(center.x - 8.5f * s, center.y + 15f * s)
            close()
          }
          drawPath(
            trunkPath,
            brush = Brush.horizontalGradient(
              colors = listOf(Color(0xFF3E2723), Color(0xFF5D4037), Color(0xFF4E342E)),
              startX = center.x - 9f * s,
              endX = center.x + 9f * s
            )
          )
          drawPath(trunkPath, color = Color(0xFF1B0C06), style = Stroke(1.3f * s))

          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF4CAF50), Color(0xFF2E7D32), Color(0xFF1B5E20)), center = Offset(center.x - 4f * s, center.y - 28f * s), radius = 22f * s),
            radius = 20f * s,
            center = Offset(center.x, center.y - 26f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF66BB6A), Color(0xFF43A047), Color(0xFF2E7D32)), center = Offset(center.x - 5f * s, center.y - 32f * s), radius = 16f * s),
            radius = 15f * s,
            center = Offset(center.x - 5f * s + sway, center.y - 30f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF81C784), Color(0xFF4CAF50), Color(0xFF2E7D32)), center = Offset(center.x + 5f * s, center.y - 30f * s), radius = 16f * s),
            radius = 15f * s,
            center = Offset(center.x + 5f * s - sway * 0.7f, center.y - 28f * s)
          )
          drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFFA5D6A7), Color(0xFF66BB6A), Color(0xFF388E3C)), center = Offset(center.x, center.y - 38f * s), radius = 12f * s),
            radius = 11f * s,
            center = Offset(center.x + sway * 0.5f, center.y - 36f * s)
          )
        }
      }
    }
  }

  /**
   * Draws distinct mining rocks with metallic mineral veins (Copper, Tin, Iron, Coal, Mithril, Adamant, Runite)
   * and hollowed-out depleted rocks with pickaxe chisel fractures.
   */
  private fun drawMiningRock(scope: DrawScope, center: Offset, s: Float, type: String) {
    scope.run {
      val rockPath = Path().apply {
        moveTo(center.x - 14f * s, center.y + 10f * s)
        lineTo(center.x - 18f * s, center.y - 5f * s)
        lineTo(center.x - 5f * s, center.y - 17f * s)
        lineTo(center.x + 12f * s, center.y - 14f * s)
        lineTo(center.x + 18f * s, center.y + 6f * s)
        lineTo(center.x + 6f * s, center.y + 12f * s)
        close()
      }

      when (type.lowercase()) {
        "empty_rock" -> {
          // Depleted Chiseled Grey Rock with pickaxe strike marks and hollow fissures
          drawPath(
            rockPath,
            brush = Brush.verticalGradient(
              colors = listOf(Color(0xFF546E7A), Color(0xFF37474F), Color(0xFF263238)),
              startY = center.y - 17f * s,
              endY = center.y + 12f * s
            )
          )
          drawPath(rockPath, color = Color(0xFF102027), style = Stroke(2f * s))

          // Hollow empty ore socket pits (mined out)
          drawOval(color = Color(0xFF1A2327), topLeft = Offset(center.x - 7f * s, center.y - 8f * s), size = Size(8f * s, 6f * s))
          drawOval(color = Color(0xFF1A2327), topLeft = Offset(center.x + 4f * s, center.y - 4f * s), size = Size(7f * s, 5f * s))

          // Pickaxe impact fracture cracks
          drawLine(color = Color(0xFF102027), start = Offset(center.x - 7f * s, center.y - 8f * s), end = Offset(center.x - 14f * s, center.y - 2f * s), strokeWidth = 1.2f * s)
          drawLine(color = Color(0xFF102027), start = Offset(center.x + 4f * s, center.y - 4f * s), end = Offset(center.x + 12f * s, center.y + 2f * s), strokeWidth = 1.2f * s)

          // Rubble chips at base
          drawCircle(color = Color(0xFF78909C), radius = 1.5f * s, center = Offset(center.x - 12f * s, center.y + 11f * s))
          drawCircle(color = Color(0xFF455A64), radius = 1.8f * s, center = Offset(center.x + 14f * s, center.y + 10f * s))
        }

        "copper_rock" -> {
          // Granite with warm shimmering Copper Ore nuggets
          drawPath(rockPath, color = Color(0xFF4E342E))
          drawPath(rockPath, color = Color(0xFF271406), style = Stroke(2f * s))
          drawCircle(color = Color(0xFFFF6D00), radius = 4f * s, center = Offset(center.x - 5f * s, center.y - 6f * s))
          drawCircle(color = Color(0xFFFFAB40), radius = 2.2f * s, center = Offset(center.x - 5.5f * s, center.y - 6.5f * s))
          drawCircle(color = Color(0xFFE65100), radius = 3.5f * s, center = Offset(center.x + 5f * s, center.y - 3f * s))
          drawCircle(color = Color(0xFFFFAB40), radius = 1.8f * s, center = Offset(center.x + 4.5f * s, center.y - 3.5f * s))
          drawCircle(color = Color(0xFFFF9100), radius = 2.5f * s, center = Offset(center.x, center.y + 2f * s))
        }

        "tin_rock" -> {
          // Granite with silvery-white Tin Ore crystals
          drawPath(rockPath, color = Color(0xFF37474F))
          drawPath(rockPath, color = Color(0xFF212121), style = Stroke(2f * s))
          drawCircle(color = Color(0xFFECEFF1), radius = 3.8f * s, center = Offset(center.x - 4f * s, center.y - 6f * s))
          drawCircle(color = Color(0xFFFFFFFF), radius = 2f * s, center = Offset(center.x - 4.5f * s, center.y - 6.5f * s))
          drawCircle(color = Color(0xFFCFD8DC), radius = 3.2f * s, center = Offset(center.x + 6f * s, center.y - 2f * s))
          drawCircle(color = Color(0xFFFFFFFF), radius = 1.6f * s, center = Offset(center.x + 5.5f * s, center.y - 2.5f * s))
        }

        "iron_rock" -> {
          // Dark Iron Ore chunks
          drawPath(rockPath, color = Color(0xFF3E2723))
          drawPath(rockPath, color = Color(0xFF1B0C06), style = Stroke(2f * s))
          drawCircle(color = Color(0xFF8D6E63), radius = 4f * s, center = Offset(center.x - 5f * s, center.y - 5f * s))
          drawCircle(color = Color(0xFFBCAAA4), radius = 2f * s, center = Offset(center.x - 5.5f * s, center.y - 5.5f * s))
          drawCircle(color = Color(0xFF6D4C41), radius = 3.2f * s, center = Offset(center.x + 6f * s, center.y - 2f * s))
        }

        "coal_rock" -> {
          // Pitch black Coal Rock with sharp obsidian facets
          drawPath(rockPath, color = Color(0xFF212121))
          drawPath(rockPath, color = Color(0xFF000000), style = Stroke(2f * s))
          drawCircle(color = Color(0xFF424242), radius = 3.5f * s, center = Offset(center.x - 4f * s, center.y - 5f * s))
          drawCircle(color = Color(0xFF616161), radius = 2.0f * s, center = Offset(center.x + 5f * s, center.y - 3f * s))
        }

        "mithril_rock" -> {
          // Deep cobalt/sapphire Mithril crystal spikes
          drawPath(rockPath, color = Color(0xFF263238))
          drawPath(rockPath, color = Color(0xFF000000), style = Stroke(2f * s))
          drawCircle(color = Color(0xFF1E88E5), radius = 4f * s, center = Offset(center.x - 4f * s, center.y - 6f * s))
          drawCircle(color = Color(0xFF90CAF9), radius = 2.2f * s, center = Offset(center.x - 4.5f * s, center.y - 6.5f * s))
          drawCircle(color = Color(0xFF1565C0), radius = 3.2f * s, center = Offset(center.x + 6f * s, center.y - 2f * s))
        }

        "adamant_rock" -> {
          // Rich emerald green Adamantite crystals
          drawPath(rockPath, color = Color(0xFF212121))
          drawPath(rockPath, color = Color(0xFF000000), style = Stroke(2f * s))
          drawCircle(color = Color(0xFF00C853), radius = 4f * s, center = Offset(center.x - 4f * s, center.y - 6f * s))
          drawCircle(color = Color(0xFFB9F6CA), radius = 2.2f * s, center = Offset(center.x - 4.5f * s, center.y - 6.5f * s))
          drawCircle(color = Color(0xFF00E676), radius = 3f * s, center = Offset(center.x + 5f * s, center.y - 2f * s))
        }

        "manite_rock", "runite_rock" -> {
          // Radiant glowing Pink Manite crystals with crystalline facets and sparkling light
          drawPath(rockPath, color = Color(0xFF261820))
          drawPath(rockPath, color = Color(0xFF140810), style = Stroke(2f * s))
          val pulse = sin(System.currentTimeMillis() * 0.004f) * 0.5f + 0.5f
          drawCircle(color = Color(0x66FF4081), radius = (6f + pulse * 2.5f) * s, center = Offset(center.x - 4f * s, center.y - 6f * s))
          drawCircle(color = Color(0xFFFF4081), radius = 4f * s, center = Offset(center.x - 4f * s, center.y - 6f * s))
          drawCircle(color = Color(0xFFFFD1DC), radius = 2.2f * s, center = Offset(center.x - 4.5f * s, center.y - 6.5f * s))
          drawCircle(color = Color(0xFFFF80AB), radius = 3.2f * s, center = Offset(center.x + 6f * s, center.y - 2f * s))
          drawCircle(color = Color(0xFFF50057), radius = 2f * s, center = Offset(center.x + 2f * s, center.y - 8f * s))
        }

        else -> {
          drawPath(rockPath, color = Color(0xFF424242))
          drawPath(rockPath, color = Color(0xFF212121), style = Stroke(2f * s))
        }
      }
    }
  }

  /**
   * Draws distinct, high-fidelity floor ground items (Coins, Gear, Potions, Ores, Bars, Logs, Food, Runes).
   */
  fun drawGroundItemVisual(
    scope: DrawScope,
    center: Offset,
    itemId: String,
    itemName: String,
    scale: Float = 1.0f
  ) {
    scope.run {
      val s = scale
      val id = itemId.lowercase()

      when {
        id.contains("coin") || id.contains("gold_gp") -> {
          // Glistening gold coins stack
          drawOval(color = Color(0xFFC5A059), topLeft = Offset(center.x - 7f * s, center.y - 1f * s), size = Size(14f * s, 6f * s))
          drawOval(color = Color(0xFFFFD700), topLeft = Offset(center.x - 6f * s, center.y - 3f * s), size = Size(12f * s, 5f * s))
          drawOval(color = Color(0xFFFFEE55), topLeft = Offset(center.x - 5f * s, center.y - 5f * s), size = Size(10f * s, 4.5f * s))
          drawCircle(color = Color.White, radius = 1.2f * s, center = Offset(center.x - 2f * s, center.y - 4f * s))
        }
        id.contains("blood_money") -> {
          // Blood money coins (Deep crimson currency)
          drawOval(color = Color(0xFF4A0000), topLeft = Offset(center.x - 7f * s, center.y - 1f * s), size = Size(14f * s, 6f * s))
          drawOval(color = Color(0xFFB71C1C), topLeft = Offset(center.x - 6f * s, center.y - 3f * s), size = Size(12f * s, 5f * s))
          drawOval(color = Color(0xFFFF5252), topLeft = Offset(center.x - 5f * s, center.y - 5f * s), size = Size(10f * s, 4.5f * s))
          drawCircle(color = Color(0xFFFF8A80), radius = 1.2f * s, center = Offset(center.x - 2f * s, center.y - 4f * s))
        }
        id.contains("bone") -> {
          // Skeleton bones lying on the turf
          drawLine(color = Color(0xFFE0E0E0), start = Offset(center.x - 7f * s, center.y + 2f * s), end = Offset(center.x + 7f * s, center.y - 2f * s), strokeWidth = 2.5f * s, cap = StrokeCap.Round)
          drawCircle(color = Color(0xFFF5F5F5), radius = 2.2f * s, center = Offset(center.x - 7f * s, center.y + 2f * s))
          drawCircle(color = Color(0xFFF5F5F5), radius = 2.2f * s, center = Offset(center.x + 7f * s, center.y - 2f * s))
          drawLine(color = Color(0xFFCCCCCC), start = Offset(center.x - 4f * s, center.y - 4f * s), end = Offset(center.x + 4f * s, center.y + 4f * s), strokeWidth = 2f * s, cap = StrokeCap.Round)
        }
        id.contains("potion") || id.contains("brew") -> {
          // Glass potion vial
          val fluidColor = when {
            id.contains("super_combat") || id.contains("strength") || id.contains("attack") -> Color(0xFFD32F2F)
            id.contains("prayer") || id.contains("restore") -> Color(0xFF00E5FF)
            id.contains("saradomin") || id.contains("defence") -> Color(0xFFFFD700)
            else -> Color(0xFF4CAF50)
          }
          // Vial body
          drawCircle(color = fluidColor, radius = 5.5f * s, center = Offset(center.x, center.y + 1f * s))
          drawCircle(color = Color(0x99FFFFFF), radius = 5.5f * s, center = Offset(center.x, center.y + 1f * s), style = Stroke(1.2f * s))
          // Vial neck & cork
          drawRect(color = Color(0xAAFFFFFF), topLeft = Offset(center.x - 2f * s, center.y - 6f * s), size = Size(4f * s, 4f * s))
          drawRect(color = Color(0xFF8D6E63), topLeft = Offset(center.x - 2.5f * s, center.y - 8f * s), size = Size(5f * s, 2.5f * s))
          drawCircle(color = Color.White.copy(alpha = 0.8f), radius = 1.5f * s, center = Offset(center.x - 2f * s, center.y))
        }
        id.contains("ore") || id.contains("coal") -> {
          // Mineral ore chunk
          val oreColor = when {
            id.contains("manite") || id.contains("runite") -> Color(0xFFFF4081)
            id.contains("gold") -> Color(0xFFFFD700)
            id.contains("mithril") -> Color(0xFF3F51B5)
            id.contains("adamant") -> Color(0xFF2E7D32)
            id.contains("coal") -> Color(0xFF212121)
            id.contains("iron") -> Color(0xFF795548)
            else -> Color(0xFF9E9E9E)
          }
          val orePath = Path().apply {
            moveTo(center.x - 6f * s, center.y + 3f * s)
            lineTo(center.x - 4f * s, center.y - 4f * s)
            lineTo(center.x + 4f * s, center.y - 5f * s)
            lineTo(center.x + 7f * s, center.y + 1f * s)
            lineTo(center.x + 2f * s, center.y + 5f * s)
            close()
          }
          drawPath(orePath, color = oreColor)
          drawPath(orePath, color = Color.Black, style = Stroke(1.2f * s))
          drawCircle(color = Color.White.copy(alpha = 0.6f), radius = 1.5f * s, center = Offset(center.x - 1f * s, center.y - 2f * s))
        }
        id.contains("bar") -> {
          // Refined metal ingot
          val barColor = when {
            id.contains("manite") || id.contains("runite") -> Color(0xFFFF4081)
            id.contains("gold") -> Color(0xFFFFD700)
            id.contains("silver") -> Color(0xFFECEFF1)
            id.contains("mithril") -> Color(0xFF3F51B5)
            id.contains("adamant") -> Color(0xFF2E7D32)
            id.contains("steel") -> Color(0xFF90A4AE)
            id.contains("bronze") -> Color(0xFFB87333)
            else -> Color(0xFF78909C)
          }
          drawRoundRect(color = barColor, topLeft = Offset(center.x - 7f * s, center.y - 3f * s), size = Size(14f * s, 6f * s), cornerRadius = androidx.compose.ui.geometry.CornerRadius(1.5f * s, 1.5f * s))
          drawRoundRect(color = Color.Black, topLeft = Offset(center.x - 7f * s, center.y - 3f * s), size = Size(14f * s, 6f * s), cornerRadius = androidx.compose.ui.geometry.CornerRadius(1.5f * s, 1.5f * s), style = Stroke(1.2f * s))
          drawLine(color = Color.White.copy(alpha = 0.7f), start = Offset(center.x - 5f * s, center.y - 1.5f * s), end = Offset(center.x + 5f * s, center.y - 1.5f * s), strokeWidth = 1f * s)
        }
        id.contains("logs") || id.contains("log") -> {
          // Timber wood log
          val logColor = when {
            id.contains("magic") -> Color(0xFF00E5FF)
            id.contains("yew") -> Color(0xFFE65100)
            id.contains("willow") -> Color(0xFF4E342E)
            id.contains("oak") -> Color(0xFF795548)
            else -> Color(0xFF5D4037)
          }
          drawRoundRect(color = logColor, topLeft = Offset(center.x - 8f * s, center.y - 3.5f * s), size = Size(16f * s, 7f * s), cornerRadius = androidx.compose.ui.geometry.CornerRadius(2f * s, 2f * s))
          drawRoundRect(color = Color(0xFF271A16), topLeft = Offset(center.x - 8f * s, center.y - 3.5f * s), size = Size(16f * s, 7f * s), cornerRadius = androidx.compose.ui.geometry.CornerRadius(2f * s, 2f * s), style = Stroke(1.2f * s))
          drawOval(color = Color(0xFF8D6E63), topLeft = Offset(center.x + 5f * s, center.y - 3f * s), size = Size(2.5f * s, 6f * s))
        }
        id.contains("lobster") || id.contains("shark") || id.contains("fish") || id.contains("salmon") || id.contains("trout") || id.contains("karambwan") -> {
          // Fish or seafood
          val fishColor = if (id.contains("lobster")) Color(0xFFE64A19) else Color(0xFF78909C)
          drawOval(color = fishColor, topLeft = Offset(center.x - 7f * s, center.y - 3f * s), size = Size(14f * s, 6f * s))
          drawOval(color = Color.Black, topLeft = Offset(center.x - 7f * s, center.y - 3f * s), size = Size(14f * s, 6f * s), style = Stroke(1.2f * s))
          // Tail fin
          val tailPath = Path().apply {
            moveTo(center.x + 6f * s, center.y)
            lineTo(center.x + 10f * s, center.y - 4f * s)
            lineTo(center.x + 10f * s, center.y + 4f * s)
            close()
          }
          drawPath(tailPath, color = fishColor)
          drawPath(tailPath, color = Color.Black, style = Stroke(1f * s))
        }
        id.contains("rune") -> {
          // Circular engraved magical rune
          val runeColor = when {
            id.contains("fire") -> Color(0xFFFF3D00)
            id.contains("water") -> Color(0xFF00B0FF)
            id.contains("earth") -> Color(0xFF8D6E63)
            id.contains("air") -> Color(0xFFECEFF1)
            id.contains("mind") -> Color(0xFFFFD700)
            id.contains("death") -> Color(0xFF212121)
            id.contains("blood") -> Color(0xFFB71C1C)
            else -> Color(0xFF9C27B0)
          }
          drawCircle(color = Color(0xFF546E7A), radius = 5.5f * s, center = center)
          drawCircle(color = Color.Black, radius = 5.5f * s, center = center, style = Stroke(1.2f * s))
          drawCircle(color = runeColor, radius = 3.2f * s, center = center)
        }
        id.contains("arrow") || id.contains("feather") -> {
          // Arrow bundle or feathers
          val tipColor = if (id.contains("manite") || id.contains("runite") || id.contains("rune")) Color(0xFFFF4081) else if (id.contains("dragon")) Color(0xFFD50000) else Color(0xFF00E5FF)
          drawLine(color = Color(0xFF795548), start = Offset(center.x - 8f * s, center.y + 4f * s), end = Offset(center.x + 8f * s, center.y - 4f * s), strokeWidth = 2f * s, cap = StrokeCap.Round)
          drawLine(color = Color(0xFF4CAF50), start = Offset(center.x + 4f * s, center.y - 2f * s), end = Offset(center.x + 8f * s, center.y - 4f * s), strokeWidth = 3f * s, cap = StrokeCap.Round)
          drawCircle(color = tipColor, radius = 2f * s, center = Offset(center.x - 8f * s, center.y + 4f * s))
        }
        id.contains("shard") || id.contains("gem") || id.contains("casket") || id.contains("diamond") || id.contains("ruby") -> {
          // Sparkling crystalline jewel / shard
          val shardColor = if (id.contains("infernal")) Color(0xFFFF1744) else if (id.contains("manite")) Color(0xFFFF4081) else Color(0xFF00E5FF)
          val gemPath = Path().apply {
            moveTo(center.x, center.y - 7f * s)
            lineTo(center.x + 6f * s, center.y - 1f * s)
            lineTo(center.x, center.y + 6f * s)
            lineTo(center.x - 6f * s, center.y - 1f * s)
            close()
          }
          drawPath(gemPath, color = shardColor)
          drawPath(gemPath, color = Color.White, style = Stroke(1.2f * s))
          drawCircle(color = Color.White, radius = 1.5f * s, center = Offset(center.x, center.y - 2f * s))
        }
        id.contains("vanguard") || id.contains("helm") || id.contains("plate") || id.contains("godsword") || id.contains("claws") || id.contains("scythe") || id.contains("sword") || id.contains("whip") || id.contains("dagger") || id.contains("axe") || id.contains("pickaxe") || id.contains("scimitar") -> {
          // Legendary weapon / armor ground model
          val weaponColor = if (id.contains("vanguard")) Color(0xFF37474F) else if (id.contains("dragon")) Color(0xFFB71C1C) else if (id.contains("manite") || id.contains("runite") || id.contains("rune")) Color(0xFFFF4081) else Color(0xFF00E5FF)
          // Crossguard / blade
          drawLine(color = weaponColor, start = Offset(center.x - 9f * s, center.y + 6f * s), end = Offset(center.x + 9f * s, center.y - 6f * s), strokeWidth = 3f * s, cap = StrokeCap.Round)
          drawLine(color = Color.White.copy(alpha = 0.9f), start = Offset(center.x - 8f * s, center.y + 5f * s), end = Offset(center.x + 8f * s, center.y - 5f * s), strokeWidth = 1.2f * s, cap = StrokeCap.Round)
          // Hilt
          drawLine(color = Color(0xFFFFD700), start = Offset(center.x + 4f * s, center.y - 2f * s), end = Offset(center.x + 8f * s, center.y - 8f * s), strokeWidth = 2.5f * s, cap = StrokeCap.Round)
          drawCircle(color = Color(0xFFFFD700), radius = 2f * s, center = Offset(center.x + 8f * s, center.y - 8f * s))
        }
        else -> {
          // Generic item parcel / loot bag
          drawCircle(color = Color(0xFF8D6E63), radius = 5.5f * s, center = center)
          drawCircle(color = Color(0xFF4E342E), radius = 5.5f * s, center = center, style = Stroke(1.5f * s))
          drawCircle(color = Color(0xFFFFD700), radius = 2f * s, center = Offset(center.x, center.y - 1f * s))
        }
      }
    }
  }

  /**
   * Draws Plugin-style path indicator dots/lines connecting future tiles along the path.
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
   * Draws authentic vertical EldoLite Loot Beam for high-value items with animated shimmering light pillar and ground beacon.
   */
  fun drawLootRays(
    scope: DrawScope,
    center: Offset,
    beamColor: Color,
    scale: Float = 1.0f
  ) {
    scope.run {
      val s = scale
      val time = System.currentTimeMillis() * 0.003f
      val pulse = (sin(time * 3f) * 0.15f + 0.85f)
      val height = 75f * s * pulse

      // 1. Ground beacon disc
      drawOval(
        brush = Brush.radialGradient(
          colors = listOf(beamColor.copy(alpha = 0.6f * pulse), Color.Transparent),
          center = center,
          radius = 12f * s
        ),
        topLeft = Offset(center.x - 12f * s, center.y - 4f * s),
        size = Size(24f * s, 8f * s)
      )

      // 2. Wide outer radiant glow
      drawLine(
        brush = Brush.verticalGradient(
          listOf(beamColor.copy(alpha = 0.5f * pulse), beamColor.copy(alpha = 0.2f), Color.Transparent),
          startY = center.y,
          endY = center.y - height
        ),
        start = center,
        end = Offset(center.x, center.y - height),
        strokeWidth = 9f * s
      )

      // 3. Inner saturated beam
      drawLine(
        brush = Brush.verticalGradient(
          listOf(beamColor.copy(alpha = 0.85f * pulse), Color.Transparent),
          startY = center.y,
          endY = center.y - height
        ),
        start = center,
        end = Offset(center.x, center.y - height),
        strokeWidth = 4f * s
      )

      // 4. Core bright white ray
      drawLine(
        brush = Brush.verticalGradient(
          listOf(Color.White.copy(alpha = 0.95f), Color.White.copy(alpha = 0.3f), Color.Transparent),
          startY = center.y,
          endY = center.y - height
        ),
        start = center,
        end = Offset(center.x, center.y - height),
        strokeWidth = 1.8f * s
      )

      // 5. Floating ascending shimmer particles
      for (i in 0..2) {
        val moteProgress = ((time * 0.8f + i * 0.33f) % 1.0f)
        val moteY = center.y - (moteProgress * height)
        val moteX = center.x + sin(time * 2f + i) * 2.5f * s
        drawCircle(
          color = Color.White.copy(alpha = (1f - moteProgress) * 0.8f),
          radius = 1.2f * s,
          center = Offset(moteX, moteY)
        )
      }
    }
  }

  fun drawWireframeFallbackMesh(scope: DrawScope, center: Offset, s: Float, walkCycle: Float) {
    scope.run {
      val wireColor = Color(0xFF00E5FF) // Neon Cyan Wireframe
      val strokeWidth = 1.5f * s
      val headCenter = Offset(center.x, center.y - 38f * s)
      val neck = Offset(center.x, center.y - 28f * s)
      val pelvis = Offset(center.x, center.y + 12f * s)
      val leftHand = Offset(center.x - 16f * s, center.y - 8f + sin(walkCycle * Math.PI.toFloat()) * 8f * s)
      val rightHand = Offset(center.x + 16f * s, center.y - 8f - sin(walkCycle * Math.PI.toFloat()) * 8f * s)
      val leftFoot = Offset(center.x - 10f * s, center.y + 32f * s + sin(walkCycle * Math.PI.toFloat()) * 10f * s)
      val rightFoot = Offset(center.x + 10f * s, center.y + 32f * s - sin(walkCycle * Math.PI.toFloat()) * 10f * s)

      // Wireframe Head
      drawCircle(color = wireColor, radius = 7f * s, center = headCenter, style = androidx.compose.ui.graphics.drawscope.Stroke(strokeWidth))
      // Spine / Torso
      drawLine(color = wireColor, start = neck, end = pelvis, strokeWidth = strokeWidth)
      // Shoulders
      drawLine(color = wireColor, start = Offset(center.x - 10f * s, neck.y + 4f * s), end = Offset(center.x + 10f * s, neck.y + 4f * s), strokeWidth = strokeWidth)
      // Arms
      drawLine(color = wireColor, start = Offset(center.x - 10f * s, neck.y + 4f * s), end = leftHand, strokeWidth = strokeWidth)
      drawLine(color = wireColor, start = Offset(center.x + 10f * s, neck.y + 4f * s), end = rightHand, strokeWidth = strokeWidth)
      // Legs
      drawLine(color = wireColor, start = pelvis, end = leftFoot, strokeWidth = strokeWidth)
      drawLine(color = wireColor, start = pelvis, end = rightFoot, strokeWidth = strokeWidth)
    }
  }
}
