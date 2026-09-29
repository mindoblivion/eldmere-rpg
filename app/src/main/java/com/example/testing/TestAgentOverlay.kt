package com.example.testing

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Error
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.ui.theme.GameDarkStone
import com.example.ui.theme.GameLightStone
import com.example.ui.theme.GameMediumStone
import com.example.ui.theme.GameYellow

@Composable
fun TestAgentOverlayDialog(
  onDismiss: () -> Unit
) {
  val report by TestAgentManager.reportState.collectAsState()
  var selectedCategory by remember { mutableStateOf(TestAgentType.ALL) }
  val logListState = rememberLazyListState()

  LaunchedEffect(report.logs.size) {
    if (report.logs.isNotEmpty()) {
      logListState.animateScrollToItem(report.logs.size - 1)
    }
  }

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Surface(
      modifier = Modifier
        .fillMaxWidth(0.95f)
        .fillMaxHeight(0.92f)
        .border(2.dp, GameYellow, RoundedCornerShape(12.dp)),
      shape = RoundedCornerShape(12.dp),
      color = Color(0xFF1A1A1A)
    ) {
      Column(
        modifier = Modifier
          .fillMaxSize()
          .padding(16.dp)
      ) {
        // --- Header ---
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
              text = "🤖",
              fontSize = 24.sp,
              modifier = Modifier.padding(end = 8.dp)
            )
            Column {
              Text(
                text = "QA AUTOMATION & TESTING AGENTS",
                color = GameYellow,
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold
              )
              Text(
                text = "Run automated game system diagnostics & integration tests",
                color = Color(0xFFB0BEC5),
                fontSize = 11.sp
              )
            }
          }

          IconButton(
            onClick = onDismiss,
            modifier = Modifier.size(36.dp)
          ) {
            Icon(
              imageVector = Icons.Default.Close,
              contentDescription = "Close",
              tint = Color(0xFFFF5252)
            )
          }
        }

        Spacer(modifier = Modifier.height(12.dp))

        // --- Stats Dashboard Card ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF263238), RoundedCornerShape(8.dp))
            .border(1.dp, Color(0xFF37474F), RoundedCornerShape(8.dp))
            .padding(12.dp),
          horizontalArrangement = Arrangement.SpaceAround,
          verticalAlignment = Alignment.CenterVertically
        ) {
          StatItem(label = "Total Tests", value = "${report.totalCount}", color = Color.White)
          StatItem(label = "Passed", value = "${report.passedCount}", color = Color(0xFF00E676))
          StatItem(label = "Failed", value = "${report.failedCount}", color = if (report.failedCount > 0) Color(0xFFFF5252) else Color(0xFF90A4AE))
          StatItem(
            label = "Status",
            value = if (report.isRunning) "RUNNING" else if (report.totalCount > 0) "READY" else "IDLE",
            color = if (report.isRunning) GameYellow else Color(0xFF00E5FF)
          )
        }

        Spacer(modifier = Modifier.height(10.dp))

        // --- Agent Selection Category Chips ---
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .horizontalScroll(rememberScrollState()),
          horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          TestAgentType.values().forEach { agent ->
            val isSelected = selectedCategory == agent
            Box(
              modifier = Modifier
                .background(
                  if (isSelected) GameYellow else Color(0xFF37474F),
                  RoundedCornerShape(16.dp)
                )
                .clickable { selectedCategory = agent }
                .padding(horizontal = 12.dp, vertical = 6.dp)
            ) {
              Text(
                text = "${agent.emoji} ${agent.displayName}",
                color = if (isSelected) Color.Black else Color.White,
                fontSize = 12.sp,
                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
              )
            }
          }
        }

        Spacer(modifier = Modifier.height(10.dp))

        // --- Action Buttons ---
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          Button(
            onClick = { TestAgentManager.runAgent(selectedCategory) },
            enabled = !report.isRunning,
            modifier = Modifier.weight(1f),
            colors = ButtonDefaults.buttonColors(
              containerColor = Color(0xFF2E7D32),
              disabledContainerColor = Color(0xFF1B5E20).copy(alpha = 0.5f)
            ),
            shape = RoundedCornerShape(8.dp)
          ) {
            if (report.isRunning) {
              CircularProgressIndicator(
                modifier = Modifier.size(16.dp),
                color = Color.White,
                strokeWidth = 2.dp
              )
              Spacer(modifier = Modifier.width(8.dp))
              Text("Testing in Progress...", color = Color.White, fontSize = 12.sp)
            } else {
              Icon(
                imageVector = Icons.Default.PlayArrow,
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(16.dp)
              )
              Spacer(modifier = Modifier.width(6.dp))
              Text("Run ${selectedCategory.displayName}", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            }
          }

          if (selectedCategory != TestAgentType.ALL) {
            Button(
              onClick = { TestAgentManager.runAgent(TestAgentType.ALL) },
              enabled = !report.isRunning,
              colors = ButtonDefaults.buttonColors(
                containerColor = Color(0xFF00838F)
              ),
              shape = RoundedCornerShape(8.dp)
            ) {
              Icon(
                imageVector = Icons.Default.Refresh,
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(16.dp)
              )
              Spacer(modifier = Modifier.width(4.dp))
              Text("Run All", color = Color.White, fontSize = 12.sp)
            }
          }
        }

        Spacer(modifier = Modifier.height(10.dp))

        // --- Test Results List ---
        Text(
          text = "TEST RESULTS & ASSERTIONS",
          color = Color(0xFFB0BEC5),
          fontSize = 11.sp,
          fontWeight = FontWeight.Bold,
          modifier = Modifier.padding(bottom = 4.dp)
        )

        val filteredResults = if (selectedCategory == TestAgentType.ALL) {
          report.results
        } else {
          report.results.filter { it.category == selectedCategory }
        }

        Box(
          modifier = Modifier
            .weight(1f)
            .fillMaxWidth()
            .background(Color(0xFF121212), RoundedCornerShape(8.dp))
            .border(1.dp, Color(0xFF263238), RoundedCornerShape(8.dp))
            .padding(8.dp)
        ) {
          if (filteredResults.isEmpty() && !report.isRunning) {
            Box(
              modifier = Modifier.fillMaxSize(),
              contentAlignment = Alignment.Center
            ) {
              Text(
                text = "No tests executed yet.\nClick 'Run ${selectedCategory.displayName}' above to start autonomous verification.",
                color = Color(0xFF78909C),
                fontSize = 12.sp,
                textAlign = androidx.compose.ui.text.style.TextAlign.Center
              )
            }
          } else {
            LazyColumn(
              modifier = Modifier.fillMaxSize(),
              verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
              items(filteredResults) { testCase ->
                TestCaseItemRow(testCase = testCase)
              }
            }
          }
        }

        Spacer(modifier = Modifier.height(8.dp))

        // --- Real-time Console Log Output ---
        Text(
          text = "LIVE AGENT CONSOLE LOG",
          color = Color(0xFFB0BEC5),
          fontSize = 10.sp,
          fontWeight = FontWeight.Bold
        )

        Box(
          modifier = Modifier
            .fillMaxWidth()
            .height(85.dp)
            .background(Color(0xFF0A0A0A), RoundedCornerShape(6.dp))
            .border(1.dp, Color(0xFF1E272C), RoundedCornerShape(6.dp))
            .padding(6.dp)
        ) {
          LazyColumn(
            state = logListState,
            modifier = Modifier.fillMaxSize()
          ) {
            items(report.logs) { logLine ->
              Text(
                text = logLine,
                color = when {
                  logLine.contains("PASSED") -> Color(0xFF00E676)
                  logLine.contains("FAILED") -> Color(0xFFFF5252)
                  logLine.contains("🚀") -> Color(0xFF00E5FF)
                  else -> Color(0xFFCFD8DC)
                },
                fontSize = 10.sp,
                fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace
              )
            }
          }
        }
      }
    }
  }
}

