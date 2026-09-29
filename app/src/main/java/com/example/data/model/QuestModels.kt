package com.example.data.model

enum class QuestState {
  NOT_STARTED,
  IN_PROGRESS,
  COMPLETED
}

data class QuestReward(
  val questPoints: Int = 1,
  val coins: Long = 0L,
  val xpRewards: Map<String, Long> = emptyMap(),
  val itemRewards: Map<String, Long> = emptyMap(),
  val perks: List<String> = emptyList()
)

data class QuestStepDefinition(
  val stepIndex: Int,
  val journalDescription: String,
  val hint: String
)

data class QuestDefinition(
  val id: String,
  val name: String,
  val description: String,
  val questPoints: Int = 1,
  val category: String = "Free",
  val requirements: List<String> = emptyList(),
  val steps: List<QuestStepDefinition>,
  val reward: QuestReward
)

data class PlayerQuestProgress(
  val questId: String,
  val state: QuestState = QuestState.NOT_STARTED,
  val currentStep: Int = 0,
  val metadataCount: Int = 0 // e.g. for kill counters like goblins killed: 0..5
)
