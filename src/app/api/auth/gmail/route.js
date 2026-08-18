import { NextResponse } from "next/server";
import { getGoogleAuthUrl } from "@/lib/googleAuth";

export async function GET(request) {
  try {
    const origin = new URL(request.url).origin;
    const authUrl = getGoogleAuthUrl(origin);
    return NextResponse.redirect(authUrl);
  } catch (error) {
    console.error("Failed to generate Google auth URL:", error);
    return NextResponse.json({ error: "Failed to initialize Google login" }, { status: 500 });
  }
}
