/* Startora AI footer
   Use on any page that has <div id="site-footer"></div>:
   add <link rel="stylesheet" href="css/footer.css"> in <head>
   and <script src="js/footer.js"></script> after js/layout.js. */
(function () {
  var year = new Date().getFullYear();

  var html =
    '<footer class="pro-footer">' +
      '<div class="pf-grid">' +

        '<div class="pf-brand">' +
          '<div class="pf-logo">🚀 Startora AI</div>' +
          '<p class="pf-tag">Learn • Plan • Grow</p>' +
          '<p>An AI-powered platform that helps new entrepreneurs learn, plan and manage their startup, all in one place.</p>' +
        '</div>' +

        '<div>' +
          '<h4>Explore</h4>' +
          '<ul>' +
            '<li><a href="home.html">Home</a></li>' +
            '<li><a href="learn.html">Learn with AI</a></li>' +
            '<li><a href="books.html">Books</a></li>' +
            '<li><a href="Finance.html">Finance</a></li>' +
            '<li><a href="Schemes.html">Schemes</a></li>' +
            '<li><a href="aboutus.html">About Us</a></li>' +
          '</ul>' +
        '</div>' +

        '<div>' +
          '<h4>What you get</h4>' +
          '<ul>' +
            '<li>🤖 AI tutor with quizzes</li>' +
            '<li>📚 Business books search</li>' +
            '<li>📊 Income and expense tracker</li>' +
            '<li>🏛️ Government schemes guide</li>' +
          '</ul>' +
        '</div>' +

        '<div>' +
          '<h4>Connect</h4>' +
          '<p>Designed and built by <b>Madhuri Gulbhile</b></p>' +
          '<div class="pf-social">' +
            '<a href="https://github.com/madhurigulbhile" target="_blank" rel="noopener">GitHub</a>' +
            '<a href="https://www.linkedin.com/in/madhuri-gulbhile-964436373" target="_blank" rel="noopener">LinkedIn</a>' +
          '</div>' +
        '</div>' +

      '</div>' +
      '<div class="pf-bottom">© ' + year + ' Startora AI &nbsp;•&nbsp; Made with 💜 in India</div>' +
    '</footer>';

  function render() {
    var el = document.getElementById("site-footer");
    if (!el || el.querySelector(".pro-footer")) return;
    el.innerHTML = html;
  }

  render();

  // Agar layout.js footer baad mein daale, to ye footer dobara laga dega
  var target = document.getElementById("site-footer");
  if (target) {
    new MutationObserver(render).observe(target, { childList: true });
  }
})();