// A pack as an editable Word file: the student pages, then the family page, then the teacher notes if they are open.
// Uses the block model of the shared export bundle (tools/lp/strategies/client-export.mjs).
import { L, t } from "../ui.js";
import { fileSlug } from "./pln-common.js";

const both = (o) => `${o.en} / ${o.es}`;
const bothList = (o) => o.en.map((en, i) => `${en} / ${o.es[i]}`);

/** A drawing as words: Word gets the facts of the model or map, the web page has the picture. */
function drawing(b) {
  const d = b.data;
  const items =
    b.type === "bars"
      ? d.bars.map((x) => `${x.label}: ${x.filled}/${x.parts} ${d.filledWord}`)
      : b.type === "loop"
        ? d.arrows.map((a) => {
            const name = (id) => d.nodes.find((n) => n.id === id).label;
            return `${name(a.from)} → ${name(a.to)}: ${both(a.label)}`;
          })
        : [
            ...(d.zones || []).map((z) => `${z.label}: ${z.from} to ${z.to}`),
            ...(d.places || []).map((p) => `${p.mark}: ${both(p.name)} (${p.at})`),
            both(d.scale),
            ...(d.notes ? bothList(d.notes) : []),
          ];
  return [
    { k: "h", text: both(b.title) },
    { k: "p", text: both(b.alt) },
    { k: "list", items, ordered: b.type === "loop" },
  ];
}

const TO_WORD = {
  passage: (b) => [{ k: "h", text: b.title }, ...b.paras.map((text) => ({ k: "p", text }))],
  // The shared table block has blank rows only, so a table of facts becomes one line for each row.
  table: (b) => [
    { k: "h", text: both(b.caption) },
    {
      k: "list",
      items: b.rows.map((r) => r.map((c, i) => `${b.columns[i]}: ${c}`).join("; ")),
    },
    ...(b.note ? [{ k: "p", text: both(b.note), cls: "note" }] : []),
  ],
  listen: (b) => [
    { k: "h", text: `${t("ss.pack.st.listen")} ${b.title}` },
    { k: "p", text: t("ss.pack.st.noRecording"), cls: "note" },
  ],
  questions: (b) => [
    { k: "h", text: t("ss.pack.st.talkAbout") },
    { k: "list", ordered: true, items: b.items.map(both) },
  ],
  frames: (b) => [
    { k: "h", text: t("ss.pack.st.frames") },
    { k: "frames", items: b.items },
  ],
  organizer: (b) => [
    { k: "h", text: both(b.title) },
    { k: "list", items: b.labels },
    { k: "table", columns: bothList(b.columns), rows: b.labels.length },
  ],
  checklist: (b) => [
    { k: "h", text: t("ss.pack.st.checklist") },
    { k: "checklist", items: bothList(b.items) },
  ],
  lines: (b) => [{ k: "lines", label: both(b.prompt), n: b.lines }],
  diagram: drawing,
};

/** {title, filename, sections} for docxOrPrint(). `notes`: an extra section, or null. */
export function packDoc(data, notes) {
  const title = L(data.row.t);
  const sections = data.sessions.map((s, i) => ({
    heading: both(s.title),
    meta: [`${t("ss.pack.day")} ${data.row.sessions[i].day} · ${s.minutes} min`],
    pageBreakBefore: i > 0,
    blocks: [
      { k: "h", text: t("ss.pack.st.do") },
      { k: "list", ordered: true, items: bothList(s.student.directions) },
      ...s.student.blocks.flatMap((b) => TO_WORD[b.kind](b)),
    ],
  }));
  sections.push({
    heading: t("ss.pack.words"),
    pageBreakBefore: true,
    blocks: [
      {
        k: "list",
        items: data.vocabulary.map(
          (v) => `${v.term} / ${v.es}: ${v.definition} / ${v.definitionEs}`,
        ),
      },
    ],
  });
  sections.push({
    heading: t("ss.pack.st.family"),
    pageBreakBefore: true,
    blocks: [
      { k: "p", text: both(data.family.directions) },
      { k: "list", ordered: true, items: bothList(data.family.steps) },
    ],
  });
  if (data.scripts?.length) sections.push(...data.scripts);
  if (notes) sections.push({ ...notes, part: t("ss.pack.docx.keyPart"), pageBreakBefore: false });
  const cover = {
    eyebrow: t("ss.pack.title"),
    title,
    subtitle: L(data.objectives.content),
    facts: [
      { label: t("ss.pack.grades"), value: `${data.row.g[0]}${data.row.g[1] !== data.row.g[0] ? `–${data.row.g[1]}` : ""}` },
      { label: t("ss.pack.time"), value: `${data.row.min} min, ${data.row.sessions.length} ${t("ss.pack.sessionsWord")}` },
      ...data.row.sessions.map((s) => ({ label: `${t("ss.pack.day")} ${s.day}`, value: `${L(s.t)} (${s.min} min)` })),
    ],
  };
  return { title, filename: `${fileSlug(data.row.t.en)}.docx`, cover, footer: `${title} · thelanguagepage.com`, sections };
}

/** Read-aloud scripts as their own page, so the student pages never show the words first. */
export const scriptSections = (data) => {
  const found = data.sessions.flatMap((s) => s.student.blocks.filter((b) => b.kind === "listen"));
  return found.length
    ? [
        {
          heading: t("ss.pack.scriptFor"),
          pageBreakBefore: true,
          blocks: found.flatMap((b) => [
            { k: "h", text: b.title },
            ...b.lines.map((l) => ({ k: "p", text: `${l.speaker}: ${l.text}` })),
          ]),
        },
      ]
    : [];
};
