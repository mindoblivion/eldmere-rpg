package com.example.ui.components

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import org.json.JSONObject
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.pow
import kotlin.math.sqrt

data class Vec2(val x: Float, val y: Float)

data class Vec3(val x: Float, val y: Float, val z: Float) {
  operator fun plus(other: Vec3) = Vec3(x + other.x, y + other.y, z + other.z)
  operator fun minus(other: Vec3) = Vec3(x - other.x, y - other.y, z - other.z)
  operator fun times(factor: Float) = Vec3(x * factor, y * factor, z * factor)
}

data class GlbTriangle(
  val p0: Vec3,
  val p1: Vec3,
  val p2: Vec3,
  val n0: Vec3,
  val n1: Vec3,
  val n2: Vec3,
  val avgZ: Float,
  val color: Color
)

data class GlbMaterialInfo(
  val name: String,
  val alphaMode: String,
  val albedoTexIndex: Int,
  val normalTexIndex: Int,
  val emissiveTexIndex: Int,
  val occlusionTexIndex: Int
)

class GlbModelMesh(
  val name: String,
  val positions: List<Vec3>,
  val normals: List<Vec3>,
  val colors: List<Color>,
  val indices: List<Int>,
  val materials: List<GlbMaterialInfo> = emptyList(),
  val minBounds: Vec3,
  val maxBounds: Vec3,
  val rawJson: String? = null
) {
  /**
   * Projects 3D GLB mesh triangles onto 2D Compose DrawScope with depth sorting, 
   * real-time joint-based procedural bone rigging (walk, attack, wave, cheer, dance, bow, breathe),
   * and directional diffuse shading.
   */
  fun render(
    scope: DrawScope,
    center: Offset,
    scale: Float = 1.0f,
    facingYawRad: Float = 0f,
    pitchRad: Float = 0.2f,
    lightDir: Vec3 = Vec3(0.4f, 0.8f, 0.5f),
    walkCycle: Float = 0f,
    attackProgress: Float = 0f,
    activeEmote: String? = null,
    weaponType: String = "scythe",
    isGathering: Boolean = false,
    gatheringType: String = "",
    isDead: Boolean = false
  ) {
    scope.run {
      val cosY = cos(facingYawRad)
      val sinY = sin(facingYawRad)
      val cosP = cos(pitchRad)
      val sinP = sin(pitchRad)

      // Light vector normalization
      val lenL = kotlin.math.sqrt(lightDir.x * lightDir.x + lightDir.y * lightDir.y + lightDir.z * lightDir.z).coerceAtLeast(0.001f)
      val lx = lightDir.x / lenL
      val ly = lightDir.y / lenL
      val lz = lightDir.z / lenL

      // Animation joint angles
      var leftLegAngle = 0f
      var rightLegAngle = 0f
      var leftArmAngle = 0f
      var rightArmAngle = 0f
      var leftArmRoll = 0f
      var rightArmRoll = 0f
      var headAngle = 0f
      var torsoAngle = 0f
      var torsoBob = 0f

      // Resolve dynamic animation state via Controller
      val isMoving = walkCycle > 0f
      val animationState = GlbAnimationController.resolveState(
        isMoving = isMoving,
        isRunning = false, // standard walk
        attackProgress = attackProgress,
        weaponType = weaponType,
        activeEmote = activeEmote,
        isGathering = isGathering,
        gatheringType = gatheringType,
        isDead = isDead
      )

      val time = System.currentTimeMillis() * 0.008f

      // Apply rigged skeletal transformations depending onResolved state
      when (animationState) {
        GameAnimationState.DEATH -> {
          // Flatten on the floor (90 degrees waist pitch)
          torsoAngle = Math.PI.toFloat() / 2f
          torsoBob = -0.7f // collapse to floor
          headAngle = 0.2f
          leftLegAngle = -0.1f
          rightLegAngle = -0.1f
        }
        GameAnimationState.EMOTE_DANCE -> {
          val danceRad = time * 1.5f
          leftLegAngle = sin(danceRad) * 0.25f
          rightLegAngle = -sin(danceRad) * 0.25f
          leftArmAngle = cos(danceRad) * 0.35f
          rightArmAngle = -cos(danceRad) * 0.35f
          torsoAngle = sin(danceRad) * 0.15f
          torsoBob = sin(danceRad * 2f) * 0.03f
        }
        GameAnimationState.EMOTE_WAVE -> {
          rightArmAngle = 1.3f // Arm raised up
          rightArmRoll = sin(time * 2.2f) * 0.35f // Wave forearm left-right
          torsoBob = sin(time * 0.4f) * 0.015f
        }
        GameAnimationState.EMOTE_CHEER -> {
          leftArmAngle = 1.4f
          rightArmAngle = 1.4f
          leftArmRoll = sin(time * 1.6f) * 0.2f
          rightArmRoll = -sin(time * 1.6f) * 0.2f
          torsoBob = sin(time * 0.8f) * 0.025f
        }
        GameAnimationState.EMOTE_BOW -> {
          torsoAngle = 0.5f // bend waist forward
          headAngle = 0.2f
        }
        GameAnimationState.ATTACK_MELEE -> {
          // Right arm slashing down and across
          val swing = sin(attackProgress * Math.PI.toFloat())
          rightArmAngle = swing * 1.35f
          rightArmRoll = swing * -0.55f
          torsoAngle = swing * 0.15f
        }
        GameAnimationState.ATTACK_RANGED -> {
          // Hold bow with left arm, draw string with right hand, snap back on release
          leftArmAngle = 1.1f
          leftArmRoll = -0.3f
          if (attackProgress < 0.8f) {
            val drawProgress = attackProgress / 0.8f
            rightArmAngle = drawProgress * 0.4f
            rightArmRoll = drawProgress * 0.7f
          } else {
            // instant recoil release snap
            rightArmAngle = 0.0f
            rightArmRoll = 0.0f
          }
        }
        GameAnimationState.ATTACK_MAGIC -> {
          // Leans body forward, right arm casts bolt of fire/ice
          val cast = sin(attackProgress * Math.PI.toFloat())
          torsoAngle = cast * 0.15f
          rightArmAngle = cast * 1.4f
          leftArmAngle = cast * 0.4f
        }
        GameAnimationState.WOODCUTTING -> {
          // Gripping axe with both hands, heavy repeated chopping down
          val chop = sin(time * 2.8f)
          leftArmAngle = 0.9f + chop * 0.4f
          rightArmAngle = 0.9f + chop * 0.4f
          torsoAngle = 0.15f + chop * 0.15f
        }
        GameAnimationState.MINING -> {
          // Leaning low, heavy downward pickaxe blows
          val mine = sin(time * 2.5f)
          torsoAngle = 0.35f + mine * 0.12f
          rightArmAngle = 0.5f + mine * 0.6f
        }
        GameAnimationState.FISHING -> {
          // Cast out rod and gently wait with the current waves
          rightArmAngle = 0.8f
          rightArmRoll = 0.15f
          torsoBob = sin(time * 0.25f) * 0.02f
        }
        GameAnimationState.WALK, GameAnimationState.RUN -> {
          val multiplier = if (animationState == GameAnimationState.RUN) 1.5f else 1.0f
          val cycleRad = walkCycle * 2f * Math.PI.toFloat() * multiplier
          leftLegAngle = sin(cycleRad) * 0.38f
          rightLegAngle = -leftLegAngle
          leftArmAngle = -sin(cycleRad) * 0.32f
          rightArmAngle = -leftArmAngle
          torsoBob = -kotlin.math.abs(sin(walkCycle * Math.PI.toFloat())) * 0.05f
        }
        GameAnimationState.IDLE -> {
          // Gentle breathing cycles
          torsoBob = sin(time * 0.4f) * 0.018f
          headAngle = sin(time * 0.4f) * 0.035f
          rightArmAngle = sin(time * 0.4f) * 0.05f
          leftArmAngle = -sin(time * 0.4f) * 0.05f
        }
      }

      // Joint pitch, yaw, and roll helpers
      fun rotateX(v: Vec3, pivot: Vec3, angleRad: Float): Vec3 {
        if (angleRad == 0f) return v
        val dy = v.y - pivot.y
        val dz = v.z - pivot.z
        val cosA = cos(angleRad)
        val sinA = sin(angleRad)
        return Vec3(v.x, pivot.y + dy * cosA - dz * sinA, pivot.z + dy * sinA + dz * cosA)
      }

      fun rotateY(v: Vec3, pivot: Vec3, angleRad: Float): Vec3 {
        if (angleRad == 0f) return v
        val dx = v.x - pivot.x
        val dz = v.z - pivot.z
        val cosA = cos(angleRad)
        val sinA = sin(angleRad)
        return Vec3(pivot.x + dx * cosA + dz * sinA, v.y, pivot.z - dx * sinA + dz * cosA)
      }

      fun rotateZ(v: Vec3, pivot: Vec3, angleRad: Float): Vec3 {
        if (angleRad == 0f) return v
        val dx = v.x - pivot.x
        val dy = v.y - pivot.y
        val cosA = cos(angleRad)
        val sinA = sin(angleRad)
        return Vec3(pivot.x + dx * cosA - dy * sinA, pivot.y + dx * sinA + dy * cosA, v.z)
      }

      // Reuse lists for triangle triangles
      val triangles = ArrayList<GlbTriangle>(if (indices.isNotEmpty()) indices.size / 3 else 0)

      for (i in 0 until indices.size - 2 step 3) {
        if (i + 2 >= indices.size) break
        val i0 = indices[i]
        val i1 = indices[i + 1]
        val i2 = indices[i + 2]

        if (i0 < 0 || i0 >= positions.size || i1 < 0 || i1 >= positions.size || i2 < 0 || i2 >= positions.size) continue

        // Process vertices without creating ArrayList/listOf
        val p0 = positions[i0]
        val p1 = positions[i1]
        val p2 = positions[i2]
        
        val n0 = if (i0 < normals.size) normals[i0] else Vec3(0f, 1f, 0f)
        val n1 = if (i1 < normals.size) normals[i1] else Vec3(0f, 1f, 0f)
        val n2 = if (i2 < normals.size) normals[i2] else Vec3(0f, 1f, 0f)

        fun deformVertex(v: Vec3, n: Vec3): Pair<Vec3, Vec3> {
          var v1 = v
          var n1 = n
          // Procedural vertex classification and skeletal deformation
          if (v1.y >= 1.45f) {
            v1 = rotateX(v1, Vec3(0f, 1.45f, 0f), headAngle)
            n1 = rotateX(n1, Vec3(0f, 0f, 0f), headAngle)
          } else if (v1.x <= -0.01f && v1.y < 0.75f) {
            v1 = rotateX(v1, Vec3(-0.15f, 0.75f, 0f), leftLegAngle)
            n1 = rotateX(n1, Vec3(0f, 0f, 0f), leftLegAngle)
          } else if (v1.x >= 0.01f && v1.y < 0.75f) {
            v1 = rotateX(v1, Vec3(0.15f, 0.75f, 0f), rightLegAngle)
            n1 = rotateX(n1, Vec3(0f, 0f, 0f), rightLegAngle)
          } else if (v1.x <= -0.31f && v1.y >= 0.5f) {
            v1 = rotateX(v1, Vec3(-0.35f, 1.25f, 0f), leftArmAngle)
            v1 = rotateZ(v1, Vec3(-0.35f, 1.25f, 0f), leftArmRoll)
            n1 = rotateX(n1, Vec3(0f, 0f, 0f), leftArmAngle)
            n1 = rotateZ(n1, Vec3(0f, 0f, 0f), leftArmRoll)
          } else if (v1.x >= 0.31f && v1.y >= 0.5f) {
            v1 = rotateX(v1, Vec3(0.35f, 1.25f, 0f), rightArmAngle)
            v1 = rotateZ(v1, Vec3(0.35f, 1.25f, 0f), rightArmRoll)
            n1 = rotateX(n1, Vec3(0f, 0f, 0f), rightArmAngle)
            n1 = rotateZ(n1, Vec3(0f, 0f, 0f), rightArmRoll)
          } else if (v1.y in 0.75f..1.45f && v1.x in -0.31f..0.31f) {
            v1 = rotateX(v1, Vec3(0f, 0.75f, 0f), torsoAngle)
            n1 = rotateX(n1, Vec3(0f, 0f, 0f), torsoAngle)
          }
          v1 = Vec3(v1.x, v1.y + torsoBob, v1.z)
          return Pair(v1, n1)
        }

        val (dPos0, dNorm0) = deformVertex(p0, n0)
        val (dPos1, dNorm1) = deformVertex(p1, n1)
        val (dPos2, dNorm2) = deformVertex(p2, n2)

        val baseCol = if (i0 < colors.size) colors[i0] else Color.Gray

        // Final view transformations (Facing yaw and camera pitch)
        val rot0 = transformVertex(dPos0, cosY, sinY, cosP, sinP)
        val rot1 = transformVertex(dPos1, cosY, sinY, cosP, sinP)
        val rot2 = transformVertex(dPos2, cosY, sinY, cosP, sinP)

        // Light Shading based on selected Lighting Model (Flat, Gouraud, PBR)
        val ambient = GlbDevShaderOverrides.ambientLightIntensity
        val rotNorm0 = transformVertex(dNorm0, cosY, sinY, cosP, sinP)
        val rotNorm1 = transformVertex(dNorm1, cosY, sinY, cosP, sinP)
        val rotNorm2 = transformVertex(dNorm2, cosY, sinY, cosP, sinP)

        var finalNormal0 = rotNorm0
        var finalNormal1 = rotNorm1
        var finalNormal2 = rotNorm2

        val lightFactor: Float
        val specularFactor: Float

        when (GlbDevShaderOverrides.lightingModel) {
          LightingModel.FLAT -> {
            // Facet normal computed directly from screen/camera space triangle edges
            val e1x = rot1.x - rot0.x
            val e1y = rot1.y - rot0.y
            val e1z = rot1.z - rot0.z

            val e2x = rot2.x - rot0.x
            val e2y = rot2.y - rot0.y
            val e2z = rot2.z - rot0.z

            val fnx = e1y * e2z - e1z * e2y
            val fny = e1z * e2x - e1x * e2z
            val fnz = e1x * e2y - e1y * e2x
            val lenFn = kotlin.math.sqrt(fnx * fnx + fny * fny + fnz * fnz).coerceAtLeast(0.0001f)
            val flatNormal = Vec3(fnx / lenFn, fny / lenFn, fnz / lenFn)

            finalNormal0 = flatNormal
            finalNormal1 = flatNormal
            finalNormal2 = flatNormal

            val flatDot = (flatNormal.x * lx + flatNormal.y * ly + flatNormal.z * lz).coerceIn(-1f, 1f)
            lightFactor = if (GlbDevShaderOverrides.forceFullBright) 1.0f else (ambient + (1f - ambient) * flatDot.coerceAtLeast(0f)).coerceIn(0f, 1f)
            specularFactor = 0f
          }
          LightingModel.GOURAUD -> {
            // Smooth per-vertex normal diffuse lighting interpolated across triangle
            val dot0 = (rotNorm0.x * lx + rotNorm0.y * ly + rotNorm0.z * lz).coerceIn(-1f, 1f)
            val dot1 = (rotNorm1.x * lx + rotNorm1.y * ly + rotNorm1.z * lz).coerceIn(-1f, 1f)
            val dot2 = (rotNorm2.x * lx + rotNorm2.y * ly + rotNorm2.z * lz).coerceIn(-1f, 1f)
            val smoothDot = ((dot0 + dot1 + dot2) / 3f).coerceAtLeast(0f)
            lightFactor = if (GlbDevShaderOverrides.forceFullBright) 1.0f else (ambient + (1f - ambient) * smoothDot).coerceIn(0f, 1f)
            specularFactor = 0f
          }
          LightingModel.PBR -> {
            // Physically Based Rendering (Lambertian diffuse + microfacet specular reflection)
            val dotL = (rotNorm0.x * lx + rotNorm0.y * ly + rotNorm0.z * lz).coerceAtLeast(0f)
            // Camera view vector in transformed space is toward viewer (+Z)
            val hx = lx
            val hy = ly
            val hz = lz + 1.0f
            val lenH = sqrt(hx * hx + hy * hy + hz * hz).coerceAtLeast(0.0001f)
            val ndotH = (rotNorm0.x * (hx / lenH) + rotNorm0.y * (hy / lenH) + rotNorm0.z * (hz / lenH)).coerceAtLeast(0f)
            val specPower = ndotH.pow(20f)
            lightFactor = if (GlbDevShaderOverrides.forceFullBright) 1.0f else (ambient + (1f - ambient) * dotL).coerceIn(0f, 1f)
            specularFactor = if (GlbDevShaderOverrides.forceFullBright) 0f else specPower * 0.42f
          }
        }

        val finalAlpha = 1.0f

        val litColor = if (GlbDevShaderOverrides.forceUnlitWhite) {
          Color.White
        } else {
          Color(
            red = ((baseCol.red * lightFactor) + specularFactor).coerceIn(0.20f, 1f),
            green = ((baseCol.green * lightFactor) + specularFactor).coerceIn(0.20f, 1f),
            blue = ((baseCol.blue * lightFactor) + specularFactor).coerceIn(0.20f, 1f),
            alpha = finalAlpha
          )
        }

        val avgZ = (rot0.z + rot1.z + rot2.z) / 3f

        triangles.add(
          GlbTriangle(
            p0 = rot0,
            p1 = rot1,
            p2 = rot2,
            n0 = finalNormal0,
            n1 = finalNormal1,
            n2 = finalNormal2,
            avgZ = avgZ,
            color = litColor
          )
        )
      }

      // Painter's algorithm depth sort
      triangles.sortBy { it.avgZ }

      val pxPerUnit = 48f * scale

      // Draw projected triangles
      val path = Path()
      for (tri in triangles) {
        val x0 = center.x + tri.p0.x * pxPerUnit
        val y0 = center.y - tri.p0.y * pxPerUnit

        val x1 = center.x + tri.p1.x * pxPerUnit
        val y1 = center.y - tri.p1.y * pxPerUnit

        val x2 = center.x + tri.p2.x * pxPerUnit
        val y2 = center.y - tri.p2.y * pxPerUnit

        // Backface culling check if forceDoubleSided is false
        val isDoubleSided = GlbDevShaderOverrides.forceDoubleSided
        if (!isDoubleSided) {
          val signedArea = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
          if (signedArea <= 0f) continue
        }

        path.reset()
        path.moveTo(x0, y0)
        path.lineTo(x1, y1)
        path.lineTo(x2, y2)
        path.close()

        if (GlbDevShaderOverrides.forceWireframe) {
          drawLine(Color(0xFF00E5FF), Offset(x0, y0), Offset(x1, y1), strokeWidth = 1.2f)
          drawLine(Color(0xFF00E5FF), Offset(x1, y1), Offset(x2, y2), strokeWidth = 1.2f)
          drawLine(Color(0xFF00E5FF), Offset(x2, y2), Offset(x0, y0), strokeWidth = 1.2f)
        } else {
          drawPath(path = path, color = tri.color)
        }
        
        if (GlbDevShaderOverrides.showVertexNormals) {
          val normalLength = 10f
          drawLine(Color.Magenta, Offset(x0, y0), Offset(x0 + tri.n0.x * normalLength, y0 - tri.n0.y * normalLength), strokeWidth = 1f)
        }
      }
    }
  }

  private fun transformVertex(v: Vec3, cosY: Float, sinY: Float, cosP: Float, sinP: Float): Vec3 {
    // Rotate Y (Facing yaw)
    val x1 = v.x * cosY + v.z * sinY
    val y1 = v.y
    val z1 = -v.x * sinY + v.z * cosY

    // Rotate X (Camera Pitch)
    val x2 = x1
    val y2 = y1 * cosP - z1 * sinP
    val z2 = y1 * sinP + z1 * cosP

    return Vec3(x2, y2, z2)
  }
}

