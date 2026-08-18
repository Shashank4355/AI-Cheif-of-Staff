import { NextResponse } from "next/server";
import { getOAuth2Client } from "@/lib/googleAuth";
import { google } from "googleapis";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const origin = url.origin;

    if (!code) {
      return NextResponse.redirect(`${origin}/?error=no_code`);
    }

    const oauth2Client = getOAuth2Client(origin);
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Get user's email address
    let userEmail = "";
    try {
      const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
      const userInfo = await oauth2.userinfo.get();
      userEmail = userInfo.data.email || "";
    } catch (e) {
      console.warn("Could not get user email info:", e);
    }

    const response = NextResponse.redirect(`${origin}/?auth=connected&email=${encodeURIComponent(userEmail)}`);
    
    // Store tokens in secure HTTP-only cookie
    response.cookies.set("gmail_tokens", JSON.stringify({ ...tokens, email: userEmail }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("OAuth callback error:", error);
    const origin = new URL(request.url).origin;
    return NextResponse.redirect(`${origin}/?error=auth_failed`);
  }
}
