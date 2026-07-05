"use client";

import React, { useEffect, useState } from "react";

interface BreakReminderProps {
  sessionMinutes: number;
  onDismiss: () => void;
}

export function BreakReminder({ sessionMinutes, onDismiss }: BreakReminderProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(t);
  }, []);

  const dismiss = () => {
    setVisible(false);
    setTimeout(onDismiss, 300);
  };

  return (
    <div
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4 transition-all duration-300"
      style={{
        opacity: visible ? 1 : 0,
        transform: `translateX(-50%) translateY(${visible ? "0" : "-12px"})`,
      }}
      role="status"
      aria-live="polite"
    >
      <div
        className="rounded-2xl border px-5 py-4 flex items-center gap-4"
        style={{
          backgroundColor: "#1C2030",
          borderColor: "rgba(168,230,207,0.3)",
          boxShadow: "0 0 30px rgba(168,230,207,0.12), 0 8px 30px rgba(0,0,0,0.4)",
        }}
      >
        <span className="text-2xl flex-shrink-0">🌿</span>
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm">Nice work — take a breath</p>
          <p className="text-white/50 text-xs mt-0.5 leading-relaxed">
            You just focused for {sessionMinutes} min. A short break before the next task helps you retain more.
          </p>
        </div>
        <button
          onClick={dismiss}
          className="text-white/25 hover:text-white/70 transition-colors flex-shrink-0"
          aria-label="Dismiss break reminder"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
