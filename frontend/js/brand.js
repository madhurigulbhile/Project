(function () {
  var css =
    ".brand{display:flex;align-items:center}" +
    ".brand a{display:flex;align-items:center}" +
    ".brand-logo{height:52px;width:auto;display:block}" +
    ".brand-logo.on-dark{display:none}" +
    "body:not(.theme-light) .brand-logo.on-light{display:none}" +
    "body:not(.theme-light) .brand-logo.on-dark{display:block}" +
    "@media (max-width:800px){.brand-logo{height:42px}}";

  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var imgs =
    '<img class="brand-logo on-light" src="image/logo.png" alt="Startora AI">' +
    '<img class="brand-logo on-dark" src="image/logo-white.svg" alt="Startora AI">';

  function apply() {
    document.querySelectorAll(".brand").forEach(function (el) {
      if (el.querySelector(".brand-logo")) return;
      var insideLink = el.tagName === "A" || el.closest("a");
      el.innerHTML = insideLink ? imgs : '<a href="Home.html">' + imgs + "</a>";
    });
  }

  apply();
  new MutationObserver(apply).observe(document.documentElement, { childList: true, subtree: true });
})();