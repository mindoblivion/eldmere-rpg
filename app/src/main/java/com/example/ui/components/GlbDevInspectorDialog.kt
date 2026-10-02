package com.example.ui.components

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.example.ui.theme.*

// Lighting model choices for shader pipeline diagnostics
enum class LightingModel(val title: String, val subtitle: String) {
  FLAT("Flat", "Facet normals, sharp faceted low-poly shading"),
  GOURAUD("Gouraud", "Smooth per-vertex interpolated diffuse shading"),
  PBR("PBR", "Physically-based metallic specular microfacet reflection")
}

// Texture compression format simulation for bandwidth & stutter diagnostics
enum class CompressionFormat(val label: String, val shortName: String, val ratio: Float) {
  ASTC_4X4("ASTC 4x4 (8.0 bpp)", "ASTC 4x4", 0.25f),
  ETC2_RGB8("ETC2 RGB8 (4.0 bpp)", "ETC2 RGB", 0.125f),
  ETC2_RGBA8("ETC2 RGBA8 (8.0 bpp)", "ETC2 RGBA", 0.25f)
}

// Global override flags for shader force-visualization
object GlbDevShaderOverrides {
  var forceWireframe by mutableStateOf(false)
  var forceDoubleSided by mutableStateOf(true)
  var forceOpaque by mutableStateOf(false)
  var forceFullBright by mutableStateOf(false)
  var forceUnlitWhite by mutableStateOf(false)
  var showBoundingBoxOverlay by mutableStateOf(false)
  var modelScale by mutableStateOf(1.0f)
  var ambientLightIntensity by mutableStateOf(0.85f)
  var showCameraFrustum by mutableStateOf(false)
  var showVertexNormals by mutableStateOf(false)

  // Lighting Model selection (Flat, Gouraud, PBR)
  var lightingModel by mutableStateOf(LightingModel.GOURAUD)

  // Texture compression filtering (ASTC, ETC2)
  var enableCompressionFilter by mutableStateOf(false)
  var compressionFormat by mutableStateOf(CompressionFormat.ASTC_4X4)
}

