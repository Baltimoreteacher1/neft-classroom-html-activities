// The remix form in the lesson editor: the rule (levers and a budget), the evidence, two listeners, the new evidence, the
// replies and the expected outcomes. Flags name every missing or contradictory state and offer to write the missing
// reply; the preview shows what each listener says for each plan before and after the new evidence. Text goes into
// fields and text nodes only. Everything stays in this browser.
import { L } from "../ui.js";
import { el } from "./dom.js";
import { flagsOf, LIMITS, previewRows, states } from "./remix.js";
import { button, check, field, pairField, select, T } from "./ui-kit.js";

const next = (items, prefix) => {
  for (let n = 1; ; n++) if (!items.some((x) => x.id === `${prefix}${n}`)) return `${prefix}${n}`;
};
const when = (round, after) => (round ? T(round === 1 ? "rmx.when.1" : `rmx.when.${after}`) : "");

function evidenceCard(rx, e, set, title, remove) {
  const edit = (fn) =>
    set((r) => fn(e.id === r.fresh?.id ? r.fresh : r.evidence.find((x) => x.id === e.id)));
  const picks = (name, items, key) =>
    el(
      "fieldset",
      { class: "lsn-picks" },
      el("legend", { text: name }),
      items.map((i) =>
        check(i.label, e[key].includes(i.id), (on) =>
          edit((x) => {
            x[key] = on ? [...x[key], i.id] : x[key].filter((v) => v !== i.id);
          }),
        ),
      ),
    );
  return el(
    "div",
    { class: "lsn-rmx-item" },
    el("h4", { text: title }),
    pairField(
      T("rmx.evText"),
      e.text,
      (v) =>
        edit((x) => {
          x.text = v;
        }),
      { rows: 2, max: 300 },
    ),
    field(
      T("rmx.evSource"),
      e.source.en,
      (v) =>
        edit((x) => {
          x.source = { en: v };
        }),
      { lang: "en", max: 60, help: T("rmx.evSourceHelp") },
    ),
    picks(
      T("rmx.supports"),
      rx.levers.map((l) => ({ id: l.id, label: L(l.label) || T("rmx.unnamed") })),
      "supports",
    ),
    picks(
      T("rmx.addresses"),
      rx.listeners.map((l) => ({ id: l.id, label: l.name || T("rmx.unnamed") })),
      "addresses",
    ),
    button(T("rmx.remove"), remove, "btn ghost", { "aria-label": `${T("rmx.remove")}: ${title}` }),
  );
}

/** Lines of the teacher's own source, so evidence can come from it. Nothing leaves the page. */
function sourcePicker(lesson, add) {
  const rows = lesson.teacher.parts
    .flatMap((p) => p.lines.map((line) => ({ part: p, line })))
    .slice(0, 60);
  if (!rows.length) return null;
  let at = "0";
  return el(
    "div",
    { class: "lsn-rmx-source" },
    select(
      T("rmx.fromSource"),
      rows.map((r, i) => [String(i), `${L(r.part.label)}: ${r.line.slice(0, 70)}`]),
      at,
      (v) => {
        at = v;
      },
    ),
    button(T("rmx.useLine"), () => add(rows[Number(at)]), "btn ghost"),
  );
}

