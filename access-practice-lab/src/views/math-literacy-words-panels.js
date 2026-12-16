// Word Problem Lab: the step panels (reading strategies, plan, solve with the hint ladder, check, written response) and the print sheet.
// Everything is built with DOM nodes and textContent; learner text never goes through innerHTML. No timers anywhere.
import { ensureStylesheet, html } from "../util.js";
import { printSheet } from "../print-sheet.js";
import { h as el, hearButton } from "../mls/ui-kit.js";
import {
  checkAnswer,
  responseGuidance,
  STRATEGY,
  strongResponse,
  TOOLS,
  workedExample,
} from "../mls/wordlab.js";

/** tr(en, es) gives a node for the chosen language mode; s(en, es) a plain string; pr({en, es}) a node from a pair. */
export function makeTr(mode) {
  const tr = (en, es) =>
    mode === "en" || !es
      ? document.createTextNode(en)
      : mode === "es"
        ? el("span", { lang: "es" }, es)
        : el("span", { class: "bi-pair" }, en, el("span", { class: "bi-es", lang: "es" }, es));
  return {
    tr,
    s: (en, es) => (mode === "bi" ? `${en} / ${es}` : mode === "es" ? es : en),
    pr: (o) => tr(o.en, o.es),
    mode,
  };
}
const langsOf = (mode) => (mode === "bi" ? ["en", "es"] : [mode]);

function strategy(L, id) {
  const st = STRATEGY[id];
  const { pr } = L.t;
  return el(
    "div",
    { class: "mlw-strategy" },
    st.group === "read" ? null : el("h3", {}, pr(st.title)),
    el("p", { class: "mlw-ask" }, pr(st.ask)),
    el("p", {}, pr(st.text)),
    el(
      "ul",
      { class: "mlw-frames", "aria-label": L.t.s("Sentence frames", "Marcos de oraciones") },
      st.frames.map((f) => el("li", {}, pr(f))),
    ),
  );
}
const reveal = (L, label, body, open = false) => {
  const d = el("details", { class: "mlw-reveal", open }, el("summary", {}, label), body);
  return d;
};

export function panelFor(step, L) {
  return { read1, read2, read3, plan, solve, check, write }[step](L);
}

function read1(L) {
  const { tr, pr, s } = L.t;
  const retell = el("input", {
    type: "checkbox",
    id: "mlw-retell",
    checked: L.work.retell ? true : null,
  });
  retell.addEventListener("change", () => {
    L.work.retell = retell.checked;
    L.save();
  });
  return el(
    "div",
    {},
    strategy(L, "read1"),
    strategy(L, "own"),
    el(
      "p",
      { class: "mlw-row" },
      hearButton(L.p.text, s("Hear the problem", "Escuchar el problema")),
    ),
    reveal(
      L,
      tr("Show what is happening", "Mostrar lo que pasa"),
      el("p", { class: "mlw-gloss" }, pr(L.p.gloss)),
      L.cfg.support === "more",
    ),
    el(
      "p",
      {},
      el(
        "label",
        { class: "mlw-check", for: "mlw-retell" },
        retell,
        tr("I told it in my own words.", "Lo conté con mis propias palabras."),
      ),
    ),
    nextBtn(L, "read2"),
  );
}
function read2(L) {
  const { tr } = L.t;
  return el(
    "div",
    {},
    strategy(L, "read2"),
    strategy(L, "cross"),
    el(
      "p",
      { class: "mlw-tip" },
      tr(
        "Use the tools above the problem: Numbers, Units, and Not needed.",
        "Usa las herramientas sobre el problema: Números, Unidades y No se necesita.",
      ),
    ),
    nextBtn(L, "read3"),
  );
}
function read3(L) {
  const { tr } = L.t;
  return el(
    "div",
    {},
    strategy(L, "read3"),
    el(
      "p",
      { class: "mlw-tip" },
      tr(
        "Use the Question and Clue words tools. Then press Auto-check my marks.",
        "Usa las herramientas Pregunta y Palabras clave. Luego oprime Revisar mis marcas.",
      ),
    ),
    nextBtn(L, "plan"),
  );
}
function plan(L) {
  const { tr, pr, s } = L.t;
  const est = el("input", {
    type: "text",
    id: "mlw-est",
    maxlength: 40,
    autocomplete: "off",
    value: L.work.estimate,
  });
  est.addEventListener("input", () => {
    L.work.estimate = est.value;
    L.save();
  });
  return el(
    "div",
    {},
    strategy(L, "draw"),
    reveal(
      L,
      tr("Show a draw-it idea", "Mostrar una idea para dibujar"),
      el("p", { class: "mlw-gloss" }, pr(L.p.model)),
      L.cfg.support === "more",
    ),
    strategy(L, "estimate"),
    el(
      "p",
      {},
      el("label", { for: "mlw-est" }, tr("My estimate (optional)", "Mi estimación (opcional)")),
      est,
      el(
        "span",
        { class: "ml-sr" },
        s(
          "Your estimate is saved on this device only.",
          "Tu estimación se guarda solo en este dispositivo.",
        ),
      ),
    ),
    nextBtn(L, "solve"),
  );
}
const nextBtn = (L, to) =>
  el(
    "p",
    {},
    el(
      "button",
      { type: "button", class: "btn primary", onclick: () => L.goStep(to) },
      L.t.tr("Next step", "Siguiente paso"),
    ),
  );

