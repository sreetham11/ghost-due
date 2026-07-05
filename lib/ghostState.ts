// ============================================================
// Ghost Due — Ghost State Scoring Engine
//
// All threshold constants are at the top of this file so
// you can tune them before the demo without touching logic.
// ============================================================

import type { Difficulty, GhostStateKey } from "./types";

// ─── TUNABLE CONSTANTS ───────────────────────────────────────

/** Days remaining below which time pressure becomes severe */
export const DAYS_CRITICAL_THRESHOLD = 1;
export const DAYS_URGENT_THRESHOLD = 3;
export const DAYS_WARNING_THRESHOLD = 7;
export const DAYS_COMFORTABLE_THRESHOLD = 14;

/** Staleness: days since last update before risk starts climbing */
export const STALE_START_DAYS = 1;
export const STALE_HIGH_DAYS = 5;

/** Score boundaries for each Ghost State (0–100) */
export const STATE_BOUNDARIES = {
  calm:     { min: 0,  max: 20 },
  uneasy:   { min: 21, max: 40 },
  warning:  { min: 41, max: 60 },
  haunted:  { min: 61, max: 80 },
  critical: { min: 81, max: 100 },
} as const;

/** Factor weights — must sum to 1.0 */
export const WEIGHTS = {
  timeRemaining:    0.35,
  progressDeficit:  0.30,
  difficulty:       0.20,
  staleness:        0.15,
} as const;

// ─── HELPER FUNCTIONS ────────────────────────────────────────

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Time score (0–100): higher = less time remaining, more risk
 */
function timeScore(daysLeft: number): number {
  if (daysLeft <= 0) return 100;
  if (daysLeft <= DAYS_CRITICAL_THRESHOLD) return 95;
  if (daysLeft <= DAYS_URGENT_THRESHOLD) return 80;
  if (daysLeft <= DAYS_WARNING_THRESHOLD) return 55;
  if (daysLeft <= DAYS_COMFORTABLE_THRESHOLD) return 30;
  // Non-linear decay: farther out = lower risk
  return clamp(30 - (daysLeft - DAYS_COMFORTABLE_THRESHOLD) * 1.5);
}

/**
 * Progress deficit score: compares expected vs actual progress
 * Expected progress = proportion of time elapsed since creation
 */
function progressDeficitScore(
  progressPercent: number,
  daysLeft: number,
  totalDays: number
): number {
  if (totalDays <= 0) return progressPercent < 100 ? 80 : 0;

  const elapsed = totalDays - daysLeft;
  const elapsedFraction = clamp(elapsed / totalDays, 0, 1);

  // Expected progress by now
  const expectedProgress = elapsedFraction * 100;
  const deficit = clamp(expectedProgress - progressPercent, 0, 100);

  // Also reward near-completion: close to done = low risk
  if (progressPercent >= 90) return 5;
  if (progressPercent >= 75) return 15;

  return clamp(deficit);
}

/**
 * Difficulty score (0–100): linear scale from difficulty 1–5
 */
function difficultyScore(difficulty: Difficulty): number {
  return ((difficulty - 1) / 4) * 100;
}

/**
 * Staleness score (0–100): higher = not updated in a long time
 */
function stalenessScore(daysSinceUpdate: number): number {
  if (daysSinceUpdate <= STALE_START_DAYS) return 0;
  if (daysSinceUpdate >= STALE_HIGH_DAYS) return 100;
  return clamp(((daysSinceUpdate - STALE_START_DAYS) / (STALE_HIGH_DAYS - STALE_START_DAYS)) * 100);
}

// ─── MAIN SCORING FUNCTION ───────────────────────────────────

export interface GhostScoreInput {
  deadline: string;          // ISO date string (YYYY-MM-DD)
  difficulty: Difficulty;
  progressPercent: number;   // 0–100
  lastUpdated: string;       // ISO datetime string
  createdAt: string;         // ISO datetime string
}

export interface GhostScoreResult {
  riskScore: number;
  ghostState: GhostStateKey;
  breakdown: {
    timeScore: number;
    progressDeficitScore: number;
    difficultyScore: number;
    stalenessScore: number;
  };
}

export function computeGhostScore(input: GhostScoreInput): GhostScoreResult {
  const now = new Date();
  const deadlineDate = new Date(input.deadline + "T23:59:59");
  const createdDate = new Date(input.createdAt);

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysLeft = Math.max(0, (deadlineDate.getTime() - now.getTime()) / msPerDay);
  const totalDays = Math.max(1, (deadlineDate.getTime() - createdDate.getTime()) / msPerDay);
  const daysSinceUpdate = Math.max(0, (now.getTime() - new Date(input.lastUpdated).getTime()) / msPerDay);

  const ts = timeScore(daysLeft);
  const pds = progressDeficitScore(input.progressPercent, daysLeft, totalDays);
  const ds = difficultyScore(input.difficulty);
  const ss = stalenessScore(daysSinceUpdate);

  const rawScore =
    ts * WEIGHTS.timeRemaining +
    pds * WEIGHTS.progressDeficit +
    ds * WEIGHTS.difficulty +
    ss * WEIGHTS.staleness;

  const riskScore = Math.round(clamp(rawScore));
  const ghostState = scoreToState(riskScore);

  return {
    riskScore,
    ghostState,
    breakdown: {
      timeScore: Math.round(ts),
      progressDeficitScore: Math.round(pds),
      difficultyScore: Math.round(ds),
      stalenessScore: Math.round(ss),
    },
  };
}

export function scoreToState(score: number): GhostStateKey {
  if (score <= STATE_BOUNDARIES.calm.max) return "calm";
  if (score <= STATE_BOUNDARIES.uneasy.max) return "uneasy";
  if (score <= STATE_BOUNDARIES.warning.max) return "warning";
  if (score <= STATE_BOUNDARIES.haunted.max) return "haunted";
  return "critical";
}
