import { NextResponse } from "next/server";
import { mockTasks } from "@/lib/mockData";

// In-memory task store (resets on server restart — prototype scope)
let tasks = [...mockTasks];

export async function GET() {
  return NextResponse.json({ tasks });
}

export async function POST(request) {
  try {
    const { task } = await request.json();
    const newTask = {
      id: `t${Date.now()}`,
      ...task,
      completed: false,
    };
    tasks.unshift(newTask);
    return NextResponse.json({ task: newTask });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create task" }, { status: 400 });
  }
}

export async function PATCH(request) {
  try {
    const { id, updates } = await request.json();
    tasks = tasks.map((t) => (t.id === id ? { ...t, ...updates } : t));
    const updated = tasks.find((t) => t.id === id);
    return NextResponse.json({ task: updated });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update task" }, { status: 400 });
  }
}
