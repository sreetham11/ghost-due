"use client";

import React, { useState } from "react";
import type { Task, GhostStateKey } from "@/lib/types";

interface WeeklyPlannerProps {
  tasks: Task[];
  onUpdateTask: (id: string, updates: { deadline?: string }) => Promise<void>;
  onAddTask: (dateStr: string) => void;
  onEditTask: (task: Task) => void;
  onStartFocus: (task: Task) => void;
}

const stateColors: Record<GhostStateKey, string> = {
  calm: "#A8E6CF",
  uneasy: "#FFD93D",
  warning: "#FFA96A",
  haunted: "#C3B1E1",
  critical: "#FF8B8B",
};

const weatherIcons = ["☀️", "🌤️", "⛅", "🌧️", "🌨️", "⛈️", "🌙"];

function getLocalDateString(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = (date.getMonth() + 1).toString().padStart(2, "0");
  const dd = date.getDate().toString().padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function WeeklyPlanner({ tasks, onUpdateTask, onAddTask, onEditTask, onStartFocus }: WeeklyPlannerProps) {
  const [numDays, setNumDays] = useState(7); // adjustable 4-7 day columns
  const [capacityTarget] = useState(8);      // daily hours capacity target

  // Generate days starting from today
  const today = new Date();
  const daysArray: Date[] = [];
  for (let i = 0; i < numDays; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    daysArray.push(d);
  }

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData("text/plain", taskId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = async (e: React.DragEvent, dateStr: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain");
    if (taskId) {
      await onUpdateTask(taskId, { deadline: dateStr });
    }
  };

  return (
    <div className="space-y-6">
      {/* Settings bar */}
      <div className="flex items-center justify-between">
        <p className="text-white/40 text-xs uppercase tracking-widest font-semibold">Weekly Planner</p>
        <div className="flex items-center gap-2">
          <span className="text-white/30 text-xs">Columns:</span>
          <div className="flex rounded-lg bg-white/04 border border-white/06 p-0.5">
            {[4, 5, 6, 7].map((num) => (
              <button
                key={num}
                onClick={() => setNumDays(num)}
                className="px-2.5 py-1 rounded text-xs transition-all"
                style={{
                  backgroundColor: numDays === num ? "rgba(255,255,255,0.08)" : "transparent",
                  color: numDays === num ? "white" : "rgba(255,255,255,0.4)",
                }}
              >
                {num}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Columns Grid */}
      <div className="grid gap-3 select-none" style={{ gridTemplateColumns: `repeat(${numDays}, minmax(0, 1fr))` }}>
        {daysArray.map((date, idx) => {
          const dateStr = getLocalDateString(date);
          const dayLabel = date.toLocaleDateString("en-US", { weekday: "short" });
          const formattedDate = `${date.getMonth() + 1}/${date.getDate()}`;
          const weatherIcon = weatherIcons[idx % weatherIcons.length];

          // Filter tasks assigned to this day
          const dayTasks = tasks.filter((t) => t.deadline === dateStr);
          const plannedHours = dayTasks.reduce((sum, t) => sum + t.estimatedHours, 0);

          return (
            <div
              key={dateStr}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, dateStr)}
              className="rounded-2xl border p-3.5 flex flex-col justify-between min-h-[360px] transition-all duration-300"
              style={{
                backgroundColor: "#191D2A",
                borderColor: plannedHours > capacityTarget ? "rgba(255,139,139,0.3)" : "rgba(255,255,255,0.06)",
                boxShadow: plannedHours > capacityTarget ? "0 0 15px rgba(255,139,139,0.05)" : "none",
              }}
            >
              {/* Column Header */}
              <div className="space-y-1.5 pb-2 border-b border-white/05">
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold text-sm">{dayLabel}</span>
                  <span className="text-xs">{weatherIcon}</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-white/30">{formattedDate}</span>
                  <span
                    className="font-mono font-semibold"
                    style={{ color: plannedHours > capacityTarget ? "#FF8B8B" : "rgba(255,255,255,0.5)" }}
                  >
                    {plannedHours}/{capacityTarget}h
                  </span>
                </div>
              </div>

              {/* Tasks List */}
              <div className="flex-1 my-3 overflow-y-auto space-y-2 max-h-[220px] scrollbar-thin">
                {dayTasks.length === 0 ? (
                  <div className="h-full flex items-center justify-center py-10 text-center">
                    <p className="text-white/10 text-xs italic">No tasks</p>
                  </div>
                ) : (
                  dayTasks.map((task) => {
                    const color = stateColors[task.ghostState];
                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        onClick={() => onEditTask(task)}
                        className="rounded-xl border p-2.5 cursor-grab active:cursor-grabbing hover:bg-white/03 transition-all relative overflow-hidden group"
                        style={{
                          backgroundColor: "#141722",
                          borderColor: "rgba(255,255,255,0.05)",
                          borderLeftWidth: "4px",
                          borderLeftColor: color,
                        }}
                      >
                        <h4 className="text-white font-semibold text-xs leading-snug truncate">
                          {task.name}
                        </h4>
                        <div className="flex items-center justify-between mt-1 text-[10px] text-white/30">
                          <span>{task.estimatedHours}h</span>
                          <span>{task.progressPercent}%</span>
                        </div>

                        {/* Quick Start Focus button inside card */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartFocus(task);
                          }}
                          className="absolute right-1.5 top-1.5 w-5 h-5 rounded-full flex items-center justify-center bg-white/05 border border-white/08 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                          style={{ color }}
                          title="Start Focus Session"
                        >
                          <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-12c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4z" />
                          </svg>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Focus Sessions list for that day */}
              {dayTasks.some((t) => t.estimatedHours > 0) && (
                <div className="pt-2 border-t border-white/05 space-y-1 mb-2">
                  <div className="flex items-center gap-1 text-[10px] text-white/35 font-semibold">
                    <span>⏱️</span>
                    <span>Scheduled Focus</span>
                  </div>
                  <div className="space-y-0.5 text-[9px] text-white/40">
                    {dayTasks.filter((t) => t.estimatedHours > 0).map((t) => (
                      <div key={t.id} className="flex justify-between truncate">
                        <span>• {t.name}</span>
                        <span>{t.estimatedHours}h</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add Task Button */}
              <button
                type="button"
                onClick={() => onAddTask(dateStr)}
                className="w-full py-1.5 rounded-xl border border-dashed border-white/08 hover:border-white/20 text-white/35 hover:text-white/60 transition-all text-xs font-semibold text-center mt-1"
              >
                + Add Task
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
