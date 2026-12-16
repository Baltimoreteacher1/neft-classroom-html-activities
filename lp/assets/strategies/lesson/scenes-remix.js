// The remix scene for students: evidence, message, listener reply (with the quoted source and the reason this reply
// fired), new evidence, revision, proof. The loop is the one the authored missions use. Every reply comes from
// remix.js (react), which reads structured choices only. The student's own words are kept with the work, never read.
import { both, btn, el, nextId } from "./dom.js";
import { cleanPlan, evidenceFor, planText, react, runOf, spent } from "./remix.js";

const STAGES = ["write", "reply1", "new", "reply2", "proof"];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function remix({ scene, saved, say, lang, commit }) {
  const rx = scene.remix;
  const r = structuredClone(saved?.response || {});
  r.stage = STAGES.includes(r.stage) ? r.stage : "write";
  let onMove = () => {}; // set by the open form; never stored in the response, which must stay plain data
  const host = el("div", { class: "lx-scene lx-remix" });
  const note = el("textarea", { class: "lx-write", rows: 3, maxlength: 400 });
  const label = (id) => rx.levers.find((l) => l.id === id)?.label.en || "";
  const who = (id) => rx.listeners.find((l) => l.id === id);
  const save = (stage, { done = false } = {}) => {
    if (stage) r.stage = stage;
    commit(r, { silent: !done });
  };

  /** Radio group in a fieldset. Each option is a label with a real radio, so keyboard and screen readers work as is. */
  function group(legend, name, options, value, pick) {
    const set = el("fieldset", { class: "lx-rx-group" }, el("legend", { text: legend }));
    for (const o of options) {
      const input = el("input", {
        type: "radio",
        name,
        value: o.id,
        checked: o.id === value,
        on: { change: () => pick(o.id) },
      });
      set.append(
        el(
          "label",
          { class: "lx-rx-card", "data-new": o.fresh ? "" : null },
          input,
          el("span", { class: "lx-rx-body" }, ...o.body),
        ),
      );
    }
    return set;
  }
  const evidenceBody = (e, fresh) => [
    fresh ? el("strong", { class: "lx-rx-tag", text: say("rxNew") }) : null,
    both(e.text, lang),
    el("span", {
      class: "lx-muted",
      lang: "en",
      text: say("rxSource", { source: e.source.en || "" }),
    }),
  ];

  /** One row per lever with fewer/more buttons. The counts update in place so focus stays on the pressed button. */
  function planPicker(plan, locked) {
    const left = el("p", { class: "lx-note", role: "status" });
    const refresh = () => {
      left.textContent = say("rxLeft", { n: rx.units - spent(rx, plan) });
    };
    const rows = rx.levers.map((l) => {
      const count = el("output", { class: "lx-rx-count", text: String(plan[l.id] || 0) });
      const move = (d) => {
        const to = (plan[l.id] || 0) + d;
        if (to < 0 || spent(rx, plan) + d > rx.units) return;
        plan[l.id] = to;
        count.textContent = String(to);
        refresh();
        onMove();
      };
      return el(
        "li",
        { class: "lx-rx-lever" },
        el(
          "span",
          { class: "lx-rx-name" },
          both(l.label, lang, "strong"),
          both(l.detail, lang, "span", { class: "lx-muted" }),
        ),
        el(
          "span",
          { class: "lx-rx-stepper" },
          btn("−", () => move(-1), {
            class: "lx-step",
            disabled: locked,
            "aria-label": say("rxFewer", { name: l.label.en }),
          }),
          count,
          btn("+", () => move(1), {
            class: "lx-step",
            disabled: locked,
            "aria-label": say("rxMore", { name: l.label.en }),
          }),
        ),
      );
    });
    refresh();
    return el(
      "fieldset",
      { class: "lx-rx-group" },
      el("legend", { text: say("rxPlanLegend", { n: rx.units }) }),
      el("ul", { class: "lx-plain lx-rx-levers" }, rows),
      left,
    );
  }

  const listenerOptions = () =>
    rx.listeners.map((l) => ({
      id: l.id,
      body: [
        el("strong", { lang: "en", text: `${l.name}${l.role.en ? `, ${l.role.en}` : ""}` }),
        el("span", { class: "lx-muted" }, `${say("rxNeeds")}: `, both(l.concern, lang, "span")),
      ],
    }));
  const evidenceOptions = (round) =>
    evidenceFor(rx, round).map((e) => ({
      id: e.id,
      fresh: e === rx.fresh,
      body: evidenceBody(e, e === rx.fresh),
    }));

  /** The form for one message: round 1 (plan, evidence, listener) or round 2 (keep or change, then the same). */
  function compose(round) {
    const mine = round === 1 ? (r.first ||= {}) : (r.second ||= {});
    mine.plan = cleanPlan(rx, mine.plan || (round === 2 ? r.first?.plan : {}));
    const parts = [];
    const planHost = el("div");
    const drawPlan = () =>
      planHost.replaceChildren(planPicker(mine.plan, round === 2 && mine.decision === "keep"));
    if (round === 2) {
      parts.push(
        el("p", {
          class: "lx-note",
          lang: "en",
          text: `${say("rxFirstWas")}: ${planText(rx, r.first.plan)}`,
        }),
        group(
          say("rxDecideLegend"),
          nextId("dec"),
          [
            { id: "keep", body: [say("rxKeep")] },
            { id: "revise", body: [say("rxRevise")] },
          ],
          mine.decision,
          (v) => {
            mine.decision = v;
            if (v === "keep") mine.plan = cleanPlan(rx, r.first.plan);
            drawPlan();
            save();
          },
        ),
      );
    }
    drawPlan();
    parts.push(
      planHost,
      group(say("rxEvidenceLegend"), nextId("ev"), evidenceOptions(round), mine.evidence, (v) => {
        mine.evidence = v;
        save();
      }),
      group(say("rxWhoLegend"), nextId("who"), listenerOptions(), mine.listener, (v) => {
        mine.listener = v;
        save();
      }),
    );
    const id = nextId("note");
    note.id = id;
    note.value = mine.note || "";
    note.oninput = () => {
      mine.note = note.value.slice(0, 400);
      save();
    };
    parts.push(
      el(
        "div",
        { class: "lx-rx-note" },
        el("label", { for: id, text: say("rxNote") }),
        el("p", { class: "lx-muted", id: `${id}-h`, text: say("rxNoteHelp") }),
        note,
      ),
    );
    note.setAttribute("aria-describedby", `${id}-h`);
    parts.push(
      btn(
        say("rxSend"),
        () => {
          save(round === 1 ? "reply1" : "reply2");
          draw();
        },
        { class: "lx-btn lx-primary" },
      ),
    );
    onMove = () => save();
    return parts;
  }

  const holdText = (h) => say(`rxHold${cap(h)}`, { n: rx.units });
  function reply(round) {
    const mine = round === 1 ? r.first : r.second;
    const out = react(rx, { ...mine, round, first: r.first?.plan });
    const back = btn(
      say("rxChangeMsg"),
      () => {
        save(round === 1 ? "write" : "new");
        draw();
      },
      { class: "lx-btn" },
    );
    const listener = who(mine?.listener);
    if (out.hold)
      return [
        el("p", { class: "lx-note lx-rx-hold", role: "alert", text: holdText(out.hold) }),
        back,
      ];
    const { reaction, cite, lead, after, addressed } = out;
    const next =
      round === 1
        ? btn(
            say("rxToNew"),
            () => {
              save("new");
              draw();
            },
            { class: "lx-btn lx-primary" },
          )
        : btn(
            say("rxToProof"),
            () => {
              save("proof", { done: true });
              draw();
            },
            { class: "lx-btn lx-primary" },
          );
    return [
      el("p", { class: "lx-label", text: say("rxLooking", { name: listener.name }) }),
      el(
        "blockquote",
        { class: "lx-rx-quote" },
        both(cite.text, lang),
        el("footer", { lang: "en", text: say("rxSource", { source: cite.source.en || "" }) }),
      ),
      both(reaction.heard, lang, "p", { class: "lx-rx-say" }),
      both(reaction.ask, lang, "p", { class: "lx-rx-say" }),
      el("p", {
        class: "lx-note",
        "data-tone": reaction.tone,
        text: say(reaction.tone === "met" ? "rxMet" : "rxOpen"),
      }),
      el(
        "section",
        { class: "lx-rx-why", "aria-label": say("rxWhy") },
        el("h4", { text: say("rxWhy") }),
        el("p", {
          lang: "en",
          text: say("rxWhyText", {
            lever: label(lead),
            source: cite.source.en || cite.text.en.slice(0, 40),
            name: listener.name,
          }),
        }),
        round === 2
          ? el("p", { text: say(after === "kept" ? "rxWhyKept" : "rxWhyRevised") })
          : null,
        reaction.because.en ? both(reaction.because, lang) : null,
        el("p", { text: say(addressed ? "rxAddrYes" : "rxAddrNo", { name: listener.name }) }),
      ),
      round === 2 ? comparison() : null,
      el(
        "div",
        { class: "lx-row" },
        next,
        round === 2
          ? btn(
              say("rxAgain"),
              () => {
                save("new");
                draw();
              },
              { class: "lx-btn lx-quiet" },
            )
          : back,
      ),
    ];
  }

  /** Budget before and after, side by side as a table, with the same facts in one sentence. */
  function comparison() {
    const a = cleanPlan(rx, r.first.plan);
    const b = cleanPlan(rx, r.second.plan);
    const [la, lb] = [
      label(react(rx, { ...r.first, round: 1 }).lead),
      label(react(rx, { ...r.second, round: 2, first: r.first.plan }).lead),
    ];
    return el(
      "section",
      { class: "lx-rx-compare" },
      el(
        "table",
        { class: "lx-table" },
        el("caption", { text: say("rxTableNote") }),
        el(
          "thead",
          {},
          el(
            "tr",
            {},
            el("th", { scope: "col", text: say("rxChoice") }),
            el("th", { scope: "col", text: say("rxFirst") }),
            el("th", { scope: "col", text: say("rxRevised") }),
          ),
        ),
        el(
          "tbody",
          {},
          rx.levers.map((l) =>
            el(
              "tr",
              {},
              el("th", { scope: "row", lang: "en", text: l.label.en }),
              el("td", { text: String(a[l.id]) }),
              el("td", { text: String(b[l.id]) }),
            ),
          ),
        ),
      ),
      el("p", {
        lang: "en",
        text: la === lb ? say("rxSummaryKept", { a: la }) : say("rxSummaryMoved", { a: la, b: lb }),
      }),
    );
  }

  function proof() {
    const run = runOf(rx, r);
    const one = (title, m, out) =>
      el(
        "section",
        { class: "lx-rx-brief" },
        el("h4", { text: title }),
        el(
          "dl",
          { class: "lx-trace" },
          row(say("rxPlanLegend", { n: rx.units }), planText(rx, m.plan)),
          row(
            say("rxEvidenceUsed"),
            `${evidenceFor(rx, 2).find((e) => e.id === m.evidence)?.text.en || ""} (${evidenceFor(rx, 2).find((e) => e.id === m.evidence)?.source.en || ""})`,
          ),
          row(say("rxWroteTo"), who(m.listener)?.name || ""),
          row(
            say("rxTheyReplied"),
            out.reaction ? `${out.reaction.heard.en} ${out.reaction.ask.en}` : "",
          ),
          row(say("rxYourNote"), m.note || say("rxNoNote")),
        ),
      );
    const row = (k, v) =>
      el(
        "div",
        { class: "lx-trace-row" },
        el("dt", { text: k }),
        el("dd", { lang: "en", text: v }),
      );
    const id = nextId("reflect");
    const box = el("textarea", {
      id,
      class: "lx-write",
      rows: 3,
      maxlength: 400,
      on: {
        input: () => {
          r.reflect = box.value.slice(0, 400);
          save(null, { done: true });
        },
      },
    });
    box.value = r.reflect || "";
    return [
      comparison(),
      one(say("rxFirst"), r.first, run.one),
      one(say("rxRevised"), r.second, run.two),
      el("p", {
        class: "lx-muted",
        text: say("rxHints", { x: say(saved?.hint ? "rxYes" : "rxNo") }),
      }),
      el(
        "div",
        { class: "lx-rx-note" },
        el("label", {
          for: id,
          text: `${say("rxReflectLabel")}: ${rx.reflection.en || say("rxReflectDefault")}`,
        }),
        box,
      ),
      el("p", { class: "lx-muted", text: say("rxNotScored") }),
      btn(
        say("rxAgain"),
        () => {
          save("new");
          draw();
        },
        { class: "lx-btn lx-quiet" },
      ),
    ];
  }

  function draw() {
    const at = STAGES.indexOf(r.stage);
    const names = say("rxSteps").split("|");
    const body = {
      write: () => compose(1),
      reply1: () => reply(1),
      new: () => [freshCard(), ...compose(2)],
      reply2: () => reply(2),
      proof,
    }[r.stage]();
    host.replaceChildren(
      el("h3", {
        class: "lx-rx-step",
        tabindex: "-1",
        "data-lx-rx-focus": "",
        text: say("rxStep", { n: at + 1, name: names[at] }),
      }),
      r.stage === "reply1" || r.stage === "reply2"
        ? el("div", { class: "lx-rx-reply", "aria-live": "polite" }, ...body)
        : el("div", {}, ...body),
    );
    if (host.isConnected) host.querySelector("[data-lx-rx-focus]")?.focus({ preventScroll: true });
  }
  const freshCard = () =>
    el(
      "section",
      { class: "lx-rx-fresh", "aria-label": say("rxFreshTitle") },
      el("h4", { text: say("rxFreshTitle") }),
      el(
        "div",
        { class: "lx-rx-card", "data-new": "" },
        el("span", { class: "lx-rx-body" }, ...evidenceBody(rx.fresh, true)),
      ),
    );
  draw();
  return { node: host, box: note };
}
