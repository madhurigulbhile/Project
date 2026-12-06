/* Shared header, footer and floating chatbot for every page.
   Page needs: <div id="site-header"></div> ... <div id="site-footer"></div>
   Optional: <body data-chatbot="off"> to hide the floating chatbot.
   Load js/userdata.js BEFORE this file so chat history is saved per user. */
(function () {
  const IS_LOCAL = ["127.0.0.1"].includes(location.hostname);
  // Uses the SAME host as the page, so the login cookie is sent (127.0.0.1 vs localhost matter).
  // After deploy: set window.API_BASE = "https://your-backend-url" before this script if backend is on another URL.
  const API_BASE = window.API_BASE !== undefined ? window.API_BASE : (IS_LOCAL ? "http://" + location.hostname + ":5000" : "");
  window.API_BASE = API_BASE;

  // If userdata.js was not loaded on this page, chat history simply stays in memory.
  const UD = window.UserData || {
    get: async () => ({ loggedIn: false, value: null }),
    set: async () => {},
    remove: async () => {},
  };

  const LINKS = [
    ["home.html", "Home"], ["learn.html", "Learn with AI"], ["books.html", "Books"],
    ["Finance.html", "Finance"], ["Schemes.html", "Schemes"], ["aboutus.html", "About Us"],
  ];
  const current = (location.pathname.split("/").pop() || "home.html").toLowerCase();

  function renderHeader() {
    const host = document.getElementById("site-header");
    if (!host) return;
    host.innerHTML = `
      <header class="site-header">
        <a class="brand" href="home.html">Startora AI</a>
        <button class="nav-toggle" aria-label="Open menu">☰</button>
        <nav class="site-nav">${LINKS.map(([href, label]) =>
          `<a href="${href}"${href === current ? ' class="active"' : ""}>${label}</a>`).join("")}</nav>
        <div class="profile">
          <button class="profile-btn" aria-label="Profile">👤</button>
          <div class="profile-card"><p class="pn"></p><p class="pe"></p><button class="btn danger">Logout</button></div>
        </div>
      </header>`;
    const nav = host.querySelector(".site-nav"), card = host.querySelector(".profile-card");
    host.querySelector(".nav-toggle").onclick = () => nav.classList.toggle("open");
    host.querySelector(".profile-btn").onclick = () => card.classList.toggle("open");
    host.querySelector(".pn").textContent = localStorage.getItem("name") || "Guest";
    host.querySelector(".pe").textContent = localStorage.getItem("email") || "Not logged in";
    host.querySelector(".danger").onclick = async () => {
      try { await fetch(`${API_BASE}/logout`, { credentials: "include" }); } catch {}
      localStorage.clear();
      location.href = "login.html";
    };
  }

  function renderFooter() {
    const host = document.getElementById("site-footer");
    if (!host) return;
    host.innerHTML = `
      <footer class="site-footer">
        <div class="footer-grid">
          <div><h4>Startora AI</h4><p>Learn, plan and track your startup in one place.</p></div>
          <div><h4>Explore</h4><ul>${LINKS.slice(1, 5).map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join("")}</ul></div>
          <div><h4>Contact</h4><p>support@startsmart.ai</p></div>
        </div>
        <p class="footer-bottom">© 2026 Startora AI</p>
      </footer>`;
  }

  /* ---------- floating chatbot ---------- */
  function initChatbot() {
    if (document.body.dataset.chatbot === "off") return;
    let messages = [], busy = false, canSave = false;

    const wrap = document.createElement("div");
    wrap.innerHTML = `
     <button id="chat-toggle" class="chat-fab" data-requires-login>💬</button>
      <div id="chatbot" class="hidden" role="dialog" aria-label="Startora AI chat">
        <div class="cb-head"><span>Startora AI</span><div><button id="cb-clear">Clear</button><button id="cb-close" aria-label="Close">✕</button></div></div>
        <div id="cb-log" aria-live="polite"></div>
        <form class="cb-form"><input id="cb-input" maxlength="500" placeholder="Ask about startups, finance, schemes..." autocomplete="off"><button id="cb-send">Send</button></form>
      </div>`;
    document.body.append(...wrap.children);

    const box = document.getElementById("chatbot"), log = document.getElementById("cb-log"),
          input = document.getElementById("cb-input"), send = document.getElementById("cb-send");

    const md = (t) => (window.marked && window.DOMPurify) ? DOMPurify.sanitize(marked.parse(t)) : null;
    function bubble(role, text) {
      const d = document.createElement("div");
      d.className = "cb-msg " + (role === "user" ? "user" : "ai");
      const html = role === "user" ? null : md(text);
      if (html) d.innerHTML = html; else d.textContent = text;
      log.appendChild(d); log.scrollTop = log.scrollHeight;
      return d;
    }
    function render() {
      log.innerHTML = "";
      if (!messages.length) bubble("assistant", "Hello! Ask me about startup ideas, finance or business planning.");
      messages.forEach((m) => bubble(m.role, m.content));
    }
    // Chat history is saved on the server for the logged-in user only.
    const save = () => { if (canSave) UD.set("chat", messages.slice(-30)); };

    async function ask(text) {
      if (!text || busy) return;
      const history = messages.slice(-8);
      messages.push({ role: "user", content: text });
      bubble("user", text); input.value = ""; busy = true; send.disabled = true;
      const pending = bubble("assistant", "Thinking...");
      try {
        const res = await fetch(`${API_BASE}/api/ai/chat`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, history }),
        });
        if (!res.ok) throw new Error();
        const { reply } = await res.json();
        const html = md(reply);
        if (html) pending.innerHTML = html; else pending.textContent = reply;
        messages.push({ role: "assistant", content: reply });
      } catch {
        pending.textContent = "Could not reach the server. Please try again.";
        messages.pop();
      }
      log.scrollTop = log.scrollHeight; save(); busy = false; send.disabled = false; input.focus();
    }

    const toggle = () => box.classList.toggle("hidden");
    document.getElementById("chat-toggle").onclick = toggle;
    document.getElementById("cb-close").onclick = toggle;
    document.getElementById("cb-clear").onclick = () => { messages = []; save(); render(); };
    box.querySelector("form").onsubmit = (e) => { e.preventDefault(); ask(input.value.trim()); };
    render();

    // load this user's saved chat
    UD.get("chat").then((r) => {
      if (r.loggedIn && !r.error) {
        canSave = true;
        if (Array.isArray(r.value) && !messages.length) { messages = r.value; render(); }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => { renderHeader(); renderFooter(); initChatbot(); });
})();