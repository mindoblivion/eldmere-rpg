package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle

private val ImpactPsColorScheme = darkColorScheme(
  primary = OsrsGold,
  onPrimary = Color.Black,
  primaryContainer = OsrsLightStone,
  onPrimaryContainer = OsrsGold,
  secondary = OsrsOrange,
  onSecondary = Color.Black,
  secondaryContainer = OsrsMediumStone,
  onSecondaryContainer = OsrsTextParchment,
  tertiary = OsrsCyan,
  onTertiary = Color.Black,
  background = OsrsDarkStone,
  onBackground = OsrsTextParchment,
  surface = OsrsMediumStone,
  onSurface = OsrsTextParchment,
  surfaceVariant = OsrsLightStone,
  onSurfaceVariant = OsrsTextMuted,
  outline = OsrsBorderGold,
  outlineVariant = OsrsBorderStone,
  error = OsrsRed,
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
        fontFamily = OsrsFontFamily,
        shadow = OsrsDropShadow,
        color = OsrsTextParchment
      )
    ) {
      content()
    }
  }
}
