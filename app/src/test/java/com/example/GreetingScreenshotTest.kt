package com.example

import androidx.compose.foundation.layout.padding
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.unit.dp
import com.example.ui.components.TopHeader
import com.example.ui.theme.MyApplicationTheme
import com.github.takahirom.roborazzi.RobolectricDeviceQualifiers
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.sp
import com.example.ui.theme.GameFontFamily

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = RobolectricDeviceQualifiers.Pixel8, sdk = [34])
class GreetingScreenshotTest {

  @get:Rule val composeTestRule = createComposeRule()

  @Test
  fun test_font_rendering() {
    composeTestRule.setContent {
      MyApplicationTheme {
        Column {
          Text(text = "Hero (level-126)", fontFamily = GameFontFamily, fontSize = 16.sp, color = Color.Yellow)
          Text(text = "HUD Numbers: 99/99", fontFamily = GameFontFamily, fontSize = 16.sp, color = Color.White)
        }
      }
    }
    composeTestRule.onRoot().captureRoboImage(filePath = "src/test/screenshots/font_test.png")
  }

  @Test
  fun app_header_screenshot() {
    composeTestRule.setContent {
      MyApplicationTheme {
        TopHeader(
          coins = 250_000_000L,
          bloodMoney = 1_500L,
          dropRateMultiplier = 2.5f,
          combatLevel = 126,
          broadcasts = listOf("⚔️ Welcome to Eldorath Legends!"),
          onOpenSettings = {},
          modifier = Modifier.padding(16.dp)
        )
      }
    }

    composeTestRule.onRoot().captureRoboImage(filePath = "src/test/screenshots/greeting.png")
  }
}
