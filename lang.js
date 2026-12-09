// Shared with the rest of aitrd.xyz:
// - language switch: the choice lives in the "lang" cookie (read by the Worker)
//   and localStorage (read by the homepage)
// - account chip: shows who is signed in to the site-wide aitrd.xyz account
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

  var chip = document.querySelector("[data-account-chip]");
  if (chip) {
    chip.href = "/account?next=" + encodeURIComponent(window.location.pathname);
    fetch("/api/account/me", { credentials: "same-origin" })
      .then(function (response) {
        return response.ok ? response.json() : { account: null };
      })
      .then(function (data) {
        if (!data.account) return;
        chip.textContent = data.account.email;
        chip.title = data.account.email;
        chip.href = "/account";
        chip.classList.add("is-signed-in");
      })
      .catch(function () {});
  }
})();
