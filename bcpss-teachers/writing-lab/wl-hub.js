// BCPSS Writing Lab — the front door. Without a unit in the address, a writer (or a teacher sharing the bare link)
// picks a level, a grade and a subject, then opens the Writing Lab for any unit. Work already started is listed first.
// Units come from GET /api/bcpss/units?grade=&subject=; the choice is remembered on this device (bcpss-writing-hub).
import { LEVELS, LEVEL_INFO, storeGet, storeSet } from "../language-studio/studio-core.js";
import { h } from "./wl-core.js";
import { bi } from "./wl-lang.js";

const KEY = "bcpss-writing-hub";
const GRADES = ["K", "1", "2", "3", "4", "5", "6", "7", "8"];
const SUBJECTS = ["ELA", "Math", "Science", "Social Studies"];
const SUBJECT_CODE = { ela: "ELA", math: "Math", sci: "Science", ss: "Social Studies" };
const UNIT_ID = /^g(k|\d)-(ela|math|sci|ss)-u(\d)$/;

const choice = (() => {
  const s = storeGet(KEY) || {};
  return {
    grade: GRADES.includes(s.grade) ? s.grade : "5",
    subject: SUBJECTS.includes(s.subject) ? s.subject : "ELA",
    level: LEVELS.includes(s.level) ? s.level : "l3_4",
  };
})();
const remember = () => storeSet(KEY, choice);
const href = (id) => `?unit=${encodeURIComponent(id)}&level=${choice.level}`;

/** Units the student has already started on this device (listed by grade, subject, unit). */
function started() {
  const out = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const m = /^bcpss-writing:(g(?:k|\d)-(?:ela|math|sci|ss)-u\d)$/.exec(
        window.localStorage.key(i) || "",
      );
      const saved = m && storeGet(window.localStorage.key(i));
      if (m && saved?.done && Object.keys(saved.done).length)
        out.push([m[1], Object.keys(saved.done).length]);
    }
  } catch {
    return [];
  }
  return out.sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }));
}
const unitLabel = (id) => {
  const m = UNIT_ID.exec(id);
  return m ? `Grade ${m[1].toUpperCase()} · ${SUBJECT_CODE[m[2]]} · Unit ${m[3]}` : id;
};

function picker(label, es, items, current, onPick, name) {
  return h(
    "div",
    { class: "wl-hub__pick", role: "group", "aria-label": label },
    h("span", { class: "wl-hub__label" }, ...bi(label, es)),
    h(
      "div",
      { class: "wl-hub__chips" },
      ...items.map(([value, text]) =>
        h(
          "button",
          {
            type: "button",
            class: "st-chip wl-hub__chip",
            "aria-pressed": String(value === current),
            "data-pick": name,
            onclick: () => onPick(value),
          },
          text,
        ),
      ),
    ),
  );
}

export function hubView() {
  const list = h("ul", { class: "wl-hub__units", "aria-live": "polite" });
  const status = h("p", { class: "wl-field__hint", role: "status" }, "Loading units…");
  let ticket = 0;

  async function load() {
    const mine = ++ticket;
    status.textContent = "Loading units…";
    list.replaceChildren();
    try {
      const res = await fetch(
        `/api/bcpss/units?grade=${encodeURIComponent(choice.grade)}&subject=${encodeURIComponent(choice.subject)}`,
        { headers: { accept: "application/json" } },
      );
      if (!res.ok) throw new Error("bad response");
      const { units } = await res.json();
      if (mine !== ticket) return;
      status.textContent = units.length ? "" : "No units found for this grade and subject.";
      list.replaceChildren(
        ...units.map((u) =>
          h(
            "li",
            { class: "wl-hub__unit" },
            h("span", { class: "wl-eyebrow" }, `Unit ${u.unit_number}`),
            h("h3", null, u.unit_title),
            h("p", null, u.essential_question || u.unit_summary || ""),
            h(
              "a",
              { class: "st-btn st-btn--primary st-btn--sm", href: href(u.id) },
              "Open this Writing Lab →",
            ),
          ),
        ),
      );
    } catch {
      if (mine === ticket)
        status.textContent = "The units could not load. Check your connection and try again.";
    }
  }

  const root = h("div", { class: "wl-hub" });
  function draw() {
    const go = (key) => (value) => {
      choice[key] = value;
      remember();
      draw();
      if (key !== "level") load();
    };
    const mine = started();
    root.replaceChildren(...[
      h(
        "section",
        { class: "wl-hero" },
        h("p", { class: "wl-eyebrow" }, "The Language Page"),
        h("h1", null, ...bi("Writing Lab", "Laboratorio de escritura")),
        h(
          "p",
          { class: "wl-hero__unit" },
          ...bi(
            "Guided writing for every unit: take notes, build strong sentences, plan, draft, revise and publish a paragraph. Spanish directions, word help and sentence frames are built in.",
            "Escritura guiada para cada unidad: toma notas, construye oraciones fuertes, planea, escribe, revisa y publica un párrafo. Incluye indicaciones en español, ayuda con palabras y marcos de oraciones.",
          ),
        ),
      ),
      mine.length
        ? h(
            "section",
            { class: "wl-card", "aria-labelledby": "wlHubMine" },
            h("h2", { id: "wlHubMine" }, ...bi("Keep writing", "Sigue escribiendo")),
            h(
              "ul",
              { class: "wl-hub__mine" },
              ...mine.map(([id, n]) =>
                h(
                  "li",
                  null,
                  h("a", { class: "st-btn st-btn--sm", href: href(id) }, unitLabel(id)),
                  h("span", { class: "wl-tag" }, `${n} steps visited`),
                ),
              ),
            ),
          )
        : null,
      h(
        "section",
        { class: "wl-card", "aria-labelledby": "wlHubFind" },
        h("h2", { id: "wlHubFind" }, ...bi("Find your Writing Lab", "Encuentra tu laboratorio")),
        picker(
          "My level",
          "Mi nivel",
          LEVELS.map((l) => [l, `${LEVEL_INFO[l].name} · ${LEVEL_INFO[l].wida}`]),
          choice.level,
          go("level"),
          "level",
        ),
        picker(
          "Grade",
          "Grado",
          GRADES.map((g) => [g, g === "K" ? "Kindergarten" : g]),
          choice.grade,
          go("grade"),
          "grade",
        ),
        picker(
          "Subject",
          "Materia",
          SUBJECTS.map((k) => [k, k]),
          choice.subject,
          go("subject"),
          "subject",
        ),
        status,
        list,
      ),
    ].filter(Boolean));
  }
  draw();
  load();
  return root;
}
