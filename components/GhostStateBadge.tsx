"use client";

import React from "react";
import { GHOST_STATES } from "@/lib/types";
import type { GhostStateKey } from "@/lib/types";

interface GhostStateBadgeProps {
  state: GhostStateKey;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "px-2 py-0.5 text-xs gap-1",
  md: "px-3 py-1 text-sm gap-1.5",
  lg: "px-4 py-1.5 text-base gap-2",
};

const ghostIconByState: Record<GhostStateKey, React.ReactNode> = {
  calm: (
    <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
      <path d="M2 5Q2 1 6 1Q10 1 10 5L10 13Q8.5 12 7 13Q6.3 13.8 6 13Q5.7 13.8 5 13Q3.5 12 2 13Z" />
      <circle cx="4.2" cy="5.5" r="1" fill="rgba(0,0,0,0.4)" />
      <circle cx="7.8" cy="5.5" r="1" fill="rgba(0,0,0,0.4)" />
      <path d="M4.2 7.5 Q6 9 7.8 7.5" stroke="rgba(0,0,0,0.4)" strokeWidth="0.8" fill="none" strokeLinecap="round" />
    </svg>
  ),
  uneasy: (
    <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
      <path d="M2 5Q2 1 6 1Q10 1 10 5L10 13Q8.5 12 7 13Q6.3 13.8 6 13Q5.7 13.8 5 13Q3.5 12 2 13Z" />
      <circle cx="4.2" cy="5.5" r="1.2" fill="rgba(0,0,0,0.4)" />
      <circle cx="7.8" cy="5.5" r="1.2" fill="rgba(0,0,0,0.4)" />
      <path d="M4.2 8 Q6 7 7.8 8" stroke="rgba(0,0,0,0.4)" strokeWidth="0.8" fill="none" strokeLinecap="round" />
    </svg>
  ),
  warning: (
    <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
      <path d="M2 5Q2 1 6 1Q10 1 10 5L10 13Q8.5 12 7 13Q6.3 13.8 6 13Q5.7 13.8 5 13Q3.5 12 2 13Z" />
      <circle cx="4.2" cy="5.2" r="1.4" fill="rgba(0,0,0,0.5)" />
      <circle cx="7.8" cy="5.2" r="1.4" fill="rgba(0,0,0,0.5)" />
      <path d="M4.5 8.5 Q6 7.2 7.5 8.5" stroke="rgba(0,0,0,0.5)" strokeWidth="0.9" fill="none" strokeLinecap="round" />
    </svg>
  ),
  haunted: (
    <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
      <path d="M2 5Q2 1 6 1Q10 1 10 5L10 13Q8.5 12 7 13Q6.3 13.8 6 13Q5.7 13.8 5 13Q3.5 12 2 13Z" />
      <circle cx="4.2" cy="5" r="1.6" fill="rgba(0,0,0,0.55)" />
      <circle cx="7.8" cy="5" r="1.6" fill="rgba(0,0,0,0.55)" />
      <path d="M4.5 9 Q6 7 7.5 9" stroke="rgba(0,0,0,0.5)" strokeWidth="1" fill="none" strokeLinecap="round" />
    </svg>
  ),
  critical: (
    <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
      <path d="M2 5Q2 1 6 1Q10 1 10 5L10 13Q8.5 12 7 13Q6.3 13.8 6 13Q5.7 13.8 5 13Q3.5 12 2 13Z" />
      <circle cx="4" cy="4.8" r="1.8" fill="rgba(0,0,0,0.6)" />
      <circle cx="8" cy="4.8" r="1.8" fill="rgba(0,0,0,0.6)" />
      <path d="M4.5 9.5 Q6 6.5 7.5 9.5" stroke="rgba(0,0,0,0.55)" strokeWidth="1" fill="none" strokeLinecap="round" />
    </svg>
  ),
};

export function GhostStateBadge({ state, size = "md" }: GhostStateBadgeProps) {
  const config = GHOST_STATES[state];

  const colorMap: Record<GhostStateKey, { text: string; bg: string; border: string; glow: string }> = {
    calm: { text: "#A8E6CF", bg: "rgba(168,230,207,0.12)", border: "rgba(168,230,207,0.35)", glow: "rgba(168,230,207,0.3)" },
    uneasy: { text: "#FFD93D", bg: "rgba(255,217,61,0.12)", border: "rgba(255,217,61,0.35)", glow: "rgba(255,217,61,0.3)" },
    warning: { text: "#FFA96A", bg: "rgba(255,169,106,0.12)", border: "rgba(255,169,106,0.35)", glow: "rgba(255,169,106,0.3)" },
    haunted: { text: "#C3B1E1", bg: "rgba(195,177,225,0.12)", border: "rgba(195,177,225,0.35)", glow: "rgba(195,177,225,0.3)" },
    critical: { text: "#FF8B8B", bg: "rgba(255,139,139,0.12)", border: "rgba(255,139,139,0.35)", glow: "rgba(255,139,139,0.3)" },
  };

  const colors = colorMap[state];

  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold border transition-all duration-300 ${sizeClasses[size]}`}
      style={{
        color: colors.text,
        backgroundColor: colors.bg,
        borderColor: colors.border,
        boxShadow: `0 0 10px ${colors.glow}`,
      }}
    >
      <span style={{ color: colors.text }}>{ghostIconByState[state]}</span>
      {config.label}
    </span>
  );
}
