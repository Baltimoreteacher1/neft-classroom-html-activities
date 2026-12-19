/**
 * Family view: a plain-language record of what this child made, built from the work saved on this
 * device. Read-only. Every word of the child's work goes in through textContent. English and
 * Spanish; the Spanish is a draft that a bilingual teacher has not reviewed (the page says so).
 */
import { getProject } from "../../../curriculum/projects/studio/projects.mjs";
import { h, plural, when } from "./dom.mjs";

const T = {
  en: {
    title: "Family record",
    lede: "Here is the project work saved on this device. Nothing is sent anywhere. Print it, keep it, or bring it to a conference.",
    draft: "",
    help: "How to help without giving answers",
    tips: [
      "Ask your child to explain it to you first. Listen for the numbers and the reason for each choice.",
      "Ask, \"How do you know?\" and \"What would change if the numbers were different?\"",
      "Point to the live picture or table, not the answer. Let them find the mistake themselves.",
      "Praise the revision. Changing a design after testing it is exactly what the project asks for.",
    ],
    finished: (d) => `Finished ${d}`,
    going: (s) => `In progress: step ${s} of 5`,
    checks: (n, t) => `${n} of ${t} math checks matched`,
    made: "What they chose and made",
    setting: "Setting they picked",
    goal: "Their goal",
    changed: "What they changed after testing",
    recommend: "Their recommendation, in their words",
    ask: "Ask your child",
    asks: (p) => [
      `${p.question}`,
      "Which number did you change from your first design? What happened?",
      "What is one thing your design cannot tell us?",
    ],
    notStarted: (n) => `Projects not started yet (${n})`,
    none: "No project work is saved on this device yet. When your child works in Project Studio on this device, it appears here.",
    print: "Print the family record",
    switchLang: "Español",
    summary: (done, going) => `${plural(done, "project")} finished · ${going} in progress`,
    open: "Open in Project Studio",
  },
  es: {
    title: "Registro para la familia",
    lede: "Este es el trabajo de proyectos guardado en este dispositivo. No se envía a ningún lugar. Imprímalo, guárdelo o llévelo a una conferencia.",
    draft: "Traducción en borrador: todavía no la ha revisado un maestro bilingüe.",
    help: "Cómo ayudar sin dar las respuestas",
    tips: [
      "Pida a su hijo o hija que se lo explique primero. Escuche los números y la razón de cada decisión.",
      "Pregunte: «¿Cómo lo sabes?» y «¿Qué cambiaría si los números fueran otros?»",
      "Señale la imagen o la tabla, no la respuesta. Deje que encuentre el error por sí mismo.",
      "Elogie la revisión. Cambiar un diseño después de probarlo es justo lo que pide el proyecto.",
    ],
    finished: (d) => `Terminado el ${d}`,
    going: (s) => `En progreso: paso ${s} de 5`,
    checks: (n, t) => `${n} de ${t} comprobaciones de matemáticas correctas`,
    made: "Lo que eligió y creó",
    setting: "Situación que eligió",
    goal: "Su meta",
    changed: "Lo que cambió después de probar",
    recommend: "Su recomendación, con sus palabras",
    ask: "Pregúntele",
    asks: (p) => [
      `${p.question}`,
      "¿Qué número cambiaste de tu primer diseño? ¿Qué pasó?",
      "¿Qué es algo que tu diseño no puede decirnos?",
    ],
    notStarted: (n) => `Proyectos que aún no empieza (${n})`,
    none: "Todavía no hay trabajo de proyectos guardado en este dispositivo. Cuando su hijo o hija trabaje en Project Studio en este dispositivo, aparecerá aquí.",
    print: "Imprimir el registro para la familia",
    switchLang: "English",
    summary: (done, going) => `${done} ${done === 1 ? "proyecto terminado" : "proyectos terminados"} · ${going} en progreso`,
    open: "Abrir en Project Studio",
  },
};

