// Luma entry point, loaded on the family pages. Small on purpose: it draws the launcher (and, on the Families
// page, the welcome with the four starting choices) and loads the full panel only when Luma opens.
// It greets on the Families page and the ACCESS lab's family start (showLuma) every time they open, even after a
// family closed it on an earlier visit, and never plays sound unasked.
import { mountAvatar } from "./avatar.js";
import { iconSvg } from "./icons.js";
import { PREFS_KEY, pick, sanitizePrefs } from "./contract.js";
import { STARTS } from "./knowledge.js";
import { el, S, t, put } from "./ui.js";

const prefs = (() => {
  try {
    return sanitizePrefs(JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"));
  } catch {
    return sanitizePrefs({});
  }
})();
const lang = () => {
  if (prefs.lang) return prefs.lang;
  const root = document.documentElement;
  return root.getAttribute("data-ui-lang") === "es" || /^es\b/.test(root.lang) ? "es" : "en";
};

let launcher = null;
let loading = null;
let panelRef = null;
async function open(opts = {}) {
  loading ||= import("./panel.js");
  const { openLuma } = await loading;
  const p = openLuma({ opener: launcher, ...opts });
  panelRef = p;
  if (launcher) launcher.hidden = true;
  return p;
}

function makeLauncher() {
  launcher = el(
    "button.luma-launcher",
    {
      type: "button",
      "aria-haspopup": "dialog",
      on: { click: () => open({ opener: launcher }) },
    },
    el("span.luma-launcher-face", { "aria-hidden": "true" }),
    el("span.luma-launcher-text"),
  );
  document.body.append(launcher);
  mountAvatar(launcher.querySelector(".luma-launcher-face"), {
    size: 44,
    title: "",
    motion: "reduced",
  });
  launcher.querySelector("svg")?.setAttribute("aria-hidden", "true");
  const label = () => {
    const visibleLabel = t("open", lang());
    launcher.querySelector(".luma-launcher-text").textContent = visibleLabel;
    launcher.setAttribute("aria-label", visibleLabel);
  };
  label();
  document.addEventListener("lp:lang", label);
  document.addEventListener("luma:closed", () => {
    launcher.hidden = false;
    launcher.focus();
  });
  document.addEventListener("luma:minimized", () => {
    launcher.hidden = false;
  });
}

/** The welcome on the Families page: a large live Luma, one line, the four choices and a question box. */
function mountHome(host) {
  const figure = el("div.luma-home-figure");
  const words = el("div.luma-home-words");
  const choices = el("div.luma-home-choices", { role: "group" });
  const q = el("input.luma-input", {
    type: "text",
    id: "luma-home-q",
    maxlength: "400",
    autocomplete: "off",
  });
  const qLabel = el("label.luma-sr", { for: "luma-home-q" });
  const go = el("button.luma-btn.luma-primary", { type: "submit" });
  const form = el(
    "form.luma-home-ask",
    {
      role: "search",
      on: {
        submit: (e) => {
          e.preventDefault();
          if (q.value.trim()) open({ ask: q.value.trim(), opener: go }).then(() => (q.value = ""));
        },
      },
    },
    qLabel,
    q,
    go,
  );
  put(host, figure, el("div.luma-home-main", {}, words, choices, form));
  host.classList.add("luma-home");
  const avatar = mountAvatar(figure, { size: 168, title: "Luma", motion: prefs.motion });
  const draw = () => {
    const l = lang();
    put(words, 
      el("h2.luma-home-title", {
        id: "luma-home-title",
        text: l === "es" ? "Conozca a Luma, su guía para familias" : "Meet Luma, your family guide",
      }),
      el("p", { lang: l, text: pick(S.welcome, l) }),
    );
    host.setAttribute("aria-labelledby", "luma-home-title");
    put(choices, 
      ...STARTS.map((s) =>
        el(
          "button.luma-home-choice",
          {
            type: "button",
            "data-start": s.id,
            on: { click: (e) => open({ start: s.id, opener: e.currentTarget }) },
          },
          el("span.luma-home-icon", { "data-icon": s.icon, "aria-hidden": "true", svg: iconSvg(s.icon) }),
          pick(s.label, l),
        ),
      ),
      el(
        "button.luma-home-choice",
        {
          type: "button",
          "data-start": "hub",
          on: { click: (e) => open({ start: "hub", opener: e.currentTarget }) },
        },
        el("span.luma-home-icon", { "data-icon": "explore", "aria-hidden": "true", svg: iconSvg("explore") }),
        l === "es" ? "Ver todo lo que Luma puede hacer" : "See everything Luma can do",
      ),
    );
    q.placeholder = t("type", l);
    qLabel.textContent = t("typeLabel", l);
    go.textContent = t("send", l);
  };
  draw();
  document.addEventListener("lp:lang", draw);
  // A friendly wave the first time only; after that Luma simply waits.
  if (!prefs.seenIntro) {
    avatar.set("greeting");
    setTimeout(() => avatar.set("idle"), 2400);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, seenIntro: true }));
    } catch {}
  }
  for (const b of choices.querySelectorAll("button")) {
    b.addEventListener("pointerenter", () => avatar.set("pointing"));
    b.addEventListener("focus", () => {
      avatar.set("pointing");
      const r = b.getBoundingClientRect();
      avatar.look(r.left + r.width / 2, r.top + r.height / 2);
    });
    b.addEventListener("pointerleave", () => avatar.set("idle"));
  }
}

