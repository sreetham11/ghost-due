"use client";

import React, { useState } from "react";
import { CBT_STEPS, CBT_CLOSER } from "@/lib/cbtPrompts";
import type { GhostStateKey } from "@/lib/types";

interface ProcrastinationHelperProps {
  taskName: string;
  ghostState: GhostStateKey;
  onClose: () => void;
}

const stateColors: Record<GhostStateKey, string> = {
  calm: "#A8E6CF",
  uneasy: "#FFD93D",
  warning: "#FFA96A",
  haunted: "#C3B1E1",
  critical: "#FF8B8B",
};

export function ProcrastinationHelper({ taskName, ghostState, onClose }: ProcrastinationHelperProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  const color = stateColors[ghostState];
  const totalSteps = CBT_STEPS.length;
  const currentStep = CBT_STEPS[stepIndex];
  const currentAnswer = answers[currentStep?.id ?? ""] ?? "";

  function handleNext() {
    if (stepIndex < totalSteps - 1) {
      setStepIndex((i) => i + 1);
    } else {
      setDone(true);
    }
  }

  function handleBack() {
    if (stepIndex > 0) setStepIndex((i) => i - 1);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.75)", backdropFilter: "blur(10px)" }}
    >
      <div
        className="w-full max-w-md rounded-2xl border p-6"
        style={{
          backgroundColor: "#1C2030",
          borderColor: `${color}40`,
          boxShadow: `0 0 50px ${color}15, 0 20px 60px rgba(0,0,0,0.5)`,
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Procrastination Helper</p>
            <h2 className="text-white font-bold text-lg leading-snug">Why am I stuck?</h2>
            <p className="text-white/40 text-xs mt-0.5 truncate max-w-[240px]">{taskName}</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center text-white/30 hover:text-white hover:bg-white/10 transition-all flex-shrink-0"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {!done ? (
          <>
            {/* Step progress */}
            <div className="flex gap-1 mb-6">
              {CBT_STEPS.map((_, i) => (
                <div
                  key={i}
                  className="h-0.5 flex-1 rounded-full transition-all duration-300"
                  style={{
                    backgroundColor: i <= stepIndex ? color : "rgba(255,255,255,0.08)",
                  }}
                />
              ))}
            </div>

            {/* Question */}
            <div className="mb-5">
              <p className="text-white/30 text-xs mb-2">
                Step {stepIndex + 1} of {totalSteps}
              </p>
              <h3 className="text-white font-semibold text-base leading-relaxed mb-3">
                {currentStep.question}
              </h3>
              <p className="text-white/35 text-xs italic mb-3">{currentStep.hint}</p>
              <textarea
                value={currentAnswer}
                onChange={(e) =>
                  setAnswers((a) => ({ ...a, [currentStep.id]: e.target.value }))
                }
                placeholder={currentStep.placeholder}
                rows={3}
                className="w-full rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 border resize-none focus:outline-none transition-colors"
                style={{
                  backgroundColor: "rgba(255,255,255,0.05)",
                  borderColor: currentAnswer ? `${color}50` : "rgba(255,255,255,0.08)",
                }}
              />
            </div>

            {/* Navigation */}
            <div className="flex gap-3">
              <button
                onClick={handleBack}
                disabled={stepIndex === 0}
                className="px-4 py-2.5 rounded-xl text-sm text-white/40 border border-white/08 hover:bg-white/05 transition-all disabled:opacity-30"
              >
                ← Back
              </button>
              <button
                onClick={handleNext}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
                style={{
                  background: `linear-gradient(135deg, ${color}dd, ${color}99)`,
                  color: "#1A1530",
                  boxShadow: `0 0 14px ${color}40`,
                }}
              >
                {stepIndex === totalSteps - 1 ? "Finish →" : "Next →"}
              </button>
            </div>

            {/* Skip option */}
            <p className="text-center text-white/20 text-xs mt-3">
              You can leave answers blank — just reading helps too.
            </p>
          </>
        ) : (
          /* DONE — closer message */
          <div className="text-center space-y-4">
            <div className="text-4xl">👻</div>
            <h3 className="text-white font-bold text-xl">{CBT_CLOSER.heading}</h3>
            <p className="text-white/60 text-sm leading-relaxed">{CBT_CLOSER.body}</p>
            <p
              className="text-xs italic leading-relaxed px-3 py-2 rounded-xl"
              style={{ color: `${color}cc`, backgroundColor: `${color}10` }}
            >
              {CBT_CLOSER.reminder}
            </p>

            {/* Summary of answers */}
            {Object.entries(answers).some(([, v]) => v.trim()) && (
              <div
                className="text-left rounded-xl p-4 mt-2"
                style={{ backgroundColor: "rgba(255,255,255,0.04)" }}
              >
                <p className="text-white/40 text-xs uppercase tracking-widest mb-3">Your reflections</p>
                {CBT_STEPS.map((step) =>
                  answers[step.id]?.trim() ? (
                    <div key={step.id} className="mb-2">
                      <p className="text-white/30 text-xs">{step.question}</p>
                      <p className="text-white/70 text-xs mt-0.5 font-medium">{answers[step.id]}</p>
                    </div>
                  ) : null
                )}
              </div>
            )}

            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl text-sm font-bold transition-all"
              style={{
                background: `linear-gradient(135deg, ${color}, ${color}aa)`,
                color: "#1A1530",
                boxShadow: `0 0 18px ${color}40`,
              }}
            >
              Let&apos;s do this →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
