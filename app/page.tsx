"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import type { Task, GhostStateKey, CreateTaskInput } from "@/lib/types";
import { GhostMascot } from "@/components/GhostMascot";
import { TaskCard } from "@/components/TaskCard";
import { TaskForm } from "@/components/TaskForm";
import { ToastNotification } from "@/components/ToastNotification";
import { FocusSession } from "@/components/FocusSession";
import { ProcrastinationHelper } from "@/components/ProcrastinationHelper";
import { GhostBoard } from "@/components/GhostBoard";
import { WeeklyReflection } from "@/components/WeeklyReflection";
import { BreakReminder } from "@/components/BreakReminder";
import { BreakReminderWidget } from "@/components/BreakReminderWidget";
import { WeeklyPlanner } from "@/components/WeeklyPlanner";

// ─── TYPES ────────────────────────────────────────────────────

interface Toast {
  id: string;
  taskName: string;
  fromState: GhostStateKey;
  toState: GhostStateKey;
}

type ViewMode = "list" | "board";
type TabType = "dashboard" | "planner";

interface AgentDecision {
  priorityTaskId: string | null;
  reasoning: string;
  suggestedAction: string;
}

// ─── HELPERS ─────────────────────────────────────────────────

function getWorstState(tasks: Task[]): GhostStateKey {
  const order: GhostStateKey[] = ["critical", "haunted", "warning", "uneasy", "calm"];
  for (const state of order) {
    if (tasks.some((t) => t.ghostState === state)) return state;
  }
  return "calm";
}

// ─── EMPTY STATE ─────────────────────────────────────────────

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-6 opacity-50">
        <svg width="72" height="72" viewBox="0 0 72 72" fill="none" className="mx-auto">
          <path
            d="M9 36Q9 12 36 12Q63 12 63 36L63 65Q55 60 49 65Q43 71 36 65Q29 71 23 65Q17 60 9 65Z"
            fill="rgba(195,177,225,0.12)"
            stroke="rgba(195,177,225,0.25)"
            strokeWidth="1.5"
          />
          <circle cx="27" cy="34" r="4.5" fill="rgba(195,177,225,0.35)" />
          <circle cx="45" cy="34" r="4.5" fill="rgba(195,177,225,0.35)" />
          <path d="M25 46 Q36 53 47 46" stroke="rgba(195,177,225,0.35)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      </div>
      <h3 className="text-white/70 font-bold text-lg mb-2">Your task list is haunted by emptiness</h3>
      <p className="text-white/30 text-sm max-w-xs mb-7 leading-relaxed">
        Add your first task and Ghost Due will track risk — not just the deadline.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 items-center">
        <button
          onClick={onAdd}
          className="px-6 py-3 rounded-xl text-sm font-semibold transition-all duration-200 hover:scale-105"
          style={{
            background: "linear-gradient(135deg, #C3B1E1, #A8B4E8)",
            color: "#1A1530",
            boxShadow: "0 0 20px rgba(195,177,225,0.3)",
          }}
        >
          Add Your First Task 👻
        </button>
        <p className="text-white/20 text-xs">or press <kbd className="px-1.5 py-0.5 rounded bg-white/08 font-mono">N</kbd></p>
      </div>
    </div>
  );
}

// ─── MAIN DASHBOARD ──────────────────────────────────────────

