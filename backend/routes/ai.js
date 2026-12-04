const express = require("express");
const rateLimit = require("express-rate-limit");
const { askLLM } = require("../services/llm");

const router = express.Router();
router.use(rateLimit({ windowMs: 60 * 1000, max: 15 }));

const FALLBACK = "The AI tutor is busy right now. Please try again in a moment.";

function cleanHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .slice(-8)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
}

router.post("/chat", async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message || typeof message !== "string") {
      return res.status(400).json({ reply: "Please type a message." });
    }
    const messages = [...cleanHistory(history), { role: "user", content: message.slice(0, 2000) }];
    res.json({ reply: await askLLM(messages) });
  } catch (err) {
    console.error("chat error:", err.message);
    res.json({ reply: FALLBACK });
  }
});

router.post("/quiz", async (req, res) => {
  try {
    const topic = String(req.body.topic || "Business Model Canvas").slice(0, 80);
    const prompt = `Create ONE multiple-choice question about "${topic}" for a beginner entrepreneur.
Reply with ONLY valid JSON, no markdown, in this shape:
{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"..."}`;
    const raw = await askLLM([{ role: "user", content: prompt }], "You output only valid JSON.");
    const json = JSON.parse(raw.replace(/```json|```/g, "").trim());
    if (!json.question || !Array.isArray(json.options) || json.options.length !== 4 ||
        !Number.isInteger(json.correctIndex) || json.correctIndex < 0 || json.correctIndex > 3) {
      throw new Error("Bad quiz shape");
    }
    res.json(json);
  } catch (err) {
    console.error("quiz error:", err.message);
    res.status(502).json({ error: "Could not generate a question. Try again." });
  }
});

module.exports = router;