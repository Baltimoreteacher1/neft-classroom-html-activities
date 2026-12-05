// Conversation extras for Luma's panel: the tools under each answer (Listen, Copy), the "thinking" dots while the
// AI helper is asked, quick answers that fit what the family is typing, small toasts, a celebration, and printing
// the conversation. Split from panel.js. Nothing here stores or sends text: Copy goes to this device's clipboard and
// Print to this device's printer.
import { pick } from "./contract.js";
import { iconSvg } from "./icons.js";
import { suggest } from "./knowledge.js";
import { el, put } from "./ui.js";

const W = {
  listen: { en: "Listen", es: "Escuchar" },
  copy: { en: "Copy", es: "Copiar" },
  copied: { en: "Copied", es: "Copiado" },
  thinking: { en: "Luma is thinking", es: "Luma está pensando" },
  quick: { en: "Quick answers", es: "Respuestas rápidas" },
};
export const word = (k, lang) => pick(W[k], lang);

/** A labelled icon button ("Listen", "Copy"): the icon is decorative, the text is the name. */
export const toolBtn = (icon, label, on, cls = "") =>
  el(
    `button.luma-tool${cls}`,
    { type: "button", on: { click: on } },
    el("span.luma-ico", { svg: iconSvg(icon), "aria-hidden": "true" }),
    el("span", { text: label }),
  );

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers: a hidden textarea and the legacy copy command.
    const ta = el("textarea.luma-sr", { "aria-hidden": "true", tabindex: "-1" });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {}
    ta.remove();
    return ok;
  }
}

/**
 * The tools under one Luma answer. `text()` returns the plain words now shown (the language mode may change);
 * `listen` is null when this device cannot speak.
 */
export function turnTools({ lang, text, listen }) {
  const copy = toolBtn("copy", word("copy", lang), async () => {
    if (await copyText(text())) {
      copy.lastChild.textContent = word("copied", lang);
      copy.classList.add("is-done");
      setTimeout(() => {
        copy.lastChild.textContent = word("copy", lang);
        copy.classList.remove("is-done");
      }, 1800);
    }
  });
  return el(
    "div.luma-turn-tools",
    {},
    listen ? toolBtn("listen", word("listen", lang), listen) : null,
    copy,
  );
}

/** Three dots while the AI helper is asked; screen readers hear the words once. */
export const thinkingTurn = (lang) =>
  el(
    "div.luma-turn.is-luma.is-thinking",
    {},
    el("span.luma-dots", { "aria-hidden": "true" }, el("i"), el("i"), el("i")),
    el("span.luma-sr", { text: `${word("thinking", lang)}…` }),
  );

/**
 * Quick answers over the composer: as the family types, up to three reviewed topics that fit. Picking one answers it
 * at once (a reviewed answer, no model). Hidden while the box is empty.
 */
export function mountSuggest(host, input, { lang, onPick }) {
  let timer = 0;
  const draw = () => {
    const q = input.value.trim();
    const hits = q.length >= 3 ? suggest(q, 3) : [];
    host.hidden = !hits.length;
    if (!hits.length) return put(host);
    const l = lang();
    put(
      host,
      el("span.luma-suggest-label", { text: word("quick", l) }),
      ...hits.map((it) =>
        el(
          "button.luma-suggest-btn",
          {
            type: "button",
            on: {
              click: () => {
                input.value = "";
                draw();
                onPick(it);
              },
            },
          },
          el("span.luma-ico", { svg: iconSvg("arrow"), "aria-hidden": "true" }),
          pick(it.label, l),
        ),
      ),
    );
  };
  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(draw, 120);
  });
  host.hidden = true;
  return { clear: () => ((input.value = ""), draw()) };
}

/** A short note that floats over the panel and leaves on its own (also announced). */
export function toast(root, text, icon = "spark") {
  root.querySelector(".luma-toast")?.remove();
  const n = el(
    "div.luma-toast",
    { role: "status" },
    el("span.luma-ico", { svg: iconSvg(icon), "aria-hidden": "true" }),
    el("span", { text }),
  );
  root.append(n);
  setTimeout(() => n.remove(), 4200);
}

/** A burst of light over the panel. Only when movement is on; pieces are placed by CSS (no inline styles). */
export function celebrate(root, motionOn) {
  if (!motionOn) return;
  root.querySelector(".luma-confetti")?.remove();
  const box = el("div.luma-confetti", { "aria-hidden": "true" });
  for (let i = 0; i < 14; i++) box.append(el("i"));
  root.append(box);
  setTimeout(() => box.remove(), 1800);
}

/** Print this visit's conversation only (nothing is saved; the printer dialog can also save a PDF). */
export function printConversation() {
  document.body.classList.add("luma-print-log");
  addEventListener("afterprint", () => document.body.classList.remove("luma-print-log"), {
    once: true,
  });
  window.print();
}