object GlbMeshLoader {
  private val meshCache = HashMap<String, GlbModelMesh>()

  fun validateGlbAsset(context: Context, assetPath: String) {
    android.util.Log.d("GlbValidator", "========== START GLB ASSET VALIDATION: $assetPath ==========")
    try {
      val bytes = context.assets.open(assetPath).use { it.readBytes() }
      if (bytes.size < 20) {
        android.util.Log.e("GlbValidator", "❌ File size too small (${bytes.size} bytes)")
        return
      }
      val buffer = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)
      val magic = buffer.int
      if (magic != 0x46546C67) {
        android.util.Log.e("GlbValidator", "❌ Invalid magic header: 0x%X (Expected 0x46546C67 'glTF')".format(magic))
        return
      }
      val version = buffer.int
      val length = buffer.int
      android.util.Log.d("GlbValidator", "✓ Header valid: version=$version, totalLength=$length")

      var jsonStr = ""
      var binFound = false
      var offset = 12
      while (offset < length && offset + 8 <= bytes.size) {
        buffer.position(offset)
        val chunkLength = buffer.int
        val chunkType = buffer.int
        if (chunkType == 0x4E4F534A) { // JSON
          val jsonBytes = ByteArray(chunkLength)
          buffer.get(jsonBytes)
          jsonStr = String(jsonBytes, Charsets.UTF_8).trim()
          android.util.Log.d("GlbValidator", "✓ JSON chunk found: length=$chunkLength")
        } else if (chunkType == 0x004E4942) { // BIN
          binFound = true
          android.util.Log.d("GlbValidator", "✓ BIN chunk found: length=$chunkLength")
        }
        offset += 8 + chunkLength
      }

      if (jsonStr.isEmpty() || !binFound) {
        android.util.Log.e("GlbValidator", "❌ Missing JSON chunk or BIN chunk (jsonEmpty=${jsonStr.isEmpty()}, binFound=$binFound)")
        return
      }

      val root = JSONObject(jsonStr)
      val meshes = root.optJSONArray("meshes")
      val nodes = root.optJSONArray("nodes")
      val skins = root.optJSONArray("skins")
      val textures = root.optJSONArray("textures")
      val images = root.optJSONArray("images")
      val accessors = root.optJSONArray("accessors")

      android.util.Log.d("GlbValidator", "--- GEOMETRY CHECK ---")
      android.util.Log.d("GlbValidator", "Meshes count: ${meshes?.length() ?: 0}")
      android.util.Log.d("GlbValidator", "Accessors count: ${accessors?.length() ?: 0}")

      android.util.Log.d("GlbValidator", "--- TEXTURES CHECK ---")
      android.util.Log.d("GlbValidator", "Textures count: ${textures?.length() ?: 0}")
      android.util.Log.d("GlbValidator", "Images count: ${images?.length() ?: 0}")

      android.util.Log.d("GlbValidator", "--- RIGGING / SKINNING CHECK ---")
      android.util.Log.d("GlbValidator", "Nodes count: ${nodes?.length() ?: 0}")
      android.util.Log.d("GlbValidator", "Skins (Rigging) count: ${skins?.length() ?: 0}")
      if (skins != null && skins.length() > 0) {
        for (s in 0 until skins.length()) {
          val skin = skins.getJSONObject(s)
          val joints = skin.optJSONArray("joints")
          android.util.Log.d("GlbValidator", "  -> Skin #$s joints count: ${joints?.length() ?: 0}")
        }
      } else {
        android.util.Log.d("GlbValidator", "ℹ No explicit skinning definition found (procedural bone rigging will be utilized)")
      }

      var nodesWithMeshesCount = 0
      if (nodes != null && nodes.length() > 0) {
        for (n in 0 until nodes.length()) {
          val node = nodes.getJSONObject(n)
          if (node.has("mesh")) {
            nodesWithMeshesCount++
          }
        }
        android.util.Log.d("GlbValidator", "--- NODE TREE INTEGRITY CHECK ---")
        android.util.Log.d("GlbValidator", "  - Total nodes in tree: ${nodes.length()}")
        android.util.Log.d("GlbValidator", "  - Nodes with meshes attached: $nodesWithMeshesCount")
      } else {
        android.util.Log.w("GlbValidator", "⚠ WARNING: Node tree ('nodes') is empty or missing in glTF asset!")
      }

      val meshCount = meshes?.length() ?: 0
      if (meshCount == 0 || (nodes != null && nodes.length() > 0 && nodesWithMeshesCount == 0)) {
        android.util.Log.e("GlbValidator", "❌ CRITICAL: Model '$assetPath' appears to be EMPTY! No meshes found or no nodes have meshes attached.")
      } else {
        android.util.Log.d("GlbValidator", "✓ Model integrity check passed: Mesh and node tree are valid.")
      }

      android.util.Log.d("GlbValidator", "========== GLB ASSET VALIDATION COMPLETE: $assetPath ==========")
    } catch (e: Exception) {
      android.util.Log.e("GlbValidator", "❌ Exception during GLB validation: ${e.message}", e)
    }
  }

  fun loadGlbFromAsset(context: Context, assetPath: String): GlbModelMesh? {
    meshCache[assetPath]?.let { return it }
    validateGlbAsset(context, assetPath)

    return try {
      context.assets.open(assetPath).use { inputStream ->
        val bytes = inputStream.readBytes()
        val mesh = parseGlb(bytes, assetPath)
        if (mesh != null) {
          meshCache[assetPath] = mesh
          android.util.Log.d("GlbValidator", "✓ Successfully loaded mesh '$assetPath' with ${mesh.positions.size} vertices and ${mesh.indices.size / 3} triangles.")
        } else {
          android.util.Log.w("GlbValidator", "⚠ Failed to parse mesh from '$assetPath'.")
        }
        mesh
      }
    } catch (e: Exception) {
      android.util.Log.e("GlbValidator", "❌ Error loading asset '$assetPath': ${e.message}", e)
      null
    }
  }

  fun loadGlbFromAssetWithFallback(
    context: Context,
    primaryPath: String,
    fallbackPaths: List<String> = emptyList(),
    characterClass: String = "Warrior",
    gender: String = "Male"
  ): GlbModelMesh {
    meshCache[primaryPath]?.let { return it }

    val primaryMesh = loadGlbFromAsset(context, primaryPath)
    if (primaryMesh != null) {
      return primaryMesh
    }

    android.util.Log.w("GlbLoader", "⚠ Primary GLB model '$primaryPath' failed to load. Attempting fallback paths: $fallbackPaths")

    for (fallback in fallbackPaths) {
      if (fallback == primaryPath) continue
      meshCache[fallback]?.let {
        meshCache[primaryPath] = it
        return it
      }
      val fallbackMesh = loadGlbFromAsset(context, fallback)
      if (fallbackMesh != null) {
        android.util.Log.i("GlbLoader", "✓ Successfully loaded fallback GLB model '$fallback' for requested '$primaryPath'.")
        meshCache[primaryPath] = fallbackMesh
        return fallbackMesh
      }
    }

    android.util.Log.e("GlbLoader", "❌ All GLB asset paths failed ($primaryPath, $fallbackPaths). Generating procedural 3D fallback mesh for class=$characterClass, gender=$gender.")
    val proceduralMesh = createProceduralFallbackMesh(characterClass, gender)
    meshCache[primaryPath] = proceduralMesh
    return proceduralMesh
  }

  private fun createProceduralFallbackMesh(characterClass: String, gender: String): GlbModelMesh {
    val positions = ArrayList<Vec3>()
    val normals = ArrayList<Vec3>()
    val colors = ArrayList<Color>()
    val indices = ArrayList<Int>()

    val bodyColor = when {
      characterClass.equals("Mage", ignoreCase = true) -> Color(0xFF1E88E5)
      characterClass.equals("Ranger", ignoreCase = true) -> Color(0xFF43A047)
      else -> Color(0xFF78909C)
    }
    val skinColor = Color(0xFFFFCC80)
    val weaponColor = Color(0xFFFFD54F)

    fun addBox(min: Vec3, max: Vec3, col: Color) {
      val baseIdx = positions.size
      positions.add(Vec3(min.x, min.y, min.z))
      positions.add(Vec3(max.x, min.y, min.z))
      positions.add(Vec3(max.x, max.y, min.z))
      positions.add(Vec3(min.x, max.y, min.z))
      positions.add(Vec3(min.x, min.y, max.z))
      positions.add(Vec3(max.x, min.y, max.z))
      positions.add(Vec3(max.x, max.y, max.z))
      positions.add(Vec3(min.x, max.y, max.z))

      for (i in 0..7) {
        normals.add(Vec3(0f, 1f, 0f))
        colors.add(col)
      }

      val boxIndices = intArrayOf(
        0, 2, 1, 0, 3, 2,
        4, 5, 6, 4, 6, 7,
        0, 7, 3, 0, 4, 7,
        1, 2, 6, 1, 6, 5,
        3, 7, 6, 3, 6, 2,
        0, 1, 5, 0, 5, 4
      )
      for (idx in boxIndices) {
        indices.add(baseIdx + idx)
      }
    }

    // Head
    addBox(Vec3(-0.25f, 1.5f, -0.25f), Vec3(0.25f, 1.9f, 0.25f), skinColor)
    // Torso
    addBox(Vec3(-0.35f, 0.75f, -0.2f), Vec3(0.35f, 1.45f, 0.2f), bodyColor)
    // Arms
    addBox(Vec3(-0.55f, 0.75f, -0.15f), Vec3(-0.38f, 1.35f, 0.15f), bodyColor)
    addBox(Vec3(0.38f, 0.75f, -0.15f), Vec3(0.55f, 1.35f, 0.15f), bodyColor)
    // Legs
    addBox(Vec3(-0.32f, 0.0f, -0.18f), Vec3(-0.05f, 0.72f, 0.18f), Color(0xFF37474F))
    addBox(Vec3(0.05f, 0.0f, -0.18f), Vec3(0.32f, 0.72f, 0.18f), Color(0xFF37474F))
    // Weapon
    addBox(Vec3(0.42f, 0.5f, 0.1f), Vec3(0.48f, 1.6f, 0.15f), weaponColor)

    return GlbModelMesh(
      name = "ProceduralFallback_${characterClass}_$gender",
      positions = positions,
      normals = normals,
      colors = colors,
      indices = indices,
      materials = emptyList(),
      minBounds = Vec3(-0.55f, 0f, -0.25f),
      maxBounds = Vec3(0.55f, 1.9f, 0.25f)
    )
  }

  fun parseGlb(bytes: ByteArray, name: String = "GlbMesh"): GlbModelMesh? {
    if (bytes.size < 20) return null
    val buffer = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)

    // Header Validation
    val magic = buffer.int
    if (magic != 0x46546C67) return null // "glTF"
    val version = buffer.int
    val length = buffer.int

    var jsonStr = ""
    var binBuffer: ByteBuffer? = null

    var offset = 12
    while (offset < length && offset + 8 <= bytes.size) {
      buffer.position(offset)
      val chunkLength = buffer.int
      val chunkType = buffer.int

      if (chunkType == 0x4E4F534A) { // "JSON"
        val jsonBytes = ByteArray(chunkLength)
        buffer.get(jsonBytes)
        jsonStr = String(jsonBytes, Charsets.UTF_8).trim()
      } else if (chunkType == 0x004E4942) { // "BIN"
        binBuffer = ByteBuffer.wrap(bytes, offset + 8, chunkLength).slice().order(ByteOrder.LITTLE_ENDIAN)
      }
      offset += 8 + chunkLength
    }

    if (jsonStr.isEmpty() || binBuffer == null) return null

    val root = JSONObject(jsonStr)
    val accessors = root.optJSONArray("accessors") ?: return null
    val bufferViews = root.optJSONArray("bufferViews") ?: return null
    val meshes = root.optJSONArray("meshes")

    val allPositions = ArrayList<Vec3>()
    val allNormals = ArrayList<Vec3>()
    val allColors = ArrayList<Color>()
    val allIndices = ArrayList<Int>()

    if (meshes != null && meshes.length() > 0) {
      for (m in 0 until meshes.length()) {
        val mesh = meshes.getJSONObject(m)
        val primitives = mesh.optJSONArray("primitives") ?: continue
        for (p in 0 until primitives.length()) {
          val prim = primitives.getJSONObject(p)
          val attrs = prim.optJSONObject("attributes") ?: continue
          val posAccIndex = attrs.optInt("POSITION", -1)
          if (posAccIndex < 0 || posAccIndex >= accessors.length()) {
            android.util.Log.w("GlbShaderInspector", "⚠ Skipping primitive $p in mesh $m: No POSITION accessor found.")
            continue
          }

          val normAccIndex = attrs.optInt("NORMAL", -1)
          var colAccIndex = attrs.optInt("COLOR_0", -1)
          if (colAccIndex == -1) colAccIndex = attrs.optInt("COLOR", -1)
          var uvAccIndex = attrs.optInt("TEXCOORD_0", -1)
          if (uvAccIndex == -1) uvAccIndex = attrs.optInt("TEXCOORD", -1)
          val idxAccIndex = prim.optInt("indices", -1)

          val posAcc = accessors.getJSONObject(posAccIndex)
          val normAcc = if (normAccIndex in 0 until accessors.length()) accessors.getJSONObject(normAccIndex) else null
          val colAcc = if (colAccIndex in 0 until accessors.length()) accessors.getJSONObject(colAccIndex) else null
          val uvAcc = if (uvAccIndex in 0 until accessors.length()) accessors.getJSONObject(uvAccIndex) else null
          val idxAcc = if (idxAccIndex in 0 until accessors.length()) accessors.getJSONObject(idxAccIndex) else null

          val positions = readVec3Accessor(posAcc, bufferViews, binBuffer)
          if (positions.isEmpty()) {
            android.util.Log.w("GlbShaderInspector", "⚠ Skipping primitive $p in mesh $m: Failed to read positions accessor $posAccIndex.")
            continue
          }
          android.util.Log.d("GlbShaderInspector", "✓ Loaded primitive $p in mesh $m: ${positions.size} vertices.")

          val normals = if (normAcc != null) readVec3Accessor(normAcc, bufferViews, binBuffer) else emptyList()
          val colors = if (colAcc != null) readColorAccessor(colAcc, bufferViews, binBuffer) else emptyList()
          val uvs = if (uvAcc != null) readVec2Accessor(uvAcc, bufferViews, binBuffer) else emptyList()
          val rawIndices = if (idxAcc != null) readIndicesAccessor(idxAcc, bufferViews, binBuffer) else {
            (0 until positions.size).toList()
          }

          // Attempt to extract & decode embedded baseColorTexture image from BIN chunk
          var textureBitmap: Bitmap? = null
          try {
            val matIndex = prim.optInt("material", -1)
            val rootMaterials = root.optJSONArray("materials")
            val rootTextures = root.optJSONArray("textures")
            val rootImages = root.optJSONArray("images")

            if (matIndex in 0 until (rootMaterials?.length() ?: 0)) {
              val matObj = rootMaterials?.getJSONObject(matIndex)
              val pbrObj = matObj?.optJSONObject("pbrMetallicRoughness")
              val bctObj = pbrObj?.optJSONObject("baseColorTexture")
              val texIndex = bctObj?.optInt("index", -1) ?: -1

              var imageIndex = -1
              if (texIndex in 0 until (rootTextures?.length() ?: 0)) {
                val texObj = rootTextures?.getJSONObject(texIndex)
                imageIndex = texObj?.optInt("source", -1) ?: -1
              }

              if (imageIndex in 0 until (rootImages?.length() ?: 0)) {
                val imgObj = rootImages?.getJSONObject(imageIndex)
                val bvIndex = imgObj?.optInt("bufferView", -1) ?: -1
                if (bvIndex in 0 until bufferViews.length()) {
                  val bvObj = bufferViews.getJSONObject(bvIndex)
                  val bvByteOffset = bvObj.optInt("byteOffset", 0)
                  val bvByteLength = bvObj.getInt("byteLength")

                  val imgBytes = ByteArray(bvByteLength)
                  val oldPos = binBuffer.position()
                  binBuffer.position(bvByteOffset)
                  binBuffer.get(imgBytes)
                  binBuffer.position(oldPos)

                  val decoded = BitmapFactory.decodeByteArray(imgBytes, 0, imgBytes.size)
                  if (decoded != null) {
                    textureBitmap = Bitmap.createScaledBitmap(decoded, 256, 256, true)
                    if (decoded != textureBitmap) {
                      decoded.recycle()
                    }
                    android.util.Log.d("GlbShaderInspector", "🎨 Successfully extracted embedded baseColorTexture (${textureBitmap.width}x${textureBitmap.height})")
                  }
                }
              }
            }
          } catch (e: Exception) {
            android.util.Log.e("GlbShaderInspector", "⚠ Error extracting embedded texture: ${e.message}")
          }

          fun sampleVertexColor(idx: Int, pos: Vec3): Color {
            if (uvs.isNotEmpty() && idx in uvs.indices && textureBitmap != null && !textureBitmap.isRecycled) {
              val uv = uvs[idx]
              val u = (uv.x % 1f + 1f) % 1f
              val v = (uv.y % 1f + 1f) % 1f
              val px = (u * (textureBitmap.width - 1)).toInt().coerceIn(0, textureBitmap.width - 1)
              val py = (v * (textureBitmap.height - 1)).toInt().coerceIn(0, textureBitmap.height - 1)
              val pixel = textureBitmap.getPixel(px, py)
              val r = android.graphics.Color.red(pixel) / 255f
              val g = android.graphics.Color.green(pixel) / 255f
              val b = android.graphics.Color.blue(pixel) / 255f
              val a = android.graphics.Color.alpha(pixel) / 255f
              if (a > 0.05f) {
                return Color(r, g, b, 1.0f)
              }
            }
            if (idx in colors.indices && colors[idx].alpha > 0.05f) return colors[idx]
            return getRpgClassColor(pos, name)
          }

          val rawTriCount = rawIndices.size / 3
          val targetTriBudget = 2800 // Optimized low-poly budget for silky smooth 60 FPS solid color rendering
          val triCountToLoad = minOf(rawTriCount, targetTriBudget)
          val step = if (triCountToLoad > 0) rawTriCount.toFloat() / triCountToLoad.toFloat() else 1f

          val usedVertexMap = HashMap<Int, Int>()
          val localIndices = ArrayList<Int>()

          for (t in 0 until triCountToLoad) {
            val triIdx = (t * step).toInt().coerceIn(0, rawTriCount - 1)
            val baseIdx = triIdx * 3
            if (baseIdx + 2 >= rawIndices.size) break
            val i0 = rawIndices[baseIdx]
            val i1 = rawIndices[baseIdx + 1]
            val i2 = rawIndices[baseIdx + 2]
            if (i0 !in positions.indices || i1 !in positions.indices || i2 !in positions.indices) continue

            val remapped0 = usedVertexMap.getOrPut(i0) {
              val p = positions[i0]
              val n = if (i0 in normals.indices) normals[i0] else Vec3(0f, 1f, 0f)
              val c = sampleVertexColor(i0, p)
              allPositions.add(p)
              allNormals.add(n)
              allColors.add(c)
              allPositions.size - 1
            }

            val remapped1 = usedVertexMap.getOrPut(i1) {
              val p = positions[i1]
              val n = if (i1 in normals.indices) normals[i1] else Vec3(0f, 1f, 0f)
              val c = sampleVertexColor(i1, p)
              allPositions.add(p)
              allNormals.add(n)
              allColors.add(c)
              allPositions.size - 1
            }

            val remapped2 = usedVertexMap.getOrPut(i2) {
              val p = positions[i2]
              val n = if (i2 in normals.indices) normals[i2] else Vec3(0f, 1f, 0f)
              val c = sampleVertexColor(i2, p)
              allPositions.add(p)
              allNormals.add(n)
              allColors.add(c)
              allPositions.size - 1
            }

            localIndices.add(remapped0)
            localIndices.add(remapped1)
            localIndices.add(remapped2)
          }

          allIndices.addAll(localIndices)

          textureBitmap?.recycle()
        }
      }
    }

    // Fallback if no meshes/primitives were successfully parsed or meshes array was empty
    if (allPositions.isEmpty() && accessors.length() > 0) {
      val posAcc = accessors.getJSONObject(0)
      val positions = readVec3Accessor(posAcc, bufferViews, binBuffer)
      if (positions.isNotEmpty()) {
        allPositions.addAll(positions)
        val normAcc = if (accessors.length() > 1) accessors.getJSONObject(1) else null
        val normals = if (normAcc != null) readVec3Accessor(normAcc, bufferViews, binBuffer) else emptyList()
        for (i in 0 until positions.size) {
          allNormals.add(if (i < normals.size) normals[i] else Vec3(0f, 1f, 0f))
          allColors.add(getRpgClassColor(positions[i], name))
        }
        val idxAcc = if (accessors.length() > 3) accessors.getJSONObject(3) else null
        val indices = if (idxAcc != null) readIndicesAccessor(idxAcc, bufferViews, binBuffer) else (0 until positions.size).toList()
        allIndices.addAll(indices)
      }
    }

    if (allPositions.isEmpty()) return null

    var minX = Float.MAX_VALUE
    var minY = Float.MAX_VALUE
    var minZ = Float.MAX_VALUE
    var maxX = -Float.MAX_VALUE
    var maxY = -Float.MAX_VALUE
    var maxZ = -Float.MAX_VALUE

    for (p in allPositions) {
      if (p.x < minX) minX = p.x
      if (p.y < minY) minY = p.y
      if (p.z < minZ) minZ = p.z
      if (p.x > maxX) maxX = p.x
      if (p.y > maxY) maxY = p.y
      if (p.z > maxZ) maxZ = p.z
    }

    // Center model horizontally and standardize height to 2.0 engine units
    val rawHeight = (maxY - minY).coerceAtLeast(0.001f)
    val scaleFactor = 2.0f / rawHeight
    val centerX = (minX + maxX) / 2f
    val centerZ = (minZ + maxZ) / 2f

    val finalPositions = ArrayList<Vec3>(allPositions.size)
    val finalColors = ArrayList<Color>(allPositions.size)
    for (i in 0 until allPositions.size) {
      val p = allPositions[i]
      val normalizedP = Vec3(
        x = (p.x - centerX) * scaleFactor,
        y = (p.y - minY) * scaleFactor,
        z = (p.z - centerZ) * scaleFactor
      )
      finalPositions.add(normalizedP)
      finalColors.add(if (allColors[i].alpha <= 0.05f) getRpgClassColor(normalizedP, name) else allColors[i])
    }

    var normMinX = Float.MAX_VALUE
    var normMinY = Float.MAX_VALUE
    var normMinZ = Float.MAX_VALUE
    var normMaxX = -Float.MAX_VALUE
    var normMaxY = -Float.MAX_VALUE
    var normMaxZ = -Float.MAX_VALUE

    for (p in finalPositions) {
      if (p.x < normMinX) normMinX = p.x
      if (p.y < normMinY) normMinY = p.y
      if (p.z < normMinZ) normMinZ = p.z
      if (p.x > normMaxX) normMaxX = p.x
      if (p.y > normMaxY) normMaxY = p.y
      if (p.z > normMaxZ) normMaxZ = p.z
    }

    android.util.Log.d("GlbShaderInspector", "📊 [Mesh Bounds Diagnostic]: '$name'")
    android.util.Log.d("GlbShaderInspector", "  - Vertex Count: ${finalPositions.size}")
    android.util.Log.d("GlbShaderInspector", "  - Triangle Count: ${allIndices.size / 3}")
    android.util.Log.d("GlbShaderInspector", "  - Bounding Box Min: (%.2f, %.2f, %.2f)".format(normMinX, normMinY, normMinZ))
    android.util.Log.d("GlbShaderInspector", "  - Bounding Box Max: (%.2f, %.2f, %.2f)".format(normMaxX, normMaxY, normMaxZ))
    android.util.Log.d("GlbShaderInspector", "  - Dimensions Width=%.2f, Height=%.2f, Depth=%.2f".format(normMaxX - normMinX, normMaxY - normMinY, normMaxZ - normMinZ))

    val materials = inspectGlbMaterials(jsonStr)

    return GlbModelMesh(
      name = name,
      positions = finalPositions,
      normals = allNormals,
      colors = finalColors,
      indices = allIndices,
      materials = materials,
      minBounds = Vec3(normMinX, normMinY, normMinZ),
      maxBounds = Vec3(normMaxX, normMaxY, normMaxZ),
      rawJson = jsonStr
    )
  }

  private fun getRpgClassColor(p: Vec3, modelName: String): Color {
    val y = p.y
    val isRanger = modelName.contains("ranger", ignoreCase = true) || modelName.contains("model(3)", ignoreCase = true) || modelName.contains("model(4)", ignoreCase = true)
    val isMage = modelName.contains("mage", ignoreCase = true) || modelName.contains("wizard", ignoreCase = true) || modelName.contains("model(5)", ignoreCase = true) || modelName.contains("model(6)", ignoreCase = true)

    return when {
      isRanger -> {
        when {
          y >= 1.6f -> Color(0xFFFFD180) // Skin & Archer Cap
          y >= 1.4f -> Color(0xFF8D6E63) // Leather Collar
          y >= 0.85f -> Color(0xFF2E7D32) // Forest Green Leather Tunic
          y >= 0.70f -> Color(0xFFFFB300) // Golden Arrow Belt
          y >= 0.25f -> Color(0xFF388E3C) // Archer Chaps
          else -> Color(0xFF4E342E) // Dark Leather Boots
        }
      }
      isMage -> {
        when {
          y >= 1.6f -> Color(0xFFFFCC80) // Skin & Wizard Hat Trim
          y >= 1.4f -> Color(0xFFFFD54F) // Golden Arcane Collar
          y >= 0.85f -> Color(0xFF1565C0) // Royal Sapphire Blue Robes
          y >= 0.70f -> Color(0xFF00E5FF) // Glowing Rune Sash
          y >= 0.25f -> Color(0xFF0D47A1) // Deep Blue Robe Skirt
          else -> Color(0xFF37474F) // Arcane Boots
        }
      }
      else -> { // Warrior / Knight Default
        when {
          y >= 1.6f -> Color(0xFFECEFF1) // Polished Silver Knight Helm & Visor
          y >= 1.4f -> Color(0xFFB0BEC5) // Steel Gorget Collar
          y >= 0.85f -> Color(0xFF607D8B) // Steel Cuirass & Platebody
          y >= 0.70f -> Color(0xFFFFD54F) // Golden Knight Belt & Tassets
          y >= 0.25f -> Color(0xFF455A64) // Steel Platelegs & Greaves
          else -> Color(0xFF3E2723) // Leather Sabaton Boots
        }
      }
    }
  }

  fun inspectGlbMaterials(jsonStr: String): List<GlbMaterialInfo> {
    val materialsList = mutableListOf<GlbMaterialInfo>()
    try {
      val root = JSONObject(jsonStr)
      val materials = root.optJSONArray("materials") ?: return emptyList()

      for (i in 0 until materials.length()) {
        val mat = materials.getJSONObject(i)
        val name = mat.optString("name", "Material_$i")
        val alphaMode = mat.optString("alphaMode", "OPAQUE")
        
        val pbr = mat.optJSONObject("pbrMetallicRoughness")
        val albedoTexIndex = pbr?.optJSONObject("baseColorTexture")?.optInt("index", -1) ?: -1
        
        val normalTexIndex = mat.optJSONObject("normalTexture")?.optInt("index", -1) ?: -1
        val emissiveTexIndex = mat.optJSONObject("emissiveTexture")?.optInt("index", -1) ?: -1
        val occlusionTexIndex = mat.optJSONObject("occlusionTexture")?.optInt("index", -1) ?: -1
        
        materialsList.add(GlbMaterialInfo(name, alphaMode, albedoTexIndex, normalTexIndex, emissiveTexIndex, occlusionTexIndex))

        // Enhanced logging for diagnostics
        android.util.Log.d("GlbShaderInspector", "Material [$i] '$name': alphaMode=$alphaMode")
        android.util.Log.d("GlbShaderInspector", "  - Albedo Texture: ${if (albedoTexIndex >= 0) "Index $albedoTexIndex ✅" else "None ❌"}")
        android.util.Log.d("GlbShaderInspector", "  - Normal Texture: ${if (normalTexIndex >= 0) "Index $normalTexIndex ✅" else "None ❌"}")
        android.util.Log.d("GlbShaderInspector", "  - Emissive Texture: ${if (emissiveTexIndex >= 0) "Index $emissiveTexIndex ✅" else "None ❌"}")
        android.util.Log.d("GlbShaderInspector", "  - Occlusion Texture: ${if (occlusionTexIndex >= 0) "Index $occlusionTexIndex ✅" else "None ❌"}")
      }
    } catch (e: Exception) {
      android.util.Log.e("GlbShaderInspector", "❌ Error inspecting materials: ${e.message}", e)
    }
    return materialsList
  }

  private fun readVec3Accessor(accessor: JSONObject, bufferViews: org.json.JSONArray, binBuffer: ByteBuffer): List<Vec3> {
    val count = accessor.getInt("count")
    val bvIndex = accessor.getInt("bufferView")
    val bv = bufferViews.getJSONObject(bvIndex)
    val bvByteOffset = bv.optInt("byteOffset", 0)
    val accByteOffset = accessor.optInt("byteOffset", 0)
    val totalOffset = bvByteOffset + accByteOffset
    val componentType = accessor.optInt("componentType", 5126) // Default to FLOAT

    val result = ArrayList<Vec3>(count)
    if (totalOffset < 0 || totalOffset >= binBuffer.capacity()) return emptyList()
    binBuffer.position(totalOffset)

    for (i in 0 until count) {
      val x = when (componentType) {
        5126 -> binBuffer.float
        5123 -> binBuffer.short.toInt().toFloat()
        else -> binBuffer.float
      }
      val y = when (componentType) {
        5126 -> binBuffer.float
        5123 -> binBuffer.short.toInt().toFloat()
        else -> binBuffer.float
      }
      val z = when (componentType) {
        5126 -> binBuffer.float
        5123 -> binBuffer.short.toInt().toFloat()
        else -> binBuffer.float
      }
      result.add(Vec3(x, y, z))
    }
    return result
  }

  private fun readVec2Accessor(accessor: JSONObject, bufferViews: org.json.JSONArray, binBuffer: ByteBuffer): List<Vec2> {
    val count = accessor.getInt("count")
    val bvIndex = accessor.getInt("bufferView")
    val bv = bufferViews.getJSONObject(bvIndex)
    val bvByteOffset = bv.optInt("byteOffset", 0)
    val accByteOffset = accessor.optInt("byteOffset", 0)
    val totalOffset = bvByteOffset + accByteOffset
    val componentType = accessor.optInt("componentType", 5126) // Default to FLOAT

    val result = ArrayList<Vec2>(count)
    if (totalOffset < 0 || totalOffset >= binBuffer.capacity()) return emptyList()
    binBuffer.position(totalOffset)

    for (i in 0 until count) {
      val u = when (componentType) {
        5126 -> binBuffer.float
        5123 -> (binBuffer.short.toInt() and 0xFFFF).toFloat() / 65535f
        5121 -> (binBuffer.get().toInt() and 0xFF).toFloat() / 255f
        else -> binBuffer.float
      }
      val v = when (componentType) {
        5126 -> binBuffer.float
        5123 -> (binBuffer.short.toInt() and 0xFFFF).toFloat() / 65535f
        5121 -> (binBuffer.get().toInt() and 0xFF).toFloat() / 255f
        else -> binBuffer.float
      }
      result.add(Vec2(u, v))
    }
    return result
  }

  private fun readColorAccessor(accessor: JSONObject, bufferViews: org.json.JSONArray, binBuffer: ByteBuffer): List<Color> {
    val count = accessor.getInt("count")
    val bvIndex = accessor.getInt("bufferView")
    val bv = bufferViews.getJSONObject(bvIndex)
    val bvByteOffset = bv.optInt("byteOffset", 0)
    val accByteOffset = accessor.optInt("byteOffset", 0)
    val totalOffset = bvByteOffset + accByteOffset
    val componentType = accessor.optInt("componentType", 5126)

    val type = accessor.optString("type", "VEC4")
    val numComponents = if (type == "VEC3") 3 else 4

    val result = ArrayList<Color>(count)
    if (totalOffset < 0 || totalOffset >= binBuffer.capacity()) return emptyList()
    binBuffer.position(totalOffset)

    for (i in 0 until count) {
      val r = when (componentType) {
        5121 -> (binBuffer.get().toInt() and 0xFF) / 255f
        5123 -> (binBuffer.short.toInt() and 0xFFFF) / 65535f
        else -> binBuffer.float
      }
      val g = when (componentType) {
        5121 -> (binBuffer.get().toInt() and 0xFF) / 255f
        5123 -> (binBuffer.short.toInt() and 0xFFFF) / 65535f
        else -> binBuffer.float
      }
      val b = when (componentType) {
        5121 -> (binBuffer.get().toInt() and 0xFF) / 255f
        5123 -> (binBuffer.short.toInt() and 0xFFFF) / 65535f
        else -> binBuffer.float
      }
      val a = if (numComponents == 4) {
        when (componentType) {
          5121 -> (binBuffer.get().toInt() and 0xFF) / 255f
          5123 -> (binBuffer.short.toInt() and 0xFFFF) / 65535f
          else -> binBuffer.float
        }
      } else 1.0f
      result.add(Color(r.coerceIn(0f, 1f), g.coerceIn(0f, 1f), b.coerceIn(0f, 1f), a.coerceIn(0f, 1f)))
    }
    return result
  }

  data class TextureInfo(
    val name: String,
    val sizeBytes: Int,
    val mimeType: String = "image/png",
    val isHardwareCompressed: Boolean = false
  ) {
    fun getFilteredSizeBytes(format: CompressionFormat, isFilterActive: Boolean): Int {
      if (!isFilterActive || isHardwareCompressed) return sizeBytes
      return (sizeBytes * format.ratio).toInt().coerceAtLeast(1024)
    }
  }

  fun getTextureMemoryInfo(jsonStr: String): List<TextureInfo> {
    val texturesInfo = mutableListOf<TextureInfo>()
    try {
      val root = JSONObject(jsonStr)
      val images = root.optJSONArray("images") ?: return emptyList()
      val bufferViews = root.optJSONArray("bufferViews") ?: return emptyList()

      for (i in 0 until images.length()) {
        val image = images.getJSONObject(i)
        val name = image.optString("name", "Image_$i")
        val mimeType = image.optString("mimeType", "image/png")
        val bvIndex = image.optInt("bufferView", -1)
        
        var sizeBytes = 0
        if (bvIndex >= 0 && bvIndex < bufferViews.length()) {
          sizeBytes = bufferViews.getJSONObject(bvIndex).optInt("byteLength", 0)
        }

        val isHwCompressed = mimeType.contains("astc", ignoreCase = true) ||
                             mimeType.contains("ktx", ignoreCase = true) ||
                             mimeType.contains("etc", ignoreCase = true) ||
                             mimeType.contains("dds", ignoreCase = true)
        
        texturesInfo.add(TextureInfo(name, sizeBytes, mimeType, isHwCompressed))
      }
    } catch (e: Exception) {
      android.util.Log.e("GlbShaderInspector", "❌ Error auditing texture memory: ${e.message}", e)
    }
    return texturesInfo
  }

  fun runTextureAudit(mesh: GlbModelMesh) {
    android.util.Log.d("GlbShaderInspector", "========== RUNNING TEXTURE STACK AUDIT: ${mesh.name} ==========")
    if (mesh.materials.isEmpty()) {
      android.util.Log.w("GlbShaderInspector", "⚠ No materials found for audit.")
      return
    }
    
    mesh.materials.forEachIndexed { index, mat ->
      val missing = mutableListOf<String>()
      if (mat.albedoTexIndex < 0) missing.add("Diffuse/Albedo")
      if (mat.normalTexIndex < 0) missing.add("Normal")
      if (mat.emissiveTexIndex < 0) missing.add("Emissive")
      if (mat.occlusionTexIndex < 0) missing.add("Occlusion")
      
      if (missing.isNotEmpty()) {
        android.util.Log.w("GlbShaderInspector", "Material [${index}] '${mat.name}' is missing: ${missing.joinToString(", ")}")
      } else {
        android.util.Log.d("GlbShaderInspector", "Material [${index}] '${mat.name}' has full texture stack.")
      }
    }
    android.util.Log.d("GlbShaderInspector", "==========================================================")
  }

  private fun readIndicesAccessor(accessor: JSONObject, bufferViews: org.json.JSONArray, binBuffer: ByteBuffer): List<Int> {
    try {
      val count = accessor.getInt("count")
      val bvIndex = accessor.getInt("bufferView")
      val bv = bufferViews.getJSONObject(bvIndex)
      val bvByteOffset = bv.optInt("byteOffset", 0)
      val accByteOffset = accessor.optInt("byteOffset", 0)
      val totalOffset = bvByteOffset + accByteOffset
      val componentType = accessor.getInt("componentType")

      val elementSize = when (componentType) {
        5125 -> 4
        5121 -> 1
        else -> 2
      }

      val result = ArrayList<Int>(count)
      if (totalOffset < 0 || totalOffset >= binBuffer.capacity()) return emptyList()
      binBuffer.position(totalOffset)

      for (i in 0 until count) {
        if (binBuffer.remaining() < elementSize) break
        val idx = when (componentType) {
          5125 -> binBuffer.int
          5121 -> binBuffer.get().toInt() and 0xFF
          else -> binBuffer.short.toInt() and 0xFFFF
        }
        result.add(idx)
      }
      return result
    } catch (e: Exception) {
      e.printStackTrace()
      return emptyList()
    }
  }
}