@Composable
fun GlbDevInspectorDialog(
  onDismiss: () -> Unit
) {
  val context = LocalContext.current
  var selectedModel by remember { mutableStateOf("models/exportedmodel(1).glb") }
  val models = listOf("models/female_mage.glb", "models/exportedmodel(6).glb", "models/male_mage.glb", "models/exportedmodel(5).glb", "models/female_ranger.glb", "models/exportedmodel(4).glb", "models/male_ranger.glb", "models/exportedmodel(3).glb", "models/female_warrior.glb", "models/exportedmodel(2).glb", "models/exportedmodel(1).glb", "models/herorigd.glb", "models/warrior.glb", "models/ranger.glb", "models/mage.glb")
  var mesh by remember(selectedModel) { mutableStateOf<GlbModelMesh?>(null) }

  LaunchedEffect(selectedModel) {
    mesh = GlbMeshLoader.loadGlbFromAsset(context, selectedModel)
  }

  Dialog(onDismissRequest = onDismiss) {
    Box(
      modifier = Modifier
        .width(420.dp)
        .height(600.dp)
        .clip(RoundedCornerShape(12.dp))
        .background(Color(0xFF0F172A))
        .border(2.dp, GameBorderGold, RoundedCornerShape(12.dp))
        .padding(16.dp)
    ) {
      Column(
        modifier = Modifier
          .fillMaxSize()
          .verticalScroll(rememberScrollState())
      ) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "🛠️ GLB Shader & Material Dev Panel",
            color = GameGold,
            fontSize = 15.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          IconButton(onClick = onDismiss, modifier = Modifier.size(32.dp)) {
            Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White)
          }
        }

        Spacer(modifier = Modifier.height(12.dp))

        Text(
          text = "Inspect and force-visualize 3D character models and shader properties when rendering issues occur.",
          color = GameTextMuted,
          fontSize = 11.sp,
          fontFamily = GameFontFamily
        )

        Spacer(modifier = Modifier.height(16.dp))

        Text(
          text = "MODEL ASSET SELECTION",
          color = GameCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )

        Spacer(modifier = Modifier.height(8.dp))

        models.forEach { path ->
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .padding(vertical = 4.dp)
              .clip(RoundedCornerShape(6.dp))
              .background(if (selectedModel == path) Color(0xFF1E293B) else Color(0xFF131B26))
              .border(1.dp, if (selectedModel == path) GameBorderGold else GameBorderStone, RoundedCornerShape(6.dp))
              .clickable { selectedModel = path }
              .padding(10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Text(text = path, color = Color.White, fontSize = 12.sp, fontFamily = GameFontFamily)
            if (selectedModel == path) {
              Text(text = "ACTIVE", color = GameGreen, fontSize = 10.sp, fontWeight = FontWeight.Bold)
            }
          }
        }

        Spacer(modifier = Modifier.height(16.dp))

        Text(
          text = "FORCE-VISUALIZATION SHADER OVERRIDES",
          color = GameCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )

        Spacer(modifier = Modifier.height(8.dp))

        DevSettingToggleRow(
          label = "📦 Show 3D Bounding Box Overlay",
          subtitle = "Renders bounding box around character in scene.",
          isChecked = GlbDevShaderOverrides.showBoundingBoxOverlay,
          onToggle = { GlbDevShaderOverrides.showBoundingBoxOverlay = !GlbDevShaderOverrides.showBoundingBoxOverlay }
        )

        Spacer(modifier = Modifier.height(8.dp))

        DevSettingToggleRow(
          label = "📐 Force Wireframe Mode",
          subtitle = "Renders triangle wireframe vectors to verify geometry.",
          isChecked = GlbDevShaderOverrides.forceWireframe,
          onToggle = { GlbDevShaderOverrides.forceWireframe = !GlbDevShaderOverrides.forceWireframe }
        )

        Spacer(modifier = Modifier.height(8.dp))

        DevSettingToggleRow(
          label = "🔄 Force Double-Sided (Backface Culling Off)",
          subtitle = "Prevents backface culling from hiding inverted triangles.",
          isChecked = GlbDevShaderOverrides.forceDoubleSided,
          onToggle = { GlbDevShaderOverrides.forceDoubleSided = !GlbDevShaderOverrides.forceDoubleSided }
        )

        Spacer(modifier = Modifier.height(8.dp))

        DevSettingToggleRow(
          label = "🛡️ Force Opaque (Disable Transparency Blending)",
          subtitle = "Forces opaque rendering to fix invisible transparent materials.",
          isChecked = GlbDevShaderOverrides.forceOpaque,
          onToggle = { GlbDevShaderOverrides.forceOpaque = !GlbDevShaderOverrides.forceOpaque }
        )

        Spacer(modifier = Modifier.height(8.dp))

        DevSettingToggleRow(
          label = "💡 Force Full-Bright Ambient Lighting",
          subtitle = "Disables directional shading for maximum visibility.",
          isChecked = GlbDevShaderOverrides.forceFullBright,
          onToggle = { GlbDevShaderOverrides.forceFullBright = !GlbDevShaderOverrides.forceFullBright }
        )

        Spacer(modifier = Modifier.height(8.dp))

        DevSettingToggleRow(
          label = "📷 Visualize Camera Frustum",
          subtitle = "Draws the visible camera bounds in the 3D scene.",
          isChecked = GlbDevShaderOverrides.showCameraFrustum,
          onToggle = { GlbDevShaderOverrides.showCameraFrustum = !GlbDevShaderOverrides.showCameraFrustum }
        )

        Spacer(modifier = Modifier.height(8.dp))

        DevSettingToggleRow(
          label = "📏 Visualize Vertex Normals",
          subtitle = "Draws surface normals to identify corrupted data.",
          isChecked = GlbDevShaderOverrides.showVertexNormals,
          onToggle = { GlbDevShaderOverrides.showVertexNormals = !GlbDevShaderOverrides.showVertexNormals }
        )

        Spacer(modifier = Modifier.height(8.dp))

        DevSettingToggleRow(
          label = "⚪ Force Unlit White Material",
          subtitle = "Bypasses standard shaders with flat white.",
          isChecked = GlbDevShaderOverrides.forceUnlitWhite,
          onToggle = { GlbDevShaderOverrides.forceUnlitWhite = !GlbDevShaderOverrides.forceUnlitWhite }
        )

        Spacer(modifier = Modifier.height(16.dp))

        Text(
          text = "MODEL SCALE OVERRIDE: ${"%.2f".format(GlbDevShaderOverrides.modelScale)}x",
          color = GameCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
        Slider(
          value = GlbDevShaderOverrides.modelScale,
          onValueChange = { GlbDevShaderOverrides.modelScale = it },
          valueRange = 0.1f..5.0f,
          colors = SliderDefaults.colors(thumbColor = GameGold, activeTrackColor = GameGold)
        )

        Spacer(modifier = Modifier.height(16.dp))

        Text(
          text = "AMBIENT LIGHT INTENSITY: ${"%.2f".format(GlbDevShaderOverrides.ambientLightIntensity)}",
          color = GameCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
        Slider(
          value = GlbDevShaderOverrides.ambientLightIntensity,
          onValueChange = { GlbDevShaderOverrides.ambientLightIntensity = it },
          valueRange = 0.0f..1.0f,
          colors = SliderDefaults.colors(thumbColor = GameGold, activeTrackColor = GameGold)
        )

        Spacer(modifier = Modifier.height(16.dp))

        // --- LIGHTING MODEL SWITCHER (Flat / Gouraud / PBR) ---
        Text(
          text = "LIGHTING MODEL SHADER",
          color = GameCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
        Text(
          text = "Active: ${GlbDevShaderOverrides.lightingModel.title} — ${GlbDevShaderOverrides.lightingModel.subtitle}",
          color = GameTextMuted,
          fontSize = 10.sp,
          fontFamily = GameFontFamily
        )
        Spacer(modifier = Modifier.height(6.dp))
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          LightingModel.values().forEach { model ->
            val isSelected = GlbDevShaderOverrides.lightingModel == model
            Box(
              modifier = Modifier
                .weight(1f)
                .clip(RoundedCornerShape(6.dp))
                .background(if (isSelected) Color(0xFF1E3A8A) else Color(0xFF131B26))
                .border(1.dp, if (isSelected) GameGold else GameBorderStone, RoundedCornerShape(6.dp))
                .clickable { GlbDevShaderOverrides.lightingModel = model }
                .padding(vertical = 8.dp, horizontal = 4.dp),
              contentAlignment = Alignment.Center
            ) {
              Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                  text = when (model) {
                    LightingModel.FLAT -> "🔲 Flat"
                    LightingModel.GOURAUD -> "🎨 Gouraud"
                    LightingModel.PBR -> "✨ PBR"
                  },
                  color = if (isSelected) GameGold else Color.White,
                  fontSize = 11.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
                Text(
                  text = if (isSelected) "ACTIVE" else "SELECT",
                  color = if (isSelected) GameGreen else GameTextMuted,
                  fontSize = 9.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
              }
            }
          }
        }

        Spacer(modifier = Modifier.height(16.dp))

        // --- REAL-TIME ASTC / ETC2 COMPRESSION FILTER ---
        Text(
          text = "TEXTURE COMPRESSION FILTER",
          color = GameCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
        Spacer(modifier = Modifier.height(6.dp))
        DevSettingToggleRow(
          label = "🗜️ Real-Time ASTC / ETC2 Filter",
          subtitle = "Simulates GPU block compression to isolate texture bandwidth stutters.",
          isChecked = GlbDevShaderOverrides.enableCompressionFilter,
          onToggle = { GlbDevShaderOverrides.enableCompressionFilter = !GlbDevShaderOverrides.enableCompressionFilter }
        )

        if (GlbDevShaderOverrides.enableCompressionFilter) {
          Spacer(modifier = Modifier.height(8.dp))
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            CompressionFormat.values().forEach { format ->
              val isSelected = GlbDevShaderOverrides.compressionFormat == format
              Box(
                modifier = Modifier
                  .weight(1f)
                  .clip(RoundedCornerShape(4.dp))
                  .background(if (isSelected) Color(0xFF0F3A2E) else Color(0xFF131B26))
                  .border(1.dp, if (isSelected) GameGreen else GameBorderStone, RoundedCornerShape(4.dp))
                .clickable { GlbDevShaderOverrides.compressionFormat = format }
                .padding(vertical = 6.dp, horizontal = 2.dp),
              contentAlignment = Alignment.Center
              ) {
                Text(
                  text = format.shortName,
                  color = if (isSelected) GameGreen else Color.White,
                  fontSize = 10.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
              }
            }
          }
        }

        Spacer(modifier = Modifier.height(16.dp))

        Text(
          text = "MATERIAL PROPERTIES INSPECTOR",
          color = GameCyan,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
        
        Spacer(modifier = Modifier.height(8.dp))
        
        if (mesh != null) {
          // Bounding Box Display
          Text(
            text = "BOUNDING BOX DIMENSIONS",
            color = GameCyan,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          Spacer(modifier = Modifier.height(4.dp))
          Text(
            text = "Min: (%.2f, %.2f, %.2f)".format(mesh!!.minBounds.x, mesh!!.minBounds.y, mesh!!.minBounds.z),
            color = Color.White, fontSize = 11.sp, fontFamily = GameFontFamily
          )
          Text(
            text = "Max: (%.2f, %.2f, %.2f)".format(mesh!!.maxBounds.x, mesh!!.maxBounds.y, mesh!!.maxBounds.z),
            color = Color.White, fontSize = 11.sp, fontFamily = GameFontFamily
          )
          Text(
            text = "Size: (%.2f, %.2f, %.2f)".format(
              mesh!!.maxBounds.x - mesh!!.minBounds.x,
              mesh!!.maxBounds.y - mesh!!.minBounds.y,
              mesh!!.maxBounds.z - mesh!!.minBounds.z
            ),
            color = GameGold, fontSize = 11.sp, fontFamily = GameFontFamily
          )

          Spacer(modifier = Modifier.height(16.dp))

          Text(
            text = "TEXTURE MEMORY MONITOR",
            color = GameCyan,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          Spacer(modifier = Modifier.height(4.dp))
          
          if (mesh!!.rawJson != null) {
            val textureInfo = GlbMeshLoader.getTextureMemoryInfo(mesh!!.rawJson!!)
            val rawBytes = textureInfo.sumOf { it.sizeBytes }
            val filteredBytes = textureInfo.sumOf { 
              it.getFilteredSizeBytes(GlbDevShaderOverrides.compressionFormat, GlbDevShaderOverrides.enableCompressionFilter) 
            }
            val rawMb = rawBytes / (1024f * 1024f)
            val filteredMb = filteredBytes / (1024f * 1024f)

            if (GlbDevShaderOverrides.enableCompressionFilter) {
              val savingsPercent = if (rawBytes > 0) ((rawBytes - filteredBytes).toFloat() / rawBytes * 100f).toInt() else 0
              Text(
                text = "Uncompressed: %.2f MB ➔ %s: %.2f MB (-%d%%)".format(
                  rawMb,
                  GlbDevShaderOverrides.compressionFormat.shortName,
                  filteredMb,
                  savingsPercent
                ),
                color = GameGreen,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
              Text(
                text = "✅ Filter Active: Simulating GPU hardware block compression bandwidth.",
                color = GameTextMuted,
                fontSize = 10.sp,
                fontFamily = GameFontFamily
              )
            } else {
              Text(
                text = "Total Texture Size: %.2f MB".format(rawMb),
                color = GameGold,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
              if (rawMb > 4.0f) {
                Text(
                  text = "⚠️ STUTTER RISK: High uncompressed VRAM bandwidth. Enable ASTC/ETC2 filter above to test compression impact!",
                  color = GameRed,
                  fontSize = 10.sp,
                  fontWeight = FontWeight.Bold,
                  fontFamily = GameFontFamily
                )
              }
            }

            Spacer(modifier = Modifier.height(4.dp))
            textureInfo.forEach { tex ->
              val texFilteredBytes = tex.getFilteredSizeBytes(GlbDevShaderOverrides.compressionFormat, GlbDevShaderOverrides.enableCompressionFilter)
              val isHighRes = tex.sizeBytes > 1024 * 1024
              val textDisplay = if (GlbDevShaderOverrides.enableCompressionFilter && !tex.isHardwareCompressed) {
                "${tex.name} (${tex.mimeType}): %.1f KB ➔ %.1f KB".format(tex.sizeBytes / 1024f, texFilteredBytes / 1024f)
              } else {
                "${tex.name} (${tex.mimeType}): %.1f KB %s".format(tex.sizeBytes / 1024f, if (isHighRes) "⚠️ HIGH-RES" else "")
              }

              Text(
                text = textDisplay,
                color = if (isHighRes && !GlbDevShaderOverrides.enableCompressionFilter) GameRed else Color.White,
                fontSize = 11.sp,
                fontFamily = GameFontFamily
              )
            }
          } else {
            Text("No texture data available.", color = GameTextMuted, fontSize = 11.sp, fontFamily = GameFontFamily)
          }

          Spacer(modifier = Modifier.height(16.dp))
        
          Text(
            text = "ASSIGNED MATERIALS",
            color = GameCyan,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily
          )
          Spacer(modifier = Modifier.height(4.dp))
          mesh!!.materials.forEachIndexed { index, mat ->
            Text(
              text = "[$index] ${mat.name}",
              color = Color.White,
              fontSize = 11.sp,
              fontFamily = GameFontFamily
            )
          }

          Spacer(modifier = Modifier.height(16.dp))
        
          if (mesh!!.materials.isEmpty()) {
            Text("No materials found.", color = GameTextMuted, fontSize = 12.sp, fontFamily = GameFontFamily)
          } else {
            mesh!!.materials.forEachIndexed { index, mat ->
              Column(
                modifier = Modifier
                  .fillMaxWidth()
                  .padding(vertical = 4.dp)
                  .background(Color(0xFF131B26), RoundedCornerShape(4.dp))
                  .padding(8.dp)
              ) {
                Text("Material $index: ${mat.name}", color = GameGold, fontSize = 12.sp, fontWeight = FontWeight.Bold, fontFamily = GameFontFamily)
                Text("Alpha Mode: ${mat.alphaMode}", color = Color.White, fontSize = 11.sp, fontFamily = GameFontFamily)
                Text("Albedo Texture: ${if (mat.albedoTexIndex >= 0) "Index ${mat.albedoTexIndex} ✅" else "None ❌"}", color = if (mat.albedoTexIndex >= 0) GameGreen else GameRed, fontSize = 11.sp, fontFamily = GameFontFamily)
                Text("Normal Texture: ${if (mat.normalTexIndex >= 0) "Index ${mat.normalTexIndex} ✅" else "None ❌"}", color = if (mat.normalTexIndex >= 0) GameGreen else GameRed, fontSize = 11.sp, fontFamily = GameFontFamily)
              }
            }
          }
        } else {
          Text("Loading materials...", color = GameTextMuted, fontSize = 12.sp, fontFamily = GameFontFamily)
        }

        Spacer(modifier = Modifier.height(16.dp))

        Button(
          onClick = {
            if (mesh != null) GlbMeshLoader.runTextureAudit(mesh!!)
            GlbMeshLoader.validateGlbAsset(context, selectedModel)
          },
          modifier = Modifier.fillMaxWidth(),
          colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E3A8A))
        ) {
          Text(text = "📋 Run Console Validation & Texture Audit", color = Color.White, fontSize = 12.sp, fontFamily = GameFontFamily)
        }
      }
    }
  }
}

@Composable
private fun DevSettingToggleRow(
  label: String,
  subtitle: String,
  isChecked: Boolean,
  onToggle: () -> Unit
) {
  Box(
    modifier = Modifier
      .fillMaxWidth()
      .background(Color(0xFF0F1722), RoundedCornerShape(4.dp))
      .border(1.dp, GameBorderStone, RoundedCornerShape(4.dp))
      .clickable(onClick = onToggle)
      .padding(10.dp)
  ) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.SpaceBetween
    ) {
      Column(modifier = Modifier.weight(1f)) {
        Text(
          text = label,
          color = GameTextParchment,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
        Text(
          text = subtitle,
          color = GameTextMuted,
          fontSize = 10.sp,
          fontFamily = GameFontFamily
        )
      }

      Box(
        modifier = Modifier
          .clip(RoundedCornerShape(3.dp))
          .background(if (isChecked) Color(0xFF2E7D32) else Color(0xFF1C2B3E))
          .border(1.dp, if (isChecked) GameGreen else GameBorderStone, RoundedCornerShape(3.dp))
          .padding(horizontal = 8.dp, vertical = 4.dp)
      ) {
        Text(
          text = if (isChecked) "ENABLED ✅" else "DISABLED ❌",
          color = if (isChecked) GameYellow else GameTextMuted,
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily
        )
      }
    }
  }
}
