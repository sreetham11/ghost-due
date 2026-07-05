import { NextResponse } from "next/server";
import { getAllTasks, createTask, updateTask } from "@/lib/store";
import { generateExplanation } from "@/lib/explanation";
import type { CreateTaskInput } from "@/lib/types";

// GET /api/tasks — return all tasks sorted by urgency
export async function GET() {
  try {
    const tasks = await getAllTasks();
    return NextResponse.json(tasks);
  } catch (err) {
    console.error("GET /api/tasks error:", err);
    return NextResponse.json({ error: "Failed to load tasks" }, { status: 500 });
  }
}

// POST /api/tasks — create a new task
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input: CreateTaskInput = {
      name: body.name,
      deadline: body.deadline,
      difficulty: body.difficulty,
      estimatedHours: Number(body.estimatedHours),
      progressPercent: Number(body.progressPercent ?? 0),
    };

    // Basic validation
    if (!input.name?.trim()) {
      return NextResponse.json({ error: "Task name is required" }, { status: 400 });
    }
    if (!input.deadline) {
      return NextResponse.json({ error: "Deadline is required" }, { status: 400 });
    }
    if (![1, 2, 3, 4, 5].includes(input.difficulty)) {
      return NextResponse.json({ error: "Difficulty must be 1–5" }, { status: 400 });
    }

    const task = await createTask(input);

    // Call explanation generator directly (no internal localhost fetch needed!)
    try {
      const explanation = await generateExplanation(task);
      // Update task with explanation
      await updateTask(task.id, { aiExplanation: explanation });
      task.aiExplanation = explanation;
    } catch (err) {
      console.warn("Direct explanation generation failed:", err);
      // Non-fatal — explanation will show as empty
    }

    return NextResponse.json(task, { status: 201 });
  } catch (err) {
    console.error("POST /api/tasks error:", err);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}