export default function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Focus Session & Break reminders
  const [focusTask, setFocusTask] = useState<Task | null>(null);
  const [activeFocusSeconds, setActiveFocusSeconds] = useState(0);

  // CBT stuck helper
  const [cbtTask, setCbtTask] = useState<Task | null>(null);

  // Weekly Reflection
  const [showWeekly, setShowWeekly] = useState(false);
  const [breakReminder, setBreakReminder] = useState<{ minutes: number } | null>(null);

  // Planner states
  const [plannerAddDate, setPlannerAddDate] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Priority Agent states
  const [priorityAgentDecision, setPriorityAgentDecision] = useState<AgentDecision | null>(null);
  const [agentRunning, setAgentRunning] = useState(false);
  const [agentToast, setAgentToast] = useState<{ taskName: string; action: string } | null>(null);

  const prevStatesRef = useRef<Map<string, GhostStateKey>>(new Map());

  // ─── PRIORITY AGENT REASONING CALL ──────────────────────────
  const runPriorityAgent = useCallback(async (currentTasks: Task[]) => {
    if (currentTasks.length === 0) {
      setPriorityAgentDecision(null);
      return;
    }
    setAgentRunning(true);
    try {
      const res = await fetch("/api/priority-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks: currentTasks }),
      });
      if (!res.ok) throw new Error("Failed to run agent");
      const decision: AgentDecision = await res.json();
      setPriorityAgentDecision(decision);

      // Trigger simulated push notification
      if (decision.priorityTaskId) {
        const recommended = currentTasks.find((t) => t.id === decision.priorityTaskId);
        if (recommended) {
          setAgentToast({
            taskName: recommended.name,
            action: decision.suggestedAction,
          });
        }
      }
    } catch (err) {
      console.error("Priority Agent error:", err);
    } finally {
      setAgentRunning(false);
    }
  }, []);

  // Fetch tasks
  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch("/api/tasks");
      if (!res.ok) throw new Error("Failed to fetch");
      const data: Task[] = await res.json();

      // Check for escalations
      const prev = prevStatesRef.current;
      const stateOrder: GhostStateKey[] = ["calm", "uneasy", "warning", "haunted", "critical"];
      data.forEach((task) => {
        const prevState = prev.get(task.id);
        if (prevState && prevState !== task.ghostState) {
          const prevIdx = stateOrder.indexOf(prevState);
          const currIdx = stateOrder.indexOf(task.ghostState);
          if (currIdx > prevIdx) {
            setToasts((ts) => [
              ...ts,
              { id: `toast-${Date.now()}-${task.id}`, taskName: task.name, fromState: prevState, toState: task.ghostState },
            ]);
          }
        }
        prev.set(task.id, task.ghostState);
      });

      setTasks(data);
      // Run agent automatically on list change
      runPriorityAgent(data);
    } catch {
      console.error("Failed to load tasks");
    } finally {
      setIsLoading(false);
    }
  }, [runPriorityAgent]);

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 60000);
    return () => clearInterval(interval);
  }, [fetchTasks]);

  // Dismiss agent toast after 6 seconds
  useEffect(() => {
    if (agentToast) {
      const t = setTimeout(() => {
        setAgentToast(null);
      }, 6000);
      return () => clearTimeout(t);
    }
  }, [agentToast]);

  // ─── KEYBOARD SHORTCUTS ──────────────────────────────────────
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName.toLowerCase();
      if (["input", "textarea", "select"].includes(tag)) return;

      switch (e.key.toLowerCase()) {
        case "n":
          e.preventDefault();
          setShowForm(true);
          break;
        case "f":
          e.preventDefault();
          if (tasks.length > 0 && !focusTask && !showForm) {
            // Focus Agent's pick if available, otherwise fallback
            const nextId = priorityAgentDecision?.priorityTaskId;
            const nextFocus = tasks.find((t) => t.id === nextId) ?? tasks.find((t) => t.progressPercent < 100) ?? tasks[0];
            setFocusTask(nextFocus);
          }
          break;
        case "b":
          e.preventDefault();
          setViewMode((v) => v === "list" ? "board" : "list");
          break;
        case "escape":
          setShowForm(false);
          setFocusTask(null);
          setCbtTask(null);
          setShowWeekly(false);
          setEditingTask(null);
          setPlannerAddDate(null);
          break;
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [tasks, focusTask, showForm, priorityAgentDecision]);

  // ─── TASK CRUD ───────────────────────────────────────────────

  const handleCreateTask = useCallback(async (input: CreateTaskInput) => {
    setIsCreating(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error("Failed to create task");
      setShowForm(false);
      setPlannerAddDate(null);
      await fetchTasks();
    } catch (err) {
      console.error("Create task error:", err);
    } finally {
      setIsCreating(false);
    }
  }, [fetchTasks]);

  const handleUpdateTask = useCallback(async (id: string, updates: Partial<Task>) => {
    setUpdatingIds((s) => new Set(s).add(id));
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Update failed");
      const updated: Task = await res.json();
      
      // Update in local tasks list
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === id ? updated : t)).sort((a, b) => b.riskScore - a.riskScore);
        // Trigger agent call with new tasks list
        runPriorityAgent(next);
        return next;
      });
    } catch (err) {
      console.error("Update task error:", err);
    } finally {
      setUpdatingIds((s) => { const n = new Set(s); n.delete(id); return n; });
    }
  }, [runPriorityAgent]);

  const handleEditSubmit = useCallback(async (input: CreateTaskInput) => {
    if (!editingTask) return;
    setIsCreating(true);
    try {
      await handleUpdateTask(editingTask.id, input);
      setEditingTask(null);
    } catch (err) {
      console.error("Edit task error:", err);
    } finally {
      setIsCreating(false);
    }
  }, [editingTask, handleUpdateTask]);

  const handleDeleteTask = useCallback(async (id: string) => {
    try {
      await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      const next = tasks.filter((t) => t.id !== id);
      setTasks(next);
      prevStatesRef.current.delete(id);
      runPriorityAgent(next);
    } catch (err) {
      console.error("Delete task error:", err);
    }
  }, [tasks, runPriorityAgent]);

  // ─── FOCUS SESSION ──────────────────────────────────────────

  const handleFocusEnd = useCallback((taskId: string, finished: boolean) => {
    setFocusTask(null);
    setActiveTab("dashboard"); // Bring user back to main dashboard
    setViewMode("list");       // Switch view to list mode to see expanded progress slider
    setExpandedTaskId(taskId);

    if (finished) {
      setBreakReminder({ minutes: 25 });
    }

    setTimeout(() => {
      const element = document.getElementById(`progress-${taskId}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        (element as HTMLElement).focus();
      }
    }, 400);
  }, []);

  // ─── REORDER TASKS (Move Agent's Pick to Top) ────────────────
  const orderedTasks = React.useMemo(() => {
    if (!priorityAgentDecision?.priorityTaskId) return tasks;
    const priorityIndex = tasks.findIndex((t) => t.id === priorityAgentDecision.priorityTaskId);
    if (priorityIndex === -1) return tasks;

    const listCopy = [...tasks];
    const [priorityTask] = listCopy.splice(priorityIndex, 1);
    return [priorityTask, ...listCopy];
  }, [tasks, priorityAgentDecision]);

  const recommendedTaskObject = tasks.find(
    (t) => t.id === priorityAgentDecision?.priorityTaskId
  );

  const overallState = tasks.length > 0 ? getWorstState(tasks) : "calm";

  const stateCounts: Partial<Record<GhostStateKey, number>> = {};
  tasks.forEach((t) => { stateCounts[t.ghostState] = (stateCounts[t.ghostState] ?? 0) + 1; });

  const stateBarColors: Record<GhostStateKey, string> = {
    calm: "#A8E6CF", uneasy: "#FFD93D", warning: "#FFA96A", haunted: "#C3B1E1", critical: "#FF8B8B",
  };

  return (
    <main className="min-h-screen pb-24" style={{ backgroundColor: "#12141A" }}>
      {/* Background gradient */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 60% 40% at 50% 0%, rgba(195,177,225,0.06) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 max-w-3xl mx-auto px-4 pt-10">

        {/* ─── HEADER ───────────────────────────────────────────── */}
        <header className="flex items-center justify-between mb-6 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-white/25 text-xs uppercase tracking-widest font-medium">Student Productivity</span>
            </div>
            <h1 className="text-white font-bold text-3xl tracking-tight">
              Ghost<span style={{ color: "#C3B1E1" }}>Due</span>
            </h1>
            <p className="text-white/35 text-sm mt-0.5">Risk-first task tracking for students</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Break Reminder Widget */}
            <BreakReminderWidget
              activeSeconds={activeFocusSeconds}
              onResetFocus={() => setActiveFocusSeconds(0)}
            />

            {/* View toggle (Only show when on Dashboard) */}
            {activeTab === "dashboard" && (
              <div
                className="flex rounded-xl p-0.5 gap-0.5"
                style={{ backgroundColor: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.06)" }}
              >
                <button
                  onClick={() => setViewMode("list")}
                  id="view-list-btn"
                  className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
                  style={{
                    backgroundColor: viewMode === "list" ? "rgba(255,255,255,0.1)" : "transparent",
                    color: viewMode === "list" ? "white" : "rgba(255,255,255,0.4)",
                  }}
                  title="List view (B)"
                >
                  ≡ List
                </button>
                <button
                  onClick={() => setViewMode("board")}
                  id="view-board-btn"
                  className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
                  style={{
                    backgroundColor: viewMode === "board" ? "rgba(255,255,255,0.1)" : "transparent",
                    color: viewMode === "board" ? "white" : "rgba(255,255,255,0.4)",
                  }}
                  title="Ghost Board (B)"
                >
                  ⊞ Board
                </button>
              </div>
            )}

            {/* Weekly Reflection */}
            <button
              onClick={() => setShowWeekly(true)}
              id="weekly-btn"
              className="px-3 py-2 rounded-xl text-xs font-medium border transition-all duration-200 hover:bg-white/08"
              style={{ borderColor: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.5)" }}
              title="Weekly Reflection"
            >
              📊 Week
            </button>

            {/* Add Task */}
            <button
              onClick={() => setShowForm(true)}
              id="add-task-btn"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 hover:scale-105 active:scale-95"
              style={{
                background: "linear-gradient(135deg, #C3B1E1, #A8B4E8)",
                color: "#1A1530",
                boxShadow: "0 0 18px rgba(195,177,225,0.3)",
              }}
            >
              + Task
            </button>
          </div>
        </header>

        {/* ─── APP NAV TABS ──────────────────────────────────────── */}
        <div className="flex border-b border-white/06 mb-6 gap-6">
          <button
            onClick={() => setActiveTab("dashboard")}
            className="pb-3 text-sm font-semibold transition-all relative"
            style={{ color: activeTab === "dashboard" ? "#C3B1E1" : "rgba(255,255,255,0.4)" }}
          >
            Dashboard
            {activeTab === "dashboard" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-lavender" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("planner")}
            className="pb-3 text-sm font-semibold transition-all relative"
            style={{ color: activeTab === "planner" ? "#C3B1E1" : "rgba(255,255,255,0.4)" }}
          >
            Planner (Weekly)
            {activeTab === "planner" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-lavender" />
            )}
          </button>
        </div>

        {/* ─── VIEWS SWITCHER ────────────────────────────────────── */}
        {activeTab === "dashboard" ? (
          <>
            {/* Mascot Overview */}
            <div
              className="rounded-2xl border p-5 mb-4 flex items-center gap-6 flex-wrap animate-reveal-fade"
              style={{ backgroundColor: "#1C2030", borderColor: "rgba(255,255,255,0.07)" }}
            >
              <GhostMascot overallState={overallState} />
              <div className="flex-1 min-w-0">
                <p className="text-white/50 text-xs uppercase tracking-widest font-medium mb-3">Task Overview</p>
                <div className="space-y-1.5">
                  {(["critical", "haunted", "warning", "uneasy", "calm"] as GhostStateKey[]).map((state) => {
                    const count = stateCounts[state] ?? 0;
                    if (count === 0 && tasks.length > 0) return null;
                    return (
                      <div key={state} className="flex items-center gap-2">
                        <span className="text-white/35 text-xs w-16 capitalize">{state}</span>
                        <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.05)" }}>
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: tasks.length ? `${(count / tasks.length) * 100}%` : "0%",
                              backgroundColor: stateBarColors[state],
                            }}
                          />
                        </div>
                        <span className="text-white/40 text-xs w-4 text-right">{count}</span>
                      </div>
                    );
                  })}
                  {tasks.length === 0 && (
                    <p className="text-white/25 text-xs">No tasks yet — add one to get started.</p>
                  )}
                </div>
                <div className="flex items-center justify-between mt-3">
                  <p className="text-white/20 text-xs">
                    {tasks.length} task{tasks.length !== 1 ? "s" : ""} tracked
                  </p>
                  <button
                    onClick={() => setShowWeekly(true)}
                    className="text-white/30 text-xs hover:text-white/60 transition-colors underline decoration-dotted"
                  >
                    Weekly reflection →
                  </button>
                </div>
              </div>
            </div>

            {/* ─── PRIORITY AGENT CARD (AI DECISION LAYER) ────────── */}
            {priorityAgentDecision && recommendedTaskObject && (
              <div
                className="rounded-2xl border p-5 mb-5 space-y-4 transition-all duration-300 animate-reveal-fade relative overflow-hidden"
                style={{
                  backgroundColor: "#191726", // slightly different tint (deep dark violet)
                  borderColor: "rgba(195,177,225,0.3)",
                  boxShadow: "0 0 25px rgba(195,177,225,0.08), 0 8px 24px rgba(0,0,0,0.3)",
                }}
              >
                <div className="flex items-center justify-between border-b border-white/06 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🤖</span>
                    <h3 className="text-white font-bold text-sm tracking-wide uppercase">
                      Priority Agent Pick
                    </h3>
                  </div>
                  <button
                    onClick={() => runPriorityAgent(tasks)}
                    disabled={agentRunning}
                    className="text-[10px] uppercase font-bold tracking-widest text-lavender hover:text-white transition-colors disabled:opacity-40"
                  >
                    {agentRunning ? "Analyzing..." : "Ask Agent ↺"}
                  </button>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold text-base truncate">
                        &ldquo;{recommendedTaskObject.name}&rdquo;
                      </span>
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded-full capitalize"
                        style={{
                          color: stateBarColors[recommendedTaskObject.ghostState],
                          backgroundColor: `${stateBarColors[recommendedTaskObject.ghostState]}15`,
                        }}
                      >
                        {recommendedTaskObject.ghostState}
                      </span>
                    </div>
                    <p className="text-white/65 text-xs leading-relaxed">
                      {priorityAgentDecision.reasoning}
                    </p>
                    <div className="flex items-center gap-2 text-xs pt-1">
                      <span className="text-lavender font-bold">Action Plan:</span>
                      <span className="text-white/80">{priorityAgentDecision.suggestedAction}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setFocusTask(recommendedTaskObject)}
                    className="flex-shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 hover:scale-105 active:scale-95 flex items-center gap-1.5 shadow-glow-lavender"
                    style={{
                      background: "linear-gradient(135deg, #C3B1E1, #A8B4E8)",
                      color: "#1A1530",
                    }}
                  >
                    <span>🎯 Focus Pick</span>
                  </button>
                </div>
              </div>
            )}

            {/* Ethical disclaimer */}
            <p className="text-white/15 text-xs text-center mb-5 leading-relaxed">
              Ghost Due shows risk visibility only — it never grades, judges, or makes academic decisions for you.
            </p>

            {/* Task list views */}
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="rounded-2xl border p-5 animate-pulse"
                    style={{ backgroundColor: "#1C2030", borderColor: "rgba(255,255,255,0.06)" }}
                  >
                    <div className="flex gap-3 mb-3">
                      <div className="h-5 w-20 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.06)" }} />
                      <div className="h-5 w-16 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.04)" }} />
                    </div>
                    <div className="h-4 w-3/4 rounded mb-2" style={{ backgroundColor: "rgba(255,255,255,0.06)" }} />
                    <div className="h-2 w-full rounded" style={{ backgroundColor: "rgba(255,255,255,0.04)" }} />
                  </div>
                ))}
              </div>
            ) : tasks.length === 0 ? (
              <EmptyState onAdd={() => setShowForm(true)} />
            ) : viewMode === "list" ? (
              <div className="space-y-3">
                {orderedTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onUpdate={handleUpdateTask}
                    onDelete={handleDeleteTask}
                    onStartFocus={setFocusTask}
                    onOpenCBT={setCbtTask}
                    isExpanded={expandedTaskId === task.id}
                    onToggleExpand={() => setExpandedTaskId(expandedTaskId === task.id ? null : task.id)}
                    isUpdating={updatingIds.has(task.id)}
                    isAgentsPick={priorityAgentDecision?.priorityTaskId === task.id}
                  />
                ))}
              </div>
            ) : (
              <GhostBoard
                tasks={tasks}
                onUpdate={handleUpdateTask}
                onStartFocus={setFocusTask}
                onOpenCBT={setCbtTask}
                agentsPickId={priorityAgentDecision?.priorityTaskId}
              />
            )}
          </>
        ) : (
          /* Weekly Planner view */
          <WeeklyPlanner
            tasks={tasks}
            onUpdateTask={handleUpdateTask}
            onAddTask={(dateStr) => {
              setPlannerAddDate(dateStr);
              setShowForm(true);
            }}
            onEditTask={(task) => {
              setEditingTask(task);
            }}
            onStartFocus={setFocusTask}
          />
        )}

        {/* Shortcuts hint */}
        {tasks.length > 0 && <ShortcutHint />}
      </div>

      {/* ─── MODALS & OVERLAYS ────────────────────────────────── */}

      {(showForm || editingTask) && (
        <TaskForm
          task={editingTask ?? undefined}
          initialDeadline={plannerAddDate ?? undefined}
          onSubmit={editingTask ? handleEditSubmit : handleCreateTask}
          onClose={() => {
            setShowForm(false);
            setEditingTask(null);
            setPlannerAddDate(null);
          }}
          isLoading={isCreating}
        />
      )}

      {focusTask && (
        <FocusSession
          task={focusTask}
          onClose={() => setFocusTask(null)}
          onSessionEnd={handleFocusEnd}
          onTick={() => setActiveFocusSeconds((s) => s + 1)}
        />
      )}

      {cbtTask && (
        <ProcrastinationHelper
          taskName={cbtTask.name}
          ghostState={cbtTask.ghostState}
          onClose={() => setCbtTask(null)}
        />
      )}

      {showWeekly && (
        <WeeklyReflection onClose={() => setShowWeekly(false)} />
      )}

      {breakReminder && (
        <BreakReminder
          sessionMinutes={breakReminder.minutes}
          onDismiss={() => setBreakReminder(null)}
        />
      )}

      {/* Toast Notifications */}
      {toasts.map((toast) => (
        <ToastNotification
          key={toast.id}
          taskName={toast.taskName}
          fromState={toast.fromState}
          toState={toast.toState}
          onDismiss={() => setToasts((ts) => ts.filter((t) => t.id !== toast.id))}
        />
      ))}

      {/* ─── SIMULATED AGENT TOAST NOTIFICATION ────────────────── */}
      {agentToast && (
        <div
          className="fixed top-6 right-6 z-50 w-full max-w-sm rounded-2xl border p-4 shadow-xl transition-all duration-300 animate-reveal-fade"
          style={{
            backgroundColor: "#1C2030",
            borderColor: "rgba(195,177,225,0.4)",
            boxShadow: "0 0 30px rgba(195,177,225,0.2), 0 8px 30px rgba(0,0,0,0.4)",
          }}
          role="status"
          aria-live="polite"
        >
          <div className="flex items-start gap-3">
            <span className="text-2xl mt-0.5">🔔</span>
            <div className="flex-1 min-w-0">
              <p className="text-white font-bold text-sm">Priority Alert</p>
              <p className="text-white/80 text-xs mt-1 font-semibold leading-relaxed">
                &ldquo;{agentToast.taskName}&rdquo; needs your attention!
              </p>
              <p className="text-white/40 text-[10px] mt-1 leading-relaxed">
                Suggested action: {agentToast.action}
              </p>
            </div>
            <button
              onClick={() => setAgentToast(null)}
              className="text-white/20 hover:text-white/60 transition-colors text-xs flex-shrink-0"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

// Shortcuts hint component
function ShortcutHint() {
  return (
    <div className="flex items-center justify-center gap-4 pt-6 pb-2 text-white/15 text-xs flex-wrap">
      {[
        { key: "N", label: "New task" },
        { key: "F", label: "Focus" },
        { key: "B", label: "Board" },
        { key: "Esc", label: "Close" },
      ].map(({ key, label }) => (
        <span key={key}>
          <kbd className="px-1.5 py-0.5 rounded text-white/20 font-mono" style={{ backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>{key}</kbd>{" "}
          {label}
        </span>
      ))}
    </div>
  );
}
