// ============================================================
// Ghost Due — Gemini Prompt Configuration
//
// ✏️  EDIT THIS FILE to change the tone / wording of AI
//     explanations before your demo. The system instruction
//     sets the overall persona; the prompt builder sets what
//     data is sent per task.
// ============================================================

import type { Task } from "@/lib/types";

// ─── SYSTEM INSTRUCTION (persona + rules) ────────────────────
//
// Tweak the tone here — e.g. more encouraging, more direct,
// add emoji, change "student" to a specific role, etc.
//
export const GEMINI_SYSTEM_INSTRUCTION = `
You are a calm, supportive study coach embedded in a student productivity app called Ghost Due.
Your job is to give the student ONE short sentence (max 20 words) explaining why their task
is at its current risk level and what it means for them.

Rules:
- Be honest but never harsh or judgmental.
- Never make academic decisions for the student — only give risk visibility.
- Keep it encouraging even for high-risk tasks.
- Output ONLY the single sentence. No preamble, no quotation marks, no bullet points.
- Use the student's actual task name naturally in the sentence when possible.
`.trim();

// ─── PROMPT BUILDER ──────────────────────────────────────────
//
// This function builds the user-facing prompt from live task
// data. Add/remove fields here if you want the AI to consider
// more context.
//
export function buildExplanationPrompt(task: Task): string {
  const now = new Date();
  const deadlineDate = new Date(task.deadline + "T23:59:59");
  const daysLeft = Math.max(0, Math.ceil((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  const daysSinceUpdate = Math.max(0, Math.floor((now.getTime() - new Date(task.lastUpdated).getTime()) / (1000 * 60 * 60 * 24)));

  const difficultyLabel: Record<number, string> = {
    1: "Very Easy",
    2: "Easy",
    3: "Medium",
    4: "Hard",
    5: "Very Hard",
  };

  return `
Task name: "${task.name}"
Difficulty: ${difficultyLabel[task.difficulty] ?? task.difficulty}
Days until deadline: ${daysLeft}
Progress completed: ${task.progressPercent}%
Days since last progress update: ${daysSinceUpdate}
Current risk state: ${task.ghostState.toUpperCase()} (risk score: ${task.riskScore}/100)

Write a single encouraging-but-honest sentence explaining why this task is at the ${task.ghostState.toUpperCase()} risk level.
`.trim();
}

// ─── MODEL SETTINGS ──────────────────────────────────────────
//
// Change model name here if you want to use a different
// Gemini variant (e.g. "gemini-1.5-pro" for longer context).
//
export const GEMINI_MODEL = "gemini-2.0-flash";
export const GEMINI_MAX_OUTPUT_TOKENS = 80;
export const GEMINI_TEMPERATURE = 0.7;
