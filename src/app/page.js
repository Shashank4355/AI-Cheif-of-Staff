"use client";

import { useState, useEffect, useRef } from "react";
import {
  Mail,
  CheckSquare,
  FolderKanban,
  Bot,
  Bell,
  Settings,
  Send,
  Sparkles,
  AlertTriangle,
  Clock,
  ChevronRight,
  Zap,
  Search,
  Check,
  X,
  RefreshCw,
  ArrowRight,
  Plus,
  LogOut,
  CheckCircle2,
} from "lucide-react";

export default function Dashboard() {
  const [emails, setEmails] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [emailAnalysis, setEmailAnalysis] = useState({});
  const [analyzingEmail, setAnalyzingEmail] = useState(null);
  const [authStatus, setAuthStatus] = useState({ connected: false, email: "" });
  const [isRefreshingEmails, setIsRefreshingEmails] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [chatMessages, setChatMessages] = useState([
    {
      role: "assistant",
      content:
        "Good day, Doctor! 🩺\n\nI am your **AI Chief of Staff** powered by Gemini. Here is your current overview:\n\n🔴 **1 critical lab result** flagged for urgent review.\n📋 **7 active tasks** synchronized across clinical, research, and investment tracks.\n⚠️ **Scheduling alert**: Thursday afternoon double-booking flagged for resolution.\n\nAsk me anything about your communications, schedule, or side projects!",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const chatEndRef = useRef(null);

  // Check URL parameters for OAuth redirect feedback
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("auth") === "connected") {
        setToastMessage("🎉 Gmail connected successfully! Loading live messages...");
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (params.get("error")) {
        setToastMessage("⚠️ Gmail connection failed or was cancelled.");
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, []);

  // Auto-hide toast message
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Load initial data and auth status
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const [authRes, emailsRes, tasksRes] = await Promise.all([
          fetch("/api/auth/status"),
          fetch("/api/emails"),
          fetch("/api/tasks"),
        ]);
        const authData = await authRes.json();
        const emailsData = await emailsRes.json();
        const tasksData = await tasksRes.json();

        setAuthStatus(authData);
        setEmails(emailsData.emails || []);
        setTasks(tasksData.tasks || []);
      } catch (error) {
        console.error("Failed to load initial dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Refresh emails
  async function refreshEmails() {
    setIsRefreshingEmails(true);
    try {
      const res = await fetch("/api/emails");
      const data = await res.json();
      setEmails(data.emails || []);
    } catch (e) {
      console.error("Failed to refresh emails", e);
    } finally {
      setIsRefreshingEmails(false);
    }
  }

  // Disconnect Gmail
  async function handleDisconnectGmail() {
    try {
      await fetch("/api/auth/disconnect", { method: "POST" });
      setAuthStatus({ connected: false, email: "" });
      const res = await fetch("/api/emails?mode=demo");
      const data = await res.json();
      setEmails(data.emails || []);
      setToastMessage("Disconnected from Gmail. Switched to demo inbox.");
    } catch (e) {
      console.error("Failed to disconnect:", e);
    }
  }

  // Analyze email with Gemini AI
  async function analyzeEmail(email) {
    if (emailAnalysis[email.id]) return;
    setAnalyzingEmail(email.id);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.analysis) {
        setEmailAnalysis((prev) => ({ ...prev, [email.id]: data.analysis }));
      }
    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setAnalyzingEmail(null);
    }
  }

  // Select email and trigger analysis
  function handleEmailClick(email) {
    setSelectedEmail(email);
    analyzeEmail(email);
  }

  // Add AI-extracted task to doctor's task list
  async function addExtractedTask(taskItem, project = "Private Clinic") {
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: {
            title: taskItem.title,
            project: project,
            priority: taskItem.priority || "important",
            dueDate: taskItem.dueDate || "This Week",
            source: selectedEmail ? `From: ${selectedEmail.from}` : "AI Extracted",
          },
        }),
      });
      const data = await res.json();
      if (data.task) {
        setTasks((prev) => [data.task, ...prev]);
        setToastMessage(`✅ Task added: "${taskItem.title}"`);
      }
    } catch (err) {
      console.error("Failed to add task:", err);
    }
  }

  // Toggle task completion
  async function toggleTask(taskId) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    try {
      await fetch("/api/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: taskId, updates: { completed: !task.completed } }),
      });
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t))
      );
    } catch (error) {
      console.error("Failed to toggle task:", error);
    }
  }

  // Send chat message to Gemini AI
  async function sendChatMessage(e) {
    e?.preventDefault();
    if (!chatInput.trim() || isSendingChat) return;

    const userMessage = chatInput.trim();
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsSendingChat(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          history: chatMessages.slice(-6),
        }),
      });
      const data = await res.json();
      setChatMessages((prev) => [...prev, { role: "assistant", content: data.message }]);
    } catch (error) {
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I had trouble processing that. Could you try again?",
        },
      ]);
    } finally {
      setIsSendingChat(false);
    }
  }

  // Quick chat actions
  function handleQuickAction(action) {
    setChatInput(action);
  }

  // Computed stats
  const urgentCount = emails.filter((e) => e.priority === "urgent").length;
  const pendingTasks = tasks.filter((t) => !t.completed).length;
  const completedTasks = tasks.filter((t) => t.completed).length;

  // Projects
  const projects = [
    {
      id: "p1",
      name: "Private Clinic",
      emoji: "🏥",
      description: "Day-to-day clinical operations & patient triage",
      progress: 78,
      color: "green",
      tasks: 12,
      completedTasks: 9,
      status: "On Track",
    },
    {
      id: "p2",
      name: "CARDIAC-AI Trial",
      emoji: "🔬",
      description: "Phase II cardiovascular AI clinical study",
      progress: 62,
      color: "purple",
      tasks: 8,
      completedTasks: 5,
      status: "In Progress",
    },
    {
      id: "p3",
      name: "MedTech Investment",
      emoji: "💰",
      description: "Angel portfolio & HealthTrack AI due diligence",
      progress: 45,
      color: "yellow",
      tasks: 5,
      completedTasks: 2,
      status: "Review Required",
    },
    {
      id: "p4",
      name: "Podcast & Media",
      emoji: "🎙️",
      description: "The Doctor's Edge podcast series",
      progress: 30,
      color: "blue",
      tasks: 6,
      completedTasks: 2,
      status: "Upcoming",
    },
  ];

  // Helper formatting for markdown
  function formatMessage(content) {
    if (!content) return "";
    return content
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br/>")
      .replace(/^- /gm, "• ")
      .replace(/^(\d+)\. /gm, "$1. ");
  }

  return (
    <div className="app-container">
      {/* Toast Alert */}
      {toastMessage && (
        <div
          style={{
            position: "fixed",
            top: "80px",
            right: "32px",
            zIndex: 9999,
            padding: "12px 20px",
            background: "rgba(17, 24, 39, 0.95)",
            border: "1px solid rgba(99, 102, 241, 0.4)",
            borderRadius: "10px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
            backdropFilter: "blur(10px)",
            color: "#f1f5f9",
            fontSize: "13px",
            fontWeight: "500",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            animation: "fadeIn 0.3s ease-out",
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <div className="logo">
            <div className="logo-icon">
              <Sparkles size={18} />
            </div>
            <div>
              <div className="logo-text">AI Chief of Staff</div>
              <div className="logo-subtitle">Medical Practice Intelligence • Gemini Powered</div>
            </div>
          </div>
        </div>
        <div className="header-right">
          <div className="header-status">
            <span className="status-dot"></span>
            {authStatus.connected ? (
              <span>Gmail Live: {authStatus.email}</span>
            ) : (
              <span>AI Active • Monitoring Inboxes</span>
            )}
          </div>
          <button
            className="header-btn"
            title="Refresh Inboxes"
            onClick={refreshEmails}
            disabled={isRefreshingEmails}
          >
            <RefreshCw size={16} className={isRefreshingEmails ? "animate-spin" : ""} />
          </button>
          <button className="header-btn" title="Urgent Alerts">
            <Bell size={16} />
            {urgentCount > 0 && (
              <span className="notification-badge">{urgentCount}</span>
            )}
          </button>
          <div className="avatar" title="Dr. Profile">
            DR
          </div>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="stats-bar slide-up" style={{ padding: "20px 32px 0" }}>
        <div className="stat-card">
          <div className="stat-icon urgent">
            <AlertTriangle size={18} />
          </div>
          <div>
            <div className="stat-value">{urgentCount}</div>
            <div className="stat-label">Urgent Alerts</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon pending">
            <Clock size={18} />
          </div>
          <div>
            <div className="stat-value">{pendingTasks}</div>
            <div className="stat-label">Pending Tasks</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon done">
            <Check size={18} />
          </div>
          <div>
            <div className="stat-value">{completedTasks}</div>
            <div className="stat-label">Completed</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon projects">
            <FolderKanban size={18} />
          </div>
          <div>
            <div className="stat-value">{projects.length}</div>
            <div className="stat-label">Active Tracks</div>
          </div>
        </div>
      </div>

      {/* Dashboard Grid */}
      <main className="dashboard">
        {/* Priority Inbox */}
        <div className="card slide-up-delay-1" style={{ minHeight: "480px" }}>
          <div className="card-header">
            <div className="card-title">
              <div className="card-title-icon inbox">
                <Mail size={16} />
              </div>
              Priority Inbox
            </div>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <span className="card-badge">
                {emails.filter((e) => !e.isRead).length} new
              </span>
              {authStatus.connected ? (
                <button
                  className="connect-btn"
                  style={{
                    background: "rgba(239, 68, 68, 0.1)",
                    borderColor: "rgba(239, 68, 68, 0.3)",
                    color: "#ef4444",
                  }}
                  onClick={handleDisconnectGmail}
                  title="Disconnect Gmail and switch to demo data"
                >
                  <LogOut size={13} /> Disconnect
                </button>
              ) : (
                <a
                  href="/api/auth/gmail"
                  className="connect-btn"
                  style={{ textDecoration: "none" }}
                  title="Connect your real Gmail account with OAuth2"
                >
                  <Mail size={14} /> Connect Gmail
                </a>
              )}
            </div>
          </div>
          <div className="card-body" style={{ maxHeight: "380px" }}>
            {isLoading ? (
              <div style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: "12px" }}>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="loading-shimmer" style={{ height: "60px" }}></div>
                ))}
              </div>
            ) : (
              emails.map((email) => (
                <div
                  key={email.id}
                  className={`email-item ${selectedEmail?.id === email.id ? "selected" : ""}`}
                  onClick={() => handleEmailClick(email)}
                >
                  <div className={`email-priority ${email.priority}`}></div>
                  <div className="email-content">
                    <div className="email-from">
                      <span>{email.from}</span>
                      <span className="email-time">{email.time}</span>
                    </div>
                    <div className="email-subject">{email.subject}</div>
                    <div className="email-preview">{email.preview}</div>
                    <span className={`email-tag ${email.priority}`}>
                      {email.priority === "urgent"
                        ? "🔴 Urgent"
                        : email.priority === "important"
                        ? "🟡 Important"
                        : "🟢 Low"}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* AI Analysis Panel */}
          {selectedEmail && (
            <div className="analysis-panel">
              <div className="analysis-title">
                <Sparkles size={14} /> Gemini AI Analysis
              </div>
              {analyzingEmail === selectedEmail.id ? (
                <div className="typing-indicator" style={{ padding: "10px 0" }}>
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                  <span style={{ fontSize: "12px", color: "var(--text-tertiary)", marginLeft: "8px" }}>
                    Analyzing message with Gemini...
                  </span>
                </div>
              ) : emailAnalysis[selectedEmail.id] ? (
                <div className="analysis-content">
                  <p style={{ marginBottom: "6px" }}>
                    <strong>Summary:</strong>{" "}
                    {emailAnalysis[selectedEmail.id].summary}
                  </p>
                  <p style={{ marginBottom: "6px" }}>
                    <strong>Suggested Action:</strong>{" "}
                    {emailAnalysis[selectedEmail.id].suggestedAction}
                  </p>
                  {emailAnalysis[selectedEmail.id].canBeAutomated && (
                    <div className="analysis-action">
                      <Zap size={14} />
                      <span>
                        🤖 Autopilot Candidate:{" "}
                        {emailAnalysis[selectedEmail.id].automationNote}
                      </span>
                    </div>
                  )}
                  {emailAnalysis[selectedEmail.id].extractedTasks?.length > 0 && (
                    <div style={{ marginTop: "10px" }}>
                      <div style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-secondary)", marginBottom: "4px" }}>
                        Extracted Tasks ({emailAnalysis[selectedEmail.id].extractedTasks.length}):
                      </div>
                      {emailAnalysis[selectedEmail.id].extractedTasks.map((t, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "8px",
                            padding: "6px 8px",
                            background: "rgba(255,255,255,0.03)",
                            borderRadius: "6px",
                            marginBottom: "4px",
                            fontSize: "12px",
                          }}
                        >
                          <span>• {t.title}</span>
                          <button
                            onClick={() => addExtractedTask(t, emailAnalysis[selectedEmail.id].category || "Private Clinic")}
                            className="quick-action-btn"
                            style={{ padding: "2px 8px", display: "flex", alignItems: "center", gap: "4px" }}
                          >
                            <Plus size={11} /> Add to Board
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {emailAnalysis[selectedEmail.id].draftResponse && (
                    <div
                      className="analysis-action"
                      style={{ marginTop: "8px" }}
                      onClick={() => {
                        setChatInput(`Draft a response to Dr. Mitchell regarding: "${emailAnalysis[selectedEmail.id].draftResponse}"`);
                      }}
                    >
                      <ArrowRight size={14} />
                      <span>
                        Draft Reply: &ldquo;{emailAnalysis[selectedEmail.id].draftResponse.slice(0, 70)}...&rdquo;
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="analysis-content" style={{ opacity: 0.5 }}>
                  Click an email to analyze with Gemini AI...
                </div>
              )}
            </div>
          )}
        </div>

        {/* AI Chat */}
        <div className="card slide-up-delay-2" style={{ minHeight: "480px" }}>
          <div className="card-header">
            <div className="card-title">
              <div className="card-title-icon ai">
                <Bot size={16} />
              </div>
              AI Chief of Staff
            </div>
            <span
              className="card-badge"
              style={{
                background: "rgba(34, 197, 94, 0.1)",
                color: "#22c55e",
                borderColor: "rgba(34, 197, 94, 0.3)",
              }}
            >
              Gemini 3.6 Flash Active
            </span>
          </div>
          <div className="chat-container">
            <div className="chat-messages" style={{ maxHeight: "330px" }}>
              {chatMessages.map((msg, i) => (
                <div key={i} className={`chat-message ${msg.role}`}>
                  <div className="chat-message-avatar">
                    {msg.role === "assistant" ? <Sparkles size={14} /> : "DR"}
                  </div>
                  <div
                    className="chat-message-bubble"
                    dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }}
                  />
                </div>
              ))}
              {isSendingChat && (
                <div className="chat-message assistant">
                  <div className="chat-message-avatar">
                    <Sparkles size={14} />
                  </div>
                  <div className="chat-message-bubble">
                    <div className="typing-indicator">
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="quick-actions">
              {[
                "What is urgent today?",
                "Summarize my emails",
                "Give me a morning briefing",
                "Review CARDIAC-AI status",
              ].map((action) => (
                <button
                  key={action}
                  className="quick-action-btn"
                  onClick={() => handleQuickAction(action)}
                >
                  {action}
                </button>
              ))}
            </div>
            <form className="chat-input-container" onSubmit={sendChatMessage}>
              <div className="chat-input-wrapper">
                <input
                  className="chat-input"
                  placeholder="Ask your AI Chief of Staff (e.g., 'Draft email to Lisa', 'Prioritize my day')..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={isSendingChat}
                />
                <button
                  type="submit"
                  className="chat-send-btn"
                  disabled={!chatInput.trim() || isSendingChat}
                >
                  <Send size={14} />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Tasks */}
        <div className="card slide-up-delay-3" style={{ maxHeight: "420px" }}>
          <div className="card-header">
            <div className="card-title">
              <div className="card-title-icon tasks">
                <CheckSquare size={16} />
              </div>
              AI-Extracted Tasks
            </div>
            <span
              className="card-badge"
              style={{
                background: "rgba(245, 158, 11, 0.1)",
                color: "#f59e0b",
                borderColor: "rgba(245, 158, 11, 0.3)",
              }}
            >
              {pendingTasks} pending
            </span>
          </div>
          <div className="card-body">
            {tasks
              .sort((a, b) => {
                const order = { urgent: 0, important: 1, low: 2 };
                if (a.completed !== b.completed) return a.completed ? 1 : -1;
                return (order[a.priority] || 2) - (order[b.priority] || 2);
              })
              .map((task) => (
                <div
                  key={task.id}
                  className={`task-item ${task.completed ? "completed" : ""}`}
                >
                  <button
                    className={`task-checkbox ${task.completed ? "checked" : ""}`}
                    onClick={() => toggleTask(task.id)}
                    aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
                  >
                    {task.completed && <Check size={12} />}
                  </button>
                  <div className="task-info">
                    <div className="task-title">{task.title}</div>
                    <div className="task-meta">
                      <span className="task-project-tag">{task.project}</span>
                      <span
                        className={`task-due ${
                          task.dueDate === "Today" ? "overdue" : ""
                        }`}
                      >
                        <Clock size={10} /> {task.dueDate}
                      </span>
                      <span
                        className={`email-tag ${task.priority}`}
                        style={{ marginTop: 0, fontSize: "9px", padding: "1px 6px" }}
                      >
                        {task.priority}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Projects */}
        <div className="card slide-up-delay-4" style={{ maxHeight: "420px" }}>
          <div className="card-header">
            <div className="card-title">
              <div className="card-title-icon projects">
                <FolderKanban size={16} />
              </div>
              Active Projects & Tracks
            </div>
            <span className="card-badge">{projects.length} active</span>
          </div>
          <div className="projects-grid">
            {projects.map((project) => (
              <div key={project.id} className="project-card">
                <div className="project-emoji">{project.emoji}</div>
                <div className="project-name">{project.name}</div>
                <div className="project-desc">{project.description}</div>
                <div className="project-progress">
                  <div
                    className={`project-progress-bar ${project.color}`}
                    style={{ width: `${project.progress}%` }}
                  ></div>
                </div>
                <div className="project-stats">
                  <span>
                    {project.completedTasks}/{project.tasks} tasks
                  </span>
                  <span>{project.progress}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
