package com.example

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import android.view.ViewGroup
import androidx.activity.ComponentActivity
import androidx.compose.material3.LocalTextStyle
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.text.TextStyle
import com.example.data.local.EquippedItemEntity
import com.example.data.local.InventoryItemEntity
import com.example.data.local.SkillEntity
import com.example.ui.components.OsrsClassicHudOverlay
import com.example.ui.components.OsrsTileWorldCanvas
import com.example.ui.components.WorldTheme
import com.example.ui.theme.MyApplicationTheme
import com.example.ui.theme.OsrsDropShadow
import com.example.ui.theme.OsrsFontFamily
import com.github.takahirom.roborazzi.RobolectricDeviceQualifiers
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.io.FileOutputStream

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = RobolectricDeviceQualifiers.Pixel8, sdk = [34])
class AppScreenshotTest {

  @get:Rule
  val composeTestRule = createAndroidComposeRule<ComponentActivity>()

  private val outputDir = File("/app/preview-server/screenshots")

  private val mockInventory = listOf(
    InventoryItemEntity(0, "scythe_of_vitur_overcharged", 1),
    InventoryItemEntity(1, "twisted_bow_impact", 1),
    InventoryItemEntity(2, "dragon_claws_or", 1),
    InventoryItemEntity(3, "dragon_arrows", 1000),
    InventoryItemEntity(4, "super_combat_potion", 4),
    InventoryItemEntity(5, "saradomin_brew", 4),
    InventoryItemEntity(6, "saradomin_brew", 4),
    InventoryItemEntity(7, "prayer_potion", 4),
    InventoryItemEntity(8, "anglerfish", 10),
    InventoryItemEntity(9, "cooked_shark", 15),
    InventoryItemEntity(10, "impact_mystery_box", 3),
    InventoryItemEntity(11, "casket_50m", 1)
  )

  private val mockEquipment = listOf(
    EquippedItemEntity("HEAD", "torva_full_helm"),
    EquippedItemEntity("BODY", "torva_platebody"),
    EquippedItemEntity("LEGS", "torva_platelegs"),
    EquippedItemEntity("WEAPON", "ancient_godsword"),
    EquippedItemEntity("SHIELD", "divine_spirit_shield"),
    EquippedItemEntity("CAPE", "infernal_max_cape"),
    EquippedItemEntity("AMULET", "amulet_of_torture_or"),
    EquippedItemEntity("GLOVES", "ferocious_gloves"),
    EquippedItemEntity("BOOTS", "primordial_boots"),
    EquippedItemEntity("RING", "berserker_ring_i")
  )

  private val mockSkills = listOf(
    SkillEntity("Attack", 99, 13_034_431L),
    SkillEntity("Strength", 99, 13_034_431L),
    SkillEntity("Defence", 99, 13_034_431L),
    SkillEntity("Hitpoints", 99, 13_034_431L),
    SkillEntity("Ranged", 99, 13_034_431L),
    SkillEntity("Prayer", 99, 13_034_431L),
    SkillEntity("Magic", 99, 13_034_431L),
    SkillEntity("Cooking", 90, 5_346_332L),
    SkillEntity("Woodcutting", 90, 5_346_332L),
    SkillEntity("Fishing", 90, 5_346_332L),
    SkillEntity("Mining", 90, 5_346_332L),
    SkillEntity("Slayer", 90, 5_346_332L)
  )

  @Before
  fun createOutputDir() {
    outputDir.mkdirs()
  }

  private fun renderApp() {
    composeTestRule.setContent {
      MyApplicationTheme {
        CompositionLocalProvider(
          LocalTextStyle provides TextStyle(
            fontFamily = OsrsFontFamily,
            shadow = OsrsDropShadow
          )
        ) {
          OsrsClassicHudOverlay(
            currentHp = 99,
            maxHp = 99,
            currentPrayer = 99,
            maxPrayer = 99,
            specEnergy = 100,
            coins = 250_000_000L,
            bloodMoney = 1_500L,
            inventory = mockInventory,
            equippedItems = mockEquipment,
            skills = mockSkills,
            gameViewport = {
              OsrsTileWorldCanvas(
                theme = WorldTheme.EDGEVILLE_WILDERNESS,
                equippedItems = mockEquipment,
                headItemId = "torva_full_helm",
                bodyItemId = "torva_platebody",
                legsItemId = "torva_platelegs",
                bootsItemId = "primordial_boots",
                glovesItemId = "ferocious_gloves",
                capeItemId = "infernal_max_cape",
                weaponItemId = "ancient_godsword",
                shieldItemId = "divine_spirit_shield"
              )
            }
          )
        }
      }
    }
    composeTestRule.waitForIdle()
    Thread.sleep(800)
  }

  private fun capture(name: String) {
    val activity = composeTestRule.activity
    val contentView = activity.findViewById<ViewGroup>(android.R.id.content)
    val child = contentView.getChildAt(0)
    val w = if (child.width > 0) child.width else 1080
    val h = if (child.height > 0) child.height else 2400
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    // Ensure the view is laid out
    if (child.width == 0 || child.height == 0) {
      child.measure(
        View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
        View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)
      )
      child.layout(0, 0, child.measuredWidth, child.measuredHeight)
    }
    child.draw(canvas)
    val file = File(outputDir, name)
    FileOutputStream(file).use { out ->
      bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
    }
    println("Saved screenshot: ${file.absolutePath} (${w}x${h})")
  }

  private fun clickTab(tag: String) {
    composeTestRule.onNodeWithTag(tag).performClick()
    composeTestRule.waitForIdle()
    Thread.sleep(500)
  }

  @Test
  fun capture_all_screens() {
    renderApp()
    // Initial state: INVENTORY tab is open by default
    capture("inventory.png")

    clickTab("tab_skills")
    capture("skills.png")

    clickTab("tab_combat_stats")
    capture("combat.png")

    clickTab("tab_worn_equipment")
    capture("equipment.png")

    clickTab("tab_prayer")
    capture("prayer.png")

    clickTab("tab_magic_spellbook")
    capture("magic.png")

    // Close the active tab to show pure world view
    clickTab("tab_magic_spellbook")
    capture("world.png")
  }
}