function card(row, t) {
  const project = getProject(row.project.id);
  const source = row.studio || {};
  const done = row.status === "complete";
  const when_ = row.studioDone?.completedAt || row.legacyRecord?.completedAt;
  const status = done ? t.finished(when(when_)) : t.going(source.step || 1);
  const body = h("div", { class: "pf-fam-body" });
  const dl = h("dl");
  const pair = (term, value) => value && dl.append(h("dt", { text: term }), h("dd", { text: value }));
  pair(t.setting, source.context);
  pair(t.goal, source.vision);
  if (source.firstDesign && source.design) {
    const changed = row.project.fields
      .filter((f) => source.firstDesign[f.key] !== undefined && source.firstDesign[f.key] !== source.design[f.key])
      .map((f) => `${f.label}: ${source.firstDesign[f.key]} → ${source.design[f.key]}`);
    if (changed.length) pair(t.changed, changed.join("; "));
  }
  pair(t.recommend, source.claim);
  if (dl.children.length) body.append(h("h4", { text: t.made }), dl);
  const asks = h("ul");
  for (const q of t.asks(project)) asks.append(h("li", { text: q }));
  body.append(h("h4", { text: t.ask }), asks);
  return h(
    "li",
    { class: "pf-fam-card", "data-status": done ? "complete" : "going" },
    h("article", { "aria-label": row.project.title },
      h("div", { class: "pf-card-head" },
        h("h3", { text: row.project.title }),
        h("p", { class: "pf-status", text: status })),
      source.checks !== undefined
        ? h("p", { class: "pf-fam-checks", text: t.checks(source.checks, 6) }, h("progress", { max: "6", value: String(source.checks), "aria-hidden": "true" }))
        : null,
      body,
      h("a", { class: "pf-btn pf-noprint", href: row.project.studio, text: t.open }),
    ),
  );
}

/** Paints the family view into `host`. `rows` come from store.loadPortfolio. */
export function mountFamily(host, rows, state = { lang: "en" }) {
  const t = T[state.lang === "es" ? "es" : "en"];
  const started = rows.filter((r) => r.status !== "not-started");
  const waiting = rows.filter((r) => r.status === "not-started");
  const done = started.filter((r) => r.status === "complete").length;
  const root = h("div", { class: "pf-fam", lang: state.lang === "es" ? "es" : "en" });
  root.append(
    ...[
    h("div", { class: "pf-view-head" },
      h("h2", { text: t.title }),
      h("div", { class: "pf-view-actions pf-noprint" },
        h("button", { type: "button", class: "pf-btn", "data-fam": "lang", lang: state.lang === "es" ? "en" : "es", text: t.switchLang }),
        started.length ? h("button", { type: "button", class: "pf-btn pf-primary", "data-fam": "print", text: t.print }) : null)),
    h("p", { text: t.lede }),
    t.draft ? h("p", { class: "pf-draft", role: "note", text: t.draft }) : null,
    h("details", { class: "pf-fam-help" }, h("summary", { text: t.help }), h("ul", {}, ...t.tips.map((tip) => h("li", { text: tip })))),
    ].filter(Boolean),
  );
  if (!started.length) {
    root.append(h("p", { class: "pf-empty-note", text: t.none }));
  } else {
    root.append(h("p", { class: "pf-fam-sum", text: t.summary(done, started.length - done) }));
    const list = h("ol", { class: "pf-fam-list" });
    for (const row of started) list.append(card(row, t));
    root.append(list);
  }
  if (waiting.length)
    root.append(
      h("details", { class: "pf-noprint pf-fam-waiting" }, h("summary", { text: t.notStarted(waiting.length) }),
        h("ul", {}, ...waiting.map((r) => h("li", {}, h("a", { href: r.project.studio, text: r.project.title }))))),
    );
  host.replaceChildren(root);
  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-fam]");
    if (!button) return;
    if (button.dataset.fam === "print") window.print();
    if (button.dataset.fam === "lang") {
      state.lang = state.lang === "es" ? "en" : "es";
      mountFamily(host, rows, state);
      host.querySelector('[data-fam="lang"]')?.focus();
    }
  });
}
