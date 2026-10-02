package com.example.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.model.GameConstants.GAME_NAME
import com.example.ui.theme.DefaultGameTextStyle
import com.example.ui.theme.GameFontFamily
import com.example.ui.theme.GameTextMuted
import com.example.ui.theme.GameTextParchment
import kotlinx.coroutines.delay
import kotlin.math.sin
import kotlin.random.Random

/**
 * Title Menu Color Schemes
 */
enum class TitleMenuTheme(
  val label: String,
  val icon: String,
  val primaryColor: Color,
  val secondaryColor: Color,
  val accentBorder: Color,
  val bgCardGradients: List<Color>,
  val particleColors: List<Color>,
  val buttonGradients: List<Color>
) {
  OBSIDIAN_CYAN(
    label = "Obsidian Cyan",
    icon = "⚡",
    primaryColor = Color(0xFF00E5FF), // Electric Cyan
    secondaryColor = Color(0xFF80D8FF), // Ice Blue
    accentBorder = Color(0xFF00B0FF),
    bgCardGradients = listOf(Color(0xFF131D2A), Color(0xFF0C141F), Color(0xFF060A10)),
    particleColors = listOf(Color(0xFF00E5FF), Color(0xFF80D8FF), Color(0xFF00B0FF)),
    buttonGradients = listOf(Color(0xFF0D47A1), Color(0xFF1565C0), Color(0xFF0A2E5C))
  ),
  RUNE_ASTRAL(
    label = "Rune Astral",
    icon = "🔷",
    primaryColor = Color(0xFF00E5FF), // Cyan Rune
    secondaryColor = Color(0xFF2979FF), // Ice Blue
    accentBorder = Color(0xFF00B0FF),
    bgCardGradients = listOf(Color(0xFF0E253A), Color(0xFF0A1927), Color(0xFF050D15)),
    particleColors = listOf(Color(0xFF00E5FF), Color(0xFF80D8FF), Color(0xFF2979FF)),
    buttonGradients = listOf(Color(0xFF0D47A1), Color(0xFF1565C0), Color(0xFF0A2E5C))
  ),
  EMERALD_WILD(
    label = "Emerald Moss",
    icon = "🌲",
    primaryColor = Color(0xFF00E676), // Emerald
    secondaryColor = Color(0xFF76FF03), // Lime Toxic
    accentBorder = Color(0xFF2E7D32),
    bgCardGradients = listOf(Color(0xFF122E1A), Color(0xFF0B1F11), Color(0xFF051008)),
    particleColors = listOf(Color(0xFF00E676), Color(0xFFB2FF59), Color(0xFF1B5E20)),
    buttonGradients = listOf(Color(0xFF1B5E20), Color(0xFF2E7D32), Color(0xFF0E3813))
  ),
  DRAGON_FIRE(
    label = "Dragon Ruby",
    icon = "🐉",
    primaryColor = Color(0xFFFF1744), // Crimson
    secondaryColor = Color(0xFFFF5252), // Flame Red
    accentBorder = Color(0xFFD50000),
    bgCardGradients = listOf(Color(0xFF3A1212), Color(0xFF240A0A), Color(0xFF120404)),
    particleColors = listOf(Color(0xFFFF1744), Color(0xFFFF9100), Color(0xFFFFD600)),
    buttonGradients = listOf(Color(0xFF880E4F), Color(0xFFB71C1C), Color(0xFF4A0000))
  ),
  ZULRAH_PURPLE(
    label = "Mystic Void",
    icon = "🔮",
    primaryColor = Color(0xFFE040FB), // Mystic Magenta
    secondaryColor = Color(0xFFB388FF), // Violet
    accentBorder = Color(0xFFAA00FF),
    bgCardGradients = listOf(Color(0xFF2D123A), Color(0xFF1E0A27), Color(0xFF0F0414)),
    particleColors = listOf(Color(0xFFE040FB), Color(0xFFB388FF), Color(0xFF7C4DFF)),
    buttonGradients = listOf(Color(0xFF4A148C), Color(0xFF6A1B9A), Color(0xFF2A084E))
  )
}

private data class TitleParticle(
  var x: Float,
  var y: Float,
  val speedY: Float,
  val speedX: Float,
  val radius: Float,
  val baseAlpha: Float,
  val phaseOffset: Float,
  val colorIndex: Int
)

