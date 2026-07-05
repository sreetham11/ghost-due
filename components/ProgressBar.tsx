"use client";

import React from "react";
import type { GhostStateKey } from "@/lib/types";

interface ProgressBarProps {
  percent: number;
  state: GhostStateKey;
  animated?: boolean;
  className?: string;
}

const barColors: Record<GhostStateKey, string> = {
  calm: "#A8E6CF",
  uneasy: "#FFD93D",
  warning: "#FFA96A",
  haunted: "#C3B1E1",
  critical: "#FF8B8B",
};

export function ProgressBar({ percent, state, animated = true, className = "" }: ProgressBarProps) {
  const color = barColors[state];
  const clampedPercent = Math.min(100, Math.max(0, percent));

  return (
    <div
      className={`w-full h-1.5 rounded-full overflow-hidden ${className}`}
      style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
      role="progressbar"
      aria-valuenow={clampedPercent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Progress: ${clampedPercent}%`}
    >
      <div
        className="h-full rounded-full"
        style={{
          width: `${clampedPercent}%`,
          backgroundColor: color,
          boxShadow: `0 0 8px ${color}80`,
          transition: animated ? "width 0.6s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.4s ease" : "none",
        }}
      />
    </div>
  );
}
