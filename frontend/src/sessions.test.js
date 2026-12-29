import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ensureSession, getCurrentId, loadSessions, mergeHistory, removeSession, touchSession } from "./sessions.js";

let items;
beforeEach(() => {
  items = new Map();
  globalThis.localStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
  };
});

test("the current chat id is created once and kept", () => {
  assert.equal(getCurrentId(), getCurrentId());
});

test("a chat keeps its first question as title and moves to the top when used", () => {
  touchSession("a", "Explain  sliding\nwindow", 1);
  touchSession("b", "What is a deadlock?", 2);
  const list = touchSession("a", "And in C++?", 3);
  assert.deepEqual(list, [
    { id: "a", title: "Explain sliding window", updatedAt: 3 },
    { id: "b", title: "What is a deadlock?", updatedAt: 2 },
  ]);
  assert.deepEqual(loadSessions(), list);
});

test("opening a known chat does not reorder the list", () => {
  touchSession("a", "one", 1);
  touchSession("b", "two", 2);
  assert.deepEqual(ensureSession("a", "one", 9).map((s) => s.id), ["b", "a"]);
  assert.deepEqual(ensureSession("old", "from before", 3).map((s) => s.id), ["old", "b", "a"]);
});

test("long titles are cut, the list is capped and damaged storage is ignored", () => {
  assert.equal(touchSession("long", "x".repeat(200))[0].title.length, 48);
  for (let i = 0; i < 60; i++) touchSession(`s${i}`, "q", i);
  assert.equal(loadSessions().length, 50);
  assert.ok(!removeSession("s59").some((s) => s.id === "s59"));
  items.set("chatbot_sessions", "{broken");
  assert.deepEqual(loadSessions(), []);
});

test("history that arrives late goes before messages already sent, without repeating them", () => {
  const q = (content) => ({ role: "user", content });
  const a = (content) => ({ role: "model", content });
  assert.deepEqual(mergeHistory([q("1"), a("2")], []), [q("1"), a("2")]);
  assert.deepEqual(mergeHistory([q("1"), a("2")], [q("3")]), [q("1"), a("2"), q("3")]);
  assert.deepEqual(mergeHistory([q("1"), a("2"), q("3")], [q("3")]), [q("1"), a("2"), q("3")]);
  assert.deepEqual(mergeHistory([q("3")], [q("3")]), [q("3")]);
  assert.deepEqual(mergeHistory([q("1"), a("2"), q("3"), a("4")], [q("3"), a("4")]), [q("1"), a("2"), q("3"), a("4")]);
});
