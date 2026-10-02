package com.example.ui.components

import androidx.compose.ui.graphics.Color

/**
 * Standardized Animation States for the herorigd.glb model.
 */
enum class GameAnimationState {
  IDLE,
  WALK,
  RUN,
  ATTACK_MELEE,
  ATTACK_RANGED,
  ATTACK_MAGIC,
  WOODCUTTING,
  MINING,
  FISHING,
  DEATH,
  EMOTE_DANCE,
  EMOTE_WAVE,
  EMOTE_CHEER,
  EMOTE_BOW
}

/**
 * Game Animation Controller that maps specific animation states
 * to user inputs, skilling, combat, and NPC behavior states in the engine.
 */
object GlbAnimationController {
  
  /**
   * Resolves the current active Animation State based on player/NPC state values.
   */
  fun resolveState(
    isMoving: Boolean,
    isRunning: Boolean,
    attackProgress: Float, // 0f..1f
    weaponType: String, // "scythe", "godsword", "whip", "bow", "staff", etc.
    activeEmote: String?, // "Dance", "Wave", "Cheer", "Bow", etc.
    isGathering: Boolean,
    gatheringType: String, // "Woodcutting", "Mining", "Fishing"
    isDead: Boolean
  ): GameAnimationState {
    if (isDead) return GameAnimationState.DEATH
    
    if (isGathering) {
      val gt = gatheringType.lowercase()
      return when {
        gt.contains("woodcut") || gt.contains("tree") || gt.contains("chop") -> GameAnimationState.WOODCUTTING
        gt.contains("mine") || gt.contains("rock") || gt.contains("ore") || gt.contains("smith") || gt.contains("smelt") -> GameAnimationState.MINING
        gt.contains("fish") || gt.contains("spot") || gt.contains("cook") -> GameAnimationState.FISHING
        else -> GameAnimationState.IDLE
      }
    }

    if (attackProgress > 0f) {
      return when (weaponType.lowercase()) {
        "bow", "shortbow", "crossbow", "ranged" -> GameAnimationState.ATTACK_RANGED
        "staff", "wand", "magic", "spell" -> GameAnimationState.ATTACK_MAGIC
        else -> GameAnimationState.ATTACK_MELEE
      }
    }
    
    if (activeEmote != null) {
      return when (activeEmote.lowercase()) {
        "dance" -> GameAnimationState.EMOTE_DANCE
        "wave", "greet", "greeting" -> GameAnimationState.EMOTE_WAVE
        "cheer", "victory", "cheering" -> GameAnimationState.EMOTE_CHEER
        "bow" -> GameAnimationState.EMOTE_BOW
        else -> GameAnimationState.IDLE
      }
    }
    
    return if (isMoving) {
      if (isRunning) GameAnimationState.RUN else GameAnimationState.WALK
    } else {
      GameAnimationState.IDLE
    }
  }
}
