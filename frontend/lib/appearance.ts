export const appearanceKey = "concordat.appearance";

// Rendered in the document head so the first paint uses the selected palette.
export const appearanceScript = `(() => {
  const key = ${JSON.stringify(appearanceKey)};
  const system = matchMedia("(prefers-color-scheme: dark)");
  function sync() {
    let saved;
    try { saved = localStorage.getItem(key); } catch {}
    document.documentElement.classList.toggle("dark",
      saved === "dark" || (saved !== "light" && system.matches));
  }
  sync();
  system.addEventListener("change", sync);
  window.addEventListener("storage", e => { if (!e.key || e.key === key) sync(); });
})();`;
