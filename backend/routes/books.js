const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();
router.use(rateLimit({ windowMs: 60 * 1000, max: 30 }));

// Small in-memory cache so repeated searches don't use up the Google quota
const cache = new Map();
const TTL_MS = 10 * 60 * 1000;

router.get("/", async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 100);
  if (!q) return res.status(400).json({ error: "Search text is required" });

  const cacheKey = q.toLowerCase();
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.t < TTL_MS) return res.json(hit.data);

  try {
    const url = new URL("https://www.googleapis.com/books/v1/volumes");
    url.searchParams.set("q", q);
    url.searchParams.set("maxResults", "8");
    url.searchParams.set("printType", "books");
    if (process.env.GOOGLE_BOOKS_API_KEY) url.searchParams.set("key", process.env.GOOGLE_BOOKS_API_KEY);

    const r = await fetch(url);
    if (!r.ok) throw new Error("Google Books API status " + r.status);
    const data = await r.json();

    if (cache.size > 200) cache.clear();
    cache.set(cacheKey, { t: Date.now(), data });
    res.json(data);
  } catch (err) {
    console.error("books error:", err.message);
    res.status(502).json({ error: "Could not load books" });
  }
});

module.exports = router;