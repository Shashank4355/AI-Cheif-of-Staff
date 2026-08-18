import { google } from "googleapis";

export function getOAuth2Client(origin) {
  const clientId = process.env.GMAIL_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET;
  
  // Use origin if available (supports Vercel preview/production URLs dynamically)
  const redirectUri = origin 
    ? `${origin}/api/auth/callback` 
    : (process.env.GMAIL_REDIRECT_URI || "http://localhost:3000/api/auth/callback");

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function getGoogleAuthUrl(origin) {
  const oauth2Client = getOAuth2Client(origin);
  const scopes = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
  ];

  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: scopes,
  });
}

export async function getGmailClientFromTokens(tokens) {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials(tokens);
  return google.gmail({ version: "v1", auth: oauth2Client });
}

export async function fetchUserGmailMessages(tokens, maxResults = 10) {
  const gmail = await getGmailClientFromTokens(tokens);
  
  const response = await gmail.users.messages.list({
    userId: "me",
    maxResults,
    q: "in:inbox",
  });

  const messages = response.data.messages || [];
  const detailedMessages = await Promise.all(
    messages.map(async (msg) => {
      try {
        const detail = await gmail.users.messages.get({
          userId: "me",
          id: msg.id,
          format: "full",
        });

        const headers = detail.data.payload.headers || [];
        const getHeader = (name) => {
          const h = headers.find((h) => h.name.toLowerCase() === name.toLowerCase());
          return h ? h.value : "";
        };

        const subject = getHeader("Subject") || "(No Subject)";
        const from = getHeader("From") || "Unknown Sender";
        const dateStr = getHeader("Date");
        const snippet = detail.data.snippet || "";

        let body = snippet;
        if (detail.data.payload.parts) {
          const textPart = detail.data.payload.parts.find(
            (p) => p.mimeType === "text/plain"
          );
          if (textPart && textPart.body && textPart.body.data) {
            body = Buffer.from(textPart.body.data, "base64").toString("utf-8");
          }
        }

        // Relative time helper
        let formattedTime = "Recent";
        if (dateStr) {
          try {
            const date = new Date(dateStr);
            const now = new Date();
            const diffMs = now - date;
            const diffMins = Math.floor(diffMs / 60000);
            const diffHours = Math.floor(diffMins / 60);
            if (diffMins < 60) {
              formattedTime = `${Math.max(1, diffMins)} min ago`;
            } else if (diffHours < 24) {
              formattedTime = `${diffHours} hr ago`;
            } else {
              formattedTime = date.toLocaleDateString();
            }
          } catch (e) {
            formattedTime = "Recent";
          }
        }

        // Quick keyword priority detector
        let priority = "low";
        const combined = `${subject} ${snippet}`.toLowerCase();
        if (
          combined.includes("urgent") ||
          combined.includes("critical") ||
          combined.includes("emergency") ||
          combined.includes("patient") ||
          combined.includes("stat") ||
          combined.includes("asap")
        ) {
          priority = "urgent";
        } else if (
          combined.includes("deadline") ||
          combined.includes("review") ||
          combined.includes("action") ||
          combined.includes("important") ||
          combined.includes("schedule") ||
          combined.includes("meeting")
        ) {
          priority = "important";
        }

        return {
          id: msg.id,
          from: from.replace(/<.*>/, "").trim() || from,
          email: from,
          subject,
          preview: snippet,
          body: body.slice(0, 1500),
          time: formattedTime,
          priority,
          category: priority === "urgent" ? "Patient Care" : "General",
          isRead: !detail.data.labelIds?.includes("UNREAD"),
          isRealGmail: true,
        };
      } catch (err) {
        console.error("Error fetching message detail:", err);
        return null;
      }
    })
  );

  return detailedMessages.filter(Boolean);
}
