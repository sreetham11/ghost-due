"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import type { Task, GhostStateKey } from "@/lib/types";
import { GhostStateBadge } from "./GhostStateBadge";

interface FocusSessionProps {
  task: Task;
  onClose: () => void;
  onSessionEnd: (taskId: string, finished: boolean) => void;
  onTick?: () => void;
}

const stateColors: Record<GhostStateKey, string> = {
  calm: "#A8E6CF",
  uneasy: "#FFD93D",
  warning: "#FFA96A",
  haunted: "#C3B1E1",
  critical: "#FF8B8B",
};

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

type SessionPhase = "setup" | "running" | "paused";

export function FocusSession({ task, onClose, onSessionEnd, onTick }: FocusSessionProps) {
  const [phase, setPhase] = useState<SessionPhase>("setup");
  const [selectedMinutes, setSelectedMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const color = stateColors[task.ghostState];

  const handleAdjustTime = (amount: number) => {
    setSelectedMinutes((prev) => {
      const next = Math.max(5, Math.min(120, prev + amount));
      setSecondsLeft(next * 60);
      setTotalSeconds(next * 60);
      return next;
    });
  };

  const startSession = useCallback(() => {
    const total = selectedMinutes * 60;
    setTotalSeconds(total);
    setSecondsLeft(total);
    setPhase("running");
  }, [selectedMinutes]);

  const pauseSession = useCallback(() => {
    setPhase("paused");
  }, []);

  const resumeSession = useCallback(() => {
    setPhase("running");
  }, []);

  const endEarly = useCallback(() => {
    // Notify parent that the session ended early
    onSessionEnd(task.id, false);
  }, [task.id, onSessionEnd]);

  // Countdown timer logic
  useEffect(() => {
    if (phase === "running") {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            // Completed naturally
            onSessionEnd(task.id, true);
            return 0;
          }
          if (onTick) onTick();
          return s - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [phase, task.id, onSessionEnd, onTick]);

  // Update document title
  useEffect(() => {
    if (phase === "running") {
      document.title = `⏱ ${formatTime(secondsLeft)} — ${task.name}`;
    } else if (phase === "paused") {
      document.title = `⏸ Paused — ${task.name}`;
    } else {
      document.title = "Ghost Due";
    }
    return () => {
      document.title = "Ghost Due";
    };
  }, [phase, secondsLeft, task.name]);

  const elapsed = totalSeconds - secondsLeft;
  const progressRatio = totalSeconds > 0 ? elapsed / totalSeconds : 0;
  const circumference = 2 * Math.PI * 90; // radius = 90

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 select-none animate-reveal-fade"
      style={{ backgroundColor: "#0A0C12" }} // Pure blackout background takeover
    >
      {/* Soft color glow from the task's Ghost State */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle 350px at 50% 50%, ${color}0b, transparent)`,
        }}
      />

      <div className="relative z-10 w-full max-w-md text-center flex flex-col items-center justify-between h-[75vh]">
        {/* Header Section */}
        <div className="space-y-3">
          <p className="text-white/20 text-xs uppercase tracking-widest font-semibold">
            {phase === "setup" ? "Focus Session Setup" : phase === "paused" ? "Session Paused" : "🎯 Deep Focus"}
          </p>
          <h2 className="text-white font-bold text-3xl tracking-tight max-w-sm mx-auto leading-snug">
            {task.name}
          </h2>
          <div className="flex justify-center">
            <GhostStateBadge state={task.ghostState} size="sm" />
          </div>
        </div>

        {/* Middle Timer Section */}
        <div className="relative my-8">
          {/* Circular Countdown Progress */}
          <div className="relative w-60 h-60 mx-auto">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
              {/* Back Circle Track */}
              <circle
                cx="100"
                cy="100"
                r="90"
                fill="none"
                stroke="rgba(255,255,255,0.03)"
                strokeWidth="5"
              />
              {/* Active Progress Circle */}
              {phase !== "setup" && (
                <circle
                  cx="100"
                  cy="100"
                  r="90"
                  fill="none"
                  stroke={color}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - progressRatio)}
                  style={{
                    transition: "stroke-dashoffset 1s linear",
                    filter: `drop-shadow(0 0 8px ${color}80)`,
                  }}
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-white font-bold text-5xl tracking-tight tabular-nums">
                {formatTime(secondsLeft)}
              </span>
              <span className="text-white/20 text-xs mt-1 uppercase tracking-wider">
                {phase === "setup" ? "set time" : phase === "paused" ? "paused" : "remaining"}
              </span>
            </div>
          </div>

          {/* Setup Time Adjusters */}
          {phase === "setup" && (
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                type="button"
                onClick={() => handleAdjustTime(-5)}
                className="w-12 h-10 rounded-xl border border-white/10 bg-white/03 text-white/60 font-semibold hover:bg-white/08 hover:text-white transition-all text-sm"
                title="Decrease time by 5 minutes"
              >
                -5m
              </button>
              <span className="text-white/40 text-xs uppercase tracking-wider font-semibold">
                {selectedMinutes} Minutes
              </span>
              <button
                type="button"
                onClick={() => handleAdjustTime(5)}
                className="w-12 h-10 rounded-xl border border-white/10 bg-white/03 text-white/60 font-semibold hover:bg-white/08 hover:text-white transition-all text-sm"
                title="Increase time by 5 minutes"
              >
                +5m
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions Section */}
        <div className="w-full space-y-6">
          {phase === "setup" ? (
            <button
              onClick={startSession}
              className="w-full py-4 rounded-2xl text-base font-bold transition-all duration-300 transform active:scale-95"
              style={{
                background: `linear-gradient(135deg, ${color}, ${color}aa)`,
                color: "#0A0C12",
                boxShadow: `0 0 24px ${color}40`,
              }}
            >
              Start Focusing 👻
            </button>
          ) : (
            <div className="flex justify-center gap-3">
              {phase === "running" ? (
                <button
                  onClick={pauseSession}
                  className="px-8 py-3.5 rounded-xl text-sm font-semibold border border-white/15 text-white/80 hover:bg-white/05 active:scale-95 transition-all"
                >
                  ⏸ Pause Session
                </button>
              ) : (
                <button
                  onClick={resumeSession}
                  className="px-8 py-3.5 rounded-xl text-sm font-bold active:scale-95 transition-all"
                  style={{
                    background: `linear-gradient(135deg, ${color}, ${color}aa)`,
                    color: "#0A0C12",
                  }}
                >
                  ▶ Resume Session
                </button>
              )}
            </div>
          )}

          {/* Give Up / Exit */}
          <div>
            <button
              onClick={phase === "setup" ? onClose : endEarly}
              className="text-xs text-white/20 hover:text-red-400 underline underline-offset-4 decoration-dotted transition-colors hover:decoration-solid"
            >
              {phase === "setup" ? "Go Back" : "Give Up / End Session Early"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
