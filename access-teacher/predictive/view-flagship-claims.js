// Growth > Claim check. Answers: "Can I say this?" Paste a statement or pick a template; the evidence is scored
// against sample size, missing scores, comparability, measurement error, multiple looks and causal wording.
import { h } from "./dom.js";
import { BASELINE_SPLIT, checkClaim, groupChoices, KINDS, parseClaim, VERDICTS } from "./flagship-claims.js";
import { SPANS } from "./flagship-change.js";
import { DOMAINS } from "./rules.js";
import { emptyState, explain, sectionHead } from "./view-common.js";

const TEMPLATES = [
  ["Writing grew this year", "Writing grew this year."],
  ["Most students grew", "Most of my students grew in Reading."],
  ["Everyone grew", "Every student grew in Speaking."],
  ["Group A outgrew Group B", "The lower group outgrew the higher group in Writing."],
  ["Our program worked", "Writing grew because of our new program."],
];
const GATE_TEXT = { pass: "Holds up", watch: "Be careful", stop: "Stops it" };
const STORE = "claims";

function initial(ws) {
  ws.sub[STORE] ||= { text: "", kind: "grew", domain: "Writing", span: "span", looked: false, causal: false, a: "", b: "", checked: false };
  return ws.sub[STORE];
}

function field(label, control) {
  return h("label", { class: "fl-field" }, h("span", {}, label), control);
}
const select = (value, choices, onChange) =>
  h("select", { on: { change: (e) => onChange(e.target.value) } }, choices.map(([v, t]) => h("option", { value: v, selected: v === value }, t)));

function resultCard(ws, st, groups) {
  const claim = { kind: st.kind, domain: st.domain, span: st.span, looked: st.looked ? DOMAINS.length : 1, causal: st.causal };
  if (st.kind === "outgrew") {
    const a = groups.find((g) => g.id === st.a);
    const b = groups.find((g) => g.id === st.b);
    if (!a || !b || a.id === b.id)
      return h("p", { class: "pi-note", role: "status" }, "Pick two different groups to compare.");
    Object.assign(claim, { groupA: a, groupB: b, groupSplit: a.split === BASELINE_SPLIT || b.split === BASELINE_SPLIT ? BASELINE_SPLIT : null });
  }
  const r = checkClaim(ws.students, claim);
  const v = VERDICTS[r.verdict];
  return h("div", { class: "fl-result", role: "status", "aria-live": "polite" },
    h("div", { class: `fl-verdict is-${r.verdict}` },
      h("h3", {}, `${r.verdict === "strong" ? "✔" : r.verdict === "careful" ? "!" : "✖"} ${r.verdictLabel}`),
      h("p", {}, r.causalFixed ? "The statement as written claims a cause, which these scores cannot show. The sentence below describes the change without it." : v.short)),
    h("section", { class: "pi-card", "aria-labelledby": "flSay" },
      h("h3", { class: "pi-h", id: "flSay" }, r.verdict === "stop" && !r.causalFixed ? "What you can say instead" : "Say it this way"),
      h("blockquote", { class: "fl-sentence", id: "flSentence" }, r.sentence),
      h("button", { type: "button", class: "btn small fl-copy", on: { click: () => copy(ws, r.sentence) } }, "Copy sentence")),
    h("section", { class: "pi-card", "aria-labelledby": "flGates" },
      h("h3", { class: "pi-h", id: "flGates" }, "How the evidence scored"),
      h("ul", { class: "fl-gates" }, r.gates.map((g) =>
        h("li", { class: "fl-gate" },
          h("span", { class: `fl-gate-badge is-${g.status}` }, GATE_TEXT[g.status]),
          h("div", { class: "fl-gate-body" }, h("strong", {}, g.name), g.detail))))));
}

async function copy(ws, text) {
  try {
    await navigator.clipboard.writeText(text);
    ws.announce("Sentence copied.");
  } catch {
    const node = document.getElementById("flSentence");
    const range = document.createRange();
    range.selectNodeContents(node);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    ws.announce("Sentence selected. Press Control or Command plus C to copy.");
  }
}