function replyForm(rx, x, i, set) {
  const edit = (fn) => set((r) => fn(r.reactions.find((y) => y.id === x.id)));
  const name = rx.listeners.find((l) => l.id === x.listener)?.name || T("rmx.unnamed");
  const lever = L(rx.levers.find((l) => l.id === x.lever)?.label) || T("rmx.unnamed");
  return el(
    "details",
    { class: "lsn-rmx-reply", open: !x.heard.en },
    el("summary", {
      text: T("rmx.replySummary", {
        n: i + 1,
        name,
        lever,
        when: when(x.round, x.after),
        tone: T(`rmx.tone.${x.tone}`),
      }),
    }),
    el(
      "div",
      { class: "lsn-range" },
      select(
        T("rmx.who"),
        rx.listeners.map((l) => [l.id, l.name || T("rmx.unnamed")]),
        x.listener,
        (v) =>
          edit((y) => {
            y.listener = v;
          }),
      ),
      select(
        T("rmx.plan"),
        rx.levers.map((l) => [l.id, L(l.label) || T("rmx.unnamed")]),
        x.lever,
        (v) =>
          edit((y) => {
            y.lever = v;
          }),
      ),
    ),
    el(
      "div",
      { class: "lsn-range" },
      select(
        T("rmx.round"),
        [
          ["1", T("rmx.when.1")],
          ["2", T("rmx.round2")],
        ],
        String(x.round),
        (v) =>
          edit((y) => {
            y.round = Number(v);
          }),
      ),
      x.round === 2
        ? select(
            T("rmx.after"),
            ["any", "kept", "revised"].map((k) => [k, T(`rmx.after.${k}`)]),
            x.after,
            (v) =>
              edit((y) => {
                y.after = v;
              }),
          )
        : null,
    ),
    select(
      T("rmx.toneLabel"),
      ["met", "open"].map((k) => [k, T(`rmx.tone.${k}`)]),
      x.tone,
      (v) =>
        edit((y) => {
          y.tone = v;
        }),
    ),
    pairField(
      T("rmx.heard"),
      x.heard,
      (v) =>
        edit((y) => {
          y.heard = v;
        }),
      { rows: 2, max: 240 },
    ),
    pairField(
      T("rmx.ask"),
      x.ask,
      (v) =>
        edit((y) => {
          y.ask = v;
        }),
      { rows: 2, max: 240 },
    ),
    pairField(
      T("rmx.because"),
      x.because,
      (v) =>
        edit((y) => {
          y.because = v;
        }),
      { rows: 2, max: 200 },
    ),
    rx.outcomes.length
      ? select(
          T("rmx.outcome"),
          [
            ["", T("rmx.noOutcome")],
            ...rx.outcomes.map((o) => [o.id, L(o.label) || T("rmx.unnamed")]),
          ],
          x.outcome,
          (v) =>
            edit((y) => {
              y.outcome = v;
            }),
        )
      : null,
    button(
      T("rmx.remove"),
      () =>
        set((r) => {
          r.reactions = r.reactions.filter((y) => y.id !== x.id);
        }),
      "btn ghost",
      { "aria-label": `${T("rmx.remove")}: ${T("rmx.reply", { n: i + 1 })}` },
    ),
  );
}

/** Each flag in words, with a button where one action fixes it. */
function flagList(rx, set) {
  const name = (id) => rx.listeners.find((l) => l.id === id)?.name || T("rmx.unnamed");
  const lever = (id) => L(rx.levers.find((l) => l.id === id)?.label) || T("rmx.unnamed");
  const no = (id) => rx.reactions.findIndex((x) => x.id === id) + 1;
  const flags = flagsOf(rx);
  const items = flags.map((f) => {
    const text = T(`rmx.f.${f.code}`, {
      name: name(f.listener),
      lever: lever(f.lever),
      when: when(f.round, f.after),
      a: no(f.a),
      b: no(f.b),
      evidence: L(rx.evidence.find((e) => e.id === f.evidence)?.text) || L(rx.fresh?.text) || "…",
      outcome: L(rx.outcomes.find((o) => o.id === f.outcome)?.label) || "…",
      where: f.where ? T(`rmx.where.${f.where}`) : "",
    });
    const fix =
      f.code === "noReaction" && rx.reactions.length < LIMITS.reactions
        ? button(
            T("rmx.writeThis"),
            () =>
              set((r) => {
                r.reactions.push({
                  id: next(r.reactions, "r"),
                  listener: f.listener,
                  round: f.round,
                  lever: f.lever,
                  after: f.after,
                  tone: "open",
                  heard: { en: "" },
                  ask: { en: "" },
                  because: { en: "" },
                  outcome: "",
                });
              }),
            "btn ghost",
          )
        : null;
    return el("li", { "data-sev": f.sev }, el("span", { text }), fix);
  });
  return el(
    "section",
    { class: "lsn-rmx-flags", "aria-labelledby": "rmx-flags" },
    el("h4", { id: "rmx-flags", text: T("rmx.flags") }),
    items.length
      ? el("ul", { class: "lsn-plain" }, items)
      : el("p", { class: "note", role: "status", text: T("rmx.noFlags") }),
  );
}

