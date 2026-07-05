import { NextResponse } from "next/server";
import { getWeeklyStats } from "@/lib/store";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { GEMINI_MODEL } from "@/config/geminiPrompts";

// GET /api/weekly — return weekly stats + Gemini summary
export async function GET() {
  try {
    const stats = await getWeeklyStats();

    // Build Gemini summary prompt
    const prompt = `
You are a calm, supportive study coach for students.

Here are a student's weekly task stats:
- Tasks completed this week: ${stats.tasksCompleted}
- Tasks that improved (moved to a lower risk state): ${stats.tasksImproved}
- Completed tasks: ${stats.taskBreakdown.map((t) => `"${t.name}" (ended as ${t.finalState})`).join(", ") || "none"}

Write EXACTLY 2 sentences: one observing what went well or what the numbers show, and one giving a gentle, actionable nudge for next week.
Be honest but never harsh. Output only the 2 sentences, nothing else.
If there are no completed tasks, acknowledge that and suggest one small habit to try next week.
`.trim();

    let aiSummary = "";
    const apiKey = process.env.GEMINI_API_KEY;
    const isMockKey = !apiKey || apiKey.includes("your_key_here") || apiKey.includes("your_gemini_api_key_here");

    if (!isMockKey && stats.tasksCompleted + stats.tasksImproved > 0) {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
          model: GEMINI_MODEL,
          generationConfig: { maxOutputTokens: 120, temperature: 0.7 },
        });
        const result = await model.generateContent(prompt);
        aiSummary = result.response.text().trim();
      } catch {
        aiSummary = getFallbackSummary(stats.tasksCompleted, stats.tasksImproved);
      }
    } else {
      aiSummary = getFallbackSummary(stats.tasksCompleted, stats.tasksImproved);
    }

    return NextResponse.json({ ...stats, aiSummary });
  } catch (err) {
    console.error("GET /api/weekly error:", err);
    return NextResponse.json({ error: "Failed to load weekly stats" }, { status: 500 });
  }
}

function getFallbackSummary(completed: number, improved: number): string {
  if (completed === 0 && improved === 0) {
    return "No tasks were completed this week — that's okay, every week is a fresh start. Try setting one clear, small goal for tomorrow and let Ghost Due track your momentum.";
  }
  if (completed > 0) {
    return `You cleared ${completed} task${completed > 1 ? "s" : ""} this week${improved > 0 ? ` and improved ${improved} more` : ""} — solid work. Next week, try tackling your most haunted task first thing on Monday to keep the momentum going.`;
  }
  return `You improved ${improved} task${improved > 1 ? "s" : ""} this week without fully completing them — progress still counts. Consider breaking your largest task into smaller milestones to unlock that satisfying "done" feeling sooner.`;
}
