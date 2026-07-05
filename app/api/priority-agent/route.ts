import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  PRIORITY_AGENT_SYSTEM_INSTRUCTION,
  buildPriorityAgentPrompt,
} from "@/config/priorityAgentPrompts";
import { GEMINI_MODEL } from "@/config/geminiPrompts";
import type { Task } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const tasks: Task[] = body.tasks;

    if (!tasks || !Array.isArray(tasks) || tasks.length === 0) {
      return NextResponse.json({ error: "A non-empty tasks list is required" }, { status: 400 });
    }

    const uncompletedTasks = tasks.filter(t => t.progressPercent < 100);
    if (uncompletedTasks.length === 0) {
      return NextResponse.json({
        priorityTaskId: null,
        reasoning: "All tasks are fully complete! You have zero procrastination risk right now. Take some time to celebrate and recharge.",
        suggestedAction: "Enjoy your free time!"
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const isMockKey = !apiKey || apiKey.includes("your_key_here") || apiKey.includes("your_gemini_api_key_here");

    if (isMockKey) {
      // Graceful fallback when no real API key is configured
      return NextResponse.json(getFallbackDecision(uncompletedTasks));
    }

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: GEMINI_MODEL,
        systemInstruction: PRIORITY_AGENT_SYSTEM_INSTRUCTION,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });

      const prompt = buildPriorityAgentPrompt(uncompletedTasks);
      const result = await model.generateContent(prompt);
      const responseText = result.response.text().trim();

      const decision = JSON.parse(responseText);
      
      // Basic structure validation
      if (decision.priorityTaskId && decision.reasoning && decision.suggestedAction) {
        return NextResponse.json(decision);
      }
    } catch (err) {
      // Catch all API errors (including invalid API key, network timeouts) and fallback
      console.warn("Priority Agent AI request failed, utilizing fallback:", err);
    }

    // Default fallback
    return NextResponse.json(getFallbackDecision(uncompletedTasks));
  } catch (err) {
    console.error("POST /api/priority-agent error:", err);
    return NextResponse.json({ error: "Failed to run Priority Agent" }, { status: 500 });
  }
}

// ─── DETERMINISTIC FALLBACK DECISION ─────────────────────────
function getFallbackDecision(uncompletedTasks: Task[]) {
  // Sort by riskScore descending (highest risk first)
  const sorted = [...uncompletedTasks].sort((a, b) => b.riskScore - a.riskScore);
  const picked = sorted[0];

  let reasoning = `"${picked.name}" was selected because it currently presents the highest risk score (${picked.riskScore}/100) based on your progress and deadline. Weighed against your other responsibilities, starting here will give you the greatest peace of mind.`;
  let suggestedAction = `Open "${picked.name}" and launch a 25-minute focus session to build initial momentum.`;

  // Tailor reasoning slightly if progress is high but deadline is close
  if (picked.progressPercent >= 75) {
    reasoning = `"${picked.name}" is already ${picked.progressPercent}% complete! Since you're so close to the finish line, pushing to complete this task now will clear it from your schedule and reduce overall mental load.`;
    suggestedAction = `Spend 15-20 minutes completing the remaining parts of "${picked.name}".`;
  } else if (picked.difficulty >= 4) {
    reasoning = `"${picked.name}" is a challenging task with a difficulty of ${picked.difficulty}/5. Starting early is critical for complex topics so you have enough breathing room to ask questions if you get stuck.`;
    suggestedAction = `Break "${picked.name}" into three small sub-tasks, and tackle the first simple step now.`;
  }

  return {
    priorityTaskId: picked.id,
    reasoning,
    suggestedAction,
  };
}
