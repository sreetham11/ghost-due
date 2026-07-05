"use client";

import React from "react";
import type { GhostStateKey } from "@/lib/types";

interface GhostMascotProps {
  overallState: GhostStateKey;
  className?: string;
}

const expressionByState: Record<GhostStateKey, { eyeScale: number; mouthPath: string; blush: boolean }> = {
  calm: {
    eyeScale: 1,
    mouthPath: "M 38 58 Q 50 68 62 58",
    blush: true,
  },
  uneasy: {
    eyeScale: 1.1,
    mouthPath: "M 38 60 Q 50 65 62 60",
    blush: true,
  },
  warning: {
    eyeScale: 1.2,
    mouthPath: "M 38 62 Q 50 60 62 62",
    blush: false,
  },
  haunted: {
    eyeScale: 1.35,
    mouthPath: "M 38 64 Q 50 58 62 64",
    blush: false,
  },
  critical: {
    eyeScale: 1.5,
    mouthPath: "M 40 66 Q 50 56 60 66",
    blush: false,
  },
};

const stateGlow: Record<GhostStateKey, string> = {
  calm: "#A8E6CF",
  uneasy: "#FFD93D",
  warning: "#FFA96A",
  haunted: "#C3B1E1",
  critical: "#FF8B8B",
};

export function GhostMascot({ overallState, className = "" }: GhostMascotProps) {
  const expr = expressionByState[overallState];
  const glowColor = stateGlow[overallState];

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <div
        className="ghost-mascot"
        style={{
          filter: `drop-shadow(0 0 18px ${glowColor}60)`,
        }}
      >
        <svg
          width="90"
          height="110"
          viewBox="0 0 100 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="ghost-float"
          aria-label={`Ghost mascot — ${overallState} state`}
        >
          {/* Ghost body */}
          <path
            d="M 15 60 Q 15 20 50 20 Q 85 20 85 60 L 85 100 Q 75 92 65 100 Q 57 108 50 100 Q 43 92 35 100 Q 25 108 15 100 Z"
            fill="url(#ghostGradient)"
            opacity="0.95"
          />
          {/* Gradient definition */}
          <defs>
            <radialGradient id="ghostGradient" cx="50%" cy="35%" r="60%">
              <stop offset="0%" stopColor="#E8E0F5" />
              <stop offset="100%" stopColor="#C3B1E1" />
            </radialGradient>
            <radialGradient id="eyeGradient" cx="35%" cy="30%" r="60%">
              <stop offset="0%" stopColor="#4A3F6B" />
              <stop offset="100%" stopColor="#1A1530" />
            </radialGradient>
          </defs>

          {/* Left eye */}
          <g transform={`translate(35, 52) scale(${expr.eyeScale}) translate(-35, -52)`}>
            <ellipse cx="35" cy="52" rx="7" ry="8" fill="url(#eyeGradient)" />
            <ellipse cx="32.5" cy="49" rx="2" ry="2.5" fill="white" opacity="0.8" />
          </g>

          {/* Right eye */}
          <g transform={`translate(65, 52) scale(${expr.eyeScale}) translate(-65, -52)`}>
            <ellipse cx="65" cy="52" rx="7" ry="8" fill="url(#eyeGradient)" />
            <ellipse cx="62.5" cy="49" rx="2" ry="2.5" fill="white" opacity="0.8" />
          </g>

          {/* Mouth */}
          <path
            d={expr.mouthPath}
            stroke="#4A3F6B"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Blush marks (calm/uneasy only) */}
          {expr.blush && (
            <>
              <ellipse cx="27" cy="60" rx="6" ry="3.5" fill="#FFB7C5" opacity="0.45" />
              <ellipse cx="73" cy="60" rx="6" ry="3.5" fill="#FFB7C5" opacity="0.45" />
            </>
          )}

          {/* Subtle shimmer line */}
          <path
            d="M 35 28 Q 45 24 55 26"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.4"
          />
        </svg>
      </div>
      <p className="text-xs text-white/40 tracking-widest uppercase font-medium">
        {overallState === "calm" && "All is well"}
        {overallState === "uneasy" && "Feeling uneasy"}
        {overallState === "warning" && "Watch out"}
        {overallState === "haunted" && "Getting haunted"}
        {overallState === "critical" && "Help needed!"}
      </p>
    </div>
  );
}
