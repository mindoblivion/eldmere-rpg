package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle

private val ImpactPsColorScheme = darkColorScheme(
  primary = GameGold,
  onPrimary = Color.Black,
  primaryContainer = GameLightStone,
  onPrimaryContainer = GameGold,
  secondary = GameOrange,
  onSecondary = Color.Black,
  secondaryContainer = GameMediumStone,
  onSecondaryContainer = GameTextParchment,
  tertiary = GameCyan,
  onTertiary = Color.Black,
  background = GameDarkStone,
  onBackground = GameTextParchment,
  surface = GameMediumStone,
  onSurface = GameTextParchment,
  surfaceVariant = GameLightStone,
  onSurfaceVariant = GameTextMuted,
  outline = GameBorderGold,
  outlineVariant = GameBorderStone,
  error = GameRed,
  onError = Color.White
)

@Composable
fun MyApplicationTheme(
  darkTheme: Boolean = true,
  dynamicColor: Boolean = false,
  content: @Composable () -> Unit,
) {
  MaterialTheme(
    colorScheme = ImpactPsColorScheme,
    typography = Typography
  ) {
    androidx.compose.runtime.CompositionLocalProvider(
      androidx.compose.material3.LocalTextStyle provides TextStyle(
        fontFamily = GameFontFamily,
        shadow = GameDropShadow,
        color = GameTextParchment
      )
    ) {
      content()
    }
  }
}