// ---------------------------------------------------------------------------------------------------------------- solve
function solve(L) {
  const { tr, pr, s } = L.t;
  const { p, work } = L;
  const a = p.answer;
  const box = el("div", { class: "mlw-solve" });
  const fb = el("div", { class: "mlw-fb", role: "status", "aria-live": "polite" });
  const hints = el("div", { class: "mlw-hints" });
  const done = el("div", { class: "mlw-done" });
  let pick =
    a.kind === "choice" && Number.isInteger(Number(work.answer)) && work.answer !== ""
      ? Number(work.answer)
      : null;
  let input = null;
  const choiceBtns = [];

  const showFb = (kind, node) => {
    fb.className = `mlw-fb mlw-fb-${kind}`;
    fb.replaceChildren(
      el(
        "strong",
        {},
        kind === "ok"
          ? tr("Yes ✓ ", "Sí ✓ ")
          : kind === "try"
            ? tr("Not yet ✗ ", "Todavía no ✗ ")
            : "",
      ),
      node,
    );
  };
  const drawHints = () => {
    hints.replaceChildren();
    if (work.solved || !work.hints) return;
    const items = [];
    if (work.hints >= 1)
      items.push(
        el("li", {}, el("strong", {}, tr("Reading hint: ", "Pista de lectura: ")), pr(p.strategy)),
      );
    if (work.hints >= 2)
      items.push(el("li", {}, el("strong", {}, tr("Plan hint: ", "Pista del plan: ")), pr(p.plan)));
    if (work.hints >= 3) {
      const ex = workedExample(p);
      items.push(
        el(
          "li",
          {},
          el(
            "strong",
            {},
            tr(
              "A different problem, solved. Use the same steps on yours.",
              "Un problema diferente, resuelto. Usa los mismos pasos en el tuyo.",
            ),
          ),
          el("p", { class: "mlw-ex-text" }, ex.text),
          el("p", { lang: "es", class: "mlw-es" }, L.t.mode === "en" ? null : ex.textEs),
          el(
            "ol",
            { class: "mlw-think" },
            ex.think[L.t.mode === "es" ? "es" : "en"].map((x) => el("li", {}, x)),
          ),
        ),
      );
    }
    hints.append(el("h3", {}, tr("Hints", "Pistas")), el("ul", { class: "mlw-hint-list" }, items));
  };
  const drawDone = () => {
    done.replaceChildren();
    if (!work.solved) return;
    const unit = a.unit && a.unit.en !== "%" ? ` ${a.unit.en}` : a.unit?.en === "%" ? "%" : "";
    const unitEs = a.unit && a.unit.es !== "%" ? ` ${a.unit.es}` : a.unit?.es === "%" ? "%" : "";
    done.append(
      el(
        "p",
        { class: "mlw-answer-line" },
        tr("Your answer: ", "Tu respuesta: "),
        el("strong", {}, tr(`${a.show.en}${unit}`, `${a.show.es}${unitEs}`)),
      ),
      reveal(
        L,
        tr("See how one person thought about it", "Ver cómo lo pensó una persona"),
        el(
          "ol",
          { class: "mlw-think" },
          p.think[L.t.mode === "es" ? "es" : "en"].map((x) => el("li", {}, x)),
        ),
      ),
      el(
        "p",
        { class: "mlw-row" },
        el(
          "button",
          { type: "button", class: "btn", onclick: () => L.goStep("check") },
          tr("Check it makes sense", "Comprobar que tiene sentido"),
        ),
        L.hasNext()
          ? el(
              "button",
              { type: "button", class: "btn primary", onclick: () => L.nextProblem() },
              tr("Next problem", "Siguiente problema"),
            )
          : null,
      ),
    );
  };
  const submit = (e) => {
    e?.preventDefault();
    const value = a.kind === "choice" ? pick : input.value;
    const r = p.check(value);
    if (r.reason === "empty")
      return showFb(
        "info",
        tr(
          a.kind === "choice" ? "Choose an answer first." : "Write your answer first.",
          a.kind === "choice" ? "Primero elige una respuesta." : "Primero escribe tu respuesta.",
        ),
      );
    if (r.reason === "format")
      return showFb(
        "info",
        tr(
          a.kind === "pair"
            ? "Write the answer as an ordered pair, like (3, 4)."
            : a.kind === "time"
              ? "Write the time like 3:45."
              : "Write the answer as a number, like 12, 3/4 or 2.5.",
          a.kind === "pair"
            ? "Escribe la respuesta como un par ordenado, por ejemplo (3, 4)."
            : a.kind === "time"
              ? "Escribe la hora así: 3:45."
              : "Escribe la respuesta como un número, por ejemplo 12, 3/4 o 2.5.",
        ),
      );
    work.tries += 1;
    work.answer = String(value);
    if (r.ok) {
      work.solved = true;
      showFb("ok", tr("That answers the question.", "Eso responde la pregunta."));
      L.say(s("Yes. That answers the question.", "Sí. Eso responde la pregunta."));
    } else {
      work.hints = Math.min(3, work.hints + 1);
      showFb(
        "try",
        tr("Look at the hint below and try again.", "Mira la pista de abajo e inténtalo de nuevo."),
      );
      L.say(s("Not yet. A hint is shown below.", "Todavía no. Abajo hay una pista."));
    }
    L.save();
    drawHints();
    drawDone();
    if (work.solved) form.querySelector("[type=submit]").disabled = true;
  };
  const control = (() => {
    if (a.kind === "choice")
      return el(
        "div",
        {
          class: "mlw-choices",
          role: "group",
          "aria-label": s("Choose one answer", "Elige una respuesta"),
        },
        a.options.map((o, i) => {
          const b = el(
            "button",
            {
              type: "button",
              class: "btn mlw-choice",
              "aria-pressed": String(pick === i),
              disabled: work.solved ? true : null,
              onclick: () => {
                pick = i;
                for (const [k, x] of choiceBtns.entries())
                  x.setAttribute("aria-pressed", String(k === i));
              },
            },
            tr(o.en, o.es),
          );
          choiceBtns.push(b);
          return b;
        }),
      );
    input = el("input", {
      type: "text",
      id: "mlw-answer",
      autocomplete: "off",
      spellcheck: "false",
      value: work.answer,
      disabled: work.solved ? true : null,
      "aria-describedby": "mlw-unit",
    });
    const unit = a.unit ? `${a.unit.en === "%" ? "%" : a.unit.en}` : "";
    return el(
      "p",
      { class: "mlw-answer-row" },
      input,
      a.unit
        ? el("span", { id: "mlw-unit", class: "mlw-unit" }, tr(unit, a.unit.es))
        : el(
            "span",
            { id: "mlw-unit", class: "ml-sr" },
            s("Write the number.", "Escribe el número."),
          ),
    );
  })();
  const label =
    a.kind === "pair"
      ? tr("Your answer, as (x, y)", "Tu respuesta, como (x, y)")
      : a.kind === "time"
        ? tr("Your answer, as a time like 3:45", "Tu respuesta, como una hora, por ejemplo 3:45")
        : a.kind === "choice"
          ? tr("Your answer", "Tu respuesta")
          : tr("Your answer", "Tu respuesta");
  const form = el(
    "form",
    { class: "mlw-form", onsubmit: submit },
    a.kind === "choice"
      ? el("p", { class: "mlw-label", id: "mlw-answer-label" }, label)
      : el("label", { for: "mlw-answer" }, label),
    control,
    el(
      "p",
      { class: "mlw-row" },
      el(
        "button",
        { type: "submit", class: "btn primary", disabled: work.solved ? true : null },
        tr("Check my answer", "Revisar mi respuesta"),
      ),
      el(
        "button",
        {
          type: "button",
          class: "btn",
          onclick: () => {
            if (work.solved) return;
            work.hints = Math.min(3, work.hints + 1);
            L.save();
            drawHints();
          },
        },
        tr("I need a hint", "Necesito una pista"),
      ),
    ),
  );
  box.append(
    el(
      "p",
      { class: "mlw-tip" },
      tr(
        "We check if your answer is equal to the right one. You get one hint at a time. We do not show the answer.",
        "Revisamos si tu respuesta es igual a la correcta. Recibes una pista a la vez. No mostramos la respuesta.",
      ),
    ),
    form,
    fb,
    hints,
    done,
  );
  drawHints();
  drawDone();
  return box;
}

