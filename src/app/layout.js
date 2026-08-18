import "./globals.css";

export const metadata = {
  title: "AI Chief of Staff | Smart Medical Practice Management",
  description: "AI-powered chief of staff for busy medical professionals. Autonomous email triage, task management, and multi-project coordination.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
