/* =====================================================
   Startora AI - Profile dropdown (shared on every page)
   Works with the session-cookie login of your backend:
     GET  /user    -> who is logged in
     GET  /logout  -> ends the session
   ===================================================== */
(function () {
  /* The API uses the SAME host as the page (127.0.0.1 or localhost), so the
     session cookie is always sent. Change the port if your backend is not on 5000. */
  var API = "http://" + (location.hostname || "127.0.0.1") + ":5000";

  var LOGIN_PAGE    = "login.html";
  var REGISTER_PAGE = "register.html";

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c];
    });
  }

  /* ---------- styles ---------- */
  var css = document.createElement("style");
  css.textContent =
    ".sa-avatar{cursor:pointer;}" +
    "#saProfileMenu{position:fixed;width:290px;max-height:80vh;overflow-y:auto;background:#fff;border:1px solid #e9e5ff;border-radius:16px;" +
    "box-shadow:0 14px 34px rgba(30,27,75,.22);padding:18px;z-index:5000;display:none;font-family:'Poppins',sans-serif;color:#1e1b4b;}" +
    "#saProfileMenu.show{display:block;}" +
    "#saProfileMenu .pm-top{display:flex;align-items:center;gap:12px;margin-bottom:12px;}" +
    "#saProfileMenu .pm-av{width:46px;height:46px;border-radius:50%;background:linear-gradient(135deg,#7c3aed,#5b21b6);" +
    "color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:20px;flex-shrink:0;}" +
    "#saProfileMenu .pm-name{font-weight:600;font-size:15px;word-break:break-word;}" +
    "#saProfileMenu .pm-mail{font-size:12px;color:#6b7280;word-break:break-all;}" +
    "#saProfileMenu .pm-info{border-top:1px solid #f1eefe;margin-bottom:6px;padding-top:8px;}" +
    "#saProfileMenu .pm-row{display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:5px 0;}" +
    "#saProfileMenu .pm-row span{color:#6b7280;}" +
    "#saProfileMenu .pm-row b{font-weight:500;text-align:right;word-break:break-word;}" +
    "#saProfileMenu .pm-note{font-size:13px;color:#6b7280;margin:0 0 14px;}" +
    "#saProfileMenu .pm-btn{display:block;width:100%;text-align:center;padding:10px;border-radius:12px;border:none;" +
    "font-family:inherit;font-weight:600;font-size:14px;cursor:pointer;text-decoration:none;margin-top:8px;}" +
    "#saProfileMenu .pm-pri{background:#5b21b6;color:#fff;}" +
    "#saProfileMenu .pm-pri:hover{background:#7c3aed;}" +
    "#saProfileMenu .pm-sec{background:#ede9fe;color:#5b21b6;}" +
    "#saProfileMenu .pm-out{background:#fee2e2;color:#be123c;}" +
    "#saProfileMenu .pm-out:hover{background:#fecaca;}";
  document.head.appendChild(css);

  var menu = document.createElement("div");
  menu.id = "saProfileMenu";
  document.body.appendChild(menu);

  /* ---------- views ---------- */
  function showLoading() { menu.innerHTML = '<p class="pm-note" style="margin:0">Loading profile...</p>'; }

  function showLoggedOut(extraMsg) {
    menu.innerHTML =
      '<p class="pm-note">' + esc(extraMsg || "You are not logged in.") + '</p>' +
      '<a class="pm-btn pm-pri" href="' + LOGIN_PAGE + '">Login</a>' +
      '<a class="pm-btn pm-sec" href="' + REGISTER_PAGE + '">Register</a>';
  }

  function showUser(u) {
    var name = u.name || "User";
    var rows = [];
    if (u.email)      rows.push(["Email", u.email]);
    if (u.role)       rows.push(["I am a", u.role]);
    if (u.field)      rows.push(["Startup field", u.field]);
    if (u.experience) rows.push(["Experience", u.experience]);

    menu.innerHTML =
      '<div class="pm-top"><div class="pm-av">' + esc(name.charAt(0).toUpperCase()) + '</div>' +
      '<div><div class="pm-name">' + esc(name) + '</div>' +
      '<div class="pm-mail">' + esc(u.email || "") + '</div></div></div>' +
      (rows.length ? '<div class="pm-info">' + rows.map(function (r) {
        return '<div class="pm-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
      }).join("") + '</div>' : "") +
      '<button class="pm-btn pm-out" id="pmLogout">🚪 Logout</button>';

    menu.querySelector("#pmLogout").addEventListener("click", function () {
      this.disabled = true; this.textContent = "Logging out...";
      fetch(API + "/logout", {credentials: "include"})
        .catch(function () {})
        .then(function () { window.location.href = LOGIN_PAGE; });
    });
  }

  function loadUser() {
    showLoading();
    fetch(API + "/user", {credentials: "include"})
      .then(function (r) {
        if (r.status === 401) { showLoggedOut(); return null; }
        if (!r.ok) throw new Error("Server error " + r.status);
        return r.json();
      })
      .then(function (u) { if (u) showUser(u); })
      .catch(function (err) {
        console.error("Profile error:", err);
        showLoggedOut("Could not reach the server. Is the backend running?");
      });
  }

  /* ---------- open / close ---------- */
  function place(avatar) {
    var r = avatar.getBoundingClientRect(), w = 290;
    menu.style.top = (r.bottom + 10) + "px";
    menu.style.left = Math.min(Math.max(8, r.right - w), window.innerWidth - w - 8) + "px";
  }

  document.addEventListener("click", function (e) {
    var av = e.target.closest(".sa-avatar");
    if (av) {
      e.preventDefault();
      if (menu.classList.contains("show")) { menu.classList.remove("show"); return; }
      place(av); menu.classList.add("show"); loadUser();
      return;
    }
    if (!e.target.closest("#saProfileMenu")) menu.classList.remove("show");
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") menu.classList.remove("show"); });
  window.addEventListener("resize", function () { menu.classList.remove("show"); });
})();