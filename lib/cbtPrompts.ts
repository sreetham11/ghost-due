// ============================================================
// Ghost Due — CBT Procrastination Helper
//
// Pre-written, static CBT-style prompts. No API needed.
// These are proven psychological techniques for getting
// unstuck — more reliable than AI for this specific use case.
// ============================================================

export interface CBTStep {
  id: string;
  question: string;
  placeholder: string;
  hint: string;
}

export const CBT_STEPS: CBTStep[] = [
  {
    id: "feeling",
    question: "What's the feeling when you think about starting this task?",
    placeholder: "e.g. overwhelmed, bored, anxious, confused…",
    hint: "Naming the feeling is the first step — there's no wrong answer here.",
  },
  {
    id: "smallest_step",
    question: "What's the smallest possible first action you could take in the next 5 minutes?",
    placeholder: "e.g. open the document, write one sentence, read the first page…",
    hint: "Not 'finish the task' — just the tiniest possible start. That's all.",
  },
  {
    id: "hardest_part",
    question: "What part of this task feels hardest or most unclear right now?",
    placeholder: "e.g. don't know where to start, scared of getting it wrong…",
    hint: "Clarity about what's blocking you is more powerful than motivation.",
  },
  {
    id: "good_enough",
    question: "What would 'good enough for today' look like — not perfect, just done for now?",
    placeholder: "e.g. a rough outline, 200 words, first draft of one section…",
    hint: "Good enough today beats perfect never. Progress, not perfection.",
  },
  {
    id: "commitment",
    question: "Can you commit to just your smallest first step — right now, before closing this?",
    placeholder: "e.g. Yes, I'll open the document right now",
    hint: "Writing it down makes you 2-3× more likely to follow through.",
  },
];

export const CBT_CLOSER = {
  heading: "You've got this 👻",
  body: "You've taken the hardest step — thinking it through. Now: do just that one small first thing you wrote down. The Ghost State will update as you make progress.",
  reminder: "Remember: Ghost Due tracks risk, not your worth. Starting is always the right move.",
};
