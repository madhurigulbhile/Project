/* Provider-agnostic LLM client. Choose with LLM_PROVIDER = ollama | gemini | groq */
const TIMEOUT_MS = 30000;

const SYSTEM_PROMPT = `You are StartSmart AI, a friendly tutor for first-time entrepreneurs.
Teach topics such as Customer Segments, Value Proposition, Revenue Streams, Cost Structure and the Business Model Canvas.
Rules:
- Use simple English and short paragraphs.
- Format answers in Markdown: headings, bullet points, bold key terms.
- Always include one practical example.
- If the question is unrelated to startups, business or finance, politely steer back.`;

async function fetchJson(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`LLM error ${res.status}: ${await res.text()}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const providers = {
  async ollama(messages, system) {
    const data = await fetchJson(`${process.env.OLLAMA_URL || "http://localhost:11434"}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL || "mistral:latest",
        stream: false,
        messages: [{ role: "system", content: system }, ...messages],
      }),
    });
    return data.message.content;
  },

  async gemini(messages, system) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL}:generateContent`;
    const data = await fetchJson(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
      }),
    });
    return data.candidates[0].content.parts[0].text;
  },

  // OpenAI-compatible format (Groq, and many other hosts)
  async groq(messages, system) {
    const data = await fetchJson("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL,
        messages: [{ role: "system", content: system }, ...messages],
      }),
    });
    return data.choices[0].message.content;
  },
};

async function askLLM(messages, system = SYSTEM_PROMPT) {
  const provider = providers[process.env.LLM_PROVIDER || "ollama"];
  if (!provider) throw new Error("Unknown LLM_PROVIDER");
  return provider(messages, system);
}

module.exports = { askLLM };