/** What each listener says for each plan: before the new evidence, and after it when the plan is kept or revised. */
function preview(rx) {
  const rows = previewRows(rx);
  const cell = (r) => {
    if (!r.cite) return el("td", { class: "muted", text: T("rmx.noEvidenceCell") });
    if (!r.reaction) return el("td", { class: "lsn-rmx-gap", text: T("rmx.noReplyCell") });
    return el(
      "td",
      { "data-conflict": r.conflict ? "" : null },
      el("strong", { text: T(`rmx.tone.${r.reaction.tone}`) }),
      el("span", { lang: "en", text: ` ${r.reaction.heard.en} ${r.reaction.ask.en}` }),
      el("span", {
        class: "muted",
        lang: "en",
        text: ` ${T("rmx.quotes", { source: r.cite.source.en || r.cite.text.en.slice(0, 40) })}`,
      }),
      r.cite === rx.fresh ? el("span", { class: "muted", text: ` ${T("rmx.cites.new")}` }) : null,
    );
  };
  return el(
    "section",
    { class: "lsn-rmx-preview", "aria-labelledby": "rmx-prev" },
    el("h4", { id: "rmx-prev", text: T("rmx.preview") }),
    el("p", { class: "muted", text: T("rmx.previewHelp") }),
    rx.listeners.map((p) =>
      el(
        "div",
        {
          class: "table-wrap",
          tabindex: "0",
          role: "region",
          "aria-label": T("rmx.previewFor", { name: p.name || T("rmx.unnamed") }),
        },
        el(
          "table",
          { class: "lsn-evidence" },
          el("caption", { text: T("rmx.previewFor", { name: p.name || T("rmx.unnamed") }) }),
          el(
            "thead",
            {},
            el(
              "tr",
              {},
              [T("rmx.plan"), T("rmx.when.1"), T("rmx.when.kept"), T("rmx.when.revised")].map((h) =>
                el("th", { scope: "col", text: h }),
              ),
            ),
          ),
          el(
            "tbody",
            {},
            rx.levers.map((l) => {
              const mine = (round, after) =>
                rows.find(
                  (r) =>
                    r.listener === p.id &&
                    r.lever === l.id &&
                    r.round === round &&
                    r.after === after,
                );
              return el(
                "tr",
                {},
                el("th", { scope: "row", text: L(l.label) || T("rmx.unnamed") }),
                cell(mine(1, "any")),
                cell(mine(2, "kept")),
                cell(mine(2, "revised")),
              );
            }),
          ),
        ),
      ),
    ),
  );
}

