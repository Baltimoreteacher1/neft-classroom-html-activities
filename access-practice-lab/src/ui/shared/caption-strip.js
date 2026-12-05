// Caption strip: a live-region display of caption lines. It shows text only; it stores nothing. It follows the
// reader's display settings (text size, spacing and font come from the page's lp:a11y root values because
// everything is sized in rem and inherits), and it never animates: new lines appear without motion.
// Hooks: "Say it again simpler" asks the caller for an easier version of one line; "Check this" marks a line whose
// words the caller is not sure of (low confidence) so the reader knows to double check it.
import { esc, html, raw, toHtml } from "../../util.js";

// Optional extra lines under a caption (a simpler version, a home-language line): [{ label, text, lang? }], all escaped text.
const belowHTML = (below) =>
  Array.isArray(below)
    ? below
        .filter((b) => b && typeof b.text === "string" && b.text)
        .map(
          (b) =>
            `<span class="lp-caption__below"><strong>${esc(b.label ?? "")}</strong> <span${b.lang ? ` lang="${esc(b.lang)}"` : ""}>${esc(b.text)}</span></span>`,
        )
        .join("")
    : "";

const lineHTML = (I, line, { showSimpler, showCheck }) => {
  const low = line.lowConfidence === true;
  const simpler = showSimpler && line.id != null
    ? `<button type="button" class="btn ghost small" data-act="simpler" data-id="${esc(line.id)}">${esc(I.S("Say it again simpler", "Dilo de nuevo más simple"))}</button>`
    : "";
  const flag = low
    ? `<span class="lp-caption__flag" data-flag="check">${esc(I.S("Check this", "Revise esto"))}</span>`
    : "";
  // `checkable` lets a caller offer the flag on any line, not only a low-confidence one (live captions: a student can doubt any line).
  const check = showCheck && (low || line.checkable === true) && line.id != null
    ? `<button type="button" class="btn ghost small" data-act="check" data-id="${esc(line.id)}">${esc(I.S("Tell the teacher to check this", "Pedir al docente que revise esto"))}</button>`
    : "";
  return `<p class="lp-caption__line" data-id="${esc(line.id ?? "")}"${low ? ' data-low="true"' : ""}><span class="lp-caption__text"${line.lang ? ` lang="${esc(line.lang)}"` : ""}>${esc(line.text)}</span>${flag}<span class="lp-caption__actions">${simpler}${check}</span>${belowHTML(line.below)}</p>`;
};

/** renderCaptionStripHTML({ I, lines: [{ id, text, lang?, lowConfidence?, checkable?, below? }], showSimpler, showCheck, label? }) -> markup. */
export function renderCaptionStripHTML({ I, lines = [], showSimpler = true, showCheck = true, label } = {}) {
  const opts = { showSimpler, showCheck };
  return toHtml(
    html`<section class="lp-caption-strip" aria-label="${label ?? I.S("Captions", "Subtítulos")}">
      <div class="lp-caption-strip__log" role="log" aria-live="polite" aria-relevant="additions text">${raw(lines.map((l) => lineHTML(I, l, opts)).join(""))}</div>
      ${lines.length ? "" : html`<p class="lp-caption-strip__empty">${I.T("Captions will show here.", "Los subtítulos se mostrarán aquí.")}</p>`}
    </section>`,
  );
}

/**
 * wireCaptionStrip(root, { I, onSimpler(id), onCheck(id), maxLines = 6, showSimpler, showCheck })
 * -> { setLines(lines), append(line), destroy }. `append` keeps the last `maxLines` lines so the log never grows without bound.
 */
export function wireCaptionStrip(root, { I, onSimpler, onCheck, maxLines = 6, showSimpler = true, showCheck = true } = {}) {
  let lines = [];
  const paint = () => {
    const log = root.querySelector(".lp-caption-strip__log");
    if (!log) return;
    log.innerHTML = lines.map((l) => lineHTML(I, l, { showSimpler, showCheck })).join("");
    const empty = root.querySelector(".lp-caption-strip__empty");
    if (empty) empty.hidden = lines.length > 0;
  };
  const click = (e) => {
    const b = e.target.closest?.("[data-act]");
    if (!b || !root.contains(b)) return;
    if (b.dataset.act === "simpler") onSimpler?.(b.dataset.id);
    if (b.dataset.act === "check") onCheck?.(b.dataset.id);
  };
  root.addEventListener("click", click);
  return {
    setLines(next) {
      lines = next.slice(-maxLines);
      paint();
    },
    append(line) {
      lines = [...lines, line].slice(-maxLines);
      paint();
    },
    destroy: () => root.removeEventListener("click", click),
  };
}
