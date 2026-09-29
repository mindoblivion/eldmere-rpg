package com.example.ui.components

import java.util.ArrayDeque
import kotlin.math.abs
import kotlin.math.max

data class GridTile(val x: Int, val y: Int)

/**
 * Authentic Realm Quest 8-Directional Tile Pathfinder.
 * Implements Breadth-First Search (BFS) on discrete 2D grid coordinates
 * with standard Classic corner-clipping rules.
 */
object Pathfinder {

  // 8 directions: 4 cardinal, 4 diagonal
  private val DIRECTIONS = listOf(
    Pair(0, -1),  // North
    Pair(1, 0),   // East
    Pair(0, 1),   // South
    Pair(-1, 0),  // West
    Pair(1, -1),  // North-East
    Pair(1, 1),   // South-East
    Pair(-1, 1),  // South-West
    Pair(-1, -1)  // North-West
  )

  /**
   * Calculates the tile-by-tile path from start to target.
   * If target is blocked (e.g. an obstacle, tree, or boss), pathfinds to the
   * closest reachable adjacent tile.
   */
  fun findPath(
    start: GridTile,
    target: GridTile,
    blockedTiles: Set<GridTile>,
    gridCols: Int = 19,
    gridRows: Int = 19
  ): List<GridTile> {
    if (start.x !in 0 until gridCols || start.y !in 0 until gridRows) return emptyList()

    // Determine real destination: if target is blocked, pick the nearest reachable neighbor
    val actualTarget = if (target in blockedTiles) {
      findNearestUnblockedAdjacent(start, target, blockedTiles, gridCols, gridRows) ?: return emptyList()
    } else {
      target
    }

    if (start == actualTarget) return emptyList()

    val queue = ArrayDeque<GridTile>()
    val visited = mutableSetOf<GridTile>()
    val parentMap = mutableMapOf<GridTile, GridTile>()

    queue.add(start)
    visited.add(start)

    var reached = false
    var iterations = 0

    while (queue.isNotEmpty()) {
      val current = queue.poll() ?: break
      if (++iterations > 2500) break

      if (current == actualTarget) {
        reached = true
        break
      }

      for ((dx, dy) in DIRECTIONS) {
        val next = GridTile(current.x + dx, current.y + dy)

        // Bounds check
        if (next.x !in 0 until gridCols || next.y !in 0 until gridRows) continue
        if (next in visited || next in blockedTiles) continue

        // Classic Diagonal Clipping Rule:
        // When moving diagonally (dx != 0 && dy != 0), cannot clip through corner walls
        if (dx != 0 && dy != 0) {
          val horizontalTile = GridTile(current.x + dx, current.y)
          val verticalTile = GridTile(current.x, current.y + dy)
          if (horizontalTile in blockedTiles || verticalTile in blockedTiles) {
            continue // Cannot walk through corner wall
          }
        }

        visited.add(next)
        parentMap[next] = current
        queue.add(next)
      }
    }

    if (!reached) {
      // Find the closest tile reached towards actualTarget
      val closest = visited.minByOrNull { chebyshevDistance(it, actualTarget) }
      if (closest == null || closest == start) return emptyList()
      return reconstructPath(start, closest, parentMap)
    }

    return reconstructPath(start, actualTarget, parentMap)
  }

  private fun reconstructPath(
    start: GridTile,
    end: GridTile,
    parentMap: Map<GridTile, GridTile>
  ): List<GridTile> {
    val path = mutableListOf<GridTile>()
    var curr: GridTile? = end
    while (curr != null && curr != start) {
      path.add(curr)
      curr = parentMap[curr]
    }
    path.reverse()
    return path
  }

  /**
   * Finds the best adjacent tile to an entity/obstacle, prioritizing minimum distance to start.
   */
  fun findNearestUnblockedAdjacent(
    start: GridTile,
    target: GridTile,
    blockedTiles: Set<GridTile>,
    gridCols: Int,
    gridRows: Int
  ): GridTile? {
    val adjacentCandidates = mutableListOf<GridTile>()
    for (dx in -1..1) {
      for (dy in -1..1) {
        if (dx == 0 && dy == 0) continue
        val neighbor = GridTile(target.x + dx, target.y + dy)
        if (neighbor.x in 0 until gridCols && neighbor.y in 0 until gridRows && neighbor !in blockedTiles) {
          adjacentCandidates.add(neighbor)
        }
      }
    }

    return adjacentCandidates.minByOrNull { chebyshevDistance(start, it) }
  }

  /**
   * Chebyshev distance (maximum of horizontal and vertical distance), matching Classic diagonal steps.
   */
  fun chebyshevDistance(a: GridTile, b: GridTile): Int {
    return max(abs(a.x - b.x), abs(a.y - b.y))
  }
}
