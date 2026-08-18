import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ success: true, message: "Disconnected Gmail" });
  response.cookies.delete("gmail_tokens");
  return response;
}