/** @param s the teacher's remix scene; edit(fn) changes the scene; lesson gives the source lines */
export function remixForm(s, edit, lesson) {
  const rx = s.remix;
  const set = (fn) => edit((x) => fn(x.remix));
  const addEvidence = (text, source) =>
    set((r) => {
      if (r.evidence.length < LIMITS.evidence)
        r.evidence.push({
          id: next(r.evidence, "e"),
          text: { en: text },
          source: { en: source },
          supports: [],
          addresses: [],
        });
    });
  const count = states(rx).length;
  return [
    el("p", { class: "note", text: T("rmx.intro") }),
    el(
      "fieldset",
      { class: "lsn-rmx-part" },
      el("legend", { text: T("rmx.rule") }),
      el("p", { class: "help", text: T("rmx.ruleHelp") }),
      field(
        T("rmx.units"),
        rx.units,
        (v) =>
          set((r) => {
            r.units = Number(v);
          }),
        { type: "number", min: 1 },
      ),
      rx.levers.map((l, i) =>
        el(
          "div",
          { class: "lsn-rmx-item" },
          el("h4", { text: T("rmx.lever", { n: i + 1 }) }),
          pairField(
            T("rmx.leverName"),
            l.label,
            (v) =>
              set((r) => {
                r.levers[i].label = v;
              }),
            { max: 60 },
          ),
          pairField(
            T("rmx.leverDetail"),
            l.detail,
            (v) =>
              set((r) => {
                r.levers[i].detail = v;
              }),
            { max: 160 },
          ),
          rx.levers.length > 2
            ? button(
                T("rmx.remove"),
                () =>
                  set((r) => {
                    r.levers.splice(i, 1);
                  }),
                "btn ghost",
                { "aria-label": `${T("rmx.remove")}: ${T("rmx.lever", { n: i + 1 })}` },
              )
            : null,
        ),
      ),
      rx.levers.length < LIMITS.levers
        ? button(T("rmx.addLever"), () =>
            set((r) => {
              r.levers.push({ id: next(r.levers, "l"), label: { en: "" }, detail: { en: "" } });
            }),
          )
        : null,
    ),
    el(
      "fieldset",
      { class: "lsn-rmx-part" },
      el("legend", { text: T("rmx.listeners") }),
      el("p", { class: "help", text: T("rmx.listenersHelp") }),
      rx.listeners.map((p, i) =>
        el(
          "div",
          { class: "lsn-rmx-item" },
          el("h4", { text: T("rmx.listener", { n: i + 1 }) }),
          field(
            T("rmx.listenerName"),
            p.name,
            (v) =>
              set((r) => {
                r.listeners[i].name = v;
              }),
            { max: 40 },
          ),
          pairField(
            T("rmx.listenerRole"),
            p.role,
            (v) =>
              set((r) => {
                r.listeners[i].role = v;
              }),
            { max: 60 },
          ),
          pairField(
            T("rmx.concern"),
            p.concern,
            (v) =>
              set((r) => {
                r.listeners[i].concern = v;
              }),
            { rows: 2, max: 200, help: T("rmx.concernHelp") },
          ),
        ),
      ),
    ),
    el(
      "fieldset",
      { class: "lsn-rmx-part" },
      el("legend", { text: T("rmx.evidence") }),
      el("p", { class: "help", text: T("rmx.evidenceHelp") }),
      rx.evidence.map((e, i) =>
        evidenceCard(rx, e, set, T("rmx.evN", { n: i + 1 }), () =>
          set((r) => {
            r.evidence.splice(i, 1);
          }),
        ),
      ),
      rx.evidence.length < LIMITS.evidence
        ? el(
            "div",
            { class: "btn-row" },
            button(T("rmx.addEvidence"), () => addEvidence("", "")),
            sourcePicker(lesson, (r) => addEvidence(r.line.slice(0, 300), L(r.part.label))),
          )
        : null,
    ),
    el(
      "fieldset",
      { class: "lsn-rmx-part" },
      el("legend", { text: T("rmx.fresh") }),
      el("p", { class: "help", text: T("rmx.freshHelp") }),
      rx.fresh
        ? evidenceCard(rx, rx.fresh, set, T("rmx.freshTitle"), () =>
            set((r) => {
              r.fresh = null;
            }),
          )
        : button(T("rmx.addFresh"), () =>
            set((r) => {
              r.fresh = {
                id: next(r.evidence, "n"),
                text: { en: "" },
                source: { en: "" },
                supports: [],
                addresses: [],
              };
            }),
          ),
    ),
    el(
      "fieldset",
      { class: "lsn-rmx-part" },
      el("legend", { text: T("rmx.outcomes") }),
      el("p", { class: "help", text: T("rmx.outcomesHelp") }),
      rx.outcomes.map((o, i) =>
        el(
          "div",
          { class: "lsn-rmx-item" },
          pairField(
            T("rmx.outcomeLabel", { n: i + 1 }),
            o.label,
            (v) =>
              set((r) => {
                r.outcomes[i].label = v;
              }),
            { max: 120 },
          ),
          button(
            T("rmx.remove"),
            () =>
              set((r) => {
                r.outcomes.splice(i, 1);
              }),
            "btn ghost",
            { "aria-label": `${T("rmx.remove")}: ${T("rmx.outcomeLabel", { n: i + 1 })}` },
          ),
        ),
      ),
      rx.outcomes.length < LIMITS.outcomes
        ? button(T("rmx.addOutcome"), () =>
            set((r) => {
              r.outcomes.push({ id: next(r.outcomes, "o"), label: { en: "" } });
            }),
          )
        : null,
    ),
    el(
      "fieldset",
      { class: "lsn-rmx-part" },
      el("legend", { text: T("rmx.replies") }),
      el("p", { class: "help", text: T("rmx.repliesHelp", { n: count }) }),
      rx.reactions.map((x, i) => replyForm(rx, x, i, set)),
      rx.reactions.length < LIMITS.reactions && rx.levers.length && rx.listeners.length
        ? button(T("rmx.addReply"), () =>
            set((r) => {
              r.reactions.push({
                id: next(r.reactions, "r"),
                listener: r.listeners[0].id,
                round: 1,
                lever: r.levers[0].id,
                after: "any",
                tone: "open",
                heard: { en: "" },
                ask: { en: "" },
                because: { en: "" },
                outcome: "",
              });
            }),
          )
        : null,
    ),
    pairField(
      T("rmx.reflection"),
      rx.reflection,
      (v) =>
        set((r) => {
          r.reflection = v;
        }),
      { max: 200, help: T("rmx.reflectionHelp") },
    ),
    flagList(rx, set),
    preview(rx),
  ];
}
