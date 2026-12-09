// Shared pieces for the Art Museum room studio (flashlight, interview, drawing, art terms): one way to open a dialog,
// the WIDA domain strip with its Rive progress medallion (rive/progress), and a "say it" button that types what the
// learner says (src/stt.js). Every piece works without Rive and without speech recognition.
import { DOMAINS, addDomain, domainView } from "../art-museum/studio-model.js";
import { startProgressRive } from "../progress-rive.js";
import { canDictate, startDictation } from "../stt.js";
import { html, raw, toHtml } from "../util.js";

const openDialogs = new Set();
/** Close every studio dialog (the view is leaving). */
export function closeDialogs() {
  for (const d of [...openDialogs]) if (d.open) d.close();
  openDialogs.clear();
}

/** Open `markup` (one <dialog>) as a modal. Returns { dlg, wrap }. `onClose` runs once when it closes. */
export function openDialog(markup, onClose) {
  const wrap = document.createElement("div");
  wrap.className = "am";
  wrap.style.display = "contents";
  wrap.innerHTML = toHtml(markup);
  document.body.append(wrap);
  const dlg = wrap.querySelector("dialog");
  openDialogs.add(dlg);
  dlg.addEventListener("close", () => {
    openDialogs.delete(dlg);
    wrap.remove();
    onClose?.();
  });
  dlg.addEventListener("click", (event) => {
    if (event.target.closest("[data-am-dlg-close]")) dlg.close();
  });
  dlg.showModal();
  return { dlg, wrap };
}

/** The ✕ button every studio dialog shares. */
export const closeButtonHTML = (I, label) =>
  html`<button type="button" class="am-dark-close" data-am-dlg-close aria-label="${label}">
    ✕
  </button>`;

/** Small domain tags in a dialog header: which kinds of language this activity uses. */
export function domainTagsHTML(I, ids) {
  return html`<ul
    class="am-domain-tags"
    aria-label="${I.S("Language you use here", "Lenguaje que usas aquí")}"
  >
    ${DOMAINS.filter((d) => ids.includes(d.id)).map((d) => html`<li><span aria-hidden="true">${d.icon}</span> ${I.T(d.en, d.es)}</li>`)}
  </ul>`;
}

/** The static medallion: a ring filled to `pct`, a star, and three pips lit up to `level`. */
const medalSVG = (pct, level) =>
  `<svg class="pr-svg" viewBox="0 0 240 180" aria-hidden="true" focusable="false"><circle class="pr-track" cx="120" cy="82" r="56"/><circle class="pr-arc" cx="120" cy="82" r="56" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 120 82)"/><circle class="pr-disc" cx="120" cy="82" r="34"/><path class="pr-star" d="M120 62 L125.9 73.9 L139 75.8 L129.5 85.1 L131.8 98.2 L120 92 L108.2 98.2 L110.5 85.1 L101 75.8 L114.1 73.9 Z"/>${[96, 120, 144]
    .map((cx, i) => `<circle class="pr-pip${level > i ? " is-lit" : ""}" cx="${cx}" cy="160" r="7"/>`)
    .join("")}</svg>`;

/** The room's language strip: a progress medallion (Rive draws over the SVG) and the four domains, lit or not. */
export function domainStripHTML(I, band, roomId, list) {
  const v = domainView(list);
  const svg = medalSVG(Math.round(v.progress * 100), v.level);
  return html`<section class="am-domains" data-am-domains aria-labelledby="amDomainsTitle">
    <div
      class="pr-stage am-domains-medal"
      role="img"
      aria-label="${I.S(`${v.done} of 4 kinds of language used in this gallery`, `${v.done} de 4 tipos de lenguaje usados en esta galería`)}"
      data-progress-rive="art-room"
      data-band="${band}:${roomId}"
      data-progress="${String(v.progress)}"
      data-level="${String(v.level)}"
      data-milestones="${String(v.milestones)}"
    >
      ${raw(svg)}
    </div>
    <div class="am-domains-copy">
      <h2 id="amDomainsTitle">
        ${I.T("Your language in this gallery", "Tu lenguaje en esta galería")}
      </h2>
      <ul class="am-domain-list">
        ${DOMAINS.map((d) => {
          const on = (list || []).includes(d.id);
          return html`<li class="${on ? "is-on" : ""}">
            <span class="am-domain-ico" aria-hidden="true">${on ? "✓" : d.icon}</span>
            <span
              ><strong>${I.T(d.en, d.es)}</strong
              >${on ? html`<span class="visually-hidden">${I.S(" (done)", " (hecho)")}</span>` : ""}
              <small>${I.T(d.how[0], d.how[1])}</small></span
            >
          </li>`;
        })}
      </ul>
    </div>
  </section>`;
}

/**
 * Note that the learner used a domain in this room. Saves it, and when it is new, redraws the strip in place (the
 * medallion's stamp fires because the milestone count went up this session).
 */
export function markDomain(h, band, roomId, id, I) {
  if (!roomId) return;
  const p = h.load(band);
  const { list, fresh } = addDomain(p.lab.domains?.[roomId], id);
  if (!fresh) return;
  h.save(band, { ...p, lab: { ...p.lab, domains: { ...p.lab.domains, [roomId]: list } } });
  const strip = document.querySelector("[data-am-domains]");
  if (strip && I) {
    strip.outerHTML = toHtml(domainStripHTML(I, band, roomId, list));
    startProgressRive();
  }
}

/** A "say it" button for a text box: speech becomes editable text. Hidden when the browser cannot recognise speech. */
export function dictateButtonHTML(I, target) {
  if (!canDictate()) return "";
  return html`<button
    type="button"
    class="am-say-btn"
    data-am-dictate="${target}"
    aria-pressed="false"
  >
    <span aria-hidden="true">🎤</span> <span data-am-dictate-label>${I.T("Say it", "Dilo")}</span>
  </button>`;
}

/** Wire every dictate button inside `root`. `onSpoken(text, box)` runs when the learner stops with words. */
export function wireDictation(root, I, onSpoken) {
  let session = null;
  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-am-dictate]");
    if (!btn) return;
    const box = root.querySelector(btn.dataset.amDictate);
    const label = btn.querySelector("[data-am-dictate-label]");
    if (session) {
      const s = session;
      session = null;
      const text = (await s.stop()) || box?.value || "";
      btn.setAttribute("aria-pressed", "false");
      label.textContent = I.S("Say it", "Dilo");
      if (text.trim()) onSpoken?.(text, box);
      return;
    }
    const before = box?.value || "";
    session = await startDictation({
      onText: ({ text }) => {
        if (box) box.value = `${before}${before && text ? " " : ""}${text}`.slice(0, 600);
      },
      onError: () => {
        session = null;
        btn.setAttribute("aria-pressed", "false");
        label.textContent = I.S("Say it", "Dilo");
      },
    });
    if (!session) return;
    btn.setAttribute("aria-pressed", "true");
    label.textContent = I.S("Stop", "Parar");
  });
  return () => session?.stop();
}
