package com.example.data.model

sealed interface DialogueCondition {
  data class QuestStateCheck(val questId: String, val requiredState: QuestState, val requiredStep: Int? = null) : DialogueCondition
  data class HasItem(val itemId: String, val minAmount: Long = 1L) : DialogueCondition
  data class HasSkillLevel(val skillName: String, val minLevel: Int) : DialogueCondition
  data class TutorialStepCheck(val minStep: Int, val maxStep: Int? = null, val isCompleted: Boolean? = null) : DialogueCondition
}

sealed interface DialogueAction {
  data class GiveItem(val itemId: String, val amount: Long = 1L) : DialogueAction
  data class TakeItem(val itemId: String, val amount: Long = 1L) : DialogueAction
  data class StartQuest(val questId: String) : DialogueAction
  data class AdvanceQuest(val questId: String, val targetStep: Int) : DialogueAction
  data class CompleteQuest(val questId: String) : DialogueAction
  data class AdvanceTutorial(val nextStep: Int) : DialogueAction
  data class CompleteTutorial(val targetZone: String = "brindle_mainland", val targetX: Int = 20, val targetY: Int = 20) : DialogueAction
  data class OpenShop(val shopId: String) : DialogueAction
  object OpenBank : DialogueAction
  object OpenCharacterCustomization : DialogueAction
  data class Teleport(val zoneId: String, val targetX: Int, val targetY: Int) : DialogueAction
  data class GiveXp(val skillName: String, val amount: Long) : DialogueAction
  object TanCowhides : DialogueAction
  object OpenSlayerShop : DialogueAction
  object AssignSlayerTask : DialogueAction
  object CheckSlayerTask : DialogueAction
  object CancelSlayerTask : DialogueAction
}

data class DialogueOption(
  val text: String,
  val nextNodeId: String?,
  val condition: DialogueCondition? = null
)

data class DialogueNode(
  val id: String,
  val speaker: String, // "player", or NPC name e.g. "Guide", "Cook", "Town Guard"
  val speakerEmoji: String = "🧑",
  val text: String,
  val nextNodeId: String? = null,
  val options: List<DialogueOption>? = null,
  val action: DialogueAction? = null
)

data class DialogueTree(
  val npcId: String,
  val startNodeId: String,
  val nodes: Map<String, DialogueNode>
)
