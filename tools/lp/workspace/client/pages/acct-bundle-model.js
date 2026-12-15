// Bundled exports for the preview account page: a week packet, a conference-kit set and a family-letter set.
// Pure: no DOM, no imports, so node tests read exactly what a teacher downloads. Each builder returns the document
// model that makeDocx() in /lp/assets/strategies/export.bundle.js already takes ({title, filename, sections}), and
// docHtml() turns the same model into the print sheet, so the Word file and the PDF never disagree.
// Only the block kinds makeDocx already knows are used: h, p, list, checklist.

/** The capability the server reports. Without it, and without a signed-in account, nothing here is shown. */
export const BUNDLE_CAPABILITY = "bundle_exports";
export const bundlesVisible = (me) =>
  Boolean(me?.ok !== false && me?.signedIn && me.capabilities?.includes(BUNDLE_CAPABILITY));

export const LETTER_LANGS = Object.freeze(["en", "es", "fr"]);

const text = (v) => String(v ?? "").trim();
const slug = (s) =>
  text(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "set";

/**
 * Week packet. `week` = {name, note, days: [{label, items: [{title, support, minutes, href, note}]}]}, with titles
 * and links already resolved by the page (items it cannot find are passed as {title: T("missing")}).
 */
export function weekPacket(week, T) {
  const days = week.days.map((d) => ({ ...d, items: d.items || [] }));
  const total = days.reduce((n, d) => n + d.items.length, 0);
  const overview = {
    heading: text(week.name),
    meta: [T("ss.acct.bun.week.count", { n: total })],
    blocks: [
      ...(text(week.note) ? [{ k: "p", cls: "note", text: text(week.note) }] : []),
      {
        k: "list",
        items: days.map((d) =>
          d.items.length
            ? `${d.label}: ${d.items.map((i) => text(i.title)).join("; ")}`
            : `${d.label}: ${T("ss.acct.bun.week.free")}`,
        ),
      },
    ],
  };
  const dayPages = days.map((d) => ({
    heading: d.label,
    pageBreakBefore: true,
    blocks: d.items.length
      ? d.items.flatMap((i) => [
          { k: "h", text: text(i.title) },
          ...(i.support || i.minutes
            ? [
                {
                  k: "p",
                  text: [i.support, i.minutes ? T("ss.acct.bun.week.min", { n: i.minutes }) : ""]
                    .filter(Boolean)
                    .join(" · "),
                },
              ]
            : []),
          ...(i.href ? [{ k: "p", text: i.href }] : []),
          ...(text(i.note) ? [{ k: "p", cls: "note", text: text(i.note) }] : []),
        ])
      : [{ k: "p", text: T("ss.acct.bun.week.free") }],
  }));
  return {
    title: T("ss.acct.bun.week.docTitle", { name: text(week.name) }),
    filename: `week-packet-${slug(week.weekOf || week.name)}`,
    sections: [overview, ...dayPages],
  };
}

/**
 * Family-letter set: every informational letter in one language, one letter per page. Notice drafts are left out:
 * they need the school's approval first, which the single-letter page explains. `merge` is engine.js mergeLetter,
 * which leaves a line to write on for any value not given (the student's name is never filled in here).
 */
export function letterSet({ templates, lang, values = {}, merge, langName = lang }, T) {
  if (!LETTER_LANGS.includes(lang)) throw new Error(`letter set: unknown language ${lang}`);
  const safe = { ...values, studentName: "" };
  const letters = templates.filter((x) => x.kind === "informational");
  return {
    title: T("ss.acct.bun.letters.docTitle", { lang: langName }),
    filename: `family-letters-${lang}`,
    sections: letters.map((x, n) => ({
      heading: x.title[lang] || x.title.en,
      pageBreakBefore: n > 0,
      blocks: merge(x.body[lang] || x.body.en, safe).map((p) => ({ k: "p", text: p, lang })),
    })),
  };
}

/**
 * Conference-kit set: the chosen grade bands from conference-set.json, each starting on a new page, English with
 * Spanish under it, as in the printed guides. `bands` are grade-band ids; none chosen means all of them.
 */
export function conferenceSet(data, bands, T) {
  const chosen = data.bands.filter((b) => !bands?.length || bands.includes(b.id));
  if (!chosen.length) throw new Error("conference set: no grade band chosen");
  const both = (o) => [
    { k: "p", text: o.en, lang: "en" },
    { k: "p", cls: "note", text: o.es, lang: "es" },
  ];
  const pair = (o) => `${o.en} / ${o.es}`;
  return {
    title: `${data.title.en}: ${chosen.map((b) => b.label.en).join(", ")}`,
    filename: `conference-kit-${chosen.map((b) => b.id).join("_")}`,
    sections: chosen.map((b, n) => ({
      heading: `${data.title.en} · ${b.label.en}`,
      pageBreakBefore: n > 0,
      blocks: [
        { k: "p", cls: "note", text: `${data.title.es} · ${b.label.es}`, lang: "es" },
        { k: "h", text: T("ss.acct.bun.conf.flow") },
        ...b.flow.flatMap((f) => [{ k: "p", strong: true, text: pair(f.title) }, ...both(f.text)]),
        ...b.subjects.flatMap((s) => [
          { k: "h", text: pair(s.name) },
          ...both(s.focus),
          { k: "checklist", items: s.questions.map(pair) },
        ]),
        { k: "h", text: T("ss.acct.bun.conf.phrases") },
        { k: "list", items: b.phrases.map(pair) },
        { k: "h", text: T("ss.acct.bun.conf.bring") },
        { k: "checklist", items: b.bring.map(pair) },
        { k: "h", text: T("ss.acct.bun.conf.rights") },
        { k: "list", items: b.rights.map(pair) },
      ],
    })),
  };
}

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
const langAttr = (b) => (b.lang ? ` lang="${esc(b.lang)}"` : "");

function blockHtml(b) {
  switch (b.k) {
    case "h":
      return `<h3>${esc(b.text)}</h3>`;
    case "p": {
      const cls = [b.cls === "note" ? "acct-sheet-alt" : "", b.strong ? "acct-sheet-strong" : ""]
        .filter(Boolean)
        .join(" ");
      return `<p${cls ? ` class="${cls}"` : ""}${langAttr(b)}>${esc(b.text)}</p>`;
    }
    case "list":
      return `<ul>${b.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    case "checklist":
      return `<ul class="acct-sheet-check">${b.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    default:
      throw new Error(`bundle: unknown block ${b.k}`);
  }
}

/** The print sheet for a model: same headings, same order, same words. Everything is escaped. */
export function docHtml(doc) {
  return doc.sections
    .map(
      (s) =>
        `<section class="acct-sheet-part${s.pageBreakBefore ? " acct-sheet-break" : ""}"><h2>${esc(s.heading)}</h2>${(
          s.meta || []
        )
          .map((m) => `<p class="acct-sheet-meta">${esc(m)}</p>`)
          .join("")}${(s.blocks || []).map(blockHtml).join("")}</section>`,
    )
    .join("");
}
