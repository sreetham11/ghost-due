"use client";

import React, { useState, useEffect, useRef } from "react";

interface BreakReminderWidgetProps {
  activeSeconds: number;
  onResetFocus: () => void;
}

export function BreakReminderWidget({ activeSeconds, onResetFocus }: React.ComponentProps<"div"> & BreakReminderWidgetProps) {
  const [enabled, setEnabled] = useState(true);
  const [thresholdMinutes, setThresholdMinutes] = useState(60);
  const [snoozeMinutes, setSnoozeMinutes] = useState(15);
  const [showSettings, setShowSettings] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [snoozeCount, setSnoozeCount] = useState(0);

  // Break countdown states
  const [breakSecondsLeft, setBreakSecondsLeft] = useState(0);
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [initialBreakLength, setInitialBreakLength] = useState(5);

  const popoverRef = useRef<HTMLDivElement>(null);

  // Close popover when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setShowSettings(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Check threshold
  const thresholdSeconds = (thresholdMinutes + snoozeCount * snoozeMinutes) * 60;
  useEffect(() => {
    if (enabled && activeSeconds >= thresholdSeconds && !isOnBreak) {
      setShowToast(true);
    } else {
      setShowToast(false);
    }
  }, [activeSeconds, thresholdSeconds, enabled, isOnBreak]);

  // Break timer countdown
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isOnBreak && breakSecondsLeft > 0) {
      interval = setInterval(() => {
        setBreakSecondsLeft((s) => {
          if (s <= 1) {
            setIsOnBreak(false);
            onResetFocus();
            setSnoozeCount(0);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isOnBreak, breakSecondsLeft, onResetFocus]);

  const handleStartBreak = (mins: number) => {
    setInitialBreakLength(mins);
    setBreakSecondsLeft(mins * 60);
    setIsOnBreak(true);
    setShowToast(false);
  };

  const handleSnooze = () => {
    setSnoozeCount((c) => c + 1);
    setShowToast(false);
  };

  const handleSkipBreak = () => {
    onResetFocus();
    setSnoozeCount(0);
    setShowToast(false);
  };

  // Helper formatting
  const formatTimeRemaining = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}m ${secs.toString().padStart(2, "0")}s`;
  };

  const activeFocusMinutes = Math.floor(activeSeconds / 60);

  return (
    <div className="relative inline-block text-left" ref={popoverRef}>
      {/* ─── STATUS TRIGGER INDICATOR ────────────────────────── */}
      {isOnBreak ? (
        <button
          onClick={() => setIsOnBreak(false)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-mint/15 text-mint border border-mint/30 hover:bg-mint/25 transition-all shadow-glow-mint"
          title="Click to end break early"
        >
          <span className="w-2 h-2 rounded-full bg-mint animate-pulse" />
          On Break: {formatTimeRemaining(breakSecondsLeft)}
        </button>
      ) : (
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/04 border border-white/08 hover:bg-white/08 text-white/50 hover:text-white/80 transition-all"
            title={`Focus time: ${activeFocusMinutes}m. Settings`}
          >
            <span className="text-sm">🔔</span>
            {enabled && activeFocusMinutes > 0 && (
              <span className="font-mono text-[10px] bg-lavender/20 text-lavender px-1.5 py-0.5 rounded-full border border-lavender/30">
                {activeFocusMinutes}m
              </span>
            )}
          </button>
        </div>
      )}

      {/* ─── SETTINGS POPOVER ────────────────────────────────── */}
      {showSettings && (
        <div
          className="absolute right-0 mt-2 w-64 rounded-2xl border p-4 shadow-xl z-40 space-y-4 animate-reveal-fade"
          style={{ backgroundColor: "#1C2030", borderColor: "rgba(255,255,255,0.08)" }}
        >
          <div className="flex items-center justify-between pb-2 border-b border-white/06">
            <span className="text-white font-bold text-xs uppercase tracking-wider">Break Reminders</span>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-8 h-4 rounded-full bg-white/10 checked:bg-lavender cursor-pointer appearance-none relative transition-all duration-300 outline-none
                before:content-[''] before:absolute before:h-3 before:w-3 before:left-0.5 before:bottom-0.5 before:bg-white before:rounded-full before:transition-all checked:before:translate-x-4"
            />
          </div>

          {enabled && (
            <>
              {/* Trigger Threshold */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-white/50">
                  <span>Remind every:</span>
                  <span className="font-semibold text-white/80">{thresholdMinutes} min</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={120}
                  step={15}
                  value={thresholdMinutes}
                  onChange={(e) => setThresholdMinutes(Number(e.target.value))}
                  className="w-full progress-slider"
                  style={{ "--thumb-color": "#C3B1E1" } as React.CSSProperties}
                />
              </div>

              {/* Snooze Duration */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-white/50">
                  <span>Snooze duration:</span>
                  <span className="font-semibold text-white/80">{snoozeMinutes} min</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={30}
                  step={5}
                  value={snoozeMinutes}
                  onChange={(e) => setSnoozeMinutes(Number(e.target.value))}
                  className="w-full progress-slider"
                  style={{ "--thumb-color": "#C3B1E1" } as React.CSSProperties}
                />
              </div>

              {/* Quick statistics */}
              <div className="rounded-lg p-2.5 bg-white/03 text-[10px] text-white/40 leading-relaxed">
                Tracks cumulative seconds spent inside deep Focus Sessions.
              </div>
            </>
          )}

          <div className="flex justify-end pt-1">
            <button
              onClick={() => setShowSettings(false)}
              className="text-xs px-2.5 py-1 rounded bg-white/06 text-white/60 hover:text-white transition-all"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ─── NON-BLOCKING TOAST REMINDER ─────────────────────── */}
      {showToast && (
        <div
          className="fixed top-6 right-6 z-50 w-full max-w-sm rounded-2xl border p-4 shadow-xl transition-all duration-300 animate-reveal-fade"
          style={{
            backgroundColor: "#1C2030",
            borderColor: "rgba(255,169,106,0.4)",
            boxShadow: "0 0 30px rgba(255,169,106,0.15), 0 8px 30px rgba(0,0,0,0.4)",
          }}
          role="alert"
          aria-live="polite"
        >
          <div className="flex items-start gap-3">
            <span className="text-2xl mt-0.5">⚠️</span>
            <div className="flex-1 min-w-0">
              <p className="text-white font-bold text-sm">Time for a break?</p>
              <p className="text-white/50 text-xs mt-0.5 leading-relaxed">
                You have been focusing continuously for {activeFocusMinutes} minutes. Step away to keep your mind fresh.
              </p>

              {/* Break options */}
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => handleStartBreak(5)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-mint bg-mint/10 border border-mint/20 hover:bg-mint/20 transition-all"
                >
                  5m Break
                </button>
                <button
                  onClick={() => handleStartBreak(15)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-mint bg-mint/10 border border-mint/20 hover:bg-mint/20 transition-all"
                >
                  15m Break
                </button>
                <button
                  onClick={handleSnooze}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white/60 bg-white/05 border border-white/08 hover:bg-white/10 transition-all"
                >
                  Snooze {snoozeMinutes}m
                </button>
              </div>
            </div>
            <button
              onClick={handleSkipBreak}
              className="text-white/20 hover:text-white/60 transition-colors text-xs flex-shrink-0"
              aria-label="Dismiss and reset timer"
            >
              Skip
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