// ---------------------------------------------------------------------------------------------------------------- check
function check(L) {
  const { tr, pr } = L.t;
  const unit = L.p.answer.unit;
  const items = [
    [
      "unit",
      unit
        ? el(
            "span",
            {},
            tr(
              "My answer uses the unit the question asks about: ",
              "Mi respuesta usa la unidad por la que pregunta el problema: ",
            ),
            el("strong", {}, tr(unit.en, unit.es)),
          )
        : tr(
            "My answer is the kind of thing the question asks for.",
            "Mi respuesta es lo que pide la pregunta.",
          ),
    ],
    [
      "question",
      tr(
        "My answer responds to the question sentence.",
        "Mi respuesta responde a la oración de la pregunta.",
      ),
    ],
    [
      "sense",
      tr(
        "My answer is close to my estimate. Or I can tell why it is not.",
        "Mi respuesta está cerca de mi estimación. O puedo decir por qué no.",
      ),
    ],
    [
      "story",
      tr(
        "I put my answer back into the story and it makes sense.",
        "Puse mi respuesta de nuevo en la historia y tiene sentido.",
      ),
    ],
  ];
  return el(
    "div",
    {},
    strategy(L, "check"),
    el(
      "ul",
      { class: "mlw-checklist" },
      items.map(([k, label]) => checkRow(L, `c-${k}`, label)),
    ),
    el(
      "p",
      { class: "mlw-tip" },
      pr({
        en: "Ticking is for you. Nothing is scored.",
        es: "Marcar es para ti. Nada se califica.",
      }),
    ),
    nextBtn(L, "write"),
  );
}
function checkRow(L, key, label) {
  const box = el("input", {
    type: "checkbox",
    id: `mlw-${key}`,
    checked: L.work.checks[key] ? true : null,
  });
  box.addEventListener("change", () => {
    if (box.checked) L.work.checks[key] = true;
    else delete L.work.checks[key];
    L.save();
  });
  return el("li", {}, el("label", { class: "mlw-check", for: `mlw-${key}` }, box, label));
}

