export function mountRig(host, problem, lang, handlers) {
  host.replaceChildren();
  const form = document.createElement("form");
  form.id = "axiom-rig";
  const prompt = document.createElement("p");
  prompt.className = "axiom-prompt";
  prompt.textContent = problem.prompt[lang] || problem.prompt.en;
  form.append(prompt);
  if (problem.order) {
    const list = document.createElement("ol");
    list.className = "axiom-order";
    const items = [...problem.order];
    const draw = () => {
      list.replaceChildren();
      items.forEach((value, index) => {
        const li = document.createElement("li");
        const label = document.createElement("span");
        label.textContent = String(value);
        const up = button(lang === "es" ? "Subir" : "Move up", () => {
          if (index === 0) return;
          [items[index - 1], items[index]] = [items[index], items[index - 1]];
          draw();
        });
        const down = button(lang === "es" ? "Bajar" : "Move down", () => {
          if (index === items.length - 1) return;
          [items[index + 1], items[index]] = [items[index], items[index + 1]];
          draw();
        });
        li.append(label, up, down);
        list.append(li);
      });
    };
    draw();
    form.append(list);
  }
  const fields = {};
  for (const field of problem.fields) {
    const wrap = document.createElement("label");
    wrap.className = "axiom-field";
    const span = document.createElement("span");
    span.textContent = field.label[lang] || field.label.en;
    let control;
    if (field.input === "select") {
      control = document.createElement("select");
      for (const option of field.options) {
        const node = document.createElement("option");
        node.value = option.value;
        node.textContent = option[lang] || option.en;
        control.append(node);
      }
    } else {
      control = document.createElement("input");
      control.inputMode = field.input === "number" ? "decimal" : "text";
      control.autocomplete = "off";
    }
    control.name = field.name;
    control.required = true;
    fields[field.name] = control;
    wrap.append(span, control);
    form.append(wrap);
  }
  const row = document.createElement("div");
  row.className = "axiom-actions";
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.textContent = lang === "es" ? "Probar" : "Try it";
  const hint = document.createElement("button");
  hint.type = "button";
  hint.textContent = lang === "es" ? "Pista" : "Hint";
  hint.addEventListener("click", () => handlers.hint());
  row.append(submit, hint);
  form.append(row);
  const note = document.createElement("p");
  note.className = "axiom-note";
  note.setAttribute("role", "status");
  form.append(note);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = {};
    for (const [name, control] of Object.entries(fields)) input[name] = control.value;
    handlers.submit(input, note);
  });
  host.append(form);
  const first = form.querySelector("input, select");
  first?.focus();
  return { note };
}

function button(text, onClick) {
  const node = document.createElement("button");
  node.type = "button";
  node.textContent = text;
  node.addEventListener("click", onClick);
  return node;
}
