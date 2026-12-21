// Shared math answer entry: upgrades a plain <input type="text"> to a MathLive
// <math-field> without taking over the page.
//
// The plain input stays the source of truth. The math field only writes into it,
// as the same text a student could have typed (see core/mathlive-to-line.js), so
// answer checking, saved work, save codes and SCORM passback read exactly what
// they read before. If MathLive does not load, the plain input keeps working.
//
// MathLive (assets/vendor/mathlive-0.111.4, self-hosted) is fetched only when the
// input is near the viewport or focused, and only on pages that call this.
//
//   enhanceMathInput(input, { label, onEnter }) -> Promise<{ insert, clear, focus, destroy } | null>
//   Resolves null (and changes nothing) when the field is disabled, unsupported,
//   already holds text, or the library fails to load within the timeout.

import { getPreferredLang } from "../core/i18n.js";
import { latexToLine } from "../core/mathlive-to-line.js";

const BASE = "/assets/vendor/mathlive-0.111.4/";
const LOAD_TIMEOUT_MS = 8000;

// What each plain-input keypad symbol means to the math field.
const KEY_LATEX = { "×": "\\times", "÷": "\\div", "²": "^{2}", "(": "(", ")": ")", "=": "=" };

let loading = null;

function loadMathLive() {
  if (!loading) {
    loading = import(/* @vite-ignore */ `${BASE}mathlive.min.mjs`).then((mod) => {
      const M = mod.MathfieldElement;
      M.fontsDirectory = `${BASE}fonts`;
      M.soundsDirectory = null; // no typing sounds, no extra requests
      return M;
    });
    loading.catch(() => {
      loading = null;
    });
  }
  return loading;
}

function whenNeeded(input) {
  return new Promise((resolve) => {
    const go = () => {
      io?.disconnect();
      input.removeEventListener("focus", go);
      resolve();
    };
    const io =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && go(), {
            rootMargin: "300px",
          })
        : null;
    input.addEventListener("focus", go);
    if (io) io.observe(input);
    else go();
  });
}

function injectStyle() {
  if (document.getElementById("math-input-style")) return;
  const s = document.createElement("style");
  s.id = "math-input-style";
  // Palette: navy #17324D, teal #1FA6A2, off-white. No purple.
  s.textContent = `
    math-field.math-input{display:block;flex:1;min-width:0;box-sizing:border-box;min-height:48px;
      padding:6px 10px;font-size:1.35rem;color:#24323f;background:#fbfcfe;border:2px solid #d7e2ed;
      border-radius:10px;--caret-color:#17324D;--selection-background-color:#cdeeed;
      --keyboard-accent-color:#17324D;--keyboard-toolbar-text-active:#17324D;
      --contains-highlight-background-color:#e2f9f5;--hue:200}
    math-field.math-input:focus-within{outline:3px solid #1d4ed8;outline-offset:1px;border-color:#1d4ed8}
    math-field.math-input::part(menu-toggle){display:none}
    @media (prefers-reduced-motion:reduce){math-field.math-input{--caret-animation:none}}`;
  document.head.appendChild(s);
}

export async function enhanceMathInput(input, { label = "", onEnter } = {}) {
  try {
    if (!input || typeof customElements === "undefined") return null;
    if (new URLSearchParams(location.search).get("mathlive") === "off") return null;
    await whenNeeded(input);
    if (input.value) return null; // never discard what the student already typed
    const M = await Promise.race([
      loadMathLive(),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), LOAD_TIMEOUT_MS)),
    ]);
    if (!input.isConnected || input.value) return null;

    const lang = getPreferredLang() === "es" ? "es" : "en";
    M.locale = lang;
    injectStyle();
    const mf = new M();
    mf.className = "math-input";
    mf.setAttribute("aria-label", label || input.getAttribute("aria-label") || "");
    mf.mathVirtualKeyboardPolicy = matchMedia("(pointer: coarse)").matches ? "auto" : "manual";
    mf.smartMode = false;
    mf.smartFence = true;
    mf.addEventListener("input", () => {
      input.value = latexToLine(mf.getValue("latex"));
    });
    mf.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      onEnter?.();
    });
    input.after(mf);
    input.hidden = true;
    input.style.display = "none"; // a page's own `display:` rule beats [hidden]
    const hadFocus = document.activeElement === input;
    if (hadFocus) mf.focus();

    return {
      insert(symbol) {
        mf.insert(KEY_LATEX[symbol] ?? symbol);
        mf.focus();
      },
      clear() {
        mf.setValue("");
        input.value = "";
      },
      focus: () => mf.focus(),
      destroy() {
        mf.remove();
        input.hidden = false;
        input.style.display = "";
      },
    };
  } catch {
    return null; // plain input keeps working
  }
}
