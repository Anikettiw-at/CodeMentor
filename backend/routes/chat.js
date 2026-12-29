import { Router } from "express";
import Message from "../models/Message.js";
import { getGeminiReply } from "../gemini.js";

const router = Router();


const HISTORY_LIMIT = 20;

// POST /api/chat  { sessionId, message }
router.post("/", async (req, res) => {
  let savedMessage;
  try {
    const { sessionId, message } = req.body;

    if (typeof sessionId !== "string" || !sessionId || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "sessionId and message are required" });
    }

    // Save the user's message
    savedMessage = await Message.create({ sessionId, role: "user", content: message.trim() });

   
    const recent = await Message.find({ sessionId })
      .sort({ createdAt: -1 })
      .limit(HISTORY_LIMIT)
      .lean();
    const history = recent.reverse().map((m) => ({ role: m.role, content: m.content }));

    const reply = await getGeminiReply(history);

    await Message.create({ sessionId, role: "model", content: reply });

    res.json({ reply });
  } catch (err) {
    console.error("POST /api/chat error:", err.message);
    // Remove the unanswered question, so a retry doesn't store and send it twice
    if (savedMessage) {
      await Message.deleteOne({ _id: savedMessage._id }).catch((e) =>
        console.error("Could not remove unanswered message:", e.message)
      );
    }
    res.status(500).json({ error: "Something went wrong talking to the AI. Please try again." });
  }
});


router.get("/:sessionId", async (req, res) => {
  try {
    const messages = await Message.find({ sessionId: req.params.sessionId })
      .sort({ createdAt: 1 })
      .lean();
    res.json({ messages });
  } catch (err) {
    console.error("GET /api/chat/:sessionId error:", err.message);
    res.status(500).json({ error: "Could not load chat history" });
  }
});

// Deletes every message of one chat
router.delete("/:sessionId", async (req, res) => {
  try {
    const { deletedCount } = await Message.deleteMany({ sessionId: req.params.sessionId });
    res.json({ deleted: deletedCount });
  } catch (err) {
    console.error("DELETE /api/chat/:sessionId error:", err.message);
    res.status(500).json({ error: "Could not delete the chat" });
  }
});

export default router;
