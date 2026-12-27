import { readLanguageMode, resolveHubLanguage } from "./hub-language.js";

const root = "/curriculum/family-connections/";
const path = location.pathname;
// Production serves /lessons/<id>/homework (Cloudflare drops ".html"); match both forms.
const isHomework = /\/homework(?:\.html)?$/.test(path);
const active = path.includes("/weekly-sheet/") ? "week" : path.includes("/math-studio/") ? "studio" : isHomework ? "tonight" : "tonight";
let storage = null;
try { storage = localStorage; } catch {}
let language = resolveHubLanguage({
  queryLang: new URLSearchParams(location.search).get("lang") || "",
  storedMode: readLanguageMode(storage),
  browserLanguages: navigator.languages || [navigator.language || ""],
}).language;
const links = [
  ["tonight", "Tonight", "Hoy", root],
  ["week", "This Week", "Esta semana", `${root}weekly-sheet/`],
  ["studio", "Math Studio", "Estudio matemático", `${root}math-studio/`],
];
const nav = document.querySelector(".family-shell");
if (!nav.querySelector("[data-family-tab]")) {
  for (const [id, en, es, href] of links) {
    const anchor = document.createElement("a");
    anchor.dataset.familyTab = id;
    anchor.href = href;
    anchor.textContent = language === "es" ? es : en;
    nav.append(anchor);
  }
  for (const [code, label] of [["en", "EN"], ["es", "ES"]]) {
    const button = document.createElement("button");
    button.dataset.familyLanguage = code;
    button.textContent = label;
    button.setAttribute("aria-label", code === "es" ? "ES, Español" : "EN, English");
    nav.append(button);
  }
}
const setNavLabel = (code) => nav.setAttribute("aria-label", code === "es" ? "Navegación del Estudio familiar" : "Family Math Studio navigation");
setNavLabel(language);
for (const [id, en, es, href] of links) {
  const a = nav.querySelector(`[data-family-tab="${id}"]`);
  a.href = href;
  if (id === active) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  if (!a.querySelector(".lang-en, .lang-es")) a.textContent = language === "es" ? es : en;
  if (id === "studio" && isHomework) a.href += `?lesson=${encodeURIComponent(path.split("/")[2])}`;
  if (language === "es") a.href += `${a.href.includes("?") ? "&" : "?"}lang=es`;
}
const group = nav;
for (const [code, label, short] of [["en", "English", "EN"], ["es", "Español", "ES"]]) {
  const button = group.querySelector(`[data-family-language="${code}"]`);
  button.textContent = short;
  button.setAttribute("aria-label", `${short}, ${label}`);
  button.setAttribute("aria-pressed", String(language === code));
  button.addEventListener("click", () => {
    language = code;
    setNavLabel(code);
    document.documentElement.lang = code;
    group.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", String(item.dataset.familyLanguage === code)));
    const legacy = document.querySelector(`[data-lang="${code}"]`) || document.querySelector(`[data-lang-mode="${code}"]`) || document.getElementById(`lang-${code}`);
    if (legacy && legacy !== button) legacy.click();
    else {
      try { storage?.setItem("hw_lang_mode", code); } catch {}
      if (path.includes("/weekly-sheet/")) {
        try { storage?.setItem("ws:lang", code); } catch {}
      }
      const url = new URL(location.href);
      if (code === "es") url.searchParams.set("lang", "es"); else url.searchParams.delete("lang");
      location.href = url.href;
    }
  });
}
document.documentElement.lang = language === "es" ? "es" : "en";

// The module is shared by the hub and the weekly sheet; checkboxes keep their
// established ws:v1 keys and are also reflected in the legacy homework-night key.
document.addEventListener("change", (event) => {
  const input = event.target;
  if (input.matches(".ws-check")) import("./family-state.js").then(({ setNight }) => setNight(input.dataset.date, input.checked, storage));
});
document.addEventListener("family-math-complete", () => import("./family-state.js").then(({ markToday }) => markToday(storage)));

// Case File explainer (docs/casefile/README.md): one animated card for lessons that have a matching template. It idles in
// before drawing anything and the stage itself downloads only when the card mounts; lessons without a template get nothing.
if (isHomework) {
  const bootCaseFile = () => import("/assets/casefile/boot.js").then((m) => m.bootFamilyCaseFile?.()).catch(() => document.querySelector("[data-cf-slot]")?.remove());
  "requestIdleCallback" in window ? requestIdleCallback(bootCaseFile, { timeout: 3000 }) : setTimeout(bootCaseFile, 1200);
}

// Rive loads only after the family acts, so the first view downloads none of it (docs/rive/README.md): the lesson's
// companion when Try Together opens "See it move", the Family Math Guide on the practice card at the first tap or key.
if (isHomework) {
  let booted = false;
  let acted = false;
  const boot = () => {
    if (booted) return;
    booted = true;
    import("/assets/rive/rive-math-engine.js").then((m) => m.bootFamilyHomeworkRive?.(document)).catch(() => {});
  };
  const ready = () =>
    document.querySelector("#hw_motion [data-motion-stage]") || (acted && document.querySelector("#hw_v4_card .hw-v4-stage"));
  const act = () => {
    acted = true;
    // So the hub can offer "Pick up where you left off" (tonight-plan.js). A lesson id and a time, on this device only.
    import("./tonight-plan.js").then((m) => m.rememberLesson(path.split("/")[2], storage)).catch(() => {});
    removeEventListener("pointerdown", act, true);
    removeEventListener("keydown", act, true);
    if (ready()) boot();
  };
  addEventListener("pointerdown", act, true);
  addEventListener("keydown", act, true);
  const watch = new MutationObserver(() => ready() && (watch.disconnect(), boot()));
  watch.observe(document.body, { childList: true, subtree: true });
}

// Screen-only lesson styling. Keep the hub, printable sheets and offline fallback independent.
if (isHomework) {
  const sheet = document.createElement("link");
  sheet.rel = "stylesheet";
  sheet.media = "screen";
  sheet.href = "/assets/family-studio/practice.css";
  document.head.append(sheet);
  const start = () => {
    import("/assets/family-studio/mstar.mjs")
      .then(({ mountMstar }) => mountMstar())
      .catch(() => {}); // Optional rehearsal may be unavailable offline.
    // Tonight's Game, the main way in. Units 1 and 10 and the Math at the table lessons keep their own front door.
    import("./try-first.js")
      .then(({ playsGame }) => playsGame(path.split("/")[2]) && import("/assets/family-studio/game-entry.mjs").then(({ mountGame }) => mountGame()))
      .catch(() => {}); // Offline: the lesson's own buttons stay as they were.
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
}
