// Keep-apart and keep-together rules panel (teacher-tools/group-maker/rules-panel.js).
export function createRules(app) {
  const { state, el, toast, $, save, generate, renderOutput } = app;

function pairSelects(prefix) {
  for (const side of ["a", "b"]) {
    const select = $(`${prefix}-${side}`);
    const keep = select.value;
    select.replaceChildren(
      new Option(side === "a" ? "Student" : "and student", ""),
      ...app.students.map((s) => new Option(s.name, s.id)),
    );
    select.value = app.byId.has(keep) ? keep : "";
  }
}

function pairList(prefix, key) {
  $(`${prefix}-list`).replaceChildren(
    ...state[key].map(([a, b], i) => {
      const x = el("button", { type: "button", textContent: "x" });
      x.setAttribute("aria-label", `Remove rule: ${app.byId.get(a)?.name} and ${app.byId.get(b)?.name}`);
      x.addEventListener("click", () => {
        state[key].splice(i, 1);
        save();
        renderRules();
        renderOutput();
      });
      return el("li", {}, `${app.byId.get(a)?.name} + ${app.byId.get(b)?.name}`, x);
    }),
  );
}

function renderRules() {
  pairSelects("apart");
  pairSelects("together");
  pairList("apart", "keepApart");
  pairList("together", "keepTogether");
}

function addRule(prefix, key, other) {
  const a = $(`${prefix}-a`).value;
  const b = $(`${prefix}-b`).value;
  if (!a || !b || a === b) return toast("Pick two different app.students.");
  const same = (p) => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a);
  if (state[key].some(same)) return toast("That rule is already there.");
  if (state[other].some(same))
    return toast(
      `Those two are already in the ${other === "keepApart" ? "keep apart" : "keep together"} list. Remove that rule first.`,
    );
  state[key].push([a, b]);
  generate(false);
  save();
  renderRules();
  renderOutput();
}


  return { renderRules, addRule };
}
