"use client";

import React, { useState, useEffect } from "react";

interface WeeklyReflectionProps {
  onClose: () => void;
}

interface WeeklyData {
  tasksCompleted: number;
  tasksImproved: number;
  aiSummary: string;
  taskBreakdown: { name: string; finalState: string; completedAt?: string }[];
}

const stateColors: Record<string, string> = {
  calm: "#A8E6CF",
  uneasy: "#FFD93D",
  warning: "#FFA96A",
  haunted: "#C3B1E1",
  critical: "#FF8B8B",
};

export function WeeklyReflection({ onClose }: WeeklyReflectionProps) {
  const [data, setData] = useState<WeeklyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/weekly")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.75)", backdropFilter: "blur(10px)" }}
    >
      <div
        className="w-full max-w-md rounded-2xl border overflow-hidden"
        style={{
          backgroundColor: "#1C2030",
          borderColor: "rgba(195,177,225,0.3)",
          boxShadow: "0 0 60px rgba(195,177,225,0.1), 0 20px 60px rgba(0,0,0,0.5)",
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-5 border-b flex items-center justify-between"
          style={{ borderColor: "rgba(255,255,255,0.06)" }}
        >
          <div>
            <h2 className="text-white font-bold text-xl">Weekly Reflection</h2>
            <p className="text-white/40 text-xs mt-0.5">Last 7 days of Ghost Due</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center text-white/30 hover:text-white hover:bg-white/10 transition-all"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {loading && (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl animate-pulse" style={{ backgroundColor: "rgba(255,255,255,0.05)" }} />
              ))}
            </div>
          )}

          {error && (
            <p className="text-white/40 text-sm text-center py-4">
              Couldn&apos;t load weekly data. Check your connection and try again.
            </p>
          )}

          {data && (
            <>
              {/* Stat cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl p-4" style={{ backgroundColor: "rgba(168,230,207,0.08)", border: "1px solid rgba(168,230,207,0.2)" }}>
                  <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Completed</p>
                  <p className="text-3xl font-bold" style={{ color: "#A8E6CF" }}>{data.tasksCompleted}</p>
                  <p className="text-white/30 text-xs mt-0.5">tasks finished</p>
                </div>
                <div className="rounded-xl p-4" style={{ backgroundColor: "rgba(195,177,225,0.08)", border: "1px solid rgba(195,177,225,0.2)" }}>
                  <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Improved</p>
                  <p className="text-3xl font-bold" style={{ color: "#C3B1E1" }}>{data.tasksImproved}</p>
                  <p className="text-white/30 text-xs mt-0.5">risk reduced</p>
                </div>
              </div>

              {/* AI Summary */}
              {data.aiSummary && (
                <div
                  className="rounded-xl p-4"
                  style={{ backgroundColor: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs">✨</span>
                    <p className="text-white/50 text-xs uppercase tracking-widest font-medium">AI Weekly Summary</p>
                  </div>
                  <p className="text-white/70 text-sm leading-relaxed italic">{data.aiSummary}</p>
                  <p className="text-white/20 text-xs mt-2">
                    Powered by Gemini · not academic advice
                  </p>
                </div>
              )}

              {/* Completed task breakdown */}
              {data.taskBreakdown.length > 0 && (
                <div>
                  <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Completed This Week</p>
                  <div className="space-y-2">
                    {data.taskBreakdown.map((t, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 py-2 px-3 rounded-xl"
                        style={{ backgroundColor: "rgba(255,255,255,0.03)" }}
                      >
                        <div
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{
                            backgroundColor: stateColors[t.finalState] ?? "#fff",
                            boxShadow: `0 0 4px ${stateColors[t.finalState] ?? "#fff"}`,
                          }}
                        />
                        <p className="text-white/70 text-sm flex-1 truncate">{t.name}</p>
                        <span
                          className="text-xs capitalize px-1.5 py-0.5 rounded-full"
                          style={{
                            color: stateColors[t.finalState] ?? "#fff",
                            backgroundColor: `${stateColors[t.finalState] ?? "#fff"}15`,
                          }}
                        >
                          {t.finalState}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.tasksCompleted === 0 && data.tasksImproved === 0 && (
                <div className="text-center py-4">
                  <p className="text-3xl mb-2">👻</p>
                  <p className="text-white/50 text-sm">No completions this week yet.</p>
                  <p className="text-white/30 text-xs mt-1">Start a Focus Session to begin building momentum.</p>
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-6 pb-5">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl text-sm font-medium text-white/50 hover:text-white border border-white/08 hover:bg-white/05 transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
