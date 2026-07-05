"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import type { Task, GhostStateKey } from "@/lib/types";
import { GhostStateBadge } from "./GhostStateBadge";
import { ProgressBar } from "./ProgressBar";

interface TaskCardProps {
  task: Task;
  onUpdate: (id: string, updates: { progressPercent?: number }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onStartFocus: (task: Task) => void;
  onOpenCBT: (task: Task) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isUpdating?: boolean;
  isAgentsPick?: boolean;
}

const difficultyLabel: Record<number, string> = {
  1: "Very Easy",
  2: "Easy",
  3: "Medium",
  4: "Hard",
  5: "Very Hard",
};

const stateColors: Record<GhostStateKey, string> = {
  calm: "#A8E6CF",
  uneasy: "#FFD93D",
  warning: "#FFA96A",
  haunted: "#C3B1E1",
  critical: "#FF8B8B",
};

function formatDaysLeft(deadline: string): string {
  const deadlineDate = new Date(deadline + "T23:59:59");
  const now = new Date();
  const diff = Math.ceil((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diff <= 0) return "Past due";
  if (diff === 1) return "Due tomorrow";
  return `${diff} days left`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatLastUpdated(isoStr: string): string {
  const date = new Date(isoStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 2) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

export function TaskCard({
  task,
  onUpdate,
  onDelete,
  onStartFocus,
  onOpenCBT,
  isExpanded,
  onToggleExpand,
  isUpdating,
  isAgentsPick,
}: TaskCardProps) {
  const [localProgress, setLocalProgress] = useState(task.progressPercent);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const sliderRef = useRef<HTMLInputElement>(null);

  const color = stateColors[task.ghostState];

  // Sync local slider position when progress changes externally
  useEffect(() => {
    setLocalProgress(task.progressPercent);
  }, [task.progressPercent]);

  // Focus the slider input when the card expands
  useEffect(() => {
    if (isExpanded && sliderRef.current) {
      sliderRef.current.focus();
    }
  }, [isExpanded]);

  const handleSliderChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalProgress(Number(e.target.value));
  }, []);

  const handleSliderCommit = useCallback(async () => {
    if (localProgress === task.progressPercent) return;
    setIsSaving(true);
    await onUpdate(task.id, { progressPercent: localProgress });
    setIsSaving(false);
  }, [localProgress, task.id, task.progressPercent, onUpdate]);

  return (
    <article
      className="task-card group relative rounded-2xl border overflow-hidden transition-all duration-300"
      style={{
        backgroundColor: "#1C2030",
        borderColor: isExpanded
          ? `${color}70`
          : isAgentsPick
          ? "#C3B1E190" // glowing lavender outline for agent selection
          : "rgba(255,255,255,0.07)",
        boxShadow: isExpanded
          ? `0 0 24px ${color}20, 0 4px 24px rgba(0,0,0,0.3)`
          : isAgentsPick
          ? "0 0 24px rgba(195,177,225,0.25), 0 4px 20px rgba(0,0,0,0.25)"
          : "0 2px 12px rgba(0,0,0,0.2)",
      }}
    >
      {/* Top accent line */}
      <div
        className="absolute top-0 left-0 right-0 h-0.5 transition-all duration-300"
        style={{
          background: isAgentsPick
            ? "linear-gradient(90deg, transparent, #C3B1E1, transparent)"
            : `linear-gradient(90deg, transparent, ${color}80, transparent)`,
          opacity: isExpanded || isAgentsPick ? 1 : 0.4,
        }}
      />

      {/* Main card header */}
      <div
        className="w-full text-left p-5 cursor-pointer focus:outline-none select-none"
        onClick={onToggleExpand}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggleExpand();
          }
        }}
        aria-expanded={isExpanded}
        aria-controls={`task-detail-${task.id}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <GhostStateBadge state={task.ghostState} size="sm" />
              {isAgentsPick && (
                <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold bg-lavender/15 text-lavender border border-lavender/30 shadow-glow-lavender">
                  🤖 Agent&apos;s Pick
                </span>
              )}
              <span className="text-white/30 text-xs">{formatDaysLeft(task.deadline)}</span>
            </div>
            <h3 className="text-white font-semibold text-base leading-snug mb-1 truncate">
              {task.name}
            </h3>
            {task.aiExplanation && (
              <p className="text-white/45 text-xs italic leading-relaxed mt-1">
                {task.aiExplanation}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Focus session button — next to the expand chevron, always visible */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onStartFocus(task);
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 bg-white/04 hover:bg-white/10 active:scale-90"
              style={{ color }}
              title="Start Focus Session (F)"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-12c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4z" />
              </svg>
            </button>

            {/* Expand chevron */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300"
              style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                className="transition-transform duration-300"
                style={{ transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)" }}
              >
                <path d="M2 4L6 8L10 4" stroke="rgba(255,255,255,0.5)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-white/40 text-xs">Progress</span>
            <span className="text-xs font-medium" style={{ color }}>{localProgress}%</span>
          </div>
          <ProgressBar percent={localProgress} state={task.ghostState} />
        </div>
      </div>

      {/* Expanded detail panel */}
      <div
        id={`task-detail-${task.id}`}
        className="overflow-hidden transition-all duration-400 ease-in-out"
        style={{ maxHeight: isExpanded ? "560px" : "0px" }}
      >
        <div
          className="px-5 pb-5 pt-2 border-t"
          style={{ borderColor: "rgba(255,255,255,0.06)" }}
        >
          {/* Action buttons row */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => onStartFocus(task)}
              className="flex-1 py-2 rounded-xl text-xs font-semibold transition-all hover:bg-white/05"
              style={{
                background: `linear-gradient(135deg, ${color}30, ${color}0b)`,
                border: `1px solid ${color}30`,
                color,
              }}
            >
              🎯 Focus Session
            </button>
            <button
              onClick={() => onOpenCBT(task)}
              className="flex-1 py-2 rounded-xl text-xs font-medium border border-white/08 text-white/50 hover:bg-white/05 transition-all"
            >
              💭 Why am I stuck?
            </button>
          </div>

          {/* Real Deadline */}
          <div
            className="rounded-xl p-4 mb-4 reveal-section"
            style={{ backgroundColor: "rgba(255,255,255,0.03)" }}
          >
            <p className="text-white/40 text-xs uppercase tracking-widest mb-1 font-medium">
              🗓 Real Deadline
            </p>
            <p className="text-white font-semibold text-lg" style={{ color }}>
              {formatDate(task.deadline)}
            </p>
            <p className="text-white/30 text-xs mt-0.5">{formatDaysLeft(task.deadline)}</p>
          </div>

          {/* Metadata grid */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-xl p-3" style={{ backgroundColor: "rgba(255,255,255,0.03)" }}>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Difficulty</p>
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-2.5 h-2.5 rounded-full transition-all"
                    style={{ backgroundColor: i < task.difficulty ? color : "rgba(255,255,255,0.12)" }}
                  />
                ))}
                <span className="text-white/50 text-xs ml-1">{difficultyLabel[task.difficulty]}</span>
              </div>
            </div>
            <div className="rounded-xl p-3" style={{ backgroundColor: "rgba(255,255,255,0.03)" }}>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Est. Hours</p>
              <p className="text-white font-semibold text-sm">{task.estimatedHours}h</p>
            </div>
            <div className="rounded-xl p-3" style={{ backgroundColor: "rgba(255,255,255,0.03)" }}>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Risk Score</p>
              <p className="font-semibold text-sm" style={{ color }}>{task.riskScore}/100</p>
            </div>
            <div className="rounded-xl p-3" style={{ backgroundColor: "rgba(255,255,255,0.03)" }}>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Last Update</p>
              <p className="text-white/50 text-sm">{formatLastUpdated(task.lastUpdated)}</p>
            </div>
          </div>

          {/* Progress slider */}
          <div className="mb-4">
            <div className="flex justify-between mb-2">
              <label htmlFor={`progress-${task.id}`} className="text-white/60 text-xs font-semibold">
                Update Progress
              </label>
              <span className="text-xs font-bold" style={{ color }}>{localProgress}%</span>
            </div>
            <input
              ref={sliderRef}
              id={`progress-${task.id}`}
              type="range"
              min={0}
              max={100}
              step={5}
              value={localProgress}
              onChange={handleSliderChange}
              onMouseUp={handleSliderCommit}
              onTouchEnd={handleSliderCommit}
              className="w-full progress-slider"
              style={{ "--thumb-color": color, "--track-fill": color } as React.CSSProperties}
            />
          </div>

          {/* Actions footer */}
          <div className="flex items-center justify-between">
            {isSaving || isUpdating ? (
              <span className="text-white/40 text-xs flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: color }} />
                Saving changes…
              </span>
            ) : (
              <span className="text-white/20 text-xs">Drag slider to update progress</span>
            )}

            {!showDeleteConfirm ? (
              <button
                onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(true); }}
                className="text-white/25 hover:text-red-400 text-xs font-medium transition-colors duration-200 px-2 py-1 rounded"
              >
                Delete
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-white/50 text-xs">Confirm delete?</span>
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
                  className="text-xs px-2.5 py-1 rounded text-red-400 hover:bg-red-400/10 font-semibold transition-colors"
                >
                  Yes, delete
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(false); }}
                  className="text-xs px-2 py-1 rounded text-white/40 hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
