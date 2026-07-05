"use client";

import React, { useEffect, useState } from "react";
import type { GhostStateKey } from "@/lib/types";

interface ToastNotificationProps {
  taskName: string;
  fromState: GhostStateKey;
  toState: GhostStateKey;
  onDismiss: () => void;
}

const stateColors: Record<GhostStateKey, string> = {
  calm: "#A8E6CF",
  uneasy: "#FFD93D",
  warning: "#FFA96A",
  haunted: "#C3B1E1",
  critical: "#FF8B8B",
};

const stateEmoji: Record<GhostStateKey, string> = {
  calm: "😌",
  uneasy: "😟",
  warning: "😬",
  haunted: "😰",
  critical: "🚨",
};

export function ToastNotification({ taskName, fromState, toState, onDismiss }: ToastNotificationProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Animate in
    const showTimer = setTimeout(() => setVisible(true), 50);
    // Auto-dismiss after 6s
    const dismissTimer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 300);
    }, 6000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(dismissTimer);
    };
  }, [onDismiss]);

  const color = stateColors[toState];

  return (
    <div
      className="fixed bottom-6 right-6 z-50 max-w-sm w-full rounded-2xl border p-4 transition-all duration-300"
      style={{
        backgroundColor: "#1C2030",
        borderColor: `${color}50`,
        boxShadow: `0 0 30px ${color}30, 0 8px 30px rgba(0,0,0,0.4)`,
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0) scale(1)" : "translateY(16px) scale(0.95)",
      }}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-base"
          style={{ backgroundColor: `${color}20` }}
        >
          {stateEmoji[toState]}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm">Ghost State Escalated</p>
          <p className="text-white/60 text-xs mt-0.5 leading-relaxed">
            <span className="font-medium text-white/80">&ldquo;{taskName}&rdquo;</span> moved from{" "}
            <span style={{ color: stateColors[fromState] }} className="font-semibold capitalize">{fromState}</span>
            {" → "}
            <span style={{ color }} className="font-semibold capitalize">{toState}</span>
          </p>
          <p className="text-white/35 text-xs mt-1 italic">
            Consider opening this task and updating your progress.
          </p>
        </div>
        <button
          onClick={() => { setVisible(false); setTimeout(onDismiss, 300); }}
          className="text-white/30 hover:text-white/70 transition-colors ml-1 flex-shrink-0"
          aria-label="Dismiss notification"
        >
          ✕
        </button>
      </div>

      {/* Progress bar that depletes over 6s */}
      <div className="mt-3 h-0.5 rounded-full overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.08)" }}>
        <div
          className="h-full rounded-full"
          style={{
            backgroundColor: color,
            animation: "toast-drain 6s linear forwards",
          }}
        />
      </div>
    </div>
  );
}
