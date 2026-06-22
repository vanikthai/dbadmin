//public/js/theme.js

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("themeBtn");

  if (!btn) {
    console.error("themeBtn not found");
    return;
  }

  btn.addEventListener("click", () => {
    const html = document.documentElement;

    html.classList.toggle("dark");

    const isDark = html.classList.contains("dark");

    localStorage.setItem("theme", isDark ? "dark" : "light");

    console.log("Theme changed:", isDark ? "dark" : "light");
  });
});
