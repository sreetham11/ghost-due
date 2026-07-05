"use client";

import React from "react";
import type { Task, GhostStateKey } from "@/lib/types";
import { ProgressBar } from "./ProgressBar";

interface GhostBoardProps {
  tasks: Task[];
  onUpdate: (id: string, updates: { progressPercent?: number }) => Promise<void>;
  onStartFocus: (task: Task) => void;
  onOpenCBT: (task: Task) => void;
  agentsPickId?: string | null;
}

const COLUMNS: GhostStateKey[] = ["calm", "uneasy", "warning", "haunted", "critical"];

const columnColors: Record<GhostStateKey, string> = {
  calm: "#A8E6CF",
  uneasy: "#FFD93D",
  warning: "#FFA96A",
  haunted: "#C3B1E1",
  critical: "#FF8B8B",
};

const columnLabels: Record<GhostStateKey, string> = {
  calm: "Calm",
  uneasy: "Uneasy",
  warning: "Warning",
  haunted: "Haunted",
  critical: "Critical",
};

function formatDaysLeft(deadline: string): string {
  const deadlineDate = new Date(deadline + "T23:59:59");
  const now = new Date();
  const diff = Math.ceil((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diff <= 0) return "Past due";
  if (diff === 1) return "Due tomorrow";
  return `${diff}d left`;
}

interface BoardCardProps {
  task: Task;
  onStartFocus: (task: Task) => void;
  onOpenCBT: (task: Task) => void;
  isAgentsPick?: boolean;
}

function BoardCard({ task, onStartFocus, onOpenCBT, isAgentsPick }: BoardCardProps) {
  const color = columnColors[task.ghostState];
  return (
    <div
      className="rounded-xl border p-3 group transition-all duration-200 hover:translate-y-[-1px] cursor-default"
      style={{
        backgroundColor: "#161A26",
        borderColor: isAgentsPick ? "#C3B1E1aa" : "rgba(255,255,255,0.06)",
        boxShadow: isAgentsPick
          ? "0 0 15px rgba(195,177,225,0.2), 0 2px 10px rgba(0,0,0,0.2)"
          : "0 2px 10px rgba(0,0,0,0.2)",
      }}
    >
      <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
        <p className="text-white font-semibold text-xs leading-snug truncate max-w-[120px]">{task.name}</p>
        {isAgentsPick && (
          <span className="text-[9px] font-bold bg-lavender/25 text-lavender px-1 py-0.2 rounded border border-lavender/30 shadow-glow-lavender">
            🤖 Pick
          </span>
        )}
      </div>
      <p className="text-white/30 text-xs mb-2">{formatDaysLeft(task.deadline)}</p>
      <ProgressBar percent={task.progressPercent} state={task.ghostState} className="mb-3" />
      <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
        <button
          onClick={() => onStartFocus(task)}
          className="flex-1 py-1 rounded-lg text-xs font-medium transition-all"
          style={{ backgroundColor: `${color}20`, color }}
        >
          Focus
        </button>
        <button
          onClick={() => onOpenCBT(task)}
          className="flex-1 py-1 rounded-lg text-xs font-medium text-white/40 hover:text-white/70 transition-all"
          style={{ backgroundColor: "rgba(255,255,255,0.05)" }}
        >
          Stuck?
        </button>
      </div>
    </div>
  );
}

export function GhostBoard({ tasks, onUpdate, onStartFocus, onOpenCBT, agentsPickId }: GhostBoardProps) {
  const tasksByState = COLUMNS.reduce((acc, state) => {
    acc[state] = tasks.filter((t) => t.ghostState === state);
    return acc;
  }, {} as Record<GhostStateKey, Task[]>);

  return (
    <div className="overflow-x-auto pb-4 -mx-4 px-4">
      <div className="flex gap-3 min-w-max">
        {COLUMNS.map((state) => {
          const col = tasksByState[state];
          const color = columnColors[state];
          return (
            <div
              key={state}
              className="w-52 flex-shrink-0 rounded-2xl border flex flex-col"
              style={{
                backgroundColor: "#191D2A",
                borderColor: col.length > 0 ? `${color}25` : "rgba(255,255,255,0.05)",
              }}
            >
              {/* Column header */}
              <div
                className="px-3 py-3 border-b flex items-center justify-between rounded-t-2xl"
                style={{ borderColor: "rgba(255,255,255,0.05)" }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}` }}
                  />
                  <span className="text-xs font-semibold" style={{ color }}>
                    {columnLabels[state]}
                  </span>
                </div>
                <span
                  className="text-xs px-1.5 py-0.5 rounded-full font-mono"
                  style={{ backgroundColor: `${color}15`, color }}
                >
                  {col.length}
                </span>
              </div>

              {/* Cards */}
              <div className="p-2 flex flex-col gap-2 flex-1 min-h-32">
                {col.length === 0 ? (
                  <div className="flex items-center justify-center h-20 text-white/15 text-xs">
                    No tasks
                  </div>
                ) : (
                  col.map((task) => (
                    <BoardCard
                      key={task.id}
                      task={task}
                      onStartFocus={onStartFocus}
                      onOpenCBT={onOpenCBT}
                      isAgentsPick={agentsPickId === task.id}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
