import { NextResponse } from "next/server";
import { updateTask, deleteTask, getTask } from "@/lib/store";
import { generateExplanation } from "@/lib/explanation";
import type { UpdateTaskInput } from "@/lib/types";

// PATCH /api/tasks/[id] — update progress, name, deadline, etc.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const input: UpdateTaskInput = {};
    if (body.progressPercent !== undefined) input.progressPercent = Number(body.progressPercent);
    if (body.name !== undefined) input.name = body.name;
    if (body.deadline !== undefined) input.deadline = body.deadline;
    if (body.difficulty !== undefined) input.difficulty = body.difficulty;
    if (body.estimatedHours !== undefined) input.estimatedHours = Number(body.estimatedHours);

    const updated = await updateTask(id, input);
    if (!updated) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Re-generate AI explanation directly inside serverless context after update
    try {
      const explanation = await generateExplanation(updated);
      const withExplanation = await updateTask(id, { aiExplanation: explanation } as UpdateTaskInput & { aiExplanation: string });
      if (withExplanation) return NextResponse.json(withExplanation);
    } catch (err) {
      console.warn("Direct explanation generation failed on update:", err);
      // Return without explanation if Gemini fails
    }

    return NextResponse.json(updated);
  } catch (err) {
    console.error("PATCH /api/tasks/[id] error:", err);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}

// DELETE /api/tasks/[id] — remove a task
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const deleted = await deleteTask(id);
    if (!deleted) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/tasks/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 });
  }
}

// GET /api/tasks/[id] — get a single task
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const task = await getTask(id);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json(task);
  } catch (err) {
    console.error("GET /api/tasks/[id] error:", err);
    return NextResponse.json({ error: "Failed to fetch task" }, { status: 500 });
  }
}