/**
 * Authentic High Fantasy Title Menu & Loading Screen.
 * Features customizable color schemes (Obsidian Gold, Rune Astral, Emerald Moss, Dragon Ruby, Mystic Void),
 * full-art fantasy backdrop, animated flame torches, rising particle embers,
 * an authentic client progress bar, and the prominent Settings Cog button.
 */
@Composable
fun StartupScreen(
  onEnterWorld: () -> Unit,
  onOpenSettings: () -> Unit,
  modifier: Modifier = Modifier
) {
  var activeTheme by remember { mutableStateOf(TitleMenuTheme.OBSIDIAN_CYAN) }
  var loadingProgress by remember { mutableFloatStateOf(0f) }
  var loadingStatusText by remember { mutableStateOf("Connecting to update server...") }
  var isReadyToPlay by remember { mutableStateOf(false) }

  // Animated Theme Color Transitions
  val primaryAnimColor by animateColorAsState(activeTheme.primaryColor, label = "primary_color")
  val secondaryAnimColor by animateColorAsState(activeTheme.secondaryColor, label = "secondary_color")
  val accentBorderAnimColor by animateColorAsState(activeTheme.accentBorder, label = "border_color")

  // Animated progress simulation
  LaunchedEffect(Unit) {
    delay(200)
    loadingProgress = 0.25f
    loadingStatusText = "Loading 3D graphics & shaders... (25%)"
    delay(350)
    loadingProgress = 0.55f
    loadingStatusText = "Verifying account & social links... (55%)"
    delay(350)
    loadingProgress = 0.85f
    loadingStatusText = "Loading world map & game engine... (85%)"
    delay(350)
    loadingProgress = 1.0f
    loadingStatusText = "Client ready! Tap anywhere to enter world."
    isReadyToPlay = true
  }

  // Infinite animations for button glow & flickering torches
  val infiniteTransition = rememberInfiniteTransition(label = "title_menu_anim")
  val buttonGlowAlpha by infiniteTransition.animateFloat(
    initialValue = 0.4f,
    targetValue = 0.95f,
    animationSpec = infiniteRepeatable(
      animation = tween(900, easing = FastOutSlowInEasing),
      repeatMode = RepeatMode.Reverse
    ),
    label = "button_glow"
  )
  val particleTime by infiniteTransition.animateFloat(
    initialValue = 0f,
    targetValue = 1000f,
    animationSpec = infiniteRepeatable(
      animation = tween(30000, easing = LinearEasing),
      repeatMode = RepeatMode.Restart
    ),
    label = "particle_time"
  )

  // Floating Rising Ember Particles
  val particles = remember {
    List(36) {
      TitleParticle(
        x = Random.nextFloat(),
        y = Random.nextFloat(),
        speedY = 0.0015f + Random.nextFloat() * 0.0025f,
        speedX = -0.0008f + Random.nextFloat() * 0.0016f,
        radius = 2.5f + Random.nextFloat() * 4.5f,
        baseAlpha = 0.35f + Random.nextFloat() * 0.55f,
        phaseOffset = Random.nextFloat() * 6.28f,
        colorIndex = Random.nextInt(3)
      )
    }
  }

  Box(
    modifier = modifier
      .fillMaxSize()
      .background(Color(0xFF0B1017))
      .clickable {
        if (isReadyToPlay) onEnterWorld()
      }
      .testTag("game_startup_screen")
  ) {
    // 1. FULL ARTWORK BACKDROP WITH DARK RADIAL VIGNETTE
    Box(modifier = Modifier.fillMaxSize()) {
      Image(
        painter = painterResource(id = R.drawable.img_title_bg),
        contentDescription = "Title Screen Artwork Background",
        modifier = Modifier.fillMaxSize(),
        contentScale = ContentScale.Crop
      )

      // Dark radial & linear gradient overlay for contrast and atmospheric mystery
      Canvas(modifier = Modifier.fillMaxSize()) {
        // Dark top & bottom bars
        drawRect(
          brush = Brush.verticalGradient(
            listOf(
              Color(0xF10B1017),
              Color(0x990B1017),
              Color(0x660B1017),
              Color(0xD90B1017),
              Color(0xFA0B1017)
            )
          ),
          size = size
        )
        // Tint matching active theme
        drawRect(
          brush = Brush.radialGradient(
            colors = listOf(
              activeTheme.primaryColor.copy(alpha = 0.12f),
              Color.Transparent,
              activeTheme.accentBorder.copy(alpha = 0.25f)
            ),
            center = Offset(size.width / 2f, size.height / 2f),
            radius = size.width * 0.75f
          ),
          size = size
        )
      }
    }

    // 2. RISING ATMOSPHERIC EMBER PARTICLES CANVAS
    Canvas(modifier = Modifier.fillMaxSize()) {
      val w = size.width
      val h = size.height

      particles.forEach { p ->
        // Update position
        p.y -= p.speedY
        p.x += p.speedX + (sin(particleTime * 2f + p.phaseOffset) * 0.0005f)

        if (p.y < -0.05f) p.y = 1.05f
        if (p.x < -0.05f) p.x = 1.05f
        if (p.x > 1.05f) p.x = -0.05f

        val px = p.x * w
        val py = p.y * h
        val alphaFlicker = (p.baseAlpha + sin(particleTime * 5f + p.phaseOffset) * 0.2f).coerceIn(0.1f, 1.0f)
        val particleColor = activeTheme.particleColors[p.colorIndex % activeTheme.particleColors.size]

        // Outer glow
        drawCircle(
          color = particleColor.copy(alpha = alphaFlicker * 0.35f),
          radius = p.radius * 2.2f,
          center = Offset(px, py)
        )
        // Core particle
        drawCircle(
          color = particleColor.copy(alpha = alphaFlicker),
          radius = p.radius,
          center = Offset(px, py)
        )
      }
    }

    // 3. MAIN UI CONTENT CONTAINER
    Column(
      modifier = Modifier
        .fillMaxSize()
        .padding(14.dp),
      verticalArrangement = Arrangement.SpaceBetween,
      horizontalAlignment = Alignment.CenterHorizontally
    ) {
      // --- TOP HEADER BAR: Game Title, Version & Clickable Settings Cog ---
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(8.dp))
          .background(Color(0xBB131B26))
          .border(1.2.dp, accentBorderAnimColor.copy(alpha = 0.6f), RoundedCornerShape(8.dp))
          .padding(horizontal = 14.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Column {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
              text = GAME_NAME.uppercase(),
              color = primaryAnimColor,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
            Spacer(modifier = Modifier.width(6.dp))
            Box(
              modifier = Modifier
                .clip(RoundedCornerShape(4.dp))
                .background(primaryAnimColor.copy(alpha = 0.2f))
                .border(1.dp, primaryAnimColor, RoundedCornerShape(4.dp))
                .padding(horizontal = 4.dp, vertical = 1.dp)
            ) {
              Text(
                text = "ONLINE",
                color = primaryAnimColor,
                fontSize = 7.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily
              )
            }
          }
          Text(
            text = "Cross-Play Mobile v223.1",
            color = GameTextMuted,
            fontSize = 9.sp,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle
          )
        }

        // DISPLAY SETTINGS COG BUTTON
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          Column(horizontalAlignment = Alignment.End) {
            Text(
              text = "Video Quality & Audio",
              color = primaryAnimColor,
              fontSize = 9.sp,
              fontWeight = FontWeight.Bold,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
            Text(
              text = "Social Account Links",
              color = GameTextParchment,
              fontSize = 8.sp,
              fontFamily = GameFontFamily,
              style = DefaultGameTextStyle
            )
          }

          Box(
            modifier = Modifier
              .size(42.dp)
              .shadow(6.dp, CircleShape)
              .clip(CircleShape)
              .background(
                Brush.verticalGradient(
                  listOf(
                    activeTheme.buttonGradients[0],
                    activeTheme.buttonGradients[1],
                    activeTheme.buttonGradients[2]
                  )
                )
              )
              .border(1.8.dp, accentBorderAnimColor, CircleShape)
              .clickable { onOpenSettings() }
              .testTag("display_settings_cog_button")
              .testTag("startup_settings_cog"),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = "⚙️",
              fontSize = 20.sp
            )
          }
        }
      }

      // --- CENTER SECTION: Title Banner, Theme Selector, Progress Bar & Enter Button ---
      Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
        modifier = Modifier.padding(vertical = 4.dp)
      ) {
        // COLOR SCHEME SELECTOR ROW
        Column(
          horizontalAlignment = Alignment.CenterHorizontally,
          modifier = Modifier.padding(bottom = 12.dp)
        ) {
          Text(
            text = "🎨 TITLE MENU ART & COLOR SCHEME",
            color = GameTextMuted,
            fontSize = 8.5.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            letterSpacing = 1.sp,
            style = DefaultGameTextStyle,
            modifier = Modifier.padding(bottom = 4.dp)
          )

          Row(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically
          ) {
            TitleMenuTheme.values().forEach { theme ->
              val isSelected = theme == activeTheme
              Box(
                modifier = Modifier
                  .clip(RoundedCornerShape(12.dp))
                  .background(
                    if (isSelected) {
                      theme.primaryColor.copy(alpha = 0.25f)
                    } else {
                      Color(0x881B2738)
                    }
                  )
                  .border(
                    width = if (isSelected) 1.8.dp else 1.dp,
                    color = if (isSelected) theme.primaryColor else Color(0x662B3D54),
                    shape = RoundedCornerShape(12.dp)
                  )
                  .clickable { activeTheme = theme }
                  .padding(horizontal = 8.dp, vertical = 4.dp)
              ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                  Text(
                    text = theme.icon,
                    fontSize = 11.sp
                  )
                  Spacer(modifier = Modifier.width(3.dp))
                  Text(
                    text = theme.label,
                    color = if (isSelected) theme.primaryColor else GameTextMuted,
                    fontSize = 8.5.sp,
                    fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                    fontFamily = GameFontFamily,
                    style = DefaultGameTextStyle
                  )
                }
              }
            }
          }
        }

        // ICONIC LOGO PLAQUE WITH TORCHES
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.Center
        ) {
          // Left Torch
          TorchFlameWidget(accentColor = primaryAnimColor, secondaryColor = secondaryAnimColor)

          Spacer(modifier = Modifier.width(10.dp))

          // Center Metallic Title Plaque
          Box(
            modifier = Modifier
              .shadow(20.dp, RoundedCornerShape(12.dp))
              .clip(RoundedCornerShape(12.dp))
              .background(
                Brush.verticalGradient(
                  listOf(
                    Color(0xFF1E2A3A),
                    Color(0xFF0F1824),
                    Color(0xFF070B12)
                  )
                )
              )
              .border(
                width = 2.5.dp,
                brush = Brush.verticalGradient(
                  listOf(
                    primaryAnimColor,
                    secondaryAnimColor.copy(alpha = 0.5f),
                    accentBorderAnimColor
                  )
                ),
                shape = RoundedCornerShape(12.dp)
              )
              .padding(horizontal = 32.dp, vertical = 18.dp),
            contentAlignment = Alignment.Center
          ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
              Text(
                text = "⚔️ ELDORATH CHRONICLES ⚔️",
                color = primaryAnimColor,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                letterSpacing = 3.sp,
                style = DefaultGameTextStyle
              )
              Text(
                text = GAME_NAME.uppercase(),
                color = Color(0xFFFFD54F), // Premium Golden Yellow
                fontSize = 32.sp,
                fontWeight = FontWeight.ExtraBold,
                fontFamily = GameFontFamily,
                letterSpacing = 4.sp,
                style = DefaultGameTextStyle.copy(
                  shadow = androidx.compose.ui.graphics.Shadow(
                    color = primaryAnimColor.copy(alpha = 0.85f),
                    offset = Offset(0f, 4f),
                    blurRadius = 12f
                  )
                )
              )
              Text(
                text = "NEXT-GEN CROSS-PLAY • PC & MOBILE HARMONY",
                color = GameTextParchment,
                fontSize = 9.5.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = GameFontFamily,
                letterSpacing = 1.5.sp,
                style = DefaultGameTextStyle
              )
            }
          }

          Spacer(modifier = Modifier.width(10.dp))

          // Right Torch
          TorchFlameWidget(accentColor = primaryAnimColor, secondaryColor = secondaryAnimColor)
        }

        Spacer(modifier = Modifier.height(20.dp))

        // AUTHENTIC CLIENT LOADING PROGRESS BAR
        Column(
          modifier = Modifier.fillMaxWidth(0.85f),
          horizontalAlignment = Alignment.CenterHorizontally
        ) {
          Text(
            text = loadingStatusText,
            color = if (isReadyToPlay) primaryAnimColor else GameTextParchment,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = GameFontFamily,
            style = DefaultGameTextStyle,
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(bottom = 6.dp)
          )

          // Outer Beveled Container
          Box(
            modifier = Modifier
              .fillMaxWidth()
              .height(22.dp)
              .clip(RoundedCornerShape(4.dp))
              .background(Color(0xFF0F1622))
              .border(1.5.dp, accentBorderAnimColor, RoundedCornerShape(4.dp))
              .padding(2.dp)
          ) {
            // Filled Bar
            Box(
              modifier = Modifier
                .fillMaxWidth(loadingProgress)
                .fillMaxSize()
                .clip(RoundedCornerShape(2.dp))
                .background(
                  Brush.horizontalGradient(
                    listOf(
                      activeTheme.buttonGradients[0],
                      activeTheme.primaryColor,
                      activeTheme.secondaryColor
                    )
                  )
                )
            )
          }
        }

        Spacer(modifier = Modifier.height(20.dp))

        // ENTER WORLD / PLAY NOW BUTTON
        Box(
          modifier = Modifier
            .fillMaxWidth(0.72f)
            .height(54.dp)
            .shadow(if (isReadyToPlay) 12.dp else 2.dp, RoundedCornerShape(10.dp))
            .clip(RoundedCornerShape(10.dp))
            .background(
              if (isReadyToPlay) {
                Brush.verticalGradient(
                  listOf(
                    Color(0xFFFFD54F), // Bright Gold
                    Color(0xFFFFB300), // Rich Gold
                    Color(0xFF8D6E63)  // Deep Bronze
                  )
                )
              } else {
                Brush.verticalGradient(listOf(Color(0xFF1B2738), Color(0xFF131B26)))
              }
            )
            .border(
              width = if (isReadyToPlay) 2.5.dp else 1.2.dp,
              brush = Brush.horizontalGradient(
                listOf(
                  primaryAnimColor,
                  Color(0xFFFFF59D), // Shimmering light highlight
                  secondaryAnimColor
                )
              ),
              shape = RoundedCornerShape(10.dp)
            )
            .clickable(enabled = isReadyToPlay) {
              onEnterWorld()
            }
            .padding(horizontal = 20.dp, vertical = 8.dp),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = if (isReadyToPlay) "⚔️ ENTER REALM ⚔️" else "VERIFYING CLIENT SHADERS...",
            color = if (isReadyToPlay) Color(0xFF140E0A) else GameTextMuted, // High contrast dark charcoal on Gold!
            fontSize = 15.sp,
            fontWeight = FontWeight.ExtraBold,
            fontFamily = GameFontFamily,
            letterSpacing = 1.5.sp,
            style = DefaultGameTextStyle.copy(
              shadow = androidx.compose.ui.graphics.Shadow(
                color = Color.White.copy(alpha = 0.6f),
                offset = Offset(0f, 1f),
                blurRadius = 2f
              )
            )
          )
        }

        Spacer(modifier = Modifier.height(10.dp))

        // Settings Hint
        Text(
          text = "💡 Tap ⚙️ in top-right corner to customize Video, Audio, or Social Accounts",
          color = GameTextMuted,
          fontSize = 8.5.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle,
          textAlign = TextAlign.Center
        )
      }

      // --- BOTTOM FOOTER: Social Links & Plugin Verification ---
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(6.dp))
          .background(Color(0xCC0B1017))
          .padding(horizontal = 12.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Text(
          text = "Linked Providers: Google • Apple • Facebook • X • Steam",
          color = GameTextMuted,
          fontSize = 8.sp,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )
        Text(
          text = "Client Assets Verified ✅",
          color = primaryAnimColor,
          fontSize = 8.sp,
          fontWeight = FontWeight.Bold,
          fontFamily = GameFontFamily,
          style = DefaultGameTextStyle
        )
      }
    }
  }
}

