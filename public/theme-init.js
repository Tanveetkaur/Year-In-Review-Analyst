(function () {
  try {
    var stored = localStorage.getItem("yir-theme") || "dark";
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var isDark = stored === "dark" || (stored === "system" && prefersDark);
    var root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
    var locale = localStorage.getItem("yir-locale");
    if (locale && /^(en|es|fr|de|hi)$/.test(locale)) {
      root.lang = locale;
    }
  } catch {
    document.documentElement.classList.add("dark");
  }
})();
