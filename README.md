# 🩺 AI Chief of Staff

An autonomous, multi-modal **AI Chief of Staff** built for busy medical doctors and executives managing multiple high-stakes side projects simultaneously.

Powered by **Next.js 16**, **Gemini AI**, and **Google OAuth2 / Gmail API**.

---

## ✨ Features

- 📧 **Autonomous Email Triage**: Automatically categorizes incoming communications into Urgent Patient Care (e.g. abnormal lab alerts), Important Deadlines (trials/investments), and Low-priority items.
- 🤖 **Context-Aware AI Assistant**: Powered by Gemini AI with deep medical workflow understanding, providing executive morning briefings, suggested next actions, and auto-drafted responses.
- 📋 **Automated Task Extraction**: Intelligently extracts action items from communications and synchronizes them directly onto project tracking boards with 1-click approval.
- 📁 **Multi-Project Management**: Tracks clinical operations, clinical research trials, angel investment due diligence, and podcast/media schedules in one centralized executive dashboard.
- 🔐 **Google OAuth2 & Live Gmail**: Direct integration with Google Cloud OAuth2 with graceful fallback to realistic simulated data.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **AI Engine**: Google Generative AI (Gemini Flash)
- **Email & Auth**: Google APIs (`googleapis`, OAuth2)
- **Icons**: Lucide React
- **Styling**: Modern Glassmorphism Dark Theme (Vanilla CSS)

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/Shashank4355/AI-Cheif-of-Staff.git
cd AI-Cheif-of-Staff
```

### 2. Install dependencies
```bash
npm install
```

### 3. Setup Environment Variables
Create a `.env.local` file in the root directory:
```env
# Gemini API Key (from Google AI Studio)
GEMINI_API_KEY=your_gemini_api_key

# Google OAuth2 Credentials (from Google Cloud Console)
GMAIL_CLIENT_ID=your_client_id.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=your_client_secret
GMAIL_REDIRECT_URI=http://localhost:3000/api/auth/callback

# App Settings
NEXT_PUBLIC_APP_NAME=AI Chief of Staff
```

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🌐 Deploy to Vercel

1. Import this repository into [Vercel](https://vercel.com).
2. Add your environment variables (`GEMINI_API_KEY`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REDIRECT_URI`) in the Vercel project settings.
3. Add your Vercel callback URL (`https://your-domain.vercel.app/api/auth/callback`) to your Google Cloud Console Authorized Redirect URIs.