/**
 * Animated Torch Flame Widget with Theme Color Halos.
 */
@Composable
private fun TorchFlameWidget(
  accentColor: Color,
  secondaryColor: Color
) {
  val infiniteTransition = rememberInfiniteTransition(label = "torch_flame")
  val scale by infiniteTransition.animateFloat(
    initialValue = 0.85f,
    targetValue = 1.3f,
    animationSpec = infiniteRepeatable(
      animation = tween(240, easing = LinearEasing),
      repeatMode = RepeatMode.Reverse
    ),
    label = "flame_flicker"
  )

  Canvas(modifier = Modifier.size(26.dp)) {
    val cx = size.width / 2f
    val cy = size.height * 0.7f
    val r = (size.width * 0.35f) * scale

    // Outer Themed Glow
    drawCircle(
      color = accentColor.copy(alpha = 0.35f),
      radius = r * 1.6f,
      center = Offset(cx, cy)
    )

    // Middle Secondary Flame
    drawCircle(
      color = secondaryColor.copy(alpha = 0.8f),
      radius = r * 1.0f,
      center = Offset(cx, cy - 2f)
    )

    // Inner White Core
    drawCircle(
      color = Color(0xFFFFFFFF),
      radius = r * 0.5f,
      center = Offset(cx, cy - 4f)
    )
  }
}
