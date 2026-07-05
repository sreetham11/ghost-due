// ============================================================
// Ghost Due — Serverless Vercel KV Task Store
//
// All database operations are isolated here.
// Data is stored asynchronously inside a Redis key-value store.
// ============================================================

import { kv } from "@vercel/kv";
import { v4 as uuidv4 } from "uuid";
import type { Task, CreateTaskInput, UpdateTaskInput } from "./types";
import { computeGhostScore } from "./ghostState";

const TASKS_KEY = "tasks:default";

// ─── PERSISTENCE HELPERS ─────────────────────────────────────

async function readTasks(): Promise<Task[]> {
  try {
    const tasks = await kv.get<Task[]>(TASKS_KEY);
    return tasks || [];
  } catch (err) {
    console.error("Vercel KV read error:", err);
    return [];
  }
}

async function writeTasks(tasks: Task[]): Promise<void> {
  try {
    await kv.set(TASKS_KEY, tasks);
  } catch (err) {
    console.error("Vercel KV write error:", err);
  }
}

// ─── CRUD OPERATIONS ─────────────────────────────────────────

export async function getAllTasks(): Promise<Task[]> {
  const tasks = await readTasks();

  // Recompute ghost state for every task on retrieval (live scoring)
  return tasks
    .map((task) => {
      const { riskScore, ghostState } = computeGhostScore({
        deadline: task.deadline,
        difficulty: task.difficulty,
        progressPercent: task.progressPercent,
        lastUpdated: task.lastUpdated,
        createdAt: task.createdAt,
      });
      return { ...task, riskScore, ghostState };
    })
    .sort((a, b) => b.riskScore - a.riskScore); // Most urgent first
}

export async function getTask(id: string): Promise<Task | undefined> {
  const tasks = await readTasks();
  return tasks.find((t) => t.id === id);
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const now = new Date().toISOString();
  const { riskScore, ghostState } = computeGhostScore({
    deadline: input.deadline,
    difficulty: input.difficulty,
    progressPercent: input.progressPercent,
    lastUpdated: now,
    createdAt: now,
  });

  const task: Task = {
    id: uuidv4(),
    name: input.name,
    deadline: input.deadline,
    difficulty: input.difficulty,
    estimatedHours: input.estimatedHours,
    progressPercent: input.progressPercent,
    lastUpdated: now,
    createdAt: now,
    ghostState,
    riskScore,
    aiExplanation: "",
    ghostStateHistory: [{ state: ghostState, timestamp: now }],
  };

  const tasks = await readTasks();
  tasks.push(task);
  await writeTasks(tasks);
  return task;
}

export async function updateTask(id: string, input: UpdateTaskInput & { aiExplanation?: string }): Promise<Task | null> {
  const tasks = await readTasks();
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const existing = tasks[index];
  const now = new Date().toISOString();
  const updated: Task = {
    ...existing,
    ...input,
    lastUpdated: now,
  };

  // Recompute ghost state after update
  const { riskScore, ghostState } = computeGhostScore({
    deadline: updated.deadline,
    difficulty: updated.difficulty,
    progressPercent: updated.progressPercent,
    lastUpdated: now,
    createdAt: updated.createdAt,
  });

  updated.riskScore = riskScore;
  updated.ghostState = ghostState;

  // Track ghost state history changes
  const history = updated.ghostStateHistory ?? [];
  const lastHistState = history[history.length - 1]?.state;
  if (lastHistState !== ghostState) {
    updated.ghostStateHistory = [...history, { state: ghostState, timestamp: now }];
  }

  // Track completion time
  if (updated.progressPercent >= 100 && !updated.completedAt) {
    updated.completedAt = now;
  }
  // Un-complete if progress drops below 100
  if (updated.progressPercent < 100 && updated.completedAt) {
    updated.completedAt = undefined;
  }

  tasks[index] = updated;
  await writeTasks(tasks);
  return updated;
}

export async function deleteTask(id: string): Promise<boolean> {
  const tasks = await readTasks();
  const initialLength = tasks.length;
  const filtered = tasks.filter((t) => t.id !== id);

  if (filtered.length === initialLength) return false;

  await writeTasks(filtered);
  return true;
}

// ─── WEEKLY STATS ─────────────────────────────────────────────

export interface WeeklyStats {
  tasksCompleted: number;
  tasksImproved: number;
  avgStateBeforeCompletion: Record<string, number>;
  taskBreakdown: { name: string; finalState: string; completedAt?: string }[];
}

export async function getWeeklyStats(): Promise<WeeklyStats> {
  const tasks = await readTasks();
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  const stateOrder = ["calm", "uneasy", "warning", "haunted", "critical"];

  let tasksCompleted = 0;
  let tasksImproved = 0;
  const taskBreakdown: WeeklyStats["taskBreakdown"] = [];

  tasks.forEach((task) => {
    const history = task.ghostStateHistory ?? [];
    // Completed this week
    if (task.completedAt && new Date(task.completedAt) >= oneWeekAgo) {
      tasksCompleted++;
      taskBreakdown.push({ name: task.name, finalState: task.ghostState, completedAt: task.completedAt });
    }
    // Improved (highest state in history vs current state)
    if (history.length > 1) {
      const highestIdx = Math.max(...history.map((h) => stateOrder.indexOf(h.state)));
      const currentIdx = stateOrder.indexOf(task.ghostState);
      if (currentIdx < highestIdx) tasksImproved++;
    }
  });

  return {
    tasksCompleted,
    tasksImproved,
    avgStateBeforeCompletion: {},
    taskBreakdown,
  };
}
