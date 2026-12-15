// Teacher notes on a pack page. They are fetched from the site's own server only when the teacher asks, and are never
// part of the page, so a shared link, a print of the page or a search result cannot show an answer.
import { contentLang, esc, L, t } from "../ui.js";

const ENDPOINT = "/api/workspace/pack-notes";
const en = (s) => `<span lang="en">${esc(s)}</span>`;

/** The notes for one pack, or throws with .missing = true when the server has none. */
export async function fetchNotes(id) {
  const r = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id }),
    cache: "no-store",
  });
  const body = await r.json().catch(() => null);
  if (!r.ok || !body?.ok) throw Object.assign(new Error(`notes ${r.status}`), { missing: r.status === 404 });
  return body.notes;
}

const sessionName = (row, id) => {
  const s = row.sessions.find((x) => x.id === id);
  return s ? `${t("ss.pack.day")} ${s.day}: ${L(s.t)}` : id;
};
/** A table whose wide content scrolls inside its own box. */
const table = (caption, heads, rows) =>
  `<div class="pk-scroll" role="region" tabindex="0" aria-label="${esc(caption)}"><table class="pk-table"><caption class="visually-hidden">${esc(caption)}</caption><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div>`;

export function notesHtml(n, row) {
  return `<h3>${esc(t("ss.pack.n.samples"))}</h3>
<p class="muted">${esc(t("ss.pack.n.samples.d"))}</p>
${n.sampleResponses
  .map(
    (s) =>
      `<section class="pk-sample"><h4>${esc(t(`ss.pack.n.lv.${levelKey(s.level)}`))}</h4><p lang="en">${esc(s.en)}</p><p lang="es" class="pk-es">${esc(s.es)}</p></section>`,
  )
  .join("")}
${contentLang() === "es" ? `<p class="note">${esc(t("ss.pack.n.english"))}</p>` : ""}
<h3>${esc(t("ss.pack.n.lead"))}</h3>
${row.sessions
  .map(
    (s) =>
      `<h4>${esc(sessionName(row, s.id))}</h4><ul>${(n.facilitation[s.id] || []).map((x) => `<li>${en(x)}</li>`).join("")}</ul>`,
  )
  .join("")}
<h3>${esc(t("ss.pack.n.key"))}</h3>
${table(
  t("ss.pack.n.key"),
  [t("ss.pack.n.session"), t("ss.pack.n.item"), t("ss.pack.n.answer")],
  n.answerKey.map((a) => [esc(sessionName(row, a.session)), en(a.q), en(a.a)]),
)}
<h3>${esc(t("ss.pack.n.look"))}</h3>
${table(
  t("ss.pack.n.look"),
  [t("ss.pack.n.cue"), t("ss.pack.n.may"), t("ss.pack.n.next")],
  n.evidenceGuide.map((e) => [en(e.cue), en(e.mayShow), en(e.next)]),
)}
<h3>${esc(t("ss.pack.n.mis"))}</h3>
${table(
  t("ss.pack.n.mis"),
  [t("ss.pack.n.see"), t("ss.pack.n.try")],
  n.misconceptions.map((m) => [en(m.see), en(m.tryThis)]),
)}
<h3>${esc(t("ss.pack.n.again"))}</h3><p>${esc(L(n.tellAgain))}</p>`;
}
export const levelKey = (level) => ({ "Levels 1–2": "a", "Level 3": "b", "Levels 4+": "c" })[level];

/** The notes as a Word section, added only after the teacher has opened them. */
export function notesSection(n, row) {
  const h = (text) => ({ k: "h", text });
  const list = (items) => ({ k: "list", items });
  return {
    heading: t("ss.pack.n.word"),
    pageBreakBefore: true,
    meta: [t("ss.pack.n.word.d")],
    blocks: [
      h(t("ss.pack.n.samples")),
      ...n.sampleResponses.flatMap((s) => [
        { k: "p", text: t(`ss.pack.n.lv.${levelKey(s.level)}`), strong: true },
        { k: "p", text: s.en },
        { k: "p", text: s.es },
      ]),
      h(t("ss.pack.n.lead")),
      ...row.sessions.flatMap((s) => [
        { k: "p", text: sessionName(row, s.id), strong: true },
        list(n.facilitation[s.id] || []),
      ]),
      h(t("ss.pack.n.key")),
      list(n.answerKey.map((a) => `${sessionName(row, a.session)}. ${a.q}: ${a.a}`)),
      h(t("ss.pack.n.look")),
      list(
        n.evidenceGuide.map(
          (e) =>
            `${e.cue}. ${t("ss.pack.n.may")}: ${e.mayShow}. ${t("ss.pack.n.next")}: ${e.next}`,
        ),
      ),
      h(t("ss.pack.n.mis")),
      list(n.misconceptions.map((m) => `${m.see} ${t("ss.pack.n.try")}: ${m.tryThis}`)),
      h(t("ss.pack.n.again")),
      { k: "p", text: L(n.tellAgain) },
    ],
  };
}
