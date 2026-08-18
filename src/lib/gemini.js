import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey);

export async function getGeminiResponse(prompt, systemInstruction) {
  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-3.6-flash",
      systemInstruction: systemInstruction || getDefaultSystemInstruction(),
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text();
  } catch (error) {
    console.error("Gemini API error:", error);
    throw error;
  }
}

export async function getGeminiStreamResponse(prompt, systemInstruction) {
  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-3.6-flash",
      systemInstruction: systemInstruction || getDefaultSystemInstruction(),
    });

    const result = await model.generateContentStream(prompt);
    return result.stream;
  } catch (error) {
    console.error("Gemini streaming error:", error);
    throw error;
  }
}

function getDefaultSystemInstruction() {
  return `You are an AI Chief of Staff for a busy medical doctor who manages multiple side projects. Your role is to:

1. Triage and prioritize communications
2. Extract actionable tasks from emails and messages
3. Provide concise, actionable briefings
4. Help manage multiple projects (clinical practice, research trials, investments, media appearances)
5. Be proactive about scheduling conflicts and deadlines

Your communication style should be:
- Concise and direct (the doctor is busy)
- Professional but friendly
- Action-oriented (always suggest next steps)
- Context-aware (reference relevant projects and priorities)

You understand medical terminology and healthcare workflows. You know the doctor's priorities:
1. Patient care (always #1)
2. Active research trials
3. Business/investment decisions
4. Media & personal projects`;
}