export function renderClaims(ws) {
  if (!ws.students.length) return emptyState(ws);
  const st = initial(ws);
  const root = h("div", { class: "pi-stack fl-root", "data-view": "claims" });
  const paint = (focusId) => {
    root.replaceChildren(...build(ws, st, paint));
    if (focusId) root.querySelector(`#${focusId}`)?.focus();
  };
  paint();
  return root;
}

function build(ws, st, paint) {
  const groups = groupChoices(ws.students, ws.state.groups, st.domain, st.span);
  const set = (key, id) => (v) => ((st[key] = v), (st.checked = true), paint(id));
  const read = () => {
    const p = parseClaim(st.text);
    Object.assign(st, { kind: p.kind, causal: p.causal, checked: true, ...(p.domain ? { domain: p.domain } : {}), ...(p.thisYear ? { span: "last" } : {}) });
    if (p.kind === "outgrew" && groups.length >= 2) Object.assign(st, { a: groups[0].id, b: groups[1].id });
    paint("flRead");
  };
  const textarea = h("textarea", { id: "flText", rows: 3, on: { input: (e) => (st.text = e.target.value) } });
  textarea.value = st.text;
  return [
    sectionHead("Claim check: can I say this?", "Type a statement you want to make about growth, or start from a template. The check scores the evidence and gives you a sentence you can stand behind."),
    h("p", { class: "pi-chip is-experimental" }, "Exploratory"),
    h("section", { class: "pi-card", "aria-labelledby": "flStatementH" },
      h("h3", { class: "pi-h", id: "flStatementH" }, "1. The statement"),
      field("Your statement", textarea),
      h("div", { class: "fl-templates", role: "group", "aria-label": "Statement templates" },
        TEMPLATES.map(([label, text]) => h("button", { type: "button", class: "btn small", on: { click: () => { st.text = text; read(); } } }, label))),
      h("button", { type: "button", class: "btn primary", id: "flRead", on: { click: read } }, "Read my statement")),
    h("section", { class: "pi-card fl-controls", "aria-labelledby": "flReadH" },
      h("h3", { class: "pi-h", id: "flReadH", style: "inline-size:100%" }, "2. What I understood (change anything that is wrong)"),
      field("Type of claim", select(st.kind, Object.entries(KINDS).map(([k, t]) => [k, t.replace("{D}", st.domain)]), set("kind", "flKind"))),
      field("Domain", select(st.domain, DOMAINS.map((d) => [d, d]), set("domain", "flDomain"))),
      field("Time span", select(st.span, Object.entries(SPANS), set("span", "flSpan"))),
      st.kind === "outgrew" ? field("Group that outgrew", select(st.a, [["", "Choose a group"], ...groups.map((g) => [g.id, `${g.name} (${g.ids.length})`])], set("a", "flA"))) : null,
      st.kind === "outgrew" ? field("Compared with", select(st.b, [["", "Choose a group"], ...groups.map((g) => [g.id, `${g.name} (${g.ids.length})`])], set("b", "flB"))) : null,
      h("label", { class: "fl-check" },
        h("input", { type: "checkbox", id: "flLooked", checked: st.looked, on: { change: (e) => ((st.looked = e.target.checked), (st.checked = true), paint("flLooked")) } }),
        h("span", {}, "I looked at all four domains and picked this one")),
      h("label", { class: "fl-check" },
        h("input", { type: "checkbox", id: "flCausal", checked: st.causal, on: { change: (e) => ((st.causal = e.target.checked), (st.checked = true), paint("flCausal")) } }),
        h("span", {}, "My statement says what caused the change"))),
    st.checked ? resultCard(ws, st, groups) : h("p", { class: "pi-note", role: "status" }, "Choose a template or press Read my statement to see the result."),
    explain({
      summary: "The verdict is the weakest point in the evidence. One gap that stops a claim stops the whole claim.",
      how: h("p", {}, "Average claims use a one-sample t interval on each student’s change. Group claims use a Welch interval for the difference. “Most” and “every” claims use a Wilson interval on the share of students whose change beats measurement error (reliable change index above 1.96). Looking at several domains widens every interval by a Bonferroni split."),
      uncertain: "Passing every check does not show what caused a change. It means the numbers describe this class fairly.",
      act: "Use the sentence in family and admin meetings. If the verdict is Do not say, use the instead-sentence or gather more comparable scores.",
    }),
  ];
}
