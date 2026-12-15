// Small helpers shared by the workspace, library, compare and insights pages: taxonomy labels in the interface
// language, recommendation reasons as text, and the polite live region each page announces status changes in.
import { L, t } from "../ui.js";

/** The label of a taxonomy id (domain, phase, KLU...) in the content language, or the id itself. */
export const lab = (list, id) => {
  const hit = (list || []).find((x) => x.id === id);
  return hit ? L(hit) : String(id ?? "");
};

/** One recommend() reason ({key: "ss.why.<k>", params}) as a sentence, ids swapped for their labels. */
export function reasonText(r, tax) {
  const p = { ...r.params };
  if (p.domain) p.domain = lab(tax.domains, p.domain);
  if (p.phase) p.phase = lab(tax.lessonPhases, p.phase);
  if (p.klu) p.klu = lab(tax.keyLanguageUses, p.klu);
  if (p.subject) p.subject = lab(tax.subjects, p.subject);
  if (p.focus) p.focus = lab(tax.focus, p.focus);
  return t(`ss.ws.why.${r.key.replace(/^ss\.why\./, "")}`, p);
}

/** Grade range as text: K, 3, K–12. */
export const gradeText = (g) => {
  const n = (x) => (x === 0 ? "K" : String(x));
  return g[0] === g[1] ? n(g[0]) : `${n(g[0])}–${n(g[1])}`;
};

/** A visually hidden polite live region appended to `host`; returns say(text). */
export function announcer(host) {
  const el = document.createElement("p");
  el.className = "visually-hidden";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  host.append(el);
  return (text) => {
    el.textContent = "";
    setTimeout(() => {
      el.textContent = text;
    }, 30);
  };
}
