"use client";

import React, { useState, useCallback } from "react";
import type { Task, Difficulty, CreateTaskInput } from "@/lib/types";
import { parseQuickAdd, QUICK_ADD_EXAMPLES } from "@/lib/quickAddParser";

interface TaskFormProps {
  onSubmit: (input: CreateTaskInput) => Promise<void>;
  onClose: () => void;
  isLoading?: boolean;
  initialQuickText?: string;
  initialDeadline?: string;
  task?: Task;
}

const DIFFICULTY_OPTIONS: { value: Difficulty; label: string; desc: string }[] = [
  { value: 1, label: "Very Easy", desc: "Minimal effort needed" },
  { value: 2, label: "Easy", desc: "Light work" },
  { value: 3, label: "Medium", desc: "Requires focus" },
  { value: 4, label: "Hard", desc: "Complex task" },
  { value: 5, label: "Very Hard", desc: "Major effort" },
];

function getTomorrowDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split("T")[0];
}

export function TaskForm({ onSubmit, onClose, isLoading, initialQuickText, initialDeadline, task }: TaskFormProps) {
  const [quickText, setQuickText] = useState(initialQuickText ?? "");
  const [quickParsed, setQuickParsed] = useState(!!task); // skip quick add parsing if editing
  const [exampleIdx, setExampleIdx] = useState(0);

  const [name, setName] = useState(task?.name ?? "");
  const [deadline, setDeadline] = useState(task?.deadline ?? initialDeadline ?? getTomorrowDate());
  const [difficulty, setDifficulty] = useState<Difficulty>(task?.difficulty ?? 3);
  const [estimatedHours, setEstimatedHours] = useState(task?.estimatedHours ?? 2);
  const [progressPercent, setProgressPercent] = useState(task?.progressPercent ?? 0);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Parse quick-add text and pre-fill form fields
  const handleQuickParse = useCallback(() => {
    if (!quickText.trim()) return;
    const parsed = parseQuickAdd(quickText);
    if (parsed.name) setName(parsed.name);
    if (parsed.deadline) setDeadline(parsed.deadline);
    if (parsed.difficulty) setDifficulty(parsed.difficulty);
    if (parsed.estimatedHours) setEstimatedHours(parsed.estimatedHours);
    if (parsed.progressPercent !== undefined) setProgressPercent(parsed.progressPercent);
    setQuickParsed(true);
  }, [quickText]);

  function validate(): boolean {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = "Task name is required";
    if (name.trim().length > 100) newErrors.name = "Name must be under 100 characters";
    if (!deadline) newErrors.deadline = "Deadline is required";
    if (new Date(deadline) < new Date(new Date().toDateString())) {
      newErrors.deadline = "Deadline must be today or in the future";
    }
    if (estimatedHours < 0.5 || estimatedHours > 200) {
      newErrors.estimatedHours = "Hours must be between 0.5 and 200";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    await onSubmit({ name: name.trim(), deadline, difficulty, estimatedHours, progressPercent });
  }

  const currentExample = QUICK_ADD_EXAMPLES[exampleIdx % QUICK_ADD_EXAMPLES.length];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}>
      <div
        className="w-full max-w-lg rounded-2xl border p-6 relative max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: "#1C2030",
          borderColor: "rgba(195,177,225,0.3)",
          boxShadow: "0 0 60px rgba(195,177,225,0.15), 0 20px 60px rgba(0,0,0,0.5)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-white font-bold text-xl">{task ? "Edit Task Details" : "Add New Task"}</h2>
            <p className="text-white/40 text-sm mt-0.5">The deadline stays hidden on your dashboard</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all"
            aria-label="Close form"
          >
            ✕
          </button>
        </div>

        {/* ─── QUICK ADD BAR (Hide when editing) ───────────────── */}
        {!task && !quickParsed && (
          <div
            className="rounded-xl p-4 mb-5 border"
            style={{ backgroundColor: "rgba(195,177,225,0.06)", borderColor: "rgba(195,177,225,0.2)" }}
          >
            <p className="text-white/60 text-xs font-semibold uppercase tracking-widest mb-2">
              ⚡ Quick Add
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleQuickParse(); }}}
                placeholder={currentExample}
                className="flex-1 rounded-lg px-3 py-2 text-white text-sm placeholder-white/25 border focus:outline-none transition-all"
                style={{ backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)" }}
                autoFocus
              />
              <button
                type="button"
                onClick={handleQuickParse}
                disabled={!quickText.trim()}
                className="px-3 py-2 rounded-lg text-sm font-semibold transition-all disabled:opacity-30"
                style={{ background: "linear-gradient(135deg, #C3B1E1, #A8B4E8)", color: "#1A1530" }}
              >
                Parse →
              </button>
            </div>
            <p className="text-white/25 text-xs mt-2">
              Try: <button type="button" className="underline decoration-dotted hover:text-white/50 transition-colors" onClick={() => setExampleIdx((i) => i + 1)}>
                {currentExample}
              </button>
            </p>
            <p className="text-white/15 text-xs mt-1">
              Supports: task name · tomorrow / friday / in3d · easy/hard/1-5 · 3h · 50%
            </p>
          </div>
        )}

        {quickParsed && !task && (
          <div className="flex items-center justify-between mb-4 px-1">
            <p className="text-white/40 text-xs flex items-center gap-1.5">
              <span style={{ color: "#A8E6CF" }}>✓</span>
              Quick Add parsed — review and confirm below
            </p>
            <button
              type="button"
              onClick={() => { setQuickParsed(false); setQuickText(""); }}
              className="text-xs text-white/30 hover:text-white/60 transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {/* Task Name */}
          <div>
            <label htmlFor="task-name" className="block text-white/70 text-sm font-medium mb-2">
              Task Name
            </label>
            <input
              id="task-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Machine Learning Essay, Math Problem Set..."
              className="w-full rounded-xl px-4 py-3 text-white text-sm placeholder-white/25 border transition-all duration-200 focus:outline-none"
              style={{
                backgroundColor: "rgba(255,255,255,0.05)",
                borderColor: errors.name ? "#FF8B8B" : name ? "rgba(195,177,225,0.3)" : "rgba(255,255,255,0.1)",
              }}
              autoFocus={quickParsed && !task}
            />
            {errors.name && <p className="text-xs mt-1" style={{ color: "#FF8B8B" }}>{errors.name}</p>}
          </div>

          {/* Deadline */}
          <div>
            <label htmlFor="task-deadline" className="block text-white/70 text-sm font-medium mb-2">
              Deadline <span className="text-white/30 font-normal">(hidden from main view)</span>
            </label>
            <input
              id="task-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              className="w-full rounded-xl px-4 py-3 text-white text-sm border transition-all duration-200 focus:outline-none"
              style={{
                backgroundColor: "rgba(255,255,255,0.05)",
                borderColor: errors.deadline ? "#FF8B8B" : "rgba(255,255,255,0.1)",
                colorScheme: "dark",
              }}
            />
            {errors.deadline && <p className="text-xs mt-1" style={{ color: "#FF8B8B" }}>{errors.deadline}</p>}
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-white/70 text-sm font-medium mb-2">Difficulty</label>
            <div className="grid grid-cols-5 gap-2">
              {DIFFICULTY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDifficulty(opt.value)}
                  className="rounded-xl py-2.5 text-xs font-semibold border transition-all duration-200 text-center"
                  style={{
                    backgroundColor: difficulty === opt.value ? "rgba(195,177,225,0.2)" : "rgba(255,255,255,0.04)",
                    borderColor: difficulty === opt.value ? "#C3B1E1" : "rgba(255,255,255,0.08)",
                    color: difficulty === opt.value ? "#C3B1E1" : "rgba(255,255,255,0.5)",
                    boxShadow: difficulty === opt.value ? "0 0 12px rgba(195,177,225,0.25)" : "none",
                  }}
                  title={opt.desc}
                >
                  {opt.value}
                </button>
              ))}
            </div>
            <p className="text-white/30 text-xs mt-1.5">
              {DIFFICULTY_OPTIONS.find((o) => o.value === difficulty)?.label} — {DIFFICULTY_OPTIONS.find((o) => o.value === difficulty)?.desc}
            </p>
          </div>

          {/* Estimated Hours */}
          <div>
            <label htmlFor="task-hours" className="block text-white/70 text-sm font-medium mb-2">
              Estimated Hours Needed
            </label>
            <div className="flex items-center gap-3">
              <input
                id="task-hours"
                type="number"
                min={0.5}
                max={200}
                step={0.5}
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(Number(e.target.value))}
                className="w-28 rounded-xl px-4 py-3 text-white text-sm border transition-all focus:outline-none"
                style={{
                  backgroundColor: "rgba(255,255,255,0.05)",
                  borderColor: errors.estimatedHours ? "#FF8B8B" : "rgba(255,255,255,0.1)",
                }}
              />
              <span className="text-white/40 text-sm">hours</span>
            </div>
            {errors.estimatedHours && <p className="text-xs mt-1" style={{ color: "#FF8B8B" }}>{errors.estimatedHours}</p>}
          </div>

          {/* Initial/Current Progress */}
          <div>
            <div className="flex justify-between mb-2">
              <label htmlFor="task-progress" className="text-white/70 text-sm font-medium">
                {task ? "Current Progress" : "Initial Progress"}
              </label>
              <span className="text-white/60 text-sm font-semibold">{progressPercent}%</span>
            </div>
            <input
              id="task-progress"
              type="range"
              min={0}
              max={100}
              step={5}
              value={progressPercent}
              onChange={(e) => setProgressPercent(Number(e.target.value))}
              className="w-full progress-slider"
              style={{ "--thumb-color": "#C3B1E1", "--track-fill": "#C3B1E1" } as React.CSSProperties}
            />
            <p className="text-white/30 text-xs mt-1.5">
              {progressPercent === 0 ? "Not started" : progressPercent >= 100 ? "Complete!" : "Already in progress"}
            </p>
          </div>

          {/* Submit */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl py-3 text-sm font-medium text-white/50 hover:text-white border border-white/08 hover:bg-white/05 transition-all duration-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 rounded-xl py-3 text-sm font-semibold transition-all duration-200"
              style={{
                background: "linear-gradient(135deg, #C3B1E1, #A8B4E8)",
                color: "#1A1530",
                boxShadow: "0 0 20px rgba(195,177,225,0.4)",
                opacity: isLoading ? 0.7 : 1,
              }}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Saving…
                </span>
              ) : task ? (
                "Save Changes 👻"
              ) : (
                "Create Task 👻"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