/** The families page's "Step-by-step guides": each button plays its demo right there (demo-player.js, on demand). */
function mountDemos(section) {
  const stage = section.querySelector("[data-luma-demo-stage]");
  if (!stage) return;
  for (const b of section.querySelectorAll("button[data-luma-demo]")) {
    b.hidden = false;
    b.addEventListener("click", async () => {
      const { mountDemo } = await import("./demo-player.js");
      // On a phone Luma's panel is a bottom sheet over the page: tuck it away so the guide is in view.
      if (panelRef && !panelRef.root.hidden && matchMedia("(max-width: 640px)").matches) panelRef.minimize();
      for (const o of section.querySelectorAll("button[data-luma-demo]")) o.setAttribute("aria-pressed", String(o === b));
      const player = mountDemo(stage, b.dataset.lumaDemo, { lang: lang(), opener: b, motion: prefs.motion });
      if (player) stage.scrollIntoView({ block: "nearest" });
    });
  }
  section.querySelector("[data-luma-demo-nojs]")?.setAttribute("hidden", "");
}

function boot() {
  for (const s of document.querySelectorAll("[data-luma-demos]")) mountDemos(s);
  const full = document.querySelector("[data-luma-full]");
  if (full) {
    open({ full: true, host: full });
    return;
  }
  makeLauncher();
  const home = document.querySelector("[data-luma-home]");
  if (home) {
    mountHome(home);
    // The welcome already offers everything the launcher does: tuck the launcher away while it is on screen.
    new IntersectionObserver(([e]) => launcher.classList.toggle("is-tucked", e.isIntersecting), { threshold: 0.25 }).observe(home);
  }
  // Luma opened the page the family is on (a "Go there" from the panel): keep the conversation going here.
  let reopen = false;
  try {
    reopen = sessionStorage.getItem("luma:open") === "1";
    sessionStorage.removeItem("luma:open"); // one page change only; a plain link later does not reopen Luma
  } catch {}
  // On the families page Luma is always open as the page opens (Joel, 2026-12-06), silently and without taking
  // focus. Closing it hides it for this visit only.
  if (reopen || home) open({ resumed: true });
}

/* ---------- single-page apps: the ACCESS Practice Lab's family start view ---------- */
let shown = false;
/** Show Luma while a family view is on screen: launcher plus a silent greeting, every time the view opens.
 *  Safe to call on every render. */
function ensureLauncher() {
  if (!document.querySelector('link[href*="/lp/assets/luma/luma.css"]')) {
    const css = new URL("./luma.css", import.meta.url);
    css.search = new URL(import.meta.url).search;
    document.head.append(el("link", { rel: "stylesheet", href: css.href }));
  }
  if (!launcher) makeLauncher();
  else if (!launcher.isConnected) document.body.append(launcher);
}
export function showLuma() {
  ensureLauncher();
  if (shown) return;
  shown = true;
  launcher.hidden = false;
  open({ resumed: true });
}
/** Open Luma on a topic from another part of the page (the homepage flow charts, lp/assets/pathfinder.js).
 *  opts: { start: an intent id from knowledge.js, or "together" / "school" / "hub"; opener: the button }. */
export function askLuma(opts = {}) {
  ensureLauncher();
  shown = true;
  return open(opts);
}
/** The view is going away (a student activity may come next): remove Luma without counting it as closed. */
export async function hideLuma() {
  shown = false;
  launcher?.remove();
  if (loading) (await loading).hideLuma();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
