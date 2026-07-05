// ============================================================
// Ghost Due — Core Types
// ============================================================

export type GhostStateKey = "calm" | "uneasy" | "warning" | "haunted" | "critical";

export interface GhostStateConfig {
  key: GhostStateKey;
  label: string;
  emoji: string;
  color: string;           // Tailwind text color class
  bg: string;              // Tailwind bg class for badge
  border: string;          // Tailwind border class
  glow: string;            // CSS box-shadow colour (rgba)
  barColor: string;        // Progress bar fill colour (hex)
  minScore: number;
  maxScore: number;
}

export const GHOST_STATES: Record<GhostStateKey, GhostStateConfig> = {
  calm: {
    key: "calm",
    label: "Calm",
    emoji: "👻",
    color: "text-mint",
    bg: "bg-mint/15",
    border: "border-mint/40",
    glow: "rgba(168, 230, 207, 0.35)",
    barColor: "#A8E6CF",
    minScore: 0,
    maxScore: 20,
  },
  uneasy: {
    key: "uneasy",
    label: "Uneasy",
    emoji: "👻",
    color: "text-yellow",
    bg: "bg-yellow/15",
    border: "border-yellow/40",
    glow: "rgba(255, 217, 61, 0.35)",
    barColor: "#FFD93D",
    minScore: 21,
    maxScore: 40,
  },
  warning: {
    key: "warning",
    label: "Warning",
    emoji: "👻",
    color: "text-orange",
    bg: "bg-orange/15",
    border: "border-orange/40",
    glow: "rgba(255, 169, 106, 0.35)",
    barColor: "#FFA96A",
    minScore: 41,
    maxScore: 60,
  },
  haunted: {
    key: "haunted",
    label: "Haunted",
    emoji: "👻",
    color: "text-lavender",
    bg: "bg-lavender/15",
    border: "border-lavender/40",
    glow: "rgba(195, 177, 225, 0.35)",
    barColor: "#C3B1E1",
    minScore: 61,
    maxScore: 80,
  },
  critical: {
    key: "critical",
    label: "Critical",
    emoji: "👻",
    color: "text-coral",
    bg: "bg-coral/15",
    border: "border-coral/40",
    glow: "rgba(255, 139, 139, 0.35)",
    barColor: "#FF8B8B",
    minScore: 81,
    maxScore: 100,
  },
};

export type Difficulty = 1 | 2 | 3 | 4 | 5;

export interface Task {
  id: string;
  name: string;
  deadline: string;          // ISO date string (YYYY-MM-DD)
  difficulty: Difficulty;    // 1 (Easy) – 5 (Very Hard)
  estimatedHours: number;
  progressPercent: number;   // 0–100, updated manually
  lastUpdated: string;       // ISO datetime string
  createdAt: string;         // ISO datetime string
  completedAt?: string;      // ISO datetime string when progress hit 100
  ghostState: GhostStateKey;
  riskScore: number;         // 0–100
  aiExplanation: string;
  ghostStateHistory?: Array<{ state: GhostStateKey; timestamp: string }>;
}

export interface CreateTaskInput {
  name: string;
  deadline: string;
  difficulty: Difficulty;
  estimatedHours: number;
  progressPercent: number;
}

export interface UpdateTaskInput {
  progressPercent?: number;
  name?: string;
  deadline?: string;
  difficulty?: Difficulty;
  estimatedHours?: number;
  completedAt?: string;
}