// ---------------------------------------------------------------------------------------------------------------- write
function write(L) {
  const { tr, pr, s, mode } = L.t;
  const g = responseGuidance(L.skill, L.cfg.band);
  const ta = el("textarea", {
    id: "mlw-response",
    rows: 8,
    maxlength: 2500,
    lang: mode === "es" ? "es" : null,
    "aria-describedby": "mlw-local",
  });
  ta.value = L.work.response;
  const count = el("span", { class: "fine", "aria-hidden": "true" });
  const sync = () => {
    L.work.response = ta.value;
    count.textContent = `${ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0} ${s("words", "palabras")}`;
    L.save();
  };
  ta.addEventListener("input", sync);
  const insert = (text) => {
    const at = ta.selectionStart ?? ta.value.length;
    const before = ta.value.slice(0, at);
    const lead = before && !/\s$/.test(before) ? " " : "";
    ta.value = `${before}${lead}${text} ${ta.value.slice(ta.selectionEnd ?? at)}`.slice(0, 2500);
    const pos = (before + lead + text).length + 1;
    ta.focus();
    ta.setSelectionRange(pos, pos);
    sync();
    L.say(s("Added to your writing.", "Agregado a tu escritura."));
  };
  const chips = (items, label, key) =>
    items.length
      ? el(
          "div",
          { class: "mlw-chipset" },
          el("h4", {}, label),
          langsOf(mode).map((lang) =>
            el(
              "div",
              {
                class: "mlw-chips",
                role: "group",
                "aria-label": `${label}${mode === "bi" ? ` (${lang === "es" ? "Español" : "English"})` : ""}`,
                lang: lang === "es" ? "es" : null,
              },
              items.map((it) =>
                el(
                  "button",
                  { type: "button", class: "mlw-chip", onclick: () => insert(it[lang] ?? it) },
                  it[lang] ?? it,
                ),
              ),
            ),
          ),
        )
      : null;
  const levelSel = el(
    "select",
    { id: "mlw-level", onchange: (e) => L.setBand(Number(e.target.value)) },
    [1, 2, 3, 4, 5].map((n) =>
      el(
        "option",
        { value: n, selected: n === g.level ? true : null },
        `${n} · ${responseGuidance(L.skill, n).name[mode === "es" ? "es" : "en"]}`,
      ),
    ),
  );
  const checklist = el(
    "ul",
    { class: "mlw-checklist" },
    g.checklist.map((c, i) => checkRow(L, `w${g.level}-${i}`, pr(c))),
  );
  const ctrl = (fn, label) => el("button", { type: "button", class: "btn", onclick: fn }, label);
  const status = el("p", { class: "fine", role: "status" });
  return el(
    "div",
    { class: "mlw-write" },
    el(
      "p",
      { class: "mlw-tip" },
      tr(
        "Writing is optional. Choose a support level that helps you.",
        "Escribir es opcional. Elige el nivel de apoyo que te ayude.",
      ),
    ),
    el("p", {}, el("label", { for: "mlw-level" }, tr("Support level", "Nivel de apoyo")), levelSel),
    el("p", { class: "fine" }, pr(g.bandLabel), " · ", pr(g.what)),
    el("p", { class: "fine" }, pr(g.note)),
    el("p", { class: "mlw-prompt" }, el("strong", {}, tr("Question:", "Pregunta:")), pr(g.prompt)),
    g.picture ? el("p", {}, el("strong", {}, tr("Picture: ", "Imagen: ")), pr(g.picture)) : null,
    g.paragraph.length
      ? el(
          "ol",
          { class: "mlw-paragraph" },
          g.paragraph.map((x) => el("li", {}, el("strong", {}, pr(x.part), ": "), pr(x.frame))),
        )
      : null,
    g.criteria.length
      ? el(
          "div",
          {},
          el("h4", {}, tr("A good answer has", "Una buena respuesta tiene")),
          el(
            "ul",
            {},
            g.criteria.map((c) => el("li", {}, pr(c))),
          ),
        )
      : null,
    chips(g.wordBank, s("Word bank (tap to add)", "Banco de palabras (toca para agregar)")),
    chips(g.connectors, s("Joining words (tap to add)", "Palabras de enlace (toca para agregar)")),
    chips(
      g.paragraph.length ? g.paragraph.map((x) => x.frame) : g.frames,
      s("Sentence starters (tap to add)", "Inicios de oración (toca para agregar)"),
    ),
    el("label", { for: "mlw-response", class: "mlw-label" }, tr("My answer", "Mi respuesta")),
    ta,
    el(
      "p",
      { class: "fine", id: "mlw-local" },
      tr(
        "Saved on this device only. Please do not write your name.",
        "Se guarda solo en este dispositivo. Por favor, no escribas tu nombre.",
      ),
      " ",
      count,
    ),
    el("h4", {}, tr("Check my writing", "Revisar mi escritura")),
    checklist,
    el(
      "p",
      { class: "mlw-row" },
      ctrl(
        async () => {
          try {
            await navigator.clipboard.writeText(ta.value);
            status.textContent = s("Copied.", "Copiado.");
          } catch {
            ta.select();
            status.textContent = s(
              "Select the text and copy it.",
              "Selecciona el texto y cópialo.",
            );
          }
        },
        tr("Copy my answer", "Copiar mi respuesta"),
      ),
      ctrl(() => printResponse(L, ta.value), tr("Print", "Imprimir")),
    ),
    status,
    el(
      "details",
      { class: "mlw-teacher-note" },
      el(
        "summary",
        {},
        tr(
          "For teachers: what a strong response includes",
          "Para docentes: qué incluye una respuesta sólida",
        ),
      ),
      strongList(L),
    ),
  );
}
function strongList(L) {
  const sr = strongResponse(L.skill);
  const { pr } = L.t;
  return el(
    "div",
    {},
    el(
      "ul",
      {},
      sr.items.map((i) => el("li", {}, pr(i))),
    ),
    el("p", {}, pr(sr.byLevel)),
    el("p", { class: "fine" }, pr(sr.note)),
  );
}

