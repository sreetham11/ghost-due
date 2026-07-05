import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  GEMINI_SYSTEM_INSTRUCTION,
  buildExplanationPrompt,
  GEMINI_MODEL,
  GEMINI_MAX_OUTPUT_TOKENS,
  GEMINI_TEMPERATURE,
} from "@/config/geminiPrompts";
import type { Task } from "@/lib/types";

export async function generateExplanation(task: Task): Promise<string> {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    const isMockKey = !apiKey || apiKey.includes("your_key_here") || apiKey.includes("your_gemini_api_key_here");
    
    if (isMockKey) {
      return getFallbackExplanation(task);
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: GEMINI_MODEL,
      systemInstruction: GEMINI_SYSTEM_INSTRUCTION,
      generationConfig: {
        maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
        temperature: GEMINI_TEMPERATURE,
      },
    });

    const prompt = buildExplanationPrompt(task);
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (err) {
    console.error("generateExplanation error, using fallback:", err);
    return getFallbackExplanation(task);
  }
}

// ─── FALLBACK EXPLANATIONS (no API key) ──────────────────────
function getFallbackExplanation(task: Task): string {
  const state = task.ghostState;
  const fallbacks: Record<string, string> = {
    calm: `"${task.name}" looks good — you're making solid progress with time to spare.`,
    uneasy: `"${task.name}" is drifting slightly — a small session now will keep it on track.`,
    warning: `"${task.name}" needs attention soon before the deadline pressure builds up.`,
    haunted: `"${task.name}" is at high risk — prioritize this one in your next study block.`,
    critical: `"${task.name}" is urgent — the deadline is close and action is needed now.`,
  };
  return fallbacks[state] ?? "Task risk level has been evaluated based on your progress and deadline.";
}
