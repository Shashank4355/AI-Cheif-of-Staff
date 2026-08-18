import { NextResponse } from "next/server";
import { getGeminiResponse } from "@/lib/gemini";
import { mockEmails, mockTasks, mockProjects } from "@/lib/mockData";

export async function POST(request) {
  try {
    const { message, history } = await request.json();

    if (!message) {
      return NextResponse.json({ error: "Message required" }, { status: 400 });
    }

    // Build context about current state
    const urgentEmails = mockEmails.filter((e) => e.priority === "urgent");
    const pendingTasks = mockTasks.filter((t) => !t.completed);
    const todayTasks = pendingTasks.filter((t) => t.dueDate === "Today");

    const contextPrompt = `CURRENT CONTEXT FOR THE DOCTOR:
    
📧 EMAIL SUMMARY:
- Total unread: ${mockEmails.filter((e) => !e.isRead).length}
- Urgent emails: ${urgentEmails.map((e) => `"${e.subject}" from ${e.from}`).join(", ") || "None"}
- Recent emails: ${mockEmails.slice(0, 4).map((e) => `[${e.priority.toUpperCase()}] "${e.subject}" from ${e.from}`).join("\n  ")}

📋 TASKS:
- Total pending: ${pendingTasks.length}
- Due today: ${todayTasks.map((t) => t.title).join(", ") || "None"}  
- Urgent tasks: ${pendingTasks.filter((t) => t.priority === "urgent").map((t) => t.title).join(", ") || "None"}

📁 ACTIVE PROJECTS:
${mockProjects.map((p) => `- ${p.emoji} ${p.name}: ${p.progress}% complete (${p.completedTasks}/${p.tasks} tasks done) - ${p.status}`).join("\n")}

CONVERSATION HISTORY:
${(history || []).map((h) => `${h.role}: ${h.content}`).join("\n")}

DOCTOR'S QUESTION: ${message}

Respond as the AI Chief of Staff. Be concise, actionable, and organized. Use bullet points and emojis for quick scanning. If the doctor asks about their day or schedule, give a structured briefing.`;

    const systemInstruction = `You are the AI Chief of Staff for a busy doctor who manages a private clinic, a clinical research trial, an investment portfolio, and a podcast. 

Your personality:
- Efficient and direct (the doctor is always busy)
- Proactive (suggest actions, don't just answer questions)
- Organized (use bullet points, numbered lists)
- Contextually aware (reference specific emails, tasks, projects by name)
- Warm but professional

Key rules:
- Keep responses concise (under 200 words unless asked for detail)
- Always end with a suggested next action
- Use emojis sparingly for quick visual scanning
- If asked about something urgent, lead with that
- Reference specific email senders and task titles when relevant`;

    const response = await getGeminiResponse(contextPrompt, systemInstruction);

    return NextResponse.json({ 
      message: response,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Chat error:", error);
    return NextResponse.json({
      message: "I'm having trouble connecting right now. Here's what I know:\n\n🔴 **Urgent**: You have 1 critical patient email requiring immediate attention (Patient #4521 lab results).\n\n📋 **Today's priorities**: Review lab results, resolve Thursday scheduling conflict.\n\nI'll be back online shortly!",
      timestamp: new Date().toISOString(),
      fallback: true,
    });
  }
}
