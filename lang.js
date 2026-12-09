// Language switch shared with the rest of aitrd.xyz: the choice lives in the
// "lang" cookie (read by the Worker) and localStorage (read by the homepage).
(function () {
  var current = document.documentElement.getAttribute("data-lang") || "en";

  document.querySelectorAll("[data-set-lang]").forEach(function (button) {
    var lang = button.getAttribute("data-set-lang");
    button.setAttribute("aria-pressed", String(lang === current));
    button.addEventListener("click", function () {
      if (lang === current) return;
      document.cookie = "lang=" + lang + "; path=/; max-age=31536000; samesite=lax";
      try {
        localStorage.setItem("lang", lang);
      } catch (e) {}
      var url = new URL(window.location.href);
      url.searchParams.delete("lang");
      window.location.replace(url.toString());
    });
  });
})();
