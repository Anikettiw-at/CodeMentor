// The list of past chats lives in this browser; the messages themselves are in MongoDB.
const CURRENT_KEY = "chatbot_session_id";
const LIST_KEY = "chatbot_sessions";
const MAX_SESSIONS = 50;
const TITLE_LENGTH = 48;

export function getCurrentId() {
  return localStorage.getItem(CURRENT_KEY) || setCurrentId(crypto.randomUUID());
}

export function setCurrentId(id) {
  localStorage.setItem(CURRENT_KEY, id);
  return id;
}

export function loadSessions() {
  try {
    const list = JSON.parse(localStorage.getItem(LIST_KEY));
    return Array.isArray(list) ? list.filter((s) => s?.id && s.title) : [];
  } catch {
    return [];
  }
}

function saveSessions(list) {
  localStorage.setItem(LIST_KEY, JSON.stringify(list));
  return list;
}

function makeTitle(question) {
  const text = question.replace(/\s+/g, " ").trim();
  return text.length > TITLE_LENGTH ? `${text.slice(0, TITLE_LENGTH - 1).trimEnd()}…` : text;
}

// Moves the chat to the top. The first question stays its title.
export function touchSession(id, question, now = Date.now()) {
  const list = loadSessions();
  const known = list.find((s) => s.id === id);
  const session = { id, title: known?.title || makeTitle(question), updatedAt: now };
  return saveSessions([session, ...list.filter((s) => s.id !== id)].slice(0, MAX_SESSIONS));
}

// Lists a chat that was started before chats had a list, without moving known ones
export function ensureSession(id, question, updatedAt) {
  const list = loadSessions();
  return list.some((s) => s.id === id) ? list : touchSession(id, question, updatedAt);
}

export function removeSession(id) {
  return saveSessions(loadSessions().filter((s) => s.id !== id));
}

// Puts loaded history before messages sent while it was loading (slow server start).
// The history may already hold the first of those as its last question.
export function mergeHistory(history, sent) {
  if (!sent.length) return history;
  const tail = history.slice(-2).findIndex((m) => m.role === "user" && m.content === sent[0].content);
  const known = tail === -1 ? history : history.slice(0, Math.max(history.length - 2, 0) + tail);
  return [...known, ...sent];
}
