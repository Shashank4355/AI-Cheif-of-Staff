import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { mockEmails } from "@/lib/mockData";
import { fetchUserGmailMessages } from "@/lib/googleAuth";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const forceMode = searchParams.get("mode");

  if (forceMode === "demo") {
    return NextResponse.json({
      source: "demo",
      emails: mockEmails,
      connected: false,
    });
  }

  const cookieStore = await cookies();
  const tokensCookie = cookieStore.get("gmail_tokens");

  if (tokensCookie && tokensCookie.value) {
    try {
      const tokens = JSON.parse(tokensCookie.value);
      const liveEmails = await fetchUserGmailMessages(tokens, 10);

      if (liveEmails && liveEmails.length > 0) {
        return NextResponse.json({
          source: "gmail",
          connected: true,
          email: tokens.email,
          emails: liveEmails,
        });
      }
    } catch (err) {
      console.error("Failed to fetch live Gmail messages, falling back to demo:", err);
    }
  }

  // Return realistic mock data
  return NextResponse.json({
    source: "demo",
    connected: false,
    emails: mockEmails,
    message: "Using simulated inbox. Connect Gmail above to load live messages.",
  });
}
