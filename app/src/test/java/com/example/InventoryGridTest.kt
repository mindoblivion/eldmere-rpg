package com.example

import com.example.data.local.InventoryItemEntity
import com.example.data.model.GameCatalog
import com.example.ui.components.formatGpAbbreviated
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class InventoryGridTest {

  @Test
  fun testInventorySlotRange() {
    val maxSlots = 28
    val slots = (0 until maxSlots).toList()
    assertEquals(28, slots.size)
    assertEquals(0, slots.first())
    assertEquals(27, slots.last())
  }

  @Test
  fun testStackQuantityFormatting() {
    assertEquals("50", formatGpAbbreviated(50L))
    assertEquals("9K", formatGpAbbreviated(9999L))
    assertEquals("100K", formatGpAbbreviated(100_000L))
    assertEquals("250K", formatGpAbbreviated(250_000L))
    assertEquals("10.0M", formatGpAbbreviated(10_000_000L))
    assertEquals("2.1B", formatGpAbbreviated(2_147_000_000L))
  }

  @Test
  fun testItemLookupAndValueCalculation() {
    val testInventory = listOf(
      InventoryItemEntity(slotIndex = 0, itemId = "coins", amount = 1_000_000L),
      InventoryItemEntity(slotIndex = 3, itemId = "cooked_shark", amount = 25L),
      InventoryItemEntity(slotIndex = 12, itemId = "abyssal_whip_blood", amount = 1L)
    )

    val whip = GameCatalog.getItem("abyssal_whip_blood")
    assertNotNull(whip)
    assertTrue(whip.isEquippable)

    val shark = GameCatalog.getItem("cooked_shark")
    assertNotNull(shark)
    assertTrue(shark.healAmount > 0)

    val totalValue = testInventory.sumOf { item ->
      val def = GameCatalog.getItem(item.itemId)
      def.baseValue * item.amount
    }
    assertTrue("Total wealth should exceed 1,000,000 GP", totalValue >= 1_000_000L)
  }
}
