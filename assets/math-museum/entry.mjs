// Lightweight invitation. The gallery code and CSS load only when the learner opens it.
const COPY = { en: ["Explore a math museum exhibit", "Optional. Change a picture of this unit's math and explain it."], es: ["Explora una exhibición de matemáticas", "Opcional. Cambia una imagen de la matemática de esta unidad y explícala."] };
let cssAdded = false;
export function mountMathMuseum(parent, context, before = null) {
  if (parent.querySelector(":scope > .math-museum")) return null;
  let lang = context.lang === "es" ? "es" : "en", api = null, loading = false;
  const root = document.createElement("details");
  root.className = "math-museum";
  root.dataset.mmRoot = "";
  const summary = document.createElement("summary");
  const body = document.createElement("div");
  body.className = "mm-host";
  root.append(summary, body);
  const label = () => { const [a, b] = COPY[lang]; summary.textContent = `${a}. ${b}`; summary.lang = lang === "es" ? "es-419" : "en"; };
  label();
  parent.insertBefore(root, before && before.parentNode === parent ? before : null);
  root.addEventListener("toggle", async () => {
    if (!root.open || api || loading) { if (!root.open) api?.stop(); return; }
    loading = true;
    if (!cssAdded) {
      cssAdded = true;
      const link = document.createElement("link"); link.rel = "stylesheet"; link.href = new URL("./museum.css", import.meta.url).href; document.head.append(link);
    }
    const mod = await import("./museum.mjs");
    api = mod.openMuseum(body, { ...context, lang });
    loading = false;
  });
  return { setLanguage(v) { lang = v === "es" ? "es" : "en"; label(); api?.setLanguage(lang); }, stop() { api?.stop(); } };
}
