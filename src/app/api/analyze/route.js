import { NextResponse } from "next/server";
import { getGeminiResponse } from "@/lib/gemini";

export async function POST(request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: "Email content required" }, { status: 400 });
    }

    const prompt = `Analyze this email for a busy doctor and provide a structured analysis.

EMAIL:
From: ${email.from}
Subject: ${email.subject}
Body: ${email.body || email.preview}

Respond in this exact JSON format (no markdown, just raw JSON):
{
  "priority": "urgent|important|low",
  "category": "Patient Care|Research|Investment|Scheduling|Compliance|Personal|Media",
  "summary": "One-sentence summary of what this email is about",
  "suggestedAction": "What the doctor should do about this",
  "extractedTasks": [
    {
      "title": "Specific actionable task",
      "dueDate": "When it needs to be done",
      "priority": "urgent|important|low"
    }
  ],
  "canBeAutomated": true/false,
  "automationNote": "If automatable, what the AI could handle autonomously",
  "responseNeeded": true/false,
  "draftResponse": "If a response is needed, draft a brief professional reply"
}`;

    const systemInstruction = `You are an AI Chief of Staff analyzing emails for a busy medical doctor. 
You must respond ONLY with valid JSON, no markdown formatting, no code blocks, just raw JSON.
Be practical and action-oriented. The doctor has limited time.
Always prioritize patient care emails as urgent.
For business/investment emails, focus on deadlines and decision points.
For scheduling conflicts, suggest concrete solutions.`;

    const response = await getGeminiResponse(prompt, systemInstruction);
    
    // Parse the JSON response, handling potential markdown wrapping
    let analysis;
    try {
      // Try direct parse first
      analysis = JSON.parse(response);
    } catch {
      // Try extracting JSON from markdown code blocks
      const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/) || 
                       response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysis = JSON.parse(jsonMatch[1] || jsonMatch[0]);
      } else {
        throw new Error("Could not parse AI response");
      }
    }

    return NextResponse.json({ analysis, emailId: email.id });
  } catch (error) {
    console.error("Analysis error:", error);
    
    // Fallback analysis
    return NextResponse.json({
      analysis: {
        priority: "important",
        category: "General",
        summary: "Email requires your attention",
        suggestedAction: "Review and respond at your earliest convenience",
        extractedTasks: [],
        canBeAutomated: false,
        automationNote: "",
        responseNeeded: true,
        draftResponse: "Thank you for your email. I will review this shortly.",
      },
      emailId: null,
      fallback: true,
    });
  }
}
