// Helpers shared by the My Class, Class snapshot and Flexible groups pages (area "cls"): domain names, program
// flags, level cells with their source badge, and a repaint that keeps focus and typed values across re-renders.
import {
  DOMAINS,
  domainLevel,
  isApproachingLongTerm,
  isExited,
  isLongTerm,
  isNewcomer,
  isRecentlyExited,
  overallLevel,
  tierOf,
} from "../engine.js";
import { esc, levelText, sourceBadge, t } from "../ui.js";

export { DOMAINS };
export const domName = (d) => t(`ss.cls.dom.${d}`);
export const gradeName = (g) => (g === 0 ? "K" : typeof g === "number" && g >= 1 ? String(g) : "—");

/** The program flags for one student, in a fixed order, as i18n key suffixes. */
export function flagsOf(s, today) {
  const p = s.profile || {};
  const out = [];
  if (isNewcomer(s, today)) out.push("newcomer");
  if (isApproachingLongTerm(p, today)) out.push("approaching");
  if (isLongTerm(p, today)) out.push("longTerm");
  if (isRecentlyExited(p, today)) out.push("exited");
  else if (isExited(p, today)) out.push("exitedOld");
  if (p.interrupted) out.push("sife");
  if (p.refusal) out.push("refusal");
  return out;
}
export const flagChips = (s, today) => {
  const f = flagsOf(s, today);
  return f.length
    ? f
        .map(
          (k) =>
            `<span class="chip${k === "newcomer" || k === "sife" ? " amber" : ""}">${esc(t(`ss.cls.flag.${k}`))}</span>`,
        )
        .join(" ")
    : `<span class="muted">${esc(t("ss.cls.flag.none"))}</span>`;
};

/** "3.1 · Moderate support [Teacher observed]" for one domain, or "No level yet". */
export function domainCell(s, d) {
  const lv = domainLevel(s, d);
  if (!lv) return `<span class="muted">${esc(t("ss.tier.unscored"))}</span>`;
  const tier = tierOf(lv.value);
  return `<span class="ss-cls-lv">${esc(levelText(lv))}</span> <span class="ss-cls-tier ss-cls-tier-${tier}">${esc(t(`ss.tier.${tier}`))}</span>${sourceBadge(lv)}`;
}
export function overallCell(s) {
  const o = overallLevel(s);
  return o
    ? `<span class="ss-cls-lv">${esc(levelText(o))}</span>${sourceBadge(o)}`
    : `<span class="muted">—</span>`;
}

/** The nickname warning shown above every way to enter students. */
export const nameWarning = () =>
  `<p class="ss-warn ss-cls-namewarn" role="note"><strong>${esc(t("ss.cls.warn.h"))}</strong> ${esc(t("ss.cls.warn.p"))}</p>`;

/**
 * Replace a mount's HTML and keep the person's place: the focused control (by id), the scroll position and the
 * values of fields marked data-keep. `after` runs before focus is restored (for widgets built with DOM APIs).
 */
export function paint(el, html, after, focusId) {
  const active = document.activeElement;
  const id = focusId || (active && el.contains(active) ? active.id : "");
  const kept = new Map();
  for (const f of el.querySelectorAll("[data-keep][id]"))
    kept.set(f.id, f.type === "checkbox" || f.type === "radio" ? f.checked : f.value);
  const y = scrollY;
  el.innerHTML = html;
  for (const [k, v] of kept) {
    const f = el.querySelector(`#${CSS.escape(k)}`);
    if (!f || f.hasAttribute("data-fresh")) continue;
    if (typeof v === "boolean") f.checked = v;
    else f.value = v;
  }
  after?.();
  if (id) {
    const target = document.getElementById(id);
    if (target) target.focus({ preventScroll: true });
  }
  if (Math.abs(scrollY - y) > 2) scrollTo(0, y);
}

/** A polite status line for results of actions (the page's own live region, kept out of the repaint). */
export function statusLine(el) {
  let s = el.parentElement.querySelector("[data-cls-status]");
  if (!s) {
    s = document.createElement("p");
    s.className = "visually-hidden";
    s.setAttribute("role", "status");
    s.setAttribute("data-cls-status", "");
    el.before(s);
  }
  return (msg) => {
    s.textContent = "";
    setTimeout(() => {
      s.textContent = msg;
    }, 30);
  };
}

/** The tool mount re-renders often: keep it out of the live region and announce through statusLine instead. */
export function quietMount(el) {
  el.removeAttribute("aria-live");
  return el;
}

/** Most common grade in a list of students (for strategy recommendations), or undefined. */
export function commonGrade(students) {
  const m = new Map();
  for (const s of students) {
    const g = s.profile?.grade;
    if (typeof g === "number") m.set(g, (m.get(g) || 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
}
