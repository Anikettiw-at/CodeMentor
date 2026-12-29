import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import CodeBlock from "./CodeBlock";
import { ensureSession, getCurrentId, loadSessions, mergeHistory, removeSession, setCurrentId, touchSession } from "./sessions";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const markdownComponents = { pre: CodeBlock };

export default function App() {
  const [sessionId, setSessionId] = useState(getCurrentId);
  const [sessions, setSessions] = useState(loadSessions);
  const [menuOpen, setMenuOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  // Load the history of the open chat
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/api/chat/${sessionId}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        const history = data.messages || [];
        setMessages((prev) => mergeHistory(history, prev));
        const first = history.find((m) => m.role === "user");
        if (first) setSessions(ensureSession(sessionId, first.content, Date.parse(history.at(-1).createdAt)));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [sessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setError("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setMessages((prev) => [...prev, { role: "model", content: data.reply }]);
      setSessions(touchSession(sessionId, text));
    } catch (err) {
      setError(err.message);
      // Put the unanswered question back in the input so the user can retry it
      setMessages((prev) => prev.slice(0, -1));
      setInput(text);
    } finally {
      setLoading(false);
    }
  }

  function openChat(id) {
    setMenuOpen(false);
    if (id === sessionId) return;
    setSessionId(setCurrentId(id));
    setMessages([]);
    setInput("");
    setError("");
  }

  const newChat = () => openChat(crypto.randomUUID());

  async function deleteChat({ id, title }) {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${API_URL}/api/chat/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setSessions(removeSession(id));
      if (id === sessionId) newChat();
    } catch {
      setError("Could not delete the chat. Please try again.");
    }
  }

  return (
    <div className="layout">
      {menuOpen && <div className="backdrop" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? "open" : ""}`} aria-label="Past chats">
        {/* Locked while an answer is on its way, so it cannot land in another chat */}
        <button className="new-chat-btn" onClick={newChat} disabled={loading}>
          + New chat
        </button>
        <ul>
          {sessions.map((s) => (
            <li key={s.id} className={s.id === sessionId ? "active" : ""}>
              <button className="chat-link" onClick={() => openChat(s.id)} disabled={loading} title={s.title}>
                {s.title}
              </button>
              <button
                className="chat-delete"
                onClick={() => deleteChat(s)}
                disabled={loading}
                aria-label={`Delete chat: ${s.title}`}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        {sessions.length === 0 && <p className="no-chats">Your past chats will show up here.</p>}
      </aside>

      <div className="app">
        <header className="header">
          <button
            className="menu-btn"
            onClick={() => setMenuOpen(true)}
            aria-label="Show past chats"
            aria-expanded={menuOpen}
          >
            ☰
          </button>
          <div>
            <h1>💻 CodeMentor</h1>
            <p>Your MERN + DSA coding instructor</p>
          </div>
        </header>

        <main className="chat-window">
          {messages.length === 0 && (
            <div className="empty-state">
              Ask me anything about DSA (C++), MERN stack, OS, DBMS, or system design.
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`bubble-row ${m.role}`}>
              <div className={`bubble ${m.role}`}>
                <ReactMarkdown components={markdownComponents}>{m.content}</ReactMarkdown>
              </div>
            </div>
          ))}

          {loading && (
            <div className="bubble-row model">
              <div className="bubble model typing">Thinking…</div>
            </div>
          )}

          {error && <div className="error-banner">{error}</div>}
          <div ref={bottomRef} />
        </main>

        <form className="input-bar" onSubmit={sendMessage}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a DSA question, paste code to debug, MERN doubt..."
            disabled={loading}
          />
          <button type="submit" disabled={loading || !input.trim()}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
