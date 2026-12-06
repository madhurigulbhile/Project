/* =========================================================
   authguard.js  (put this file in frontend/js/)
   - Protected pages (learn, finance...) ask guests to log in
   - Clicking a protected link, or any element with the
     attribute data-requires-login, shows a "Login required"
     popup when the user is not logged in
   Load it AFTER layout.js on every page:
   <script src="js/authguard.js"></script>
========================================================= */
(function () {
  // Pages that need a login. Add "books.html" or "schemes.html" if you want them locked too.
  var PROTECTED_PAGES = ["learn.html", "finance.html"];
  var LOGIN_PAGE = "login.html";
  var HOME_PAGE = "home.html";

  var checked = false;
  var loggedIn = false;

  function fileName(url) {
    try {
      return new URL(url, location.href).pathname.split("/").pop().toLowerCase();
    } catch (e) {
      return "";
    }
  }

  function isProtected(url) {
    return PROTECTED_PAGES.indexOf(fileName(url)) !== -1;
  }

  var onProtectedPage = isProtected(location.href);
  // Hide the page until we know the user is logged in (no flash of content)
  if (onProtectedPage) document.documentElement.style.visibility = "hidden";

  /* ---------- popup ---------- */
  function showPopup(nextPage, blocking) {
    if (document.getElementById("authPopup")) return;
    document.documentElement.style.visibility = "";

    var style = document.createElement("style");
    style.textContent =
      "#authPopup{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;" +
      "background:" + (blocking ? "#f5f3ff" : "rgba(20,10,40,.55)") + ";font-family:Poppins,Arial,sans-serif}" +
      "#authPopup .ap-card{background:#fff;border-radius:20px;padding:32px 28px;max-width:380px;width:90%;" +
      "text-align:center;box-shadow:0 20px 60px rgba(91,33,182,.25)}" +
      "#authPopup .ap-ic{font-size:44px;margin-bottom:8px}" +
      "#authPopup h3{margin:0 0 8px;font-size:22px;color:#1e1b4b}" +
      "#authPopup p{margin:0 0 22px;color:#555;font-size:15px;line-height:1.5}" +
      "#authPopup .ap-btns{display:flex;gap:10px;justify-content:center}" +
      "#authPopup button{border:0;cursor:pointer;border-radius:12px;padding:11px 24px;font-size:15px;font-weight:600;font-family:inherit}" +
      "#authPopup .ap-login{background:#6d28d9;color:#fff}" +
      "#authPopup .ap-cancel{background:#ede9fe;color:#5b21b6}";
    document.head.appendChild(style);

    var box = document.createElement("div");
    box.id = "authPopup";
    box.innerHTML =
      '<div class="ap-card">' +
      '<div class="ap-ic">🔒</div>' +
      "<h3>Login required</h3>" +
      "<p>Please log in or register to use this feature.</p>" +
      '<div class="ap-btns">' +
      '<button type="button" class="ap-login">Login</button>' +
      '<button type="button" class="ap-cancel">' + (blocking ? "Go to Home" : "Cancel") + "</button>" +
      "</div></div>";
    document.body.appendChild(box);

    box.querySelector(".ap-login").onclick = function () {
      location.href = LOGIN_PAGE + "?next=" + encodeURIComponent(nextPage || HOME_PAGE);
    };
    box.querySelector(".ap-cancel").onclick = function () {
      if (blocking) location.href = HOME_PAGE;
      else box.remove();
    };
  }

  /* ---------- check login status ---------- */
  var base = window.API_BASE || "";
  window.authReady = fetch(base + "/user", { credentials: "include" })
    .then(function (r) {
      loggedIn = r.ok;
      return r.ok ? r.json() : null;
    })
    .catch(function () {
      loggedIn = false;
      return null;
    })
    .then(function (user) {
      checked = true;
      window.CURRENT_USER = user;
      if (onProtectedPage) {
        if (loggedIn) document.documentElement.style.visibility = "";
        else showPopup(fileName(location.href), true);
      }
      return user;
    });

  /* ---------- intercept clicks for guests ---------- */
  document.addEventListener(
    "click",
    function (e) {
      if (!checked || loggedIn) return;
      var el = e.target.closest && e.target.closest("a[href], [data-requires-login]");
      if (!el) return;

      var isLink = el.tagName === "A";
      var needsLogin =
        el.hasAttribute("data-requires-login") ||
        (isLink && isProtected(el.getAttribute("href")));
      if (!needsLogin) return;

      e.preventDefault();
      e.stopImmediatePropagation();
      showPopup(isLink ? fileName(el.getAttribute("href")) : fileName(location.href), false);
    },
    true
  );
})();