// ---------------------------------------------------------------------------------------------------------------- print
const SHAPE = {
  box: "mlw-s-box",
  wavy: "mlw-s-wavy",
  highlight: "mlw-s-highlight",
  double: "mlw-s-double",
  strike: "mlw-s-strike",
};
async function printHost(markup) {
  await ensureStylesheet("boards.css");
  printSheet(markup);
}
/** A clean sheet: the problems with room to mark them and the tool key. No answers, no names. */
export function printAnnotationSheet(L) {
  const { problems, skill, cfg } = L;
  const es = cfg.lang !== "en";
  return printHost(
    html`<section class="mlw-sheet">
      <h1>${skill.title}: Word Problem Lab${es ? " / Laboratorio de problemas" : ""}</h1>
      <p>
        Read each problem three times. Mark it. Make a plan. Solve it. Then check.${es ? " Lee cada problema tres veces. Márcalo con las herramientas. Luego planea, resuelve y comprueba." : ""}
      </p>
      <ul class="mlw-legend">
        ${TOOLS.map((t) => html`<li><span class="mlw-sample ${SHAPE[t.shape]}">${t.en}</span> ${es ? `(${t.es})` : ""}</li>`)}
      </ul>
      <ol class="mlw-sheet-list">
        ${problems.map(
          (p) =>
            html`<li>
              <p class="mlw-sheet-text">${p.text}</p>
              ${es ? html`<p class="mlw-sheet-text mlw-es" lang="es">${p.textEs}</p>` : ""}
              <p class="mlw-line">I am asked to find: ____________________________________</p>
              <div class="mlw-box" aria-hidden="true"></div>
              <p class="mlw-line">My answer: ______________________</p>
            </li>`,
        )}
      </ol>
    </section>`,
  );
}
function printResponse(L, text) {
  const es = L.cfg.lang !== "en";
  return printHost(
    html`<section class="mlw-sheet">
      <h1>${L.skill.title}${es ? " / Laboratorio de problemas" : ""}</h1>
      <p class="mlw-sheet-text">${L.p.text}</p>
      ${es ? html`<p class="mlw-sheet-text mlw-es" lang="es">${L.p.textEs}</p>` : ""}
      <h2>My response${es ? " / Mi respuesta" : ""}</h2>
      <p class="mlw-sheet-text mlw-pre">${text}</p>
    </section>`,
  );
}
