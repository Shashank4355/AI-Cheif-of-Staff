import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  const cookieStore = await cookies();
  const tokensCookie = cookieStore.get("gmail_tokens");

  if (!tokensCookie || !tokensCookie.value) {
    return NextResponse.json({
      connected: false,
      hasCredentials: Boolean(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET),
    });
  }

  try {
    const data = JSON.parse(tokensCookie.value);
    return NextResponse.json({
      connected: true,
      email: data.email || "Connected Account",
      hasCredentials: true,
    });
  } catch (e) {
    return NextResponse.json({ connected: false, hasCredentials: true });
  }
}