@Composable
private fun StatItem(
  label: String,
  value: String,
  color: Color
) {
  Column(horizontalAlignment = Alignment.CenterHorizontally) {
    Text(text = value, color = color, fontSize = 16.sp, fontWeight = FontWeight.Bold)
    Text(text = label, color = Color(0xFF90A4AE), fontSize = 10.sp)
  }
}

@Composable
private fun TestCaseItemRow(
  testCase: TestCaseResult
) {
  Row(
    modifier = Modifier
      .fillMaxWidth()
      .background(Color(0xFF1E272C), RoundedCornerShape(6.dp))
      .border(
        1.dp,
        when (testCase.status) {
          TestStatus.PASSED -> Color(0xFF2E7D32)
          TestStatus.FAILED -> Color(0xFFC62828)
          else -> Color(0xFF37474F)
        },
        RoundedCornerShape(6.dp)
      )
      .padding(8.dp),
    verticalAlignment = Alignment.CenterVertically
  ) {
    Icon(
      imageVector = when (testCase.status) {
        TestStatus.PASSED -> Icons.Default.CheckCircle
        TestStatus.FAILED -> Icons.Default.Error
        else -> Icons.Default.PlayArrow
      },
      contentDescription = null,
      tint = when (testCase.status) {
        TestStatus.PASSED -> Color(0xFF00E676)
        TestStatus.FAILED -> Color(0xFFFF5252)
        else -> GameYellow
      },
      modifier = Modifier.size(18.dp)
    )

    Spacer(modifier = Modifier.width(8.dp))

    Column(modifier = Modifier.weight(1f)) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween
      ) {
        Text(
          text = testCase.name,
          color = Color.White,
          fontSize = 12.sp,
          fontWeight = FontWeight.SemiBold
        )
        Text(
          text = "${testCase.durationMs}ms",
          color = Color(0xFF80CBC4),
          fontSize = 10.sp
        )
      }
      if (testCase.message.isNotBlank()) {
        Text(
          text = testCase.message,
          color = Color(0xFFB0BEC5),
          fontSize = 10.sp
        )
      }
    }
  }
}
