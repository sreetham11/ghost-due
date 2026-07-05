// ============================================================
// Ghost Due — Smart Quick-Add Parser
//
// Parses a natural-language line like:
//   "Physics Lab Report tomorrow hard 3h"
//   "ML essay friday 4 2.5h 20%"
// into a partial CreateTaskInput for pre-filling the form.
// ============================================================

import type { Difficulty, CreateTaskInput } from "./types";

export interface ParsedTask {
  name: string;
  deadline?: string;
  difficulty?: Difficulty;
  estimatedHours?: number;
  progressPercent?: number;
}

// ─── DATE PARSING ────────────────────────────────────────────

function parseDate(token: string): string | undefined {
  const today = new Date();
  const t = token.toLowerCase();

  if (t === "today") {
    return today.toISOString().split("T")[0];
  }
  if (t === "tomorrow") {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  }

  // Day of week: "monday", "tuesday" etc → next occurrence
  const days = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
  const dayIdx = days.indexOf(t);
  if (dayIdx !== -1) {
    const d = new Date(today);
    const diff = (dayIdx - d.getDay() + 7) % 7 || 7; // always next occurrence
    d.setDate(d.getDate() + diff);
    return d.toISOString().split("T")[0];
  }

  // "in Xd" or "Xdays" → relative days
  const relDays = t.match(/^in?(\d+)d(?:ays?)?$/) || t.match(/^(\d+)d(?:ays?)?$/);
  if (relDays) {
    const d = new Date(today);
    d.setDate(d.getDate() + parseInt(relDays[1]));
    return d.toISOString().split("T")[0];
  }

  // "in Xw" → relative weeks
  const relWeeks = t.match(/^in?(\d+)w(?:eeks?)?$/) || t.match(/^(\d+)w(?:eeks?)?$/);
  if (relWeeks) {
    const d = new Date(today);
    d.setDate(d.getDate() + parseInt(relWeeks[1]) * 7);
    return d.toISOString().split("T")[0];
  }

  // "nextweek" or "next week"
  if (t === "nextweek" || t === "next") {
    const d = new Date(today);
    d.setDate(d.getDate() + 7);
    return d.toISOString().split("T")[0];
  }

  // Explicit date like "15/7", "Jul 15", "7/15"
  const explicit = t.match(/^(\d{1,2})[\/\-](\d{1,2})$/);
  if (explicit) {
    const month = parseInt(explicit[1]) - 1;
    const day = parseInt(explicit[2]);
    const d = new Date(today.getFullYear(), month, day);
    if (d < today) d.setFullYear(today.getFullYear() + 1);
    return d.toISOString().split("T")[0];
  }

  return undefined;
}

// ─── DIFFICULTY PARSING ──────────────────────────────────────

function parseDifficulty(token: string): Difficulty | undefined {
  const t = token.toLowerCase();
  if (["1", "veryeasy", "trivial", "very-easy"].includes(t)) return 1;
  if (["2", "easy", "light", "simple"].includes(t)) return 2;
  if (["3", "medium", "moderate", "normal", "mid"].includes(t)) return 3;
  if (["4", "hard", "difficult", "complex"].includes(t)) return 4;
  if (["5", "veryhard", "very-hard", "brutal", "extreme"].includes(t)) return 5;
  return undefined;
}

// ─── HOURS PARSING ───────────────────────────────────────────

function parseHours(token: string): number | undefined {
  const t = token.toLowerCase();
  // "3h", "2.5h", "3hrs", "1.5hours"
  const hoursMatch = t.match(/^(\d+(?:\.\d+)?)h(?:rs?|ours?)?$/);
  if (hoursMatch) return parseFloat(hoursMatch[1]);
  return undefined;
}

// ─── PROGRESS PARSING ────────────────────────────────────────

function parseProgress(token: string): number | undefined {
  const t = token.toLowerCase();
  // "50%", "80%"
  const pctMatch = t.match(/^(\d+)%$/);
  if (pctMatch) return Math.min(100, Math.max(0, parseInt(pctMatch[1])));
  return undefined;
}

// ─── MAIN PARSER ─────────────────────────────────────────────

export function parseQuickAdd(raw: string): ParsedTask {
  const tokens = raw.trim().split(/\s+/);
  const result: ParsedTask = { name: "" };
  const nameTokens: string[] = [];

  for (const token of tokens) {
    if (!result.deadline) {
      const date = parseDate(token);
      if (date) { result.deadline = date; continue; }
    }
    if (!result.difficulty) {
      const diff = parseDifficulty(token);
      if (diff !== undefined) { result.difficulty = diff; continue; }
    }
    if (!result.estimatedHours) {
      const hrs = parseHours(token);
      if (hrs !== undefined) { result.estimatedHours = hrs; continue; }
    }
    if (!result.progressPercent) {
      const pct = parseProgress(token);
      if (pct !== undefined) { result.progressPercent = pct; continue; }
    }
    // Otherwise it's part of the name
    nameTokens.push(token);
  }

  // Capitalise first letter of name
  result.name = nameTokens.join(" ").replace(/^./, (c) => c.toUpperCase());

  return result;
}

// ─── EXAMPLES for the UI hint ────────────────────────────────

export const QUICK_ADD_EXAMPLES = [
  "Physics Lab Report tomorrow hard 3h",
  "ML Essay friday 4 8h 20%",
  "Math Problem Set in3d easy 1.5h",
  "History Reading next week medium 2h",
];
